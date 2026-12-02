import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { appUrl } from '@/lib/session';
import { MAX_UPLOAD_BYTES, detectImageType, listImages, saveImage } from '@/lib/uploads';

export const dynamic = 'force-dynamic';

function errorStatus(error: any): number {
  return error.message?.includes('Authentication') ? 401 :
    error.message?.includes('access required') ? 403 : 500;
}

const withUrl = <T extends { name: string }>(image: T) => ({ ...image, url: appUrl(`/uploads/${image.name}`) });

/**
 * GET /api/admin/images
 * Lists all uploaded images. Admin only.
 */
export async function GET() {
  try {
    await requireAdmin();
    const images = await listImages();
    return NextResponse.json({ images: images.map(withUrl) }, { status: 200 });
  } catch (error: any) {
    console.error('GET /api/admin/images error:', error);
    return NextResponse.json({ error: error.message || 'Failed to list images' }, { status: errorStatus(error) });
  }
}

/**
 * POST /api/admin/images  (multipart/form-data, field "file")
 * Uploads one JPG, PNG or WebP image, max 5 MB. Admin only.
 */
export async function POST(request: NextRequest) {
  try {
    await requireAdmin();

    // Refuse clearly oversized bodies before reading them (small margin for the multipart framing).
    const length = Number(request.headers.get('content-length') || 0);
    if (length > MAX_UPLOAD_BYTES + 64 * 1024) {
      return NextResponse.json({ error: 'The image is larger than 5 MB' }, { status: 413 });
    }

    const form = await request.formData().catch(() => null);
    const file = form?.get('file');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file was sent' }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'The image is larger than 5 MB' }, { status: 413 });
    }

    const data = new Uint8Array(await file.arrayBuffer());
    const type = detectImageType(data);
    if (!type) {
      return NextResponse.json({ error: 'Only JPG, PNG and WebP images are allowed' }, { status: 415 });
    }

    const name = await saveImage(data, type);
    return NextResponse.json(
      { image: withUrl({ name, size: data.length, uploadedAt: new Date().toISOString() }) },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/admin/images error:', error);
    return NextResponse.json({ error: error.message || 'Upload failed' }, { status: errorStatus(error) });
  }
}
