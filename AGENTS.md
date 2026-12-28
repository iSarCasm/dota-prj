Make replies as short as possible.

Always default to the Codex GitHub plugin with its configured access token for GitHub operations. Never store the token in repository files.

Prefix every GitHub comment, review, and reply with your agent name in brackets. Use [Codex Reviewer] when reviewing and [Codex Agent] when implementing or responding to feedback. Leave human comments unprefixed.

When addressing PR feedback, reply in each original GitHub review thread with what changed or why no change was made. Cite the fix commit and verification when available. Resolve the thread once the fix is verified on the PR. Leave outstanding issues open.

Commit each change immediately. Split unrelated changes into separate, focused commits. Only commit your own changes unless instructed otherwise.

Every pull request you open must describe why the change is needed, what changed, how it was verified, and any risks or follow-up work.
