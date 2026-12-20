import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripeForm, shippingOptions } from '../src/lib/server.ts';

test('encodes nested objects and arrays the way Stripe expects', () => {
  const f = stripeForm({
    mode: 'payment',
    line_items: [{ quantity: 2, price_data: { currency: 'usd', unit_amount: 1200, product_data: { name: 'Octopus' } } }],
    shipping_address_collection: { allowed_countries: ['US'] },
    skipped: undefined,
  });
  assert.equal(f.get('mode'), 'payment');
  assert.equal(f.get('line_items[0][quantity]'), '2');
  assert.equal(f.get('line_items[0][price_data][product_data][name]'), 'Octopus');
  assert.equal(f.get('shipping_address_collection[allowed_countries][0]'), 'US');
  assert.equal(f.has('skipped'), false);
});

test('ships free over the threshold and always offers local pickup', () => {
  const [ship, pickup] = shippingOptions(6000, 5000);
  assert.equal(ship.shipping_rate_data.fixed_amount.amount, 0);
  assert.equal(shippingOptions(1000, 5000)[0].shipping_rate_data.fixed_amount.amount, 695);
  assert.match(pickup.shipping_rate_data.display_name, /pickup/i);
});
