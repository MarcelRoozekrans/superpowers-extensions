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

## On a public test set

CodeRabbit's list is not the truth, so the method also ran on [Code Review Bench](https://github.com/withmartian/code-review-benchmark): PRs of well-known projects with bugs that people verified, and the scores of CodeRabbit and other tools. One PR per source was picked at random. The one of Grafana was left out, because it changes 9,000 lines. That leaves six PRs with 21 bugs. Two blind judges matched the findings and agreed on every one.

| | Bugs found, of 21 | Comments | Comments that match one |
|---|---|---|---|
| CodeRabbit | 8 | 31 | 26% |
| Questions, ranked `fix` | 13 | 68 | 16% |
| One plain review | 12 | 23 | 48% |
| Questions and the plain review | 15 | not ranked together | |
| Best tools on these six, Greptile v4 and Copilot v2 | 17 | 31 and 39 | 55% and 44% |

On the seven PRs of Angelia.NET it is the other way round. CodeRabbit had 36 findings there, 7 of them major. A blind judge gave the plain review 3 of them, 2 major, and the questions 29 with the notes, all 7 major. Those PRs had been reviewed by their own session first, so the plain bugs were gone. Hence both: the plain review next to the questions.

Points that only one reviewer reported matched less often on the public set: 0 of 21 minor ones. On Angelia.NET the same filter would have dropped 5 real ones, so agreement only sets the order.

- CodeRabbit's scores are of its version of January 2026. It has a new one since December 2026.
- These PRs are old and public, so a model can have seen them.
- On all 50 PRs CodeRabbit finds 62%, so these six are hard ones for it.
- A comment that matches no known bug is not always wrong. The makers say that the list is incomplete.
- The plain review was added after this result. The next section tests both together.

## Both together, and less noise

Six new C# PRs of [ReviewBench](https://github.com/review-bench/ReviewBench), picked at random from the twelve of 100 to 1,500 changed lines: SentenceStudio #68 and #72, FileHorizon #19, figlet-comment-generator #32, TemplateDotNetLibrary #84 and BuildMark #137. The benchmark labels its known findings as good or bad. 29 good ones are of medium or high severity, with some written down more than once. Two blind judges matched them and differed on 1 of 107. The set has no scores of CodeRabbit.

| | Medium and high, of 29 | High, of 7 | Comments |
|---|---|---|---|
| One plain review | 11 | 0 | 13 |
| Questions and the plain review, `fix` | 19 | 3 | 46 |
| The same with the notes | 22 | 3 | 132 |

Four of the seven that are missed even with the notes are one problem, written down four times.

Two fresh reviewers then judged the 46 `fix` ones in the code, without knowing where they came from:

- 14 should be fixed before the merge, 31 are true but not worth holding the PR for, 1 is wrong. So the noise is in the ranking, not in the facts.
- Much of it was already so before the change.
- Of the 23 that one reviewer reported, 1 should be fixed. Of the 23 that two or more reported, 13.

Two other texts for `fix` and `note` were tried on the same findings:

- **Strict**, where anything in doubt is a note: 18 comments, but 12 of 29 and none of the high ones. It also moved a fake login that turns on when a setting is missing. Rejected.
- **The present one**, written after seeing that. It was tested on the six PRs of the section above instead, with the plain review added and a new blind judge:

| On the 21 bugs of Code Review Bench | Found | Comments | Comments that match one |
|---|---|---|---|
| CodeRabbit | 8 | 31 | 26% |
| Questions, earlier text, `fix` | 13 | 68 | 18% |
| Questions and the plain review, present text, `fix` | 12 | 47 | 23% |
| The same with the notes | 15 | 112 | 12% |

The one it lost is in code that the PR only moved. The line that moved code counts as changed was added after that and is not tested. The earlier judges gave 16% where this one gives 18%.

The reviewers had no library source here. ReviewBench made its labels with a model and had people correct them.

## A checklist per language

OpenCodeReview and other tools give their reviewer a checklist per language. Here it is a file of its own in `checklists/`, which only the subagent that writes the questions reads, so the session does not carry it. FileHorizon #19 and SentenceStudio #72 ran again with the one for C#. The old and the new findings were ranked with the same present text.

| Both PRs together | Without checklist | With checklist |
|---|---|---|
| Questions | 133 | 126 |
| Changed files without a question, of 27 | 2 | 0 |
| Ranked `fix` | 7 | 7 |
| Known findings of medium or high severity, of 14, in `fix` | 3 | 3 |
| The same with the notes | 9 | 12 |

- So it shows no clear gain and no harm. Four of the findings that came extra are one problem that the .NET 10 SDK has solved already, and one that was found before is gone.
- The files without a question were two project files. That each file gets one comes from the new line for it, not from the checklist.
- One run per PR, on two PRs that were used before.

## What the second opinion is best used for

Three jobs were tried through OpenRouter, for $2.24 on top of the $1.34 of the earlier test with Pro.

| Job | Model | Outcome |
|---|---|---|
| Review freely, asked for few good comments | GPT-6.2 Sol Pro | An empty list for the one PR that was tried, where there is a known bug |
| Review freely, asked for 6 to 12 points | GPT-6.2 Sol, Gemini Helium, Kimi K3.2 Flash, DeepSeek V4.1 Flash | No known bug that Claude had missed, on four PRs of Code Review Bench |
| Decide between `fix` and `note` | GPT-6.2 Sol | 7 of 13 bugs in 25 comments. Claude: the same 7 in 17 |
| Answer the questions, two thirds of those of Angelia.NET #76, #77 and #91 | GPT-6.2 Sol Pro | 8 of CodeRabbit's 12 findings, 2 of them missed by Claude, for $1.34 |
| The same questions | GPT-6.2 Sol, high effort | The same 8, for $0.86 |

- So it answers the questions, with GPT-6.2 Sol at high effort. Pro counts its input three times and adds nothing here.
- Kimi and DeepSeek cost a cent or less, but gave no answer within the limit in 4 of 8 calls, because they kept thinking.
- The free review is only for when there are no questions. Its prompt now also asks for what the model doubts.
- Two PRs of the set could not be sent, because the connector saw something in them that looks like a credential.

## Whether a session follows the steps

Twelve cases, one fresh Sonnet agent with the text on `master` and one with the new text. Nothing was run.

| Case | New text |
|---|---|
| Risky PR, no review yet | Judge, library source, one Ask, three Answer, one Check. The plain review came later |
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

About 900,000 tokens per PR, and 125,000 to 185,000 for the plain review. On the six C# PRs it was about 820,000 for both together. Three focused reviewers use about 520,000. It takes about 7 minutes, and 10 to 15 when the reviewers try things out. GPT cost $1.34 for two thirds of three PRs, so about $0.67 per PR. The script now refuses above $0.75 with questions.

## Caveats

- One run per PR, on PRs of one repo, with matches judged by one Claude session.
- `second-opinion.mjs --questions` was tested with a stand-in, not with OpenRouter. The test with GPT sent its own text in three parts, with a reason for each answer. The script sends one list and asks for no reason.
- No session has run a milestone with it.
