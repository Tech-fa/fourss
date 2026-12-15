/** Keep in sync with web_backend/src/common/upload-policy.data.ts */

export const DEFAULT_UPLOAD_MAX_MB = 50;

export const ALLOWED_EXTENSIONS = [
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'heic',
  'heif',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'odt',
  'ods',
  'odp',
  'rtf',
  'txt',
  'csv',
  'md',
  'eml',
  'msg',
  'mp4',
  'mov',
  'm4a',
  'mp3',
] as const;

export const ARCHIVE_EXTENSIONS = ['zip'] as const;

export const MACRO_EXTENSIONS = [
  'docm',
  'xlsm',
  'pptm',
  'dotm',
  'xltm',
] as const;

export const DENIED_EXTENSIONS = [
  'svg',
  'html',
  'htm',
  'js',
  'vbs',
  'ps1',
  'bat',
  'cmd',
  'sh',
  'jar',
  'apk',
  'exe',
  'dll',
  'msi',
  'scr',
  'com',
] as const;

export type UploadClientCheckResult =
  | { ok: true }
  | {
      ok: false;
      code: 'UPLOAD_001' | 'UPLOAD_002' | 'UPLOAD_003' | 'UPLOAD_005' | 'UPLOAD_006';
    };

export function uploadMaxMbClient(): number {
  return DEFAULT_UPLOAD_MAX_MB;
}

export function uploadMaxBytesClient(): number {
  return uploadMaxMbClient() * 1024 * 1024;
}

function fileExtension(originalName: string): string {
  const base = String(originalName || '').trim().toLowerCase();
  const lastDot = base.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === base.length - 1) return '';
  return base.slice(lastDot + 1);
}

function isExecutablePrefix(bytes: Uint8Array): boolean {
  if (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) return true;
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x7f &&
    bytes[1] === 0x45 &&
    bytes[2] === 0x4c &&
    bytes[3] === 0x46
  ) {
    return true;
  }
  if (bytes.length >= 2 && bytes[0] === 0x23 && bytes[1] === 0x21) return true;
  return false;
}

export async function checkUploadClient(file: File): Promise<UploadClientCheckResult> {
  if (!file.size) {
    return { ok: false, code: 'UPLOAD_003' };
  }
  if (file.size > uploadMaxBytesClient()) {
    return { ok: false, code: 'UPLOAD_002' };
  }
  const ext = fileExtension(file.name);
  const denied = DENIED_EXTENSIONS as readonly string[];
  const allowed = ALLOWED_EXTENSIONS as readonly string[];
  const macro = MACRO_EXTENSIONS as readonly string[];
  if (ext && macro.includes(ext)) {
    return { ok: false, code: 'UPLOAD_006' };
  }
  if (!ext || denied.includes(ext) || !allowed.includes(ext)) {
    return { ok: false, code: 'UPLOAD_001' };
  }
  const header = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (isExecutablePrefix(header)) {
    return { ok: false, code: 'UPLOAD_005' };
  }
  return { ok: true };
}