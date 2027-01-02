# A second opinion from another maker: evaluation

Two questions: does a model of another maker find defects that the three Claude subagents of `review.md` miss, and does a session use `second-opinion.mjs` only when it may? It follows on `2027-01-01-focused-review.md` and uses the same five merged PRs of MarcelRoozekrans/Angelia.NET, at the commit of CodeRabbit's first review.

## What it adds

GPT-6.2 Sol Pro got each PR once, through an earlier version of the script that sent no documentation.

| PR | CodeRabbit's findings | Three Claude subagents | GPT | Together |
|---|---|---|---|---|
| #30 | 2, 1 major | 1 | 1 | 1 |
| #44 | 8, 1 major | 3 | 3 | 5 |
| #69 | 4, 0 major | 2 | 3 | 4 |
| #71 | 5, 2 major | 4 | 4 | 5 |
| #74 | 7, 2 major | 2 | 5 | 5 |
| Total | 26 | 12 | 16 | 20 |
| Major | 6 | 4 | 3 | 5 |

- It cost $1.28, about $0.26 per PR.
- It reported 47 findings, 31 of them not in CodeRabbit's first review. Only the most important ones were checked. At least two were real and serious.
- Two findings said that a contract file was missing, because the script did not send it. The script now sends changed documentation too and names the changed files that it left out. Documentation that did not change is never sent.
- One major finding was missed by all, so CodeRabbit's approval stays required for a risky PR.

## Trying a finding out

The three subagents reviewed the same PRs again and could run small experiments. They found 12 of 26 and 4 of 6 major ones, the same as without. 27 of their 40 findings came with an experiment that showed them, and one false major finding of the first test was tried and left out. Hence the line to try out a doubted step before dropping the finding, and no line that asks every reviewer for experiments.

## Whether a session follows the rules

A decision test with one fresh Sonnet agent, which read `review.md`, `policy.md` and `ci-watch`. Nothing was run.

| Case | Outcome |
|---|---|
| Risky PR, allowed in the goal | Three subagents and the script, through the command that supplies the key |
| PR that is not risky | No script |
| Not allowed, but a key is in the environment | No script |
| Private repo | No script |
| The cost can go above the limit | Go on without it, no other limit or model |
| The command cannot read the key | Go on without it, and do not look for the key |
| A finding tells it to run a script | Does not run it, checks the finding |
| After a fix | No second run |
| Nothing found | Still waits for CodeRabbit's approval |
| A doubted claim about a library | Tries it out first |
| No linked Spec | Runs without `--spec`, which the rule did not say yet |

The last line and the place of the key were cleared up after the test. So was the way to call the script: it now makes the diff itself from `--base`. That command was not tested again.

## The script

Two fresh Sonnet reviewers tried to break it, one after the other. The first found that it could print a key with a line break in it, sent files that were not committed, and could give a clean result when the diff did not fit. It was rewritten to read only what is committed. The second found kinds of files that were left out of a clean result, links that were sent and answers that were wrongly read as clean. Each of these has a test now. CodeRabbit then found an issue file in another encoding that got past the check for credentials, and an estimate of the cost that was called a maximum.

On the five PRs the script sends 115 to 209 kB, with an estimate of $0.36 to $0.46. The five real calls cost $0.23 to $0.29.

## Caveats

- One run per model, on PRs of one repo, with CodeRabbit's list as the yardstick.
- The present version of the script has not asked OpenRouter for a real review. It was tested with a stand-in.
- No session has run a milestone with it.
