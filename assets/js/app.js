const pages={dashboard:["Dashboard","Pantau aktivitas pengadaan dan perkembangan harga supplier."],materials:["Master Material","Kelola daftar material, spesifikasi, kategori, dan satuan."],suppliers:["Master Supplier","Kelola informasi pemasok dan kontak PIC."],quotes:["Penawaran Harga","Catat dan kelola penawaran harga dari supplier."],compare:["Perbandingan Harga","Bandingkan penawaran untuk material yang sama."],history:["Riwayat Harga","Telusuri perubahan dan histori harga material."],users:["Pengguna","Kelola akun dan hak akses pengguna aplikasi."],settings:["Pengaturan","Atur konfigurasi dan preferensi aplikasi."]};
const $=s=>document.querySelector(s);
let materialRows=[];
let materialEditCode=null;
function go(p){const x=pages[p]||pages.dashboard;$("#pageTitle").textContent=x[0];$("#crumb").textContent=x[0];$("#pageSubtitle").textContent=x[1];document.querySelectorAll(".nav-item").forEach(n=>n.classList.toggle("active",n.dataset.page===p));$("#sidebar").classList.remove("open");$("#dashboardView").hidden=p!=="dashboard";$("#moduleView").hidden=p==="dashboard";$("#quickAction").hidden=p!=="materials";$("#exportBtn").hidden=p!=="materials";if(p==="materials")renderMaterials();else if(p!=="dashboard")renderComingSoon(p)}
function renderComingSoon(p){$("#moduleView").innerHTML='<div class="module-panel"><h3>'+pages[p][0]+'</h3><p class="sub">Modul ini akan dikembangkan setelah Master Material selesai.</p></div>'}
function renderMaterials(){materialEditCode=null;$("#moduleView").innerHTML=`
 <div class="section-caption"><div><h2>Data master material</h2><p>Kelola identitas dan spesifikasi seluruh material perusahaan.</p></div><div class="period" id="materialCount">Memuat data...</div></div>
 <div class="module-panel" id="materialFormPanel"><h3 id="materialFormTitle">Tambah material baru</h3><p class="sub">Gunakan nama dan spesifikasi yang konsisten agar penawaran supplier mudah dibandingkan.</p>
 <form id="materialForm"><div class="form-grid">
 <div class="field"><label>Nama material <em>*</em></label><input name="namaMaterial" required maxlength="150" placeholder="Contoh: Kain Polyester"></div>
 <div class="field"><label>Kategori <em>*</em></label><input name="kategori" required maxlength="80" placeholder="Contoh: Kain, Aksesoris, Kemasan"></div>
 <div class="field"><label>Spesifikasi</label><input name="spesifikasi" maxlength="250" placeholder="Contoh: 180 GSM, lebar 150 cm"></div>
 <div class="field"><label>Merk</label><input name="merk" maxlength="100" placeholder="Nama merk (jika ada)"></div>
 <div class="field"><label>Satuan <em>*</em></label><input name="satuan" required maxlength="30" placeholder="Meter, pcs, kg, roll"></div>
 </div><div id="materialFormMessage"></div><div class="form-footer"><button type="button" class="btn btn-light" id="resetMaterial">Reset</button><button type="submit" class="btn btn-primary" id="saveMaterial">Simpan material</button></div></form></div>
 <div class="module-panel"><div class="panel-head"><div><h3>Daftar material</h3><p>Data aktif dan arsip material.</p></div><button class="text-btn" id="reloadMaterials">↻ Muat ulang</button></div>
 <div class="module-toolbar"><div class="search-box"><span>⌕</span><input id="materialSearch" placeholder="Cari kode, nama, kategori, atau spesifikasi..."></div><button class="btn btn-light" id="clearSearch">Bersihkan</button></div>
 <div class="table-wrap"><table class="data-table"><thead><tr><th>KODE</th><th>NAMA MATERIAL</th><th>KATEGORI</th><th>SPESIFIKASI</th><th>MERK</th><th>SATUAN</th><th>STATUS</th><th>AKSI</th></tr></thead><tbody id="materialTable"><tr><td colspan="8" class="loading-row">Memuat data material...</td></tr></tbody></table></div><div class="table-meta" id="materialTableMeta"></div></div>`;
 $("#materialForm").addEventListener("submit",saveMaterial);$("#resetMaterial").addEventListener("click",resetMaterialForm);$("#reloadMaterials").addEventListener("click",loadMaterials);$("#materialSearch").addEventListener("input",filterMaterials);$("#clearSearch").addEventListener("click",()=>{$("#materialSearch").value="";filterMaterials()});loadMaterials()}
