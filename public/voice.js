import { setAvatarState } from "./avatar.js";

let currentAudio = null;

function browserSpeak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const female = voices.find((v) => /female|zira|samantha|aria|jenny|google uk english female/i.test(v.name)) || voices[0];
  if (female) utterance.voice = female;
  utterance.rate = 1.02;
  utterance.pitch = 1.18;
  utterance.onstart = () => setAvatarState("speaking", "Eco is speaking");
  utterance.onend = () => setAvatarState("idle", "Eco is listening");
  window.speechSynthesis.speak(utterance);
}

export async function speak(text) {
  const clean = String(text || "").replace(/[#*_`>]/g, "").slice(0, 900);
  if (!clean) return;
  try {
    setAvatarState("speaking", "Eco is speaking");
    const response = await fetch("/api/voice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: clean })
    });
    if (!response.ok) throw new Error("voice not ready");
    const blob = await response.blob();
    if (currentAudio) currentAudio.pause();
    currentAudio = new Audio(URL.createObjectURL(blob));
    currentAudio.onended = () => setAvatarState("idle", "Eco is listening");
    await currentAudio.play();
  } catch {
    browserSpeak(clean);
  }
}

export function listen(onText, onState) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    onState?.("Voice input is not supported in this browser.");
    return;
  }
  const recognition = new Recognition();
  recognition.lang = "en-IN";
  recognition.interimResults = false;
  recognition.onstart = () => { setAvatarState("listening", "Eco is listening to you"); onState?.("Listening..."); };
  recognition.onresult = (event) => onText(event.results[0][0].transcript);
  recognition.onerror = () => onState?.("I could not hear that. Please try again.");
  recognition.onend = () => setAvatarState("idle", "Eco is listening");
  recognition.start();
}
