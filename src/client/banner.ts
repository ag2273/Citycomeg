const TICK = 250;

/** Moves the Banner between its Slides: by itself, with the dots, or with a finger. */
export function startBanner(banner: HTMLElement): void {
  const slides = [...banner.querySelectorAll<HTMLElement>('[data-slide]')];
  const controls = banner.querySelector<HTMLElement>('[data-controls]');
  const dots = [...banner.querySelectorAll<HTMLElement>('[data-dot]')];
  const toggle = banner.querySelector<HTMLElement>('[data-toggle]');
  const rtl = document.documentElement.dir === 'rtl';
  // Phones keep :hover on whatever was tapped last, so it only counts where there is a mouse.
  const mouse = matchMedia('(hover: hover)');
  let shown = 0;
  let waited = 0;
  let paused = false;
  let touch: Touch | undefined;

  const show = (index: number) => {
    shown = (index + slides.length) % slides.length;
    waited = 0;
    slides.forEach((slide, place) => { slide.inert = place !== shown; });
    controls!.className = `banner-controls on-${slides[shown]!.dataset.slide}`;
    dots.forEach((dot, place) => dot.setAttribute('aria-pressed', String(place === shown)));
  };
  const pause = (on: boolean) => {
    paused = on;
    waited = 0;
    banner.classList.toggle('paused', on);
    toggle?.setAttribute('aria-label', on ? toggle.dataset.play! : toggle.dataset.pause!);
  };

  banner.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button');
    if (!button) return;
    if (button === toggle) pause(!paused);
    if ('dot' in button.dataset) show(dots.indexOf(button));
    if (button.dataset.offer === undefined) return;
    const chosen = Number(button.dataset.offer);
    const area = button.closest('[data-offers]')!;
    area.querySelectorAll<HTMLElement>('.offer').forEach((offer, place) => { offer.inert = place !== chosen; });
    area.querySelectorAll('[data-offer]').forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    // A mouse stays over the offer and holds it; a finger does not, so the offer would slip away while it is being read.
    if (!mouse.matches) pause(true);
  });

  if (!controls) return;

  banner.addEventListener('touchstart', (event) => { touch = event.touches.length === 1 ? event.touches[0] : undefined; }, { passive: true });
  banner.addEventListener('touchcancel', () => { touch = undefined; });
  banner.addEventListener('touchend', (event) => {
    const [start, end] = [touch, event.changedTouches[0]];
    touch = undefined;
    if (!start || !end) return;
    const across = end.clientX - start.clientX;
    if (Math.abs(across) < 50 || Math.abs(across) < 2 * Math.abs(end.clientY - start.clientY)) return;
    show(shown + (across > 0 === rtl ? 1 : -1));
  });

  const held = () => paused || document.hidden || touch !== undefined || (mouse.matches && banner.matches(':hover')) || banner.querySelector(':focus-visible') !== null;
  setInterval(() => {
    if (held()) return;
    waited += TICK;
    if (waited >= Number(banner.dataset.banner) * 1000) show(shown + 1);
  }, TICK);
}
