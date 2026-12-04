import { star } from '../ui/draw.js';

// Car decorations. A wide mix so every child finds favourites: sparkly, cute, sporty, wild, funny.
// None are labelled for any group of children; everyone sees all of them.
// slot: one decoration per slot can be worn at a time (paint, sticker, top, head, face).
// draw(ctx, w): paints it on the player's car seen from behind, (0,0) = bottom centre, w = car width
// (same geometry as themes/cars.js).
const geo = (w) => {
  const h = w * 0.62, fs = w * 0.62;
  return { h, bodyTop: -h * 0.82, headTop: -h * 0.82 - fs * 0.78, headCy: -h * 0.82 - fs * 0.3, fs };
};
const heart = (ctx, x, y, s, fill) => {
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  ctx.fill();
};
const flower = (ctx, x, y, s, petal, mid = '#FFD43B') => {
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; ctx.beginPath(); ctx.arc(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.45, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = mid; ctx.beginPath(); ctx.arc(x, y, s * 0.38, 0, Math.PI * 2); ctx.fill();
};
const outline = (ctx, w) => { ctx.strokeStyle = '#2B2140'; ctx.lineWidth = Math.max(1.5, w * 0.012); };

export const carExtras = [
  // ---- paint (on the body)
  { id: 'stripes', name: 'Racing stripes', slot: 'paint', draw(ctx, w) {
    const g = geo(w); ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.fillRect(-w * 0.1, g.bodyTop, w * 0.06, g.h * 0.52); ctx.fillRect(w * 0.04, g.bodyTop, w * 0.06, g.h * 0.52);
  } },
  { id: 'rainbow', name: 'Rainbow paint', slot: 'paint', draw(ctx, w) {
    const g = geo(w); ['#FF6B6B', '#FFD43B', '#69DB7C', '#4DABF7', '#B983FF'].forEach((c, i) => {
      ctx.fillStyle = c; ctx.fillRect(-w * 0.4, g.bodyTop + g.h * (0.06 + i * 0.05), w * 0.8, g.h * 0.045);
    });
  } },
  { id: 'flames', name: 'Flame paint', slot: 'paint', draw(ctx, w) {
    const g = geo(w), y = g.bodyTop + g.h * 0.42;
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#FF922B'; ctx.beginPath(); ctx.moveTo(sx * w * 0.46, y);
      for (let i = 0; i < 4; i++) { ctx.lineTo(sx * w * (0.4 - i * 0.07), y - g.h * (0.22 + (i % 2) * 0.12)); ctx.lineTo(sx * w * (0.37 - i * 0.07), y); }
      ctx.closePath(); ctx.fill();
    }
  } },
  { id: 'lightning', name: 'Lightning stripe', slot: 'paint', draw(ctx, w) {
    const g = geo(w), y = g.bodyTop + g.h * 0.12;
    ctx.fillStyle = '#FFE066'; outline(ctx, w); ctx.beginPath();
    ctx.moveTo(-w * 0.4, y + g.h * 0.12); ctx.lineTo(-w * 0.12, y); ctx.lineTo(-w * 0.06, y + g.h * 0.12); ctx.lineTo(w * 0.4, y + g.h * 0.02);
    ctx.lineTo(w * 0.08, y + g.h * 0.24); ctx.lineTo(w * 0.02, y + g.h * 0.13); ctx.closePath(); ctx.fill(); ctx.stroke();
  } },
  { id: 'dots', name: 'Polka dots', slot: 'paint', draw(ctx, w) {
    const g = geo(w); ctx.fillStyle = 'rgba(255,255,255,.85)';
    [[-0.34, 0.12], [-0.18, 0.3], [0, 0.1], [0.18, 0.3], [0.34, 0.12], [-0.3, 0.42], [0.3, 0.42]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(x * w, g.bodyTop + y * g.h, w * 0.03, 0, Math.PI * 2); ctx.fill();
    });
  } },
  // ---- sticker (one big sticker on the back)
  { id: 'starDecal', name: 'Big star', slot: 'sticker', draw(ctx, w) { const g = geo(w); star(ctx, 0, g.bodyTop + g.h * 0.2, w * 0.1, '#FFD43B', '#E59F00'); } },
  { id: 'heartSticker', name: 'Heart', slot: 'sticker', draw(ctx, w) { const g = geo(w); heart(ctx, 0, g.bodyTop + g.h * 0.2, w * 0.07, '#FF6B9A'); } },
  { id: 'flowerSticker', name: 'Flower', slot: 'sticker', draw(ctx, w) { const g = geo(w); flower(ctx, 0, g.bodyTop + g.h * 0.2, w * 0.08, '#FFFFFF'); } },
  { id: 'butterfly', name: 'Butterfly', slot: 'sticker', draw(ctx, w) {
    const g = geo(w), y = g.bodyTop + g.h * 0.2, s = w * 0.07;
    ctx.fillStyle = '#B983FF';
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * s * 0.9, y - s * 0.3, s * 0.85, s * 0.6, sx * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(sx * s * 0.7, y + s * 0.5, s * 0.55, s * 0.45, -sx * 0.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#2B2140'; ctx.beginPath(); ctx.ellipse(0, y, s * 0.18, s * 0.9, 0, 0, Math.PI * 2); ctx.fill();
  } },
  { id: 'smiley', name: 'Smiley', slot: 'sticker', draw(ctx, w) {
    const g = geo(w), y = g.bodyTop + g.h * 0.2, s = w * 0.075;
    ctx.fillStyle = '#FFD43B'; outline(ctx, w); ctx.beginPath(); ctx.arc(0, y, s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2B2140'; ctx.beginPath(); ctx.arc(-s * 0.35, y - s * 0.2, s * 0.12, 0, Math.PI * 2); ctx.arc(s * 0.35, y - s * 0.2, s * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, y + s * 0.05, s * 0.5, 0.2, Math.PI - 0.2); ctx.stroke();
  } },
  { id: 'paw', name: 'Paw print', slot: 'sticker', draw(ctx, w) {
    const g = geo(w), y = g.bodyTop + g.h * 0.22, s = w * 0.05; ctx.fillStyle = '#2B2140';
    ctx.beginPath(); ctx.ellipse(0, y + s * 0.4, s * 0.8, s * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    [[-0.9, -0.4], [-0.35, -0.95], [0.35, -0.95], [0.9, -0.4]].forEach(([x, yy]) => { ctx.beginPath(); ctx.arc(x * s, y + yy * s, s * 0.3, 0, Math.PI * 2); ctx.fill(); });
  } },
  // ---- top (on the roof / boot)
  { id: 'spoiler', name: 'Spoiler wing', slot: 'top', draw(ctx, w) {
    const g = geo(w); ctx.fillStyle = '#2B2140';
    ctx.fillRect(-w * 0.36, g.bodyTop - w * 0.1, w * 0.04, w * 0.1); ctx.fillRect(w * 0.32, g.bodyTop - w * 0.1, w * 0.04, w * 0.1);
    ctx.beginPath(); ctx.roundRect(-w * 0.46, g.bodyTop - w * 0.15, w * 0.92, w * 0.07, w * 0.03); ctx.fill();
  } },
  { id: 'flag', name: 'Checkered flag', slot: 'top', draw(ctx, w) {
    const g = geo(w); const px = w * 0.4, top = g.bodyTop - w * 0.45;
    ctx.strokeStyle = '#5B5070'; ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.beginPath(); ctx.moveTo(px, g.bodyTop); ctx.lineTo(px, top); ctx.stroke();
    const s = w * 0.05;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { ctx.fillStyle = (r + c) % 2 ? '#2B2140' : '#fff'; ctx.fillRect(px + c * s, top + r * s, s, s); }
  } },
  { id: 'bow', name: 'Big bow', slot: 'top', draw(ctx, w) {
    const g = geo(w), x = w * 0.3, y = g.bodyTop - w * 0.02, s = w * 0.08;
    ctx.fillStyle = '#FF6B9A'; outline(ctx, w);
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sx * s * 1.3, y - s * 0.8); ctx.lineTo(x + sx * s * 1.3, y + s * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(x, y, s * 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } },
  { id: 'balloon', name: 'Balloon', slot: 'top', draw(ctx, w) {
    const g = geo(w), x = -w * 0.38, top = g.bodyTop - w * 0.55;
    ctx.strokeStyle = '#5B5070'; ctx.lineWidth = Math.max(1, w * 0.008); ctx.beginPath(); ctx.moveTo(x, g.bodyTop); ctx.quadraticCurveTo(x - w * 0.05, top + w * 0.25, x, top + w * 0.1); ctx.stroke();
    ctx.fillStyle = '#4DABF7'; ctx.beginPath(); ctx.ellipse(x, top, w * 0.08, w * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(x - w * 0.025, top - w * 0.03, w * 0.02, w * 0.03, 0, 0, Math.PI * 2); ctx.fill();
  } },
  { id: 'sharkFin', name: 'Shark fin', slot: 'top', draw(ctx, w) {
    const g = geo(w); ctx.fillStyle = '#74C0FC'; outline(ctx, w);
    ctx.beginPath(); ctx.moveTo(w * 0.2, g.bodyTop + 1); ctx.quadraticCurveTo(w * 0.3, g.bodyTop - w * 0.25, w * 0.42, g.bodyTop - w * 0.28); ctx.quadraticCurveTo(w * 0.36, g.bodyTop - w * 0.1, w * 0.4, g.bodyTop + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
  } },
  { id: 'antenna', name: 'Robot antenna', slot: 'top', draw(ctx, w) {
    const g = geo(w), x = -w * 0.34, top = g.bodyTop - w * 0.32;
    ctx.strokeStyle = '#868E96'; ctx.lineWidth = Math.max(2, w * 0.018);
    ctx.beginPath(); ctx.moveTo(x, g.bodyTop); ctx.lineTo(x, top); ctx.stroke();
    ctx.fillStyle = '#FA5252'; ctx.beginPath(); ctx.arc(x, top, w * 0.035, 0, Math.PI * 2); ctx.fill();
  } },
  // ---- head (on the buddy)
  { id: 'cap', name: 'Racing cap', slot: 'head', draw(ctx, w) {
    const g = geo(w); ctx.fillStyle = '#E63946';
    ctx.beginPath(); ctx.ellipse(0, g.headTop + g.fs * 0.2, g.fs * 0.32, g.fs * 0.18, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(-g.fs * 0.32, g.headTop + g.fs * 0.18, g.fs * 0.64, g.fs * 0.05);
    star(ctx, 0, g.headTop + g.fs * 0.1, g.fs * 0.07, '#FFD43B');
  } },
  { id: 'crown', name: 'Golden crown', slot: 'head', draw(ctx, w) {
    const g = geo(w); const y = g.headTop + g.fs * 0.16, s = g.fs * 0.24;
    ctx.fillStyle = '#FFD43B'; ctx.strokeStyle = '#E59F00'; ctx.lineWidth = Math.max(1.5, w * 0.012);
    ctx.beginPath(); ctx.moveTo(-s, y); ctx.lineTo(-s, y - s * 0.8); ctx.lineTo(-s * 0.5, y - s * 0.4); ctx.lineTo(0, y - s);
    ctx.lineTo(s * 0.5, y - s * 0.4); ctx.lineTo(s, y - s * 0.8); ctx.lineTo(s, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  } },
  { id: 'partyHat', name: 'Party hat', slot: 'head', draw(ctx, w) {
    const g = geo(w), y = g.headTop + g.fs * 0.18, s = g.fs * 0.2;
    ctx.fillStyle = '#69DB7C'; outline(ctx, w);
    ctx.beginPath(); ctx.moveTo(-s, y); ctx.lineTo(0, y - s * 2.2); ctx.lineTo(s, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD43B'; ctx.beginPath(); ctx.arc(0, y - s * 2.2, s * 0.3, 0, Math.PI * 2); ctx.fill();
  } },
  { id: 'flowerCrown', name: 'Flower crown', slot: 'head', draw(ctx, w) {
    const g = geo(w), y = g.headTop + g.fs * 0.14;
    ['#FF8FAB', '#FFFFFF', '#B983FF', '#FFFFFF', '#FF8FAB'].forEach((c, i) => flower(ctx, (i - 2) * g.fs * 0.14, y + Math.abs(i - 2) * g.fs * 0.03, g.fs * 0.07, c));
  } },
  { id: 'helmet', name: 'Space helmet', slot: 'head', draw(ctx, w) {
    const g = geo(w); ctx.strokeStyle = 'rgba(160,200,255,.95)'; ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.fillStyle = 'rgba(200,230,255,.25)'; ctx.beginPath(); ctx.arc(0, g.headCy, g.fs * 0.52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } },
  // ---- face
  { id: 'sunglasses', name: 'Cool sunglasses', slot: 'face', draw(ctx, w) {
    const g = geo(w); ctx.fillStyle = '#2B2140';
    const y = g.headCy - g.fs * 0.07;
    ctx.beginPath(); ctx.roundRect(-g.fs * 0.3, y, g.fs * 0.25, g.fs * 0.13, g.fs * 0.05); ctx.fill();
    ctx.beginPath(); ctx.roundRect(g.fs * 0.05, y, g.fs * 0.25, g.fs * 0.13, g.fs * 0.05); ctx.fill();
    ctx.fillRect(-g.fs * 0.06, y + g.fs * 0.03, g.fs * 0.12, g.fs * 0.03);
  } },
  { id: 'heartGlasses', name: 'Heart glasses', slot: 'face', draw(ctx, w) {
    const g = geo(w), y = g.headCy - g.fs * 0.02;
    heart(ctx, -g.fs * 0.17, y, g.fs * 0.1, '#FF6B9A'); heart(ctx, g.fs * 0.17, y, g.fs * 0.1, '#FF6B9A');
    ctx.fillStyle = '#FF6B9A'; ctx.fillRect(-g.fs * 0.06, y - g.fs * 0.03, g.fs * 0.12, g.fs * 0.03);
  } },
];

export const getExtra = (id) => carExtras.find((x) => x.id === id);
/** The next decoration the child has not unlocked yet (or null when they have them all). */
export const nextExtra = (owned = []) => carExtras.find((x) => !owned.includes(x.id)) || null;
/** Three different decorations to choose from: new ones first, from different kinds when possible. */
export function decorationChoices(owned = [], rng = { shuffle: (a) => a.slice().sort(() => Math.random() - 0.5) }) {
  const fresh = rng.shuffle(carExtras.filter((x) => !owned.includes(x.id)));
  const old = rng.shuffle(carExtras.filter((x) => owned.includes(x.id)));
  const out = [];
  for (const x of [...fresh, ...old]) {
    if (out.length === 3) break;
    if (out.some((o) => o.slot === x.slot) && [...fresh, ...old].filter((y) => !out.includes(y) && !out.some((o) => o.slot === y.slot)).length) continue;
    out.push(x);
  }
  for (const x of [...fresh, ...old]) { if (out.length === 3) break; if (!out.includes(x)) out.push(x); }
  return out;
}
