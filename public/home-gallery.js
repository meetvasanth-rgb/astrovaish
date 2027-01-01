const galleryRotationDelay = 4000;

// Native scrolling stays available while automatic browsing is enabled.
// A gesture takes priority; automatic scrolling resumes after six quiet seconds.
function enableThumbnailScrolling(surface, cards) {
  if (!surface || cards.length < 2) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let timer, autoEndTimer, gesture;
  let visible = false, programmatic = false, suppressClick = false, resumeAt = 0;
  const keyboardFocus = () => surface.matches(':focus-visible') || !!surface.querySelector(':focus-visible');
  const step = () => cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
  function canRotate() {
    return !motion.matches && document.documentElement.dataset.userMotion!=='paused' && !document.hidden && visible && !gesture && !keyboardFocus() &&
      !document.documentElement.hasAttribute('data-temple-open') && surface.scrollWidth > surface.clientWidth + 2;
  }
  function schedule() {
    clearTimeout(timer);
    if (canRotate() && !programmatic) timer = setTimeout(advance, Math.max(galleryRotationDelay, resumeAt - Date.now()));
  }
  function finishAutomaticScroll() {
    clearTimeout(autoEndTimer); programmatic = false; schedule();
  }
  function advance() {
    if (!canRotate()) return;
    const max = surface.scrollWidth - surface.clientWidth;
    programmatic = true;
    const target = surface.scrollLeft >= max - 2 ? 0 : Math.min(max, surface.scrollLeft + step());
    surface.scrollTo({ left:target, behavior:'smooth' });
    autoEndTimer = setTimeout(finishAutomaticScroll, 1000);
  }
  function interact() {
    clearTimeout(timer); clearTimeout(autoEndTimer);
    if (programmatic) surface.scrollTo({ left:surface.scrollLeft, behavior:'instant' });
    programmatic = false; resumeAt = Date.now() + 6000;
  }
  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    interact(); suppressClick = false;
    gesture = { id:event.pointerId, x:event.clientX, y:event.clientY, left:surface.scrollLeft, type:event.pointerType };
  });
  surface.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return;
    suppressClick = true;
    if (gesture.type === 'touch') return; // Keep native touch scrolling and momentum.
    event.preventDefault();
    surface.setPointerCapture(event.pointerId);
    surface.dataset.dragging = 'true';
    surface.scrollLeft = gesture.left - dx;
  });
  function endGesture(event) {
    if (gesture?.id !== event.pointerId) return;
    if (event.type === 'pointerleave' && surface.hasPointerCapture(event.pointerId)) return;
    gesture = undefined; delete surface.dataset.dragging;
    resumeAt = Date.now() + 6000; schedule();
  }
  for (const event of ['pointerup','pointercancel','pointerleave','lostpointercapture']) surface.addEventListener(event,endGesture);
  surface.addEventListener('dragstart', event => event.preventDefault());
  surface.addEventListener('click', event => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false; event.preventDefault(); event.stopImmediatePropagation();
  },true);
  surface.addEventListener('wheel', () => { interact(); schedule(); }, {passive:true});
  surface.addEventListener('scroll', () => {
    if (!programmatic) { resumeAt = Date.now() + 6000; schedule(); }
  }, {passive:true});
  surface.addEventListener('scrollend', () => { if (programmatic) finishAutomaticScroll(); });
  surface.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault(); interact();
    const max = surface.scrollWidth - surface.clientWidth;
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? max :
      Math.max(0, Math.min(max, surface.scrollLeft + (event.key === 'ArrowRight' ? step() : -step())));
    surface.scrollTo({ left:target, behavior:motion.matches ? 'instant' : 'smooth' });
    schedule();
  });
  surface.addEventListener('focusin', event => {
    const card = event.target.closest('a');
    if (card?.matches(':focus-visible')) {
      const rect = card.getBoundingClientRect(), bounds = surface.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right) surface.scrollTo({left:surface.scrollLeft + rect.left - bounds.left,behavior:'instant'});
    }
    schedule();
  });
  surface.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange',schedule);
  document.addEventListener('astrovaish-motion-change',schedule);
  motion.addEventListener('change',schedule);
  new ResizeObserver(schedule).observe(surface);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); },{threshold:.25}).observe(surface);
}

enableThumbnailScrolling(document.getElementById('home-astrologer-track'), [...document.querySelectorAll('#home-astrologer-track > a')]);
enableThumbnailScrolling(document.querySelector('.devotional-window'), [...document.querySelectorAll('.devotional-group > figure')]);

function handleCarouselSwipes(surface, move, setInteracting) {
  let gesture;
  let suppressClick = false;

  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    gesture = { id:event.pointerId, x:event.clientX, y:event.clientY };
    setInteracting(true);
  });
  surface.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = Math.abs(event.clientX - gesture.x);
    const dy = Math.abs(event.clientY - gesture.y);
    if (dx >= 12 && dx > dy && !surface.hasPointerCapture(event.pointerId)) {
      surface.setPointerCapture(event.pointerId);
    }
  });
  function endGesture(event) {
    if (gesture?.id !== event.pointerId) return;
    if (event.type === 'lostpointercapture' && event.target !== surface) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = undefined;
    if (event.type === 'pointerup' && Math.abs(dx) >= 30 && Math.abs(dx) > Math.abs(dy)) {
      suppressClick = true;
      move(dx < 0 ? 1 : -1);
    }
    setInteracting(false);
  }
  for (const event of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) {
    surface.addEventListener(event, endGesture);
  }
  surface.addEventListener('dragstart', event => event.preventDefault());
  surface.addEventListener('click', event => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}

{
  const hero = document.querySelector('.site-hero');
  const frame = hero.querySelector('#home-hero-slides');
  const slides = [...frame.querySelectorAll('[data-hero-slide]')];
  const controls = hero.querySelector('.home-hero-controls');
  const dots = [...controls.querySelectorAll('[data-hero-dot]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let manuallySelected = false;
  let visible = false;
  let hovering = false;
  let interacting = false;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (manuallySelected || motion.matches || document.documentElement.hasAttribute('data-motion-paused') || !visible || document.hidden || hovering ||
        interacting || frame.contains(document.activeElement)) return;
    timer = setTimeout(() => move(1), galleryRotationDelay);
  }

  function showSlide(index) {
    slides[current].hidden = true;
    delete slides[current].dataset.currentSlide;
    dots[current].removeAttribute('aria-current');
    current = index;
    slides[current].hidden = false;
    window.AstrovaishImages?.load(slides[current].querySelector('img'));
    slides[current].dataset.currentSlide = '';
    dots[current].setAttribute('aria-current', 'true');
    schedule();
  }

  function move(amount) {
    showSlide((current + amount + slides.length) % slides.length);
  }

  controls.hidden = false;
  dots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
      manuallySelected = true;
      showSlide(index);
    });
  });
  hero.addEventListener('pointerenter', event => {
    hovering = event.pointerType === 'mouse' || event.pointerType === 'pen';
    schedule();
  });
  hero.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  handleCarouselSwipes(frame, move, active => {
    interacting = active;
    schedule();
  });
  frame.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    frame.focus({preventScroll:true});
    move(event.key === 'ArrowRight' ? 1 : -1);
  });
  frame.addEventListener('focusin', schedule);
  frame.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('astrovaish-motion-change', schedule);
  motion.addEventListener('change', schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, {threshold:.4}).observe(frame);
}
