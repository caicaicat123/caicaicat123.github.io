const home = document.body.classList.contains('home-v2');
const selector = home ? '.atelier :is(.a-line, .a-pair > a, .a-service > *, .field-project-link, .a-news > a)'
  : 'body:not(.page-docs, .page-security) main :is(h2:not([data-motion="static"]), .field-plugin__heading)';
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const played = new WeakSet<HTMLElement>();
const active = new Set<Animation>();
let observer: IntersectionObserver | undefined;

function watch() {
  if (reduce.matches || !('IntersectionObserver' in window) || observer) return;
  observer = new IntersectionObserver((entries) => {
    let order = 0;
    for (const entry of entries) {
      const node = entry.target as HTMLElement;
      if (!entry.isIntersecting || played.has(node)) continue;
      played.add(node);
      observer?.unobserve(node);
      if (node.matches(':focus-within')) continue;
      node.dataset.motionEntered = 'true';
      const animation = node.animate([
        { opacity: home ? .25 : .87, transform: home ? 'translateY(16px)' : 'translateY(7px)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ], home ? { duration: 620, delay: Math.min(order++, 3) * 85, easing: 'cubic-bezier(.33,0,.18,1)', fill: 'backwards' }
        : { duration: 760, easing: 'ease-in-out' });
      active.add(animation);
      void animation.finished.then(() => active.delete(animation), () => active.delete(animation));
    }
  }, { threshold: 0 });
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
