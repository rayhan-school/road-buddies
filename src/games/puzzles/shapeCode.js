import { h } from '../../ui/dom.js';
import { t } from '../../data/i18n/index.js';
import { shapeSvg } from '../../ui/shapes.js';
import { nearChoices, numberTiles } from './tiles.js';

// Shape Code: a key says what each shape is worth (circle = 1, square = 2...). Add up the shapes.
// Easy: 2 shapes in the key, add 2. Medium: 3 in the key. Hard: 4 in the key, add 3 shapes.
const KEY = [['circle', 'blue'], ['square', 'red'], ['triangle', 'green'], ['star', 'yellow']];

export const shapeCode = {
  id: 'code',
  tasks: 4,
  make(level, rng) {
    const [k, max, n] = level === 'easy' ? [2, 3, 2] : level === 'medium' ? [3, 5, 2] : [4, 6, 3];
    const vals = rng.shuffle(Array.from({ length: max }, (_, i) => i + 1)).slice(0, k);
    const key = rng.shuffle(KEY).slice(0, k).map(([shape, color], i) => ({ shape, color, value: vals[i] }));
    const sum = Array.from({ length: n }, () => rng.pick(key));
    const answer = sum.reduce((s, x) => s + x.value, 0);
    return { key, sum, answer, choices: nearChoices(answer, rng), say: t('pz.code.say') };
  },
  render(task, { onAnswer }) {
    const pic = (s) => h('span.sp-pic', { html: shapeSvg(s.shape, s.color) });
    const key = h('div.code-key', {}, ...task.key.map((s) => h('div.code-key-cell', {}, pic(s), h('b', {}, String(s.value)))));
    const slot = h('div.bond-slot.pz-drop.sp-slot', { 'aria-label': '?' }, '?');
    const row = h('div.sp-row.sp-ask', { dir: 'ltr' }, ...task.sum.flatMap((s, i) => (i ? [h('span.sp-op', {}, '+'), pic(s)] : [pic(s)])), h('span.sp-op', {}, '='), slot);
    const el = h('div.pz-pics', {}, key, row, numberTiles(task.choices, slot, onAnswer));
    return { el, reveal: () => { slot.textContent = String(task.answer); slot.classList.add('filled', 'good'); } };
  },
};
