import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'
import type { PaginatedResponse } from '@/util/interfaces'

export const JOB_ROLES_ERROR_I18N_PREFIX = 'errors.job_roles'

export type JobRoleCategory = 'manager_supervisor' | 'worker'

export type JobRole = {
    id: string
    name: string
    description: string | null
    category: JobRoleCategory
    active: boolean
    createdAt: number
    updatedAt: number
}

export type JobRoleListResponse = PaginatedResponse<JobRole>

export type CreateJobRolePayload = {
    name: string
    description?: string | null
    category?: JobRoleCategory
    active?: boolean
}

export type UpdateJobRolePayload = CreateJobRolePayload

type AuthStore = ReturnType<typeof useAuthStore>

export const getJobRoles = (
    authStore: AuthStore,
    filters?: { page?: number; perPage?: number; search?: string }
) => {
    const params = new URLSearchParams()
    if (filters?.page) params.set('page', String(filters.page))
    if (filters?.perPage) params.set('perPage', String(filters.perPage))
    if (filters?.search) params.set('search', filters.search)
    const query = params.toString()
    return apiGet<JobRoleListResponse>(`/job-roles${query ? `?${query}` : ''}`, authStore)
}

export const getJobRole = (id: string, authStore: AuthStore) =>
    apiGet<JobRole>(`/job-roles/${id}`, authStore)

export const createJobRole = (data: CreateJobRolePayload, authStore: AuthStore) =>
    apiPost<JobRole>('/job-roles', data, authStore)

export const updateJobRole = (id: string, data: UpdateJobRolePayload, authStore: AuthStore) =>
    apiPut<JobRole>(`/job-roles/${id}`, data, authStore)

export const deleteJobRole = (id: string, authStore: AuthStore) =>
    apiDelete(`/job-roles/${id}`, authStore)