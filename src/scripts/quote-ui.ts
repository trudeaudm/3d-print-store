// Instant quote on the custom printing page: reads the file in the browser,
// draws a shaded preview, prices it, and sends the order to checkout.
import { parseModel, measure, priceQuote, formatCents, ModelError, type Mesh, type ModelStats } from '../lib/quote.ts';
import { materials, pricing } from '../data/pricing.ts';
import { toast } from './cart.ts';

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const fileInput = $<HTMLInputElement>('[data-file]');
const drop = $<HTMLElement>('[data-drop]');
const fileError = $<HTMLElement>('[data-file-error]');
const fileName = $<HTMLElement>('[data-file-name]');
const canvas = $<HTMLCanvasElement>('[data-preview]');
const colorSel = $<HTMLSelectElement>('[data-color]');
const qtyInput = $<HTMLInputElement>('[data-qty]');
const notesInput = $<HTMLInputElement>('[data-notes]');
const result = $<HTMLElement>('[data-result]');
const empty = $<HTMLElement>('[data-empty]');
const orderBtn = $<HTMLButtonElement>('[data-order]');
const orderError = $<HTMLElement>('[data-order-error]');

let current: { file: File; mesh: Mesh; stats: ModelStats } | null = null;

const selected = (name: string) =>
  (document.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '');

function showError(el: HTMLElement, msg: string) {
  el.textContent = msg;
  el.hidden = !msg;
}

async function loadFile(file: File) {
  showError(fileError, '');
  if (file.size > pricing.maxFileBytes) {
    showError(fileError, `That file is over ${Math.round(pricing.maxFileBytes / 1024 / 1024)} MB. Send it through the idea form instead.`);
    return;
  }
  fileName.textContent = `Reading ${file.name}...`;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mesh = parseModel(file.name, bytes);
    current = { file, mesh, stats: measure(mesh) };
    fileName.textContent = `${file.name} · ${current.stats.triangles.toLocaleString()} triangles`;
    canvas.hidden = false;
    draw(mesh);
    update();
  } catch (e) {
    current = null;
    canvas.hidden = true;
    fileName.textContent = '';
    showError(fileError, e instanceof ModelError ? e.message : 'We could not read that file. Try exporting it again as STL.');
    update();
  }
}

function update() {
  showError(orderError, '');
  if (!current) {
    result.hidden = true;
    empty.hidden = false;
    return;
  }
  const qty = Math.max(1, Math.min(pricing.maxQuantity, Math.floor(Number(qtyInput.value) || 1)));
  const q = priceQuote(current.stats, { material: selected('material'), strength: selected('strength'), quantity: qty });
  const { x, y, z } = current.stats.sizeMm;
  $('[data-total]').textContent = formatCents(q.totalCents);
  const parts = [`${qty} x ${formatCents(q.unitCents)}`];
  if (q.discount) parts.push(`${Math.round(q.discount * 100)}% quantity discount`);
  parts.push(`${formatCents(pricing.setupCents)} setup`);
  if (q.minimumApplied) parts.push(`raised to the ${formatCents(pricing.minimumOrderCents)} minimum`);
  $('[data-breakdown]').textContent = parts.join(' · ');
  $('[data-size]').textContent = `${x.toFixed(0)} x ${y.toFixed(0)} x ${z.toFixed(0)}`;
  $('[data-grams]').textContent = `${q.grams.toFixed(0)} g`;
  $('[data-hours]').textContent = q.hours < 1 ? `${Math.round(q.hours * 60)} min` : `${q.hours.toFixed(1)} h`;
  $('[data-warnings]').innerHTML = '';
  for (const w of q.warnings) {
    const p = document.createElement('p');
    p.className = 'alert';
    p.textContent = w;
    $('[data-warnings]').append(p);
  }
  orderBtn.disabled = !q.fits;
  result.hidden = false;
  empty.hidden = true;
}

function syncColors() {
  const m = materials.find((m) => m.id === selected('material'));
  if (!m) return;
  const keep = colorSel.value;
  colorSel.replaceChildren(...m.colors.map((c) => new Option(c, c, false, c === keep)));
  $('[data-material-note]').textContent = m.note;
}

