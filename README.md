# Printsmith web store

The web store for a 3D printing business in St. Johnsbury, Vermont: stocked
printed products, a cart, and custom orders with an instant price from an
uploaded STL or 3MF file.

- **Pages**: [Astro](https://astro.build), built as static HTML for speed and search.
- **Server code**: three API routes in `src/pages/api/`, run by Astro's Node server.
- **Hosting**: [Render](https://render.com), set up from `render.yaml`.
- **Payments**: Stripe Checkout (no Stripe library; plain API calls).
- **Files**: customer uploads are saved to a Render persistent disk.

## Where things live

| What | File |
| --- | --- |
| Business name, location, pickup, service area | `src/site.ts` |
| Products and prices | `src/data/products.ts` |
| Shop categories | `src/data/collections.ts` |
| Custom print rates, materials, minimum order | `src/data/pricing.ts` |
| Model reading and pricing (browser and server) | `src/lib/quote.ts` |
| Cart checkout | `src/pages/api/checkout.ts` |
| Instant-quote checkout | `src/pages/api/quote-checkout.ts` |
| Custom and design requests | `src/pages/api/request.ts` |
| Where uploads are saved | `src/lib/storage.ts` |

Prices are always recalculated on the server from these files, so a shopper
can't change what they pay.

## Run it

```sh
npm install
npm run dev        # http://localhost:4321, pages and API routes
npm test           # quote engine, server helper and storage tests
npm run check      # type check
npm run build && npm start   # the production server, as Render runs it
```

Without a Stripe key, checkout returns a friendly "not set up yet" message.
To test payments locally, run with `STRIPE_SECRET_KEY=sk_test_... npm run dev`.
Uploads go to `./uploads` locally (git-ignored).

## Deploy to Render

1. In Render, choose **New > Blueprint** and pick this repository. Render reads
   `render.yaml` and creates one web service with a 1 GB disk for uploads.
   The plan is `0.5c-512mb` ($7/month). The free plan can't keep a disk and
   sleeps after 15 minutes, which would lose uploaded files.
2. When asked, enter `STRIPE_SECRET_KEY` (from the Stripe dashboard) and,
   optionally, `RESEND_API_KEY` to get an email for each custom request.
3. Add the domain under the service's **Settings > Custom Domains** and follow
   Render's DNS instructions at the registrar. Then set `url` in `src/site.ts`
   to the domain and `SHOP_EMAIL` to the real address.

Every push to `main` redeploys automatically.

## Orders

- Paid orders show in the Stripe dashboard. Custom-quote orders carry the
  uploaded file's path, material, strength, color, quantity and notes in the
  payment's metadata.
- Files are on the disk under `/var/data/uploads`: `quotes/<date>/<id>/` for
  instant-quote orders and `requests/<date>/<id>/` (with `request.json`) for
  custom and design requests. Open them from the service's **Shell** tab in
  Render, or set up email so each request arrives in your inbox.

## Before launch

- Set real rates in `src/data/pricing.ts` and check a few quotes against your slicer.
- Replace the placeholder products and SVG art with real items and photos.
- Replace sample gallery entries and the About text.
- Review the policies page.
- Only list designs you made or that are licensed for commercial sale.
