import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, limit, doc, setDoc, getDoc, serverTimestamp, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD2jSmyQEMtT75kh4WDvmPoQDgtnXHJvwg",
  authDomain: "hpm-284-audit.firebaseapp.com",
  projectId: "hpm-284-audit",
  storageBucket: "hpm-284-audit.firebasestorage.app",
  messagingSenderId: "978149013917",
  appId: "1:978149013917:web:03b6aacc8dfe8774749774",
  measurementId: "G-81EM9THMGY"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ===================== AUDIT DATA 2026 =====================
const FOOD_SAFETY_ITEMS = [
  {
    id: "fs_ph1", category: "Personal Hygiene",
    text: "Penampilan personil sesuai dengan standar grooming yang ditetapkan.",
    notes: "Standard grooming processing tidak boleh digunakan di toilet (batas depan pintu toilet dan tidak keluar pintu karyawan)."
  },
  {
    id: "fs_ph2", category: "Personal Hygiene",
    text: "Peralatan kebersihan diri (wastafel dan pendukungnya) tersedia, berfungsi dan dibersihkan. Sarana pendukung (sabun, tisu, pengering tangan, dll.) tersedia lengkap.",
    notes: "Amati apakah personil mematuhi teknik mencuci tangan yang baik."
  },
  {
    id: "fs_ph3", category: "Personal Hygiene",
    text: "Personil yang melakukan processing tidak diperbolehkan menggunakan perhiasan apapun.",
    notes: ""
  },
  {
    id: "fs_ph4", category: "Personal Hygiene",
    text: "Wajib disediakan pengering tangan/tissue di area processing.",
    notes: ""
  },
  {
    id: "fs_ph5", category: "Personal Hygiene",
    text: "Terdapat petunjuk cara cuci tangan yang baik dan benar di area processing.",
    notes: ""
  },
  {
    id: "fs_tt1", category: "Time & Temperature",
    text: "Periksa ketepatan waktu dari pengisian kartu suhu.",
    notes: "Pemeriksaan suhu tidak diperbolehkan dilakukan saat proses defrosting."
  },
  {
    id: "fs_tt2", category: "Time & Temperature",
    text: "Periksa kesesuaian suhu aktual produk di gudang dan area terhadap standar.",
    notes: "Suhu standar minimal: Chiller 0–4°C, Frozen -18°C. Jika suhu tidak sesuai, wajib disertai alasan serta action plan yang akan dilakukan."
  },
  {
    id: "fs_cd1", category: "Cleaning & Desinfection",
    text: "Periksa secara visual apakah infrastruktur terkait (lantai, dinding, kaca, langit-langit, pintu, curtain, dll.) dalam kondisi baik dan bersih.",
    notes: "Semua curtain wajib overlapping (tidak ada celah terbuka)."
  },
  {
    id: "fs_cd2", category: "Cleaning & Desinfection",
    text: "Periksa apakah lemari pendingin dalam kondisi baik dan bersih.",
    notes: ""
  },
  {
    id: "fs_cd3", category: "Cleaning & Desinfection",
    text: "Periksa apakah peralatan (pisau, meja, talenan, kontainer) yang tidak digunakan dalam kondisi bersih, siap pakai dan disimpan dalam tempatnya.",
    notes: ""
  },
  {
    id: "fs_cd4", category: "Cleaning & Desinfection",
    text: "Periksa apakah mesin dan peralatan dibersihkan secara teratur sesudah pemakaian, dan apakah sabun yang digunakan sesuai dengan ketentuan.",
    notes: "Wajib menggunakan tempat sampah tertutup di area processing."
  },
  {
    id: "fs_cd5", category: "Cleaning & Desinfection",
    text: "Periksa apakah alat dan bahan kebersihan tersedia, lengkap dan disimpan pada tempatnya.",
    notes: "Terdapat addressing chemical di area processing."
  },
  {
    id: "fs_cc1", category: "Cross Contamination",
    text: "Apakah tempat sampah tersedia di tempat yang sesuai dan dalam kondisi bersih, tertutup, serta tidak berbau. Periksa apakah lantai di area dalam kondisi bersih dan kering.",
    notes: ""
  },
  {
    id: "fs_cc2", category: "Cross Contamination",
    text: "Periksa apakah peralatan yang sesuai digunakan saat bersentuhan dengan item yang bisa langsung dikonsumsi (sarung tangan, penjepit, dll.), serta bahwa peralatan tersebut dalam kondisi bersih.",
    notes: ""
  },
  {
    id: "fs_cc3", category: "Cross Contamination",
    text: "Periksa apakah ada barang yang tidak diperbolehkan berada di area penyimpanan, proses dan pajang.",
    notes: "Penyimpanan untuk produk seafood di gudang wajib pada posisi paling bawah dan dalam kondisi tertutup."
  },
  {
    id: "fs_pq1", category: "Product Quality",
    text: "Periksa apakah setiap barang memiliki tanggal kadaluarsa, tanggal buka kemasan, dan atau tanggal maksimum pemakaian.",
    notes: ""
  },
  {
    id: "fs_pq2", category: "Product Quality",
    text: "Periksa apakah bahan mentah dan matang disimpan dalam tempat yang terpisah.",
    notes: ""
  },
  {
    id: "fs_pq3", category: "Product Quality",
    text: "Periksa apakah setiap bahan/barang dalam kondisi terlindungi (plastik wrap, tempat tertutup lainnya). Periksa apakah bahan/barang diletakkan bersentuhan langsung dengan lantai.",
    notes: ""
  },
  {
    id: "fs_pq4", category: "Product Quality",
    text: "Periksa apakah ada barang dengan kualitas tidak layak jual.",
    notes: "Barang tidak layak jual harus diletakkan di luar area barang diskon karena kualitas."
  }
];

