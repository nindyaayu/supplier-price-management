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

/* Google Identity Services: sesi browser maksimal 50 menit agar refresh tidak meminta login lagi. */
const SPM_SESSION_KEY = 'spm_session_v1';
const SPM_SESSION_LIMIT = 50 * 60 * 1000;
function spmShowApp(user) {
  document.getElementById('loginGate').style.display = 'none';
  const profile=document.querySelector('.profile');
  if(profile)profile.innerHTML='<div class="avatar">'+safe((user.name||user.email||'SP').slice(0,2).toUpperCase())+'</div><div><b>'+safe(user.name||user.email)+'</b><small>'+safe(user.role||'Pengguna')+'</small></div>';
  const status=document.querySelector('.system-status');
  if(status)status.innerHTML='<i></i> Terhubung · '+safe(user.email||'');
  if(typeof loadDashboardSummary==='function')loadDashboardSummary();
}
async function spmRestoreSession(){
  try{
    const raw=sessionStorage.getItem(SPM_SESSION_KEY);
    if(!raw)return false;
    const saved=JSON.parse(raw);
    if(!saved.token||!saved.expiresAt||Date.now()>saved.expiresAt){sessionStorage.removeItem(SPM_SESSION_KEY);return false;}
    SPM_API.setToken(saved.token);
    const result=await SPM_API.request('getSession');
    spmShowApp(result.data||result);
    return true;
  }catch(e){SPM_API.setToken(null);sessionStorage.removeItem(SPM_SESSION_KEY);return false;}
}
window.initializeSpmLogin=function(){
  const message=document.getElementById('loginMessage');
  let initialized=false;
  const startLogin=()=>{
    if(initialized)return;
    if(!window.google?.accounts?.id){setTimeout(startLogin,250);return;}
    if(!window.SPM_CONFIG?.GOOGLE_CLIENT_ID){
      if(message)message.textContent='Google Client ID belum dikonfigurasi.';
      return;
    }
    initialized=true;
    google.accounts.id.initialize({
      client_id:window.SPM_CONFIG.GOOGLE_CLIENT_ID,
      callback:async response=>{
        try{
          if(message)message.textContent='Memeriksa akun...';
          SPM_API.setToken(response.credential);
          const result=await SPM_API.request('getSession');
          const user=result.data||result;
          sessionStorage.setItem(SPM_SESSION_KEY,JSON.stringify({token:response.credential,expiresAt:Date.now()+SPM_SESSION_LIMIT}));
          spmShowApp(user);
        }catch(error){
          SPM_API.setToken(null);
          sessionStorage.removeItem(SPM_SESSION_KEY);
          if(message)message.textContent=error.message||'Login gagal.';
        }
      }
    });
    const button=document.getElementById('googleSignInButton');
    if(button)google.accounts.id.renderButton(button,{theme:'outline',size:'large',shape:'rectangular',text:'signin_with',width:280});
    // Restore session only after the sign-in button is visible.
    spmRestoreSession();
  };
  startLogin();
};
document.addEventListener('DOMContentLoaded',()=>window.initializeSpmLogin?.());

