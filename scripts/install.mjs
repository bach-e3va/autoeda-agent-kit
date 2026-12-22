import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_KIT_ROOT = path.resolve(SCRIPT_DIR, '..');

export const SUPPORTED_CLIENTS = [
  'antigravity',
  'codex',
  'claude-code',
  'cursor',
  'vscode',
  'opencode',
];

export const WEB_ONLY_CLIENTS = ['claude', 'chatgpt', 'generic'];

export class InstallerError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'InstallerError';
    this.code = code;
    this.details = details;
  }
}

export function sha256Buffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export function stripJsonc(raw) {
  const source = String(raw).replace(/^\uFEFF/, '');
  let noComments = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];

    if (inString) {
      noComments += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      noComments += ch;
      continue;
    }

    if (ch === '/' && next === '/') {
      i += 1;
      while (i + 1 < source.length && source[i + 1] !== '\n') {
        i += 1;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 1;
      let closed = false;
      while (i + 1 < source.length) {
        i += 1;
        if (source[i] === '*' && source[i + 1] === '/') {
          i += 1;
          closed = true;
          break;
        }
      }
      if (!closed) {
        throw new SyntaxError('Unterminated block comment in JSONC');
      }
      continue;
    }

    noComments += ch;
  }

  // Strip trailing commas outside string literals
  let out = '';
  inString = false;
  escaped = false;
  for (let i = 0; i < noComments.length; i += 1) {
    const ch = noComments[i];
    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === ',') {
      let j = i + 1;
      while (j < noComments.length && /\s/.test(noComments[j])) {
        j += 1;
      }
      if (noComments[j] === '}' || noComments[j] === ']') {
        continue;
      }
    }
    out += ch;
  }

  return out;
}

function parseJsoncObject(raw, configPath) {
  const cleanJson = stripJsonc(raw);
  if (cleanJson.trim() === '') {
    return {};
  }
  let parsed;
  try {
    parsed = JSON.parse(cleanJson);
  } catch (err) {
    throw new InstallerError(
      'INVALID_MCP_CONFIG',
      `Existing JSON config at ${configPath} is invalid and was NOT overwritten: ${err.message}`,
      { configPath },
    );
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new InstallerError('INVALID_MCP_CONFIG', `Root of ${configPath} must be a JSON object.`, {
      configPath,
    });
  }
  return parsed;
}

export function compareSemver(a, b) {
  const parse = (v) => {
    const clean = String(v).trim().replace(/^v/, '').split('-')[0];
    const parts = clean.split('.').map((n) => Number.parseInt(n, 10));
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n) || n < 0)) {
      throw new InstallerError('INVALID_SEMVER', `Invalid SemVer string: "${v}"`);
    }
    return parts;
  };
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

export function getClientProfile(client, options = {}) {
  const homeDir = options.homeDir ?? os.homedir();
  const workspaceDir = options.workspaceDir ?? process.cwd();
  const scope = options.scope ?? (client === 'vscode' ? 'workspace' : 'global');

  switch (client) {
    case 'antigravity':
      return {
        client,
        scope,
        skillsDir:
          scope === 'workspace'
            ? path.join(workspaceDir, '.agents', 'skills')
            : options.plugin
              ? path.join(homeDir, '.gemini', 'config', 'plugins', 'autoeda', 'skills')
              : path.join(homeDir, '.gemini', 'config', 'skills'),
        alternateSkillDirs: [
          path.join(homeDir, '.gemini', 'config', 'skills'),
          path.join(homeDir, '.gemini', 'config', 'plugins', 'autoeda', 'skills'),
          path.join(homeDir, '.agents', 'skills'),
          path.join(workspaceDir, '.agents', 'skills'),
        ],
        pluginRoot: options.plugin
          ? path.join(homeDir, '.gemini', 'config', 'plugins', 'autoeda')
          : null,
        mcpConfigPath:
          scope === 'workspace'
            ? path.join(workspaceDir, '.agents', 'mcp_config.json')
            : path.join(homeDir, '.gemini', 'config', 'mcp_config.json'),
        mcpFormat: 'json',
        mcpContainerPath: ['mcpServers'],
        mcpEntry: (url) => ({ url }),
      };
    case 'codex':
      return {
        client,
        scope,
        skillsDir:
          scope === 'workspace'
            ? path.join(workspaceDir, '.agents', 'skills')
            : path.join(homeDir, '.agents', 'skills'),
        alternateSkillDirs: [
          path.join(homeDir, '.agents', 'skills'),
          path.join(workspaceDir, '.agents', 'skills'),
          path.join(homeDir, '.codex', 'skills'),
          path.join(workspaceDir, '.codex', 'skills'),
        ],
        mcpConfigPath:
          scope === 'workspace'
            ? path.join(workspaceDir, '.codex', 'config.toml')
            : path.join(homeDir, '.codex', 'config.toml'),
        mcpFormat: 'toml',
      };
    case 'claude-code':
      return {
        client,
        scope,
        skillsDir:
          scope === 'workspace'
            ? path.join(workspaceDir, '.claude', 'skills')
            : path.join(homeDir, '.claude', 'skills'),
        alternateSkillDirs: [
          path.join(homeDir, '.claude', 'skills'),
          path.join(workspaceDir, '.claude', 'skills'),
        ],
        mcpConfigPath:
          scope === 'workspace'
            ? path.join(workspaceDir, '.mcp.json')
            : path.join(homeDir, '.claude.json'),
        mcpFormat: 'json',
        mcpContainerPath: ['mcpServers'],
        mcpEntry: (url) => ({ type: 'http', url }),
      };
    case 'cursor':
      return {
        client,
        scope,
        skillsDir:
          scope === 'workspace'
            ? path.join(workspaceDir, '.cursor', 'skills')
            : path.join(homeDir, '.cursor', 'skills'),
        alternateSkillDirs: [
          path.join(homeDir, '.cursor', 'skills'),
          path.join(workspaceDir, '.cursor', 'skills'),
        ],
        mcpConfigPath:
          scope === 'workspace'
            ? path.join(workspaceDir, '.cursor', 'mcp.json')
            : path.join(homeDir, '.cursor', 'mcp.json'),
        mcpFormat: 'json',
        mcpContainerPath: ['mcpServers'],
        mcpEntry: (url) => ({ url }),
      };
    case 'vscode':
      return {
        client,
        scope,
        skillsDir:
          scope === 'workspace'
            ? path.join(workspaceDir, '.github', 'skills')
            : path.join(homeDir, '.copilot', 'skills'),
        alternateSkillDirs: [
          path.join(homeDir, '.copilot', 'skills'),
          path.join(workspaceDir, '.github', 'skills'),
        ],
        mcpConfigPath: path.join(workspaceDir, '.vscode', 'mcp.json'),
        mcpFormat: 'json',
        mcpContainerPath: ['servers'],
        mcpEntry: (url) => ({ type: 'http', url }),
      };
    case 'opencode': {
      const jsoncPath =
        scope === 'workspace'
          ? path.join(workspaceDir, 'opencode.jsonc')
          : path.join(homeDir, '.config', 'opencode', 'opencode.jsonc');
      const jsonPath =
        scope === 'workspace'
          ? path.join(workspaceDir, 'opencode.json')
          : path.join(homeDir, '.config', 'opencode', 'opencode.json');
      const mcpConfigPath =
        !fs.existsSync(jsoncPath) && fs.existsSync(jsonPath) ? jsonPath : jsoncPath;
      return {
        client,
        scope,
        skillsDir:
          scope === 'workspace'
            ? path.join(workspaceDir, '.opencode', 'skills')
            : path.join(homeDir, '.config', 'opencode', 'skills'),
        alternateSkillDirs: [
          path.join(homeDir, '.agents', 'skills'),
          path.join(workspaceDir, '.agents', 'skills'),
          path.join(homeDir, '.config', 'opencode', 'skills'),
          path.join(workspaceDir, '.opencode', 'skills'),
        ],
        mcpConfigPath,
        mcpFormat: 'json',
        mcpContainerPath: ['mcp', 'servers'],
        mcpLegacyContainerPaths: [['mcp']],
        mcpEntry: (url) => ({ type: 'remote', url }),
      };
    }
    default:
      if (WEB_ONLY_CLIENTS.includes(client)) {
        throw new InstallerError(
          'UNSUPPORTED_AUTO_INSTALL',
          `Client '${client}' does not support automated local file installation. Follow installers/web-and-generic/README.md.`,
          { client },
        );
      }
      throw new InstallerError(
        'UNSUPPORTED_CLIENT',
        `Unsupported client '${client}'. Supported clients: ${SUPPORTED_CLIENTS.join(', ')}`,
        { client },
      );
  }
}

