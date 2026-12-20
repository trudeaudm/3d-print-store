// POST /api/quote-checkout: prices an uploaded STL/3MF on the server with the
// same code the browser used, saves the file, and starts Stripe Checkout.
import { parseModel, measure, priceQuote, ModelError } from '../../lib/quote.ts';
import { materials, strengths, pricing } from '../../data/pricing.ts';
import { site } from '../../site.ts';
import { createCheckoutSession, shippingOptions, clean, handle, json, notify, HttpError, env as getEnv } from '../../lib/server.ts';
import type { APIRoute } from 'astro';
import { saveFile } from '../../lib/storage.ts';

export const prerender = false;

export const POST: APIRoute = ({ request }) =>
  handle(async () => {
    const env = getEnv();
    if (!env.STRIPE_SECRET_KEY) throw new HttpError(503, 'Online checkout is not set up yet. Please email us your file.');
    const form = await request.formData().catch(() => null);
    const file = form?.get('file');
    if (!form || !(file instanceof File)) throw new HttpError(400, 'Please upload a file first.');
    if (file.size > pricing.maxFileBytes) throw new HttpError(413, 'That file is too large for instant quotes. Please use the idea form.');

    const material = materials.find((m) => m.id === form.get('material'));
    const strength = strengths.find((s) => s.id === form.get('strength'));
    if (!material || !strength) throw new HttpError(400, 'Please choose a material and strength.');
    const color = clean(form.get('color'), 40);
    if (!material.colors.includes(color)) throw new HttpError(400, 'Please choose a color again.');
    const quantity = Math.floor(Number(form.get('quantity')));
    const notes = clean(form.get('notes'), 300);

    let quote, stats;
    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
      stats = measure(parseModel(file.name, bytes));
      quote = priceQuote(stats, { material: material.id, strength: strength.id, quantity });
    } catch (e) {
      if (e instanceof ModelError) throw new HttpError(400, e.message);
      throw e;
    }
    if (!quote.fits) throw new HttpError(400, 'This part is too big to print in one piece. Please use the idea form.');

    const id = crypto.randomUUID();
    const safeName = file.name.replace(/[^\w.-]+/g, '_').slice(-80);
    const key = `quotes/${new Date().toISOString().slice(0, 10)}/${id}/${safeName}`;
    await saveFile(key, bytes, { material: material.id, strength: strength.id, color, quantity: String(quantity), notes });

    const { x, y, z } = stats.sizeMm;
    const size = `${x.toFixed(0)}x${y.toFixed(0)}x${z.toFixed(0)} mm`;
    const origin = new URL(request.url).origin;
    const url = await createCheckoutSession(env, {
      mode: 'payment',
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: quote.totalCents,
            product_data: {
              name: `Custom print: ${safeName}`,
              description: `${quantity} x ${material.name}, ${strength.name} strength, ${color}, ${size}`,
            },
          },
        },
      ],
      success_url: `${origin}/thanks/`,
      cancel_url: `${origin}/custom-3d-printing/#quote`,
      shipping_address_collection: { allowed_countries: ['US'] },
      shipping_options: shippingOptions(quote.totalCents, site.freeShippingOverCents),
      phone_number_collection: { enabled: true },
      metadata: {
        order_type: 'custom_quote',
        file_key: key,
        material: material.id,
        strength: strength.id,
        color,
        quantity: String(quantity),
        size,
        grams_each: quote.grams.toFixed(1),
        notes,
      },
    });
    await notify(env, `Custom print checkout started: ${safeName}`, `File: ${key}\n${quantity} x ${material.name} ${strength.name} ${color}\nSize: ${size}\nNotes: ${notes}`);
    return json({ url });
  });
