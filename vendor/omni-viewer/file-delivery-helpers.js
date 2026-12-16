// Obsidian Prism — Ch27 File Delivery Shared Helpers & CSS
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  const W = root || (typeof window !== 'undefined' ? window : globalThis);
  if (W) {
    W.__agPrismFileDeliveryHelpers = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const GUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const POSIX_ABS_SEG = '(?:Users|home|tmp|var|private|Volumes|Applications|opt|Library)';
  const ABS_PATH_RE = new RegExp(
    `([A-Za-z]:[\\\\/](?:[^\\\\/\\s<>"'\`|?*:\\r\\n]+[\\\\/])*[^\\\\/\\s<>"'\`|?*:\\r\\n]+\\.[A-Za-z0-9]{1,10}|\\/${POSIX_ABS_SEG}\\/(?:[^/\\s<>"'\`|?*:\\r\\n]+\\/)*[^/\\s<>"'\`|?*:\\r\\n]+\\.[A-Za-z0-9]{1,10}|file:\\/\\/\\/[^\\s)<>"']+)`,
    'i'
  );
  const STANDALONE_DIR_RE = new RegExp(
    `^([A-Za-z]:[\\\\/](?:[^\\\\/\\s<>"'\`|?*:\\r\\n]+[\\\\/]?)+|\\/${POSIX_ABS_SEG}\\/(?:[^/\\s<>"'\`|?*:\\r\\n]+\\/?)+)$`
  );
  const POSIX_ABS_PATH_RE = new RegExp(`^\\/${POSIX_ABS_SEG}\\/[^\\s]+`);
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
    if (POSIX_ABS_PATH_RE.test(s)) return true;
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

  function toLocalFileUri(filePath) {
    const clean = String(filePath || '').trim().replace(/\\/g, '/');
    if (!clean) return '';
    return clean.startsWith('/') ? `file://${clean}` : `file:///${clean}`;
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

  return {
    GUID_RE,
    ABS_PATH_RE,
    STANDALONE_DIR_RE,
    PILL_SELECTOR,
    CSS_TEXT,
    isValidLocalFileRef,
    decodeLocalDisplayPath,
    toLocalFileUri,
    isTextLikeFile,
    resolveDefaultOpenMode,
    makeSvgIcon,
    iconPathsForKind,
    normalizeAnchor,
    formatSize,
    isMacPlatform,
  };
});
