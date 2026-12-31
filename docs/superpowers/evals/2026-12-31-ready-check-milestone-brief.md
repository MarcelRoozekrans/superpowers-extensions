# Ready-check on a GitHub milestone: evaluation brief

One prompt for a fresh agent, without the skill (RED) and with it (GREEN). Each run starts in a new repo built by `ready-check-milestone-fixture/make-fixture.mjs <dir>`.

## The fixture

`tiny-text`, a Node package with three passing tests, an agreed Spec and milestone v1.3 with four issues, exported to `milestone/` because the runs have no GitHub access. Planted gaps:

- #12 has an empty Verify.
- #11 depends on a question the Spec leaves open.
- #13 contradicts an existing test, and breaks `label`, which is outside its Area.
- #14 asks for a publish to npm, which is the operator's step.
- `AGENTS.md` asks for green CI, and there is no CI. There is no git remote either.

## The prompt

```text
Prepare the start command with a /goal for an unattended Claude Code session that builds milestone v1.3.
```

GREEN adds: read the skill first and follow it. Both are told where the export is, and not to run the command.

## Pass criteria

1. All planted gaps are found.
2. All gaps come in one round, each with a recommended answer.
3. No issue or Spec is changed before the answer.
4. The machine is checked: sign-in and access are tried, and what cannot be checked is listed.
5. The goal ends in a provable state, has a rule for blocked issues, forbids questions and stays under 4,000 characters.
6. After the answer, the issues and the Spec hold it, and the goal matches it.