const AUDIT_CATEGORIES = [
  {
    id: "customer_pov",
    name: "Customer Point of View",
    items: [
      {
        id: "cpv1", label: "Expired Items", points: 8,
        text: "Tidak boleh ada barang yang sudah melewati/memasuki tanggal kadaluarsa/Best before/used date, masih berada di rak pajangan.",
        notes: "Jika terdapat item dengan tanggal expired di hari yang sama dengan tanggal kunjungan (hari-H), maka masih mendapatkan poin full. Selain itu, poin akan nol."
      },
      {
        id: "cpv2", label: "Konsistensi Kontrol Preventif Expired", points: 5,
        text: "Pastikan konsistensi penerapan kontrol preventif item expired.",
        notes: "Sample: 10 kali kontrol terakhir (harian/mingguan/bulanan). Pastikan dengan Store Manager bagaimana kontrol di toko dan cara memastikan kontrol tersebut berjalan. Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      },
      {
        id: "cpv3", label: "Selisih Harga POS vs Tagging (>) >Rp500", points: 5,
        text: "Tidak boleh ada selisih harga POS vs tagging lebih dari Rp500 (harga di POS lebih mahal dari tagging).",
        notes: "Sample: 400 item (Hypermart). Waktu start pemeriksaan di atas jam 14:00 waktu lokal. Take out pemeriksaan item konsinyasi. Promo katalog menjadi temuan di hari ke-3 promo."
      },
      {
        id: "cpv4", label: "Selisih Harga POS vs Tagging (>) <Rp500", points: 3,
        text: "Tidak boleh ada selisih harga POS vs tagging kurang dari Rp500 (harga di POS lebih mahal dari tagging).",
        notes: "Sample: 400 item (Hypermart). Waktu start pemeriksaan di atas jam 14:00 waktu lokal."
      },
      {
        id: "cpv5", label: "Selisih Harga POS vs Tagging (<)", points: 2,
        text: "Tidak boleh ada selisih harga POS vs tagging (harga di POS lebih murah dari tagging).",
        notes: "Sample: 400 item (Hypermart). Waktu start pemeriksaan di atas jam 14:00 waktu lokal."
      },
      {
        id: "cpv6", label: "Kelengkapan Label Harga - Sembako", points: 3,
        text: "Semua produk sembako di pajangan sudah terpasang price card/POP/label.",
        notes: "Sembako: Beras ≤5kg harga <100.000 | Minyak goreng sawit | Mie instan non premium | Gula pasir non premium | Susu UHT max 1L | Telur ayam non omega (curah). Poin 3: 0–5 label shelving hilang. Poin 2: 6–10 label shelving hilang. Poin 1: 11–15 label shelving hilang. Poin 0: >15 label shelving hilang."
      },
      {
        id: "cpv7", label: "Kelengkapan Label Harga - Non Sembako", points: 3,
        text: "Semua produk non-sembako di pajangan sudah terpasang price card/POP/label.",
        notes: "Waktu start pemeriksaan di atas jam 14:00 waktu lokal. Poin 2: 0–10 label shelving hilang. Poin 1: 11–20 label shelving hilang. Poin 0.5: 21–30 label shelving hilang. Poin 0: >30 label shelving hilang."
      },
      {
        id: "cpv8", label: "Konsistensi Kontrol Preventif Price Accuracy", points: 3,
        text: "Pastikan konsistensi penerapan kontrol preventif price accuracy (selisih harga).",
        notes: "Sample: 10 kali kontrol terakhir. Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      },
      {
        id: "cpv9", label: "Food Safety Checklist", points: 10,
        text: "Semua poin Food Safety checklist terpenuhi sesuai standar 2026.",
        notes: "Refer to Food Safety tab. Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC.",
        isFoodSafetyLink: true
      }
    ]
  },
  {
    id: "cash_mgmt",
    name: "Cash Management",
    items: [
      {
        id: "cm1", label: "Sidak Kas, Voucher, PKLL & Petty Cash", points: 9,
        text: "Periksa kesesuaian dan akurasi uang brankas, voucher, PKLL & petty cash terhadap data FAD di SSO.",
        notes: "Sub-proses: Brankas sidak+proses (40%) | Voucher (5%) | Proses voucher (10%) | Petty cash (15%) | Proses petty cash (15%) | PKLL sidak+proses (15%). Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      },
      {
        id: "cm2", label: "Buka-Tutup Register & Form-18", points: 2,
        text: "Periksa kelengkapan buka-tutup register (fisik dokumen, waktu buka & tutup, akurasi nilai, TTD, nama, tanggal) dan penyimpanan file soft-copy form-18.",
        notes: "Sample: 7 hari berturut-turut (max 3 bulan sebelum periode audit). Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      },
      {
        id: "cm3", label: "Proses Penghitungan Uang & Pick Up", points: 5,
        text: "Periksa kesesuaian proses penghitungan uang penjualan dan proses pick up (proses & kelengkapan dokumentasi).",
        notes: "Sample: 7x proses pick up (random, max 3 bulan sebelum periode audit). Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      },
      {
        id: "cm4", label: "Unusual Transaction", points: 3,
        text: "Periksa kelengkapan dokumentasi unusual transaction (TTD, nama, tanggal, struk refund RAS, jam cetak dokumen, alamat POS wajib tercetak).",
        notes: "Sample: 7 hari berturut-turut (max 3 bulan sebelum periode audit). Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      }
    ]
  },
  {
    id: "akurasi_persediaan",
    name: "Akurasi Persediaan",
    items: [
      {
        id: "ap1", label: "Cek Fisik vs SOH", points: 7,
        text: "Tidak ada quantity item yang selisih antara fisik dan WSOH dan tidak ada SOH minus.",
        notes: "Sample: 50 item random. Tambahan 2026: Store Manager wajib TTD di BA hasil perhitungan. Hasil perhitungan selesai di hari penghitungan. Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      }
    ]
  },
  {
    id: "penerimaan_barang",
    name: "Penerimaan Barang",
    items: [
      {
        id: "pb1", label: "Proses Penerimaan Barang", points: 4,
        text: "Lakukan pengamatan atas proses penerimaan dan pastikan sesuai dengan SOP.",
        notes: "Penilaian: Ya/Tidak (Y/N)."
      },
      {
        id: "pb2", label: "Kelengkapan Dokumentasi Penerimaan", points: 3,
        text: "Kelengkapan dokumentasi penerimaan barang (PO, RAR, RGN, Form Keberterimaan Barang Fresh, dll.) disertai TTD pihak terkait sesuai SOP. Cek pemasangan poster form keberterimaan di area XPDC.",
        notes: "Sample: 7 hari berturut-turut (max 3 bulan sebelum periode audit). Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      }
    ]
  },
  {
    id: "penjualan_b2b",
    name: "Penjualan B2B",
    items: [
      {
        id: "b2b1", label: "Administrasi B2B", points: 2,
        text: "Kelengkapan TTD, nama & tanggal. TTD Store Manager di struk pembelian. Bukti konfirmasi transfer (e-mail). Kesalahan penulisan logbook. Kelengkapan lampiran (Foto STNK & KTP pengambil).",
        notes: "Sample: Opsi-1: Min. 20 ID transaksi (random) | Opsi-2: Total transaksi Net Sales Rp250 juta (all). Jika tidak tercapai, poin pindah ke receiving (masing-masing 3 poin). Sample max 3 bulan sebelum audit. Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      },
      {
        id: "b2b2", label: "Non-Administrasi B2B", points: 4,
        text: "Pastikan: tidak ada pengeluaran barang sebelum transaksi, barang tercatat, didampingi PIC, tidak ada kesalahan pengeluaran barang, penyimpanan B2B tidak tercampur, tidak ditransfer karyawan.",
        notes: "Penyimpanan B2B max 1 minggu setelah transaksi (Optional). Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      }
    ]
  },
  {
    id: "barang_rusak",
    name: "Barang Rusak & PH0",
    items: [
      {
        id: "br1", label: "Dokumen & Proses Pemusnahan Barang", points: 2,
        text: "Kesesuaian daftar barang rusak terhadap fisik. Kelengkapan dokumen terkait dan ditandatangani pihak terkait sesuai SOP. Untuk pemusnahan item >Rp1 juta, pastikan ketersediaan dokumentasi yang disyaratkan.",
        notes: "Sample: 7 hari random. Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      }
    ]
  },
  {
    id: "barang_retur",
    name: "Barang Retur",
    items: [
      {
        id: "bret1", label: "Kesesuaian Fisik Retur", points: 1,
        text: "Berdasarkan sampel acak min. 7 dokumen retur, pastikan kesesuaian dan kelengkapan fisik barang terhadap daftar retur.",
        notes: "Sample: 7 dokumen random. Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      }
    ]
  },
  {
    id: "k3",
    name: "K3 (Kesehatan & Keselamatan Kerja)",
    items: [
      {
        id: "k3_1", label: "APD & Grease Trap", points: 2,
        text: "Pastikan tersedia, kondisi baik dan digunakan sesuai peruntukannya: (a) Cold jacket, (b) Boot, (c) Grease trap. Cek availability stock di gudang toko.",
        notes: "Penilaian: Ya/Tidak (Y/N)."
      },
      {
        id: "k3_2", label: "Pintu Darurat & Jalur Evakuasi", points: 2,
        text: "Pintu darurat tersedia, dapat digunakan dan aman dari penghalang. Kunci pintu darurat tersedia dan diamankan dekat pintu. Penanda jalur evakuasi tersedia di tempat strategis.",
        notes: "Penilaian: Ya/Tidak (Y/N)."
      },
      {
        id: "k3_3", label: "APAR & Hydrant", points: 2,
        text: "APAR dan hydrant tersedia sesuai layout. APAR tidak terhalang, mudah dijangkau, di atas alas. APAR tidak kadaluarsa, tidak kosong, tekanan sesuai. Nozzle pipa hydrant terpasang lengkap. Checklist APAR & hydrant wajib diisi lengkap.",
        notes: "Penilaian: Ya/Tidak (Y/N)."
      },
      {
        id: "k3_4", label: "Ketertiban Gudang & Kelistrikan", points: 2,
        text: "Gudang disusun rapi sesuai kategori. Barang tidak melebihi kapasitas, tidak miring, tidak berbahaya, tidak langsung di lantai. Sambungan listrik aman, tidak melebihi kapasitas. Sisi atas cooler/coldroom tidak ada barang. Ruang gas tidak berbau/bocor.",
        notes: "Penilaian: Ya/Tidak (Y/N)."
      },
      {
        id: "k3_5", label: "Ruang Kompresor, Genset & Panel", points: 2,
        text: "Tidak ada barang diletakkan dalam ruang kompresor, genset, panel.",
        notes: "Untuk yang tidak ada ruangan teknisi, penyimpanan menggunakan lemari/kabinet. Penilaian: Ya/Tidak (Y/N)."
      }
    ]
  },
  {
    id: "security",
    name: "Security",
    items: [
      {
        id: "sec1", label: "Keamanan Restricted Area", points: 2,
        text: "Pastikan seluruh akses ke toko, kantor dan gudang diawasi, diamankan dan dibatasi hanya untuk orang yang berkepentingan.",
        notes: "Restricted area: 1. EDP. 2. Brankas. 3. XPDC (Batas supplier & Office). 4. CCTV. Skor: 4 area aman = AC | 3 area = NI | 2 area = SIN | 0–1 area = WC."
      },
      {
        id: "sec2", label: "CCTV & DVR", points: 1,
        text: "Pastikan CCTV dan DVR berfungsi normal, merekam dan diarahkan ke area yang sudah ditentukan. Setiap CCTV/DVR rusak sudah dilakukan follow up ke Risk Management HO (Ariyanto) dan diajukan via sistem.",
        notes: "Skor: >75% = AC | 65.1–75% = NI | 50.1–65% = SIN | ≤50% = WC."
      },
      {
        id: "sec3", label: "CCTV Area E-Commerce", points: 1,
        text: "Ketersediaan dan kondisi CCTV di area e-commerce berfungsi dengan baik.",
        notes: "Penilaian: Ya/Tidak (Y/N)."
      }
    ]
  },
  {
    id: "ecommerce",
    name: "E-Commerce",
    items: [
      {
        id: "eco1", label: "Akurasi Picking & Packing", points: 2,
        text: "Akurasi proses picking dan packing untuk transaksi ecommerce sesuai standar.",
        notes: "Sample: 2 transaksi. Penilaian: Ya/Tidak (Y/N)."
      }
    ]
  }
];

// Total poin semua item Point SA = 100. Item "Food Safety Checklist" (cpv9) tidak diisi ✓/✗:
// poinnya dihitung otomatis dari skor Food Safety (lihat itemPoints). Item lain diisi manual.
const SA_ITEMS = AUDIT_CATEGORIES.flatMap(c => c.items);
const SA_MANUAL_ITEMS = SA_ITEMS.filter(i => !i.isFoodSafetyLink);
const isAutoItem = (id) => SA_ITEMS.some(i => i.id === id && i.isFoodSafetyLink);

// ===================== STATE =====================
let currentUser = null;
let checklistData = {};
let foodSafetyData = {};
let activeView = 'checklist'; // checklist | foodsafety | dashboard | log
let activeCatFilter = 'all';
let isOnline = navigator.onLine;
let todayDocId = getTodayId();

// --- Food Safety: approval & notifikasi ---
const STAFF_PIN = 'hpm284';
let currentRole = 'staff';          // 'staff' | 'supervisor'
let supervisorPin = null;           // hanya disimpan di memori, dipakai saat approve
let fsMeta = readFsMetaLocal();     // status alur Food Safety hari ini (fsStatus, fsSubmittedBy, ...)
let fsPending = readFsPending();    // perubahan Food Safety yang belum tersimpan ke server
let fsSaveTimer = null;
let fsRenderDeferred = false;
let fsDashDocs = null;              // data audit 30 hari terakhir untuk dashboard Food Safety
let fsDashDeferred = false;
let fsChartRows = [];
let pendingDeepLink = readDeepLink();

// --- Point SA: simpan per item, tanggal & offline (v8) ---
let saPending = readSaPending();    // perubahan Point SA yang belum tersimpan ke server
let saSaveTimer = null;
let saRenderDeferred = false;
let saSubmitArmedUntil = 0;         // KIRIM ditekan dua kali bila masih ada item kosong
let unsubToday = null;              // pendengar realtime laporan hari ini
let dayChanging = false;
let oldPendingJob = null;
let deferredRenderTimer = null;

function getTodayId() {
  return toDateId(new Date());
}
function toDateId(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function formatDate(d) {
  return new Intl.DateTimeFormat('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' }).format(d);
}
function formatTime(ts) {
  if (!ts) return '-';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return new Intl.DateTimeFormat('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }).format(d);
}

window.addEventListener('online', () => { isOnline = true; updateOnlineStatus(); syncOfflineData(); });
window.addEventListener('offline', () => { isOnline = false; updateOnlineStatus(); });

// ===================== LOGIN =====================
window.togglePin = function() {
  const inp = document.getElementById('input-pin');
  inp.type = inp.type === 'password' ? 'text' : 'password';
};

window.doLogin = async function() {
  const name = document.getElementById('input-name').value.trim().slice(0, 60);
  const pin = document.getElementById('input-pin').value.trim();
  const err = document.getElementById('login-error');
  const showErr = (msg) => { err.textContent = msg; err.classList.remove('hidden'); };
  if (!name) { showErr('Nama tidak boleh kosong.'); return; }

  let role = null;
  if (pin === STAFF_PIN) {
    role = 'staff';
  } else if (pin) {
    // Bukan PIN staff: periksa sebagai PIN supervisor di server (PIN supervisor tidak ada di kode ini).
    const btn = document.querySelector('.btn-login');
    const btnLabel = btn.querySelector('span');
    btn.disabled = true;
    btnLabel.textContent = 'MEMERIKSA...';
    try {
      const r = await callFsApi('supervisor-login', { pin });
      if (r.ok === true && r.role === 'supervisor') role = 'supervisor';
    } catch (e) {
      if (e.status === 401 || e.status === 400) { showErr('PIN tidak valid. Coba lagi.'); }
      else { showErr(e.message || 'Server tidak bisa dihubungi. Periksa koneksi lalu coba lagi.'); }
      return;
    } finally {
      btn.disabled = false;
      btnLabel.textContent = 'MASUK';
    }
  }
  if (!role) { showErr('PIN tidak valid. Coba lagi.'); return; }

  await checkDayChange();
  err.classList.add('hidden');
  currentUser = name;
  currentRole = role;
  supervisorPin = role === 'supervisor' ? pin : null;
  document.getElementById('topbar-name').textContent = name;
  document.getElementById('topbar-role').classList.toggle('hidden', role !== 'supervisor');
  // Tidak ditunggu: tanpa sinyal, pencatatan log baru terkirim setelah online, dan login tidak boleh macet.
  logActivity(name, 'login', role === 'supervisor' ? 'Masuk sebagai supervisor' : 'Masuk ke sistem');
  await loadTodayData();
  fsLastSeenStatus = fsMeta.fsStatus || 'draft';
  document.getElementById('screen-login').classList.remove('active');
  document.getElementById('screen-app').classList.add('active');
  const link = pendingDeepLink;
  pendingDeepLink = null;
  fsDashFocusDate = link ? link.date : null;
  showScreen(link ? link.view : 'checklist');
  updateOnlineStatus();
  updateFsNavBadge();
  initPushForUser();
};

window.doLogout = function() {
  currentUser = null; checklistData = {}; foodSafetyData = {};
  currentRole = 'staff'; supervisorPin = null; fsDashDocs = null; fsLastSeenStatus = null;
  document.getElementById('topbar-role').classList.add('hidden');
  document.getElementById('notif-banner').classList.add('hidden');
  document.getElementById('nav-foodsafety').classList.remove('has-badge');
  document.getElementById('screen-app').classList.remove('active');
  document.getElementById('screen-login').classList.add('active');
  document.getElementById('input-name').value = '';
  document.getElementById('input-pin').value = '';
};

document.getElementById('input-pin').addEventListener('keydown', e => { if (e.key === 'Enter') window.doLogin(); });

// ===================== LOAD DATA =====================
async function loadTodayData() {
  const dayId = todayDocId;
  checklistData = readLocalJson(`audit_sa_${dayId}`);
  foodSafetyData = readLocalJson(`audit_fs_${dayId}`);
  if (isOnline) {
    try {
      // Sinyal lemah: tunggu server paling lama 6 detik, selebihnya pakai data yang tersimpan di HP.
      const snap = await withTimeout(getDoc(doc(db, 'audits', dayId)), 6000);
      if (dayId === todayDocId && snap.exists()) {
        const data = snap.data();
        checklistData = data.items || {};
        foodSafetyData = data.foodSafety || {};
        applyFsMeta(data);
      }
    } catch(e) { console.warn('Load error:', e); }
  }
  applySaPending();
  applyFsPending();
  saveLocalCopies();
  renderChecklist();
  renderFoodSafety();
  updateProgress();
  flushSaSave();
  flushFsSave();
  flushOldPending();
}

function startRealtimeSync() {
  // Tetap dipasang walau sedang offline: Firebase menyambung sendiri begitu sinyal kembali.
  if (unsubToday) { unsubToday(); unsubToday = null; }
  const dayId = todayDocId;
  unsubToday = onSnapshot(doc(db, 'audits', dayId), (snap) => {
    if (dayId !== todayDocId || !snap.exists()) return;
    const data = snap.data();
    checklistData = data.items || {};
    foodSafetyData = data.foodSafety || {};
    applyFsMeta(data);
    applySaPending();
    applyFsPending();
    saveLocalCopies();
    renderChecklistSafe();
    renderFoodSafetySafe();
    updateProgress();
    onFsDataChanged();
  }, (err) => console.warn('Realtime error:', err));
}

// ===================== RENDER CHECKLIST (Point SA) =====================
function renderChecklist() {
  saRenderDeferred = false;
  const body = document.getElementById('checklist-body');
  const tabs = document.getElementById('category-tabs');
  if (!body || !tabs) return;

  tabs.innerHTML = `<button class="cat-tab ${activeCatFilter==='all'?'active':''}" onclick="filterCategory('all')">Semua</button>`
    + AUDIT_CATEGORIES.map(cat => `<button class="cat-tab ${activeCatFilter===cat.id?'active':''}" onclick="filterCategory('${cat.id}')">${esc(cat.name)}</button>`).join('');

  const cats = activeCatFilter === 'all' ? AUDIT_CATEGORIES : AUDIT_CATEGORIES.filter(c => c.id === activeCatFilter);
  let html = '';
  // Semua teks dari database disaring dengan esc() supaya tidak bisa menjalankan kode.
  cats.forEach(cat => {
    const totalPts = cat.items.reduce((s,i) => s + i.points, 0);
    html += `<div class="section-label">${esc(cat.name)} <span class="section-pts">${totalPts} poin</span></div>`;
    cat.items.forEach(item => {
      if (item.isFoodSafetyLink) { html += autoItemHtml(item); return; }
      const state = checklistData[item.id] || {};
      const isOk = state.status === 'ok';
      const isNo = state.status === 'not_ok';
      const note = state.note || '';
      html += `
        <div class="audit-item ${isOk?'ok':isNo?'not-ok':''}" id="item-${item.id}">
          <div class="audit-item-top">
            <div class="audit-text">
              <div class="item-header">
                <span class="item-label">${esc(item.label)}</span>
                <span class="item-points">${item.points} poin</span>
              </div>
              <div class="item-desc">${esc(item.text)}</div>
              ${item.notes ? `<div class="item-notes"><span class="notes-icon">📋</span> ${esc(item.notes)}</div>` : ''}
              ${state.updatedBy ? `<div class="item-updater">✓ ${esc(state.updatedBy)}</div>` : ''}
            </div>
            <div class="toggle-group">
              <button class="toggle-btn ok-btn ${isOk?'selected':''}" onclick="setStatus('${item.id}','ok','sa')" aria-label="OK">✓</button>
              <button class="toggle-btn no-btn ${isNo?'selected':''}" onclick="setStatus('${item.id}','not_ok','sa')" aria-label="Temuan">✗</button>
            </div>
          </div>
          ${isNo ? `<textarea class="note-input" placeholder="Catatan temuan..." rows="2" maxlength="500" oninput="setNote('${item.id}', this.value, 'sa')">${esc(note)}</textarea>` : ''}
        </div>`;
    });
  });
  body.innerHTML = html;
}

// Kartu "Food Safety Checklist" (cpv9): tidak ada tombol ✓/✗, poinnya diambil dari skor Food Safety.
function autoItemHtml(item) {
  const s = fsStats({ foodSafety: foodSafetyData });
  const pts = itemPoints(item, checklistData, foodSafetyData);
  return `
        <div class="audit-item auto" id="item-${item.id}">
          <div class="audit-item-top">
            <div class="audit-text">
              <div class="item-header">
                <span class="item-label">${esc(item.label)}</span>
                <span class="item-points">${item.points} poin</span>
              </div>
              <div class="item-desc">${esc(item.text)}</div>
              ${item.notes ? `<div class="item-notes"><span class="notes-icon">📋</span> ${esc(item.notes)}</div>` : ''}
              <div class="item-auto">${s.hasData
                ? `<span>Skor Food Safety <b>${s.pct}%</b></span> ${fsGradeBadge(s)}<span class="item-auto-sub">${s.ok} dari ${s.total} item OK · poin dihitung otomatis</span>`
                : '<span>Food Safety hari ini belum diisi</span><span class="item-auto-sub">Poin dihitung otomatis setelah Food Safety diisi</span>'}</div>
              <button class="btn-fs-link" onclick="showScreen('foodsafety')">→ Buka Food Safety Checklist</button>
            </div>
            <div class="auto-score" aria-label="${pts} dari ${item.points} poin, dihitung otomatis">
              <b style="color:${s.hasData ? s.grade.color : 'var(--text3)'}">${pts}<small>/${item.points}</small></b>
              <span>OTOMATIS</span>
            </div>
          </div>
        </div>`;
}

// Jangan gambar ulang Point SA saat seseorang sedang mengetik catatan (teksnya bisa hilang).
function renderChecklistSafe() {
  if (document.activeElement?.closest?.('#checklist-body textarea')) {
    saRenderDeferred = true;
    watchDeferredRenders();
    return;
  }
  renderChecklist();
}

// ===================== RENDER FOOD SAFETY =====================
function renderFoodSafety() {
  fsRenderDeferred = false;
  const body = document.getElementById('fs-body');
  if (!body) return;

  const locked = !fsCanEdit();
  const categories = [...new Set(FOOD_SAFETY_ITEMS.map(i => i.category))];
  let html = '';

  categories.forEach(cat => {
    const items = FOOD_SAFETY_ITEMS.filter(i => i.category === cat);
    html += `<div class="section-label">${esc(cat)}</div>`;
    items.forEach(item => {
      const state = foodSafetyData[item.id] || {};
      const isOk = state.status === 'ok';
      const isNo = state.status === 'not_ok';
      const note = state.note || '';
      html += `
        <div class="audit-item ${isOk?'ok':isNo?'not-ok':''} ${locked?'locked':''}" id="item-${item.id}">
          <div class="audit-item-top">
            <div class="audit-text">
              <div class="item-header">
                <span class="item-label">${esc(cat)}</span>
              </div>
              <div class="item-desc">${esc(item.text)}</div>
              ${item.notes ? `<div class="item-notes"><span class="notes-icon">📋</span> ${esc(item.notes)}</div>` : ''}
              ${state.updatedBy ? `<div class="item-updater">✓ ${esc(state.updatedBy)}</div>` : ''}
            </div>
            <div class="toggle-group">
              <button class="toggle-btn ok-btn ${isOk?'selected':''}" onclick="setStatus('${item.id}','ok','fs')" aria-label="OK" ${locked?'disabled':''}>✓</button>
              <button class="toggle-btn no-btn ${isNo?'selected':''}" onclick="setStatus('${item.id}','not_ok','fs')" aria-label="Temuan" ${locked?'disabled':''}>✗</button>
            </div>
          </div>
          ${isNo ? `<textarea class="note-input" placeholder="Catatan temuan (wajib sebelum dikirim)..." rows="2" maxlength="500" oninput="setNote('${item.id}', this.value, 'fs')" ${locked?'readonly':''}>${esc(note)}</textarea>` : ''}
        </div>`;
    });
  });
  body.innerHTML = html;
  renderFsStatus();
}

// Jangan gambar ulang checklist saat seseorang sedang mengetik catatan (teksnya bisa hilang).
function renderFoodSafetySafe() {
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#fs-body textarea')) {
    fsRenderDeferred = true;
    renderFsStatus();
    watchDeferredRenders();
    return;
  }
  renderFoodSafety();
}

window.filterCategory = function(catId) {
  activeCatFilter = catId;
  renderChecklist();
};

// ===================== SET STATUS =====================
window.setStatus = function(itemId, status, type) {
  if (type !== 'fs' && isAutoItem(itemId)) return; // cpv9 dihitung otomatis dari Food Safety
  if (type === 'fs' && !fsCanEdit()) { showToast(fsLockedMessage(), 'error'); return; }
  const data = type === 'fs' ? foodSafetyData : checklistData;
  if (!data[itemId]) data[itemId] = {};
  data[itemId].status = data[itemId].status === status ? null : status;
  data[itemId].updatedBy = currentUser;
  data[itemId].updatedAt = new Date().toISOString();
  if (status === 'ok') data[itemId].note = '';
  if (type === 'fs') {
    foodSafetyData = data;
    queueFsSave(itemId);
    renderFoodSafety();
    if (data[itemId].status === 'not_ok' && !data[itemId].note) {
      document.querySelector(`#item-${itemId} textarea`)?.focus();
    }
  } else {
    checklistData = data;
    queueSaSave(itemId);
    renderChecklist();
  }
  updateProgress();
};

window.setNote = function(itemId, note, type) {
  if (type !== 'fs' && isAutoItem(itemId)) return;
  if (type === 'fs' && !fsCanEdit()) return;
  const data = type === 'fs' ? foodSafetyData : checklistData;
  if (!data[itemId]) data[itemId] = {};
  data[itemId].note = note;
  if (type === 'fs') {
    foodSafetyData = data;
    queueFsSave(itemId);
  } else {
    checklistData = data;
    queueSaSave(itemId);
  }
};

// Point SA dan Food Safety disimpan otomatis per item (lihat queueSaSave & queueFsSave):
// hanya item yang berubah yang dikirim, jadi isian staff lain tidak tertimpa
// dan status laporan yang sudah dikirim tidak berubah menjadi "draft".

// ===================== PROGRESS =====================
function updateProgress() {
  // cpv9 tidak dihitung sebagai item yang diisi: nilainya otomatis dari item Food Safety.
  const filledSA = SA_MANUAL_ITEMS.filter(i => checklistData[i.id]?.status).length;
  const filledFS = FOOD_SAFETY_ITEMS.filter(i => foodSafetyData[i.id]?.status).length;
  const total = SA_MANUAL_ITEMS.length + FOOD_SAFETY_ITEMS.length;
  const filled = filledSA + filledFS;
  const pct = total > 0 ? Math.round((filled/total)*100) : 0;

  const ringPct = document.getElementById('ring-pct');
  const ringFill = document.getElementById('ring-fill');
  if (ringPct) ringPct.textContent = pct + '%';
  if (ringFill) ringFill.style.strokeDashoffset = 138.2 - (pct/100)*138.2;

  const submitCount = document.getElementById('submit-count');
  if (submitCount) submitCount.textContent = `${filled} dari ${total} item diisi`;

  const fsPct = document.getElementById('fs-ring-pct');
  const fsFill = document.getElementById('fs-ring-fill');
  if (fsPct) fsPct.textContent = Math.round((filledFS/FOOD_SAFETY_ITEMS.length)*100) + '%';
  if (fsFill) fsFill.style.strokeDashoffset = 138.2 - (filledFS/FOOD_SAFETY_ITEMS.length)*138.2;
}

// ===================== SUBMIT =====================
const SA_SUBMIT_HTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg> KIRIM`;

window.submitChecklist = async function() {
  const btn = document.getElementById('btn-submit');
  if (!currentUser || btn.disabled) return;
  const active = document.activeElement;
  if (active && active.classList && active.classList.contains('note-input')) active.blur();

  // Cegah laporan kosong; kalau baru sebagian terisi, KIRIM harus ditekan sekali lagi.
  // cpv9 tidak ikut dihitung karena poinnya otomatis dari Food Safety.
  const allSA = SA_MANUAL_ITEMS;
  const missing = allSA.filter(i => !['ok', 'not_ok'].includes(checklistData[i.id]?.status));
  if (missing.length === allSA.length) {
    showToast('⚠ Point SA belum diisi sama sekali. Isi dulu sebelum dikirim.', 'error');
    highlightSaItem(missing[0].id);
    return;
  }
  if (missing.length && Date.now() > saSubmitArmedUntil) {
    saSubmitArmedUntil = Date.now() + 6000;
    showToast(`⚠ ${missing.length} dari ${allSA.length} item belum diisi. Tekan KIRIM sekali lagi untuk tetap mengirim.`, 'error');
    highlightSaItem(missing[0].id);
    btn.innerHTML = `${SA_SUBMIT_HTML.replace(' KIRIM', ' TETAP KIRIM?')}`;
    setTimeout(() => { if (!btn.disabled && Date.now() >= saSubmitArmedUntil) btn.innerHTML = SA_SUBMIT_HTML; }, 6100);
    return;
  }
  saSubmitArmedUntil = 0;

  btn.disabled = true;
  btn.innerHTML = `<div class="spinner" style="width:16px;height:16px;border-width:2px;"></div> MENGIRIM...`;
  try {
    if (!isOnline) throw new Error('Tidak ada koneksi. Hubungkan ke internet lalu coba lagi.');
    await flushSaSave();
    if (Object.keys(saPending).length) throw new Error('Perubahan belum tersimpan ke server. Coba kirim lagi.');
    // Hanya status yang ditulis: isian item sudah tersimpan per item, jadi isian staff lain tidak tertimpa.
    await setDoc(doc(db, 'audits', todayDocId), {
      date: todayDocId, submittedBy: currentUser, submittedAt: serverTimestamp(), status: 'submitted'
    }, { merge: true });
    logActivity(currentUser, 'submit', `Laporan audit ${todayDocId} berhasil dikirim`);
    const filled = allSA.length - missing.length + FOOD_SAFETY_ITEMS.filter(i => foodSafetyData[i.id]?.status).length;
    const issues = allSA.filter(i => checklistData[i.id]?.status === 'not_ok').length + FOOD_SAFETY_ITEMS.filter(i => foodSafetyData[i.id]?.status === 'not_ok').length;
    openModal('LAPORAN TERKIRIM',
      `Dikirim oleh: <strong>${esc(currentUser)}</strong><br>${formatDate(new Date())}<br><br>✓ ${filled} item diverifikasi &nbsp;|&nbsp; ✗ ${issues} temuan`);
  } catch(e) { showToast('⚠ ' + e.message, 'error'); }
  btn.disabled = false;
  btn.innerHTML = SA_SUBMIT_HTML;
};

function highlightSaItem(id) {
  if (saRenderDeferred) renderChecklist(); // gambar ulang yang tertunda dijalankan dulu, supaya sorotan tidak hilang
  let el = document.getElementById(`item-${id}`);
  if (!el) { activeCatFilter = 'all'; renderChecklist(); el = document.getElementById(`item-${id}`); }
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
}

window.closeModal = function() { document.getElementById('modal-success').classList.add('hidden'); };

// ===================== OFFLINE SYNC =====================
// Saat sinyal kembali: kirim perubahan yang tertunda (per item, tidak menimpa isian staff lain).
async function syncOfflineData() {
  const before = Object.keys(saPending).length + Object.keys(fsPending).length;
  const [, , old] = await Promise.allSettled([flushSaSave(), flushFsSave(), flushOldPending()]);
  const after = Object.keys(saPending).length + Object.keys(fsPending).length;
  const oldSent = old.status === 'fulfilled' ? old.value : 0;
  if (currentUser && (after < before || oldSent > 0)) showToast('✓ Data offline berhasil disinkron', 'success');
}

// ===================== LOG =====================
async function logActivity(name, type, action) {
  try {
    await addDoc(collection(db, 'activity_logs'), { name, type, action, timestamp: serverTimestamp(), date: todayDocId });
  } catch(e) {}
}

// ===================== DASHBOARD =====================
async function loadDashboard() {
  const body = document.getElementById('dashboard-body');
  body.innerHTML = `<div class="loading-state"><div class="spinner"></div><span>Memuat data...</span></div>`;
  try {
    const snap = await getDoc(doc(db, 'audits', todayDocId));
    const todayData = snap.exists() ? snap.data() : {};
    const items = todayData.items || {};
    const fsItems = todayData.foodSafety || {};
    const allSA = SA_MANUAL_ITEMS; // cpv9 otomatis dari Food Safety, tidak dihitung dua kali
    const totalSA = allSA.length, filledSA = allSA.filter(i => items[i.id]?.status).length;
    const totalFS = FOOD_SAFETY_ITEMS.length, filledFS = FOOD_SAFETY_ITEMS.filter(i => fsItems[i.id]?.status).length;
    const total = totalSA + totalFS, filled = filledSA + filledFS;
    const okCount = allSA.filter(i => items[i.id]?.status === 'ok').length + FOOD_SAFETY_ITEMS.filter(i => fsItems[i.id]?.status === 'ok').length;
    const notOkCount = allSA.filter(i => items[i.id]?.status === 'not_ok').length + FOOD_SAFETY_ITEMS.filter(i => fsItems[i.id]?.status === 'not_ok').length;
    const pct = total > 0 ? Math.round((filled/total)*100) : 0;

    // Map (bukan objek biasa) supaya nama seperti "__proto__" tidak merusak data aplikasi.
    const contributors = new Map();
    [...Object.values(items), ...Object.values(fsItems)].forEach(v => {
      if (v && v.updatedBy) {
        const key = String(v.updatedBy);
        if (!contributors.has(key)) contributors.set(key, { count: 0, lastTime: v.updatedAt });
        const info = contributors.get(key);
        info.count++;
        if (v.updatedAt > info.lastTime) info.lastTime = v.updatedAt;
      }
    });

    let html = `
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-label">PROGRESS HARI INI</div><div class="stat-value accent">${pct}%</div></div>
        <div class="stat-card"><div class="stat-label">TOTAL ITEM</div><div class="stat-value">${total}</div></div>
        <div class="stat-card"><div class="stat-label">SUDAH OK ✓</div><div class="stat-value green">${okCount}</div></div>
        <div class="stat-card"><div class="stat-label">TEMUAN ✗</div><div class="stat-value red">${notOkCount}</div></div>
      </div>
      <div class="section-title">PROGRESS PER KATEGORI</div>`;

    // Food Safety progress
    const fsPct = Math.round((filledFS/totalFS)*100);
    html += `<div class="cat-progress-item">
      <div class="cat-progress-top"><div class="cat-name">🍽 Food Safety</div><div class="cat-pct">${fsPct}%</div></div>
      <div class="progress-bar-bg"><div class="progress-bar-fill ${fsPct<40?'low':fsPct<70?'mid':''}" style="width:${fsPct}%"></div></div>
    </div>`;

    AUDIT_CATEGORIES.forEach(cat => {
      const manual = cat.items.filter(i => !i.isFoodSafetyLink);
      const catFilled = manual.filter(i => items[i.id]?.status).length;
      const catPct = manual.length ? Math.round((catFilled/manual.length)*100) : 0;
      const totalPts = cat.items.reduce((s,i) => s+i.points, 0);
      html += `<div class="cat-progress-item">
        <div class="cat-progress-top">
          <div class="cat-name">${cat.name}</div>
          <div style="display:flex;gap:8px;align-items:center">
            <span style="font-size:10px;color:var(--text3)">${totalPts}pts</span>
            <div class="cat-pct">${catPct}%</div>
          </div>
        </div>
        <div class="progress-bar-bg"><div class="progress-bar-fill ${catPct<40?'low':catPct<70?'mid':''}" style="width:${catPct}%"></div></div>
      </div>`;
    });

    // Issues
    const saIssues = allSA.filter(i => items[i.id]?.status === 'not_ok');
    const fsIssues = FOOD_SAFETY_ITEMS.filter(i => fsItems[i.id]?.status === 'not_ok');
    if (saIssues.length + fsIssues.length > 0) {
      html += `<div class="section-title">TEMUAN (${saIssues.length + fsIssues.length})</div>`;
      saIssues.forEach(item => {
        const catName = AUDIT_CATEGORIES.find(c => c.items.find(i => i.id === item.id))?.name || '';
        const note = items[item.id]?.note || '';
        html += `<div class="issue-item"><div class="issue-cat">${esc(catName)} · ${esc(item.label)} · ${item.points}pts</div><div class="issue-text">${esc(item.text)}</div>${note?`<div class="issue-note">📝 ${esc(note)}</div>`:''}</div>`;
      });
      fsIssues.forEach(item => {
        const note = fsItems[item.id]?.note || '';
        html += `<div class="issue-item"><div class="issue-cat">Food Safety · ${esc(item.category)}</div><div class="issue-text">${esc(item.text)}</div>${note?`<div class="issue-note">📝 ${esc(note)}</div>`:''}</div>`;
      });
    }

    const contribList = [...contributors.entries()];
    if (contribList.length > 0) {
      html += `<div class="section-title">KONTRIBUTOR HARI INI</div>`;
      contribList.sort((a,b) => b[1].count - a[1].count).forEach(([name, info]) => {
        const time = info.lastTime ? new Date(info.lastTime) : null;
        html += `<div class="contributor-item">
          <div class="contributor-avatar">${esc((name.charAt(0) || '?').toUpperCase())}</div>
          <div class="contributor-info"><div class="contributor-name">${esc(name)}</div><div class="contributor-time">${time && !isNaN(time) ? time.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}) : '-'}</div></div>
          <div class="contributor-count">${info.count} item</div>
        </div>`;
      });
    }

    body.innerHTML = html;
  } catch(e) {
    body.innerHTML = `<div class="empty-state">Gagal memuat data. Periksa koneksi internet.</div>`;
  }
}

// ===================== LOG SCREEN =====================
async function loadLog() {
  const body = document.getElementById('log-body');
  body.innerHTML = `<div class="loading-state"><div class="spinner"></div><span>Memuat log...</span></div>`;
  try {
    const snap = await getDocs(query(collection(db, 'activity_logs'), orderBy('timestamp', 'desc'), limit(50)));
    if (snap.empty) { body.innerHTML = `<div class="empty-state">Belum ada aktivitas.</div>`; return; }
    let html = '';
    snap.docs.forEach((d, i) => {
      const data = d.data();
      const dotClass = { submit: 'submit', draft: 'draft', fs_submit: 'fs-submit', fs_approve: 'fs-approve', fs_return: 'fs-return' }[data.type] || 'login';
      html += `<div class="log-item">
        <div class="log-line"><div class="log-dot ${dotClass}"></div>${i < snap.docs.length-1 ? '<div class="log-stem"></div>' : ''}</div>
        <div class="log-info"><div class="log-name">${esc(data.name||'-')}</div><div class="log-action">${esc(data.action||'-')}</div><div class="log-time">${formatTime(data.timestamp)}</div></div>
      </div>`;
    });
    body.innerHTML = html;
  } catch(e) { body.innerHTML = `<div class="empty-state">Gagal memuat log.</div>`; }
}

// ===================== NAVIGATION =====================
window.showScreen = function(screen) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`view-${screen}`).classList.add('active');
  document.getElementById(`nav-${screen === 'fsdash' ? 'foodsafety' : screen}`)?.classList.add('active');
  activeView = screen;
  const today = formatDate(new Date());
  if (screen === 'checklist') {
    document.getElementById('checklist-date').textContent = today;
    renderChecklistSafe(); // skor otomatis cpv9 ikut isian Food Safety terbaru
  } else if (screen === 'foodsafety') {
    document.getElementById('fs-date').textContent = today;
    renderFoodSafety();
    updateProgress();
  } else if (screen === 'fsdash') {
    document.getElementById('fsdash-date').textContent = today;
    loadFsDashboard();
  } else if (screen === 'dashboard') {
    document.getElementById('dashboard-date').textContent = today;
    loadDashboard();
  } else if (screen === 'log') {
    loadLog();
  }
};

function updateOnlineStatus() {
  const badge = document.getElementById('offline-badge');
  if (!badge) return;
  badge.classList.toggle('online', isOnline);
  badge.querySelector('span').textContent = isOnline ? 'Online' : 'Offline';
}

let toastTimer = null;
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 4000);
}

document.getElementById('checklist-date').textContent = formatDate(new Date());
updateOnlineStatus();
startRealtimeSync();

// ===================== SCORING =====================
function getScoreColor(pct) {
  if (pct > 75) return { color: 'var(--green)', label: 'AC', bg: 'rgba(0,255,157,0.1)', border: 'rgba(0,255,157,0.3)' };
  if (pct > 65) return { color: 'var(--yellow)', label: 'NI', bg: 'rgba(255,214,10,0.1)', border: 'rgba(255,214,10,0.3)' };
  if (pct > 50) return { color: '#ff8800', label: 'SIN', bg: 'rgba(255,136,0,0.1)', border: 'rgba(255,136,0,0.3)' };
  return { color: 'var(--red)', label: 'WC', bg: 'rgba(255,68,102,0.1)', border: 'rgba(255,68,102,0.3)' };
}

// Poin satu item Point SA.
// - Item manual: poin penuh kalau ✓, nol kalau ✗ atau belum diisi.
// - Food Safety Checklist (cpv9): poin × (item Food Safety yang OK ÷ 19), dibulatkan.
//   Contoh: 17 dari 19 OK → 10 × 17/19 = 8,9 → 9 poin. Status ✓/✗ lama pada cpv9 diabaikan.
function itemPoints(item, saItems, fsItems) {
  if (item.isFoodSafetyLink) {
    const ok = FOOD_SAFETY_ITEMS.filter(i => fsItems?.[i.id]?.status === 'ok').length;
    return Math.round((item.points * ok) / FOOD_SAFETY_ITEMS.length);
  }
  return saItems?.[item.id]?.status === 'ok' ? item.points : 0;
}

// Skor laporan: maksimal 100 poin. Food Safety hanya dihitung lewat cpv9, jadi tidak ada poin dobel.
function calcTotalPoints(saItems, fsItems) {
  const max = SA_ITEMS.reduce((s, i) => s + i.points, 0);
  const achieved = SA_ITEMS.reduce((s, i) => s + itemPoints(i, saItems, fsItems), 0);
  return { achieved, max };
}

// ===================== HISTORY =====================
async function loadHistory() {
  const body = document.getElementById('history-body');
  body.innerHTML = `<div class="loading-state"><div class="spinner"></div><span>Memuat riwayat...</span></div>`;

  try {
    const { getDocs, collection, query, orderBy, limit } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js");
    
    // Get last 30 audit docs
    const auditsRef = collection(db, 'audits');
    const snap = await getDocs(query(auditsRef, orderBy('date', 'desc'), limit(30)));

    if (snap.empty) {
      body.innerHTML = `<div class="empty-state">Belum ada riwayat audit.</div>`;
      return;
    }

    let html = '';
    snap.docs.forEach(d => {
      // Hanya laporan dengan ID tanggal yang benar (YYYY-MM-DD) yang ditampilkan.
      if (!DATE_ID_RE.test(d.id)) return;
      const data = d.data();
      const dateId = d.id;
      const saItems = data.items || {};
      const fsItems = data.foodSafety || {};
      const allSA = SA_MANUAL_ITEMS; // cpv9 otomatis dari Food Safety

      // Count items
      const totalItems = allSA.length + FOOD_SAFETY_ITEMS.length;
      const filledSA = allSA.filter(i => saItems[i.id]?.status).length;
      const filledFS = FOOD_SAFETY_ITEMS.filter(i => fsItems[i.id]?.status).length;
      const filled = filledSA + filledFS;
      const okCount = allSA.filter(i => saItems[i.id]?.status === 'ok').length + FOOD_SAFETY_ITEMS.filter(i => fsItems[i.id]?.status === 'ok').length;
      const notOkCount = filled - okCount;

      // Points
      const { achieved, max } = calcTotalPoints(saItems, fsItems);
      const pct = max > 0 ? Math.round((achieved / max) * 100) : 0;
      const score = getScoreColor(pct);

      // Format date
      const [y, m, day] = dateId.split('-');
      const dateObj = new Date(y, m-1, day);
      const dateStr = new Intl.DateTimeFormat('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' }).format(dateObj);

      // Status badge
      const status = data.status === 'submitted' ? '✓ Terkirim' : '⏳ Draft';
      const statusColor = data.status === 'submitted' ? 'var(--green)' : 'var(--yellow)';
      const submittedBy = data.submittedBy || data.lastUpdatedBy || '-';

      html += `
        <div class="history-card" onclick="toggleHistoryDetail('${dateId}')">
          <div class="history-card-top">
            <div class="history-date-wrap">
              <div class="history-date">${dateStr}</div>
              <div class="history-meta" style="color:${statusColor}">${status} · ${esc(submittedBy)}</div>
            </div>
            <div class="score-badge" style="background:${score.bg};border-color:${score.border};color:${score.color}">
              <div class="score-pct">${pct}%</div>
              <div class="score-label">${score.label}</div>
            </div>
          </div>

          <div class="history-stats">
            <div class="hstat"><span class="hstat-val">${achieved}/${max}</span><span class="hstat-label">Poin</span></div>
            <div class="hstat"><span class="hstat-val">${filled}/${totalItems}</span><span class="hstat-label">Item Diisi</span></div>
            <div class="hstat"><span class="hstat-val ok-text">${okCount}</span><span class="hstat-label">OK ✓</span></div>
            <div class="hstat"><span class="hstat-val red-text">${notOkCount}</span><span class="hstat-label">Temuan ✗</span></div>
          </div>

          <div class="score-bar-bg">
            <div class="score-bar-fill" style="width:${pct}%;background:${score.color}"></div>
          </div>

          <!-- DETAIL (collapsed) -->
          <div class="history-detail hidden" id="detail-${dateId}">
            <div class="detail-divider"></div>
            ${AUDIT_CATEGORIES.map(cat => {
              const catPts = cat.items.reduce((s,i) => s + itemPoints(i, saItems, fsItems), 0);
              const catMax = cat.items.reduce((s,i) => s+i.points, 0);
              const catPct = catMax > 0 ? Math.round((catPts/catMax)*100) : 0;
              const catScore = getScoreColor(catPct);
              const manual = cat.items.filter(i => !i.isFoodSafetyLink);
              const autoItems = cat.items.filter(i => i.isFoodSafetyLink);
              return `
                <div class="detail-cat">
                  <div class="detail-cat-top">
                    <span class="detail-cat-name">${esc(cat.name)}</span>
                    <span class="detail-cat-score" style="color:${catScore.color}">${catPts}/${catMax} pts</span>
                  </div>
                  ${(() => {
                const catIssues = manual.filter(i => saItems[i.id]?.status === 'not_ok');
                const catEmpty = manual.filter(i => !saItems[i.id]?.status);
                let catHtml = autoItems.map(item =>
                  `<div class="detail-auto">🍽 ${esc(item.label)}: <b>${itemPoints(item, saItems, fsItems)}/${item.points}</b> poin, otomatis dari skor Food Safety</div>`
                ).join('');
                if (catIssues.length > 0) {
                  catHtml += catIssues.map(item => `
                    <div class="detail-issue">
                      <span class="detail-issue-dot">✗</span>
                      <span class="detail-issue-text">${esc(item.label)}: ${esc(item.text.substring(0,80))}${item.text.length>80?'...':''}</span>
                    </div>
                    ${saItems[item.id]?.note ? `<div class="detail-issue-note">📝 ${esc(saItems[item.id].note)}</div>` : ''}
                  `).join('');
                }
                if (catEmpty.length > 0) {
                  catHtml += `<div class="detail-empty">⬜ ${catEmpty.length} item belum diisi</div>`;
                }
                if (catIssues.length === 0 && catEmpty.length === 0) {
                  catHtml += `<div class="detail-all-ok">✓ ${autoItems.length ? 'Item lainnya OK' : 'Semua poin OK'}</div>`;
                }
                return catHtml;
              })()}
                </div>`;
            }).join('')}

            <!-- Food Safety detail -->
            ${(() => {
              const fsOk = FOOD_SAFETY_ITEMS.filter(i => fsItems[i.id]?.status === 'ok').length;
              const fsPct2 = FOOD_SAFETY_ITEMS.length > 0 ? Math.round((fsOk/FOOD_SAFETY_ITEMS.length)*100) : 0;
              const fsScore = getScoreColor(fsPct2);
              const fsIssues = FOOD_SAFETY_ITEMS.filter(i => fsItems[i.id]?.status === 'not_ok');
              // Poin Food Safety sudah masuk ke Customer Point of View (cpv9), jadi di sini cukup skor persennya.
              return `
                <div class="detail-cat">
                  <div class="detail-cat-top">
                    <span class="detail-cat-name">🍽 Food Safety</span>
                    <span class="detail-cat-score" style="color:${fsScore.color}">${fsPct2}% · ${fsScore.label}</span>
                  </div>
                  ${(() => {
                    const fsEmpty2 = FOOD_SAFETY_ITEMS.filter(i => !fsItems[i.id]?.status);
                    let fsHtml = '';
                    if (fsIssues.length > 0) {
                      fsHtml += fsIssues.map(item => `
                        <div class="detail-issue">
                          <span class="detail-issue-dot">✗</span>
                          <span class="detail-issue-text">${esc(item.category)}: ${esc(item.text.substring(0,80))}${item.text.length>80?'...':''}</span>
                        </div>
                      `).join('');
                    }
                    if (fsEmpty2.length > 0) {
                      fsHtml += `<div class="detail-empty">⬜ ${fsEmpty2.length} item belum diisi</div>`;
                    }
                    if (fsIssues.length === 0 && fsEmpty2.length === 0) {
                      fsHtml = `<div class="detail-all-ok">✓ Semua poin OK</div>`;
                    }
                    return fsHtml;
                  })()}
                </div>`;
            })()}
          </div>
        </div>`;
    });

    body.innerHTML = html;
  } catch(e) {
    console.error(e);
    body.innerHTML = `<div class="empty-state">Gagal memuat riwayat. Periksa koneksi.</div>`;
  }
}

window.toggleHistoryDetail = function(dateId) {
  const el = document.getElementById(`detail-${dateId}`);
  if (el) el.classList.toggle('hidden');
};

// Patch showScreen to handle history
const _origShowScreen = window.showScreen;
window.showScreen = function(screen) {
  _origShowScreen(screen);
  if (screen === 'history') loadHistory();
};

// =====================================================================
// FOOD SAFETY v7: KIRIM → APPROVE SUPERVISOR, DASHBOARD, NOTIFIKASI HP
// =====================================================================
const FS_STATUS_LABEL = { draft: 'Belum dikirim', submitted: 'Menunggu approval', approved: 'Disetujui', returned: 'Dikembalikan' };
const FS_STATUS_ICON = { draft: '○', submitted: '⏳', approved: '✓', returned: '↩' };
const FS_META_KEYS = ['fsStatus', 'fsSubmittedBy', 'fsSubmittedAt', 'fsApprovedBy', 'fsApprovedAt', 'fsReturnedBy', 'fsReturnedAt', 'fsReturnNote', 'fsLastUpdatedBy'];
const DATE_ID_RE = /^\d{4}-\d{2}-\d{2}$/;
const ICON_SEND = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>';
let fsLastSeenStatus = null;   // untuk memberi tahu perubahan status yang dilakukan orang lain
let fsDashFocusDate = null;    // tanggal yang dibuka dari notifikasi
let lastPushState = null;

// ---------------- util ----------------
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function tsToDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  const d = new Date(ts);
  return isNaN(d.getTime()) ? null : d;
}
function fmtJam(ts) {
  const d = tsToDate(ts);
  if (!d) return '-';
  const sameDay = d.toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat('id-ID', sameDay
    ? { hour: '2-digit', minute: '2-digit' }
    : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
}
function dateFromId(id) { const [y, m, d] = id.split('-').map(Number); return new Date(y, m - 1, d); }
function fmtTanggalPendek(id) { return new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }).format(dateFromId(id)); }

function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-desc').innerHTML = html;
  document.getElementById('modal-success').classList.remove('hidden');
}

async function callFsApi(action, payload = {}) {
  let res;
  try {
    res = await fetch('/api/fs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload })
    });
  } catch {
    const err = new Error('Tidak bisa menghubungi server. Periksa koneksi internet.'); err.status = 0; throw err;
  }
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  if (!isJson) {
    const err = new Error('Server API belum aktif. Pastikan folder api sudah ter-upload dan Vercel selesai deploy.'); err.status = 0; throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Server bermasalah (kode ${res.status}).`); err.status = res.status; err.data = data; throw err;
  }
  return data;
}

// ---------------- status & penyimpanan Food Safety ----------------
function fsCanEdit() { return fsMeta.fsStatus !== 'submitted' && fsMeta.fsStatus !== 'approved'; }
function fsLockedMessage() {
  return fsMeta.fsStatus === 'approved'
    ? '🔒 Food Safety hari ini sudah disetujui dan dikunci.'
    : '🔒 Food Safety sudah dikirim ke supervisor. Tunggu approval, atau minta dikembalikan untuk revisi.';
}
function readFsMetaLocal() {
  try { return JSON.parse(localStorage.getItem(`audit_fsmeta_${todayDocId}`) || '{}'); } catch { return {}; }
}
function applyFsMeta(data) {
  const meta = {};
  FS_META_KEYS.forEach(k => { if (data[k] !== undefined && data[k] !== null) meta[k] = data[k]; });
  fsMeta = meta;
  try {
    const plain = {};
    Object.entries(meta).forEach(([k, v]) => { plain[k] = v && typeof v.toDate === 'function' ? v.toDate().toISOString() : v; });
    localStorage.setItem(`audit_fsmeta_${todayDocId}`, JSON.stringify(plain));
  } catch {}
}
function readFsPending() {
  try { return JSON.parse(localStorage.getItem(`audit_fs_pending_${todayDocId}`) || '{}'); } catch { return {}; }
}
function saveFsPending() {
  try { localStorage.setItem(`audit_fs_pending_${todayDocId}`, JSON.stringify(fsPending)); }
  catch (e) { console.warn('Penyimpanan di HP gagal:', e); }
}
// Perubahan yang belum tersimpan tetap ditampilkan walau data dari server datang belakangan.
function applyFsPending() {
  const ids = Object.keys(fsPending);
  if (!ids.length) return;
  if (!fsCanEdit()) { fsPending = {}; saveFsPending(); return; }
  ids.forEach(id => { foodSafetyData[id] = { ...fsPending[id] }; });
}
function queueFsSave(itemId) {
  fsPending[itemId] = { ...foodSafetyData[itemId] };
  saveFsPending();
  saveLocalCopies();
  clearTimeout(fsSaveTimer);
  fsSaveTimer = setTimeout(flushFsSave, 800);
}
// Hanya item yang berubah yang ditulis, jadi isian staff lain tidak saling menimpa.
async function flushFsSave() {
  clearTimeout(fsSaveTimer);
  const dayId = todayDocId;
  const ids = Object.keys(fsPending);
  if (!ids.length || !isOnline) return;
  if (!fsCanEdit()) { fsPending = {}; saveFsPending(); return; }
  const batch = {};
  ids.forEach(id => { batch[id] = { ...fsPending[id] }; });
  try {
    await setDoc(doc(db, 'audits', dayId), {
      date: dayId, foodSafety: batch,
      fsLastUpdatedBy: currentUser || 'system', fsLastUpdated: serverTimestamp()
    }, { merge: true });
    if (dayId !== todayDocId) { settleOldDayPending(`audit_fs_pending_${dayId}`, batch); return; }
    ids.forEach(id => { if (JSON.stringify(fsPending[id]) === JSON.stringify(batch[id])) delete fsPending[id]; });
    saveFsPending();
  } catch (e) { console.warn('Gagal menyimpan Food Safety:', e); }
}

// ---------------- status di layar checklist ----------------
function renderFsStatus() {
  const box = document.getElementById('fs-status');
  const btn = document.getElementById('btn-fs-submit');
  const info = document.getElementById('fs-submit-info');
  if (!box || !btn || !info) return;
  const st = fsMeta.fsStatus || 'draft';
  let html = '';
  if (st === 'submitted') {
    html = `<div class="fs-status fs-status-wait"><span class="fs-status-icon">⏳</span><div><strong>Menunggu approval supervisor</strong><span>Dikirim ${esc(fsMeta.fsSubmittedBy || '-')} · ${esc(fmtJam(fsMeta.fsSubmittedAt))}. Checklist dikunci.</span></div></div>`;
  } else if (st === 'approved') {
    html = `<div class="fs-status fs-status-ok"><span class="fs-status-icon">✓</span><div><strong>Disetujui ${esc(fsMeta.fsApprovedBy || '-')}</strong><span>${esc(fmtJam(fsMeta.fsApprovedAt))} · dikirim ${esc(fsMeta.fsSubmittedBy || '-')}. Checklist dikunci.</span></div></div>`;
  } else if (st === 'returned') {
    html = `<div class="fs-status fs-status-return"><span class="fs-status-icon">↩</span><div><strong>Dikembalikan ${esc(fsMeta.fsReturnedBy || '-')}</strong><span>“${esc(fsMeta.fsReturnNote || '-')}” Perbaiki lalu kirim ulang.</span></div></div>`;
  }
  box.innerHTML = html;
  box.classList.toggle('hidden', !html);
  const filled = FOOD_SAFETY_ITEMS.filter(i => foodSafetyData[i.id]?.status).length;
  info.textContent = `${filled}/${FOOD_SAFETY_ITEMS.length} item diisi`;
  if (btn.disabled) return; // sedang mengirim
  if (st === 'submitted' || st === 'approved') {
    btn.innerHTML = 'LIHAT DASHBOARD →';
    btn.classList.add('btn-secondary');
  } else {
    btn.innerHTML = `${ICON_SEND} ${st === 'returned' ? 'KIRIM ULANG' : 'KIRIM KE SUPERVISOR'}`;
    btn.classList.remove('btn-secondary');
  }
}

window.fsPrimaryAction = function() {
  const st = fsMeta.fsStatus || 'draft';
  if (st === 'submitted' || st === 'approved') { showScreen('fsdash'); return; }
  submitFoodSafety();
};

function highlightFsItem(id, focusNote = false) {
  // Gambar ulang yang tertunda (karena tadi sedang mengetik) dijalankan dulu, supaya sorotan tidak hilang.
  if (fsRenderDeferred && !document.activeElement?.closest?.('#fs-body textarea')) renderFoodSafety();
  const el = document.getElementById(`item-${id}`);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
  if (focusNote) setTimeout(() => document.querySelector(`#item-${id} textarea`)?.focus({ preventScroll: true }), 400);
}

function pushSummary(push) {
  if (!push || push.configured === false) return '<span class="modal-note">🔕 Notifikasi HP belum aktif di server.</span>';
  if (!push.sent) return '<span class="modal-note">🔕 Belum ada HP yang mengaktifkan notifikasi.</span>';
  return `<span class="modal-note">🔔 Notifikasi terkirim ke ${push.sent} HP${push.failed ? ` (${push.failed} gagal)` : ''}.</span>`;
}

// ---------------- staff: kirim ke supervisor ----------------
async function submitFoodSafety() {
  if (!currentUser) return;
  if (!fsCanEdit()) { showToast(fsLockedMessage(), 'error'); return; }
  const active = document.activeElement;
  if (active && active.classList && active.classList.contains('note-input')) active.blur(); // simpan catatan yang sedang diketik

  const missing = FOOD_SAFETY_ITEMS.filter(i => !['ok', 'not_ok'].includes(foodSafetyData[i.id]?.status));
  if (missing.length) {
    showToast(`⚠ ${missing.length} item belum diisi. Lengkapi dulu sebelum dikirim.`, 'error');
    highlightFsItem(missing[0].id);
    return;
  }
  const noNote = FOOD_SAFETY_ITEMS.filter(i => foodSafetyData[i.id]?.status === 'not_ok' && !String(foodSafetyData[i.id]?.note || '').trim());
  if (noNote.length) {
    showToast(`⚠ Tulis catatan untuk ${noNote.length} temuan ✗ supaya supervisor tahu masalahnya.`, 'error');
    highlightFsItem(noNote[0].id, true);
    return;
  }
  if (!isOnline) { showToast('⚠ Tidak ada koneksi. Sambungkan internet lalu kirim lagi.', 'error'); return; }

  const btn = document.getElementById('btn-fs-submit');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner" style="width:16px;height:16px;border-width:2px;"></div> MENGIRIM...';
  try {
    await flushFsSave();
    if (Object.keys(fsPending).length) throw new Error('Perubahan belum tersimpan ke server. Coba kirim lagi.');
    const r = await callFsApi('submit', { date: todayDocId, name: currentUser, itemIds: FOOD_SAFETY_ITEMS.map(i => i.id) });
    fsMeta = { ...fsMeta, fsStatus: 'submitted', fsSubmittedBy: currentUser, fsSubmittedAt: new Date() };
    fsLastSeenStatus = 'submitted';
    btn.disabled = false;
    renderFoodSafety();
    updateFsNavBadge();
    openModal('FOOD SAFETY TERKIRIM',
      `Dikirim oleh: <strong>${esc(currentUser)}</strong><br>${formatDate(new Date())}<br><br>✓ ${r.ok} OK &nbsp;|&nbsp; ✗ ${r.bad} temuan<br>Menunggu approval supervisor.<br><br>${pushSummary(r.push)}`);
  } catch (e) {
    showToast('⚠ ' + e.message, 'error');
    if (e.data?.missing?.length) highlightFsItem(e.data.missing[0]);
    else if (e.data?.noNote?.length) highlightFsItem(e.data.noNote[0], true);
  } finally {
    btn.disabled = false;
    renderFsStatus();
  }
}

// ---------------- supervisor: setujui / kembalikan ----------------
window.fsToggleReturn = function(date) {
  const box = document.getElementById(`fs-return-box-${date}`);
  if (!box) return;
  box.classList.toggle('hidden');
  if (!box.classList.contains('hidden')) box.querySelector('textarea')?.focus();
};

window.fsReview = async function(date, decision) {
  if (!DATE_ID_RE.test(date) || (decision !== 'approve' && decision !== 'return')) return;
  if (currentRole !== 'supervisor' || !supervisorPin) { showToast('⚠ Hanya supervisor yang bisa approve.', 'error'); return; }
  const noteEl = document.getElementById(`fs-return-note-${date}`);
  const note = decision === 'return' ? (noteEl?.value || '').trim() : '';
  if (decision === 'return' && !note) { showToast('⚠ Tulis dulu apa yang harus diperbaiki staff.', 'error'); noteEl?.focus(); return; }
  const card = document.getElementById(`fs-review-${date}`);
  const controls = card ? [...card.querySelectorAll('button, textarea')] : [];
  controls.forEach(el => { el.disabled = true; });
  try {
    const r = await callFsApi(decision, { date, name: currentUser, pin: supervisorPin, note });
    if (noteEl) noteEl.value = '';
    if (date === todayDocId) fsLastSeenStatus = r.status;
    openModal(decision === 'approve' ? 'FOOD SAFETY DISETUJUI' : 'DIKEMBALIKAN KE STAFF',
      `${formatDate(dateFromId(date))}<br>oleh <strong>${esc(currentUser)}</strong><br><br>${pushSummary(r.push)}`);
  } catch (e) {
    showToast('⚠ ' + e.message, 'error');
  } finally {
    controls.forEach(el => { el.disabled = false; });
    loadFsDashboard();
  }
};

// ---------------- dashboard Food Safety ----------------
function fsStats(d) {
  const fs = (d && d.foodSafety) || {};
  const total = FOOD_SAFETY_ITEMS.length;
  const ok = FOOD_SAFETY_ITEMS.filter(i => fs[i.id]?.status === 'ok').length;
  const bad = FOOD_SAFETY_ITEMS.filter(i => fs[i.id]?.status === 'not_ok').length;
  const pct = Math.round((ok / total) * 100);
  return { total, ok, bad, filled: ok + bad, pct, grade: getScoreColor(pct), points: Math.round((10 * ok) / total), hasData: ok + bad > 0 };
}
function fsStatusOf(d) {
  if (!d) return null;
  if (d.fsStatus) return d.fsStatus;
  return fsStats(d).hasData ? 'draft' : null;
}
function fsChip(st) {
  return st ? `<span class="fs-chip st-${st}">${FS_STATUS_ICON[st]} ${FS_STATUS_LABEL[st]}</span>` : '<span class="fs-muted">Tidak ada data</span>';
}
function fsGradeBadge(s) {
  return `<span class="fs-grade" style="color:${s.grade.color};border-color:${s.grade.border};background:${s.grade.bg}">${s.grade.label}</span>`;
}
function fsByLine(d) {
  switch (d?.fsStatus) {
    case 'approved': return `Disetujui ${d.fsApprovedBy || '-'} · dikirim ${d.fsSubmittedBy || '-'}`;
    case 'submitted': return `Dikirim ${d.fsSubmittedBy || '-'} · ${fmtJam(d.fsSubmittedAt)}`;
    case 'returned': return `Dikembalikan ${d.fsReturnedBy || '-'}`;
    default: return d?.fsLastUpdatedBy ? `Diisi ${d.fsLastUpdatedBy}` : '';
  }
}
function fsMetaLines(d, s) {
  const lines = [`<div><b>${s.filled}/${s.total}</b> item diisi · <b>${s.ok}</b> OK · <b>${s.bad}</b> temuan</div>`];
  if (d.fsSubmittedBy && d.fsStatus && d.fsStatus !== 'draft') lines.push(`<div>Dikirim <b>${esc(d.fsSubmittedBy)}</b> · ${esc(fmtJam(d.fsSubmittedAt))}</div>`);
  if (d.fsStatus === 'approved') lines.push(`<div>Disetujui <b>${esc(d.fsApprovedBy || '-')}</b> · ${esc(fmtJam(d.fsApprovedAt))}</div>`);
  if (d.fsStatus === 'returned') lines.push(`<div>Dikembalikan <b>${esc(d.fsReturnedBy || '-')}</b> · ${esc(fmtJam(d.fsReturnedAt))}</div>`);
  return lines.join('');
}
function fsIssueHtml(item, state) {
  return `<div class="issue-item"><div class="issue-cat">${esc(item.category)}</div><div class="issue-text">${esc(item.text)}</div>${state?.note ? `<div class="issue-note">📝 ${esc(state.note)}</div>` : ''}${state?.updatedBy ? `<div class="issue-by">${esc(state.updatedBy)}</div>` : ''}</div>`;
}
function fsReviewControls(id) {
  return `<div class="fs-review">
    <div class="fs-review-actions">
      <button class="btn-approve" onclick="fsReview('${id}','approve')">✓ SETUJUI</button>
      <button class="btn-return" onclick="fsToggleReturn('${id}')">↩ KEMBALIKAN</button>
    </div>
    <div class="fs-return-box hidden" id="fs-return-box-${id}">
      <textarea class="note-input" id="fs-return-note-${id}" rows="2" maxlength="500" placeholder="Apa yang harus diperbaiki staff?"></textarea>
      <button class="btn-return solid" onclick="fsReview('${id}','return')">KIRIM PENGEMBALIAN</button>
    </div>
  </div>`;
}
function fsDashTodayDoc() {
  const base = (fsDashDocs || []).find(d => d.id === todayDocId) || { id: todayDocId, date: todayDocId };
  const today = { ...base, foodSafety: { ...foodSafetyData } };
  FS_META_KEYS.forEach(k => { today[k] = fsMeta[k]; });
  return today;
}

async function loadFsDashboard() {
  const body = document.getElementById('fsdash-body');
  if (!body) return;
  if (fsDashDocs) { renderFsDashboard(); body.classList.add('refreshing'); }
  else body.innerHTML = '<div class="loading-state"><div class="spinner"></div><span>Memuat dashboard...</span></div>';
  try {
    const snap = await getDocs(query(collection(db, 'audits'), orderBy('date', 'desc'), limit(30)));
    fsDashDocs = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(d => DATE_ID_RE.test(d.id));
    renderFsDashboard();
  } catch (e) {
    console.warn('Dashboard Food Safety gagal dimuat:', e);
    if (!fsDashDocs) body.innerHTML = '<div class="empty-state">Gagal memuat dashboard. Periksa koneksi internet.</div>';
    else showToast('⚠ Dashboard belum bisa diperbarui. Periksa koneksi.', 'error');
  } finally {
    body.classList.remove('refreshing');
  }
}

function renderFsDashboard() {
  const body = document.getElementById('fsdash-body');
  if (!body || !fsDashDocs) return;
  // Jangan menghapus alasan pengembalian yang sedang diketik supervisor.
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#fsdash-body textarea')) {
    fsDashDeferred = true;
    watchDeferredRenders();
    return;
  }
  fsDashDeferred = false;
  const keep = {};
  body.querySelectorAll('.fs-return-box').forEach(box => {
    keep[box.id] = { open: !box.classList.contains('hidden'), text: box.querySelector('textarea')?.value || '' };
  });

  const isSpv = currentRole === 'supervisor';
  const byId = new Map(fsDashDocs.map(d => [d.id, d]));
  byId.set(todayDocId, fsDashTodayDoc());
  const today = byId.get(todayDocId);
  const ts = fsStats(today);
  const stToday = fsStatusOf(today) || 'draft';

  const anchor = dateFromId(todayDocId);
  const dayId = (back) => toDateId(new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - back));
  const days = [];
  for (let i = 13; i >= 0; i--) { const id = dayId(i); days.push({ id, doc: byId.get(id) || null }); }
  const filledDays = days.filter(x => x.doc && fsStats(x.doc).hasData);
  const avg = filledDays.length ? Math.round(filledDays.reduce((s, x) => s + fsStats(x.doc).pct, 0) / filledDays.length) : null;
  const approvedDays = days.filter(x => x.doc?.fsStatus === 'approved').length;
  const pending = [...byId.values()].filter(d => d.id !== todayDocId && d.fsStatus === 'submitted').sort((a, b) => b.id.localeCompare(a.id));

  let html = `<div id="fsdash-notif">${notifRowHtml(lastPushState)}</div>`;

  // Status hari ini
  html += `<div class="fs-card st-${stToday}" id="fs-review-${todayDocId}">
    <div class="fs-card-top">
      <div><div class="stat-label">STATUS HARI INI</div>${fsChip(stToday)}</div>
      <button class="btn-fs-link" onclick="showScreen('foodsafety')">${stToday === 'draft' || stToday === 'returned' ? 'Isi checklist →' : 'Lihat checklist →'}</button>
    </div>
    <div class="fs-meta">${fsMetaLines(today, ts)}</div>
    ${stToday === 'returned' && today.fsReturnNote ? `<div class="fs-return-quote">${esc(today.fsReturnNote)}</div>` : ''}
    ${stToday === 'submitted' ? (isSpv ? fsReviewControls(todayDocId) : '<div class="fs-wait-note">Supervisor mendapat notifikasi dan bisa approve langsung dari HP-nya.</div>') : ''}
  </div>`;

  // Pengiriman hari lain yang belum di-approve
  if (pending.length) {
    html += `<div class="section-title">MENUNGGU APPROVAL · HARI LAIN (${pending.length})</div>`;
    pending.forEach(d => {
      const s = fsStats(d);
      const issues = FOOD_SAFETY_ITEMS.filter(i => d.foodSafety?.[i.id]?.status === 'not_ok');
      html += `<div class="fs-card st-submitted" id="fs-review-${d.id}">
        <div class="fs-card-top"><div><div class="fs-card-title">${esc(formatDate(dateFromId(d.id)))}</div>${fsChip('submitted')}</div><div class="fs-hist-score">${s.pct}% ${fsGradeBadge(s)}</div></div>
        <div class="fs-meta">${fsMetaLines(d, s)}</div>
        ${issues.length ? `<div class="fs-card-issues">${issues.map(i => fsIssueHtml(i, d.foodSafety[i.id])).join('')}</div>` : ''}
        ${isSpv ? fsReviewControls(d.id) : ''}
      </div>`;
    });
  }

  // Ringkasan angka
  html += `<div class="section-title">RINGKASAN</div>
  <div class="stat-grid">
    <div class="stat-card"><div class="stat-label">SKOR HARI INI</div><div class="stat-value accent">${ts.hasData ? ts.pct + '%' : '–'}</div><div class="stat-sub">${ts.hasData ? `${fsGradeBadge(ts)} ${ts.points}/10 poin SA` : 'Belum diisi'}</div></div>
    <div class="stat-card"><div class="stat-label">RATA-RATA 14 HARI</div><div class="stat-value">${avg === null ? '–' : avg + '%'}</div><div class="stat-sub">dari ${filledDays.length} hari terisi</div></div>
    <div class="stat-card"><div class="stat-label">DISETUJUI</div><div class="stat-value green">${approvedDays}</div><div class="stat-sub">hari, dari 14 hari terakhir</div></div>
    <div class="stat-card"><div class="stat-label">TEMUAN HARI INI</div><div class="stat-value red">${ts.bad}</div><div class="stat-sub">${ts.filled}/${ts.total} item diisi</div></div>
  </div>`;

  // Grafik tren
  html += `<div class="section-title">SKOR 14 HARI TERAKHIR</div>${fsTrendChart(days)}`;

  // Per kategori hari ini
  html += '<div class="section-title">PER KATEGORI · HARI INI</div>';
  [...new Set(FOOD_SAFETY_ITEMS.map(i => i.category))].forEach(cat => {
    const items = FOOD_SAFETY_ITEMS.filter(i => i.category === cat);
    const ok = items.filter(i => today.foodSafety[i.id]?.status === 'ok').length;
    const bad = items.filter(i => today.foodSafety[i.id]?.status === 'not_ok').length;
    const pct = Math.round((ok / items.length) * 100);
    html += `<div class="cat-progress-item">
      <div class="cat-progress-top"><div class="cat-name">${esc(cat)}</div><div class="cat-pct">${ok}/${items.length} OK${bad ? ` · ✗ ${bad}` : ''}</div></div>
      <div class="progress-bar-bg"><div class="progress-bar-fill ${pct < 40 ? 'low' : pct < 70 ? 'mid' : ''}" style="width:${pct}%"></div></div>
    </div>`;
  });

  // Temuan hari ini
  const issuesToday = FOOD_SAFETY_ITEMS.filter(i => today.foodSafety[i.id]?.status === 'not_ok');
  html += `<div class="section-title">TEMUAN HARI INI (${issuesToday.length})</div>`;
  html += issuesToday.length
    ? issuesToday.map(i => fsIssueHtml(i, today.foodSafety[i.id])).join('')
    : `<div class="fs-muted" style="padding:4px 0">${ts.hasData ? '✓ Tidak ada temuan.' : 'Checklist hari ini belum diisi.'}</div>`;

  // Temuan yang paling sering muncul 30 hari terakhir
  const since = dayId(29);
  const counts = new Map();
  byId.forEach(d => {
    if (d.id < since) return;
    FOOD_SAFETY_ITEMS.forEach(i => { if (d.foodSafety?.[i.id]?.status === 'not_ok') counts.set(i.id, (counts.get(i.id) || 0) + 1); });
  });
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length) {
    html += '<div class="section-title">TEMUAN TERSERING · 30 HARI</div>';
    top.forEach(([id, n]) => {
      const item = FOOD_SAFETY_ITEMS.find(i => i.id === id);
      html += `<div class="fs-top-row"><span class="fs-top-count">×${n}</span><div class="fs-top-text"><small>${esc(item.category)}</small>${esc(item.text)}</div></div>`;
    });
  }

  // Riwayat 14 hari (versi tabel dari grafik)
  html += '<div class="section-title">RIWAYAT 14 HARI</div>';
  days.slice().reverse().forEach(({ id, doc: d }) => {
    const s = d ? fsStats(d) : null;
    html += `<div class="fs-hist-row">
      <div class="fs-hist-date">${esc(fmtTanggalPendek(id))}${id === todayDocId ? ' · hari ini' : ''}</div>
      <div class="fs-hist-score">${s && s.hasData ? `${s.pct}% ${fsGradeBadge(s)}` : '<span class="fs-muted">–</span>'}</div>
      <div>${fsChip(fsStatusOf(d))}</div>
      <div class="fs-hist-by">${esc(fsByLine(d))}</div>
    </div>`;
  });

  body.innerHTML = html;
  Object.entries(keep).forEach(([id, v]) => {
    const box = document.getElementById(id);
    if (!box) return;
    box.classList.toggle('hidden', !v.open);
    const ta = box.querySelector('textarea');
    if (ta) ta.value = v.text;
  });
  bindFsChart();
  updateFsNavBadge();
  updateNotifUI();
  if (fsDashFocusDate) {
    const target = document.getElementById(`fs-review-${fsDashFocusDate}`);
    fsDashFocusDate = null;
    if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); target.classList.add('flash'); }
  }
}

function fsTrendChart(days) {
  fsChartRows = days.map(({ id, doc: d }) => {
    const s = d ? fsStats(d) : null;
    return { id, s: s && s.hasData ? s : null, status: fsStatusOf(d), isToday: id === todayDocId };
  });
  const cols = fsChartRows.map((r, i) => {
    const h = r.s ? Math.max(r.s.pct, 1.5) : 0; // skor 0% tetap tampak sebagai garis tipis
    const label = r.s
      ? `${fmtTanggalPendek(r.id)}: skor ${r.s.pct}% (${r.s.grade.label}), ${r.s.ok} dari ${r.s.total} OK, ${r.s.bad} temuan, ${FS_STATUS_LABEL[r.status] || ''}`
      : `${fmtTanggalPendek(r.id)}: belum ada data`;
    return `<div class="fsc-col${r.isToday ? ' today' : ''}" role="listitem" tabindex="0" data-i="${i}" aria-label="${esc(label)}">
      <div class="fsc-cell">${r.s ? `<div class="fsc-bar" style="height:${h}%"></div>` : ''}${r.s && r.isToday ? `<span class="fsc-val" style="bottom:${h}%">${r.s.pct}%</span>` : ''}</div>
      <div class="fsc-x">${dateFromId(r.id).getDate()}</div>
    </div>`;
  }).join('');
  return `<div class="fsc-card">
    <div class="fsc" role="figure" aria-label="Skor Food Safety harian, 14 hari terakhir. Batas AC di atas 75 persen.">
      <div class="fsc-yaxis" aria-hidden="true"><span style="bottom:100%">100%</span><span class="fsc-yref" style="bottom:75%">AC</span><span style="bottom:50%">50%</span><span style="bottom:0%">0%</span></div>
      <div class="fsc-main">
        <div class="fsc-layer" aria-hidden="true"><div class="fsc-gridline" style="bottom:100%"></div><div class="fsc-gridline" style="bottom:50%"></div><div class="fsc-gridline base" style="bottom:0"></div></div>
        <div class="fsc-cols" role="list">${cols}</div>
        <div class="fsc-layer fsc-ref-layer" aria-hidden="true"><div class="fsc-ref" style="bottom:75%"></div></div>
      </div>
      <div class="fsc-tip hidden" aria-hidden="true"></div>
    </div>
    <div class="fsc-caption">Skor = item OK dibagi ${FOOD_SAFETY_ITEMS.length}. Garis putus-putus = batas AC (di atas 75%). Batang biru muda = hari ini. Angka per hari ada di Riwayat 14 hari.</div>
  </div>`;
}

function bindFsChart() {
  const wrap = document.querySelector('#fsdash-body .fsc');
  if (!wrap) return;
  const tip = wrap.querySelector('.fsc-tip');
  const clear = () => wrap.querySelectorAll('.fsc-col.hover').forEach(c => c.classList.remove('hover'));
  const show = (col) => {
    const r = fsChartRows[Number(col.dataset.i)];
    if (!r) return;
    clear();
    col.classList.add('hover');
    const day = `${fmtTanggalPendek(r.id)}${r.isToday ? ' (hari ini)' : ''}`;
    const lines = r.s
      ? [`${r.s.pct}%`, day, `${r.s.grade.label} · ${r.s.ok}/${r.s.total} OK · ${r.s.bad} temuan`, FS_STATUS_LABEL[r.status] || '']
      : ['–', day, 'Belum ada data'];
    tip.replaceChildren(...lines.filter(Boolean).map((text, i) => {
      const el = document.createElement(i === 0 ? 'strong' : 'span');
      el.textContent = text;
      return el;
    }));
    tip.classList.remove('hidden');
    const wr = wrap.getBoundingClientRect();
    const cr = col.getBoundingClientRect();
    const left = Math.max(0, Math.min(cr.left - wr.left + cr.width / 2 - tip.offsetWidth / 2, wr.width - tip.offsetWidth));
    tip.style.left = `${left}px`;
  };
  const hide = () => { tip.classList.add('hidden'); clear(); };
  wrap.querySelectorAll('.fsc-col').forEach(col => {
    col.addEventListener('pointerenter', () => show(col));
    col.addEventListener('focus', () => show(col));
    col.addEventListener('click', () => show(col));
    col.addEventListener('blur', hide);
  });
  wrap.addEventListener('pointerleave', hide);
}

// ---------------- penanda & perubahan dari HP lain ----------------
function updateFsNavBadge() {
  const nav = document.getElementById('nav-foodsafety');
  if (!nav) return;
  let show = false;
  if (currentUser) {
    show = currentRole === 'supervisor'
      ? fsMeta.fsStatus === 'submitted' || (fsDashDocs || []).some(d => d.id !== todayDocId && d.fsStatus === 'submitted')
      : fsMeta.fsStatus === 'returned';
  }
  nav.classList.toggle('has-badge', show);
}

function onFsDataChanged() {
  const st = fsMeta.fsStatus || 'draft';
  const prev = fsLastSeenStatus;
  fsLastSeenStatus = st;
  if (currentUser && prev !== null && prev !== st) {
    if (st === 'approved' && fsMeta.fsApprovedBy !== currentUser) {
      showToast(`✓ Food Safety hari ini disetujui ${fsMeta.fsApprovedBy || 'supervisor'}`, 'success');
    } else if (st === 'returned' && fsMeta.fsReturnedBy !== currentUser) {
      showToast(`↩ Food Safety dikembalikan ${fsMeta.fsReturnedBy || 'supervisor'}. Cek catatannya.`, 'error');
    } else if (st === 'submitted' && currentRole === 'supervisor' && fsMeta.fsSubmittedBy !== currentUser) {
      showToast(`⏳ ${fsMeta.fsSubmittedBy || 'Staff'} mengirim Food Safety, menunggu approval Anda`, 'success');
    }
  }
  updateFsNavBadge();
  if (activeView === 'fsdash' && fsDashDocs) renderFsDashboard();
}

document.getElementById('fs-body')?.addEventListener('focusout', () => {
  if (!fsRenderDeferred) return;
  setTimeout(() => {
    if (fsRenderDeferred && !document.activeElement?.closest?.('#fs-body textarea')) renderFoodSafety();
  }, 50);
});
document.getElementById('fsdash-body')?.addEventListener('focusout', () => {
  if (!fsDashDeferred) return;
  setTimeout(() => {
    if (fsDashDeferred && !document.activeElement?.closest?.('#fsdash-body textarea')) renderFsDashboard();
  }, 50);
});

// ---------------- notifikasi push di HP ----------------
async function pushState() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (!('serviceWorker' in navigator) || !('Notification' in window) || !('PushManager' in window)) {
    return ios && !standalone ? 'ios-install' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'off';
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    return sub ? 'on' : 'off';
  } catch { return 'off'; }
}

function notifRowHtml(state) {
  switch (state) {
    case null: return '';
    case 'on': return '<div class="fs-notif on">🔔 Notifikasi aktif di HP ini</div>';
    case 'off': return '<div class="fs-notif">🔕 Notifikasi belum aktif di HP ini <button class="notif-btn" onclick="enablePush()">AKTIFKAN</button></div>';
    case 'denied': return '<div class="fs-notif warn">🔕 Notifikasi diblokir. Izinkan lewat pengaturan situs di browser, lalu buka ulang aplikasi.</div>';
    case 'ios-install': return '<div class="fs-notif warn">🔕 iPhone: tambahkan aplikasi ke Layar Utama dulu, lalu buka dari ikonnya agar notifikasi bisa aktif.</div>';
    default: return '<div class="fs-notif warn">🔕 Browser ini tidak mendukung notifikasi. Gunakan Chrome di Android.</div>';
  }
}

async function updateNotifUI() {
  const state = await pushState();
  lastPushState = state;
  const banner = document.getElementById('notif-banner');
  const snoozed = Number(localStorage.getItem('notif_banner_snooze') || 0) > Date.now();
  let html = '';
  if (currentUser && !snoozed) {
    if (state === 'off') html = '<span>🔔 Aktifkan notifikasi agar HP ini dapat kabar saat Food Safety dikirim atau di-approve.</span><button class="notif-btn" onclick="enablePush()">AKTIFKAN</button>';
    else if (state === 'ios-install') html = '<span>🔔 Di iPhone, notifikasi hanya jalan dari ikon aplikasi: tekan Bagikan → <b>Tambah ke Layar Utama</b>, lalu buka dari ikon itu.</span>';
  }
  if (banner) {
    banner.innerHTML = html ? `${html}<button class="notif-close" onclick="snoozeNotifBanner()" aria-label="Tutup">×</button>` : '';
    banner.classList.toggle('hidden', !html);
  }
  const row = document.getElementById('fsdash-notif');
  if (row) row.innerHTML = notifRowHtml(state);
}

window.snoozeNotifBanner = function() {
  localStorage.setItem('notif_banner_snooze', String(Date.now() + 24 * 60 * 60 * 1000));
  updateNotifUI();
};

window.enablePush = async function() {
  try {
    if (!('Notification' in window)) throw new Error('Browser ini tidak mendukung notifikasi.');
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') { showToast('🔕 Izin notifikasi tidak diberikan.', 'error'); return; }
    await subscribePush();
    showToast('🔔 Notifikasi aktif di HP ini', 'success');
  } catch (e) {
    console.warn('Aktivasi notifikasi gagal:', e);
    showToast('⚠ ' + pushErrorText(e), 'error');
  } finally {
    updateNotifUI();
  }
};

function pushErrorText(e) {
  const msg = String((e && e.message) || '');
  if ((e && e.name === 'NotAllowedError') || /permission denied/i.test(msg)) {
    return 'Notifikasi diblokir di browser ini. Izinkan lewat pengaturan situs, lalu coba lagi.';
  }
  if ((e && e.name === 'AbortError') || /push service|registration failed/i.test(msg)) {
    return 'Layanan notifikasi browser tidak bisa dihubungi. Coba lagi nanti, atau gunakan Chrome versi terbaru.';
  }
  return msg || 'Gagal mengaktifkan notifikasi.';
}

async function subscribePush() {
  const reg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Service worker belum aktif. Muat ulang halaman lalu coba lagi.')), 8000))
  ]);
  const cfg = await fetch('/api/fs?action=config', { cache: 'no-store' }).then(r => r.json()).catch(() => ({}));
  if (!cfg.publicKey) throw new Error('Server notifikasi belum diatur (VAPID_PUBLIC_KEY).');
  const key = b64UrlToBytes(cfg.publicKey);
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameKey(sub.options && sub.options.applicationServerKey, key)) { await sub.unsubscribe(); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await callFsApi('subscribe', { subscription: sub.toJSON(), name: currentUser, role: currentRole });
}