export function detectClient(env = process.env, homeDir = os.homedir()) {
  if (env.ANTIGRAVITY_LS_ADDRESS || env.ANTIGRAVITY_CSRF_TOKEN) return 'antigravity';
  if (env.CLAUDECODE || env.CLAUDE_CODE_ENTRYPOINT) return 'claude-code';
  if (env.CODEX_HOME || env.CODEX_SANDBOX) return 'codex';
  if (env.CURSOR_TRACE_ID) return 'cursor';
  if (env.OPENCODE) return 'opencode';
  if (env.VSCODE_PID || env.TERM_PROGRAM === 'vscode') return 'vscode';

  const candidates = [
    ['antigravity', path.join(homeDir, '.gemini', 'config')],
    ['claude-code', path.join(homeDir, '.claude')],
    ['codex', path.join(homeDir, '.codex')],
    ['cursor', path.join(homeDir, '.cursor')],
    ['opencode', path.join(homeDir, '.config', 'opencode')],
  ];
  const found = candidates.filter(([, p]) => fs.existsSync(p)).map(([name]) => name);
  if (found.length === 1) return found[0];

  throw new InstallerError(
    'CLIENT_DETECTION_FAILED',
    `Could not uniquely detect client (${found.length ? `found: ${found.join(', ')}` : 'none detected'}). Pass --client <${SUPPORTED_CLIENTS.join('|')}>.`,
    { detected: found },
  );
}

function loadCatalog(kitRoot, catalogPath) {
  const resolved = catalogPath ? path.resolve(catalogPath) : path.join(kitRoot, 'catalog.json');
  if (!fs.existsSync(resolved)) {
    throw new InstallerError('MISSING_CATALOG', `Catalog not found: ${resolved}`);
  }
  const catalog = JSON.parse(fs.readFileSync(resolved, 'utf8'));
  if (!catalog || !Array.isArray(catalog.skills) || !catalog.mcp?.url) {
    throw new InstallerError('INVALID_CATALOG', 'catalog.json is malformed.');
  }
  return catalog;
}

function resolveSelectedSkills(catalog, skillsOption) {
  if (!skillsOption || skillsOption === 'all') {
    return catalog.skills;
  }
  const requested = skillsOption
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const selected = [];
  for (const id of requested) {
    const entry = catalog.skills.find((s) => s.id === id);
    if (!entry) {
      throw new InstallerError('UNKNOWN_SKILL', `Unknown skill '${id}' in catalog.`);
    }
    selected.push(entry);
  }
  return selected;
}

