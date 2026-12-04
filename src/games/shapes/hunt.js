import { h } from '../../ui/dom.js';
import { t } from '../../data/i18n/index.js';
import { shapeSvg, splashSvg, LEVEL_COLORS, LEVEL_SHAPES, CAN_TURN } from '../../ui/shapes.js';

// Shape Hunt: shapes are scattered on the board. "Tap all the triangles!" (or "all the red ones",
// or on Hard "all the red circles"). Found ones get a happy ring. A wrong tap: a wobble, try again.
const matches = (it, tg) => (!tg.shape || it.shape === tg.shape) && (!tg.color || it.color === tg.color);

export const shapeHunt = {
  id: 'hunt',
  tasks: 3,
  /** Pure: one board. Items are placed in a grid of cells (with a little wiggle) so none overlap. */
  make(level, rng) {
    const shapes = LEVEL_SHAPES[level], colors = LEVEL_COLORS[level];
    const [cols, rows, count, nTarget] = level === 'easy' ? [3, 2, 6, rng.int(2, 3)] : level === 'medium' ? [4, 2, 8, 3] : [5, 2, 10, rng.int(3, 4)];
    const kind = level === 'hard' ? rng.pick(['shape', 'color', 'both', 'both']) : rng.pick(['shape', 'shape', 'color']);
    const target = {
      shape: kind !== 'color' ? rng.pick(shapes) : null,
      color: kind !== 'shape' ? rng.pick(colors) : null,
    };
    const turn = (s) => (level === 'easy' || !CAN_TURN.has(s) ? 0 : rng.int(-1, 1) * (level === 'hard' ? 30 : 15));
    const items = [];
    for (let i = 0; i < nTarget; i++) {
      const s = target.shape || rng.pick(shapes), c = target.color || rng.pick(colors);
      items.push({ shape: s, color: c, rot: turn(s), size: level === 'easy' ? 1 : rng.pick([0.8, 1, 1]) });
    }
    while (items.length < count) {
      // "both" boards also show near misses: the right shape in the wrong colour and the other way round
      const s = rng.pick(shapes), c = rng.pick(colors);
      const it = { shape: s, color: c, rot: turn(s), size: level === 'easy' ? 1 : rng.pick([0.8, 1, 1]) };
      if (!matches(it, target)) items.push(it);
    }
    const cells = rng.shuffle(Array.from({ length: cols * rows }, (_, i) => i));
    const placed = rng.shuffle(items).map((it, i) => ({ ...it, cell: cells[i], dx: rng.int(-12, 12), dy: rng.int(-10, 10) }));
    const answer = placed.filter((it) => matches(it, target)).length;
    const say = t(`sc.hunt.say.${kind}`, { shapes: target.shape ? t(`sh.${target.shape}.many`) : '', color: target.color ? t(`col.${target.color}`) : '' });
    return { kind, target, items: placed, cols, rows, answer, say };
  },
  render(task, { onAnswer, onAllDone }) {
    let found = 0;
    const tg = task.target;
    const chip = h('div.hunt-target', { 'aria-hidden': 'true',
      html: tg.shape ? shapeSvg(tg.shape, tg.color || '#CED4DA') : splashSvg(tg.color) });   // grey = "any colour"
    const board = h('div.hunt-board', { style: `--cols:${task.cols};--rows:${task.rows}` });
    for (const it of task.items) {
      const b = h('button.hunt-item', { type: 'button',
        style: `grid-column:${(it.cell % task.cols) + 1};grid-row:${Math.floor(it.cell / task.cols) + 1};transform:translate(${it.dx}%,${it.dy}%) scale(${it.size})`,
        'aria-label': `${t(`col.${it.color}`)} ${t(`sh.${it.shape}`)}`, html: shapeSvg(it.shape, it.color, { rot: it.rot }) });
      b.addEventListener('click', () => {
        if (b.classList.contains('found')) return;
        if (!matches(it, tg)) { onAnswer(-1, b, { partial: true }); return; }
        b.classList.add('found');
        found++;
        onAnswer(1, b, { partial: true });
        if (found === task.answer) onAllDone();
      });
      board.append(b);
    }
    const el = h('div.sc-hunt', {}, h('div.hunt-head', {}, chip, h('span.hunt-say', {}, task.say)), board);
    return { el, reveal: () => {} };
  },
};
