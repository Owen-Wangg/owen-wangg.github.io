---
title: AgentVault
role: Solo build for the Kiroween hackathon
outcome: A security proxy that checks every AI-agent payment and high-risk tool call against policy before it runs, with a public sandbox that makes a real testnet payment.
metrics: ["1,600+ tests", "3 security reviews", "Live x402 testnet demo"]
tech: [TypeScript, Next.js, Node.js, PostgreSQL, Drizzle, MCP, Gemini, Kiro, LLM security, Vitest, Playwright, fast-check]
skills: [React, React Testing Library, Vercel]
liveUrl: https://owen-agentvault.vercel.app
githubUrl: https://github.com/owen-wangg/AgentVault
videoUrl: https://youtu.be/j7hprB2rXec
featured: true
date: 2026-11-01
ongoing: true
cover: ../../assets/projects/agentvault.png
coverAlt: "AgentVault's approvals inbox in the public sandbox after a payee-hijack attack: a $900 payout and a request to change the supplier's payout account to an attacker's account are both held, because the agent read untrusted content from a poisoned invoice."
flow: agentvault
demo: agentvault
---

## The problem

AI agents are starting to spend money: they call Stripe, PayPal and x402 on a user's behalf. An agent that reads one malicious web page can be talked into paying someone else, or into paying the right person a hundred times.

## What I built

AgentVault sits between the agent and its payment tools and is served over MCP. Every payment and high-risk tool call is checked against spend limits, taint rules and the agent's declared task scope before it is allowed through.

- **Prompt-injection and payee-hijack defence.** Once an agent has read untrusted web content, its payments need human approval.
- **Runaway-loop protection.** Velocity limits and agent freezes stop an agent that keeps retrying.
- **Integrity.** Transactional spend reservations prevent double-spending under concurrency, and a tamper-evident audit log records every decision.

## How I worked

I developed it spec-first in Kiro, with custom hooks and a least-privilege security-review agent. It produced 3 security reviews, which I followed with a remediation pass. The project has 1,600+ Vitest unit and integration tests, including property-based tests of the policy and money logic with fast-check, plus Playwright end-to-end tests.

## Try it

The public sandbox runs a demo agent that makes a real x402 testnet payment on Base Sepolia, through the same policy checks as everything else. Rail settings fail closed: a live Stripe key or any network other than the testnet stops the payment.
