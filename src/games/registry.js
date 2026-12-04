import { gameArt } from './art.js';

// Every game in the hub. Adding a game = one entry here plus its own folder; no other game changes.
//   id:        save key for stars and level
//   aboutKey / targetKey: one line on what the game is and what it practises (shown on the home card)
//   levels:    true -> uses the shared Easy / Medium / Hard config (data/difficulty.js) and the level picker
//   ready:     false shows the card with a "coming soon" badge
//   open(app): what happens when the card is tapped
//   start(app, { difficulty, step }): starts a round (games with levels)
export const games = [
  { id: 'roadBuddies', nameKey: 'game.roadBuddies', aboutKey: 'about.roadBuddies', targetKey: 'target.roadBuddies', art: gameArt.roadBuddies, ready: true, levels: false, open: (app) => app.go('map') },
  { id: 'race', nameKey: 'game.race', aboutKey: 'about.race', targetKey: 'target.race', art: gameArt.race, ready: true, levels: true,
    start: (app, { difficulty, step }) => app.go('raceCup', { difficulty, step }) },
  { id: 'maze', nameKey: 'game.maze', aboutKey: 'about.maze', targetKey: 'target.maze', art: gameArt.maze, ready: true, levels: true,
    open: (app) => app.go('mazeHome') },
  { id: 'puzzles', nameKey: 'game.puzzles', aboutKey: 'about.puzzles', targetKey: 'target.puzzles', art: gameArt.puzzles, ready: true, levels: true,
    open: (app) => app.go('puzzleHome') },
  { id: 'shapes', nameKey: 'game.shapes', aboutKey: 'about.shapes', targetKey: 'target.shapes', art: gameArt.shapes, ready: true, levels: true,
    open: (app) => app.go('shapesHome') },
  { id: 'colorByCode', nameKey: 'game.colorByCode', aboutKey: 'about.colorByCode', targetKey: 'target.colorByCode', art: gameArt.colorByCode, ready: true, levels: true,
    start: (app, { difficulty, step }) => app.go('colorPick', { difficulty, step }) },
];

export const getGame = (id) => games.find((g) => g.id === id);
export function openGame(app, game) {
  if (game.open) game.open(app);           // games with their own first screen (Road Buddies map, Maze cards)
  else app.go('levels', { gameId: game.id });
}
