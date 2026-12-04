import { buildColoring } from './coloring.js';
import { splitDots } from '../../engine/dots.js';

// Bee Hive: a honeycomb of cells; color each cell by its answer.
// Easy: cells show dots (1-4) - seeing amounts at a glance. Medium / Hard: small sums from the level.
const COLORS = ['#FF6B6B', '#4DABF7', '#FFD43B', '#69DB7C', '#B983FF', '#FF922B'];
const BEE = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <ellipse cx="-6" cy="-9" rx="7" ry="5" fill="#E7F5FF" stroke="#2B2140" stroke-width="1.5"/><ellipse cx="6" cy="-9" rx="7" ry="5" fill="#E7F5FF" stroke="#2B2140" stroke-width="1.5"/>
  <ellipse cx="0" cy="0" rx="12" ry="9" fill="#FFD43B" stroke="#2B2140" stroke-width="2"/>
  <path d="M-3 -8 V8 M4 -8 V8" stroke="#2B2140" stroke-width="2.5"/><circle cx="9" cy="-2" r="1.6" fill="#2B2140"/></g>`;

function hexPoints(cx, cy, r) {
  return Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + (i * Math.PI) / 3; return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
}

/** Pure: a honeycomb "picture" with regions, plus the colour legend and labels. */
export function makeHive(level, step, rng) {
  const [cols, rows, kinds] = level === 'easy' ? [5, 4, 4] : level === 'medium' ? [6, 4, 5] : [6, 5, 5];
  const R = 31, W = Math.sqrt(3) * R;
  const x0 = (400 - (cols * W + W / 2)) / 2 + W / 2, y0 = (300 - (rows - 1) * R * 1.5) / 2;
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([x0 + c * W + (r % 2 ? W / 2 : 0), y0 + r * R * 1.5]);
  // every colour appears at least twice
  const slots = rng.shuffle(cells.map((_, i) => i % kinds));
  const pic = {
    id: 'hive', name: 'Bee Hive', colors: COLORS.slice(0, kinds),
    regions: cells.map(([x, y], i) => ({ id: `h${i}`, slot: slots[i], shape: `<polygon points="${hexPoints(x, y, R - 2)}"/>`, label: [x, y + 6], fs: 15 })),
    deco: BEE(28, 24, 1.1) + BEE(372, 276, 1.1),
  };
  if (level === 'easy') {
    // dots: colour n is the cells with n dots (1-4)
    const legend = pic.colors.map((color, slot) => ({ slot, value: slot + 1, color }));
    const regions = pic.regions.map((rg) => ({ id: rg.id, slot: rg.slot, value: rg.slot + 1, q: null, groups: splitDots(rg.slot + 1, rng) }));
    return { pic, puzzle: { legend, regions }, dots: true };
  }
  return { pic, puzzle: buildColoring(pic, step, rng), dots: false };
}

/** A small finished hive for thumbnails and the album. */
export function hiveThumb() {
  const fake = { int: (a) => a, shuffle: (a) => a, pick: (a) => a[0], next: () => 0.5 };
  const { pic } = makeHive('easy', null, fake);
  return pic;
}
