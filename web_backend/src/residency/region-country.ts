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

/** AWS region id to ISO country (common prefixes; unlisted regions are unknown). */
export function countryFromAwsRegion(region: string | undefined): string | null {
  if (!region?.trim()) return null;
  const r = region.trim().toLowerCase();
  if (r.startsWith('ca-')) return 'CA';
  if (
    r.startsWith('us-') ||
    r.startsWith('sa-') ||
    r === 'us-gov-east-1' ||
    r === 'us-gov-west-1'
  ) {
    return 'US';
  }
  if (r.startsWith('eu-')) {
    if (r.startsWith('eu-central') || r.startsWith('eu-west-3')) return 'DE';
    if (r.startsWith('eu-west-2')) return 'GB';
    if (r.startsWith('eu-west-1') || r.startsWith('eu-south')) return 'IE';
    if (r.startsWith('eu-north')) return 'SE';
    return null;
  }
  if (r.startsWith('ap-south')) return 'IN';
  if (r.startsWith('ap-southeast')) return 'SG';
  if (r.startsWith('ap-northeast')) return 'JP';
  if (r.startsWith('ap-east')) return 'HK';
  if (r.startsWith('me-')) return 'AE';
  if (r.startsWith('af-')) return 'ZA';
  if (r.startsWith('il-')) return 'IL';
  return null;
}

/** GCP region id to ISO country (Fourss hosting targets). */
export function countryFromGcpRegion(region: string | undefined): string | null {
  if (!region?.trim()) return null;
  const r = region.trim().toLowerCase();
  if (r.startsWith('northamerica-northeast')) return 'CA';
  if (r.startsWith('us-') || r.startsWith('northamerica-northwest')) return 'US';
  if (r.startsWith('europe-west1') || r.startsWith('europe-west3')) return 'DE';
  if (r.startsWith('europe-west2')) return 'GB';
  if (r.startsWith('europe-west4') || r.startsWith('europe-west6')) return 'NL';
  if (r.startsWith('europe-west')) return 'BE';
  if (r.startsWith('europe-north')) return 'FI';
  if (r.startsWith('australia-')) return 'AU';
  if (r.startsWith('asia-south')) return 'IN';
  if (r.startsWith('asia-southeast')) return 'SG';
  if (r.startsWith('asia-northeast')) return 'JP';
  return null;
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