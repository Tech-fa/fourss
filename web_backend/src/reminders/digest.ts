import { absoluteLink } from './reminder.logic';

export type DigestItem = {
  title: string;
  linkPath: string;
  message: string;
};

export class DigestCollector {
  private readonly buckets = new Map<string, DigestItem[]>();

  add(userId: string, item: DigestItem): void {
    const list = this.buckets.get(userId) ?? [];
    list.push(item);
    this.buckets.set(userId, list);
  }

  entries(): Array<[string, DigestItem[]]> {
    return [...this.buckets.entries()];
  }

  has(userId: string): boolean {
    return (this.buckets.get(userId)?.length ?? 0) > 0;
  }
}

export function buildDigestEmailBody(items: DigestItem[]): string {
  return items
    .map(
      (item, index) =>
        `${index + 1}. ${item.title}\n${item.message}\n${absoluteLink(item.linkPath)}`,
    )
    .join('\n\n');
}

export function digestEmailSubject(date: Date, locale: string): string {
  const formatted = new Intl.DateTimeFormat(locale || 'en', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
  return `Your reminders for ${formatted}`;
}