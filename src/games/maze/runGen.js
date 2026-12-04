// Maze Run (pure): a real wall maze with a few exits on the right, each with a number.
// The maze is "perfect" (exactly one way between any two cells), made by a random walk with backtracking.
import { nearChoices } from '../puzzles/tiles.js';

export const cellKey = (r, c) => `${r},${c}`;
export const wallKey = (a, b) => [cellKey(...a), cellKey(...b)].sort().join('|');

/** { rows, cols, open: Set of passages, start: [r, 0], exitRows: [r...] } */
export function makeRunMaze({ rows, cols, exits }, rng) {
  const open = new Set();
  const seen = new Set([cellKey(0, 0)]);
  const stack = [[0, 0]];
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const next = rng.shuffle([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]])
      .find(([nr, nc]) => nr >= 0 && nc >= 0 && nr < rows && nc < cols && !seen.has(cellKey(nr, nc)));
    if (!next) { stack.pop(); continue; }
    open.add(wallKey([r, c], next));
    seen.add(cellKey(...next));
    stack.push(next);
  }
  const exitRows = rng.shuffle(Array.from({ length: rows }, (_, i) => i)).slice(0, exits).sort((a, b) => a - b);
  return { rows, cols, open, start: [Math.floor(rows / 2), 0], exitRows };
}

/** Neighbours you can drive to from a cell. */
export function moves(maze, [r, c]) {
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter((n) => maze.open.has(wallKey([r, c], n)));
}

/** Shortest way from a to b (list of cells, a first), or null. */
export function route(maze, a, b) {
  const prev = new Map([[cellKey(...a), null]]);
  const queue = [a];
  while (queue.length) {
    const cur = queue.shift();
    if (cur[0] === b[0] && cur[1] === b[1]) {
      const path = [];
      for (let k = cellKey(...cur), x = cur; x; x = prev.get(k), k = x && cellKey(...x)) path.unshift(x);
      return path;
    }
    for (const n of moves(maze, cur)) if (!prev.has(cellKey(...n))) { prev.set(cellKey(...n), cur); queue.push(n); }
  }
  return null;
}

/** The question and the numbers on the exits. Easy: dots to count (1-5). Medium: + to 10. Hard: + and − to 20. */
export function makeRunQuestion(level, exits, rng) {
  let q;
  if (level === 'easy') { const n = rng.int(1, 5); q = { dots: n, answer: n }; }
  else if (level === 'medium') { const a = rng.int(1, 8); const b = rng.int(1, 10 - a); q = { a, op: '+', b, answer: a + b }; }
  else if (rng.next() < 0.6) { const a = rng.int(5, 15); const b = rng.int(Math.max(2, 11 - a), 20 - a); q = { a, op: '+', b, answer: a + b }; }
  else { const a = rng.int(11, 20); const b = rng.int(2, 9); q = { a, op: '−', b, answer: a - b }; }
  let values = nearChoices(q.answer, rng, { count: exits, max: 20 });
  if (level === 'easy') values = values.filter((v) => v >= 1);
  while (values.length < exits) { const v = rng.int(1, 6); if (!values.includes(v)) values.push(v); }
  return { ...q, values: rng.shuffle(values) };
}
