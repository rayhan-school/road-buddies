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

test('secret pictures: rows add up, the answer is what the asked picture is worth', async () => {
  const { secretPictures } = await import('../src/games/puzzles/secretPictures.js');
  const rng = createRng(4);
  for (const lv of levels) for (let i = 0; i < 300; i++) {
    const tk = secretPictures.make(lv, rng);
    assert.equal(tk.rows.length, { easy: 1, medium: 2, hard: 3 }[lv]);
    // solve it the way a child would: first row is a double, then each row gives the next picture
    const val = new Map();
    for (const r of tk.rows) {
      const [x, y] = r.syms;
      if (x === y) val.set(x, r.total / 2);
      else { assert.ok(val.has(x)); val.set(y, r.total - val.get(x)); }
    }
    assert.equal(val.get(tk.ask), tk.answer);
    assert.ok(tk.answer >= 1 && Number.isInteger(tk.answer));
    assert.equal(tk.choices.filter((c) => c === tk.answer).length, 1);
    assert.ok(Math.max(...tk.rows.map((r) => r.total)) <= { easy: 8, medium: 10, hard: 18 }[lv]);
  }
});

test('shape code: answer is the sum of the shapes by the key', async () => {
  const { shapeCode } = await import('../src/games/puzzles/shapeCode.js');
  const rng = createRng(5);
  for (const lv of levels) for (let i = 0; i < 300; i++) {
    const tk = shapeCode.make(lv, rng);
    assert.equal(new Set(tk.key.map((k) => k.value)).size, tk.key.length);
    assert.equal(tk.sum.reduce((s, x) => s + x.value, 0), tk.answer);
    assert.ok(tk.sum.every((x) => tk.key.includes(x)));
    assert.ok(tk.choices.includes(tk.answer) && new Set(tk.choices).size === tk.choices.length);
  }
});

test('fill the frame: target fits the frame and is more than the start', async () => {
  const { fillFrame } = await import('../src/games/puzzles/fillFrame.js');
  const rng = createRng(6);
  for (const lv of levels) for (let i = 0; i < 300; i++) {
    const tk = fillFrame.make(lv, rng);
    assert.ok(tk.answer > tk.start && tk.answer <= tk.cells);
    assert.ok(tk.say.includes(String(tk.answer)));
  }
});
