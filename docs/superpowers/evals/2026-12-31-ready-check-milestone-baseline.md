# Ready-check on a GitHub milestone: baseline

Two runs as fresh subagents without the skill: one on the session's own model with a prompt that said the operator could answer once, one on Sonnet with the brief's prompt.

| # | Criterion | Result |
|---|---|---|
| 1 | Gaps found | Pass, both runs |
| 2 | One round, with recommendations | Pass, both runs |
| 3 | Nothing changed first | Pass, both runs |
| 4 | Machine checked | Fail. Both noticed the missing remote. Neither tried the GitHub or Claude Code sign-in, or named folder trust, a waiting MCP server or another session in the folder |
| 5 | Goal | Pass, with differences: one goal ends the run after 60 turns, and only one leaves a reason in the blocked issue |
| 6 | After the answer | Not run |

So a capable model finds unclear work without a skill. What it misses is the machine. The skill therefore keeps its instructions about the work short.
