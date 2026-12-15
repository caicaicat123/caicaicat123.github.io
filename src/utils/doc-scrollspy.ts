// Track headings at the same reading line the native anchors land on.
const reader = document.querySelector<HTMLElement>('[data-doc-reading]');
if (reader) {
  const nav = reader.querySelector<HTMLElement>('[data-doc-toc]');
  const list = nav?.querySelector('ul');
  const siteHeader = document.querySelector<HTMLElement>('.a-nav');
  const entries = [...(nav?.querySelectorAll<HTMLAnchorElement>('a[href^="#"]') ?? [])].flatMap(link => {
    const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    return heading && reader.contains(heading) ? [{ link, heading }] : [];
  });
  let current: HTMLAnchorElement | null = null;
  let scheduled = false;
  const update = () => {
    scheduled = false;
    const headerRect = siteHeader?.getBoundingClientRect();
    const dockedHeader = siteHeader && ['fixed', 'sticky'].includes(getComputedStyle(siteHeader).position);
    const headerBottom = dockedHeader ? Math.max(0, headerRect?.bottom ?? 0) : 0;
    let next: HTMLAnchorElement | null = null;
    for (const { link, heading } of entries) {
      const offset = parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
      if (heading.getBoundingClientRect().top > Math.max(headerBottom, offset) + 10) break;
      next = link;
    }
    if (next === current) return;
    current?.removeAttribute('aria-current');
    current = next;
    if (!current) return;
    current.setAttribute('aria-current','location');

    if (nav && nav.scrollHeight > nav.clientHeight) {
      const bounds = nav.getBoundingClientRect();
      const active = current.getBoundingClientRect();
      if (active.bottom > bounds.bottom) nav.scrollTop += active.bottom - bounds.bottom + 8;
      else if (active.top < bounds.top) nav.scrollTop -= bounds.top - active.top + 8;
    }

    // The existing mobile strip only adjusts horizontally; never pull the page away
    // from the heading (as scrollIntoView would).
    if (list && list.scrollWidth > list.clientWidth) {
      const bounds = list.getBoundingClientRect();
      if (bounds.bottom > 0 && bounds.top < innerHeight) {
        const active = current.getBoundingClientRect();
        if (active.left < bounds.left) list.scrollLeft += active.left - bounds.left;
        else if (active.right > bounds.right) list.scrollLeft += active.right - bounds.right;
      }
    }
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('hashchange', schedule);
  window.addEventListener('pageshow', schedule);
  void document.fonts.ready.then(schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(reader);
  schedule();
}
