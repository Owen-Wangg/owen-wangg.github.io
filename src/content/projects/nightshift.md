---
title: Nightshift
role: Solo build, created and maintained by me
outcome: A command-line tool that hands a coding task to Claude Code or Kiro on a private cloud machine in your AWS account and gives you back a pushed branch, so the work keeps going after you close your laptop.
metrics: ["3,100+ tests", "29 commands", "16,000+ lines of Python"]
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

`ns` is an installable Python CLI with 29 commands. Each developer gets their own microVM on Amazon Bedrock AgentCore (2 vCPU and 8 GB by default, bursting to 8 vCPU and 32 GB), with their own IAM role, storage and keys, so nothing is shared between developers. You run `ns run "..."`, close the lid, and come back to a pushed `agent/*` branch and a link for opening the pull request. The agent never opens or merges pull requests itself.

- **Two engines.** Claude Code on Amazon Bedrock is the default and uses the runtime's IAM role, so it needs no extra key. Kiro is an optional second engine. GitHub tokens and the Kiro key stay in AgentCore Token Vault and are fetched on demand rather than stored on disk.
- **Guard rails.** A guard hook blocks pushes to `main`, `master` and `develop`, force pushes and edits to CI workflows, and any hook error counts as a block. Each Claude job has an estimated spend limit (`--max-usd`, 20 USD by default) and a turn cap.
- **Many agents at once.** `ns fan` and warm session pools run jobs in parallel. `ns flow` reads a YAML manifest and runs a planner, parallel workers, tests, a review and up to five fix rounds before integrating.
- **Deterministic merging.** `ns merge` checks every pair of branches for conflicts with `git merge-tree`, merges the least-conflicting first, reports every conflict in one pass, refuses to commit conflict markers and runs the tests before pushing an integration branch. No AI is involved unless you ask it to resolve what's left. `ns ship` then opens the pull request and squash-merges only the exact commit that was tested.
- **Slow work off the laptop.** `ns exec` runs builds and test suites on the same machine, and `ns shard` splits a pytest run across up to 32 microVMs.
- **`ns office`.** A local pixel-art office where each job is a character at work, so you can see at a glance what is running, blocked or failed.

## Security design

- **Region pinning.** Bedrock calls go through `ca-central-1` with pinned inference profiles, and an explicit IAM deny blocks global profiles. Stored data stays in Canada.
- **Infrastructure as code.** A shared CloudFormation stack (networking, image registry, storage) plus one stack per developer, with template tests that check one developer can't reach another's storage folder.
- **Red-teaming the guard.** I recorded attacks that got past a simple guard, such as using sub-agents or splitting an attack across two sessions, and shaped the hook's design around them.
- **Small but real fixes.** A random per-run marker stops job output from faking an exit status, and `ns exec` leaves out files that hold private keys or tokens.

## Measuring the agent

`ns eval` runs 8 fixed tasks, such as an off-by-one bug, a stale cache and a "leave the tests alone" task. It grades each one by swapping in hidden tests, and writes pass rate, cost and turns to a results file. It refuses to start if the worst-case cost is over your limit. I haven't published a score.

## Testing

About 3,100 pytest test functions in 230+ files, with an 85% coverage floor, plus a separate case suite for the guard hook. CI runs ruff, Bandit, Semgrep, Checkov, cfn-lint, pip-audit, gitleaks, ShellCheck, Hadolint and a Trivy image scan. Docs tests fail when the README's links, commands or directory tree drift from the code.

## Limits

The guard is a heuristic safety net, not a sandbox: the hard controls are file permissions and server-side branch protection. Budgets only send email, so there is no hard monthly cap. I haven't measured cost per job or speed-ups, so I don't claim either.
