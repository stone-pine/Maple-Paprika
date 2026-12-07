// Keeps taps landing where controls are drawn. iOS 26 can leave the page panned (and the visual
// viewport offset) after the on-screen keyboard closes; reset the scroll once no field has focus.

const isTextField = (el) => !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');

export function installViewportGuard(win = window) {
  const doc = win.document;
  const reset = () => {
    if (isTextField(doc.activeElement)) return; // focus moved to another field: keep the pan
    if (win.scrollX || win.scrollY) win.scrollTo(0, 0);
  };
  const later = () => win.requestAnimationFrame(reset);
  doc.addEventListener('focusout', later);
  if (win.visualViewport) win.visualViewport.addEventListener('resize', later);
}

// Scrolls only el's own .screen, the minimum needed to show el fully; never the document.
export function scrollIntoScreen(el, { smooth = false } = {}) {
  const screen = el.closest('.screen');
  if (!screen) return;
  const s = screen.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  // The sticky footer covers the bottom of the screen: treat it as outside the visible area.
  const footer = screen.querySelector('.footer');
  const visibleBottom = footer && !footer.contains(el) ? Math.min(s.bottom, footer.getBoundingClientRect().top) : s.bottom;
  let delta = 0;
  if (r.bottom > visibleBottom) delta = r.bottom - visibleBottom;
  if (r.top - delta < s.top) delta = r.top - s.top;
  if (delta) screen.scrollBy({ top: delta, behavior: smooth ? 'smooth' : 'auto' });
}
