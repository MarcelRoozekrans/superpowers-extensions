---
name: unattended
description: Use in an unattended session, when SUPERPOWERS_UNATTENDED=1 is set or the session start text names the unattended policy, and when asked to "run the queue unattended". Works a queue of groomed items, a GitHub milestone, or a single groomed prompt, without asking anyone anything. Skip for attended work. To groom items first, use ready-check.
---

# Unattended

Run groomed work with no one to answer questions.

If `SUPERPOWERS_UNATTENDED` is not `1`, say so and stop. This skill is for unattended sessions only.

The rules live in [policy.md](policy.md), which the session start hook has already injected. Follow them. This file only sets the order of work.

## Pick the mode

- **Queue mode:** `.claude/unattended-queue.json` parses as JSON, has an `items` array and has an open item, one with status `running` or `queued`. Work the queue.
- **Milestone mode:** no open queue item, and the session prompt or its `/goal` names a GitHub milestone or a list of issues.
- **Single-item mode:** anything else, including a queue file that cannot be read, has no `items` array or has no open item. The session prompt is the item.

## Queue mode

The queue is `{ "items": [...] }`. Each item has an `id`, a `plan`, an optional `base` (the `id` of an earlier item), a `pr` (null until the PR is open), a `merged` (null until the PR is merged, then the merge commit SHA) and a `status` of `queued`, `running`, `done` or `parked`. The next item is the first one with status `running`, otherwise the first `queued` one.

Before the first item, add `.claude/unattended-*` to `.git/info/exclude` unless it is already there. The queue, the calls log and the run file are then never committed and survive branch switches.

For each item:

1. Set its `status` to `running` in the queue file.
2. Pick the branch point. No `base`: run `git fetch origin` and branch from `origin/<default>`. A `base` item that is `done` with `merged` set: run `git fetch origin`, branch from `origin/<default>`, and the PR targets the default branch. A `base` item that is `done` without `merged`: the branch `unattended/<base>`, and the PR targets that branch. A `base` item that is `parked`: park this item with the `parkedReason` `base item <id> parked`, and take the next item.
3. Branch as `unattended/<id>`. If that branch already exists, as for an item still `running` after a resume, check it out instead.
4. Execute the plan with `superpowers:subagent-driven-development`.
5. Run each command under the plan's `## Checks`. A failing check gets three fix attempts. If it still fails, park the item as described under Parking, with the failure as its `parkedReason`.
6. Tick the plan. `subagent-driven-development` tracks progress outside the plan file, so its task checkboxes are still `- [ ]`. Set every one to `- [x]`, re-read the plan to confirm none is left open, and commit it on the item's branch, following the repo's commit rules. When the PR is merged, by the run through ci-watch or by the operator, the ticked plan reaches the default branch, and `start-next-phase` closes the phase from it.
7. Open a PR. Add a `## Unattended calls` section to the body, copied from this item's `## <id>` section in `.claude/unattended-calls.md`. Apply `anti-slop` to the prose when it is installed. Set the item's `pr` to the PR URL as soon as the PR is open.
   No remote: write the PR body to `.claude/unattended-run.md` and leave `pr` null.
8. No PR (step 7 had no remote and `pr` is null): skip this step. Otherwise run `ci-watch` Wait on the PR, using its foreground mechanism. Without `gh`, write "CI not watched: no gh" to `.claude/unattended-run.md` and go on. When CI is green, [review.md](review.md) is met and the Merge stage allows it, run Merge and set the item's `merged` to the merge commit SHA. Merge only a PR that targets the default branch. A PR stacked on `unattended/<base>` is never merged by the run, not even after its base merges: unless a red check parks it as below, it ends `done` at its open PR with "stacked on `<base>`" in `.claude/unattended-run.md`, and the operator merges the stack in order. Red CI follows the `ci-watch` Red CI loop. After its three failed fix rounds, or any other outcome but merged while a check is red or has not passed again since it was red, park the item with the failure as its `parkedReason` and the details in `.claude/unattended-run.md`. The `CodeRabbit` check does not count here. Write each red check to `.claude/unattended-run.md` with the `id` of the item when you see it, and that it passed again. Read the lines of this item back before you set its status, because a resume or a compaction does not bring them into context. This step is the only authority for the item's status: `ci-watch` returns an outcome and a reason and never parks. Without such a check, a timeout, "circling", no checks, Merge rules not met, a release PR or rules that cannot be read all leave the PR unmerged, and the item ends `done` at its open PR with no `merged`, the reason in `.claude/unattended-run.md`. Dependents then stack on `unattended/<base>`.
9. Set the item to `done`, keeping `pr` and `merged` as recorded, then take the next item. A parked item stays `parked`.

