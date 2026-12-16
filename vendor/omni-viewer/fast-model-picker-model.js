// Obsidian Prism — Fast Model Picker Shared Model, Usage, Nav Helpers & SVG Builders
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const W = root || (typeof window !== 'undefined' ? window : globalThis);
  if (W) W.__agPrismFastModelPickerModel = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const VERSION = '2.3.1';
  const STYLE_ID = 'ag-prism-fmp-css';
  const TRIGGER_SEL = '[data-testid="model-selector-trigger"]';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CLOSE_MS = 145;
  const SUB_CLOSE_MS = 95;
  const HOLD_RING_MS = 110;
  const HOLD_OPEN_MS = 420;
  const HOLD_DRIFT_SQ = 144;
  const POST_UP_SUP_MS = 450;

  const EFFORT_ORDER = { low: 1, medium: 2, med: 2, high: 3, xhigh: 4, 'extra high': 4, max: 5 };
  const EFFORT_LABELS = { low: 'Low', medium: 'Medium', med: 'Medium', high: 'High', xhigh: 'Extra High', 'extra high': 'Extra High', max: 'Max' };

  const ICON_SPECS = {
    check: {
      size: 14,
      d: 'M382-339.38L727.54-684.92q8.92-8.92 20.88-9.12t21.27,9.12T779-663.54t-9.31,21.38l-362.38,363Q396.46-268.31 382-268.31t-25.31-10.85l-167-167q-8.92-8.92-8.81-21.19t9.42-21.58t21.38-9.31t21.38,9.31L382-339.38Z',
    },
    chevron: {
      size: 14,
      d: 'M517.85-480L354.92-642.92q-8.31-8.31-8.5-20.88t8.5-21.27T376-693.77t21.08,8.69L576.85-505.31q5.62,5.62 7.92,11.85T587.08-480t-2.31,13.46t-7.92,11.85L397.08-274.92q-8.31,8.31-20.88,8.5t-21.27-8.5T346.23-296t8.69-21.08L517.85-480Z',
    },
    info: {
      size: 12,
      cls: 'ag-fmp-info-ico',
      d: 'M450-290h60V-520H450v230Zm52.92-307.75q9.38-9.29 9.38-23.02t-9.29-23.02T480-653.07t-23.02,9.29t-9.29,23.02t9.38,23.02T480-588.46t22.92-9.29ZM480.07-100q-78.84,0-148.2-29.92T211.18-211.13T129.93-331.76T100-479.93t29.92-148.2t81.21-120.68t120.63-81.25T479.93-860t148.2,29.92t120.68,81.21t81.25,120.63T860-480.07t-29.92,148.2T748.87-211.18T628.24-129.93T480.07-100ZM480-160q134,0 227-93t93-227T707-707T480-800T253-707T160-480t93,227t227,93Zm0-320Z',
    },
    usage: {
      size: 16,
      cls: 'ag-fmp-usage-ico',
      d: 'M479.04-325.92q33.58-1.08 49.27-24.23L689.64-583.84q8.59-12.93-1.95-23.47t-23.49-1.97L430.15-448.31q-23.54,15.69-25.42,48.27t19.42,53.88t54.88,20.23ZM480-780q39.46,0 75.42,7.15t70.12,22.08q12.15,4.85 24.19,17.31t6.15,23.61t-25.42,14.81t-32.31-1.19q-28.08-12.08-57.23-17.92T480-720q-133,0-226.5,93.5T160-400q0,42 11.5,83T204-240H756q23-38 33.5-79T800-404q0-28.31-5.65-58.12t-17.73-57.27q-4.85-12.77-2-24.92t13.46-20.13q9.85-7.25 21.51-4.02t16.5,14.15q17.31,37.69 25.31,74.19T860-405.23q0.62,54.31-12.23,102.65T809.08-208q-7.92,13-22.31,20.5T756-180H204q-16,0-30.19-7.69t-22.88-21.85Q128-249.54 114-296.77T100-400q0-78.38 29.74-147.37t81.19-120.85t120.99-81.82T480-780Zm4.31,295.69Z',
    },
  };

  function createIconSvg(doc, name) {
    const spec = ICON_SPECS[name];
    if (!spec || !doc) return null;
    const mk = typeof doc.createElementNS === 'function' ? (t) => doc.createElementNS(SVG_NS, t) : (t) => doc.createElement(t);
    const svg = mk('svg');
    svg.setAttribute('width', String(spec.size));
    svg.setAttribute('height', String(spec.size));
    svg.setAttribute('viewBox', '0 -960 960 960');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    if (spec.cls) svg.setAttribute('class', spec.cls);
    const p = mk('path');
    p.setAttribute('d', spec.d);
    svg.appendChild(p);
    return svg;
  }

  function createQuotaRingSvg(doc, fraction, disabled) {
    const f = Math.max(0, Math.min(1, Number(fraction) || 0));
    const r = 5.5, c = 2 * Math.PI * r;
    const color = disabled || f <= 0.15 ? '#DC2626' : f <= 0.35 ? '#D97706' : 'var(--ag-cs-accent, var(--primary, #2563EB))';
    const mk = typeof doc.createElementNS === 'function' ? (t) => doc.createElementNS(SVG_NS, t) : (t) => doc.createElement(t);
    const svg = mk('svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 0 14 14');
    svg.setAttribute('aria-hidden', 'true');
    if (svg.style) { svg.style.flex = '0 0 14px'; svg.style.transform = 'rotate(-90deg)'; }
    const bg = mk('circle');
    bg.setAttribute('cx', '7'); bg.setAttribute('cy', '7'); bg.setAttribute('r', String(r));
    bg.setAttribute('fill', 'none'); bg.setAttribute('stroke', 'currentColor');
    bg.setAttribute('stroke-opacity', '0.18'); bg.setAttribute('stroke-width', '1.8');
    const fg = mk('circle');
    fg.setAttribute('cx', '7'); fg.setAttribute('cy', '7'); fg.setAttribute('r', String(r));
    fg.setAttribute('fill', 'none'); fg.setAttribute('stroke', color);
    fg.setAttribute('stroke-width', '1.8'); fg.setAttribute('stroke-linecap', 'round');
    fg.setAttribute('stroke-dasharray', `${(c * f).toFixed(2)} ${c.toFixed(2)}`);
    svg.appendChild(bg);
    svg.appendChild(fg);
    return svg;
  }

  const CSS_TEXT = [
    '.ag-fmp-surface{position:fixed;z-index:6020;display:flex;flex-direction:column;gap:1px;padding:5px;border-radius:var(--nux-radius-lg,16px);background-color:var(--ag-cs-menu-bg-l,rgba(252,253,255,0.96));background-image:none;border:0;color:var(--foreground,#1C1814);box-shadow:var(--_fs2,inset 0 1px 0 rgba(255,255,255,0.96),0 0 0 1px rgba(15,23,42,0.06),0 18px 38px -12px rgba(15,23,42,0.14));box-sizing:border-box;font-family:inherit;font-size:13px;line-height:18px;user-select:none;outline:none;contain:layout style paint;will-change:opacity,transform;opacity:0;pointer-events:none;}',
    'html[data-ag-cs-theme="dark"] .ag-fmp-surface,html.dark .ag-fmp-surface,[data-theme="dark"] .ag-fmp-surface{background-color:var(--ag-cs-menu-bg,rgba(14,16,22,0.94));background-image:var(--ag-cs-menu-sheen,linear-gradient(rgba(182,206,255,0.05),rgba(255,255,255,0.01) 22%,transparent 52%));border:1px solid var(--ag-cs-menu-bd,rgba(220,230,255,0.11));box-shadow:inset 0 1px 0 rgba(235,243,255,0.11),0 20px 46px -14px rgba(0,0,0,0.7);}',
    '.ag-fmp-main{width:max-content;min-width:256px;max-width:min(320px,calc(100vw - 16px));max-height:calc(100dvh - 16px);transform:translate3d(0,6px,0) scale(0.965);transform-origin:var(--fmp-origin,24% 100%);transition:opacity 130ms cubic-bezier(0.16,1,0.3,1),transform 130ms cubic-bezier(0.16,1,0.3,1);}',
    '.ag-fmp-main.is-open{opacity:1;transform:translate3d(0,0,0) scale(1);pointer-events:auto;}',
    '.ag-fmp-main.is-closing{opacity:0;transform:translate3d(0,5px,0) scale(0.965);pointer-events:none;transition:opacity 145ms cubic-bezier(0.4,0,0.2,1),transform 145ms cubic-bezier(0.4,0,0.2,1);}',
    '.ag-fmp-sub{z-index:6030;min-width:160px;max-width:min(320px,calc(100vw - 16px));max-height:min(320px,calc(100dvh - 16px));transform:translate3d(var(--fmp-sub-dx,-4px),0,0) scale(0.975);transform-origin:var(--fmp-sub-origin,0% 18%);transition:opacity 95ms cubic-bezier(0.16,1,0.3,1),transform 95ms cubic-bezier(0.16,1,0.3,1);}',
    '.ag-fmp-sub.ag-fmp-sub-l2{z-index:6040;}',
    '.ag-fmp-sub.ag-fmp-sub-orch{min-width:224px;}',
    '.ag-fmp-sub.ag-fmp-sub-usage{width:max-content;min-width:214px;max-width:min(286px,calc(100vw - 16px));}',
    '.ag-fmp-sub.is-open{opacity:1;transform:translate3d(0,0,0) scale(1);pointer-events:auto;}',
    '.ag-fmp-sub.is-closing{opacity:0;transform:translate3d(var(--fmp-sub-dx,-3px),0,0) scale(0.975);pointer-events:none;transition:opacity 90ms ease-in,transform 90ms ease-in;}',
    '.ag-fmp-scroll{display:flex;flex-direction:column;gap:1px;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;}',
    '.ag-fmp-scroll::-webkit-scrollbar{display:none;}',
    '.ag-fmp-hdr{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:2px 8px 4px;font-size:13px;font-weight:500;line-height:18px;color:var(--muted-foreground,#574F45);}',
    '.ag-fmp-sub-hdr{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 8px;font-size:13px;font-weight:500;line-height:18px;color:var(--muted-foreground,#574F45);}',
    '.ag-fmp-sub-hdr-info{display:inline-flex;align-items:center;opacity:0.85;cursor:default;}',
    '.ag-fmp-sub-hdr-info:hover{opacity:1;color:var(--foreground);}',
    '.ag-fmp-list{display:flex;flex-direction:column;gap:1px;padding-bottom:3px;}',
    '.ag-fmp-row{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:30px;padding:4px 9px;border-radius:8px;border:0;background:transparent;color:var(--secondary-foreground,var(--foreground));font:inherit;font-size:13px;line-height:18px;text-align:left;cursor:pointer;box-sizing:border-box;transition:background-color 90ms ease,color 90ms ease;}',
    '.ag-fmp-row.is-selected{color:var(--foreground);}',
    '.ag-fmp-row.is-disabled{opacity:0.5;cursor:not-allowed;}',
    '.ag-fmp-row:not(.is-disabled):hover,.ag-fmp-row:not(.is-disabled).is-hi{background:var(--ag-cs-hover-wash,rgba(15,23,42,0.05));box-shadow:inset 0 0 0 1px var(--ag-cs-border-1,rgba(15,23,42,0.07));color:var(--foreground);}',
    'html[data-ag-cs-theme="dark"] .ag-fmp-row:not(.is-disabled):hover,html[data-ag-cs-theme="dark"] .ag-fmp-row:not(.is-disabled).is-hi,html.dark .ag-fmp-row:not(.is-disabled):hover,html.dark .ag-fmp-row:not(.is-disabled).is-hi{background:var(--ag-cs-hover-wash,rgba(255,255,255,0.08));box-shadow:none;}',
    '.ag-fmp-left{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;}',
    '.ag-fmp-ico{width:14px;height:14px;flex:0 0 14px;object-fit:contain;display:inline-block;}',
    '.ag-fmp-usage-ico{width:16px;height:16px;flex:0 0 16px;display:inline-block;opacity:0.9;}',
    '.ag-fmp-name{font-size:13px;font-weight:400;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.ag-fmp-name.is-shrink0{flex-shrink:0;}',
    '.ag-fmp-sublabel{font-size:13px;line-height:18px;opacity:0.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0;}',
    '.ag-fmp-sublabel.is-trunc{flex-shrink:1;min-width:0;}',
    '.ag-fmp-badge{height:18px;min-height:18px;padding:0 6px;border-radius:999px;font-size:10.5px;line-height:16px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:3px;flex:0 0 auto;background:color-mix(in srgb,var(--primary,#2563EB) 9%,#FFFFFF);border:1px solid color-mix(in srgb,var(--primary,#2563EB) 22%,transparent);color:var(--primary,#2563EB);box-sizing:border-box;}',
    'html[data-ag-cs-theme="dark"] .ag-fmp-badge,html.dark .ag-fmp-badge,[data-theme="dark"] .ag-fmp-badge{background:rgba(255,255,255,0.045);border-color:rgba(255,255,255,0.08);color:var(--secondary-foreground,inherit);}',
    '.ag-fmp-info-ico{width:12px;height:12px;flex:0 0 12px;display:inline-block;}',
    '.ag-fmp-right{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;padding-left:4px;}',
    '.ag-fmp-right-check{display:inline-flex;align-items:center;color:currentColor;}',
    '.ag-fmp-right-chev{display:inline-flex;align-items:center;opacity:0.5;}',
    '.ag-fmp-row.has-sub.is-selected .ag-fmp-right-chev{display:none;}',
    '.ag-fmp-row.has-sub.is-selected:hover .ag-fmp-right-check,.ag-fmp-row.has-sub.is-selected.is-hi .ag-fmp-right-check{display:none;}',
    '.ag-fmp-row.has-sub.is-selected:hover .ag-fmp-right-chev,.ag-fmp-row.has-sub.is-selected.is-hi .ag-fmp-right-chev{display:inline-flex;}',
    '.ag-fmp-sep{height:1px;margin:4px 0;background:linear-gradient(90deg,transparent,rgba(15,23,42,0.09) 14%,rgba(15,23,42,0.09) 86%,transparent);flex:0 0 auto;}',
    'html[data-ag-cs-theme="dark"] .ag-fmp-sep,html.dark .ag-fmp-sep,[data-theme="dark"] .ag-fmp-sep{background:var(--ag-cs-border-1,rgba(255,255,255,0.1));}',
    '.ag-fmp-usage-list{display:flex;flex-direction:column;gap:2px;padding-bottom:2px;}',
    '.ag-fmp-usage-group{display:flex;flex-direction:column;gap:1px;padding:3px 2px;}',
    '.ag-fmp-usage-gtitle{font-size:12.5px;font-weight:600;line-height:17px;color:var(--foreground);padding:0 6px 2px;white-space:nowrap;}',
    '.ag-fmp-usage-wrow{display:flex;align-items:center;gap:8px;padding:2px 6px;border-radius:6px;font-size:12px;line-height:17px;font-variant-numeric:tabular-nums;white-space:nowrap;}',
    '.ag-fmp-usage-wlbl{flex:0 0 22px;color:var(--muted-foreground);font-weight:500;}',
    '.ag-fmp-usage-reset{flex:1 1 auto;color:var(--muted-foreground);font-size:11.5px;white-space:nowrap;}',
    '.ag-fmp-usage-right{display:inline-flex;align-items:center;justify-content:flex-end;gap:5px;flex:0 0 auto;white-space:nowrap;}',
    '.ag-fmp-usage-pct{min-width:34px;text-align:right;color:var(--foreground);font-weight:500;font-variant-numeric:tabular-nums;}',
    '.ag-fmp-usage-pct.is-warn{color:#D97706;font-weight:600;}',
    '.ag-fmp-usage-pct.is-crit{color:#DC2626;font-weight:600;}',
    '.ag-fmp-usage-sep{height:1px;margin:2px 6px;background:var(--ag-cs-border-1,rgba(15,23,42,0.08));}',
    '.ag-fmp-usage-empty{padding:10px 8px;text-align:center;color:var(--muted-foreground);font-size:12.5px;}',
    '[data-ag-nav-midrun-hidden="1"]{display:none!important;}',
    '[data-testid="conversation-navigator-turn"][data-ag-nav-proxy-active="1"]>span{opacity:1!important;transform:scale(1.25);background:var(--ag-cs-accent,var(--primary,#2563EB))!important;}',
  ].join('\n');

  function getReactFiber(el) {
    if (!el || typeof el !== 'object') return null;
    try {
      const keys = Object.keys(el);
      for (let i = 0; i < keys.length; i++) if (keys[i].startsWith('__reactFiber$')) return el[keys[i]];
    } catch {}
    return null;
  }

  function readModelSelectorContext(trig) {
    const start = getReactFiber(trig);
    if (!start) return null;
    let popProps = null, selCtx = null, globalCtx = null, conversationId, hasConv = false;
    for (let cur = start, step = 0; cur && step < 260; cur = cur.return, step++) {
      const p = cur.memoizedProps;
      if (!p || typeof p !== 'object') continue;
      if (!selCtx && p.value && p.value.effortIndex instanceof Map && Array.isArray(p.value.modelOptions)) selCtx = p.value;
      if (!popProps && typeof p.setSelectedModel === 'function' && Array.isArray(p.modelOptions)) popProps = p;
      if (!hasConv && 'conversationId' in p && 'placement' in p) { hasConv = true; conversationId = p.conversationId; }
      if (!globalCtx && p.value && typeof p.value.setModelConfigByLabelForConversation === 'function') globalCtx = p.value;
      if (selCtx && popProps && hasConv && globalCtx) break;
    }
    if (!popProps && !selCtx && !globalCtx) return null;
    const modelOptions = (popProps && popProps.modelOptions) || (selCtx && selCtx.modelOptions) || (globalCtx && globalCtx.visibleModelConfigs) || [];
    return {
      modelOptions: Array.isArray(modelOptions) ? modelOptions : [],
      groups: Array.isArray(selCtx && selCtx.groups) ? selCtx.groups : null,
      effortIndex: selCtx && selCtx.effortIndex instanceof Map ? selCtx.effortIndex : null,
      orchestratorPlanners: Array.isArray(selCtx && selCtx.orchestratorPlanners) ? selCtx.orchestratorPlanners : [],
      orchestratorPlannerIndex: selCtx && selCtx.orchestratorPlannerIndex instanceof Map ? selCtx.orchestratorPlannerIndex : null,
      orchestratorDefaultPlanner: (selCtx && selCtx.orchestratorDefaultPlanner) || null,
      orchestratorPick: (popProps && popProps.orchestratorPick) || (selCtx && selCtx.orchestratorPick) || null,
      selectedModel: (popProps && popProps.selectedModel) || (selCtx && selCtx.selectedModel) || null,
      locked: Boolean((selCtx && selCtx.locked) || (popProps && popProps.locked)),
      hideThinkingEffort: Boolean(selCtx && selCtx.hideThinkingEffort),
      hidePlanAndUsage: Boolean((selCtx && selCtx.hidePlanAndUsage) || (popProps && popProps.hidePlanAndUsage)),
      hasModelIcons: selCtx ? selCtx.hasModelIcons !== false : true,
      conversationId,
      setSelectedModel: (popProps && typeof popProps.setSelectedModel === 'function' && popProps.setSelectedModel) || (selCtx && typeof selCtx.setSelectedModel === 'function' && selCtx.setSelectedModel) || null,
      setModelConfigByLabelForConversation: (globalCtx && typeof globalCtx.setModelConfigByLabelForConversation === 'function' && globalCtx.setModelConfigByLabelForConversation) || null,
      setCurrentModelConfigByLabel: (globalCtx && typeof globalCtx.setCurrentModelConfigByLabel === 'function' && globalCtx.setCurrentModelConfigByLabel) || null,
      setIsOpen: (popProps && typeof popProps.setIsOpen === 'function' && popProps.setIsOpen) || (selCtx && typeof selCtx.setIsOpen === 'function' && selCtx.setIsOpen) || null,
    };
  }

  function formatEffortLabel(k) {
    const low = String(k || '').trim().toLowerCase();
    return EFFORT_LABELS[low] || (k ? String(k) : '');
  }

  function parseVariantFromLabel(rawLabel) {
    const label = String(rawLabel || '').trim();
    const m = /^(.+?)\s*\(([^()]+)\)\s*$/.exec(label);
    if (!m) return { baseName: label, variant: '', variantKey: '', isEffort: false };
    const low = m[2].trim().toLowerCase();
    return { baseName: m[1].trim(), variant: m[2].trim(), variantKey: low, isEffort: Object.prototype.hasOwnProperty.call(EFFORT_ORDER, low) };
  }

  function isOptionMatch(a, b) {
    if (!a || !b) return false;
    return a === b || Boolean((a.label && a.label === b.label) || (a.value !== undefined && a.value === b.value) || (a.modelId && a.modelId === b.modelId));
  }

  function isOrchestratorOption(opt) {
    return Boolean(opt && (/^orchestrator\b/i.test(String(opt.label || '')) || /orchestrator/i.test(String(opt.modelId || ''))));
  }

  function findEffortGroupInIndex(effortIndex, opt) {
    if (!(effortIndex instanceof Map) || !opt) return null;
    for (const [groupKey, byEffort] of effortIndex.entries()) {
      if (!(byEffort instanceof Map)) continue;
      for (const [, candidate] of byEffort.entries()) {
        if (isOptionMatch(candidate, opt)) return { groupKey, byEffort };
      }
    }
    return null;
  }

  function formatPlannerLabel(opt, hideEffort) {
    if (!opt) return '';
    const p = parseVariantFromLabel(opt.label);
    if (!p.variant) return p.baseName;
    if (hideEffort && p.isEffort) return p.baseName;
    return `${p.baseName} ${p.isEffort ? formatEffortLabel(p.variantKey) : p.variant}`;
  }

  function collectEffortGroup(list, effortIndex, opt, selected) {
    const idxHit = findEffortGroupInIndex(effortIndex, opt);
    const parsed = parseVariantFromLabel(opt.label);
    let key = '', efforts = [];
    if (idxHit && idxHit.byEffort.size > 1) {
      key = idxHit.groupKey;
      for (const [ek, candidate] of idxHit.byEffort.entries()) {
        efforts.push({ effortKey: ek, effortLabel: formatEffortLabel(ek), option: candidate });
      }
    } else if (parsed.isEffort) {
      const siblings = list.filter((c) => {
        const p = parseVariantFromLabel(c && c.label);
        return p.isEffort && p.baseName === parsed.baseName;
      });
      if (siblings.length > 1) {
        key = `parsed:${parsed.baseName}`;
        efforts = siblings.map((c) => {
          const p = parseVariantFromLabel(c.label);
          return { effortKey: p.variantKey, effortLabel: formatEffortLabel(p.variantKey), option: c };
        });
      }
    }
    if (efforts.length <= 1) return null;
    efforts.sort((a, b) => (EFFORT_ORDER[a.effortKey] || 99) - (EFFORT_ORDER[b.effortKey] || 99));
    const active = efforts.find((e) => isOptionMatch(e.option, selected)) || null;
    const effective = active || efforts.find((e) => e.effortKey === 'medium') || efforts[0];
    const iconUrl = (effective && effective.option.iconDetails && effective.option.iconDetails.uri) || (opt.iconDetails && opt.iconDetails.uri) || '';
    return { key, baseName: parsed.baseName || key, efforts, active, effective, iconUrl };
  }

  function buildPlannerFamilies(planners, plannerIndex, selectedPlanner) {
    const list = Array.isArray(planners) ? planners : [];
    const rows = [], seen = new Set();
    for (let i = 0; i < list.length; i++) {
      const opt = list[i];
      if (!opt || !opt.label) continue;
      const grp = collectEffortGroup(list, plannerIndex, opt, selectedPlanner);
      if (grp) {
        if (seen.has(grp.key)) continue;
        seen.add(grp.key);
        rows.push({ kind: 'family', key: grp.key, baseName: grp.baseName, iconUrl: grp.iconUrl, efforts: grp.efforts, effective: grp.effective, selected: Boolean(grp.active) });
      } else {
        const k = `single:${opt.value ?? opt.label}`;
        if (seen.has(k)) continue;
        seen.add(k);
        rows.push({ kind: 'single', key: k, baseName: opt.label, iconUrl: (opt.iconDetails && opt.iconDetails.uri) || '', option: opt, selected: isOptionMatch(opt, selectedPlanner) });
      }
    }
    return rows;
  }

  function buildMainMenuModel(ctx) {
    const rawOptions = [];
    if (Array.isArray(ctx && ctx.groups) && ctx.groups.length) {
      for (const grp of ctx.groups) if (grp && Array.isArray(grp.options)) rawOptions.push(...grp.options);
    }
    if (!rawOptions.length && Array.isArray(ctx && ctx.modelOptions)) rawOptions.push(...ctx.modelOptions);

    const selectedModel = ctx && ctx.selectedModel;
    const effortIndex = ctx && ctx.effortIndex instanceof Map ? ctx.effortIndex : null;
    const planners = Array.isArray(ctx && ctx.orchestratorPlanners) ? ctx.orchestratorPlanners : [];
    const hideEffort = Boolean(ctx && ctx.hideThinkingEffort);
    const rows = [], seen = new Set();
    let seenOrch = false;

    for (let i = 0; i < rawOptions.length; i++) {
      const opt = rawOptions[i];
      if (!opt || !opt.label) continue;

      if (planners.length > 0 && isOrchestratorOption(opt)) {
        if (seenOrch) continue;
        seenOrch = true;
        const activeOrch = rawOptions.find((o) => isOrchestratorOption(o) && isOptionMatch(o, selectedModel));
        const keptRow = activeOrch || opt;
        const pickVal = ctx && ctx.orchestratorPick ? ctx.orchestratorPick.model : 0;
        const pickedPlanner = (pickVal ? planners.find((p) => p.value === pickVal) : null) || (ctx && ctx.orchestratorDefaultPlanner) || planners[0] || null;
        rows.push({
          kind: 'orchestrator',
          key: '__orchestrator__',
          baseName: 'Orchestrator',
          subtitle: pickedPlanner ? formatPlannerLabel(pickedPlanner, hideEffort) : (!pickVal ? 'Default (Gemini Pro)' : ''),
          iconUrl: '',
          reserveIconSlot: true,
          tagTitle: opt.disabled ? (opt.tagTitle || '') : 'New',
          tagDescription: opt.tagDescription || 'Offloads routine steps to a faster executor. Same quality, fewer tokens used.',
          selected: Boolean(activeOrch),
          disabled: Boolean(keptRow.disabled),
          keptRow,
          defaultPlanner: (ctx && ctx.orchestratorDefaultPlanner) || planners[0] || null,
          plannerFamilies: buildPlannerFamilies(planners, ctx && ctx.orchestratorPlannerIndex, activeOrch ? pickedPlanner : null),
        });
        continue;
      }

      if (!hideEffort) {
        const grp = collectEffortGroup(rawOptions, effortIndex, opt, selectedModel);
        if (grp) {
          if (seen.has(grp.key)) continue;
          seen.add(grp.key);
          const tagSrc = grp.efforts.find((e) => e.option && e.option.tagTitle)?.option || opt;
          rows.push({
            kind: 'effortGroup',
            key: grp.key,
            baseName: grp.baseName,
            subtitle: grp.effective ? grp.effective.effortLabel : '',
            iconUrl: grp.iconUrl,
            tagTitle: tagSrc.tagTitle || '',
            tagDescription: tagSrc.tagDescription || '',
            selected: Boolean(grp.active),
            disabled: grp.efforts.every((e) => e.option.disabled),
            efforts: grp.efforts,
            effective: grp.effective,
          });
          continue;
        }
      }

      const parsed = parseVariantFromLabel(opt.label);
      rows.push({
        kind: 'single',
        key: `single:${opt.value ?? opt.label}`,
        baseName: hideEffort && parsed.isEffort ? parsed.baseName : opt.label,
        subtitle: '',
        iconUrl: (opt.iconDetails && opt.iconDetails.uri) || '',
        tagTitle: opt.tagTitle || '',
        tagDescription: opt.tagDescription || '',
        selected: isOptionMatch(opt, selectedModel),
        disabled: Boolean(opt.disabled),
        option: opt,
      });
    }
    return rows;
  }

  function parseResetMs(raw) {
    if (raw === null || raw === undefined || raw === '') return NaN;
    const asNum = Number(raw);
    if (Number.isFinite(asNum) && asNum > 0) return asNum > 1e11 ? asNum : asNum * 1000;
    const parsed = Date.parse(String(raw));
    return Number.isFinite(parsed) ? parsed : NaN;
  }

  function formatResetSubtext(resetAt, isZh, nowMs) {
    const targetMs = parseResetMs(resetAt);
    if (!Number.isFinite(targetMs)) return '';
    const now = Number.isFinite(nowMs) ? nowMs : Date.now();
    const diffMs = targetMs - now;
    if (diffMs <= 0) return isZh ? '已刷新' : 'Refreshed';
    const diffSec = Math.max(1, Math.round(diffMs / 1000));
    const days = Math.floor(diffSec / 86400);
    const hours = Math.floor((diffSec % 86400) / 3600);
    const mins = Math.floor((diffSec % 3600) / 60);
    const eta = days > 0 ? `${days}d${hours}h` : hours > 0 ? `${hours}h${mins}m` : `${Math.max(1, mins)}m`;
    const dt = new Date(targetMs);
    const p2 = (n) => String(n).padStart(2, '0');
    const clock = `${p2(dt.getHours())}:${p2(dt.getMinutes())}`;
    return days > 0 || dt.getDate() !== new Date(now).getDate()
      ? `${p2(dt.getMonth() + 1)}/${p2(dt.getDate())} ${clock} (${eta})`
      : `${clock} (${eta})`;
  }

  function normalizeTelemetryWindow(bucket, nowMs) {
    if (!bucket || typeof bucket !== 'object' || bucket.available === false || bucket.disabled) return null;
    const rawReset = bucket.resetAt ?? bucket.resetTime;
    const resetMs = parseResetMs(rawReset);
    if (bucket.expired || (Number.isFinite(resetMs) && resetMs <= nowMs)) {
      return { remaining: 1, pct: 100, resetAt: rawReset || null, disabled: false };
    }
    const rem = Number(bucket.remaining ?? bucket.remainingFraction);
    if (!Number.isFinite(rem)) return null;
    const clamped = Math.max(0, Math.min(1, rem));
    return { remaining: clamped, pct: Math.round(clamped * 100), resetAt: rawReset || null, disabled: false };
  }

  function classifyUsageFamily(g) {
    if (!g || typeof g !== 'object') return '';
    const w = g.windows || {};
    const hay = [g.id, g.groupId, g.name, g.label, g.displayName, w['5h'] && w['5h'].id, w.weekly && w.weekly.id, g.fiveHour && g.fiveHour.id, g.weekly && g.weekly.id].filter(Boolean).join(' ');
    if (/claude|anthropic|3p|gpt|openai/i.test(hay)) return 'Claude';
    if (/gemini|google|argon/i.test(hay)) return 'Gemini';
    if (g.description) {
      if (/claude|anthropic/i.test(g.description)) return 'Claude';
      if (/gemini/i.test(g.description)) return 'Gemini';
    }
    return '';
  }

  function readLiveTelemetryGroups(win) {
    if (!win || typeof win !== 'object') return null;
    try {
      const snap = win.__agPrismTelemetry && typeof win.__agPrismTelemetry.getLatestSnapshot === 'function' ? win.__agPrismTelemetry.getLatestSnapshot() : null;
      if (snap && Array.isArray(snap.groups) && snap.groups.length) return snap.groups;
    } catch {}
    try {
      const gs = win.__agPrismMetricsLast && win.__agPrismMetricsLast.qg && win.__agPrismMetricsLast.qg.gs;
      if (Array.isArray(gs) && gs.length) return gs;
    } catch {}
    return null;
  }

  function buildUsageBuckets(ctx, isZh, nowMs, win) {
    const now = Number.isFinite(nowMs) ? nowMs : Date.now();
    const teleGroups = readLiveTelemetryGroups(win);
    const byFam = new Map();

    if (teleGroups && teleGroups.length) {
      for (const g of teleGroups) {
        const fam = classifyUsageFamily(g);
        if ((fam !== 'Gemini' && fam !== 'Claude') || byFam.has(fam)) continue;
        const w5 = normalizeTelemetryWindow((g.windows && g.windows['5h']) || g.fiveHour, now);
        const w7 = normalizeTelemetryWindow((g.windows && g.windows.weekly) || g.weekly, now);
        const windows = [];
        if (w5) windows.push({ label: '5h', pct: w5.pct, remainingFraction: w5.remaining, resetText: w5.resetAt ? formatResetSubtext(w5.resetAt, isZh, now) : '', disabled: w5.disabled });
        if (w7) windows.push({ label: '7d', pct: w7.pct, remainingFraction: w7.remaining, resetText: w7.resetAt ? formatResetSubtext(w7.resetAt, isZh, now) : '', disabled: w7.disabled });
        if (windows.length) byFam.set(fam, { title: fam, windows });
      }
    } else {
      for (const opt of (Array.isArray(ctx && ctx.modelOptions) ? ctx.modelOptions : [])) {
        if (!opt || !opt.quotaInfo || typeof opt.quotaInfo.remainingFraction !== 'number') continue;
        const hay = `${opt.label || ''} ${opt.modelId || ''}`;
        const fam = /\bgemini\b/i.test(hay) ? 'Gemini' : /\bclaude\b/i.test(hay) ? 'Claude' : '';
        if (!fam || byFam.has(fam)) continue;
        const frac = Math.max(0, Math.min(1, opt.quotaInfo.remainingFraction));
        const resetSec = opt.quotaInfo.resetTime && opt.quotaInfo.resetTime.seconds ? String(opt.quotaInfo.resetTime.seconds) : '';
        byFam.set(fam, { title: fam, windows: [{ label: '5h', pct: Math.round(frac * 100), remainingFraction: frac, resetText: resetSec ? formatResetSubtext(resetSec, isZh, now) : '', disabled: Boolean(opt.disabled) }] });
      }
    }
    return ['Gemini', 'Claude'].map((k) => byFam.get(k)).filter(Boolean);
  }

  function isCompletedAssistantStep(step) {
    if (!step || !step.step) return false;
    const c = step.step.case;
    const v = step.step.value || {};
    if (c === 'notifyUser') return true;
    if (c !== 'plannerResponse') return false;
    if (Array.isArray(v.toolCalls) && v.toolCalls.length > 0) return false;
    return String(v.response || v.modifiedResponse || '').trim().length > 0;
  }

  function classifyMidRunTurnSteps(steps) {
    const midRun = new Set();
    if (!Array.isArray(steps)) return midRun;
    for (let i = 0; i < steps.length; i++) {
      const st = steps[i];
      if (!st || !st.step || st.step.case !== 'userInput') continue;
      const metaIdx = st.metadata && st.metadata.sourceTrajectoryStepInfo && st.metadata.sourceTrajectoryStepInfo.stepIndex;
      const absIdx = typeof metaIdx === 'number' ? metaIdx : i;
      if (absIdx === 0) continue;
      if ((st.step.value && st.step.value.isQueuedMessage === true) || (i > 0 && !isCompletedAssistantStep(steps[i - 1]))) {
        midRun.add(absIdx);
      }
    }
    return midRun;
  }

  function invokeSelection(ctx, opt) {
    if (!ctx || !opt || opt.disabled) return false;
    try { if (typeof ctx.setSelectedModel === 'function') { ctx.setSelectedModel(opt); return true; } } catch {}
    try { if (typeof ctx.setModelConfigByLabelForConversation === 'function' && ctx.conversationId !== undefined) { ctx.setModelConfigByLabelForConversation(opt.label, ctx.conversationId, true); return true; } } catch {}
    try { if (typeof ctx.setCurrentModelConfigByLabel === 'function') { ctx.setCurrentModelConfigByLabel(opt.label); return true; } } catch {}
    return false;
  }

  function isTriggerDisabled(trig) {
    if (!trig || trig.disabled) return true;
    const ad = trig.getAttribute && trig.getAttribute('aria-disabled');
    const dd = trig.getAttribute && trig.getAttribute('data-disabled');
    return ad === 'true' || dd === '' || dd === 'true';
  }

  function detectZhLocale(doc) {
    try {
      const html = doc && doc.documentElement;
      const lang = String((html && (html.getAttribute('data-ag-cs-lang') || html.getAttribute('lang'))) || (typeof navigator !== 'undefined' && navigator.language) || '').toLowerCase();
      if (lang.startsWith('zh') || (doc && doc.title && /[\u4e00-\u9fff]/.test(doc.title))) return true;
    } catch {}
    return false;
  }

  function readNavFiberContext(navEl) {
    const start = getReactFiber(navEl);
    if (!start) return null;
    let h0d = null, navCtx = null, trajClient = null;
    for (let f = start, s = 0; f && s < 240; f = f.return, s++) {
      const p = f.memoizedProps;
      if (!navCtx && p && p.value && Array.isArray(p.value.turns)) navCtx = p.value;
      if (!h0d && f.type && f.type.name === 'H0d' && p && Array.isArray(p.turns)) h0d = p;
      if (!trajClient && p && p.value && typeof p.value.getCascadeTrajectory === 'function') trajClient = p.value;
      if (h0d && navCtx && trajClient) break;
    }
    return h0d ? { h0d, navCtx, trajClient } : null;
  }

  function applyNavDotVisibility(navEl, turns, activeIndex, midRunSet) {
    if (!navEl || !Array.isArray(turns)) return;
    const btns = navEl.querySelectorAll('[data-testid="conversation-navigator-turn"]');
    const visible = [], btnByIdx = new Map();
    for (let i = 0; i < btns.length; i++) {
      const btn = btns[i], idx = Number(btn.getAttribute('data-turn-index'));
      if (!Number.isFinite(idx)) continue;
      btnByIdx.set(idx, btn);
      const hidden = Boolean(turns[idx] && midRunSet && midRunSet.has(turns[idx].startStepIndex));
      const slot = btn.parentElement && btn.parentElement.childElementCount === 1 ? btn.parentElement : btn;
      if (hidden) slot.setAttribute('data-ag-nav-midrun-hidden', '1');
      else { slot.removeAttribute('data-ag-nav-midrun-hidden'); visible.push(idx); }
      btn.removeAttribute('data-ag-nav-proxy-active');
    }
    if (typeof activeIndex === 'number' && turns[activeIndex] && midRunSet && midRunSet.has(turns[activeIndex].startStepIndex)) {
      for (let i = visible.length - 1; i >= 0; i--) {
        if (visible[i] < activeIndex && btnByIdx.has(visible[i])) {
          btnByIdx.get(visible[i]).setAttribute('data-ag-nav-proxy-active', '1');
          break;
        }
      }
    }
  }

  return {
    VERSION,
    STYLE_ID,
    TRIGGER_SEL,
    CLOSE_MS,
    SUB_CLOSE_MS,
    HOLD_RING_MS,
    HOLD_OPEN_MS,
    HOLD_DRIFT_SQ,
    POST_UP_SUP_MS,
    CSS_TEXT,
    createIconSvg,
    createQuotaRingSvg,
    readModelSelectorContext,
    buildMainMenuModel,
    buildPlannerFamilies,
    buildUsageBuckets,
    classifyMidRunTurnSteps,
    isCompletedAssistantStep,
    parseVariantFromLabel,
    formatEffortLabel,
    formatResetSubtext,
    invokeSelection,
    isTriggerDisabled,
    detectZhLocale,
    readNavFiberContext,
    applyNavDotVisibility,
  };
});
