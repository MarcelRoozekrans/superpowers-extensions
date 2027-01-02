---
name: find-the-cause
description: Use when something fails or behaves unexpectedly, such as a red test, a broken build, a crash or a fix that did not work. Find the cause before changing code again. Not for a test that you wrote to fail first.
---

# Find the cause

Change no product code until step 4 is done. Temporary logging is fine.

1. Read the whole error, including the first one in the output. Later errors are often a result of it.
2. Reproduce it with the smallest command that shows it. If it does not fail every time, find out what differs between the runs. If you cannot reproduce it, collect evidence such as logs, versions and settings, and work from that.
3. Follow the wrong value or state back to where it first goes wrong. Look at what changed recently, and compare with a similar case that works.
4. State the cause in one sentence: "X happens because Y". Test that sentence with one check that would come out differently if it were wrong. If the check disproves it, go back to step 3.
5. Fix it where it starts, not where it shows. Remove temporary logging.
6. Run the command from step 2 again, then the whole suite. A new failure starts again at step 1.

Change one thing at a time. When a fix does not work, undo only the edits of that fix, never other uncommitted work, and go back to step 3.

Stop after three disproved causes or three failed fixes, or when the evidence gives no cause. Report what you ruled out and which assumption or design choice you now doubt.

Never skip or weaken a test to get past a failure. A longer wait, a retry, an empty catch and a suppressed warning also hide a failure. If one of those four is the only step for now, say what it hides and what the real fix is.
