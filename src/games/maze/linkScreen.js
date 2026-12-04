import { h, iconButton, wait } from '../../ui/dom.js';
import { icons } from '../../ui/icons.js';
import { t } from '../../data/i18n/index.js';
import { mazeKinds, getMazeKind, MAZES_PER_LEVEL } from '../../data/mazes.js';
import { makeLink } from './linkGen.js';
import { starsRow } from '../../ui/screens/map.js';
import { confetti } from '../../ui/confetti.js';
import { createRng } from '../../math/rng.js';
import { sound } from '../../audio/sound.js';
import { speech } from '../../audio/speech.js';

const SHAPE = {
  circle: '<circle cx="24" cy="24" r="15"/>',
  square: '<rect x="10" y="10" width="28" height="28" rx="4"/>',
  triangle: '<path d="M24 7 L41 39 H7Z"/>',
  diamond: '<path d="M24 5 L43 24 L24 43 L5 24Z"/>',
  star: '<path d="M24 5 L29 18 L43 18 L32 27 L36 41 L24 33 L12 41 L16 27 L5 18 L19 18Z"/>',
  heart: '<path d="M24 41 C8 29 5 21 8 14 C12 7 21 8 24 15 C27 8 36 7 40 14 C43 21 40 29 24 41Z"/>',
};
const shapeSvg = (e) => `<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="${e.color}" stroke="#2B2140" stroke-width="3" stroke-linejoin="round">${SHAPE[e.shape]}</g></svg>`;

