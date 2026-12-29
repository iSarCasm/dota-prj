---
name: pr-review
description: Review a posted GitHub PR for the Dota 2 replay parser and analyzer and post inline review comments.
---

Read the PR, diff, surrounding code, and existing discussions. Post actionable inline comments on changed lines. Prefix each with `[Codex Reviewer]`. Avoid duplicate feedback.

**Go parser and analysis** — Check replay processing speed, readability, and how easily developers can debug, test, and benchmark changes. Suggest short inline code comments where the reasoning is unclear. Keep parsed data reusable so new gameplay insights and player coaching suggestions can be built in Go without rewriting the parser.

**Rails UI** — Check that the custom UI loads quickly and updates without page refreshes. Favor readable, idiomatic Rails, Hotwire, Stimulus, Action Cable, and simple JavaScript. Avoid React.

Push back on design decisions that hurt long-term maintainability or extensibility. Explain the concrete cost and suggest a better approach.

## Before posting PASS

After code review, independently run `make ci-full` including integration tests and repeat the parser comparison from AGENTS.md. Verify the published head and latest main, build both binaries and run each with identical inputs per `parser/BENCHMARK.md`. Report revisions, commands, replay, hero, rounds, CI outcome and median wall time, CPU and peak RSS with deltas for one and ten heroes. Repeat noisy or suspicious results before judging them.

Only post PASS for the tested head when findings are resolved, all checks ran and passed, and there is no material performance regression. For failures or confirmed regressions, post evidence and reproduction steps on the PR, ask the implementing agent to fix them, then re-review and rerun. Report missing evidence as blocked. Recheck the head before posting.

## Human walkthrough

Assume the reader knows the intended behavior. Lead with what changed between the base and head, why it matters and the consequence or trade-off. Cover changes to detection methods even when outputs match. Compare the old and new evidence, timing or decision process and say whether results should differ.

Link each key change to the relevant lines at the reviewed commit. Use a short before/after example and a focused code excerpt that shows the difference. If an example reads the same on both revisions, explain the implementation difference it illustrates or drop it.

Skip unchanged rules, general architecture tours, renames and helper extractions unless they carry a specific risk. For example, moving the same Power Treads cast filter into a helper needs no entry. Replacing a scan of recorded casts with event tracking would merit one even if it counted the same casts. Omit the walkthrough if nothing qualifies.
