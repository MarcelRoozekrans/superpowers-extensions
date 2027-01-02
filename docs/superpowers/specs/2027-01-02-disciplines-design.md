# superpowers-extensions: ship the build disciplines as portable skills

Date: 2027-01-02. Status: agreed 2027-01-02.

## Goal

An agent in any supported tool, with a model of any maker, can load the four build disciplines as skills from one release of superpowers-extensions.

## Context

- product-line [ADR-253](https://github.com/MarcelRoozekrans/product-line/blob/main/docs/adr/0253-build-from-specs-without-superpowers-with-the-disciplines-as-rules-and-portable-skills.md) decided that the disciplines exist as rules and as portable skills. The rules are in its [standards](https://github.com/MarcelRoozekrans/product-line/blob/main/standards.md). The skills do not exist yet.
- product-line [ADR-254](https://github.com/MarcelRoozekrans/product-line/blob/main/docs/adr/0254-one-portable-skill-format-and-pack-manifest-for-every-product-that-consumes-skills.md) set the format and the manifest `skillpack.json`. The validator planned for ci-baseline was not in its main branch on 2027-01-02.
- <https://github.com/MarcelRoozekrans/superpowers-extensions/issues/189> describes this work as its first part. This Spec sharpens that part and adds the manifest and a test with more than one model. The second part, making superpowers optional, stays in that issue.
- How a product repository gets the skills is product-line ADR-288, accepted on 2027-01-02. This Spec does not depend on it: the skills are useful as soon as they are released.

## The four skills

| Skill | What it makes the agent do |
|---|---|
| `test-first` | For a change in behaviour, write a failing test and see it fail before changing the code |
| `find-the-cause` | When something fails, find the cause before changing code again |
| `show-it-works` | Before calling work done, run the checks the repository has, such as the build and the tests, and show their output. Say so when there is no build or no tests |
| `check-findings` | Check each review finding against the code, fix what is real and say why when one is wrong |

The texts are short: an efficient skill counts for more than a nicely written one.

## Scope

In:

- One plugin, `disciplines`, with the four skills in the format of ADR-254. `scripts/check-registries.mjs` now asks for a skill with the plugin's own name. It changes, so that a plugin needs at least one skill of any name.
- `skillpack.json` at the root, listing these four.
- A check in this repository's own CI that every skill in `skillpack.json` meets the format, until ci-baseline has one.
- A test per skill with models of at least two makers.
- A line in the README on how to use the skills in each supported tool.

Out:

- Putting the skills into product repositories (ADR-288).
- Making superpowers optional, and changing the other 23 plugins.
- Making the review rule of `unattended` portable. It is the next candidate and gets its own Spec.
- The validator in ci-baseline, and changes in Thalos.NET.

## Acceptance criteria

1. The plugin `disciplines` holds the four skills. Each has only `name` and `description` as frontmatter, a description of one line and at most 300 characters, and no other file in its folder.
2. No skill names a tool of one CLI, another skill or `superpowers:`.
3. `skillpack.json` has the keys of ADR-254 and lists exactly these four skills.
4. CI fails when a listed skill breaks the format of ADR-254 or criterion 2, and when a listed folder does not exist. There is a test for each. That format also allows `license` and `metadata`, so CI accepts them: criterion 1 is stricter for these four skills only.
5. The installer `skills`, run on the release, puts a chosen skill in `.agents/skills/` and links it for Claude Code.
6. Claude Code and one other tool each load the four skills from a test repository and use the right one in a task that calls for it. The evaluation records the tool, its version and the model.
7. Each skill has a scenario that shows what it changes: the same task without and with the skill, with models of at least two makers. The results, also the bad ones, are recorded in `docs/superpowers/evals/`.
8. Text that comes from obra/superpowers keeps its copyright notice at the end of the skill.

## Decisions

- The second tool is OpenCode, through OpenRouter.
- The models are Claude Sonnet and GPT-6.2 Sol Pro. A test of four cheaper models as code reviewers on 2027-01-02 gave none that was usable as it was. That test was about finding defects, so it does not show how well a model follows a skill.
- The test costs at most $5 of OpenRouter credit.
- A skill stays when it helps at least one of the tested models. One that helps none is taken out of `skillpack.json`, and criteria 3, 5 and 6 then hold for the skills that stay.
- The four skills use only `name` and `description` as frontmatter for now, because Thalos.NET refuses other keys.

## Open questions

None.
