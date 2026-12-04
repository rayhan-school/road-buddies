import { shapeSvg, splashSvg, basketSvg } from '../ui/shapes.js';

// Shapes & Colors: four little games for ages 3-6. Each card has a picture and a line for parents,
// then Easy / Medium / Hard with 3 rounds each. The game logic lives in src/games/shapes/<id>.js.
const at = (x, y, w, svg) => {
  const vb = /viewBox="([^"]+)"/.exec(svg)[1];
  return `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="${vb}">${svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')}</svg>`;
};
const frame = (bg, inner) => `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="${bg}"/>${inner}</svg>`;

export const shapeCards = [
  {
    id: 'hunt', nameKey: 'sc.hunt', aboutKey: 'sc.hunt.about', skillKey: 'sc.hunt.skill',
    art: frame('#E3F4FF', at(12, 14, 46, shapeSvg('triangle', 'red')) + at(70, 50, 40, shapeSvg('circle', 'blue')) + at(124, 12, 44, shapeSvg('triangle', 'green'))
      + at(26, 74, 40, shapeSvg('square', 'yellow')) + at(132, 72, 46, shapeSvg('triangle', 'yellow'))
      + '<circle cx="35" cy="37" r="28" fill="none" stroke="#2F9E44" stroke-width="4"/><circle cx="146" cy="34" r="28" fill="none" stroke="#2F9E44" stroke-width="4"/>'),
  },
  {
    id: 'sort', nameKey: 'sc.sort', aboutKey: 'sc.sort.about', skillKey: 'sc.sort.skill',
    art: frame('#FFF3D6', at(14, 52, 72, basketSvg({ color: 'red' }))
      + at(112, 52, 72, basketSvg({ color: 'blue' }))
      + at(30, 10, 34, shapeSvg('star', 'blue')) + at(84, 14, 30, shapeSvg('heart', 'red')) + at(136, 8, 34, shapeSvg('circle', 'red'))
      + '<path d="M60 40 Q90 30 130 60" fill="none" stroke="#5B5070" stroke-width="3" stroke-dasharray="5 5"/>'),
  },
  {
    id: 'shadow', nameKey: 'sc.shadow', aboutKey: 'sc.shadow.about', skillKey: 'sc.shadow.skill',
    art: frame('#EDE7FF', at(20, 10, 46, shapeSvg('star', 'shadow')) + at(78, 10, 46, shapeSvg('heart', 'shadow')) + at(136, 10, 46, shapeSvg('triangle', 'shadow'))
      + at(26, 76, 40, shapeSvg('heart', 'pink')) + at(84, 76, 40, shapeSvg('triangle', 'green')) + at(142, 76, 40, shapeSvg('star', 'yellow'))
      + '<path d="M104 78 L104 62" stroke="#2B2140" stroke-width="3" marker-end="none"/><path d="M98 66 L104 58 L110 66" fill="none" stroke="#2B2140" stroke-width="3"/>'),
  },
  {
    id: 'pattern', nameKey: 'sc.pattern', aboutKey: 'sc.pattern.about', skillKey: 'sc.pattern.skill',
    art: frame('#E7F8EE', ['red', 'blue', 'red', 'blue'].map((c, i) => at(8 + i * 38, 44, 34, shapeSvg('circle', c))).join('')
      + '<rect x="160" y="44" width="34" height="34" rx="8" fill="#fff" stroke="#5B5070" stroke-width="3" stroke-dasharray="5 4"/><text x="177" y="69" text-anchor="middle" font-size="22" font-weight="900" fill="#5B5070" font-family="Trebuchet MS,sans-serif">?</text>'
      + at(150, 90, 30, splashSvg('red'))),
  },
];

export const SHAPE_ROUNDS = 3;
export const getShapeCard = (id) => shapeCards.find((c) => c.id === id) || shapeCards[0];
