/* SPM API bridge: GitHub Pages tetap menjadi alamat aplikasi utama. */
window.SPM_API = (() => {
  let token = null;
  let frame = null;
  let ready = false;
  let readyWaiters = [];
  let pending = new Map();
  let nextId = 0;

  function announceReady() {
    ready = true;
    readyWaiters.splice(0).forEach(resolve => resolve());
  }
  function waitReady() {
    if (ready) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Bridge Apps Script tidak merespons. Periksa deployment Web App.")), 12000);
      readyWaiters.push(() => { clearTimeout(timer); resolve(); });
      if (frame && frame.contentWindow) {
        try { frame.contentWindow.postMessage({ type: "SPM_BRIDGE_PING" }, "*"); } catch (_) {}
      }
    });
  }
  window.addEventListener("message", event => {
    if (!frame || event.source !== frame.contentWindow || !event.data) return;
    const msg = event.data;
    if (msg.type === "SPM_BRIDGE_READY") { announceReady(); return; }
    if (msg.type !== "SPM_RESPONSE") return;
    const item = pending.get(msg.requestId);
    if (!item) return;
    pending.delete(msg.requestId);
    if (msg.result && msg.result.success === false) item.reject(new Error(msg.result.message || "Permintaan gagal."));
    else item.resolve(msg.result);
  });

  function initBridge() {
    if (frame) return;
    frame = document.getElementById("spmBridge");
    if (!frame) return;
    frame.addEventListener("load", () => {
      try { frame.contentWindow.postMessage({ type: "SPM_BRIDGE_PING" }, "*"); } catch (_) {}
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initBridge);
  else initBridge();

  return {
    configured() { return Boolean(window.SPM_CONFIG && window.SPM_CONFIG.BRIDGE_URL); },
    setToken(value) { token = value || null; },
    async request(action, payload = {}) {
      if (!token) throw new Error("Silakan login Google terlebih dahulu.");
      initBridge();
      if (!frame) throw new Error("Frame penghubung belum tersedia di halaman GitHub.");
      await waitReady();
      const requestId = "spm-" + (++nextId) + "-" + Date.now();
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { pending.delete(requestId); reject(new Error("Server Apps Script tidak menjawab permintaan.")); }, 20000);
        pending.set(requestId, {
          resolve: value => { clearTimeout(timer); resolve(value); },
          reject: error => { clearTimeout(timer); reject(error); }
        });
        frame.contentWindow.postMessage({
          type: "SPM_REQUEST",
          requestId,
          request: { idToken: token, action, payload }
        }, "*");
      });
    }
  };
})();