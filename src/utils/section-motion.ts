const selector = 'main h2:not([data-motion="static"]), main .field-plugin__heading';
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const played = new WeakSet<HTMLElement>();
const active = new Set<Animation>();
let observer: IntersectionObserver | undefined;

function watch() {
  if (reduce.matches || !('IntersectionObserver' in window) || observer) return;
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const node = entry.target as HTMLElement;
      if (!entry.isIntersecting || played.has(node)) continue;
      played.add(node);
      observer?.unobserve(node);
      if (node.matches(':focus-within')) continue;
      node.dataset.motionEntered = 'true';
      const animation = node.animate([
        { opacity: .87, transform: 'translate3d(0, 7px, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ], { duration: 760, easing: 'ease-in-out' });
      active.add(animation);
      void animation.finished.then(() => active.delete(animation), () => active.delete(animation));
    }
  }, { threshold: .1, rootMargin: '0px 0px -5px 0px' });
  for (const node of document.querySelectorAll<HTMLElement>(selector)) {
    if (played.has(node) || node.closest("[data-doc-reading]")) continue;
    // Content already in the first frame is never hidden and then replayed.
    if (node.getBoundingClientRect().top < window.innerHeight - 34) {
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