function verifySourceSkills(kitRoot, skills, serverMcpVersion) {
  for (const skill of skills) {
    if (serverMcpVersion && compareSemver(serverMcpVersion, skill.mcpMinVersion) < 0) {
      throw new InstallerError(
        'INCOMPATIBLE_MCP_VERSION',
        `Server MCP version ${serverMcpVersion} is older than required ${skill.mcpMinVersion} for skill '${skill.id}'.`,
        { skillId: skill.id, required: skill.mcpMinVersion, actual: serverMcpVersion },
      );
    }

    const requiredFiles = new Set([
      'SKILL.md',
      'AGENTS.md',
      'manifest.json',
      ...(skill.references ?? []).map((r) => r.path),
    ]);

    if (!Array.isArray(skill.files) || skill.files.length === 0) {
      throw new InstallerError(
        'INCOMPLETE_SKILL',
        `Skill '${skill.id}' has empty files[] in catalog.`,
      );
    }

    for (const reqFile of requiredFiles) {
      if (!skill.files.some((f) => f.path === reqFile)) {
        throw new InstallerError(
          'INCOMPLETE_SKILL',
          `Skill '${skill.id}' is missing required file '${reqFile}' in catalog inventory.`,
          { skillId: skill.id, missingFile: reqFile },
        );
      }
    }

    for (const fileEntry of skill.files) {
      const absPath = path.join(kitRoot, 'skills', skill.id, fileEntry.path);
      if (!fs.existsSync(absPath)) {
        throw new InstallerError(
          'INCOMPLETE_SKILL',
          `Missing source file for skill '${skill.id}': ${fileEntry.path}`,
          { skillId: skill.id, missingFile: fileEntry.path },
        );
      }
      const actualHash = sha256Buffer(fs.readFileSync(absPath));
      if (actualHash !== fileEntry.sha256) {
        throw new InstallerError(
          'HASH_MISMATCH',
          `SHA-256 mismatch for '${skill.id}/${fileEntry.path}'. Expected ${fileEntry.sha256}, got ${actualHash}.`,
          { skillId: skill.id, file: fileEntry.path },
        );
      }
    }
  }
}

function readManagedState(skillsDir) {
  const statePath = path.join(skillsDir, '.autoeda-managed.json');
  if (!fs.existsSync(statePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(statePath, 'utf8'));
  } catch {
    throw new InstallerError('CORRUPT_MANAGED_STATE', `Corrupt state file at ${statePath}`);
  }
}

function detectLocalDrift(skillsDir, managedState, selectedSkills) {
  if (!managedState?.skills) return [];
  const drifted = [];
  for (const skill of selectedSkills) {
    const prev = managedState.skills[skill.id];
    if (!prev?.files) continue;
    for (const [relPath, recordedHash] of Object.entries(prev.files)) {
      const absPath = path.join(skillsDir, skill.id, relPath);
      if (!fs.existsSync(absPath)) {
        drifted.push(`${skill.id}/${relPath} (deleted)`);
        continue;
      }
      const actualHash = sha256Buffer(fs.readFileSync(absPath));
      if (actualHash !== recordedHash) {
        drifted.push(`${skill.id}/${relPath} (modified)`);
      }
    }
  }
  return drifted;
}

function createBackup(skillsDir, selectedSkills, managedState) {
  const anyExisting = selectedSkills.some((s) => fs.existsSync(path.join(skillsDir, s.id)));
  if (!anyExisting) return null;

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(skillsDir, '.autoeda-backup', stamp);
  fs.mkdirSync(backupDir, { recursive: true });

  for (const skill of selectedSkills) {
    const src = path.join(skillsDir, skill.id);
    if (fs.existsSync(src)) {
      fs.cpSync(src, path.join(backupDir, skill.id), { recursive: true });
    }
  }
  if (managedState) {
    fs.writeFileSync(
      path.join(backupDir, '.autoeda-managed.json'),
      `${JSON.stringify(managedState, null, 2)}\n`,
      'utf8',
    );
  }
  return backupDir;
}

function installSkillsToDisk({
  kitRoot,
  catalog,
  skillsDir,
  pluginRoot,
  selectedSkills,
  mode,
  force,
  dryRun,
}) {
  const managedState = readManagedState(skillsDir);
  if (mode === 'update' && !managedState) {
    throw new InstallerError(
      'NOT_INSTALLED',
      `No existing AutoEDA managed installation found in ${skillsDir}. Run 'install' first.`,
    );
  }

  const drifted = detectLocalDrift(skillsDir, managedState, selectedSkills);
  if (drifted.length > 0 && !force) {
    throw new InstallerError(
      'LOCAL_MODIFICATIONS_DETECTED',
      `Local modifications detected in managed skill files: ${drifted.join(', ')}. Re-run with --force to overwrite.`,
      { drifted },
    );
  }

  if (dryRun) {
    return {
      action: mode,
      skillsDir,
      installed: selectedSkills.map((s) => ({ id: s.id, version: s.version })),
      dryRun: true,
    };
  }

  fs.mkdirSync(skillsDir, { recursive: true });
  const backupDir = createBackup(skillsDir, selectedSkills, managedState);

  const nextSkillsState = { ...(managedState?.skills ?? {}) };
  for (const skill of selectedSkills) {
    const destSkillDir = path.join(skillsDir, skill.id);
    fs.rmSync(destSkillDir, { recursive: true, force: true });
    const fileHashes = {};
    for (const fileEntry of skill.files) {
      const srcFile = path.join(kitRoot, 'skills', skill.id, fileEntry.path);
      const destFile = path.join(destSkillDir, fileEntry.path);
      fs.mkdirSync(path.dirname(destFile), { recursive: true });
      fs.copyFileSync(srcFile, destFile);
      fileHashes[fileEntry.path] = fileEntry.sha256;
    }
    nextSkillsState[skill.id] = {
      version: skill.version,
      installedAt: new Date().toISOString(),
      files: fileHashes,
    };
  }

  if (pluginRoot) {
    const srcPlugin = path.join(kitRoot, 'plugins', 'antigravity');
    fs.mkdirSync(path.join(pluginRoot, 'rules'), { recursive: true });
    fs.copyFileSync(path.join(srcPlugin, 'plugin.json'), path.join(pluginRoot, 'plugin.json'));
    fs.copyFileSync(
      path.join(srcPlugin, 'rules', 'AGENTS.md'),
      path.join(pluginRoot, 'rules', 'AGENTS.md'),
    );
  }

  const nextState = {
    schemaVersion: 1,
    kitVersion: catalog.kitVersion,
    updatedAt: new Date().toISOString(),
    lastBackupDir: backupDir ?? managedState?.lastBackupDir ?? null,
    skills: nextSkillsState,
  };
  fs.writeFileSync(
    path.join(skillsDir, '.autoeda-managed.json'),
    `${JSON.stringify(nextState, null, 2)}\n`,
    'utf8',
  );

  return {
    skillsDir,
    pluginRoot: pluginRoot ?? null,
    backupDir,
    installed: selectedSkills.map((s) => ({ id: s.id, version: s.version })),
  };
}

