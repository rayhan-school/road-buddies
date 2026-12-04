// "Pop the dots": shared by Road Buddies and Race. Pure functions (tested).
// Dots are shown in small dice-pattern groups so children can subitise instead of counting one by one:
//   Easy:   2-10 dots in two groups (5 = 2 + 3)
//   Medium: "ways to make 10": every sign is two groups (7 | 3); pop the ones that make exactly 10
//   Hard:   10-20 dots in groups of 5 plus the rest (12 = 5 + 5 + 2)

/** Split n dots into groups of at most 5. */
export function splitDots(n, rng) {
  if (n <= 1) return [n, 0];
  if (n <= 10) {
    const lo = Math.max(1, n - 5), hi = Math.min(5, n - 1);
    const a = rng.int(lo, hi);
    return [a, n - a];
  }
  const groups = [];
  let left = n;
  while (left >= 5) { groups.push(5); left -= 5; }
  if (left) groups.push(left);
  return groups;
}

/** Dot range for each level (Road Buddies uses 'easy'). Medium is always "make 10". */
export const DOT_RANGE = { easy: { min: 2, max: 10 }, medium: { min: 10, max: 10 }, hard: { min: 10, max: 20 } };
export const isMakeTen = (level) => level === 'medium';

export function pickDotTarget(level, rng, previous = null) {
  if (isMakeTen(level)) return 10;
  const { min, max } = DOT_RANGE[level] || DOT_RANGE.easy;
  let n = rng.int(min, max);
  if (n === previous) n = n === max ? min : n + 1;
  return n;
}

/** One sign: about half show the target, the rest a nearby amount so children look carefully. */
export function dotSign(target, rng, level = 'easy') {
  if (isMakeTen(level)) {
    // ways to make 10: a | b with a + b = 10 on the right signs, 9 or 11 on the others
    const a = rng.int(1, 9);
    let b = 10 - a;
    if (rng.next() >= 0.5) { const opts = [b - 1, b + 1].filter((x) => x >= 1 && x <= 9); b = rng.pick(opts); }
    return { value: a + b, groups: [a, b] };
  }
  const { max } = DOT_RANGE[level] || DOT_RANGE.easy;
  let value = target;
  if (rng.next() >= 0.45) {
    const spread = target > 10 ? 3 : 2;
    const near = [];
    for (let d = -spread; d <= spread; d++) if (d && target + d >= 1 && target + d <= Math.max(max, 10)) near.push(target + d);
    value = rng.pick(near);
  }
  return { value, groups: splitDots(value, rng) };
}
