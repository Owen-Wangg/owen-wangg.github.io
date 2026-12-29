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
 * Sourced from the master resume and checked against the repos. CHIP is named
 * (Owen confirmed) but never its client; the other CIC apps stay unnamed.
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
      'Co-developing CHIP (Customer Handling and Interaction Practice), a generative AI training platform where front-line advisors practise text and voice conversations with AI personas and get a debrief scored by an LLM judge (Amazon Bedrock, Nova Sonic, AWS CDK).',
      'Built escalations that fire mid-conversation in text and voice sessions, required and never-do rubric rules checked by the LLM judge, and scenario assignment; wrote 20 database migrations and 570+ tests.',
      'Security-reviewed and hardened 3 generative AI apps built with AWS Solutions Architects (490+ commits). One is now being piloted in first-year Science programs.',
      'Blocked prompt-injection attacks on RAG chat and LLM-graded assessments by treating retrieved content and user input as untrusted data.',
      'Enforced role-based access and per-user rate limits across REST and WebSocket APIs, closed a path that let Bedrock calls bypass consent and daily quotas, and made LLM quota charging atomic.',
      'Hardened AWS CDK infrastructure: least-privilege IAM, WAF rate limiting, SQS dead-letter queues, DynamoDB point-in-time recovery and daily AWS Backup.',
      'Demoed the apps to higher-education leaders at HESA’s AI-cademy 2026.',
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
      'Co-authored ForeACT, published at ACM/IEEE MODELS 2026 (Tools & Demos): added dynamic variance and volatility thresholds to its decision matrix and linked the matrix to decision policies.',
      'Built ARIMA and Prophet forecasting models for aviation activity and revenue, used by the Finance team for fiscal-year budgeting.',
      'Built the variance and volatility module of the team’s forecast-analysis dashboard (React, TypeScript, Flask), combining historical, economic and scenario volatility into a weighted decision matrix.',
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
  { group: 'Languages', items: 'Python, TypeScript, JavaScript, Java, SQL, C/C++, Swift, SystemVerilog' },
  { group: 'AWS', items: 'CDK, CloudFormation, Lambda, API Gateway, AppSync, Cognito, IAM, Bedrock, Bedrock AgentCore, DynamoDB, RDS, S3, SQS, EventBridge, WAF' },
  { group: 'Generative AI', items: 'RAG, MCP, Claude Code, Kiro, Gemini, Nova Sonic, Bedrock Knowledge Bases and Guardrails, LLM security' },
  { group: 'Backend & DevOps', items: 'Node.js, Flask, PostgreSQL, SQLite, Supabase, Drizzle, OAuth 2.0, Docker, GitHub Actions, Vercel' },
  { group: 'Frontend & testing', items: 'React, Next.js, Vite, Astro, Vitest, React Testing Library, Playwright, fast-check, pytest' },
  { group: 'Data & ML', items: 'Databricks, MLflow, scikit-learn, statsmodels, Prophet, ONNX Runtime, YOLO, ROS 2' },
  { group: 'Audio', items: 'JUCE 9, Tracktion Engine, CMake' },
  { group: 'Hardware', items: 'FPGA, Quartus Prime, ModelSim' },
];
