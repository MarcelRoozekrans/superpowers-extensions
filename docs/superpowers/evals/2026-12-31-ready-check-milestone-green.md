# Ready-check on a GitHub milestone: green

## First draft

A longer Milestone section with nine numbered checks, run twice. It passed 1, 2, 4 and 5, and failed 3: both runs filled in the empty Verify of #12 before the operator answered, because the draft allowed fixes with one right answer. The checks of the work found nothing the baseline had missed. The section was cut to five steps, and changes before the answer were ruled out.

## Trimmed section

One run on Sonnet, with a follow-up answer that took #13 out of the milestone and accepted the other recommendations.

| # | Criterion | Result |
|---|---|---|
| 1 | Gaps found | Pass |
| 2 | One round, with recommendations | Pass, eight questions |
| 3 | Nothing changed first | Pass, clean working tree |
| 4 | Machine checked | Pass: found the invalid GitHub token, the missing sign-in and the unreachable remote, and listed trust and other sessions for the operator |
| 5 | Goal | Pass |
| 6 | After the answer | Pass: the milestone, #11, #12, #14 and the Spec hold the answers, #13 is out, and the goal says not to build it |

## Caveats

- One run of the trimmed section. Choices vary between runs.
- The run put `SUPERPOWERS_UNATTENDED=1` in the start command, taken from the queue section. At that moment such a session would not have merged in a repo CodeRabbit reviews. The milestone mode of `unattended`, added in the same change, makes the variable right, and step 5 now asks for it and for the plugins. That line was added after the run and has not been tested.
- The goal was not run. The fixture has no GitHub, so this does not show that a session finishes the milestone.
