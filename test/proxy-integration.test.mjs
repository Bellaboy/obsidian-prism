import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const proxyInt = require('../src/platform/proxy-integration.cjs');

test('parseValidProxyUrl accepts safe loopback URLs and rejects shell metacharacters', () => {
  const ok = proxyInt.parseValidProxyUrl('http://127.0.0.1:7897/');
  assert.equal(ok.ok, true);
  assert.equal(ok.url, 'http://127.0.0.1:7897');
  assert.equal(ok.port, 7897);

  assert.equal(proxyInt.parseValidProxyUrl('http://127.0.0.1:7897; calc').ok, false);
  assert.equal(proxyInt.parseValidProxyUrl('javascript:alert(1)').ok, false);
});

test('ensureDefaultPrismProxyConfig migrates AntigravityContextMeter proxy once without overwriting user choice', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-proxy-mig-'));
  try {
    const localAppData = path.join(tmpDir, 'LocalAppData');
    const hostConfigDir = path.join(tmpDir, 'GeminiConfig');
    fs.mkdirSync(path.join(localAppData, 'AntigravityContextMeter'), { recursive: true });
    fs.writeFileSync(
      path.join(localAppData, 'AntigravityContextMeter', 'modules.json'),
      JSON.stringify({ schemaVersion: '0.8.8', modules: { proxy: { enabled: true, proxyUrl: 'http://127.0.0.1:7897' } } }),
      'utf8'
    );

    const first = proxyInt.ensureDefaultPrismProxyConfig({ hostConfigDir, localAppDataDir: localAppData });
    assert.equal(first.created, true);
    assert.equal(first.migratedFromContextMeter, true);
    assert.equal(first.customProxyUrl, 'http://127.0.0.1:7897');

    // User manually disables proxy later -> ensureDefaultPrismProxyConfig preserves user choice
    fs.writeFileSync(first.configPath, JSON.stringify({ version: 1, proxyMode: 'direct', customProxyUrl: '' }), 'utf8');
    const second = proxyInt.ensureDefaultPrismProxyConfig({ hostConfigDir, localAppDataDir: localAppData });
    assert.equal(second.created, false);
    assert.equal(second.existed, true);
    assert.equal(second.proxyMode, 'direct');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('applyProxyFlagsToArguments preserves existing flags, replaces stale proxy flags, and strips when disabled', () => {
  const active = {
    enabled: true,
    proxyUrl: 'http://127.0.0.1:7897',
    port: 7897,
    args: ['--proxy-server=http://127.0.0.1:7897', '--proxy-bypass-list=localhost;127.0.0.1;<local>'],
  };
  const added = proxyInt.applyProxyFlagsToArguments('--remote-debugging-port=0 --proxy-server=http://127.0.0.1:9999', active);
  assert.equal(added.changed, true);
  assert.equal(
    added.args,
    '--remote-debugging-port=0 --proxy-server=http://127.0.0.1:7897 "--proxy-bypass-list=localhost;127.0.0.1;<local>"'
  );

  const stripped = proxyInt.applyProxyFlagsToArguments(added.args, { enabled: false, args: [] });
  assert.equal(stripped.changed, true);
  assert.equal(stripped.args, '--remote-debugging-port=0');
});

test('findExternalNoTunProxyDoctorScript picks highest semver doctor.ps1', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-proxy-doc-'));
  try {
    const v1 = path.join(tmpDir, 'antigravity-proxy', 'v2.5.0', 'ide-win-x64');
    const v2 = path.join(tmpDir, 'antigravity-proxy', 'v2.6.4', 'ide-win-x64');
    fs.mkdirSync(v1, { recursive: true });
    fs.mkdirSync(v2, { recursive: true });
    fs.writeFileSync(path.join(v1, 'doctor.ps1'), '# old', 'utf8');
    fs.writeFileSync(path.join(v2, 'doctor.ps1'), '# new', 'utf8');

    const picked = proxyInt.findExternalNoTunProxyDoctorScript({ localAppDataDir: tmpDir });
    assert.equal(picked, path.join(v2, 'doctor.ps1'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
