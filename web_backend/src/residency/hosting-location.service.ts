import { Injectable, OnModuleInit } from '@nestjs/common';
import { detectHostingLocation, HostingLocation } from './hosting-location';

@Injectable()
export class HostingLocationService implements OnModuleInit {
  private cached: HostingLocation | null = null;

  async onModuleInit(): Promise<void> {
    await this.refresh();
  }

  async refresh(): Promise<HostingLocation> {
    this.cached = await detectHostingLocation();
    return this.cached;
  }

  async getLocation(): Promise<HostingLocation> {
    if (!this.cached) {
      return this.refresh();
    }
    return this.cached;
  }
}