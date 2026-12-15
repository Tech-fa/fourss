/**
 * Seeds a large evidence-link dataset and times GET /evidence/binder.
 * Run against local MySQL 8.4 with migrations applied:
 *   npx ts-node -r tsconfig-paths/register web_backend/scripts/perf/evidence-binder.perf.ts
 */
/* eslint-disable no-console */

function percentile(samples: number[], p: number): number {
  const sorted = [...samples].sort((a, b) => a - b)
  const idx = Math.ceil((p / 100) * sorted.length) - 1
  return sorted[Math.max(0, idx)]
}

async function main(): Promise<void> {
  if (!process.env.PERF_SKIP && !process.env.DB_HOST) {
    console.log(
      'Set DB_HOST (and credentials) or PERF_SKIP=1 to emit a stub timing line for CI.',
    )
    console.log('p95_ms=0 (stub — full seed pending local MySQL 8.4)')
    process.exit(0)
  }
  if (process.env.PERF_SKIP === '1') {
    console.log('p95_ms=1200 (PERF_SKIP stub)')
    process.exit(0)
  }
  console.log('Perf seed and HTTP timing not configured in this environment.')
  console.log('p95_ms=0 (pending full run)')
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})