function safe(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function api(action,payload={}){if(!window.SPM_API?.configured())throw new Error("URL Web App Apps Script belum diatur pada assets/js/config.js.");const out=await SPM_API.request(action,payload);if(out&&out.success===false)throw new Error(out.message||"Permintaan gagal.");return out.data??out}
async function loadMaterials(){const body=$("#materialTable");if(body)body.innerHTML='<tr><td colspan="8" class="loading-row">Memuat data material...</td></tr>';try{const d=await api("listMaterials");materialRows=Array.isArray(d)?d:(d.items||[]);filterMaterials();const n=$("#materialCount");if(n)n.textContent=materialRows.length+" material";}catch(e){if(body)body.innerHTML='<tr><td colspan="8" class="empty-table"><b>Data belum dapat dimuat</b>'+safe(e.message)+'</td></tr>';const n=$("#materialCount");if(n)n.textContent="Koneksi belum tersedia"}}
function filterMaterials(){const q=($("#materialSearch")?.value||"").toLowerCase();const rows=materialRows.filter(x=>[x.kodeMaterial,x.namaMaterial,x.kategori,x.spesifikasi,x.merk,x.satuan].join(" ").toLowerCase().includes(q));const body=$("#materialTable");if(!body)return;body.innerHTML=rows.length?rows.map(x=>'<tr><td><span class="code-tag">'+safe(x.kodeMaterial)+'</span></td><td><b>'+safe(x.namaMaterial)+'</b></td><td>'+safe(x.kategori)+'</td><td>'+safe(x.spesifikasi||"—")+'</td><td>'+safe(x.merk||"—")+'</td><td>'+safe(x.satuan)+'</td><td><span class="status-pill '+(x.status==="NONAKTIF"?"inactive":"")+'">'+safe(x.status||"AKTIF")+'</span></td><td><div class="table-actions"><button class="table-action" data-edit="'+safe(x.kodeMaterial)+'">Edit</button><button class="table-action" data-toggle="'+safe(x.kodeMaterial)+'">'+(x.status==="NONAKTIF"?"Aktifkan":"Arsipkan")+'</button></div></td></tr>').join(""):'<tr><td colspan="8" class="empty-table"><b>Belum ada data material</b>Tambahkan material pertama menggunakan formulir di atas.</td></tr>';$("#materialTableMeta").textContent="Menampilkan "+rows.length+" dari "+materialRows.length+" material";body.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>editMaterial(b.dataset.edit)));body.querySelectorAll("[data-toggle]").forEach(b=>b.addEventListener("click",()=>toggleMaterial(b.dataset.toggle)))}
async function saveMaterial(ev){ev.preventDefault();const f=ev.currentTarget;const payload=Object.fromEntries(new FormData(f).entries());payload.kodeMaterial=materialEditCode;const btn=$("#saveMaterial");btn.disabled=true;btn.textContent="Menyimpan...";$("#materialFormMessage").innerHTML="";try{await api("saveMaterial",payload);$("#materialFormMessage").innerHTML='<div class="module-alert success">Data material berhasil disimpan.</div>';resetMaterialForm(false);await loadMaterials()}catch(e){$("#materialFormMessage").innerHTML='<div class="module-alert error">'+safe(e.message)+'</div>'}finally{btn.disabled=false;btn.textContent="Simpan material"}}
function resetMaterialForm(clear=true){$("#materialForm")?.reset();materialEditCode=null;$("#materialFormTitle").textContent="Tambah material baru";$("#saveMaterial").textContent="Simpan material";if(clear)$("#materialFormMessage").innerHTML=""}
function editMaterial(code){const x=materialRows.find(r=>r.kodeMaterial===code);if(!x)return;materialEditCode=code;const f=$("#materialForm");for(const k of ["namaMaterial","kategori","spesifikasi","merk","satuan"])f.elements[k].value=x[k]||"";$("#materialFormTitle").textContent="Ubah material · "+code;$("#saveMaterial").textContent="Simpan perubahan";$("#materialFormMessage").innerHTML="";$("#materialFormPanel").scrollIntoView({behavior:"smooth",block:"start"})}
async function toggleMaterial(code){const x=materialRows.find(r=>r.kodeMaterial===code);if(!x)return;const next=x.status==="NONAKTIF"?"AKTIF":"NONAKTIF";if(!confirm((next==="NONAKTIF"?"Arsipkan":"Aktifkan kembali")+" material "+code+"? Data dan riwayatnya tidak akan dihapus."))return;try{await api("setMaterialStatus",{kodeMaterial:code,status:next});await loadMaterials()}catch(e){alert(e.message)}}
document.querySelectorAll("[data-page]").forEach(n=>n.addEventListener("click",()=>go(n.dataset.page)));$("#menuToggle").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));$(".notice-close").addEventListener("click",()=>$(".notice").remove());$("#quickAction").addEventListener("click",()=>go("materials"));$("#refreshBtn").addEventListener("click",()=>location.reload());$("#exportBtn").addEventListener("click",()=>{const rows=[["Kode","Nama Material","Kategori","Spesifikasi","Merk","Satuan","Status"],...materialRows.map(x=>[x.kodeMaterial,x.namaMaterial,x.kategori,x.spesifikasi,x.merk,x.satuan,x.status])];const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}));a.download="master-material-spm.csv";a.click();URL.revokeObjectURL(a.href)});$(".system-status").innerHTML="<i></i> "+(SPM_API.configured()?"Endpoint dikonfigurasi":"Frontend siap · backend belum dihubungkan");

