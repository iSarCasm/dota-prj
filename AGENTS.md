Make replies as short as possible.

Always default to the Codex GitHub plugin with its configured access token for GitHub operations. Never store the token in repository files.

Prefix every GitHub comment, review, and reply with your agent name in brackets. Use [Codex Reviewer] when reviewing and [Codex Agent] when implementing or responding to feedback. Leave human comments unprefixed.

When addressing PR feedback, reply in each original GitHub review thread with what changed or why no change was made. Cite the fix commit and verification when available. Resolve the thread once the fix is verified on the PR. Leave outstanding issues open.

Commit each change immediately. Split unrelated changes into separate, focused commits. Only commit your own changes unless instructed otherwise.

Every pull request you open must describe why the change is needed, what changed, how it was verified, and any risks or follow-up work.

Before opening any PR or MR, verify the latest main and candidate commits. Run all local CI with `make ci-full`, including integration tests. Build fresh parser binaries for both revisions and run each binary's `--benchmark` on the same machine with the same replay, hero and round count (see `parser/BENCHMARK.md`). The optional `--baseline` alone only measures one hero on main. Include both revisions, commands, inputs, CI results, and a table of median wall time, CPU time and peak RSS with deltas for one and ten heroes in the description. Refresh results after changes.

After code review, the reviewer independently repeats full CI and benchmarks on the published head against main. Follow the pr-review skill for the PASS criteria and linked walkthrough. Address findings and request another review until the current head passes.
