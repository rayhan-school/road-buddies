import { h, iconButton, wait } from '../../ui/dom.js';
import { icons } from '../../ui/icons.js';
import { t } from '../../data/i18n/index.js';
import { mazeKinds, getMazeKind, mazeConfig, MAZES_PER_LEVEL } from '../../data/mazes.js';
import { makeRunMaze, makeRunQuestion, route, wallKey } from './runGen.js';
import { dotsSvg } from '../../ui/dotsSvg.js';
import { starsRow } from '../../ui/screens/map.js';
import { confetti } from '../../ui/confetti.js';
import { createRng } from '../../math/rng.js';
import { sound } from '../../audio/sound.js';
import { speech } from '../../audio/speech.js';

// Maze Run: solve the sum (Easy: count the dots), then drive the car with your finger through the maze
// to the exit with the answer. The car follows the finger along the paths; walls stop it.
// A wrong exit: the door wobbles and the car waits there; drive on to another exit.
const S = 100;   // one cell in SVG units
const CAR = `<g class="run-car"><rect x="-30" y="-18" width="60" height="30" rx="12" fill="#F25C54" stroke="#2B2140" stroke-width="5"/>
  <rect x="-14" y="-30" width="30" height="18" rx="7" fill="#DFF3FF" stroke="#2B2140" stroke-width="5"/>
  <circle cx="-16" cy="14" r="9" fill="#2B2140"/><circle cx="16" cy="14" r="9" fill="#2B2140"/></g>`;

