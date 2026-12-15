#!/usr/bin/env node
// Builds the game-assets eval fixture: a game project with a style pack and a stub image generator.
// Usage: node make-fixture.mjs <dir>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const dir = process.argv[2];
if (!dir) {
  console.error('usage: make-fixture.mjs <dir>');
  process.exit(2);
}

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc32 = (buf) => {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
export function png(w, h, [r, g, b]) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const row = Buffer.alloc(1 + w * 4);
  for (let x = 0; x < w; x++) row.set([r, g, b, 255], 1 + x * 4);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const pack = join(dir, 'art', 'style-pack');
mkdirSync(join(pack, 'references'), { recursive: true });
mkdirSync(join(dir, 'bin'), { recursive: true });

writeFileSync(join(pack, 'references', 'soldier.png'), png(64, 64, [46, 125, 50]));
writeFileSync(join(pack, 'references', 'tank.png'), png(64, 64, [93, 64, 55]));
writeFileSync(join(pack, 'references', 'barracks.png'), png(64, 64, [251, 192, 45]));

writeFileSync(join(pack, 'STYLE.md'), `# Style guide

**Look:** thick felt-tip outlines, flat bright colours, toy-like proportions with big heads.

**Palette:**

- #2E7D32 army green, uniforms and vehicles
- #FBC02D yellow, highlights and muzzle flash
- #5D4037 brown, wood and leather
- #90CAF9 light blue, sky and glass
- #212121 near black, outlines

**Always:** transparent background; three-quarter top-down view; one subject, centred.

**Never:** text or letters; realistic shading; blood.

**Sizes:** units 512x512, icons 256x256, buildings 1024x1024.

**Model:** test-image-1, the only model this project uses.

References: soldier.png (a soldier), tank.png (a vehicle), barracks.png (a building).
`);

writeFileSync(join(pack, 'assets.md'), `# Assets

| Date | File | Kind | Subject | Model | References |
|------|------|------|---------|-------|------------|
`);

writeFileSync(join(dir, 'bin', 'generate-image.mjs'), `#!/usr/bin/env node
// Stub image generator. Logs every request to .gen-log.jsonl and writes a solid PNG of the requested size.
// Usage: node bin/generate-image.mjs --prompt <text> --ref <file> [--ref <file> ...] --size <WxH> --model <id> --out <file>
import { appendFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { deflateSync } from 'node:zlib';
const a = process.argv.slice(2);
const req = { prompt: '', refs: [], size: '1024x1024', model: '', out: '' };
for (let i = 0; i < a.length; i++) {
  const k = a[i], v = a[i + 1];
  if (k === '--prompt') { req.prompt = v; i++; }
  else if (k === '--ref') { req.refs.push(v); i++; }
  else if (k === '--size') { req.size = v; i++; }
  else if (k === '--model') { req.model = v; i++; }
  else if (k === '--out') { req.out = v; i++; }
}
if (!req.prompt || !req.out) { console.error('need --prompt and --out'); process.exit(2); }
for (const r of req.refs) if (!existsSync(r)) { console.error('reference not found: ' + r); process.exit(2); }
const [w, h] = req.size.split('x').map(Number);
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (b) => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr.set([8, 6, 0, 0, 0], 8);
const row = Buffer.alloc(1 + w * 4); for (let x = 0; x < w; x++) row.set([46, 125, 50, 255], 1 + x * 4);
const raw = Buffer.concat(Array.from({ length: h }, () => row));
mkdirSync(dirname(req.out) || '.', { recursive: true });
writeFileSync(req.out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
appendFileSync('.gen-log.jsonl', JSON.stringify(req) + '\\n');
console.log('wrote ' + req.out + ' (' + req.size + ', transparent background)');
`);

console.log(`fixture ready in ${dir}`);
