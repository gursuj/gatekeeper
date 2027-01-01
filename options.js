"use strict";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const $ = (id) => document.getElementById(id);

const normDomain = (s) =>
  s.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").split(/[\/?#]/)[0];
const normPattern = (s) =>
  s.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").split("#")[0];
const lines = (txt, fn) => [...new Set(txt.split("\n").map(fn).filter(Boolean))];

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

function flash(id, text) {
  $(id).textContent = text;
  setTimeout(() => ($(id).textContent = ""), 2500);
}

function slotRow(w) {
  const row = h("div", { class: "win" });
  row.dataset.id = w.id;
  const label = h("input", { type: "text", placeholder: "Label (e.g. Bedtime)", value: w.label || "" });
  label.className = "w-label";
  const days = h("div", { class: "days" });
  DAYS.forEach((name, i) => {
    const cb = h("input", { type: "checkbox" });
    cb.checked = w.days.includes(i);
    cb.dataset.day = i;
    days.append(h("label", {}, cb, name));
  });
  const start = h("input", { type: "time", value: w.start });
  start.className = "w-start";
  const end = h("input", { type: "time", value: w.end });
  end.className = "w-end";
  const del = h("button", { type: "button", onclick: () => row.remove() }, "Delete");
  row.append(label, days, h("div", { class: "times" }, start, "to", end, del));
  return row;
}

function readSlots() {
  return [...document.querySelectorAll(".win")]
    .map((r) => ({
      id: r.dataset.id,
      label: r.querySelector(".w-label").value.trim(),
      days: [...r.querySelectorAll("[data-day]")].filter((c) => c.checked).map((c) => Number(c.dataset.day)),
      start: r.querySelector(".w-start").value,
      end: r.querySelector(".w-end").value,
    }))
    .filter((w) => w.start && w.end && w.days.length);
}

async function render() {
  const d = await browser.storage.local.get({
    blocklist: [],
    whitelist: [],
    settings: { notifyLeadMin: 5, pauseSec: 5 },
    timeslots: [],
    blackoutLog: [],
    theme: "system",
  });
  $("theme").value = d.theme;
  $("blocklist").value = d.blocklist.join("\n");
  $("whitelist").value = d.whitelist.join("\n");
  $("notifyLeadMin").value = d.settings.notifyLeadMin ?? 5;
  $("pauseSec").value = d.settings.pauseSec ?? 5;
  $("timeslots").replaceChildren(...d.timeslots.map(slotRow));
  renderLog(d.blackoutLog);
}

function renderLog(log) {
  const now = Date.now();
  const week = log.filter((e) => e.ts > now - 7 * 864e5).length;
  const month = log.filter((e) => e.ts > now - 30 * 864e5).length;
  $("logSummary").textContent = `${week} unlocks in the last 7 days, ${month} in the last 30. Only domains are logged, never full URLs.`;
  $("log").replaceChildren(
    ...log
      .slice(-50)
      .reverse()
      .map((e) => h("li", {}, `${new Date(e.ts).toLocaleString()}: ${e.domain} for ${e.minutes} min`))
  );
}

$("addTimeslot").addEventListener("click", () => {
  $("timeslots").append(
    slotRow({ id: crypto.randomUUID(), label: "Bedtime", days: [0, 1, 2, 3, 4, 5, 6], start: "22:00", end: "06:00" })
  );
});

$("save").addEventListener("click", async () => {
  await browser.storage.local.set({
    blocklist: lines($("blocklist").value, normDomain),
    whitelist: lines($("whitelist").value, normPattern),
    timeslots: readSlots(),
    settings: {
      notifyLeadMin: Math.max(0, Number($("notifyLeadMin").value) || 0),
      pauseSec: Math.max(0, Number($("pauseSec").value) || 0),
    },
  });
  flash("status", "Saved");
  render();
});

// no notifications on Android, so hide the setting that would do nothing
if (!browser.notifications) $("notifyRow").hidden = true;

// theme applies instantly, no Save needed
$("theme").addEventListener("change", (e) => browser.storage.local.set({ theme: e.target.value }));

$("clearLog").addEventListener("click", async () => {
  await browser.storage.local.set({ blackoutLog: [] });
  render();
});

// ---------- export / import
function sanitize(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) throw new Error("Not a Gatekeeper settings file");
  const strs = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === "string") : []);
  const timeslots = (Array.isArray(o.timeslots) ? o.timeslots : [])
    .filter((w) => w && TIME_RE.test(w.start) && TIME_RE.test(w.end) && Array.isArray(w.days))
    .map((w) => ({
      id: String(w.id || "").replace(/[^\w-]/g, "") || crypto.randomUUID(),
      label: String(w.label || "").slice(0, 60),
      days: [...new Set(w.days.filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))],
      start: w.start,
      end: w.end,
    }))
    .filter((w) => w.days.length);
  const s = o.settings || {};
  return {
    blocklist: [...new Set(strs(o.blocklist).map(normDomain).filter(Boolean))],
    whitelist: [...new Set(strs(o.whitelist).map(normPattern).filter(Boolean))],
    timeslots,
    settings: {
      notifyLeadMin: Math.min(120, Math.max(0, Number(s.notifyLeadMin) || 0)),
      pauseSec: Math.min(60, Math.max(0, Number(s.pauseSec) || 0)),
    },
  };
}

$("export").addEventListener("click", async () => {
  const d = await browser.storage.local.get({
    blocklist: [],
    whitelist: [],
    timeslots: [],
    settings: { notifyLeadMin: 5, pauseSec: 5 },
  });
  const data = { app: "gatekeeper", version: 1, ...d };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = h("a", { href: url, download: `gatekeeper-settings-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

$("import").addEventListener("click", () => $("importFile").click());

$("importFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const clean = sanitize(JSON.parse(await file.text()));
    const msg = `Replace your current settings with this file?\n${clean.blocklist.length} domains, ${clean.whitelist.length} allowed URLs, ${clean.timeslots.length} time slots.`;
    if (!confirm(msg)) return;
    await browser.storage.local.set(clean);
    await render();
    flash("backupStatus", "Imported");
  } catch (err) {
    flash("backupStatus", `Import failed: ${err.message}`);
  }
});

render();
