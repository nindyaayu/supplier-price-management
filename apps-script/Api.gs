/**
 * SPM API - Google Apps Script
 * Tambahkan file ini ke project Apps Script.
 * Jangan jalankan buatDatabaseSPM().
 */
const SPM_OAUTH_CLIENT_ID = '63112019847-iloit1n40af3on6msvirnbi2blj1f551.apps.googleusercontent.com';
const SPM_ALLOWED_ORIGIN = 'https://nindyaayu.github.io';

function spmHandleRequest(request) {
  try {
    if (!request || !request.idToken || !request.action) {
      throw new Error('Permintaan tidak lengkap.');
    }

    const user = spmVerifyUser_(request.idToken);
    const action = String(request.action);
    const payload = request.payload || {};

    if (action === 'getSession') {
      return { success: true, data: {
        email: user.email, name: user.name, role: user.role
      }};
    }

    const readActions = ['listMaterials'];
    const writeActions = ['saveMaterial', 'setMaterialStatus'];

    if (readActions.includes(action) && !['SUPER_ADMIN','ADMIN_PURCHASING','STAFF_PURCHASING','VIEWER'].includes(user.role)) {
      throw new Error('Role tidak memiliki akses membaca.');
    }
    if (writeActions.includes(action) && !['SUPER_ADMIN','ADMIN_PURCHASING','STAFF_PURCHASING'].includes(user.role)) {
      throw new Error('Akun Anda tidak memiliki izin mengubah data.');
    }

    let data;
    if (action === 'listMaterials') {
      data = daftarMaterial().map(spmMaterialToClient_);
    } else if (action === 'saveMaterial') {
      const input = {
        nama: String(payload.namaMaterial || '').trim(),
        kategori: String(payload.kategori || '').trim(),
        spesifikasi: String(payload.spesifikasi || '').trim(),
        merk: String(payload.merk || '').trim(),
        satuan: String(payload.satuan || '').trim()
      };
      if (!input.nama) throw new Error('Nama material wajib diisi.');
      if (payload.kodeMaterial) {
        ubahMaterial(payload.kodeMaterial, {
          NAMA_MATERIAL: input.nama,
          KATEGORI: input.kategori,
          SPESIFIKASI: input.spesifikasi,
          MERK: input.merk,
          SATUAN: input.satuan
        });
        data = { kode: payload.kodeMaterial, message: 'Material diperbarui.' };
      } else {
        data = tambahMaterial(input);
      }
    } else if (action === 'setMaterialStatus') {
      if (!payload.kodeMaterial || !['AKTIF','NONAKTIF'].includes(payload.status)) {
        throw new Error('Data status material tidak valid.');
      }
      data = ubahMaterial(payload.kodeMaterial, { STATUS: payload.status });
    } else {
      throw new Error('Aksi tidak dikenal: ' + action);
    }

    return { success: true, data: data };
  } catch (err) {
    return { success: false, message: err && err.message ? err.message : String(err) };
  }
}

function spmVerifyUser_(idToken) {
  const url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken);
  const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (response.getResponseCode() !== 200) throw new Error('Login Google tidak valid atau sudah kedaluwarsa.');
  const token = JSON.parse(response.getContentText());

  if (token.aud !== SPM_OAUTH_CLIENT_ID) throw new Error('Token bukan untuk aplikasi SPM.');
  if (token.iss !== 'https://accounts.google.com' && token.iss !== 'accounts.google.com') {
    throw new Error('Penerbit token Google tidak valid.');
  }
  if (token.email_verified !== 'true') throw new Error('Email Google belum terverifikasi.');

  const email = String(token.email || '').trim().toLowerCase();
  if (!email) throw new Error('Email akun Google tidak ditemukan.');

  const users = getRecords_('USERS');
  const record = users.find(row => String(row.EMAIL || '').trim().toLowerCase() === email);
  if (!record) throw new Error('Email belum terdaftar di daftar pengguna SPM.');
  if (String(record.STATUS || '').trim().toUpperCase() !== 'AKTIF') {
    throw new Error('Akun SPM tidak aktif. Hubungi administrator.');
  }

  return {
    email: email,
    name: String(record.NAMA || token.name || email),
    role: String(record.ROLE || '').trim().toUpperCase()
  };
}

function spmMaterialToClient_(row) {
  return {
    kodeMaterial: row.KODE_MATERIAL || '',
    namaMaterial: row.NAMA_MATERIAL || '',
    kategori: row.KATEGORI || '',
    spesifikasi: row.SPESIFIKASI || '',
    merk: row.MERK || '',
    satuan: row.SATUAN || '',
    status: row.STATUS || 'AKTIF',
    fotoUrl: row.FOTO_URL || ''
  };
}
