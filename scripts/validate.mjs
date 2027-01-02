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

const UNIVERSAL_INSTALL_PROMPT =
  'Usa el repositorio oficial https://github.com/bach-e3va/autoeda-agent-kit para instalar, actualizar o reparar tu conexión con AutoEDA. Detecta tu entorno, sigue las instrucciones oficiales del Agent Kit, instala los skills compatibles, configura una única conexión y verifica la lectura con get_workspace_info sin modificar proyectos. En escritorio usa el instalador unificado, conserva la configuración anterior hasta comprobar el acceso y pide una sola aprobación en Conexiones si hace falta. Incluye archivos locales únicamente si pedí esa integración. Ejecuta autónomamente todo lo posible y solicita mi intervención únicamente cuando sea imprescindible.';

const RETIRED_MCP_TOOLS = [
  'list_projects',
  'get_project',
  'agent_permissions',
  'get_server_info',
  'list_entities',
  'get_entity',
  'create_entity',
  'update_entity',
  'patch_entity',
  'batch_update_components',
  'batch_update_requirements',
  'list_proposals',
  'get_proposal',
  'list_tasks',
  'get_task',
  'suggest_task',
  'update_task_status',
  'get_fsd_context',
  'render_fsd',
  'render_design_package',
];

// Operation enum names shared with mutate_project/create_proposal are valid inside quotes ("create_relation"),
// so only flag them when cited as standalone backticked MCP tools.
const RETIRED_BACKTICK_ONLY_TOOLS = ['create_relation', 'delete_relation'];

const STALE_DOC_PATTERNS = [
  { re: /\b(?:7|9)\s+skills\b/i, msg: 'obsolete skill count (should be 10 skills)' },
  { re: /\b(?:42|46|47|48|49|50|62|66)\s+herramientas\b/i, msg: 'obsolete MCP tool count (should be 51)' },
  { re: /\bARC-001\.\.ARC-0(?:1[3-9]|2[012])\b/, msg: 'obsolete ARC rule range (should be ARC-001..ARC-023)' },
  { re: /\bPWR-001\.\.PWR-0(?:2[2-9]|3[0-5])\b/, msg: 'obsolete PWR rule range (should be PWR-001..PWR-036)' },
  { re: /\bPIN-001\.\.PIN-0(?:18|24|25)\b/, msg: 'obsolete PIN rule range (should be PIN-001..PIN-026)' },
  { re: /\bpin-rules-2\.[0123]\.0\b/, msg: 'obsolete pin-rules version (should be pin-rules-2.4.0)' },
  { re: /\b0\.7\.0\b/, msg: 'obsolete MCP minVersion 0.7.0' },
  { re: /Versión del Agent Kit:\s*`?1\./i, msg: 'obsolete Agent Kit 1.x version header' },
];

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

function validateDocsAndInstallers(catalog) {
  const maxSkillMinVersion = catalog.skills
    .map((s) => s.mcpMinVersion)
    .sort(compareSemver)
    .at(-1);
  if (maxSkillMinVersion && compareSemver(catalog.mcp?.minVersion ?? '0.0.0', maxSkillMinVersion) < 0) {
    throw new Error(
      `catalog.json mcp.minVersion (${catalog.mcp?.minVersion}) is older than skill mcpMinVersion (${maxSkillMinVersion})`,
    );
  }

  const installerFiles = walkFiles(path.join(ROOT_DIR, 'installers')).filter((f) =>
    f.endsWith('.md'),
  );
  const skillMarkdownFiles = walkFiles(SKILLS_DIR).filter((f) => f.endsWith('.md'));
  const docTargets = [
    path.join(ROOT_DIR, 'README.md'),
    path.join(ROOT_DIR, 'AGENTS.md'),
    path.join(ROOT_DIR, 'docs/DEVELOPING_SKILLS.md'),
    PLUGIN_RULES_PATH,
    ...installerFiles,
    ...skillMarkdownFiles,
  ];

  for (const filePath of docTargets) {
    const rel = path.relative(ROOT_DIR, filePath);
    const content = fs.readFileSync(filePath, 'utf8');
    for (const retiredTool of RETIRED_MCP_TOOLS) {
      if (new RegExp(`\\b${retiredTool}\\b`).test(content)) {
        throw new Error(`Documentation validation failed: retired MCP tool '${retiredTool}' in ${rel}`);
      }
    }
    for (const retiredBacktickTool of RETIRED_BACKTICK_ONLY_TOOLS) {
      if (content.includes(`\`${retiredBacktickTool}\``)) {
        throw new Error(
          `Documentation validation failed: retired MCP tool '${retiredBacktickTool}' in ${rel}`,
        );
      }
    }
    for (const check of STALE_DOC_PATTERNS) {
      if (check.re.test(content)) {
        throw new Error(`Documentation validation failed in ${rel}: ${check.msg}`);
      }
    }
  }

  const readmeText = fs.readFileSync(path.join(ROOT_DIR, 'README.md'), 'utf8');
  const agentsText = fs.readFileSync(path.join(ROOT_DIR, 'AGENTS.md'), 'utf8');
  const webGuideText = fs.readFileSync(
    path.join(ROOT_DIR, 'installers/web-and-generic/README.md'),
    'utf8',
  );

  for (const [label, text] of [
    ['README.md', readmeText],
    ['AGENTS.md', agentsText],
  ]) {
    if (!text.includes(UNIVERSAL_INSTALL_PROMPT)) {
      throw new Error(`${label} must contain the exact official universal install prompt`);
    }
  }

  for (const [label, text] of [
    ['README.md', readmeText],
    ['AGENTS.md', agentsText],
    ['installers/web-and-generic/README.md', webGuideText],
  ]) {
    for (const skill of catalog.skills) {
      if (!text.includes(skill.id)) {
        throw new Error(`${label} is missing official skill '${skill.id}'`);
      }
    }
  }

  for (const filePath of [
    path.join(ROOT_DIR, 'README.md'),
    path.join(ROOT_DIR, 'AGENTS.md'),
    ...installerFiles,
  ]) {
    const rel = path.relative(ROOT_DIR, filePath);
    const content = fs.readFileSync(filePath, 'utf8');
    if (!content.includes('get_workspace_info')) {
      throw new Error(`${rel} must reference get_workspace_info for live MCP verification`);
    }
  }
}

function validateBridgeBundle() {
  const bridgePath = path.join(ROOT_DIR, 'bridge/autoeda-bridge.mjs');
  if (!fs.existsSync(bridgePath)) {
    throw new Error('Missing standalone Bridge bundle: bridge/autoeda-bridge.mjs');
  }
  const stat = fs.statSync(bridgePath);
  if (stat.size < 10_000) {
    throw new Error(`bridge/autoeda-bridge.mjs looks truncated (${stat.size} bytes)`);
  }
}

scanRepoSafety();
const catalog = validateSkillsAndCatalog();
validateAntigravityPlugin(catalog.kitVersion);
validateBridgeBundle();
validateDocsAndInstallers(catalog);
console.log(
  `Validation passed: kit v${catalog.kitVersion}, ${catalog.skills.length} skills verified, 0 secrets`,
);
