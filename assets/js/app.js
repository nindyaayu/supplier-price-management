const pageInfo = {
 dashboard:["Dashboard","Pantau aktivitas pengadaan dan perkembangan harga supplier."],
 materials:["Master Material","Kelola daftar material, spesifikasi, kategori, dan satuan."],
 suppliers:["Master Supplier","Kelola informasi pemasok dan kontak PIC."],
 quotes:["Penawaran Harga","Catat dan kelola penawaran harga dari supplier."],
 compare:["Perbandingan Harga","Bandingkan penawaran untuk material yang sama."],
 history:["Riwayat Harga","Telusuri perubahan dan histori harga material."],
 users:["Pengguna","Kelola akun dan hak akses pengguna aplikasi."],
 settings:["Pengaturan","Atur konfigurasi dan preferensi aplikasi."]
};
function navigate(page){
 const info=pageInfo[page]||pageInfo.dashboard;
 document.getElementById("pageTitle").textContent=info[0];
 document.getElementById("crumb").textContent=info[0];
 document.getElementById("pageSubtitle").textContent=info[1];
 document.querySelectorAll(".nav-item").forEach(el=>el.classList.toggle("active",el.dataset.page===page));
 document.querySelectorAll("[data-page]").forEach(el=>{
   if(el.classList.contains("quick-link")||el.classList.contains("text-btn")) return;
 });
 document.getElementById("sidebar").classList.remove("open");
 if(page!=="dashboard"){
   document.querySelector(".notice b").textContent=info[0];
   document.querySelector(".notice p").textContent=info[1]+" Modul ini sedang disiapkan.";
 }else{
   document.querySelector(".notice b").textContent="Selamat datang di Supplier Price Management";
   document.querySelector(".notice p").textContent="Kelola material, supplier, dan penawaran harga dalam satu pusat informasi.";
 }
}
document.querySelectorAll("[data-page]").forEach(el=>el.addEventListener("click",()=>navigate(el.dataset.page)));
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.querySelector(".notice-close").addEventListener("click",()=>document.querySelector(".notice").remove());
document.getElementById("refreshBtn").addEventListener("click",()=>{
 const btn=document.getElementById("refreshBtn");btn.disabled=true;btn.textContent="↻ Memuat...";
 setTimeout(()=>{btn.disabled=false;btn.innerHTML="↻ <span>Refresh data</span>";},450);
});
document.getElementById("quickAction").addEventListener("click",()=>navigate("materials"));
if(window.SPM_API && window.SPM_API.configured()){
 document.querySelector(".system-status").innerHTML="<i></i> Endpoint dikonfigurasi";
}else{
 document.querySelector(".system-status").innerHTML="<i style='background:#e5a342;box-shadow:0 0 0 3px #fff4df'></i> Backend belum dihubungkan";
}
