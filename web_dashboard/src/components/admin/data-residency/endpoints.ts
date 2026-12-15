import { apiGet } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

type AuthStore = ReturnType<typeof useAuthStore>

export type DataResidencyStatus = 'not_required' | 'compliant' | 'not_compliant'

export type DataResidencyReport = {
  status: DataResidencyStatus
  required: boolean
  hostingRegion: string | null
  hostingCountry: string | null
  storage: {
    databaseHost: string
    databaseOnServer: boolean
    redisHost: string
    redisOnServer: boolean
    rabbitHost: string
    rabbitOnServer: boolean
    fileStorageLocal: boolean
    fileStorageDirectory: string
  }
  email: {
    transport: 'resend' | 'smtp'
    country: string | null
    minimalBodies: boolean
    sendsFullBodiesAbroad: boolean
  }
  integrations: {
    enabledWithOutbound: number
    destinationHosts: string[]
  }
  playground: {
    outboundFetchEnabled: boolean
    destinationHosts: string[]
  }
  ai: {
    anyFeatureEnabled: boolean
    crossBorderAcknowledged: boolean
    crossBorderAcknowledgedBy: string | null
    crossBorderAcknowledgedAt: number | null
  }
  reasons: string[]
  warnings: string[]
}

export function fetchDataResidencyReport(auth: AuthStore) {
  return apiGet<DataResidencyReport>('/system/data-residency', auth)
}