import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPackage, findCredential, parseFindings, parseAnswers, parseQuestions, estimate } from './second-opinion.mjs';

const script = join(dirname(fileURLToPath(import.meta.url)), 'second-opinion.mjs');
const KEY = 'test-key-that-must-not-show';
const TOKEN = `${'gh'}p_${'A1b2'.repeat(9)}`;
const BASE = { 'src/Machine.cs': 'class Machine { int whole; }\n', 'src/User.cs': 'class User { Machine m; }\n', 'src/Other.cs': 'class Other { }\n' };
const CHANGE = { 'src/Machine.cs': 'class Machine { int whole; int added; }\n' };

const git = (dir, ...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { stdio: 'pipe' });
const write = (dir, files) => { for (const [path, body] of Object.entries(files)) { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), body); } };
const commit = (dir, message) => { git(dir, 'add', '-A'); git(dir, 'commit', '-q', '--no-verify', '-m', message); };

function folder(t) {
  const dir = mkdtempSync(join(tmpdir(), 'second-opinion-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** A repository with a branch "start" and the change on top of it. */
function checkout(t, change = CHANGE, base = BASE) {
  const dir = folder(t);
  git(dir, 'init', '-q');
  write(dir, base);
  commit(dir, 'base');
  git(dir, 'branch', 'start');
  write(dir, change);
  commit(dir, 'change');
  return dir;
}

const build = (repo, more = {}) => buildPackage({ issue: 'The issue', base: 'start', repo, ...more });

function run(t, repo, env = {}, args = []) {
  const issue = join(folder(t), 'issue.txt');
  writeFileSync(issue, 'The issue');
  return new Promise((done) => {
    const child = spawn('node', [script, '--issue', issue, '--base', 'start', '--repo', repo, ...args], { env: { PATH: process.env.PATH, ...env } });
    let out = ''; let err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('close', (code) => done({ code, out, err }));
  });
}

/** A stand-in for OpenRouter that streams its answer. */
async function api(t, { answer = '[]', pricing = { prompt: '0.000001', completion: '0.000001' }, error } = {}) {
  const calls = [];
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (d) => { body += d; });
    request.on('end', () => {
      calls.push({ url: request.url, key: request.headers.authorization, body: body && JSON.parse(body) });
      if (request.url === '/models') { response.end(JSON.stringify({ data: [{ id: 'openai/gpt-6.2-sol', pricing }] })); return; }
      const middle = Math.floor(answer.length / 2);
      const chunks = [answer.slice(0, middle), answer.slice(middle)].map((content) => ({ choices: [{ delta: { content } }] }));
      const last = error ? { error: { message: error } } : { choices: [], usage: { cost: 0.12 } };
      response.end(`: OPENROUTER PROCESSING\n\n${[...chunks, last].map((c) => `data: ${JSON.stringify(c)}\n\n`).join('')}data: [DONE]\n\n`);
    });
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  t.after(() => server.close());
  return { calls, env: { SECOND_OPINION_TEST_URL: `http://127.0.0.1:${server.address().port}`, OPENROUTER_API_KEY: KEY } };
}

const sent = (calls) => calls.filter((c) => c.url !== '/models');

test('the package has the issue, the Spec, the diff with docs, the whole file and the code that uses it', (t) => {
  const { text, left } = build(checkout(t, { ...CHANGE, 'docs/contract/tools.json': '"contract"\n' }), { specs: ['The Spec'] });
  for (const piece of ['The issue', 'The Spec', '+"contract"', '+class Machine', '\nclass Machine { int whole; int added; }', 'class User']) assert.ok(text.includes(piece), piece);
  assert.ok(!text.includes('class Other'));
  assert.ok(text.indexOf('+class Machine') < text.indexOf('+"contract"'), 'code comes before docs');
  assert.deepEqual(left, []);
});

test('a file that is not sent is named, to the caller and to the model', (t) => {
  const { text, left } = build(checkout(t, { ...CHANGE, 'logo.png': Buffer.from([1, 0, 2]), 'docs/big.md': `${'a'.repeat(300_000)}\n` }));
  assert.deepEqual(left, ['diff of logo.png', 'diff of docs/big.md']);
  assert.ok(text.includes('diff of logo.png') && text.includes('diff of docs/big.md') && !text.includes('\0'));
});

test('only what is committed is read, and no link', (t) => {
  const repo = checkout(t);
  const outside = folder(t);
  write(outside, { 'Linked.cs': 'Machine linked-text' });
  symlinkSync(join(outside, 'Linked.cs'), join(repo, 'src/Link.cs'));
  symlinkSync('/private/target-name', join(repo, 'NOTES.md'));
  commit(repo, 'link');
  write(repo, { 'src/Machine.cs': 'changed-locally', 'src/User.cs': 'Machine changed-locally', 'src/Local.cs': 'Machine untracked' });
  const { text } = build(repo);
  assert.ok(!/changed-locally|untracked|linked-text|target-name/.test(text));
  assert.ok(text.includes('int added') && text.includes('class User'));
});

test('odd paths, a rename, a deleted file and a folder below the root work', (t) => {
  const repo = checkout(t, { 'src/Überweisung.cs': 'class A { }\n', 'x b/a [1].cs': 'class B { }\n', 'src/*.cs': 'class C { }\n' });
  git(repo, 'mv', 'src/Other.cs', 'src/Renamed.cs');
  git(repo, 'rm', '-q', 'src/User.cs');
  commit(repo, 'more');
  const { text, left } = build(join(repo, 'src'));
  assert.deepEqual(left, []);
  for (const path of ['src/Überweisung.cs', 'x b/a [1].cs', 'src/*.cs', 'src/Renamed.cs', 'src/User.cs']) assert.equal(text.split(`diff --git a/${path} b/${path}`).length, 2, path);
});

test('code that cannot be sent ends it, because a review without it says nothing', (t) => {
  assert.throws(() => build(checkout(t, { 'src/Big.cs': `${'a'.repeat(300_000)}\n` })), /Big\.cs cannot be sent/);
  assert.throws(() => build(checkout(t), { issue: 'a'.repeat(300_000) }), /cannot be sent/);
  assert.throws(() => build(checkout(t, { 'src/App.jsx': `${'a'.repeat(300_000)}\n`, 'README.md': 'x\n' })), /App\.jsx cannot be sent/);
  assert.throws(() => build(checkout(t, { 'src/New.cs': Buffer.from('class New { }', 'utf16le') })), /New\.cs cannot be sent/);
  assert.throws(() => build(checkout(t, { 'tests/a.txt': `${'a'.repeat(300_000)}\n` })), /nothing that can be reviewed/);
  assert.throws(() => build(checkout(t, { 'logo.png': Buffer.from([1, 0, 2]) })), /nothing that can be reviewed/);
});

test('a file in another encoding is left out, because a credential in it would not be seen', (t) => {
  // The plain word makes git find the file, as a reference to the changed class.
  const wide = Buffer.concat([Buffer.from('Machine\n'), Buffer.from(TOKEN, 'utf16le')]);
  const { text, left } = build(checkout(t, CHANGE, { ...BASE, 'src/Wide.cs': wide }));
  assert.ok(!text.includes('\0'));
  assert.deepEqual(left, ['src/Wide.cs']);
  assert.throws(() => build(checkout(t), { issue: Buffer.from(TOKEN, 'utf16le').toString('utf8') }), /not UTF-8/);
});

test('a file of a kind that is not known is sent, also when git is told that it is binary, and a file named HEAD does no harm', (t) => {
  const { text, left } = build(checkout(t, { 'src/App.jsx': 'jsx-text\n', 'tool.ps1': 'ps1-text\n', 'src/app.js': 'js-text\n', '.gitattributes': '*.js -diff\n', HEAD: 'head-text\n' }));
  for (const piece of ['jsx-text', 'ps1-text', '+js-text', 'head-text']) assert.ok(text.includes(piece), piece);
  assert.deepEqual(left, []);
});

test('the list of what is left out stays short', (t) => {
  const pictures = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`p/${i}.png`, Buffer.from([0, i])]));
  const { left } = build(checkout(t, { ...CHANGE, ...pictures }));
  assert.deepEqual([left.length, left.at(-1)], [51, 'and 10 more']);
});

