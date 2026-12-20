// Shopping cart kept in the browser. Only product ids, options and quantities
// are sent to checkout; the server looks up every price itself.
import { productById } from '../data/products.ts';
import { formatCents } from '../lib/quote.ts';

export interface CartLine {
  id: string;
  color: string;
  text?: string;
  qty: number;
}

const KEY = 'cart-v1';
const MAX_QTY = 20;

export function readCart(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((l) => productById(l.id)) : [];
  } catch {
    return [];
  }
}

function writeCart(lines: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(lines));
  render();
}

const sameLine = (a: CartLine, b: CartLine) => a.id === b.id && a.color === b.color && (a.text ?? '') === (b.text ?? '');

export function addToCart(line: CartLine) {
  const lines = readCart();
  const existing = lines.find((l) => sameLine(l, line));
  if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + line.qty);
  else lines.push({ ...line, qty: Math.min(MAX_QTY, line.qty) });
  writeCart(lines);
  toast('Added to cart');
}

function setQty(index: number, qty: number) {
  const lines = readCart();
  if (!lines[index]) return;
  if (qty <= 0) lines.splice(index, 1);
  else lines[index].qty = Math.min(MAX_QTY, qty);
  writeCart(lines);
}

export function toast(msg: string) {
  const el = document.querySelector<HTMLElement>('[data-toast]');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  window.setTimeout(() => el.classList.remove('show'), 2200);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function render() {
  const lines = readCart();
  const count = lines.reduce((n, l) => n + l.qty, 0);
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    if (el.textContent !== String(count)) {
      el.textContent = String(count);
      el.classList.remove('bump');
      void (el as HTMLElement).offsetWidth; // restart the animation
      el.classList.add('bump');
    }
  });
  const box = document.querySelector('[data-cart-items]');
  const subtotalEl = document.querySelector('[data-cart-subtotal]');
  const checkout = document.querySelector<HTMLButtonElement>('[data-checkout]');
  if (!box || !subtotalEl || !checkout) return;
  if (!lines.length) {
    box.innerHTML = '<div class="empty-cart"><p>Your cart is empty.</p><a class="btn alt" href="/shop/">Browse the shop</a></div>';
  } else {
    box.innerHTML = lines
      .map((l, i) => {
        const p = productById(l.id)!;
        return `<div class="line">
          <img src="${p.image}" alt="">
          <div>
            <div class="line-name">${esc(p.name)}</div>
            <div class="line-meta">${esc(l.color)}${l.text ? ` &middot; "${esc(l.text)}"` : ''}</div>
            <div class="qty">
              <button type="button" data-dec="${i}" aria-label="One fewer">&minus;</button>
              <span>${l.qty}</span>
              <button type="button" data-inc="${i}" aria-label="One more">+</button>
            </div>
          </div>
          <div class="price">${formatCents(p.priceCents * l.qty)}</div>
        </div>`;
      })
      .join('');
  }
  const subtotal = lines.reduce((n, l) => n + productById(l.id)!.priceCents * l.qty, 0);
  subtotalEl.textContent = formatCents(subtotal);
  checkout.disabled = !lines.length;
}

function openCart() {
  const d = document.querySelector<HTMLElement>('[data-drawer]');
  d?.classList.add('open');
  d?.setAttribute('aria-hidden', 'false');
  d?.querySelector<HTMLElement>('.close-btn')?.focus();
}
function closeCart() {
  const d = document.querySelector<HTMLElement>('[data-drawer]');
  d?.classList.remove('open');
  d?.setAttribute('aria-hidden', 'true');
}

async function checkout(btn: HTMLButtonElement) {
  const err = document.querySelector<HTMLElement>('[data-cart-error]')!;
  err.hidden = true;
  btn.disabled = true;
  btn.textContent = 'Starting checkout...';
  try {
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lines: readCart() }),
    });
    const data: { url?: string; error?: string } = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) throw new Error(data.error || 'Checkout is not available right now.');
    window.location.href = data.url;
  } catch (e) {
    err.textContent = e instanceof Error ? e.message : String(e);
    err.hidden = false;
    btn.disabled = false;
    btn.textContent = 'Check out';
  }
}

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('[data-cart-open]')) openCart();
  else if (t.closest('[data-cart-close]')) closeCart();
  else if (t.closest('[data-checkout]')) checkout(t.closest('[data-checkout]') as HTMLButtonElement);
  const inc = t.closest<HTMLElement>('[data-inc]');
  const dec = t.closest<HTMLElement>('[data-dec]');
  if (inc || dec) {
    const i = Number((inc ?? dec)!.dataset[inc ? 'inc' : 'dec']);
    const line = readCart()[i];
    if (line) setQty(i, line.qty + (inc ? 1 : -1));
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeCart();
});
window.addEventListener('storage', (e) => e.key === KEY && render());
if (new URLSearchParams(location.search).has('cart')) openCart();
render();
