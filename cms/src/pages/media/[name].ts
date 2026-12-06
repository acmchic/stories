// Serves generated / uploaded story images (data/images). Login required (middleware).
import type { APIRoute } from 'astro';
import fs from 'node:fs/promises';
import { mediaPath } from '../../lib/images.ts';

export const GET: APIRoute = async ({ params }) => {
  const file = mediaPath(params.name || '');
  const data = file && (await fs.readFile(file).catch(() => null));
  if (!data) return new Response('Not found', { status: 404 });
  const type = file!.endsWith('.png') ? 'image/png' : file!.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  return new Response(data, { headers: { 'content-type': type, 'cache-control': 'private, max-age=86400' } });
};
