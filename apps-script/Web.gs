/**
 * Web entry point SPM.
 * GitHub Pages tetap menjadi frontend utama.
 * Endpoint api=1 mengembalikan JSONP agar dapat dipanggil lintas-origin
 * tanpa iframe atau konfigurasi CORS.
 */
function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};

  if (params.api === '1') {
    return spmJsonpResponse_(params);
  }

  var output = HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Supplier Price Management')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');

  return output;
}

function spmJsonpResponse_(params) {
  var callback = String(params.callback || '');
  if (!/^__spm_jsonp_[A-Za-z0-9_]+$/.test(callback)) {
    return ContentService
      .createTextOutput('/* Invalid callback */')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  var result;
  try {
    if (!params.request) throw new Error('Parameter request kosong.');
    var request = JSON.parse(params.request);
    result = spmHandleRequest(request);
  } catch (error) {
    result = {
      success: false,
      message: error && error.message ? error.message : String(error)
    };
  }

  var body = callback + '(' + JSON.stringify(result) + ');';
  return ContentService
    .createTextOutput(body)
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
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
