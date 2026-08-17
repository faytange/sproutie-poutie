//background.js—MV3 service worker
importScripts("site-config.js");

const todayKey = () => new Date().toISOString().slice(0, 10);

const DEFAULT_SETTINGS = {
  goals: {
    timeLimitMinutes: 30,
    messageLimit: 20
  },
  notifiedToday: {}
};

async function getSettings() {
  const { settings } = await chrome.storage.local.get("settings");
  return settings || DEFAULT_SETTINGS;
}

async function getStats() {
  const { stats } = await chrome.storage.local.get("stats");
  return stats || {};
}

async function bumpVisit(siteId) {
  const stats = await getStats();
  const day = todayKey();
  stats[day] = stats[day] || {};
  stats[day][siteId] = stats[day][siteId] || { timeMs: 0, messages: 0, visits: 0 };
  stats[day][siteId].visits += 1;
  await chrome.storage.local.set({ stats });
}

//fires the first time a tracked tab finishes loading a tracked URL in a given navigation
const notifiedTabs = new Set();

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete" || !tab.url) return;
  let hostname;
  try {
    hostname = new URL(tab.url).hostname;
  } catch (e) {
    return;
  }
  const site = sproutMatchSite(hostname);
  if (!site) return;

  const navKey = `${tabId}-${tab.url}`;
  if (notifiedTabs.has(navKey)) return;
  notifiedTabs.add(navKey);
  setTimeout(() => notifiedTabs.delete(navKey), 5000);

  await bumpVisit(site.id);

  chrome.notifications.create(`sprout-visit-${site.id}-${Date.now()}`, {
    type: "basic",
    iconUrl: "sprout.png",
    title: `🌱 ${site.name} again?`,
    message: "Click the Sprout icon in your toolbar to see today's usage, or try a greener search on Ecosia instead.",
    priority: 0
  });
});

//messages from content script: heartbeat (time) and messageSent (message count)
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === "heartbeat") {
      const stats = await getStats();
      const day = todayKey();
      stats[day] = stats[day] || {};
      stats[day][msg.siteId] = stats[day][msg.siteId] || { timeMs: 0, messages: 0, visits: 0 };
      stats[day][msg.siteId].timeMs += msg.deltaMs;
      await chrome.storage.local.set({ stats });
      await maybeNotifyGoal(msg.siteId, stats[day][msg.siteId]);
      sendResponse({ ok: true });
    } else if (msg.type === "messageSent") {
      const stats = await getStats();
      const day = todayKey();
      stats[day] = stats[day] || {};
      stats[day][msg.siteId] = stats[day][msg.siteId] || { timeMs: 0, messages: 0, visits: 0 };
      stats[day][msg.siteId].messages += 1;
      await chrome.storage.local.set({ stats });
      await maybeNotifyGoal(msg.siteId, stats[day][msg.siteId]);
      sendResponse({ ok: true });
    } else if (msg.type === "getSnapshot") {
      const stats = await getStats();
      const settings = await getSettings();
      const day = todayKey();
      sendResponse({ today: stats[day] || {}, settings });
    }
  })();
  return true;
});

async function maybeNotifyGoal(siteId, siteStats) {
  const settings = await getSettings();
  const day = todayKey();
  settings.notifiedToday[day] = settings.notifiedToday[day] || {};
  if (settings.notifiedToday[day][siteId]) return;

  const minutes = siteStats.timeMs / 60000;
  const overTime = minutes >= settings.goals.timeLimitMinutes;
  const overMessages = siteStats.messages >= settings.goals.messageLimit;

  if (overTime || overMessages) {
    settings.notifiedToday[day][siteId] = true;
    await chrome.storage.local.set({ settings });
    const site = SPROUT_SITES.find(s => s.id === siteId);
    chrome.notifications.create(`sprout-goal-${siteId}-${Date.now()}`, {
      type: "basic",
      iconUrl: "icons/sprout.png",
      title: `🌱 Goal reached on ${site ? site.name : siteId}`,
      message: overTime
        ? `You've spent ${Math.round(minutes)} min here today. Maybe stretch, or try Ecosia for your next search?`
        : `That's ${siteStats.messages} messages today. A quick break might be nice.`,
      priority: 1
    });
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const { settings } = await chrome.storage.local.get("settings");
  if (!settings) {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
});

chrome.alarms.create("sprout-heartbeat-check", { periodInMinutes: 60 * 24 });
