// 对话轮次交付文件解析、资源管理器定位与安全默认打开服务（L3 守护进程服务，零 Electron 依赖）
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';

export const BLOCKED_OPEN_EXTS = new Set([
  '.bat', '.cmd', '.ps1', '.psm1', '.psd1', '.vbs', '.vbe', '.wsf', '.wsh', '.ws', '.sct',
  '.hta', '.scr', '.pif', '.com', '.msi', '.msp', '.reg', '.lnk', '.url', '.scf', '.exe',
  '.dll', '.cpl', '.msc', '.jar', '.jse', '.js', '.cjs', '.mjs', '.appref-ms', '.search-ms',
  '.library-ms', '.app', '.command', '.terminal', '.chm', '.iso', '.img', '.vhd', '.vhdx', '.inf',
]);

const WRITE_TOOL_NAMES = new Set(['write_file', 'write_to_file', 'create_file']);
const EDIT_TOOL_NAMES = new Set(['edit_file', 'replace_file_content', 'multi_replace_file_content']);
const IGNORED_PATH_SEGMENTS_RE = /(?:^|[\\/])(?:\.system_generated|\.agent_tmp|node_modules|\.git)(?:[\\/]|$)/i;
const IGNORED_TEMP_EXTS = new Set(['.tmp', '.bak', '.swp', '.swo', '.jsonl', '.part']);
const MAX_WALK_ANCESTORS = 8;
const MAX_TRANSCRIPT_BYTES = 32 * 1024 * 1024;
const TRANSCRIPT_CACHE_MAX = 16;

const DELIVERABLE_EXT_SPECS = Object.freeze({
  '.pptx': { kind: 'ppt', label: 'PowerPoint', priority: 1 },
  '.ppt': { kind: 'ppt', label: 'PowerPoint', priority: 1 },
  '.docx': { kind: 'doc', label: 'Word', priority: 1 },
  '.doc': { kind: 'doc', label: 'Word', priority: 1 },
  '.xlsx': { kind: 'sheet', label: 'Excel', priority: 1 },
  '.xls': { kind: 'sheet', label: 'Excel', priority: 1 },
  '.csv': { kind: 'sheet', label: 'CSV', priority: 2 },
  '.pdf': { kind: 'pdf', label: 'PDF', priority: 1 },
  '.png': { kind: 'image', label: 'Image', priority: 2 },
  '.jpg': { kind: 'image', label: 'Image', priority: 2 },
  '.jpeg': { kind: 'image', label: 'Image', priority: 2 },
  '.webp': { kind: 'image', label: 'Image', priority: 2 },
  '.gif': { kind: 'image', label: 'Image', priority: 2 },
  '.svg': { kind: 'image', label: 'SVG', priority: 2 },
  '.md': { kind: 'markdown', label: 'Markdown', priority: 3 },
  '.html': { kind: 'web', label: 'HTML', priority: 2 },
  '.htm': { kind: 'web', label: 'HTML', priority: 2 },
  '.zip': { kind: 'archive', label: 'Archive', priority: 2 },
  '.7z': { kind: 'archive', label: 'Archive', priority: 2 },
  '.py': { kind: 'code', label: 'Python', priority: 4 },
  '.js': { kind: 'code', label: 'JavaScript', priority: 4 },
  '.mjs': { kind: 'code', label: 'JavaScript', priority: 4 },
  '.cjs': { kind: 'code', label: 'JavaScript', priority: 4 },
  '.ts': { kind: 'code', label: 'TypeScript', priority: 4 },
  '.tsx': { kind: 'code', label: 'TypeScript', priority: 4 },
  '.ps1': { kind: 'code', label: 'PS1 Script', priority: 4 },
  '.json': { kind: 'code', label: 'JSON', priority: 4 },
  '.css': { kind: 'code', label: 'CSS', priority: 4 },
});

const transcriptCache = new Map();

function decodeFileUriToPath(raw) {
  const s = String(raw || '').trim();
  if (!/^file:\/\//i.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.protocol !== 'file:') return '';
    if (u.hostname && u.hostname.toLowerCase() !== 'localhost') {
      return `\\\\${u.hostname}${decodeURIComponent(u.pathname).replace(/\//g, '\\')}`;
    }
    let decoded = decodeURIComponent(u.pathname || '');
    if (/^\/[A-Za-z]:/.test(decoded)) decoded = decoded.slice(1);
    return decoded;
  } catch {
    return '';
  }
}

