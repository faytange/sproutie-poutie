// popup.js

function fmtMinutes(ms) {
  const m = ms / 60000;
  if (m < 1) return "<1m";
  return `${Math.round(m)}m`;
}

async function load() {
  const { settings } = await chrome.storage.local.get("settings");
  const goals = (settings && settings.goals) || { timeLimitMinutes: 30, messageLimit: 20 };
  document.getElementById("goal-time").value = goals.timeLimitMinutes;
  document.getElementById("goal-messages").value = goals.messageLimit;

  chrome.runtime.sendMessage({ type: "getSnapshot" }, (res) => {
    const today = (res && res.today) || {};
    renderTotals(today);
    renderSites(today, goals);
  });
}

function renderTotals(today) {
  let totalMs = 0, totalMsgs = 0, totalVisits = 0;
  Object.values(today).forEach((s) => {
    totalMs += s.timeMs;
    totalMsgs += s.messages;
    totalVisits += s.visits;
  });
  document.getElementById("total-time").textContent = fmtMinutes(totalMs);
  document.getElementById("total-messages").textContent = totalMsgs;
  document.getElementById("total-visits").textContent = totalVisits;
}

function renderSites(today, goals) {
  const container = document.getElementById("site-list");
  container.innerHTML = "";

  const known = SPROUT_SITES.filter((s) => today[s.id]);
  if (known.length === 0) {
    container.innerHTML = '<div class="empty-note">No AI usage tracked yet today 🌱</div>';
    return;
  }

  known
    .sort((a, b) => (today[b.id].timeMs || 0) - (today[a.id].timeMs || 0))
    .forEach((site) => {
      const s = today[site.id];
      const minutes = s.timeMs / 60000;
      const pct = Math.max(minutes / goals.timeLimitMinutes, s.messages / goals.messageLimit);
      const barPct = Math.min(pct * 100, 100);
      const over = pct > 1;

      const row = document.createElement("div");
      row.className = "site-row";
      row.innerHTML = `
        <span class="site-dot" style="background:${site.color}"></span>
        <span class="site-name">${site.name}</span>
        <span class="site-bar-track"><span class="site-bar-fill${over ? " over" : ""}" style="width:${barPct}%"></span></span>
        <span class="site-meta">${fmtMinutes(s.timeMs)} · ${s.messages}</span>
      `;
      container.appendChild(row);
    });
}

document.getElementById("save-goals").addEventListener("click", async () => {
  const timeLimitMinutes = Math.max(1, parseInt(document.getElementById("goal-time").value, 10) || 30);
  const messageLimit = Math.max(1, parseInt(document.getElementById("goal-messages").value, 10) || 20);

  const { settings } = await chrome.storage.local.get("settings");
  const updated = settings || { notifiedToday: {} };
  updated.goals = { timeLimitMinutes, messageLimit };
  await chrome.storage.local.set({ settings: updated });

  const confirm = document.getElementById("save-confirm");
  confirm.classList.add("show");
  setTimeout(() => confirm.classList.remove("show"), 1500);

  load();
});

load();
