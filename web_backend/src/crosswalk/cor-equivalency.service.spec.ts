import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CorEquivalencyService } from './cor-equivalency.service';
import {
  CorEquivalencyDocument,
  CorEquivalencyDocumentKind,
} from './entities/cor-equivalency-document.entity';
import { Document } from '../document/document.entity';

describe('CorEquivalencyService (AC-6)', () => {
  let service: CorEquivalencyService;
  const docs: CorEquivalencyDocument[] = [];

  beforeEach(async () => {
    docs.length = 0;
    const module = await Test.createTestingModule({
      providers: [
        CorEquivalencyService,
        {
          provide: getRepositoryToken(CorEquivalencyDocument),
          useValue: {
            findOne: jest.fn(async (opts: { where: { kind: CorEquivalencyDocumentKind; deleted: boolean } }) =>
              docs.find(
                (d) => d.kind === opts.where.kind && d.deleted === opts.where.deleted,
              ) ?? null,
            ),
            create: jest.fn((v) => v),
            save: jest.fn(async (v) => {
              docs.push(v);
              return v;
            }),
          },
        },
        {
          provide: getRepositoryToken(Document),
          useValue: { findOne: jest.fn() },
        },
      ],
    }).compile();
    service = module.get(CorEquivalencyService);
  });

  const now = Date.UTC(2026, 0, 1);

  it('reports expired certificate and missing CB report', async () => {
    docs.push({
      id: 'c1',
      kind: CorEquivalencyDocumentKind.ISO_CERTIFICATE,
      documentId: 'd1',
      coversOntario: true,
      expiresOn: now - 86_400_000,
      deleted: false,
      document: { title: 'Cert' } as Document,
    } as CorEquivalencyDocument);
    const overview = await service.overview(now);
    expect(overview.slots.find((s) => s.kind === 'iso_certificate')?.status).toBe(
      'expired',
    );
    expect(
      overview.slots.find((s) => s.kind === 'cb_audit_report')?.status,
    ).toBe('missing');
  });

  it('reports complete when certificate valid and report covers Ontario', async () => {
    docs.length = 0;
    docs.push(
      {
        id: 'c1',
        kind: CorEquivalencyDocumentKind.ISO_CERTIFICATE,
        expiresOn: now + 86_400_000,
        coversOntario: true,
        deleted: false,
        document: { title: 'Cert' } as Document,
      } as CorEquivalencyDocument,
      {
        id: 'c2',
        kind: CorEquivalencyDocumentKind.CB_AUDIT_REPORT,
        coversOntario: true,
        deleted: false,
        document: { title: 'Report' } as Document,
      } as CorEquivalencyDocument,
    );
    const overview = await service.overview(now);
    expect(overview.slots.every((s) => s.status === 'complete')).toBe(true);
  });

  it('creates and updates documents', async () => {
    const docRepo = {
      findOne: jest.fn(async () => ({ id: 'doc1', deleted: false })),
    };
    const module = await Test.createTestingModule({
      providers: [
        CorEquivalencyService,
        {
          provide: getRepositoryToken(CorEquivalencyDocument),
          useValue: {
            findOne: jest.fn(async (opts: { where: { id?: string; kind?: CorEquivalencyDocumentKind; deleted?: boolean } }) => {
              if (opts.where.id) {
                return docs.find((d) => d.id === opts.where.id) ?? null;
              }
              if (opts.where.kind) {
                return docs.find((d) => d.kind === opts.where.kind && d.deleted === opts.where.deleted) ?? null;
              }
              return null;
            }),
            create: jest.fn((v) => v),
            save: jest.fn(async (v) => {
              const row = { ...v, document: { title: 'T' } as Document };
              docs.push(row as CorEquivalencyDocument);
              return row;
            }),
          },
        },
        { provide: getRepositoryToken(Document), useValue: docRepo },
      ],
    }).compile();
    const svc = module.get(CorEquivalencyService);
    const created = await svc.create(
      {
        kind: CorEquivalencyDocumentKind.ISO_CERTIFICATE,
        documentId: 'doc1',
        expiresOn: Date.now() + 1000,
      },
      { id: 'u1' } as never,
    );
    expect(created.documentTitle).toBe('T');
    const module2 = await Test.createTestingModule({
      providers: [
        CorEquivalencyService,
        {
          provide: getRepositoryToken(CorEquivalencyDocument),
          useValue: {
            findOne: jest.fn(async () => created as CorEquivalencyDocument),
            save: jest.fn(async (v) => ({ ...v, document: { title: 'T2' } })),
          },
        },
        { provide: getRepositoryToken(Document), useValue: docRepo },
      ],
    }).compile();
    const updated = await module2.get(CorEquivalencyService).update(created.id, {
      note: 'ok',
    });
    expect(updated.note).toBe('ok');
  });

  it('soft-deletes a document row', async () => {
    docs.push({
      id: 'del1',
      kind: CorEquivalencyDocumentKind.ISO_CERTIFICATE,
      deleted: false,
    } as CorEquivalencyDocument);
    const module = await Test.createTestingModule({
      providers: [
        CorEquivalencyService,
        {
          provide: getRepositoryToken(CorEquivalencyDocument),
          useValue: {
            findOne: jest.fn(async () => docs[0]),
            save: jest.fn(async (v) => {
              docs[0] = v;
              return v;
            }),
          },
        },
        { provide: getRepositoryToken(Document), useValue: {} },
      ],
    }).compile();
    await module.get(CorEquivalencyService).remove('del1');
    expect(docs[0].deleted).toBe(true);
  });

  it('reports not_ontario for CB report without Ontario coverage', async () => {
    docs.length = 0;
    docs.push({
      id: 'c2',
      kind: CorEquivalencyDocumentKind.CB_AUDIT_REPORT,
      coversOntario: false,
      deleted: false,
      document: { title: 'Report' } as Document,
    } as CorEquivalencyDocument);
    const overview = await service.overview(now);
    expect(
      overview.slots.find((s) => s.kind === 'cb_audit_report')?.status,
    ).toBe('not_ontario');
  });
});