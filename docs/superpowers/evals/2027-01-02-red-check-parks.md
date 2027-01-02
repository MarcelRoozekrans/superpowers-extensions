# A red check parks the item: evaluation

Queue mode ended an item as `done` when the CI time limit passed after a red check. Its dependents then stacked on a branch that might be broken. Does the new text park it, and leave the other endings as they were?

A decision test with fresh Sonnet subagents, two per version. Each read `SKILL.md`, `policy.md`, `review.md` and `ci-watch`, and said for ten cases how item `a` ends and what happens to item `b`, which has `a` as its `base`. Nothing was run.

| Case | Old text | New text |
|---|---|---|
| `test` was red, a fix is pushed, the limit passes while it runs again | `done`, `b` stacks | Parked, `b` too |
| `test` is red, the limit passes before a fix | Open, nearest reading `done` | Parked, `b` too |
| A check is red because of an outage | Open, nearest reading `done` | Parked, `b` too |
| The first case, on an item that is itself stacked | `done`, `b` stacks | Parked, `b` too |
| A check that was never red is still pending at the limit | `done` | `done` |
| `test` was red and passed again, another check is pending at the limit | `done` | `done` |
| Circle guard with every check green | `done` | `done` |
| Only the `CodeRabbit` check is red, at its limit | `done` | `done` |
| An approval is missing | `done` | `done` |
| No CI | `done` | `done` |

Both subagents agreed in every row. A first version of the new text left the stacked case open: one sentence said `done`, another said parked. That line was rewritten and the test run again.

## Caveats

- Two small lines came after the last round, from a review of the diff, and are not tested: which checks to name when the Circle guard fires, and writing each red check to the run file and reading it back.
- Still open in the text: whether a session may go on looking for a cause once the limit has passed. The item ends parked either way.
- No session has run a queue with this text.
