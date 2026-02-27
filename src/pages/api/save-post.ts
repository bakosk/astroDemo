import type { APIRoute } from 'astro';
import { savePost } from '../../lib/github';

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

  const { slug, title, publishedAt, body: postBody, heroImage } = body as Record<string, unknown>;

  if (typeof slug !== 'string' || typeof title !== 'string' || typeof postBody !== 'string') {
    return new Response('Missing required fields', { status: 400 });
  }

  // Sanitize slug to prevent path traversal
  const safeSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (!safeSlug) {
    return new Response('Invalid slug', { status: 400 });
  }

  try {
    await savePost({
      slug: safeSlug,
      title,
      publishedAt: typeof publishedAt === 'string' ? publishedAt : new Date().toISOString(),
      body: postBody,
      heroImage: typeof heroImage === 'string' ? heroImage : undefined,
    });
    return new Response(JSON.stringify({ ok: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('save-post error:', err);
    return new Response(err instanceof Error ? err.message : 'Server error', { status: 500 });
  }
};
