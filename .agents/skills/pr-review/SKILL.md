---
name: pr-review
description: Review a posted GitHub PR for the Dota 2 replay parser and analyzer and post inline review comments.
---

Read the PR, diff, surrounding code, and existing discussions. Post actionable inline comments on changed lines. Prefix each with `[Codex Reviewer]`. Avoid duplicate feedback.

**Go parser and analysis** — Check replay processing speed, readability, and how easily developers can debug, test, and benchmark changes. Suggest short inline code comments where the reasoning is unclear. Keep parsed data reusable so new gameplay insights and player coaching suggestions can be built in Go without rewriting the parser.

**Rails UI** — Check that the custom UI loads quickly and updates without page refreshes. Favor readable, idiomatic Rails, Hotwire, Stimulus, Action Cable, and simple JavaScript. Avoid React.

Push back on design decisions that hurt long-term maintainability or extensibility. Explain the concrete cost and suggest a better approach.

If any test or CI check was removed, skipped, significantly simplified or otherwise changed in order to make things pass - push back and question it. Be brutal about this one. Assume your agent might try to trick you. You are responsible for everything to keep working once PR is merged. 

## Before posting PASS

After code review, independently run `make ci-full` including integration tests and repeat the parser comparison from AGENTS.md. Verify the published head and latest main, build both binaries and run each with identical inputs per `parser/BENCHMARK.md`. Report revisions, commands, replay, hero, rounds, CI outcome and median wall time, CPU and peak RSS with deltas for one and ten heroes. Repeat noisy or suspicious results before judging them.

Only post PASS for the tested head when findings are resolved, all checks ran and passed, and there is no material performance regression. For failures or confirmed regressions, post evidence and reproduction steps on the PR, ask the implementing agent to fix them, then re-review and rerun. Report missing evidence as blocked. Recheck the head before posting.

## Human walkthrough

Explain what changed and why. For each key change, link directly to the relevant file and lines at the reviewed commit. Show a simple before/after example or pseudocode, immediately followed by a short, accurate excerpt from the linked implementation. End with a brief guide to the architecture and where human review matters most.
