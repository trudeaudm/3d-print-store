import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { saveFile } from '../src/lib/storage.ts';

test('saves files and metadata under UPLOAD_DIR', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'uploads-'));
  process.env.UPLOAD_DIR = dir;
  await saveFile('quotes/2026-01-01/abc/part.stl', new Uint8Array([1, 2, 3]), { material: 'pla' });
  assert.deepEqual([...(await readFile(path.join(dir, 'quotes/2026-01-01/abc/part.stl')))], [1, 2, 3]);
  assert.equal(JSON.parse(await readFile(path.join(dir, 'quotes/2026-01-01/abc/part.stl.meta.json'), 'utf8')).material, 'pla');
});

test('refuses keys that would leave the folder', async () => {
  process.env.UPLOAD_DIR = await mkdtemp(path.join(tmpdir(), 'uploads-'));
  await assert.rejects(saveFile('../escape.txt', 'x'));
  await assert.rejects(saveFile('a//b.txt', 'x'));
});
