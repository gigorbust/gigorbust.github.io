(() => {
  'use strict';

  const gallery = document.querySelector('[data-hero-gallery]');
  if (!gallery) return;

  const slides = [...gallery.querySelectorAll('[data-hero-slide]')];
  const stage = gallery.querySelector('.hero-gallery-stage');
  const currentLabel = gallery.querySelector('[data-gallery-current]');
  const progress = gallery.querySelector('[data-gallery-progress]');
  const status = gallery.querySelector('[data-gallery-status]');
  const toggle = gallery.querySelector('[data-gallery-toggle]');
  const pauseIcon = gallery.querySelector('[data-gallery-pause-icon]');
  const playIcon = gallery.querySelector('[data-gallery-play-icon]');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointerDepth = matchMedia('(hover: hover) and (pointer: fine)');
  const interval = Number(gallery.dataset.interval) || 8000;

  let index = 0;
  let explicitPause = reduceMotion.matches;
  let pointerInside = false;
  let focusInside = false;
  let progressAnimation;
  let fallbackTimer;
  let pointerFrame;
  let pointerEvent;

  const activeImage = () => slides[index]?.querySelector('img');
  const shouldRun = () => slides.length > 1 && !explicitPause && !pointerInside && !focusInside && !document.hidden;

  function stopClock() {
    clearTimeout(fallbackTimer);
    progressAnimation?.cancel();
    progressAnimation = undefined;
  }

  function startClock() {
    stopClock();
    if (!shouldRun()) return;
    if (progress?.animate && !reduceMotion.matches) {
      progressAnimation = progress.animate(
        [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
        { duration: interval, easing: 'linear', fill: 'forwards' },
      );
      progressAnimation.onfinish = () => show(index + 1, false);
      return;
    }
    fallbackTimer = setTimeout(() => show(index + 1, false), interval);
  }

  function pauseClock() {
    clearTimeout(fallbackTimer);
    progressAnimation?.pause();
  }

  function resumeClock() {
    if (!shouldRun()) return;
    if (progressAnimation?.playState === 'paused') progressAnimation.play();
    else startClock();
  }

  function updateToggle() {
    if (!toggle) return;
    toggle.setAttribute('aria-pressed', String(explicitPause));
    toggle.setAttribute('aria-label', explicitPause ? 'Play photo gallery' : 'Pause photo gallery');
    pauseIcon.hidden = explicitPause;
    playIcon.hidden = !explicitPause;
  }

  function show(next, announce = true) {
    activeImage()?.removeAttribute('style');
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const active = slideIndex === index;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
    });
    if (currentLabel) currentLabel.textContent = String(index + 1).padStart(2, '0');
    if (announce && status) status.textContent = `Photo ${index + 1} of ${slides.length}`;
    startClock();
  }

  gallery.querySelector('[data-gallery-prev]')?.addEventListener('click', () => show(index - 1));
  gallery.querySelector('[data-gallery-next]')?.addEventListener('click', () => show(index + 1));
  toggle?.addEventListener('click', () => {
    explicitPause = !explicitPause;
    updateToggle();
    explicitPause ? pauseClock() : resumeClock();
  });

  gallery.addEventListener('keydown', (event) => {
    if (slides.length < 2) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + 1);
    }
  });
  gallery.addEventListener('pointerenter', () => {
    pointerInside = true;
    pauseClock();
  });
  gallery.addEventListener('pointerleave', () => {
    pointerInside = false;
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = undefined;
    activeImage()?.removeAttribute('style');
    resumeClock();
  });
  gallery.addEventListener('focusin', () => {
    focusInside = true;
    pauseClock();
  });
  gallery.addEventListener('focusout', () => {
    setTimeout(() => {
      focusInside = gallery.contains(document.activeElement);
      resumeClock();
    });
  });
  document.addEventListener('visibilitychange', () => document.hidden ? pauseClock() : resumeClock());

  stage.addEventListener('pointermove', (event) => {
    if (!pointerDepth.matches || reduceMotion.matches) return;
    pointerEvent = event;
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = undefined;
      if (reduceMotion.matches || !pointerDepth.matches) return;
      const bounds = stage.getBoundingClientRect();
      const x = (pointerEvent.clientX - bounds.left) / bounds.width - 0.5;
      const y = (pointerEvent.clientY - bounds.top) / bounds.height - 0.5;
      const image = activeImage();
      if (image) image.style.transform = `translate3d(${(x * 8).toFixed(2)}px, ${(y * 6).toFixed(2)}px, 0) rotateX(${(-y * 0.8).toFixed(2)}deg) rotateY(${(x * 1.1).toFixed(2)}deg)`;
    });
  }, { passive: true });

  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) {
      explicitPause = true;
      updateToggle();
      pauseClock();
      activeImage()?.removeAttribute('style');
    }
  });

  updateToggle();
  show(0, false);
})();
