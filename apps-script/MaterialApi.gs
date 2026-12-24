/**
 * SPM - MASTER MATERIAL API
 * Salin file ini ke project Google Apps Script utama.
 * Prasyarat: Config.gs mendefinisikan SPM_CONFIG.SPREADSHEET_ID.
 * Keamanan: deploy sebagai "User accessing the web app" dan batasi akses
 * ke akun internal yang berwenang. Setiap pengguna harus tercatat di USERS.
 */
function handleMaterialAction_(action, payload) {
  payload = payload || {};
  const user = spmRequireUser_();

  switch (action) {
    case 'listMaterials':
      return spmListMaterials_();
    case 'saveMaterial':
      return spmSaveMaterial_(payload, user);
    case 'setMaterialStatus':
      return spmSetMaterialStatus_(payload, user);
    default:
      throw new Error('Aksi Master Material tidak dikenal: ' + action);
  }
}

function spmRequireUser_() {
  const email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  if (!email) {
    throw new Error('Identitas Google tidak terbaca. Periksa deployment Web App: jalankan sebagai pengguna yang mengakses aplikasi.');
  }
  const ss = spmDb_();
  const sh = ss.getSheetByName('USERS');
  if (!sh) throw new Error('Sheet USERS tidak ditemukan.');
  const values = sh.getDataRange().getValues();
  const headers = values.shift().map(String);
  const emailCol = headers.indexOf('EMAIL');
  const roleCol = headers.indexOf('ROLE');
  const statusCol = headers.indexOf('STATUS');
  if (emailCol < 0 || roleCol < 0 || statusCol < 0) {
    throw new Error('Struktur sheet USERS belum sesuai.');
  }
  const row = values.find(r => String(r[emailCol] || '').trim().toLowerCase() === email);
  if (!row || String(row[statusCol]).toUpperCase() !== 'AKTIF') {
    throw new Error('Akun ' + email + ' belum terdaftar atau belum diaktifkan oleh administrator.');
  }
  return { email: email, role: String(row[roleCol] || '').toUpperCase() };
}

function spmDb_() {
  if (typeof SPM_CONFIG === 'undefined' || !SPM_CONFIG.SPREADSHEET_ID) {
    throw new Error('SPREADSHEET_ID belum diatur pada Config.gs.');
  }
  return SpreadsheetApp.openById(SPM_CONFIG.SPREADSHEET_ID);
}

