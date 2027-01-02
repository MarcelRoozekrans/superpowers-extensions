---
name: test-first
description: Use before changing what code does, such as a new feature, a bug fix or a changed rule. Write a test for the new behaviour and see it fail before touching the code. Not for renames, formatting, docs or a refactor that keeps behaviour.
---

# Test first

1. Pick one behaviour. For a bug, pick the case that goes wrong.
2. Write a test for it in the project's existing test suite. Test what the caller sees, not how the code does it. Do not change the code yet.
3. Run the test and read the output. It must fail because the behaviour is missing or wrong. If it fails for another reason, such as a typo or a missing import, fix the test and run it again. A compile error counts only when it says that the new function or type does not exist yet.
4. If it passes at once, it proves nothing. If the behaviour already exists, change no code and report that. If the test checks the wrong thing, fix it and go back to step 3.
5. Change the code, no more than the test asks for. Run the test, then the rest of the suite. If anything fails, find out why before changing the code again.
6. Repeat for the next behaviour.

Already changed the code? Save your change as a patch, take out only that change and keep the test. See the test fail, put the change back and see it pass. Leave other uncommitted work alone.

Never weaken, skip or delete a test to get it to pass. If an existing test contradicts the requested behaviour, change it on purpose and say so in your report.

No test suite, or no way to test it automatically? Do not add a test framework unasked. Say so, name the check you will do instead, and do that check before and after the change.
