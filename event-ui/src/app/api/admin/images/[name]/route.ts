import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { deleteImage, isValidName } from '@/lib/uploads';

export const dynamic = 'force-dynamic';

/**
 * DELETE /api/admin/images/:name
 * Deletes one uploaded image. Admin only.
 */
export async function DELETE(_request: Request, { params }: { params: { name: string } }) {
  try {
    await requireAdmin();
    if (!isValidName(params.name)) {
      return NextResponse.json({ error: 'Invalid image name' }, { status: 400 });
    }
    if (!(await deleteImage(params.name))) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }
    return NextResponse.json({ deleted: params.name }, { status: 200 });
  } catch (error: any) {
    console.error('DELETE /api/admin/images error:', error);
    const status =
      error.message?.includes('Authentication') ? 401 :
      error.message?.includes('access required') ? 403 : 500;
    return NextResponse.json({ error: error.message || 'Delete failed' }, { status });
  }
}
