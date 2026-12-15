import 'reflect-metadata';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SignatureImmutabilitySubscriber } from './signature-immutability.subscriber';
import {
  Signature,
  SignatureMeaning,
  SignatureMethod,
} from './signature.entity';
import { SignatureService } from './signature.service';
import { signatureHttpError } from './signatures.errors';

const PNG_PREFIX = 'data:image/png;base64,';
const SMALL_PNG = `${PNG_PREFIX}iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==`;

function buildService(overrides?: {
  signatureRepository?: Partial<Record<string, jest.Mock>>;
  userRepository?: Partial<Record<string, jest.Mock>>;
  permissionService?: { hasPermissions: jest.Mock };
}) {
  const saved: Signature[] = [];
  const signatureRepository = {
    findOne: jest.fn(async (opts) =>
      saved.find(
        (row) =>
          row.recordType === opts.where.recordType &&
          row.recordId === opts.where.recordId &&
          row.recordVersion === opts.where.recordVersion &&
          row.signerId === opts.where.signerId &&
          row.meaning === opts.where.meaning,
      ),
    ),
    create: jest.fn((row) => row),
    save: jest.fn(async (row) => {
      saved.push(row);
      return row;
    }),
    find: jest.fn(async () => saved),
    ...overrides?.signatureRepository,
  };
  const userRepository = {
    findOne: jest.fn(async () => ({
      id: 'user-1',
      fname: 'Ada',
      lname: 'Lovelace',
      email: 'ada@example.com',
    })),
    ...overrides?.userRepository,
  };
  const permissionService = overrides?.permissionService ?? {
    hasPermissions: jest.fn(async () => ({
      hasPermission: true,
      teamIds: [1],
    })),
  };
  const service = new SignatureService(
    signatureRepository as any,
    userRepository as any,
    { findOne: jest.fn() } as any,
    { findOne: jest.fn() } as any,
    permissionService as any,
  );
  service.onModuleInit();
  service.registerRecordType({
    type: 'test_record',
    permissionSubject: 'documents',
    teamOf: async () => 1,
    currentVersion: async () => ({ version: 'server-v1' }),
    meanings: [SignatureMeaning.COMPLETED],
    allowDirect: true,
  });
  return { service, signatureRepository, userRepository, saved, permissionService };
}

