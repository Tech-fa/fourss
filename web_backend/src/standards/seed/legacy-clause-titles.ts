/**
 * Paraphrased clause and Annex A control titles for legacy migration (D8, CON-05).
 * When a number is missing here, the data builder uses the first required document title.
 */
export const LEGACY_CLAUSE_TITLES: Record<string, string> = {
  "4": "Context of the organization",
  "4.1": "Understanding the organization and its context",
  "4.2": "Understanding the needs and expectations of interested parties",
  "4.3": "Determining the scope of the management system",
  "4.4": "Management system and its processes",
  "4.4.2": "Documented information for processes",
  "5": "Leadership",
  "5.1": "Leadership and commitment",
  "5.2": "Policy",
  "5.3": "Organizational roles, responsibilities and authorities",
  "6": "Planning",
  "6.1": "Actions to address risks and opportunities",
  "6.2": "Objectives and planning to achieve them",
  "6.2.1": "Objectives",
  "6.3": "Planning of changes",
  "7": "Support",
  "7.1": "Resources",
  "7.1.5": "Monitoring and measuring resources",
  "7.2": "Competence",
  "7.4": "Communication",
  "7.5": "Documented information",
  "8": "Operation",
  "8.1": "Operational planning and control",
  "8.2": "Requirements for products and services",
  "8.4": "Control of externally provided processes, products and services",
  "8.4.1": "External providers",
  "8.6": "Release of products and services",
  "8.7": "Control of nonconforming outputs",
  "9": "Performance evaluation",
  "9.1": "Monitoring, measurement, analysis and evaluation",
  "9.2": "Internal audit",
  "9.3": "Management review",
  "10": "Improvement",
  "10.2": "Nonconformity and corrective action",
  "A.5.1": "Policies for information security",
  "A.5.2": "Information security roles and responsibilities",
  "A.5.9": "Inventory of information and other associated assets",
  "A.5.10": "Acceptable use of information and other associated assets",
  "A.5.11": "Return of assets",
  "A.5.12": "Classification of information",
  "A.5.15": "Access control",
  "A.5.16": "Identity management",
  "A.5.17": "Authentication information",
  "A.5.18": "Access rights",
  "A.5.23": "Information security for use of cloud services",
  "A.5.24": "Information security incident management planning",
  "A.5.25": "Assessment of information security events",
  "A.5.26": "Response to information security incidents",
  "A.5.27": "Learning from information security incidents",
  "A.5.28": "Collection of evidence",
  "A.5.29": "Information security during disruption",
  "A.5.30": "ICT readiness for business continuity",
  "A.5.31": "Legal, statutory, regulatory and contractual requirements",
  "A.5.32": "Intellectual property rights",
  "A.5.33": "Protection of records",
  "A.5.34": "Privacy and protection of PII",
  "A.5.36": "Compliance with policies and rules for information security",
  "A.5.37": "Independent review of information security",
  "A.6.3": "Information security awareness, education and training",
  "A.6.6": "Confidentiality or non-disclosure agreements",
  "A.7.1": "Physical security perimeters",
  "A.7.2": "Physical entry",
  "A.7.9": "Security of assets off-premises",
  "A.8.8": "Management of technical vulnerabilities",
  "A.8.9": "Configuration management",
  "A.8.10": "Information deletion",
  "A.8.11": "Data masking",
  "A.8.12": "Data leakage prevention",
  "A.8.13": "Information backup",
  "A.8.14": "Redundancy of information processing facilities",
  "A.8.15": "Logging",
  "A.8.16": "Monitoring activities",
  "A.8.17": "Clock synchronization",
  "A.8.18": "Use of privileged utility programs",
  "A.8.19": "Installation of software on operational systems",
  "A.8.20": "Networks security",
  "A.8.21": "Security of network services",
  "A.8.22": "Segregation of networks",
  "A.8.23": "Web filtering",
  "A.8.24": "Use of cryptography",
  "A.8.25": "Secure development life cycle",
  "A.8.26": "Application security requirements",
  "A.8.27": "Secure system architecture and engineering principles",
  "A.8.28": "Secure coding",
  "A.8.29": "Security testing in development and acceptance",
  "A.8.30": "Outsourced development",
  "A.8.31": "Separation of development, test and production environments",
  "A.8.32": "Change management",
  "A.8.33": "Test information",
  "A.8.34": "Protection of information systems during audit testing",
};

export function legacyClauseTitle(
  clauseNumber: string,
  fallbackTitle: string,
): string {
  const trimmed = clauseNumber.trim();
  return LEGACY_CLAUSE_TITLES[trimmed]?.trim() || fallbackTitle.trim();
}

export function inferParentClauseNumber(
  clauseNumber: string,
  referenced: Set<string>,
): string | null {
  const parts = clauseNumber.split(".");
  while (parts.length > 1) {
    parts.pop();
    const candidate = parts.join(".");
    if (referenced.has(candidate)) return candidate;
  }
  if (/^A\.\d+\.\d+$/i.test(clauseNumber)) {
    const annex = clauseNumber.match(/^(A\.\d+)\./i)?.[1];
    if (annex && referenced.has(annex)) return annex;
  }
  return null;
}