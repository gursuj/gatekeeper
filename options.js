"use strict";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const $ = (id) => document.getElementById(id);

const normDomain = (s) =>
  s.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").split(/[\/?#]/)[0];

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

function windowRow(w) {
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

function readWindows() {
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
    settings: { notifyLeadMin: 5, pauseSec: 5 },
    windows: [],
    blackoutLog: [],
  });
  $("blocklist").value = d.blocklist.join("\n");
  $("notifyLeadMin").value = d.settings.notifyLeadMin ?? 5;
  $("pauseSec").value = d.settings.pauseSec ?? 5;
  $("windows").replaceChildren(...d.windows.map(windowRow));
  renderLog(d.blackoutLog);
}

function renderLog(log) {
  const now = Date.now();
  const week = log.filter((e) => e.ts > now - 7 * 864e5).length;
  const month = log.filter((e) => e.ts > now - 30 * 864e5).length;
  $("logSummary").textContent = `${week} unlocks in last 7 days, ${month} in last 30. Domain only, no URLs.`;
  $("log").replaceChildren(
    ...log
      .slice(-50)
      .reverse()
      .map((e) => h("li", {}, `${new Date(e.ts).toLocaleString()}: ${e.domain} for ${e.minutes} min`))
  );
}

$("addWindow").addEventListener("click", () => {
  $("windows").append(
    windowRow({ id: crypto.randomUUID(), label: "Bedtime", days: [0, 1, 2, 3, 4, 5, 6], start: "22:00", end: "06:00" })
  );
});

$("save").addEventListener("click", async () => {
  const blocklist = [...new Set($("blocklist").value.split("\n").map(normDomain).filter(Boolean))];
  await browser.storage.local.set({
    blocklist,
    windows: readWindows(),
    settings: {
      notifyLeadMin: Math.max(0, Number($("notifyLeadMin").value) || 0),
      pauseSec: Math.max(0, Number($("pauseSec").value) || 0),
    },
  });
  $("status").textContent = "Saved";
  setTimeout(() => ($("status").textContent = ""), 1500);
  render();
});

$("clearLog").addEventListener("click", async () => {
  await browser.storage.local.set({ blackoutLog: [] });
  render();
});

render();
