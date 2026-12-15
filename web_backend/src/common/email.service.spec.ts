import { ConfigService } from '@nestjs/config';
import { I18nService } from 'nestjs-i18n';
import { EmailService } from './email.service';
import { EmailType } from './dto';

const mockSendMail = jest.fn().mockResolvedValue({ messageId: '1' });
const mockResendSend = jest.fn().mockResolvedValue({ data: { id: '1' }, error: null });

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({ sendMail: mockSendMail })),
}));

jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: mockResendSend },
  })),
}));

describe('EmailService (AC-2, AC-3)', () => {
  function service(env: Record<string, string>) {
    const config = {
      get: (key: string) => env[key],
    } as ConfigService;
    const i18n = {
      translate: jest.fn((key: string) =>
        key === 'email.minimal.notification'
          ? 'You have a new notification in Fourss'
          : 'You have reminders in Fourss',
      ),
    } as unknown as I18nService;
    return new EmailService(config, i18n);
  }

  beforeEach(() => {
    mockSendMail.mockClear();
    mockResendSend.mockClear();
    process.env.NODE_ENV = 'test';
  });

  it('uses minimal notification bodies when residency CA and Resend', () => {
    const email = service({
      DATA_RESIDENCY: 'CA',
      EMAIL_TRANSPORT: 'resend',
    });
    const body = email.buildNotificationReplaceString({
      name: 'Sam',
      message: 'NC-99 Injury report updated',
      link: 'https://app/tasks/1',
      lang: 'en',
    });
    expect(body.message).toBe('You have a new notification in Fourss');
    expect(body.message).not.toContain('Injury');
    expect(body.name).toBe('Sam');
    expect(body.link).toContain('tasks');
  });

  it('keeps full bodies with Canadian SMTP', () => {
    const email = service({
      DATA_RESIDENCY: 'CA',
      EMAIL_TRANSPORT: 'smtp',
      SMTP_COUNTRY: 'CA',
    });
    const body = email.buildNotificationReplaceString({
      name: 'Sam',
      message: 'Full detail text',
      link: 'https://app/x',
      lang: 'en',
    });
    expect(body.message).toBe('Full detail text');
  });

  it('sends via nodemailer SMTP with configured host', async () => {
    process.env.NODE_ENV = 'production';
    const email = service({
      EMAIL_TRANSPORT: 'smtp',
      SMTP_HOST: 'mail.ca.example',
      SMTP_PORT: '465',
      SMTP_SECURE: 'true',
      SMTP_USER: 'user',
      SMTP_PASSWORD: 'pass',
      FROM_EMAIL: 'noreply@example.com',
    });
    await email.send(
      'u@example.com',
      EmailType.ACTIVATION,
      { name: 'Sam', link: 'https://x' },
    );
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'u@example.com',
      }),
    );
    expect(mockResendSend).not.toHaveBeenCalled();
    process.env.NODE_ENV = 'test';
  });
});