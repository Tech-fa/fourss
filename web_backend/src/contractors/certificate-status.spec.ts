import {
  addCalendarDays,
  DEFAULT_TIME_ZONE,
  startOfLocalDay,
} from '../util/deadline';
import { computeCertificateStatus } from './certificate-status';

describe('computeCertificateStatus', () => {
  const tz = DEFAULT_TIME_ZONE;
  const today = startOfLocalDay(Date.now(), tz);

  it('returns missing when expiry is null', () => {
    expect(computeCertificateStatus(null)).toBe('missing');
  });

  it('returns expired when expiry is before today', () => {
    const yesterday = addCalendarDays(today, -1, tz);
    expect(computeCertificateStatus(yesterday, today + 1)).toBe('expired');
  });

  it('returns expiring when expiry is within 30 days', () => {
    const inTenDays = addCalendarDays(today, 10, tz);
    expect(computeCertificateStatus(inTenDays, today)).toBe('expiring');
  });

  it('returns valid when expiry is after 30 days', () => {
    const inFortyDays = addCalendarDays(today, 40, tz);
    expect(computeCertificateStatus(inFortyDays, today)).toBe('valid');
  });

});