import { BadRequestException } from '@nestjs/common';
import { DocumentStatus } from '../document/document.enums';
import {
  EVIDENCE_RECORD_DOCUMENT,
  EVIDENCE_RECORD_OHS_SCOPE,
} from '../evidence/evidence-record-types';
import { OHS_SCOPE_ID } from './organization.constants';
import { ScopeService } from './scope.service';

describe('ScopeService', () => {
  let scopeRepository: { findOne: jest.Mock; save: jest.Mock };
  let scopeSiteRepository: { delete: jest.Mock; save: jest.Mock; create: jest.Mock };
  let documentRepository: { findOne: jest.Mock };
  let versionRepository: { createQueryBuilder: jest.Mock };
  let siteRepository: { find: jest.Mock };
  let ruleRepository: { findOne: jest.Mock; save: jest.Mock; create: jest.Mock };
  let sitesService: { isSiteActiveAt: jest.Mock };
  let evidenceLinkService: { applyRules: jest.Mock };
  let clauseService: { resolveRef: jest.Mock };
  let service: ScopeService;

  const scopeRow = {
    id: OHS_SCOPE_ID,
    statement: '',
    activities: '',
    boundaries: null,
    exclusions: null,
    documentId: null,
    scopeSites: [],
    updatedAt: 1,
  };

  beforeEach(() => {
    scopeRepository = {
      findOne: jest.fn(async () => ({ ...scopeRow })),
      save: jest.fn(async (row) => row),
    };
    scopeSiteRepository = {
      delete: jest.fn(async () => undefined),
      save: jest.fn(async (rows) => rows),
      create: jest.fn((row) => row),
    };
    documentRepository = {
      findOne: jest.fn(async () => ({ id: 'doc-1' })),
    };
    const versionQb = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getOne: jest.fn(async () => ({ id: 3, versionNumber: 2, status: DocumentStatus.PUBLISHED })),
    };
    versionRepository = {
      createQueryBuilder: jest.fn(() => versionQb),
    };
    siteRepository = {
      find: jest.fn(async () => [
        { id: 's1', deleted: false },
        { id: 's2', deleted: false },
      ]),
    };
    ruleRepository = {
      findOne: jest.fn(async () => null),
      save: jest.fn(async (row) => row),
      create: jest.fn((row) => row),
    };
    sitesService = { isSiteActiveAt: jest.fn(() => true) };
    evidenceLinkService = { applyRules: jest.fn(async () => undefined) };
    clauseService = {
      resolveRef: jest.fn(async () => ({ id: 'clause-43' })),
    };
    service = new ScopeService(
      scopeRepository as any,
      scopeSiteRepository as any,
      documentRepository as any,
      versionRepository as any,
      siteRepository as any,
      ruleRepository as any,
      sitesService as any,
      evidenceLinkService as any,
      clauseService as any,
    );
  });

  it('refuses exclusion without justification of at least 10 characters', async () => {
    await expect(
      service.updateScope(
        {
          statement: 'Scope',
          activities: 'Act',
          siteIds: [],
          exclusions: [{ description: 'X', justification: 'short' }],
        },
        { id: 'u1' } as any,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('saves scope with justification, links document and scope evidence, returns published version', async () => {
    scopeRepository.findOne = jest
      .fn()
      .mockImplementationOnce(async () => ({ ...scopeRow }))
      .mockImplementationOnce(async () => ({
        ...scopeRow,
        statement: 'Scope',
        activities: 'Act',
        documentId: 'doc-1',
        scopeSites: [{ siteId: 's1' }, { siteId: 's2' }],
      }));
    const result = await service.updateScope(
      {
        statement: 'Scope',
        activities: 'Act',
        siteIds: ['s1', 's2'],
        exclusions: [
          { description: 'Off-site travel', justification: 'Not controlled here' },
        ],
        documentId: 'doc-1',
      },
      { id: 'u1' } as any,
    );
    expect(ruleRepository.save).toHaveBeenCalled();
    expect(evidenceLinkService.applyRules).toHaveBeenCalledWith(
      EVIDENCE_RECORD_DOCUMENT,
      'doc-1',
      'u1',
    );
    expect(evidenceLinkService.applyRules).toHaveBeenCalledWith(
      EVIDENCE_RECORD_OHS_SCOPE,
      OHS_SCOPE_ID,
      'u1',
    );
    expect(result.publishedVersion).toEqual({ id: '3', versionNumber: 2 });
    expect(result.noPublishedVersion).toBe(false);
  });

  it('sets noPublishedVersion when document has no published version', async () => {
    const versionQb = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getOne: jest.fn(async () => null),
    };
    versionRepository.createQueryBuilder = jest.fn(() => versionQb);
    scopeRepository.findOne = jest.fn(async () => ({
      ...scopeRow,
      documentId: 'doc-1',
      scopeSites: [],
    }));
    const result = await service.getScope({ id: 'u1' } as any);
    expect(result.noPublishedVersion).toBe(true);
    expect(result.publishedVersion).toBeNull();
  });
});