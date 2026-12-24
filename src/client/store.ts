import { startBanner } from './banner.ts';
import { addToCart, showCount } from './cart-store.ts';

showCount();
// Another tab may change the Cart, and the back button may restore an old page.
addEventListener('storage', () => showCount());
addEventListener('pageshow', () => showCount());

document.querySelectorAll<HTMLElement>('[data-banner]').forEach(startBanner);

let toastTimer = 0;
function showToast(added: boolean): void {
  const toast = document.querySelector<HTMLElement>('[data-toast]')!;
  const link = Object.assign(document.createElement('a'), { href: toast.dataset.cart!, textContent: toast.dataset.view! });
  toast.replaceChildren(added ? toast.dataset.added! : toast.dataset.full!, link);
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toast.hidden = true), 5000);
}

function toggle(button: HTMLElement): void {
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  document.getElementById(button.getAttribute('aria-controls')!)!.classList.toggle('open', open);
}

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLElement>('button');
  if (!button) return;
  const { add, step, image, expand } = button.dataset;
  const quantity = button.closest('[data-buy]')?.querySelector<HTMLOutputElement>('[data-quantity]');
  if (add) {
    showToast(addToCart(Number(add), Number(quantity?.value ?? 1)));
  } else if (step && quantity) {
    quantity.value = String(Math.max(1, Number(quantity.value) + Number(step)));
  } else if (image) {
    document.querySelector<HTMLImageElement>('[data-main-image]')!.src = image;
    for (const other of document.querySelectorAll('[data-image]')) other.setAttribute('aria-pressed', String(other === button));
  } else if (expand) {
    document.getElementById(expand)!.classList.remove('clipped');
    button.remove();
  } else if ('menu' in button.dataset || 'filter' in button.dataset) {
    toggle(button);
  }
});

document.addEventListener('change', (event) => {
  const field = event.target as HTMLSelectElement;
  if ('submit' in field.dataset) field.form?.requestSubmit();
});

// Keep empty boxes out of the address.
document.querySelector<HTMLFormElement>('#filters')?.addEventListener('formdata', (event) => {
  for (const name of ['min', 'max']) if (!event.formData.get(name)) event.formData.delete(name);
  if (event.formData.get('sort') === 'new') event.formData.delete('sort');
});
