import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateCatalogObject } from './build-catalog.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = path.join(ROOT_DIR, 'skills');
const CATALOG_PATH = path.join(ROOT_DIR, 'catalog.json');
const PLUGIN_JSON_PATH = path.join(ROOT_DIR, 'plugins/antigravity/plugin.json');
const PLUGIN_RULES_PATH = path.join(ROOT_DIR, 'plugins/antigravity/rules/AGENTS.md');

const SKILL_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const ALLOWED_PLUGIN_FIELDS = new Set([
  'name',
  'displayName',
  'version',
  'description',
  'logo',
  'suggestedPrompts',
  'author',
  'homepage',
  'repository',
  'disabled',
]);

const SECRET_PATTERNS = [
  /ghp_[A-Za-z0-9]{20,}/,
  /gho_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /AIza[0-9A-Za-z\-_]{30,}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /sk-[A-Za-z0-9]{20,}/,
  /Bearer\s+[A-Za-z0-9._\-]{20,}/,
];

const PRIVATE_CODE_PATTERNS = [
  /CLOUDFLARE_API_TOKEN\s*=/,
  /GOOGLE_CLIENT_SECRET\s*=/,
  /wrangler\.jsonc/,
  /drizzle-orm/,
  /autoeda-app-db/,
];

function sha256Buffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function normalize(text) {
  return text.replace(/\r\n/g, '\n');
}

