# Printsmith web store

The web store for a 3D printing business in St. Johnsbury, Vermont: stocked
printed products, a cart, and custom orders with an instant price from an
uploaded STL or 3MF file.

- **Pages**: [Astro](https://astro.build), built as static HTML for speed and search.
- **Server code**: Cloudflare Pages Functions in `functions/api/`.
- **Payments**: Stripe Checkout (no Stripe library; plain API calls).
- **Files**: customer uploads go to a Cloudflare R2 bucket.

## Where things live

| What | File |
| --- | --- |
| Business name, location, pickup, service area | `src/site.ts` |
| Products and prices | `src/data/products.ts` |
| Shop categories | `src/data/collections.ts` |
| Custom print rates, materials, minimum order | `src/data/pricing.ts` |
| Model reading and pricing (browser and server) | `src/lib/quote.ts` |
| Cart checkout | `functions/api/checkout.ts` |
| Instant-quote checkout | `functions/api/quote-checkout.ts` |
| "Describe your idea" requests | `functions/api/request.ts` |

Prices are always recalculated on the server from these files, so a shopper
can't change what they pay.

## Run it

```sh
npm install
npm run dev        # pages only, at http://localhost:4321
npm run build && npm run preview   # pages + functions, at http://localhost:8788
npm test           # quote engine and server helper tests
npm run check      # type check
```

Without a Stripe key, checkout returns a friendly "not set up yet" message.
For local Stripe testing, put `STRIPE_SECRET_KEY=sk_test_...` in `.dev.vars`
(git-ignored).

## Deploy to Cloudflare Pages

1. Create an R2 bucket named `printsmith-uploads`.
2. In Cloudflare Pages, connect this repository. Build command `npm run build`,
   output directory `dist`.
3. Bind the bucket as `UPLOADS` (Settings > Functions > R2 bindings).
4. Add secrets: `STRIPE_SECRET_KEY`, and optionally `RESEND_API_KEY` plus
   `SHOP_EMAIL` to get an email for each custom request.
5. Point the domain at the Pages project and set `url` in `src/site.ts`.

## Orders

- Paid orders show in the Stripe dashboard. Custom-quote orders carry the
  uploaded file's R2 key, material, strength, color, quantity and notes in the
  payment's metadata.
- Idea requests are saved under `requests/<date>/<id>/` in R2 with any
  attachments, and emailed if email is configured.

## Before launch

- Set real rates in `src/data/pricing.ts` and check a few quotes against your slicer.
- Replace the placeholder products and SVG art with real items and photos.
- Replace sample gallery entries and the About text.
- Review the policies page.
- Only list designs you made or that are licensed for commercial sale.
