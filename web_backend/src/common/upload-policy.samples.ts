import JSZip from 'jszip';
import { uploadMaxBytes } from './upload-limits';

export type UploadSample = {
  label: string;
  originalName: string;
  declaredMime?: string;
  bytes: Buffer;
  expect: 'allow' | UploadRefusal;
};

export type UploadRefusal =
  | 'UPLOAD_001'
  | 'UPLOAD_002'
  | 'UPLOAD_003'
  | 'UPLOAD_004'
  | 'UPLOAD_005'
  | 'UPLOAD_006';

function pdfBytes(): Buffer {
  return Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
}

function pngBytes(): Buffer {
  return Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
    0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
    0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
}

async function minimalOoxml(kind: 'docx' | 'xlsx' | 'pptx', withVba: boolean): Promise<Buffer> {
  const zip = new JSZip();
  const root =
    kind === 'docx' ? 'word/' : kind === 'xlsx' ? 'xl/' : 'ppt/';
  zip.file('[Content_Types].xml', '<Types xmlns="urn:schemas-microsoft-com:office:2006/content-types"></Types>');
  zip.file(`${root}document.xml`, '<doc/>');
  if (withVba) {
    zip.file(`${root}vbaProject.bin`, Buffer.from([0, 1, 2]));
  }
  return zip.generateAsync({ type: 'nodebuffer' });
}

export async function buildUploadSamples(): Promise<UploadSample[]> {
  const docx = await minimalOoxml('docx', false);
  const docxMacro = await minimalOoxml('docx', true);

  const png = pngBytes();
  const exeAsPdf = Buffer.concat([Buffer.from([0x4d, 0x5a, 0x90, 0x00]), Buffer.alloc(32, 0)]);
  const elf = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01, 0x01, 0x00]);
  const shell = Buffer.from('#!/bin/sh\necho hi\n');
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  const html = Buffer.from('<html><body>hi</body></html>');
  const js = Buffer.from('alert(1)');
  const bat = Buffer.from('@echo off\n');
  const empty = Buffer.alloc(0);
  const oversize = Buffer.alloc(uploadMaxBytes() + 1, 0x41);
  const pdfAsPng = png;

  return [
    { label: 'pdf', originalName: 'report.pdf', bytes: pdfBytes(), expect: 'allow' },
    { label: 'png', originalName: 'photo.png', bytes: png, expect: 'allow' },
    { label: 'jpeg', originalName: 'photo.jpg', bytes: Buffer.from([0xff, 0xd8, 0xff, 0xd9]), expect: 'allow' },
    { label: 'text', originalName: 'notes.txt', bytes: Buffer.from('hello world'), expect: 'allow' },
    { label: 'csv', originalName: 'data.csv', bytes: Buffer.from('a,b\n1,2\n'), expect: 'allow' },
    { label: 'docx', originalName: 'doc.docx', bytes: docx, expect: 'allow' },
    { label: 'exe as pdf', originalName: 'evil.pdf', bytes: exeAsPdf, expect: 'UPLOAD_005' },
    { label: 'elf', originalName: 'bin.dat', bytes: elf, expect: 'UPLOAD_005' },
    { label: 'shell txt', originalName: 'note.txt', bytes: shell, expect: 'UPLOAD_005' },
    { label: 'docm', originalName: 'macro.docm', bytes: docx, expect: 'UPLOAD_006' },
    { label: 'docx vba', originalName: 'macro.docx', bytes: docxMacro, expect: 'UPLOAD_006' },
    { label: 'svg', originalName: 'img.svg', bytes: svg, expect: 'UPLOAD_001' },
    { label: 'html', originalName: 'page.html', bytes: html, expect: 'UPLOAD_001' },
    { label: 'js', originalName: 'code.js', bytes: js, expect: 'UPLOAD_001' },
    { label: 'bat', originalName: 'run.bat', bytes: bat, expect: 'UPLOAD_001' },
    { label: 'empty', originalName: 'empty.pdf', bytes: empty, expect: 'UPLOAD_003' },
    { label: 'oversize', originalName: 'big.pdf', bytes: oversize, expect: 'UPLOAD_002' },
    { label: 'pdf as png bytes', originalName: 'fake.pdf', bytes: pdfAsPng, expect: 'UPLOAD_004' },
    { label: 'exe as jpg', originalName: 'photo.jpg', bytes: Buffer.concat([Buffer.from([0x4d, 0x5a]), Buffer.alloc(20)]), expect: 'UPLOAD_005' },
  ];
}