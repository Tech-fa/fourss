/** Shared upload allowlists (keep in sync with web_dashboard/src/util/upload-policy.ts). */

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

export type AllowedExtension = (typeof ALLOWED_EXTENSIONS)[number];

/** Zip is only allowed when UploadPolicy.check is called with allowZip: true. */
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

export const UPLOAD_POLICY_DATA_VERSION = 1;