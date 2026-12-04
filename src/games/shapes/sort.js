import { h } from '../../ui/dom.js';
import { t } from '../../data/i18n/index.js';
import { makeDraggable, inside } from '../../ui/drag.js';
import { speech } from '../../audio/speech.js';
import { shapeSvg, basketSvg, LEVEL_COLORS, LEVEL_SHAPES } from '../../ui/shapes.js';

// Color Sort: drag each thing into the basket of the same colour. Hard sorts by shape instead:
// the things have mixed colours, the baskets show a shape. Tapping a thing says its name.
export const colorSort = {
  id: 'sort',
  tasks: 2,
  make(level, rng) {
    const by = level === 'hard' ? 'shape' : 'color';
    const nBins = level === 'easy' ? 2 : 3;
    const nItems = level === 'easy' ? 4 : level === 'medium' ? 6 : 7;
    const pool = by === 'color' ? LEVEL_COLORS[level] : LEVEL_SHAPES[level];
    const bins = rng.shuffle(pool).slice(0, nBins);
    const binOf = Array.from({ length: nItems }, (_, i) => (i < nBins ? i : rng.int(0, nBins - 1)));   // every basket gets something
    const items = rng.shuffle(binOf).map((bin) => by === 'color'
      ? { bin, color: bins[bin], shape: rng.pick(LEVEL_SHAPES[level]) }
      : { bin, shape: bins[bin], color: rng.pick(LEVEL_COLORS[level]) });
    return { by, bins, items, answer: nItems, say: t(`sc.sort.say.${by}`) };
  },
  render(task, { onAnswer, onAllDone }) {
    let done = 0;
    const binEls = task.bins.map((b) => h('div.sort-bin', { 'aria-label': t(task.by === 'color' ? `col.${b}` : `sh.${b}`),
      html: task.by === 'color' ? basketSvg({ color: b }) : basketSvg({ shape: b }) }, h('div.sort-in')));
    const pile = h('div.sort-pile');
    for (const it of task.items) {
      const name = `${t(`col.${it.color}`)} ${t(`sh.${it.shape}`)}`;
      const b = h('button.sort-item', { type: 'button', 'aria-label': name, html: shapeSvg(it.shape, it.color) });
      makeDraggable(b, {
        onTap: () => speech.say(name),
        onDrop: (x, y) => {
          const hit = binEls.findIndex((bin) => inside(bin, x, y, 16));
          if (hit < 0) return false;
          if (hit !== it.bin) { onAnswer(-1, binEls[hit], { partial: true }); return false; }
          b.remove();
          binEls[hit].querySelector('.sort-in').insertAdjacentHTML('beforeend', `<span class="sort-done">${shapeSvg(it.shape, it.color)}</span>`);
          done++;
          onAnswer(1, binEls[hit], { partial: true });
          if (done === task.items.length) onAllDone();
          return true;
        },
      });
      pile.append(b);
    }
    const el = h('div.sc-sort', {}, pile, h('div.sort-bins', {}, ...binEls));
    return { el, reveal: () => {} };
  },
};
