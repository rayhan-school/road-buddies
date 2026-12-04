import { h } from '../../ui/dom.js';
import { makeDraggable, inside } from '../../ui/drag.js';
import { t } from '../../data/i18n/index.js';

// Number Bonds: a whole on top, one part given, drag the missing part into the empty circle.
// A ten frame (or two) shows the whole: the given part as full dots, the missing part as empty dots.
export const numberBonds = {
  id: 'bonds',
  tasks: 5,
  /** Pure: one task. Easy: wholes 3-5; Medium: 10; Hard: 11-20 (and sometimes 20). */
  make(level, rng) {
    const whole = level === 'easy' ? rng.int(3, 5) : level === 'medium' ? 10 : rng.pick([rng.int(11, 19), 20]);
    const part = rng.int(level === 'hard' ? 2 : 1, whole - 1);
    const answer = whole - part;
    const choices = new Set([answer]);
    for (const d of rng.shuffle([1, -1, 2, -2])) { const v = answer + d; if (choices.size < 3 && v >= 0 && v <= whole) choices.add(v); }
    return { whole, part, answer, choices: rng.shuffle([...choices]), say: t('pz.bonds.say', { whole, part }) };
  },
  render(task, { onAnswer }) {
    const slot = h('div.bond-slot.pz-drop', { 'aria-label': '?' }, '?');
    const frames = Math.ceil(task.whole / 10);
    const frameEl = h('div.pz-frames');
    for (let f = 0; f < frames; f++) {
      const fr = h('div.tf-frame.pz-frame');
      for (let i = 0; i < 10; i++) {
        const n = f * 10 + i;
        fr.append(h('div.tf-cell', {}, n < task.part ? h('div.tf-counter') : n < task.whole ? h('div.tf-counter.k-ghost') : null));
      }
      frameEl.append(fr);
    }
    const tiles = h('div.pz-tiles');
    for (const v of task.choices) {
      const tile = h('button.pz-tile', { type: 'button', 'aria-label': String(v) }, String(v));
      makeDraggable(tile, {
        onTap: () => onAnswer(v, tile),
        onDrop: (x, y) => (inside(slot, x, y, 30) ? (onAnswer(v, tile), true) : false),
      });
      tiles.append(tile);
    }
    const el = h('div.pz-bonds', {},
      h('div.bond', {}, h('div.bond-top', {}, String(task.whole)),
        h('div.bond-lines', { html: '<svg viewBox="0 0 200 40"><path d="M100 0 L40 40 M100 0 L160 40" stroke="#2B2140" stroke-width="4"/></svg>' }),
        h('div.bond-row', {}, h('div.bond-slot.filled', {}, String(task.part)), slot)),
      frameEl, tiles);
    return { el, reveal: () => { slot.textContent = String(task.answer); slot.classList.add('filled', 'good'); } };
  },
};
