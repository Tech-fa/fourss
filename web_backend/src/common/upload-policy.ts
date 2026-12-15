import JSZip from 'jszip';
import {
  ALLOWED_EXTENSIONS,
  ARCHIVE_EXTENSIONS,
  DENIED_EXTENSIONS,
  MACRO_EXTENSIONS,
} from './upload-policy.data';
import { UploadErrorCode, throwUploadError } from './upload.errors';
import { uploadMaxBytes } from './upload-limits';

export type UploadCheckInput = {
  originalName: string;
  declaredMime?: string | null;
  bytes: Buffer;
  allowZip?: boolean;
};

export type UploadCheckResult = {
  contentType: string;
  extension: string;
};

const EXTENSION_FAMILIES: Record<string, string[]> = {
  pdf: ['pdf'],
  png: ['png'],
  jpg: ['jpeg'],
  jpeg: ['jpeg'],
  gif: ['gif'],
  webp: ['webp'],
  heic: ['heif'],
  heif: ['heif'],
  doc: ['ole2'],
  docx: ['ooxml'],
  xls: ['ole2'],
  xlsx: ['ooxml'],
  ppt: ['ole2'],
  pptx: ['ooxml'],
  odt: ['odf'],
  ods: ['odf'],
  odp: ['odf'],
  rtf: ['rtf'],
  txt: ['text'],
  csv: ['text'],
  md: ['text'],
  eml: ['eml'],
  msg: ['ole2'],
  mp4: ['mp4'],
  mov: ['mp4'],
  m4a: ['m4a'],
  mp3: ['mp3'],
  zip: ['zip'],
};

const FAMILY_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  heif: 'image/heif',
  ole2: 'application/x-ole-storage',
  ooxml: 'application/zip',
  odf: 'application/zip',
  rtf: 'application/rtf',
  text: 'text/plain',
  eml: 'message/rfc822',
  mp4: 'video/mp4',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  zip: 'application/zip',
};

export function fileExtension(originalName: string): string {
  const base = String(originalName || '').trim().toLowerCase();
  const lastDot = base.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === base.length - 1) {
    return '';
  }
  return base.slice(lastDot + 1);
}

function isDeniedExtension(ext: string): boolean {
  return (DENIED_EXTENSIONS as readonly string[]).includes(ext);
}

function isMacroExtension(ext: string): boolean {
  return (MACRO_EXTENSIONS as readonly string[]).includes(ext);
}

function effectiveAllowlist(allowZip?: boolean): readonly string[] {
  if (allowZip) {
    return [...ALLOWED_EXTENSIONS, ...ARCHIVE_EXTENSIONS];
  }
  return ALLOWED_EXTENSIONS;
}

function isExecutable(bytes: Buffer): boolean {
  if (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) {
    return true;
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x7f &&
    bytes[1] === 0x45 &&
    bytes[2] === 0x4c &&
    bytes[3] === 0x46
  ) {
    return true;
  }
  if (bytes.length >= 4) {
    const be = bytes.readUInt32BE(0);
    const le = bytes.readUInt32LE(0);
    if (
      be === 0xfeedface ||
      be === 0xfeedfacf ||
      be === 0xcafebabe ||
      le === 0xfeedface ||
      le === 0xfeedfacf ||
      le === 0xcafebabe
    ) {
      return true;
    }
  }
  if (bytes.length >= 2 && bytes[0] === 0x23 && bytes[1] === 0x21) {
    return true;
  }
  return false;
}

function isZip(bytes: Buffer): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

async function ooxmlHasVba(bytes: Buffer): Promise<boolean> {
  if (!isZip(bytes)) return false;
  const zip = await JSZip.loadAsync(bytes);
  return Object.keys(zip.files).some((name) =>
    /vbaProject\.bin$/i.test(name.replace(/\\/g, '/')),
  );
}

