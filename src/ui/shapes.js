// Shapes and colours for the Shapes & Colors games. Every shape is drawn in a 100 x 100 box.
// Colours are bright, clearly different and each has a name the narrator can say.

export const COLORS = {
  red: '#F03E3E', blue: '#1C7ED6', yellow: '#FAB005', green: '#2F9E44',
  orange: '#FD7E14', purple: '#9C36B5', pink: '#F783AC', brown: '#8B5A2B',
};

/** Colours and shapes used at each level (later levels add more). */
export const LEVEL_COLORS = {
  easy: ['red', 'blue', 'yellow', 'green'],
  medium: ['red', 'blue', 'yellow', 'green', 'orange', 'purple'],
  hard: ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink', 'brown'],
};
export const LEVEL_SHAPES = {
  easy: ['circle', 'square', 'triangle'],
  medium: ['circle', 'square', 'triangle', 'rectangle', 'star', 'heart'],
  hard: ['circle', 'square', 'triangle', 'rectangle', 'star', 'heart', 'oval', 'diamond', 'hexagon'],
};
/** Shapes that still look like themselves when turned (squares turn into diamonds, so they never turn). */
export const CAN_TURN = new Set(['triangle', 'rectangle', 'star', 'heart', 'hexagon', 'oval']);

const poly = (n, r, start = -90) => Array.from({ length: n }, (_, i) => {
  const a = ((start + (360 / n) * i) * Math.PI) / 180;
  return `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`;
}).join(' ');
const starPts = () => Array.from({ length: 10 }, (_, i) => {
  const a = ((-90 + 36 * i) * Math.PI) / 180, r = i % 2 ? 19 : 46;
  return `${(50 + Math.cos(a) * r).toFixed(1)},${(52 + Math.sin(a) * r).toFixed(1)}`;
}).join(' ');

const BODY = {
  circle: '<circle cx="50" cy="50" r="42"/>',
  square: '<rect x="12" y="12" width="76" height="76" rx="4"/>',
  triangle: '<polygon points="50,8 93,86 7,86" stroke-linejoin="round"/>',
  rectangle: '<rect x="4" y="27" width="92" height="46" rx="4"/>',
  star: `<polygon points="${starPts()}" stroke-linejoin="round"/>`,
  heart: '<path d="M50 90 C14 64 4 42 18 24 C30 10 46 16 50 30 C54 16 70 10 82 24 C96 42 86 64 50 90Z"/>',
  oval: '<ellipse cx="50" cy="50" rx="46" ry="28"/>',
  diamond: '<polygon points="50,4 84,50 50,96 16,50" stroke-linejoin="round"/>',
  hexagon: `<polygon points="${poly(6, 44, 0)}" stroke-linejoin="round"/>`,
};
export const SHAPE_IDS = Object.keys(BODY);

/**
 * One shape as an SVG string.
 *   color: a colour name (or any CSS colour); 'shadow' draws a dark silhouette; 'outline' an empty dashed outline
 */
export function shapeSvg(shape, color = 'blue', { rot = 0, cls = '' } = {}) {
  let fill = COLORS[color] || color, stroke = '#2B2140', extra = '';
  if (color === 'shadow') { fill = '#4A4458'; stroke = '#4A4458'; }
  if (color === 'outline') { fill = '#F1EEF7'; stroke = '#7A7090'; extra = ' stroke-dasharray="7 6"'; }
  return `<svg class="shape-svg ${cls}" viewBox="-6 -6 112 112" aria-hidden="true"><g transform="rotate(${rot} 50 50)" fill="${fill}" stroke="${stroke}" stroke-width="5"${extra}>${BODY[shape]}</g></svg>`;
}

/** A paint splash in one colour (shows "this colour" without a shape). */
export function splashSvg(color) {
  return `<svg class="shape-svg" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8 C62 8 64 22 74 20 C88 18 92 34 84 44 C94 52 92 70 78 72 C76 88 60 94 50 84 C40 94 22 88 22 74 C8 70 6 52 16 46 C6 34 14 16 28 20 C36 22 38 8 50 8Z" fill="${COLORS[color]}" stroke="#2B2140" stroke-width="4"/></svg>`;
}

/** A basket for sorting: coloured, or with a shape outline on the front. */
export function basketSvg({ color = null, shape = null }) {
  const body = color ? COLORS[color] : '#E9C58F';
  return `<svg class="basket-svg" viewBox="0 0 140 110" aria-hidden="true">
    <path d="M30 34 Q70 -8 110 34" fill="none" stroke="#7A5230" stroke-width="7" stroke-linecap="round"/>
    <path d="M8 34 H132 L118 104 H22Z" fill="${body}" stroke="#2B2140" stroke-width="5" stroke-linejoin="round"/>
    <path d="M14 56 H126 M18 80 H122" stroke="rgba(43,33,64,.25)" stroke-width="4"/>
    ${shape ? `<g transform="translate(46 44) scale(.48)" fill="#fff" stroke="#2B2140" stroke-width="7">${BODY[shape]}</g>` : ''}</svg>`;
}
