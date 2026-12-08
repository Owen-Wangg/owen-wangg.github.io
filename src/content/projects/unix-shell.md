---
title: "crash: Unix Shell"
role: Implementation in C
outcome: A Unix shell with job control that tracks up to 32 concurrent foreground and background jobs.
metrics: ["32 concurrent jobs"]
tech: [C, Processes, Signals]
githubUrl: https://github.com/owen-wangg/crash-shell
date: 2025-03-01
demo: shell
---

A job-control shell built in 5 stages. It launches programs with fork and execvp in the foreground or background, gives each job its own process group, and blocks signals with sigprocmask around job-table updates so the main loop and the SIGCHLD handler can't race. Ctrl+C, Ctrl+Z and Ctrl+\ are forwarded to the foreground job, `fg` and `bg` resume stopped jobs with SIGCONT, and `jobs` and `nuke` list and kill them.
