---
title: Nightshift
role: Solo build, created and maintained by me
outcome: A command-line tool that hands a coding task to Claude Code or Kiro on a private cloud machine in your AWS account and gives you back a pushed branch, so the work keeps going after you close your laptop.
metrics: ["3,100+ tests", "16,000+ lines of Python", "6 security scanners in CI"]
tech: [Python, Bedrock AgentCore, CloudFormation, IAM, S3, Claude Code, Kiro]
skills: [Bedrock, Docker, GitHub Actions]
githubUrl: https://github.com/owen-wangg/Nightshift
featured: true
date: 2026-12-01
ongoing: true
cover: ../../assets/projects/nightshift.png
coverAlt: "Nightshift's ns office page with generated demo data: each agent job is a pixel-art character in an office, with running jobs at desks, jobs stopped by the guard in a guard room, failed jobs at a help desk and a latest-tests board showing 323 passing."
---

## The problem

Coding agents tie up your laptop while they work, and they run with whatever access you have. Close the lid and the job stops; give the agent your credentials and it can push anywhere you can.

## What I built

`ns` is an installable Python CLI. Each developer gets their own microVM on Amazon Bedrock AgentCore, with their own IAM role, storage and keys, so nothing is shared between developers. You run `ns run "..."`, close the lid, and come back to a pushed `agent/*` branch and a link for opening the pull request.

- **Two engines.** Claude Code on Amazon Bedrock is the default and uses the runtime's IAM role, so it needs no extra key. Kiro is an optional second engine. GitHub tokens and the Kiro key stay in AgentCore Token Vault, fetched on demand rather than stored on disk.
- **Guard rails.** A fail-closed guard hook blocks pushes to `main`, force pushes and edits to protected files, and any hook error counts as a block. Each Claude job has a spend limit (`--max-usd`).
- **Many agents at once.** `ns fan` and warm session pools run jobs in parallel, `ns flow` runs a plan, work, test and review pipeline, and `ns merge` combines many agents' branches into one tested branch with `git merge-tree`, with no AI involved.
- **Slow work off the laptop.** `ns exec` runs builds and test suites on the same machine, and `ns shard` splits a slow pytest run across several microVMs.
- **`ns office`.** A local pixel-art office where each job is a character at work, so you can see at a glance what is running, blocked or failed.

## Testing

About 3,100 pytest test functions in 230+ files, with an 85% coverage floor, plus a separate case suite for the guard hook. CI runs ruff, Bandit, Semgrep, Checkov, cfn-lint, pip-audit, gitleaks and a Trivy image scan. Docs tests fail when the README's links, commands or directory tree drift from the code.

## Limits

The guard is a safety net, not a sandbox: the hard controls are file permissions and server-side branch protection. Budgets only send email, so there is no hard monthly cap, and cost per job and speed-ups have not been measured.
