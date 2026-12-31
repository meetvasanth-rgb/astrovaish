const galleryRotationDelay = 4000;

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
    if (manuallySelected || motion.matches || !visible || document.hidden || hovering ||
        interacting || frame.contains(document.activeElement)) return;
    timer = setTimeout(() => move(1), galleryRotationDelay);
  }

  function showSlide(index) {
    slides[current].hidden = true;
    delete slides[current].dataset.currentSlide;
    dots[current].removeAttribute('aria-current');
    current = index;
    slides[current].hidden = false;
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
  motion.addEventListener('change', schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, {threshold:.4}).observe(frame);
}

{
  const gallery = document.querySelector('.home-astrologers');
  const track = document.querySelector('#home-astrologer-track');
  const controls = gallery.querySelector('.home-astrologer-controls');
  const playback = controls.querySelector('[data-gallery-playback]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let timer;
  let paused = motion.matches;
  let visible = false;
  let hovering = false;
  let touching = false;

  function schedule() {
    clearTimeout(timer);
    if (paused || !visible || document.hidden || hovering || touching || track.scrollWidth <= track.clientWidth || track.contains(document.activeElement)) return;
    timer = setTimeout(() => move(1), galleryRotationDelay);
  }

  function move(direction) {
    const max = track.scrollWidth - track.clientWidth;
    const current = track.scrollLeft;
    const step = track.children[1].offsetLeft - track.firstElementChild.offsetLeft;
    let target = Math.max(0, Math.min(max, (Math.round(current / step) + direction) * step));
    if (direction > 0 && current >= max - 2) target = 0;
    if (direction < 0 && current >= max - 2) target = Math.max(0, (Math.ceil((max - 2) / step) - 1) * step);
    if (direction < 0 && current <= 2) target = max;
    track.scrollTo({left:target, behavior:motion.matches ? 'instant' : 'smooth'});
    schedule();
  }

  function updatePlayback() {
    playback.dataset.paused = String(paused);
    playback.setAttribute('aria-label', paused ? 'Start automatic scrolling' : 'Pause automatic scrolling');
    schedule();
  }

  new ResizeObserver(() => {
    controls.hidden = track.scrollWidth <= track.clientWidth;
    schedule();
  }).observe(track);
  updatePlayback();
  playback.addEventListener('click', () => { paused = !paused; updatePlayback(); });
  track.addEventListener('pointerenter', event => {
    hovering = event.pointerType === 'mouse' || event.pointerType === 'pen';
    schedule();
  });
  track.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  handleCarouselSwipes(track, move, active => {
    touching = active;
    schedule();
  });
  track.addEventListener('scroll', schedule, {passive:true});
  track.addEventListener('focusin', event => {
    const card = event.target.closest('a');
    if (card) {
      const start = card.offsetLeft - track.firstElementChild.offsetLeft;
      const end = start + card.offsetWidth;
      if (start < track.scrollLeft || end > track.scrollLeft + track.clientWidth) {
        track.scrollTo({left:start, behavior:'instant'});
      }
    }
    schedule();
  });
  track.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', event => { paused = event.matches; updatePlayback(); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, {threshold:.4}).observe(track);
}

{
  const mobileMotion = matchMedia('(max-width: 720px) and (prefers-reduced-motion: no-preference)');
  const sections = [...document.querySelectorAll('[data-scroll-reveal]')];
  const cards = sections.flatMap(section=>[...section.querySelectorAll(':scope > :is(a,button)')]);
  const bottomNav = document.querySelector('.site-bottom-nav');
  const viewport = window.visualViewport;
  const previousProgress = new WeakMap();
  let frame;

  function updateCardMotion() {
    frame = undefined;
    if (!mobileMotion.matches) return;

    const top = viewport?.offsetTop ?? 0;
    const viewportBottom = top + (viewport?.height ?? innerHeight);
    const bottom = bottomNav.offsetHeight
      ? Math.min(viewportBottom,bottomNav.getBoundingClientRect().top)
      : viewportBottom;
    const revealDistance = Math.min(220,(bottom-top)*.45);
    if (revealDistance<=0) return;

    const sectionTops = new Map(sections.map(section=>[section,section.getBoundingClientRect().top]));
    const progress = cards.map(card => {
      const height = card.offsetHeight;
      if (!height) return {value:1,direction:1};
      // The positioned parent and layout offset give the card bounds before its visual transform.
      const cardTop = sectionTops.get(card.parentElement)+card.offsetTop;
      const fromBottom = bottom-cardTop;
      const fromTop = cardTop+height-top;
      const depth = Math.min(fromBottom,fromTop);
      const fraction = Math.max(0,Math.min(1,depth/revealDistance));
      const value = Number((fraction*fraction*(3-2*fraction)).toFixed(2));
      const artworkOnly = card.parentElement.dataset.scrollReveal==='artwork';
      return {value,direction:artworkOnly ? 0 : fromBottom<=fromTop ? 1 : -1};
    });
    cards.forEach((card,index) => {
      const {value,direction} = progress[index];
      const previous = previousProgress.get(card);
      if (previous?.value===value && (value===1 || previous.direction===direction)) return;
      previousProgress.set(card,progress[index]);
      if (value===1) {
        card.style.removeProperty('--scroll-art-opacity');
        card.style.removeProperty('--scroll-card-transform');
        return;
      }
      if (direction===0) {
        card.style.setProperty('--scroll-art-opacity',(0.76+0.24*value).toFixed(3));
        card.style.setProperty('--scroll-card-transform',`scale(${(0.97+0.03*value).toFixed(3)})`);
      } else {
        const offset = ((1-value)*direction*22).toFixed(1);
        const scale = (0.95+0.05*value).toFixed(3);
        card.style.setProperty('--scroll-art-opacity',(0.64+0.36*value).toFixed(3));
        card.style.setProperty('--scroll-card-transform',`translateY(${offset}px) scale(${scale})`);
      }
    });
  }

  function scheduleCardMotion() {
    if (mobileMotion.matches && frame===undefined) frame = requestAnimationFrame(updateCardMotion);
  }

  window.addEventListener('scroll',scheduleCardMotion,{passive:true});
  window.addEventListener('resize',scheduleCardMotion);
  viewport?.addEventListener('resize',scheduleCardMotion);
  viewport?.addEventListener('scroll',scheduleCardMotion,{passive:true});
  mobileMotion.addEventListener('change',scheduleCardMotion);
  if (typeof ResizeObserver === 'function') {
    const sectionObserver = new ResizeObserver(scheduleCardMotion);
    sections.forEach(section=>sectionObserver.observe(section));
    sectionObserver.observe(bottomNav);
  }
  scheduleCardMotion();
}
