import { test } from 'node:test';
import assert from 'node:assert/strict';
import { numberBonds } from '../src/games/puzzles/numberBonds.js';
import { robotAdds } from '../src/games/puzzles/robotAdds.js';
import { colorCode } from '../src/games/puzzles/colorCode.js';
import { puzzleCards } from '../src/data/puzzles.js';
import { createRng } from '../src/math/rng.js';
import en from '../src/data/i18n/en.js';

const levels = ['easy', 'medium', 'hard'];

test('puzzle cards have picture and parent text', () => {
  for (const c of puzzleCards) { assert.ok(c.art.startsWith('<svg')); for (const k of [c.nameKey, c.aboutKey, c.skillKey]) assert.ok(en[k], k); }
});

test('number bonds: parts make the whole; choices include the answer once; ranges per level', () => {
  const rng = createRng(1);
  for (const lv of levels) for (let i = 0; i < 300; i++) {
    const tk = numberBonds.make(lv, rng);
    assert.equal(tk.part + tk.answer, tk.whole);
    assert.ok(tk.part >= 1 && tk.answer >= 1);
    assert.equal(tk.choices.filter((c) => c === tk.answer).length, 1);
    assert.equal(new Set(tk.choices).size, tk.choices.length);
    if (lv === 'easy') assert.ok(tk.whole <= 5);
    if (lv === 'medium') assert.equal(tk.whole, 10);
    if (lv === 'hard') assert.ok(tk.whole >= 11 && tk.whole <= 20);
  }
});

test('robot adds: 3 different branches, answers in range', () => {
  const rng = createRng(2);
  for (const lv of levels) for (let i = 0; i < 300; i++) {
    const tk = robotAdds.make(lv, rng);
    assert.equal(tk.bs.length, 3);
    assert.equal(new Set(tk.bs).size, 3);
    tk.bs.forEach((b, k) => assert.equal(tk.answers[k], tk.n + b));
    const max = { easy: 5, medium: 10, hard: 20 }[lv];
    for (const a of tk.answers) assert.ok(a <= max, `${lv}: ${tk.n} + ${tk.bs}`);
  }
});

test('color code: codes use the key, no repeats, longer on harder levels', () => {
  const rng = createRng(3);
  for (const lv of levels) for (let i = 0; i < 200; i++) {
    const tk = colorCode.make(lv, rng);
    assert.equal(new Set(tk.code).size, tk.code.length);
    for (const v of tk.code) assert.ok(v >= 1 && v <= tk.k);
    assert.equal(tk.order.length, tk.k);
  }
  assert.ok(colorCode.make('hard', rng).code.length > colorCode.make('easy', rng).code.length);
});
