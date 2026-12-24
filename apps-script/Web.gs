function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Supplier Price Management')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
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
