// Some people tap everything twice. When the first tap has put something else under the finger (a sheet has
// closed, the next question has come), the second one would hit that. Such a tap is left out. Several taps on
// the same button all count.
const SOON = 400;
const NEAR = 30;
let last = { x: 0, y: 0, at: -SOON, on: null as Element | null };

document.addEventListener(
  'click',
  (e) => {
    const target = e.target as Element;
    // From the keyboard, from the page itself, or handed on by a label to its field.
    if (!e.isTrusted || !e.detail || target instanceof HTMLInputElement) return;
    const on = target.closest('button, a, label, [role=radio]') ?? target;
    const now = performance.now();
    if (now - last.at < SOON && on !== last.on && Math.hypot(e.clientX - last.x, e.clientY - last.y) < NEAR) {
      e.preventDefault();
      e.stopPropagation();
      last.at = now;
    } else last = { x: e.clientX, y: e.clientY, at: now, on };
  },
  true,
);
