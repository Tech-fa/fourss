/**
 * How the connected agent sets up sites, areas, job roles, and people.
 * The same text lives in web_backend/src/agent-helper/organization.ts.
 * helper-broker.spec.ts fails if the two copies drift.
 */
export const ORGANIZATION_SETUP_GUIDE = `Setting up sites, areas, job roles, and people.

Create organization structure before registers such as risk assessments use sites.

Sites. Open /admin/sites or POST /sites with name, type (office, plant, warehouse, construction_project, telework, other), optional code and address, time zone (IANA name, default America/Toronto), optional active_from and active_to as epoch ms, optional owner_user_id, and is_main_office (at most one). GET /sites/options lists active sites with active areas for selects.

Areas. On a site detail page or POST /sites/:id/areas with name, optional description, and active flag. Area names are unique per site.

Job roles. Open /admin/job-roles or POST /job-roles with name, optional description, category manager_supervisor or worker, and active. GET /job-roles/:id/people lists assigned people.

People. PUT /users/:id/organization with primarySiteId, managerId, and jobRoleIds (array). A person cannot be their own manager; the manager chain must not loop.

Assign a primary site, manager, and job roles to each person, then file risk assessments with siteId and siteAreaId when the Sites column and filter are enabled.

Hours worked. Open /organization/hours-worked or POST /hours-worked with siteId, period YYYY-MM (not after the current month in America/Toronto), employee_hours, contractor_hours, optional note. GET /hours-worked/summary?from=&to= aggregates totals; import kind hours_worked at /admin/imports?kind=hours_worked.`;