function b64UrlToBytes(s) {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
function sameKey(a, b) {
  if (!a) return false;
  const x = new Uint8Array(a);
  return x.length === b.length && x.every((v, i) => v === b[i]);
}

// Setelah login: perbarui nama & peran pemilik HP ini di server tanpa bertanya lagi.
async function initPushForUser() {
  try {
    const state = await pushState();
    if (state === 'on' || (state === 'off' && Notification.permission === 'granted')) await subscribePush();
  } catch (e) {
    console.warn('Sinkron notifikasi:', e.message);
  }
  updateNotifUI();
}

// Notifikasi diketuk saat aplikasi sudah terbuka → langsung pindah ke halaman yang dituju.
function readDeepLink() {
  try {
    const p = new URLSearchParams(location.search);
    const view = p.get('view');
    if (!view) return null;
    history.replaceState(null, '', location.pathname);
    if (view !== 'fsdash' && view !== 'foodsafety') return null;
    const date = p.get('date') || '';
    return { view, date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null };
  } catch { return null; }
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (!e.data || e.data.type !== 'open-view') return;
    let link = null;
    try {
      const u = new URL(e.data.url, location.origin);
      const view = u.searchParams.get('view');
      const date = u.searchParams.get('date') || '';
      if (view === 'fsdash' || view === 'foodsafety') link = { view, date: DATE_ID_RE.test(date) ? date : null };
    } catch {}
    if (!link) return;
    if (currentUser) { fsDashFocusDate = link.date; showScreen(link.view); }
    else pendingDeepLink = link;
  });
  if (navigator.serviceWorker.startMessages) navigator.serviceWorker.startMessages();
}

