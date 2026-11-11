import { API } from "./api";

export const RATE = { slow: 0.75, normal: 1, fast: 1.25, xfast: 1.5 };
const cache = new Map();
let current = null;
let currentDone = null;

export const getVoiceMode = () => localStorage.getItem("voiceMode") || "ai";
export const setVoiceMode = (m) => localStorage.setItem("voiceMode", m);

export function stopAudio() {
  if (current) current.pause();
  current = null;
  window.speechSynthesis?.cancel();
  if (currentDone) currentDone();
  currentDone = null;
}

function playUrl(url) {
  return new Promise((resolve, reject) => {
    const a = new Audio(url);
    current = a;
    currentDone = resolve;
    a.onended = () => resolve();
    a.onerror = reject;
    a.play().catch(reject);
  });
}

function deviceSpeak(text, accent, speed) {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    if (!synth) return resolve();
    const lang = accent === "uk" ? "en-GB" : "en-US";
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const v = synth.getVoices().find((x) => x.lang.replace("_", "-") === lang);
    if (v) u.voice = v;
    u.rate = RATE[speed] || 1;
    u.onend = resolve;
    u.onerror = resolve;
    currentDone = resolve;
    synth.speak(u);
  });
}

export async function speak(text, accent = "us", speed = "normal", speaker = "a") {
  stopAudio();
  if (getVoiceMode() === "ai") {
    const key = `${text}|${accent}|${speed}|${speaker}`;
    try {
      let url = cache.get(key);
      if (!url) {
        const q = new URLSearchParams({ text, accent, speed, speaker });
        const r = await fetch(`${API}/tts?${q}`, { credentials: "include" });
        if (!r.ok) throw new Error("tts");
        url = URL.createObjectURL(await r.blob());
        cache.set(key, url);
      }
      return await playUrl(url);
    } catch (e) {
      // fall back to the device voice
    }
  }
  return deviceSpeak(text, accent, speed);
}

export function playRecording(url) {
  stopAudio();
  return playUrl(url).catch(() => {});
}