export function normalizeRawFilePath(raw, options = {}) {
  const platform = options.platform || process.platform;
  const homeDir = options.homeDir || os.homedir();
  const workspaceRoot = typeof options.workspaceRoot === 'string' ? options.workspaceRoot.trim() : '';
  const fsImpl = options.fs || fs;
  const pathImpl = platform === 'win32' ? path.win32 : path.posix;

  let text = String(raw || '').trim();
  if (!text || /[\x00-\x1f]/.test(text)) return { ok: false, error: 'invalid_path' };
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
    text = text.slice(1, -1).trim();
  }
  if (/^file:\/\//i.test(text)) {
    text = decodeFileUriToPath(text);
    if (!text) return { ok: false, error: 'invalid_file_uri' };
  }
  if (text.startsWith('\\\\') || text.startsWith('//')) {
    return { ok: false, error: 'unc_path_blocked' };
  }
  if (text.startsWith('~/') || text.startsWith('~\\')) {
    text = pathImpl.join(homeDir, text.slice(2));
  }
  const hasDirectExists = (() => {
    try { return Boolean(fsImpl.existsSync(text)); } catch { return false; }
  })();
  if (!hasDirectExists) {
    const hashIdx = text.search(/#L\d+(?:-L?\d+)?$/i);
    if (hashIdx > 0) {
      text = text.slice(0, hashIdx);
    } else {
      const colonMatch = /:(\d+)(?:(?:-(\d+))|(?::\d+))?$/.exec(text);
      if (colonMatch && colonMatch.index > 2) {
        text = text.slice(0, colonMatch.index);
      }
    }
  }
  if (/^[\\/](?=[A-Za-z]:[\\/])/.test(text)) {
    text = text.slice(1);
  }
  if (!pathImpl.isAbsolute(text)) {
    if (!workspaceRoot) return { ok: false, error: 'relative_path_no_workspace' };
    text = pathImpl.resolve(workspaceRoot, text);
  } else {
    text = pathImpl.normalize(text);
  }
  if (text.startsWith('\\\\') || text.startsWith('//')) {
    return { ok: false, error: 'unc_path_blocked' };
  }
  if (platform === 'win32' && !/^[A-Za-z]:\\/.test(text)) {
    return { ok: false, error: 'unsupported_path_format' };
  }
  if (platform !== 'win32' && !text.startsWith('/')) {
    return { ok: false, error: 'unsupported_path_format' };
  }
  return { ok: true, resolvedPath: text };
}

function findNearestExistingAncestorDir(targetPath, fsImpl, pathImpl) {
  let cur = pathImpl.dirname(targetPath);
  for (let i = 0; i < MAX_WALK_ANCESTORS && cur && cur !== pathImpl.dirname(cur); i++) {
    try {
      const st = fsImpl.statSync(cur);
      if (st.isDirectory()) return cur;
    } catch {}
    cur = pathImpl.dirname(cur);
  }
  try {
    const st = fsImpl.statSync(cur);
    if (st.isDirectory()) return cur;
  } catch {}
  return '';
}

function spawnDetachedExplorer(args, { windowsHide = false, spawnFn = spawn } = {}) {
  const child = spawnFn('explorer.exe', args, {
    detached: true,
    stdio: 'ignore',
    windowsHide,
  });
  if (child && typeof child.on === 'function') child.on('error', () => {});
  if (child && typeof child.unref === 'function') child.unref();
}