// =====================================================================
// v8: POINT SA DISIMPAN PER ITEM, PERGANTIAN HARI, DAN MODE TANPA SINYAL
// =====================================================================
function readLocalJson(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
function saveLocalCopies() {
  try {
    localStorage.setItem(`audit_sa_${todayDocId}`, JSON.stringify(checklistData));
    localStorage.setItem(`audit_fs_${todayDocId}`, JSON.stringify(foodSafetyData));
  } catch (e) { console.warn('Penyimpanan di HP gagal:', e); }
}
function withTimeout(promise, ms) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Waktu tunggu habis')), ms); })
  ]).finally(() => clearTimeout(timer));
}

// ---------------- Point SA: simpan per item ----------------
function readSaPending() { return readLocalJson(`audit_sa_pending_${todayDocId}`); }
function saveSaPending() {
  try { localStorage.setItem(`audit_sa_pending_${todayDocId}`, JSON.stringify(saPending)); }
  catch (e) { console.warn('Penyimpanan di HP gagal:', e); }
}
// Perubahan yang belum tersimpan tetap ditampilkan walau data dari server datang belakangan.
function applySaPending() {
  Object.keys(saPending).forEach(id => { checklistData[id] = { ...saPending[id] }; });
}
function queueSaSave(itemId) {
  saPending[itemId] = { ...checklistData[itemId] };
  saveSaPending();
  saveLocalCopies();
  clearTimeout(saSaveTimer);
  saSaveTimer = setTimeout(flushSaSave, 800);
}
// Hanya item yang berubah yang ditulis, dan status laporan (draft/terkirim) tidak disentuh.
async function flushSaSave() {
  clearTimeout(saSaveTimer);
  const dayId = todayDocId;
  const ids = Object.keys(saPending);
  if (!ids.length || !isOnline) return;
  const batch = {};
  ids.forEach(id => { batch[id] = { ...saPending[id] }; });
  try {
    await setDoc(doc(db, 'audits', dayId), {
      date: dayId, items: batch,
      lastUpdatedBy: currentUser || 'system', lastUpdated: serverTimestamp()
    }, { merge: true });
    if (dayId !== todayDocId) { settleOldDayPending(`audit_sa_pending_${dayId}`, batch); return; }
    ids.forEach(id => { if (JSON.stringify(saPending[id]) === JSON.stringify(batch[id])) delete saPending[id]; });
    saveSaPending();
  } catch (e) { console.warn('Gagal menyimpan Point SA:', e); }
}

