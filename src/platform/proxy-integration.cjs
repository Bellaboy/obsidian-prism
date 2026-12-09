// Obsidian Prism No-TUN 代理整合器：配置迁移 (~/.gemini/config/obsidian-prism-proxy.json)、快捷方式代理参数与 antigravity-proxy 维护
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { isAntigravityShortcutTarget } = require('./shortcut-flags.cjs');
const { runWindowsShortcutAdapter } = require('./win-lnk.cjs');

const DEFAULT_LOOPBACK_PROXY_URL = 'http://127.0.0.1:7897';
const DEFAULT_PROXY_BYPASS_LIST = 'localhost;127.0.0.1;<local>';
const PROXY_CONFIG_FILENAME = 'obsidian-prism-proxy.json';
const PROXY_SERVER_PREFIX = '--proxy-server=';
const PROXY_BYPASS_PREFIX = '--proxy-bypass-list=';

function isTestEnv() {
  if (process.env.NODE_ENV === 'test' || process.env.NODE_TEST_CONTEXT) return true;
  return Array.isArray(process.execArgv) && process.execArgv.some((a) => a === '--test' || a.startsWith('--test-'));
}

function parseValidProxyUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s || s.length > 256 || /[\x00-\x20"'`<>|&;]/.test(s)) return { ok: false };
  try {
    const u = new URL(s);
    if (!['http:', 'https:', 'socks5:', 'socks4:'].includes(u.protocol)) return { ok: false };
    if (!u.hostname) return { ok: false };
    const port = Number(u.port || (u.protocol === 'https:' ? 443 : 80));
    if (!Number.isInteger(port) || port < 1 || port > 65535) return { ok: false };
    return { ok: true, url: s.replace(/\/+$/, ''), host: u.hostname, port, protocol: u.protocol };
  } catch {
    return { ok: false };
  }
}

function readLegacyContextMeterProxy(opts = {}) {
  const fsImpl = opts.fs || fs;
  const env = opts.env || process.env;
  const localAppData = opts.localAppDataDir || env.LOCALAPPDATA || path.join(opts.homeDir || os.homedir(), 'AppData', 'Local');
  if (!localAppData) return null;
  const modFile = path.join(localAppData, 'AntigravityContextMeter', 'modules.json');
  try {
    if (!fsImpl.existsSync(modFile)) return null;
    const raw = JSON.parse(fsImpl.readFileSync(modFile, 'utf8').replace(/^\uFEFF/, ''));
    const modProxy = raw?.modules?.proxy;
    if (modProxy && modProxy.enabled === true) {
      const parsed = parseValidProxyUrl(modProxy.proxyUrl || DEFAULT_LOOPBACK_PROXY_URL);
      return parsed.ok ? parsed : parseValidProxyUrl(DEFAULT_LOOPBACK_PROXY_URL);
    }
    if (raw && raw.proxy === true) {
      const parsed = parseValidProxyUrl(raw.proxyUrl || DEFAULT_LOOPBACK_PROXY_URL);
      return parsed.ok ? parsed : parseValidProxyUrl(DEFAULT_LOOPBACK_PROXY_URL);
    }
  } catch {}
  return null;
}

