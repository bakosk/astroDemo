import type { APIRoute } from 'astro';
import { uploadImage } from '../../lib/github';

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const POST: APIRoute = async ({ request, session }) => {
  const user = await session?.get('user');
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  const { slug, filename, dataUrl } = body as Record<string, unknown>;

  if (typeof slug !== 'string' || typeof filename !== 'string' || typeof dataUrl !== 'string') {
    return new Response('Missing required fields', { status: 400 });
  }

  // Validate it's an image data URL
  if (!dataUrl.startsWith('data:image/')) {
    return new Response('Invalid file type', { status: 400 });
  }

  // Check size (base64 is ~4/3 of original; rough check)
  const base64 = dataUrl.replace(/^data:image\/[^;]+;base64,/, '');
  if (base64.length * 0.75 > MAX_SIZE_BYTES) {
    return new Response('File too large (max 5 MB)', { status: 413 });
  }

  // Sanitize slug and filename
  const safeSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 100);
  if (!safeSlug || !safeFilename) {
    return new Response('Invalid slug or filename', { status: 400 });
  }

  try {
    const rawUrl = await uploadImage(safeSlug, safeFilename, dataUrl);
    const path = `images/${safeSlug}/${safeFilename}`;
    return new Response(JSON.stringify({ ok: true, path, rawUrl }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('upload-image error:', err);
    return new Response(err instanceof Error ? err.message : 'Server error', { status: 500 });
  }
};
