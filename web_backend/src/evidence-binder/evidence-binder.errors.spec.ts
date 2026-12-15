import {
  BINDER_001,
  BINDER_002,
  BINDER_003,
  BINDER_004,
  BINDER_005,
  BINDER_006,
  binderCandidateNotFound,
  binderInvalidOwner,
  binderNotFound,
  binderStaleMonthsInvalid,
  binderVersionNotFound,
  binderWrongVersion,
} from './evidence-binder.errors';

describe('evidence-binder.errors', () => {
  it('exposes stable codes', () => {
    expect(binderNotFound('c1').getResponse()).toMatchObject({ code: BINDER_001 });
    expect(binderWrongVersion('c1').getResponse()).toMatchObject({ code: BINDER_002 });
    expect(binderInvalidOwner('u1').getResponse()).toMatchObject({ code: BINDER_003 });
    expect(binderCandidateNotFound('l1').getResponse()).toMatchObject({
      code: BINDER_004,
    });
    expect(binderStaleMonthsInvalid().getResponse()).toMatchObject({ code: BINDER_005 });
    expect(binderVersionNotFound('v1').getResponse()).toMatchObject({ code: BINDER_006 });
  });
});