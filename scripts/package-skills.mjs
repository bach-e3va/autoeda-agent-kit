import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT_DIR = path.join(ROOT_DIR, 'dist', 'skills');

// Standard IEEE 802.3 CRC-32 lookup table for PKZIP headers
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

export function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function sha256Buffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function encodeDosDateTime(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate ?? ''));
  const year = match ? Math.max(1980, Number.parseInt(match[1], 10)) : 2026;
  const month = match ? Number.parseInt(match[2], 10) : 1;
  const day = match ? Number.parseInt(match[3], 10) : 1;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  const dosTime = 0; // 00:00:00 UTC for deterministic reproducibility
  return { dosTime, dosDate };
}

/**
 * Builds a deterministic, reproducible PKZIP archive from sorted { name, data } entries.
 * Uses UTF-8 filenames, fixed DOS timestamps from catalog metadata, and zlib raw deflate.
 */
export function buildDeterministicZip(entries, isoDate = '2026-01-01') {
  const sorted = [...entries].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const { dosTime, dosDate } = encodeDosDateTime(isoDate);
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of sorted) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const rawData = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
    const compressed = deflateRawSync(rawData, { level: 9 });
    const useDeflate = compressed.length < rawData.length;
    const method = useDeflate ? 8 : 0;
    const payload = useDeflate ? compressed : rawData;
    const crc = crc32(rawData);

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed: 2.0
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra len

    localParts.push(localHeader, nameBuf, payload);

    // Central directory header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE((3 << 8) | 20, 4); // UNIX creator, 2.0
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra len
    centralHeader.writeUInt16LE(0, 32); // comment len
    centralHeader.writeUInt16LE(0, 34); // disk start
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE((0o100644 << 16) >>> 0, 38); // rw-r--r--
    centralHeader.writeUInt32LE(offset >>> 0, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(sorted.length, 8);
  eocd.writeUInt16LE(sorted.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset >>> 0, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function collectVerifiedSkillEntries(kitRoot, skill) {
  const skillDir = path.join(kitRoot, 'skills', skill.id);
  const manifestPath = path.join(skillDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing manifest.json for skill '${skill.id}'`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.id !== skill.id || manifest.version !== skill.version) {
    throw new Error(
      `Manifest mismatch for '${skill.id}': manifest(${manifest.id}@${manifest.version}) != catalog(${skill.id}@${skill.version})`,
    );
  }

  const expectedPaths = new Set([
    'SKILL.md',
    'AGENTS.md',
    'manifest.json',
    ...(manifest.references ?? []),
    ...(manifest.files ?? []),
  ]);

  const entries = [];
  for (const relPath of [...expectedPaths].sort()) {
    const normalizedRel = relPath.replace(/\\/g, '/');
    const catalogFile = (skill.files ?? []).find((f) => f.path === normalizedRel);
    if (!catalogFile) {
      throw new Error(`File '${skill.id}/${normalizedRel}' is not declared in catalog.json`);
    }
    const absPath = path.join(skillDir, normalizedRel);
    if (!fs.existsSync(absPath)) {
      throw new Error(`Missing declared skill file '${skill.id}/${normalizedRel}'`);
    }
    const data = fs.readFileSync(absPath);
    const actualHash = sha256Buffer(data);
    if (actualHash !== catalogFile.sha256) {
      throw new Error(
        `SHA-256 mismatch for '${skill.id}/${normalizedRel}': expected ${catalogFile.sha256}, got ${actualHash}`,
      );
    }
    entries.push({
      name: `${skill.id}/${normalizedRel}`,
      relPath: normalizedRel,
      sha256: actualHash,
      data,
    });
  }

  return entries;
}

export function packageAllSkills({
  kitRoot = ROOT_DIR,
  outDir = DEFAULT_OUT_DIR,
  expectedVersion,
} = {}) {
  const pkg = JSON.parse(fs.readFileSync(path.join(kitRoot, 'package.json'), 'utf8'));
  const catalog = JSON.parse(fs.readFileSync(path.join(kitRoot, 'catalog.json'), 'utf8'));

  if (catalog.kitVersion !== pkg.version) {
    throw new Error(
      `Version mismatch: package.json (${pkg.version}) != catalog.json (${catalog.kitVersion})`,
    );
  }
  if (expectedVersion && catalog.kitVersion !== expectedVersion) {
    throw new Error(
      `Release version mismatch: expected ${expectedVersion}, catalog has ${catalog.kitVersion}`,
    );
  }
  if (!Array.isArray(catalog.skills) || catalog.skills.length === 0) {
    throw new Error('catalog.json contains no skills to package');
  }

  fs.mkdirSync(outDir, { recursive: true });
  const allEntries = [];
  const artifacts = [];

  for (const skill of catalog.skills) {
    const entries = collectVerifiedSkillEntries(kitRoot, skill);
    allEntries.push(...entries);

    const zipBuf = buildDeterministicZip(entries, catalog.updatedAt);
    const fileName = `${skill.id}.zip`;
    const zipPath = path.join(outDir, fileName);
    fs.writeFileSync(zipPath, zipBuf);

    artifacts.push({
      fileName,
      path: zipPath,
      skillId: skill.id,
      version: skill.version,
      files: entries.map((e) => e.name),
      bytes: zipBuf.byteLength,
      sha256: sha256Buffer(zipBuf),
    });
  }

  const bundleBuf = buildDeterministicZip(allEntries, catalog.updatedAt);
  const bundleName = 'autoeda-skills-all.zip';
  const bundlePath = path.join(outDir, bundleName);
  fs.writeFileSync(bundlePath, bundleBuf);
  artifacts.push({
    fileName: bundleName,
    path: bundlePath,
    skillId: null,
    version: catalog.kitVersion,
    files: allEntries.map((e) => e.name),
    bytes: bundleBuf.byteLength,
    sha256: sha256Buffer(bundleBuf),
  });

  const checksumLines = [...artifacts]
    .sort((a, b) => (a.fileName < b.fileName ? -1 : a.fileName > b.fileName ? 1 : 0))
    .map((a) => `${a.sha256}  ${a.fileName}`);
  const checksumsPath = path.join(outDir, 'SHA256SUMS.txt');
  fs.writeFileSync(checksumsPath, `${checksumLines.join('\n')}\n`, 'utf8');

  return {
    kitVersion: catalog.kitVersion,
    outDir,
    artifacts,
    checksumsPath,
  };
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--out' && argv[i + 1]) {
      opts.outDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--expected-version' && argv[i + 1]) {
      opts.expectedVersion = argv[i + 1].replace(/^v/, '');
      i += 1;
    } else if (argv[i] === '--json') {
      opts.json = true;
    }
  }
  return opts;
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  const result = packageAllSkills(opts);
  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          kitVersion: result.kitVersion,
          outDir: result.outDir,
          checksumsPath: result.checksumsPath,
          artifacts: result.artifacts.map(({ fileName, skillId, version, bytes, sha256 }) => ({
            fileName,
            skillId,
            version,
            bytes,
            sha256,
          })),
        },
        null,
        2,
      ),
    );
  } else {
    console.log(
      `Packaged ${result.artifacts.length} skill ZIP assets for kit v${result.kitVersion} -> ${result.outDir}`,
    );
  }
}
