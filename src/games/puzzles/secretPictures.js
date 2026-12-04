import { h } from '../../ui/dom.js';
import { t } from '../../data/i18n/index.js';
import { shapeSvg } from '../../ui/shapes.js';
import { nearChoices, numberTiles } from './tiles.js';

// Secret Pictures: each picture hides a number. Heart + heart = 4, so a heart is 2.
// Easy: one row (a double). Medium: then heart + star = 5, what is the star? Hard: a third row.
const PICS = [['heart', 'red'], ['star', 'yellow'], ['circle', 'blue'], ['triangle', 'green']];

export const secretPictures = {
  id: 'pics',
  tasks: 4,
  make(level, rng) {
    const [A, B, C] = rng.shuffle(PICS).map(([shape, color]) => ({ shape, color }));
    const max = level === 'easy' ? 4 : level === 'medium' ? 5 : 9;
    const a = rng.int(1, max);
    let b = rng.int(1, max); while (b === a) b = rng.int(1, max);
    let c = rng.int(1, max); while (c === b) c = rng.int(1, max);
    const rows = [{ syms: [A, A], total: 2 * a }];
    let ask = A, answer = a;
    if (level !== 'easy') { rows.push({ syms: [A, B], total: a + b }); ask = B; answer = b; }
    if (level === 'hard') { rows.push({ syms: [B, C], total: b + c }); ask = C; answer = c; }
    return { rows, ask, answer, choices: nearChoices(answer, rng, { max: 20 }), say: t('pz.pics.say', { name: t(`sh.${ask.shape}`) }) };
  },
  render(task, { onAnswer }) {
    const pic = (s) => h('span.sp-pic', { html: shapeSvg(s.shape, s.color) });
    const rows = h('div.sp-rows', { dir: 'ltr' }, ...task.rows.map((r) => h('div.sp-row', {},
      ...r.syms.flatMap((s, i) => (i ? [h('span.sp-op', {}, '+'), pic(s)] : [pic(s)])), h('span.sp-op', {}, '='), h('span.sp-num', {}, String(r.total)))));
    const slot = h('div.bond-slot.pz-drop.sp-slot', { 'aria-label': '?' }, '?');
    const askRow = h('div.sp-row.sp-ask', { dir: 'ltr' }, pic(task.ask), h('span.sp-op', {}, '='), slot);
    const el = h('div.pz-pics', {}, rows, askRow, numberTiles(task.choices, slot, onAnswer));
    return { el, reveal: () => { slot.textContent = String(task.answer); slot.classList.add('filled', 'good'); } };
  },
};
