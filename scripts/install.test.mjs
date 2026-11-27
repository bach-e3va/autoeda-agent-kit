import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { InstallerError, runInstaller, sha256Buffer } from './install.mjs';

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
    assert.equal(first.ok, true);
    assert.equal(first.skills.installed.length, 2);
    assert.equal(first.mcp.status, 'updated');
    assert.deepEqual(first.mcp.preservedServers, ['blender']);

    // Complete files including all 5 references
    const reqSkillDir = path.join(homeDir, '.gemini', 'config', 'skills', 'autoeda-requirements');
    assert.equal(fs.existsSync(path.join(reqSkillDir, 'SKILL.md')), true);
    assert.equal(fs.existsSync(path.join(reqSkillDir, 'AGENTS.md')), true);
    assert.equal(fs.existsSync(path.join(reqSkillDir, 'manifest.json')), true);
    assert.equal(fs.existsSync(path.join(reqSkillDir, 'references', 'fsd-structure.md')), true);
    assert.equal(fs.existsSync(path.join(reqSkillDir, 'references', 'requirement-quality.md')), true);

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
    assert.equal(verified.verifiedSkills.length, 2);
  });

  it('merges TOML for Codex without adding static bearer tokens and supports claude-code, cursor, vscode, opencode', async () => {
    const homeDir = path.join(tmpRoot, 'home');
    const workspaceDir = path.join(tmpRoot, 'ws');
    fs.mkdirSync(workspaceDir, { recursive: true });

    const codexConfig = path.join(homeDir, '.codex', 'config.toml');
    fs.mkdirSync(path.dirname(codexConfig), { recursive: true });
    fs.writeFileSync(codexConfig, 'model = "gpt-5"\n\n[mcp_servers.other]\nurl = "https://other.example/mcp"\n', 'utf8');

    const codexRes = await runInstaller({
      command: 'install',
      client: 'codex',
      homeDir,
      kitRoot: KIT_ROOT,
    });
    assert.equal(codexRes.mcp.status, 'updated');
    const toml = fs.readFileSync(codexConfig, 'utf8');
    assert.match(toml, /\[mcp_servers\.other\]/);
    assert.match(toml, /\[mcp_servers\.autoeda\]\nurl = "https:\/\/autoeda-api\.bachencode2\.workers\.dev\/mcp"/);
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
    const installedSkillMd = path.join(homeDir, '.gemini', 'config', 'skills', 'autoeda-mcp', 'SKILL.md');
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
    const customSkill = path.join(homeDir, '.gemini', 'config', 'skills', 'custom-skill', 'SKILL.md');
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

    fs.rmSync(path.join(fakeKit, 'skills', 'autoeda-requirements', 'references', 'fsd-structure.md'));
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
});
