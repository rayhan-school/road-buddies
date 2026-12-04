// Link the Shapes: pairs of matching shapes on a grid; draw a line between each pair, lines may not cross.
// Pure generator: it first draws hidden non-crossing paths, then shows only their two ends,
// so every puzzle is guaranteed to be solvable.
export const LINK_SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star', 'heart'];
export const LINK_COLORS = ['#F03E3E', '#1C7ED6', '#2F9E44', '#AE3EC9', '#F59F00', '#E64980'];

const k = (r, c) => `${r},${c}`;

export function makeLink({ size, pairs, minLen = 3 }, rng) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const used = new Set();
    const paths = [];
    let ok = true;
    for (let p = 0; p < pairs && ok; p++) {
      let made = null;
      for (let t = 0; t < 60 && !made; t++) {
        const r0 = rng.int(0, size - 1), c0 = rng.int(0, size - 1);
        if (used.has(k(r0, c0))) continue;
        const path = [[r0, c0]];
        const mine = new Set([k(r0, c0)]);
        const target = rng.int(minLen, minLen + Math.floor(size / 2) + 1);
        while (path.length < target) {
          const [r, c] = path[path.length - 1];
          const next = rng.shuffle([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]])
            .find(([y, x]) => y >= 0 && x >= 0 && y < size && x < size && !used.has(k(y, x)) && !mine.has(k(y, x)));
          if (!next) break;
          path.push(next); mine.add(k(...next));
        }
        if (path.length >= minLen) made = path;
      }
      if (!made) { ok = false; break; }
      made.forEach((cell) => used.add(k(...cell)));
      paths.push(made);
    }
    if (!ok) continue;
    const ends = paths.map((p, i) => ({ id: i, shape: LINK_SHAPES[i], color: LINK_COLORS[i], a: p[0], b: p[p.length - 1] }));
    return { size, ends, solution: paths };
  }
  throw new Error('could not build a link puzzle');
}

/** Pure check of a drawn line: adjacent steps, from one end to the other, no cell used twice or by another line. */
export function validLine(puzzle, pairId, cells, others = new Set()) {
  const e = puzzle.ends[pairId];
  if (cells.length < 2) return false;
  const first = cells[0], last = cells[cells.length - 1];
  const same = (x, y) => x[0] === y[0] && x[1] === y[1];
  const endsOk = (same(first, e.a) && same(last, e.b)) || (same(first, e.b) && same(last, e.a));
  if (!endsOk) return false;
  const seen = new Set();
  for (let i = 0; i < cells.length; i++) {
    const key = k(...cells[i]);
    if (seen.has(key) || others.has(key)) return false;
    seen.add(key);
    if (i && Math.abs(cells[i][0] - cells[i - 1][0]) + Math.abs(cells[i][1] - cells[i - 1][1]) !== 1) return false;
  }
  return true;
}
