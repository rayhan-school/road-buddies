import { subClusters } from '../engine/dots.js';

// Small dice-pattern dot pictures for tiles and banners (same patterns as the road signs).
const DICE = {
  1: [[0.5, 0.5]], 2: [[0.25, 0.25], [0.75, 0.75]], 3: [[0.2, 0.2], [0.5, 0.5], [0.8, 0.8]],
  4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]], 5: [[0.22, 0.22], [0.78, 0.22], [0.5, 0.5], [0.22, 0.78], [0.78, 0.78]],
};
const COLORS = ['#F25C54', '#3A86FF', '#2F9E6B', '#E07A1F'];
const TINTS = ['#FDE7E5', '#E2EEFF', '#E0F4EA', '#FCEBDC'];

/** groups like [2, 3] -> two dice side by side (each group over 5 splits into two dice). */
export function dotsSvg(groups) {
  const dice = [];
  groups.filter((g) => g > 0).forEach((g, gi) => subClusters(g).forEach((n) => dice.push({ n, gi })));
  const S = 30, gap = 4, w = dice.length * S + (dice.length - 1) * gap;
  const body = dice.map((d, i) => {
    const x = i * (S + gap);
    return `<rect x="${x}" y="0" width="${S}" height="${S}" rx="6" fill="${TINTS[d.gi % 4]}"/>` +
      DICE[d.n].map(([dx, dy]) => `<circle cx="${x + dx * S}" cy="${dy * S}" r="4" fill="${COLORS[d.gi % 4]}"/>`).join('');
  }).join('');
  return `<svg class="dots-svg" viewBox="0 0 ${w} ${S}" aria-hidden="true">${body}</svg>`;
}
