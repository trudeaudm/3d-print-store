// POST /api/checkout: turns the cart into a Stripe Checkout session.
// Prices come from the product list, never from the browser.
import { productById } from '../../data/products.ts';
import { site } from '../../site.ts';
import { createCheckoutSession, shippingOptions, clean, handle, json, HttpError, env as getEnv } from '../../lib/server.ts';
import type { APIRoute } from 'astro';

interface Line { id?: unknown; color?: unknown; text?: unknown; qty?: unknown }

export const prerender = false;

export const POST: APIRoute = ({ request }) =>
  handle(async () => {
    const env = getEnv();
    const body = (await request.json().catch(() => null)) as { lines?: Line[] } | null;
    const lines = Array.isArray(body?.lines) ? body!.lines.slice(0, 50) : [];
    if (!lines.length) throw new HttpError(400, 'Your cart is empty.');

    let subtotal = 0;
    const items = lines.map((l) => {
      const p = productById(String(l.id));
      if (!p) throw new HttpError(400, 'An item in your cart is no longer available. Please remove it and try again.');
      const color = clean(l.color, 60);
      if (!p.colors.includes(color)) throw new HttpError(400, `Please choose a color for ${p.name} again.`);
      const qty = Math.floor(Number(l.qty));
      if (!(qty >= 1 && qty <= 20)) throw new HttpError(400, 'Quantities must be between 1 and 20.');
      const text = p.personalization ? clean(l.text, p.personalization.maxLength) : '';
      if (p.personalization && !text) throw new HttpError(400, `Please add your text for ${p.name}.`);
      subtotal += p.priceCents * qty;
      return {
        quantity: qty,
        price_data: {
          currency: 'usd',
          unit_amount: p.priceCents,
          product_data: {
            name: p.name,
            description: text ? `${color}, text: "${text}"` : color,
            metadata: { product_id: p.id, color, text },
          },
        },
      };
    });

    const origin = new URL(request.url).origin;
    const url = await createCheckoutSession(env, {
      mode: 'payment',
      line_items: items,
      success_url: `${origin}/thanks/?from=cart`,
      cancel_url: `${origin}/shop/?cart=1`,
      shipping_address_collection: { allowed_countries: ['US'] },
      shipping_options: shippingOptions(subtotal, site.freeShippingOverCents),
      phone_number_collection: { enabled: true },
      metadata: { order_type: 'stock' },
    });
    return json({ url });
  });
