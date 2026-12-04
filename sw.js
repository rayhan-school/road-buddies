// Offline support. Bump VERSION whenever files change so devices pick up the update.
// tests/pwa.test.js checks that every file under src/ and styles/ is listed in PRECACHE.
const VERSION = 'rb-v40';
const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'styles/main.css',
  'src/audio/music.js',
  'src/audio/sound.js',
  'src/audio/speech.js',
  'src/data/branding.js',
  'src/data/characters.js',
  'src/data/colors.js',
  'src/data/cups.js',
  'src/data/difficulty.js',
  'src/data/i18n/ar.js',
  'src/data/i18n/en.js',
  'src/data/i18n/index.js',
  'src/data/mazes.js',
  'src/data/packs/index.js',
  'src/data/packs/pack1.js',
  'src/data/placement.js',
  'src/data/puzzles.js',
  'src/data/racers.js',
  'src/data/rewards.js',
  'src/data/shapes.js',
  'src/data/sounds.js',
  'src/data/stickers.js',
  'src/data/themes/cars.js',
  'src/data/themes/index.js',
  'src/data/themes/raceThemes.js',
  'src/engine/dots.js',
  'src/engine/input.js',
  'src/engine/loop.js',
  'src/engine/particles.js',
  'src/engine/road.js',
  'src/engine/world.js',
  'src/games/art.js',
  'src/games/colorByCode/colorScreen.js',
  'src/games/colorByCode/coloring.js',
  'src/games/colorByCode/hive.js',
  'src/games/colorByCode/pictures.js',
  'src/games/maze/linkGen.js',
  'src/games/maze/linkScreen.js',
  'src/games/maze/mazeGen.js',
  'src/games/maze/mazeScreen.js',
  'src/games/maze/runGen.js',
  'src/games/maze/runScreen.js',
  'src/games/puzzles/colorCode.js',
  'src/games/puzzles/fillFrame.js',
  'src/games/puzzles/numberBonds.js',
  'src/games/puzzles/puzzleScreens.js',
  'src/games/puzzles/robotAdds.js',
  'src/games/puzzles/secretPictures.js',
  'src/games/puzzles/shapeCode.js',
  'src/games/puzzles/tiles.js',
  'src/games/race/cars.js',
  'src/games/race/cupScreen.js',
  'src/games/race/pitStop.js',
  'src/games/race/raceResults.js',
  'src/games/race/raceScreen.js',
  'src/games/race/raceWorld.js',
  'src/games/registry.js',
  'src/games/shapes/hunt.js',
  'src/games/shapes/pattern.js',
  'src/games/shapes/shadow.js',
  'src/games/shapes/sort.js',
  'src/main.js',
  'src/math/distractors.js',
  'src/math/generator.js',
  'src/math/mastery.js',
  'src/math/rng.js',
  'src/save/store.js',
  'src/ui/chrome.js',
  'src/ui/confetti.js',
  'src/ui/dom.js',
  'src/ui/dotsSvg.js',
  'src/ui/drag.js',
  'src/ui/draw.js',
  'src/ui/icons.js',
  'src/ui/numberPad.js',
  'src/ui/popCoach.js',
  'src/ui/screens/adult.js',
  'src/ui/screens/adultGate.js',
  'src/ui/screens/album.js',
  'src/ui/screens/home.js',
  'src/ui/screens/levels.js',
  'src/ui/screens/map.js',
  'src/ui/screens/newProfile.js',
  'src/ui/screens/play.js',
  'src/ui/screens/presents.js',
  'src/ui/screens/profiles.js',
  'src/ui/screens/results.js',
  'src/ui/shapes.js',
  'src/ui/signboard.js',
  'src/ui/tenframe.js',
  'assets/branding/icon-192.png',
  'assets/branding/icon-512.png',
];
// Logos are optional (the game shows a text panel without them), so they are cached when present.
const OPTIONAL = [
  'assets/branding/enrich-program-logo.png',
  'assets/branding/rayhan-school-logo.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(PRECACHE);
    await Promise.all(OPTIONAL.map((u) => cache.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});

// Cache first (works offline), then refresh the cached copy in the background.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match('index.html') : null);
    const network = fetch(req).then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    if (cached) { event.waitUntil(network); return cached; }
    return (await network) || new Response('', { status: 504, statusText: 'Offline' });
  })());
});
