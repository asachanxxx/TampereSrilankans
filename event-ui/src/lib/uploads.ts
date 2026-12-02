/**
 * Uploaded images (admin "Images" page). Server only.
 * Files are stored flat in UPLOAD_DIR under a random name and served at /uploads/<name>.
 */

import { randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type ImageType = { ext: 'jpg' | 'png' | 'webp'; contentType: string };

const TYPES: Record<ImageType['ext'], string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** Only names this code creates: lowercase hex plus a known extension. Blocks path traversal. */
const NAME_PATTERN = /^[a-f0-9]+\.(jpg|png|webp)$/;

export type UploadedImage = { name: string; size: number; uploadedAt: string };

export function uploadDir(): string {
  return path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'));
}

export function isValidName(name: string): boolean {
  return NAME_PATTERN.test(name);
}

export function contentTypeFor(name: string): string | null {
  const ext = name.split('.').pop() as ImageType['ext'];
  return TYPES[ext] ?? null;
}

/** Detect the image type from the first bytes of the file, or null if it is not JPG, PNG or WebP. */
export function detectImageType(data: Uint8Array): ImageType | null {
  const startsWith = (bytes: number[], offset = 0) =>
    data.length >= offset + bytes.length && bytes.every((b, i) => data[offset + i] === b);

  if (startsWith([0xff, 0xd8, 0xff])) return { ext: 'jpg', contentType: TYPES.jpg };
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ext: 'png', contentType: TYPES.png };
  // "RIFF" <size> "WEBP"
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    return { ext: 'webp', contentType: TYPES.webp };
  }
  return null;
}

function filePath(name: string): string {
  if (!isValidName(name)) throw new Error('Invalid file name');
  return path.join(uploadDir(), name);
}

/** Save a checked image under a new random name. Returns the name. */
export async function saveImage(data: Uint8Array, type: ImageType): Promise<string> {
  await fs.mkdir(uploadDir(), { recursive: true });
  const name = `${randomBytes(16).toString('hex')}.${type.ext}`;
  await fs.writeFile(filePath(name), data, { flag: 'wx' });
  return name;
}

/** All uploaded images, newest first. */
export async function listImages(): Promise<UploadedImage[]> {
  let names: string[];
  try {
    names = await fs.readdir(uploadDir());
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const images = await Promise.all(
    names.filter(isValidName).map(async (name) => {
      const stat = await fs.stat(filePath(name));
      return { name, size: stat.size, uploadedAt: stat.mtime.toISOString() };
    })
  );
  return images.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

/** Read an uploaded image, or null if it does not exist. */
export async function readImage(name: string): Promise<Buffer | null> {
  try {
    return await fs.readFile(filePath(name));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

/** Delete an uploaded image. Returns false if it did not exist. */
export async function deleteImage(name: string): Promise<boolean> {
  try {
    await fs.unlink(filePath(name));
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}
