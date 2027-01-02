---
name: show-it-works
description: Use before saying that work is done, fixed or passing, and before a commit or pull request. Run the build and the tests now and show their output. Not for a question or a plan where nothing was changed.
---

# Show that it works

1. List what you are about to claim, including each thing the task asked for.
2. For each claim, name the command or action that would show it is false. Use the build, test and lint commands that the project documents.
3. Run them now, on the final state of the files. A run from before your last edit does not count.
4. Read the output to the end: the exit code, the number of failed tests and the number of skipped tests. Zero tests run is not a pass.
5. Report each claim with its command and the lines that show the result.

Tests passing does not show that the task is done. Go through the request line by line, and run the changed part the way a user would when that is possible.

If a check fails because of your change, the work is not done: fix it and start again at step 3. If you cannot fix it, report the work as not done, with the output.

If you think a check failed before your change too, show it in a separate copy of the base version. Do not discard changes to find out.

If you cannot run a check, say "not checked" and why. Do not write "should work".

If another agent or person reports success, look at the change and run the checks yourself.
