import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFile } from 'fs/promises';
import { createTransport, type Transporter } from 'nodemailer';
import { join } from 'path';
import { I18nService } from 'nestjs-i18n';
import { Resend } from 'resend';
import { EmailType } from './dto';
import { DataResidencyEmailFlowDto } from '../residency/dtos';

const EMAIL_DIR = join(__dirname, 'emails');

function templatePath(name: string): string {
  if (!/^[a-z0-9_-]+$/.test(name)) {
    throw new Error(`Invalid email template name: ${name}`);
  }
  return join(EMAIL_DIR, `${name}.html`);
}

export type ResidencyEmailPolicy = DataResidencyEmailFlowDto;

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend: Resend;
  private smtpTransport: Transporter | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly i18n: I18nService,
  ) {
    this.resend = new Resend(this.configService.get<string>('RESEND_API_KEY'));
  }

  typeMapper = {
    [EmailType.REGISTRATION]: 'Registration',
    [EmailType.ACTIVATION]: 'Activation',
    [EmailType.NOTIFICATION]: '4SS Notification',
    [EmailType.RESET_PASSWORD]: 'Reset Password',
  };

  isResidencyRequired(): boolean {
    const value = (this.configService.get<string>('DATA_RESIDENCY') ?? 'CA')
      .trim()
      .toLowerCase();
    return value === 'ca';
  }

  getEmailTransport(): 'resend' | 'smtp' {
    const t = (this.configService.get<string>('EMAIL_TRANSPORT') ?? 'resend')
      .trim()
      .toLowerCase();
    return t === 'smtp' ? 'smtp' : 'resend';
  }

  getTransportCountry(): string | null {
    if (this.getEmailTransport() === 'smtp') {
      const c = this.configService.get<string>('SMTP_COUNTRY')?.trim().toUpperCase();
      return c && /^[A-Z]{2}$/.test(c) ? c : null;
    }
    return 'US';
  }

  shouldUseMinimalEmailBodies(): boolean {
    if (!this.isResidencyRequired()) return false;
    const minimalEnv = (this.configService.get<string>('EMAIL_MINIMAL') ?? 'auto')
      .trim()
      .toLowerCase();
    if (minimalEnv === 'false' || minimalEnv === 'off') return false;
    const country = this.getTransportCountry();
    return country !== 'CA';
  }

  getResidencyEmailPolicy(): ResidencyEmailPolicy {
    const transport = this.getEmailTransport();
    const country = this.getTransportCountry();
    const minimalBodies = this.shouldUseMinimalEmailBodies();
    const required = this.isResidencyRequired();
    const sendsFullBodiesAbroad =
      required && country !== 'CA' && !minimalBodies;
    return {
      transport,
      country,
      minimalBodies,
      sendsFullBodiesAbroad,
    };
  }

  minimalNotificationMessage(lang: string): string {
    return this.i18n.translate('email.minimal.notification', { lang });
  }

  minimalReminderMessage(lang: string): string {
    return this.i18n.translate('email.minimal.reminder', { lang });
  }

  buildNotificationReplaceString(input: {
    name: string;
    message: string;
    link: string;
    lang?: string;
    forceFull?: boolean;
  }): { name: string; message: string; link: string } {
    if (!input.forceFull && this.shouldUseMinimalEmailBodies()) {
      const lang = input.lang ?? 'en';
      return {
        name: input.name,
        message: this.minimalNotificationMessage(lang),
        link: input.link,
      };
    }
    return {
      name: input.name,
      message: input.message,
      link: input.link,
    };
  }

  buildReminderReplaceString(input: {
    name: string;
    message: string;
    link: string;
    lang?: string;
    forceFull?: boolean;
  }): { name: string; message: string; link: string } {
    if (!input.forceFull && this.shouldUseMinimalEmailBodies()) {
      const lang = input.lang ?? 'en';
      return {
        name: input.name,
        message: this.minimalReminderMessage(lang),
        link: input.link,
      };
    }
    return input;
  }

  private getSmtpTransport(): Transporter {
    if (!this.smtpTransport) {
      const host = this.configService.get<string>('SMTP_HOST') ?? '';
      const port = Number(this.configService.get<string>('SMTP_PORT') ?? 587);
      const secure =
        (this.configService.get<string>('SMTP_SECURE') ?? 'false').toLowerCase() ===
        'true';
      const user = this.configService.get<string>('SMTP_USER');
      const pass = this.configService.get<string>('SMTP_PASSWORD');
      this.smtpTransport = createTransport({
        host,
        port,
        secure,
        auth: user ? { user, pass } : undefined,
      });
    }
    return this.smtpTransport;
  }

  async send(
    email: string,
    type: EmailType,
    replaceString: { [key: string]: string },
    subject?: string,
    externalEmail?: string,
  ) {
    try {
      if (process.env.NODE_ENV != 'production') {
        console.log(replaceString);
        return;
      }
      if (email.includes('@@')) {
        email = email.split('@@')[1];
      }
      const html = await this.renderTemplate(
        externalEmail || type,
        replaceString,
      );
      const fromEmail = this.configService.get<string>('FROM_EMAIL');
      const mail = {
        to: email,
        subject: subject || `4SS ${this.typeMapper[type] ?? type}`,
        from: `4SS <${fromEmail}>`,
        html,
      };
      await this.dispatch(mail);
      this.logger.log(`Email ${type} successfully dispatched to ${mail.to}`);
    } catch (error) {
      this.logger.error('Error occured on getting email ', error);
    }
  }

  async sendHtml(
    email: string,
    subject: string,
    html: string,
    devLog?: { [key: string]: string },
  ): Promise<boolean> {
    try {
      if (process.env.NODE_ENV != 'production') {
        console.log(devLog ?? { subject, to: email });
        return true;
      }
      if (email.includes('@@')) {
        email = email.split('@@')[1];
      }
      const fromEmail = this.configService.get<string>('FROM_EMAIL');
      await this.dispatch({
        to: email,
        subject,
        from: `4SS <${fromEmail}>`,
        html,
      });
      this.logger.log(`Email successfully dispatched to ${email}`);
      return true;
    } catch (error) {
      this.logger.error('Error occured on sending email', error);
      return false;
    }
  }

  private async dispatch(mail: {
    to: string;
    subject: string;
    from: string;
    html: string;
  }) {
    if (this.getEmailTransport() === 'smtp') {
      const transport = this.getSmtpTransport();
      const info = await transport.sendMail(mail);
      return info;
    }
    const { data, error } = await this.resend.emails.send(mail);
    if (error) {
      throw error;
    }
    return data;
  }

  private async renderTemplate(
    name: string,
    replaceString: { [key: string]: string },
  ): Promise<string> {
    let html = await readFile(templatePath(name), 'utf8');
    Object.entries(replaceString).forEach(([key, value]) => {
      if (!/^[A-Za-z0-9_]+$/.test(key)) {
        return;
      }
      html = html.replace(new RegExp(`@@${key}@@`, 'g'), value ?? '');
    });
    return html;
  }
}