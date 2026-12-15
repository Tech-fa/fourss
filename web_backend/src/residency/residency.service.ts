import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AiSettingsService } from '../ai/ai-settings.service';
import { AiFeatureKey } from '../ai/ai-features';
import { EmailService } from '../common/email.service';
import { Integration } from '../integrations/integration.entity';
import { IntegrationRevision } from '../integrations/integration-revision.entity';
import { Playground } from '../playground/playground.entity';
import {
  DataResidencyReportDto,
  ResidencyReasonCode,
} from './dtos';
import { HostingLocationService } from './hosting-location.service';
import {
  hostFromAmqpUri,
  hostFromRedisUri,
  isOnThisServer,
} from './region-country';

function storeNotCompliant(
  declared: string | undefined,
  onServer: boolean,
): boolean {
  if (onServer) return false;
  const c = declared?.trim().toUpperCase();
  if (c && /^[A-Z]{2}$/.test(c)) return c !== 'CA';
  return true;
}

function hostnamesFromOutbound(capabilities: { outboundHosts?: string[] }, source: string) {
  const hosts = new Set<string>();
  const usesHttp = /\bctx\.http\b/.test(source);
  if (!usesHttp) return hosts;
  for (const entry of capabilities.outboundHosts ?? []) {
    try {
      hosts.add(new URL(entry).hostname);
    } catch {
      hosts.add(entry);
    }
  }
  return hosts;
}

