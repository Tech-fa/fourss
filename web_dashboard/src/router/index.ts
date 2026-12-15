import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { orgUnitTypeRoutes } from "@/components/admin/organization/routes";
import { AuthRoutes } from "@/components/auth/routes";
import { usersRoutes } from "@/components/admin/users/routes";
import { ref } from "vue";
import { permissionsRoutes } from "@/components/admin/permissions/routes";
import { reminderRoutes } from "@/components/admin/reminders/routes";
import { purgeRoutes } from "@/components/admin/purge/routes";
import { dataResidencyRoutes } from "@/components/admin/data-residency/routes";
import { aiRoutes } from "@/components/ai/routes";
import { importsRoutes } from "@/components/admin/imports/routes";
import { evidenceRulesRoutes } from "@/components/evidence/rules/routes";
import { evidenceBinderRoutes } from "@/components/evidence/routes";
import { documentRoutes } from "@/components/document/routes";
import { sharedStandardsRoutes, SHARED_STANDARD_DOCUMENT, SHARED_STANDARD_LIST, standardsRoutes } from "@/components/standards/routes";
import { playgroundRoutes } from "@/components/playground/routes";
import { integrationRoutes } from "@/components/integrations/routes";
import { auditRoutes } from "@/components/audit/routes.js";
import { nonConformityRoutes } from "@/components/non-conformities/routes";
import { tasksRoutes } from "@/components/tasks/routes";
import { inboxRoutes } from "@/components/inbox/routes";
import { riskRoutes } from "@/components/risks/routes";
import { consultationRoutes } from "@/components/consultation/routes";
import { hazardsRoutes } from "@/components/hazards/routes";
import { psychosocialSurveyRoutes } from "@/components/psychosocial-surveys/routes";
import { legalRegisterRoutes } from "@/components/legal-register/routes";
import { sitesRoutes } from "@/components/sites/routes";
import { jobRolesRoutes } from "@/components/job-roles/routes";
import { workerConcernsRoutes } from "@/components/worker-concerns/routes";
import { contextRoutes } from "@/components/context/routes";
import { hoursWorkedRoutes } from "@/components/hours-worked/routes";
import { contractorsRoutes } from "@/components/contractors/routes";
import { gapRoutes } from "@/components/gap/routes";
import { ohsOpportunitiesRoutes } from "@/components/ohs-opportunities/routes";
import { ohsMeetingsRoutes } from "@/components/ohs-meetings/routes";
import { routePermissionSubjects, routeRequiresPermissionCheck } from "@/router/permission-meta";

export const isRouteChanging = ref(false);

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/",
      component: () => import("@/components/HomeView.vue"),
      children: [
        { path: "", redirect: "/plan/documents" },
        {
          path: "profile",
          name: "Profile",
          component: () => import("@/components/profile/Profile.vue"),
          meta: { purpose: "View and update the signed-in user's profile." },
        },
        {
          path: "notifications",
          name: "Notifications",
          component: () => import("@/components/UserNotification.vue"),
          meta: { purpose: "Read the signed-in user's notifications." },
        },
        ...orgUnitTypeRoutes,
        ...usersRoutes,
        ...sitesRoutes,
        ...jobRolesRoutes,
        ...permissionsRoutes,
        ...reminderRoutes,
        ...purgeRoutes,
        ...dataResidencyRoutes,
        ...aiRoutes,
                ...importsRoutes,
        ...evidenceRulesRoutes,
        ...evidenceBinderRoutes,
        ...documentRoutes,
        ...standardsRoutes,
        ...playgroundRoutes,
        ...integrationRoutes,
        ...auditRoutes,
        ...gapRoutes,
        ...nonConformityRoutes,
        ...inboxRoutes,
        ...tasksRoutes,
        ...riskRoutes,
        ...hazardsRoutes,
        ...psychosocialSurveyRoutes,
        ...ohsOpportunitiesRoutes,
        ...ohsMeetingsRoutes,
        ...workerConcernsRoutes,
        ...consultationRoutes,
        ...legalRegisterRoutes,
        ...contextRoutes,
        ...hoursWorkedRoutes,
        ...contractorsRoutes,
      ],
    },
    {
      path: "/:catchAll(.*)",
      name: "NotFound",
      component: () => import("../components/NotFound.vue"),
    },
    ...AuthRoutes,
    ...sharedStandardsRoutes,
  ],
});

const publicRouteNames = new Set([
  ...AuthRoutes.map((route) => route.name),
  SHARED_STANDARD_LIST,
  SHARED_STANDARD_DOCUMENT,
]);

router.beforeEach(async (to) => {
  isRouteChanging.value = true;
  const authStore = useAuthStore();
  if (
    !authStore.state.isLoggedIn &&
    !publicRouteNames.has(to.name as string)
  ) {
    return {
      name: "Login",
      query: { redirect: to.fullPath },
    };
  }
  if (routeRequiresPermissionCheck(to.meta)) {
    const subjects = routePermissionSubjects(to.meta);
    if (
      !subjects.some((subject) =>
        authStore.hasPermissions({
          subject,
          actions: to.meta.actions as string[],
        }),
      )
    ) {
      return { name: "Login" };
    }
  }
});

router.afterEach(() => {
  isRouteChanging.value = false;
});

export default router;
