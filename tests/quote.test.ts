import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { parseModel, measure, priceQuote, ModelError } from '../src/lib/quote.ts';
import { pricing } from '../src/data/pricing.ts';

// A 20 mm cube as 12 outward-facing triangles.
const V = [[0,0,0],[20,0,0],[20,20,0],[0,20,0],[0,0,20],[20,0,20],[20,20,20],[0,20,20]];
const F = [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];

function binaryStl(): Uint8Array {
  const buf = new ArrayBuffer(84 + F.length * 50);
  const dv = new DataView(buf);
  dv.setUint32(80, F.length, true);
  F.forEach((f, i) => f.forEach((vi, j) => V[vi].forEach((c, k) => dv.setFloat32(84 + i * 50 + 12 + (j * 3 + k) * 4, c, true))));
  return new Uint8Array(buf);
}
function asciiStl(): Uint8Array {
  const body = F.map((f) => `facet normal 0 0 0\nouter loop\n${f.map((vi) => `vertex ${V[vi].join(' ')}`).join('\n')}\nendloop\nendfacet`).join('\n');
  return strToU8(`solid cube\n${body}\nendsolid cube\n`);
}
function threeMf(unit = 'millimeter'): Uint8Array {
  const s = unit === 'centimeter' ? 0.1 : 1;
  const xml = `<?xml version="1.0"?><model unit="${unit}" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><object id="1" type="model"><mesh><vertices>${V.map((v) => `<vertex x="${v[0]*s}" y="${v[1]*s}" z="${v[2]*s}"/>`).join('')}</vertices><triangles>${F.map((f) => `<triangle v1="${f[0]}" v2="${f[1]}" v3="${f[2]}"/>`).join('')}</triangles></mesh></object></resources><build><item objectid="1"/></build></model>`;
  return zipSync({ '3D/3dmodel.model': strToU8(xml), '[Content_Types].xml': strToU8('<Types/>') });
}

for (const [name, file, bytes] of [
  ['binary STL', 'cube.stl', binaryStl()],
  ['ASCII STL', 'cube.STL', asciiStl()],
  ['3MF in mm', 'cube.3mf', threeMf()],
  ['3MF in cm', 'cube.3mf', threeMf('centimeter')],
] as const) {
  test(`measures a 20 mm cube from ${name}`, () => {
    const s = measure(parseModel(file, bytes));
    assert.equal(s.triangles, 12);
    assert.ok(Math.abs(s.volumeCm3 - 8) < 1e-6, `volume ${s.volumeCm3}`);
    assert.deepEqual(s.sizeMm, { x: 20, y: 20, z: 20 });
  });
}

test('prices with material, strength, setup and minimum', () => {
  const stats = { triangles: 12, volumeCm3: 8, sizeMm: { x: 20, y: 20, z: 20 } };
  const q = priceQuote(stats, { material: 'pla', strength: 'standard', quantity: 1 });
  assert.ok(Math.abs(q.grams - 8 * 1.24 * 0.45) < 1e-9);
  assert.equal(q.minimumApplied, true);
  assert.equal(q.totalCents, pricing.minimumOrderCents);
  const big = priceQuote({ ...stats, volumeCm3: 400 }, { material: 'pla', strength: 'standard', quantity: 1 });
  const grams = 400 * 1.24 * 0.45;
  const unit = Math.round(grams * 10 + (grams / 14 + 0.25) * 150);
  assert.equal(big.totalCents, unit + pricing.setupCents);
  assert.equal(big.minimumApplied, false);
});

test('applies quantity discount and rejects bad quantities', () => {
  const stats = { triangles: 12, volumeCm3: 100, sizeMm: { x: 50, y: 50, z: 40 } };
  const one = priceQuote(stats, { material: 'petg', strength: 'strong', quantity: 1 });
  const ten = priceQuote(stats, { material: 'petg', strength: 'strong', quantity: 10 });
  assert.equal(ten.discount, 0.15);
  assert.ok(ten.unitCents < one.unitCents);
  assert.throws(() => priceQuote(stats, { material: 'pla', strength: 'standard', quantity: 0 }), ModelError);
  assert.throws(() => priceQuote(stats, { material: 'gold', strength: 'standard', quantity: 1 }), ModelError);
});

test('flags parts too big for the printer, in any orientation', () => {
  const fitsRotated = priceQuote({ triangles: 12, volumeCm3: 10, sizeMm: { x: 300, y: 10, z: 10 } }, { material: 'pla', strength: 'light', quantity: 1 });
  assert.equal(fitsRotated.fits, false);
  const ok = priceQuote({ triangles: 12, volumeCm3: 10, sizeMm: { x: 250, y: 100, z: 20 } }, { material: 'pla', strength: 'light', quantity: 1 });
  assert.equal(ok.fits, true);
});

test('rejects unsupported and damaged files', () => {
  assert.throws(() => parseModel('part.step', new Uint8Array(10)), ModelError);
  assert.throws(() => parseModel('part.stl', new Uint8Array(20)), ModelError);
  assert.throws(() => parseModel('part.stl', strToU8('not a model at all, just some text here'.repeat(4))), ModelError);
  assert.throws(() => parseModel('part.3mf', strToU8('garbage')), ModelError);
});
