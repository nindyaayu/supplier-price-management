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
            bridgePromise = null;
            reject(new Error("Bridge Apps Script tidak merespons. Periksa komunikasi iframe."));
            return;
          }
          try {
            frame.contentWindow.postMessage({ type: "SPM_BRIDGE_PING" }, "*");
          } catch (_) {}
          pingTimer = setTimeout(ping, 500);
        };
        if (!frame.src) frame.src = window.SPM_CONFIG.BRIDGE_URL;
        frame.addEventListener("load", () => {
          try { frame.contentWindow.postMessage({ type: "SPM_BRIDGE_PING" }, "*"); } catch (_) {}
        });
        ping();
      });
    }
    return bridgePromise;
  }

  // Apps Script HtmlService can wrap the served page in a sandbox frame.
  // Do not require event.source to equal the outer iframe WindowProxy.
  window.addEventListener("message", event => {
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "SPM_BRIDGE_READY") {
      bridgeReady = true;
      if (pingTimer) clearTimeout(pingTimer);
      if (bridgeResolve) bridgeResolve();
      return;
    }
    if (data.type === "SPM_RESPONSE" && data.requestId) {
      const item = pending.get(data.requestId);
      if (!item) return;
      clearTimeout(item.timer);
      pending.delete(data.requestId);
      item.resolve(data.result);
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
