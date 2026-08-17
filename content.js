// content.js — runs on tracked AI sites. Renders a shadow-DOM widget so
// none of this leaks into (or is affected by) the host page's styles.

(function () {
  const site = sproutMatchSite(location.hostname);
  if (!site) return;

  const STYLES = `
    :host { all: initial; }
    * { box-sizing: border-box; font-family: 'Nunito', -apple-system, sans-serif; }
    @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Nunito:wght@400;600;700&display=swap');

    .badge {
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: #2F5233;
      border: 3px solid var(--accent, #7FB069);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
      cursor: pointer;
      z-index: 2147483000;
      box-shadow: 0 4px 14px rgba(0,0,0,0.25);
      transition: transform 0.2s ease;
      animation: sprout-pop 0.4s ease;
    }
    .badge:hover { transform: scale(1.08); }
    @keyframes sprout-pop {
      0% { transform: scale(0); }
      70% { transform: scale(1.12); }
      100% { transform: scale(1); }
    }

    .panel {
      position: fixed;
      bottom: 82px;
      right: 20px;
      width: 260px;
      background: #FBF7F0;
      border-radius: 18px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.28);
      z-index: 2147483000;
      overflow: hidden;
      color: #26302A;
      display: none;
      border: 1px solid #E4DFD3;
    }
    .panel.open { display: block; }

    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px 8px 16px;
    }
    .panel-header .site-name {
      font-family: 'Fredoka', sans-serif;
      font-size: 15px;
      font-weight: 600;
      color: #2F5233;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .dot {
      width: 9px; height: 9px; border-radius: 50%;
      background: var(--accent, #7FB069);
      display: inline-block;
    }
    .close-btn {
      cursor: pointer;
      background: none;
      border: none;
      color: #A8BFA0;
      font-size: 16px;
      line-height: 1;
      padding: 2px 4px;
    }
    .close-btn:hover { color: #26302A; }

    .sprout-visual {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      height: 64px;
      padding: 4px 0 10px 0;
    }

    .stat-row {
      display: flex;
      justify-content: space-between;
      padding: 0 16px;
      margin-bottom: 8px;
    }
    .stat-block { text-align: center; flex: 1; }
    .stat-num {
      font-family: 'Fredoka', sans-serif;
      font-size: 20px;
      font-weight: 600;
      color: #26302A;
    }
    .stat-label {
      font-size: 10px;
      color: #6B7A6E;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .bar-track {
      height: 6px;
      background: #E9E4D8;
      border-radius: 4px;
      margin: 0 16px 12px 16px;
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      background: #7FB069;
      border-radius: 4px;
      transition: width 0.3s ease;
    }
    .bar-fill.over { background: #E8846B; }

    .tip {
      font-size: 11.5px;
      color: #5A6B5D;
      padding: 0 16px;
      margin-bottom: 10px;
      line-height: 1.4;
    }

    .cta {
      display: block;
      margin: 0 16px 14px 16px;
      text-align: center;
      background: #2F5233;
      color: #FBF7F0;
      text-decoration: none;
      padding: 9px 0;
      border-radius: 999px;
      font-weight: 700;
      font-size: 12.5px;
      transition: background 0.15s ease;
    }
    .cta:hover { background: #24401F; }

    .footnote {
      font-size: 9.5px;
      color: #A8BFA0;
      text-align: center;
      padding-bottom: 10px;
    }
  `;

  const host = document.createElement("div");
  host.id = "sprout-widget-host";
  document.documentElement.appendChild(host);
  const shadow = host.attachShadow({ mode: "open" });
  const styleEl = document.createElement("style");
  styleEl.textContent = STYLES;
  shadow.appendChild(styleEl);

  const wrapper = document.createElement("div");
  wrapper.style.setProperty("--accent", site.color);
  wrapper.innerHTML = `
    <div class="badge" id="sprout-badge" title="Sprout — usage tracker">🌱</div>
    <div class="panel" id="sprout-panel">
      <div class="panel-header">
        <span class="site-name"><span class="dot"></span>${site.name}</span>
        <button class="close-btn" id="sprout-close">✕</button>
      </div>
      <div class="sprout-visual" id="sprout-visual"></div>
      <div class="stat-row">
        <div class="stat-block">
          <div class="stat-num" id="sprout-time">0m</div>
          <div class="stat-label">Today</div>
        </div>
        <div class="stat-block">
          <div class="stat-num" id="sprout-msgs">0</div>
          <div class="stat-label">Messages</div>
        </div>
      </div>
      <div class="bar-track"><div class="bar-fill" id="sprout-bar"></div></div>
      <div class="tip" id="sprout-tip">Every search on Ecosia plants trees — a nice place to send some of that curiosity.</div>
      <a class="cta" href="https://www.ecosia.org" target="_blank" rel="noopener">Try a search on Ecosia 🌱</a>
      <div class="footnote">Tracked locally in your browser only</div>
    </div>
  `;
  shadow.appendChild(wrapper);

  const badge = shadow.getElementById("sprout-badge");
  const panel = shadow.getElementById("sprout-panel");
  const closeBtn = shadow.getElementById("sprout-close");
  const visualEl = shadow.getElementById("sprout-visual");
  const timeEl = shadow.getElementById("sprout-time");
  const msgsEl = shadow.getElementById("sprout-msgs");
  const barEl = shadow.getElementById("sprout-bar");
  const tipEl = shadow.getElementById("sprout-tip");

  badge.addEventListener("click", () => {
    panel.classList.toggle("open");
    if (panel.classList.contains("open")) refreshPanel();
  });
  closeBtn.addEventListener("click", () => panel.classList.remove("open"));

  function sproutSVG(pct) {
    // pct: 0-1+ of goal used. Grows fuller/greener up to 1, then leaves tint coral past that.
    const clamped = Math.min(pct, 1.4);
    const stemH = 10 + clamped * 26;
    const leafScale = 0.6 + Math.min(clamped, 1) * 0.6;
    const over = pct > 1;
    const leafColor = over ? "#E8846B" : "#7FB069";
    return `
      <svg width="60" height="64" viewBox="0 0 60 64">
        <line x1="30" y1="60" x2="30" y2="${60 - stemH}" stroke="#7FB069" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="${30 - 12 * leafScale}" cy="${60 - stemH + 6}" rx="${13 * leafScale}" ry="${8 * leafScale}"
          fill="${leafColor}" transform="rotate(-30 ${30 - 12 * leafScale} ${60 - stemH + 6})"/>
        <ellipse cx="${30 + 12 * leafScale}" cy="${60 - stemH + 6}" rx="${13 * leafScale}" ry="${8 * leafScale}"
          fill="${leafColor}" transform="rotate(30 ${30 + 12 * leafScale} ${60 - stemH + 6})"/>
        <circle cx="30" cy="${60 - stemH}" r="6" fill="${over ? '#E8846B' : '#D2EBB4'}"/>
      </svg>
    `;
  }

  async function refreshPanel() {
    chrome.runtime.sendMessage({ type: "getSnapshot" }, (res) => {
      if (!res) return;
      const s = res.today[site.id] || { timeMs: 0, messages: 0, visits: 0 };
      const goals = res.settings.goals;
      const minutes = s.timeMs / 60000;
      const timePct = minutes / goals.timeLimitMinutes;
      const msgPct = s.messages / goals.messageLimit;
      const pct = Math.max(timePct, msgPct);

      timeEl.textContent = `${Math.round(minutes)}m`;
      msgsEl.textContent = `${s.messages}`;
      visualEl.innerHTML = sproutSVG(pct);

      const barPct = Math.min(pct * 100, 100);
      barEl.style.width = `${barPct}%`;
      barEl.classList.toggle("over", pct > 1);

      if (pct > 1) {
        tipEl.textContent = "You've hit today's goal here. A short break (or a walk) might feel good right now.";
      } else if (pct > 0.7) {
        tipEl.textContent = "Getting close to today's goal — worth wrapping up soon?";
      } else {
        tipEl.textContent = "Every search on Ecosia plants trees — a nice place to send some of that curiosity.";
      }
    });
  }

  // --- Heartbeat: count active, visible time in 5s increments ---
  let lastTick = Date.now();
  setInterval(() => {
    const now = Date.now();
    const delta = now - lastTick;
    lastTick = now;
    if (document.visibilityState === "visible" && document.hasFocus()) {
      chrome.runtime.sendMessage({ type: "heartbeat", siteId: site.id, deltaMs: delta }, () => {
        if (panel.classList.contains("open")) refreshPanel();
      });
    }
  }, 5000);

  // --- Message-send detection (heuristic, works across most chat UIs) ---
  let lastSendAt = 0;
  function recordMessageSent() {
    const now = Date.now();
    if (now - lastSendAt < 800) return; // debounce double-fires
    lastSendAt = now;
    chrome.runtime.sendMessage({ type: "messageSent", siteId: site.id }, () => {
      if (panel.classList.contains("open")) refreshPanel();
    });
  }

  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
      const el = e.target;
      const editable =
        el &&
        (el.tagName === "TEXTAREA" ||
          el.getAttribute?.("contenteditable") === "true" ||
          el.closest?.('[contenteditable="true"]'));
      if (editable) recordMessageSent();
    },
    true
  );

  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target.closest?.(
        'button[aria-label*="Send" i], button[data-testid*="send" i], button[type="submit"]'
      );
      if (btn) recordMessageSent();
    },
    true
  );

  // Initial badge label nudge: pulse once on load if today's usage is already notable
  refreshPanel();
})();
