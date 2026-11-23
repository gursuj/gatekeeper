"use strict";
(() => {
  const HIDE_ID = "__gk_hide__";
  const CSS = `
    :host { all: initial; position: fixed; inset: 0; z-index: 2147483647; visibility: visible !important; }
    .wrap { position: fixed; inset: 0; background: #111827; color: #f9fafb; display: flex;
      align-items: center; justify-content: center; font-family: system-ui, sans-serif; }
    .card { max-width: 480px; width: calc(100% - 32px); text-align: center; }
    h1 { font-size: 28px; margin: 0 0 8px; font-weight: 600; }
    p { color: #9ca3af; margin: 0 0 24px; line-height: 1.5; }
    .row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-bottom: 12px; }
    button { font: inherit; padding: 10px 18px; border-radius: 8px; border: 1px solid #374151;
      background: #1f2937; color: #f9fafb; cursor: pointer; }
    button:hover { background: #374151; }
    button.primary { background: #f59e0b; border-color: #f59e0b; color: #111827; font-weight: 600; }
    button.primary:hover { background: #fbbf24; }
    input { font: inherit; width: 90px; padding: 10px; border-radius: 8px; border: 1px solid #374151;
      background: #1f2937; color: #f9fafb; }
    .count { font-size: 56px; font-weight: 700; color: #f59e0b; margin: 16px 0; }
    .err { color: #f87171; margin-top: 8px; }
    .muted { color: #6b7280; font-size: 14px; }
  `;

  let host = null;
  let root = null;
  let blocked = false;
  let pauseTimer = null;
  let countTimer = null;
  let state = null;
  let observer = null;

  const send = (m) => browser.runtime.sendMessage(m).catch(() => null);

  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const kid of kids) el.append(kid);
    return el;
  }

  function addHideStyle() {
    if (document.getElementById(HIDE_ID)) return;
    const s = document.createElement("style");
    s.id = HIDE_ID;
    s.textContent = "html{visibility:hidden!important;overflow:hidden!important}";
    (document.head || document.documentElement).appendChild(s);
  }
  const removeHideStyle = () => document.getElementById(HIDE_ID)?.remove();

  function pauseMedia() {
    document.querySelectorAll("video,audio").forEach((m) => {
      try {
        if (!m.paused) m.pause();
      } catch {}
    });
  }

  function ensureHost() {
    if (!host) {
      host = document.createElement("div");
      root = host.attachShadow({ mode: "closed" });
      root.appendChild(h("style", {}, CSS));
    }
    if (!host.isConnected) document.documentElement.appendChild(host);
  }

  function setBody(...kids) {
    root.querySelectorAll(".wrap").forEach((n) => n.remove());
    root.appendChild(h("div", { class: "wrap" }, h("div", { class: "card" }, ...kids)));
  }

  const fmtTime = (ms) =>
    new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  function showBlocked() {
    clearInterval(countTimer);
    const s = state;
    const close = h("button", { onclick: () => send({ type: "leave" }) }, "❌ Close tab");
    const later = h("button", { onclick: saveForLater }, "🔖 For later");
    const leave = h("div", { class: "row" }, close, later);
    if (s.reason === "blackout") {
      const kids = [
        h("h1", {}, s.label),
        h("p", {}, `All sites blocked until ${fmtTime(s.endsAt)}.`),
      ];
      if (s.canUnlock) {
        kids.push(
          leave,
          h("div", { class: "row" }, h("button", { onclick: startPause }, `🔓 Unlock ${s.domain} (once only)`))
        );
      } else {
        kids.push(h("p", { class: "muted" }, "Unlock already used this blackout."), leave);
      }
      setBody(...kids);
    } else {
      setBody(
        h("h1", {}, `${s.domain} is blocked`),
        h("p", {}, "Do you really need this right now?"),
        leave,
        h("div", { class: "row" }, h("button", { onclick: startPause }, "🔓 Unlock…"))
      );
    }
  }

  async function saveForLater() {
    const text = `${document.title || location.hostname}: ${location.href}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // fallback: execCommand copy
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;visibility:visible";
      document.documentElement.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    send({ type: "leave" });
  }

  function startPause() {
    let left = state.pauseSec;
    if (!(left > 0)) return showPicker();
    const num = h("div", { class: "count" }, String(left));
    setBody(
      h("h1", {}, "Pause."),
      h("p", {}, "What are you here to do?"),
      num,
      h("div", { class: "row" }, h("button", { onclick: showBlocked }, "↩️ Cancel"))
    );
    clearInterval(countTimer);
    countTimer = setInterval(() => {
      left--;
      num.textContent = String(left);
      if (left <= 0) {
        clearInterval(countTimer);
        showPicker();
      }
    }, 1000);
  }

  function showPicker() {
    const s = state;
    const err = h("div", { class: "err" });
    const go = async (payload) => {
      const res = await send({ type: "unlock", ...payload });
      if (res && res.ok) recheck();
      else err.textContent = (res && res.error) || "Failed.";
    };
    const presets = [5, 15, 30, 60].map((m) =>
      h("button", { onclick: () => go({ mode: "minutes", minutes: m }) }, `⏱️ ${m} min`)
    );
    const custom = h("input", { type: "number", min: "1", max: "1440", placeholder: "min" });
    const customBtn = h(
      "button",
      { class: "primary", onclick: () => go({ mode: "minutes", minutes: Number(custom.value) }) },
      "🔓 Unlock"
    );
    const kids = [
      h("h1", {}, "For how long?"),
      h("p", {}, s.reason === "blackout" ? `One unlock only. Capped at ${fmtTime(s.endsAt)}.` : s.domain),
      h("div", { class: "row" }, ...presets),
      h("div", { class: "row" }, custom, customBtn),
    ];
    if (s.reason === "site") {
      kids.push(h("div", { class: "row" }, h("button", { onclick: () => go({ mode: "tab" }) }, "📑 This tab only (until closed)")));
    }
    kids.push(err, h("div", { class: "row" }, h("button", { onclick: showBlocked }, "↩️ Cancel")));
    setBody(...kids);
  }

  function block() {
    blocked = true;
    addHideStyle();
    ensureHost();
    showBlocked();
    clearInterval(pauseTimer);
    pauseMedia();
    pauseTimer = setInterval(pauseMedia, 500);
    if (!observer) {
      // page tries to remove overlay → put back
      observer = new MutationObserver(() => {
        if (blocked && host && !host.isConnected) ensureHost();
        if (blocked) addHideStyle();
      });
      observer.observe(document, { childList: true, subtree: true });
    }
  }

  function unblock() {
    blocked = false;
    clearInterval(pauseTimer);
    clearInterval(countTimer);
    host?.remove();
    removeHideStyle();
  }

  async function recheck() {
    const s = await send({ type: "getState" });
    if (!s) return removeHideStyle(); // non-http or bg error: fail open
    state = s;
    if (s.blocked) {
      // keep UI if already showing same blocked state mid-countdown
      if (blocked && root?.querySelector(".count")) return;
      block();
    } else unblock();
  }

  // hide until first verdict (fail open after 1.5s)
  addHideStyle();
  const failOpen = setTimeout(() => {
    if (!blocked) removeHideStyle();
  }, 1500);
  recheck().finally(() => clearTimeout(failOpen));

  browser.runtime.onMessage.addListener((msg) => {
    if (msg.type === "recheck") recheck();
  });
  addEventListener("pageshow", (e) => e.persisted && recheck());
  document.addEventListener("visibilitychange", () => !document.hidden && recheck());
})();