// Shaded isometric preview: project every triangle, sort far to near, and
// paint with simple lighting. Large meshes are thinned for speed.
function draw(mesh: Mesh) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const p = mesh.positions;
  const step = Math.max(1, Math.ceil(mesh.triangles / 80000));
  const cosA = Math.cos(Math.PI / 4), sinA = Math.sin(Math.PI / 4);
  const tilt = 0.6, cosT = Math.cos(tilt), sinT = Math.sin(tilt);
  const proj = (x: number, y: number, z: number) => {
    const rx = x * cosA - y * sinA;
    const ry = x * sinA + y * cosA;
    return [rx, -(z * cosT - ry * sinT), ry * cosT + z * sinT] as const; // screen x, screen y, depth
  };
  const tris: { pts: number[]; depth: number; shade: number }[] = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const light = [0.4, -0.5, 0.77];
  for (let t = 0; t < mesh.triangles; t += step) {
    const i = t * 9;
    const a = proj(p[i], p[i + 1], p[i + 2]);
    const b = proj(p[i + 3], p[i + 4], p[i + 5]);
    const c = proj(p[i + 6], p[i + 7], p[i + 8]);
    // Normal in view space, from the projected corners.
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    const shade = Math.abs(nx * light[0] + ny * light[1] + nz * light[2]);
    tris.push({ pts: [a[0], a[1], b[0], b[1], c[0], c[1]], depth: (a[2] + b[2] + c[2]) / 3, shade });
    minX = Math.min(minX, a[0], b[0], c[0]); maxX = Math.max(maxX, a[0], b[0], c[0]);
    minY = Math.min(minY, a[1], b[1], c[1]); maxY = Math.max(maxY, a[1], b[1], c[1]);
  }
  tris.sort((m, n) => m.depth - n.depth);
  const W = canvas.width, H = canvas.height, pad = 40;
  const scale = Math.min((W - pad * 2) / (maxX - minX || 1), (H - pad * 2) / (maxY - minY || 1));
  const ox = (W - (maxX - minX) * scale) / 2 - minX * scale;
  const oy = (H - (maxY - minY) * scale) / 2 - minY * scale;
  ctx.clearRect(0, 0, W, H);
  for (const t of tris) {
    const l = 0.35 + 0.65 * t.shade;
    ctx.fillStyle = `rgb(${Math.round(232 * l)},${Math.round(137 * l)},${Math.round(44 * l)})`;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.beginPath();
    ctx.moveTo(t.pts[0] * scale + ox, t.pts[1] * scale + oy);
    ctx.lineTo(t.pts[2] * scale + ox, t.pts[3] * scale + oy);
    ctx.lineTo(t.pts[4] * scale + ox, t.pts[5] * scale + oy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

async function order() {
  if (!current) return;
  showError(orderError, '');
  orderBtn.disabled = true;
  orderBtn.textContent = 'Starting checkout...';
  const form = new FormData();
  form.set('file', current.file);
  form.set('material', selected('material'));
  form.set('strength', selected('strength'));
  form.set('color', colorSel.value);
  form.set('quantity', qtyInput.value);
  form.set('notes', notesInput.value);
  try {
    const res = await fetch('/api/quote-checkout', { method: 'POST', body: form });
    const data: { url?: string; error?: string } = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) throw new Error(data.error || 'Checkout is not available right now.');
    window.location.href = data.url;
  } catch (e) {
    showError(orderError, e instanceof Error ? e.message : String(e));
    orderBtn.disabled = false;
    orderBtn.textContent = 'Order and pay';
  }
}

fileInput.addEventListener('change', () => fileInput.files?.[0] && loadFile(fileInput.files[0]));
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('over');
  const f = e.dataTransfer?.files?.[0];
  if (f) loadFile(f);
});
document.querySelectorAll('input[name="material"]').forEach((el) => el.addEventListener('change', () => { syncColors(); update(); }));
document.querySelectorAll('input[name="strength"]').forEach((el) => el.addEventListener('change', update));
qtyInput.addEventListener('input', update);
orderBtn.addEventListener('click', order);

// Idea form: sent as multipart so photos and files come along.
const ideaForm = document.querySelector<HTMLFormElement>('[data-idea-form]');
const ideaStatus = $<HTMLElement>('[data-idea-status]');
ideaForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = ideaForm.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const data = new FormData(ideaForm);
  const files = data.getAll('files').filter((f) => f instanceof File && f.size > 0) as File[];
  if (files.length > 5) {
    showError(ideaStatus, 'Please attach up to 5 files.');
    return;
  }
  btn.disabled = true;
  btn.textContent = 'Sending...';
  try {
    const res = await fetch('/api/request', { method: 'POST', body: data });
    const out: { error?: string } = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || 'Your request could not be sent. Please email us instead.');
    ideaForm.reset();
    ideaStatus.className = 'alert';
    showError(ideaStatus, "Thanks! We got your request and will reply by email within one business day.");
    toast('Request sent');
  } catch (err) {
    ideaStatus.className = 'alert error';
    showError(ideaStatus, err instanceof Error ? err.message : String(err));
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send my request';
  }
});
