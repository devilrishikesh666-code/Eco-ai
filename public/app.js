import { speak, listen } from "./voice.js";
import { setAvatarState, avatarGreeting } from "./avatar.js";

const config = window.ECO_CONFIG;
const messagesEl = document.getElementById("messages");
const input = document.getElementById("messageInput");
const providerLine = document.getElementById("providerLine");
let history = JSON.parse(localStorage.getItem("eco-history") || "[]");
let ownerToken = "";

function save() { localStorage.setItem("eco-history", JSON.stringify(history.slice(-30))); }
function esc(text) { return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function format(text) { return esc(text).replace(/```([\s\S]*?)```/g, "<pre>$1</pre>").replace(/\n/g, "<br>"); }

function render() {
  if (!history.length) {
    messagesEl.innerHTML = `<div class="welcome"><h3>Hello, I am Eco!</h3><p>${esc(config.welcome)}</p><div class="suggestions">${config.suggestions.map((s) => `<button class="suggestion" type="button">${esc(s)}</button>`).join("")}</div></div>`;
  } else {
    messagesEl.innerHTML = history.map((m) => `<div class="msg ${m.role}"><div class="bubble">${format(m.content)}</div><button class="copy" type="button" data-copy="${esc(m.content)}">Copy</button></div>`).join("");
  }
  messagesEl.scrollTop = messagesEl.scrollHeight;
  document.querySelectorAll(".suggestion").forEach((b) => b.addEventListener("click", () => send(b.textContent)));
  document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", () => navigator.clipboard?.writeText(b.dataset.copy)));
}

async function status() {
  try {
    const data = await fetch("/api/health", { headers: ownerToken ? { "x-owner-token": ownerToken } : {} }).then((r) => r.json());
    providerLine.textContent = `${data.provider} · ${data.model} · ElevenLabs ${data.elevenLabsConfigured ? "ready" : "browser voice"}`;
  } catch { providerLine.textContent = "AI status unavailable"; }
}

async function send(text) {
  const content = String(text || input.value || "").trim();
  if (!content) return;
  input.value = "";
  history.push({ role: "user", content });
  render(); save();
  setAvatarState("thinking", "Eco is thinking");
  try {
    const data = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(ownerToken ? { "x-owner-token": ownerToken } : {}) },
      body: JSON.stringify({ messages: history })
    }).then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error || "AI failed"); return d; });
    history.push({ role: "assistant", content: data.reply });
    render(); save();
    setAvatarState("happy", "Eco replied");
    if (document.getElementById("voiceToggle").checked) speak(data.reply);
    else setAvatarState("idle", "Eco is listening");
  } catch (error) {
    history.push({ role: "assistant", content: error.message });
    render(); save();
    setAvatarState("idle", "Eco is listening");
  }
}

document.getElementById("chatForm").addEventListener("submit", (e) => { e.preventDefault(); send(); });
document.getElementById("micButton").addEventListener("click", () => listen((text) => { input.value = text; send(text); }, (msg) => { providerLine.textContent = msg; }));
document.getElementById("clearButton").addEventListener("click", () => { history = []; save(); render(); });
document.getElementById("exportButton").addEventListener("click", () => {
  const blob = new Blob([history.map((m) => `${m.role}: ${m.content}`).join("\n\n")], { type: "text/plain" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "eco-chat.txt"; a.click();
});
document.getElementById("helloVoice").addEventListener("click", () => speak("Hello! I am Eco, your sweet 3D AI friend. I am happy to help you."));
document.getElementById("testVoice").addEventListener("click", () => speak("This is Eco voice test. I can answer questions, help with coding, and make prompts for you."));

const dialog = document.getElementById("ownerDialog");
document.getElementById("ownerButton").addEventListener("click", () => dialog.showModal());
document.getElementById("unlockButton").addEventListener("click", async () => {
  const token = document.getElementById("ownerToken").value.trim();
  const msg = document.getElementById("ownerMessage");
  const response = await fetch("/api/admin/status", { headers: { "x-owner-token": token } });
  if (!response.ok) { msg.textContent = "Wrong owner code."; return; }
  ownerToken = token;
  document.getElementById("ownerBadge").hidden = false;
  document.getElementById("ownerButton").textContent = "Owner Mode active";
  msg.textContent = "Welcome back, owner.";
  status();
});
document.getElementById("lockButton").addEventListener("click", () => { ownerToken = ""; document.getElementById("ownerBadge").hidden = true; document.getElementById("ownerButton").textContent = "Unlock Owner Mode"; status(); });
window.addEventListener("pagehide", () => { ownerToken = ""; });

render(); status(); avatarGreeting();


const themeButton = document.getElementById("themeButton");
themeButton?.addEventListener("click", () => {
  document.body.classList.toggle("retro-mode");
  themeButton.textContent = document.body.classList.contains("retro-mode") ? "Anime mode" : "Retro mode";
});
const revealObserver = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle("revealed", entry.isIntersecting)), { threshold: 0.12 });
document.querySelectorAll(".panel, .feature-grid article").forEach((el) => { el.classList.add("reveal"); revealObserver.observe(el); });
