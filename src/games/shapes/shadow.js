import { h } from '../../ui/dom.js';
import { t } from '../../data/i18n/index.js';
import { makeDraggable, inside } from '../../ui/drag.js';
import { speech } from '../../audio/speech.js';
import { shapeSvg, LEVEL_COLORS, LEVEL_SHAPES, CAN_TURN } from '../../ui/shapes.js';

// Shadow Match: dark shadows at the top, coloured shapes at the bottom. Drag each shape onto its shadow.
// Hard mixes look-alikes (square and rectangle, circle and oval) and turns some shadows a little.
const LOOK_ALIKES = [['square', 'rectangle'], ['circle', 'oval'], ['diamond', 'square'], ['hexagon', 'circle'], ['triangle', 'diamond']];

export const shadowMatch = {
  id: 'shadow',
  tasks: 3,
  make(level, rng) {
    const n = level === 'easy' ? 2 : level === 'medium' ? 3 : 4;
    let shapes = rng.shuffle(LEVEL_SHAPES[level]).slice(0, n);
    if (level === 'hard') {
      const pair = rng.pick(LOOK_ALIKES);
      shapes = [...pair, ...rng.shuffle(LEVEL_SHAPES.hard.filter((s) => !pair.includes(s))).slice(0, n - 2)];
    }
    const colors = rng.shuffle(LEVEL_COLORS[level]);
    const pieces = rng.shuffle(shapes.map((shape, i) => ({ shape, color: colors[i % colors.length] })));
    const shadows = rng.shuffle(shapes).map((shape) => ({ shape, rot: level === 'hard' && CAN_TURN.has(shape) ? rng.pick([0, 20, -20]) : 0 }));
    return { pieces, shadows, answer: n, say: t('sc.shadow.say') };
  },
  render(task, { onAnswer, onAllDone }) {
    let done = 0;
    const shadowEls = task.shadows.map((s) => h('div.shadow-slot', { 'aria-label': t(`sh.${s.shape}`), html: shapeSvg(s.shape, 'shadow', { rot: s.rot }) }));
    const row = h('div.shadow-pieces');
    for (const p of task.pieces) {
      const name = `${t(`col.${p.color}`)} ${t(`sh.${p.shape}`)}`;
      const b = h('button.shadow-piece', { type: 'button', 'aria-label': name, html: shapeSvg(p.shape, p.color) });
      makeDraggable(b, {
        onTap: () => speech.say(name),
        onDrop: (x, y) => {
          const hit = shadowEls.findIndex((s) => inside(s, x, y, 10) && !s.classList.contains('filled'));
          if (hit < 0) return false;
          const sh = task.shadows[hit];
          if (sh.shape !== p.shape) { onAnswer(-1, shadowEls[hit], { partial: true }); return false; }
          shadowEls[hit].classList.add('filled');
          shadowEls[hit].innerHTML = shapeSvg(p.shape, p.color, { rot: sh.rot });
          b.classList.add('used'); b.disabled = true;
          done++;
          onAnswer(1, shadowEls[hit], { partial: true });
          if (done === task.pieces.length) onAllDone();
          return true;
        },
      });
      row.append(b);
    }
    const el = h('div.sc-shadow', {}, h('div.shadow-row', {}, ...shadowEls), row);
    return { el, reveal: () => {} };
  },
};