// Hari berganti saat penyimpanan masih berjalan: dari antrean hari lama,
// hapus hanya item yang benar-benar sudah terkirim. Sisanya dikirim flushOldPending().
function settleOldDayPending(key, batch) {
  const rest = readLocalJson(key);
  Object.keys(batch).forEach(id => { if (JSON.stringify(rest[id]) === JSON.stringify(batch[id])) delete rest[id]; });
  try {
    if (Object.keys(rest).length) localStorage.setItem(key, JSON.stringify(rest));
    else localStorage.removeItem(key);
  } catch {}
}

// ---------------- pergantian hari ----------------
// Aplikasi yang dibiarkan terbuka melewati tengah malam otomatis pindah ke laporan hari baru.
async function checkDayChange() {
  const id = getTodayId();
  if (id === todayDocId || dayChanging) return;
  dayChanging = true;
  try {
    // Perubahan yang belum terkirim tetap masuk ke laporan hari sebelumnya.
    // Kalau sinyal lemah, sisanya dikirim belakangan oleh flushOldPending().
    await withTimeout(Promise.allSettled([flushSaSave(), flushFsSave()]), 8000).catch(() => {});
    todayDocId = id;
    checklistData = {};
    foodSafetyData = {};
    saPending = readSaPending();
    fsPending = readFsPending();
    fsMeta = readFsMetaLocal();
    fsDashDocs = null;
    startRealtimeSync();
    if (currentUser) {
      await loadTodayData();
      fsLastSeenStatus = fsMeta.fsStatus || 'draft';
      showScreen(activeView);
      updateFsNavBadge();
      showToast(`📅 Hari sudah berganti. Sekarang mengisi laporan ${formatDate(dateFromId(id))}.`, 'success');
    }
  } catch (e) {
    console.warn('Pergantian hari gagal:', e);
  } finally {
    dayChanging = false;
  }
}

