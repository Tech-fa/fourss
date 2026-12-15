import RiskSettings from "./settings.vue";
import AddFactor from "./add-factors.vue";
import AddMatrix from "./add-matrix.vue";
import AddAssessment from "./add-assessment.vue";
import AddActivity from "./add-activity.vue";
import Assessments from "./assessments.vue";
import AddRisk from "./add-risk.vue";
import Risk from "./risk.vue";
import Main from "./main.vue";
import { riskRoutePrefix, riskListPath } from "./paths";

export { riskListPath };

export const riskRoutes = [
  {
    name: "Risk Management",
    path: riskListPath,
    meta: {
      subject: "risk_assessments",
      actions: ["read"],
      purpose: "List risk assessments for a process with filters.",
    },
    component: Main,
  },
  {
    name: "Risk Management Settings",
    path: `${riskRoutePrefix}/settings`,
    meta: {
      subjects: ["risk_settings", "risk_factors", "risk_ranges"],
      actions: ["read"],
      purpose: "Configure risk matrices, factors, ranges and related settings.",
    },
    component: RiskSettings,
  },

  {
    name: "Risk Management Factors",
    path: `${riskRoutePrefix}/settings/factors`,
    meta: {
      subject: "risk_factors",
      actions: ["create"],
      purpose: "Create a risk scoring factor.",
    },
    component: AddFactor,
  },
  {
    name: "Risk Management Factors Edit",
    path: `${riskRoutePrefix}/settings/factors/:id/edit`,
    meta: {
      subject: "risk_factors",
      actions: ["update"],
      purpose: "Edit a risk scoring factor.",
    },
    component: AddFactor,
  },
  {
    name: "Risk Management Settings Add Matrix",
    path: `${riskRoutePrefix}/settings/matrix`,
    meta: {
      subject: "risk_settings",
      actions: ["create"],
      purpose: "Create a risk matrix (setting).",
    },
    component: AddMatrix,
  },
  {
    name: "Risk Management Settings Edit Matrix",
    path: `${riskRoutePrefix}/settings/matrix/:id/edit`,
    meta: {
      subject: "risk_settings",
      actions: ["update"],
      purpose: "Edit a risk matrix and its ranges.",
    },
    component: AddMatrix,
  },
  {
    name: "Risk Management Assessments",
    path: `${riskRoutePrefix}/assessments`,
    meta: {
      subject: "risk_assessments",
      actions: ["create"],
      purpose: "Create a new risk assessment for a site.",
    },
    component: AddAssessment,
  },
  {
    name: "Risk Management Activities",
    path: `${riskRoutePrefix}/activities`,
    meta: {
      subject: "risk_activities",
      actions: ["create"],
      purpose: "Create an activity used on risk assessments.",
    },
    component: AddActivity,
  },
  {
    name: "Risk Management Activities Edit",
    path: `${riskRoutePrefix}/activities/:id/edit`,
    meta: {
      subject: "risk_activities",
      actions: ["update"],
      purpose: "Edit a risk activity.",
    },
    component: AddActivity,
  },
  {
    name: "Risk Management Assessments Edit",
    path: `${riskRoutePrefix}/assessments/:id/edit`,
    meta: {
      subject: "risk_assessments",
      actions: ["update"],
      purpose: "Edit risk assessment site, participants and metadata.",
    },
    component: AddAssessment,
  },
  {
    name: "Risk Management Assessments View",
    path: `${riskRoutePrefix}/assessments/:id`,
    meta: {
      subject: "risk_assessments",
      actions: ["read"],
      purpose: "View assessment details and its risks.",
    },
    component: Assessments,
  },
  {
    name: "Risk Management Add Risk",
    path: `${riskRoutePrefix}/assessments/:id/risks`,
    meta: {
      subject: "risks",
      actions: ["create"],
      purpose: "Add a risk with exposure and context fields.",
    },
    component: AddRisk,
  },
  {
    name: "Risk Management Risks Edit",
    path: `${riskRoutePrefix}/assessments/:id/risks/:riskId/edit`,
    meta: {
      subject: "risks",
      actions: ["update"],
      purpose: "Edit risk exposure, causes and effects.",
    },
    component: AddRisk,
  },
  {
    name: "Risk Management Risks View",
    path: `${riskRoutePrefix}/assessments/:id/risks/:riskId`,
    meta: {
      subject: "risks",
      actions: ["read"],
      purpose: "View three-stage scores, controls and actions for one risk.",
    },
    component: Risk,
  },
  {
    name: "Risk Management Immediate Action",
    path: `${riskRoutePrefix}/assessments/:id/risks/:riskId/immediate-actions/:actionId`,
    meta: {
      subject: "risk_operational_controls",
      actions: ["read", "update"],
      purpose: "Deep-link to a planned control (immediate action) on a risk.",
    },
    component: Risk,
  },
];