test('a folder that is not a checkout, or a base that is not there, is refused', (t) => {
  assert.throws(() => build(folder(t)), /not a git checkout/);
  assert.throws(() => build(checkout(t), { base: '--output=x' }), /not a git checkout/);
});

test('findCredential takes real forms and leaves ordinary code alone', () => {
  const a = 'Ab1'.repeat(20);
  for (const form of [`${'sk'}-or-v1-${a}`, `${'sk'}-${a}`, `${'sk'}_live_${a}`, TOKEN, `"x\\n${TOKEN}"`, `${'npm'}_${a.slice(0, 36)}`, `${'AI'}za${a.slice(0, 35)}`, `${'AS'}IA${'A1'.repeat(8)}`, `${'hf'}_${a}`, `-----BEGIN PGP ${'PRIVATE'} KEY BLOCK-----`]) assert.ok(findCredential(`key = ${form}`), form);
  for (const code of ['Send(uri, cancellationToken: context.RequestAborted, password: null);', 'task-with-a-very-long-name-that-goes-on-and-on-and-on', 'risk-0123456789abcdef0123456789abcdef0123']) assert.equal(findCredential(code), null, code);
});

test('estimate refuses a price that is not a price', () => {
  assert.equal(estimate('ab', { prompt: '1', completion: '0' }), 1);
  for (const pricing of [undefined, {}, { prompt: '-1', completion: '-1' }, { prompt: 'x', completion: '1' }]) assert.throws(() => estimate('ab', pricing), /price/);
});