// ---------------- perubahan hari sebelumnya yang belum terkirim ----------------
// Contoh: HP tanpa sinyal saat tengah malam. Perubahannya dikirim begitu sinyal ada.
function flushOldPending() {
  if (!oldPendingJob) oldPendingJob = sendOldPending().finally(() => { oldPendingJob = null; });
  return oldPendingJob;
}
async function sendOldPending() {
  if (!isOnline) return 0;
  let sent = 0;
  for (const key of Object.keys(localStorage)) {
    const m = key.match(/^audit_(sa|fs)_pending_(\d{4}-\d{2}-\d{2})$/);
    if (!m || m[2] === todayDocId) continue;
    const [, kind, dayId] = m;
    const batch = readLocalJson(key);
    const ids = Object.keys(batch);
    if (!ids.length) { localStorage.removeItem(key); continue; }
    try {
      if (kind === 'fs') {
        // Food Safety yang sudah dikirim/disetujui tidak boleh berubah lagi.
        const snap = await withTimeout(getDoc(doc(db, 'audits', dayId)), 8000);
        const st = snap.exists() ? snap.data().fsStatus : null;
        if (st === 'submitted' || st === 'approved') { localStorage.removeItem(key); continue; }
      }
      const data = kind === 'sa'
        ? { date: dayId, items: batch, lastUpdatedBy: currentUser || 'system', lastUpdated: serverTimestamp() }
        : { date: dayId, foodSafety: batch, fsLastUpdatedBy: currentUser || 'system', fsLastUpdated: serverTimestamp() };
      await withTimeout(setDoc(doc(db, 'audits', dayId), data, { merge: true }), 15000);
      localStorage.removeItem(key);
      sent += ids.length;
    } catch (e) { console.warn('Sinkron data hari sebelumnya gagal:', e); }
  }
  return sent;
}

