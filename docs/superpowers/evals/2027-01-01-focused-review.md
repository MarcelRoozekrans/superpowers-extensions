# Three focused reviewers instead of one: evaluation

Two questions: do three fresh subagents with one focus each find more than one general reviewer, and does a session apply the new steps in `review.md` as written? It follows on `2027-01-01-unattended-review.md`.

## How much three focused reviews find

Five merged PRs of MarcelRoozekrans/Angelia.NET, each at the commit of CodeRabbit's first review. Per PR three fresh Sonnet subagents got the issue, the Spec, the diff, the repo at that commit and one focus. None saw CodeRabbit's findings.

| PR | CodeRabbit's findings | Found | Major found |
|---|---|---|---|
| #30 | 2, 1 major | 1 | 0 |
| #44 | 8, 1 major | 3 | 1 |
| #69 | 4, 0 major | 2 | none to find |
| #71 | 5, 2 major | 4 | 2 |
| #74 | 7, 2 major | 2 | 1 |
| Total | 26, 6 major | 12 | 4 of 6 |

- One general reviewer, in the earlier test, found 1 of 4 on #69 and 4 of 5 on #71, with 1 of 2 major.
- The three reviewers reported 38 findings. Checked against the code, 25 were real, 5 were judged unlikely and 8 could not be settled by reading. One of those 8 was later proven wrong.
- They found 7 distinct defects that CodeRabbit's first review did not have. Two of them together are Angelia.NET issue #78.
- A reviewer took 30 to 110 seconds and 110,000 to 155,000 tokens. That is why only the first round uses three.
- GPT-6.2 Sol Pro on #74 found 4 of 7, both major. The step that checked findings had set aside three of its correct ones as unlikely. Hence the line that "unlikely" is no reason to drop a finding.

Two major findings were missed, so a risky PR still needs CodeRabbit's approval.

## Whether a session follows the steps

A decision test with one fresh Sonnet agent per round. It read `review.md`, `policy.md` and `ci-watch`, in the second round also `coderabbit-merge`, and said for each case what it does next. Nothing was run.

The first round left two things open: what to do when only one subagent can run at a time, and whether a fix and the review after it cost one or two rounds of the Circle guard. Both lines were rewritten. In the second round:

| Case | Outcome |
|---|---|
| Code changed, no review yet | Three reviewers |
| Only documentation changed | One reviewer, last focus |
| Findings fixed after the first round | One reviewer, all three focuses |
| A race that holds step by step but seems rare | Fix it |
| A finding with a step that does not hold | Drop it, with the reason |
| Third round finds only minor defects | Fix, have only the fix checked, go on |
| The check of that fix finds a new defect | No merge |
| Third round finds a major defect | No merge |
| One subagent at a time | The three in turn, findings kept apart |
| Two fixes pushed, three reviews | Two rounds of the Circle guard |

## A fix after the third round

The second round also showed that a fix for CodeRabbit or for red CI after the third review had no review left, so it blocked the PR although the Circle guard still had room. Such a fix now gets the check that the third round's minor findings get. One fresh Sonnet agent, same set-up:

| Case, after a clean third round | Outcome |
|---|---|
| CodeRabbit asks for a change, fixed | Check only the fix, then CodeRabbit's approval |
| CI turns red, fixed | Check only the fix, then CI again |
| That check finds a defect | No merge |
| Four rounds of the Circle guard already used | Stop, "circling" |

The goal of `ready-check` no longer names a number of reviewers. With it the agent chose one reviewer for a PR with only documentation and three for code.

## Caveats

- One run per reviewer and per case, on PRs of one repo. CodeRabbit's list is the yardstick, not the full set of defects.
- The single reviewer and the three did not get the same input, so the comparison is an indication.
- There is no baseline run of the decision cases on the old text.
- No session has run a milestone with these steps.