function spmListMaterials_() {
  const sh = spmDb_().getSheetByName('MASTER_MATERIAL');
  if (!sh) throw new Error('Sheet MASTER_MATERIAL tidak ditemukan.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values.shift().map(String);
  const ix = name => headers.indexOf(name);
  return values.filter(r => r[ix('KODE_MATERIAL')]).map(r => ({
    kodeMaterial: String(r[ix('KODE_MATERIAL')]),
    namaMaterial: String(r[ix('NAMA_MATERIAL')] || ''),
    kategori: String(r[ix('KATEGORI')] || ''),
    spesifikasi: String(r[ix('SPESIFIKASI')] || ''),
    merk: String(r[ix('MERK')] || ''),
    satuan: String(r[ix('SATUAN')] || ''),
    status: String(r[ix('STATUS')] || 'AKTIF')
  })).sort((a, b) => a.namaMaterial.localeCompare(b.namaMaterial, 'id'));
}

function spmSaveMaterial_(data, user) {
  const nama = spmText_(data.namaMaterial, 150);
  const kategori = spmText_(data.kategori, 80);
  const spesifikasi = spmText_(data.spesifikasi, 250);
  const merk = spmText_(data.merk, 100);
  const satuan = spmText_(data.satuan, 30);
  if (!nama || !kategori || !satuan) {
    throw new Error('Nama material, kategori, dan satuan wajib diisi.');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = spmDb_();
    const sh = ss.getSheetByName('MASTER_MATERIAL');
    if (!sh) throw new Error('Sheet MASTER_MATERIAL tidak ditemukan.');
    const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    const required = ['KODE_MATERIAL','NAMA_MATERIAL','KATEGORI','SPESIFIKASI','MERK','SATUAN','STATUS','DIBUAT_PADA','DIBUAT_OLEH','DIUBAH_PADA'];
    required.forEach(h => { if (headers.indexOf(h) < 0) throw new Error('Kolom ' + h + ' belum tersedia di MASTER_MATERIAL.'); });
    const all = sh.getDataRange().getValues();
    const codeCol = headers.indexOf('KODE_MATERIAL');
    const existingCode = String(data.kodeMaterial || '').trim();
    let rowNumber = existingCode ? all.findIndex((r, i) => i > 0 && String(r[codeCol]) === existingCode) + 1 : 0;
    if (existingCode && rowNumber < 2) throw new Error('Material yang akan diubah tidak ditemukan.');
    const now = new Date();
    const old = rowNumber >= 2 ? all[rowNumber - 1] : null;
    const code = existingCode || spmNextMaterialCode_(all, codeCol);
    const record = {
      KODE_MATERIAL: code,
      NAMA_MATERIAL: nama,
      KATEGORI: kategori,
      SPESIFIKASI: spesifikasi,
      MERK: merk,
      SATUAN: satuan,
      STATUS: old ? (old[headers.indexOf('STATUS')] || 'AKTIF') : 'AKTIF',
      DIBUAT_PADA: old ? old[headers.indexOf('DIBUAT_PADA')] : now,
      DIBUAT_OLEH: old ? old[headers.indexOf('DIBUAT_OLEH')] : user.email,
      DIUBAH_PADA: now
    };
    const row = headers.map(h => Object.prototype.hasOwnProperty.call(record, h) ? record[h] : '');
    if (rowNumber >= 2) sh.getRange(rowNumber, 1, 1, headers.length).setValues([row]);
    else sh.appendRow(row);
    spmLog_('UBAH_MATERIAL', 'MASTER_MATERIAL', code + ' · ' + nama, user.email);
    return { kodeMaterial: code, message: 'Material berhasil disimpan.' };
  } finally {
    lock.releaseLock();
  }
}

function spmNextMaterialCode_(rows, codeCol) {
  let max = 0;
  rows.slice(1).forEach(r => {
    const m = String(r[codeCol] || '').match(/^MAT-(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  });
  return 'MAT-' + String(max + 1).padStart(5, '0');
}

function spmSetMaterialStatus_(data, user) {
  const code = String(data.kodeMaterial || '').trim();
  const status = String(data.status || '').toUpperCase();
  if (!code || !['AKTIF','NONAKTIF'].includes(status)) throw new Error('Kode atau status material tidak valid.');
  const ss = spmDb_();
  const sh = ss.getSheetByName('MASTER_MATERIAL');
  const values = sh.getDataRange().getValues();
  const headers = values[0].map(String);
  const codeCol = headers.indexOf('KODE_MATERIAL');
  const statusCol = headers.indexOf('STATUS');
  const updatedCol = headers.indexOf('DIUBAH_PADA');
  const index = values.findIndex((r, i) => i > 0 && String(r[codeCol]) === code);
  if (index < 1) throw new Error('Material tidak ditemukan.');
  sh.getRange(index + 1, statusCol + 1).setValue(status);
  if (updatedCol >= 0) sh.getRange(index + 1, updatedCol + 1).setValue(new Date());
  spmLog_('STATUS_MATERIAL', 'MASTER_MATERIAL', code + ' → ' + status, user.email);
  return { kodeMaterial: code, status: status };
}

function spmText_(value, max) {
  const text = String(value == null ? '' : value).trim();
  if (text.length > max) throw new Error('Panjang teks melebihi ' + max + ' karakter.');
  return text;
}

function spmLog_(action, module, detail, email) {
  const sh = spmDb_().getSheetByName('LOG_AKTIVITAS');
  if (!sh) return;
  sh.appendRow([
    'LOG-' + Utilities.getUuid(),
    new Date(),
    email,
    action,
    module,
    detail
  ]);
}
