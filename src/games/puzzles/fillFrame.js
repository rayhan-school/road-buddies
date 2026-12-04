import { h } from '../../ui/dom.js';
import { t } from '../../data/i18n/index.js';

// Fill the Frame: "Make 7!" Tap the frame to add counters (they fill in order, top row first);
// tap a counter to take the last one away. Easy: a five frame, 1-5. Medium: a ten frame, 6-10,
// with a few counters already there. Hard: two ten frames, 11-20, the first one already full.
// Going past the number is the only "oops": the counter is not added.
export const fillFrame = {
  id: 'frame',
  tasks: 4,
  make(level, rng) {
    const [cells, start, answer] = level === 'easy' ? [5, 0, rng.int(1, 5)] : level === 'medium' ? [10, rng.int(0, 4), rng.int(6, 10)] : [20, 10, rng.int(11, 20)];
    return { cells, start, answer, say: t('pz.frame.say', { n: answer }) };
  },
  render(task, { onAnswer, onAllDone }) {
    let count = task.start, finished = false;
    const target = h('div.frame-target', {}, String(task.answer));
    const frames = h('div.pz-frames.frame-frames');
    const cells = [];
    for (let f = 0; f < Math.ceil(task.cells / 10); f++) {
      const fr = h('div.tf-frame.pz-frame');
      for (let i = 0; i < Math.min(10, task.cells); i++) {
        const c = h('button.tf-cell.frame-cell', { type: 'button', 'aria-label': String(cells.length + 1) });
        c.addEventListener('click', () => tap(c));
        cells.push(c); fr.append(c);
      }
      frames.append(fr);
    }
    const draw = () => cells.forEach((c, i) => { c.innerHTML = i < count ? '<div class="tf-counter"></div>' : ''; });
    function tap(c) {
      if (finished) return;
      if (c.firstChild && count > 0) { count--; draw(); onAnswer(0, c, { partial: true }); return; }
      if (count >= task.answer) { onAnswer(-1, target, { partial: true }); return; }
      count++; draw();
      onAnswer(count, c, { partial: true });
      if (count === task.answer) { finished = true; onAllDone(); }
    }
    draw();
    const el = h('div.pz-fill', {}, target, frames);
    return { el, reveal: () => target.classList.add('good') };
  },
};
