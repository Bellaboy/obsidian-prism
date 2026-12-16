import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  normalizeRawFilePath,
  revealLocalFile,
  revealWindowsPath,
  ensureWinRevealHelperExe,
  openLocalFileDefault,
  collectTurnOutputFiles,
  handleFileDeliveryAction,
} from '../src/daemon/file-delivery-service.mjs';

const require = createRequire(import.meta.url);
const fileDeliveryClient = require('../vendor/omni-viewer/file-delivery-client.js');

test('normalizeRawFilePath decodes file URI, strips line range, and blocks UNC paths', () => {
  const win = normalizeRawFilePath('file:///C:/Users/demo/out.pptx', { platform: 'win32' });
  assert.equal(win.ok, true);
  assert.equal(win.resolvedPath, 'C:\\Users\\demo\\out.pptx');

  const ranged = normalizeRawFilePath('C:\\repo\\main.js:42:10', { platform: 'win32' });
  assert.equal(ranged.ok, true);
  assert.equal(ranged.resolvedPath, 'C:\\repo\\main.js');

  const unc = normalizeRawFilePath('\\\\fileserver\\share\\doc.pdf', { platform: 'win32' });
  assert.equal(unc.ok, false);
  assert.equal(unc.error, 'unc_path_blocked');
});

test('revealLocalFile falls back to nearest ancestor dir when file is missing', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-fd-reveal-'));
  try {
    const existing = path.join(tmpDir, 'report.pdf');
    fs.writeFileSync(existing, 'pdf', 'utf8');
    const revealedCalls = [];
    const okRes = await revealLocalFile(
      { filePath: existing },
      { revealFn: async (target, st) => revealedCalls.push({ target, isDir: Boolean(st?.isDirectory()) }) }
    );
    assert.equal(okRes.ok, true);
    assert.equal(okRes.selected, true);
    assert.equal(revealedCalls.length, 1);

    const missingPath = path.join(tmpDir, 'deleted', 'ghost.txt');
    const macCalls = [];
    const missRes = await revealLocalFile(
      { filePath: missingPath },
      {
        platform: process.platform,
        spawn: () => ({ on() {}, unref() {} }),
        execFile: (bin, args, cb) => { macCalls.push({ bin, args }); cb(null); },
      }
    );
    assert.equal(missRes.ok, true);
    assert.equal(missRes.action, 'reveal_parent');
    assert.equal(missRes.fallbackDir, tmpDir);
    if (process.platform === 'darwin') {
      assert.deepEqual(macCalls, [{ bin: 'open', args: [tmpDir] }]);
    }

    const spawnedCalls = [];
    const winFakeFs = {
      existsSync: (p) => p === 'C:\\demo\\out',
      statSync: (p) => ({ isDirectory: () => p === 'C:\\demo\\out' }),
    };
    const dirRes = await revealLocalFile(
      { filePath: 'C:\\demo\\out' },
      { platform: 'win32', fs: winFakeFs, spawn: (bin, args) => { spawnedCalls.push({ bin, args }); return { on() {}, unref() {} }; } }
    );
    assert.equal(dirRes.ok, true);
    assert.equal(dirRes.selected, false);
    assert.deepEqual(spawnedCalls, [{ bin: 'explorer.exe', args: ['C:\\demo\\out'] }]);

    const macParsed = normalizeRawFilePath('file:///Users/demo/out.pdf', { platform: 'darwin' });
    assert.equal(macParsed.ok, true);
    assert.equal(macParsed.resolvedPath, '/Users/demo/out.pdf');
    assert.equal(fileDeliveryClient.isValidLocalFileRef('/Users/demo/out.pdf'), true);
    assert.equal(fileDeliveryClient.toLocalFileUri('/Users/demo/out.pdf'), 'file:///Users/demo/out.pdf');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('openLocalFileDefault blocks dangerous script/executable extensions', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-fd-open-'));
  try {
    const ps1 = path.join(tmpDir, 'run.ps1');
    fs.writeFileSync(ps1, 'Write-Host 1', 'utf8');
    const blockedRes = await openLocalFileDefault({ filePath: ps1 });
    assert.equal(blockedRes.ok, false);
    assert.equal(blockedRes.blocked, true);

    const txt = path.join(tmpDir, 'notes.txt');
    fs.writeFileSync(txt, 'ok', 'utf8');
    let openedTarget = '';
    const allowedRes = await openLocalFileDefault(
      { filePath: txt },
      { openFn: async (target) => { openedTarget = target; } }
    );
    assert.equal(allowedRes.ok, true);
    assert.equal(openedTarget, txt);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('collectTurnOutputFiles suppresses interrupted follow-ups and carries files into final completed turn', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-fd-turns-'));
  try {
    const f1 = path.join(tmpDir, 'part1.md');
    const f2 = path.join(tmpDir, 'deck.pptx');
    fs.writeFileSync(f1, '# draft', 'utf8');
    fs.writeFileSync(f2, 'ppt', 'utf8');
    const tPath = path.join(tmpDir, 'transcript.jsonl');
    const rows = [
      { source: 'USER_EXPLICIT', type: 'USER_INPUT', created_at: '2026-12-09T10:00:00Z', content: 'step1' },
      { source: 'MODEL', type: 'PLANNER_RESPONSE', created_at: '2026-12-09T10:00:05Z', tool_calls: [{ name: 'write_file', args: { Path: f1 } }], content: 'writing...' },
      { source: 'USER_EXPLICIT', type: 'USER_INPUT', created_at: '2026-12-09T10:00:10Z', content: 'follow-up interrupt' },
      { source: 'MODEL', type: 'PLANNER_RESPONSE', created_at: '2026-12-09T10:00:15Z', tool_calls: [{ name: 'write_file', args: { Path: f2 } }] },
      { source: 'SYSTEM', type: 'SYSTEM_MESSAGE', created_at: '2026-12-09T10:00:18Z', content: 'bg finished' },
      { source: 'MODEL', type: 'PLANNER_RESPONSE', created_at: '2026-12-09T10:00:25Z', tool_calls: [], content: 'All done with final summary.' },
      { source: 'USER_EXPLICIT', type: 'USER_INPUT', created_at: '2026-12-09T10:01:00Z', content: 'still running' },
      { source: 'MODEL', type: 'PLANNER_RESPONSE', created_at: '2026-12-09T10:01:02Z', tool_calls: [{ name: 'edit_file', args: { Path: f1 } }] },
    ];
    fs.writeFileSync(tPath, rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8');

    const res = collectTurnOutputFiles('test-cid', { transcriptPath: tPath });
    assert.equal(res.ok, true);
    assert.equal(res.turns.length, 3);
    assert.equal(res.turns[0].hasFinalReply, false);
    assert.deepEqual(res.turns[0].files, []);
    assert.equal(res.turns[1].hasFinalReply, true);
    assert.deepEqual(res.turns[1].files.map((x) => x.name), ['deck.pptx', 'part1.md']);
    assert.equal(res.turns[2].hasFinalReply, false);
    assert.deepEqual(res.turns[2].files, []);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('handleFileDeliveryAction returns null for unknown omni actions and exports client version', async () => {
  const unknown = await handleFileDeliveryAction('openExternal', {});
  assert.equal(unknown, null);
  assert.equal(typeof fileDeliveryClient.mountFileDeliveryClient, 'function');
});

test('isTextLikeFile and resolveDefaultOpenMode route text files to side_pane and complex files to reveal', () => {
  const textPaths = [
    'C:\\repo\\README.md',
    'file:///C:/repo/notes.txt#L10-L20',
    'C:\\repo\\train.py:42:5',
    'C:\\repo\\config.yaml',
    'C:\\repo\\script.ps1',
    'C:\\repo\\Makefile',
    'C:\\repo\\.env.local',
  ];
  for (const p of textPaths) {
    assert.equal(fileDeliveryClient.isTextLikeFile(p), true, `expected text file: ${p}`);
    assert.equal(fileDeliveryClient.resolveDefaultOpenMode(p), 'side_pane', `expected side_pane: ${p}`);
  }

  const complexPaths = [
    'C:\\docs\\thesis.docx',
    'C:\\docs\\legacy.doc',
    'C:\\docs\\slides.pptx',
    'C:\\docs\\data.xlsx',
    'C:\\docs\\paper.pdf',
    'C:\\img\\fig1.png',
    'C:\\img\\photo.jpg',
    'C:\\img\\diagram.svg',
    'C:\\img\\preview.webp',
    'C:\\pkg\\bundle.zip',
  ];
  for (const p of complexPaths) {
    assert.equal(fileDeliveryClient.isTextLikeFile(p), false, `expected complex file: ${p}`);
    assert.equal(fileDeliveryClient.resolveDefaultOpenMode(p), 'reveal', `expected reveal: ${p}`);
  }
});

test('left-click and right-click context menu dispatch side_pane for text files and reveal for complex files', async () => {
  function makeEl(tag, attrs = {}) {
    const listeners = new Map();
    const children = [];
    const el = {
      tagName: tag.toUpperCase(),
      nodeType: 1,
      className: '',
      textContent: '',
      style: {},
      isConnected: true,
      children,
      attrs: new Map(Object.entries(attrs)),
      setAttribute(k, v) { this.attrs.set(k, String(v)); },
      getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; },
      hasAttribute(k) { return this.attrs.has(k); },
      removeAttribute(k) { this.attrs.delete(k); },
      appendChild(child) { child.parentElement = this; children.push(child); return child; },
      remove() {
        if (this.parentElement) {
          const idx = this.parentElement.children.indexOf(this);
          if (idx >= 0) this.parentElement.children.splice(idx, 1);
        }
      },
      addEventListener(type, fn) { listeners.set(type, fn); },
      getBoundingClientRect() { return { width: 200, height: 140, right: 200, bottom: 140 }; },
      closest(sel) {
        if (sel === 'a[href]' && this.tagName === 'A' && this.hasAttribute('href')) return this;
        if (sel === '.ag-fd-card' && this.className.split(/\s+/).includes('ag-fd-card')) return this;
        if (sel.includes('button.inline-pill') && this.tagName === 'BUTTON' && this.className.split(/\s+/).includes('inline-pill')) return this;
        if (sel.includes('button[data-uri]') && this.tagName === 'BUTTON' && this.hasAttribute('data-uri')) return this;
        if (sel === 'code' && this.tagName === 'CODE') return this;
        if (sel.includes('.prose') && (this.className.split(/\s+/).includes('prose') || this.parentElement?.className?.split(/\s+/).includes('prose'))) return this;
        if (sel.includes('aside')) {
          const skipSidebarSplit = sel.includes(':not([data-testid="sidebar-split"])');
          let cur = this;
          while (cur) {
            const tid = String(cur.getAttribute?.('data-testid') || '').toLowerCase();
            if (cur.tagName === 'ASIDE' || cur.tagName === 'NAV' || cur.getAttribute?.('role') === 'navigation') return cur;
            if (tid.includes('sidebar') && !(skipSidebarSplit && tid === 'sidebar-split')) return cur;
            cur = cur.parentElement;
          }
        }
        return null;
      },
      querySelectorAll() { return []; },
      _listeners: listeners,
    };
    return el;
  }

  const body = makeEl('body');
  const head = makeEl('head');
  const winListeners = new Map();
  const rpcCalls = [];
  const sideOpens = [];

  const doc = {
    body,
    head,
    documentElement: makeEl('html'),
    hidden: true,
    createElement: (tag) => makeEl(tag),
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
  };
  const win = {
    innerWidth: 1280,
    innerHeight: 720,
    navigator: { platform: 'Win32' },
    addEventListener(type, fn) { winListeners.set(type, fn); },
    removeEventListener(type) { winListeners.delete(type); },
    __agPrismOmni: {
      openFile(fp, opts) { sideOpens.push({ fp, opts }); },
    },
    __agPrismOmniBridge: {
      async call(payload) { rpcCalls.push(payload); return { ok: true }; },
    },
  };

  const client = fileDeliveryClient.mountFileDeliveryClient({ doc, root: win });
  try {
    const clickHandler = winListeners.get('click');
    const ctxHandler = winListeners.get('contextmenu');
    assert.equal(typeof clickHandler, 'function');
    assert.equal(typeof ctxHandler, 'function');

    const mdLink = makeEl('a', { href: 'file:///C:/repo/guide.md#L12' });
    clickHandler({ button: 0, target: mdLink, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(sideOpens.length, 1);
    assert.equal(sideOpens[0].fp, 'C:\\repo\\guide.md');
    assert.equal(sideOpens[0].opts.rawUri, 'file:///C:/repo/guide.md#L12');
    assert.equal(sideOpens[0].opts.mode, 'workbench');
    assert.equal(rpcCalls.filter((c) => c.action === 'revealLocalFile').length, 0);

    const docxLink = makeEl('a', { href: 'file:///C:/docs/report.docx' });
    clickHandler({ button: 0, target: docxLink, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(sideOpens.length, 1);
    const reveals = rpcCalls.filter((c) => c.action === 'revealLocalFile');
    assert.equal(reveals.length, 1);
    assert.equal(reveals[0].filePath, 'C:\\docs\\report.docx');

    // Directory pill (Antigravity button.inline-pill) jumps straight to File Explorer instead of side pane
    let dirPrevented = false;
    const dirPill = makeEl('button', {
      'data-uri': 'file:///g%3A/thesis/maglev/M1_VMCG',
      title: 'g:\\thesis\\maglev\\M1_VMCG',
    });
    dirPill.className = 'inline-pill';
    dirPill.textContent = 'M1_VMCG';
    clickHandler({ button: 0, target: dirPill, preventDefault() { dirPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(dirPrevented, true, 'folder pill click must be intercepted');
    assert.equal(sideOpens.length, 1, 'folder pill must not open in side pane');
    const dirReveals = rpcCalls.filter((c) => c.action === 'revealLocalFile');
    assert.equal(dirReveals.length, 2);
    assert.equal(dirReveals[1].filePath, 'g:\\thesis\\maglev\\M1_VMCG');

    // Text file native pill passes through to host side pane (preserving line jump)
    let pyPrevented = false;
    const pyPill = makeEl('button', {
      'data-uri': 'file:///g%3A/thesis/maglev/band_expert.py#L45-L47',
      title: 'g:\\thesis\\maglev\\band_expert.py',
    });
    pyPill.className = 'inline-pill';
    clickHandler({ button: 0, target: pyPill, preventDefault() { pyPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(pyPrevented, false, 'text file native pill should keep native side-pane click');
    assert.equal(rpcCalls.filter((c) => c.action === 'revealLocalFile').length, 2);

    // Quote pseudo-pill (file:///quote) must NOT be intercepted
    let quotePrevented = false;
    const quotePill = makeEl('span', { 'data-testid': 'quote-scope-pill', 'data-uri': 'file:///quote' });
    quotePill.className = 'inline-pill';
    clickHandler({ button: 0, target: quotePill, preventDefault() { quotePrevented = true; }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(quotePrevented, false);

    // Inline <code> directory path without extension jumps to File Explorer
    const prose = makeEl('div');
    prose.className = 'prose';
    const dirCode = makeEl('code');
    dirCode.textContent = 'G:\\thesis\\maglev\\M1_VMCG';
    prose.appendChild(dirCode);
    let codePrevented = false;
    clickHandler({ button: 0, target: dirCode, preventDefault() { codePrevented = true; }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(codePrevented, true);
    assert.equal(rpcCalls.filter((c) => c.action === 'revealLocalFile').length, 3);
    assert.equal(rpcCalls.filter((c) => c.action === 'revealLocalFile')[2].filePath, 'G:\\thesis\\maglev\\M1_VMCG');

    // Trailing slash directory named README/ routes to reveal, not side_pane
    assert.equal(fileDeliveryClient.resolveDefaultOpenMode('G:\\thesis\\maglev\\README\\'), 'reveal');

    // Relative app routes (e.g. /conversation/<id>) and sidebar clicks must NOT be intercepted
    assert.equal(fileDeliveryClient.isValidLocalFileRef('/conversation/abc-123'), false);
    assert.equal(fileDeliveryClient.isValidLocalFileRef('/chat/session-1'), false);
    let convLinkPrevented = false;
    const convLink = makeEl('a', { href: '/conversation/12345678-1234-1234-1234-1234567890ab' });
    clickHandler({ button: 0, target: convLink, preventDefault() { convLinkPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(convLinkPrevented, false, 'relative conversation route link must not be intercepted');
    assert.equal(rpcCalls.filter((c) => c.action === 'revealLocalFile').length, 3);

    const sidebar = makeEl('aside');
    const sidebarPill = makeEl('button', { 'data-uri': 'file:///C:/repo/guide.md', title: 'G:\\thesis\\maglev' });
    sidebar.appendChild(sidebarPill);
    let sidebarPrevented = false;
    clickHandler({ button: 0, target: sidebarPill, preventDefault() { sidebarPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(sidebarPrevented, false, 'sidebar navigation clicks must not be intercepted');
    assert.equal(rpcCalls.filter((c) => c.action === 'revealLocalFile').length, 3);

    // Outer host split container [data-testid="sidebar-split"] wraps conversation-view and must NOT disable interception
    const sidebarSplit = makeEl('div', { 'data-testid': 'sidebar-split' });
    const convInSplit = makeEl('div', { 'data-testid': 'conversation-view' });
    const pptxInSplit = makeEl('button', { 'data-uri': 'file:///g%3A/thesis/maglev/slides.pptx' });
    sidebarSplit.appendChild(convInSplit);
    convInSplit.appendChild(pptxInSplit);
    let splitPrevented = false;
    clickHandler({ button: 0, target: pptxInSplit, preventDefault() { splitPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(splitPrevented, true, 'file pill inside sidebar-split conversation view must be intercepted');
    assert.equal(rpcCalls.filter((c) => c.action === 'revealLocalFile').length, 4);
    assert.equal(rpcCalls.filter((c) => c.action === 'revealLocalFile')[3].filePath, 'g:\\thesis\\maglev\\slides.pptx');

    // Actual sidebar list [data-testid="conversation-list-sidebar"] must still be excluded
    const convListSidebar = makeEl('div', { 'data-testid': 'conversation-list-sidebar' });
    const rowInListSidebar = makeEl('button', { 'data-uri': 'file:///g%3A/thesis/maglev/slides.pptx' });
    convListSidebar.appendChild(rowInListSidebar);
    let listSidebarPrevented = false;
    clickHandler({ button: 0, target: rowInListSidebar, preventDefault() { listSidebarPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(listSidebarPrevented, false, 'conversation-list-sidebar clicks must remain excluded');
    assert.equal(rpcCalls.filter((c) => c.action === 'revealLocalFile').length, 4);

    ctxHandler({ target: mdLink, clientX: 50, clientY: 50, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
    const mdMenu = body.children.find((c) => c.className === 'ag-fd-menu');
    const mdActions = mdMenu.children.filter((c) => c.tagName === 'BUTTON').map((b) => ({ action: b.getAttribute('data-ag-fd-action'), text: b.textContent }));
    assert.equal(mdActions[0].action, 'side_pane');
    assert.ok(mdActions[0].text.includes('侧栏打开（默认）'));

    ctxHandler({ target: docxLink, clientX: 50, clientY: 50, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
    const docxMenu = body.children.find((c) => c.className === 'ag-fd-menu');
    const docxActions = docxMenu.children.filter((c) => c.tagName === 'BUTTON').map((b) => ({ action: b.getAttribute('data-ag-fd-action'), text: b.textContent }));
    assert.equal(docxActions[0].action, 'reveal');
    assert.ok(docxActions[0].text.includes('在资源管理器中显示（默认）'));

    const docxCard = makeEl('div', { 'data-ag-fd-path': 'C:\\docs\\report.docx' });
    docxCard.className = 'ag-fd-card';
    ctxHandler({ target: docxCard, clientX: 50, clientY: 50, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
    const docxCardMenu = body.children.find((c) => c.className === 'ag-fd-menu');
    const docxCardActions = docxCardMenu.children.filter((c) => c.tagName === 'BUTTON').map((b) => b.getAttribute('data-ag-fd-action'));
    assert.deepEqual(docxCardActions, ['open_default', 'side_pane', 'copy_path']);

    const mdCard = makeEl('div', { 'data-ag-fd-path': 'C:\\repo\\guide.md' });
    mdCard.className = 'ag-fd-card';
    ctxHandler({ target: mdCard, clientX: 50, clientY: 50, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
    const mdCardMenu = body.children.find((c) => c.className === 'ag-fd-menu');
    const mdCardActions = mdCardMenu.children.filter((c) => c.tagName === 'BUTTON').map((b) => b.getAttribute('data-ag-fd-action'));
    assert.deepEqual(mdCardActions, ['reveal', 'open_default', 'copy_path']);
  } finally {
    client.destroy();
  }
});

test('file-delivery CSS follows Obsidian Prism light/dark theme tokens and avoids :has()', () => {
  const css = fileDeliveryClient.CSS_TEXT;
  assert.equal(typeof css, 'string');
  assert.ok(css.includes('--ag-cs-menu-bg-l'));
  assert.ok(css.includes('--ag-cs-menu-bg'));
  assert.ok(css.includes('--_fs2'));
  assert.ok(css.includes('--ag-cs-hover-wash'));
  assert.ok(css.includes('--ag-cs-border-1'));
  assert.ok(css.includes('html[data-ag-cs-theme="dark"] .ag-fd-menu'));
  assert.equal(css.includes(':has('), false);
});

test('file-delivery-client avoids getComputedStyle thrashing on empty toolbars and skips redundant RPC on idle scroll', async () => {
  let gcsCalls = 0;
  let rpcCalls = 0;
  const cid = '11111111-2222-3333-4444-555555555555';
  const makeNode = (tag, attrs = {}) => {
    const children = [];
    const map = new Map(Object.entries(attrs));
    const el = {
      tagName: tag.toUpperCase(),
      nodeType: 1,
      className: '',
      textContent: '',
      style: {},
      isConnected: true,
      children,
      setAttribute(k, v) { map.set(k, String(v)); },
      getAttribute(k) { return map.has(k) ? map.get(k) : null; },
      hasAttribute(k) { return map.has(k); },
      removeAttribute(k) { map.delete(k); },
      appendChild(c) { c.parentElement = this; children.push(c); return c; },
      insertBefore(c, ref) {
        c.parentElement = this;
        const i = children.indexOf(ref);
        if (i >= 0) children.splice(i, 0, c);
        else children.push(c);
        return c;
      },
      remove() {
        this.isConnected = false;
        if (this.parentElement) {
          const i = this.parentElement.children.indexOf(this);
          if (i >= 0) this.parentElement.children.splice(i, 1);
        }
      },
      addEventListener() {},
      closest() { return null; },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
      querySelectorAll(sel) {
        const res = [];
        const walk = (n) => {
          for (const ch of n.children || []) {
            if (sel.includes('cascade-system-message-toolbar') && ch.getAttribute('data-testid') === 'cascade-system-message-toolbar') res.push(ch);
            if (sel.includes('planner-response-text') && ch.getAttribute('data-testid') === 'planner-response-text') res.push(ch);
            if (sel.includes('.ag-fd-list[data-ag-prism-fd="1"]') && ch.className === 'ag-fd-list' && ch.getAttribute('data-ag-prism-fd') === '1') res.push(ch);
            walk(ch);
          }
        };
        walk(this);
        return res;
      },
    };
    return el;
  };

  const body = makeNode('body');
  const head = makeNode('head');
  const turnWrap = makeNode('div');
  const reply = makeNode('div', { 'data-testid': 'planner-response-text' });
  reply.textContent = 'Finished generating thesis report.';
  const tb = makeNode('div', { 'data-testid': 'cascade-system-message-toolbar' });
  turnWrap.appendChild(reply);
  turnWrap.appendChild(tb);
  body.appendChild(turnWrap);

  let busHandler = null;
  const doc = {
    body,
    head,
    documentElement: makeNode('html'),
    hidden: false,
    createElement: (t) => makeNode(t),
    createElementNS: (_ns, t) => makeNode(t),
    getElementById: () => null,
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    addEventListener() {},
    removeEventListener() {},
  };
  const win = {
    location: { href: `https://127.0.0.1/${cid}` },
    navigator: { platform: 'Win32' },
    addEventListener() {},
    removeEventListener() {},
    getComputedStyle() { gcsCalls++; return { display: 'block', flexDirection: 'column' }; },
    __agDomBus: {
      subscribe(_id, fn) { busHandler = fn; return () => { busHandler = null; }; },
      getDebugState() { return { scrollBusy: false }; },
    },
    __agPrismOmniBridge: {
      async call(payload) {
        if (payload.action === 'turnOutputFiles') {
          rpcCalls++;
          return {
            ok: true,
            revision: 'rev-1',
            turns: [{ turnIndex: 0, hasFinalReply: true, anchorHead: 'Finishedgenerating', anchorTail: 'thesisreport.', files: [] }],
          };
        }
        return { ok: true };
      },
    },
  };

  const client = fileDeliveryClient.mountFileDeliveryClient({ doc, root: win });
  try {
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(rpcCalls, 1);
    assert.equal(gcsCalls, 0, 'empty deliverableTurns must trigger 0 getComputedStyle calls');
    assert.equal(typeof busHandler, 'function', 'client must subscribe to __agDomBus when available');

    // Simulate idle older-messages DOM mutation: should NOT trigger another disk RPC
    await client._refresh(false);
    assert.equal(rpcCalls, 1, 'idle refresh on same conversation must reuse cachedTurns without extra RPC');
    assert.equal(gcsCalls, 0);
  } finally {
    client.destroy();
  }
});

test('revealWindowsPath dispatches Shell helper to reuse/focus existing Explorer window and falls back to explorer.exe on failure', async () => {
  const calls = [];
  const handlers = new Map();
  const fakeSpawn = (bin, args) => {
    calls.push({ bin, args });
    return {
      on(ev, fn) { handlers.set(`${calls.length - 1}:${ev}`, fn); },
      unref() {},
    };
  };

  const rFile = await revealWindowsPath('C:\\demo\\paper.docx', false, {
    winRevealHelper: 'C:\\cache\\win-reveal-explorer.exe',
    spawn: fakeSpawn,
  });
  assert.equal(rFile.method, 'shell_helper');
  assert.deepEqual(calls[0], { bin: 'C:\\cache\\win-reveal-explorer.exe', args: ['file', 'C:\\demo\\paper.docx'] });

  const rDir = await revealWindowsPath('C:\\demo\\out', true, {
    winRevealHelper: 'C:\\cache\\win-reveal-explorer.exe',
    spawn: fakeSpawn,
  });
  assert.equal(rDir.method, 'shell_helper');
  assert.deepEqual(calls[1], { bin: 'C:\\cache\\win-reveal-explorer.exe', args: ['dir', 'C:\\demo\\out'] });

  // Simulate non-zero exit on helper -> automatic fallback to explorer.exe
  handlers.get('0:exit')?.(1);
  assert.deepEqual(calls[2], { bin: 'explorer.exe', args: ['/select,C:\\demo\\paper.docx'] });

  if (process.platform === 'win32') {
    const tmpCache = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-reveal-cache-'));
    try {
      const exe1 = await ensureWinRevealHelperExe({ cacheDir: tmpCache });
      assert.ok(exe1 && fs.existsSync(exe1), 'Windows csc.exe must compile cached win-reveal-explorer helper');
      const exe2 = await ensureWinRevealHelperExe({ cacheDir: tmpCache });
      assert.equal(exe2, exe1, 'second call must reuse cached exe without recompiling');
    } finally {
      fs.rmSync(tmpCache, { recursive: true, force: true });
    }
  }
});
