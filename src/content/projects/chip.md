---
title: "CHIP: Conversation Practice Platform"
role: Co-developer at the UBC Cloud Innovation Centre, with one other developer
outcome: A generative AI training platform where front-line advisors practise text and voice conversations about gambling with AI-played personas, then get a debrief scored against an admin-defined rubric.
metrics: ["180+ commits", "600+ new tests", "20+ database migrations"]
tech: [React, TypeScript, Python, PostgreSQL, Bedrock, Nova Sonic, CDK]
skills: [Lambda, API Gateway, Cognito, IAM, WAF, SQS, Bedrock Guardrails, Node.js, Vite, Vitest, Playwright, pytest]
date: 2026-12-10
ongoing: true
---

## What it is

CHIP (Customer Handling and Interaction Practice) is a practice platform for people whose work includes conversations about gambling, such as front-line advisors. Trainees talk by text or voice with AI personas who play people whose gambling no longer feels like fun, and their family members. After each session, an LLM judge writes a debrief based on Motivational Interviewing. Supervisors guide their teams and review flagged sessions, and admins manage personas, scenarios and the rubric.

I co-developed it with one other developer during my internship at the UBC Cloud Innovation Centre. The repository is private, so there is no code link.

## Stack

A React and TypeScript frontend, Python Lambda functions, PostgreSQL on RDS behind RDS Proxy, Lambda response streaming for text replies, and a Node.js voice relay on Fargate that bridges to Amazon Nova Sonic. Amazon Bedrock Guardrails screen model traffic, and AWS CDK defines all of the infrastructure.

## What I built

- **Protocols and escalations.** Scenario protocols and escalations that fire mid-conversation in both text and voice sessions, and personas that can walk away and end the session.
- **Rubric rules in the debrief.** Required and never-do rules in the rubric. I extended the LLM judge to check each protocol step and flag broken rules for supervisor review.
- **Supervisor and admin features.** Scenario assignment to users and groups, supervisor comments on debriefs, a baseline task list that unlocks the persona library, an admin preview of other roles, custom score categories and configurable terminology.

## Security hardening

I narrowed IAM roles, rate-limited and input-checked the voice relay, capped the paths that spend money on Bedrock, tightened PostgreSQL row-level security policies, hardened the prompts and the check for system-prompt leaks, and neutralized formula injection in CSV exports.

## Testing and docs

I wrote 20+ PostgreSQL migrations and 600+ new tests across pytest, Vitest, Jest and Playwright, including axe accessibility checks, and documented the API in an OpenAPI spec validated with Spectral.
