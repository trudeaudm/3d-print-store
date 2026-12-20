// POST /api/request: the "describe your idea" form. Saves the request and any
// attachments to storage and emails the shop if email is set up.
import { clean, handle, json, notify, HttpError, type Env } from '../../src/lib/server.ts';
import { design } from '../../src/data/pricing.ts';

const MAX_FILES = 5;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

export const onRequestPost: PagesFunction<Env> = ({ request, env }) =>
  handle(async () => {
    const form = await request.formData().catch(() => null);
    if (!form) throw new HttpError(400, 'The form could not be read.');
    // Hidden field that people never see; bots tend to fill it in.
    if (clean(form.get('website'), 200)) return json({ ok: true });

    const name = clean(form.get('name'), 100);
    const email = clean(form.get('email'), 200);
    const description = String(form.get('description') ?? '').trim().slice(0, 4000);
    if (!name || !description) throw new HttpError(400, 'Please fill in your name and what you need.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Please enter a valid email address.');

    const service = design.services.find((x) => x.id === form.get('service')) ?? design.services[0];
    const units = ['mm', 'cm', 'in'].includes(String(form.get('units'))) ? String(form.get('units')) : 'mm';
    const dims = ['width', 'depth', 'height'].map((k) => {
      const n = Number(form.get(k));
      return Number.isFinite(n) && n > 0 ? String(Math.round(n * 100) / 100) : '?';
    });
    const size = dims.every((d) => d === '?') ? '' : `${dims.join(' x ')} ${units}`;
    const deadline = /^\d{4}-\d{2}-\d{2}$/.test(String(form.get('deadline'))) ? String(form.get('deadline')) : '';

    const files = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length > MAX_FILES) throw new HttpError(400, `Please attach up to ${MAX_FILES} files.`);
    if (files.some((f) => f.size > MAX_FILE_BYTES)) throw new HttpError(413, 'Each file must be under 25 MB.');

    if (!env.UPLOADS) throw new HttpError(503, 'The request form is not set up yet. Please email us instead.');
    const id = crypto.randomUUID();
    const base = `requests/${new Date().toISOString().slice(0, 10)}/${id}`;
    const saved: string[] = [];
    for (const f of files) {
      const key = `${base}/${f.name.replace(/[^\w.-]+/g, '_').slice(-80)}`;
      await env.UPLOADS.put(key, f.stream(), { httpMetadata: { contentType: f.type || 'application/octet-stream' } });
      saved.push(key);
    }
    const record = {
      id,
      receivedAt: new Date().toISOString(),
      name,
      email,
      service: service.id,
      size,
      deadline,
      town: clean(form.get('town'), 100),
      quantity: clean(form.get('quantity'), 10),
      description,
      files: saved,
    };
    await env.UPLOADS.put(`${base}/request.json`, JSON.stringify(record, null, 2), {
      httpMetadata: { contentType: 'application/json' },
    });
    await notify(
      env,
      `New request (${service.label}) from ${name}`,
      `${name} <${email}>\nService: ${service.label}\nSize: ${size || 'not given'}\nNeeded by: ${deadline || 'no date'}\nTown: ${record.town}\nQuantity: ${record.quantity}\n\n${description}\n\nFiles:\n${saved.join('\n') || '(none)'}`,
    );
    return json({ ok: true, id });
  });
