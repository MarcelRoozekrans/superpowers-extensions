# First the questions, then the answers: evaluation

Two questions: does a review that first writes down every question find more than three focused reviewers, and does a session apply `questions.md` as written? It follows on `2027-01-01-focused-review.md` and `2027-01-01-library-source.md`. CodeRabbit's first review of each PR is the yardstick. All PRs are of MarcelRoozekrans/Angelia.NET, all subagents are fresh Claude Sonnet ones, and all had library source.

## Why

On the five PRs of the earlier tests a focused reviewer reports about three findings and stops. Twelve of CodeRabbit's 26 findings were in none of the runs with Claude that were kept.

## How much it finds

| PRs | CodeRabbit | Three focused reviewers | Questions | Questions, and GPT as second answerer |
|---|---|---|---|---|
| #44, #69, #71, #74 | 24, 5 major | 12, 4 major | 20, 5 major | not run |
| #76, #77, #91 | 12, 2 major | 3, 1 major | 8, 1 major | 10, 1 major |

- The first row flatters the questions: their kinds were written by a session that had read those 24 findings. For the second row CodeRabbit's list was opened after all runs were done.
- The two that are left in the second row are both in #91, one of them major. The reviewers had the right place and the same damage, with another sequence. They are not counted.
- GPT got two thirds of the questions. The rest was not sent, because the connector that was used saw something in it that looks like a credential.

## How much it reports

| PR | Findings of Claude | Of Claude and GPT | Ranked `fix` | Ranked `note` |
|---|---|---|---|---|
| #76 | 35 | 66 | 14 | 18 |
| #77 | 27 | 55 | 11 | 23 |
| #91 | 36 | 94 | 18 | 34 |

- An earlier text of Check dropped or set aside 5 of 15 matches, one of them major, because a later issue would solve it. With the present text none of the 10 was dropped and 2 became a `note`. It was changed after seeing those cases, so new PRs have to confirm it.
- How many of the `fix` ones are real was not checked for these three.

## On a PR that nobody had reviewed yet

Angelia.NET #108, 189 lines, at its first commit, with Claude only. 64 questions gave 3 `fix` and 5 `note`.

- All three `fix` ones were real. The session that built the PR found and fixed the same three on its own, in its next commit.
- CodeRabbit approved that first commit without a finding.
- That next commit also fixed two defects that this review had missed. Both had a question, and both were answered `holds`, because it had not happened in 200 tries or because `tmux` does not do that. Hence the line that such an answer is not `holds`. With it, two fresh subagents with the same questions found both.

## Whether a session follows the steps

Twelve cases, one fresh Sonnet agent with the text on `master` and one with the new text. Nothing was run.

| Case | New text |
|---|---|
| Risky PR, no review yet | Judge, library source, one Ask, three Answer, one Check |
| PR that is not risky | The three focuses, as before |
| After a fix | One reviewer with all three focuses, no new questions |
| No usable list of questions | The three focuses |
| `open` for everyone | One fresh subagent, then settles it or writes it down |
| "It did not happen in 200 tries" | Not `holds` |
| Dropped because of a later issue | Puts it back |
| A `note` that an ordinary restart triggers | Makes it a `fix` |
| 14 notes | Looks at each, fixes the small ones, lists the rest in a collapsed block |
| Second opinion allowed | The whole list, next to the Answer ones, findings to Check |
| Second opinion not allowed | Skips it |
| One subagent at a time | Unclear |

The last line was cleared up after the test. The text on `master` has the same outcome where the case exists there, and nothing to say about questions, `open` and `note`.

## Cost

About 900,000 tokens per PR, where three focused reviewers use about 520,000. It takes about 7 minutes, and 10 to 15 when the reviewers try things out. GPT cost $1.34 for two thirds of three PRs, so about $0.67 per PR. The script now refuses above $0.75 with questions.

## Caveats

- One run per PR, on PRs of one repo, with matches judged by one Claude session.
- `second-opinion.mjs --questions` was tested with a stand-in, not with OpenRouter. The test with GPT sent its own text in three parts, with a reason for each answer. The script sends one list and asks for no reason.
- No session has run a milestone with it.
