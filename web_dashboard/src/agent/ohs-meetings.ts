/**
 * Annual all-employee OH&S meetings (COR 8.2).
 * The same text lives in web_backend/src/agent-helper/ohs-meetings.ts.
 */
export const OHS_MEETING_GUIDE = `Annual all-employee OH&S meetings.

Plan. Ask the user for title, meeting date and time, location, optional site (null for organization-wide), team, format (in_person, virtual, hybrid), and leader (a user with is_top_management true). POST /ohs-meetings creates the record and six default agenda items.

Agenda. PUT /ohs-meetings/:id/agenda replaces ordered items (topic, presenter, minutesAllotted).

Invite. POST /ohs-meetings/:id/attendees/bulk-invite with mode all, site, or teams (teamIds). POST /ohs-meetings/:id/attendees/external adds external names. Invitations notify attendees with date and location.

Attendance. PUT /ohs-meetings/:id/attendees/:attendeeId sets attended and attendance_mode. POST /ohs-meetings/:id/sign-in lets an invited user sign with meaning attended (typed or drawn signature).

Worker input. POST /ohs-meetings/:id/inputs records input, anonymous flag, is_worker, raised_by fields. PUT /ohs-meetings/:id/inputs/:inputId adds response. Actions use parentType ohs_meeting_input.

Held. PUT /ohs-meetings/:id/held requires past meeting date, top-management leader, at least one attended invitee, and minutes text.

Approve. POST /ohs-meetings/:id/approve (permission approve, top management) signs meaning approved, generates PDF minutes, stores minutes_file_id, and locks the record.

Evidence. Type ohs_meeting links to COR 8.2, ISO 5.4 and 7.4.1 at /plan/ohs-meetings/:id.

List. GET /ohs-meetings/annual-status shows yearly held status and warnings when more than 12 months since the last held meeting.

Never submit dashboard forms; the user confirms in the UI.`;