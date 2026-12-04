import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shapeHunt } from '../src/games/shapes/hunt.js';
import { colorSort } from '../src/games/shapes/sort.js';
import { shadowMatch } from '../src/games/shapes/shadow.js';
import { patterns, key } from '../src/games/shapes/pattern.js';
import { shapeCards } from '../src/data/shapes.js';
import { LEVEL_COLORS, LEVEL_SHAPES, SHAPE_IDS, COLORS, shapeSvg } from '../src/ui/shapes.js';
import { createRng } from '../src/math/rng.js';
import en from '../src/data/i18n/en.js';

const levels = ['easy', 'medium', 'hard'];
const N = 300;

test('cards have picture and parent text; every shape and colour has a name', () => {
  for (const c of shapeCards) { assert.ok(c.art.startsWith('<svg')); for (const k of [c.nameKey, c.aboutKey, c.skillKey]) assert.ok(en[k], k); }
  for (const s of SHAPE_IDS) { assert.ok(en[`sh.${s}`]); assert.ok(en[`sh.${s}.many`]); assert.ok(shapeSvg(s).includes('<')); }
  for (const c of Object.keys(COLORS)) assert.ok(en[`col.${c}`]);
  for (const lv of levels) { assert.ok(LEVEL_SHAPES[lv].every((s) => SHAPE_IDS.includes(s))); assert.ok(LEVEL_COLORS[lv].every((c) => COLORS[c])); }
});

test('shape hunt: answer counts the matching items; items never share a cell', () => {
  const rng = createRng(7);
  for (const lv of levels) for (let i = 0; i < N; i++) {
    const tk = shapeHunt.make(lv, rng);
    const m = tk.items.filter((it) => (!tk.target.shape || it.shape === tk.target.shape) && (!tk.target.color || it.color === tk.target.color));
    assert.equal(m.length, tk.answer);
    assert.ok(tk.answer >= 2 && tk.answer < tk.items.length);
    assert.equal(new Set(tk.items.map((it) => it.cell)).size, tk.items.length);
    assert.ok(tk.items.every((it) => it.cell < tk.cols * tk.rows));
    assert.ok(tk.items.every((it) => LEVEL_SHAPES[lv].includes(it.shape) && LEVEL_COLORS[lv].includes(it.color)));
    if (lv !== 'hard') assert.notEqual(tk.kind, 'both');
    assert.ok(!tk.say.includes('{'));
  }
});

test('color sort: every item has its basket, every basket is used', () => {
  const rng = createRng(8);
  for (const lv of levels) for (let i = 0; i < N; i++) {
    const tk = colorSort.make(lv, rng);
    assert.equal(tk.by, lv === 'hard' ? 'shape' : 'color');
    assert.equal(new Set(tk.bins).size, tk.bins.length);
    for (const it of tk.items) assert.equal(it[tk.by], tk.bins[it.bin]);
    for (let b = 0; b < tk.bins.length; b++) assert.ok(tk.items.some((it) => it.bin === b));
  }
});

test('shadow match: each piece has exactly one shadow', () => {
  const rng = createRng(9);
  for (const lv of levels) for (let i = 0; i < N; i++) {
    const tk = shadowMatch.make(lv, rng);
    assert.equal(new Set(tk.pieces.map((p) => p.shape)).size, tk.pieces.length);
    assert.deepEqual(tk.pieces.map((p) => p.shape).sort(), tk.shadows.map((s) => s.shape).sort());
    if (lv === 'easy') assert.ok(tk.shadows.every((s) => s.rot === 0));
  }
});

test('patterns: the answer continues the rule; choices are different and include it', () => {
  const rng = createRng(10);
  for (const lv of levels) for (let i = 0; i < N; i++) {
    const tk = patterns.make(lv, rng);
    const len = tk.rule.length;
    tk.seq.forEach((u, j) => { if (j >= len) assert.equal(key(u), key(tk.seq[j - len])); });
    assert.equal(tk.answer, key(tk.seq[tk.seq.length - len]));
    const keys = tk.choices.map(key);
    assert.equal(new Set(keys).size, keys.length);
    assert.equal(keys.filter((k) => k === tk.answer).length, 1);
    assert.ok(keys.length >= (lv === 'easy' ? 2 : 3));
    // pieces in the row that differ must look different
    const letters = [...new Set(tk.rule)];
    const unitKeys = new Set(tk.seq.slice(0, len).map(key));
    assert.equal(unitKeys.size, letters.length);
  }
});
