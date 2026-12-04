// Maze & smart puzzles. Each card is one kind of puzzle; children pick a card, then Easy / Medium / Hard,
// then one of 3 puzzles (each a little bigger). Pure data: add a puzzle by adding a card.
//   mode:   'path' (Follow the Road) | 'chain' (Hop Along) | 'target' (Find the Number) | 'match' (Dot Match)
//           | 'link' (Link the Shapes) | 'run' (Maze Run: a wall maze with numbered exits)
//   levels: board size and options per level. dots: true = dots instead of numbers (for the youngest).
//   art:    a small picture so parents can see what the puzzle is.
//   aboutKey / skillKey: one line for parents.
const tile = (x, y, fill, text = '') => `<rect x="${x}" y="${y}" width="34" height="34" rx="7" fill="${fill}" stroke="#2B2140" stroke-width="3"/>${text ? `<text x="${x + 17}" y="${y + 24}" text-anchor="middle" font-size="17" font-weight="800" font-family="Trebuchet MS,sans-serif" fill="#2B2140">${text}</text>` : ''}`;
const dot = (x, y, c = '#F25C54') => `<circle cx="${x}" cy="${y}" r="4.5" fill="${c}"/>`;

export const mazeKinds = [
  {
    id: 'road', mode: 'path', nameKey: 'mz.road', aboutKey: 'mz.road.about', skillKey: 'mz.road.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#E7F8EE"/>
      <path d="M45 45 H155 V100" stroke="#8A93A3" stroke-width="10" fill="none"/>
      ${tile(26, 26, '#FFE066', '2+1')}${tile(138, 26, '#fff', '')}${tile(138, 82, '#fff', '')}
      <circle cx="96" cy="45" r="14" fill="#fff" stroke="#2B2140" stroke-width="3"/><text x="96" y="51" text-anchor="middle" font-size="16" font-weight="900" font-family="Trebuchet MS,sans-serif">3</text>
      <path d="M150 98 V120" stroke="#2B2140" stroke-width="3"/><path d="M150 98 L166 103 L150 108Z" fill="#E63946"/></svg>`,
    levels: { easy: { rows: 3, cols: 3, dots: true }, medium: { rows: 3, cols: 4 }, hard: { rows: 4, cols: 4 } },
  },
  {
    id: 'hop', mode: 'chain', nameKey: 'mz.hop', aboutKey: 'mz.hop.about', skillKey: 'mz.hop.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#E3F4FF"/>
      ${tile(20, 70, '#FFE066', '2')}${tile(83, 70, '#fff', '4')}${tile(146, 70, '#fff', '5')}
      <path d="M40 62 Q70 22 100 62" stroke="#2F9E6B" stroke-width="4" fill="none"/><path d="M93 56 L100 64 L91 66" stroke="#2F9E6B" stroke-width="4" fill="none"/>
      <rect x="52" y="14" width="40" height="26" rx="10" fill="#2F9E6B"/><text x="72" y="33" text-anchor="middle" font-size="17" font-weight="900" fill="#fff" font-family="Trebuchet MS,sans-serif">+2</text></svg>`,
    levels: { easy: { rows: 3, cols: 3, jump: 2, max: 10 }, medium: { rows: 3, cols: 4, jump: 4, max: 15 }, hard: { rows: 4, cols: 4, jump: 9, max: 20, tens: true } },
  },
  {
    id: 'find', mode: 'target', nameKey: 'mz.find', aboutKey: 'mz.find.about', skillKey: 'mz.find.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#FFF3D6"/>
      <rect x="14" y="14" width="46" height="34" rx="10" fill="#FFD43B" stroke="#2B2140" stroke-width="3"/><text x="37" y="38" text-anchor="middle" font-size="20" font-weight="900" font-family="Trebuchet MS,sans-serif">4</text>
      ${tile(76, 14, '#FFE066')}${dot(86, 24)}${dot(100, 24)}${dot(86, 38)}${dot(100, 38)}
      ${tile(120, 14, '#fff')}${dot(137, 31, '#3A86FF')}${dot(130, 24, '#3A86FF')}
      ${tile(76, 58, '#FFE066')}${dot(86, 68)}${dot(100, 68)}${dot(86, 82)}${dot(100, 82)}
      ${tile(120, 58, '#fff')}${dot(130, 68, '#3A86FF')}${dot(144, 82, '#3A86FF')}${dot(137, 75, '#3A86FF')}
      ${tile(76, 102 - 6, '#FFE066')}</svg>`,
    levels: { easy: { rows: 3, cols: 3, dots: true }, medium: { rows: 4, cols: 4 }, hard: { rows: 4, cols: 5, changeTarget: true } },
  },
  {
    id: 'match', mode: 'match', nameKey: 'mz.match', aboutKey: 'mz.match.about', skillKey: 'mz.match.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#F0E8FF"/>
      <rect x="14" y="48" width="40" height="34" rx="10" fill="#8E5CD9"/><text x="34" y="72" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" font-family="Trebuchet MS,sans-serif">3</text>
      <path d="M58 65 H74" stroke="#2B2140" stroke-width="3"/><path d="M70 59 L78 65 L70 71" stroke="#2B2140" stroke-width="3" fill="none"/>
      ${tile(84, 48, '#FFE066')}${dot(92, 56)}${dot(101, 65)}${dot(110, 74)}
      ${tile(128, 48, '#fff')}${dot(138, 58, '#3A86FF')}${dot(152, 72, '#3A86FF')}
      ${tile(128, 92 - 2, '#fff')}${dot(145, 107, '#3A86FF')}</svg>`,
    levels: { easy: { rows: 3, cols: 3, max: 5 }, medium: { rows: 3, cols: 4, max: 10 }, hard: { rows: 4, cols: 4, max: 10 } },
  },
  {
    id: 'link', mode: 'link', nameKey: 'mz.link', aboutKey: 'mz.link.about', skillKey: 'mz.link.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#FFE9F0"/>
      ${[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => `<rect x="${42 + c * 30}" y="${8 + r * 29}" width="30" height="29" fill="#fff" stroke="#D9D1E8" stroke-width="2"/>`).join('')).join('')}
      <path d="M57 22 V109" stroke="#F03E3E" stroke-width="8" stroke-linecap="round"/><path d="M87 22 H147 V80" stroke="#1C7ED6" stroke-width="8" stroke-linecap="round" fill="none"/>
      <circle cx="57" cy="22" r="10" fill="#F03E3E" stroke="#2B2140" stroke-width="2.5"/><circle cx="57" cy="109" r="10" fill="#F03E3E" stroke="#2B2140" stroke-width="2.5"/>
      <rect x="78" y="13" width="18" height="18" rx="3" fill="#1C7ED6" stroke="#2B2140" stroke-width="2.5"/><rect x="138" y="71" width="18" height="18" rx="3" fill="#1C7ED6" stroke="#2B2140" stroke-width="2.5"/></svg>`,
    levels: { easy: { size: 4, pairs: 2 }, medium: { size: 5, pairs: 3 }, hard: { size: 5, pairs: 4 } },
  },
  {
    id: 'run', mode: 'run', nameKey: 'mz.run', aboutKey: 'mz.run.about', skillKey: 'mz.run.skill',
    art: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect width="200" height="130" rx="18" fill="#FFF0E0"/>
      <rect x="14" y="14" width="120" height="102" fill="#FFFDF5"/>
      <path d="M14 14 H134 M14 14 V116 H134 M134 14 V34 M134 58 V116 M54 14 V54 M54 54 H94 M94 34 V94 M14 74 H54 M54 94 V116 M114 74 H134" stroke="#2B2140" stroke-width="5" stroke-linecap="round" fill="none"/>
      <polyline points="30,94 34,64 74,64 74,104 114,104 114,46 140,46" fill="none" stroke="#74C0FC" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="142" y="30" width="44" height="34" rx="9" fill="#FFE066" stroke="#2B2140" stroke-width="3"/><text x="164" y="55" text-anchor="middle" font-size="20" font-weight="900" font-family="Trebuchet MS,sans-serif">7</text>
      <rect x="142" y="78" width="44" height="34" rx="9" fill="#FFE066" stroke="#2B2140" stroke-width="3"/><text x="164" y="103" text-anchor="middle" font-size="20" font-weight="900" font-family="Trebuchet MS,sans-serif">5</text>
      <text x="74" y="10" text-anchor="middle" font-size="0">3+4</text>
      <rect x="20" y="84" width="22" height="14" rx="5" fill="#F25C54" stroke="#2B2140" stroke-width="2.5"/></svg>`,
    levels: { easy: { rows: 3, cols: 3, exits: 2 }, medium: { rows: 4, cols: 4, exits: 3 }, hard: { rows: 5, cols: 5, exits: 3 } },
  },
];

export const MAZES_PER_LEVEL = 3;
export const getMazeKind = (id) => mazeKinds.find((k) => k.id === id) || mazeKinds[0];
/** Board settings for one puzzle: the 3rd puzzle of a level is one column bigger. */
export function mazeConfig(kind, level, round = 0) {
  const base = kind.levels[level] || kind.levels.easy;
  return { mode: kind.mode, ...base, cols: base.cols + (round >= 2 ? 1 : 0) };
}
