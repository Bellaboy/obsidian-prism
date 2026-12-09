// Obsidian Prism — Fast Zero-Lag Model Selector Popup (direct React Fiber bridge, GPU-composited fade-in & fade-out)
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  const W = root || (typeof window !== 'undefined' ? window : globalThis);
  if (W) {
    W.__agPrismFastModelPickerFactory = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const VERSION = '1.0.0';
  const STYLE_ID = 'ag-prism-fmp-css';
  const TRIGGER_SEL = '[data-testid="model-selector-trigger"]';
  const CLOSE_MS = 155;
  const TRAIL_SUP_MS = 340;
  const EFFORT_ORDER = { low: 1, medium: 2, med: 2, high: 3, xhigh: 4, 'extra high': 4, max: 5 };
  const EFFORT_SHORT = { low: 'Low', medium: 'Med', med: 'Med', high: 'High', xhigh: 'XHigh', 'extra high': 'XHigh', max: 'Max' };

  const CSS_TEXT = [
    '.ag-fmp-popup{position:fixed;z-index:999990;min-width:292px;max-width:min(380px,calc(100vw - 16px));padding:6px;border-radius:13px;border:1px solid var(--border,rgba(128,128,128,0.24));background:var(--popover,var(--card,#ffffff));color:var(--foreground,#18181b);box-shadow:0 16px 40px -10px rgba(0,0,0,0.24),0 2px 8px rgba(0,0,0,0.08);box-sizing:border-box;font-family:inherit;user-select:none;contain:layout style paint;will-change:opacity,transform;opacity:0;transform:translate3d(0,6px,0) scale(0.955);pointer-events:none;transform-origin:var(--fmp-origin,24% 100%);transition:opacity 130ms cubic-bezier(0.16,1,0.3,1),transform 130ms cubic-bezier(0.16,1,0.3,1);}',
    'html[data-ag-cs-theme="dark"] .ag-fmp-popup,html.dark .ag-fmp-popup,[data-theme="dark"] .ag-fmp-popup{background:var(--ag-cs-menu-bg,var(--popover,#141720));border-color:var(--ag-cs-menu-bd,rgba(255,255,255,0.12));box-shadow:inset 0 1px 0 rgba(255,255,255,0.08),0 20px 46px -12px rgba(0,0,0,0.68);}',
    '.ag-fmp-popup.is-open{opacity:1;transform:translate3d(0,0,0) scale(1);pointer-events:auto;}',
    '.ag-fmp-popup.is-closing{opacity:0;transform:translate3d(0,5px,0) scale(0.955);pointer-events:none;transition:opacity 150ms cubic-bezier(0.4,0,0.2,1),transform 150ms cubic-bezier(0.4,0,0.2,1);}',
    '.ag-fmp-hdr{display:flex;align-items:center;justify-content:space-between;padding:4px 8px 6px;font-size:11.5px;font-weight:600;color:var(--muted-foreground,rgba(128,128,128,0.85));letter-spacing:0.01em;}',
    '.ag-fmp-list{display:flex;flex-direction:column;gap:2px;max-height:min(420px,calc(100vh - 120px));overflow-y:auto;overscroll-behavior:contain;}',
    '.ag-fmp-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:34px;padding:5px 8px;border-radius:8px;cursor:pointer;transition:background-color 90ms ease;box-sizing:border-box;}',
    '.ag-fmp-row:hover,.ag-fmp-row.is-kbd{background:var(--secondary,rgba(128,128,128,0.12));}',
    '.ag-fmp-row.is-selected{background:color-mix(in srgb,var(--primary,#3b82f6) 11%,transparent);}',
    '.ag-fmp-row.is-disabled{opacity:0.45;cursor:not-allowed;}',
    '.ag-fmp-left{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;}',
    '.ag-fmp-check{width:14px;height:14px;flex:0 0 14px;display:inline-flex;align-items:center;justify-content:center;color:var(--primary,#3b82f6);font-size:12px;font-weight:700;}',
    '.ag-fmp-name{font-size:13px;font-weight:500;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:inherit;}',
    '.ag-fmp-row.is-selected .ag-fmp-name{font-weight:600;}',
    '.ag-fmp-badge{flex:0 0 auto;font-size:10px;line-height:15px;padding:0 5px;border-radius:999px;font-weight:600;background:color-mix(in srgb,var(--primary,#3b82f6) 15%,transparent);color:var(--primary,#3b82f6);}',
    '.ag-fmp-quota{flex:0 0 auto;font-size:10.5px;line-height:1;opacity:0.62;font-variant-numeric:tabular-nums;}',
    '.ag-fmp-quota.is-warn{color:#d97706;opacity:0.95;}',
    '.ag-fmp-quota.is-crit{color:#dc2626;opacity:0.95;}',
    '.ag-fmp-pills{display:inline-flex;align-items:center;gap:2px;flex:0 0 auto;padding:2px;border-radius:7px;background:rgba(128,128,128,0.1);}',
    '.ag-fmp-pill{border:none;background:transparent;color:var(--muted-foreground,inherit);font-size:11px;font-weight:500;line-height:1;padding:4px 6px;border-radius:5px;cursor:pointer;transition:background-color 80ms ease,color 80ms ease;}',
    '.ag-fmp-pill:hover{background:rgba(128,128,128,0.16);color:var(--foreground,inherit);}',
    '.ag-fmp-pill.is-active{background:var(--primary,#3b82f6);color:var(--primary-foreground,#ffffff);font-weight:600;}',
    '.ag-fmp-pill:disabled{opacity:0.4;cursor:not-allowed;}',
    '.ag-fmp-sep{height:1px;margin:5px 4px;background:var(--border,rgba(128,128,128,0.18));}',
    '.ag-fmp-footer{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:2px 2px 0;}',
    '.ag-fmp-foot-btn{border:none;background:transparent;color:var(--muted-foreground,inherit);font-size:12px;line-height:1.2;padding:5px 8px;border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;flex:1 1 auto;justify-content:flex-start;transition:background-color 80ms ease,color 80ms ease;}',
    '.ag-fmp-foot-btn:hover{background:var(--secondary,rgba(128,128,128,0.12));color:var(--foreground,inherit);}',
    '.ag-fmp-foot-hint{font-size:10.5px;opacity:0.55;padding:0 6px;white-space:nowrap;}',
  ].join('\n');

  function getReactFiber(el) {
    if (!el || typeof el !== 'object') return null;
    try {
      const keys = Object.keys(el);
      for (let i = 0; i < keys.length; i++) {
        if (keys[i].startsWith('__reactFiber$')) return el[keys[i]];
      }
    } catch {}
    return null;
  }

  function readModelSelectorContext(trig) {
    const start = getReactFiber(trig);
    if (!start) return null;
    let popProps = null;
    let selCtx = null;
    let globalCtx = null;
    let conversationId = undefined;
    let hasConv = false;

    for (let cur = start, step = 0; cur && step < 260; cur = cur.return, step++) {
      const p = cur.memoizedProps;
      if (!p || typeof p !== 'object') continue;
      if (!selCtx && p.value && typeof p.value === 'object' && p.value.effortIndex instanceof Map && Array.isArray(p.value.modelOptions)) {
        selCtx = p.value;
      }
      if (!popProps && typeof p.setSelectedModel === 'function' && Array.isArray(p.modelOptions)) {
        popProps = p;
      }
      if (!hasConv && 'conversationId' in p && 'placement' in p) {
        hasConv = true;
        conversationId = p.conversationId;
      }
      if (!globalCtx && p.value && typeof p.value === 'object' && typeof p.value.setModelConfigByLabelForConversation === 'function') {
        globalCtx = p.value;
      }
      if (selCtx && popProps && hasConv && globalCtx) break;
    }

    if (!popProps && !selCtx && !globalCtx) return null;
    const modelOptions = (popProps && popProps.modelOptions) || (selCtx && selCtx.modelOptions) || (globalCtx && globalCtx.visibleModelConfigs) || [];
    const selectedModel = (popProps && popProps.selectedModel) || (selCtx && selCtx.selectedModel) || null;
    return {
      modelOptions: Array.isArray(modelOptions) ? modelOptions : [],
      selectedModel,
      locked: Boolean((selCtx && selCtx.locked) || (popProps && popProps.locked)),
      conversationId,
      setSelectedModel: (popProps && typeof popProps.setSelectedModel === 'function' && popProps.setSelectedModel) || (selCtx && typeof selCtx.setSelectedModel === 'function' && selCtx.setSelectedModel) || null,
      setModelConfigByLabelForConversation: (globalCtx && typeof globalCtx.setModelConfigByLabelForConversation === 'function' && globalCtx.setModelConfigByLabelForConversation) || null,
      setCurrentModelConfigByLabel: (globalCtx && typeof globalCtx.setCurrentModelConfigByLabel === 'function' && globalCtx.setCurrentModelConfigByLabel) || null,
      setIsOpen: (popProps && typeof popProps.setIsOpen === 'function' && popProps.setIsOpen) || (selCtx && typeof selCtx.setIsOpen === 'function' && selCtx.setIsOpen) || null,
      orchestratorPick: (popProps && popProps.orchestratorPick) || (selCtx && selCtx.orchestratorPick) || null,
    };
  }

  function parseVariantFromLabel(rawLabel) {
    const label = String(rawLabel || '').trim();
    const m = /^(.+?)\s*\(([^()]+)\)\s*$/.exec(label);
    if (!m) return { baseName: label, variant: '', variantKey: '', isEffort: false };
    const baseName = m[1].trim();
    const variant = m[2].trim();
    const low = variant.toLowerCase();
    const isEffort = Object.prototype.hasOwnProperty.call(EFFORT_ORDER, low);
    return { baseName, variant, variantKey: low, isEffort };
  }

  function isOptionMatch(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    if (a.value !== undefined && b.value !== undefined && a.value === b.value) return true;
    if (a.label && b.label && String(a.label).trim() === String(b.label).trim()) return true;
    return false;
  }

  function groupModelOptions(modelOptions, selectedModel) {
    const groups = [];
    const byBase = new Map();

    for (let i = 0; i < (modelOptions || []).length; i++) {
      const opt = modelOptions[i];
      if (!opt || !opt.label) continue;
      const parsed = parseVariantFromLabel(opt.label);
      const key = parsed.baseName.toLowerCase();
      let grp = byBase.get(key);
      if (!grp) {
        grp = {
          baseName: parsed.baseName,
          isOrchestrator: /^orchestrator\b/i.test(parsed.baseName),
          tagTitle: opt.tagTitle || '',
          remainingFraction: typeof opt.quotaInfo?.remainingFraction === 'number' ? opt.quotaInfo.remainingFraction : null,
          variants: [],
          selectedVariant: null,
          allDisabled: true,
        };
        byBase.set(key, grp);
        groups.push(grp);
      }
      if (!grp.tagTitle && opt.tagTitle) grp.tagTitle = opt.tagTitle;
      if (grp.remainingFraction === null && typeof opt.quotaInfo?.remainingFraction === 'number') {
        grp.remainingFraction = opt.quotaInfo.remainingFraction;
      }
      if (!opt.disabled) grp.allDisabled = false;
      const shortLabel = parsed.isEffort ? (EFFORT_SHORT[parsed.variantKey] || parsed.variant) : parsed.variant;
      const entry = {
        option: opt,
        variant: parsed.variant,
        variantKey: parsed.variantKey,
        shortLabel,
        isEffort: parsed.isEffort,
        effortOrder: parsed.isEffort ? EFFORT_ORDER[parsed.variantKey] : 99 + i,
        selected: isOptionMatch(opt, selectedModel),
        disabled: Boolean(opt.disabled),
      };
      if (entry.selected) grp.selectedVariant = entry;
      grp.variants.push(entry);
    }

    for (const grp of groups) {
      if (grp.variants.length > 1 && grp.variants.every((v) => v.isEffort)) {
        grp.variants.sort((a, b) => a.effortOrder - b.effortOrder);
      }
      grp.defaultVariant =
        grp.selectedVariant ||
        grp.variants.find((v) => !v.disabled && v.variantKey === 'high') ||
        grp.variants.find((v) => !v.disabled && (v.variantKey === 'medium' || v.variantKey === 'med')) ||
        grp.variants.find((v) => !v.disabled) ||
        grp.variants[0] ||
        null;
    }
    return groups;
  }

  function commitSelection(ctx, option) {
    if (!ctx || !option || option.disabled) return false;
    try {
      if (typeof ctx.setModelConfigByLabelForConversation === 'function' && option.label) {
        ctx.setModelConfigByLabelForConversation(option.label, ctx.conversationId, true);
        return true;
      }
    } catch {}
    try {
      if (typeof ctx.setSelectedModel === 'function') {
        ctx.setSelectedModel(option);
        return true;
      }
    } catch {}
    try {
      if (typeof ctx.setCurrentModelConfigByLabel === 'function' && option.label) {
        ctx.setCurrentModelConfigByLabel(option.label);
        return true;
      }
    } catch {}
    return false;
  }

  function mountFastModelPicker(opts = {}) {
    const doc = opts.doc || opts.document || (typeof document !== 'undefined' ? document : null);
    const win = opts.root || opts.window || (typeof window !== 'undefined' ? window : null);
    if (!doc || !win) return null;

    let destroyed = false;
    let enabled = true;
    let popupEl = null;
    let activeTrigger = null;
    let activeCtx = null;
    let activeGroups = [];
    let kbdIdx = -1;
    let closeTimer = 0;
    let openRaf = 0;
    let trailUntil = 0;
    let trailTrigger = null;

    function isZh() {
      const lang = String(doc.documentElement?.getAttribute?.('data-ag-cs-lang') || win.navigator?.language || '').toLowerCase();
      return !lang || lang.startsWith('zh');
    }

    function ensureStyle() {
      if (!doc.head && !doc.documentElement) return;
      if (doc.getElementById(STYLE_ID)) return;
      const st = doc.createElement('style');
      st.id = STYLE_ID;
      st.textContent = CSS_TEXT;
      (doc.head || doc.documentElement).appendChild(st);
    }

    function clearTimers() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = 0; }
      if (openRaf && typeof win.cancelAnimationFrame === 'function') { win.cancelAnimationFrame(openRaf); openRaf = 0; }
    }

    function removePopupNow() {
      clearTimers();
      if (popupEl) {
        try { popupEl.remove(); } catch {}
        popupEl = null;
      }
      activeTrigger = null;
      activeCtx = null;
      activeGroups = [];
      kbdIdx = -1;
    }

    function closePopup(immediate) {
      if (!popupEl) return;
      clearTimers();
      if (immediate || destroyed) {
        removePopupNow();
        return;
      }
      const el = popupEl;
      if (el.classList.contains('is-closing')) return;
      el.classList.remove('is-open');
      el.classList.add('is-closing');
      const finish = () => {
        if (popupEl === el) removePopupNow();
        else { try { el.remove(); } catch {} }
      };
      const onEnd = (ev) => {
        if (ev && ev.target !== el) return;
        el.removeEventListener('transitionend', onEnd);
        finish();
      };
      el.addEventListener('transitionend', onEnd);
      closeTimer = setTimeout(() => {
        el.removeEventListener('transitionend', onEnd);
        finish();
      }, CLOSE_MS + 45);
    }

    function updateKbdHighlight() {
      if (!popupEl) return;
      const rows = popupEl.querySelectorAll('.ag-fmp-row');
      rows.forEach((r, idx) => {
        if (idx === kbdIdx) r.classList.add('is-kbd');
        else r.classList.remove('is-kbd');
      });
    }

    function selectAndClose(option) {
      const ctx = activeCtx;
      if (!ctx || !option || option.disabled) return;
      commitSelection(ctx, option);
      try { win.__agPrismPeriodicPicker?.onHostTriggerChanged?.(); } catch {}
      closePopup(false);
    }

    function positionPopup(el, trig) {
      const tr = trig.getBoundingClientRect();
      const vw = win.innerWidth || 1280;
      const vh = win.innerHeight || 720;
      const pw = el.offsetWidth || 310;
      const ph = el.offsetHeight || 260;

      let left = tr.left;
      if (left + pw > vw - 8) left = vw - pw - 8;
      if (left < 8) left = 8;

      const spaceAbove = tr.top - 8;
      const spaceBelow = vh - tr.bottom - 8;
      let top;
      let originY = '100%';
      if (spaceAbove >= ph || spaceAbove >= spaceBelow) {
        top = Math.max(8, tr.top - ph - 6);
        originY = '100%';
      } else {
        top = Math.min(vh - ph - 8, tr.bottom + 6);
        originY = '0%';
      }
      const originX = Math.max(12, Math.min(pw - 12, Math.round(tr.left + tr.width / 2 - left)));
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
      el.style.setProperty('--fmp-origin', `${originX}px ${originY}`);
    }

    function openPopup(trig, ctx) {
      ensureStyle();
      removePopupNow();
      const groups = groupModelOptions(ctx.modelOptions, ctx.selectedModel);
      if (!groups.length) return false;

      const zh = isZh();
      const el = doc.createElement('div');
      el.className = 'ag-fmp-popup';
      el.setAttribute('data-ag-fmp', '1');
      el.setAttribute('role', 'menu');

      const hdr = doc.createElement('div');
      hdr.className = 'ag-fmp-hdr';
      const title = doc.createElement('span');
      title.textContent = zh ? '模型' : 'Models';
      hdr.appendChild(title);
      el.appendChild(hdr);

      const list = doc.createElement('div');
      list.className = 'ag-fmp-list';

      groups.forEach((grp, idx) => {
        const row = doc.createElement('div');
        const isSel = Boolean(grp.selectedVariant);
        row.className = 'ag-fmp-row' + (isSel ? ' is-selected' : '') + (grp.allDisabled ? ' is-disabled' : '');
        row.setAttribute('role', 'menuitem');
        row.setAttribute('data-fmp-idx', String(idx));
        if (isSel) kbdIdx = idx;

        const left = doc.createElement('div');
        left.className = 'ag-fmp-left';

        const chk = doc.createElement('span');
        chk.className = 'ag-fmp-check';
        chk.textContent = isSel ? '✓' : '';
        left.appendChild(chk);

        const name = doc.createElement('span');
        name.className = 'ag-fmp-name';
        name.textContent = grp.baseName;
        left.appendChild(name);

        if (grp.tagTitle) {
          const badge = doc.createElement('span');
          badge.className = 'ag-fmp-badge';
          badge.textContent = zh && /^new$/i.test(grp.tagTitle) ? '新' : grp.tagTitle;
          left.appendChild(badge);
        }

        if (typeof grp.remainingFraction === 'number' && Number.isFinite(grp.remainingFraction)) {
          const pct = Math.max(0, Math.min(100, Math.round(grp.remainingFraction * 100)));
          const q = doc.createElement('span');
          q.className = 'ag-fmp-quota' + (pct <= 15 ? ' is-crit' : pct <= 35 ? ' is-warn' : '');
          q.textContent = `${pct}%`;
          left.appendChild(q);
        }

        row.appendChild(left);

        if (grp.variants.length > 1 || (grp.variants.length === 1 && grp.variants[0].shortLabel)) {
          const pills = doc.createElement('div');
          pills.className = 'ag-fmp-pills';
          for (const v of grp.variants) {
            const pbtn = doc.createElement('button');
            pbtn.type = 'button';
            pbtn.className = 'ag-fmp-pill' + (v.selected ? ' is-active' : '');
            pbtn.textContent = v.shortLabel || v.variant;
            pbtn.disabled = v.disabled;
            pbtn.addEventListener('pointerdown', (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
            });
            pbtn.addEventListener('click', (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              if (!v.disabled) selectAndClose(v.option);
            });
            pills.appendChild(pbtn);
          }
          row.appendChild(pills);
        }

        row.addEventListener('pointerdown', (ev) => {
          if (ev.target && ev.target.closest?.('.ag-fmp-pill')) return;
          ev.preventDefault();
          ev.stopPropagation();
        });
        row.addEventListener('click', (ev) => {
          if (ev.target && ev.target.closest?.('.ag-fmp-pill')) return;
          ev.preventDefault();
          ev.stopPropagation();
          if (grp.defaultVariant && !grp.defaultVariant.disabled) {
            selectAndClose(grp.defaultVariant.option);
          }
        });

        list.appendChild(row);
      });

      el.appendChild(list);

      if (typeof ctx.setIsOpen === 'function') {
        const sep = doc.createElement('div');
        sep.className = 'ag-fmp-sep';
        el.appendChild(sep);

        const footer = doc.createElement('div');
        footer.className = 'ag-fmp-footer';

        const nativeBtn = doc.createElement('button');
        nativeBtn.type = 'button';
        nativeBtn.className = 'ag-fmp-foot-btn';
        nativeBtn.textContent = zh ? '查看用量 / 原版菜单' : 'Usage / Native menu';
        nativeBtn.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
        });
        nativeBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const openNative = ctx.setIsOpen;
          closePopup(true);
          try { openNative(true); } catch {}
        });
        footer.appendChild(nativeBtn);

        const hint = doc.createElement('span');
        hint.className = 'ag-fmp-foot-hint';
        hint.textContent = zh ? 'Alt+点击 原版' : 'Alt+Click native';
        footer.appendChild(hint);

        el.appendChild(footer);
      }

      doc.body.appendChild(el);
      popupEl = el;
      activeTrigger = trig;
      activeCtx = ctx;
      activeGroups = groups;

      positionPopup(el, trig);
      if (typeof win.requestAnimationFrame === 'function') {
        openRaf = win.requestAnimationFrame(() => {
          openRaf = 0;
          if (popupEl === el && !destroyed) el.classList.add('is-open');
        });
      } else {
        el.classList.add('is-open');
      }
      return true;
    }

    function isInside(container, target) {
      if (!container || !target) return false;
      const el = target.nodeType === 1 ? target : target.parentElement;
      return Boolean(el && (el === container || (typeof container.contains === 'function' && container.contains(el))));
    }

    function onWinPointerDownCapture(ev) {
      if (destroyed || !enabled || !ev) return;
      if (ev.button !== 0) {
        if (popupEl && !isInside(popupEl, ev.target)) closePopup(false);
        return;
      }
      if (popupEl && isInside(popupEl, ev.target)) return;

      const raw = ev.target && ev.target.nodeType === 1 ? ev.target : ev.target?.parentElement;
      const trig = raw && typeof raw.closest === 'function' ? raw.closest(TRIGGER_SEL) : null;

      if (!trig) {
        if (popupEl) closePopup(false);
        return;
      }

      if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) {
        if (popupEl) closePopup(true);
        return;
      }
      if (trig.disabled || trig.getAttribute?.('aria-disabled') === 'true') return;

      const ctx = readModelSelectorContext(trig);
      if (!ctx || !ctx.modelOptions.length || ctx.locked) return;

      ev.preventDefault();
      ev.stopImmediatePropagation();
      ev.stopPropagation();
      trailTrigger = trig;
      trailUntil = Date.now() + TRAIL_SUP_MS;

      const isCurrentlyOpenForSame = Boolean(popupEl && !popupEl.classList.contains('is-closing') && activeTrigger === trig);
      if (isCurrentlyOpenForSame) {
        closePopup(false);
      } else {
        openPopup(trig, ctx);
      }
    }

    function onWinTrailingCapture(ev) {
      if (destroyed || !enabled || !ev || !trailUntil) return;
      if (Date.now() > trailUntil) {
        trailUntil = 0;
        trailTrigger = null;
        return;
      }
      if (isInside(trailTrigger, ev.target)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        ev.stopPropagation();
        if (ev.type === 'click') {
          trailUntil = 0;
          trailTrigger = null;
        }
      }
    }

    function onWinKeyDownCapture(ev) {
      if (destroyed || !enabled || !popupEl || popupEl.classList.contains('is-closing')) return;
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        ev.stopPropagation();
        closePopup(false);
        return;
      }
      if (!activeGroups.length) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        ev.stopPropagation();
        const delta = ev.key === 'ArrowDown' ? 1 : -1;
        kbdIdx = kbdIdx < 0 ? (delta > 0 ? 0 : activeGroups.length - 1) : (kbdIdx + delta + activeGroups.length) % activeGroups.length;
        updateKbdHighlight();
      } else if (ev.key === 'Enter' && kbdIdx >= 0 && activeGroups[kbdIdx]) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        ev.stopPropagation();
        const grp = activeGroups[kbdIdx];
        if (grp.defaultVariant && !grp.defaultVariant.disabled) selectAndClose(grp.defaultVariant.option);
      }
    }

    function onWinResize() {
      if (popupEl) closePopup(true);
    }

    function start() {
      ensureStyle();
      win.addEventListener('pointerdown', onWinPointerDownCapture, true);
      win.addEventListener('mousedown', onWinTrailingCapture, true);
      win.addEventListener('pointerup', onWinTrailingCapture, true);
      win.addEventListener('mouseup', onWinTrailingCapture, true);
      win.addEventListener('click', onWinTrailingCapture, true);
      win.addEventListener('keydown', onWinKeyDownCapture, true);
      win.addEventListener('resize', onWinResize, false);
    }

    function sync(nextCfg) {
      enabled = !nextCfg || (nextCfg.fastModelPicker !== 'off' && nextCfg.fastModelPicker !== false);
      if (!enabled) closePopup(true);
    }

    function destroy() {
      destroyed = true;
      removePopupNow();
      win.removeEventListener('pointerdown', onWinPointerDownCapture, true);
      win.removeEventListener('mousedown', onWinTrailingCapture, true);
      win.removeEventListener('pointerup', onWinTrailingCapture, true);
      win.removeEventListener('mouseup', onWinTrailingCapture, true);
      win.removeEventListener('click', onWinTrailingCapture, true);
      win.removeEventListener('keydown', onWinKeyDownCapture, true);
      win.removeEventListener('resize', onWinResize, false);
      try { doc.getElementById(STYLE_ID)?.remove?.(); } catch {}
    }

    start();
    return {
      version: VERSION,
      sync,
      destroy,
      close: closePopup,
      isOpen: () => Boolean(popupEl && !popupEl.classList.contains('is-closing')),
      getStatus: () => ({ status: destroyed ? 'destroyed' : 'mounted', open: Boolean(popupEl && !popupEl.classList.contains('is-closing')) }),
    };
  }

  return { VERSION, parseVariantFromLabel, groupModelOptions, readModelSelectorContext, commitSelection, mountFastModelPicker };
});
