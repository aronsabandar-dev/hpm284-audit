// =====================================================================
//  API FOOD SAFETY · HPM284 Audit Checker
//  Vercel Serverless Function, alamatnya /api/fs
//
//  Tugas:
//   • memeriksa PIN supervisor (PIN disimpan di server, tidak ada di kode aplikasi)
//   • mengubah status Food Safety: dikirim → disetujui / dikembalikan
//   • mengirim notifikasi push ke semua HP yang sudah mengaktifkan notifikasi
//
//  Environment Variables yang wajib diisi di Vercel
//  (Project → Settings → Environment Variables):
//   FIREBASE_SERVICE_ACCOUNT  isi lengkap file JSON service account Firebase
//   VAPID_PUBLIC_KEY          kunci publik notifikasi   (buat: node scripts/buat-kunci-vapid.mjs)
//   VAPID_PRIVATE_KEY         kunci rahasia notifikasi  (jangan dibagikan)
//   SUPERVISOR_PIN            PIN khusus supervisor (jangan sama dengan PIN staff)
// =====================================================================

import crypto from 'node:crypto';

const APP_URL = 'https://hpm284-audit.vercel.app';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ITEM_ID_RE = /^[a-z0-9_]{1,40}$/;
const B64URL_RE = /^[A-Za-z0-9_-]+={0,2}$/;
// Hanya layanan push resmi browser yang diterima (Chrome/Android, Firefox, Safari/iPhone, Edge).
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)push\.apple\.com$/,
  /(^|\.)notify\.windows\.com$/,
];
const MAX_SUBSCRIPTIONS = 300;
const PIN_MAX_ATTEMPTS = 8;
const PIN_WINDOW_MS = 15 * 60 * 1000;

class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

// ---------------------------------------------------------------- helpers
function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

async function readBody(req) {
  const parse = (text) => (text ? JSON.parse(text) : {});
  let body;
  try {
    body = req.body; // Vercel sudah mem-parse JSON; getter ini bisa melempar error jika JSON rusak
  } catch {
    throw new HttpError(400, 'Format data tidak valid.');
  }
  try {
    if (body !== undefined && body !== null) {
      if (typeof body === 'string') return parse(body);
      if (Buffer.isBuffer(body)) return parse(body.toString('utf8'));
      return body;
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 64 * 1024) throw new HttpError(413, 'Data terlalu besar.');
      chunks.push(chunk);
    }
    return parse(Buffer.concat(chunks).toString('utf8'));
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(400, 'Format data tidak valid.');
  }
}

function cleanText(value, max, multiline = false) {
  let s = String(value ?? '');
  s = multiline
    ? s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    : s.replace(/[\u0000-\u001f\u007f]/g, ' ');
  return s.trim().slice(0, max);
}

const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

function pinMatches(input, expected) {
  const a = crypto.createHash('sha256').update(String(input ?? '')).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

function clientIp(req) {
  const h = req.headers || {};
  const forwarded = String(h['x-forwarded-for'] || '').split(',')[0];
  return String(h['x-real-ip'] || forwarded || req.socket?.remoteAddress || 'unknown').trim();
}

function validDate(value) {
  const s = String(value ?? '');
  if (!DATE_RE.test(s)) throw new HttpError(400, 'Tanggal tidak valid.');
  return s;
}

function requireName(value) {
  const name = cleanText(value, 60);
  if (!name) throw new HttpError(400, 'Nama wajib diisi.');
  return name;
}

function formatTanggal(dateId) {
  const [y, m, d] = dateId.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

const shorten = (s, max) => (s.length > max ? s.slice(0, max - 1) + '…' : s);

// ------------------------------------------------------- PIN supervisor
// Setiap percobaan dihitung per alamat IP; maksimal 8 kali per 15 menit.
async function verifySupervisor(store, env, req, pin) {
  const expected = env.SUPERVISOR_PIN;
  if (!expected) throw new HttpError(503, 'PIN supervisor belum diatur di server (SUPERVISOR_PIN).');
  const { db } = store;
  const ref = db.collection('rate_limits').doc('spv_' + sha256(clientIp(req)).slice(0, 40));
  const now = Date.now();
  await db.runTransaction(async (t) => {
    const snap = await t.get(ref);
    let { count = 0, since = 0 } = snap.exists ? snap.data() : {};
    if (now - since > PIN_WINDOW_MS) { count = 0; since = now; }
    if (count >= PIN_MAX_ATTEMPTS) {
      throw new HttpError(429, 'Terlalu banyak percobaan PIN supervisor. Coba lagi 15 menit lagi.');
    }
    t.set(ref, { count: count + 1, since });
  });
  if (!pinMatches(pin, expected)) throw new HttpError(401, 'PIN supervisor salah.');
  await ref.delete().catch(() => {});
}

// ------------------------------------------------------- notifikasi push
async function pushToAll(store, webpush, env, payload) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    return { sent: 0, failed: 0, removed: 0, configured: false };
  }
  webpush.setVapidDetails(env.VAPID_SUBJECT || APP_URL, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  const snap = await store.db.collection('push_subscriptions').get();
  const body = JSON.stringify(payload);
  let sent = 0, failed = 0, removed = 0;
  await Promise.all(snap.docs.map(async (d) => {
    const s = d.data();
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, body, { TTL: 24 * 60 * 60, urgency: 'high' });
      sent++;
    } catch (err) {
      if (err && (err.statusCode === 404 || err.statusCode === 410)) {
        removed++; // HP sudah mencabut izin / langganan kedaluwarsa
        await d.ref.delete().catch(() => {});
      } else {
        failed++;
        console.error('Push gagal:', err?.statusCode || '', err?.body || err?.message || err);
      }
    }
  }));
  return { sent, failed, removed, configured: true };
}

