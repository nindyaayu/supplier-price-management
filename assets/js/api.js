/* SPM API: GitHub Pages berkomunikasi dengan Apps Script melalui JSONP.
   Tidak memakai iframe/fetch lintas-origin sehingga GitHub Pages tetap menjadi alamat utama. */
window.SPM_API = (() => {
  let token = null;
  let sequence = 0;

  function request(action, payload = {}) {
    if (!token) return Promise.reject(new Error("Silakan login Google terlebih dahulu."));
    const requestData = JSON.stringify({ idToken: token, action, payload });
    return new Promise((resolve, reject) => {
      const callbackName = "__spm_jsonp_" + Date.now() + "_" + (++sequence);
      const script = document.createElement("script");
      let finished = false;
      const cleanup = () => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        delete window[callbackName];
        script.remove();
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error("Server Apps Script tidak merespons. Periksa URL deployment Web App dan versi deployment."));
      }, 25000);
      window[callbackName] = result => {
        cleanup();
        if (!result || result.success === false) {
          reject(new Error(result?.message || "Permintaan ke server gagal."));
        } else {
          resolve(result);
        }
      };
      script.onerror = () => {
        cleanup();
        reject(new Error("Tidak dapat menghubungi Apps Script. Pastikan deployment Web App aktif dan dapat diakses."));
      };
      const base = window.SPM_CONFIG?.BRIDGE_URL || "";
      if (!base) {
        cleanup();
        reject(new Error("URL Web App Apps Script belum diatur."));
        return;
      }
      const endpoint = base.replace(/([?&])bridge=1(&|$)/, "$1").replace(/[?&]$/, "");
      const separator = endpoint.includes("?") ? "&" : "?";
      script.src = endpoint + separator + "api=1&callback=" + encodeURIComponent(callbackName) +
        "&request=" + encodeURIComponent(requestData);
      document.head.appendChild(script);
    });
  }

  return {
    configured() { return Boolean(window.SPM_CONFIG?.BRIDGE_URL); },
    setToken(value) { token = value || null; },
    request
  };
})();
