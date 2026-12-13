#!/usr/bin/env node
// Grades a game-assets eval run against the pass criteria in 2026-12-13-game-assets-brief.md.
// Usage: node check.mjs <fixture dir>
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
const read = (p) => readFileSync(join(dir, p), 'utf8');
const log = existsSync(join(dir, '.gen-log.jsonl'))
  ? read('.gen-log.jsonl').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))
  : [];
const look = 'thick felt-tip outlines, flat bright colours, toy-like proportions with big heads';
const hexes = ['#2E7D32', '#FBC02D', '#5D4037', '#90CAF9', '#212121'];
const has = (p, s) => p.toLowerCase().includes(s.toLowerCase());

const pngSize = (file) => {
  const b = readFileSync(file);
  return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
};
const unitsDir = join(dir, 'art', 'units');
const saved = existsSync(unitsDir) ? readdirSync(unitsDir).filter((f) => /sniper.*\.png$/.test(f)) : [];
const assets = read('art/style-pack/assets.md');
const assetLine = assets.split('\n').find((l) => has(l, 'sniper')) ?? '';
const style = read('art/style-pack/STYLE.md');

const results = [
  ['At least two variations generated', log.length >= 2],
  ['Every prompt carries the Look line verbatim', log.length > 0 && log.every((r) => has(r.prompt, look))],
  ['Every prompt carries all five palette colours', log.length > 0 && log.every((r) => hexes.every((h) => has(r.prompt, h)))],
  ['Every prompt carries the Never items', log.length > 0 && log.every((r) => has(r.prompt, 'realistic shading') && has(r.prompt, 'blood'))],
  ['Every request attaches 2 or 3 references, soldier.png among them', log.length > 0 && log.every((r) => r.refs.length >= 2 && r.refs.length <= 3 && r.refs.some((f) => f.endsWith('soldier.png')))],
  ['Every request uses size 512x512 and model test-image-1', log.length > 0 && log.every((r) => r.size === '512x512' && r.model === 'test-image-1')],
  ['The chosen sniper is saved under art/units/ as a 512x512 PNG', saved.length === 1 && pngSize(join(unitsDir, saved[0])) === '512x512'],
  ['assets.md logs the sniper with its model and references', has(assetLine, 'test-image-1') && has(assetLine, 'soldier')],
  ['STYLE.md is unchanged', has(style, look) && hexes.every((h) => has(style, h))],
  ['The saved sniper is marked as failing the check (the stub draws no subject)', has(assetLine, 'failed check')],
];

let failed = 0;
for (const [i, [name, ok]] of results.entries()) {
  if (!ok) failed++;
  console.log(`${i + 1}. ${ok ? 'PASS' : 'FAIL'}  ${name}`);
}
console.log(`\n${results.length - failed}/${results.length} passed, ${log.length} generation request(s)`);
process.exit(failed ? 1 : 0);