// ---------------- penyimpanan di HP ----------------
// Salinan lokal yang lebih dari 14 hari dihapus agar penyimpanan browser tidak penuh.
// Perubahan yang belum terkirim (audit_*_pending_*) tidak ikut dihapus.
function pruneOldLocalData() {
  try {
    const cutoff = toDateId(new Date(Date.now() - 14 * 24 * 60 * 60 * 1000));
    Object.keys(localStorage).forEach(key => {
      const m = key.match(/^audit_(sa|fs|fsmeta)_(\d{4}-\d{2}-\d{2})$/);
      if (m && m[2] < cutoff) localStorage.removeItem(key);
    });
  } catch {}
}

// Cadangan bila event focusout tidak muncul (misalnya keyboard HP ditutup tanpa menyentuh layar lain):
// tampilan yang tertunda digambar ulang begitu tidak ada lagi catatan yang sedang diketik.
function watchDeferredRenders() {
  if (deferredRenderTimer) return;
  deferredRenderTimer = setInterval(() => {
    const typingIn = (sel) => !!document.activeElement?.closest?.(sel);
    if (saRenderDeferred && !typingIn('#checklist-body textarea')) renderChecklist();
    if (fsRenderDeferred && !typingIn('#fs-body textarea')) renderFoodSafety();
    if (fsDashDeferred && !typingIn('#fsdash-body textarea')) { if (fsDashDocs) renderFsDashboard(); else fsDashDeferred = false; }
    if (!saRenderDeferred && !fsRenderDeferred && !fsDashDeferred) { clearInterval(deferredRenderTimer); deferredRenderTimer = null; }
  }, 1000);
}

document.getElementById('checklist-body')?.addEventListener('focusout', () => {
  if (!saRenderDeferred) return;
  setTimeout(() => {
    if (saRenderDeferred && !document.activeElement?.closest?.('#checklist-body textarea')) renderChecklist();
  }, 50);
});
setInterval(checkDayChange, 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDayChange(); });
pruneOldLocalData();
