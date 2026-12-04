{
  // Store preview: the first four valves as glass cards.
  document.querySelector('.cards').append(...sampleStock.slice(0, 4).map((valve) => valveRow(valve, 'card glass')));

  const rail = document.querySelector('.top-rail');
  railSearch(rail, document.querySelector('.search-results'), sampleStock);

  // The top rail switches to its light style while the paper section is under it.
  new IntersectionObserver(([entry]) => rail.classList.toggle('on-light', entry.isIntersecting), {
    rootMargin: '-40px 0px -94% 0px',
  }).observe(document.querySelector('.contact'));

  // The rail shows which section is in view. The lens follows the scroll and settles on the nearest section when the scroll stops.
  const sections = ['about', 'valves', 'contact'].map((id) => document.getElementById(id));

  // Returns -1 at the top of the hero, 0 at About, 1 at the store preview and 2 at Contact.
  function scrollPosition() {
    const y = scrollY + innerHeight * 0.4;
    const tops = sections.map((s) => s.getBoundingClientRect().top + scrollY);
    const fadeIn = tops[0] - innerHeight * 0.5;
    if (y < tops[0]) return -1 + Math.max(0, (y - fadeIn) / (tops[0] - fadeIn));
    for (let i = 0; i < tops.length - 1; i++) {
      // Stay on a section for most of its length and move over during its last 30%.
      if (y < tops[i + 1]) return i + Math.max(0, ((y - tops[i]) / (tops[i + 1] - tops[i]) - 0.7) / 0.3);
    }
    return tops.length - 1;
  }

  let settle;
  function onScroll() {
    rail.classList.remove('settling');
    rail.classList.toggle('scrolled', scrollY > 8);
    placeLens(rail, scrollPosition());
    clearTimeout(settle);
    settle = setTimeout(() => {
      rail.classList.add('settling');
      placeLens(rail, Math.round(scrollPosition()));
    }, 140);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // The hero film plays unless the visitor asked for reduced motion, and then the poster stays as a still frame.
  // iOS Low Power Mode refuses to play muted video too, and the poster stays then as well.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelector('.hero-video').play().catch(() => {});
  }

  // The form has nowhere to send yet.
  document.querySelector('.contact-form').addEventListener('submit', (e) => e.preventDefault());
}
