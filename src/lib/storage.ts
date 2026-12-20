// Saves customer uploads and requests to a folder. On Render this folder is a
// persistent disk mounted at UPLOAD_DIR, so files survive deploys and restarts.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = () => path.resolve(process.env.UPLOAD_DIR || './uploads');

export async function saveFile(key: string, data: Uint8Array | string, meta?: Record<string, string>) {
  // Keys are built by our own code, but refuse anything that could leave the folder.
  if (key.split('/').some((part) => part === '..' || part === '')) throw new Error(`Bad storage key: ${key}`);
  const full = path.join(root(), key);
  if (!full.startsWith(root() + path.sep)) throw new Error(`Bad storage key: ${key}`);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data);
  if (meta) await writeFile(`${full}.meta.json`, JSON.stringify(meta, null, 2));
  return key;
}
