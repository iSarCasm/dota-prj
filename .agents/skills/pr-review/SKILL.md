---
name: pr-review
description: Review pull request diffs for code quality, readability, and Go performance.
---

Review the diff against its base. Flag regressions, unclear control flow, duplication, and unnecessary complexity. In Go hot paths, check for repeated work, allocations, copies, and lock contention. Suggest a benchmark when impact is uncertain.

Report actionable findings by severity. Cite the file and line, explain the impact, and suggest a concise fix. Skip style preferences.
