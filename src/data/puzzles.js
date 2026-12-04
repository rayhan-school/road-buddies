import { shapeSvg } from '../ui/shapes.js';

// Smart Puzzles: thinking and number-sense puzzles. One card per puzzle, with a small picture and a line for
// parents. Each card has Easy / Medium / Hard and 3 rounds per level (a round = a few short tasks).
// The puzzle logic lives in src/games/puzzles/<id>.js; add a puzzle by adding a module and a card here.
// a small shape placed inside a card picture
const pic = (x, y, s, c, w = 44) => `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="-6 -6 112 112">${shapeSvg(s, c).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</svg>`;

export const puzzleCards = [
  {
    id: 'bonds', nameKey: 'pz.bonds', aboutKey: 'pz.bonds.about', skillKey: 'pz.bonds.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#E7F8EE"/>
      <circle cx="100" cy="30" r="20" fill="#fff" stroke="#2F9E6B" stroke-width="4"/><text x="100" y="37" text-anchor="middle" font-size="20" font-weight="900" font-family="Trebuchet MS,sans-serif">5</text>
      <path d="M100 50 L62 78 M100 50 L138 78" stroke="#2B2140" stroke-width="3"/>
      <circle cx="58" cy="96" r="20" fill="#F1F1F4" stroke="#2B2140" stroke-width="3"/><text x="58" y="103" text-anchor="middle" font-size="20" font-weight="900" font-family="Trebuchet MS,sans-serif">2</text>
      <circle cx="142" cy="96" r="20" fill="#fff" stroke="#5B5070" stroke-width="3" stroke-dasharray="5 4"/><text x="142" y="103" text-anchor="middle" font-size="20" font-weight="900" fill="#5B5070" font-family="Trebuchet MS,sans-serif">?</text></svg>`,
  },
  {
    id: 'robot', nameKey: 'pz.robot', aboutKey: 'pz.robot.about', skillKey: 'pz.robot.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#E3F4FF"/>
      <rect x="18" y="38" width="46" height="34" rx="10" fill="#74C0FC" stroke="#2B2140" stroke-width="3"/><circle cx="32" cy="54" r="5" fill="#fff" stroke="#2B2140" stroke-width="2"/><circle cx="50" cy="54" r="5" fill="#fff" stroke="#2B2140" stroke-width="2"/>
      <text x="40" y="96" text-anchor="middle" font-size="18" font-weight="900" font-family="Trebuchet MS,sans-serif">3 +</text>
      <path d="M66 55 L100 24 M66 55 L100 58 M66 55 L100 92" stroke="#2B2140" stroke-width="2.5"/>
      ${[[24, '1', '4'], [58, '2', '5'], [92, '4', '?']].map(([y, b, a]) => `<rect x="102" y="${y - 13}" width="30" height="26" rx="7" fill="#fff" stroke="#2B2140" stroke-width="2.5"/><text x="117" y="${y + 6}" text-anchor="middle" font-size="15" font-weight="800" font-family="Trebuchet MS,sans-serif">${b}</text><rect x="146" y="${y - 13}" width="30" height="26" rx="7" fill="${a === '?' ? '#fff' : '#E3F8EC'}" stroke="#2B2140" stroke-width="2.5"/><text x="161" y="${y + 6}" text-anchor="middle" font-size="15" font-weight="800" font-family="Trebuchet MS,sans-serif">${a}</text>`).join('')}</svg>`,
  },
  {
    id: 'colors', nameKey: 'pz.colors', aboutKey: 'pz.colors.about', skillKey: 'pz.colors.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#FFF3D6"/>
      ${['#F03E3E', '#2F9E44', '#FAB005', '#1C7ED6'].map((c, i) => `<rect x="${20 + i * 28}" y="12" width="24" height="22" rx="5" fill="${c}"/><text x="${32 + i * 28}" y="28" text-anchor="middle" font-size="13" font-weight="900" fill="#fff" font-family="Trebuchet MS,sans-serif">${i + 1}</text>`).join('')}
      <text x="160" y="30" text-anchor="middle" font-size="15" font-weight="900" font-family="Trebuchet MS,sans-serif">2→4→1</text>
      <path d="M60 60 L140 70 L80 108" stroke="#2B2140" stroke-width="2.5" fill="none"/>
      ${[[60, 60, '#2F9E44'], [140, 70, '#1C7ED6'], [80, 108, '#F03E3E'], [130, 108, '#FAB005']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="10" fill="${c}" stroke="#2B2140" stroke-width="2"/>`).join('')}</svg>`,
  },
  {
    id: 'pics', nameKey: 'pz.pics', aboutKey: 'pz.pics.about', skillKey: 'pz.pics.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#FFE8EC"/>
      ${pic(18, 14, 'heart', 'red')}<text x="66" y="42" font-size="26" font-weight="900" font-family="Trebuchet MS,sans-serif">+</text>${pic(84, 14, 'heart', 'red')}
      <text x="134" y="44" font-size="26" font-weight="900" font-family="Trebuchet MS,sans-serif">= 4</text>
      ${pic(48, 74, 'heart', 'red')}<text x="98" y="104" font-size="26" font-weight="900" font-family="Trebuchet MS,sans-serif">=</text>
      <rect x="124" y="76" width="40" height="40" rx="10" fill="#fff" stroke="#5B5070" stroke-width="3" stroke-dasharray="5 4"/><text x="144" y="104" text-anchor="middle" font-size="24" font-weight="900" fill="#5B5070" font-family="Trebuchet MS,sans-serif">?</text></svg>`,
  },
  {
    id: 'code', nameKey: 'pz.code', aboutKey: 'pz.code.about', skillKey: 'pz.code.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#E7F0FF"/>
      ${[['circle', 'blue', 1], ['square', 'red', 2], ['triangle', 'green', 3]].map(([s, c, v], i) => `${pic(22 + i * 58, 8, s, c, 34)}<text x="${39 + i * 58}" y="58" text-anchor="middle" font-size="16" font-weight="900" font-family="Trebuchet MS,sans-serif">${v}</text>`).join('')}
      ${pic(30, 76, 'triangle', 'green', 38)}<text x="76" y="104" font-size="24" font-weight="900" font-family="Trebuchet MS,sans-serif">+</text>${pic(94, 76, 'square', 'red', 38)}
      <text x="140" y="104" font-size="24" font-weight="900" font-family="Trebuchet MS,sans-serif">= 5</text></svg>`,
  },
  {
    id: 'frame', nameKey: 'pz.frame', aboutKey: 'pz.frame.about', skillKey: 'pz.frame.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#FFF6D6"/>
      <text x="100" y="40" text-anchor="middle" font-size="30" font-weight="900" font-family="Trebuchet MS,sans-serif">7</text>
      ${Array.from({ length: 10 }, (_, i) => `<rect x="${30 + (i % 5) * 28}" y="${54 + Math.floor(i / 5) * 28}" width="28" height="28" fill="#fff" stroke="#2B2140" stroke-width="2.5"/>${i < 7 ? `<circle cx="${44 + (i % 5) * 28}" cy="${68 + Math.floor(i / 5) * 28}" r="9" fill="#F25C54"/>` : ''}`).join('')}</svg>`,
  },
];

export const PUZZLE_ROUNDS = 3;
export const getPuzzleCard = (id) => puzzleCards.find((c) => c.id === id) || puzzleCards[0];
