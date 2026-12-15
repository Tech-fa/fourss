import { BadRequestException, NotFoundException } from '@nestjs/common';
import { crosswalkException, crosswalkHttpError } from './crosswalk.errors';

describe('crosswalk.errors', () => {
  it('maps codes to HTTP bodies and exceptions', () => {
    expect(crosswalkHttpError('CROSSWALK_004').key).toBe('CROSSWALK_004');
    expect(() => crosswalkException('CROSSWALK_001')).toThrow(NotFoundException);
    expect(() => crosswalkException('CROSSWALK_003')).toThrow(BadRequestException);
    expect(() => crosswalkException('CROSSWALK_017')).toThrow(BadRequestException);
  });
});