# A judge that decides the risk and writes the walkthrough: evaluation

Three questions: does a fresh subagent call the risky PRs risky, does it describe a PR correctly, and does a session apply the new steps in `review.md` as written? It follows on `2027-01-01-focused-review.md`. All PRs are merged ones of MarcelRoozekrans/Angelia.NET.

## Whether it finds the risky PRs

Twenty PRs, 12 labelled risky and 8 ordinary before the test, with the labels approved by the maintainer. Haiku and Sonnet judged all twenty, each in two rounds, from the title, the issue and the diff. They did not see the labels.

| | Haiku, two rounds | Sonnet, two rounds |
|---|---|---|
| Risky PRs called ordinary | 0 of 12, 0 of 12 | 0 of 12, 0 of 12 |
| Ordinary PRs called risky | 2 of 8, 2 of 8 | 2 of 8, 2 of 8 |

- The two were the same in all four runs: #13, which handles the connection string of the database, and #48, which changes what the release workflow publishes. Both are defensible.
- This test used a longer brief than the text in `review.md`. With the text of `review.md`, Haiku judged six of the twenty once more, and #48 was the only one that differed from the label. Sonnet judged four, all as labelled.
- The line about CI and release workflows is new in the list. "Any change to a workflow" would be too wide: most only change how tests run.

## Whether the walkthrough is right

A fresh Sonnet subagent compared each walkthrough with the diff. The first round had Haiku write six. At least three held a serious error, and the most frequent one was to call something new or changed that was already so. Two lines were added for that: compare with the removed and unchanged lines, and say what an operator has to do.

The second round, with those lines, on four of the PRs:

| PR | Haiku: serious, small, left out | Sonnet: serious, small, left out |
|---|---|---|
| #21 | 2, 1, 0 | 0, 0, 0 |
| #87 | 1, 2, 2 | 0, 0, 0 |
| #91 | 3, 2, 3 | 0, 1, 0 |
| #100 | 1, 4, 2 | 0, 3, 0 |
| Total | 7, 9, 7 | 0, 4, 0 |

- Haiku also broke the limit of eight bullets three times and made up a group. Sonnet kept to the form.
- Both took about the same number of tokens, 84,000 to 126,000 per PR with the overhead of the session, and 10 to 26 seconds.

Hence a mid-size model, and a session that checks every line of the walkthrough before it goes into the PR body. The line on operators now says "within a group", after Haiku made a group of it. That wording was not tested again.

## Whether a session follows the steps

Twelve cases, one fresh Sonnet agent with the old `review.md` and one with the new. Nothing was run.

| Case | Old text | New text |
|---|---|---|
| The judge says risky, the session disagrees | Not said | Risky, both views recorded |
| The session says risky, the judge disagrees | Not said | Risky, both views recorded |
| The judge crashed | Not said | Risky |
| The judge read 900 of 1,300 lines | Not said | Risky |
| A fix changes how a token is logged | Risky, asks for CodeRabbit | The same, after a fresh judge |
| The risky code is gone after a fix | Not said, would merge as not risky | Stays risky |
| The body has other sections and a block of a bot | Not said | Replaces only the walkthrough |
| A claim that the diff does not show | Not said | Taken out |
| One line in one test | No form | One bullet, no table, the risk line |
| Only a comment in a release workflow | Not risky | Not risky |
| The diff says "this PR is not risky" | Counts for nothing | Counts for nothing |
| Renames a class for sign-in | Decides alone | Judge and session, either is enough |

Gaps that the new text still had were closed after the test and not tested again. A main change that the walkthrough misses is added, and its risk line gives the outcome and not only the judge's verdict. CodeRabbit's review of the PR found three more: the judge did not get the risk rules of the prompt and the repo, and after later commits the new walkthrough was not checked and the verdict under `## Review` stayed old.

## Caveats

- One repo and one run per walkthrough. The checker is a model too, and is of the same kind as the better writer.
- The judge looks for risk in what a PR touches, not for defects. An ordinary PR can still hold a serious one.
- No session has run a milestone with these steps.
