import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { aiFeaturesEnvLocked } from './ai-env';
import { AiFeatureKey, isAiFeatureKey } from './ai-features';
import { AiSettings } from './entities/ai-settings.entity';

export type AiSettingsSnapshot = {
  id: string;
  enabled: boolean;
  disabledFeatures: AiFeatureKey[];
  envLocked: boolean;
  crossBorderAcknowledged: boolean;
  crossBorderAcknowledgedBy: string | null;
  crossBorderAcknowledgedAt: number | null;
};

type SettingsListener = (snapshot: AiSettingsSnapshot) => void;

@Injectable()
export class AiSettingsService implements OnModuleDestroy {
  private readonly logger = new Logger(AiSettingsService.name);
  private cache: AiSettingsSnapshot | null = null;
  private cacheExpiresAt = 0;
  private readonly cacheTtlMs = 30_000;
  private readonly listeners = new Set<SettingsListener>();
  private invalidationTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    @InjectRepository(AiSettings)
    private readonly settingsRepository: Repository<AiSettings>,
    private readonly config: ConfigService,
  ) {
    this.invalidationTimer = setInterval(() => {
      if (this.cache && Date.now() >= this.cacheExpiresAt) {
        this.cache = null;
      }
    }, 5_000);
  }

  onModuleDestroy(): void {
    if (this.invalidationTimer) {
      clearInterval(this.invalidationTimer);
    }
  }

  onSettingsChanged(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async getSnapshot(): Promise<AiSettingsSnapshot> {
    const now = Date.now();
    if (this.cache && now < this.cacheExpiresAt) {
      return this.cache;
    }
    const row = await this.settingsRepository.findOne({
      where: { deleted: false },
    });
    const snapshot: AiSettingsSnapshot = {
      id: row?.id ?? '',
      enabled: row?.enabled ?? false,
      disabledFeatures: normalizeDisabled(row?.disabledFeatures),
      envLocked: aiFeaturesEnvLocked(),
      crossBorderAcknowledged: Boolean(row?.crossBorderAcknowledgedAt),
      crossBorderAcknowledgedBy: row?.crossBorderAcknowledgedBy ?? null,
      crossBorderAcknowledgedAt: row?.crossBorderAcknowledgedAt ?? null,
    };
    this.cache = snapshot;
    this.cacheExpiresAt = now + this.cacheTtlMs;
    return snapshot;
  }

  isDataResidencyCaRequired(): boolean {
    const value = (this.config.get<string>('DATA_RESIDENCY') ?? 'CA')
      .trim()
      .toLowerCase();
    return value === 'ca';
  }

  async isCrossBorderAcknowledged(): Promise<boolean> {
    if (!this.isDataResidencyCaRequired()) return true;
    const snapshot = await this.getSnapshot();
    return snapshot.crossBorderAcknowledged;
  }

  async getCrossBorderAcknowledgement(): Promise<{
    by: string | null;
    at: number | null;
  } | null> {
    const snapshot = await this.getSnapshot();
    if (!snapshot.crossBorderAcknowledged) return null;
    return {
      by: snapshot.crossBorderAcknowledgedBy,
      at: snapshot.crossBorderAcknowledgedAt,
    };
  }

  async isFeatureEnabled(feature: AiFeatureKey): Promise<boolean> {
    const snapshot = await this.getSnapshot();
    if (snapshot.envLocked || !snapshot.enabled) {
      return false;
    }
    if (this.isDataResidencyCaRequired() && !snapshot.crossBorderAcknowledged) {
      return false;
    }
    return !snapshot.disabledFeatures.includes(feature);
  }

  async featureStatus(): Promise<
    Record<AiFeatureKey, boolean> & { envLocked: boolean }
  > {
    const snapshot = await this.getSnapshot();
    const baseOn = !snapshot.envLocked && snapshot.enabled;
    const status = {} as Record<AiFeatureKey, boolean>;
    for (const key of Object.values(AiFeatureKey)) {
      status[key] = baseOn && !snapshot.disabledFeatures.includes(key);
    }
    return { ...status, envLocked: snapshot.envLocked };
  }

  async updateSettings(input: {
    enabled: boolean;
    disabledFeatures: AiFeatureKey[];
    userId: string;
    crossBorderAcknowledged?: boolean;
  }): Promise<AiSettingsSnapshot> {
    const row = await this.settingsRepository.findOne({
      where: { deleted: false },
    });
    if (!row) {
      throw new Error('ai_settings row missing');
    }
    const now = Date.now();
    row.enabled = input.enabled;
    row.disabledFeatures = input.disabledFeatures;
    row.updatedById = input.userId;
    row.updatedAt = now;
    if (input.crossBorderAcknowledged === true) {
      row.crossBorderAcknowledgedBy = input.userId;
      row.crossBorderAcknowledgedAt = now;
    } else if (input.crossBorderAcknowledged === false) {
      row.crossBorderAcknowledgedBy = null;
      row.crossBorderAcknowledgedAt = null;
    }
    await this.settingsRepository.save(row);
    this.invalidate();
    const snapshot = await this.getSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch (err) {
        this.logger.warn(
          `Settings listener failed: ${err instanceof Error ? err.message : err}`,
        );
      }
    }
    return snapshot;
  }

  invalidate(): void {
    this.cache = null;
    this.cacheExpiresAt = 0;
  }
}

function normalizeDisabled(value: unknown): AiFeatureKey[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is AiFeatureKey => isAiFeatureKey(item));
}