const WIN_REVEAL_EXPLORER_CS = [
  'using System;',
  'using System.IO;',
  'using System.Reflection;',
  'using System.Runtime.InteropServices;',
  'internal static class WinRevealExplorer {',
  '  [DllImport("shell32.dll", CharSet = CharSet.Unicode)]',
  '  private static extern int SHParseDisplayName(string name, IntPtr pbc, out IntPtr ppidl, uint sfgaoIn, out uint psfgaoOut);',
  '  [DllImport("shell32.dll")]',
  '  private static extern int SHOpenFolderAndSelectItems(IntPtr pidlFolder, uint cidl, [MarshalAs(UnmanagedType.LPArray)] IntPtr[] apidl, uint dwFlags);',
  '  [DllImport("shell32.dll")]',
  '  private static extern IntPtr ILFindLastID(IntPtr pidl);',
  '  [DllImport("ole32.dll")]',
  '  private static extern void CoTaskMemFree(IntPtr pv);',
  '  [DllImport("user32.dll")]',
  '  private static extern bool IsIconic(IntPtr hWnd);',
  '  [DllImport("user32.dll")]',
  '  private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);',
  '  [DllImport("user32.dll")]',
  '  private static extern IntPtr GetForegroundWindow();',
  '  [DllImport("user32.dll")]',
  '  private static extern uint GetWindowThreadProcessId(IntPtr hWnd, IntPtr lpdwProcessId);',
  '  [DllImport("kernel32.dll")]',
  '  private static extern uint GetCurrentThreadId();',
  '  [DllImport("user32.dll")]',
  '  private static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);',
  '  [DllImport("user32.dll")]',
  '  private static extern bool BringWindowToTop(IntPtr hWnd);',
  '  [DllImport("user32.dll")]',
  '  private static extern bool SetForegroundWindow(IntPtr hWnd);',
  '  [DllImport("user32.dll", SetLastError = true)]',
  '  private static extern void SwitchToThisWindow(IntPtr hWnd, bool fAltTab);',
  '  [DllImport("user32.dll")]',
  '  private static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);',
  '  [DllImport("user32.dll")]',
  '  private static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);',
  '  private static string NormPath(string raw) {',
  '    if (string.IsNullOrWhiteSpace(raw)) return null;',
  '    try {',
  '      if (!Path.IsPathRooted(raw)) return null;',
  '      string full = Path.GetFullPath(raw).TrimEnd(\'\\\\\');',
  '      if (full.Length == 2 && full[1] == \':\') full += "\\\\";',
  '      return full;',
  '    } catch { return null; }',
  '  }',
  '  private static void FocusWindow(IntPtr hwnd) {',
  '    if (hwnd == IntPtr.Zero) return;',
  '    if (IsIconic(hwnd)) ShowWindow(hwnd, 9); else ShowWindow(hwnd, 5);',
  '    IntPtr fg = GetForegroundWindow();',
  '    uint curTid = GetCurrentThreadId();',
  '    uint fgTid = fg != IntPtr.Zero ? GetWindowThreadProcessId(fg, IntPtr.Zero) : 0;',
  '    uint tgtTid = GetWindowThreadProcessId(hwnd, IntPtr.Zero);',
  '    bool attFg = false, attTgt = false;',
  '    try {',
  '      if (fgTid != 0 && fgTid != curTid) attFg = AttachThreadInput(curTid, fgTid, true);',
  '      if (tgtTid != 0 && tgtTid != curTid && tgtTid != fgTid) attTgt = AttachThreadInput(curTid, tgtTid, true);',
  '      keybd_event(0x12, 0x38, 0, UIntPtr.Zero);',
  '      keybd_event(0x12, 0x38, 2, UIntPtr.Zero);',
  '      SetWindowPos(hwnd, new IntPtr(-1), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0040);',
  '      SetWindowPos(hwnd, new IntPtr(-2), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0040);',
  '      BringWindowToTop(hwnd);',
  '      SetForegroundWindow(hwnd);',
  '      SwitchToThisWindow(hwnd, true);',
  '    } finally {',
  '      if (attTgt) AttachThreadInput(curTid, tgtTid, false);',
  '      if (attFg) AttachThreadInput(curTid, fgTid, false);',
  '    }',
  '  }',
  '  private static bool OpenViaShellApi(string folderPath, string targetPath, bool isDir) {',
  '    IntPtr folderPidl = IntPtr.Zero, itemPidl = IntPtr.Zero;',
  '    try {',
  '      uint sfgao;',
  '      if (SHParseDisplayName(folderPath, IntPtr.Zero, out folderPidl, 0, out sfgao) != 0 || folderPidl == IntPtr.Zero) return false;',
  '      if (isDir) return SHOpenFolderAndSelectItems(folderPidl, 0, null, 0) == 0;',
  '      if (SHParseDisplayName(targetPath, IntPtr.Zero, out itemPidl, 0, out sfgao) != 0 || itemPidl == IntPtr.Zero) return SHOpenFolderAndSelectItems(folderPidl, 0, null, 0) == 0;',
  '      IntPtr child = ILFindLastID(itemPidl);',
  '      return SHOpenFolderAndSelectItems(folderPidl, 1, new[] { child }, 0) == 0;',
  '    } finally {',
  '      if (itemPidl != IntPtr.Zero) CoTaskMemFree(itemPidl);',
  '      if (folderPidl != IntPtr.Zero) CoTaskMemFree(folderPidl);',
  '    }',
  '  }',
  '  private static IntPtr FindExistingExplorer(string folderPath, out object matchedDoc, out object matchedFolder) {',
  '    matchedDoc = null; matchedFolder = null;',
  '    try {',
  '      Type shellType = Type.GetTypeFromProgID("Shell.Application");',
  '      if (shellType == null) return IntPtr.Zero;',
  '      object shell = Activator.CreateInstance(shellType);',
  '      object windows = shellType.InvokeMember("Windows", BindingFlags.InvokeMethod, null, shell, null);',
  '      int count = Convert.ToInt32(windows.GetType().InvokeMember("Count", BindingFlags.GetProperty, null, windows, null));',
  '      for (int i = 0; i < count; i++) {',
  '        try {',
  '          object w = windows.GetType().InvokeMember("Item", BindingFlags.InvokeMethod, null, windows, new object[] { i });',
  '          if (w == null) continue;',
  '          string fullName = Convert.ToString(w.GetType().InvokeMember("FullName", BindingFlags.GetProperty, null, w, null) ?? "");',
  '          if (!fullName.EndsWith("\\\\explorer.exe", StringComparison.OrdinalIgnoreCase)) continue;',
  '          object doc = w.GetType().InvokeMember("Document", BindingFlags.GetProperty, null, w, null);',
  '          if (doc == null) continue;',
  '          object folder = doc.GetType().InvokeMember("Folder", BindingFlags.GetProperty, null, doc, null);',
  '          if (folder == null) continue;',
  '          object self = folder.GetType().InvokeMember("Self", BindingFlags.GetProperty, null, folder, null);',
  '          string openPath = NormPath(Convert.ToString(self.GetType().InvokeMember("Path", BindingFlags.GetProperty, null, self, null) ?? ""));',
  '          if (string.Equals(openPath, folderPath, StringComparison.OrdinalIgnoreCase)) {',
  '            IntPtr hwnd = new IntPtr(Convert.ToInt64(w.GetType().InvokeMember("HWND", BindingFlags.GetProperty, null, w, null)));',
  '            matchedDoc = doc; matchedFolder = folder;',
  '            return hwnd;',
  '          }',
  '        } catch {}',
  '      }',
  '    } catch {}',
  '    return IntPtr.Zero;',
  '  }',
  '  [STAThread]',
  '  private static int Main(string[] args) {',
  '    if (args == null || args.Length < 2) return 2;',
  '    bool isDir = string.Equals(args[0], "dir", StringComparison.OrdinalIgnoreCase);',
  '    string target = NormPath(args[1]);',
  '    if (string.IsNullOrEmpty(target)) return 2;',
  '    string folderPath = isDir ? target : NormPath(Path.GetDirectoryName(target));',
  '    if (string.IsNullOrEmpty(folderPath)) return 2;',
  '    string leaf = isDir ? null : Path.GetFileName(target);',
  '    object doc, folder;',
  '    IntPtr existingHwnd = FindExistingExplorer(folderPath, out doc, out folder);',
  '    if (existingHwnd != IntPtr.Zero) {',
  '      bool selected = isDir;',
  '      if (!isDir && doc != null && folder != null && !string.IsNullOrEmpty(leaf)) {',
  '        try {',
  '          object item = folder.GetType().InvokeMember("ParseName", BindingFlags.InvokeMethod, null, folder, new object[] { leaf });',
  '          if (item != null) {',
  '            doc.GetType().InvokeMember("SelectItem", BindingFlags.InvokeMethod, null, doc, new object[] { item, 29 });',
  '            selected = true;',
  '          }',
  '        } catch {}',
  '      }',
  '      if (!selected) OpenViaShellApi(folderPath, target, false);',
  '      FocusWindow(existingHwnd);',
  '      return 0;',
  '    }',
    '    if (OpenViaShellApi(folderPath, target, isDir)) {',
  '      IntPtr openedHwnd = IntPtr.Zero;',
  '      for (int k = 0; k < 5 && openedHwnd == IntPtr.Zero; k++) {',
  '        openedHwnd = FindExistingExplorer(folderPath, out doc, out folder);',
  '        if (openedHwnd == IntPtr.Zero) System.Threading.Thread.Sleep(60);',
  '      }',
  '      if (openedHwnd != IntPtr.Zero) FocusWindow(openedHwnd);',
  '      return 0;',
  '    }',
  '    return 1;',
  '  }',
  '}',
  '',
].join('\n');

