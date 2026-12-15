const home = document.body.classList.contains('home-v2');
const selector = home ? '.atelier :is(.a-line, .a-pair > a, .a-service > *, .field-project-link, .a-news > a)'
  : 'body:is(.page-minecraft, .page-services, .page-plugins, .page-about) main :is(h2:not([data-motion="static"]), .field-plugin__heading)';
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const played = new WeakSet<HTMLElement>();
const active = new Set<Animation>();
let observer: IntersectionObserver | undefined;

function watch() {
  if (reduce.matches || !('IntersectionObserver' in window) || observer) return;
  observer = new IntersectionObserver((entries) => {
    const sequence = new Map<Element, number>();
    for (const entry of entries) {
      const node = entry.target as HTMLElement;
      if (!entry.isIntersecting || played.has(node)) continue;
      played.add(node);
      observer?.unobserve(node);
      if (node.matches(':focus-within, :target') || entry.boundingClientRect.bottom <= 0) continue;
      // Only siblings entering together share a stagger, even after a large scroll.
      const group = node.parentElement ?? node;
      const order = sequence.get(group) ?? 0;
      sequence.set(group, order + 1);
      node.dataset.motionEntered = 'true';
      const animation = node.animate([
        { opacity: home ? .34 : .82, transform: home ? 'translateY(13px)' : 'translateY(5px)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ], home ? { duration: 540, delay: Math.min(order, 3) * 75, easing: 'cubic-bezier(.22,.65,.26,1)', fill: 'backwards' }
        : { duration: 360, easing: 'cubic-bezier(.2,.72,.24,1)' });
      active.add(animation);
      void animation.finished.then(() => active.delete(animation), () => active.delete(animation));
    }
  }, { threshold: 0 });
  for (const node of document.querySelectorAll<HTMLElement>(selector)) {
    if (played.has(node) || node.closest("[data-doc-reading]")) continue;
    // Content already in the first frame is never hidden and then replayed.
    if (node.getBoundingClientRect().top < window.innerHeight) {
      played.add(node);
    } else {
      observer.observe(node);
    }
  }
}
watch();
reduce.addEventListener('change', () => {
  if (reduce.matches) {
    observer?.disconnect();
    observer = undefined;
    active.forEach(animation => animation.cancel());
    active.clear();
  } else {
    watch();
  }
});
