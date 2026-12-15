import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ALLOWED_EXTENSIONS,
  DEFAULT_UPLOAD_MAX_MB,
  DENIED_EXTENSIONS,
  MACRO_EXTENSIONS,
  checkUploadClient,
  uploadMaxBytesClient,
} from './upload-policy'

describe('upload-policy sync', () => {
  it('matches backend upload-policy.data.ts', () => {
    const backendPath = resolve(
      __dirname,
      '../../../web_backend/src/common/upload-policy.data.ts',
    )
    const source = readFileSync(backendPath, 'utf8')
    expect(source).toContain(`DEFAULT_UPLOAD_MAX_MB = ${DEFAULT_UPLOAD_MAX_MB}`)
    for (const ext of ALLOWED_EXTENSIONS) {
      expect(source).toContain(`'${ext}'`)
    }
    for (const ext of DENIED_EXTENSIONS) {
      expect(source).toContain(`'${ext}'`)
    }
    for (const ext of MACRO_EXTENSIONS) {
      expect(source).toContain(`'${ext}'`)
    }
  })
})

describe('checkUploadClient', () => {
  it('rejects exe and oversize files', async () => {
    const exe = new File([new Uint8Array([0x4d, 0x5a, 0, 0])], 'malware.exe', {
      type: 'application/octet-stream',
    })
    expect(await checkUploadClient(exe)).toEqual({ ok: false, code: 'UPLOAD_001' })

    const big = new File([new Uint8Array(uploadMaxBytesClient() + 1)], 'big.pdf', {
      type: 'application/pdf',
    })
    expect(await checkUploadClient(big)).toEqual({ ok: false, code: 'UPLOAD_002' })
  })
})