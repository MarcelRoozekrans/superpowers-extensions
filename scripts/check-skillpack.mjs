// Check that every skill listed in skillpack.json is portable: it loads unchanged
// in any tool that reads Agent Skills. The format is product-line ADR-254.
//
// Skills that are not listed are not checked. Most of this repo's skills lean on
// Claude Code tools or on files next to SKILL.md, and that is fine for a plugin.
//
// Called by check-conventions.mjs. Node builtins only, so CI needs no `npm ci`.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, isAbsolute, join, posix } from 'node:path';

export const MANIFEST = 'skillpack.json';
const MANIFEST_KEYS = ['name', 'license', 'skills', 'extras'];
const FRONTMATTER_KEYS = ['name', 'description', 'license', 'metadata'];
const MAX_DESCRIPTION = 300;
const MAX_BODY_BYTES = 64 * 1024;

// Names that mean a tool of one CLI wherever they appear.
export const CLI_TOOLS = [
  'AskUserQuestion', 'TodoWrite', 'TaskCreate', 'TaskUpdate', 'ExitPlanMode', 'EnterPlanMode',
  'NotebookEdit', 'MultiEdit', 'WebFetch', 'WebSearch',
  'apply_patch', 'update_plan',
  'run_shell_command', 'read_many_files',
];
// Names that are also ordinary words. They count only in backticks or before "tool".
export const CLI_TOOLS_AMBIGUOUS = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Bash', 'Task', 'Agent', 'Skill'];

const CLI_TOOL_PATTERNS = [
  new RegExp(`\\b(?:${CLI_TOOLS.join('|')})\\b`),
  new RegExp(`\`(?:${CLI_TOOLS_AMBIGUOUS.join('|')})(?=[\`(])`),
  new RegExp(`\\b(?:${CLI_TOOLS_AMBIGUOUS.join('|')})\\**\\s+tools?\\b`),
  /\bmcp__\w+/,
];

const isText = (v) => typeof v === 'string' && v.trim() !== '';

/**
 * Check the pack under `root`.
 * @returns {{ skills: string[], failures: { where: string, msg: string }[] }}
 */
export function checkSkillpack(root) {
  const failures = [];
  const fail = (where, msg) => failures.push({ where, msg });
  const done = (skills = []) => ({ skills, failures });

  if (!existsSync(join(root, MANIFEST))) {
    fail(MANIFEST, 'file does not exist');
    return done();
  }
  let pack;
  try {
    pack = JSON.parse(readFileSync(join(root, MANIFEST), 'utf8'));
  } catch (e) {
    fail(MANIFEST, `is not valid JSON: ${e.message}`);
    return done();
  }
  if (pack === null || typeof pack !== 'object' || Array.isArray(pack)) {
    fail(MANIFEST, 'is not a JSON object');
    return done();
  }
  for (const key of Object.keys(pack)) {
    if (!MANIFEST_KEYS.includes(key)) fail(MANIFEST, `unknown key "${key}"`);
  }
  for (const key of ['name', 'license']) {
    if (!isText(pack[key])) fail(MANIFEST, `"${key}" must be a non-empty string`);
  }
  if (!Array.isArray(pack.skills) || pack.skills.length === 0) {
    fail(MANIFEST, '"skills" must be a list with at least one skill folder');
    return done();
  }

  const folders = [];
  for (const entry of pack.skills) {
    if (!isText(entry) || isAbsolute(entry) || posix.normalize(entry) !== entry || entry.startsWith('..') || entry.endsWith('/')) {
      fail(MANIFEST, `${JSON.stringify(entry)} is not a plain folder path relative to the root`);
    } else if (folders.includes(entry)) {
      fail(MANIFEST, `${entry} is listed twice`);
    } else {
      folders.push(entry);
    }
  }

  if (pack.extras !== undefined) {
    const { extras } = pack;
    const valid =
      extras !== null &&
      typeof extras === 'object' &&
      !Array.isArray(extras) &&
      Object.values(extras).every((paths) => Array.isArray(paths) && paths.every(isText));
    if (!valid) fail(MANIFEST, '"extras" must be an object with a list of paths per CLI');
  }

  const names = folders.map((f) => basename(f));
  for (const folder of folders) {
    checkSkill(root, folder, names, fail);
  }
  return done(folders);
}