function ensureDefaultPrismProxyConfig(opts = {}) {
  const fsImpl = opts.fs || fs;
  const homeDir = opts.homeDir || os.homedir();
  const hostConfigDir = opts.hostConfigDir || path.join(homeDir, '.gemini', 'config');
  const configPath = path.join(hostConfigDir, PROXY_CONFIG_FILENAME);

  try {
    if (fsImpl.existsSync(configPath)) {
      const existing = JSON.parse(fsImpl.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
      return {
        created: false,
        existed: true,
        configPath,
        proxyMode: existing?.proxyMode || 'direct',
        customProxyUrl: existing?.customProxyUrl || '',
      };
    }
  } catch {
    return { created: false, existed: true, configPath, error: 'malformed_proxy_config' };
  }

  const migrated = readLegacyContextMeterProxy(opts);
  const fallbackUrl = opts.defaultProxyUrl ? parseValidProxyUrl(opts.defaultProxyUrl) : null;
  const chosen = migrated || (fallbackUrl && fallbackUrl.ok ? fallbackUrl : null);
  if (!chosen) {
    return { created: false, existed: false, configPath, skipped: 'no_proxy_requested' };
  }

  const payload = { version: 1, proxyMode: 'custom', customProxyUrl: chosen.url };
  try {
    fsImpl.mkdirSync(hostConfigDir, { recursive: true });
    const tmp = `${configPath}.${process.pid}.tmp`;
    fsImpl.writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
    fsImpl.renameSync(tmp, configPath);
    return {
      created: true,
      existed: false,
      migratedFromContextMeter: Boolean(migrated),
      configPath,
      ...payload,
    };
  } catch (err) {
    return { created: false, existed: false, configPath, error: String(err?.message || err) };
  }
}

function resolveActiveChromiumProxyConfig(opts = {}) {
  const fsImpl = opts.fs || fs;
  const homeDir = opts.homeDir || os.homedir();
  const hostConfigDir = opts.hostConfigDir || path.join(homeDir, '.gemini', 'config');
  const configPath = path.join(hostConfigDir, PROXY_CONFIG_FILENAME);
  try {
    if (!fsImpl.existsSync(configPath)) return { enabled: false, proxyUrl: '', port: 0, args: [] };
    const raw = JSON.parse(fsImpl.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
    if (raw?.proxyMode !== 'custom') return { enabled: false, proxyUrl: '', port: 0, args: [] };
    const parsed = parseValidProxyUrl(raw.customProxyUrl);
    if (!parsed.ok) return { enabled: false, proxyUrl: '', port: 0, args: [] };
    return {
      enabled: true,
      proxyUrl: parsed.url,
      host: parsed.host,
      port: parsed.port,
      args: [
        `${PROXY_SERVER_PREFIX}${parsed.url}`,
        `${PROXY_BYPASS_PREFIX}${DEFAULT_PROXY_BYPASS_LIST}`,
      ],
    };
  } catch {
    return { enabled: false, proxyUrl: '', port: 0, args: [] };
  }
}

function tokenizeCliArgs(rawArgs) {
  const s = String(rawArgs || '');
  const tokens = [];
  let i = 0;
  while (i < s.length) {
    while (i < s.length && (s[i] === ' ' || s[i] === '\t' || s[i] === '\r' || s[i] === '\n')) i++;
    if (i >= s.length) break;
    const start = i;
    let inQuote = '';
    while (i < s.length) {
      const ch = s[i];
      if (inQuote) {
        if (ch === '\\' && i + 1 < s.length) { i += 2; continue; }
        if (ch === inQuote) inQuote = '';
        i++;
      } else {
        if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') break;
        if (ch === '"' || ch === "'") inQuote = ch;
        i++;
      }
    }
    tokens.push(s.slice(start, i));
  }
  return tokens;
}

function applyProxyFlagsToArguments(rawArgs, activeProxy) {
  const tokens = tokenizeCliArgs(rawArgs);
  const kept = [];
  let removedOld = false;
  for (const tok of tokens) {
    const clean = (tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'")) ? tok.slice(1, -1) : tok;
    const low = clean.toLowerCase();
    if (low.startsWith(PROXY_SERVER_PREFIX) || low.startsWith(PROXY_BYPASS_PREFIX)) {
      removedOld = true;
      continue;
    }
    kept.push(tok);
  }
  if (!activeProxy || !activeProxy.enabled || !Array.isArray(activeProxy.args) || activeProxy.args.length === 0) {
    return { args: removedOld ? kept.join(' ') : String(rawArgs || ''), changed: removedOld };
  }
  const desired = activeProxy.args.map((a) => (/[;"\s<>|&]/.test(a) ? `"${a}"` : a));
  const nextStr = [...kept, ...desired].join(' ');
  const origNormalized = tokens.join(' ');
  return { args: nextStr, changed: nextStr !== origNormalized };
}

function syncAntigravityShortcutsProxyFlags(opts = {}) {
  const platform = opts.platformOverride || process.platform;
  if (platform !== 'win32' && typeof opts.shortcutAdapter !== 'function') {
    return { supported: false, patched: [], skipped: [] };
  }
  const activeProxy = opts.activeProxy || resolveActiveChromiumProxyConfig(opts);
  try {
    const adapter = typeof opts.shortcutAdapter === 'function'
      ? opts.shortcutAdapter(opts.searchDirs || null, [])
      : runWindowsShortcutAdapter(opts.searchDirs || null, []);
    const entries = Array.isArray(adapter?.entries) ? adapter.entries : [];
    const updates = [];
    for (const item of entries) {
      if (!item || !isAntigravityShortcutTarget(item.targetPath)) continue;
      const next = applyProxyFlagsToArguments(item.arguments, activeProxy);
      if (next.changed) updates.push({ lnkPath: item.lnkPath, arguments: next.args });
    }
    const writeRes = updates.length > 0 ? adapter.applyUpdates(updates) : { applied: [], skipped: [] };
    return { supported: true, patched: writeRes.applied, skipped: writeRes.skipped, enabled: activeProxy.enabled };
  } catch (err) {
    return { supported: true, patched: [], skipped: [], error: String(err?.message || err) };
  }
}

function parseSemverTuple(name) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(String(name || ''));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
}

function findExternalNoTunProxyDoctorScript(opts = {}) {
  const fsImpl = opts.fs || fs;
  const env = opts.env || process.env;
  const localAppData = opts.localAppDataDir || env.LOCALAPPDATA || path.join(opts.homeDir || os.homedir(), 'AppData', 'Local');
  if (!localAppData) return '';
  const baseDir = path.join(localAppData, 'antigravity-proxy');
  try {
    if (!fsImpl.existsSync(baseDir)) return '';
    const dirs = fsImpl.readdirSync(baseDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort((a, b) => {
        const ta = parseSemverTuple(a);
        const tb = parseSemverTuple(b);
        return (tb[0] - ta[0]) || (tb[1] - ta[1]) || (tb[2] - ta[2]);
      });
    for (const dirName of dirs) {
      const candidate = path.join(baseDir, dirName, 'ide-win-x64', 'doctor.ps1');
      if (fsImpl.existsSync(candidate)) return candidate;
    }
  } catch {}
  return '';
}

function repairExternalWinNoTunProxy(opts = {}) {
  const platform = opts.platformOverride || process.platform;
  if (platform !== 'win32') return { supported: false, ok: false };
  if (isTestEnv() && !opts.forceInTest) return { supported: true, skipped: 'test_env', ok: false };
  const activeProxy = opts.activeProxy || resolveActiveChromiumProxyConfig(opts);
  if (!activeProxy.enabled || !activeProxy.port) return { supported: true, skipped: 'proxy_disabled', ok: false };
  const doctorScript = findExternalNoTunProxyDoctorScript(opts);
  if (!doctorScript) return { supported: true, found: false, ok: false };
  const execFn = typeof opts.execFileSyncFn === 'function' ? opts.execFileSyncFn : execFileSync;
  const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', doctorScript, '-Action', 'Setup', '-ProxyPort', String(activeProxy.port), '-Yes'];
  const shells = opts.shellCandidates || ['pwsh.exe', 'powershell.exe'];
  let lastErr = null;
  for (const sh of shells) {
    try {
      const output = execFn(sh, args, { encoding: 'utf8', windowsHide: true, timeout: 15000 });
      return { supported: true, found: true, ok: true, shell: sh, scriptPath: doctorScript, proxyPort: activeProxy.port, output: String(output || '').slice(0, 400) };
    } catch (err) {
      lastErr = err;
      if (err && err.code === 'ENOENT') continue;
      break;
    }
  }
  return { supported: true, found: true, ok: false, scriptPath: doctorScript, proxyPort: activeProxy.port, error: String(lastErr?.message || lastErr) };
}

module.exports = {
  DEFAULT_LOOPBACK_PROXY_URL,
  DEFAULT_PROXY_BYPASS_LIST,
  PROXY_CONFIG_FILENAME,
  parseValidProxyUrl,
  readLegacyContextMeterProxy,
  ensureDefaultPrismProxyConfig,
  resolveActiveChromiumProxyConfig,
  applyProxyFlagsToArguments,
  syncAntigravityShortcutsProxyFlags,
  findExternalNoTunProxyDoctorScript,
  repairExternalWinNoTunProxy,
};
