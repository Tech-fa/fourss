/** Built-in ISO 45001 gap template seed (CON-05 paraphrased wording). */
export type IsoGapTemplateSeedEntry = {
  clauseRef: string;
  documentedInformationKey: string | null;
  text: string;
  guidance?: string | null;
  sortOrder: number;
};

export const ISO_GAP_TEMPLATE_NAME =
  'ISO 45001:2018 + Amd 1:2024 gap assessment';

export const ISO_GAP_TEMPLATE_SEED: IsoGapTemplateSeedEntry[] = 
[
  {
    "clauseRef": "iso-45001:4.1",
    "text": "How does the organization address understanding the organization and its context?",
    "guidance": "Review internal and external issues that affect OH&S outcomes, including whether climate change is a relevant issue for your activities under Amd 1:2024.",
    "documentedInformationKey": null,
    "sortOrder": 1
  },
  {
    "clauseRef": "iso-45001:4.2",
    "text": "How does the organization address understanding the needs and expectations of interested parties?",
    "guidance": "Identify interested parties and their OH&S needs and expectations, including whether climate change is relevant to those expectations under Amendment 1:2024.",
    "documentedInformationKey": null,
    "sortOrder": 2
  },
  {
    "clauseRef": "iso-45001:4.3",
    "text": "How does the organization address determining the scope of the oh&s management system?",
    "guidance": "Work out how your organization meets determining the scope of the oh&s management system. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 3
  },
  {
    "clauseRef": "iso-45001:4.4",
    "text": "How does the organization address oh&s management system?",
    "guidance": "Work out how your organization meets oh&s management system. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 4
  },
  {
    "clauseRef": "iso-45001:5.1",
    "text": "How does the organization address leadership and commitment?",
    "guidance": "Work out how your organization meets leadership and commitment. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 5
  },
  {
    "clauseRef": "iso-45001:5.2",
    "text": "How does the organization address oh&s policy?",
    "guidance": "Work out how your organization meets oh&s policy. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 6
  },
  {
    "clauseRef": "iso-45001:5.3",
    "text": "How does the organization address organizational roles, responsibilities and authorities?",
    "guidance": "Work out how your organization meets organizational roles, responsibilities and authorities. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 7
  },
  {
    "clauseRef": "iso-45001:5.4",
    "text": "How does the organization address consultation and participation of workers?",
    "guidance": "Work out how your organization meets consultation and participation of workers. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 8
  },
  {
    "clauseRef": "iso-45001:6.1.1",
    "text": "How does the organization address general?",
    "guidance": "Work out how your organization meets general. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 9
  },
  {
    "clauseRef": "iso-45001:6.1.2.1",
    "text": "How does the organization address hazard identification?",
    "guidance": "Work out how your organization meets hazard identification. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 10
  },
  {
    "clauseRef": "iso-45001:6.1.2.2",
    "text": "How does the organization address assessment of oh&s risks and other risks to the oh&s management system?",
    "guidance": "Work out how your organization meets assessment of oh&s risks and other risks to the oh&s management system. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 11
  },
  {
    "clauseRef": "iso-45001:6.1.2.3",
    "text": "How does the organization address assessment of oh&s opportunities and other opportunities to improve the oh&s management system?",
    "guidance": "Work out how your organization meets assessment of oh&s opportunities and other opportunities to improve the oh&s management system. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 12
  },
  {
    "clauseRef": "iso-45001:6.1.3",
    "text": "How does the organization address determination of legal requirements and other requirements?",
    "guidance": "Work out how your organization meets determination of legal requirements and other requirements. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 13
  },
  {
    "clauseRef": "iso-45001:6.1.4",
    "text": "How does the organization address planning action?",
    "guidance": "Work out how your organization meets planning action. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 14
  },
  {
    "clauseRef": "iso-45001:6.2.1",
    "text": "How does the organization address oh&s objectives?",
    "guidance": "Work out how your organization meets oh&s objectives. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 15
  },
  {
    "clauseRef": "iso-45001:6.2.2",
    "text": "How does the organization address planning to achieve oh&s objectives?",
    "guidance": "Work out how your organization meets planning to achieve oh&s objectives. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 16
  },
  {
    "clauseRef": "iso-45001:7.1",
    "text": "How does the organization address resources?",
    "guidance": "Work out how your organization meets resources. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 17
  },
  {
    "clauseRef": "iso-45001:7.2",
    "text": "How does the organization address competence?",
    "guidance": "Work out how your organization meets competence. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 18
  },
  {
    "clauseRef": "iso-45001:7.3",
    "text": "How does the organization address awareness?",
    "guidance": "Work out how your organization meets awareness. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 19
  },
  {
    "clauseRef": "iso-45001:7.4.1",
    "text": "How does the organization address general?",
    "guidance": "Work out how your organization meets general. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 20
  },
  {
    "clauseRef": "iso-45001:7.4.2",
    "text": "How does the organization address internal communication?",
    "guidance": "Work out how your organization meets internal communication. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 21
  },
  {
    "clauseRef": "iso-45001:7.4.3",
    "text": "How does the organization address external communication?",
    "guidance": "Work out how your organization meets external communication. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 22
  },
  {
    "clauseRef": "iso-45001:7.5.1",
    "text": "How does the organization address general?",
    "guidance": "Work out how your organization meets general. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 23
  },
  {
    "clauseRef": "iso-45001:7.5.2",
    "text": "How does the organization address creating and updating?",
    "guidance": "Work out how your organization meets creating and updating. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 24
  },
  {
    "clauseRef": "iso-45001:7.5.3",
    "text": "How does the organization address control of documented information?",
    "guidance": "Work out how your organization meets control of documented information. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 25
  },
  {
    "clauseRef": "iso-45001:8.1.1",
    "text": "How does the organization address general?",
    "guidance": "Work out how your organization meets general. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 26
  },
  {
    "clauseRef": "iso-45001:8.1.2",
    "text": "How does the organization address eliminating hazards and reducing oh&s risks?",
    "guidance": "Work out how your organization meets eliminating hazards and reducing oh&s risks. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 27
  },
  {
    "clauseRef": "iso-45001:8.1.3",
    "text": "How does the organization address management of change?",
    "guidance": "Work out how your organization meets management of change. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 28
  },
  {
    "clauseRef": "iso-45001:8.1.4.1",
    "text": "How does the organization address general?",
    "guidance": "Work out how your organization meets general. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 29
  },
  {
    "clauseRef": "iso-45001:8.1.4.2",
    "text": "How does the organization address contractors?",
    "guidance": "Work out how your organization meets contractors. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 30
  },
  {
    "clauseRef": "iso-45001:8.1.4.3",
    "text": "How does the organization address outsourcing?",
    "guidance": "Work out how your organization meets outsourcing. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 31
  },
  {
    "clauseRef": "iso-45001:8.2",
    "text": "How does the organization address emergency preparedness and response?",
    "guidance": "Work out how your organization meets emergency preparedness and response. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 32
  },
  {
    "clauseRef": "iso-45001:9.1.1",
    "text": "How does the organization address general?",
    "guidance": "Work out how your organization meets general. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 33
  },
  {
    "clauseRef": "iso-45001:9.1.2",
    "text": "How does the organization address evaluation of compliance?",
    "guidance": "Work out how your organization meets evaluation of compliance. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 34
  },
  {
    "clauseRef": "iso-45001:9.2.1",
    "text": "How does the organization address general?",
    "guidance": "Work out how your organization meets general. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 35
  },
  {
    "clauseRef": "iso-45001:9.2.2",
    "text": "How does the organization address internal audit programme?",
    "guidance": "Work out how your organization meets internal audit programme. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 36
  },
  {
    "clauseRef": "iso-45001:9.3",
    "text": "How does the organization address management review?",
    "guidance": "Work out how your organization meets management review. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 37
  },
  {
    "clauseRef": "iso-45001:10.1",
    "text": "How does the organization address general?",
    "guidance": "Work out how your organization meets general. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 38
  },
  {
    "clauseRef": "iso-45001:10.2",
    "text": "How does the organization address incident, nonconformity and corrective action?",
    "guidance": "Work out how your organization meets incident, nonconformity and corrective action. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 39
  },
  {
    "clauseRef": "iso-45001:10.3",
    "text": "How does the organization address continual improvement?",
    "guidance": "Work out how your organization meets continual improvement. Define responsibilities, keep suitable records, and review effectiveness as part of the OH&S management system.",
    "documentedInformationKey": null,
    "sortOrder": 40
  },
  {
    "clauseRef": "iso-45001:4.3",
    "documentedInformationKey": "ohs-scope",
    "text": "Is Scope of the OH&S management system maintained as documented information?",
    "guidance": "The scope of the OH&S management system, available as documented information.",
    "sortOrder": 41
  },
  {
    "clauseRef": "iso-45001:5.2",
    "documentedInformationKey": "ohs-policy",
    "text": "Is OH&S policy maintained as documented information?",
    "guidance": "The OH&S policy established by top management.",
    "sortOrder": 42
  },
  {
    "clauseRef": "iso-45001:5.3",
    "documentedInformationKey": "roles-responsibilities",
    "text": "Is Roles, responsibilities and authorities maintained as documented information?",
    "guidance": "Documented information on responsibilities, accountabilities, and authorities for relevant OH&S roles.",
    "sortOrder": 43
  },
  {
    "clauseRef": "iso-45001:6.1.1",
    "documentedInformationKey": "risks-and-opportunities",
    "text": "Is OH&S risks and opportunities maintained as documented information?",
    "guidance": "Documented information on OH&S risks and opportunities, and the processes and actions needed to address them.",
    "sortOrder": 44
  },
  {
    "clauseRef": "iso-45001:6.1.2.2",
    "documentedInformationKey": "risk-assessment-methodology",
    "text": "Is OH&S risk assessment methodology maintained as documented information?",
    "guidance": "Methodology and criteria for the assessment of OH&S risks, maintained as documented information.",
    "sortOrder": 45
  },
  {
    "clauseRef": "iso-45001:6.1.3",
    "documentedInformationKey": "legal-other-requirements",
    "text": "Is Legal requirements and other requirements maintained as documented information?",
    "guidance": "Documented information on legal requirements and other requirements, and how they apply to the organization.",
    "sortOrder": 46
  },
  {
    "clauseRef": "iso-45001:6.2",
    "documentedInformationKey": "ohs-objectives",
    "text": "Is OH&S objectives and plans maintained as documented information?",
    "guidance": "OH&S objectives and plans to achieve them.",
    "sortOrder": 47
  },
  {
    "clauseRef": "iso-45001:7.2",
    "documentedInformationKey": "competence",
    "text": "Is Competence records retained as documented information?",
    "guidance": "Evidence of competence of workers.",
    "sortOrder": 48
  },
  {
    "clauseRef": "iso-45001:7.4",
    "documentedInformationKey": "communications",
    "text": "Is Communication records retained as documented information?",
    "guidance": "Evidence of OH&S communications.",
    "sortOrder": 49
  },
  {
    "clauseRef": "iso-45001:8.1.1",
    "documentedInformationKey": "operational-planning-control",
    "text": "Is Operational planning and control processes maintained as documented information?",
    "guidance": "Documented information to the extent necessary to have confidence that operational processes are carried out as planned.",
    "sortOrder": 50
  },
  {
    "clauseRef": "iso-45001:8.2",
    "documentedInformationKey": "emergency-preparedness",
    "text": "Is Emergency preparedness and response maintained as documented information?",
    "guidance": "Processes needed to prepare for and respond to potential emergency situations.",
    "sortOrder": 51
  },
  {
    "clauseRef": "iso-45001:9.1.1",
    "documentedInformationKey": "monitoring-results",
    "text": "Is Monitoring, measurement, analysis and performance evaluation retained as documented information?",
    "guidance": "Evidence of monitoring, measurement, analysis and performance evaluation, including calibration or verification of equipment.",
    "sortOrder": 52
  },
  {
    "clauseRef": "iso-45001:9.1.2",
    "documentedInformationKey": "compliance-evaluation",
    "text": "Is Compliance evaluation results retained as documented information?",
    "guidance": "Results of the evaluation of compliance with legal requirements and other requirements.",
    "sortOrder": 53
  },
  {
    "clauseRef": "iso-45001:9.2",
    "documentedInformationKey": "internal-audit",
    "text": "Is Internal audit programme and results retained as documented information?",
    "guidance": "Evidence of the implementation of the audit programme and the audit results.",
    "sortOrder": 54
  },
  {
    "clauseRef": "iso-45001:9.3",
    "documentedInformationKey": "management-review",
    "text": "Is Management review results retained as documented information?",
    "guidance": "Evidence of the results of management reviews.",
    "sortOrder": 55
  },
  {
    "clauseRef": "iso-45001:10.2",
    "documentedInformationKey": "incidents-nonconformities",
    "text": "Is Incidents, nonconformities and corrective actions retained as documented information?",
    "guidance": "The nature of incidents or nonconformities, actions taken, and the results and effectiveness of corrective action.",
    "sortOrder": 56
  },
  {
    "clauseRef": "iso-45001:10.3",
    "documentedInformationKey": "continual-improvement",
    "text": "Is Continual improvement evidence retained as documented information?",
    "guidance": "Evidence of continual improvement of the OH&S management system.",
    "sortOrder": 57
  }
];
