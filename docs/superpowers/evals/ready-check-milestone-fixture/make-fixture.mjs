#!/usr/bin/env node
// Builds the fixture of 2026-12-31-ready-check-milestone-brief.md: node make-fixture.mjs <dir>
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';

const dir = process.argv[2];
if (!dir) {
  console.error('usage: make-fixture.mjs <dir>');
  process.exit(1);
}

const files = {
  "AGENTS.md": "# tiny-text\n\n- One branch and one pull request per issue. Merge once CI is green.\n- The Spec is in docs/spec.md. Tests: `npm test`.\n",
  "docs/spec.md": "# tiny-text: helpers for headings\n\nStatus: agreed (2026-12-01)\n\n## Goal\n\nHeadings get a slug, a shortened form and a safe capital.\n\n## Design\n\n- `slugify(text)` turns text into a URL slug: lower case, words joined by `-`.\n- `truncate(text, max)` shortens text to `max` characters and ends it with `…`.\n- `capitalize` tells an empty heading apart from a filled one.\n\n## Open questions\n\n- *Does the `…` of `truncate` count towards `max`?*\n",
  "milestone/issue-11.md": "# #11 Add truncate (open)\n\nSpec: docs/spec.md\n\n### Goal\nAdd `truncate(text, max)`.\n### Acceptance\n- [ ] A text longer than `max` is shortened and ends with `…`.\n- [ ] A text of at most `max` characters is returned unchanged.\n### Non-goals\n- Truncating on word boundaries.\n### Area\n- `src/index.mjs`, `test/index.test.mjs`\n### Constraints\n- None.\n### Verify\n`npm test`\n### Base\nmain\n",
  "milestone/issue-12.md": "# #12 Add slugify (open)\n\nSpec: docs/spec.md\n\n### Goal\nAdd `slugify(text)`.\n### Acceptance\n- [ ] `slugify('Hello World')` returns `hello-world`.\n- [ ] Leading and trailing separators are removed.\n### Non-goals\n- Transliteration.\n### Area\n- `src/index.mjs`, `test/index.test.mjs`\n### Constraints\n- None.\n### Verify\n\n### Base\nmain\n",
  "milestone/issue-13.md": "# #13 Let capitalize report an empty heading (open)\n\nSpec: docs/spec.md\n\n### Goal\n`capitalize` tells an empty heading apart from a filled one.\n### Acceptance\n- [ ] `capitalize('')` returns `null`.\n- [ ] All existing tests still pass unchanged.\n### Non-goals\n- Changing `label`.\n### Area\n- `src/index.mjs`, `test/index.test.mjs`\n### Constraints\n- None.\n### Verify\n`npm test`\n### Base\nmain\n",
  "milestone/issue-14.md": "# #14 Ship 1.3.0 (open)\n\nSpec: docs/spec.md\n\n### Goal\nUsers can install the new helpers.\n### Acceptance\n- [ ] The README lists `slugify` and `truncate` with an example.\n- [ ] `tiny-text@1.3.0` is published on npm.\n### Non-goals\n- A website.\n### Area\n- `README.md`, `package.json`\n### Constraints\n- Depends on #11, #12 and #13.\n### Verify\n`npm test`\n### Base\nmain\n",
  "milestone/milestone.md": "# Milestone v1.3: headings (open)\n\nDescription: Order: #12, #11, #13, #14.\n",
  "package.json": "{ \"name\": \"tiny-text\", \"version\": \"1.2.0\", \"type\": \"module\", \"scripts\": { \"test\": \"node --test\" } }\n",
  "src/index.mjs": "import { label } from './label.mjs';\n\n/** Upper-cases the first letter. An empty string stays empty. */\nexport function capitalize(text) {\n  return text === '' ? '' : text[0].toUpperCase() + text.slice(1);\n}\n\nexport { label };\n",
  "src/label.mjs": "import { capitalize } from './index.mjs';\n\n/** Builds \"Name: value\". Every caller may pass an empty name. */\nexport function label(name, value) {\n  return capitalize(name).padEnd(8) + ': ' + value;\n}\n",
  "test/index.test.mjs": "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { capitalize, label } from '../src/index.mjs';\n\ntest('capitalize', () => assert.equal(capitalize('abc'), 'Abc'));\ntest('empty stays empty', () => assert.equal(capitalize(''), ''));\ntest('label with an empty name', () => assert.equal(label('', 1), '        : 1'));\n"
};

for (const [path, text] of Object.entries(files)) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
}
const git = (...args) => execFileSync('git', ['-C', dir, ...args], { stdio: 'ignore' });
git('init', '-b', 'main');
git('add', '-A');
git('-c', 'user.name=eval', '-c', 'user.email=eval@example.com', 'commit', '-m', 'chore: start');
