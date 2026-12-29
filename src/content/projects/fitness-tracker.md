---
title: Fitness Tracker
role: Built and deployed end to end
outcome: A full-stack lifting log used by 20+ people, with per-user data isolation enforced in the database rather than the client.
metrics: ["20+ users", "400+ tests", "Typed, linted, tested in CI"]
tech: [TypeScript, React, Vite, Supabase, PostgreSQL, Vitest, GitHub Actions]
skills: [React Testing Library, OAuth 2.0, Vercel]
liveUrl: https://owen-fitness.vercel.app
githubUrl: https://github.com/owen-wangg/FitnessTracker
featured: false
date: 2025-06-01
ongoing: true
diagram: fitness
---

## What it does

Set-by-set workout logging with authentication, personal records, weekly streak goals, calendar history, lb/kg units, and trend charts for estimated one-rep max, volume and body weight.

## Engineering decisions

- **Isolation in Postgres, not the UI.** Row-level security on every user table makes sure each user can only ever read and write their own rows.
- **Atomic saves.** Saving an exercise writes the exercise and all of its sets. I moved adding and editing into Postgres functions, so a failure part-way through can't leave an exercise half-saved.
- **Migration.** I moved the app from Create React App to Vite and Vitest, then from JavaScript to TypeScript.

## Testing and delivery

400+ unit and component tests (Vitest, React Testing Library) run alongside type checking and linting in GitHub Actions. Vercel deploys automatically from main.
