# Reviewing agent instructions: evaluation

Of CodeRabbit's 43 comments on the last 60 PRs of this repo, 27 were on agent instructions, 13 of them major. `review.md` gave a PR with only such files one subagent. Two questions: do three find more, and does a checklist per kind of file help?

Fresh Sonnet subagents reviewed PRs #183, #192 and #196 as they were before CodeRabbit's first review. CodeRabbit had 9 findings in those first reviews. #183 also changes a script, so it gets three subagents under the old rule too.

| Setup | CodeRabbit's findings |
|---|---|
| The old rule: three on #183, one on #192 and #196 | 7 of 9 |
| Three on each | 7 of 9 |
| Three on each, with a checklist per kind of file | 7 of 9 |

- **Checklist: dropped.** It told the subagents to walk every path, look for clashing rules and waits without an end. They did that without it.
- **Three subagents: kept.** On #192 they also found that a time-out after a red check ends an item as `done`, so dependents stack on a broken branch. In both setups with three, two of them found it. The single one did not. It is not in CodeRabbit's list. `2027-01-02-red-check-parks.md` covers the fix.
- All setups missed the same two minor findings: a null time stamp in a script, and an unclear default for a time limit.

Caveats: one run each, a small yardstick, and matches judged by one session. The other findings were not checked. Each subagent cost 90,000 to 137,000 tokens.
