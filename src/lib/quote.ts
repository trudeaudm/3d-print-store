// Reads STL and 3MF models and prices a custom print. Runs unchanged in the
// browser (instant quote) and in the Cloudflare function (the price charged),
// so both always agree.
import { unzipSync, strFromU8 } from 'fflate';
import { materials, strengths, pricing } from '../data/pricing.ts';

export interface Mesh {
  // Flat list of triangle corners: x0,y0,z0, x1,y1,z1, x2,y2,z2 per triangle, in mm.
  positions: Float32Array;
  triangles: number;
}

export interface ModelStats {
  triangles: number;
  volumeCm3: number;
  sizeMm: { x: number; y: number; z: number };
}

export class ModelError extends Error {}

export function parseModel(fileName: string, bytes: Uint8Array): Mesh {
  const name = fileName.toLowerCase();
  if (name.endsWith('.3mf')) return parse3mf(bytes);
  if (name.endsWith('.stl')) return parseStl(bytes);
  throw new ModelError('Please upload an STL or 3MF file.');
}

export function parseStl(bytes: Uint8Array): Mesh {
  if (bytes.length < 84) throw new ModelError('This STL file is empty or damaged.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint32(80, true);
  // A binary STL is exactly 84 bytes of header plus 50 bytes per triangle.
  // Some binary files start with "solid" too, so the size is the reliable test.
  if (84 + count * 50 === bytes.length) {
    const positions = new Float32Array(count * 9);
    for (let i = 0; i < count; i++) {
      const base = 84 + i * 50 + 12; // skip the stored normal
      for (let j = 0; j < 9; j++) positions[i * 9 + j] = view.getFloat32(base + j * 4, true);
    }
    return checkMesh({ positions, triangles: count });
  }
  const text = new TextDecoder().decode(bytes);
  if (!/^\s*solid/i.test(text)) throw new ModelError('This STL file is damaged or not a real STL.');
  const nums: number[] = [];
  const re = /vertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g;
  for (let m = re.exec(text); m; m = re.exec(text)) nums.push(+m[1], +m[2], +m[3]);
  if (nums.length % 9 !== 0) throw new ModelError('This STL file has an incomplete triangle.');
  return checkMesh({ positions: Float32Array.from(nums), triangles: nums.length / 9 });
}

export function parse3mf(bytes: Uint8Array): Mesh {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, { filter: (f) => f.name.toLowerCase().endsWith('.model') });
  } catch {
    throw new ModelError('This 3MF file could not be opened.');
  }
  const out: number[] = [];
  for (const [path, data] of Object.entries(files)) {
    const xml = strFromU8(data);
    const unit = /unit="(\w+)"/.exec(xml)?.[1] ?? 'millimeter';
    const scale = UNIT_TO_MM[unit] ?? 1;
    // Each <mesh> holds its own vertex list; triangles index into it.
    const meshRe = /<mesh[\s>][\s\S]*?<\/mesh>/g;
    for (let mesh = meshRe.exec(xml); mesh; mesh = meshRe.exec(xml)) {
      const verts: number[] = [];
      const vRe = /<vertex\s+([^>]*?)\/?>/g;
      for (let v = vRe.exec(mesh[0]); v; v = vRe.exec(mesh[0])) {
        verts.push(attr(v[1], 'x') * scale, attr(v[1], 'y') * scale, attr(v[1], 'z') * scale);
      }
      const tRe = /<triangle\s+([^>]*?)\/?>/g;
      for (let t = tRe.exec(mesh[0]); t; t = tRe.exec(mesh[0])) {
        for (const k of ['v1', 'v2', 'v3']) {
          const i = attr(t[1], k);
          if (!Number.isInteger(i) || i < 0 || i * 3 + 2 >= verts.length) {
            throw new ModelError(`The 3MF file ${path} points at a missing vertex.`);
          }
          out.push(verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]);
        }
      }
    }
  }
  // Note: 3MF build transforms (copies, rotation) are not applied. Volume and
  // size are unaffected by rotation; extra copies are ordered as quantity.
  return checkMesh({ positions: Float32Array.from(out), triangles: out.length / 9 });
}

