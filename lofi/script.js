const STORE_KEY = 'lofi_debt_app_v1';
const PIN_KEY = 'lofi_debt_app_pin';

function loadStore(){
  const raw = localStorage.getItem(STORE_KEY);
  return raw ? JSON.parse(raw) : {transactions: []};
}
function saveStore(store){
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}
function formatRp(n){
  try{ return 'Rp' + Number(n).toLocaleString('id-ID'); }catch(e){return 'Rp0'}
}
function calcSummary(){
  const s = loadStore();
  let utang=0, piutang=0;
  s.transactions.forEach(t=>{ if(t.tipe==='utang') utang += Number(t.jumlah); else piutang += Number(t.jumlah)});
  return {utang, piutang};
}

// --- FUNGSI OTENTIKASI ---
function requireAuthOrRedirect(){
  const pin = localStorage.getItem(PIN_KEY);
  const current = document.location.pathname.split('/').pop();
  
  // Jika PIN BELUM DISET (DEMO MODE) atau sedang di halaman Login, biarkan
  if(!pin || current==='login.html' || current==='index.html') return;
  
  // Jika PIN ADA, tapi BELUM ADA sesi otentikasi, redirect ke login
  if(!sessionStorage.getItem('lofi_authenticated')){
    location.href = 'login.html';
  }
}
function initLogin(){
  const pinInput = document.getElementById('pinInput');
  const loginBtn = document.getElementById('loginBtn');
  const setupBtn = document.getElementById('setupBtn');

  // Cek apakah PIN sudah ada atau belum
  const currentPin = localStorage.getItem(PIN_KEY);
  if (currentPin) {
      setupBtn.textContent = 'Lupa PIN?';
      setupBtn.onclick = () => alert("Untuk demo, jika lupa PIN silakan Hapus Data App di Pengaturan Browser.");
  } else {
      setupBtn.textContent = 'Atur PIN Baru';
      setupBtn.onclick = () => {
          const newPin = prompt("Masukkan PIN 4-6 digit untuk diatur:");
          if (newPin && newPin.length >= 4 && newPin.length <= 6) {
              localStorage.setItem(PIN_KEY, newPin);
              alert("PIN berhasil diatur. Silakan login.");
              location.reload();
          } else if (newPin !== null) {
              alert("PIN harus 4-6 digit.");
          }
      };
  }

  loginBtn.onclick = () => {
      const inputPin = pinInput.value;
      if (!currentPin || inputPin === currentPin) {
          // Jika PIN belum diatur, atau PIN benar, otentikasi berhasil
          sessionStorage.setItem('lofi_authenticated', 'true');
          location.href = 'dashboard.html';
      } else {
          alert('PIN salah atau tidak sesuai.');
      }
  };
}
// -------------------------

// --- FUNGSI SMOOTH SCROLLING ---
/**
 * Menginisialisasi smooth scrolling untuk elemen link yang ditargetkan.
 * Hanya berfungsi jika href dimulai dengan '#'.
 */
function initSmoothScrolling(selector){
  let links = document.querySelectorAll(selector);
  links.forEach(target =>{
     target.onclick = function(e){
        let href = target.getAttribute('href');
        // Hanya proses jika href adalah ID dan elemennya ada
        if(href && href.startsWith('#') && document.querySelector(href)){
           e.preventDefault(); 
           let offetTop = document.querySelector(href).offsetTop;
           window.scroll({ 
              top : offetTop,
              behavior : "smooth"
           });
        }
     };
  });
}
// -----------------------------

// --- PAGE INITIALIZERS ---
document.addEventListener('DOMContentLoaded', function(){
  // 1. Cek Autentikasi
  requireAuthOrRedirect();

  // 2. Inisialisasi halaman berdasarkan nama file
  const path = document.location.pathname.split('/').pop();
  if(path==='login.html'){ initLogin(); }
  if(path==='dashboard.html' || path===''){ initDashboard(); }
  if(path==='form.html'){ initForm(); }
  if(path==='list.html'){ initList(); }
  if(path==='settings.html'){ initSettings(); }
  
  // 3. Panggil smooth scrolling untuk navigasi internal (hanya di dashboard.html)
  if(path==='dashboard.html'){
    // Target link di Bottombar/Navigasi Topbar yang memiliki href="#id"
    initSmoothScrolling('.nav a'); 
  }
});

// Dashboard
function initDashboard(){
  requireAuthOrRedirect();
  const totalUtang = document.getElementById('totalUtang');
  const totalPiutang = document.getElementById('totalPiutang');
  const recentList = document.getElementById('recentList');
  if(totalUtang && totalPiutang){
    const s = calcSummary();
    totalUtang.textContent = formatRp(s.utang);
    totalPiutang.textContent = formatRp(s.piutang);
  }
  if(recentList){
    const store = loadStore();
    const items = store.transactions.slice().sort((a,b)=> new Date(b.tanggal)-new Date(a.tanggal)).slice(0,5);
    recentList.innerHTML = items.map(t=>`<li><div><strong>${t.nama_orang}</strong><div class="meta">${t.tipe} • ${t.tanggal} • ${formatRp(t.jumlah)}</div></div></li>`).join('') || '<li class="muted">Belum ada transaksi</li>';
  }
}