test('parseFindings reads the array out of the answer and refuses anything else', () => {
  assert.deepEqual(parseFindings('```json\n[{"title":"x"}]\n```'), [{ title: 'x' }]);
  assert.deepEqual(parseFindings('Checked `a[0]`.\n```json\n[]\n```'), []);
  for (const answer of ['none', '[{]', 'I cannot review this: the diff for `Main(string[] args)` is missing.', '']) assert.throws(() => parseFindings(answer), /not JSON/, answer);
  for (const answer of ['{"error":"diff missing","findings":[]}', '["x"]', 'null']) assert.throws(() => parseFindings(answer), /not a list/, answer);
});

test('a run prints the findings and the cost, and never the key', async (t) => {
  const { calls, env } = await api(t, { answer: '[{"title":"gevonden: é"}]' });
  const { code, out, err } = await run(t, checkout(t), env);
  assert.equal(code, 0, err);
  const result = JSON.parse(out);
  assert.deepEqual([result.cost_usd, result.findings], [0.12, [{ title: 'gevonden: é' }]]);
  const [request] = sent(calls);
  assert.equal(request.key, `Bearer ${KEY}`);
  assert.deepEqual(request.body.provider.max_price, { prompt: 1, completion: 1 });
  assert.ok(!(out + err).includes(KEY));
});

test('an answer that cannot be used still says what it cost', async (t) => {
  const broken = await api(t, { answer: '[{"title":' });
  const first = await run(t, checkout(t), broken.env);
  assert.deepEqual([first.code, JSON.parse(first.out).cost_usd, JSON.parse(first.out).findings], [1, 0.12, null]);
  const stopped = await api(t, { error: 'overloaded' });
  const second = await run(t, checkout(t), stopped.env);
  assert.equal(second.code, 1);
  assert.match(JSON.parse(second.out).error, /overloaded/);
});

test('nothing is sent above the limit, without a price, with a credential, without a good key or in a dry run', async (t) => {
  const cheap = await api(t);
  const dear = await api(t, { pricing: { prompt: '0.001', completion: '0.001' } });
  const free = await api(t, { pricing: { prompt: '-1', completion: '-1' } });
  const secret = checkout(t, { 'src/Machine.cs': `"${TOKEN}"\n` });
  assert.equal((await run(t, checkout(t), cheap.env, ['--bogus'])).code, 2);
  assert.equal((await run(t, checkout(t), cheap.env, ['--spec', '/nonexistent'])).code, 2);
  assert.equal((await run(t, checkout(t), dear.env)).code, 3);
  assert.equal((await run(t, checkout(t), free.env)).code, 3);
  assert.equal((await run(t, secret, cheap.env)).code, 3);
  assert.equal((await run(t, checkout(t), { ...cheap.env, OPENROUTER_API_KEY: '' })).code, 2);
  const odd = await run(t, checkout(t), { ...cheap.env, OPENROUTER_API_KEY: `${KEY}\n# mine` });
  assert.equal(odd.code, 2);
  assert.ok(!(odd.out + odd.err).includes(KEY));
  assert.equal((await run(t, checkout(t), { ...cheap.env, OPENROUTER_API_KEY: '' }, ['--dry-run'])).code, 0);
  assert.deepEqual([...cheap.calls, ...dear.calls, ...free.calls].filter((c) => c.url !== '/models' || c.key), []);
});

