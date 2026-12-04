import { h } from '../../ui/dom.js';
import { t } from '../../data/i18n/index.js';

// Color Code: a key says 1 = red, 2 = green...; tap the stars in the order of the code (2 -> 4 -> 1).
// A line connects the stars you tap. Memory and attention, plus number-to-colour matching.
const COLORS = ['#F03E3E', '#2F9E44', '#FAB005', '#1C7ED6', '#BE4BDB', '#8B5A2B', '#FD7E14', '#868E96'];
const NAMES = ['red', 'green', 'yellow', 'blue', 'purple', 'brown', 'orange', 'grey'];
const STAR = (c) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 L29.4 16.6 L43 17.8 L32.7 26.8 L35.8 40.1 L24 33 L12.2 40.1 L15.3 26.8 L5 17.8 L18.6 16.6Z" fill="${c}" stroke="#2B2140" stroke-width="2.5" stroke-linejoin="round"/></svg>`;

export const colorCode = {
  id: 'colors',
  tasks: 4,
  make(level, rng) {
    const [k, len] = level === 'easy' ? [4, 3] : level === 'medium' ? [6, 4] : [8, 5];
    const code = [];
    while (code.length < len) { const v = rng.int(1, k); if (v !== code[code.length - 1] && !code.includes(v)) code.push(v); }
    // stars placed around a circle so lines between them are easy to see
    const order = rng.shuffle(Array.from({ length: k }, (_, i) => i + 1));
    return { k, code, order, say: t('pz.colors.say', { code: code.join(', ') }) };
  },
  render(task, { onAnswer, onAllDone }) {
    let step = 0;
    const key = h('div.cc-key', {}, ...Array.from({ length: task.k }, (_, i) => h('div.cc-key-cell', {}, h('b', {}, String(i + 1)), h('span', { style: `background:${COLORS[i]}`, 'aria-label': NAMES[i] }))));
    const codeEl = h('div.cc-code', { dir: 'ltr' }, ...task.code.map((v, i) => h(`span.cc-num${i === 0 ? '.now' : ''}`, {}, String(v))));
    const ring = h('div.cc-ring');
    const lines = h('div.cc-lines', { html: '<svg viewBox="0 0 100 100" preserveAspectRatio="none"></svg>' });
    ring.append(lines);
    const pos = {};
    task.order.forEach((v, i) => {
      const a = (i / task.k) * Math.PI * 2 - Math.PI / 2;
      const x = 50 + Math.cos(a) * 40, y = 50 + Math.sin(a) * 40;
      pos[v] = [x, y];
      const star = h('button.cc-star', { type: 'button', style: `left:${x}%;top:${y}%`, 'aria-label': `${v} ${NAMES[v - 1]}`, html: STAR(COLORS[v - 1]) });
      star.addEventListener('click', () => {
        const want = task.code[step];
        if (v !== want) { onAnswer(-1, star, { partial: true }); return; }
        onAnswer(v, star, { partial: true });
        if (step > 0) {
          const [x1, y1] = pos[task.code[step - 1]];
          lines.firstChild.insertAdjacentHTML('beforeend', `<line x1="${x1}" y1="${y1}" x2="${x}" y2="${y}" stroke="#2B2140" stroke-width="1.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`);
        }
        star.classList.add('done');
        codeEl.children[step].classList.remove('now'); codeEl.children[step].classList.add('ok');
        step++;
        if (step < task.code.length) codeEl.children[step].classList.add('now');
        else onAllDone();
      });
      ring.append(star);
    });
    const el = h('div.pz-colors', {}, key, codeEl, ring);
    return { el, reveal: () => {} };
  },
};
