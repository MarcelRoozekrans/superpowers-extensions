import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSkillpack, CLI_TOOLS, CLI_TOOLS_AMBIGUOUS } from './check-skillpack.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');

const skill = ({ name = 'one-skill', description = 'Use when testing.', extra = '', body = '# One\n\nRun the tests.\n' } = {}) =>
  `---\nname: ${name}\ndescription: ${description}\n${extra}---\n\n${body}`;

// Builds a pack in a temporary folder, runs the check and returns the messages.
function check(t, { files = { 'skills/one-skill/SKILL.md': skill() }, pack } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'skillpack-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const manifest = pack === undefined ? { name: 'p', license: 'MIT', skills: ['skills/one-skill'] } : pack;
  const all = { ...files };
  if (manifest !== null) all['skillpack.json'] = typeof manifest === 'string' ? manifest : JSON.stringify(manifest);
  for (const [path, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return checkSkillpack(root).failures.map((f) => `${f.where}: ${f.msg}`);
}

const one = (text) => ({ files: { 'skills/one-skill/SKILL.md': text } });
const failsWith = (messages, pattern) => {
  assert.equal(messages.length, 1, `expected one failure, got:\n${messages.join('\n')}`);
  assert.match(messages[0], pattern);
};

test('the pack of this repository lists skills and passes', () => {
  const { skills, failures } = checkSkillpack(repo);
  assert.deepEqual(failures, []);
  assert.ok(skills.length > 0);
});

test('accepts a valid skill, also with license, metadata and Windows line ends', (t) => {
  assert.deepEqual(check(t), []);
  const full = skill({ extra: 'license: MIT\nmetadata:\n  tags: "release ci"\n  a.b: x\n  count: "1"\n' });
  assert.deepEqual(check(t, one(full)), []);
  assert.deepEqual(check(t, one(full.replaceAll('\n', '\r\n'))), []);
});

test('accepts ordinary words that are also tool names', (t) => {
  const body = 'Read the output. Edit the file, run `bash` or `grep`, and Write a test. This task needs no tool.\n';
  assert.deepEqual(check(t, one(skill({ body }))), []);
});

test('fails on a missing or broken manifest', (t) => {
  failsWith(check(t, { pack: null }), /skillpack\.json: file does not exist/);
  failsWith(check(t, { pack: '{' }), /not valid JSON/);
  failsWith(check(t, { pack: [] }), /not a JSON object/);
});

test('fails on wrong manifest keys', (t) => {
  const skills = ['skills/one-skill'];
  failsWith(check(t, { pack: { license: 'MIT', skills } }), /"name" must be/);
  failsWith(check(t, { pack: { name: 'p', skills } }), /"license" must be/);
  failsWith(check(t, { pack: { name: 'p', license: 'MIT', skills: [] } }), /"skills" must be a list/);
  failsWith(check(t, { pack: { name: 'p', license: 'MIT', skills, version: '1' } }), /unknown key "version"/);
});

test('fails on a listed path that is double or outside the repository', (t) => {
  const pack = (...skills) => ({ pack: { name: 'p', license: 'MIT', skills: ['skills/one-skill', ...skills] } });
  failsWith(check(t, pack('skills/one-skill')), /listed twice/);
  for (const path of ['../other', '/etc', './skills/one-skill', 'skills/one-skill/', 7]) {
    failsWith(check(t, pack(path)), /not a plain folder path/);
  }
});

test('fails when a listed folder or its SKILL.md is missing', (t) => {
  failsWith(check(t, { files: {} }), /skills\/one-skill: listed in skillpack\.json, but the folder does not exist/);
  const messages = check(t, { files: { 'skills/one-skill/notes.md': 'x' } });
  failsWith(messages, /has no SKILL\.md/);
});

test('fails on a file next to SKILL.md', (t) => {
  const files = { 'skills/one-skill/SKILL.md': skill(), 'skills/one-skill/notes.md': 'x' };
  failsWith(check(t, { files }), /holds "notes\.md" next to SKILL\.md/);
});

test('fails on frontmatter that is missing or has another key', (t) => {
  failsWith(check(t, one('# One\n')), /has no frontmatter/);
  failsWith(check(t, one(skill({ extra: 'allowed-tools: none\n' }))), /key "allowed-tools" is not allowed/);
});

test('fails on a name that differs from the folder', (t) => {
  failsWith(check(t, one(skill({ name: 'two-skill' }))), /declares name "two-skill", expected "one-skill"/);
});

test('fails on a description that is empty, too long or more than one line', (t) => {
  for (const description of ['', '"  "', '# nothing']) {
    failsWith(check(t, one(skill({ description }))), /description is empty/);
  }
  for (const description of ['|2-', '"a\\nb"']) {
    failsWith(check(t, one(skill({ description }))), /description is more than one line/);
  }
  for (const description of ['null', '[a]', '"abc', 'Use: when testing', 'Use when #1 #2']) {
    failsWith(check(t, one(skill({ description }))), /description is not a/);
  }
  assert.deepEqual(check(t, one(skill({ description: '"Use: when testing, \\"quoted\\" too"' }))), []);
  failsWith(check(t, one('---\nname: one-skill\n---\n\nText.\n')), /has no description/);
  assert.deepEqual(check(t, one(skill({ description: 'x'.repeat(300) }))), []);
  failsWith(check(t, one(skill({ description: 'x'.repeat(301) }))), /301 characters/);
  failsWith(check(t, one(skill({ description: 'Use when\n  testing.' }))), /description runs over more than one line/);
  assert.ok(check(t, one(skill({ description: '>\n  Use when testing.' }))).length > 0);
});

test('fails on a body that is empty or above 64 KiB', (t) => {
  failsWith(check(t, one(skill({ body: '' }))), /no text below the frontmatter/);
  failsWith(check(t, one(skill({ body: 'x'.repeat(65 * 1024) }))), /at most 65536 are allowed/);
});

test('fails on a reference to superpowers', (t) => {
  failsWith(check(t, one(skill({ body: 'Use superpowers:brainstorming.\n' }))), /L6: refers to a "superpowers:" skill/);
});

test('fails on a tool that only one CLI has', (t) => {
  const bodies = [
    ...CLI_TOOLS.map((n) => `Call ${n}.`),
    ...CLI_TOOLS_AMBIGUOUS.flatMap((n) => [`Use \`${n}\`.`, `Use the ${n} tool.`]),
    'Use `Bash(git status)`.', 'Use the Read and Edit tools.', 'Use the **Read** tool.', 'Call mcp__github__get_me.',
  ];
  for (const body of bodies) {
    failsWith(check(t, one(skill({ body }))), /a tool of one CLI/);
  }
});

test('fails when a skill names another skill of the pack', (t) => {
  const pack = { name: 'p', license: 'MIT', skills: ['skills/one-skill', 'skills/two-skill', 'skills/review'] };
  const run = (body) =>
    check(t, {
      pack,
      files: {
        'skills/one-skill/SKILL.md': skill({ body }),
        'skills/two-skill/SKILL.md': skill({ name: 'two-skill' }),
        'skills/review/SKILL.md': skill({ name: 'review' }),
      },
    });
  for (const body of ['Then use two-skill.', 'Two-Skill comes next.', 'Use _two-skill_.']) {
    failsWith(run(body), /names the skill "two-skill"/);
  }
  for (const body of ['Use `review`.', 'Use the review skill.']) {
    failsWith(run(body), /names the skill "review"/);
  }
  assert.deepEqual(run('Ask for a review of two-skilled work.'), []);
});

test('fails on metadata that is not one level of strings', (t) => {
  const meta = (extra) => check(t, one(skill({ extra })));
  failsWith(meta('metadata: foo\n'), /metadata must be a list/);
  failsWith(meta('metadata:\n'), /metadata is empty/);
  failsWith(meta('metadata:\n  a: x\n  a: y\n'), /"a" appears twice/);
  failsWith(meta('metadata:\n  - a\n'), /not "key: value" on one level/);
  failsWith(meta('metadata:\n  a: x\n    b: y\n'), /not "key: value" on one level/);
  for (const value of ['1', 'true', '[a, b]', '{a: b}']) {
    failsWith(meta(`metadata:\n  v: ${value}\n`), /metadata "v" is not a/);
  }
});

test('fails on frontmatter lines that are broken or double', (t) => {
  failsWith(check(t, one(skill({ extra: 'just text\n' }))), /line "just text" is not "key: value"/);
  failsWith(check(t, one(skill({ extra: 'license: MIT\nlicense: MIT\n' }))), /key "license" appears twice/);
  failsWith(check(t, one(skill({ extra: 'license:\n' }))), /license is empty/);
});

test('reports a folder name that is not allowed, and does not crash on it', (t) => {
  const pack = { name: 'p', license: 'MIT', skills: ['skills/one-skill', 'skills/c++-x'] };
  const files = { 'skills/one-skill/SKILL.md': skill(), 'skills/c++-x/SKILL.md': skill({ name: 'c++-x' }) };
  failsWith(check(t, { files, pack }), /may use only a-z/);
});

test('reports a SKILL.md that is a folder', (t) => {
  failsWith(check(t, { files: { 'skills/one-skill/SKILL.md/x': '' } }), /has no SKILL\.md/);
});

test('checks extras when they are there', (t) => {
  const pack = (extras) => ({ pack: { name: 'p', license: 'MIT', skills: ['skills/one-skill'], extras } });
  assert.deepEqual(check(t, pack({ 'claude-code': ['hooks/hooks.json'] })), []);
  for (const extras of [5, [], null, { a: 'x' }, { a: [1] }]) {
    failsWith(check(t, pack(extras)), /"extras" must be/);
  }
});

test('check:conventions fails when a listed skill is not portable', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'conventions-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of ['scripts', 'skillpack.json', 'plugins/project-orchestration', 'plugins/disciplines']) {
    cpSync(join(repo, path), join(root, path), { recursive: true });
  }
  const run = () => spawnSync(process.execPath, [join(root, 'scripts/check-conventions.mjs')], { encoding: 'utf8' });
  assert.equal(run().status, 0, run().stderr);
  const [folder] = checkSkillpack(root).skills;
  writeFileSync(join(root, folder, 'notes.md'), 'x');
  const broken = run();
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /notes\.md/);
});
