"use strict";
// Applies saved theme ("system" | "light" | "dark") to options + popup pages.
(async () => {
  const apply = (t) => {
    if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
  };
  try {
    apply((await browser.storage.local.get("theme")).theme);
  } catch {}
  browser.storage.onChanged.addListener((c, area) => {
    if (area === "local" && c.theme) apply(c.theme.newValue);
  });
})();