describe('SignatureService', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('stores signer snapshot, server time, version and method on sign (AC-2)', async () => {
    const { service, saved } = buildService();
    const row = await service.sign({
      recordType: 'document_version',
      recordId: '42',
      recordVersion: '3',
      meaning: SignatureMeaning.APPROVED,
      signerId: 'user-1',
      method: SignatureMethod.CLICK,
    });
    expect(saved).toHaveLength(1);
    expect(row.signerId).toBe('user-1');
    expect(row.signerName).toBe('Ada Lovelace');
    expect(row.signedAt).toBe(1_700_000_000_000);
    expect(row.recordVersion).toBe('3');
    expect(row.method).toBe(SignatureMethod.CLICK);
  });

  it('ignores client version on direct create and uses currentVersion (AC-2)', async () => {
    const { service, saved } = buildService();
    await service.createDirect(
      { id: 'user-1', teamIds: [1] } as any,
      {
        recordType: 'test_record',
        recordId: 'rec-1',
        meaning: SignatureMeaning.COMPLETED,
        method: SignatureMethod.TYPED,
        typedName: 'Ada Lovelace',
        recordVersion: 'client',
        signedAt: 123,
      },
    );
    expect(saved[0].recordVersion).toBe('server-v1');
    expect(saved[0].signedAt).toBe(1_700_000_000_000);
  });

  it('is idempotent per record version signer and meaning', async () => {
    const { service, signatureRepository, saved } = buildService();
    const first = await service.sign({
      recordType: 'document_version',
      recordId: '42',
      recordVersion: '3',
      meaning: SignatureMeaning.APPROVED,
      signerId: 'user-1',
      method: SignatureMethod.CLICK,
    });
    const second = await service.sign({
      recordType: 'document_version',
      recordId: '42',
      recordVersion: '3',
      meaning: SignatureMeaning.APPROVED,
      signerId: 'user-1',
      method: SignatureMethod.CLICK,
    });
    expect(second.id).toBe(first.id);
    expect(signatureRepository.save).toHaveBeenCalledTimes(1);
    expect(saved).toHaveLength(1);
  });

  it('refuses drawn, typed, access, and unknown type cases (AC-6)', async () => {
    const { service } = buildService();
    const big = `${PNG_PREFIX}${'A'.repeat(300_000)}`;
    await expect(
      service.createDirect(
        { id: 'user-1', teamIds: [1] } as any,
        {
          recordType: 'test_record',
          recordId: 'r1',
          meaning: SignatureMeaning.COMPLETED,
          method: SignatureMethod.DRAWN,
          imageData: big,
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.createDirect(
        { id: 'user-1', teamIds: [1] } as any,
        {
          recordType: 'test_record',
          recordId: 'r1',
          meaning: SignatureMeaning.COMPLETED,
          method: SignatureMethod.DRAWN,
          imageData: 'data:image/jpeg;base64,abc',
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.createDirect(
        { id: 'user-1', teamIds: [1] } as any,
        {
          recordType: 'test_record',
          recordId: 'r1',
          meaning: SignatureMeaning.COMPLETED,
          method: SignatureMethod.TYPED,
          typedName: '  ',
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.createDirect(
        { id: 'user-1', teamIds: [1] } as any,
        {
          recordType: 'missing',
          recordId: 'r1',
          meaning: SignatureMeaning.COMPLETED,
          method: SignatureMethod.TYPED,
          typedName: 'A',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    const { service: locked } = buildService({
      permissionService: {
        hasPermissions: jest.fn(async () => ({
          hasPermission: true,
          teamIds: [99],
        })),
      },
    });
    await expect(
      locked.createDirect(
        { id: 'user-1', teamIds: [99] } as any,
        {
          recordType: 'test_record',
          recordId: 'r1',
          meaning: SignatureMeaning.COMPLETED,
          method: SignatureMethod.TYPED,
          typedName: 'A',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    const { service: directService, saved } = buildService();
    await directService.createDirect(
      { id: 'user-1', teamIds: [1] } as any,
      {
        recordType: 'test_record',
        recordId: 'r1',
        meaning: SignatureMeaning.COMPLETED,
        method: SignatureMethod.DRAWN,
        imageData: SMALL_PNG,
      },
    );
    expect(saved.some((row) => row.method === SignatureMethod.DRAWN)).toBe(true);
  });

  it('verifyHash returns true then false when content changes (AC-5)', () => {
    const { service } = buildService();
    const content = {
      description: 'Fix guard',
      dueDate: 1,
      ownerId: 'u1',
      verificationNote: null,
    };
    const signature = {
      contentHash: service.hashContent(content),
    } as Signature;
    expect(service.verifyHash(signature, content)).toBe(true);
    expect(
      service.verifyHash(signature, { ...content, description: 'Changed' }),
    ).toBe(false);
  });

  it('subscriber refuses update, remove and softRemove (AC-3)', () => {
    const subscriber = new SignatureImmutabilitySubscriber({ subscribers: [] } as any);
    const entity = { id: 's1' } as Signature;
    expect(() =>
      subscriber.beforeUpdate({ entity } as any),
    ).toThrow(BadRequestException);
    expect(() =>
      subscriber.beforeRemove({ entity } as any),
    ).toThrow(BadRequestException);
    expect(() =>
      subscriber.beforeSoftRemove({ entity } as any),
    ).toThrow(BadRequestException);
    try {
      subscriber.beforeUpdate({ entity } as any);
    } catch (error) {
      expect((error as BadRequestException).getResponse()).toEqual(
        signatureHttpError('SIGNATURE_001'),
      );
    }
  });
});