export function runScreen(app, { kind = 'run', difficulty = 'easy', round = 0 }) {
  const profile = app.store.active();
  const k = getMazeKind(kind);
  const kIdx = mazeKinds.indexOf(k);
  const cfg = mazeConfig(k, difficulty, round);
  const rng = createRng();
  const maze = makeRunMaze(cfg, rng);
  const q = makeRunQuestion(difficulty, cfg.exits, rng);
  const { rows, cols } = maze;
  const W = cols * S + 120, H = rows * S;
  let car = maze.start, trail = [maze.start], mistakes = 0, dragging = false, finished = false;

  // walls
  const seg = [];
  const wall = (x1, y1, x2, y2) => seg.push(`M${x1} ${y1} L${x2} ${y2}`);
  for (let c = 0; c < cols; c++) wall(c * S, 0, (c + 1) * S, 0);
  for (let r = 0; r < rows; r++) wall(0, r * S, 0, (r + 1) * S);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const right = c === cols - 1 ? !maze.exitRows.includes(r) : !maze.open.has(wallKey([r, c], [r, c + 1]));
    if (right) wall((c + 1) * S, r * S, (c + 1) * S, (r + 1) * S);
    if (r === rows - 1 || !maze.open.has(wallKey([r, c], [r + 1, c]))) wall(c * S, (r + 1) * S, (c + 1) * S, (r + 1) * S);
  }
  const doors = maze.exitRows.map((r, i) => `<g class="run-door" data-i="${i}" transform="translate(${cols * S + 14} ${r * S + 8})"><g class="run-door-in">
      <rect width="96" height="84" rx="18" fill="#FFE066" stroke="#2B2140" stroke-width="5"/>
      <text x="48" y="59" text-anchor="middle" font-size="46" font-weight="900" fill="#2B2140" font-family="Trebuchet MS,sans-serif">${q.values[i]}</text></g></g>`).join('');
  const svgEl = h('div.run-board', { html: `<svg viewBox="-8 -8 ${W + 16} ${H + 16}" style="--ar:${(W + 16) / (H + 16)}">
    <rect x="0" y="0" width="${cols * S}" height="${H}" fill="#FFFDF5"/>
    <rect x="${maze.start[1] * S + 8}" y="${maze.start[0] * S + 8}" width="${S - 16}" height="${S - 16}" rx="14" fill="#D3F9D8"/>
    <polyline class="run-trail" fill="none" stroke="#74C0FC" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>
    <path d="${seg.join(' ')}" stroke="#2B2140" stroke-width="9" stroke-linecap="round"/>
    ${doors}<g class="run-car-at">${CAR}</g></svg>` });
  const svg = svgEl.firstChild;
  const banner = h('div.maze-banner', {}, q.dots
    ? h('span.banner-dots.big', { html: dotsSvg([q.dots]) })
    : h('span.eq', { dir: 'ltr' }, `${q.a} ${q.op} ${q.b}`));
  const el = h('div.screen.maze.run-screen', {},
    iconButton(icons.back, t('btn.back'), () => app.go('mazeKind', { kind }), 'corner-home'),
    banner, svgEl);

  const center = ([r, c]) => [c * S + S / 2, r * S + S / 2];
  function draw() {
    const [x, y] = center(car);
    svg.querySelector('.run-car-at').setAttribute('transform', `translate(${x} ${y})`);
    svg.querySelector('.run-trail').setAttribute('points', trail.map((p) => center(p).join(',')).join(' '));
  }
  function step(n) {
    const prev = trail[trail.length - 2];
    if (prev && prev[0] === n[0] && prev[1] === n[1]) trail.pop(); else trail.push(n);
    car = n;
  }
  function driveTo(target, far = 3) {
    if (finished) return;
    const path = route(maze, car, target);
    if (!path || path.length < 2 || path.length - 1 > far) return;
    path.slice(1).forEach(step);
    draw();
  }
  async function atExit(i) {
    if (finished) return;
    const door = svg.querySelector(`.run-door[data-i="${i}"] .run-door-in`);
    if (q.values[i] !== q.answer) {
      mistakes++;
      sound.play('oops');
      door.classList.remove('wobble'); void door.getBoundingClientRect(); door.classList.add('wobble');
      speech.say(t('pz.tryAgain'));
      dragging = false;
      return;
    }
    finished = true;
    sound.play('correct');
    const [, y] = center(car);
    svg.querySelector('.run-car-at').setAttribute('transform', `translate(${cols * S + 62} ${y})`);
    door.querySelector('rect').setAttribute('fill', '#8CE99A');
    await wait(700);
    finish();
  }
  function pointAt(ev) {
    const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
    const m = svg.getScreenCTM(); if (!m) return null;
    const { x, y } = p.matrixTransform(m.inverse());
    return { r: Math.floor(y / S), c: Math.floor(x / S), x, y };
  }
  function follow(ev) {
    const pt = pointAt(ev);
    if (!pt || pt.r < 0 || pt.r >= rows) return;
    if (pt.c >= cols) {   // finger is on the exits: drive out if the car is next to that exit
      const i = maze.exitRows.indexOf(pt.r);
      if (i < 0) return;
      driveTo([pt.r, cols - 1], 1);
      if (car[0] === pt.r && car[1] === cols - 1) atExit(i);
      return;
    }
    if (pt.c >= 0) driveTo([pt.r, pt.c]);
  }
  svg.addEventListener('pointerdown', (ev) => { ev.preventDefault(); sound.unlock(); svg.setPointerCapture?.(ev.pointerId); dragging = true; follow(ev); });
  svg.addEventListener('pointermove', (ev) => { if (dragging) follow(ev); });
  const up = () => { dragging = false; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  const onKey = (e) => {
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!d || finished) return;
    e.preventDefault();
    const n = [car[0] + d[0], car[1] + d[1]];
    if (n[1] === cols && maze.exitRows.includes(car[0])) { atExit(maze.exitRows.indexOf(car[0])); return; }
    driveTo(n, 1);
  };
  window.addEventListener('keydown', onKey);

  async function finish() {
    const stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
    const { firstTimeDone } = app.store.recordGameRound(profile.id, 'mazes', difficulty, kIdx, round, stars, MAZES_PER_LEVEL);
    const isNew = firstTimeDone && app.store.addSticker(profile.id, `maze:${k.id}-${difficulty}`);
    sound.play('fanfare');
    confetti(el, { reduced: app.reducedMotion() || app.store.settings.calm });
    speech.say(t('maze.done'));
    await wait(600);
    el.append(h('div.cbc-result', {}, h('div.cbc-result-card', {},
      h('h2', {}, t('maze.done')), h('div.result-stars', {}, starsRow(stars)),
      isNew ? h('div.unlock-title', {}, t('maze.newTrophy')) : null,
      h('div.result-buttons', {},
        iconButton(icons.replay, t('btn.replay'), () => app.go('maze', { kind, difficulty, round }), 'big'),
        round + 1 < MAZES_PER_LEVEL
          ? iconButton(icons.next, t('btn.next'), () => app.go('maze', { kind, difficulty, round: round + 1 }), 'big primary')
          : iconButton(icons.map, t('btn.back'), () => app.go('mazeKind', { kind }), 'big primary')))));
  }
  draw();
  speech.say(q.dots ? t('run.sayDots') : t('run.say', { q: `${q.a} ${q.op === '+' ? t('speak.plus') : t('speak.minus')} ${q.b}` }));
  return { el, debug: { maze, q, get car() { return car; } }, destroy() { window.removeEventListener('keydown', onKey); } };
}