/* SPM modal master-data experience + supplier module */
function spmModalOpen(title, body) {
  let root = document.getElementById('spmModal');
  if (!root) {
    root = document.createElement('div');
    root.id = 'spmModal';
    root.className = 'spm-modal';
    root.innerHTML = '<div class="spm-modal-backdrop" data-close-modal></div><section class="spm-modal-card" role="dialog" aria-modal="true"><header><div><small>SUPPLIER PRICE MANAGEMENT</small><h2 id="spmModalTitle"></h2></div><button type="button" class="spm-modal-x" data-close-modal aria-label="Tutup">×</button></header><div id="spmModalBody"></div></section>';
    document.body.appendChild(root);
    root.querySelectorAll('[data-close-modal]').forEach(el=>el.addEventListener('click',spmModalClose));
    document.addEventListener('keydown',e=>{if(e.key==='Escape')spmModalClose()});
  }
  root.querySelector('#spmModalTitle').textContent=title;
  root.querySelector('#spmModalBody').innerHTML=body;
  root.classList.add('show');
  document.body.classList.add('modal-open');
}
function spmModalClose(){document.getElementById('spmModal')?.classList.remove('show');document.body.classList.remove('modal-open')}
function spmModalMessage(id,msg,type='error'){const el=document.getElementById(id);if(el)el.innerHTML='<div class="module-alert '+type+'">'+safe(msg)+'</div>'}
let supplierRows=[];
let supplierEditCode=null;
function renderMaterials(){
  materialEditCode=null;
  $('#moduleView').innerHTML=`
    <div class="section-caption"><div><h2>Data master material</h2><p>Kelola identitas dan spesifikasi seluruh material perusahaan.</p></div><div class="period" id="materialCount">Memuat data...</div></div>
    <div class="module-panel"><div class="panel-head"><div><h3>Daftar material</h3><p>Data aktif dan arsip material.</p></div><button class="btn btn-primary" id="addMaterial">＋ Tambah material</button></div>
    <div class="module-toolbar"><div class="search-box"><span>⌕</span><input id="materialSearch" placeholder="Cari kode, nama, kategori, atau spesifikasi..."></div><button class="btn btn-light" id="clearSearch">Bersihkan</button><button class="btn btn-light" id="reloadMaterials">↻ Muat ulang</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>KODE</th><th>NAMA MATERIAL</th><th>KATEGORI</th><th>SPESIFIKASI</th><th>MERK</th><th>SATUAN</th><th>STATUS</th><th>AKSI</th></tr></thead><tbody id="materialTable"><tr><td colspan="8" class="loading-row">Memuat data material...</td></tr></tbody></table></div><div class="table-meta" id="materialTableMeta"></div></div>`;
  $('#addMaterial').addEventListener('click',()=>spmMaterialModal());
  $('#reloadMaterials').addEventListener('click',loadMaterials);
  $('#materialSearch').addEventListener('input',filterMaterials);
  $('#clearSearch').addEventListener('click',()=>{$('#materialSearch').value='';filterMaterials()});
  loadMaterials();
}
function spmCompressImage(file){
  return new Promise((resolve,reject)=>{
    if(!file.type.startsWith('image/'))return reject(new Error('File harus berupa gambar.'));
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Foto gagal dibaca.'));
    reader.onload=()=>{
      const img=new Image();img.onerror=()=>reject(new Error('Format foto tidak dapat dibuka.'));
      img.onload=()=>{
        const scale=Math.min(1,1200/Math.max(img.width,img.height));
        const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
        canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL('image/jpeg',0.78));
      };
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}
function spmMaterialModal(row=null){
  materialEditCode=row?.kodeMaterial||null;
  const isEdit=!!row;
  spmModalOpen(isEdit?'Ubah material':'Tambah material baru',`
    <p class="spm-modal-desc">Lengkapi informasi material. Kolom bertanda * wajib diisi.</p>
    <form id="materialForm"><div class="form-grid">
    <div class="field"><label>Nama material <em>*</em></label><input name="namaMaterial" required maxlength="150" value="${safe(row?.namaMaterial)}" placeholder="Contoh: Kain Polyester"></div>
    <div class="field"><label>Kategori <em>*</em></label><input name="kategori" required maxlength="80" value="${safe(row?.kategori)}" placeholder="Kain, aksesoris, kemasan"></div>
    <div class="field"><label>Spesifikasi</label><input name="spesifikasi" maxlength="250" value="${safe(row?.spesifikasi)}" placeholder="Contoh: 180 GSM, lebar 150 cm"></div>
    <div class="field"><label>Merk</label><input name="merk" maxlength="100" value="${safe(row?.merk)}" placeholder="Nama merk (jika ada)"></div>
    <div class="field"><label>Satuan <em>*</em></label><input name="satuan" required maxlength="30" value="${safe(row?.satuan)}" placeholder="Meter, pcs, kg, roll"></div>
    <div class="field full-field"><label>Foto material</label><input type="file" id="materialPhoto" accept="image/*"><small class="sub">Format gambar. Foto akan diperkecil otomatis sebelum diunggah.</small><div id="materialPhotoPreview"></div></div>
    </div><div id="materialFormMessage"></div><div class="form-footer"><button type="button" class="btn btn-light" data-close-modal>Batal</button><button type="submit" class="btn btn-primary" id="saveMaterial">${isEdit?'Simpan perubahan':'Simpan material'}</button></div></form>`);
  $('#materialForm').addEventListener('submit',saveMaterial);
  $('#materialForm [data-close-modal]').addEventListener('click',spmModalClose);
}
function editMaterial(code){const x=materialRows.find(r=>r.kodeMaterial===code);if(x)spmMaterialModal(x)}
async function saveMaterial(ev){
  ev.preventDefault();const form=ev.currentTarget;const payload=Object.fromEntries(new FormData(form).entries());payload.kodeMaterial=materialEditCode;
  const photo=$('#materialPhoto')?.files?.[0];
  const btn=$('#saveMaterial');btn.disabled=true;btn.textContent='Menyiapkan...';
  try{
    if(photo)payload.foto=await spmCompressImage(photo);
    btn.textContent='Menyimpan...';await api('saveMaterial',payload);spmModalMessage('materialFormMessage','Data material berhasil disimpan.','success');await loadMaterials();setTimeout(spmModalClose,650)}
  catch(e){spmModalMessage('materialFormMessage',e.message)}
  finally{btn.disabled=false;btn.textContent=materialEditCode?'Simpan perubahan':'Simpan material'}
}
function renderSuppliers(){
  $('#moduleView').innerHTML=`
    <div class="section-caption"><div><h2>Data master supplier</h2><p>Kelola pemasok, PIC, dan informasi kontak.</p></div><div class="period" id="supplierCount">Memuat data...</div></div>
    <div class="module-panel"><div class="panel-head"><div><h3>Daftar supplier</h3><p>Data pemasok aktif dan arsip.</p></div><button class="btn btn-primary" id="addSupplier">＋ Tambah supplier</button></div>
    <div class="module-toolbar"><div class="search-box"><span>⌕</span><input id="supplierSearch" placeholder="Cari kode, nama, PIC, atau kontak..."></div><button class="btn btn-light" id="clearSupplierSearch">Bersihkan</button><button class="btn btn-light" id="reloadSuppliers">↻ Muat ulang</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>KODE</th><th>NAMA SUPPLIER</th><th>PIC</th><th>NO. HP</th><th>EMAIL</th><th>ALAMAT</th><th>STATUS</th><th>AKSI</th></tr></thead><tbody id="supplierTable"><tr><td colspan="8" class="loading-row">Memuat data supplier...</td></tr></tbody></table></div><div class="table-meta" id="supplierTableMeta"></div></div>`;
  $('#addSupplier').addEventListener('click',()=>spmSupplierModal());
  $('#reloadSuppliers').addEventListener('click',loadSuppliers);
  $('#supplierSearch').addEventListener('input',filterSuppliers);
  $('#clearSupplierSearch').addEventListener('click',()=>{$('#supplierSearch').value='';filterSuppliers()});
  loadSuppliers();
}
function spmSupplierModal(row=null){
  supplierEditCode=row?.kodeSupplier||null;const edit=!!row;
  spmModalOpen(edit?'Ubah supplier':'Tambah supplier baru',`
    <p class="spm-modal-desc">Masukkan identitas pemasok dan kontak yang dapat dihubungi.</p>
    <form id="supplierForm"><div class="form-grid">
    <div class="field"><label>Nama supplier <em>*</em></label><input name="namaSupplier" required maxlength="150" value="${safe(row?.namaSupplier)}" placeholder="Nama perusahaan pemasok"></div>
    <div class="field"><label>Nama PIC</label><input name="pic" maxlength="100" value="${safe(row?.pic)}" placeholder="Nama penanggung jawab"></div>
    <div class="field"><label>Nomor HP</label><input name="noHp" maxlength="30" value="${safe(row?.noHp)}" placeholder="08xxxxxxxxxx"></div>
    <div class="field"><label>WhatsApp</label><input name="whatsapp" maxlength="30" value="${safe(row?.whatsapp)}" placeholder="Nomor WhatsApp"></div>
    <div class="field"><label>Email</label><input name="email" type="email" maxlength="120" value="${safe(row?.email)}" placeholder="email@supplier.com"></div>
    <div class="field"><label>Alamat</label><input name="alamat" maxlength="250" value="${safe(row?.alamat)}" placeholder="Alamat supplier"></div>
    <div class="field full-field"><label>Keterangan</label><textarea name="keterangan" maxlength="500" placeholder="Catatan tambahan">${safe(row?.keterangan)}</textarea></div>
    </div><div id="supplierFormMessage"></div><div class="form-footer"><button type="button" class="btn btn-light" data-close-modal>Batal</button><button type="submit" class="btn btn-primary" id="saveSupplier">${edit?'Simpan perubahan':'Simpan supplier'}</button></div></form>`);
  $('#supplierForm').addEventListener('submit',saveSupplier);
  $('#supplierForm [data-close-modal]').addEventListener('click',spmModalClose);
}
async function loadSuppliers(){
  const body=$('#supplierTable');if(body)body.innerHTML='<tr><td colspan="8" class="loading-row">Memuat data supplier...</td></tr>';
  try{const d=await api('listSuppliers');supplierRows=Array.isArray(d)?d:(d.items||[]);filterSuppliers();$('#supplierCount').textContent=supplierRows.length+' supplier'}
  catch(e){if(body)body.innerHTML='<tr><td colspan="8" class="empty-table"><b>Data supplier belum dapat dimuat</b>'+safe(e.message)+'</td></tr>';$('#supplierCount').textContent='Koneksi belum tersedia'}
}
function filterSuppliers(){
  const q=($('#supplierSearch')?.value||'').toLowerCase();const rows=supplierRows.filter(x=>[x.kodeSupplier,x.namaSupplier,x.pic,x.noHp,x.email,x.alamat].join(' ').toLowerCase().includes(q));
  const body=$('#supplierTable');if(!body)return;
  body.innerHTML=rows.length?rows.map(x=>'<tr><td><span class="code-tag">'+safe(x.kodeSupplier)+'</span></td><td><b>'+safe(x.namaSupplier)+'</b></td><td>'+safe(x.pic||'—')+'</td><td>'+safe(x.noHp||'—')+'</td><td>'+safe(x.email||'—')+'</td><td>'+safe(x.alamat||'—')+'</td><td><span class="status-pill '+(x.status==='NONAKTIF'?'inactive':'')+'">'+safe(x.status||'AKTIF')+'</span></td><td><div class="table-actions"><button class="table-action" data-supplier-edit="'+safe(x.kodeSupplier)+'">Edit</button><button class="table-action" data-supplier-toggle="'+safe(x.kodeSupplier)+'">'+(x.status==='NONAKTIF'?'Aktifkan':'Arsipkan')+'</button></div></td></tr>').join(''):'<tr><td colspan="8" class="empty-table"><b>Belum ada data supplier</b>Tambahkan supplier pertama melalui tombol di atas.</td></tr>';
  $('#supplierTableMeta').textContent='Menampilkan '+rows.length+' dari '+supplierRows.length+' supplier';
  body.querySelectorAll('[data-supplier-edit]').forEach(b=>b.addEventListener('click',()=>{const x=supplierRows.find(r=>r.kodeSupplier===b.dataset.supplierEdit);if(x)spmSupplierModal(x)}));
  body.querySelectorAll('[data-supplier-toggle]').forEach(b=>b.addEventListener('click',()=>toggleSupplier(b.dataset.supplierToggle)));
}
async function saveSupplier(ev){
  ev.preventDefault();const payload=Object.fromEntries(new FormData(ev.currentTarget).entries());payload.kodeSupplier=supplierEditCode;
  const btn=$('#saveSupplier');btn.disabled=true;btn.textContent='Menyimpan...';
  try{await api('saveSupplier',payload);spmModalMessage('supplierFormMessage','Data supplier berhasil disimpan.','success');await loadSuppliers();setTimeout(spmModalClose,650)}
  catch(e){spmModalMessage('supplierFormMessage',e.message)}
  finally{btn.disabled=false;btn.textContent=supplierEditCode?'Simpan perubahan':'Simpan supplier'}
}
async function toggleSupplier(code){
  const x=supplierRows.find(r=>r.kodeSupplier===code);if(!x)return;const status=x.status==='NONAKTIF'?'AKTIF':'NONAKTIF';
  if(!confirm((status==='AKTIF'?'Aktifkan':'Arsipkan')+' supplier '+code+'?'))return;
  try{await api('setSupplierStatus',{kodeSupplier:code,status});await loadSuppliers()}catch(e){alert(e.message)}
}
function go(p){
  const x=pages[p]||pages.dashboard;$('#pageTitle').textContent=x[0];$('#crumb').textContent=x[0];$('#pageSubtitle').textContent=x[1];
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.page===p));
  $('#sidebar').classList.remove('open');$('#dashboardView').hidden=p!=='dashboard';$('#moduleView').hidden=p==='dashboard';
  $('#quickAction').hidden=!['materials','suppliers'].includes(p);$('#quickAction').textContent=p==='suppliers'?'＋ Tambah supplier':'＋ Tambah material';
  $('#exportBtn').hidden=p!=='materials';
  if(p==='materials')renderMaterials();else if(p==='suppliers')renderSuppliers();else if(p==='dashboard')loadDashboardSummary();else renderComingSoon(p);
}
async function loadDashboardSummary(){
  try{const d=await api('dashboardData');$('#totalMaterial').textContent=d.materials??'—';$('#totalSupplier').textContent=d.suppliers??'—';$('#totalQuotes').textContent=d.quotes??'—';$('#pendingQuotes').textContent=d.pending??'—'}catch(e){console.warn('Dashboard summary:',e.message)}
}

/* Quick action follows the active master-data page. */
$('#quickAction').addEventListener('click',function(e){
  e.stopImmediatePropagation();
  const active=document.querySelector('.nav-item.active')?.dataset.page;
  if(active==='suppliers')spmSupplierModal();else{if(!$('#moduleView').hidden&&active==='materials')spmMaterialModal();else go('materials'),spmMaterialModal()}
},true);
