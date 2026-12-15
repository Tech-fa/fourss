import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import MainView from './mainView.vue'
import * as endpoints from './endpoints'

const report = {
  status: 'not_compliant' as const,
  required: true,
  hostingRegion: 'nyc3',
  hostingCountry: 'US',
  storage: {
    databaseHost: 'mysql',
    databaseOnServer: true,
    redisHost: 'redis',
    redisOnServer: true,
    rabbitHost: 'rabbitmq',
    rabbitOnServer: true,
    fileStorageLocal: true,
    fileStorageDirectory: 'storage',
  },
  email: {
    transport: 'resend' as const,
    country: 'US',
    minimalBodies: true,
    sendsFullBodiesAbroad: false,
  },
  integrations: { enabledWithOutbound: 0, destinationHosts: [] },
  playground: { outboundFetchEnabled: false, destinationHosts: [] },
  ai: {
    anyFeatureEnabled: true,
    crossBorderAcknowledged: false,
    crossBorderAcknowledgedBy: null,
    crossBorderAcknowledgedAt: null,
  },
  reasons: ['hosting_country'],
  warnings: [],
}

vi.mock('@/stores/auth', () => ({
  useAuthStore: () => ({
    hasPermissions: () => true,
    state: { token: 't' },
  }),
}))

vi.mock('./endpoints', () => ({
  fetchDataResidencyReport: vi.fn(),
}))

describe('DataResidency mainView (AC-6)', () => {
  it('renders status and reasons from the report', async () => {
    vi.mocked(endpoints.fetchDataResidencyReport).mockResolvedValue(report)
    const i18n = createI18n({
      legacy: false,
      locale: 'en',
      messages: {
        en: {
          dataResidency: {
            title: 'Data residency',
            subtitle: 'Sub',
            loading: 'Loading…',
            status_heading: 'Status',
            status: { not_compliant: 'Not compliant', compliant: 'OK', not_required: 'N/A' },
            reasons: { hosting_country: 'Hosting not in Canada' },
            hosting_heading: 'Hosting',
            hosting_region: 'Region',
            hosting_country: 'Country',
            storage_heading: 'Storage',
            db: 'DB {host}',
            redis: 'Redis {host}',
            rabbit: 'Rabbit {host}',
            files: 'Files {dir}',
            flows_heading: 'Flows',
            email_transport: '{transport} {country}',
            email_minimal: 'Minimal {value}',
            integrations_flow: '{count} {hosts}',
            playground_flow: '{hosts}',
            ai_ack: 'Ack {value}',
          },
        },
      },
    })
    const wrapper = mount(MainView, {
      global: { plugins: [i18n], stubs: { BreadCrums: true, Can: { template: '<div><slot /></div>' } } },
    })
    await vi.waitFor(() => expect(wrapper.find('[test-id="data-residency-status"]').exists()).toBe(true))
    expect(wrapper.text()).toContain('Not compliant')
    expect(wrapper.text()).toContain('Hosting not in Canada')
  })
})