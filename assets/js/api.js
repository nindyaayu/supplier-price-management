/* SPM API: komunikasi GitHub Pages ke Apps Script melalui iframe bridge.
   Semua payload, termasuk foto Base64, dikirim via postMessage; bukan query URL. */
window.SPM_API = (() => {
  let token = null;
  let frame = null;
  let ready = false;
  let sequence = 0;
  const pending = new Map();
  let readyPromise = null;

  function ensureBridge() {
    if (ready && frame?.contentWindow) return Promise.resolve();
    if (readyPromise) return readyPromise;
    readyPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        readyPromise = null;
        reject(new Error("Bridge Apps Script tidak merespons. Pastikan file Bridge.html dan Web.gs sudah diperbarui lalu deploy versi terbaru."));
      }, 20000);
      const finish = () => { clearTimeout(timer); ready = true; resolve(); };
      frame = document.getElementById("spmBridge");
      if (!frame) {
        frame = document.createElement("iframe");
        frame.id = "spmBridge";
        frame.title = "SPM secure connection";
        frame.setAttribute("aria-hidden", "true");
        frame.style.cssText = "position:absolute;width:1px;height:1px;left:-9999px;border:0";
        document.body.appendChild(frame);
      }
      frame.onload = () => {
        frame.contentWindow.postMessage({type:"SPM_BRIDGE_PING"}, "*");
      };
      if (!frame.src) frame.src = window.SPM_CONFIG.BRIDGE_URL + "?bridge=1";
      const poll = setInterval(() => {
        if (ready) clearInterval(poll);
        else if (frame?.contentWindow) frame.contentWindow.postMessage({type:"SPM_BRIDGE_PING"}, "*");
      }, 500);
      setTimeout(() => clearInterval(poll), 20000);
      window.addEventListener("message", function onReady(event) {
        if (event.source !== frame?.contentWindow || event.data?.type !== "SPM_BRIDGE_READY") return;
        window.removeEventListener("message", onReady);
        finish();
      });
    });
    return readyPromise;
  }

  window.addEventListener("message", event => {
    if (event.source !== frame?.contentWindow || event.data?.type !== "SPM_RESPONSE") return;
    const item = pending.get(event.data.requestId);
    if (!item) return;
    pending.delete(event.data.requestId);
    clearTimeout(item.timer);
    const result = event.data.result;
    if (!result || result.success === false) item.reject(new Error(result?.message || "Permintaan ke server gagal."));
    else item.resolve(result);
  });

  async function request(action, payload = {}) {
    if (!token) throw new Error("Silakan login Google terlebih dahulu.");
    await ensureBridge();
    const requestId = "spm_" + Date.now() + "_" + (++sequence);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error("Apps Script tidak merespons dalam 60 detik. Coba lagi."));
      }, 60000);
      pending.set(requestId, {resolve, reject, timer});
      frame.contentWindow.postMessage({
        type:"SPM_REQUEST", requestId,
        request:{idToken:token, action, payload}
      }, "*");
    });
  }

  return {
    configured() { return Boolean(window.SPM_CONFIG?.BRIDGE_URL); },
    setToken(value) { token = value || null; },
    request
  };
})();