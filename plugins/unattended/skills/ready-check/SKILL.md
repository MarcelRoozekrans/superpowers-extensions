---
name: ready-check
description: Use when the operator says "ready to run unattended", "queue this for an unattended run" or "start a session for this", and after grooming for such a run. Checks plans or a GitHub milestone, asks about every gap, then writes the queue or the goal. Skip in an unattended session.
---

# Ready-check

Check that groomed work can run with no one to answer questions, then queue it. This skill asks the operator, so it is attended only.

If `SUPERPOWERS_UNATTENDED` is `1`, say that `ready-check` is for attended sessions and stop. Do nothing else.

## Collect the items

- When the operator names a GitHub milestone or issues, take the open ones in the order the milestone description gives, otherwise lowest number first. Follow [Milestone](#milestone) and skip the other sections, except Never.
- When `docs/planning/` exists, take the phases of the active milestone in `ROADMAP.md` that are not `[status: complete]`, in roadmap order. The operator can name another milestone, or say "all" to take every non-complete phase in the roadmap. Each phase names its plan on its `**Plan:**` line. A phase's queue `id` is `phase-N-M`, such as `phase-1-2`.
- When neither applies, take the plans in `docs/superpowers/plans/` that the operator names, in the order named. Ask for the names when there are none.

A phase with no `**Plan:**` line, or an empty one, has no plan. It fails check 2.

## The five checks

Run all five for every item.

1. **Approved design.** A spec in `docs/superpowers/specs/` for this item whose status line says approved, such as `Status: approved` or the bold form `**Status:** approved`. For a phase, the design that project-orchestration approved before the phase got its plan counts. Find it by the phase name or the plan's `**Spec:**` line. This is a heuristic: a spec with no status line, or one that says draft, fails.
2. **`## Checks`.** The plan has a `## Checks` section with at least one command.
3. **`build` checks pass at the base.** A build check is a bullet under `## Checks` in the form ``- build: `cmd` ``, labelled `build` before the colon. Run each one from the repo root, on the default branch or the branch the run will start from, with a 15-minute timeout. A build that fails or times out fails the item. Other checks, such as `test` and ``- guard N.M: `cmd` ``, are only checked for being present and non-empty. A test check may fail at the base because the feature is missing. A guard check exercises the interfaces of a later phase, so it may fail at the base too. Running only builds avoids test side effects while grooming.
4. **No open questions.** Search the design and the plan, headings and body, for the word `TBD` (case-sensitive), for any heading line that ends in `?`, and for the phrase `left to the operator`. A `**Builds on:**` line in the design that still holds a template placeholder, a literal `Phase N.M` or a `<...>`, counts as an open question too. Any hit fails the item.
5. **No unsafe step.** None of these appears in a plan step that is not marked `park`: merging any PR other than the item's own, and always a release PR, release, deploy, force-push, posting outside the operator's own repos, deleting data, a new public API or breaking change, a step the design marks as needing the operator. A step marked `park` is fine. The run parks it and moves on.

## Gaps

For each failed check, ask the operator with `AskUserQuestion`. Give labelled options and mark one `(Recommended)`. A good recommendation is the smallest edit that fixes the gap: mark the step `park`, drop the open question by stating the answer, or add the missing check.

Write each answer back into the design or the plan, then re-run the check it failed. Commit the edits as a `docs` change with the `plan` scope, following the repo's commit rules. Apply `anti-slop` to any prose you add.

An item that still fails after the operator has answered is not queued. Tell the operator which items were left out and why.

## Queue

Queue only the items that pass, in phase or plan order. For each item after the first, ask the operator with `AskUserQuestion` whether it builds on an earlier queued item. For a phase, read the `**Builds on:**` lines of its design, one per earlier phase, and recommend the latest queued phase they name. A phase that names none falls back to the previous queued item when it is a later roadmap phase. Ignore named phases that are `[status: complete]`, since their code is merged; when every named phase is complete, recommend `null`. A named phase that is neither complete nor queued cannot be built on: ask the operator with `AskUserQuestion` and recommend leaving this item out. For a plan, or when nothing applies, recommend none. Record the answer as `base`. Write `.claude/unattended-queue.json`:

```json
{
  "items": [
    {
      "id": "auth",
      "plan": "docs/superpowers/plans/2026-11-04-auth.md",
      "base": null,
      "status": "queued",
      "stopBlocks": 0,
      "pr": null,
      "merged": null,
      "parkedReason": null
    }
  ]
}
```

- `id` is short and unique. It becomes the branch `unattended/<id>`. For a phase it is `phase-N-M`, so `start-next-phase` finds the branch `unattended/phase-N-M`.
- `plan` is the repo-relative path of the plan.
- `base` is the `id` of an earlier item this one builds on, or `null`. The run branches from `unattended/<base>` and opens the PR against that branch. When the base item is parked, this item is parked too.
- Every item starts `queued` with `stopBlocks: 0`, `pr: null`, `merged: null` and `parkedReason: null`.

If no item passes, write no queue file and say so. If `.claude/unattended-queue.json` already exists, ask the operator before replacing it.

Then print the start command, with the goal filled in:

```bash
SUPERPOWERS_UNATTENDED=1 claude -p "Run the unattended queue: <goal>"
```

The run needs file edits, git, gh and the plan's check commands allowed without a prompt, because `claude -p` cannot answer one. Put them in a `permissions.allow` list in the project's `.claude/settings.json`. Use `--permission-mode bypassPermissions` only inside a throwaway container or VM.

## Milestone

The issues are the plan, and the session gets one goal instead of a queue.

1. Read the linked Specs, the issues and the code they touch, and run the first issue's Verify at the base. Collect what would make the session guess or stop, including steps only the operator can do.
2. Check the machine the session will run on, with the check of the tool that starts it when there is one. Otherwise list what you could not check yourself for the operator:
   - Claude Code is signed in, the folder is trusted and no MCP server waits for approval;
   - the permission mode never asks;
   - no uncommitted changes outside `.claude/`, and no other session in the folder;
   - no open item, `queued` or `running`, in `.claude/unattended-queue.json`: the session would work that queue instead of the milestone. Ask the operator whether to finish the queue first or set it aside. To set it aside, rename the file with `mv -n` to `.claude/unattended-queue.<date>-<time>.json`, and check that the old name is gone: an earlier archive is never overwritten. To finish it first, show no goal, say to run this check again when the queue has no open item, and stop;
   - a remote, and working access to the code host and every service the issues need.
3. Say which issues will be risky PRs under `review.md` of the `unattended` skill, since those wait for CodeRabbit. In a public repo, ask whether they also get the second opinion of `review.md`, which sends the code to OpenRouter for about $0.25 to $0.70 per PR, and which command starts another one with `OPENROUTER_API_KEY` from a secret store in its environment. A command that holds or prints the key is not an answer. When an issue relies on a library under a closed licence, ask whether the review may decompile it. Put all gaps to the operator in one round, each with a recommended answer. Change nothing before the answer.
4. Write the answers into the issues or the Spec, so the session reads them there, and re-run the failed checks. Leave out an issue that still fails, with every issue that depends on it.
5. Show the goal, at most 4,000 characters, and wait for the go-ahead. The session starts with `SUPERPOWERS_UNATTENDED=1`, so nothing in it can ask, and needs the plugins `unattended`, `ci-watch` and, in a repo CodeRabbit reviews, `coderabbit-merge`.

```text
/goal <milestone> is finished: <issues> are each closed by a merged pull request, or have a comment that says exactly what blocks them, and a final summary is posted.
Read first: <repo rules, Spec>. Order: <issues>, one branch and one pull request each.
Per issue: meet every Acceptance line, run Verify and show the result, have it reviewed and merge it as the unattended skill's review.md says<, or a stricter merge rule>.< Second opinion on risky pull requests: allowed, run through `<command>`.>< Decompiling for the review: allowed for <packages>.>
Limits: <what it never does, what stays with the operator>.
Never ask anything. Decide inside the Spec. Leave out what goes beyond it, record it in the issue and go on.
Report to <channel>: issue started, merged, blocked, final summary.
```

## Never

- Start the run without the operator's go-ahead. For a queue, print the command and stop.
- Queue an item that failed a check.
- Decide a gap for the operator without asking.
- Write a key or another secret into an issue, the Spec or the goal.
