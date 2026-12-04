import { TUNING } from './world.js';
import { rrect } from '../ui/draw.js';
import { subClusters } from './dots.js';

// Pseudo-3D renderer. Reads world state, draws with the theme. Owns no game rules.
const K = 4;                // perspective constant
const BAND = 3;             // length of one road band (world units)
const GATE_COLORS = [
  { fill: '#FF8FAB', dark: '#C9547A' },
  { fill: '#FFD166', dark: '#C99A1E' },
  { fill: '#8EC5FF', dark: '#4C8BD0' },
];

export function createRenderer(canvas, theme) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, horizon = 0, baseY = 0, lane = 0, cx = 0;
  let hit = [];               // gate tap targets for this frame
  let carScreen = { x: 0, y: 0, w: 0 };
  const P = theme.palette;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    horizon = H * 0.43;
    baseY = H * 0.9;
    const roadHalf = Math.min(W * 0.34, H * 0.62);
    lane = (roadHalf * 2) / 3;
    cx = W / 2;
  }
  const scale = (d) => K / (K + Math.max(d, -K * 0.7));
  let curve = 0;           // current bend, set each frame from the road position (wavy road)
  const bend = (d) => (d > 0 ? curve * d * d * 0.0065 : 0);   // lanes of sideways shift at distance d (0 at the car)
  const proj = (lx, d) => { const s = scale(d); return { x: cx + (lx + bend(d)) * lane * s, y: horizon + (baseY - horizon) * s, s, u: lane * s }; };

  function quad(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill();
  }

  function drawRoad(s) {
    const phase = s.offset % BAND;
    for (let k = Math.ceil(TUNING.sceneryFar / BAND) + 1; k >= 0; k--) {
      const dN = k * BAND - phase - BAND, dF = dN + BAND;
      const n = proj(0, Math.max(dN, -2.6)), f = proj(0, dF);
      if (f.y >= H) continue;
      const odd = Math.floor((dN + s.offset) / BAND + 0.5) % 2 === 0;
      ctx.fillStyle = odd ? P.grassA : P.grassB;
      ctx.fillRect(0, f.y, W, n.y - f.y + 1);
      const ex = (lx, p) => cx + (lx + p.b) * lane * p.s;
      n.b = bend(Math.max(dN, 0)); f.b = bend(dF);
      // rumble strips + road
      quad(ex(-1.62, n), n.y, ex(1.62, n), n.y, ex(1.62, f), f.y, ex(-1.62, f), f.y, odd ? P.rumbleA : P.rumbleB);
      quad(ex(-1.5, n), n.y, ex(1.5, n), n.y, ex(1.5, f), f.y, ex(-1.5, f), f.y, odd ? P.road : P.roadB);
      if (odd) for (const lx of [-0.5, 0.5]) {
        quad(ex(lx - 0.035, n), n.y, ex(lx + 0.035, n), n.y, ex(lx + 0.035, f), f.y, ex(lx - 0.035, f), f.y, P.lane);
      }
    }
  }

  function drawGate(g, s, t, holding) {
    hit = [];
    const p = proj(0, g.d);
    if (p.y > H * 1.6) return;
    const u = p.u, gh = u * 1.45;
    for (let i = 0; i < 3; i++) {
      const lx = i - 1;
      const c = GATE_COLORS[i];
      const res = g.result;
      const chosen = (holding || (s.phase === 'pass' && !res)) && s.lane === lx;
      const isHit = res && res.lane === lx;
      const pulse = chosen ? 1 + 0.05 * Math.sin(t * 5) : 1; // ~0.8 Hz, far below 3 flashes/s
      const x = cx + lx * lane * p.s, y = p.y;
      const l = x - u * 0.47, r = x + u * 0.47;
      // posts
      ctx.fillStyle = c.dark;
      rrect(ctx, l - u * 0.05, y - gh, u * 0.1, gh, u * 0.03); ctx.fill();
      rrect(ctx, r - u * 0.05, y - gh, u * 0.1, gh, u * 0.03); ctx.fill();
      // banner
      ctx.fillStyle = isHit && res.correct ? '#FFE066' : c.fill;
      ctx.strokeStyle = c.dark; ctx.lineWidth = Math.max(1.5, u * 0.03);
      rrect(ctx, l - u * 0.06, y - gh - u * 0.12, r - l + u * 0.12, u * 0.24, u * 0.08); ctx.fill(); ctx.stroke();
      // answer disc (numbers) or pill (expressions like "8 + 5")
      const dy = y - gh * 0.6;
      const rad = u * 0.34 * pulse * (isHit && !res.correct ? 0.92 : 1);
      const label = String(g.values[i]);
      const font = (px) => `800 ${Math.round(px)}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
      let fontPx = rad * 1.25, halfW = rad;
      if (label.length > 2) {
        fontPx = rad * 0.82;
        ctx.font = font(fontPx);
        halfW = Math.min(u * 0.46, ctx.measureText(label).width / 2 + rad * 0.35);
        const maxText = (halfW - rad * 0.25) * 2;
        const wText = ctx.measureText(label).width;
        if (wText > maxText) fontPx *= maxText / wText;
      }
      const shape = (grow) => { ctx.beginPath(); ctx.roundRect(x - halfW * grow, dy - rad * grow, halfW * 2 * grow, rad * 2 * grow, rad * grow); };
      if (chosen) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; shape(1.28); ctx.fill(); }
      ctx.fillStyle = g.reveal === i ? '#E3F8EC' : '#FFFFFF';
      ctx.strokeStyle = g.reveal === i ? '#2F9E6B' : chosen ? '#2B2140' : c.dark;
      ctx.lineWidth = Math.max(2, u * (chosen || g.reveal === i ? 0.075 : 0.05));
      shape(1); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2B2140';
      ctx.font = font(fontPx);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, x, dy + rad * 0.06);
      // "you are here" chevron on the road (shape, not only colour)
      if (chosen && holding) {
        const cy2 = y + u * 0.12;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.moveTo(x - u * 0.16, cy2 + u * 0.12); ctx.lineTo(x, cy2); ctx.lineTo(x + u * 0.16, cy2 + u * 0.12); ctx.lineTo(x, cy2 + u * 0.06); ctx.closePath(); ctx.fill();
      }
      hit.push({ lane: lx, x0: l - u * 0.1, x1: r + u * 0.1, y0: y - gh - u * 0.2, y1: y + u * 0.2, cx: x, cy: dy, r: rad, w: halfW });
    }
  }

  function drawFinish(d, t) {
    const l = proj(-1.62, d), r = proj(1.62, d);
    const u = l.u, top = l.y - u * 1.9, hgt = u * 0.42;
    if (l.y > H * 1.8 || d < -3) return;
    ctx.fillStyle = '#5B5070';
    rrect(ctx, l.x - u * 0.08, top, u * 0.16, l.y - top, u * 0.05); ctx.fill();
    rrect(ctx, r.x - u * 0.08, top, u * 0.16, l.y - top, u * 0.05); ctx.fill();
    // checkered banner (pattern + shape, not colour alone)
    const cols = 16, cw = (r.x - l.x) / cols;
    for (let row = 0; row < 2; row++) for (let i = 0; i < cols; i++) {
      ctx.fillStyle = (i + row) % 2 ? '#2B2140' : '#FFFFFF';
      ctx.fillRect(l.x + i * cw, top + row * (hgt / 2), cw + 0.5, hgt / 2 + 0.5);
    }
    ctx.strokeStyle = '#2B2140'; ctx.lineWidth = Math.max(2, u * 0.03);
    ctx.strokeRect(l.x, top, r.x - l.x, hgt);
    // balloons
    ['#FF8FAB', '#FFD166', '#8EC5FF', '#9BE59B'].forEach((c, i) => {
      const bx = i < 2 ? l.x - u * (0.25 + i * 0.3) : r.x + u * (0.25 + (i - 2) * 0.3);
      const by = top - u * 0.2 + Math.sin(t * 2 + i) * u * 0.05;
      ctx.strokeStyle = '#5B5070'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bx, by + u * 0.2); ctx.lineTo(i < 2 ? l.x : r.x, top + hgt); ctx.stroke();
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(bx, by, u * 0.15, u * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    });
  }

  let signHits = [];
  // dice patterns in a unit square for 1-5 dots
  const DICE = {
    1: [[0.5, 0.5]], 2: [[0.25, 0.25], [0.75, 0.75]], 3: [[0.2, 0.2], [0.5, 0.5], [0.8, 0.8]],
    4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]], 5: [[0.22, 0.22], [0.78, 0.22], [0.5, 0.5], [0.22, 0.78], [0.78, 0.78]],
  };
  let popHint = null;   // while a child is learning "pop the dots": the target, so the right signs glow
  function drawSign(sc, p, t) {
    if (sc.popped && t - sc.popped > 0.5) return;
    const hinted = popHint !== null && !sc.popped && sc.value === popHint && sc.d > 1.5;
    const u = p.u, post = u * 0.8;
    const groups = (sc.groups || [sc.value, 0]).filter((g) => g > 0);
    const box = u * (groups.length > 2 ? 0.27 : 0.34), gap = u * 0.06, pad = u * 0.06;
    const sub = box * 0.82, subGap = box * 0.1;   // a big group = two small dice patterns close together
    const widths = groups.map((g) => (g > 5 ? sub * 2 + subGap : box));
    const bw = widths.reduce((a, b) => a + b, 0) + (groups.length - 1) * gap + pad * 2, bh = box + pad * 2;
    const wob = sc.wobble && t - sc.wobble < 0.4 ? Math.sin((t - sc.wobble) * 40) * 0.15 : 0;
    const grow = sc.popped ? 1 + (t - sc.popped) * 2 : 1;
    ctx.save();
    ctx.globalAlpha = sc.popped ? Math.max(0, 1 - (t - sc.popped) * 2) : 1;
    ctx.translate(p.x, p.y); ctx.rotate(wob);
    ctx.fillStyle = '#8A93A3'; ctx.fillRect(-u * 0.03, -post, u * 0.06, post);
    ctx.translate(0, -post - bh / 2); ctx.scale(grow, grow);
    if (hinted) {   // a soft pulsing glow says "tap me"
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      ctx.save();
      ctx.fillStyle = `rgba(255, 212, 59, ${0.45 + 0.35 * pulse})`;
      const gl = u * (0.1 + 0.05 * pulse);
      ctx.beginPath(); ctx.roundRect(-bw / 2 - gl, -bh / 2 - gl, bw + gl * 2, bh + gl * 2, bh * 0.4); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#2B2140'; ctx.lineWidth = Math.max(2, u * 0.035);
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh * 0.25); ctx.fill(); ctx.stroke();
    // each group sits in its own little box, so "2 and 3" can be seen at a glance
    let gx = -bw / 2 + pad;
    groups.forEach((g, i) => {
      const gw = widths[i], gy = -box / 2;
      if (i > 0) { ctx.strokeStyle = '#C9C3D9'; ctx.lineWidth = Math.max(1, u * 0.015); ctx.beginPath(); ctx.moveTo(gx - gap / 2, gy + box * 0.1); ctx.lineTo(gx - gap / 2, gy + box * 0.9); ctx.stroke(); }
      const dot = ['#F25C54', '#3A86FF', '#2F9E6B', '#E07A1F'][i % 4];
      const tint = ['#FDE7E5', '#E2EEFF', '#E0F4EA', '#FCEBDC'][i % 4];
      // one "die": a light square with a dice pattern, so each small cluster reads as one unit
      const die = (x, y, size, n) => {
        ctx.fillStyle = tint; ctx.beginPath(); ctx.roundRect(x, y, size, size, size * 0.2); ctx.fill();
        ctx.fillStyle = dot;
        for (const [dx, dy] of DICE[n] || []) { ctx.beginPath(); ctx.arc(x + dx * size, y + dy * size, size * 0.13, 0, Math.PI * 2); ctx.fill(); }
      };
      if (g > 5) subClusters(g).forEach((c, j) => die(gx + j * (sub + subGap), gy + (box - sub) / 2, sub, c));   // 8 = 4 + 4
      else die(gx, gy, box, g);
      gx += gw + gap;
    });
    if (hinted) {   // a hand tapping the sign
      const tap = Math.abs(Math.sin(t * 4));
      const fs = Math.max(22, u * 0.55);
      ctx.font = `${fs}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('\u{1F446}', bw * 0.18, bh * 0.15 + tap * u * 0.12);
    }
    ctx.restore();
    if (!sc.popped && sc.d > 1.5) signHits.push({ sc, x0: p.x - bw * 0.7, x1: p.x + bw * 0.7, y0: p.y - post - bh * 1.3, y1: p.y - post + bh * 0.3 });
  }

  function drawFriend(img, x, y, u, bob) {
    if (!img) return;
    const hgt = u * 1.25, wid = (hgt * 120) / 190;
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(x, y, wid * 0.4, u * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(img, x - wid / 2, y - hgt - bob, wid, hgt);
  }

  return {
    resize,
    get size() { return { W, H }; },
    get car() { return carScreen; },
    proj,
    /** A number sign under the finger (tap a little generously), or null. */
    get signs() { return signHits; },
    signAt(x, y) { const hit = signHits.find((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1); return hit ? hit.sc : null; },
    hitTest(x, y) { return hit.find((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1)?.lane ?? null; },
    gateDisc(laneX) { return hit.find((b) => b.lane === laneX) || null; },

    draw(s, { faceImg, accent, accentDark, friendImgs, reduced, effects, sprites: sprites2, carExtra, crowd, popHint: hint = null }) {
      const t = s.t;
      popHint = hint;
      ctx.clearRect(0, 0, W, H);
      theme.background.sky(ctx, W, horizon, t, reduced, P);
      // gentle waves: the bend changes slowly as you drive (calmer when motion is reduced)
      curve = (Math.sin(s.offset / 34) * 0.75 + Math.sin(s.offset / 13 + 1) * 0.25) * (reduced ? 0.4 : 1);
      theme.background.hills(ctx, W, horizon, -s.carX * 40 - curve * 160, P);
      drawRoad(s);

      // collect sprites and draw far -> near
      const sprites = [];
      signHits = [];
      for (const sc of s.scenery) sprites.push({ d: sc.d, draw: () => {
        const p = proj(sc.x, sc.d);
        if (p.y < horizon - 2 || p.x < -p.u * 2 || p.x > W + p.u * 2) return;
        if (sc.kind === 'friend') {
          if (sc.d < 1.2) return;   // too close: would cover the screen edge
          const imgs = crowd?.[sc.who % (crowd.length || 1)];
          if (imgs) drawFriend(imgs[Math.floor(t * 2 + sc.who) % 2 ? 'wave' : 'cheer'] || imgs.idle, p.x, p.y, p.u * 0.75, reduced ? 0 : Math.abs(Math.sin(t * 4 + sc.who)) * p.u * 0.06);
          return;
        }
        if (sc.kind === 'sign') { drawSign(sc, p, t); return; }
        theme.scenery.find((k) => k.type === sc.kind)?.draw(ctx, p.x, p.y, p.u);
      } });
      const g = s.gate;
      if (g) {
        const holding = s.phase === 'hold';
        sprites.push({ d: g.d, draw: () => drawGate(g, s, t, holding) });
        if (friendImgs?.length) {
          friendImgs.forEach((imgs, i) => {
            const side = i === 0 ? -1 : 1;
            const fd = g.d + 0.4;
            sprites.push({ d: fd, draw: () => {
              const p = proj(side * 2.35, fd);
              const mood = s.friendsMood;
              const wavePose = Math.floor(t * 2.2 + i) % 2 ? 'wave' : 'idle';
              const pose = mood === 'cheer' ? 'cheer' : mood === 'idle' ? 'idle' : wavePose;
              const bob = mood === 'cheer' && !reduced ? Math.abs(Math.sin(t * 7 + i)) * p.u * 0.25 : 0;
              drawFriend(imgs[pose], p.x, p.y, p.u, bob);
            } });
          });
        }
      } else hit = [];
      if (s.finishD !== null && s.finishD !== undefined) sprites.push({ d: s.finishD, draw: () => drawFinish(s.finishD, t) });
      // the player's car
      sprites.push({ d: 0.01, draw: () => {
        const p = proj(s.carX, 0);
        const w = lane * 0.9;
        const tilt = Math.max(-0.12, Math.min(0.12, (s.lane - s.carX) * 0.25));
        const bob = (s.speed > 0.5 && !reduced ? Math.sin(t * 18) * 1.2 : 0) - (s.jump ? Math.sin(s.jump * Math.PI) * w * 0.45 : 0);
        carScreen = { x: p.x, y: p.y, w };
        theme.vehicle(ctx, { x: p.x, y: p.y, w, accent, accentDark, faceImg, tilt, bob });
        carExtra?.(ctx, { x: p.x, y: p.y + bob, w, tilt, t });
      } });
      // game-specific sprites (e.g. rival cars) take part in the same far -> near sort
      for (const sp of sprites2 || []) sprites.push({ d: sp.d, draw: () => sp.draw(ctx, proj, t) });
      sprites.sort((a, b) => b.d - a.d).forEach((sp) => sp.draw());
      effects?.draw(ctx);
    },
  };
}