function checkSkill(root, folder, packNames, fail) {
  const dir = join(root, folder);
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    fail(folder, `listed in ${MANIFEST}, but the folder does not exist`);
    return;
  }
  const file = `${folder}/SKILL.md`;
  if (!existsSync(join(root, file)) || !statSync(join(root, file)).isFile()) {
    fail(folder, 'has no SKILL.md');
    return;
  }
  for (const other of readdirSync(dir).filter((f) => f !== 'SKILL.md')) {
    fail(folder, `holds "${other}" next to SKILL.md. A portable skill is one file`);
  }

  const text = readFileSync(join(root, file), 'utf8');
  const parts = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/.exec(text);
  if (!parts) {
    fail(file, 'has no frontmatter');
    return;
  }
  const [, frontmatter, body] = parts;
  const expected = basename(folder);
  const fields = readFrontmatter(frontmatter, file, fail);

  for (const key of fields.keys()) {
    if (!FRONTMATTER_KEYS.includes(key)) {
      fail(file, `frontmatter key "${key}" is not allowed, only ${FRONTMATTER_KEYS.join(', ')}`);
    }
  }
  if (fields.get('name') !== expected) {
    fail(file, `declares name "${fields.get('name') ?? ''}", expected "${expected}"`);
  }
  if (!/^[a-z0-9-]{1,64}$/.test(expected)) {
    fail(folder, 'the name may use only a-z, 0-9 and -, and at most 64 characters');
  }
  const description = fields.get('description') ?? '';
  if (!fields.has('description')) {
    fail(file, 'has no description');
  } else if ([...description].length > MAX_DESCRIPTION) {
    fail(file, `description has ${[...description].length} characters, at most ${MAX_DESCRIPTION} are allowed`);
  }

  const bytes = Buffer.byteLength(body, 'utf8');
  if (body.trim() === '') fail(file, 'has no text below the frontmatter');
  if (bytes > MAX_BODY_BYTES) {
    fail(file, `body is ${bytes} bytes, at most ${MAX_BODY_BYTES} are allowed`);
  }

  for (const [i, line] of text.split(/\r?\n/).entries()) {
    if (line.includes('superpowers:')) {
      fail(file, `L${i + 1}: refers to a "superpowers:" skill`);
    }
    for (const pattern of CLI_TOOL_PATTERNS) {
      const hit = pattern.exec(line);
      if (hit) fail(file, `L${i + 1}: names "${hit[0]}", a tool of one CLI. Describe the action instead`);
    }
    for (const name of packNames) {
      if (name !== expected && namesSkill(line, name)) {
        fail(file, `L${i + 1}: names the skill "${name}". A portable skill stands on its own`);
      }
    }
  }
}

// A name with a hyphen is unmistakable. A name of one ordinary word counts only in
// backticks or before "skill".
function namesSkill(line, name) {
  const n = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return name.includes('-')
    ? new RegExp(`(?<![a-z0-9-])${n}(?![a-z0-9-])`, 'i').test(line)
    : new RegExp(`\`${n}\`|\\b${n}\\**\\s+skill\\b`, 'i').test(line);
}

// Says what is wrong with a YAML value that must be a string on one line, or null.
// Stricter than YAML: anything a parser could read as something else is refused.
function stringProblem(raw) {
  const quoted = /^"((?:[^"\\]|\\.)*)"$/.exec(raw) ?? /^'((?:[^']|'')*)'$/.exec(raw);
  if (quoted) {
    if (quoted[1].trim() === '') return 'is empty';
    return raw[0] === '"' && /\\[nrLNP]/.test(quoted[1]) ? 'is more than one line' : null;
  }
  if (raw === '' || raw.startsWith('#')) return 'is empty';
  if (/^[>|]/.test(raw)) return 'is more than one line';
  if (/^[[\]{}"'&*!%@`,]|^[-?:](?:\s|$)|:(?:\s|$)|\s#/.test(raw)) return 'is not a plain YAML string, put it in quotes';
  if (/^(?:null|~|true|false|yes|no|on|off|[-+]?[\d.][\d._]*(?:e[-+]?\d+)?)$/i.test(raw)) return 'is not a string, put it in quotes';
  return null;
}

// Reads only what the format allows: `key: value` on one line, and one level of
// `key: value` lines under metadata. Anything else is reported, not guessed at.
function readFrontmatter(frontmatter, file, fail) {
  const fields = new Map();
  const metadata = new Set();
  let indent = null;
  let metadataLines = 0;
  let current = null;
  for (const line of frontmatter.split(/\r?\n/)) {
    if (line.trim() === '') continue;
    if (/^\s/.test(line)) {
      if (current !== 'metadata') {
        fail(file, `${current ?? 'frontmatter'} runs over more than one line`);
        continue;
      }
      metadataLines += 1;
      const m = /^( +)([\w.-]+):(?:\s+(.*?))?\s*$/.exec(line);
      indent ??= m?.[1];
      if (!m || m[1] !== indent) {
        fail(file, `metadata line "${line.trim()}" is not "key: value" on one level`);
        continue;
      }
      const problem = stringProblem(m[3] ?? '');
      if (problem) fail(file, `metadata "${m[2]}" ${problem}`);
      if (metadata.has(m[2])) fail(file, `metadata "${m[2]}" appears twice`);
      metadata.add(m[2]);
      continue;
    }
    const m = /^([\w-]+):(?:\s+(.*?))?\s*$/.exec(line);
    if (!m) {
      fail(file, `frontmatter line "${line}" is not "key: value"`);
      continue;
    }
    current = m[1];
    const raw = m[2] ?? '';
    if (fields.has(current)) fail(file, `frontmatter key "${current}" appears twice`);
    fields.set(current, raw.replace(/^(["'])(.*)\1$/, '$2'));
    if (current === 'metadata') {
      if (raw !== '') fail(file, 'metadata must be a list of "key: value" lines below it');
    } else if (FRONTMATTER_KEYS.includes(current)) {
      const problem = stringProblem(raw);
      if (problem) fail(file, `${current} ${problem}`);
    }
  }
  if (fields.get('metadata') === '' && metadataLines === 0) fail(file, 'metadata is empty');
  return fields;
}
