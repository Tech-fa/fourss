import axios from 'axios'

export type OhsMeetingListItem = {
    id: string
    title: string
    year: number
    meetingDate: number
    location: string
    status: string
    teamId: number
}

export async function listMeetings(params: Record<string, string | number>) {
    const { data } = await axios.get('/ohs-meetings', { params })
    return data.data
}

export async function getAnnualStatus(asOf?: number) {
    const { data } = await axios.get('/ohs-meetings/annual-status', {
        params: asOf ? { asOf } : undefined,
    })
    return data.data
}

export async function getMeeting(id: string) {
    const { data } = await axios.get(`/ohs-meetings/${id}`)
    return data.data
}

export async function createMeeting(body: Record<string, unknown>) {
    const { data } = await axios.post('/ohs-meetings', body)
    return data.data
}

export async function updateMeeting(id: string, body: Record<string, unknown>) {
    const { data } = await axios.put(`/ohs-meetings/${id}`, body)
    return data.data
}