import {
  addCalendarDays,
  DEFAULT_TIME_ZONE,
  startOfLocalDay,
} from '../util/deadline';

export type CertificateStatus = 'valid' | 'expiring' | 'expired' | 'missing';

const EXPIRING_WINDOW_DAYS = 30;

export function computeCertificateStatus(
  expiryMs: number | null | undefined,
  nowMs: number = Date.now(),
  tz: string = DEFAULT_TIME_ZONE,
): CertificateStatus {
  if (expiryMs == null) {
    return 'missing';
  }
  const todayStart = startOfLocalDay(nowMs, tz);
  const expiryDayStart = startOfLocalDay(expiryMs, tz);
  if (expiryDayStart < todayStart) {
    return 'expired';
  }
  const expiringThrough = addCalendarDays(
    todayStart,
    EXPIRING_WINDOW_DAYS,
    tz,
  );
  if (expiryDayStart <= expiringThrough) {
    return 'expiring';
  }
  return 'valid';
}