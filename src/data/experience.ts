export interface Role {
  title: string;
  org: string;
  orgNote?: string;
  location: string;
  start: string;
  end: string;
  points: string[];
  /** Third-party coverage of this role, shown under the dates. */
  press?: { label: string; href: string }[];
}

/**
 * Sourced from the master resume. CIC work stays summarized (no project
 * names or links) until Owen confirms otherwise.
 */
export const experience: Role[] = [
  {
    title: 'Software Developer Intern',
    org: 'UBC Cloud Innovation Centre',
    orgNote: 'in collaboration with AWS',
    location: 'Vancouver, BC',
    start: 'Sep 2026',
    end: 'Present',
    points: [
      'Developed 3 generative AI prototypes for university stakeholders (490+ commits) with AWS Solutions Architects. One is now being piloted in first-year Science programs.',
      'Blocked prompt-injection attacks on RAG chat and LLM-graded assessments by treating retrieved content and user input as untrusted data.',
      'Enforced role-based access and per-user rate limits across REST and WebSocket APIs, made daily LLM quota charging atomic, added idempotent EventBridge handlers and made the audit log append-only.',
      'Hardened AWS CDK infrastructure: least-privilege IAM, WAF rate limiting, SQS dead-letter queues, DynamoDB point-in-time recovery and daily AWS Backup.',
      'Demoed the prototypes to higher-education leaders at HESA’s AI-cademy 2026.',
    ],
    press: [
      { label: 'CIC showcase write-up', href: 'https://cic.ubc.ca/2026/11/25/student-voices-real-world-solutions-inside-the-cic-showcase/' },
      { label: 'CIC on LinkedIn', href: 'https://www.linkedin.com/posts/we-are-excited-that-the-ubc-cloud-innovation-ugcPost-7526035213764808704-GySu/' },
    ],
  },
  {
    title: 'Predictive Analytics Intern',
    org: 'Nav Canada',
    location: 'Ottawa, ON',
    start: 'May 2026',
    end: 'Aug 2026',
    points: [
      'Co-authored ForeACT, published at ACM/IEEE MODELS 2026 (Tools & Demos).',
      'Built ARIMA and Prophet forecasting models for aviation activity and revenue, used by the Finance team for fiscal-year budgeting.',
      'Automated SQL data-cleaning pipelines on Azure Databricks and tracked models and experiments in MLflow.',
      'Presented forecasting results to leadership and the Finance team.',
    ],
  },
  {
    title: 'Software Developer Intern',
    org: 'Aether Automation',
    location: 'Vancouver, BC',
    start: 'Jan 2026',
    end: 'Apr 2026',
    points: [
      'Built OAuth 2.0 REST integrations syncing records in real time between Zoho CRM and an ERP platform, with custom field mapping across Zoho instances with different schemas.',
      'Fixed race conditions and added validation and role-based access controls, cutting manual data-entry errors by 90%.',
    ],
  },
  {
    title: 'Undergraduate Teaching Assistant, APSC 160',
    org: 'University of British Columbia',
    location: 'Vancouver, BC',
    start: 'Aug 2025',
    end: 'Dec 2025',
    points: [
      'Led labs for 100+ first-year engineering students learning C and Arduino, with code reviews and debugging help.',
    ],
  },
];

export const publication = {
  title: 'ForeACT: A Model-Driven Workbench for Actionability Assessment of Forecast Changes',
  venue: 'ACM/IEEE MODELS 2026, Tools & Demos',
  authors: 'R. Saini, G. Dewan, S. Sharma, O. Wang, W. Kwan, E. Pelletier',
  url: 'https://doi.org/10.1145/3837062.3838885',
};

export const skills: { group: string; items: string }[] = [
  { group: 'Languages', items: 'Python, TypeScript, JavaScript, Java, SQL, C/C++, SystemVerilog' },
  { group: 'AWS', items: 'CDK, Lambda, API Gateway, AppSync, Cognito, IAM, Bedrock, Bedrock AgentCore, DynamoDB, SQS, EventBridge, WAF' },
  { group: 'Generative AI', items: 'RAG, MCP, Gemini, Kiro, Bedrock Knowledge Bases and Guardrails, LLM security' },
  { group: 'Backend & DevOps', items: 'Node.js, PostgreSQL, Supabase, Drizzle, OAuth 2.0, Docker, GitHub Actions, Vercel' },
  { group: 'Frontend & testing', items: 'React, Next.js, Vite, Vitest, React Testing Library, Playwright, fast-check' },
  { group: 'Data & ML', items: 'Databricks, MLflow, scikit-learn, YOLOv8, ROS 2' },
  { group: 'Hardware', items: 'FPGA, Quartus Prime, ModelSim' },
];