// Form
function initForm(){
  requireAuthOrRedirect();
  const form = document.getElementById('transForm');
  const cancel = document.getElementById('cancelBtn');
  form && form.addEventListener('submit', function(e){
    e.preventDefault();
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    data.jumlah = Number(data.jumlah)||0;
    data.transaksi_id = 't_' + Date.now();
    // default tanggal handling
    if(!data.tanggal) data.tanggal = new Date().toISOString().slice(0,10);
    const store = loadStore();
    store.transactions.push(data);
    saveStore(store);
    alert('Transaksi disimpan (demo).');
    location.href = 'dashboard.html';
  });
  cancel && cancel.addEventListener('click', ()=> location.href='dashboard.html');
}

// List
function initList(){
  requireAuthOrRedirect();
  const list = document.getElementById('transList');
  if(list){
    const store = loadStore();
    const items = store.transactions.slice().sort((a,b)=> new Date(b.tanggal)-new Date(a.tanggal));
    if(items.length===0){ list.innerHTML = '<li class="muted">Belum ada transaksi</li>'; return; }
    list.innerHTML = items.map(t=>{
      return `<li id="${t.transaksi_id}"><div>
        <strong>${t.nama_orang}</strong>
        <div class="meta">${t.tipe} • ${t.tanggal} • ${formatRp(t.jumlah)}</div>
      </div>
      <div>
        <button onclick="editTrans('${t.transaksi_id}')" class="btn ghost">Edit</button>
        <button onclick="deleteTrans('${t.transaksi_id}')" class="btn" style="background: #e55;">Hapus</button>
      </div></li>`;
    }).join('');
  }
}

function editTrans(id){
  const store = loadStore();
  const t = store.transactions.find(x=>x.transaksi_id===id);
  if(!t){ alert('Transaksi tidak ditemukan'); return; }
  // Simpler: store temp edit object in session and redirect to form with query param
  sessionStorage.setItem('editing', JSON.stringify(t));
  location.href = 'form.html?edit=1';
}

function deleteTrans(id){
  if(!confirm('Hapus transaksi ini?')) return;
  const store = loadStore();
  store.transactions = store.transactions.filter(x=>x.transaksi_id!==id);
  saveStore(store);
  location.reload();
}

// Settings
function initSettings(){
  requireAuthOrRedirect();
  const savePin = document.getElementById('savePin');
  const newPin = document.getElementById('newPin');
  const clearData = document.getElementById('clearData');
  const exportBtn = document.getElementById('exportBtn');
  const importBtn = document.getElementById('importBtn');
  const fileInput = document.getElementById('fileInput');
  savePin && savePin.addEventListener('click', ()=>{
    if(newPin.value.length<4){ alert('PIN minimal 4 digit'); return; }
    localStorage.setItem(PIN_KEY, newPin.value);
    alert('PIN tersimpan.');
    // Setelah menyimpan PIN, wajibkan re-login untuk sesi ini
    sessionStorage.removeItem('lofi_authenticated');
  });
  clearData && clearData.addEventListener('click', ()=>{
    if(!confirm('Hapus semua data transaksi?')) return;
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem(PIN_KEY); // Hapus juga PIN
    sessionStorage.removeItem('lofi_authenticated');
    alert('Data dihapus.');
    location.href = 'login.html';
  });
  exportBtn && exportBtn.addEventListener('click', ()=>{
    const s = loadStore();
    const blob = new Blob([JSON.stringify(s, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'backup-transactions.json'; a.click();
    URL.revokeObjectURL(url);
  });
  fileInput && fileInput.addEventListener('change', (ev)=>{
    const f = ev.target.files[0]; if(!f) return;
    const reader = new FileReader();
    reader.onload = ()=>{
      try{
        const parsed = JSON.parse(reader.result);
        if(parsed.transactions) { saveStore(parsed); alert('Import berhasil'); location.reload(); }
        else alert('Format file tidak sesuai');
      }catch(e){ alert('Gagal membaca file'); }
    };
    reader.readAsText(f);
  });
}

// Extra: handle edit prefill when opening form with editing object
(function handleEditPrefill(){
  const q = new URLSearchParams(location.search);
  if(q.get('edit')==='1' && sessionStorage.getItem('editing')){
    const obj = JSON.parse(sessionStorage.getItem('editing'));
    // try prefill when DOM ready
    document.addEventListener('DOMContentLoaded', ()=>{
      const form = document.getElementById('transForm');
      if(!form) return;
      form.elements['tipe'].value = obj.tipe;
      form.elements['nama_orang'].value = obj.nama_orang;
      form.elements['jumlah'].value = obj.jumlah;
      form.elements['tanggal'].value = obj.tanggal;
      form.elements['catatan'].value = obj.catatan;
      // change submit handler to update instead of create
      form.removeEventListener('submit', ()=>{});
      form.addEventListener('submit', function(e){
        e.preventDefault();
        const fd = new FormData(form);
        const data = Object.fromEntries(fd.entries());
        data.jumlah = Number(data.jumlah)||0;
        data.transaksi_id = obj.transaksi_id;
        const store = loadStore();
        const idx = store.transactions.findIndex(x=>x.transaksi_id===obj.transaksi_id);
        if(idx>-1) store.transactions[idx] = data;
        saveStore(store);
        sessionStorage.removeItem('editing');
        alert('Transaksi diperbarui');
        location.href = 'list.html';
      });
    });
  }
})();