const WIN_REVEAL_HASH = crypto.createHash('sha256').update(WIN_REVEAL_EXPLORER_CS).digest('hex').slice(0, 12);
let winRevealBuildPromise = null;

function findWindowsCscPath(fsImpl = fs) {
  const winDir = process.env.WINDIR || 'C:\\Windows';
  const candidates = [
    path.win32.join(winDir, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'),
    path.win32.join(winDir, 'Microsoft.NET', 'Framework', 'v4.0.30319', 'csc.exe'),
  ];
  for (const c of candidates) {
    try {
      if (fsImpl.existsSync(c)) return c;
    } catch {}
  }
  return '';
}

export async function ensureWinRevealHelperExe(deps = {}) {
  const fsImpl = deps.fs || fs;
  const execFn = deps.execFile || execFile;
  const cacheDir = deps.cacheDir || path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'obsidian-prism', 'cache');
  const exePath = path.join(cacheDir, `win-reveal-explorer-${WIN_REVEAL_HASH}.exe`);
  try {
    if (fsImpl.existsSync(exePath)) return exePath;
  } catch {}
  if (!deps.cacheDir && !deps.fs && !deps.execFile && winRevealBuildPromise) return winRevealBuildPromise;

  const build = (async () => {
    const cscPath = deps.cscPath || findWindowsCscPath(fsImpl);
    if (!cscPath) return '';
    try {
      fsImpl.mkdirSync(cacheDir, { recursive: true });
      const tag = `${process.pid}-${Date.now()}`;
      const csPath = path.join(cacheDir, `win-reveal-explorer-${WIN_REVEAL_HASH}-${tag}.cs`);
      const tmpExe = path.join(cacheDir, `win-reveal-explorer-${WIN_REVEAL_HASH}-${tag}.tmp.exe`);
      fsImpl.writeFileSync(csPath, WIN_REVEAL_EXPLORER_CS, 'utf8');
      try {
        await new Promise((resolve, reject) => {
          execFn(
            cscPath,
            ['/nologo', '/optimize+', '/target:winexe', `/out:${tmpExe}`, csPath],
            { windowsHide: true, timeout: 15000 },
            (err) => (err ? reject(err) : resolve())
          );
        });
        try {
          fsImpl.renameSync(tmpExe, exePath);
        } catch {
          if (!fsImpl.existsSync(exePath)) return '';
          try { fsImpl.unlinkSync(tmpExe); } catch {}
        }
        return fsImpl.existsSync(exePath) ? exePath : '';
      } finally {
        try { fsImpl.unlinkSync(csPath); } catch {}
        try { if (fsImpl.existsSync(tmpExe)) fsImpl.unlinkSync(tmpExe); } catch {}
      }
    } catch {
      return '';
    }
  })();

  if (!deps.cacheDir && !deps.fs && !deps.execFile) {
    winRevealBuildPromise = build;
    try { return await build; } finally { winRevealBuildPromise = null; }
  }
  return build;
}

