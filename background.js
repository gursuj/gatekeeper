"use strict";

const DEFAULTS = {
  theme: "system", // system | light | dark
  blocklist: [],
  whitelist: [], // url patterns allowed inside blocked domains: "host/path" prefix, * wildcard
  settings: { notifyLeadMin: 5, pauseSec: 5 },
  timeslots: [], // {id,label,days:[0-6],start:"HH:MM",end:"HH:MM"}
  unlocks: {}, // domain -> expiresAt ms
  blackoutUnlock: null, // {key,expiresAt}: postpones the slot for ALL sites
  blackoutLog: [], // {ts,domain,minutes,slotId}
};

const LOG_MAX_AGE_MS = 90 * 864e5;
const LOG_MAX_ENTRIES = 500; // ~50 KB worst case

async function load() {
  const d = await browser.storage.local.get(DEFAULTS);
  d.settings = { ...DEFAULTS.settings, ...d.settings };
  return d;
}

// ---------- tab-scoped unlocks (session storage, cleared on browser restart)
async function getTabUnlocks() {
  const { tabUnlocks = {} } = await browser.storage.session.get("tabUnlocks");
  return tabUnlocks;
}
const setTabUnlocks = (tabUnlocks) => browser.storage.session.set({ tabUnlocks });

// tab unlock is tied to exact page URL (hash + ?t= ignored). URL change → relock, reload ok.
function normUrl(href) {
  const u = new URL(href);
  u.hash = "";
  u.searchParams.delete("t");
  return u.href;
}

// ---------- matching
function matchDomain(host, list) {
  host = host.toLowerCase();
  let best = null;
  for (const d of list) {
    if (host === d || host.endsWith("." + d)) if (!best || d.length > best.length) best = d;
  }
  return best;
}

function isWhitelisted(url, patterns) {
  const key = (url.hostname.replace(/^www\./, "") + url.pathname + url.search).toLowerCase();
  return patterns.some((p) => {
    const re = new RegExp("^" + p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*"));
    return re.test(key);
  });
}

// ---------- time slots
const toMin = (s) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};
function atTime(base, mins) {
  const d = new Date(base);
  d.setHours(0, 0, 0, 0);
  d.setMinutes(mins);
  return d.getTime();
}

function activeSlot(slots, now) {
  const cur = now.getHours() * 60 + now.getMinutes();
  const day = now.getDay();
  for (const w of slots) {
    const s = toMin(w.start);
    const e = toMin(w.end);
    let startDate = null;
    let endsAt = 0;
    if (s < e) {
      if (w.days.includes(day) && cur >= s && cur < e) {
        startDate = new Date(now);
        endsAt = atTime(now, e);
      }
    } else if (s > e) {
      // overnight
      if (w.days.includes(day) && cur >= s) {
        startDate = new Date(now);
        const t = new Date(now);
        t.setDate(t.getDate() + 1);
        endsAt = atTime(t, e);
      } else if (w.days.includes((day + 6) % 7) && cur < e) {
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 1);
        endsAt = atTime(now, e);
      }
    }
    if (startDate) {
      const key = `${w.id}:${startDate.getFullYear()}-${startDate.getMonth()}-${startDate.getDate()}`;
      return { w, key, endsAt };
    }
  }
  return null;
}

function nextStart(w, nowMs) {
  if (toMin(w.start) === toMin(w.end)) return null;
  for (let i = 0; i <= 8; i++) {
    const d = new Date(nowMs);
    d.setDate(d.getDate() + i);
    if (w.days.includes(d.getDay())) {
      const ts = atTime(d, toMin(w.start));
      if (ts > nowMs) return ts;
    }
  }
  return null;
}

// ---------- state
async function getState(tabId, url) {
  const host = url.hostname;
  const d = await load();
  const now = Date.now();
  const dom = matchDomain(host, d.blocklist);
  const aw = activeSlot(d.timeslots, new Date(now));
  const base = { pauseSec: d.settings.pauseSec, theme: d.theme };

  if (aw) {
    const domain = dom || host.toLowerCase().replace(/^www\./, "");
    const bu = d.blackoutUnlock;
    // postponed: slot paused for every site, normal per-site rules apply below
    if (!(bu && bu.key === aw.key && bu.expiresAt > now)) {
      return {
        ...base,
        blocked: true,
        reason: "blackout",
        label: aw.w.label || "Time slot",
        canUnlock: !(bu && bu.key === aw.key),
        endsAt: aw.endsAt,
        domain,
      };
    }
  }

  if (!dom) return { ...base, blocked: false };
  if (isWhitelisted(url, d.whitelist)) return { ...base, blocked: false };
  if ((d.unlocks[dom] || 0) > now) return { ...base, blocked: false };
  const tu = await getTabUnlocks();
  const here = normUrl(url.href);
  if ((tu[tabId] || []).some((e) => e.domain === dom && e.url === here)) return { ...base, blocked: false };
  return { ...base, blocked: true, reason: "site", canUnlock: true, domain: dom };
}

