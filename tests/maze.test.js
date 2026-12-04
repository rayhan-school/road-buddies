import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeMaze, checkMove, key, edgeKey } from '../src/games/maze/mazeGen.js';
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

for (const kind of mazeKinds) for (const d of difficulties) {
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