export async function revealWindowsPath(target, isDir = false, deps = {}) {
  const fallbackArgs = isDir ? [target] : [`/select,${target}`];
  const spawnFn = deps.spawn || spawn;
  const allowSmart = deps.useSmartReveal !== false && (!deps.spawn || Boolean(deps.winRevealHelper || deps.useSmartReveal));
  if (!allowSmart) {
    spawnDetachedExplorer(fallbackArgs, { windowsHide: false, spawnFn });
    return { method: 'explorer' };
  }
  const helperExe = typeof deps.winRevealHelper === 'string'
    ? deps.winRevealHelper
    : await ensureWinRevealHelperExe(deps);
  if (!helperExe) {
    spawnDetachedExplorer(fallbackArgs, { windowsHide: false, spawnFn });
    return { method: 'explorer' };
  }
  const mode = isDir ? 'dir' : 'file';
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return;
    fellBack = true;
    spawnDetachedExplorer(fallbackArgs, { windowsHide: false, spawnFn });
  };
  try {
    const child = spawnFn(helperExe, [mode, target], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    if (child && typeof child.on === 'function') {
      child.on('error', fallback);
      child.on('exit', (code) => { if (code && code !== 0) fallback(); });
    }
    if (child && typeof child.unref === 'function') child.unref();
    return { method: 'shell_helper', helperExe };
  } catch {
    fallback();
    return { method: 'explorer' };
  }
}

export async function revealLocalFile(payload = {}, deps = {}) {
  const platform = deps.platform || process.platform;
  const fsImpl = deps.fs || fs;
  const pathImpl = platform === 'win32' ? path.win32 : path.posix;
  const parsed = normalizeRawFilePath(payload.filePath || payload.path || payload.rawUri || '', {
    platform,
    homeDir: deps.homeDir,
    workspaceRoot: payload.workspaceRoot || deps.workspaceRoot,
    fs: fsImpl,
  });
  if (!parsed.ok) return parsed;
  const target = parsed.resolvedPath;
  let stat = null;
  try {
    if (fsImpl.existsSync(target)) stat = fsImpl.statSync(target);
  } catch {}

  if (typeof deps.revealFn === 'function') {
    await deps.revealFn(target, stat);
    return { ok: true, action: 'reveal', resolvedPath: target, selected: Boolean(stat && !stat.isDirectory()) };
  }

  if (stat) {
    if (platform === 'win32') {
      await revealWindowsPath(target, stat.isDirectory(), deps);
    } else if (platform === 'darwin') {
      const execFn = deps.execFile || execFile;
      await new Promise((resolve, reject) => {
        execFn('open', stat.isDirectory() ? [target] : ['-R', target], (err) => (err ? reject(err) : resolve()));
      });
    } else {
      const dir = stat.isDirectory() ? target : pathImpl.dirname(target);
      const child = (deps.spawn || spawn)('xdg-open', [dir], { detached: true, stdio: 'ignore' });
      child?.on?.('error', () => {});
      child?.unref?.();
    }
    return { ok: true, action: 'reveal', resolvedPath: target, selected: !stat.isDirectory(), fallbackDir: null };
  }

  const fallbackDir = findNearestExistingAncestorDir(target, fsImpl, pathImpl);
  if (!fallbackDir) return { ok: false, notFound: true, error: 'target_and_parent_not_found', resolvedPath: target };
  if (platform === 'win32') {
    await revealWindowsPath(fallbackDir, true, deps);
  } else if (platform === 'darwin') {
    const execFn = deps.execFile || execFile;
    await new Promise((resolve, reject) => {
      execFn('open', [fallbackDir], (err) => (err ? reject(err) : resolve()));
    });
  } else {
    const child = (deps.spawn || spawn)('xdg-open', [fallbackDir], { detached: true, stdio: 'ignore' });
    child?.on?.('error', () => {});
    child?.unref?.();
  }
  return { ok: true, action: 'reveal_parent', resolvedPath: target, selected: false, fallbackDir };
}

export async function openLocalFileDefault(payload = {}, deps = {}) {
  const platform = deps.platform || process.platform;
  const fsImpl = deps.fs || fs;
  const pathImpl = platform === 'win32' ? path.win32 : path.posix;
  const parsed = normalizeRawFilePath(payload.filePath || payload.path || payload.rawUri || '', {
    platform,
    homeDir: deps.homeDir,
    workspaceRoot: payload.workspaceRoot || deps.workspaceRoot,
    fs: fsImpl,
  });
  if (!parsed.ok) return parsed;
  const target = parsed.resolvedPath;
  let stat = null;
  try {
    if (!fsImpl.existsSync(target)) return { ok: false, notFound: true, error: 'file_not_found', resolvedPath: target };
    stat = fsImpl.statSync(target);
  } catch (err) {
    return { ok: false, error: err?.message || 'stat_failed', resolvedPath: target };
  }

  const ext = pathImpl.extname(target).toLowerCase();
  if (!stat.isDirectory() && BLOCKED_OPEN_EXTS.has(ext)) {
    return { ok: false, blocked: true, reason: 'blocked_executable', error: 'blocked_executable', resolvedPath: target };
  }

  if (typeof deps.openFn === 'function') {
    await deps.openFn(target, { isDirectory: stat.isDirectory() });
    return { ok: true, action: 'open_default', resolvedPath: target, isDirectory: stat.isDirectory() };
  }

  if (platform === 'win32') {
    spawnDetachedExplorer([target], { windowsHide: false, spawnFn: deps.spawn });
  } else if (platform === 'darwin') {
    const execFn = deps.execFile || execFile;
    await new Promise((resolve, reject) => {
      execFn('open', [target], (err) => (err ? reject(err) : resolve()));
    });
  } else {
    const child = (deps.spawn || spawn)('xdg-open', [target], { detached: true, stdio: 'ignore' });
    child?.on?.('error', () => {});
    child?.unref?.();
  }
  return { ok: true, action: 'open_default', resolvedPath: target, isDirectory: stat.isDirectory() };
}

