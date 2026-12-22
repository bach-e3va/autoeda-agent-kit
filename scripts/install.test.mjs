import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { InstallerError, runInstaller, sha256Buffer, stripJsonc } from './install.mjs';

const KIT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let tmpRoot;

beforeEach(() => {
  tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'autoeda-kit-test-'));
});

afterEach(() => {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

describe('AutoEDA Agent Kit installer', () => {
  it('installs complete skills and merges Antigravity MCP config idempotently preserving existing servers', async () => {
    const homeDir = path.join(tmpRoot, 'home');
    const configPath = path.join(homeDir, '.gemini', 'config', 'mcp_config.json');
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(
      configPath,
      JSON.stringify({
        mcpServers: {
          blender: { command: 'uvx', args: ['blender-mcp'] },
        },
      }),
      'utf8',
    );

    const first = await runInstaller({
      command: 'install',
      client: 'antigravity',
      homeDir,
      kitRoot: KIT_ROOT,
    });
    const catalog = JSON.parse(fs.readFileSync(path.join(KIT_ROOT, 'catalog.json'), 'utf8'));
    const expectedSkillCount = catalog.skills.length;
    assert.ok(expectedSkillCount >= 2);
    assert.equal(first.ok, true);
    assert.equal(first.skills.installed.length, expectedSkillCount);
    assert.equal(first.mcp.status, 'updated');
    assert.deepEqual(first.mcp.preservedServers, ['blender']);

    // Complete files including all 5 references
    const reqSkillDir = path.join(homeDir, '.gemini', 'config', 'skills', 'autoeda-requirements');
    assert.equal(fs.existsSync(path.join(reqSkillDir, 'SKILL.md')), true);
    assert.equal(fs.existsSync(path.join(reqSkillDir, 'AGENTS.md')), true);
    assert.equal(fs.existsSync(path.join(reqSkillDir, 'manifest.json')), true);
    assert.equal(fs.existsSync(path.join(reqSkillDir, 'references', 'fsd-structure.md')), true);
    assert.equal(
      fs.existsSync(path.join(reqSkillDir, 'references', 'requirement-quality.md')),
      true,
    );

    // Backup exists and JSON preserves blender + adds autoeda without tokens
    assert.equal(fs.existsSync(`${configPath}.autoeda.bak`), true);
    const merged = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    assert.deepEqual(merged.mcpServers.blender, { command: 'uvx', args: ['blender-mcp'] });
    assert.deepEqual(merged.mcpServers.autoeda, {
      url: 'https://autoeda-api.bachencode2.workers.dev/mcp',
    });

    // Handles Windows UTF-8 BOM cleanly on existing JSON config
    const bomConfig = path.join(tmpRoot, 'bom_mcp_config.json');
    fs.writeFileSync(bomConfig, `\uFEFF{"mcpServers":{"keep":{"command":"node"}}}`, 'utf8');
    const bomRes = await runInstaller({
      command: 'install',
      client: 'antigravity',
      homeDir,
      configPath: bomConfig,
      kitRoot: KIT_ROOT,
    });
    assert.equal(bomRes.mcp.status, 'updated');
    assert.deepEqual(bomRes.mcp.preservedServers, ['keep']);

    // Idempotent re-run
    const second = await runInstaller({
      command: 'install',
      client: 'antigravity',
      homeDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(second.mcp.status, 'unchanged');

    // Verify succeeds
    const verified = await runInstaller({
      command: 'verify',
      client: 'antigravity',
      homeDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(verified.ok, true);
    assert.equal(verified.mcpConfigured, true);
    assert.equal(verified.verifiedSkills.length, expectedSkillCount);
  });

  it('merges TOML for Codex without adding static bearer tokens and supports claude-code, cursor, vscode, opencode', async () => {
    const homeDir = path.join(tmpRoot, 'home');
    const workspaceDir = path.join(tmpRoot, 'ws');
    fs.mkdirSync(workspaceDir, { recursive: true });

    const codexConfig = path.join(homeDir, '.codex', 'config.toml');
    fs.mkdirSync(path.dirname(codexConfig), { recursive: true });
    fs.writeFileSync(
      codexConfig,
      'model = "gpt-5"\n\n[mcp_servers.other]\nurl = "https://other.example/mcp"\n',
      'utf8',
    );

    const codexRes = await runInstaller({
      command: 'install',
      client: 'codex',
      homeDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(codexRes.mcp.status, 'updated');
    const toml = fs.readFileSync(codexConfig, 'utf8');
    assert.match(toml, /\[mcp_servers\.other\]/);
    assert.match(
      toml,
      /\[mcp_servers\.autoeda\]\nurl = "https:\/\/autoeda-api\.bachencode2\.workers\.dev\/mcp"/,
    );
    assert.equal(toml.includes('bearer_token_env_var'), false);

    // Claude Code, Cursor, VS Code (workspace), OpenCode
    for (const [client, expectedContainer] of [
      ['claude-code', 'mcpServers'],
      ['cursor', 'mcpServers'],
      ['vscode', 'servers'],
      ['opencode', 'mcp'],
    ]) {
      const res = await runInstaller({
        command: 'install',
        client,
        homeDir,
        workspaceDir,
        kitRoot: KIT_ROOT,
      });
      assert.equal(res.ok, true);
      const raw = JSON.parse(fs.readFileSync(res.mcp.configPath, 'utf8'));
      assert.ok(raw[expectedContainer]);
    }
  });

  it('supports individual skill install, update detection, local modification guard, rollback, and clean uninstall', async () => {
    const homeDir = path.join(tmpRoot, 'home');

    // Individual skill install
    const single = await runInstaller({
      command: 'install',
      client: 'antigravity',
      skills: 'autoeda-mcp',
      homeDir,
      kitRoot: KIT_ROOT,
    });
    assert.deepEqual(
      single.skills.installed.map((s) => s.id),
      ['autoeda-mcp'],
    );
    assert.equal(
      fs.existsSync(path.join(homeDir, '.gemini', 'config', 'skills', 'autoeda-requirements')),
      false,
    );

    // Simulate local manual modification -> update must block without --force
    const installedSkillMd = path.join(
      homeDir,
      '.gemini',
      'config',
      'skills',
      'autoeda-mcp',
      'SKILL.md',
    );
    fs.appendFileSync(installedSkillMd, '\n# local tweak\n', 'utf8');

    await assert.rejects(
      () =>
        runInstaller({
          command: 'update',
          client: 'antigravity',
          skills: 'autoeda-mcp',
          homeDir,
          kitRoot: KIT_ROOT,
        }),
      (err) => err instanceof InstallerError && err.code === 'LOCAL_MODIFICATIONS_DETECTED',
    );

    // Force update overwrites and saves backup, then rollback restores local tweak
    const updated = await runInstaller({
      command: 'update',
      client: 'antigravity',
      skills: 'autoeda-mcp',
      force: true,
      homeDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(updated.ok, true);
    assert.equal(fs.readFileSync(installedSkillMd, 'utf8').includes('# local tweak'), false);

    const rolledBack = await runInstaller({
      command: 'rollback',
      client: 'antigravity',
      homeDir,
      kitRoot: KIT_ROOT,
    });
    assert.deepEqual(rolledBack.restored, ['autoeda-mcp']);
    assert.equal(fs.readFileSync(installedSkillMd, 'utf8').includes('# local tweak'), true);

    // Add unrelated skill + server and verify uninstall only removes AutoEDA items
    const customSkill = path.join(
      homeDir,
      '.gemini',
      'config',
      'skills',
      'custom-skill',
      'SKILL.md',
    );
    fs.mkdirSync(path.dirname(customSkill), { recursive: true });
    fs.writeFileSync(customSkill, '# keep me', 'utf8');

    const uninstalled = await runInstaller({
      command: 'uninstall',
      client: 'antigravity',
      homeDir,
      kitRoot: KIT_ROOT,
    });
    assert.deepEqual(uninstalled.removedSkills, ['autoeda-mcp']);
    assert.equal(fs.existsSync(customSkill), true);
  });

  it('rejects corrupt hashes, incomplete skills, incompatible MCP versions, invalid JSON, and web-only clients', async () => {
    const homeDir = path.join(tmpRoot, 'home');

    // Incompatible MCP version
    await assert.rejects(
      () =>
        runInstaller({
          command: 'install',
          client: 'antigravity',
          serverMcpVersion: '0.6.0',
          homeDir,
          kitRoot: KIT_ROOT,
        }),
      (err) => err instanceof InstallerError && err.code === 'INCOMPATIBLE_MCP_VERSION',
    );

    // Web-only client
    await assert.rejects(
      () =>
        runInstaller({
          command: 'install',
          client: 'claude',
          homeDir,
          kitRoot: KIT_ROOT,
        }),
      (err) => err instanceof InstallerError && err.code === 'UNSUPPORTED_AUTO_INSTALL',
    );

    // Invalid JSON config must fail without overwriting
    const brokenConfig = path.join(homeDir, '.gemini', 'config', 'mcp_config.json');
    fs.mkdirSync(path.dirname(brokenConfig), { recursive: true });
    fs.writeFileSync(brokenConfig, '{ invalid json ', 'utf8');

    await assert.rejects(
      () =>
        runInstaller({
          command: 'install',
          client: 'antigravity',
          homeDir,
          kitRoot: KIT_ROOT,
        }),
      (err) => err instanceof InstallerError && err.code === 'INVALID_MCP_CONFIG',
    );
    assert.equal(fs.readFileSync(brokenConfig, 'utf8'), '{ invalid json ');

    // Tampered catalog hash / incomplete skill
    const fakeKit = path.join(tmpRoot, 'fake-kit');
    fs.cpSync(KIT_ROOT, fakeKit, { recursive: true });
    const badCatalogPath = path.join(fakeKit, 'catalog.json');
    const badCatalog = JSON.parse(fs.readFileSync(badCatalogPath, 'utf8'));
    badCatalog.skills[0].files[0].sha256 = sha256Buffer(Buffer.from('corrupt'));
    fs.writeFileSync(badCatalogPath, JSON.stringify(badCatalog, null, 2), 'utf8');

    await assert.rejects(
      () =>
        runInstaller({
          command: 'install',
          client: 'codex',
          homeDir,
          kitRoot: fakeKit,
          catalog: badCatalogPath,
        }),
      (err) => err instanceof InstallerError && err.code === 'HASH_MISMATCH',
    );

    fs.rmSync(
      path.join(fakeKit, 'skills', 'autoeda-requirements', 'references', 'fsd-structure.md'),
    );
    const cleanCatalog = JSON.parse(fs.readFileSync(path.join(KIT_ROOT, 'catalog.json'), 'utf8'));
    fs.writeFileSync(badCatalogPath, JSON.stringify(cleanCatalog, null, 2), 'utf8');

    await assert.rejects(
      () =>
        runInstaller({
          command: 'install',
          client: 'codex',
          homeDir,
          kitRoot: fakeKit,
          catalog: badCatalogPath,
        }),
      (err) => err instanceof InstallerError && err.code === 'INCOMPLETE_SKILL',
    );
  });

  it('supports JSONC comments/trailing commas, OpenCode mcp.autoeda legacy verify/migrate/uninstall, remote version check, and duplicate skill warnings', async () => {
    const homeDir = path.join(tmpRoot, 'home-opencode');
    const opencodeJsonc = path.join(homeDir, '.config', 'opencode', 'opencode.jsonc');
    fs.mkdirSync(path.dirname(opencodeJsonc), { recursive: true });
    fs.writeFileSync(
      opencodeJsonc,
      `// OpenCode config with comments and trailing commas\n{\n  /* Legacy mcp.<name> written by opencode mcp add */\n  "mcp": {\n    "autoeda": {\n      "type": "remote",\n      "url": "https://autoeda-api.bachencode2.workers.dev/mcp",\n    },\n    "other": { "type": "remote", "url": "https://other.example/mcp" },\n  },\n}\n`,
      'utf8',
    );

    // stripJsonc preserves // inside string URLs
    const stripped = JSON.parse(stripJsonc(fs.readFileSync(opencodeJsonc, 'utf8')));
    assert.equal(stripped.mcp.autoeda.url, 'https://autoeda-api.bachencode2.workers.dev/mcp');

    // install preserves legacy mcp.autoeda without duplicating into mcp.servers
    const res = await runInstaller({
      command: 'install',
      client: 'opencode',
      homeDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(res.mcp.status, 'unchanged');
    assert.equal(res.mcp.variant, 'legacy');

    const releaseCatalog = JSON.parse(fs.readFileSync(path.join(KIT_ROOT, 'catalog.json'), 'utf8'));
    const compatibleServerVersion = releaseCatalog.skills
      .map((skill) => skill.mcpMinVersion)
      .sort((left, right) => {
        const a = left.split('.').map(Number);
        const b = right.split('.').map(Number);
        return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
      })
      .at(-1);
    // verify passes on legacy mcp.autoeda + --check-remote checks /api/v1/mcp/setup mcpVersion
    const verified = await runInstaller({
      command: 'verify',
      client: 'opencode',
      homeDir,
      kitRoot: KIT_ROOT,
      checkRemote: true,
      fetchImpl: async (url) => {
        if (String(url).endsWith('/api/v1/mcp/setup')) {
          return new Response(JSON.stringify({ mcpVersion: compatibleServerVersion }), {
            status: 200,
          });
        }
        return new Response('Unauthorized', {
          status: 401,
          headers: { 'www-authenticate': 'Bearer realm="AutoEDA"' },
        });
      },
    });
    assert.equal(verified.ok, true);
    assert.equal(verified.mcpConfigured, true);
    assert.equal(verified.remote.oauthProtected, true);
    assert.equal(verified.remote.mcpVersion, compatibleServerVersion);

    // Rejects remote server older than skill.mcpMinVersion
    await assert.rejects(
      () =>
        runInstaller({
          command: 'verify',
          client: 'opencode',
          homeDir,
          kitRoot: KIT_ROOT,
          checkRemote: true,
          fetchImpl: async (url) => {
            if (String(url).endsWith('/api/v1/mcp/setup')) {
              return new Response(JSON.stringify({ mcpVersion: '0.5.0' }), { status: 200 });
            }
            return new Response('Unauthorized', { status: 401 });
          },
        }),
      (err) => err instanceof InstallerError && err.code === 'INCOMPATIBLE_MCP_VERSION',
    );

    // Duplicate skill copy in ~/.agents/skills produces warning in status
    const dupDir = path.join(homeDir, '.agents', 'skills', 'autoeda-mcp');
    fs.mkdirSync(dupDir, { recursive: true });
    fs.writeFileSync(path.join(dupDir, 'SKILL.md'), '# dup', 'utf8');
    const st = await runInstaller({
      command: 'status',
      client: 'opencode',
      homeDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(st.duplicateSkills.length, 1);
    assert.match(st.warnings[0], /Duplicate copies of 'autoeda-mcp'/);

    // --migrate moves mcp.autoeda -> mcp.servers.autoeda while preserving other servers
    const migrated = await runInstaller({
      command: 'install',
      client: 'opencode',
      homeDir,
      kitRoot: KIT_ROOT,
      migrate: true,
    });
    assert.equal(migrated.mcp.status, 'migrated');
    const migratedJson = JSON.parse(fs.readFileSync(opencodeJsonc, 'utf8'));
    assert.equal(migratedJson.mcp.autoeda, undefined);
    assert.equal(
      migratedJson.mcp.servers.autoeda.url,
      'https://autoeda-api.bachencode2.workers.dev/mcp',
    );
    assert.ok(migratedJson.mcp.other);

    // Also verifies existing opencode.json when opencode.jsonc is absent, and uninstall removes both shapes
    const wsDir = path.join(tmpRoot, 'ws-opencode');
    const wsJson = path.join(wsDir, 'opencode.json');
    fs.mkdirSync(wsDir, { recursive: true });
    fs.writeFileSync(
      wsJson,
      JSON.stringify({
        mcp: {
          autoeda: { type: 'remote', url: 'https://autoeda-api.bachencode2.workers.dev/mcp' },
        },
      }),
      'utf8',
    );
    const removed = await runInstaller({
      command: 'uninstall',
      client: 'opencode',
      scope: 'workspace',
      homeDir,
      workspaceDir: wsDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(removed.mcp.configPath, wsJson);
    assert.equal(removed.mcp.status, 'removed');
  });

  it('supports Antigravity plugin install, cross-path duplicate detection, legacy serverUrl preservation, and clean version update', async () => {
    const homeDir = path.join(tmpRoot, 'home-agy');
    const workspaceDir = path.join(tmpRoot, 'ws-agy');
    fs.mkdirSync(workspaceDir, { recursive: true });

    // Existing legacy serverUrl MCP config + unrelated server must be preserved
    const mcpConfigPath = path.join(homeDir, '.gemini', 'config', 'mcp_config.json');
    fs.mkdirSync(path.dirname(mcpConfigPath), { recursive: true });
    fs.writeFileSync(
      mcpConfigPath,
      JSON.stringify({
        mcpServers: {
          blender: { command: 'uvx', args: ['blender-mcp'] },
          autoeda: { serverUrl: 'https://autoeda-api.bachencode2.workers.dev/mcp' },
        },
      }),
      'utf8',
    );

    // Install as Antigravity native plugin
    const pluginInstall = await runInstaller({
      command: 'install',
      client: 'antigravity',
      plugin: true,
      homeDir,
      workspaceDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(pluginInstall.ok, true);
    assert.equal(pluginInstall.mcp.status, 'unchanged');
    assert.equal(pluginInstall.mcp.variant, 'legacy');
    assert.deepEqual(pluginInstall.mcp.preservedServers, ['blender']);
    assert.equal(
      fs.existsSync(path.join(homeDir, '.gemini', 'config', 'plugins', 'autoeda', 'plugin.json')),
      true,
    );

    // Duplicate in ~/.gemini/config/skills/ and workspace .agents/skills/ must be detected by status --plugin
    const globalDup = path.join(homeDir, '.gemini', 'config', 'skills', 'autoeda-mcp');
    const wsDup = path.join(workspaceDir, '.agents', 'skills', 'autoeda-requirements');
    fs.mkdirSync(globalDup, { recursive: true });
    fs.mkdirSync(wsDup, { recursive: true });
    fs.writeFileSync(path.join(globalDup, 'SKILL.md'), '# old', 'utf8');
    fs.writeFileSync(path.join(wsDup, 'SKILL.md'), '# ws dup', 'utf8');

    const st = await runInstaller({
      command: 'status',
      client: 'antigravity',
      plugin: true,
      homeDir,
      workspaceDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(st.duplicateSkills.length, 2);
    assert.ok(st.warnings.some((w) => w.includes('autoeda-mcp')));
    assert.ok(st.warnings.some((w) => w.includes('autoeda-requirements')));

    // Clean update from a prior managed version (simulated 2.0.0) creates backup and restores latest hashes
    const managedPath = path.join(
      homeDir,
      '.gemini',
      'config',
      'plugins',
      'autoeda',
      'skills',
      '.autoeda-managed.json',
    );
    const managed = JSON.parse(fs.readFileSync(managedPath, 'utf8'));
    managed.kitVersion = '2.0.0';
    managed.skills['autoeda-mcp'].version = '2.0.0';
    fs.writeFileSync(managedPath, `${JSON.stringify(managed, null, 2)}\n`, 'utf8');

    const stBeforeUpdate = await runInstaller({
      command: 'status',
      client: 'antigravity',
      plugin: true,
      homeDir,
      workspaceDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(stBeforeUpdate.availableUpdates.length, 1);
    assert.equal(stBeforeUpdate.availableUpdates[0].id, 'autoeda-mcp');

    const updated = await runInstaller({
      command: 'update',
      client: 'antigravity',
      plugin: true,
      skillsOnly: true,
      homeDir,
      workspaceDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(updated.ok, true);
    assert.ok(updated.skills.backupDir);
    assert.equal(fs.existsSync(updated.skills.backupDir), true);

    const verified = await runInstaller({
      command: 'verify',
      client: 'antigravity',
      plugin: true,
      homeDir,
      workspaceDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(verified.ok, true);
    assert.equal(verified.mcpConfigured, true);
  });

  it('validate.mjs catches retired tools, contradictory catalog minVersion, and missing skills in docs', () => {
    const kitCopy = path.join(tmpRoot, 'kit-validate');
    fs.cpSync(KIT_ROOT, kitCopy, { recursive: true });
    const runValidate = () =>
      execFileSync(process.execPath, [path.join(kitCopy, 'scripts', 'validate.mjs')], {
        cwd: kitCopy,
        stdio: 'pipe',
      });

    runValidate();

    // 1. Retired MCP tool in an installer guide
    const codexGuide = path.join(kitCopy, 'installers', 'codex', 'README.md');
    const origCodex = fs.readFileSync(codexGuide, 'utf8');
    fs.appendFileSync(codexGuide, '\nUsa `list_projects` para probar.\n');
    assert.throws(runValidate, /retired MCP tool 'list_projects'/);
    fs.writeFileSync(codexGuide, origCodex);

    // 2. Missing official skill in AGENTS.md
    const agentsMd = path.join(kitCopy, 'AGENTS.md');
    const origAgents = fs.readFileSync(agentsMd, 'utf8');
    fs.writeFileSync(agentsMd, origAgents.replace('autoeda-firmware', 'autoeda-fw-removed'));
    assert.throws(runValidate, /missing official skill 'autoeda-firmware'/);
    fs.writeFileSync(agentsMd, origAgents);

    // 3. Contradictory mcp.minVersion vs skill mcpMinVersion
    const buildCat = path.join(kitCopy, 'scripts', 'build-catalog.mjs');
    const origBuild = fs.readFileSync(buildCat, 'utf8');
    fs.writeFileSync(
      buildCat,
      origBuild.replace('derivedMcpMinVersion ?? DEFAULT_MCP_MIN_VERSION', "'0.7.0'"),
    );
    execFileSync(process.execPath, [buildCat], { cwd: kitCopy, stdio: 'pipe' });
    assert.throws(runValidate, /older than skill mcpMinVersion/);
  });
});

it('installs a single managed stdio server and preserves it across updates', async () => {
  for (const client of ['codex', 'cursor', 'claude-code', 'vscode', 'opencode', 'antigravity']) {
    const opts = {
      client,
      homeDir: tmpRoot,
      workspaceDir: tmpRoot,
      configPath: path.join(tmpRoot, client + '.config'),
      mcpOnly: true,
    };
    await runInstaller({ ...opts, command: 'install', unified: true });
    const first = fs.readFileSync(opts.configPath, 'utf8');
    assert.match(first, /mcp-local/);
    assert.doesNotMatch(first, /https:\/\//);
    for (let i = 0; i < 2; i++) await runInstaller({ ...opts, command: 'update' });
    assert.equal(fs.readFileSync(opts.configPath, 'utf8'), first);
  }
});
it('does not overwrite an existing custom stdio server on update', async () => {
  const configPath = path.join(tmpRoot, 'config.toml');
  const original = '[mcp_servers.autoeda]\ncommand = "node"\nargs = ["custom.mjs","mcp-local"]\n';
  fs.writeFileSync(configPath, original);
  await runInstaller({
    command: 'update',
    client: 'codex',
    configPath,
    homeDir: tmpRoot,
    mcpOnly: true,
  });
  assert.equal(fs.readFileSync(configPath, 'utf8'), original);
});

it('keeps the original remote when the desktop probe fails', async () => {
  const configPath = path.join(tmpRoot, 'rollback.toml');
  const prior = '[mcp_servers.autoeda]\nurl = "https://autoeda-api.bachencode2.workers.dev/mcp"\n';
  fs.writeFileSync(configPath, prior);
  const kitRoot = path.join(tmpRoot, 'offline');
  fs.mkdirSync(path.join(kitRoot, 'bridge'), { recursive: true });
  fs.writeFileSync(path.join(kitRoot, 'bridge', 'autoeda-bridge.mjs'), 'process.exit(1)');
  fs.copyFileSync(path.resolve('catalog.json'), path.join(kitRoot, 'catalog.json'));
  await assert.rejects(
    runInstaller({
      kitRoot,
      command: 'install',
      client: 'codex',
      configPath,
      homeDir: tmpRoot,
      mcpOnly: true,
      preflight: true,
      unified: true,
    }),
    /configuración MCP anterior/,
  );
  assert.equal(fs.readFileSync(configPath, 'utf8'), prior);
});
