/* SPM API - direct Apps Script RPC; this page must be served by HtmlService. */
window.SPM_API = (() => {
  let token = null;
  function runner() {
    if (!window.google || !google.script || !google.script.run) {
      throw new Error("Aplikasi harus dibuka melalui Web App Google Apps Script.");
    }
    return google.script.run;
  }
  return {
    configured() {
      return Boolean(window.google && google.script && google.script.run);
    },
    setToken(value) { token = value || null; },
    request(action, payload = {}) {
      if (!token) return Promise.reject(new Error("Silakan login Google terlebih dahulu."));
      return new Promise((resolve, reject) => {
        try {
          runner()
            .withSuccessHandler(result => {
              if (result && result.success === false) reject(new Error(result.message || "Permintaan gagal."));
              else resolve(result);
            })
            .withFailureHandler(error => reject(new Error(error && error.message ? error.message : String(error))))
            .spmHandleRequest({ idToken: token, action, payload });
        } catch (error) {
          reject(error);
        }
      });
    }
  };
})();
