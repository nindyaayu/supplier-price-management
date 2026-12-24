window.SPM_API = {
  configured() {
    return Boolean(window.SPM_CONFIG && window.SPM_CONFIG.API_URL);
  },
  async request(action, payload = {}) {
    if (!this.configured()) {
      throw new Error("Backend belum dikonfigurasi. Hubungkan endpoint Apps Script setelah lapisan autentikasi dan API siap.");
    }
    const response = await fetch(window.SPM_CONFIG.API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, payload })
    });
    if (!response.ok) throw new Error("Permintaan gagal: HTTP " + response.status);
    return response.json();
  }
};
