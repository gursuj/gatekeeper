"use strict";
const btn = document.getElementById("block");

document.getElementById("prefs").addEventListener("click", () => {
  browser.runtime.openOptionsPage();
  window.close();
});

(async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  let host = null;
  try {
    const u = new URL(tab.url);
    if (/^https?:$/.test(u.protocol)) host = u.hostname.toLowerCase().replace(/^www\./, "");
  } catch {}
  if (!host) {
    btn.textContent = "This page can't be blocked";
    return;
  }

  const { blocklist = [] } = await browser.storage.local.get("blocklist");
  const covered = blocklist.find((d) => host === d || host.endsWith("." + d));
  if (covered) {
    btn.textContent = `✅ ${covered} is already blocked`;
    return;
  }

  btn.textContent = `🚫 Block ${host}`;
  btn.disabled = false;
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    await browser.storage.local.set({ blocklist: [...blocklist, host] });
    btn.textContent = `✅ ${host} is now blocked`;
    setTimeout(() => window.close(), 600);
  });
})();
