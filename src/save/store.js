// Local-only persistence. One localStorage key, versioned. Nothing ever leaves the device.
// A profile is an animal + a colour, plus an optional nickname and age that a grown-up
// can enter so several children can share one tablet.
import { updateSkill } from '../math/mastery.js';

export const STORAGE_KEY = 'roadbuddies.v1';
export const MAX_PROFILES = 6;
const VERSION = 1;

export const defaultSettings = () => ({
  sound: true, volume: 0.7, voice: true, music: true,
  calm: false, reducedMotion: false, highContrast: false, lang: 'en',
  presentsVoice: true,
  youngVoice: true,      // narrator reads equations in a higher, cheerful voice
  voiceName: null,       // a specific device voice chosen by a grown-up (null = automatic)   // "Rayhan School presents" spoken softly on the opening
  twoPlayers: false,     // Race: two children take turns on one tablet
  hardTimer: false,      // Race on Hard only: optional timer
});

export const emptyState = () => ({ version: VERSION, settings: defaultSettings(), profiles: [], activeId: null });

export function createStore(storage = globalThis.localStorage) {
  let state = load();

  function load() {
    try {
      const raw = storage?.getItem(STORAGE_KEY);
      if (!raw) return emptyState();
      const parsed = JSON.parse(raw);
      return migrate(parsed);
    } catch {
      return emptyState();
    }
  }
  function persist() {
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage full or blocked: keep playing */ }
  }

  return {
    get state() { return state; },
    get settings() { return state.settings; },
    updateSettings(patch) { state.settings = { ...state.settings, ...patch }; persist(); },

    profiles: () => state.profiles,
    active: () => state.profiles.find((p) => p.id === state.activeId) || null,
    setActive(id) { state.activeId = id; persist(); },
    canAddProfile: () => state.profiles.length < MAX_PROFILES,

    addProfile({ animal, color, theme, pack = 'pack1', name = '', age = null }) {
      if (state.profiles.length >= MAX_PROFILES) return null;
      const p = { id: `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, animal, color, theme, pack, progress: {}, skills: {}, rewards: 0, games: {}, gameLevel: {}, stickers: [],
        name: cleanName(name), age: age ? Number(age) : null };
      // a sensible starting level for the hub games, from the age (a grown-up can change it)
      const lvl = levelForAge(p.age);
      if (lvl) for (const g of ['race', 'maze', 'colorByCode', 'puzzles', 'shapes']) p.gameLevel[g] = lvl;
      state.profiles.push(p);
      state.activeId = p.id;
      persist();
      return p;
    },
    updateProfile(id, patch) {
      if ('name' in patch) patch = { ...patch, name: cleanName(patch.name) };
      const p = state.profiles.find((x) => x.id === id);
      if (p) { Object.assign(p, patch); persist(); }
      return p;
    },
    removeProfile(id) {
      state.profiles = state.profiles.filter((p) => p.id !== id);
      if (state.activeId === id) state.activeId = null;
      persist();
    },

    /** Updates per-skill mastery (see math/mastery.js) and returns the new record. */
    recordAnswer(id, skill, correct, policy) {
      const p = state.profiles.find((x) => x.id === id);
      if (!p) return null;
      p.skills[skill] = updateSkill(p.skills[skill], correct, policy);
      persist();
      return p.skills[skill];
    },
    skill: (id, skill) => state.profiles.find((x) => x.id === id)?.skills?.[skill] || null,

    savePlacement(id, placement) {
      const p = state.profiles.find((x) => x.id === id);
      if (p) { p.placement = placement; persist(); }
    },
    /** Adult override: mark the worlds before startWorld as done so the child can start there. */
    applyStartWorld(id, pack, startWorld) {
      const p = state.profiles.find((x) => x.id === id);
      if (!p) return;
      const prog = (p.progress[pack.id] ||= {});
      pack.worlds.slice(0, startWorld).forEach((w) => { prog[w.id] ||= { stars: 0, plays: 0 }; prog[w.id].skipped = true; });
      persist();
    },

    /** Keeps the best star count per world. */
    recordWorld(id, packId, worldId, { stars, rewards }) {
      const p = state.profiles.find((x) => x.id === id);
      if (!p) return;
      const pack = (p.progress[packId] ||= {});
      const w = (pack[worldId] ||= { stars: 0, plays: 0 });
      w.stars = Math.max(w.stars, stars);
      w.plays++;
      p.rewards += rewards;
      persist();
    },

    /** Hub games: best stars per game / difficulty / step. */
    recordGame(id, gameId, diffId, step, { stars }) {
      const p = state.profiles.find((x) => x.id === id);
      if (!p) return;
      const g = ((p.games ||= {})[gameId] ||= {});
      const d = (g[diffId] ||= {});
      const s = (d[step] ||= { stars: 0, plays: 0 });
      s.stars = Math.max(s.stars, stars);
      s.plays++;
      persist();
    },
    /**
     * Games with several rounds per step (Race: 3 races per cup). Keeps the best stars per round;
     * the step itself gets stars (rounded average) once every round has been played.
     * Returns { stepDone, firstTimeDone }.
     */
    recordGameRound(id, gameId, diffId, step, round, stars, rounds) {
      const p = state.profiles.find((x) => x.id === id);
      if (!p) return { stepDone: false, firstTimeDone: false };
      const d = (((p.games ||= {})[gameId] ||= {})[diffId] ||= {});
      const s = (d[step] ||= { stars: 0, plays: 0 });
      s.rounds ||= [];
      s.rounds[round] = Math.max(s.rounds[round] || 0, stars);
      s.plays++;
      const played = Array.from({ length: rounds }, (_, i) => s.rounds[i] || 0);
      const stepDone = played.every((x) => x > 0);
      const firstTimeDone = stepDone && !s.done;
      if (stepDone) { s.done = true; s.stars = Math.max(s.stars, Math.round(played.reduce((a, b) => a + b, 0) / rounds)); }
      persist();
      return { stepDone, firstTimeDone };
    },
    /** Car extras: unlock (returns true if new) and wear one per slot. */
    unlockExtra(id, extraId) {
      const p = state.profiles.find((x) => x.id === id);
      if (!p) return false;
      const ex = (p.extras ||= { owned: [], worn: {} });
      if (ex.owned.includes(extraId)) return false;
      ex.owned.push(extraId); persist(); return true;
    },
    wearExtra(id, slot, extraId) {
      const p = state.profiles.find((x) => x.id === id);
      if (!p) return;
      const ex = (p.extras ||= { owned: [], worn: {} });
      if (extraId && ex.worn[slot] !== extraId) ex.worn[slot] = extraId; else delete ex.worn[slot];
      persist();
    },
    /** Best time per race key (Hard timer). Returns true for a new best. */
    saveBestTime(id, key, seconds) {
      const p = state.profiles.find((x) => x.id === id);
      if (!p) return false;
      const b = (p.bestTimes ||= {});
      if (b[key] && b[key] <= seconds) return false;
      b[key] = Math.round(seconds * 10) / 10; persist(); return true;
    },
    setGameLevel(id, gameId, diffId) {
      const p = state.profiles.find((x) => x.id === id);
      if (p) { (p.gameLevel ||= {})[gameId] = diffId; persist(); }
    },
    addSticker(id, sticker) {
      const p = state.profiles.find((x) => x.id === id);
      if (p && !(p.stickers ||= []).includes(sticker)) { p.stickers.push(sticker); persist(); return true; }
      return false;
    },

    resetProgress(id) {
      const p = state.profiles.find((x) => x.id === id);
      if (p) { p.progress = {}; p.skills = {}; p.rewards = 0; delete p.placement; p.unlockAll = false; p.games = {}; p.stickers = []; persist(); }
    },
  };
}

// Animals that were replaced keep the player's progress under a new buddy.
export const ANIMAL_RENAMES = { frog: 'panda', cat: 'penguin', bunny: 'sheep', fox: 'giraffe' };

export function migrate(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.profiles)) return emptyState();
  const profiles = s.profiles.map((p) => ({ games: {}, gameLevel: {}, stickers: [], ...p, animal: ANIMAL_RENAMES[p.animal] || p.animal }));
  return { ...emptyState(), ...s, profiles, settings: { ...defaultSettings(), ...(s.settings || {}) }, version: VERSION };
}

/** A world is playable when it is the first one or the previous one has been finished. */
export function isWorldUnlocked(profile, pack, index) {
  if (index === 0 || profile?.unlockAll) return true;
  const prev = profile?.progress?.[pack.id]?.[pack.worlds[index - 1].id];
  return (prev?.stars ?? 0) > 0 || !!prev?.skipped;
}

export const worldStars = (profile, packId, worldId) => profile?.progress?.[packId]?.[worldId]?.stars ?? 0;

export const cleanName = (s) => String(s || '').replace(/[<>&"]/g, '').trim().slice(0, 16);
export const levelForAge = (age) => (!age ? null : age <= 4 ? 'easy' : age <= 6 ? 'medium' : 'hard');   // ages 3-4 start on Easy, 5-6 on Medium
/** What to call the child: their nickname, or their buddy's name. */
export const displayName = (profile, buddyName = '') => profile?.name || buddyName;

export const gameLevel = (profile, gameId) => profile?.gameLevel?.[gameId] || 'easy';
export const gameStars = (profile, gameId, diffId, step) => profile?.games?.[gameId]?.[diffId]?.[step]?.stars ?? 0;
/** Step 0 is always open; each later step needs `need` stars on the step before (or unlock-all). */
export function isStepUnlocked(profile, gameId, diffId, step, need = 1) {
  if (step === 0 || profile?.unlockAll) return true;
  return gameStars(profile, gameId, diffId, step - 1) >= need;
}
export const roundStars = (profile, gameId, diffId, step, round) => profile?.games?.[gameId]?.[diffId]?.[step]?.rounds?.[round] ?? 0;
/** Round 0 is always open; later rounds open once the round before has been played. */
export const isRoundUnlocked = (profile, gameId, diffId, step, round) => round === 0 || profile?.unlockAll || roundStars(profile, gameId, diffId, step, round - 1) > 0;
