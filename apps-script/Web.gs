function doGet(e) {
  var output;
  if (e && e.parameter && e.parameter.bridge === '1') {
    output = HtmlService.createHtmlOutputFromFile('Bridge')
      .setTitle('SPM Secure Bridge');
  } else {
    output = HtmlService.createHtmlOutputFromFile('Index')
      .setTitle('Supplier Price Management');
  }
  return output
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getAppData() {
  return {
    materials: daftarMaterial(),
    suppliers: daftarSupplier()
  };
}

function simpanMaterialDariWeb(data) {
  return tambahMaterial(data);
}

function simpanSupplierDariWeb(data) {
  return tambahSupplier(data);
}
