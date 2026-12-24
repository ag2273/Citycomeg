/** Moves the Banner between its Slides: by itself, with the dots, or with a finger. */
export function startBanner(banner: HTMLElement): void {
  const slides = [...banner.querySelectorAll<HTMLElement>('[data-slide]')];
  const dots = banner.querySelector<HTMLElement>('[data-dots]');
  const rtl = document.documentElement.dir === 'rtl';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let shown = 0;
  /** Choosing a Slide or an offer ends the automatic turning, so nothing moves away from someone who is reading. */
  let automatic = true;

  const show = (index: number) => {
    shown = (index + slides.length) % slides.length;
    slides.forEach((slide, place) => { slide.inert = place !== shown; });
    dots!.className = `dots on-${slides[shown]!.dataset.slide}`;
    [...dots!.children].forEach((dot, place) => dot.setAttribute('aria-pressed', String(place === shown)));
  };

  banner.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button');
    if (!button) return;
    automatic = false;
    if (button.parentElement === dots) show([...dots!.children].indexOf(button));
    if (button.dataset.offer === undefined) return;
    const chosen = Number(button.dataset.offer);
    const area = button.closest('[data-offers]')!;
    area.querySelectorAll<HTMLElement>('.offer').forEach((offer, place) => { offer.inert = place !== chosen; });
    area.querySelectorAll('[data-offer]').forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
  });

  if (!dots) return;

  let start: Touch | undefined;
  banner.addEventListener('touchstart', (event) => { start = event.touches.length === 1 ? event.touches[0] : undefined; }, { passive: true });
  banner.addEventListener('touchend', (event) => {
    const end = event.changedTouches[0];
    if (!start || !end) return;
    const across = end.clientX - start.clientX;
    if (Math.abs(across) < 50 || Math.abs(across) < 2 * Math.abs(end.clientY - start.clientY)) return;
    automatic = false;
    show(shown + (across > 0 === rtl ? 1 : -1));
  });

  setInterval(() => {
    if (automatic && !calm.matches && !document.hidden && !banner.matches(':hover, :focus-within')) show(shown + 1);
  }, Number(banner.dataset.banner) * 1000);
}
