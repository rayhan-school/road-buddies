import { getLanguage } from '../data/i18n/index.js';
import { sound } from './sound.js';
import { music } from './music.js';

// Reads prompts aloud with the browser's built-in speech synthesis (works offline on most devices).
// Optional: toggled in the grown-ups screen; silent when sound is muted.
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let enabled = true;
let voices = [];

// Young, friendly, clear voices first (whichever this device has); robotic engines last.
// "Ana" is a child voice on Windows / Edge; the others are bright, clear voices on common tablets.
const PREFERRED = [/\bana\b/i, /google us english/i, /samantha/i, /\baria\b/i, /jenny/i, /natural/i, /karen/i, /moira/i, /tessa/i, /zira/i, /google uk english female/i];
const AVOID = /espeak|robot|whisper|bad news|bells|boing|bubbles|cellos|deranged|hysterical|organ|trinoids|zarvox|albert|jester|superstar|wobble/i;

function loadVoices() { voices = synth?.getVoices() || []; }
if (synth) {
  loadVoices();
  synth.addEventListener?.('voiceschanged', loadVoices);
}

export function pickVoice(list, lang, preferredName = null) {
  const mine = list.filter((v) => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(lang) && !AVOID.test(v.name));
  if (preferredName) { const chosen = mine.find((v) => v.name === preferredName); if (chosen) return chosen; }
  for (const re of PREFERRED) { const v = mine.find((x) => re.test(x.name)); if (v) return v; }
  return mine.find((v) => v.localService) || mine[0] || null;
}

// The narrator reads the equations: a bit higher and a little slower = younger and friendlier.
let narrator = { pitch: 1.3, rate: 0.95 };
let chosenVoice = null;

export const speech = {
  setEnabled(v) { enabled = v; if (!v) synth?.cancel(); },
  /** young = true: higher, cheerful narrator; voiceName: a device voice chosen by a grown-up (or null = automatic) */
  setNarrator({ young = true, voiceName = null } = {}) { narrator = young ? { pitch: 1.3, rate: 0.95 } : { pitch: 1.05, rate: 1 }; chosenVoice = voiceName; },
  /** Voices a grown-up can choose from for the current language. */
  listVoices() { const lang = getLanguage(); return voices.filter((v) => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(lang) && !AVOID.test(v.name)); },
  get enabled() { return enabled; },
  get available() { return !!synth; },
  /**
   * voiceStyle: { pitch, rate } from character data.
   * opts.queue = true waits for current speech instead of interrupting it.
   */
  say(text, voiceStyle = {}, { queue = false, volume = 1 } = {}) {
    if (!synth || !enabled || sound.muted || sound.volume <= 0 || !text || document.hidden) return;
    if (!queue) synth.cancel();
    const lang = getLanguage();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(voices, lang, chosenVoice);
    if (v) u.voice = v;
    u.lang = v?.lang || (lang === 'ar' ? 'ar-SA' : 'en-US');
    // no style = the narrator; characters keep their own pitch, lifted a little to sound friendlier
    const pitch = voiceStyle.pitch ?? narrator.pitch;
    u.pitch = Math.min(2, Math.max(0.5, voiceStyle.pitch !== undefined ? pitch * (narrator.pitch / 1.15) : pitch));
    u.rate = Math.min(1.2, Math.max(0.7, (voiceStyle.rate ?? narrator.rate) * 0.9)); // a little slower for young listeners
    u.volume = Math.max(0, Math.min(1, sound.volume * volume));
    u.onstart = () => music.duck(true);
    u.onend = u.onerror = () => { if (!synth.speaking) music.duck(false); };
    synth.speak(u);
  },
  stop() { synth?.cancel(); music.duck(false); },
};