function collectCandidateSkillDirs(profile, options = {}) {
  const homeDir = options.homeDir ?? os.homedir();
  const workspaceDir = options.workspaceDir ?? process.cwd();
  const baseDirs = new Set([
    ...(profile.alternateSkillDirs ?? []),
    path.join(homeDir, '.agents', 'skills'),
    path.join(workspaceDir, '.agents', 'skills'),
  ]);
  baseDirs.delete(path.resolve(profile.skillsDir));
  return [...baseDirs].map((dir) => path.resolve(dir));
}

function detectDuplicateSkills(profile, selectedSkills, options = {}) {
  const primaryDir = path.resolve(profile.skillsDir);
  const duplicates = [];
  for (const skill of selectedSkills) {
    const primarySkill = path.join(primaryDir, skill.id);
    if (!fs.existsSync(primarySkill)) continue;
    const altPaths = [];
    for (const candidateDir of collectCandidateSkillDirs(profile, options)) {
      const altSkill = path.join(candidateDir, skill.id);
      if (altSkill !== primarySkill && fs.existsSync(altSkill)) {
        altPaths.push(altSkill);
      }
    }
    if (altPaths.length > 0) {
      duplicates.push({ id: skill.id, primaryPath: primarySkill, duplicatePaths: altPaths });
    }
  }
  return duplicates;
}

function getNested(obj, pathKeys) {
  let curr = obj;
  for (const k of pathKeys) {
    if (!curr || typeof curr !== 'object' || Array.isArray(curr)) return undefined;
    curr = curr[k];
  }
  return curr;
}

function ensureNestedObject(obj, pathKeys, configPath) {
  let curr = obj;
  for (const k of pathKeys) {
    if (curr[k] === undefined) {
      curr[k] = {};
    } else if (!curr[k] || typeof curr[k] !== 'object' || Array.isArray(curr[k])) {
      throw new InstallerError(
        'INVALID_MCP_CONFIG',
        `Expected object at '${pathKeys.join('.')}' in ${configPath}.`,
      );
    }
    curr = curr[k];
  }
  return curr;
}