function parseFrontmatter(markdown, label) {
  const normalized = normalize(markdown);
  if (!normalized.startsWith('---\n')) {
    throw new Error(`${label}: missing YAML frontmatter`);
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    throw new Error(`${label}: unclosed YAML frontmatter`);
  }
  const rawYaml = normalized.slice(4, endIdx);
  const top = {};
  const metadata = {};
  let currentKey = null;
  let multilineMode = null;
  let inMetadata = false;

  for (const line of rawYaml.split('\n')) {
    if (inMetadata) {
      const m = /^  ([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
      if (m) {
        metadata[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
        continue;
      }
      if (!line.startsWith('  ') && line.trim() !== '') {
        inMetadata = false;
      } else {
        continue;
      }
    }
    if (multilineMode && (line.startsWith('  ') || line.trim() === '')) {
      const trimmed = line.trim();
      top[currentKey] = top[currentKey] ? `${top[currentKey]} ${trimmed}` : trimmed;
      continue;
    }
    multilineMode = null;

    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    const [, key, rawVal] = kv;
    if (key === 'metadata' && rawVal.trim() === '') {
      inMetadata = true;
      currentKey = null;
      continue;
    }
    if (rawVal.trim() === '>-' || rawVal.trim() === '|') {
      currentKey = key;
      multilineMode = rawVal.trim();
      top[key] = '';
      continue;
    }
    top[key] = rawVal.trim().replace(/^["']|["']$/g, '');
    currentKey = key;
  }

  return {
    name: top.name ?? '',
    description: (top.description ?? '').trim(),
    license: top.license ?? '',
    compatibility: top.compatibility ?? '',
    metadata,
  };
}

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function scanRepoSafety() {
  for (const filePath of walkFiles(ROOT_DIR)) {
    const rel = path.relative(ROOT_DIR, filePath);
    if (rel === path.join('scripts', 'validate.mjs')) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(content)) {
        throw new Error(`Security scan failed: possible secret in ${rel}`);
      }
    }
    for (const pattern of PRIVATE_CODE_PATTERNS) {
      if (pattern.test(content)) {
        throw new Error(`Security scan failed: private backend reference (${pattern.source}) in ${rel}`);
      }
    }
  }
}

function validateSkillsAndCatalog() {
  if (!fs.existsSync(CATALOG_PATH)) {
    throw new Error('Missing catalog.json. Run: node scripts/build-catalog.mjs');
  }
  const actualCatalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const expectedCatalog = generateCatalogObject();

  if (JSON.stringify(actualCatalog) !== JSON.stringify(expectedCatalog)) {
    throw new Error('catalog.json is out of sync with skills/. Run: node scripts/build-catalog.mjs');
  }

  for (const skill of actualCatalog.skills) {
    const skillDir = path.join(SKILLS_DIR, skill.id);
    const skillMdPath = path.join(skillDir, 'SKILL.md');
    const guidePath = path.join(skillDir, 'AGENTS.md');
    const manifestPath = path.join(skillDir, 'manifest.json');

    for (const required of [skillMdPath, guidePath, manifestPath]) {
      if (!fs.existsSync(required)) {
        throw new Error(`Missing required file: ${path.relative(ROOT_DIR, required)}`);
      }
    }

    const fm = parseFrontmatter(fs.readFileSync(skillMdPath, 'utf8'), `${skill.id}/SKILL.md`);
    if (!SKILL_NAME_RE.test(fm.name) || fm.name.length > 64 || fm.name !== skill.id) {
      throw new Error(`${skill.id}/SKILL.md: invalid or mismatched frontmatter name`);
    }
    if (!fm.description || fm.description.length > 1024) {
      throw new Error(`${skill.id}/SKILL.md: missing or oversized description`);
    }

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (!SEMVER_RE.test(manifest.version) || !SEMVER_RE.test(manifest.mcpMinVersion)) {
      throw new Error(`${skill.id}/manifest.json: invalid SemVer version or mcpMinVersion`);
    }
    if (fm.metadata.version && fm.metadata.version !== manifest.version) {
      throw new Error(`${skill.id}: SKILL.md metadata.version does not match manifest.json`);
    }
    if (!DATE_RE.test(String(manifest.publishedAt ?? ''))) {
      throw new Error(`${skill.id}/manifest.json: invalid publishedAt date`);
    }

    const requiredFiles = new Set(['SKILL.md', 'AGENTS.md', 'manifest.json', ...(manifest.references ?? [])]);
    for (const reqFile of requiredFiles) {
      const found = skill.files.find((f) => f.path === reqFile);
      if (!found) {
        throw new Error(`${skill.id}: missing ${reqFile} in catalog files[]`);
      }
      const abs = path.join(skillDir, reqFile);
      if (!fs.existsSync(abs)) {
        throw new Error(`${skill.id}: missing file on disk ${reqFile}`);
      }
      if (sha256Buffer(fs.readFileSync(abs)) !== found.sha256) {
        throw new Error(`${skill.id}: SHA-256 mismatch for ${reqFile}`);
      }
    }
  }

  return actualCatalog;
}

function validateAntigravityPlugin(kitVersion) {
  if (!fs.existsSync(PLUGIN_JSON_PATH) || !fs.existsSync(PLUGIN_RULES_PATH)) {
    throw new Error('Missing Antigravity plugin files in plugins/antigravity/');
  }
  const plugin = JSON.parse(fs.readFileSync(PLUGIN_JSON_PATH, 'utf8'));
  for (const key of Object.keys(plugin)) {
    if (!ALLOWED_PLUGIN_FIELDS.has(key)) {
      throw new Error(`plugins/antigravity/plugin.json: unsupported top-level field '${key}'`);
    }
  }
  if (!SKILL_NAME_RE.test(String(plugin.name ?? ''))) {
    throw new Error('plugins/antigravity/plugin.json: name must be lowercase kebab-case');
  }
  if (plugin.version !== kitVersion) {
    throw new Error(
      `plugins/antigravity/plugin.json version (${plugin.version}) != kitVersion (${kitVersion})`,
    );
  }
  const rulesText = normalize(fs.readFileSync(PLUGIN_RULES_PATH, 'utf8'));
  if (rulesText.startsWith('---\n')) {
    throw new Error('plugins/antigravity/rules/AGENTS.md must be plain markdown without frontmatter');
  }
}

scanRepoSafety();
const catalog = validateSkillsAndCatalog();
validateAntigravityPlugin(catalog.kitVersion);
console.log(
  `Validation passed: kit v${catalog.kitVersion}, ${catalog.skills.length} skills verified, 0 secrets`,
);
