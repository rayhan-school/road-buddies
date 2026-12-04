import { h } from './dom.js';
import { t } from '../data/i18n/index.js';
import { dotsSvg } from './dotsSvg.js';
import { sound } from '../audio/sound.js';

// "Pop the dots" made easy to notice (Road Buddies and Race):
//  - a hint card at the start: a sign with dots + a tapping hand -> a flame ("pop signs = nitro")
//  - a chip that always shows the goal and how many pops until the next nitro
//  - drawBoostFlames: the flames behind the car while a boost is on

/** Pops needed for one nitro. */
export const POPS_FOR_NITRO = 3;

export const FLAME = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 C30 14 38 18 38 30 A14 14 0 0 1 10 30 C10 22 16 18 18 10 C20 16 22 18 24 20 Z" fill="#FF8C1A" stroke="#2B2140" stroke-width="3" stroke-linejoin="round"/><path d="M24 22 C28 28 32 30 32 34 A8 8 0 0 1 16 34 C16 30 20 28 24 22Z" fill="#FFD43B"/></svg>`;

/** Example dot groups for the goal picture (same look as the road signs). */
export const exampleGroups = (n) => [Math.ceil(n / 2), Math.floor(n / 2)];

const pips = (count) => Array.from({ length: POPS_FOR_NITRO }, (_, i) =>
  `<i class="${i < count % POPS_FOR_NITRO ? 'on' : ''}"></i>`).join('');

/** Inner HTML for the goal chip: 👆 [dots] [n] → 🔥 ●●○ */
export function popChipHtml(target, count, combo = false) {
  return `<span class="pop-tap" aria-hidden="true">👆</span>` +
    `<span class="pop-pic">${dotsSvg(exampleGroups(target))}</span>` +
    `<span class="pop-sign">${target}</span>` +
    `<span class="pop-arrow" aria-hidden="true">→</span>` +
    `<span class="pop-flame">${FLAME}</span>` +
    `<span class="pop-pips" aria-hidden="true">${pips(count)}</span>`;
}

export const popChipLabel = (target, combo = false) =>
  `${combo ? t('pop.makeN', { n: target }) : t('pop.label', { n: target })} ${t('pop.nitroRule', { n: POPS_FOR_NITRO })}`;

/** What is said with the hint card. */
export const popCoachSpeech = (target, combo = false) =>
  `${combo ? t('pop.coachMake', { n: target }) : t('pop.coach', { n: target })} ${t('pop.nitroRule', { n: POPS_FOR_NITRO })}`;

/**
 * The hint card: a road sign with dots, a hand tapping it, an arrow and a flame.
 * It closes by itself, or when tapped. Returns a close function.
 */
export function showPopCoach(parent, target, { combo = false, ms = 6000 } = {}) {
  parent.querySelector('.pop-coach')?.remove();
  const card = h('button.pop-coach', { type: 'button', 'aria-label': popCoachSpeech(target, combo) },
    h('span.pop-coach-pic', {},
      h('span.pop-coach-sign', {}, h('span.pop-coach-board', { html: dotsSvg(exampleGroups(target)) }), h('span.pop-coach-post')),
      h('span.pop-coach-hand', { 'aria-hidden': 'true' }, '👆'),
      h('span.pop-coach-arrow', { 'aria-hidden': 'true' }, '→'),
      h('span.pop-coach-flame', { html: FLAME })),
    h('span.pop-coach-text', {},
      h('b', {}, combo ? t('pop.tapMake', { n: target }) : t('pop.tap', { n: target })),
      h('span', {}, t('pop.nitroRule', { n: POPS_FOR_NITRO }))));
  let timer = 0;
  const close = () => {
    clearTimeout(timer);
    if (!card.isConnected) return;
    card.classList.add('out');
    setTimeout(() => card.remove(), 300);
  };
  card.addEventListener('click', () => { sound.unlock(); close(); });
  parent.append(card);
  timer = setTimeout(close, ms);
  return close;
}

/** Flames behind the car (drawn in car space, origin at the car's base). kind: 'pop' | 'normal' | 'super' | 'auto'. */
export function drawBoostFlames(ctx, w, kind, tm, reduced) {
  const big = kind === 'super' ? 1.6 : kind === 'auto' ? 0.7 : kind === 'pop' ? 0.9 : 1.1;
  const flick = reduced ? 1 : 0.85 + 0.15 * Math.sin(tm * 30);
  for (const sx of [-1, 1]) {
    const fx0 = sx * w * 0.26, fy0 = -w * 0.12;
    ctx.fillStyle = '#FF8C1A';
    ctx.beginPath(); ctx.ellipse(fx0, fy0 + w * 0.12 * big * flick, w * 0.07 * big, w * 0.16 * big * flick, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFE066';
    ctx.beginPath(); ctx.ellipse(fx0, fy0 + w * 0.08 * big * flick, w * 0.035 * big, w * 0.09 * big * flick, 0, 0, Math.PI * 2); ctx.fill();
  }
}

/** White speed lines at the screen sides (screen space). */
export function drawSpeedLines(ctx, W, H, tm) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const yy = H * (0.5 + ((i * 0.13 + tm * 1.7) % 0.5)), side = i % 2 ? W * 0.06 : W * 0.94;
    ctx.beginPath(); ctx.moveTo(side, yy); ctx.lineTo(side, yy + H * 0.08); ctx.stroke();
  }
  ctx.restore();
}