function tomlAutoeda(raw) {
  return (
    raw.replace(/\r\n/g, '\n').match(/^\[mcp_servers\.autoeda\]\n(?:(?!\[)[^\n]*\n?)*/m)?.[0] ?? ''
  );
}

function localCommand(entry) {
  const parts = Array.isArray(entry?.command) ? entry.command.slice(1) : entry?.args;
  return Array.isArray(parts) && parts[1] === 'mcp-local' && typeof parts[0] === 'string'
    ? parts[0]
    : null;
}

function currentMode(profile, checkFile = false) {
  if (!fs.existsSync(profile.mcpConfigPath)) return 'empty';
  const raw = fs.readFileSync(profile.mcpConfigPath, 'utf8');
  let bin;
  if (profile.mcpFormat === 'toml') {
    const section = tomlAutoeda(raw);
    if (!section) return 'empty';
    if (!/^command\s*=/m.test(section)) return 'remote';
    const args = section.match(/^args\s*=\s*(\[.*\])/m);
    try {
      bin = localCommand({ args: JSON.parse(args?.[1]) });
    } catch {
      return 'custom';
    }
  } else {
    const config = parseJsoncObject(raw, profile.mcpConfigPath);
    const entry = [profile.mcpContainerPath, ...(profile.mcpLegacyContainerPaths ?? [])]
      .map((k) => getNested(config, k)?.autoeda)
      .find(Boolean);
    if (!entry) return 'empty';
    if (!entry.command) return 'remote';
    bin = localCommand(entry);
  }
  if (
    checkFile &&
    bin &&
    /[\\/]\.autoeda[\\/]bridge[\\/][a-f0-9]{64}[\\/]autoeda-bridge\.mjs$/.test(bin) &&
    (!fs.existsSync(bin) ||
      !fs.statSync(bin).isFile() ||
      sha256Buffer(fs.readFileSync(bin)) !== path.basename(path.dirname(bin)))
  )
    return 'damaged';
  return bin && /[\\/]\.autoeda[\\/]bridge[\\/][a-f0-9]{64}[\\/]autoeda-bridge\.mjs$/.test(bin)
    ? 'managed'
    : 'custom';
}

function replaceConfig(file, next, original) {
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (current !== original)
    throw new InstallerError('CONFIG_CHANGED', 'Configuration changed during installation');
  const temp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(temp, next, { flag: 'wx', mode: 0o600 });
  try {
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}
function verifyRouter(bin, options) {
  const env = { ...process.env };
  delete env.AUTOEDA_API_URL;
  delete env.AUTOEDA_TOKEN;
  const probe = () => {
    const input =
      [
        {
          method: 'initialize',
          params: {
            protocolVersion: '2025-06-18',
            capabilities: {},
            clientInfo: { name: 'autoeda-install', version: '1' },
          },
        },
        { method: 'tools/list' },
        { method: 'tools/call', params: { name: 'get_workspace_info', arguments: {} } },
      ]
        .map((m, id) => JSON.stringify({ jsonrpc: '2.0', id, ...m }))
        .join('\n') + '\n';
    const result = spawnSync(process.execPath, [bin, 'mcp-local', '--no-interactive'], {
      env,
      input,
      encoding: 'utf8',
      timeout: 45000,
      maxBuffer: 8388608,
      windowsHide: true,
    });
    if (result.status !== 0) return false;
    try {
      const replies = result.stdout
        .trim()
        .split(/\r?\n/)
        .map((l) => JSON.parse(l));
      const workspace = replies.find((r) => r.id === 2)?.result;
      const list = replies.find((r) => r.id === 1)?.result?.tools;
      return !!(
        list?.some((t) => t.name === 'get_workspace_info') &&
        !list.some((t) => t.name.startsWith('local_')) &&
        workspace &&
        !workspace.isError &&
        (workspace.structuredContent || workspace.content?.length)
      );
    } catch {
      return false;
    }
  };
  if (probe() && !options.loginArgs?.includes('--tools')) return;
  const login = spawnSync(process.execPath, [bin, 'mcp-login', ...(options.loginArgs ?? [])], {
    env,
    stdio: ['ignore', 'ignore', 'inherit'],
    windowsHide: true,
    timeout: 640000,
  });
  if (login.status !== 0 || !probe())
    throw new InstallerError(
      'MCP_PROBE_FAILED',
      'No se pudo verificar el acceso. Se conserva la configuración MCP anterior.',
    );
}
function installRouter(kitRoot, profile, options, client) {
  const src = path.join(kitRoot, 'bridge', 'autoeda-bridge.mjs');
  const bytes = fs.readFileSync(src);
  const digest = sha256Buffer(bytes);
  const root = path.join(options.homeDir ?? os.homedir(), '.autoeda', 'bridge', digest);
  const bin = path.join(root, 'autoeda-bridge.mjs');
  if (!options.dryRun) {
    fs.mkdirSync(root, { recursive: true, mode: 0o700 });
    if (!fs.existsSync(bin)) fs.writeFileSync(bin, bytes, { flag: 'wx', mode: 0o600 });
    if (
      fs.lstatSync(bin).isSymbolicLink() ||
      !fs.statSync(bin).isFile() ||
      sha256Buffer(fs.readFileSync(bin)) !== digest
    )
      throw new InstallerError('BRIDGE_HASH', 'Bridge integrity check failed');
  }
  if (!options.dryRun && options.preflight) verifyRouter(bin, options);
  const args = [bin, 'mcp-local', '--no-interactive'];
  profile.localEntry =
    client === 'opencode'
      ? { type: 'local', command: [process.execPath, ...args] }
      : {
          ...(client === 'vscode' || client === 'claude-code' ? { type: 'stdio' } : {}),
          command: process.execPath,
          args,
        };
}

function mergeJsonMcpConfig(profile, mcpUrl, dryRun, options = {}) {
  const configPath = profile.mcpConfigPath;
  let parsed = {};
  let existed = false;
  let originalRaw = '';

  if (fs.existsSync(configPath)) {
    existed = true;
    originalRaw = fs.readFileSync(configPath, 'utf8');
    parsed = parseJsoncObject(originalRaw, configPath);
  }

  const desiredEntry = profile.localEntry ?? profile.mcpEntry(mcpUrl);
  const existingContainer = getNested(parsed, profile.mcpContainerPath);
  const existingAutoeda = existingContainer?.autoeda;
  const legacyPaths = profile.mcpLegacyContainerPaths ?? [];
  const legacyHit = legacyPaths
    .map((pathKeys) => ({ pathKeys, container: getNested(parsed, pathKeys) }))
    .find(
      ({ container }) =>
        container &&
        Object.prototype.hasOwnProperty.call(container, 'autoeda') &&
        container.autoeda &&
        typeof container.autoeda === 'object',
    );

  const migrate = Boolean(options.migrate || profile.localEntry);
  if (profile.localEntry && existingAutoeda) {
    for (const [key, val] of Object.entries(existingAutoeda)) {
      if (
        !['type', 'args', 'command', 'url', 'serverUrl', 'headers', 'auth', 'oauth'].includes(key)
      )
        desiredEntry[key] = val;
    }
  }

  if (
    existingAutoeda &&
    JSON.stringify(existingAutoeda) === JSON.stringify(desiredEntry) &&
    (!migrate || !legacyHit)
  ) {
    return {
      configPath,
      status: 'unchanged',
      variant: 'canonical',
      preservedServers: Object.keys(existingContainer).filter((k) => k !== 'autoeda'),
    };
  }

  if (
    !migrate &&
    existingAutoeda &&
    existingAutoeda.serverUrl === mcpUrl &&
    Object.keys(existingAutoeda).length === 1
  ) {
    return {
      configPath,
      status: 'unchanged',
      variant: 'legacy',
      preservedServers: Object.keys(existingContainer).filter((k) => k !== 'autoeda'),
    };
  }

  if (
    !migrate &&
    !existingAutoeda &&
    legacyHit &&
    (legacyHit.container.autoeda.url === mcpUrl || legacyHit.container.autoeda.serverUrl === mcpUrl)
  ) {
    return {
      configPath,
      status: 'unchanged',
      variant: 'legacy',
      preservedServers: Object.keys(legacyHit.container).filter((k) => k !== 'autoeda'),
    };
  }

  const container = ensureNestedObject(parsed, profile.mcpContainerPath, configPath);
  container.autoeda = desiredEntry;
  let migratedFromLegacy = false;
  if (migrate && legacyHit && legacyHit.container !== container) {
    delete legacyHit.container.autoeda;
    migratedFromLegacy = true;
  }
  const nextRaw = `${JSON.stringify(parsed, null, 2)}\n`;

  if (dryRun) {
    return {
      configPath,
      status: migratedFromLegacy ? 'would-migrate' : existed ? 'would-update' : 'would-create',
      preservedServers: Object.keys(container).filter((k) => k !== 'autoeda'),
    };
  }

  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  let backupPath = null;
  if (existed) {
    backupPath = `${configPath}.autoeda.bak`;
    fs.writeFileSync(backupPath, originalRaw, 'utf8');
  }
  replaceConfig(configPath, nextRaw, originalRaw);

  return {
    configPath,
    backupPath,
    status: migratedFromLegacy ? 'migrated' : existed ? 'updated' : 'created',
    preservedServers: Object.keys(container).filter((k) => k !== 'autoeda'),
  };
}

function mergeTomlMcpConfig(profile, mcpUrl, dryRun) {
  const configPath = profile.mcpConfigPath;
  let existed = false;
  let originalRaw = '';

  if (fs.existsSync(configPath)) {
    existed = true;
    originalRaw = fs.readFileSync(configPath, 'utf8');
    if (/^\s*\[mcp_servers\.autoeda[^\]]*$/m.test(originalRaw)) {
      throw new InstallerError(
        'INVALID_MCP_CONFIG',
        `Malformed TOML header in ${configPath}; file was NOT overwritten.`,
        { configPath },
      );
    }
  }

  const normalized = originalRaw.replace(/\r\n/g, '\n');
  const extra = tomlAutoeda(normalized)
    .split('\n')
    .slice(1)
    .filter(
      (l) =>
        l.trim() &&
        !/^\s*(url|args|command|bearer_token_env_var|http_headers|env_http_headers)\s*=/.test(l),
    );
  const sectionBlock = [
    '[mcp_servers.autoeda]',
    ...(profile.localEntry
      ? [
          'command = ' + JSON.stringify(profile.localEntry.command),
          'args = ' + JSON.stringify(profile.localEntry.args),
        ]
      : ['url = "' + mcpUrl + '"']),
    ...extra,
  ].join('\n');
  const sectionRe = /^\[mcp_servers\.autoeda\]\n(?:(?!\[)[^\n]*\n?)*/m;

  let nextRaw;
  if (sectionRe.test(normalized)) {
    const existingSection = normalized.match(sectionRe)[0].trim();
    if (existingSection === sectionBlock) {
      return { configPath, status: 'unchanged' };
    }
    nextRaw = normalized.replace(sectionRe, `${sectionBlock}\n`);
  } else if (normalized.trim() === '') {
    nextRaw = `${sectionBlock}\n`;
  } else {
    const sep = normalized.endsWith('\n\n') ? '' : normalized.endsWith('\n') ? '\n' : '\n\n';
    nextRaw = `${normalized}${sep}${sectionBlock}\n`;
  }

  if (dryRun) {
    return { configPath, status: existed ? 'would-update' : 'would-create' };
  }

  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  let backupPath = null;
  if (existed) {
    backupPath = `${configPath}.autoeda.bak`;
    fs.writeFileSync(backupPath, originalRaw, 'utf8');
  }
  replaceConfig(configPath, nextRaw, originalRaw);

  return {
    configPath,
    backupPath,
    status: existed ? 'updated' : 'created',
  };
}

function removeAutoedaFromMcpConfig(profile, dryRun) {
  const configPath = profile.mcpConfigPath;
  if (!fs.existsSync(configPath)) {
    return { configPath, status: 'not-found' };
  }
  const originalRaw = fs.readFileSync(configPath, 'utf8');

  if (profile.mcpFormat === 'toml') {
    const normalized = originalRaw.replace(/\r\n/g, '\n');
    const sectionRe = /\n?\[mcp_servers\.autoeda\]\n(?:(?!\[)[^\n]*\n?)*/m;
    if (!sectionRe.test(normalized)) {
      return { configPath, status: 'not-present' };
    }
    if (dryRun) return { configPath, status: 'would-remove' };
    fs.writeFileSync(`${configPath}.autoeda.bak`, originalRaw, 'utf8');
    const cleaned = normalized
      .replace(sectionRe, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimStart();
    fs.writeFileSync(configPath, cleaned, 'utf8');
    return { configPath, status: 'removed' };
  }

  const parsed = parseJsoncObject(originalRaw, configPath);
  const targets = [profile.mcpContainerPath, ...(profile.mcpLegacyContainerPaths ?? [])];
  const matchedContainers = targets
    .map((pathKeys) => getNested(parsed, pathKeys))
    .filter((c) => c && Object.prototype.hasOwnProperty.call(c, 'autoeda'));

  if (matchedContainers.length === 0) {
    return { configPath, status: 'not-present' };
  }
  if (dryRun) return { configPath, status: 'would-remove' };
  fs.writeFileSync(`${configPath}.autoeda.bak`, originalRaw, 'utf8');
  for (const c of matchedContainers) {
    delete c.autoeda;
  }
  fs.writeFileSync(configPath, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
  return { configPath, status: 'removed' };
}

async function checkRemoteMcp(mcpUrl, selectedSkills = [], fetchImpl = fetch) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetchImpl(mcpUrl, {
      method: 'GET',
      signal: controller.signal,
    });
    const wwwAuth = response.headers.get('www-authenticate') ?? '';
    const result = {
      reachable: true,
      status: response.status,
      oauthProtected: response.status === 401 && wwwAuth.toLowerCase().includes('bearer'),
      setupUrl: null,
      mcpVersion: null,
    };

    try {
      const setupUrl = new URL('/api/v1/mcp/setup', mcpUrl).toString();
      const setupResp = await fetchImpl(setupUrl, {
        method: 'GET',
        signal: controller.signal,
      });
      if (setupResp.ok) {
        const setupJson = await setupResp.json();
        result.setupUrl = setupUrl;
        if (setupJson && typeof setupJson.mcpVersion === 'string') {
          result.mcpVersion = setupJson.mcpVersion;
          for (const skill of selectedSkills) {
            if (compareSemver(setupJson.mcpVersion, skill.mcpMinVersion) < 0) {
              throw new InstallerError(
                'INCOMPATIBLE_MCP_VERSION',
                `Remote server MCP version ${setupJson.mcpVersion} is older than required ${skill.mcpMinVersion} for skill '${skill.id}'.`,
                { skillId: skill.id, required: skill.mcpMinVersion, actual: setupJson.mcpVersion },
              );
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof InstallerError) {
        throw err;
      }
    }

    return result;
  } catch (err) {
    if (err instanceof InstallerError) {
      throw err;
    }
    throw new InstallerError(
      'MCP_UNREACHABLE',
      `Failed to reach remote MCP endpoint ${mcpUrl}: ${err.message}`,
      { mcpUrl },
    );
  } finally {
    clearTimeout(timeout);
  }
}

function verifyInstalled({ profile, catalog, selectedSkills, skillsOnly }) {
  const issues = [];
  const verifiedSkills = [];

  for (const skill of selectedSkills) {
    const destDir = path.join(profile.skillsDir, skill.id);
    if (!fs.existsSync(destDir)) {
      issues.push(`Skill '${skill.id}' not installed at ${destDir}`);
      continue;
    }
    let ok = true;
    for (const fileEntry of skill.files) {
      const targetFile = path.join(destDir, fileEntry.path);
      if (!fs.existsSync(targetFile)) {
        issues.push(`Missing file '${skill.id}/${fileEntry.path}'`);
        ok = false;
        continue;
      }
      const actualHash = sha256Buffer(fs.readFileSync(targetFile));
      if (actualHash !== fileEntry.sha256) {
        issues.push(`Hash mismatch in '${skill.id}/${fileEntry.path}'`);
        ok = false;
      }
    }
    if (ok) {
      verifiedSkills.push({ id: skill.id, version: skill.version, files: skill.files.length });
    }
  }

  let mcpConfigured = null;
  if (!skillsOnly) {
    if (!fs.existsSync(profile.mcpConfigPath)) {
      issues.push(`MCP config file not found at ${profile.mcpConfigPath}`);
      mcpConfigured = false;
    } else {
      const raw = fs.readFileSync(profile.mcpConfigPath, 'utf8');
      if (/bearer_token_env_var|Authorization|Bearer\s+/i.test(raw)) {
        issues.push(`MCP config ${profile.mcpConfigPath} contains static token/auth settings`);
      }
      if (profile.mcpFormat === 'toml') {
        mcpConfigured =
          tomlAutoeda(raw).includes(catalog.mcp.url) || currentMode(profile, true) === 'managed';
      } else {
        try {
          const parsed = parseJsoncObject(raw, profile.mcpConfigPath);
          const container = getNested(parsed, profile.mcpContainerPath);
          let entry = container?.autoeda;
          if (!entry && Array.isArray(profile.mcpLegacyContainerPaths)) {
            for (const legacyPath of profile.mcpLegacyContainerPaths) {
              const legacyContainer = getNested(parsed, legacyPath);
              if (legacyContainer?.autoeda) {
                entry = legacyContainer.autoeda;
                break;
              }
            }
          }
          mcpConfigured = Boolean(
            entry &&
            (entry.url === catalog.mcp.url ||
              entry.serverUrl === catalog.mcp.url ||
              currentMode(profile, true) === 'managed'),
          );
        } catch {
          issues.push(`Invalid JSON/JSONC in ${profile.mcpConfigPath}`);
          mcpConfigured = false;
        }
      }
      if (!mcpConfigured) {
        issues.push(
          `AutoEDA MCP entry pointing to ${catalog.mcp.url} not found in ${profile.mcpConfigPath}`,
        );
      }
    }
  }

  if (issues.length > 0) {
    throw new InstallerError('VERIFY_FAILED', issues.join('; '), {
      issues,
      verifiedSkills,
      mcpConfigured,
    });
  }

  return { verifiedSkills, mcpConfigured };
}

export async function runInstaller(options) {
  const command = options.command ?? 'install';
  const kitRoot = options.kitRoot ?? DEFAULT_KIT_ROOT;
  const catalog = loadCatalog(kitRoot, options.catalog);
  const resolvedClient =
    !options.client || options.client === 'auto'
      ? detectClient(options.env ?? process.env, options.homeDir ?? os.homedir())
      : options.client;

  const profile = getClientProfile(resolvedClient, options);
  if (options.targetDir) profile.skillsDir = path.resolve(options.targetDir);
  if (options.configPath) profile.mcpConfigPath = path.resolve(options.configPath);

  const selectedSkills = resolveSelectedSkills(catalog, options.skills);

  if (command === 'status') {
    const managed = readManagedState(profile.skillsDir);
    const duplicateSkills = detectDuplicateSkills(profile, selectedSkills, options);
    const warnings = duplicateSkills.map(
      (dup) =>
        `Duplicate copies of '${dup.id}' found outside '${profile.skillsDir}': ${dup.duplicatePaths.join(', ')}`,
    );
    return {
      ok: true,
      command,
      client: resolvedClient,
      skillsDir: profile.skillsDir,
      mcpConfigPath: profile.mcpConfigPath,
      kitVersion: catalog.kitVersion,
      installedState: managed,
      duplicateSkills,
      warnings,
      availableUpdates: Object.entries(managed?.skills ?? {})
        .filter(([id, info]) => {
          const cat = catalog.skills.find((s) => s.id === id);
          return cat && compareSemver(cat.version, info.version) > 0;
        })
        .map(([id, info]) => ({
          id,
          installed: info.version,
          available: catalog.skills.find((s) => s.id === id).version,
        })),
    };
  }

  if (command === 'verify') {
    const localResult = verifyInstalled({
      profile,
      catalog,
      selectedSkills,
      skillsOnly: Boolean(options.skillsOnly),
    });
    const remoteResult = options.checkRemote
      ? await checkRemoteMcp(catalog.mcp.url, selectedSkills, options.fetchImpl)
      : null;
    return {
      ok: true,
      command,
      client: resolvedClient,
      ...localResult,
      remote: remoteResult,
    };
  }

  if (command === 'rollback') {
    const managed = readManagedState(profile.skillsDir);
    if (!managed?.lastBackupDir || !fs.existsSync(managed.lastBackupDir)) {
      throw new InstallerError(
        'NO_BACKUP_AVAILABLE',
        `No backup snapshot available in ${profile.skillsDir}/.autoeda-backup.`,
      );
    }
    const backupDir = managed.lastBackupDir;
    const restored = [];
    for (const entry of fs.readdirSync(backupDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const destSkillDir = path.join(profile.skillsDir, entry.name);
      fs.rmSync(destSkillDir, { recursive: true, force: true });
      fs.cpSync(path.join(backupDir, entry.name), destSkillDir, { recursive: true });
      restored.push(entry.name);
    }
    const prevStateFile = path.join(backupDir, '.autoeda-managed.json');
    if (fs.existsSync(prevStateFile)) {
      fs.copyFileSync(prevStateFile, path.join(profile.skillsDir, '.autoeda-managed.json'));
    }
    return { ok: true, command, client: resolvedClient, restored, backupDir };
  }

  if (command === 'uninstall') {
    const managed = readManagedState(profile.skillsDir);
    const removedSkills = [];
    if (managed?.skills) {
      for (const skillId of Object.keys(managed.skills)) {
        const target = path.join(profile.skillsDir, skillId);
        if (fs.existsSync(target)) {
          if (!options.dryRun) fs.rmSync(target, { recursive: true, force: true });
          removedSkills.push(skillId);
        }
      }
      if (!options.dryRun) {
        fs.rmSync(path.join(profile.skillsDir, '.autoeda-managed.json'), { force: true });
      }
    }
    const mcpResult = options.skillsOnly
      ? { skipped: true }
      : removeAutoedaFromMcpConfig(profile, Boolean(options.dryRun));

    return {
      ok: true,
      command,
      client: resolvedClient,
      removedSkills,
      mcp: mcpResult,
    };
  }

  if (command !== 'install' && command !== 'update') {
    throw new InstallerError(
      'UNKNOWN_COMMAND',
      `Unknown command '${command}'. Use install, update, status, verify, rollback, or uninstall.`,
    );
  }

  let skillsResult = { skipped: true };
  if (!options.mcpOnly) {
    verifySourceSkills(kitRoot, selectedSkills, options.serverMcpVersion);
    skillsResult = installSkillsToDisk({
      kitRoot,
      catalog,
      skillsDir: profile.skillsDir,
      pluginRoot: profile.pluginRoot,
      selectedSkills,
      mode: command,
      force: Boolean(options.force),
      dryRun: Boolean(options.dryRun),
    });
  }

  let mcpResult = { skipped: true };
  if (!options.skillsOnly) {
    const mode = currentMode(profile);
    if (options.unified && options.remote)
      throw new InstallerError('INVALID_ARGUMENT', 'Choose --unified or --remote');
    if (options.loginArgs?.includes('--tools') && mode === 'remote' && !options.unified)
      throw new InstallerError(
        'MIGRATION_REQUIRED',
        'Use --unified to request a desktop integration.',
      );
    if (
      (mode === 'managed' && !options.remote) ||
      (mode !== 'custom' && (options.unified || (options.autoMode && mode === 'empty')))
    ) {
      installRouter(kitRoot, profile, options, resolvedClient);
    }
    mcpResult =
      mode === 'custom'
        ? { configPath: profile.mcpConfigPath, status: 'preserved-custom' }
        : profile.mcpFormat === 'toml'
          ? mergeTomlMcpConfig(profile, catalog.mcp.url, Boolean(options.dryRun))
          : mergeJsonMcpConfig(profile, catalog.mcp.url, Boolean(options.dryRun), {
              migrate: Boolean(options.migrate),
            });
  }

  return {
    ok: true,
    command,
    client: resolvedClient,
    scope: profile.scope,
    kitVersion: catalog.kitVersion,
    mcpUrl: catalog.mcp.url,
    skills: skillsResult,
    mcp: mcpResult,
    nextHumanStep: options.skillsOnly
      ? null
      : 'Complete OAuth 2.1 login with Google in your MCP client and authorize a project in AutoEDA (/connections).',
  };
}

function parseCliArgs(argv) {
  const args = [...argv];
  const command = args[0] && !args[0].startsWith('-') ? args.shift() : 'install';
  const opts = { command, autoMode: true, preflight: true, loginArgs: [] };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    const next = () => {
      i += 1;
      return args[i];
    };
    switch (arg) {
      case '--client':
        opts.client = next();
        break;
      case '--scope':
        opts.scope = next();
        break;
      case '--skills':
        opts.skills = next();
        break;
      case '--target-dir':
        opts.targetDir = next();
        break;
      case '--config-path':
        opts.configPath = next();
        break;
      case '--catalog':
        opts.catalog = next();
        break;
      case '--server-mcp-version':
        opts.serverMcpVersion = next();
        break;
      case '--email':
      case '--tools':
      case '--operations':
      case '--dir':
      case '--search-dir': {
        const value = next();
        if (!value || value.startsWith('--'))
          throw new InstallerError('INVALID_ARGUMENT', 'Missing value for ' + arg);
        opts.loginArgs.push(arg, value);
        break;
      }
      case '--unified':
        opts.unified = true;
        break;
      case '--remote':
        opts.remote = true;
        opts.autoMode = false;
        break;
      case '--mcp-only':
        opts.mcpOnly = true;
        break;
      case '--skills-only':
        opts.skillsOnly = true;
        break;
      case '--plugin':
        opts.plugin = true;
        break;
      case '--check-remote':
        opts.checkRemote = true;
        break;
      case '--dry-run':
        opts.dryRun = true;
        break;
      case '--force':
        opts.force = true;
        break;
      case '--migrate':
        opts.migrate = true;
        break;
      case '--json':
        opts.json = true;
        break;
      case '--help':
      case '-h':
        opts.help = true;
        break;
      default:
        throw new InstallerError('UNKNOWN_FLAG', `Unknown option: ${arg}`);
    }
  }
  return opts;
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  try {
    const opts = parseCliArgs(process.argv.slice(2));
    if (opts.help) {
      console.log(`Usage: node scripts/install.mjs <install|update|status|verify|rollback|uninstall> [options]
Options:
  --client <antigravity|codex|claude-code|cursor|vscode|opencode|auto>
  --scope <global|workspace>
  --skills <all|id1,id2>
  --target-dir <path>
  --config-path <path>
  --catalog <path>
  --server-mcp-version <X.Y.Z>
  --plugin
  --email       Notify this AutoEDA account in the app
  --tools       kicad,easyeda,esp_idf (only for local file integration)
  --dir         Folder to inspect with --tools. --search-dir adds an optional location
  --operations  export,sync (default export)
  --unified     Use the bundled desktop router for a remote installation
  --remote      Keep new installations on remote MCP
  --mcp-only
  --skills-only
  --check-remote
  --dry-run
  --force
  --migrate
  --json`);
      process.exit(0);
    }
    const result = await runInstaller(opts);
    if (opts.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(`AutoEDA Agent Kit [${result.command}] (${result.client}): OK`);
      if (result.skills?.installed) {
        console.log(
          `  Skills -> ${result.skills.skillsDir}: ${result.skills.installed.map((s) => `${s.id}@${s.version}`).join(', ')}`,
        );
      }
      if (result.mcp && !result.mcp.skipped) {
        console.log(`  MCP (${result.mcp.status}) -> ${result.mcp.configPath}`);
      }
      if (Array.isArray(result.warnings)) {
        for (const w of result.warnings) {
          console.warn(`  Warning: ${w}`);
        }
      }
      if (result.nextHumanStep) {
        console.log(`  Next step (human): ${result.nextHumanStep}`);
      }
    }
  } catch (err) {
    const code = err instanceof InstallerError ? err.code : 'INSTALLER_ERROR';
    console.error(`[${code}] ${err.message}`);
    process.exit(1);
  }
}
