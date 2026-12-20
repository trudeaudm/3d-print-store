// Helpers shared by the Cloudflare Pages Functions in /functions.

// The part of Cloudflare's R2 bucket API these functions use.
export interface Bucket {
  put(
    key: string,
    value: ReadableStream | ArrayBuffer | ArrayBufferView | string,
    options?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> },
  ): Promise<unknown>;
}

export interface Env {
  STRIPE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  SHOP_EMAIL?: string;
  UPLOADS?: Bucket;
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Stripe's API takes form-encoded nested fields, e.g. line_items[0][quantity].
export function stripeForm(obj: Record<string, unknown>, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') stripeForm(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export async function createCheckoutSession(env: Env, params: Record<string, unknown>): Promise<string> {
  if (!env.STRIPE_SECRET_KEY) throw new HttpError(503, 'Online checkout is not set up yet. Please email us to order.');
  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: stripeForm(params),
  });
  const data = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !data.url) {
    console.error('Stripe error', res.status, data.error?.message);
    throw new HttpError(502, 'Checkout could not be started. Please try again in a minute.');
  }
  return data.url;
}

// Shipping choices shown at checkout. Rates are placeholders to set before launch.
export function shippingOptions(subtotalCents: number, freeOverCents: number) {
  const ship = subtotalCents >= freeOverCents
    ? { display_name: 'Free shipping (USPS or UPS)', amount: 0 }
    : { display_name: 'Standard shipping (USPS or UPS)', amount: 695 };
  return [
    {
      shipping_rate_data: {
        type: 'fixed_amount',
        display_name: ship.display_name,
        fixed_amount: { amount: ship.amount, currency: 'usd' },
        delivery_estimate: { minimum: { unit: 'business_day', value: 3 }, maximum: { unit: 'business_day', value: 8 } },
      },
    },
    {
      shipping_rate_data: {
        type: 'fixed_amount',
        display_name: 'Free local pickup in St. Johnsbury, VT',
        fixed_amount: { amount: 0, currency: 'usd' },
      },
    },
  ];
}

export const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

export async function notify(env: Env, subject: string, text: string) {
  if (!env.RESEND_API_KEY || !env.SHOP_EMAIL) return;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: `Printsmith <${env.SHOP_EMAIL}>`, to: [env.SHOP_EMAIL], subject, text }),
  });
  if (!res.ok) console.error('Email failed', res.status, await res.text());
}

export function handle(fn: () => Promise<Response>): Promise<Response> {
  return fn().catch((e) => {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Something went wrong. Please try again or email us.' }, 500);
  });
}
