import * as yup from 'yup'
import { OrganizationRiskComplexity } from './endpoints'

const wsibRateGroupSchema = yup.object({
    number: yup
        .string()
        .required()
        .matches(/^\d{1,6}$/, 'invalid_rate_group'),
    description: yup.string().required(),
})

const shiftSchema = yup.object({
    name: yup.string().required(),
    startTime: yup
        .string()
        .required()
        .matches(/^([01]\d|2[0-3]):[0-5]\d$/, 'invalid_shift'),
    endTime: yup
        .string()
        .required()
        .matches(/^([01]\d|2[0-3]):[0-5]\d$/, 'invalid_shift'),
    days: yup
        .array()
        .of(yup.string().oneOf(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']))
        .min(1)
        .required(),
    workers: yup.number().integer().min(0).required(),
})

export const organizationProfileSchema = yup.object({
    legalName: yup.string().trim().required(),
    operatingName: yup.string().nullable(),
    wsibFirmNumber: yup
        .string()
        .nullable()
        .transform((v) => (v === '' ? null : v))
        .test('digits', 'invalid_wsib_firm', (value) => {
            if (value == null || value === '') return true
            return /^\d+$/.test(value)
        }),
    wsibRateGroups: yup.array().of(wsibRateGroupSchema).nullable(),
    effectiveHeadcount: yup.number().integer().min(0).nullable(),
    sector: yup.string().nullable(),
    naicsCode: yup.string().nullable().max(10),
    riskComplexity: yup
        .string()
        .nullable()
        .oneOf([...Object.values(OrganizationRiskComplexity), null] as const),
    shifts: yup.array().of(shiftSchema).nullable(),
})

export async function validateOrganizationProfile(
    values: Record<string, unknown>
): Promise<Record<string, string>> {
    try {
        await organizationProfileSchema.validate(values, { abortEarly: false })
        return {}
    } catch (err) {
        if (!(err instanceof yup.ValidationError)) throw err
        const out: Record<string, string> = {}
        for (const e of err.inner) {
            if (e.path && !out[e.path]) {
                out[e.path] = e.message
            }
        }
        return out
    }
}