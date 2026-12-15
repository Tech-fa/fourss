/** DigitalOcean region slug to ISO 3166-1 alpha-2 (D2). */
const REGION_COUNTRY: Record<string, string> = {
  tor1: 'CA',
  nyc1: 'US',
  nyc2: 'US',
  nyc3: 'US',
  sfo1: 'US',
  sfo2: 'US',
  sfo3: 'US',
  atl1: 'US',
  ams2: 'NL',
  ams3: 'NL',
  lon1: 'GB',
  fra1: 'DE',
  sgp1: 'SG',
  blr1: 'IN',
  syd1: 'AU',
};

export function countryFromHostingRegion(region: string | undefined): string | null {
  if (!region?.trim()) return null;
  const key = region.trim().toLowerCase();
  return REGION_COUNTRY[key] ?? null;
}

export function resolveHostingCountry(
  hostingCountry: string | undefined,
  hostingRegion: string | undefined,
): string | null {
  const direct = hostingCountry?.trim().toUpperCase();
  if (direct && /^[A-Z]{2}$/.test(direct)) {
    return direct;
  }
  return countryFromHostingRegion(hostingRegion);
}

const LOCAL_HOSTS = new Set([
  'mysql',
  'redis',
  'rabbitmq',
  'localhost',
  '127.0.0.1',
  '::1',
]);

export function isOnThisServer(host: string | undefined): boolean {
  if (!host?.trim()) return true;
  const bare = host.trim().toLowerCase().split(':')[0];
  return LOCAL_HOSTS.has(bare);
}

export function hostFromRedisUri(uri: string | undefined): string {
  if (!uri?.trim()) return 'localhost';
  try {
    const normalized = uri.includes('://') ? uri : `redis://${uri}`;
    return new URL(normalized).hostname || 'localhost';
  } catch {
    return uri.split(':')[0] || 'localhost';
  }
}

export function hostFromAmqpUri(uri: string | undefined): string {
  if (!uri?.trim()) return 'localhost';
  try {
    return new URL(uri).hostname || 'localhost';
  } catch {
    return 'localhost';
  }
}