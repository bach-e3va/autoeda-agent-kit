import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = path.join(ROOT_DIR, 'skills');
const CATALOG_PATH = path.join(ROOT_DIR, 'catalog.json');
const PACKAGE_JSON_PATH = path.join(ROOT_DIR, 'package.json');

const MCP_URL = 'https://autoeda-api.bachencode2.workers.dev/mcp';
const DEFAULT_MCP_MIN_VERSION = '3.0.0';
const REPOSITORY_URL = 'https://github.com/bach-e3va/autoeda-agent-kit';

function compareSemver(a, b) {
  const pa = String(a)
    .trim()
    .replace(/^v/, '')
    .split('-')[0]
    .split('.')
    .map((n) => Number.parseInt(n, 10));
  const pb = String(b)
    .trim()
    .replace(/^v/, '')
    .split('-')[0]
    .split('.')
    .map((n) => Number.parseInt(n, 10));
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] ?? 0) > (pb[i] ?? 0)) return 1;
    if ((pa[i] ?? 0) < (pb[i] ?? 0)) return -1;
  }
  return 0;
}

function sha256Buffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function listSkillDirs() {
  const entries = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  const preferredOrder = [
    'autoeda-mcp',
    'autoeda-workflow',
    'autoeda-requirements',
    'autoeda-architecture',
    'autoeda-power',
    'autoeda-components',
    'autoeda-pin-assignment',
    'autoeda-cad',
    'autoeda-firmware',
    'autoeda-review',
  ];
  return entries.sort((a, b) => {
    const idxA = preferredOrder.indexOf(a);
    const idxB = preferredOrder.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b);
  });
}

export function generateCatalogObject() {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
  const kitVersion = String(pkg.version);
  const skillIds = listSkillDirs();

  const skills = skillIds.map((skillId) => {
    const skillDir = path.join(SKILLS_DIR, skillId);
    const manifestPath = path.join(skillDir, 'manifest.json');
    const skillPath = path.join(skillDir, 'SKILL.md');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const refList = Array.isArray(manifest.references) ? manifest.references : [];
    const fileList = Array.isArray(manifest.files)
      ? manifest.files
      : ['SKILL.md', 'AGENTS.md', 'manifest.json', ...refList];

    const files = fileList.map((relPath) => {
      const absPath = path.join(skillDir, relPath);
      const buf = fs.readFileSync(absPath);
      return {
        path: relPath,
        url: `skills/${skillId}/${relPath}`,
        sha256: sha256Buffer(buf),
        bytes: buf.byteLength,
      };
    });

    const references = refList.map((relPath) => {
      const absPath = path.join(skillDir, relPath);
      const buf = fs.readFileSync(absPath);
      return {
        path: relPath,
        url: `skills/${skillId}/${relPath}`,
        sha256: sha256Buffer(buf),
      };
    });

    return {
      id: manifest.id,
      name: manifest.name,
      ...(manifest.displayName ? { displayName: manifest.displayName } : {}),
      version: manifest.version,
      description: manifest.description,
      skillPath: `skills/${skillId}/SKILL.md`,
      manifestPath: `skills/${skillId}/manifest.json`,
      agentGuidePath: `skills/${skillId}/AGENTS.md`,
      mcpMinVersion: manifest.mcpMinVersion,
      publishedAt: manifest.publishedAt,
      changelog: manifest.changelog ?? '',
      sha256: sha256Buffer(fs.readFileSync(skillPath)),
      files,
      references,
    };
  });

  const latestDate = skills
    .map((s) => s.publishedAt)
    .filter(Boolean)
    .sort()
    .at(-1);
  const derivedMcpMinVersion = skills
    .map((s) => s.mcpMinVersion)
    .filter(Boolean)
    .sort(compareSemver)
    .at(-1);

  return {
    version: 2,
    kitVersion,
    updatedAt: latestDate ?? '2026-11-27',
    repositoryUrl: REPOSITORY_URL,
    releaseTag: `v${kitVersion}`,
    mcp: {
      url: MCP_URL,
      transport: 'streamable-http',
      protocolVersion: '2026-07-28',
      auth: 'oauth2.1',
      pkce: 'S256',
      clientIdMetadataDocuments: true,
      dynamicClientRegistration: true,
      minVersion: derivedMcpMinVersion ?? DEFAULT_MCP_MIN_VERSION,
    },
    skills,
  };
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const catalog = generateCatalogObject();
  fs.writeFileSync(CATALOG_PATH, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  console.log(
    `Generated catalog.json (kit v${catalog.kitVersion}, ${catalog.skills.length} skills)`,
  );
}
