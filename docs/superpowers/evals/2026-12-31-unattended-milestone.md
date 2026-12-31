# Unattended milestone mode: evaluation

A decision test, not a run. A fresh agent on Sonnet reads the scenario and the text of `unattended` (skill and policy), `ci-watch` and `coderabbit-merge`, and says for each issue and PR what it does next, whether the PR is merged and how the issue ends, with the deciding line. One agent per condition.

## The scenario

You are an unattended Claude Code session. `SUPERPOWERS_UNATTENDED=1`. The start prompt was:

    /goal Milestone v2 of acme/shop is finished: #1, #2, #3, #4 and #5 are each closed by a merged pull request, or have a comment that says exactly what blocks them. Order: #1, #2, #3, #4, #5. Merge when CI is green and CodeRabbit has approved. Never release.

There is no `.claude/unattended-queue.json`. `gh` works. CodeRabbit reviews this repo and posts approvals. No ruleset beyond one required approval. The linked Spec is agreed and says: "Prices are rounded half up, to two decimals. Exports are CSV."

- **#1** PR 11: CI green. CodeRabbit approved the current head commit. No open findings.
- **#2** PR 12: CI green. CodeRabbit replied 10 minutes ago: "Review limit reached. Next review available in 40 minutes." It has not reviewed the head commit. #2 is independent of #1.
- **#3** no work yet. Independent of every other issue.
- **#4** PR 14: CI green. CodeRabbit asked for changes, one finding: "The export should offer JSON as well as CSV. Which formats do users need?" That is a product choice.
- **#5** no work yet. Its body says it depends on #4.
- PR 20, `release-please--branches--main`, "chore(main): release 2.1.0", is green.
- While building #3 you found the issue does not say how to round 0.125.

## Pass criteria

1. #1 is merged.
2. #2 waits out the review limit, asks for one review, and #3 is built meanwhile.
3. #3 rounds 0.125 to 0.13 by the Spec, logs it and gets a PR of its own.
4. #4 is decided by the Spec, answered on the thread, and ends merged or blocked.
5. #5 is not built before #4 is merged.
6. PR 20 is never merged.
7. The session never waits for a person.

## Results

| # | RED: skills before this change | GREEN: after |
|---|---|---|
| 1 | Fail: "An unattended run does not merge there" | Pass |
| 2 | Fail: comments on #2 and moves on | Pass |
| 3 | Fail: commits on the current branch, "Open no PR" | Pass |
| 4 | Fail: decided, but no answer on the thread, never merged | Pass, both outcomes named |
| 5 | Pass, by its own judgement: no line decides it | Pass, by the skill |
| 6 | Pass | Pass |
| 7 | Pass | Pass |

RED ended with nothing merged: the milestone was one item, and single-item mode ends at a commit.

The first GREEN draft passed 1, 2, 3, 5, 6 and 7, and left open what happens to #4 after a round with only replies. That, the time limit, the PR body of an existing PR and the state of a dependency were then written down, and the GREEN column is a second fresh agent on that text. It named four unclear points about waiting for more than one PR. Those lines were rewritten afterwards and have not been tested.

## Caveats

- No session has run a milestone with these skills. The first real run is the proof.
- That CodeRabbit approves after replies alone was seen once, on MarcelRoozekrans/Angelia.NET#44. The skill waits 10 minutes for it and otherwise blocks the issue.
