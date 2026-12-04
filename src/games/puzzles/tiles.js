import { h } from '../../ui/dom.js';
import { makeDraggable, inside } from '../../ui/drag.js';

/** Three-ish answer choices near the answer: all different, never below 0. Pure. */
export function nearChoices(answer, rng, { count = 3, max = 20 } = {}) {
  const set = new Set([answer]);
  for (const d of rng.shuffle([1, -1, 2, -2, 3])) { const v = answer + d; if (set.size < count && v >= 0 && v <= max) set.add(v); }
  return rng.shuffle([...set]);
}

/** Number tiles that can be dragged onto `slot` (or tapped). */
export function numberTiles(choices, slot, onAnswer) {
  const tiles = h('div.pz-tiles');
  for (const v of choices) {
    const tile = h('button.pz-tile', { type: 'button', 'aria-label': String(v) }, String(v));
    makeDraggable(tile, {
      onTap: () => onAnswer(v, tile),
      onDrop: (x, y) => (inside(slot, x, y, 30) ? (onAnswer(v, tile), true) : false),
    });
    tiles.append(tile);
  }
  return tiles;
}
