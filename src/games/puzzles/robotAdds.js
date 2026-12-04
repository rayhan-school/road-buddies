import { h } from '../../ui/dom.js';
import { makeDraggable, inside } from '../../ui/drag.js';
import { t } from '../../data/i18n/index.js';

const ROBOT = `<svg viewBox="0 0 100 120" aria-hidden="true">
  <path d="M50 6 V20" stroke="#5B5070" stroke-width="4"/><circle cx="50" cy="6" r="6" fill="#FA5252"/>
  <rect x="18" y="20" width="64" height="46" rx="14" fill="#74C0FC" stroke="#2B2140" stroke-width="4"/>
  <circle cx="38" cy="42" r="9" fill="#fff" stroke="#2B2140" stroke-width="3"/><circle cx="62" cy="42" r="9" fill="#fff" stroke="#2B2140" stroke-width="3"/>
  <circle cx="39" cy="43" r="4" fill="#2B2140"/><circle cx="63" cy="43" r="4" fill="#2B2140"/>
  <path d="M40 56 Q50 62 60 56" stroke="#2B2140" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="26" y="70" width="48" height="36" rx="10" fill="#FFD43B" stroke="#2B2140" stroke-width="4"/>
  <circle cx="40" cy="88" r="4" fill="#E03131"/><circle cx="52" cy="88" r="4" fill="#2F9E6B"/><circle cx="64" cy="88" r="4" fill="#3A86FF"/>
  <rect x="30" y="106" width="12" height="12" rx="3" fill="#5B5070"/><rect x="58" y="106" width="12" height="12" rx="3" fill="#5B5070"/></svg>`;

// Robot Adds: the robot holds "n +"; 3 branches each add a number; drag each answer into its box.
export const robotAdds = {
  id: 'robot',
  tasks: 4,
  make(level, rng) {
    // Easy: 1 or 2, plus 1, 2, 3 (answers up to 5); Medium: up to 10; Hard: up to 20
    const [nMax, bMax, total] = level === 'easy' ? [2, 3, 5] : level === 'medium' ? [6, 4, 10] : [12, 8, 20];
    const n = rng.int(1, Math.min(nMax, total - 3));   // always room for 3 different branches
    const bs = rng.shuffle(Array.from({ length: Math.min(bMax, total - n) }, (_, i) => i + 1)).slice(0, 3);
    const answers = bs.map((b) => n + b);
    return { n, bs, answers, choices: rng.shuffle(answers.slice()), say: t('pz.robot.say', { n }) };
  },
  render(task, { onAnswer, onAllDone }) {
    const boxes = task.bs.map((b, i) => h('div.robot-row', {},
      h('span.robot-b', {}, `+ ${b}`), h('span.robot-eq', {}, '='), h('div.robot-box.pz-drop', { 'data-i': String(i) }, '?')));
    let left = 3;
    const tiles = h('div.pz-tiles');
    task.choices.forEach((v) => {
      const tile = h('button.pz-tile', { type: 'button', 'aria-label': String(v) }, String(v));
      const place = (i) => {
        const ok = task.answers[i] === v && boxes[i].querySelector('.robot-box').textContent === '?';
        onAnswer(ok ? v : -1, tile, { partial: true });
        if (!ok) return false;
        boxes[i].querySelector('.robot-box').textContent = String(v);
        boxes[i].querySelector('.robot-box').classList.add('good');
        tile.remove();
        if (--left === 0) onAllDone();
        return true;
      };
      makeDraggable(tile, {
        onTap: () => { const i = task.answers.findIndex((a, k) => a === v && boxes[k].querySelector('.robot-box').textContent === '?'); place(i >= 0 ? i : 0); },
        onDrop: (x, y) => { const i = boxes.findIndex((b) => inside(b.querySelector('.robot-box'), x, y, 24)); return i >= 0 && place(i); },
      });
      tiles.append(tile);
    });
    const el = h('div.pz-robot', {},
      h('div.robot-left', {}, h('div.robot-art', { html: ROBOT }), h('div.robot-n', {}, `${task.n} +`)),
      h('div.robot-rows', {}, ...boxes), tiles);
    return { el, reveal: () => {} };
  },
};
