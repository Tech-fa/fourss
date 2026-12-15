import { describe, expect, it, vi, beforeEach } from 'vitest'
import { issueAuditReport, previewAuditReportPdf } from './endpoints'

vi.mock('@/util/api', () => ({
  apiGet: vi.fn(),
  apiPost: vi.fn()
}))

describe('audit report page API helpers', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('calls preview and issue endpoints for an instance', async () => {
    const { apiGet, apiPost } = await import('@/util/api')
    ;(apiGet as any).mockResolvedValue(new Blob(['pdf']))
    ;(apiPost as any).mockResolvedValue({ id: 'rep-1' })

    const auth = { state: { token: 't' } } as any
    await previewAuditReportPdf('inst-1', auth)
    expect(apiGet).toHaveBeenCalledWith(
      '/audits/instances/inst-1/report/preview',
      auth,
      {},
      'blob'
    )

    await issueAuditReport('inst-1', { recipients: [{ name: 'Pat' }] }, auth)
    expect(apiPost).toHaveBeenCalledWith(
      '/audits/instances/inst-1/report/issue',
      { recipients: [{ name: 'Pat' }] },
      auth
    )
  })
})