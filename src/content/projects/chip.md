---
title: "CHIP: Customer Handling and Interaction Practice"
role: Co-developer at the UBC Cloud Innovation Centre, with Iden Huang
outcome: A generative AI training platform where front-line advisors practise text and voice conversations about gambling with AI-played personas, then get a Motivational Interviewing debrief scored by an LLM judge against an admin-defined rubric.
metrics: ["180+ commits", "570+ new tests", "20 database migrations"]
tech: [React, TypeScript, Python, PostgreSQL, Bedrock, Nova Sonic, CDK]
skills: [Lambda, API Gateway, Cognito, IAM, WAF, SQS, Bedrock Guardrails, Node.js, Vite, Vitest, Playwright, pytest]
date: 2026-12-10
ongoing: true
---

## What it is

CHIP (Customer Handling and Interaction Practice) is a practice platform for people whose work includes conversations about gambling, such as front-line advisors. Trainees talk by text or voice with AI personas who play people whose gambling no longer feels like fun, or their family members. After each session they get a debrief based on Motivational Interviewing (MI). Supervisors guide their teams and review flagged sessions, and admins manage personas, scenarios, the rubric and platform settings.

I co-developed it with Iden Huang at the UBC Cloud Innovation Centre, powered by AWS. Iden wrote the spec and the first version of each part; I extended and hardened it. The repository is private, so there is no code link.

## How it works

- **Text sessions.** Each turn passes an input guardrail and a Claude Haiku classifier that labels the trainee's message with an MI skill. Then a Claude Sonnet persona streams its reply through an output guardrail. Replies are released sentence by sentence, and a leak check blocks any sentence that repeats the persona's hidden instructions.
- **Voice sessions.** A Node.js relay on Fargate bridges the browser's audio to Amazon Nova 2 Sonic. Reply audio is held until its text passes the guardrail. The model stream renews before Sonic's session limit, so long conversations keep going.
- **The LLM judge.** After a session, a worker on SQS matches the transcript against expected statements using Titan embeddings. Claude then scores each rubric category from 0 to 5 through a forced-schema tool call. The model cites turn numbers only, and code copies the quotes from the stored transcript, so the debrief can't invent what the trainee said. Code, not the model, computes the overall score.
- **Privacy by design.** Supervisors see scores and feedback, but full transcripts only for flagged sessions, and every view is audited. PostgreSQL row-level security enforces this, guardrails mask personal information before storage, and transcripts are deleted after 90 days by default. All data is stored in Canada.
- **Infrastructure.** 12 AWS CDK stacks: Amplify hosting, KMS and CloudTrail, a VPC, RDS PostgreSQL behind RDS Proxy, Cognito, API Gateway with WAF, and a CodePipeline with security gates, red-team and end-to-end tests in dev, and a manual approval before production.

## What I built

- **Assessment.** Scenario protocols and escalations that fire mid-conversation in both text and voice sessions, required and never-do rubric rules, and personas that can walk away and end the session. I extended the LLM judge to check each protocol step and flag broken rules for supervisor review, and added custom score categories.
- **One chat for text and voice.** I unified text and voice sessions into a single conversation.
- **Supervisor and admin tools.** Scenario assignment to users and groups, supervisor comments on debriefs, a baseline task list that unlocks the persona library, an admin preview of other roles, configurable terminology and a restyled interface.
- **Security hardening.** Narrowed IAM roles, a route-scoped authorizer policy, rate limits and input checks on the voice relay, caps on the paths that spend money on Bedrock, tighter row-level security policies, a stronger system-prompt leak check, and neutralized formula injection in CSV exports.
- **Infrastructure and CI.** Model and guardrail settings defined in CDK config, the website pipeline moved into the CI/CD stack, GitHub Actions pinned to commit SHAs, and database indexes.

## Testing and docs

I wrote 20 of the 31 PostgreSQL migrations and added about 300 pytest tests and 270 Vitest and Jest tests. I also fixed the OpenAPI spec so it passes Spectral validation.
