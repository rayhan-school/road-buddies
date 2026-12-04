// Drag-and-drop for little fingers. A copy of the item follows the finger; dropping it on a target
// calls onDrop. A short tap (hardly any movement) calls onTap instead, so tapping still works.
//   makeDraggable(el, { onDrop(x, y) -> true if accepted, onTap(), onStart() })
export function makeDraggable(el, { onDrop, onTap = null, onStart = () => {} }) {
  let drag = null;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || el.disabled) return;
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    const r = el.getBoundingClientRect();
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, ghost: null, r };
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
    if (!drag.ghost && moved > 10) {
      drag.ghost = el.cloneNode(true);
      drag.ghost.classList.add('drag-ghost');
      Object.assign(drag.ghost.style, { position: 'fixed', left: '0', top: '0', width: `${drag.r.width}px`, height: `${drag.r.height}px`, margin: '0', zIndex: '50', pointerEvents: 'none' });
      document.body.append(drag.ghost);
      el.classList.add('dragging');
      onStart();
    }
    if (drag.ghost) drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px) scale(1.12)`;
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    el.classList.remove('dragging');
    if (!d.ghost) { if (e.type === 'pointerup') onTap?.(); return; }
    const ok = e.type === 'pointerup' && onDrop(e.clientX, e.clientY);
    if (ok) { d.ghost.remove(); return; }
    // not accepted: fly back home
    d.ghost.style.transition = 'transform 250ms ease-out';
    d.ghost.style.transform = `translate(${d.r.left}px, ${d.r.top}px)`;
    setTimeout(() => d.ghost.remove(), 260);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

/** Is the point inside an element's box (with some extra margin for small hands)? */
export function inside(el, x, y, pad = 30) {
  const r = el.getBoundingClientRect();
  return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
}
