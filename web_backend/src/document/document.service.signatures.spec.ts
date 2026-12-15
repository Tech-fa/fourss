import { DocumentActionType } from './document-action.entity';
import { DocumentService } from './document.service';
import { SignatureMeaning, SignatureMethod } from '../signatures/signature.entity';

describe('DocumentService signatures (AC-4)', () => {
  const docVersion = { id: 9, versionNumber: 2 } as any;

  function serviceWithSignatureSpy() {
    const sign = jest.fn(async () => ({ id: 'sig-1' }));
    const service = Object.create(DocumentService.prototype) as DocumentService;
    (service as any).signatureService = { sign };
    return { service, sign };
  }

  it('maps document action types to signature meanings', () => {
    const { service } = serviceWithSignatureSpy();
    expect(service['documentActionSignatureMeaning'](DocumentActionType.REVIEWED)).toBe(
      SignatureMeaning.REVIEWED,
    );
    expect(service['documentActionSignatureMeaning'](DocumentActionType.APPROVED)).toBe(
      SignatureMeaning.APPROVED,
    );
    expect(
      service['documentActionSignatureMeaning'](DocumentActionType.ACKNOWLEDGED),
    ).toBe(SignatureMeaning.ACKNOWLEDGED);
    expect(
      service['documentActionSignatureMeaning'](DocumentActionType.OVERRIDE_APPROVED),
    ).toBe(SignatureMeaning.APPROVED);
  });

  it('writes click signatures with version number for each meaning', async () => {
    const { service, sign } = serviceWithSignatureSpy();
    await service['writeDocumentVersionSignature'](
      DocumentActionType.REVIEWED,
      docVersion,
      'reviewer-1',
    );
    await service['writeDocumentVersionSignature'](
      DocumentActionType.APPROVED,
      docVersion,
      'approver-1',
    );
    await service['writeDocumentVersionSignature'](
      DocumentActionType.ACKNOWLEDGED,
      docVersion,
      'reader-1',
    );
    expect(sign).toHaveBeenCalledTimes(3);
    expect(sign.mock.calls.map((call) => call[0].meaning)).toEqual([
      SignatureMeaning.REVIEWED,
      SignatureMeaning.APPROVED,
      SignatureMeaning.ACKNOWLEDGED,
    ]);
    expect(sign.mock.calls.every((call) => call[0].recordVersion === '2')).toBe(true);
    expect(sign.mock.calls.every((call) => call[0].method === SignatureMethod.CLICK)).toBe(
      true,
    );
  });

  it('uses a new record_version when the document version number changes', async () => {
    const { service, sign } = serviceWithSignatureSpy();
    await service['writeDocumentVersionSignature'](
      DocumentActionType.APPROVED,
      { id: 9, versionNumber: 2 },
      'approver-1',
    );
    await service['writeDocumentVersionSignature'](
      DocumentActionType.APPROVED,
      { id: 10, versionNumber: 3 },
      'approver-1',
    );
    expect(sign.mock.calls[0][0].recordVersion).toBe('2');
    expect(sign.mock.calls[1][0].recordVersion).toBe('3');
  });
});