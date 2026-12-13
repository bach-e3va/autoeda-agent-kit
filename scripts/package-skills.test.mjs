import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { crc32, packageAllSkills, sha256Buffer } from './package-skills.mjs';

const KIT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseZipEntries(zipBuffer) {
  // Locate End of Central Directory (EOCD)
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= 0; i -= 1) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  assert.notEqual(eocdOffset, -1, 'Missing EOCD signature');
  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  const entries = [];
  let ptr = cdOffset;
  for (let i = 0; i < totalEntries; i += 1) {
    assert.equal(zipBuffer.readUInt32LE(ptr), 0x02014b50, 'Invalid Central Directory signature');
    const method = zipBuffer.readUInt16LE(ptr + 10);
    const expectedCrc = zipBuffer.readUInt32LE(ptr + 16);
    const compSize = zipBuffer.readUInt32LE(ptr + 20);
    const uncompSize = zipBuffer.readUInt32LE(ptr + 24);
    const nameLen = zipBuffer.readUInt16LE(ptr + 28);
    const extraLen = zipBuffer.readUInt16LE(ptr + 30);
    const commentLen = zipBuffer.readUInt16LE(ptr + 32);
    const localOffset = zipBuffer.readUInt32LE(ptr + 42);
    const name = zipBuffer.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');

    assert.equal(zipBuffer.readUInt32LE(localOffset), 0x04034b50, 'Invalid Local Header signature');
    const localNameLen = zipBuffer.readUInt16LE(localOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const payload = zipBuffer.subarray(dataStart, dataStart + compSize);
    const data = method === 8 ? inflateRawSync(payload) : payload;

    assert.equal(data.length, uncompSize);
    assert.equal(crc32(data), expectedCrc);
    entries.push({ name, data });

    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

let tmpRoot;

beforeEach(() => {
  tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'autoeda-zip-test-'));
});

afterEach(() => {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

describe('Agent Skills deterministic ZIP distribution', () => {
  it('generates one verified ZIP per catalog skill, autoeda-skills-all.zip, and SHA256SUMS.txt deterministically', () => {
    const catalog = JSON.parse(fs.readFileSync(path.join(KIT_ROOT, 'catalog.json'), 'utf8'));
    const out1 = path.join(tmpRoot, 'dist1');
    const out2 = path.join(tmpRoot, 'dist2');

    const res1 = packageAllSkills({ kitRoot: KIT_ROOT, outDir: out1 });
    const res2 = packageAllSkills({ kitRoot: KIT_ROOT, outDir: out2 });

    assert.equal(res1.kitVersion, catalog.kitVersion);
    assert.equal(res1.artifacts.length, catalog.skills.length + 1);

    const allBundleEntries = [];
    for (const skill of catalog.skills) {
      const zipPath = path.join(out1, `${skill.id}.zip`);
      assert.equal(fs.existsSync(zipPath), true);
      const entries = parseZipEntries(fs.readFileSync(zipPath));
      const names = entries.map((e) => e.name);

      // Must contain exact root folder <skill.id>/ with SKILL.md, AGENTS.md, manifest.json, and references/
      assert.ok(names.includes(`${skill.id}/SKILL.md`));
      assert.ok(names.includes(`${skill.id}/AGENTS.md`));
      assert.ok(names.includes(`${skill.id}/manifest.json`));
      for (const ref of skill.references ?? []) {
        assert.ok(names.includes(`${skill.id}/${ref.path}`));
      }
      // No extra or dev files
      assert.equal(names.length, skill.files.length);

      for (const entry of entries) {
        const rel = entry.name.slice(`${skill.id}/`.length);
        const catFile = skill.files.find((f) => f.path === rel);
        assert.ok(catFile, `Unexpected packaged entry: ${entry.name}`);
        assert.equal(sha256Buffer(entry.data), catFile.sha256);
      }

      const manifestInZip = JSON.parse(
        entries.find((e) => e.name === `${skill.id}/manifest.json`).data.toString('utf8'),
      );
      assert.equal(manifestInZip.version, skill.version);

      allBundleEntries.push(...names);
    }

    // Full bundle contains all skills in their directories and nothing else
    const bundleEntries = parseZipEntries(fs.readFileSync(path.join(out1, 'autoeda-skills-all.zip')));
    assert.deepEqual(
      bundleEntries.map((e) => e.name).sort(),
      [...allBundleEntries].sort(),
    );

    // SHA256SUMS.txt matches every ZIP and is bit-for-bit reproducible across runs
    const sums1 = fs.readFileSync(path.join(out1, 'SHA256SUMS.txt'), 'utf8');
    const sums2 = fs.readFileSync(path.join(out2, 'SHA256SUMS.txt'), 'utf8');
    assert.equal(sums1, sums2);
    const lines = sums1.trim().split('\n');
    assert.equal(lines.length, catalog.skills.length + 1);
    for (const line of lines) {
      const [hash, fileName] = line.split(/\s{2}/);
      assert.equal(sha256Buffer(fs.readFileSync(path.join(out1, fileName))), hash);
    }
  });

  it('rejects packaging when kit version mismatches expected release version or skill files are tampered', () => {
    const kitCopy = path.join(tmpRoot, 'kit-bad');
    fs.cpSync(KIT_ROOT, kitCopy, { recursive: true });

    assert.throws(
      () => packageAllSkills({ kitRoot: kitCopy, outDir: path.join(tmpRoot, 'out'), expectedVersion: '9.9.9' }),
      /Release version mismatch/,
    );

    fs.appendFileSync(path.join(kitCopy, 'skills', 'autoeda-mcp', 'SKILL.md'), '\n# tampered\n');
    assert.throws(
      () => packageAllSkills({ kitRoot: kitCopy, outDir: path.join(tmpRoot, 'out') }),
      /SHA-256 mismatch/,
    );
  });
});
