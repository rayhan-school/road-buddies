import { h } from '../../ui/dom.js';
import { t } from '../../data/i18n/index.js';
import { makeDraggable, inside } from '../../ui/drag.js';
import { speech } from '../../audio/speech.js';
import { shapeSvg, LEVEL_COLORS, LEVEL_SHAPES } from '../../ui/shapes.js';

// Patterns: a row that repeats (red, blue, red, blue, ?). Drag (or tap) what comes next.
// Easy: AB colours. Medium: AB, AAB, ABB or ABC, in colour or in shape. Hard: also AABB, and the pieces
// change in both shape and colour. The narrator reads the row out loud, so the words get practised too.
const RULES = { easy: ['AB'], medium: ['AB', 'AAB', 'ABB', 'ABC'], hard: ['AAB', 'ABB', 'ABC', 'AABB', 'ABCD'] };
export const key = (u) => `${u.color}-${u.shape}`;
const name = (u, by) => (by === 'shape' ? t(`sh.${u.shape}`) : by === 'color' ? t(`col.${u.color}`) : `${t(`col.${u.color}`)} ${t(`sh.${u.shape}`)}`);

export const patterns = {
  id: 'pattern',
  tasks: 5,
  make(level, rng) {
    const rule = rng.pick(RULES[level]);
    const letters = [...new Set(rule)];
    const by = level === 'easy' ? 'color' : level === 'medium' ? rng.pick(['color', 'color', 'shape']) : 'both';
    const colors = rng.shuffle(LEVEL_COLORS[level]), shapes = rng.shuffle(LEVEL_SHAPES[level]);
    const oneShape = rng.pick(LEVEL_SHAPES[level]), oneColor = rng.pick(LEVEL_COLORS[level]);
    const units = Object.fromEntries(letters.map((l, i) => [l, {
      color: by === 'shape' ? oneColor : colors[i],
      shape: by === 'color' ? oneShape : shapes[i],
    }]));
    const shown = Math.max(rule.length * 2, level === 'easy' ? 5 : 6);
    const seq = Array.from({ length: shown }, (_, i) => units[rule[i % rule.length]]);
    const answer = units[rule[shown % rule.length]];
    // choices: the answer, the other pieces of the pattern, and (if needed) one new piece
    const choices = new Map([[key(answer), answer]]);
    for (const l of rng.shuffle(letters)) choices.set(key(units[l]), units[l]);
    const want = level === 'easy' ? 2 : 3;
    while (choices.size < want) {
      const u = { color: by === 'shape' ? oneColor : rng.pick(LEVEL_COLORS[level]), shape: by === 'color' ? oneShape : rng.pick(LEVEL_SHAPES[level]) };
      choices.set(key(u), u);
    }
    const list = rng.shuffle([...choices.values()].slice(0, Math.max(want, letters.length)));
    const said = seq.slice(0, rule.length * 2).map((u) => name(u, by)).join(', ');
    return { rule, by, seq, answer: key(answer), answerUnit: answer, choices: list, say: t('sc.pattern.say', { row: said }) };
  },
  render(task, { onAnswer }) {
    const slot = h('div.pat-cell.pat-slot.pz-drop', { 'aria-label': '?' }, '?');
    const row = h('div.pat-row', { dir: 'ltr' }, ...task.seq.map((u) => h('div.pat-cell', { html: shapeSvg(u.shape, u.color) })), slot);
    const tiles = h('div.pz-tiles.pat-choices');
    for (const u of task.choices) {
      const b = h('button.pat-choice', { type: 'button', 'aria-label': name(u, task.by), html: shapeSvg(u.shape, u.color) });
      makeDraggable(b, {
        onTap: () => { speech.say(name(u, task.by)); onAnswer(key(u), b); },
        onDrop: (x, y) => (inside(slot, x, y, 30) ? (onAnswer(key(u), b), true) : false),
      });
      tiles.append(b);
    }
    const el = h('div.sc-pattern', {}, row, tiles);
    return { el, reveal: () => { slot.innerHTML = shapeSvg(task.answerUnit.shape, task.answerUnit.color); slot.classList.add('good'); } };
  },
};