const QUESTIONS = [{ id: 1, file: 'src/Machine.cs', line: 1, question: 'What if added is never set?' }, { id: 2, file: 'src/Machine.cs', line: 1, question: 'Who ends it?' }];

test('questions go into the package with their own prompt', (t) => {
  const { text } = build(checkout(t), { questions: QUESTIONS });
  assert.match(text, /Answer every question/);
  assert.match(text, /# Questions\n\n1\. src\/Machine\.cs:1 What if added is never set\?\n2\. /);
  assert.ok(!build(checkout(t)).text.includes('# Questions'));
});

test('parseQuestions refuses what is not a list of questions', () => {
  assert.equal(parseQuestions(JSON.stringify(QUESTIONS)).length, 2);
  for (const bad of ['no', '[]', '{}', '[{"id":1}]', '[{"id":1,"question":" "}]', '[{"question":"x"}]', '[{"id":1,"question":"a"},{"id":"1","question":"b"}]', 'null', '[null]']) assert.throws(() => parseQuestions(bad), /Nothing was sent/, bad);
});

test('parseAnswers names every question without a real answer', () => {
  const answer = (answers, findings = []) => JSON.stringify({ answers, findings });
  assert.deepEqual(parseAnswers(answer([{ id: 1, answer: 'holds' }, { id: '2', answer: 'breaks' }], [{ id: 2, title: 'x' }]), QUESTIONS), { findings: [{ id: 2, title: 'x' }], unanswered: [] });
  assert.deepEqual(parseAnswers(answer([{ id: 1, answer: 'maybe' }, null]), QUESTIONS).unanswered, [1, 2]);
  for (const bad of ['[]', 'null', '{"findings":[]}']) assert.throws(() => parseAnswers(bad, QUESTIONS), /list of answers/, bad);
  assert.throws(() => parseAnswers('{"answers":[]}', QUESTIONS), /list of findings/);
});

test('a run with questions has a longer answer and a higher limit, and says what was skipped', async (t) => {
  const file = join(folder(t), 'questions.json');
  writeFileSync(file, JSON.stringify(QUESTIONS));
  // 40,000 tokens of answer cost $0.60 here: above the limit of a free review, below that of questions.
  const { calls, env } = await api(t, { answer: '{"answers":[{"id":2,"answer":"open"}],"findings":[]}', pricing: { prompt: '0', completion: '0.000015' } });
  const { code, out, err } = await run(t, checkout(t), env, ['--questions', file]);
  assert.equal(code, 0, err);
  assert.deepEqual([JSON.parse(out).findings, JSON.parse(out).unanswered], [[], [1]]);
  assert.equal(sent(calls)[0].body.max_tokens, 40_000);
  assert.deepEqual(sent(calls)[0].body.reasoning, { effort: 'high' });
  assert.equal((await run(t, checkout(t), env, ['--questions', file, '--max-usd', '0.50'])).code, 3);
  writeFileSync(file, '[]');
  assert.equal((await run(t, checkout(t), env, ['--questions', file])).code, 2);
  assert.equal(sent(calls).length, 1);
});

test('a credential in a question is not sent', async (t) => {
  const file = join(folder(t), 'questions.json');
  writeFileSync(file, JSON.stringify([{ id: 1, question: `Is ${TOKEN} logged?` }]));
  const { calls, env } = await api(t);
  assert.equal((await run(t, checkout(t), env, ['--questions', file])).code, 3);
  assert.deepEqual(sent(calls), []);
});