async function unlock(tabId, url, msg) {
  const st = await getState(tabId, url);
  if (!st.blocked) return { ok: true };
  if (!st.canUnlock) return { ok: false, error: "You've already used your one unlock for this time slot." };
  const d = await load();
  const now = Date.now();
  let minutes = Math.floor(Number(msg.minutes));

  if (st.reason === "blackout") {
    if (!(minutes >= 1)) return { ok: false, error: "Enter a number of minutes." };
    minutes = Math.min(minutes, Math.max(1, Math.ceil((st.endsAt - now) / 60000)));
    const aw = activeSlot(d.timeslots, new Date(now));
    await browser.storage.local.set({
      blackoutUnlock: {
        key: aw.key,
        expiresAt: Math.min(now + minutes * 60000, st.endsAt),
      },
      blackoutLog: [...d.blackoutLog, { ts: now, domain: st.domain, minutes, slotId: aw.w.id }]
        .filter((e) => e.ts > now - LOG_MAX_AGE_MS) // keep 90 days
        .slice(-LOG_MAX_ENTRIES),
    });
  } else if (msg.mode === "tab") {
    const tu = await getTabUnlocks();
    tu[tabId] = [...(tu[tabId] || []).filter((e) => e.domain !== st.domain), { domain: st.domain, url: normUrl(url.href) }];
    await setTabUnlocks(tu);
  } else {
    if (!(minutes >= 1)) return { ok: false, error: "Enter a number of minutes." };
    minutes = Math.min(minutes, 24 * 60);
    d.unlocks[st.domain] = now + minutes * 60000;
    await browser.storage.local.set({ unlocks: d.unlocks });
  }
  await rescheduleAll();
  await recheckAll();
  return { ok: true };
}

// ---------- alarms
async function pruneUnlocks() {
  const d = await load();
  const now = Date.now();
  let changed = false;
  for (const [k, v] of Object.entries(d.unlocks)) {
    if (v <= now) {
      delete d.unlocks[k];
      changed = true;
    }
  }
  if (changed) await browser.storage.local.set({ unlocks: d.unlocks });
}

async function rescheduleAll() {
  const d = await load();
  const now = Date.now();
  await browser.alarms.clearAll();
  const mk = (name, when) => {
    if (when > now) browser.alarms.create(name, { when });
  };
  for (const [dom, exp] of Object.entries(d.unlocks)) mk("exp:" + dom, exp);
  if (d.blackoutUnlock) mk("bo-exp", d.blackoutUnlock.expiresAt);
  const aw = activeSlot(d.timeslots, new Date(now));
  if (aw) mk("win-end", aw.endsAt);
  const lead = d.settings.notifyLeadMin;
  for (const w of d.timeslots) {
    const st = nextStart(w, now);
    if (!st) continue;
    mk("win-start:" + w.id, st);
    if (lead > 0) mk(`warn:${w.id}:${st}`, st - lead * 60000);
  }
}

async function recheckAll() {
  const tabs = await browser.tabs.query({});
  for (const t of tabs) browser.tabs.sendMessage(t.id, { type: "recheck" }).catch(() => {});
}

async function notifyWarn(slotId) {
  // Android has no notifications API, so there is no heads-up there
  if (!browser.notifications) return;
  const d = await load();
  const w = d.timeslots.find((x) => x.id === slotId);
  if (!w) return;
  await browser.notifications.create({
    type: "basic",
    iconUrl: browser.runtime.getURL("icon.svg"),
    title: `${w.label || "Time slot"} starts soon`,
    message: `Everything gets blocked at ${w.start}, in ${d.settings.notifyLeadMin} min. Time to wrap up.`,
  });
}

browser.alarms.onAlarm.addListener(async (a) => {
  if (a.name.startsWith("warn:")) await notifyWarn(a.name.split(":")[1]);
  await pruneUnlocks();
  await rescheduleAll();
  await recheckAll();
});

// ---------- messaging
browser.runtime.onMessage.addListener(async (msg, sender) => {
  const tab = sender.tab;
  if (!tab || !tab.url) return;
  let url;
  try {
    url = new URL(tab.url);
  } catch {
    return;
  }
  if (!/^https?:$/.test(url.protocol)) return { blocked: false };
  if (msg.type === "getState") return getState(tab.id, url);
  if (msg.type === "unlock") return unlock(tab.id, url, msg);
  if (msg.type === "leave") {
    await browser.tabs.remove(tab.id);
    return { ok: true };
  }
});

// ---------- lifecycle
browser.tabs.onRemoved.addListener(async (tabId) => {
  const tu = await getTabUnlocks();
  if (tu[tabId]) {
    delete tu[tabId];
    await setTabUnlocks(tu);
  }
});

// SPA nav (YouTube etc): ask content script to recheck
browser.webNavigation.onHistoryStateUpdated.addListener((det) => {
  if (det.frameId === 0) browser.tabs.sendMessage(det.tabId, { type: "recheck" }).catch(() => {});
});

browser.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "local") return;
  if (changes.blocklist || changes.whitelist || changes.timeslots || changes.settings || changes.theme) {
    await rescheduleAll();
    await recheckAll();
  }
});

browser.runtime.onInstalled.addListener(rescheduleAll);
browser.runtime.onStartup.addListener(async () => {
  await pruneUnlocks();
  await rescheduleAll();
});