/** Link the Shapes: drag a line from each shape to its twin. Lines may not cross. */
export function linkScreen(app, { kind = 'link', difficulty = 'easy', round = 0 }) {
  const profile = app.store.active();
  const k = getMazeKind(kind);
  const kIdx = mazeKinds.indexOf(k);
  const base = k.levels[difficulty] || k.levels.easy;
  const cfg = { size: base.size + (round >= 2 ? 1 : 0), pairs: base.pairs + (round >= 1 ? 1 : 0), minLen: base.minLen || 3 };
  const puzzle = makeLink(cfg, createRng());
  const N = puzzle.size;
  const lines = puzzle.ends.map(() => ({ cells: [], done: false }));
  let active = null, restarts = 0, finished = false;

  const grid = h('div.link-grid', { style: `--n:${N}` });
  const svg = h('div.link-lines', { html: `<svg viewBox="0 0 ${N} ${N}"></svg>` });
  const cells = [];
  const endAt = {};
  puzzle.ends.forEach((e) => { endAt[`${e.a}`] = e; endAt[`${e.b}`] = e; });
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const e = endAt[`${r},${c}`];
    const cell = h('div.link-cell', { 'data-r': String(r), 'data-c': String(c), html: e ? shapeSvg(e) : '' });
    cells.push(cell);
    grid.append(cell);
  }
  grid.append(svg);
  const board = h('div.link-board', {}, grid);
  const hintBtn = iconButton('💡', t('link.hint'), () => showHint(), 'link-hint');
  const el = h('div.screen.maze.link-screen', {},
    iconButton(icons.back, t('btn.back'), () => app.go('mazeKind', { kind }), 'corner-home'),
    h('div.maze-banner', {}, h('span.link-how', {}, ...puzzle.ends.map((e) => h('span.link-pair', { html: shapeSvg(e) + '<b>–</b>' + shapeSvg(e) })))),
    board, hintBtn);

  const key = (cell) => `${cell[0]},${cell[1]}`;
  const ownerOf = (cell) => lines.findIndex((l) => l.cells.some((x) => x[0] === cell[0] && x[1] === cell[1]));
  const endOf = (cell) => endAt[key(cell)] || null;

  function draw() {
    const s = svg.firstChild;
    s.innerHTML = lines.map((l, i) => l.cells.length > 1
      ? `<polyline points="${l.cells.map(([r, c]) => `${c + 0.5},${r + 0.5}`).join(' ')}" fill="none" stroke="${puzzle.ends[i].color}" stroke-width="0.32" stroke-linecap="round" stroke-linejoin="round" opacity="${l.done ? 1 : 0.75}"/>` : '').join('');
    cells.forEach((cell) => cell.classList.remove('lit'));
    lines.forEach((l, i) => l.done && l.cells.forEach(([r, c]) => { const ce = cells[r * N + c]; ce.classList.add('lit'); ce.style.setProperty('--lc', `${puzzle.ends[i].color}33`); }));
  }
  function cellFromPoint(x, y) {
    const t2 = document.elementFromPoint(x, y)?.closest?.('.link-cell');
    return t2 ? [Number(t2.dataset.r), Number(t2.dataset.c)] : null;
  }
  function start(cell) {
    const e = endOf(cell);
    const own = ownerOf(cell);
    if (e) {
      restarts++;
      lines[e.id] = { cells: [cell], done: false };
      active = e.id;
    } else if (own >= 0 && !lines[own].done) {
      const i = lines[own].cells.findIndex((x) => key(x) === key(cell));
      lines[own].cells = lines[own].cells.slice(0, i + 1);
      active = own;
    } else return;
    sound.play('pop');
    draw();
  }
  function move(cell) {
    if (active === null || !cell) return;
    const l = lines[active];
    const last = l.cells[l.cells.length - 1];
    if (key(cell) === key(last)) return;
    if (Math.abs(cell[0] - last[0]) + Math.abs(cell[1] - last[1]) !== 1) return;
    const prev = l.cells[l.cells.length - 2];
    if (prev && key(prev) === key(cell)) { l.cells.pop(); l.done = false; draw(); return; }   // going back
    if (l.done) return;
    const e = endOf(cell);
    const own = ownerOf(cell);
    if ((e && e.id !== active) || (own >= 0 && own !== active)) { sound.play('pop'); return; }   // another line or shape: blocked
    if (own === active) return;
    l.cells.push(cell);
    if (e && e.id === active) { l.done = true; active = null; sound.play('correct'); check(); }
    draw();
  }
  grid.addEventListener('pointerdown', (ev) => { ev.preventDefault(); sound.unlock(); grid.setPointerCapture?.(ev.pointerId); start(cellFromPoint(ev.clientX, ev.clientY) || [-1, -1]); });
  grid.addEventListener('pointermove', (ev) => { if (active !== null) move(cellFromPoint(ev.clientX, ev.clientY)); });
  const up = () => { active = null; };
  grid.addEventListener('pointerup', up); grid.addEventListener('pointercancel', up);

  async function showHint() {
    sound.play('tap');
    const i = lines.findIndex((l) => !l.done);
    if (i < 0) return;
    const path = puzzle.solution[i];
    const s = svg.firstChild;
    s.insertAdjacentHTML('beforeend', `<polyline class="link-ghost" points="${path.map(([r, c]) => `${c + 0.5},${r + 0.5}`).join(' ')}" fill="none" stroke="${puzzle.ends[i].color}" stroke-width="0.18" stroke-dasharray="0.25 0.2" stroke-linecap="round" opacity="0.6"/>`);
    restarts += 2;
    await wait(2200);
    s.querySelectorAll('.link-ghost').forEach((x) => x.remove());
  }
  async function check() {
    if (!lines.every((l) => l.done) || finished) return;
    finished = true;
    const stars = restarts <= cfg.pairs + 1 ? 3 : restarts <= cfg.pairs * 3 ? 2 : 1;
    const { firstTimeDone } = app.store.recordGameRound(profile.id, 'mazes', difficulty, kIdx, round, stars, MAZES_PER_LEVEL);
    const isNew = firstTimeDone && app.store.addSticker(profile.id, `maze:${k.id}-${difficulty}`);
    sound.play('fanfare');
    confetti(el, { reduced: app.reducedMotion() || app.store.settings.calm });
    speech.say(t('maze.done'));
    await wait(800);
    el.append(h('div.cbc-result', {}, h('div.cbc-result-card', {},
      h('h2', {}, t('link.done')), h('div.result-stars', {}, starsRow(stars)),
      isNew ? h('div.unlock-title', {}, t('maze.newTrophy')) : null,
      h('div.result-buttons', {},
        iconButton(icons.replay, t('btn.replay'), () => app.go('maze', { kind, difficulty, round }), 'big'),
        round + 1 < MAZES_PER_LEVEL
          ? iconButton(icons.next, t('btn.next'), () => app.go('maze', { kind, difficulty, round: round + 1 }), 'big primary')
          : iconButton(icons.map, t('btn.back'), () => app.go('mazeKind', { kind }), 'big primary')))));
  }
  draw();
  speech.say(t('link.say'));
  return { el, debug: { puzzle, lines } };
}