A parked item does not stop the run. Continue with the next one.

### Parking

Set `status: parked` and `parkedReason` on the item. Write the question into `.claude/unattended-run.md`. Then continue with the next item.

### Long runs

Never hand off to a fresh session during an unattended run. Auto-compaction carries a long run. The session start hook fires again on compaction and re-injects the policy and the current item.

### End of the run

When no item is `queued` or `running`, write a summary to `.claude/unattended-run.md`. Read the queue first. List the PRs opened and every parked item with its `parkedReason`, including items the stop guard parked, which have a reason but no question. Run `ci-watch` Release steps 1 and 2 once for the commits the run merged, and list the merge commits and the Release result. Add the number of calls made, which is the count of bullets in `.claude/unattended-calls.md`. Then stop. The stop guard allows it because no item is open.

## Milestone mode

The issues are the items and GitHub holds their state: closed is done, and an open issue with a `Blocked:` comment from this run is parked. The prompt sets the order and the limits. Without an order, take the one in the milestone description, otherwise lowest number first. A limit in the prompt that is stricter than this skill wins.

Before the first issue, add `.claude/unattended-*` to `.git/info/exclude` unless it is already there. After a resume or a compaction, read the issues and open PRs again before continuing.

For each open issue in order:

1. When an issue it depends on is blocked, block this one too. When that issue is still open or waiting for a review, skip this one and come back to it once that is settled.
2. Run `git fetch origin` and branch `unattended/issue-<n>` from `origin/<default>`. When that branch or its PR exists, continue there. Never stack on an unmerged branch.
3. Build it by the repo's own rules, against the issue and the Spec it links to. No other skill is required, and a skill the repo rules out is not used.
4. Run the issue's Verify and the repo's checks. After three failed fix attempts, block the issue.
5. Open a PR whose body has `Closes #<n>` and a `## Unattended calls` section, copied from this issue's section in `.claude/unattended-calls.md`. Write "None" when there were none. Bring the body of an existing PR up to date the same way, also after a review round that added calls.
6. Get it reviewed and merged as [review.md](review.md) says. Any outcome but merged blocks the issue, with the outcome and its reason. The PR stays open.
7. Confirm the issue is closed, and close it with a link to the PR when the merge did not. Then take the next one.

While a PR waits for a review, keep building the issues that do not depend on it, each on its own branch. Open one new PR at a time: the next one only after the waiting one is merged or blocked. A PR that was open already is handled in its turn. Watch the waiting PR in the background when the session can, otherwise look at it between issues, and act on it as soon as its state changes.

To block an issue, comment on it: `Blocked:`, what is missing and what the operator has to decide or do. Then go on with every issue that does not depend on it.

At the end, run `ci-watch` Release steps 1 and 2 once, and report per issue: merged with its commit, or blocked with the reason. Name an open release PR as waiting. Add the number of calls made. Report where the prompt says, otherwise in the final message.

## Single-item mode

1. Add `.claude/unattended-*` to `.git/info/exclude` unless it is already there, so the calls log and run file are never committed. Work on the current branch.
2. Use the checks the prompt names. If it names none, use the repo's build and test commands.
3. Log every call as the policy says.
4. A parked question goes to `docs/planning/STATE.md` when it exists, otherwise `.claude/unattended-run.md`.
5. When the item is a plan and its checks pass, tick the plan as queue mode step 6 does, before the final commit.
6. End at a commit. Open no PR and write no queue.

## Never

- Merge any PR but the item's or issue's own, merge a release PR, release, deploy or force-push.
- Run `ready-check`. It asks questions and is for attended sessions.
