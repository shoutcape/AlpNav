---
name: no-comments
description: Review changed comments before handoff, or audit comments in files named by the user.
---

# No comments

Read the diff and surrounding code, including new files. When reviewing a branch, include committed changes since its merge base with main. Keep cleanup within the requested scope.

Remove narration, section banners, and commented-out code. Where prose carries a rule, express it in a name, type, or control-flow decision and verify that behaviour is preserved. Trace warnings through callers or history before deleting them.

Preserve legal notices, public contracts, and concise explanations of external constraints such as provider coordinate conventions. Check what each tool directive does before editing it. Leave a constraint in place if expressing it in code would require a separate behaviour change.

Oxlint counts ordinary JS and TS comments per file. After a deletion, run `pnpm comments:baseline` to prune unused allowances in `scripts/lint/comment-baseline.json`. If an essential comment needs a new allowance, update that file’s count by hand and explain the exception at handoff.
