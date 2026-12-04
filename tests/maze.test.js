import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeMaze, makeChainMaze, checkMove, key, edgeKey } from '../src/games/maze/mazeGen.js';
import { mazeKinds, mazeConfig, MAZES_PER_LEVEL } from '../src/data/mazes.js';
import { difficulties } from '../src/data/difficulty.js';
import { createRng } from '../src/math/rng.js';
import en from '../src/data/i18n/en.js';

const adj = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
const nbrs = ([r, c], b) => [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && x >= 0 && y < b.rows && x < b.cols);

test('maze cards: name, parent text, picture and 3 levels each', () => {
  assert.ok(mazeKinds.length >= 4);
  for (const k of mazeKinds) {
    for (const x of [k.nameKey, k.aboutKey, k.skillKey]) assert.ok(en[x], `missing text ${x}`);
    assert.ok(k.art.startsWith('<svg'));
    for (const lv of ['easy', 'medium', 'hard']) assert.ok(k.levels[lv], `${k.id}.${lv}`);
  }
});

for (const kind of mazeKinds.filter((x) => !['link', 'run'].includes(x.mode))) for (const d of difficulties) {
  test(`${kind.id} ${d.id}: solvable with exactly one way`, () => {
    for (let round = 0; round < MAZES_PER_LEVEL; round++) for (let seed = 0; seed < 25; seed++) {
      const cfg = mazeConfig(kind, d.id, round);
      const b = makeMaze(cfg, d.steps[0], { min: 0, max: d.range }, createRng(seed * 7 + round));
      assert.deepEqual(b.path[0], [0, 0]);
      assert.deepEqual(b.path[b.path.length - 1], [cfg.rows - 1, cfg.cols - 1]);
      assert.equal(new Set(b.path.map((p) => key(...p))).size, b.path.length);
      for (let k = 1; k < b.path.length; k++) assert.ok(adj(b.path[k - 1], b.path[k]));
      let pos = 0, guard = 0;
      while (pos < b.path.length - 1 && guard++ < 100) {
        const here = b.path[pos];
        if (b.mode === 'path') {
          const answer = b.tiles[key(...here)].answer;
          assert.equal(nbrs(here, b).filter((n) => b.edges[edgeKey(here, n)] === answer).length, 1);
          if (b.dots) assert.ok(answer <= 5);
          pos = checkMove(b, pos, answer).to;
        } else if (b.mode === 'chain' || b.mode === 'match') {
          const next = b.values[pos + 1];
          assert.equal(nbrs(here, b).filter((n) => b.tiles[key(...n)].value === next).length, 1, `${kind.id}: one tile with ${next}`);
          if (b.mode === 'match') { assert.ok(next >= 1 && next <= cfg.max); assert.equal(b.tiles[key(...b.path[pos + 1])].groups.reduce((a, x) => a + x, 0), next); }
          if (b.mode === 'chain' && cfg.jump <= 2) assert.ok(b.ops[pos] > 0, 'Easy hops forward only');
          pos = checkMove(b, pos, next).to;
        } else {
          const target = b.flagAt >= 0 && pos >= b.flagAt ? b.targets[1] : b.targets[0];
          for (const n of nbrs(here, b)) { const tl = b.tiles[key(...n)]; if (tl.index === undefined) assert.notEqual(tl.answer, target); }
          const ok = nbrs(here, b).filter((n) => checkMove(b, pos, n).ok);
          assert.ok(ok.length >= 1);
          pos = checkMove(b, pos, ok[0]).to;
        }
      }
      assert.equal(pos, b.path.length - 1);
    }
  });
}

import { makeLink, validLine } from '../src/games/maze/linkGen.js';
test('Link the Shapes: always solvable, lines never share a cell', () => {
  for (const cfg of [{ size: 4, pairs: 2 }, { size: 5, pairs: 3 }, { size: 5, pairs: 4 }, { size: 6, pairs: 5 }]) {
    for (let seed = 0; seed < 60; seed++) {
      const pz = makeLink(cfg, createRng(seed));
      assert.equal(pz.ends.length, cfg.pairs);
      const used = new Set();
      pz.solution.forEach((path, i) => {
        assert.ok(validLine(pz, i, path, used), `seed ${seed}: hidden path ${i} is a valid line`);
        path.forEach(([r, c]) => used.add(`${r},${c}`));
      });
      const ends = pz.ends.flatMap((e) => [e.a, e.b].map(([r, c]) => `${r},${c}`));
      assert.equal(new Set(ends).size, ends.length, 'every shape has its own cell');
    }
  }
  const pz = makeLink({ size: 4, pairs: 2 }, createRng(1));
  assert.equal(validLine(pz, 0, [pz.ends[0].a]), false, 'a single cell is not a line');
});

test('maze run: every cell can be reached, exits differ, the answer is on exactly one exit', async () => {
  const { makeRunMaze, makeRunQuestion, route } = await import('../src/games/maze/runGen.js');
  const { mazeKinds, mazeConfig } = await import('../src/data/mazes.js');
  const kind = mazeKinds.find((k) => k.mode === 'run');
  const rng = createRng(21);
  for (const lv of ['easy', 'medium', 'hard']) for (let round = 0; round < 3; round++) for (let i = 0; i < 40; i++) {
    const cfg = mazeConfig(kind, lv, round);
    const m = makeRunMaze(cfg, rng);
    assert.equal(m.open.size, m.rows * m.cols - 1, 'one way between any two cells');
    for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) assert.ok(route(m, m.start, [r, c]), `reach ${r},${c}`);
    assert.equal(new Set(m.exitRows).size, cfg.exits);
    const q = makeRunQuestion(lv, cfg.exits, rng);
    assert.equal(q.values.length, cfg.exits);
    assert.equal(new Set(q.values).size, q.values.length);
    assert.equal(q.values.filter((v) => v === q.answer).length, 1);
    assert.ok(q.values.every((v) => v >= (lv === 'easy' ? 1 : 0) && v <= 20));
    if (q.op === '+') assert.equal(q.a + q.b, q.answer);
    if (q.op === '−') assert.equal(q.a - q.b, q.answer);
    if (lv === 'medium') assert.ok(q.answer <= 10);
    if (lv === 'easy') assert.ok(q.dots >= 1 && q.dots <= 5);
  }
});

test('Hop Along Hard has hops of +10 and -10 that stay in 0-20', () => {
  const kind = mazeKinds.find((k) => k.id === 'hop');
  const rng = createRng(33);
  let tens = 0;
  for (let i = 0; i < 200; i++) {
    const b = makeChainMaze(mazeConfig(kind, 'hard', i % 3), null, { min: 0, max: 20 }, rng);
    b.values.forEach((v) => assert.ok(v >= 0 && v <= 20));
    tens += b.ops.filter((d) => Math.abs(d) === 10).length;
  }
  assert.ok(tens > 100, `only ${tens} hops of 10`);
  for (let i = 0; i < 100; i++) assert.ok(!makeChainMaze(mazeConfig(kind, 'medium', 0), null, { min: 0, max: 15 }, rng).ops.some((d) => Math.abs(d) === 10));
});
