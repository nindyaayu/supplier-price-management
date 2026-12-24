/** Entry point Web App SPM. GitHub Pages adalah frontend utama. */
function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  if (params.bridge === '1') {
    return HtmlService.createHtmlOutputFromFile('Bridge')
      .setTitle('SPM Secure Bridge')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Supplier Price Management')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Fungsi kompatibilitas untuk pemanggilan lama dari editor Apps Script. */
function getAppData() {
  return { materials: daftarMaterial(), suppliers: daftarSupplier() };
}
function simpanMaterialDariWeb(data) { return tambahMaterial(data); }
function simpanSupplierDariWeb(data) { return tambahSupplier(data); }
