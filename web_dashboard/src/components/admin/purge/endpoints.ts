export const purgeEndpoints = {
  types: '/purge/types',
  deleted: (type: string) => `/purge/${encodeURIComponent(type)}/deleted`,
  purge: (type: string) => `/purge/${encodeURIComponent(type)}`,
  log: '/purge/log',
} as const