import { PLAYGROUND_FILE_BYTES } from '../playground/playground-disk';
import { DEFAULT_UPLOAD_MAX_MB } from './upload-policy.data';

export function uploadMaxMb(): number {
  const raw = process.env.UPLOAD_MAX_MB;
  if (raw === undefined || raw === '') {
    return DEFAULT_UPLOAD_MAX_MB;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_UPLOAD_MAX_MB;
  }
  return parsed;
}

export function uploadMaxBytes(): number {
  return Math.floor(uploadMaxMb() * 1024 * 1024);
}

export function uploadLimits(): { fileSize: number } {
  return { fileSize: uploadMaxBytes() };
}

export function playgroundUploadLimits(): { fileSize: number; files?: number } {
  return { fileSize: PLAYGROUND_FILE_BYTES, files: 1 };
}