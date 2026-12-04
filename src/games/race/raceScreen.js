import { h, iconButton, wait } from '../../ui/dom.js';
import { icons } from '../../ui/icons.js';
import { t } from '../../data/i18n/index.js';
import { characters, getCharacter, faceSvg, bodySvg } from '../../data/characters.js';
import { getColor } from '../../data/colors.js';
import { getDifficulty, typesAnswer } from '../../data/difficulty.js';
import { createNumberPad } from '../../ui/numberPad.js';
import { makeDraggable } from '../../ui/drag.js';
import { star as drawStar } from '../../ui/draw.js';
import { pickDotTarget, dotSign, isCombo } from '../../engine/dots.js';
import { dotSpeech } from '../../ui/screens/play.js';
import { getCup, RACES_PER_CUP } from '../../data/cups.js';
import { getRacer, pickLine } from '../../data/racers.js';
import { raceThemes } from '../../data/themes/raceThemes.js';
import { getExtra, nextExtra } from '../../data/rewards.js';
import { createRace, RACE } from './raceWorld.js';
import { drawRivalRear, racerSvg } from './cars.js';
import { pitStop } from './pitStop.js';
import { POPS_FOR_NITRO, popChipHtml, popChipLabel, popCoachSpeech, showPopCoach } from '../../ui/popCoach.js';
import { createRenderer } from '../../engine/road.js';
import { createInput } from '../../engine/input.js';
import { createLoop } from '../../engine/loop.js';
import { createParticles } from '../../engine/particles.js';
import { createRng } from '../../math/rng.js';
import { createSignboard, questionSpeech, answerSpeech } from '../../ui/signboard.js';
import { svgToImage } from '../../ui/draw.js';
import { sound } from '../../audio/sound.js';
import { speech } from '../../audio/speech.js';
import { music } from '../../audio/music.js';

const POSES = ['idle', 'wave', 'cheer'];
const FLAME = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 C30 14 38 18 38 30 A14 14 0 0 1 10 30 C10 22 16 18 18 10 C20 16 22 18 24 20 Z" fill="#FF8C1A" stroke="#2B2140" stroke-width="3" stroke-linejoin="round"/><path d="M24 22 C28 28 32 30 32 34 A8 8 0 0 1 16 34 C16 30 20 28 24 22Z" fill="#FFD43B"/></svg>`;
export const ordinal = (n) => t(`race.place${n}`);

/**
 * params: { difficulty, step (cup), race (0..2), players: [profileId, ...], turn, results }
 * With 2 players the tablet is passed between turns; each child's stars are saved to their own profile.
 */
