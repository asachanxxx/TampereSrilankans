import { contentTypeFor, isValidName, readImage } from '@/lib/uploads';

export const dynamic = 'force-dynamic';

/**
 * GET /uploads/:name
 * Public: serves an image uploaded on the admin "Images" page.
 * Names are random and never reused, so the file can be cached for a long time.
 */
export async function GET(_request: Request, { params }: { params: { name: string } }) {
  const name = params.name;
  const contentType = isValidName(name) ? contentTypeFor(name) : null;
  const data = contentType ? await readImage(name) : null;
  if (!contentType || !data) {
    return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  }
  return new Response(new Uint8Array(data), {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(data.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}
