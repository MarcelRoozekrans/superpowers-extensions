# Review before an unattended merge

Every PR the run merges gets an independent review first. A risky PR also needs CodeRabbit's approval in a repo CodeRabbit reviews.

## Independent review

1. Start a fresh subagent that did not write the code. Give it only the issue or plan, the linked Spec, the diff against the base and read access to the repo at the PR's head. Leave out your own reasoning and what you think is risky. It changes nothing.
2. Ask for real defects only: wrong behavior, lost state, races, cancelled calls, missing or late messages, security holes, input that crashes, and documentation or contracts the code does not follow. Each finding names the file, the severity, the sequence that goes wrong and a fix.
3. Treat the findings as in `superpowers:receiving-code-review`: check each one against the code, fix the genuine ones and note why the others are not. A finding that needs a choice follows the policy.
4. After a fix, run the checks again, push once and have a fresh subagent review the new commits with the same instructions. Three review rounds end it, and each also counts toward the four rounds of `ci-watch`'s Circle guard. A genuine finding still open then blocks the merge.
5. Write a `## Review` section in the PR body: the reviewed head commit, each finding with what was done about it, and whether the PR is risky and why.

The review holds only for the head commit it names. Bringing the branch up to date without a conflict keeps it valid; any other new commit needs step 4.

When the session cannot start a subagent, its own look at the diff does not count. Treat the PR as risky. In a repo CodeRabbit reviews, its approval of the current head then takes the place of the independent review; say so under `## Review`. In any other repo, do not merge and return "rules not met: no independent review".

## Risky or not

Judge the whole diff, not the title. A PR is risky when it changes:

- sign-in, permissions or who may call what;
- keys, secrets or tokens: how they are made, stored, checked, logged or passed on, in CI too;
- code that starts, stops or controls processes or sessions on a machine;
- anything the prompt, the issue or the repo's rules call risky.

When in doubt, it is risky.

## Merging

| PR | Repo CodeRabbit reviews | Other repo |
|----|-------------------------|------------|
| Risky | Independent review, then `coderabbit-merge` until CodeRabbit approves the current head, then `ci-watch` Wait and Merge | Independent review, then `ci-watch` Wait and Merge |
| Not risky | Independent review, then `ci-watch` Wait and Merge. Do not request or wait for CodeRabbit | Independent review, then `ci-watch` Wait and Merge |

On a risky PR, CodeRabbit's approval must be for the head that is merged, so every new commit needs a new one. A new commit needs a new independent review too, also a fix for red CI, unless it only brings the branch up to date without a conflict.

For a PR that is not risky, the `CodeRabbit` check is not part of the CI that `ci-watch` waits for, whether it is running, failed or missing, unless the base branch requires it. Look at the checks by name and end the wait once every other one has finished. Right before the merge, look once at what CodeRabbit has posted:

- Nothing, or only a notice: merge.
- Open findings without requested changes: handle them with the Fix loop of `coderabbit-merge`, but request no review and wait for no approval. After a fix, step 4 applies. Then go back to `ci-watch` Wait and Merge.
- Requested changes that still stand: only CodeRabbit can lift them, so from here the PR follows `coderabbit-merge` until it approves, as a risky PR does.

A stricter merge rule in the prompt or the repo wins.