function unwrapArgStr(val) {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === 'string') return parsed.trim();
    } catch {
      return trimmed.slice(1, -1).trim();
    }
  }
  return trimmed;
}

function extractPathsFromToolCall(tc) {
  const out = [];
  if (!tc || typeof tc !== 'object') return out;
  const name = String(tc.name || '').trim().toLowerCase();
  const shortName = name.includes(':') ? name.split(':').pop() : (name.includes('.') ? name.split('.').pop() : name);
  const isWrite = WRITE_TOOL_NAMES.has(shortName);
  const isEdit = EDIT_TOOL_NAMES.has(shortName);
  if (!isWrite && !isEdit) return out;

  let args = tc.args ?? tc.arguments ?? null;
  if (typeof args === 'string') {
    try { args = JSON.parse(args); } catch { args = null; }
  }
  if (!args || typeof args !== 'object') return out;
  const action = isWrite ? 'created' : 'modified';
  for (const k of ['Path', 'TargetFile', 'path', 'file_path', 'filePath', 'target_file', 'filename']) {
    if (args[k] != null) {
      const p = unwrapArgStr(String(args[k]));
      if (p) out.push({ rawPath: p, action });
    }
  }
  if (args.edits != null) {
    let edits = args.edits;
    if (typeof edits === 'string') {
      try { edits = JSON.parse(edits); } catch { edits = null; }
    }
    if (Array.isArray(edits)) {
      for (const item of edits) {
        const p = unwrapArgStr(String(item?.path || item?.Path || item?.file_path || item?.filePath || ''));
        if (p) out.push({ rawPath: p, action });
      }
    }
  }
  return out;
}

