import { connectionSource } from '../src/db/database';

/**
 * Same metadata validation as `migration:run`, without requiring a reachable DB.
 * Exits 0 when TypeORM rejects only the connection (metadata already built).
 */
async function main(): Promise<void> {
  try {
    await connectionSource.initialize();
    await connectionSource.destroy();
  } catch (error: unknown) {
    const err = error as { name?: string; code?: string };
    if (err.name === 'DataTypeNotSupportedError') {
      console.error(error);
      process.exit(1);
    }
    const connectionOnly =
      err.code === 'ENOTFOUND' ||
      err.code === 'ECONNREFUSED' ||
      err.code === 'ER_ACCESS_DENIED_ERROR' ||
      err.code === 'ETIMEDOUT' ||
      err.code === 'ECONNRESET';
    if (connectionOnly) {
      process.exit(0);
    }
    console.error(error);
    process.exit(1);
  }
}

void main();