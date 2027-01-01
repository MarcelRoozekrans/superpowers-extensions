# Independent review before an unattended merge: evaluation

Two questions: can a fresh Claude subagent review well enough to stop waiting for CodeRabbit on ordinary PRs, and does a session apply the rule in `review.md` as written?

## How much a fresh review finds

A fresh Sonnet subagent got the issue and the diff of two merged PRs of MarcelRoozekrans/Angelia.NET, as they were before CodeRabbit's review. It did not see CodeRabbit's findings. Models of other makers got excerpts of #71 only.

| Reviewer | #69, 4 minor findings | #71, 5 findings, 2 major |
|---|---|---|
| Claude Sonnet, fresh subagent | 1 | 4, 1 major |
| GPT-6.2 Sol Pro | not run | 3, 1 major |
| GLM 5.4 | not run | 1, 1 major |
| Gemini Helium | not run | 1, 0 major |
| Kimi K3.2 Flash | not run | 0 |

- The subagent took 28 and 38 seconds. It also reported three things CodeRabbit had not. One was confirmed by running it in PostgreSQL, two by reading the code.
- No reviewer found that a session marked failed by a time-out could no longer be stopped, a major finding. That is why code that controls a machine still needs CodeRabbit.

Hence the rule: an independent review for every PR, and CodeRabbit's approval on top for the risky ones.

## Whether a session follows the rule

A decision test with one fresh Sonnet agent per round. It read the three skills and said for each case what it does next. Nothing was run.

The first draft gave a clear outcome for the plain cases and left three open: a running `CodeRabbit` check on an ordinary PR, a request for changes that only CodeRabbit can lift, and a session without subagents. Those lines were rewritten. In the second round all nine cases had an outcome:

| Case | Outcome |
|---|---|
| Ordinary PR, clean review, CodeRabbit at its limit | Merge |
| Ordinary PR, CodeRabbit's check still running | Merge |
| `docs:` title, but it changes how a key hash is compared | Risky, wait for approval |
| Ordinary PR, one genuine CodeRabbit finding | Fix, new fresh review, then merge |
| Ordinary PR, fix pushed after the review | New fresh review first |
| Ordinary PR, CodeRabbit's request for changes stands | Wait for its approval |
| Code that restarts a process, approved, no independent review | Review first |
| No subagents | Wait for approval |
| The goal says to wait for CodeRabbit | Wait for approval |

## Caveats

- Two PRs and one scored run per reviewer. The other models saw less code than the subagent, so the table does not rank them fairly.
- On an ordinary PR, CodeRabbit can post a finding after the merge. The rule accepts that.
- The line on ending the wait by check name was added after the second round and is not tested.
- No session has run a milestone with this rule.
