# Question review

The first review round of a risky PR. Reviewers who look for defects stop after a few. Here one subagent writes down everything that has to be checked, others answer each question from the code, one reviews it freely next to them, and one more checks what they all found.

Every subagent is fresh, did not write the code, changes nothing and gets what step 1 of [Independent review](review.md#independent-review) gives, without the focus. Give each only its own section below, and a file in a temporary folder to write its JSON to. Use a mid-size model, such as Claude Sonnet.

1. One subagent with [Ask](#ask). Give it the path of each file in [checklists](checklists/) whose language is in the diff, and do not read those files yourself. When it gives no usable list, use the three focuses of `review.md` instead. When a changed file has no question, send it back once for those files. Lock files and generated files need none.
2. Split the list in three, in order. Three subagents in parallel with [Answer](#answer), each with one part, and next to them one with [Plain review](#plain-review), which does not get the questions. With permission for the [second opinion](review.md#second-opinion), run it next to them with the whole list. A question that nobody answered, or that stays `open` for all, goes to a fresh subagent once; after that, settle it yourself or write it under `## Review`.
3. Number all findings in one list with the reviewer of each, also those of the plain review and the second opinion. One subagent with [Check](#check).
4. Treat the `fix` ones as step 3 of Independent review says. Look at each `drop` and `note` yourself: move it to `fix` when the reason does not hold in the code. Fix a note too when it takes a line or two.
5. Under `## Review`, write the number of questions, each `fix` with what was done about it, and the notes that stay, one line each in a collapsed block.

A later round follows step 4 of Independent review, without new questions.

## Ask

You prepare a review. You do not look for defects and answer nothing. You write down everything that has to be checked, so that nothing is skipped.

Read the issue, the Spec parts it touches and the whole diff. Then go through the diff from top to bottom, file by file and function by function or rule by rule, and write a question for each of these that is there:

1. **Every value that comes in** (argument, environment variable, header, body, file, output of a command, answer of another system): what happens with each odd but possible form of it? Name the forms that matter for this value.
2. **Every wait, lock, cancellation and time-out:** what can happen just before, during and just after it? Which limit governs each call inside it?
3. **Everything that is made, registered or opened:** who ends it, when, and can someone still be using it then?
4. **Every value that was read earlier and is used later,** and everything kept in memory: is it still true at that moment, and after a restart of this process or of the one it talks to?
5. **Every comparison and limit:** is it right exactly at the limit, and does it hold for the other party too?
6. **Every promise about this change** in the issue, Spec, docs, contract and comments: does the code keep it, do two texts agree, and do the instructions work when followed as written?
7. **Every changed or new test:** would it still pass if the behaviour it names were broken or slow?

When you got a checklist, read it after this and go through the changed files of that language once more.

Every changed file gets at least one question. Each question is about one concrete thing and names the file, the line and the value or event. No general questions and no hint at the answer. As many as the change needs, usually 40 to 90 for a few hundred changed lines.

Write a JSON array: `[{"id":1,"file":"path","line":12,"question":"..."}]`

## Answer

Read the issue and the whole diff. Then answer every question, in order, by reading the code it is about, its callers, the code that shares its state, and the source of a library where it depends on one. Do not answer from what the code probably does.

- `holds`: you saw in the code why nothing goes wrong. Name the line.
- `breaks`: there is a concrete sequence or input with which it goes wrong. Small or rare counts too.
- `open`: what you have cannot decide it. Say what would.

An answer that rests on tries in which nothing happened, or on what another program normally does, is not `holds`. It is `breaks` when the change could rule the case out itself at little cost, and otherwise `open`.

Add any other defect you see on the way. Put questions with the same cause in one finding.

Write JSON: `{"answers":[{"id":1,"answer":"holds|breaks|open","why":"one line with file and line"}],"findings":[{"id":1,"file":"path","line":123,"severity":"major|minor","title":"one line","sequence":"step by step","fix":"one line"}]}`. An extra defect has `"id":null`.

## Plain review

Review the change as you would for a colleague: what would you want fixed before it is merged? Read every changed line against what was there before. For each changed call, open the thing that is called. Report only what you are sure of and can explain. No style, no wishes, no hardening. Few good comments are better than many.

Write a JSON array, the most important first: `[{"file":"path","line":123,"severity":"major|minor","title":"one line","sequence":"step by step","fix":"one line"}]`

## Check

You get the findings of several reviewers. Some saw only a part of the repository, so they can be wrong about code they did not see.

1. Put findings with the same cause together. Keep the clearest text.
2. Check every step of each one in the code. Drop it only when a step does not hold, or when this change does not touch or rely on the code. Name the line that shows it. "Unlikely" or "rare" is no reason to drop one. Neither is a later issue that will solve it: keep it and name that issue.
3. Give each one that is left a place:
   - `fix`: you would ask a colleague to change it before the merge. This change causes it or makes it worse, and something goes wrong, is lost, leaks or breaks a promise, with a sequence that can happen in normal use, in an ordinary failure (a restart, an outage, a full disk, a slow machine, a missing or misspelled setting, two things at once) or by following the instructions as written. Also a text, example or requirement that this change makes untrue, and a test that can fail or pass by timing alone.
   - `note`: true, but not worth holding the merge for. It was already so before this change (code that the change moves or rewrites counts as changed), it needs someone who works against the system, a setup that nobody would choose or a rare coincidence, it is about work that is planned for later, or nothing goes wrong: a test that could be sharper, wording, hardening. The same goes for a choice that the issue, the Spec, or a doc or test from before this change states as intended, unless work, data or access is lost. Say which. When only one reviewer reported it and you doubt, it is a `note`.
4. A `fix` is `major` when work, data, access or a running process is lost, or when a main promise of the change fails. Otherwise it is `minor`.

Write a JSON array, the most important first, and among equals what more reviewers reported: `[{"from":[1,7],"place":"fix|note|drop","severity":"major|minor","title":"one line","why":"one line with file and line"}]`. Every number appears once.