async function safePush(ctx, payload) {
  try {
    const [store, webpush] = await Promise.all([ctx.getStore(), ctx.getWebpush()]);
    return await pushToAll(store, webpush, ctx.env, payload);
  } catch (err) {
    console.error('Notifikasi gagal:', err);
    return { sent: 0, failed: 0, removed: 0, configured: false, error: 'Notifikasi gagal dikirim.' };
  }
}

async function logActivity(store, name, type, action, date) {
  try {
    await store.db.collection('activity_logs').add({
      name, type, action, date, timestamp: store.FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error('Log aktivitas gagal:', err.message);
  }
}

// ------------------------------------------------- langganan notifikasi
function validSubscription(s) {
  if (!s || typeof s !== 'object') throw new HttpError(400, 'Data langganan notifikasi tidak valid.');
  const endpoint = String(s.endpoint || '');
  let url;
  try { url = new URL(endpoint); } catch { throw new HttpError(400, 'Alamat notifikasi tidak valid.'); }
  if (url.protocol !== 'https:' || endpoint.length > 1000 || !PUSH_HOSTS.some((re) => re.test(url.hostname))) {
    throw new HttpError(400, 'Layanan notifikasi browser ini tidak dikenali.');
  }
  const p256dh = String(s.keys?.p256dh || '');
  const auth = String(s.keys?.auth || '');
  if (!B64URL_RE.test(p256dh) || p256dh.length < 80 || p256dh.length > 100
    || !B64URL_RE.test(auth) || auth.length < 16 || auth.length > 32) {
    throw new HttpError(400, 'Kunci notifikasi tidak valid.');
  }
  return { endpoint, keys: { p256dh, auth } };
}

async function saveSubscription(ctx, sub, name, role) {
  const { db, FieldValue } = await ctx.getStore();
  const col = db.collection('push_subscriptions');
  const ref = col.doc(sha256(sub.endpoint));
  const snap = await ref.get();
  if (!snap.exists) {
    const total = (await col.count().get()).data().count;
    if (total >= MAX_SUBSCRIPTIONS) throw new HttpError(429, 'Jumlah HP penerima notifikasi sudah penuh.');
  }
  await ref.set({
    ...sub,
    name,
    role,
    userAgent: cleanText(ctx.req.headers?.['user-agent'], 200),
    updatedAt: FieldValue.serverTimestamp(),
    ...(snap.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
  }, { merge: true });
}

async function actionSubscribe(ctx, body) {
  const sub = validSubscription(body.subscription);
  const name = cleanText(body.name, 60) || 'Tanpa nama';
  const role = body.role === 'supervisor' ? 'supervisor' : 'staff';
  await saveSubscription(ctx, sub, name, role);
  return { ok: true };
}

// Dipanggil service worker saat browser mengganti langganan push secara otomatis.
async function actionResubscribe(ctx, body) {
  const sub = validSubscription(body.subscription);
  let name = 'Tanpa nama', role = 'staff';
  if (body.oldEndpoint) {
    const { db } = await ctx.getStore();
    const oldRef = db.collection('push_subscriptions').doc(sha256(String(body.oldEndpoint)));
    const old = await oldRef.get();
    if (old.exists) {
      ({ name = name, role = role } = old.data());
      await oldRef.delete();
    }
  }
  await saveSubscription(ctx, sub, name, role);
  return { ok: true };
}

// ------------------------------------------------------ kirim (staff)
async function actionSubmit(ctx, body) {
  const date = validDate(body.date);
  const name = requireName(body.name);
  const itemIds = Array.isArray(body.itemIds)
    ? [...new Set(body.itemIds.map(String).filter((id) => ITEM_ID_RE.test(id)))].slice(0, 100)
    : [];
  if (!itemIds.length) throw new HttpError(400, 'Daftar item Food Safety kosong.');

  const store = await ctx.getStore();
  const { db, FieldValue } = store;
  const ref = db.collection('audits').doc(date);
  const summary = await db.runTransaction(async (t) => {
    const snap = await t.get(ref);
    const data = snap.exists ? snap.data() : {};
    if (data.fsStatus === 'submitted') throw new HttpError(409, 'Food Safety tanggal ini sudah dikirim dan sedang menunggu approval.');
    if (data.fsStatus === 'approved') throw new HttpError(409, 'Food Safety tanggal ini sudah disetujui.');
    const fs = data.foodSafety || {};
    const missing = itemIds.filter((id) => fs[id]?.status !== 'ok' && fs[id]?.status !== 'not_ok');
    if (missing.length) throw new HttpError(400, `${missing.length} item Food Safety belum diisi.`, { missing });
    const noNote = itemIds.filter((id) => fs[id].status === 'not_ok' && !String(fs[id].note || '').trim());
    if (noNote.length) throw new HttpError(400, `${noNote.length} temuan belum diberi catatan.`, { noNote });
    const ok = itemIds.filter((id) => fs[id].status === 'ok').length;
    t.set(ref, {
      date,
      fsStatus: 'submitted',
      fsSubmittedBy: name,
      fsSubmittedAt: FieldValue.serverTimestamp(),
      fsApprovedBy: FieldValue.delete(),
      fsApprovedAt: FieldValue.delete(),
    }, { merge: true });
    return { ok, bad: itemIds.length - ok, total: itemIds.length, resubmit: data.fsStatus === 'returned' };
  });

  await logActivity(store, name, 'fs_submit',
    `${summary.resubmit ? 'Kirim ulang' : 'Kirim'} Food Safety ${date} untuk approval`, date);
  const push = await safePush(ctx, {
    event: 'fs_submitted',
    date,
    title: summary.resubmit ? 'Food Safety dikirim ulang' : 'Food Safety menunggu approval',
    body: `${name} mengirim Food Safety ${formatTanggal(date)}: ${summary.ok}/${summary.total} OK, ${summary.bad} temuan. Mohon dicek dan di-approve.`,
    tag: `fs-${date}`,
    url: `/?view=fsdash&date=${date}`,
  });
  return { ok: summary.ok, bad: summary.bad, total: summary.total, status: 'submitted', push };
}

// ------------------------------------- approve / kembalikan (supervisor)
async function actionReview(ctx, body, decision) {
  const date = validDate(body.date);
  const name = requireName(body.name);
  const note = decision === 'return' ? cleanText(body.note, 500, true) : '';
  if (decision === 'return' && !note) throw new HttpError(400, 'Tulis alasan pengembalian untuk staff.');

  const store = await ctx.getStore();
  await verifySupervisor(store, ctx.env, ctx.req, body.pin);
  const { db, FieldValue } = store;
  const ref = db.collection('audits').doc(date);
  const info = await db.runTransaction(async (t) => {
    const snap = await t.get(ref);
    const data = snap.exists ? snap.data() : {};
    if (data.fsStatus !== 'submitted') {
      throw new HttpError(409,
        data.fsStatus === 'approved' ? 'Food Safety tanggal ini sudah disetujui.'
          : data.fsStatus === 'returned' ? 'Food Safety tanggal ini sudah dikembalikan ke staff.'
            : 'Food Safety tanggal ini belum dikirim untuk approval.');
    }
    t.update(ref, decision === 'approve'
      ? { fsStatus: 'approved', fsApprovedBy: name, fsApprovedAt: FieldValue.serverTimestamp() }
      : { fsStatus: 'returned', fsReturnedBy: name, fsReturnedAt: FieldValue.serverTimestamp(), fsReturnNote: note });
    return { submittedBy: data.fsSubmittedBy || 'staff' };
  });

  const tanggal = formatTanggal(date);
  if (decision === 'approve') {
    await logActivity(store, name, 'fs_approve', `Approve Food Safety ${date}`, date);
    const push = await safePush(ctx, {
      event: 'fs_approved',
      date,
      title: 'Food Safety disetujui ✓',
      body: `${name} menyetujui Food Safety ${tanggal} (dikirim oleh ${info.submittedBy}).`,
      tag: `fs-${date}`,
      url: `/?view=fsdash&date=${date}`,
    });
    return { status: 'approved', push };
  }
  await logActivity(store, name, 'fs_return', `Kembalikan Food Safety ${date}: ${note}`, date);
  const push = await safePush(ctx, {
    event: 'fs_returned',
    date,
    title: 'Food Safety dikembalikan',
    body: `${name}: "${shorten(note, 120)}" (${tanggal}). Mohon diperbaiki lalu kirim ulang.`,
    tag: `fs-${date}`,
    url: `/?view=foodsafety&date=${date}`,
  });
  return { status: 'returned', push };
}

// --------------------------------------------------------------- handler
export function createHandler({ env, getStore, getWebpush }) {
  return async function handler(req, res) {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      if (req.method === 'GET') {
        if (url.searchParams.get('action') === 'config') {
          return sendJson(res, 200, { publicKey: env.VAPID_PUBLIC_KEY || null });
        }
        throw new HttpError(404, 'Aksi tidak dikenal.');
      }
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'GET, POST');
        throw new HttpError(405, 'Metode tidak didukung.');
      }
      const body = await readBody(req);
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Format data tidak valid.');

      const ctx = { env, req, getStore, getWebpush };
      let result;
      switch (body.action) {
        case 'supervisor-login':
          await verifySupervisor(await getStore(), env, req, body.pin);
          result = { ok: true, role: 'supervisor' };
          break;
        case 'subscribe': result = await actionSubscribe(ctx, body); break;
        case 'resubscribe': result = await actionResubscribe(ctx, body); break;
        case 'submit': result = await actionSubmit(ctx, body); break;
        case 'approve': result = await actionReview(ctx, body, 'approve'); break;
        case 'return': result = await actionReview(ctx, body, 'return'); break;
        default: throw new HttpError(400, 'Aksi tidak dikenal.');
      }
      return sendJson(res, 200, result);
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message, ...(err.extra || {}) });
      console.error('API /api/fs error:', err);
      return sendJson(res, 500, { error: 'Terjadi kesalahan di server. Coba lagi.' });
    }
  };
}

// ------------------------------------------- koneksi asli (dipakai Vercel)
let storePromise = null;
function realStore() {
  if (!storePromise) {
    storePromise = (async () => {
      const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
      if (!raw) throw new HttpError(503, 'Server belum siap: FIREBASE_SERVICE_ACCOUNT belum diisi di Vercel.');
      let serviceAccount;
      try {
        const text = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
        serviceAccount = JSON.parse(text);
      } catch {
        throw new HttpError(503, 'Server belum siap: isi FIREBASE_SERVICE_ACCOUNT bukan JSON yang valid.');
      }
      const { initializeApp, cert, getApps } = await import('firebase-admin/app');
      const { getFirestore, FieldValue } = await import('firebase-admin/firestore');
      const app = getApps().length ? getApps()[0] : initializeApp({ credential: cert(serviceAccount) });
      return { db: getFirestore(app), FieldValue };
    })();
    storePromise.catch(() => { storePromise = null; }); // coba lagi di permintaan berikutnya
  }
  return storePromise;
}

async function realWebpush() {
  const mod = await import('web-push');
  return mod.default ?? mod;
}

export default createHandler({ env: process.env, getStore: realStore, getWebpush: realWebpush });
