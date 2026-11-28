/* Small pure UI helpers, shared by browser and the built-in Node tests. */
(function (root) {
  "use strict";

  function cleanAmount(value) {
    const result = String(value ?? "").trim();
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,18})?$/.test(result)) {
      throw new Error("Enter a positive AAS amount (up to 18 decimal places).");
    }
    if (!/[1-9]/.test(result)) {
      throw new Error("Amount must be greater than zero.");
    }
    return result;
  }

  function badgeForAmount(amount) {
    const n = Number(amount);
    if (n >= 75) return { name: "Aasra Champion", subtitle: "All three recognition levels unlocked.", current: 75, next: 75, progress: 100, tier: 3 };
    if (n >= 30) return { name: "Aasra Advocate", subtitle: `${formatSmall(75 - n)} AAS to reach Champion`, current: n, next: 75, progress: n / 75 * 100, tier: 2 };
    if (n >= 10) return { name: "Aasra Supporter", subtitle: `${formatSmall(30 - n)} AAS to reach Advocate`, current: n, next: 30, progress: n / 30 * 100, tier: 1 };
    return { name: "Future Aasra Supporter", subtitle: `${formatSmall(10 - n)} AAS to your first badge`, current: n, next: 10, progress: n / 10 * 100, tier: 0 };
  }

  function formatSmall(value) {
    return Number(value.toFixed(4)).toLocaleString("en-US");
  }

  function goalProgress(donated, goal) {
    if (!(goal > 0)) return 0;
    return Math.max(0, Math.min(100, donated / goal * 100));
  }

  function shortAddress(address) {
    const str = String(address || "");
    return str.length >= 14 ? `${str.slice(0, 6)}…${str.slice(-4)}` : str;
  }

  function escapeHtml(text) {
    return String(text ?? "").replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  const api = { cleanAmount, badgeForAmount, goalProgress, shortAddress, escapeHtml };
  root.ImpactChainLogic = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