function extractFileLinksFromMarkdown(text) {
  const links = [];
  if (typeof text !== 'string' || !text.includes('file://')) return links;
  const seen = new Set();
  const mdRe = /\[[^\]]*\]\((file:\/\/\/[^)\s]+)\)/gi;
  let m;
  while ((m = mdRe.exec(text)) !== null) {
    const raw = m[1].trim();
    if (raw && !seen.has(raw)) { seen.add(raw); links.push(raw); }
  }
  const bareRe = /(?:^|[\s(])(file:\/\/\/[^\s)<>"']+)/gi;
  while ((m = bareRe.exec(text)) !== null) {
    const raw = m[1].replace(/[.,;:!?。，；：！？]+$/, '').trim();
    if (raw && !seen.has(raw)) { seen.add(raw); links.push(raw); }
  }
  return links;
}

function classifyDeliverableFile(filePath, platform) {
  const pathImpl = platform === 'win32' ? path.win32 : path.posix;
  const ext = pathImpl.extname(String(filePath || '')).toLowerCase();
  const spec = DELIVERABLE_EXT_SPECS[ext];
  if (spec) return { ext, ...spec };
  return { ext, kind: 'file', label: ext ? `${ext.slice(1).toUpperCase()} File` : 'Local File', priority: 5 };
}

function isIgnoredDeliverablePath(filePath, allowExplicitLink, platform) {
  const norm = String(filePath || '').trim();
  if (!norm) return true;
  if (IGNORED_PATH_SEGMENTS_RE.test(norm)) return true;
  const pathImpl = platform === 'win32' ? path.win32 : path.posix;
  const ext = pathImpl.extname(norm).toLowerCase();
  if (!allowExplicitLink && (IGNORED_TEMP_EXTS.has(ext) || ext === '.log')) return true;
  return false;
}

function normalizeTextAnchor(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_~#>|]/g, ' ')
    .replace(/\s+/g, '')
    .trim();
}

function resolveTranscriptPath(conversationId, options = {}) {
  const fsImpl = options.fs || fs;
  if (typeof options.transcriptPath === 'string' && options.transcriptPath.trim()) {
    return fsImpl.existsSync(options.transcriptPath) ? options.transcriptPath : null;
  }
  const cid = String(conversationId || '').trim();
  if (!cid || cid.length > 128 || !/^[0-9a-zA-Z_-]+$/.test(cid)) return null;
  const homeDir = options.homeDir || os.homedir();
  const brainDirs = Array.isArray(options.brainDirs) && options.brainDirs.length > 0
    ? options.brainDirs
    : [
        ...(process.env.AG_DATA_DIR ? [path.join(process.env.AG_DATA_DIR, 'brain')] : []),
        path.join(homeDir, '.gemini', 'antigravity', 'brain'),
      ];
  for (const dir of brainDirs) {
    if (!dir) continue;
    for (const c of [
      path.join(dir, cid, '.system_generated', 'logs', 'transcript.jsonl'),
      path.join(dir, cid, 'transcript.jsonl'),
    ]) {
      try { if (fsImpl.existsSync(c)) return c; } catch {}
    }
  }
  return null;
}

export function collectTurnOutputFiles(conversationId, options = {}) {
  const fsImpl = options.fs || fs;
  const platform = options.platform || process.platform;
  const pathImpl = platform === 'win32' ? path.win32 : path.posix;
  const homeDir = options.homeDir || os.homedir();
  const workspaceRoot = typeof options.workspaceRoot === 'string' ? options.workspaceRoot.trim() : '';

  const tPath = resolveTranscriptPath(conversationId, options);
  if (!tPath) return { ok: true, conversationId: String(conversationId || ''), transcriptFound: false, turns: [] };

  let stat;
  try {
    stat = fsImpl.statSync(tPath);
    if (!stat.isFile() || stat.size > MAX_TRANSCRIPT_BYTES) {
      return { ok: true, conversationId: String(conversationId || ''), transcriptFound: false, turns: [] };
    }
  } catch {
    return { ok: true, conversationId: String(conversationId || ''), transcriptFound: false, turns: [] };
  }

  const revision = `${stat.size}:${Math.round(stat.mtimeMs)}`;
  const cacheKey = `${tPath}|${workspaceRoot}`;
  if (!options.fs && transcriptCache.has(cacheKey)) {
    const cached = transcriptCache.get(cacheKey);
    if (cached.revision === revision) return cached.result;
  }

  let rawText = '';
  try { rawText = fsImpl.readFileSync(tPath, 'utf8'); } catch {
    return { ok: true, conversationId: String(conversationId || ''), transcriptFound: false, turns: [] };
  }

  const segments = [];
  let current = null;
  let carryover = null;
  let nextTurnIndex = 0;

  const startSegment = (tsMs) => {
    const seg = {
      turnIndex: nextTurnIndex++,
      startedAtMs: Number.isFinite(tsMs) ? tsMs : 0,
      endedAtMs: Number.isFinite(tsMs) ? tsMs : 0,
      hasFinalReply: false,
      directFiles: new Map(),
      toolEventsText: '',
      finalResponseContent: '',
      orderCounter: 0,
    };
    if (carryover) {
      if (Number.isFinite(carryover.startedAtMs) && carryover.startedAtMs > 0) {
        seg.startedAtMs = seg.startedAtMs > 0 ? Math.min(seg.startedAtMs, carryover.startedAtMs) : carryover.startedAtMs;
      }
      for (const [k, item] of carryover.directFiles.entries()) {
        seg.directFiles.set(k, { ...item, order: seg.orderCounter++ });
      }
      if (carryover.toolEventsText) {
        seg.toolEventsText = carryover.toolEventsText.slice(0, 32000);
      }
      carryover = null;
    }
    segments.push(seg);
    return seg;
  };

  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    if (!obj || typeof obj !== 'object') continue;

    const tsMs = obj.created_at ? Date.parse(obj.created_at) : NaN;
    const src = String(obj.source || '');
    const type = String(obj.type || '');

    if (src === 'USER_EXPLICIT' && type === 'USER_INPUT') {
      if (current && !current.hasFinalReply) {
        if (current.directFiles.size > 0 || current.toolEventsText) {
          carryover = {
            startedAtMs: current.startedAtMs,
            directFiles: new Map(current.directFiles),
            toolEventsText: current.toolEventsText,
          };
          current.directFiles.clear();
          current.toolEventsText = '';
        }
      } else {
        carryover = null;
      }
      current = startSegment(tsMs);
      continue;
    }

    if (type === 'SYSTEM_MESSAGE') {
      if (current) {
        current.hasFinalReply = false;
        if (Number.isFinite(tsMs) && tsMs > current.endedAtMs) current.endedAtMs = tsMs;
      }
      continue;
    }

    if (!current) {
      if (type === 'PLANNER_RESPONSE') current = startSegment(tsMs);
      else continue;
    }

    if (Number.isFinite(tsMs)) {
      if (!current.startedAtMs) current.startedAtMs = tsMs;
      if (tsMs > current.endedAtMs) current.endedAtMs = tsMs;
    }

    if (type === 'PLANNER_RESPONSE') {
      const toolCalls = Array.isArray(obj.tool_calls) ? obj.tool_calls : [];
      if (toolCalls.length > 0) current.hasFinalReply = false;
      for (const tc of toolCalls) {
        for (const item of extractPathsFromToolCall(tc)) {
          const parsed = normalizeRawFilePath(item.rawPath, { platform, homeDir, workspaceRoot, fs: fsImpl });
          if (!parsed.ok || isIgnoredDeliverablePath(parsed.resolvedPath, false, platform)) continue;
          const key = platform === 'win32' ? parsed.resolvedPath.toLowerCase() : parsed.resolvedPath;
          const prev = current.directFiles.get(key);
          if (!prev) {
            current.directFiles.set(key, { resolvedPath: parsed.resolvedPath, action: item.action, order: current.orderCounter++ });
          } else if (item.action === 'created') {
            prev.action = 'created';
          }
        }
        const tcName = String(tc?.name || '').toLowerCase();
        if (tcName.includes('run_command') || tcName.includes('command')) {
          const cmdStr = typeof tc.args === 'string' ? tc.args : JSON.stringify(tc.args || '');
          if (cmdStr && current.toolEventsText.length < 32000) {
            current.toolEventsText += '\n' + cmdStr.slice(0, 2000);
          }
        }
      }
      if (typeof obj.content === 'string' && obj.content.trim()) {
        current.finalResponseContent = obj.content;
        if (toolCalls.length === 0) current.hasFinalReply = true;
      }
    } else if (type === 'GENERIC' && typeof obj.content === 'string' && obj.content.trim()) {
      if (current.toolEventsText.length < 32000) {
        current.toolEventsText += '\n' + obj.content.slice(0, 2000);
      }
    }
  }

  const turns = [];
  for (const seg of segments) {
    if (!seg.hasFinalReply) {
      turns.push({
        turnIndex: seg.turnIndex, startedAtMs: seg.startedAtMs, endedAtMs: seg.endedAtMs,
        hasFinalReply: false, anchorHead: '', anchorTail: '', files: [],
      });
      continue;
    }

    const merged = new Map();
    for (const [key, item] of seg.directFiles.entries()) {
      let st = null;
      try { if (fsImpl.existsSync(item.resolvedPath)) st = fsImpl.statSync(item.resolvedPath); } catch {}
      if (!st || st.isDirectory()) continue;
      merged.set(key, {
        resolvedPath: item.resolvedPath, action: item.action, order: item.order,
        sizeBytes: Number(st.size || 0), mtimeMs: Number(st.mtimeMs || 0),
      });
    }

    const winStart = seg.startedAtMs > 0 ? seg.startedAtMs - 10000 : 0;
    const winEnd = seg.endedAtMs > 0 ? seg.endedAtMs + 45000 : 0;
    const toolTextLower = seg.toolEventsText.toLowerCase();
    for (const rawLink of extractFileLinksFromMarkdown(seg.finalResponseContent)) {
      const parsed = normalizeRawFilePath(rawLink, { platform, homeDir, workspaceRoot, fs: fsImpl });
      if (!parsed.ok || isIgnoredDeliverablePath(parsed.resolvedPath, true, platform)) continue;
      const key = platform === 'win32' ? parsed.resolvedPath.toLowerCase() : parsed.resolvedPath;
      if (merged.has(key)) continue;
      let st = null;
      try { if (fsImpl.existsSync(parsed.resolvedPath)) st = fsImpl.statSync(parsed.resolvedPath); } catch {}
      if (!st || st.isDirectory()) continue;
      const baseName = pathImpl.basename(parsed.resolvedPath).toLowerCase();
      const inWin = winStart > 0 && st.mtimeMs >= winStart && st.mtimeMs <= winEnd;
      const inCmd = Boolean(baseName && baseName.length >= 4 && toolTextLower.includes(baseName));
      if (!inWin && !inCmd) continue;
      merged.set(key, {
        resolvedPath: parsed.resolvedPath, action: 'generated', order: seg.orderCounter++,
        sizeBytes: Number(st.size || 0), mtimeMs: Number(st.mtimeMs || 0),
      });
    }

    const files = Array.from(merged.values())
      .map((entry) => {
        const meta = classifyDeliverableFile(entry.resolvedPath, platform);
        return {
          path: entry.resolvedPath,
          name: pathImpl.basename(entry.resolvedPath),
          ext: meta.ext,
          kind: meta.kind,
          typeLabel: meta.label,
          priority: meta.priority,
          action: entry.action,
          sizeBytes: entry.sizeBytes,
          _order: entry.order,
        };
      })
      .sort((a, b) => (a.priority - b.priority) || (a._order - b._order))
      .map(({ _order, priority, ...rest }) => rest);

    const anchor = normalizeTextAnchor(seg.finalResponseContent);
    turns.push({
      turnIndex: seg.turnIndex,
      startedAtMs: seg.startedAtMs,
      endedAtMs: seg.endedAtMs,
      hasFinalReply: true,
      anchorHead: anchor.slice(0, 64),
      anchorTail: anchor.length > 64 ? anchor.slice(-64) : anchor,
      files,
    });
  }

  const result = { ok: true, conversationId: String(conversationId || ''), transcriptFound: true, revision, turns };
  if (!options.fs) {
    if (transcriptCache.size >= TRANSCRIPT_CACHE_MAX) {
      const oldest = transcriptCache.keys().next().value;
      if (oldest !== undefined) transcriptCache.delete(oldest);
    }
    transcriptCache.set(cacheKey, { revision, result });
  }
  return result;
}

export async function handleFileDeliveryAction(action, params = {}, deps = {}) {
  if (action === 'turnOutputFiles') {
    const cid = String(params.conversationId || params.cid || '').trim();
    return collectTurnOutputFiles(cid, {
      workspaceRoot: params.workspaceRoot || deps.workspaceRoot || '',
      transcriptPath: deps.transcriptPath,
      brainDirs: deps.brainDirs,
      homeDir: deps.homeDir,
      platform: deps.platform,
      fs: deps.fs,
    });
  }
  if (action === 'revealLocalFile') return revealLocalFile(params, deps);
  if (action === 'openLocalFileDefault') return openLocalFileDefault(params, deps);
  return null;
}
