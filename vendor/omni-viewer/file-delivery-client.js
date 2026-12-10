// Obsidian Prism — Ch27 File Delivery Cards, Explorer Left-Click Reveal & 4-Item Context Menu
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  const W = root || (typeof window !== 'undefined' ? window : globalThis);
  if (W) {
    W.__agPrismFileDeliveryFactory = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const VERSION = '1.4.0';
  const STYLE_ID = 'ag-prism-fd-css';
  const MAX_VISIBLE_DEFAULT = 4;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const GUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const ABS_PATH_RE = /([A-Za-z]:[\\/](?:[^\\/\s<>"'`|?*:\r\n]+[\\/])*[^\\/\s<>"'`|?*:\r\n]+\.[A-Za-z0-9]{1,10}|file:\/\/\/[^\s)<>"']+)/i;
  const STANDALONE_DIR_RE = /^([A-Za-z]:[\\/](?:[^\\/\s<>"'`|?*:\r\n]+[\\/]?)+)$/;
  const PILL_SELECTOR = 'button.inline-pill, a.inline-pill, [data-testid="entity-pill"], button[data-uri], a[data-uri], [data-file-uri], [data-file-path]';

  const TEXT_FILE_EXTS = new Set([
    '.md', '.markdown', '.mdx', '.txt', '.text', '.log', '.rst', '.adoc', '.org', '.tex', '.bib', '.sty', '.cls',
    '.py', '.pyw', '.pyi', '.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.mts', '.cts',
    '.java', '.kt', '.kts', '.c', '.h', '.cpp', '.cc', '.cxx', '.hpp', '.hh', '.cs', '.go', '.rs', '.rb', '.php',
    '.swift', '.m', '.mm', '.scala', '.r', '.rmd', '.jl', '.lua', '.pl', '.pm', '.dart', '.ex', '.exs', '.erl',
    '.hs', '.clj', '.vue', '.svelte', '.astro', '.sol', '.zig', '.nim', '.f90', '.f95', '.for', '.asm', '.s',
    '.sh', '.bash', '.zsh', '.fish', '.ps1', '.psm1', '.psd1', '.bat', '.cmd', '.vbs',
    '.sql', '.graphql', '.gql', '.proto', '.cmake', '.gradle', '.groovy', '.awk', '.sed',
    '.html', '.htm', '.css', '.scss', '.sass', '.less', '.xml', '.xsl', '.xsd',
    '.json', '.jsonc', '.json5', '.jsonl', '.ndjson', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf',
    '.env', '.properties', '.csv', '.tsv', '.diff', '.patch', '.lock', '.plist', '.pbtxt', '.reg', '.inf',
  ]);
  const TEXT_FILE_BASENAMES = new Set([
    'readme', 'license', 'licence', 'copying', 'notice', 'changelog', 'authors', 'contributors',
    'makefile', 'dockerfile', 'jenkinsfile', 'procfile', 'gemfile', 'rakefile', 'vagrantfile',
    '.gitignore', '.gitattributes', '.dockerignore', '.editorconfig', '.npmrc', '.prettierrc', '.eslintrc', '.env',
  ]);

  function isValidLocalFileRef(raw) {
    const s = String(raw || '').trim();
    if (!s || /^file:\/\/\/quote(?:[?#]|$)/i.test(s)) return false;
    if (/^file:\/\/\/[A-Za-z](?::|%3A)[\\/]/i.test(s)) return true;
    if (/^file:\/\/\/[^/\s]+\/[^/\s]+/i.test(s)) return true;
    if (/^[A-Za-z]:[\\/]/.test(s)) return true;
    return false;
  }

  function decodeLocalDisplayPath(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    if (/^file:\/\//i.test(s)) {
      try {
        const u = new URL(s);
        let p = decodeURIComponent(u.pathname || '');
        if (/^\/[A-Za-z]:/.test(p)) p = p.slice(1).replace(/\//g, '\\');
        return p || s;
      } catch {}
    }
    return s;
  }

  function extractCleanBaseName(rawPath) {
    let s = String(rawPath || '').trim();
    if (!s) return '';
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
      s = s.slice(1, -1).trim();
    }
    if (/^file:\/\//i.test(s)) {
      try { s = decodeURIComponent(new URL(s).pathname || ''); } catch {}
    }
    s = s.replace(/[?#].*$/, '').replace(/:(\d+)(?:(?:-(\d+))|(?::\d+))?$/, '');
    if (/[\\/]$/.test(s)) return '';
    const parts = s.split(/[\\/]/).filter(Boolean);
    return (parts[parts.length - 1] || '').toLowerCase();
  }

  function isTextLikeFile(rawPath) {
    const base = extractCleanBaseName(rawPath);
    if (!base) return false;
    if (TEXT_FILE_BASENAMES.has(base) || base.startsWith('.env.')) return true;
    const dot = base.lastIndexOf('.');
    if (dot <= 0) return false;
    return TEXT_FILE_EXTS.has(base.slice(dot));
  }

  function resolveDefaultOpenMode(rawPath) {
    return isTextLikeFile(rawPath) ? 'side_pane' : 'reveal';
  }

  const CSS_TEXT = [
    '.ag-fd-list{width:100%;max-width:100%;min-width:0;flex:0 0 auto;display:flex;flex-direction:column;gap:6px;margin:8px 0 6px;padding:0;box-sizing:border-box;overflow:hidden;}',
    '.ag-fd-card{width:100%;max-width:100%;min-width:0;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:10px;border:1px solid var(--ag-cs-border-1,rgba(128,128,128,0.22));background:rgba(128,128,128,0.06);cursor:pointer;transition:background .15s ease,border-color .15s ease;overflow:hidden;}',
    '.ag-fd-card:hover{background:var(--ag-cs-hover-wash,rgba(128,128,128,0.12));border-color:var(--ag-cs-border-2,rgba(128,128,128,0.36));}',
    '.ag-fd-left{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 auto;overflow:hidden;}',
    '.ag-fd-icon{width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex:0 0 30px;font-size:12px;font-weight:700;}',
    '.ag-fd-icon-ppt{background:rgba(234,88,12,0.14);color:#ea580c;}',
    '.ag-fd-icon-doc{background:rgba(37,99,235,0.14);color:#3b82f6;}',
    '.ag-fd-icon-sheet{background:rgba(22,163,74,0.14);color:#22c55e;}',
    '.ag-fd-icon-pdf{background:rgba(220,38,38,0.14);color:#ef4444;}',
    '.ag-fd-icon-image{background:rgba(147,51,234,0.14);color:#a855f7;}',
    '.ag-fd-icon-code,.ag-fd-icon-file,.ag-fd-icon-markdown,.ag-fd-icon-web,.ag-fd-icon-archive{background:rgba(100,116,139,0.16);color:#94a3b8;}',
    '.ag-fd-meta{display:flex;flex-direction:column;min-width:0;flex:1 1 auto;}',
    '.ag-fd-name{font-size:13px;font-weight:600;line-height:1.35;color:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.ag-fd-sub{font-size:11.5px;line-height:1.3;opacity:.68;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.ag-fd-split{display:inline-flex;align-items:center;flex:0 0 auto;border:1px solid var(--ag-cs-border-1,rgba(128,128,128,0.28));border-radius:999px;overflow:hidden;background:var(--ag-cs-pill-bg,rgba(128,128,128,0.08));}',
    '.ag-fd-btn{border:none;background:transparent;color:inherit;font-size:12px;line-height:1;padding:6px 10px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}',
    '.ag-fd-btn:hover{background:var(--ag-cs-hover-wash,rgba(128,128,128,0.18));}',
    '.ag-fd-btn-more{padding:6px 8px;border-left:1px solid var(--ag-cs-border-1,rgba(128,128,128,0.22));}',
    '.ag-fd-toggle{align-self:flex-start;border:none;background:transparent;color:inherit;opacity:.75;font-size:12px;padding:2px 4px;cursor:pointer;}',
    '.ag-fd-toggle:hover{opacity:1;text-decoration:underline;}',
    '.ag-fd-menu{position:fixed;z-index:999999;min-width:190px;padding:5px;border-radius:var(--nux-radius-lg,13px);border:0;background-color:var(--ag-cs-menu-bg-l,rgba(252,253,255,0.96));background-image:none;color:var(--foreground,#1C1814);box-shadow:var(--_fs2,inset 0 1px 0 rgba(255,255,255,0.96),0 0 0 1px rgba(15,23,42,0.08),0 18px 38px -12px rgba(15,23,42,0.16));display:flex;flex-direction:column;gap:1px;font-family:inherit;box-sizing:border-box;}',
    'html[data-ag-cs-theme="dark"] .ag-fd-menu,html.dark .ag-fd-menu,[data-theme="dark"] .ag-fd-menu{background-color:var(--ag-cs-menu-bg,rgba(14,16,22,0.94));background-image:var(--ag-cs-menu-sheen,linear-gradient(rgba(182,206,255,0.05),rgba(255,255,255,0.01) 22%,transparent 52%));border:1px solid var(--ag-cs-menu-bd,rgba(220,230,255,0.11));color:var(--foreground,#f3f4f6);box-shadow:inset 0 1px 0 rgba(235,243,255,0.11),0 20px 46px -14px rgba(0,0,0,0.7);}',
    '.ag-fd-menu-hdr{font-size:11.5px;color:var(--muted-foreground,#574F45);padding:4px 9px 6px;border-bottom:1px solid var(--ag-cs-border-1,rgba(15,23,42,0.09));margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px;}',
    '.ag-fd-menu-item{border:none;background:transparent;color:var(--secondary-foreground,var(--foreground));text-align:left;min-height:30px;padding:5px 9px;border-radius:8px;font-size:12.5px;line-height:18px;cursor:pointer;display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;transition:background-color 90ms ease,color 90ms ease;}',
    '.ag-fd-menu-item-default{font-weight:600;color:var(--foreground);}',
    '.ag-fd-menu-item:hover{background:var(--ag-cs-hover-wash,rgba(15,23,42,0.06));box-shadow:inset 0 0 0 1px var(--ag-cs-border-1,rgba(15,23,42,0.08));color:var(--foreground);}',
    'html[data-ag-cs-theme="dark"] .ag-fd-menu-item:hover,html.dark .ag-fd-menu-item:hover,[data-theme="dark"] .ag-fd-menu-item:hover{background:var(--ag-cs-hover-wash,rgba(255,255,255,0.08));box-shadow:none;}',
    '.ag-fd-toast{position:fixed;bottom:24px;right:24px;z-index:999999;padding:8px 14px;border-radius:var(--nux-radius-lg,10px);border:1px solid var(--ag-cs-border-1,rgba(15,23,42,0.1));background:var(--ag-cs-menu-bg-l,rgba(252,253,255,0.96));color:var(--foreground,#1C1814);font-size:12.5px;box-shadow:var(--_fs2,0 8px 24px rgba(15,23,42,0.16));pointer-events:none;}',
    'html[data-ag-cs-theme="dark"] .ag-fd-toast,html.dark .ag-fd-toast,[data-theme="dark"] .ag-fd-toast{background:var(--ag-cs-menu-bg,rgba(14,16,22,0.94));border-color:var(--ag-cs-menu-bd,rgba(220,230,255,0.14));color:var(--foreground,#fafafa);box-shadow:0 12px 32px rgba(0,0,0,0.48);}',
  ].join('\n');

  function makeSvgIcon(doc, paths, viewBox, size) {
    const svg = doc.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', viewBox || '0 0 24 24');
    svg.setAttribute('width', String(size || 16));
    svg.setAttribute('height', String(size || 16));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    for (const d of paths) {
      const p = doc.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    }
    return svg;
  }

  function iconPathsForKind(kind) {
    if (kind === 'ppt') return ['M3 4h18v12H3z', 'M12 16v4', 'M8 20h8'];
    if (kind === 'doc') return ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13h8', 'M8 17h6'];
    if (kind === 'sheet') return ['M3 3h18v18H3z', 'M3 9h18', 'M3 15h18', 'M9 3v18'];
    if (kind === 'pdf') return ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M9 15h6'];
    if (kind === 'image') return ['M3 5h18v14H3z', 'M8.5 10.5a1.5 1.5 0 1 0 0-.01', 'M21 15l-5-5-11 9'];
    return ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M10 13l-2 2 2 2', 'M14 13l2 2-2 2'];
  }

  function normalizeAnchor(raw) {
    return String(raw || '').replace(/[`*_~#>|]/g, ' ').replace(/\s+/g, '').trim();
  }

  function formatSize(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  }

  function isMacPlatform(win) {
    return /mac|darwin/i.test(String(win?.navigator?.platform || win?.navigator?.userAgent || ''));
  }

  function mountFileDeliveryClient(opts = {}) {
    const doc = opts.doc || opts.document || (typeof document !== 'undefined' ? document : null);
    const win = opts.root || opts.window || (typeof window !== 'undefined' ? window : null);
    if (!doc || !win) return null;

    let destroyed = false;
    let enabled = true;
    let activeMenu = null;
    let pollTimer = null;
    let renderTimer = null;
    let mutObserver = null;
    let busUnsub = null;
    let refreshScheduled = false;
    let pendingNeedsRpc = false;
    let lastCid = '';
    let lastRevision = '';
    let hasFetchedCid = false;
    let wasGenerating = false;
    let cachedTurns = [];
    let fetchInFlight = false;
    let suppressMutUntil = 0;
    const expandedKeys = new Set();
    const slotCache = new WeakMap();
    const mountedCardByTb = new WeakMap();
    const anchorCache = new WeakMap();

    function hasLegacyAsarCardOwner() {
      return Boolean(win.contextMeterAPI && typeof win.contextMeterAPI.getTurnOutputFiles === 'function' && (win.__contextMenuInitialized || doc.getElementById('ag-context-meter')));
    }

    function ensureStyle() {
      if (!doc.head && !doc.documentElement) return;
      let styleEl = doc.getElementById(STYLE_ID);
      if (!styleEl) {
        styleEl = doc.createElement('style');
        styleEl.id = STYLE_ID;
        styleEl.textContent = CSS_TEXT;
        (doc.head || doc.documentElement).appendChild(styleEl);
      } else if (styleEl.textContent !== CSS_TEXT) {
        styleEl.textContent = CSS_TEXT;
      }
    }

    function showToast(msg) {
      if (!msg || !doc.body) return;
      const el = doc.createElement('div');
      el.className = 'ag-fd-toast';
      el.textContent = String(msg);
      doc.body.appendChild(el);
      setTimeout(() => { try { el.remove(); } catch {} }, 2200);
    }

    function closeMenu() {
      if (activeMenu) {
        try { activeMenu.remove(); } catch {}
        activeMenu = null;
      }
    }

    function getRevealLabel() {
      return isMacPlatform(win) ? '在 Finder 中显示' : '在资源管理器中显示';
    }

    async function callRpc(action, params) {
      const bridge = win.__agPrismOmniBridge;
      if (!bridge || typeof bridge.call !== 'function') return { ok: false, error: 'bridge_unavailable' };
      try {
        return await bridge.call({ ...(params || {}), action });
      } catch (err) {
        return { ok: false, error: String(err?.message || err) };
      }
    }

    function discoverWorkspaceRoot() {
      const ws = win.__agPrismOmni?.getState?.()?.serverMeta?.workspaceRoot || '';
      if (ws) return ws;
      const rootAttr = doc.documentElement?.getAttribute?.('data-workspace-root');
      if (rootAttr) return rootAttr;
      const titleMatch = String(doc.title || '').match(/^([^-|]+)/);
      void titleMatch;
      return '';
    }

    function discoverConversationId() {
      try {
        const lm = win.location?.href?.match(GUID_RE);
        if (lm) return lm[0].toLowerCase();
      } catch {}
      const candidates = [
        doc.querySelector('[data-testid="agent-input-box"]'),
        doc.querySelector('[data-testid="cascade-system-message-toolbar"]'),
        doc.querySelector('[data-cascade-id]'),
        doc.querySelector('[data-conversation-id]'),
      ];
      for (const el of candidates) {
        if (!el) continue;
        for (const attr of ['data-cascade-id', 'data-conversation-id']) {
          const val = el.getAttribute?.(attr);
          if (val && GUID_RE.test(val)) return val.match(GUID_RE)[0].toLowerCase();
        }
        try {
          const fk = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
          for (let f = fk && el[fk], d = 0; f && d < 28; f = f.return, d++) {
            const p = f.memoizedProps;
            if (!p || typeof p !== 'object') continue;
            for (const key of ['cascadeId', 'conversationId', 'trajectoryId']) {
              const v = p[key];
              if (typeof v === 'string' && GUID_RE.test(v)) return v.match(GUID_RE)[0].toLowerCase();
            }
          }
        } catch {}
      }
      const metricsCid = win.__agPrismTelemetry?.getState?.()?.activeConversationId;
      if (typeof metricsCid === 'string' && GUID_RE.test(metricsCid)) return metricsCid.toLowerCase();
      return '';
    }

    async function copyPath(filePath) {
      const clean = String(filePath || '').trim();
      if (!clean) return;
      try {
        if (win.navigator?.clipboard?.writeText) {
          await win.navigator.clipboard.writeText(clean);
          showToast('已复制文件路径');
          return;
        }
      } catch {}
      const ta = doc.createElement('textarea');
      ta.value = clean;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      doc.body?.appendChild(ta);
      ta.select();
      try { doc.execCommand('copy'); showToast('已复制文件路径'); } catch {}
      try { ta.remove(); } catch {}
    }

    async function triggerReveal(filePath) {
      const res = await callRpc('revealLocalFile', { filePath, workspaceRoot: discoverWorkspaceRoot() });
      if (!res?.ok) showToast(res?.error === 'target_and_parent_not_found' ? '文件与所在目录均不存在' : '打开目录失败');
    }

    async function triggerDefaultOpen(filePath) {
      const res = await callRpc('openLocalFileDefault', { filePath, workspaceRoot: discoverWorkspaceRoot() });
      if (!res?.ok) {
        if (res?.blocked) showToast('已拦截直接执行脚本/程序，请使用「在资源管理器中显示」');
        else if (res?.notFound) showToast('目标文件不存在');
        else showToast(res?.error || '打开文件失败');
      }
    }

    function triggerSidePaneOpen(filePath, rawUri, sourceEl, meta) {
      if (typeof win.__agPrismOmni?.openFile === 'function') {
        const openOpts = { mode: 'workbench', rawUri };
        if (Number.isFinite(meta?.lineStart)) openOpts.lineStart = meta.lineStart;
        if (Number.isFinite(meta?.lineEnd)) openOpts.lineEnd = meta.lineEnd;
        void win.__agPrismOmni.openFile(filePath, openOpts);
        return;
      }
      if (sourceEl && sourceEl.isConnected) {
        sourceEl.setAttribute('data-ag-fd-bypass', '1');
        try { sourceEl.click(); } finally {
          setTimeout(() => { try { sourceEl.removeAttribute('data-ag-fd-bypass'); } catch {} }, 80);
        }
        return;
      }
      void triggerReveal(filePath);
    }

    function triggerPrimaryAction(targetInfo) {
      if (!targetInfo || !targetInfo.filePath) return;
      if (resolveDefaultOpenMode(targetInfo.filePath) === 'side_pane') {
        triggerSidePaneOpen(targetInfo.filePath, targetInfo.rawUri, targetInfo.sourceEl, targetInfo);
      } else {
        void triggerReveal(targetInfo.filePath);
      }
    }

    function buildContextMenuItems(targetInfo) {
      const revealLabel = getRevealLabel();
      const isSideDefault = resolveDefaultOpenMode(targetInfo.filePath) === 'side_pane';
      const fromCard = Boolean(targetInfo.fromCard);
      if (isSideDefault) {
        const items = [
          { id: 'reveal', label: revealLabel, isDefault: false, onClick: () => triggerReveal(targetInfo.filePath) },
          { id: 'open_default', label: '系统应用打开', isDefault: false, onClick: () => triggerDefaultOpen(targetInfo.filePath) },
          { id: 'copy_path', label: '复制路径', isDefault: false, onClick: () => copyPath(targetInfo.filePath) },
        ];
        if (!fromCard) {
          items.unshift({ id: 'side_pane', label: '侧栏打开（默认）', isDefault: true, onClick: () => triggerSidePaneOpen(targetInfo.filePath, targetInfo.rawUri, targetInfo.sourceEl, targetInfo) });
        }
        return items;
      }
      const items = [
        { id: 'open_default', label: '系统应用打开', isDefault: false, onClick: () => triggerDefaultOpen(targetInfo.filePath) },
        { id: 'side_pane', label: '侧栏打开', isDefault: false, onClick: () => triggerSidePaneOpen(targetInfo.filePath, targetInfo.rawUri, targetInfo.sourceEl, targetInfo) },
        { id: 'copy_path', label: '复制路径', isDefault: false, onClick: () => copyPath(targetInfo.filePath) },
      ];
      if (!fromCard) {
        items.unshift({ id: 'reveal', label: `${revealLabel}（默认）`, isDefault: true, onClick: () => triggerReveal(targetInfo.filePath) });
      }
      return items;
    }

    function openContextMenu(clientX, clientY, targetInfo) {
      closeMenu();
      ensureStyle();
      const menu = doc.createElement('div');
      menu.className = 'ag-fd-menu';
      const displayPath = decodeLocalDisplayPath(targetInfo.filePath);
      const baseName = displayPath.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || displayPath;

      const hdr = doc.createElement('div');
      hdr.className = 'ag-fd-menu-hdr';
      hdr.textContent = baseName;
      menu.appendChild(hdr);

      const items = buildContextMenuItems(targetInfo);
      for (const item of items) {
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = item.isDefault ? 'ag-fd-menu-item ag-fd-menu-item-default' : 'ag-fd-menu-item';
        btn.setAttribute('data-ag-fd-action', item.id);
        btn.textContent = item.label;
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          closeMenu();
          void item.onClick();
        });
        menu.appendChild(btn);
      }

      doc.body.appendChild(menu);
      activeMenu = menu;
      const rect = menu.getBoundingClientRect();
      const vw = win.innerWidth || 1280;
      const vh = win.innerHeight || 720;
      const left = Math.max(8, Math.min(clientX, vw - rect.width - 8));
      const top = Math.max(8, Math.min(clientY, vh - rect.height - 8));
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
    }

    function extractLocalTarget(rawEl) {
      const el = rawEl && rawEl.nodeType === 1 ? rawEl : rawEl?.parentElement;
      if (!el || el.closest?.('[data-testid="agent-input-box"], [contenteditable="true"], .ag-fd-menu, .ag-prism-dock-panel')) {
        return null;
      }
      const fdCard = el.closest?.('.ag-fd-card');
      if (fdCard) {
        const fp = fdCard.getAttribute('data-ag-fd-path') || '';
        return fp ? { filePath: fp, rawUri: `file:///${fp.replace(/\\/g, '/')}`, sourceEl: null, fromCard: true } : null;
      }
      const autoSpan = el.closest?.('.ag-omni-autolink[data-omni-path]');
      if (autoSpan) {
        const p = autoSpan.getAttribute('data-omni-path') || '';
        const ls = parseInt(autoSpan.getAttribute('data-omni-line-start') || '', 10);
        const le = parseInt(autoSpan.getAttribute('data-omni-line-end') || '', 10);
        if (p) {
          return {
            filePath: p,
            rawUri: '',
            sourceEl: autoSpan,
            fromCard: false,
            lineStart: Number.isFinite(ls) ? ls : null,
            lineEnd: Number.isFinite(le) ? le : null,
          };
        }
      }
      const pill = el.closest?.(PILL_SELECTOR);
      if (pill && pill.getAttribute?.('data-testid') !== 'quote-scope-pill' && !pill.hasAttribute?.('download')) {
        const uriAttr = String(pill.getAttribute?.('data-uri') || pill.getAttribute?.('data-file-uri') || pill.getAttribute?.('data-file-path') || pill.getAttribute?.('href') || '').trim();
        const titleAttr = String(pill.getAttribute?.('title') || '').trim();
        const rawRef = isValidLocalFileRef(uriAttr) ? uriAttr : (isValidLocalFileRef(titleAttr) ? titleAttr : '');
        if (rawRef) {
          const cleanPath = isValidLocalFileRef(titleAttr) && !/^file:\/\//i.test(titleAttr) ? titleAttr : decodeLocalDisplayPath(rawRef);
          const rawUri = /^file:\/\//i.test(rawRef) ? rawRef : '';
          return { filePath: cleanPath, rawUri, sourceEl: pill, fromCard: false, nativeSidePanePill: true };
        }
      }
      const anchor = el.closest?.('a[href]');
      if (anchor && !anchor.hasAttribute('download')) {
        const href = String(anchor.getAttribute('href') || '').trim();
        if (isValidLocalFileRef(href)) {
          return { filePath: decodeLocalDisplayPath(href), rawUri: /^file:\/\//i.test(href) ? href : '', sourceEl: anchor, fromCard: false };
        }
      }
      const meta = win.__agPrismOmni?.extractTargetMeta?.(el);
      if (meta && meta.kind === 'file' && meta.filePath) {
        return { filePath: meta.filePath, rawUri: meta.rawUri || '', sourceEl: meta.element || el, fromCard: false };
      }
      const codeEl = el.closest?.('code');
      if (codeEl && el.closest?.('[data-testid="planner-response-text"], [data-testid="user-message-text"], [data-markdown-root], .prose')) {
        const txt = String(codeEl.textContent || '').trim();
        const m = txt.match(ABS_PATH_RE) || txt.match(STANDALONE_DIR_RE);
        if (m && isValidLocalFileRef(m[1])) return { filePath: decodeLocalDisplayPath(m[1]), rawUri: /^file:\/\//i.test(m[1]) ? m[1] : '', sourceEl: codeEl, fromCard: false };
      }
      return null;
    }

    function isConversationActivelyGenerating() {
      const rootEl = doc.documentElement;
      if (rootEl?.getAttribute?.('data-ag-hp-streaming') === '1') return true;
      const stopBtn = doc.querySelector(
        '[data-testid="agent-input-box"] button[aria-label*="Stop" i], ' +
        '[data-testid="agent-input-box"] button[aria-label*="Cancel" i], ' +
        '[data-testid="agent-input-box"] button[data-testid*="stop" i], ' +
        'button[aria-label*="停止生成" i]'
      );
      if (stopBtn && stopBtn.offsetParent !== null) return true;
      return false;
    }

    function extractDomFinalReplyAnchor(tb) {
      let cur = tb;
      for (let i = 0; i < 6 && cur && cur.parentElement; i++) {
        const parent = cur.parentElement;
        const toolbars = parent.querySelectorAll('[data-testid="cascade-system-message-toolbar"]');
        if (toolbars.length > 1) break;
        const replies = parent.querySelectorAll('[data-testid="planner-response-text"], [data-markdown-root], .prose, .markdown-body');
        if (replies.length > 0) {
          let txt = '';
          replies.forEach((r) => {
            if (!r.closest?.('.ag-fd-list, [data-testid="user-message-text"], button')) {
              txt += ' ' + (r.textContent || '');
            }
          });
          const norm = normalizeAnchor(txt);
          if (norm) return norm;
        }
        cur = parent;
      }
      return '';
    }

    function resolveVerticalMountSlot(tb) {
      const cached = slotCache.get(tb);
      if (cached && cached.container && cached.container.isConnected && cached.beforeNode && cached.beforeNode.isConnected) {
        return cached;
      }
      let cur = tb;
      let prev = null;
      for (let i = 0; i < 5 && cur && cur.parentElement; i++) {
        const parent = cur.parentElement;
        const cs = win.getComputedStyle?.(parent);
        const disp = String(cs?.display || '');
        const dir = String(cs?.flexDirection || '');
        const isRow = disp.includes('inline') || (disp.includes('flex') && !dir.startsWith('column'));
        if (!isRow) {
          const slot = { container: parent, beforeNode: cur };
          slotCache.set(tb, slot);
          return slot;
        }
        prev = cur;
        cur = parent;
      }
      const fallback = prev && cur?.parentElement ? { container: cur.parentElement, beforeNode: cur } : { container: tb.parentElement, beforeNode: tb };
      if (fallback.container) slotCache.set(tb, fallback);
      return fallback;
    }

    function buildCardListEl(turn, files, turnKey, sig) {
      const listEl = doc.createElement('div');
      listEl.className = 'ag-fd-list';
      listEl.setAttribute('data-ag-prism-fd', '1');
      listEl.setAttribute('data-ag-fd-sig', sig);

      const expanded = expandedKeys.has(turnKey);
      const visible = expanded ? files : files.slice(0, MAX_VISIBLE_DEFAULT);
      for (const file of visible) {
        const isSideDefault = resolveDefaultOpenMode(file.path) === 'side_pane';
        const fileUri = `file:///${file.path.replace(/\\/g, '/')}`;
        const card = doc.createElement('div');
        card.className = 'ag-fd-card';
        card.setAttribute('data-ag-fd-path', file.path);
        card.title = `${file.path}\n左键单击: ${isSideDefault ? '侧栏打开' : getRevealLabel()}`;

        const left = doc.createElement('div');
        left.className = 'ag-fd-left';
        const iconBox = doc.createElement('div');
        iconBox.className = `ag-fd-icon ag-fd-icon-${file.kind || 'file'}`;
        iconBox.appendChild(makeSvgIcon(doc, iconPathsForKind(file.kind), '0 0 24 24', 16));

        const meta = doc.createElement('div');
        meta.className = 'ag-fd-meta';
        const nameEl = doc.createElement('div');
        nameEl.className = 'ag-fd-name';
        nameEl.textContent = file.name;
        const subEl = doc.createElement('div');
        subEl.className = 'ag-fd-sub';
        const sz = formatSize(file.sizeBytes);
        subEl.textContent = sz ? `${file.typeLabel} · ${sz}` : file.typeLabel;
        meta.appendChild(nameEl);
        meta.appendChild(subEl);
        left.appendChild(iconBox);
        left.appendChild(meta);

        const split = doc.createElement('div');
        split.className = 'ag-fd-split';
        const openBtn = doc.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'ag-fd-btn';
        openBtn.textContent = isSideDefault ? '侧栏打开' : '定位文件';
        openBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          triggerPrimaryAction({ filePath: file.path, rawUri: fileUri, sourceEl: null });
        });
        const moreBtn = doc.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'ag-fd-btn ag-fd-btn-more';
        moreBtn.appendChild(makeSvgIcon(doc, ['M6 9l6 6 6-6'], '0 0 24 24', 13));
        moreBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const r = moreBtn.getBoundingClientRect();
          openContextMenu(r.right - 190, r.bottom + 4, {
            filePath: file.path,
            rawUri: fileUri,
            sourceEl: null,
            fromCard: true,
          });
        });
        split.appendChild(openBtn);
        split.appendChild(moreBtn);

        card.addEventListener('click', (ev) => {
          if (ev.target && ev.target.closest?.('.ag-fd-split')) return;
          ev.preventDefault();
          ev.stopPropagation();
          triggerPrimaryAction({ filePath: file.path, rawUri: fileUri, sourceEl: null });
        });
        card.appendChild(left);
        card.appendChild(split);
        listEl.appendChild(card);
      }

      if (files.length > MAX_VISIBLE_DEFAULT) {
        const toggleBtn = doc.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'ag-fd-toggle';
        toggleBtn.textContent = expanded ? '收起多余文件' : `展开全部 ${files.length} 个文件`;
        toggleBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (expanded) expandedKeys.delete(turnKey);
          else expandedKeys.add(turnKey);
          renderAllToolbars();
        });
        listEl.appendChild(toggleBtn);
      }
      return listEl;
    }

    function clearToolbarCard(tb) {
      const existing = mountedCardByTb.get(tb);
      if (existing) {
        try { existing.remove(); } catch {}
        mountedCardByTb.delete(tb);
      }
    }

    function matchTurnForAnchor(anchor, deliverableTurns, usedSet) {
      if (!anchor) return null;
      let best = null;
      let bestScore = 0;
      for (const turn of deliverableTurns) {
        if (usedSet.has(turn.turnIndex)) continue;
        let score = 0;
        if (turn.anchorHead && anchor.includes(turn.anchorHead)) score += 2;
        if (turn.anchorTail && anchor.includes(turn.anchorTail)) score += 2;
        if (score > bestScore) { bestScore = score; best = turn; }
      }
      return best;
    }

    function isHostScrollBusy() {
      const bus = win.__agDomBus || win.__agPrismDomBus;
      return Boolean(bus && typeof bus.getDebugState === 'function' && bus.getDebugState()?.scrollBusy);
    }

    function renderAllToolbars() {
      if (destroyed || !enabled) return;
      if (isHostScrollBusy()) {
        scheduleRender(false, 220);
        return;
      }
      if (hasLegacyAsarCardOwner()) {
        suppressMutUntil = Date.now() + 80;
        doc.querySelectorAll('.ag-fd-list[data-ag-prism-fd="1"]').forEach((n) => { try { n.remove(); } catch {} });
        return;
      }
      ensureStyle();
      const toolbars = Array.from(doc.querySelectorAll('[data-testid="cascade-system-message-toolbar"]'));
      if (!toolbars.length) return;
      const generating = isConversationActivelyGenerating();
      const deliverableTurns = cachedTurns.filter((t) => t.hasFinalReply && Array.isArray(t.files) && t.files.length > 0);
      if (!deliverableTurns.length) {
        for (let i = 0; i < toolbars.length; i++) clearToolbarCard(toolbars[i]);
        return;
      }

      // Phase 1 (READ ONLY): match turns and resolve missing slots before any DOM write to prevent layout thrashing.
      const usedSet = new Set();
      const toClear = [];
      const toMount = [];
      for (let i = 0; i < toolbars.length; i++) {
        const tb = toolbars[i];
        const isLast = i === toolbars.length - 1;
        if (generating && isLast) {
          if (mountedCardByTb.has(tb)) toClear.push(tb);
          continue;
        }
        let anchor = !isLast ? anchorCache.get(tb) : undefined;
        if (!anchor) {
          anchor = extractDomFinalReplyAnchor(tb);
          if (anchor && !isLast) anchorCache.set(tb, anchor);
        }
        if (!anchor) {
          if (mountedCardByTb.has(tb)) toClear.push(tb);
          continue;
        }
        const matched = matchTurnForAnchor(anchor, deliverableTurns, usedSet);
        if (!matched) {
          if (mountedCardByTb.has(tb)) toClear.push(tb);
          continue;
        }
        usedSet.add(matched.turnIndex);
        const turnKey = `${lastCid}:${matched.turnIndex}`;
        const sig = `${turnKey}:${matched.files.map((f) => `${f.path}:${f.sizeBytes}`).join('|')}:${expandedKeys.has(turnKey) ? '1' : '0'}`;
        const prev = mountedCardByTb.get(tb);
        if (prev && prev.isConnected && prev.getAttribute('data-ag-fd-sig') === sig) continue;
        const slot = resolveVerticalMountSlot(tb);
        if (!slot || !slot.container) continue;
        const existingInSlot = slot.container.querySelector('.ag-fd-list[data-ag-prism-fd="1"]');
        if (existingInSlot && existingInSlot.getAttribute('data-ag-fd-sig') === sig) {
          mountedCardByTb.set(tb, existingInSlot);
          continue;
        }
        toMount.push({ tb, slot, existingInSlot, matched, turnKey, sig });
      }

      if (!toClear.length && !toMount.length) return;

      // Phase 2 (WRITE ONLY): apply removals & insertions in a single batch with zero getComputedStyle calls.
      suppressMutUntil = Date.now() + 80;
      for (let i = 0; i < toClear.length; i++) clearToolbarCard(toClear[i]);
      for (let i = 0; i < toMount.length; i++) {
        const { tb, slot, existingInSlot, matched, turnKey, sig } = toMount[i];
        clearToolbarCard(tb);
        if (existingInSlot && existingInSlot.isConnected) { try { existingInSlot.remove(); } catch {} }
        slot.container.querySelectorAll('.ag-fd-list:not([data-ag-prism-fd])').forEach((n) => { try { n.remove(); } catch {} });
        const listEl = buildCardListEl(matched, matched.files, turnKey, sig);
        slot.container.insertBefore(listEl, slot.beforeNode);
        mountedCardByTb.set(tb, listEl);
      }
    }

    async function refreshOutputFiles(forceRpc = false) {
      if (destroyed || !enabled || fetchInFlight) return;
      const cid = discoverConversationId();
      if (!cid) return;
      const generating = isConversationActivelyGenerating();
      const cidChanged = cid !== lastCid;
      if (cidChanged) {
        lastCid = cid;
        lastRevision = '';
        hasFetchedCid = false;
        cachedTurns = [];
      }
      const needRpc = forceRpc || cidChanged || !hasFetchedCid || generating || wasGenerating;
      wasGenerating = generating;
      if (!needRpc) {
        renderAllToolbars();
        return;
      }
      fetchInFlight = true;
      try {
        const res = await callRpc('turnOutputFiles', { conversationId: cid, workspaceRoot: discoverWorkspaceRoot() });
        if (res && res.ok && Array.isArray(res.turns)) {
          lastRevision = res.revision || '';
          hasFetchedCid = true;
          cachedTurns = res.turns;
          renderAllToolbars();
        }
      } finally {
        fetchInFlight = false;
      }
    }

    function scheduleRender(needsRpc = false, delayMs = 280) {
      if (destroyed || !enabled) return;
      if (needsRpc) pendingNeedsRpc = true;
      if (refreshScheduled) return;
      refreshScheduled = true;
      renderTimer = setTimeout(() => {
        renderTimer = null;
        refreshScheduled = false;
        const doRpc = pendingNeedsRpc;
        pendingNeedsRpc = false;
        if (isHostScrollBusy()) {
          scheduleRender(doRpc, 220);
          return;
        }
        void refreshOutputFiles(doRpc);
      }, delayMs);
    }

    function onWinClickCapture(ev) {
      if (destroyed || !enabled) return;
      if (activeMenu && !ev.target?.closest?.('.ag-fd-menu')) closeMenu();
      if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      if (ev.target?.closest?.('[data-ag-fd-bypass="1"]')) return;
      let sel = '';
      try { sel = String(win.getSelection?.()?.toString?.() || '').trim(); } catch {}
      if (sel) return;
      const target = extractLocalTarget(ev.target);
      if (!target || target.fromCard) return;
      if (target.nativeSidePanePill && resolveDefaultOpenMode(target.filePath) === 'side_pane') return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      ev.stopPropagation();
      triggerPrimaryAction(target);
    }

    function onWinContextMenuCapture(ev) {
      if (destroyed || !enabled) return;
      const target = extractLocalTarget(ev.target);
      if (!target) { closeMenu(); return; }
      ev.preventDefault();
      ev.stopImmediatePropagation();
      ev.stopPropagation();
      openContextMenu(ev.clientX || 0, ev.clientY || 0, target);
    }

    function onKeyDown(ev) {
      if (ev.key === 'Escape' && activeMenu) closeMenu();
    }

    function start() {
      ensureStyle();
      win.addEventListener('click', onWinClickCapture, true);
      win.addEventListener('contextmenu', onWinContextMenuCapture, true);
      doc.addEventListener('keydown', onKeyDown, true);
      const isOwnNode = (n) => Boolean(n && n.nodeType === 1 && (n.classList?.contains('ag-fd-list') || n.classList?.contains('ag-fd-menu') || n.classList?.contains('ag-fd-toast') || n.closest?.('.ag-fd-list, .ag-fd-menu')));
      const onDomMutations = (mutations) => {
        if (Date.now() < suppressMutUntil || destroyed || !enabled) return;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          if (m.type !== 'childList' || isOwnNode(m.target)) continue;
          let hasForeignEl = false;
          const added = m.addedNodes || [];
          for (let j = 0; j < added.length; j++) {
            if (added[j] && added[j].nodeType === 1 && !isOwnNode(added[j])) { hasForeignEl = true; break; }
          }
          if (!hasForeignEl) {
            const removed = m.removedNodes || [];
            for (let j = 0; j < removed.length; j++) {
              if (removed[j] && removed[j].nodeType === 1 && !isOwnNode(removed[j])) { hasForeignEl = true; break; }
            }
          }
          if (!hasForeignEl) continue;
          scheduleRender(false, 320);
          break;
        }
      };
      const domBus = win.__agDomBus || win.__agPrismDomBus;
      if (domBus && typeof domBus.subscribe === 'function') {
        busUnsub = domBus.subscribe('file-delivery-dom', onDomMutations, {
          doc,
          win,
          priority: 'low',
          throttleMs: 280,
          observeOptions: { childList: true, subtree: true },
        });
      } else if (typeof MutationObserver === 'function' && doc.body) {
        mutObserver = new MutationObserver(onDomMutations);
        mutObserver.observe(doc.body, { childList: true, subtree: true });
      }
      pollTimer = setInterval(() => {
        if (doc.hidden || destroyed || !enabled || isHostScrollBusy()) return;
        const cid = discoverConversationId();
        const generating = isConversationActivelyGenerating();
        if (cid && (cid !== lastCid || !hasFetchedCid || generating || wasGenerating)) {
          void refreshOutputFiles(false);
        }
      }, 4000);
      void refreshOutputFiles(true);
    }

    function sync(nextCfg) {
      enabled = !nextCfg || (nextCfg.omniModule !== 'off' && nextCfg.omniModule !== false);
      if (!enabled) destroy();
      else scheduleRender(false);
    }

    function destroy() {
      destroyed = true;
      closeMenu();
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      if (renderTimer) { clearTimeout(renderTimer); renderTimer = null; refreshScheduled = false; }
      if (busUnsub) { try { busUnsub(); } catch {} busUnsub = null; }
      if (mutObserver) { try { mutObserver.disconnect(); } catch {} mutObserver = null; }
      win.removeEventListener('click', onWinClickCapture, true);
      win.removeEventListener('contextmenu', onWinContextMenuCapture, true);
      doc.removeEventListener('keydown', onKeyDown, true);
      doc.querySelectorAll('.ag-fd-list[data-ag-prism-fd="1"], #' + STYLE_ID).forEach((n) => { try { n.remove(); } catch {} });
    }

    start();
    return {
      version: VERSION,
      sync,
      destroy,
      getStatus: () => ({ status: destroyed ? 'destroyed' : 'mounted', lastCid, lastRevision, turnCount: cachedTurns.length }),
      _refresh: refreshOutputFiles,
    };
  }

  return { VERSION, CSS_TEXT, isTextLikeFile, resolveDefaultOpenMode, mountFileDeliveryClient };
});
