import { h, iconButton, wait } from '../../ui/dom.js';
import { icons } from '../../ui/icons.js';
import { t } from '../../data/i18n/index.js';
import { difficulties } from '../../data/difficulty.js';
import { puzzleCards, PUZZLE_ROUNDS } from '../../data/puzzles.js';
import { gameLevel, roundStars, isRoundUnlocked } from '../../save/store.js';
import { starsRow } from '../../ui/screens/map.js';
import { confetti } from '../../ui/confetti.js';
import { createRng } from '../../math/rng.js';
import { sound } from '../../audio/sound.js';
import { speech } from '../../audio/speech.js';
import { numberBonds } from './numberBonds.js';
import { robotAdds } from './robotAdds.js';
import { colorCode } from './colorCode.js';
import { secretPictures } from './secretPictures.js';
import { shapeCode } from './shapeCode.js';
import { fillFrame } from './fillFrame.js';
import { shapeCards, SHAPE_ROUNDS } from '../../data/shapes.js';
import { shapeHunt } from '../shapes/hunt.js';
import { colorSort } from '../shapes/sort.js';
import { shadowMatch } from '../shapes/shadow.js';
import { patterns } from '../shapes/pattern.js';

// Puzzle modules: { id, tasks, make(level, rng), render(task, { onAnswer, onAllDone }) }
export const puzzleModules = { bonds: numberBonds, robot: robotAdds, colors: colorCode, pics: secretPictures, code: shapeCode, frame: fillFrame };
export const shapeModules = { hunt: shapeHunt, sort: colorSort, shadow: shadowMatch, pattern: patterns };

// Two home cards share these screens: Smart Puzzles and Shapes & Colors. Each section has its own cards,
// save key, sticker prefix and screen names.
export const sections = {
  puzzles: { game: 'puzzles', titleKey: 'game.puzzles', pickKey: 'pz.pick', doneKey: 'pz.done', cards: puzzleCards, modules: puzzleModules,
    rounds: PUZZLE_ROUNDS, sticker: 'pz', home: 'puzzleHome', kind: 'puzzleKind', play: 'puzzle', cls: '' },
  shapes: { game: 'shapes', titleKey: 'game.shapes', pickKey: 'sc.pick', doneKey: 'sc.done', cards: shapeCards, modules: shapeModules,
    rounds: SHAPE_ROUNDS, sticker: 'sc', home: 'shapesHome', kind: 'shapesKind', play: 'shapes', cls: '.sc-play' },
};
const sectionOf = (id) => sections[id] || sections.puzzles;
const cardOf = (sec, id) => sec.cards.find((c) => c.id === id) || sec.cards[0];

/** Smart Puzzles home: one picture card per puzzle, with a line for parents. */
export function puzzleHome(app, { section } = {}) {
  const sec = sectionOf(section);
  const grid = h('div.mz-grid');
  for (const c of sec.cards) {
    grid.append(h('button.mz-card', { type: 'button', 'aria-label': `${t(c.nameKey)}. ${t(c.aboutKey)}`,
      onclick: () => { sound.play('select'); app.go(sec.kind, { card: c.id }); } },
    h('span.mz-art', { html: c.art }),
    h('span.mz-text', {}, h('span.mz-name', {}, t(c.nameKey)), h('span.mz-about', {}, t(c.aboutKey)), h('span.hub-target', {}, t(c.skillKey)))));
  }
  const el = h('div.screen.menu.mz-home', {},
    iconButton(icons.home, t('btn.home'), () => app.go('home'), 'corner-home'),
    h('h1.title', {}, t(sec.titleKey)), grid);
  speech.say(t(sec.pickKey));
  return { el };
}

