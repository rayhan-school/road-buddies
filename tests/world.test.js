import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../src/engine/world.js';
import { splitDots, dotSign, pickDotTarget, DOT_RANGE, isCombo, subClusters } from '../src/engine/dots.js';
import { createRng } from '../src/math/rng.js';
import { pack1 } from '../src/data/packs/pack1.js';

function run(world, choose, maxSteps = 40000) {
  let done = null;
  const answers = [];
  const w = createWorld({
    pack: pack1, world, rng: createRng(3),
    hooks: {
      onHold() { choose(w); },
      onAnswer(q, r) { answers.push(r); },
      onExplain: () => Promise.resolve(),
      onDone(r) { done = r; },
    },
  });
  return (async () => {
    for (let i = 0; i < maxSteps && !done; i++) {
      w.update(1 / 30);
      if (i % 50 === 0) await Promise.resolve();
    }
    return { done, answers };
  })();
}

test('always choosing the right gate finishes the world with 3 stars', async () => {
  const { done, answers } = await run(pack1.worlds[1], (w) => {
    const g = w.state.gate;
    w.chooseLane(g.values.indexOf(g.q.answer) - 1);
  });
  assert.ok(done, 'world finished');
  assert.equal(done.stars, 3);
  assert.equal(answers.length, 10);
});

test('wrong answers never end the game: the question returns once, then moves on', async () => {
  const { done, answers } = await run(pack1.worlds[2], (w) => {
    const g = w.state.gate;
    w.chooseLane(g.values.findIndex((v) => v !== g.q.answer) - 1);
  });
  assert.ok(done, 'world still finishes');
  assert.equal(done.stars, 1, 'finishing always earns a star');
  assert.equal(answers.length, 20, '10 questions, each retried once');
  assert.ok(answers.filter((a) => a.retry).length === 10);
});

test('the road waits at the gates with no input (no timers)', () => {
  let held = false;
  const w = createWorld({ pack: pack1, world: pack1.worlds[0], rng: createRng(1), hooks: { onHold() { held = true; } } });
  for (let i = 0; i < 30 * 120; i++) w.update(1 / 30); // two minutes
  assert.ok(held);
  assert.equal(w.state.phase, 'hold');
  assert.equal(w.state.gatesDone, 0);
});

import { placementWorld, placementPack } from '../src/data/placement.js';
test('placement runs 6 gates with no explanation or retries', async () => {
  let done = null, explained = 0;
  const w = createWorld({ pack: placementPack, world: placementWorld, rng: createRng(2), hooks: {
    onHold() { const g = w.state.gate; w.chooseLane(g.values.findIndex((v) => v !== g.q.answer) - 1); },
    onExplain() { explained++; }, onDone(r) { done = r; } } });
  for (let i = 0; i < 30000 && !done; i++) w.update(1 / 30);
  assert.ok(done);
  assert.equal(explained, 0);
  assert.equal(done.log.length, 6);
  assert.ok(done.log.every((x) => !x.correct && x.tag));
});

test('dot groups: two small groups of at most 5 that add up (e.g. 5 = 2 + 3)', () => {
  const rng = createRng(1);
  for (let n = 1; n <= 10; n++) for (let i = 0; i < 50; i++) {
    const [a, b] = splitDots(n, rng);
    assert.equal(a + b, n);
    assert.ok(a <= 5 && b <= 5 && a >= 0 && b >= 0);
    if (n >= 2) assert.ok(a >= 1 && b >= 1, `${n} = ${a} + ${b} uses two groups`);
  }
});

test('"pop the dots" signs appear along the road and many show the target', () => {
  const w = createWorld({ pack: pack1, world: pack1.worlds[0], rng: createRng(9) });
  assert.ok(!w.state.scenery.some((s) => s.kind === 'sign'), 'no signs until a target is set');
  w.setPopTarget(4);
  for (let i = 0; i < 30 * 60; i++) w.update(1 / 30);
  const signs = w.state.scenery.filter((s) => s.kind === 'sign');
  assert.ok(signs.length >= 2, `${signs.length} signs`);
  for (const s of signs) { assert.ok(s.value >= 1 && s.value <= 10); assert.equal(s.groups[0] + s.groups[1], s.value); assert.ok(Math.abs(s.value - 4) <= 2, 'near the target'); }
  assert.ok(signs.some((s) => s.value === 4), 'some show the target');
  assert.ok(w.state.scenery.some((s) => s.kind === 'friend'), 'animal friends along the road');
});