export function raceScreen(app, params) {
  const { difficulty, step, race: raceIdx = 0, turn = 0, results = [] } = params;
  const players = params.players || [app.store.active()?.id];
  const profile = app.store.profiles().find((p) => p.id === players[turn]) || app.store.active();
  if (!profile) { queueMicrotask(() => app.go('home')); return { el: h('div.screen') }; }
  const diff = getDifficulty(difficulty);
  const stepCfg = { ...diff.steps[step], pitTotal: diff.pitStopTotal };
  const cup = getCup(difficulty, step);
  const theme = raceThemes[cup.theme] || raceThemes.sunny;
  const buddy = getCharacter(profile.animal);
  const color = getColor(profile.color);
  const rivals = cup.rivals.map(getRacer);
  const fans = characters.filter((c) => c.id !== buddy.id);
  const settings = app.store.settings;
  const reduced = app.reducedMotion();
  const calm = settings.calm;
  const showClock = diff.timer === 'optional' && settings.hardTimer;
  const rng = createRng();

  // ---------- DOM ----------
  const canvas = h('canvas.road', { 'aria-hidden': 'true' });
  const placeEl = h('div.race-place', { 'aria-live': 'polite' }, '');
  const clockEl = showClock ? h('div.race-clock', {}, '0:00') : null;
  const lapTrack = h('div.lap-track');
  const lapLabel = h('div.lap-label', { hidden: true });   // picture-only HUD for young children
  const lapBar = h('div.lap-bar', { 'aria-hidden': 'true' }, lapLabel, lapTrack);
  const popChip = h('div.pop-chip.race-pop', { 'aria-live': 'polite', hidden: true });
  const STAR_GOAL = { easy: 8, medium: 12, hard: 16 }[difficulty] || 8;
  const starChip = h('div.star-chip', { 'aria-label': t('race.stars') }, h('span.star-ico', { html: icons.star }), h('b', {}, '0'), h('span.star-bar', {}, h('span.star-fill')));
  const tray = h('div.answer-tray', { hidden: true });
  const handHint = h('div.drag-hint', { hidden: true, 'aria-hidden': 'true', html: '👆' });
  let hintShown = false;
  const hud = h('div.hud-left', {},
    iconButton(icons.home, t('btn.back'), () => app.go('raceCup', { difficulty, step }), 'chrome-btn'), placeEl, clockEl);
  const sign = createSignboard({ frames: 1, onSpeak: () => speakQuestion() });
  sign.setVisible(false);
  const chat = h('div.race-chat', { 'aria-live': 'polite' });
  const btnL = iconButton(icons.left, t('btn.left'), () => steer(-1), 'steer steer-left');
  const btnR = iconButton(icons.right, t('btn.right'), () => steer(1), 'steer steer-right');
  const btnGo = iconButton(icons.up, t('btn.go'), () => race.go(), 'steer race-go');
  btnGo.hidden = true;
  const nitroPips = h('span.nitro-pips');
  const btnNitro = h('button.nitro-btn', { type: 'button', 'aria-label': t('race.nitro'), onclick: () => fireNitro() },
    h('span.nitro-icon', { html: FLAME }), h('span.nitro-text', {}, t('race.nitro')), nitroPips);
  const big = h('div.race-big', { 'aria-live': 'assertive' });
  const overlay = h('div.race-overlay');
  const live = h('div.sr-only', { 'aria-live': 'polite' });
  // Medium and Hard: type the answer on the number pad (the digits appear in the "?" box)
  const pad = createNumberPad({
    maxDigits: 2,
    onChange: (text) => { const box = sign.el.querySelector('.q-box'); if (box && !box.classList.contains('solved')) box.textContent = text || '?'; },
    onSubmit: (v) => { race.answer(v); },
  });
  const el = h('div.screen.play.race', {}, canvas, hud, popChip, starChip, lapBar, sign.el, tray, handHint, chat, big, btnL, btnR, btnGo, btnNitro, overlay, pad.el, live);

  // ---------- engine ----------
  const renderer = createRenderer(canvas, theme);
  const fx = createParticles();
  fx.setReduced(reduced || calm);
  let faceImg = null;
  const fanImgs = {};
  let destroyed = false;
  let lastChat = -10;
  let questionIdx = 0;

  // roadside decorations positioned along the track (absolute positions)
  const types = theme.scenery;
  const totalW = types.reduce((a, k) => a + (k.weight || 1), 0);
  const pickType = () => { let r = rng.next() * totalW; for (const k of types) { r -= k.weight || 1; if (r <= 0) return k; } return types[0]; };
  const scenery = [];
  // "Pop the dots" along the track: target number on the chip, dots in groups on the signs
  let popTarget = pickDotTarget(difficulty, rng);
  let popCount = 0;
  const renderPopChip = () => {
    popChip.hidden = false;
    // picture first: the number in a sign; for "make" levels a tiny "● + ● =" in front
    popChip.innerHTML = popChipHtml(popTarget, popCount, isCombo(difficulty));
    popChip.setAttribute('aria-label', popChipLabel(popTarget, isCombo(difficulty)));
    popChip.classList.toggle('learn', popCount < POPS_FOR_NITRO);
  };
  const placeScenery = (sc) => {
    if (rng.next() < 0.18) return Object.assign(sc, { kind: 'sign', x: sc.side * (1.95 + rng.next() * 0.3), ...dotSign(popTarget, rng, difficulty), popped: 0, wobble: 0 });
    if (rng.next() < 0.22) return Object.assign(sc, { kind: 'friend', x: sc.side * (2.3 + rng.next() * 0.6), who: rng.int(0, 9) });
    const k = pickType();
    return Object.assign(sc, { kind: k.type, x: sc.side * (k.far ? 5 + rng.next() * 1.5 : 2.9 + rng.next() * 2.4) });
  };
  for (const side of [-1, 1]) for (let d = -2; d < 60; d += 2.6 + rng.next() * 3) scenery.push(placeScenery({ side, pos: d }));

  const race = createRace({
    step: stepCfg, difficulty, range: diff.range, rivals, rng,
    typed: (q) => typesAnswer(diff, q),
    hooks: {
      onQuestion(q, values, idx, typed) {
        questionIdx = idx;
        if (idx > 0 && idx % 3 === 0) {   // a new dot target every 3 gates; signs ahead switch over
          popTarget = pickDotTarget(difficulty, rng, popTarget);
          for (const sc of scenery) if (sc.kind === 'sign' && !sc.popped) Object.assign(sc, dotSign(popTarget, rng, difficulty));
          renderPopChip();
          if (popCount === 0) { showPopCoach(el, popTarget, { combo: isCombo(difficulty) }); speech.say(popCoachSpeech(popTarget, isCombo(difficulty)), {}, { queue: true }); }
          else if (isCombo(difficulty)) speech.say(t('pop.makeNSay', { n: popTarget }), {}, { queue: true });
        }
        sign.setQuestion(q, { mode: 'hidden' });
        sign.setVisible(true);
        btnGo.hidden = true;
        if (typed) { pad.show(); el.classList.add('typing'); } else { pad.hide(); el.classList.remove('typing'); showTray(values); }
        speakQuestion();
        live.textContent = `${questionSpeech(q)} ${values.join(', ')}`;
      },
      onAnswer(q, { correct, nitroKind, streak, lane }) {
        btnGo.hidden = true;
        hideTray();
        pad.hide(); el.classList.remove('typing');
        const disc = renderer.gateDisc(lane) || { cx: renderer.car.x, cy: renderer.car.y - 80, r: 30 };
        if (correct) {
          sign.reveal(q);
          sound.play(nitroKind === 'super' ? 'streak' : 'correct');
          fx.sparkles(disc.cx, disc.cy, disc.r, calm ? 8 : nitroKind === 'super' ? 32 : 18);
          showBig(nitroKind === 'super' ? t('race.superNitro') : t('race.gotNitro'), 'nitro');
          const fan = rivals.find((r) => r.id === 'pip') || rivals[0];
          if (streak >= 2 || rng.next() < 0.5) say(fan, pickLine(fan, 'cheer', rng.next));
        } else {
          sound.play('oops');
          sign.reveal(q);
          fx.puffs(disc.cx, disc.cy, disc.r);
          speech.say(answerSpeech(q));
          live.textContent = answerSpeech(q);
        }
        renderNitro();
        setTimeout(() => sign.setVisible(false), correct ? 1100 : 2200);
      },
      onNitro(kind) {
        sound.play('whoosh');
        if (kind === 'super') sound.play('streak');
        renderNitro();
      },
      onPass(racer, kind) { if (race.state.t - lastChat > 4) say(racer, pickLine(racer, kind, rng.next)); },
      onCount(n) { showBig(String(n), 'count'); sound.play('pop'); speech.say(String(n)); },
      onGo() {
        showBig(t('race.go'), 'go'); sound.play('horn');
        // once the race is on: show how popping the signs works (until the child has done it)
        if (popCount === 0) setTimeout(() => { if (destroyed || popCount) return; showPopCoach(el, popTarget, { combo: isCombo(difficulty) }); speech.say(popCoachSpeech(popTarget, isCombo(difficulty)), {}, { queue: true }); }, 1200);
        music.start({ ...theme.music, tempo: theme.music.tempo * 1.2 }, { calm }); },
      async onPit(total) {
        sign.setVisible(false);
        btnGo.hidden = true;
        showBig(t('race.pitStop'), 'pit');
        await wait(900);
        if (destroyed) return true;
        pad.hide(); el.classList.remove('typing'); hideTray();
        const done = await pitStop(overlay, { total, rng, onStep: () => sound.play('pop') });
        restoreQuestion();
        return done;
      },
      onFinish({ place, photoFinish }) {
        sign.setVisible(false); btnGo.hidden = true;
        sound.play('fanfare');
        showBig(ordinal(place), 'finish');
        if (photoFinish) setTimeout(() => takePhoto(place), 250);
      },
      onDone(result) { finishRace(result); },
      onCoin(n) {
        sound.play('collect');
        starChip.querySelector('b').textContent = String(n);
        starChip.querySelector('.star-fill').style.width = `${Math.min(100, (n / STAR_GOAL) * 100)}%`;
        if (n === STAR_GOAL) { starChip.classList.add('full'); sound.play('streak'); showBig('⭐', 'nitro'); }
      },
      onBump() { sound.play('pop'); el.classList.remove('bumped'); void el.offsetWidth; el.classList.add('bumped'); },
      onRamp() { sound.play('whoosh'); },
    },
  });

  // if a question is still open (e.g. after the pit stop), show its sign and the right controls again
  function restoreQuestion() {
    const g = race.current();
    if (!g?.q || g.result) return;
    sign.setVisible(true);
    if (g.typed) { if (!pad.open) pad.show(); el.classList.add('typing'); btnGo.hidden = true; }
    else if (tray.hidden && !g.committed) showTray(g.values);
  }
  // ---- drag the answer onto the car
  function carHit(x, y) {
    const r = canvas.getBoundingClientRect(), c = renderer.car;
    return Math.hypot(x - (r.left + c.x), y - (r.top + c.y - c.w * 0.45)) < c.w * 0.95;
  }
  function showTray(values) {
    tray.innerHTML = '';
    values.forEach((v, i) => {
      const tok = h(`button.answer-token.t${i}`, { type: 'button', 'aria-label': String(v) }, h('span', {}, String(v).replace(/-/g, '−')));
      if (String(v).length > 2) tok.classList.add('wide');
      makeDraggable(tok, {
        onStart: () => { handHint.hidden = true; },
        onTap: () => { race.chooseLane(i - 1); hideTray(); sound.play('select'); },
        onDrop: (x, y) => { if (!carHit(x, y)) return false; race.chooseLane(i - 1); hideTray(); sound.play('select'); return true; },
      });
      tray.append(tok);
    });
    tray.hidden = false;
    if (!hintShown) {   // the first time: a hand shows how to drag an answer onto the car
      hintShown = true;
      requestAnimationFrame(() => {
        const tr = tray.children[1]?.getBoundingClientRect(), r = canvas.getBoundingClientRect(), c = renderer.car;
        if (!tr) return;
        handHint.style.setProperty('--x0', `${tr.left + tr.width / 2}px`); handHint.style.setProperty('--y0', `${tr.top + tr.height / 2}px`);
        handHint.style.setProperty('--x1', `${r.left + c.x}px`); handHint.style.setProperty('--y1', `${r.top + c.y - c.w * 0.4}px`);
        handHint.hidden = false;
        setTimeout(() => { handHint.hidden = true; }, 4200);
      });
    }
  }
  function hideTray() { tray.hidden = true; handHint.hidden = true; }

  function popSign(sg) {
    if (sg.value === popTarget) {
      sg.popped = race.state.t;
      popCount++;
      sound.play('collect');
      const c = renderer.car;
      fx.sparkles(c.x + (sg.x < 0 ? -c.w : c.w), c.y - c.w * 1.2, c.w * 0.25, calm ? 5 : 14);
      el.querySelector('.pop-coach')?.click();
      const gotNitro = race.popBonus(popCount, POPS_FOR_NITRO);
      renderPopChip(); renderNitro();
      popChip.classList.remove('bump'); void popChip.offsetWidth; popChip.classList.add('bump');
      if (gotNitro) {
        sound.play('streak');
        showBig(t('pop.nitro'), 'nitro');
        btnNitro.classList.remove('wiggle'); void btnNitro.offsetWidth; btnNitro.classList.add('wiggle');
        speech.say(t('pop.nitro'), buddy.voiceStyle, { queue: true });
      } else if (!race.asking) speech.say(dotSpeech(sg), buddy.voiceStyle, { queue: true });
    } else { sg.wobble = race.state.t; sound.play('pop'); }
  }
  function steer(d) { sound.unlock(); if (race.steer(d)) sound.play('lane'); }
  function fireNitro() { sound.unlock(); if (!race.useNitro()) { sound.play('pop'); btnNitro.classList.remove('wiggle'); void btnNitro.offsetWidth; btnNitro.classList.add('wiggle'); } }
  function speakQuestion() { const g = race.current(); if (g?.q) speech.say(questionSpeech(g.q)); }
  function renderNitro() {
    const n = race.state.player.nitro;
    nitroPips.innerHTML = Array.from({ length: RACE.maxNitro }, (_, i) => `<span class="pip ${n[i] || ''}"></span>`).join('');
    btnNitro.classList.toggle('ready', n.length > 0);
    btnNitro.classList.toggle('super', n.includes('super'));
  }
  function showBig(text, kind) {
    big.textContent = text;
    big.className = `race-big show ${kind}`;
    clearTimeout(showBig.timer);
    showBig.timer = setTimeout(() => { big.className = 'race-big'; }, kind === 'finish' ? 2400 : 900);
  }
  function say(racer, text, { speak = true } = {}) {
    if (!text) return;
    lastChat = race.state.t;
    chat.innerHTML = '';
    chat.append(h('span.chat-face', { html: racerSvg(racer, 64) }), h('span.chat-text', {}, h('b', {}, racer.name), ' ', text));
    chat.classList.remove('show'); void chat.offsetWidth; chat.classList.add('show');
    clearTimeout(say.timer);
    say.timer = setTimeout(() => chat.classList.remove('show'), 3400);
    // never talk over a question
    if (speak && !race.asking) speech.say(text, racer.voiceStyle, { queue: true });
  }
  function takePhoto(place) {
    const img = h('img', { src: canvas.toDataURL('image/jpeg', 0.7), alt: '' });
    const photo = h('div.photo-finish', {}, h('div.photo-frame', {}, img, h('div.photo-caption', {}, `${t('race.photoFinish')} ${ordinal(place)}`)));
    el.append(photo);
    sound.play('star');
  }

  // ---------- intro: two story bubbles, then 3-2-1 ----------
  async function intro() {
    const host = getRacer('wheelie');
    const story = getRacer(cup.storyRacer);
    const lines = [[host, raceIdx === 0 ? pickLine(host, 'intro') : t('race.nextRace', { n: raceIdx + 1 })], [story, cup.goal]];
    let skip = false;
    const card = h('div.intro-card');
    const skipBtn = iconButton(icons.next, t('btn.skip'), () => { skip = true; }, 'intro-skip');
    const box = h('div.race-intro', {}, h('div.intro-title', {}, cup.title, h('span.intro-race', {}, ` · ${t('race.raceN', { n: raceIdx + 1 })}`)), card, skipBtn);
    overlay.append(box);
    for (const [racer, text] of lines) {
      if (skip || destroyed) break;
      card.innerHTML = '';
      card.append(h('span.intro-face', { html: racerSvg(racer, 120) }), h('div.intro-bubble', {}, h('b', {}, racer.name), h('p', {}, text)));
      speech.say(text, racer.voiceStyle);
      for (let w = 0; w < 40 && !skip && !destroyed; w++) await wait(100);  // about 4 s per bubble, or tap to skip
    }
    speech.stop();
    box.remove();
    if (!destroyed) race.begin();
  }

  // ---------- finish ----------
  function finishRace(result) {
    music.stop();
    const store = app.store;
    const { stepDone, firstTimeDone } = store.recordGameRound(profile.id, 'race', difficulty, step, raceIdx, result.stars, RACES_PER_CUP);
    const extra = nextExtra(profile.extras?.owned);
    let newExtra = null;
    if (extra && store.unlockExtra(profile.id, extra.id)) { newExtra = extra.id; store.wearExtra(profile.id, extra.slot, extra.id); }
    let newSticker = null;
    if (firstTimeDone && store.addSticker(profile.id, `race:${cup.id}`)) newSticker = cup.id;
    const newBest = showClock ? store.saveBestTime(profile.id, `race:${cup.id}:${raceIdx}`, result.time) : false;
    const winner = result.place === 1 ? null : rivals.slice().sort((a, b) => race.state.rivals.find((r) => r.id === b.id).pos - race.state.rivals.find((r) => r.id === a.id).pos)[0];
    const starTrophy = race.state.coins >= STAR_GOAL;
    if (starTrophy) { const ex = nextExtra(profile.extras?.owned); if (ex) store.unlockExtra(profile.id, ex.id); }
    const all = [...results, { ...result, coins: race.state.coins, starGoal: STAR_GOAL, starTrophy, profileId: profile.id, newExtra, newSticker, stepDone, newBest, winner: winner?.id || null, showClock }];
    setTimeout(() => app.go('raceResults', { difficulty, step, race: raceIdx, players, turn, results: all }), 900);
  }

  // ---------- input, loop ----------
  const input = createInput(canvas, {
    steer: (d) => steer(d),
    go: () => race.go(),
    tap: (x, y) => {
      sound.unlock();
      const sg = renderer.signAt(x, y);
      if (sg) { popSign(sg); return; }
      const lane = renderer.hitTest(x, y);
      if (lane !== null && race.asking && !race.current()?.typed) race.chooseLane(lane);
      else steer(x < renderer.size.W / 2 ? -1 : 1);
    },
  });
  const onKey = (e) => { if (e.key === 'Shift' && !e.repeat) { e.preventDefault(); fireNitro(); } };
  window.addEventListener('keydown', onKey);

  // stars to collect, cones to dodge, ramps to jump: big and simple shapes
  function drawItem(ctx, p, it, tm) {
    const u = p.u;
    if (it.kind === 'coin') {
      const spin = reduced ? 1 : Math.abs(Math.cos(tm * 3 + it.pos));
      ctx.save(); ctx.translate(p.x, p.y - u * 0.35); ctx.scale(Math.max(0.25, spin), 1);
      drawStar(ctx, 0, 0, u * 0.2, '#FFD43B', '#E59F00'); ctx.restore();
    } else if (it.kind === 'cone') {
      const fallen = it.taken === true;
      ctx.save(); ctx.translate(p.x, p.y); if (fallen) ctx.rotate(1.2);
      ctx.fillStyle = '#FF7A1A'; ctx.beginPath(); ctx.moveTo(-u * 0.16, 0); ctx.lineTo(0, -u * 0.5); ctx.lineTo(u * 0.16, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(-u * 0.09, -u * 0.27, u * 0.18, u * 0.07);
      ctx.fillStyle = '#E8590C'; ctx.fillRect(-u * 0.22, -u * 0.03, u * 0.44, u * 0.05);
      ctx.restore();
    } else if (it.kind === 'ramp') {
      ctx.fillStyle = '#FFD43B'; ctx.strokeStyle = '#C99A1E'; ctx.lineWidth = Math.max(1.5, u * 0.03);
      ctx.beginPath(); ctx.moveTo(p.x - u * 0.4, p.y); ctx.lineTo(p.x - u * 0.32, p.y - u * 0.25); ctx.lineTo(p.x + u * 0.32, p.y - u * 0.25); ctx.lineTo(p.x + u * 0.4, p.y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#E8590C'; ctx.lineWidth = Math.max(2, u * 0.05);
      for (const k of [-0.15, 0.15]) { ctx.beginPath(); ctx.moveTo(p.x + k * u - u * 0.08, p.y - u * 0.06); ctx.lineTo(p.x + k * u, p.y - u * 0.18); ctx.lineTo(p.x + k * u + u * 0.08, p.y - u * 0.06); ctx.stroke(); }
    }
  }

  function drawExtras(ctx, { x, y, w, t: tm }) {
    const p = race.state.player;
    ctx.save(); ctx.translate(x, y);
    for (const id of Object.values(profile.extras?.worn || {})) getExtra(id)?.draw(ctx, w);
    if (p.boost > 0 && p.boostKind !== null) {
      const big = p.boostKind === 'super' ? 1.6 : p.boostKind === 'auto' ? 0.7 : 1.1;
      const flick = reduced ? 1 : 0.85 + 0.15 * Math.sin(tm * 30);
      for (const sx of [-1, 1]) {
        const fx0 = sx * w * 0.26, fy0 = -w * 0.12;
        ctx.fillStyle = '#FF8C1A';
        ctx.beginPath(); ctx.ellipse(fx0, fy0 + w * 0.12 * big * flick, w * 0.07 * big, w * 0.16 * big * flick, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFE066';
        ctx.beginPath(); ctx.ellipse(fx0, fy0 + w * 0.08 * big * flick, w * 0.035 * big, w * 0.09 * big * flick, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    if (p.boost > 0 && p.boostKind !== 'auto' && !reduced) {   // speed lines at the sides
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
      const { W, H } = renderer.size;
      for (let i = 0; i < 6; i++) {
        const yy = H * (0.5 + ((i * 0.13 + tm * 1.7) % 0.5)), side = i % 2 ? W * 0.06 : W * 0.94;
        ctx.beginPath(); ctx.moveTo(side, yy); ctx.lineTo(side, yy + H * 0.08); ctx.stroke();
      }
    }
  }

  function view() {
    const s = race.state, p = s.player;
    const g = race.current();
    // typing mode: the gates show "?" until answered, then the right answer on the car's lane
    const typedValues = g?.typed ? (g.result ? [0, 1, 2].map((i) => (i === g.result.lane + 1 ? g.q.answer : '')) : ['?', '?', '?']) : null;
    const gateView = g && g.q && g.pos - p.pos < RACE.showAt + 6 ? { d: g.pos - p.pos, values: typedValues || g.values, result: g.result, reveal: g.reveal, q: g.q } : null;
    for (const sc of scenery) {
      if (sc.pos - p.pos < -2.5) { sc.pos += 62.5; placeScenery(sc); }
    }
    const finishD = s.length - p.pos;
    return {
      t: s.t, offset: p.pos, carX: p.x, lane: p.lane, speed: s.phase === 'race' || s.phase === 'finish' ? p.speed : 0,
      phase: race.asking && !g?.committed ? 'hold' : 'race',
      gate: gateView,
      // signs keep their own object so popping changes the real sign
      scenery: scenery.map((sc) => (sc.kind === 'sign' ? Object.assign(sc, { d: sc.pos - p.pos }) : { d: sc.pos - p.pos, x: sc.x, kind: sc.kind, who: sc.who })),
      friendsMood: g?.result?.correct ? 'cheer' : 'wave',
      finishD: finishD < 60 ? finishD : null,
      jump: s.jumpT > 0 ? 1 - s.jumpT / 0.9 : 0,
    };
  }

  function updateHud() {
    const s = race.state;
    const place = s.place ?? race.place;
    const txt = ordinal(place);
    if (placeEl.textContent !== txt) { placeEl.textContent = txt; placeEl.className = `race-place p${place}`; }
    const lap = Math.min(s.laps, Math.floor(s.player.pos / RACE.lapLength) + 1);
    lapLabel.textContent = t('race.lap', { n: lap, of: s.laps });
    const pct = (x) => `${Math.max(0, Math.min(100, (x / s.length) * 100))}%`;
    if (!lapTrack.children.length) {
      for (let i = 1; i < s.laps; i++) lapTrack.append(h('span.lap-tick', { style: `left:${(i / s.laps) * 100}%` }));
      for (const r of s.rivals) lapTrack.append(h('span.lap-dot', { 'data-id': r.id, style: `background:${r.racer.color};border-color:${r.racer.dark}` }));
      lapTrack.append(h('span.lap-dot.me', { 'data-id': 'me', style: `background:${color.hex}`, html: faceSvg(buddy, 30) }));
    }
    for (const dot of lapTrack.querySelectorAll('.lap-dot')) {
      const id = dot.dataset.id;
      dot.style.left = pct(id === 'me' ? s.player.pos : s.rivals.find((r) => r.id === id).pos);
    }
    if (clockEl && s.startT) {
      const secs = Math.floor((s.finishT ?? s.t) - s.startT);
      clockEl.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    }
  }

  const loop = createLoop((dt) => { race.update(dt); fx.update(dt); }, () => {
    const s = race.state;
    const itemSprites = s.items.filter((it) => !(it.kind === 'coin' && it.taken) && it.pos - s.player.pos > -1.5 && it.pos - s.player.pos < 45).map((it) => ({
      d: it.pos - s.player.pos,
      draw: (ctx, proj, tm) => drawItem(ctx, proj(it.lane, it.pos - s.player.pos), it, tm),
    }));
    const sprites = [...itemSprites, ...s.rivals.map((r) => ({
      d: r.pos - s.player.pos,
      draw: (ctx, proj, tm) => {
        const d = r.pos - s.player.pos;
        if (d < -1.6 || d > 62) return;
        const p = proj(r.x, d);
        drawRivalRear(ctx, r.racer, p.x, p.y, p.u * 0.9, tm, Math.abs(d) < 4 ? 'wow' : 'happy');
      },
    }))];
    const fanPair = [fans[questionIdx % fans.length], fans[(questionIdx + 2) % fans.length]].map((c) => fanImgs[c.id]).filter(Boolean);
    if (race.state.waiting && !pad.open && !overlay.querySelector('.pit')) restoreQuestion();   // never stuck at a gate
    renderer.draw(view(), { faceImg, accent: color.hex, accentDark: color.dark, friendImgs: fanPair, reduced, effects: fx, sprites, carExtra: drawExtras,
      crowd: fans.map((c) => fanImgs[c.id]).filter(Boolean), popHint: popCount < POPS_FOR_NITRO ? popTarget : null });
    updateHud();
  });

  const ro = new ResizeObserver(() => renderer.resize());
  ro.observe(canvas);
  Promise.all([
    svgToImage(faceSvg(buddy, 240)).then((img) => { faceImg = img; }),
    ...fans.flatMap((c) => POSES.map((p) => svgToImage(bodySvg(c, p, 180)).then((img) => { (fanImgs[c.id] ||= {})[p] = img; }))),
  ]).then(() => {
    if (destroyed) return;
    renderer.resize();
    renderNitro();
    renderPopChip();
    loop.start();
    if (players.length > 1) showBig(getCharacter(profile.animal).name, 'count');
    intro();
  });

  return {
    el,
    destroy() {
      destroyed = true;
      loop.destroy(); input.destroy(); ro.disconnect(); speech.stop(); music.stop(); pad.destroy(); hideTray();
      window.removeEventListener('keydown', onKey);
    },
    debug: { race, renderer },
  };
}
