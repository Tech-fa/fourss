import { buildDigestEmailBody, DigestCollector, digestEmailSubject } from './digest';

describe('digest', () => {
  it('collects items per user and builds one combined body', () => {
    const collector = new DigestCollector();
    collector.add('u1', {
      title: 'One',
      linkPath: '/a/1',
      message: 'msg1',
    });
    collector.add('u1', {
      title: 'Two',
      linkPath: '/a/2',
      message: 'msg2',
    });
    expect(collector.entries()).toHaveLength(1);
    const body = buildDigestEmailBody(collector.entries()[0][1]);
    expect(body).toContain('One');
    expect(body).toContain('Two');
    expect(body).toContain('/a/1');
    expect(body).toContain('/a/2');
  });

  it('formats digest subject with locale', () => {
    const subject = digestEmailSubject(
      new Date(Date.UTC(2026, 10, 18)),
      'en',
    );
    expect(subject).toMatch(/Your reminders for/);
  });
});