/** One puzzle: Easy / Medium / Hard, then 3 rounds. */
export function puzzleKind(app, { card, section }) {
  const sec = sectionOf(section);
  const profile = app.store.active();
  if (!profile) { queueMicrotask(() => app.go('home')); return { el: h('div.screen') }; }
  const c = cardOf(sec, card);
  const idx = sec.cards.indexOf(c);
  let level = gameLevel(profile, sec.game);
  const diffRow = h('div.diff-row');
  const row = h('div.step-row');
  const render = () => {
    row.innerHTML = '';
    for (let i = 0; i < sec.rounds; i++) {
      const open = isRoundUnlocked(profile, sec.game, level, idx, i);
      row.append(h('div.world-stop', {},
        h(`button.world-node.maze-node${open ? '' : '.locked'}`, { type: 'button', disabled: !open, 'aria-label': `${i + 1}`,
          onclick: () => { sound.play('select'); app.go(sec.play, { card: c.id, difficulty: level, round: i }); } },
        h('span.world-num', {}, String(i + 1)), h('span.world-icon', { html: open ? icons.star : icons.lock })),
        starsRow(roundStars(profile, sec.game, level, idx, i))));
    }
  };
  for (const d of difficulties) {
    const b = h(`button.diff-btn.diff-${d.id}`, { type: 'button', 'aria-pressed': String(d.id === level),
      onclick: () => { sound.play('select'); level = d.id; app.store.setGameLevel(profile.id, sec.game, level); diffRow.querySelectorAll('.diff-btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); speech.say(t(d.nameKey)); render(); } }, t(d.nameKey));
    diffRow.append(b);
  }
  render();
  const el = h('div.screen.menu.maze-pick', {},
    iconButton(icons.back, t('btn.back'), () => app.go(sec.home), 'corner-home'),
    h('div.mz-head', {}, h('span.mz-art.small', { html: c.art }), h('div', {}, h('h1.title', {}, t(c.nameKey)), h('p.maze-how', {}, t(c.aboutKey)))),
    diffRow, row);
  speech.say(`${t(c.nameKey)}. ${t(c.aboutKey)}`);
  return { el };
}

/** Play one round: a few short tasks in a row, then stars. Never a "wrong" screen: a wobble and try again. */
export function puzzlePlay(app, { card, section, difficulty = 'easy', round = 0 }) {
  const sec = sectionOf(section);
  const profile = app.store.active();
  if (!profile) { queueMicrotask(() => app.go('home')); return { el: h('div.screen') }; }
  const c = cardOf(sec, card);
  const idx = sec.cards.indexOf(c);
  const mod = sec.modules[c.id];
  const rng = createRng();
  let n = 0, mistakes = 0, busy = false, destroyed = false;
  const stage = h('div.pz-stage');
  const dots = h('div.progress.pz-progress');
  const el = h(`div.screen.pz-play${sec.cls}`, {},
    iconButton(icons.back, t('btn.back'), () => app.go(sec.kind, { card }), 'corner-home'),
    stage, dots);

  const wobble = (x) => { if (!x) return; x.classList.remove('wobble'); void x.offsetWidth; x.classList.add('wobble'); };
  function drawDots() { dots.innerHTML = Array.from({ length: mod.tasks }, (_, i) => `<span class="${i < n ? 'done' : i === n ? 'now' : ''}">${i < n ? icons.star : ''}</span>`).join(''); }
  async function solved(view) {
    busy = true;
    sound.play('correct');
    view.reveal?.();
    stage.classList.add('good');
    await wait(900);
    if (destroyed) return;
    stage.classList.remove('good');
    n++;
    if (n >= mod.tasks) finish(); else next();
  }
  function next() {
    busy = false;
    drawDots();
    const task = mod.make(difficulty, rng);
    const view = mod.render(task, {
      onAnswer: (v, elx, { partial = false } = {}) => {
        if (busy) return;
        const ok = partial ? v !== -1 : v === task.answer;
        if (!ok) { mistakes++; sound.play('oops'); wobble(elx); speech.say(t('pz.tryAgain')); return; }
        if (partial) { sound.play('pop'); return; }
        solved(view);
      },
      onAllDone: () => solved(view),
    });
    stage.innerHTML = '';
    stage.append(view.el);
    speech.say(task.say);
  }
  async function finish() {
    drawDots();
    const stars = mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;
    const { firstTimeDone } = app.store.recordGameRound(profile.id, sec.game, difficulty, idx, round, stars, sec.rounds);
    const isNew = firstTimeDone && app.store.addSticker(profile.id, `${sec.sticker}:${c.id}-${difficulty}`);
    sound.play('fanfare');
    confetti(el, { reduced: app.reducedMotion() || app.store.settings.calm });
    speech.say(t(sec.doneKey));
    el.append(h('div.cbc-result', {}, h('div.cbc-result-card', {},
      h('h2', {}, t(sec.doneKey)),
      h('div.result-stars', {}, starsRow(stars)),
      isNew ? h('div.unlock-title', {}, t('cbc.newSticker')) : null,
      h('div.result-buttons', {},
        iconButton(icons.replay, t('btn.replay'), () => app.go(sec.play, { card, difficulty, round }), 'big'),
        round + 1 < sec.rounds
          ? iconButton(icons.next, t('btn.next'), () => app.go(sec.play, { card, difficulty, round: round + 1 }), 'big primary')
          : iconButton(icons.map, t('btn.back'), () => app.go(sec.kind, { card }), 'big primary')))));
  }
  next();
  return { el, destroy() { destroyed = true; } };
}
