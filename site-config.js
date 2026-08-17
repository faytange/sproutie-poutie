// site-config.js — shared list of tracked AI sites.
// Loaded before content.js (see manifest content_scripts order).
// Also duplicated in background.js since service workers can't share
// a <script> include the same way — keep both in sync if you edit this.

const SPROUT_SITES = [
  { id: "chatgpt", name: "ChatGPT", hosts: ["chat.openai.com", "chatgpt.com"], color: "#7FB069" },
  { id: "claude", name: "Claude", hosts: ["claude.ai"], color: "#D97757" },
  { id: "copilot", name: "Copilot", hosts: ["copilot.microsoft.com"], color: "#6AA9C9" },
  { id: "gemini", name: "Gemini", hosts: ["gemini.google.com"], color: "#A98FD2" }
];

function sproutMatchSite(hostname) {
  return SPROUT_SITES.find(site => site.hosts.some(h => hostname === h || hostname.endsWith("." + h)));
}