const UNIT_TO_MM: Record<string, number> = {
  micron: 0.001,
  millimeter: 1,
  centimeter: 10,
  inch: 25.4,
  foot: 304.8,
  meter: 1000,
};

function attr(attrs: string, name: string): number {
  const m = new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs);
  return m ? Number(m[1]) : NaN;
}

function checkMesh(mesh: Mesh): Mesh {
  if (mesh.triangles === 0) throw new ModelError('No 3D shape was found in this file.');
  for (let i = 0; i < mesh.positions.length; i++) {
    if (!Number.isFinite(mesh.positions[i])) throw new ModelError('This file has invalid coordinates.');
  }
  return mesh;
}

export function measure(mesh: Mesh): ModelStats {
  const p = mesh.positions;
  let vol = 0;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i], ay = p[i + 1], az = p[i + 2];
    const bx = p[i + 3], by = p[i + 4], bz = p[i + 5];
    const cx = p[i + 6], cy = p[i + 7], cz = p[i + 8];
    // Signed volume of the tetrahedron from the origin to this triangle.
    vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
    minX = Math.min(minX, ax, bx, cx); maxX = Math.max(maxX, ax, bx, cx);
    minY = Math.min(minY, ay, by, cy); maxY = Math.max(maxY, ay, by, cy);
    minZ = Math.min(minZ, az, bz, cz); maxZ = Math.max(maxZ, az, bz, cz);
  }
  return {
    triangles: mesh.triangles,
    // Inside-out models give a negative sum; the size is what matters.
    volumeCm3: Math.abs(vol) / 1000,
    sizeMm: { x: maxX - minX, y: maxY - minY, z: maxZ - minZ },
  };
}

export interface QuoteOptions {
  material: string;
  strength: string;
  quantity: number;
}

export interface Quote {
  grams: number;
  hours: number;
  unitCents: number;
  discount: number;
  totalCents: number;
  minimumApplied: boolean;
  fits: boolean;
  warnings: string[];
}

export function priceQuote(stats: ModelStats, opts: QuoteOptions): Quote {
  const material = materials.find((m) => m.id === opts.material);
  const strength = strengths.find((s) => s.id === opts.strength);
  if (!material) throw new ModelError('Unknown material.');
  if (!strength) throw new ModelError('Unknown strength.');
  const qty = Math.floor(opts.quantity);
  if (!(qty >= 1 && qty <= pricing.maxQuantity)) {
    throw new ModelError(`Quantity must be between 1 and ${pricing.maxQuantity}.`);
  }

  const warnings: string[] = [];
  const { x, y, z } = stats.sizeMm;
  const b = pricing.buildVolumeMm;
  // Any orientation that fits the build plate is fine, so compare sorted sizes.
  const dims = [x, y, z].sort((a, c) => a - c);
  const box = [b.x, b.y, b.z].sort((a, c) => a - c);
  const fits = dims.every((d, i) => d <= box[i]);
  if (!fits) warnings.push(`This part is larger than our ${b.x} x ${b.y} x ${b.z} mm printers. We can often split it; send it through the idea form.`);
  if (Math.max(x, y, z) < 5) warnings.push('This model is under 5 mm. It may be in inches or metres; check the units it was exported in.');

  const grams = stats.volumeCm3 * material.densityGPerCm3 * strength.fill;
  const hours = grams / pricing.gramsPerHour + 0.25;
  const unit = grams * material.centsPerGram + hours * pricing.centsPerPrintHour;
  const discount = pricing.quantityBreaks.find((q) => qty >= q.min)?.discount ?? 0;
  const unitCents = Math.round(unit * (1 - discount));
  let totalCents = unitCents * qty + pricing.setupCents;
  const minimumApplied = totalCents < pricing.minimumOrderCents;
  if (minimumApplied) totalCents = pricing.minimumOrderCents;

  return { grams, hours, unitCents, discount, totalCents, minimumApplied, fits, warnings };
}

export const formatCents = (c: number) =>
  (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
