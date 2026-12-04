// "Pop the dots": shared by Road Buddies and Race. Pure functions (tested).
// Dots are shown in small dice-pattern groups so children can subitise instead of counting one by one:
//   Easy:   2-10 dots in two groups (5 = 2 + 3)
//   Medium: "ways to make 10": every sign is two groups (7 | 3); pop the ones that make exactly 10
//   Hard:   "ways to make" 11-20: two groups of up to 10 (13 = 8 | 5); the others make one more or less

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

/** Target range for each level (Road Buddies uses 'easy'). Medium is always "make 10", Hard "make 11-20". */
export const DOT_RANGE = { easy: { min: 2, max: 10 }, medium: { min: 10, max: 10 }, hard: { min: 11, max: 20 } };
/** Levels where the signs show two groups and you pop the ones that make the target. */
export const isCombo = (level) => level === 'medium' || level === 'hard';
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
  if (isCombo(level)) {
    // ways to make the target: a | b with a + b = target on the right signs, one more or less on the others.
    // Each group has at most 9 (for 10) or 10 dots (for 11-20), drawn as ten-frame rows.
    const cap = target <= 10 ? 9 : 10;
    const a = rng.int(Math.max(1, target - cap), Math.min(cap, target - 1));
    let b = target - a;
    if (rng.next() >= 0.5) { const opts = [b - 1, b + 1].filter((x) => x >= 1 && x <= cap); b = rng.pick(opts); }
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

/**
 * How one group is drawn: groups over 5 become two small dice patterns side by side, so they can be
 * seen at a glance too: 6 = 3 + 3, 7 = 4 + 3, 8 = 4 + 4, 9 = 5 + 4, 10 = 5 + 5.
 */
export function subClusters(g) {
  if (g <= 5) return [g];
  const a = Math.ceil(g / 2);
  return [a, g - a];
}