test('dot signs stay in each level\'s range', () => {
  const rng = createRng(2);
  assert.deepEqual(splitDots(12, rng), [5, 5, 2]);
  for (const level of ['easy', 'medium', 'hard']) {
    const { min, max } = DOT_RANGE[level];
    for (let i = 0; i < 300; i++) {
      const tgt = pickDotTarget(level, rng);
      assert.ok(tgt >= min && tgt <= max);
      const sg = dotSign(tgt, rng, level);
      assert.equal(sg.groups.reduce((a, b) => a + b, 0), sg.value);
      assert.ok(sg.groups.every((g) => g >= 0 && g <= (isCombo(level) ? 10 : 5)));
      assert.ok(sg.groups.length <= 4);
      assert.ok(Math.abs(sg.value - tgt) <= (isCombo(level) ? 1 : 2));
    }
  }
});

test('Medium: ways to make 10 (7 | 3); the other signs make 9 or 11', () => {
  const rng = createRng(4);
  let right = 0;
  for (let i = 0; i < 400; i++) {
    assert.equal(pickDotTarget('medium', rng), 10);
    const sg = dotSign(10, rng, 'medium');
    assert.equal(sg.groups.length, 2);
    assert.ok(sg.groups.every((g) => g >= 1 && g <= 9));
    assert.ok([9, 10, 11].includes(sg.value));
    if (sg.value === 10) right++;
  }
  assert.ok(right > 120 && right < 280, `${right} of 400 make 10`);
});

test('Hard: ways to make 11-20 (13 = 8 | 5); the other signs make one more or less', () => {
  const rng = createRng(6);
  for (let i = 0; i < 400; i++) {
    const tgt = pickDotTarget('hard', rng);
    assert.ok(tgt >= 11 && tgt <= 20);
    const sg = dotSign(tgt, rng, 'hard');
    assert.equal(sg.groups.length, 2);
    assert.ok(sg.groups.every((g) => g >= 1 && g <= 10), JSON.stringify(sg));
    assert.ok(Math.abs(sg.value - tgt) <= 1);
  }
});

test('big groups are drawn as two small dice patterns: 8 = 4 + 4, 7 = 4 + 3, 9 = 5 + 4', () => {
  assert.deepEqual(subClusters(5), [5]);
  assert.deepEqual(subClusters(6), [3, 3]);
  assert.deepEqual(subClusters(7), [4, 3]);
  assert.deepEqual(subClusters(8), [4, 4]);
  assert.deepEqual(subClusters(9), [5, 4]);
  assert.deepEqual(subClusters(10), [5, 5]);
});

test('popping signs: a boost makes the car faster but it still stops at the gate', () => {
  const w = createWorld({ pack: pack1, world: pack1.worlds[0], rng: createRng(4) });
  for (let i = 0; i < 30 * 2; i++) w.update(1 / 30);   // into the first approach
  const plain = createWorld({ pack: pack1, world: pack1.worlds[0], rng: createRng(4) });
  for (let i = 0; i < 30 * 2; i++) plain.update(1 / 30);
  w.boost(9, 3, 'nitro');
  for (let i = 0; i < 20; i++) { w.update(1 / 30); plain.update(1 / 30); }
  assert.ok(w.state.offset > plain.state.offset, 'boosted car went further');
  assert.equal(w.state.boostKind, 'nitro');
  for (let i = 0; i < 30 * 20; i++) w.update(1 / 30);
  assert.equal(w.state.phase, 'hold', 'still waits at the gate');
  assert.equal(w.state.boost, 0, 'boost ran out');
  assert.equal(w.state.boostKind, null);
});