function sniffFamily(bytes: Buffer): string | null {
  if (bytes.length >= 5 && bytes.slice(0, 5).toString('ascii') === '%PDF-') {
    return 'pdf';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'png';
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'jpeg';
  }
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return 'gif';
  }
  if (
    bytes.length >= 12 &&
    bytes.slice(0, 4).toString('ascii') === 'RIFF' &&
    bytes.slice(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  if (bytes.length >= 12 && bytes.slice(4, 8).toString('ascii') === 'ftyp') {
    const brand = bytes.slice(8, 12).toString('ascii');
    if (/^(heic|heif|mif1)$/i.test(brand)) {
      return 'heif';
    }
    if (/^(isom|mp42|qt  |avc1|MSNV)$/i.test(brand)) {
      return 'mp4';
    }
    if (/^(M4A |mp41)$/i.test(brand)) {
      return 'm4a';
    }
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0
  ) {
    return 'ole2';
  }
  if (isZip(bytes)) {
    const text = bytes.slice(0, Math.min(bytes.length, 4096)).toString('utf8');
    if (/word\/|xl\/|ppt\//i.test(text)) {
      return 'ooxml';
    }
    if (/mimetype/i.test(text) && /opendocument/i.test(text)) {
      return 'odf';
    }
    return 'zip';
  }
  if (bytes.length >= 3 && bytes.slice(0, 3).toString('ascii') === 'ID3') {
    return 'mp3';
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) {
    return 'mp3';
  }
  if (bytes.length >= 5 && bytes.slice(0, 5).toString('ascii') === '{\\rtf') {
    return 'rtf';
  }
  if (
    bytes.length >= 5 &&
    /^From:|Received:|Return-Path:/im.test(bytes.slice(0, 256).toString('utf8'))
  ) {
    return 'eml';
  }
  if (isValidText(bytes)) {
    return 'text';
  }
  return null;
}

function isValidText(bytes: Buffer): boolean {
  if (bytes.includes(0)) {
    return false;
  }
  try {
    const decoded = bytes.toString('utf8');
    if (decoded.includes('\uFFFD')) {
      return isValidWindows1252(bytes);
    }
    return true;
  } catch {
    return isValidWindows1252(bytes);
  }
}

function isValidWindows1252(bytes: Buffer): boolean {
  for (const b of bytes) {
    if (b === 0) return false;
  }
  return true;
}

function familyMatchesExtension(ext: string, family: string | null): boolean {
  const expected = EXTENSION_FAMILIES[ext];
  if (!expected?.length) {
    return false;
  }
  if (!family) {
    return false;
  }
  return expected.includes(family);
}

export class UploadPolicy {
  static async check(input: UploadCheckInput): Promise<UploadCheckResult> {
    const bytes = input.bytes;
    const ext = fileExtension(input.originalName);

    if (!bytes?.length) {
      throwUploadError('UPLOAD_003');
    }

    const maxBytes = uploadMaxBytes();
    if (bytes.length > maxBytes) {
      throwUploadError('UPLOAD_002', {
        params: { maxMb: String(Math.floor(maxBytes / (1024 * 1024))) },
      });
    }

    if (isExecutable(bytes)) {
      throwUploadError('UPLOAD_005');
    }

    if (!ext || isDeniedExtension(ext)) {
      throwUploadError('UPLOAD_001');
    }

    if (isMacroExtension(ext)) {
      throwUploadError('UPLOAD_006');
    }

    const allowlist = effectiveAllowlist(input.allowZip);
    if (!(allowlist as readonly string[]).includes(ext)) {
      throwUploadError('UPLOAD_001');
    }

    const family = sniffFamily(bytes);
    if (!familyMatchesExtension(ext, family)) {
      throwUploadError('UPLOAD_004');
    }

    if (
      (ext === 'docx' || ext === 'xlsx' || ext === 'pptx') &&
      (await ooxmlHasVba(bytes))
    ) {
      throwUploadError('UPLOAD_006');
    }

    const contentType =
      input.declaredMime && input.declaredMime.length > 0
        ? input.declaredMime
        : FAMILY_MIME[family!] ?? 'application/octet-stream';

    return { contentType: contentType.slice(0, 255), extension: ext };
  }

  static refusalCode(error: unknown): UploadErrorCode | null {
    if (!error || typeof error !== 'object') return null;
    const response = (error as { response?: { key?: string } }).response;
    const key = response?.key;
    if (key && key in UPLOAD_ERROR_CODES) {
      return key as UploadErrorCode;
    }
    return null;
  }
}

const UPLOAD_ERROR_CODES = {
  UPLOAD_001: true,
  UPLOAD_002: true,
  UPLOAD_003: true,
  UPLOAD_004: true,
  UPLOAD_005: true,
  UPLOAD_006: true,
} as const;