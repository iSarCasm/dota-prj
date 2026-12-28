---
name: pr-review
description: Review a posted GitHub PR for the Dota 2 replay parser and analyzer and post inline review comments.
---

Read the PR, diff, surrounding code, and existing discussions. Post actionable inline comments on changed lines. Prefix each with `[Codex Reviewer]`. Avoid duplicate feedback.

**Go parser and analysis** — Check replay processing speed, readability, and how easily developers can debug, test, and benchmark changes. Suggest short inline code comments where the reasoning is unclear. Keep parsed data reusable so new gameplay insights and player coaching suggestions can be built in Go without rewriting the parser.

**Rails UI** — Check that the custom UI loads quickly and updates without page refreshes. Favor readable, idiomatic Rails, Hotwire, Stimulus, Action Cable, and simple JavaScript. Avoid React.

Push back on design decisions that hurt long-term maintainability or extensibility. Explain the concrete cost and suggest a better approach.


If everything looks good post a review explaining your understanding of the changes and why you believe it looks good. Also give a final short summary for a human reviewer explaing things that changed and places where to look. Human should understand how architecture changed and where to look for those changes.