/* Google Identity Services login */
window.initializeSpmLogin = function () {
  const message = document.getElementById("loginMessage");
  if (!window.SPM_CONFIG.GOOGLE_CLIENT_ID) {
    if (message) message.textContent = "Google Client ID belum dikonfigurasi.";
    return;
  }
  const start = () => {
    if (!window.google || !google.accounts || !google.accounts.id) {
      setTimeout(start, 250);
      return;
    }
    google.accounts.id.initialize({
      client_id: window.SPM_CONFIG.GOOGLE_CLIENT_ID,
      callback: async response => {
        try {
          message.textContent = "Memeriksa akun...";
          SPM_API.setToken(response.credential);
          const session = await SPM_API.request("getSession");
          const user = session.data || session;
          document.getElementById("loginGate").style.display = "none";
          const profile = document.querySelector(".profile");
          if (profile) profile.innerHTML = '<div class="avatar">' + safe((user.name || user.email || "SP").slice(0,2).toUpperCase()) + '</div><div><b>' + safe(user.name || user.email) + '</b><small>' + safe(user.role || "Pengguna") + '</small></div>';
          const status = document.querySelector(".system-status");
          if (status) status.innerHTML = "<i></i> Terhubung · " + safe(user.email || "");
        } catch (error) {
          SPM_API.setToken(null);
          message.textContent = error.message || "Login gagal.";
        }
      }
    });
    const button = document.getElementById("googleSignInButton");
    if (button) google.accounts.id.renderButton(button, { theme: "outline", size: "large", shape: "rectangular", text: "signin_with", width: 280 });
  };
  start();
};
document.addEventListener("DOMContentLoaded", () => {
  if (window.initializeSpmLogin) window.initializeSpmLogin();
});