function externalHostsInPlaygroundSource(source: string): string[] {
  const hosts = new Set<string>();
  const re = /https?:\/\/([^/'"\s]+)/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source))) {
    const host = match[1].toLowerCase();
    if (host === 'playground.local') continue;
    hosts.add(host);
  }
  return [...hosts];
}

@Injectable()
export class ResidencyService implements OnModuleInit {
  private readonly logger = new Logger(ResidencyService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly hostingLocation: HostingLocationService,
    private readonly emailService: EmailService,
    private readonly aiSettings: AiSettingsService,
    @InjectRepository(Integration)
    private readonly integrations: Repository<Integration>,
    @InjectRepository(IntegrationRevision)
    private readonly revisions: Repository<IntegrationRevision>,
    @InjectRepository(Playground)
    private readonly playgrounds: Repository<Playground>,
  ) {}

  onModuleInit(): void {
    void this.buildReport()
      .then((report) => {
        if (report.status === 'not_required') return;
        this.logger.warn(`Data residency status: ${report.status}`);
        for (const reason of report.reasons) {
          this.logger.warn(`Data residency: ${reason}`);
        }
        for (const warning of report.warnings) {
          this.logger.warn(`Data residency warning: ${warning}`);
        }
      })
      .catch((err) => {
        this.logger.warn(
          `Data residency startup check failed: ${err instanceof Error ? err.message : err}`,
        );
      });
  }

  isResidencyRequired(): boolean {
    const value = (this.config.get<string>('DATA_RESIDENCY') ?? 'CA').trim().toLowerCase();
    return value === 'ca';
  }

  async buildReport(): Promise<DataResidencyReportDto> {
    const required = this.isResidencyRequired();
    const hosting = await this.hostingLocation.getLocation();
    const hostingRegion = hosting.region;
    const hostingCountry = hosting.country;

    const dbHost =
      this.config.get<string>('DB_HOST') ??
      this.config.get<string>('database.host') ??
      'mysql';
    const redisHost = hostFromRedisUri(this.config.get<string>('REDIS_URI'));
    const rabbitHost = hostFromAmqpUri(this.config.get<string>('RABBIT_HOST'));

    const dbOnServer = isOnThisServer(dbHost);
    const redisOnServer = isOnThisServer(redisHost);
    const rabbitOnServer = isOnThisServer(rabbitHost);
    const fileDir =
      this.config.get<string>('FILE_STORAGE_DIR')?.trim() || 'storage';
    const fileLocal = true;

    const emailPolicy = this.emailService.getResidencyEmailPolicy();

    const integrationFlows = await this.collectIntegrationFlows();
    const playgroundFlows = await this.collectPlaygroundFlows();
    const aiFlow = await this.collectAiFlow();

    const reasons: ResidencyReasonCode[] = [];
    const warnings: string[] = [];

    if (required) {
      if (!hostingCountry || hostingCountry !== 'CA') {
        reasons.push('hosting_country');
      }

      if (
        storeNotCompliant(this.config.get<string>('DB_COUNTRY'), dbOnServer) ||
        storeNotCompliant(this.config.get<string>('REDIS_COUNTRY'), redisOnServer) ||
        storeNotCompliant(this.config.get<string>('RABBIT_COUNTRY'), rabbitOnServer)
      ) {
        reasons.push('storage_location');
      }

      if (emailPolicy.sendsFullBodiesAbroad) {
        reasons.push('email_full_bodies');
      }

      if (aiFlow.anyFeatureEnabled && !aiFlow.crossBorderAcknowledged) {
        reasons.push('ai_acknowledgement');
      }
    }

    if (integrationFlows.enabledWithOutbound > 0) {
      warnings.push(
        `integrations:${integrationFlows.destinationHosts.join(',')}`,
      );
    }
    if (playgroundFlows.outboundFetchEnabled) {
      warnings.push(
        `playground:${playgroundFlows.destinationHosts.join(',')}`,
      );
    }

    let status: DataResidencyReportDto['status'] = 'not_required';
    if (required) {
      status = reasons.length ? 'not_compliant' : 'compliant';
    }

    return {
      status,
      required,
      hostingRegion,
      hostingCountry,
      storage: {
        databaseHost: dbHost,
        databaseOnServer: dbOnServer,
        redisHost,
        redisOnServer,
        rabbitHost,
        rabbitOnServer,
        fileStorageLocal: fileLocal,
        fileStorageDirectory: fileDir,
      },
      email: emailPolicy,
      integrations: integrationFlows,
      playground: playgroundFlows,
      ai: aiFlow,
      reasons,
      warnings,
    };
  }

  private async collectIntegrationFlows() {
    const rows = await this.integrations.find({
      where: { deleted: false, status: 'active' },
    });
    const hosts = new Set<string>();
    let count = 0;
    for (const row of rows) {
      if (!row.acceptedRevisionId) continue;
      const revision = await this.revisions.findOne({
        where: { id: row.acceptedRevisionId },
      });
      if (!revision) continue;
      const dest = hostnamesFromOutbound(revision.capabilities, revision.source);
      if (dest.size === 0) continue;
      count += 1;
      dest.forEach((h) => hosts.add(h));
    }
    return {
      enabledWithOutbound: count,
      destinationHosts: [...hosts].sort(),
    };
  }

  private async collectPlaygroundFlows() {
    const rows = await this.playgrounds.find({
      where: { deleted: false, enabled: true },
    });
    const hosts = new Set<string>();
    for (const row of rows) {
      for (const h of externalHostsInPlaygroundSource(row.source)) {
        hosts.add(h);
      }
    }
    return {
      outboundFetchEnabled: hosts.size > 0,
      destinationHosts: [...hosts].sort(),
    };
  }

  private async collectAiFlow() {
    const snapshot = await this.aiSettings.getSnapshot();
    const status = await this.aiSettings.featureStatus();
    const anyFeatureEnabled =
      !snapshot.envLocked &&
      snapshot.enabled &&
      Object.values(AiFeatureKey).some((key) => status[key]);
    const crossBorderAcknowledged =
      await this.aiSettings.isCrossBorderAcknowledged();
    const ackMeta = await this.aiSettings.getCrossBorderAcknowledgement();
    return {
      anyFeatureEnabled,
      crossBorderAcknowledged,
      crossBorderAcknowledgedBy: ackMeta?.by ?? null,
      crossBorderAcknowledgedAt: ackMeta?.at ?? null,
    };
  }
}