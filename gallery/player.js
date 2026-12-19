(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvases = document.querySelectorAll('.rs-particles > canvas');
  const dust = createGalleryDust(canvases);
  const controls = document.querySelectorAll('[data-rs-motion]');
  let paused = reduced.matches;
  let request = 0, previous = 0;

  function frame(now) {
    dust.tick(previous ? Math.min((now - previous) / 1000, .1) : 0);
    previous = now;
    request = requestAnimationFrame(frame);
  }

  function schedule() {
    cancelAnimationFrame(request);
    previous = 0;
    if (!paused && !document.hidden && dust.visible()) request = requestAnimationFrame(frame);
  }

  function setPaused(value) {
    paused = value;
    for (const button of controls) {
      button.hidden = false;
      button.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
      button.dataset.paused = String(paused);
    }
    schedule();
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) dust.visibility(entry.target, entry.isIntersecting);
    schedule();
  });
  const size = new ResizeObserver(() => dust.refresh());
  for (const canvas of canvases) {
    observer.observe(canvas);
    size.observe(canvas);
  }
  for (const button of controls) button.addEventListener('click', () => setPaused(!paused));
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => setPaused(reduced.matches));
  setPaused(paused);
})();
