window.SPM_API = (() => {
  let token = null;
  let bridgeReady = false;
  let bridgePromise = null;
  let bridgeResolve = null;
  let seq = 0;
  const pending = new Map();
  let frame;
  let pingTimer = null;

  function initBridge() {
    frame = document.getElementById("spmBridge");
    if (!frame || !window.SPM_CONFIG.BRIDGE_URL) throw new Error("URL Web App Apps Script belum diatur.");
    if (!bridgePromise) {
      bridgePromise = new Promise((resolve, reject) => {
        bridgeResolve = resolve;
        const started = Date.now();
        const ping = () => {
          if (bridgeReady) return;
          if (Date.now() - started > 20000) {
            reject(new Error("Bridge Apps Script tidak merespons. Periksa deployment dan file Bridge.html."));
            return;
          }
          if (frame.contentWindow) {
            frame.contentWindow.postMessage({ type: "SPM_BRIDGE_PING" }, "*");
          }
          pingTimer = setTimeout(ping, 500);
        };
        frame.addEventListener("load", () => {
          if (frame.contentWindow) frame.contentWindow.postMessage({ type: "SPM_BRIDGE_PING" }, "*");
        });
        if (!frame.src) frame.src = window.SPM_CONFIG.BRIDGE_URL;
        ping();
      });
    }
    return bridgePromise;
  }

  window.addEventListener("message", event => {
    if (!frame || event.source !== frame.contentWindow || !event.data) return;
    if (event.data.type === "SPM_BRIDGE_READY") {
      bridgeReady = true;
      if (pingTimer) clearTimeout(pingTimer);
      if (bridgeResolve) bridgeResolve();
      return;
    }
    if (event.data.type === "SPM_RESPONSE") {
      const item = pending.get(event.data.requestId);
      if (!item) return;
      clearTimeout(item.timer);
      pending.delete(event.data.requestId);
      item.resolve(event.data.result);
    }
  });

  return {
    configured() { return Boolean(window.SPM_CONFIG && window.SPM_CONFIG.BRIDGE_URL); },
    setToken(value) { token = value || null; },
    async request(action, payload = {}) {
      if (!this.configured()) throw new Error("URL Web App Apps Script belum dikonfigurasi.");
      if (!token) throw new Error("Silakan login Google terlebih dahulu.");
      await initBridge();
      const requestId = "spm-" + (++seq);
      const result = new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(requestId);
          reject(new Error("Koneksi Apps Script timeout. Periksa deployment Web App."));
        }, 30000);
        pending.set(requestId, { resolve, reject, timer });
      });
      frame.contentWindow.postMessage({
        type: "SPM_REQUEST",
        requestId,
        request: { idToken: token, action, payload }
      }, "*");
      return result;
    }
  };
})();
