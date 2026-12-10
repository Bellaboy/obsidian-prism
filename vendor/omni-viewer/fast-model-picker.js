// Obsidian Prism — Native-Clone Zero-Lag Model Selector Popup
// 1:1 native layout, cascading submenus (Thinking effort, Orchestrator planner, Usage),
// active Obsidian Prism theme tokens, GPU-composited fade-in/fade-out, zero Base UI reflow.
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

  const VERSION = '2.2.0';
  const STYLE_ID = 'ag-prism-fmp-css';
  const TRIGGER_SEL = '[data-testid="model-selector-trigger"]';
  const CLOSE_MS = 145;
  const SUB_CLOSE_MS = 95;
  const HOLD_RING_MS = 110;
  const HOLD_OPEN_MS = 420;
  const HOLD_DRIFT_SQ = 144;
  const POST_UP_SUP_MS = 450;

  const EFFORT_ORDER = { low: 1, medium: 2, med: 2, high: 3, xhigh: 4, 'extra high': 4, max: 5 };
  const EFFORT_LABELS = {
    low: 'Low',
    medium: 'Medium',
    med: 'Medium',
    high: 'High',
    xhigh: 'Extra High',
    'extra high': 'Extra High',
    max: 'Max',
  };

  const SVG_CHECK =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M382-339.38L727.54-684.92q8.92-8.92 20.88-9.12t21.27,9.12T779-663.54t-9.31,21.38l-362.38,363Q396.46-268.31 382-268.31t-25.31-10.85l-167-167q-8.92-8.92-8.81-21.19t9.42-21.58t21.38-9.31t21.38,9.31L382-339.38Z"/></svg>';
  const SVG_CHEVRON =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M517.85-480L354.92-642.92q-8.31-8.31-8.5-20.88t8.5-21.27T376-693.77t21.08,8.69L576.85-505.31q5.62,5.62 7.92,11.85T587.08-480t-2.31,13.46t-7.92,11.85L397.08-274.92q-8.31,8.31-20.88,8.5t-21.27-8.5T346.23-296t8.69-21.08L517.85-480Z"/></svg>';
  const SVG_INFO =
    '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" class="ag-fmp-info-ico"><path d="M450-290h60V-520H450v230Zm52.92-307.75q9.38-9.29 9.38-23.02t-9.29-23.02T480-653.07t-23.02,9.29t-9.29,23.02t9.38,23.02T480-588.46t22.92-9.29ZM480.07-100q-78.84,0-148.2-29.92T211.18-211.13T129.93-331.76T100-479.93t29.92-148.2t81.21-120.68t120.63-81.25T479.93-860t148.2,29.92t120.68,81.21t81.25,120.63T860-480.07t-29.92,148.2T748.87-211.18T628.24-129.93T480.07-100ZM480-160q134,0 227-93t93-227T707-707T480-800T253-707T160-480t93,227t227,93Zm0-320Z"/></svg>';
  const SVG_USAGE =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" class="ag-fmp-usage-ico"><path d="M479.04-325.92q33.58-1.08 49.27-24.23L689.64-583.84q8.59-12.93-1.95-23.47t-23.49-1.97L430.15-448.31q-23.54,15.69-25.42,48.27t19.42,53.88t54.88,20.23ZM480-780q39.46,0 75.42,7.15t70.12,22.08q12.15,4.85 24.19,17.31t6.15,23.61t-25.42,14.81t-32.31-1.19q-28.08-12.08-57.23-17.92T480-720q-133,0-226.5,93.5T160-400q0,42 11.5,83T204-240H756q23-38 33.5-79T800-404q0-28.31-5.65-58.12t-17.73-57.27q-4.85-12.77-2-24.92t13.46-20.13q9.85-7.25 21.51-4.02t16.5,14.15q17.31,37.69 25.31,74.19T860-405.23q0.62,54.31-12.23,102.65T809.08-208q-7.92,13-22.31,20.5T756-180H204q-16,0-30.19-7.69t-22.88-21.85Q128-249.54 114-296.77T100-400q0-78.38 29.74-147.37t81.19-120.85t120.99-81.82T480-780Zm4.31,295.69Z"/></svg>';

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
      groups: Array.isArray(selCtx && selCtx.groups) ? selCtx.groups : null,
      effortIndex: (selCtx && selCtx.effortIndex instanceof Map) ? selCtx.effortIndex : null,
      orchestratorPlanners: Array.isArray(selCtx && selCtx.orchestratorPlanners) ? selCtx.orchestratorPlanners : [],
      orchestratorPlannerIndex: (selCtx && selCtx.orchestratorPlannerIndex instanceof Map) ? selCtx.orchestratorPlannerIndex : null,
      orchestratorDefaultPlanner: (selCtx && selCtx.orchestratorDefaultPlanner) || null,
      orchestratorPick: (popProps && popProps.orchestratorPick) || (selCtx && selCtx.orchestratorPick) || null,
      selectedModel,
      locked: Boolean((selCtx && selCtx.locked) || (popProps && popProps.locked)),
      hideThinkingEffort: Boolean(selCtx && selCtx.hideThinkingEffort),
      hidePlanAndUsage: Boolean((selCtx && selCtx.hidePlanAndUsage) || (popProps && popProps.hidePlanAndUsage)),
      hasModelIcons: selCtx ? selCtx.hasModelIcons !== false : true,
      userStatus: (selCtx && selCtx.userStatus) || (popProps && popProps.userStatus) || null,
      conversationId,
      setSelectedModel:
        (popProps && typeof popProps.setSelectedModel === 'function' && popProps.setSelectedModel) ||
        (selCtx && typeof selCtx.setSelectedModel === 'function' && selCtx.setSelectedModel) ||
        null,
      setModelConfigByLabelForConversation:
        (globalCtx && typeof globalCtx.setModelConfigByLabelForConversation === 'function' && globalCtx.setModelConfigByLabelForConversation) ||
        null,
      setCurrentModelConfigByLabel:
        (globalCtx && typeof globalCtx.setCurrentModelConfigByLabel === 'function' && globalCtx.setCurrentModelConfigByLabel) ||
        null,
      setIsOpen:
        (popProps && typeof popProps.setIsOpen === 'function' && popProps.setIsOpen) ||
        (selCtx && typeof selCtx.setIsOpen === 'function' && selCtx.setIsOpen) ||
        null,
    };
  }

  function formatEffortLabel(effortKey) {
    const low = String(effortKey || '').trim().toLowerCase();
    return EFFORT_LABELS[low] || (effortKey ? String(effortKey) : '');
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
    if (a.label && b.label && a.label === b.label) return true;
    if (a.value !== undefined && b.value !== undefined && a.value === b.value) return true;
    if (a.modelId && b.modelId && a.modelId === b.modelId) return true;
    return false;
  }

  function isOrchestratorOption(opt) {
    if (!opt) return false;
    const lbl = String(opt.label || '');
    const mid = String(opt.modelId || '');
    return /^orchestrator\b/i.test(lbl) || /orchestrator/i.test(mid);
  }

  function findEffortGroupInIndex(effortIndex, opt) {
    if (!(effortIndex instanceof Map) || !opt) return null;
    for (const [groupKey, byEffort] of effortIndex.entries()) {
      if (!(byEffort instanceof Map)) continue;
      for (const [ek, candidate] of byEffort.entries()) {
        if (isOptionMatch(candidate, opt)) {
          return { groupKey, effortKey: ek, byEffort };
        }
      }
    }
    return null;
  }

  function formatPlannerLabel(opt, hideEffort) {
    if (!opt) return '';
    const parsed = parseVariantFromLabel(opt.label);
    if (!parsed.variant) return parsed.baseName;
    if (hideEffort && parsed.isEffort) return parsed.baseName;
    if (parsed.isEffort) return `${parsed.baseName} ${formatEffortLabel(parsed.variantKey)}`;
    return `${parsed.baseName} ${parsed.variant}`;
  }

  function buildPlannerFamilies(planners, plannerIndex, selectedPlanner) {
    const list = Array.isArray(planners) ? planners : [];
    const rows = [];
    const seenKeys = new Set();

    for (let i = 0; i < list.length; i++) {
      const opt = list[i];
      if (!opt || !opt.label) continue;
      const idxHit = findEffortGroupInIndex(plannerIndex, opt);
      const parsed = parseVariantFromLabel(opt.label);
      const famKey = idxHit ? idxHit.groupKey : (parsed.isEffort ? parsed.baseName : `single:${opt.value ?? opt.label}`);
      if (seenKeys.has(famKey)) continue;
      seenKeys.add(famKey);

      if (idxHit && idxHit.byEffort.size > 1) {
        const efforts = [];
        for (const [ek, candidate] of idxHit.byEffort.entries()) {
          efforts.push({ effortKey: ek, effortLabel: formatEffortLabel(ek), option: candidate });
        }
        efforts.sort((a, b) => (EFFORT_ORDER[a.effortKey] || 99) - (EFFORT_ORDER[b.effortKey] || 99));
        const activeEff = efforts.find((e) => isOptionMatch(e.option, selectedPlanner));
        const defEff = activeEff || efforts.find((e) => e.effortKey === 'medium') || efforts[0];
        rows.push({
          kind: 'family',
          key: famKey,
          baseName: parsed.baseName || famKey,
          iconUrl: (defEff && defEff.option.iconDetails && defEff.option.iconDetails.uri) || (opt.iconDetails && opt.iconDetails.uri) || '',
          efforts,
          effective: defEff,
          selected: Boolean(activeEff),
        });
      } else if (parsed.isEffort) {
        const same = list.filter((c) => {
          const p = parseVariantFromLabel(c && c.label);
          return p.isEffort && p.baseName === parsed.baseName;
        });
        if (same.length > 1) {
          const efforts = same.map((c) => {
            const p = parseVariantFromLabel(c.label);
            return { effortKey: p.variantKey, effortLabel: formatEffortLabel(p.variantKey), option: c };
          });
          efforts.sort((a, b) => (EFFORT_ORDER[a.effortKey] || 99) - (EFFORT_ORDER[b.effortKey] || 99));
          const activeEff = efforts.find((e) => isOptionMatch(e.option, selectedPlanner));
          const defEff = activeEff || efforts.find((e) => e.effortKey === 'medium') || efforts[0];
          rows.push({
            kind: 'family',
            key: famKey,
            baseName: parsed.baseName,
            iconUrl: (defEff && defEff.option.iconDetails && defEff.option.iconDetails.uri) || '',
            efforts,
            effective: defEff,
            selected: Boolean(activeEff),
          });
        } else {
          rows.push({
            kind: 'single',
            key: famKey,
            baseName: opt.label,
            iconUrl: (opt.iconDetails && opt.iconDetails.uri) || '',
            option: opt,
            selected: isOptionMatch(opt, selectedPlanner),
          });
        }
      } else {
        rows.push({
          kind: 'single',
          key: famKey,
          baseName: opt.label,
          iconUrl: (opt.iconDetails && opt.iconDetails.uri) || '',
          option: opt,
          selected: isOptionMatch(opt, selectedPlanner),
        });
      }
    }
    return rows;
  }

  function buildMainMenuModel(ctx) {
    const rawOptions = [];
    if (Array.isArray(ctx && ctx.groups) && ctx.groups.length) {
      for (let g = 0; g < ctx.groups.length; g++) {
        const grp = ctx.groups[g];
        if (grp && Array.isArray(grp.options)) {
          for (let i = 0; i < grp.options.length; i++) rawOptions.push(grp.options[i]);
        }
      }
    }
    if (!rawOptions.length && Array.isArray(ctx && ctx.modelOptions)) {
      for (let i = 0; i < ctx.modelOptions.length; i++) rawOptions.push(ctx.modelOptions[i]);
    }

    const selectedModel = ctx && ctx.selectedModel;
    const effortIndex = ctx && ctx.effortIndex instanceof Map ? ctx.effortIndex : null;
    const orchestratorPlanners = Array.isArray(ctx && ctx.orchestratorPlanners) ? ctx.orchestratorPlanners : [];
    const collapseOrch = orchestratorPlanners.length > 0;
    const hideEffort = Boolean(ctx && ctx.hideThinkingEffort);

    const rows = [];
    const seenEffortGroups = new Set();
    let seenOrch = false;

    for (let i = 0; i < rawOptions.length; i++) {
      const opt = rawOptions[i];
      if (!opt || !opt.label) continue;

      if (collapseOrch && isOrchestratorOption(opt)) {
        if (seenOrch) continue;
        seenOrch = true;
        const orchOptions = rawOptions.filter(isOrchestratorOption);
        const activeOrch = orchOptions.find((o) => isOptionMatch(o, selectedModel));
        const keptRow = activeOrch || opt;
        const pickVal = ctx && ctx.orchestratorPick ? ctx.orchestratorPick.model : 0;
        const pickedPlanner =
          (pickVal ? orchestratorPlanners.find((p) => p.value === pickVal) : null) ||
          (ctx && ctx.orchestratorDefaultPlanner) ||
          orchestratorPlanners[0] ||
          null;
        const isServerDefault = !pickVal;
        const subtitle = pickedPlanner
          ? formatPlannerLabel(pickedPlanner, hideEffort)
          : isServerDefault
            ? 'Default (Gemini Pro)'
            : '';

        rows.push({
          kind: 'orchestrator',
          key: '__orchestrator__',
          baseName: 'Orchestrator',
          subtitle,
          iconUrl: '',
          reserveIconSlot: true,
          tagTitle: opt.disabled ? (opt.tagTitle || '') : 'New',
          tagDescription: opt.tagDescription || 'Offloads routine steps to a faster executor. Same quality, fewer tokens used.',
          selected: Boolean(activeOrch),
          disabled: Boolean(keptRow.disabled),
          keptRow,
          pickedPlanner,
          defaultPlanner: (ctx && ctx.orchestratorDefaultPlanner) || orchestratorPlanners[0] || null,
          planners: orchestratorPlanners,
          plannerFamilies: buildPlannerFamilies(orchestratorPlanners, ctx && ctx.orchestratorPlannerIndex, activeOrch ? pickedPlanner : null),
        });
        continue;
      }

      const idxHit = findEffortGroupInIndex(effortIndex, opt);
      const parsed = parseVariantFromLabel(opt.label);

      if (!hideEffort && idxHit && idxHit.byEffort.size > 1) {
        if (seenEffortGroups.has(idxHit.groupKey)) continue;
        seenEffortGroups.add(idxHit.groupKey);
        const efforts = [];
        for (const [ek, candidate] of idxHit.byEffort.entries()) {
          efforts.push({ effortKey: ek, effortLabel: formatEffortLabel(ek), option: candidate });
        }
        efforts.sort((a, b) => (EFFORT_ORDER[a.effortKey] || 99) - (EFFORT_ORDER[b.effortKey] || 99));
        const activeEff = efforts.find((e) => isOptionMatch(e.option, selectedModel));
        const effective = activeEff || efforts.find((e) => e.effortKey === 'medium') || efforts[0];
        const tagSource = efforts.find((e) => e.option && e.option.tagTitle)?.option || opt;
        rows.push({
          kind: 'effortGroup',
          key: idxHit.groupKey,
          baseName: parsed.baseName || idxHit.groupKey,
          subtitle: effective ? effective.effortLabel : '',
          iconUrl: (effective && effective.option.iconDetails && effective.option.iconDetails.uri) || (opt.iconDetails && opt.iconDetails.uri) || '',
          tagTitle: tagSource.tagTitle || '',
          tagDescription: tagSource.tagDescription || '',
          selected: Boolean(activeEff),
          disabled: Boolean(opt.disabled) && efforts.every((e) => e.option.disabled),
          efforts,
          effective,
        });
        continue;
      }

      if (!hideEffort && parsed.isEffort) {
        const famKey = `parsed:${parsed.baseName}`;
        if (seenEffortGroups.has(famKey)) continue;
        const siblings = rawOptions.filter((c) => {
          const p = parseVariantFromLabel(c && c.label);
          return p.isEffort && p.baseName === parsed.baseName;
        });
        if (siblings.length > 1) {
          seenEffortGroups.add(famKey);
          const efforts = siblings.map((c) => {
            const p = parseVariantFromLabel(c.label);
            return { effortKey: p.variantKey, effortLabel: formatEffortLabel(p.variantKey), option: c };
          });
          efforts.sort((a, b) => (EFFORT_ORDER[a.effortKey] || 99) - (EFFORT_ORDER[b.effortKey] || 99));
          const activeEff = efforts.find((e) => isOptionMatch(e.option, selectedModel));
          const effective = activeEff || efforts.find((e) => e.effortKey === 'medium') || efforts[0];
          const tagSource = efforts.find((e) => e.option && e.option.tagTitle)?.option || opt;
          rows.push({
            kind: 'effortGroup',
            key: famKey,
            baseName: parsed.baseName,
            subtitle: effective ? effective.effortLabel : '',
            iconUrl: (effective && effective.option.iconDetails && effective.option.iconDetails.uri) || (opt.iconDetails && opt.iconDetails.uri) || '',
            tagTitle: tagSource.tagTitle || '',
            tagDescription: tagSource.tagDescription || '',
            selected: Boolean(activeEff),
            disabled: efforts.every((e) => e.option.disabled),
            efforts,
            effective,
          });
          continue;
        }
      }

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
    if (typeof raw === 'number') {
      if (!Number.isFinite(raw) || raw <= 0) return NaN;
      return raw > 1e11 ? raw : raw * 1000;
    }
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
    const pad2 = (n) => String(n).padStart(2, '0');
    const clock = `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
    if (days > 0 || dt.getDate() !== new Date(now).getDate()) {
      const md = `${pad2(dt.getMonth() + 1)}/${pad2(dt.getDate())}`;
      return `${md} ${clock} (${eta})`;
    }
    return `${clock} (${eta})`;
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
    return {
      remaining: clamped,
      pct: Math.round(clamped * 100),
      resetAt: rawReset || null,
      disabled: false,
    };
  }

  function classifyUsageFamily(g) {
    if (!g || typeof g !== 'object') return '';
    const w = g.windows || {};
    const hay = [
      g.id, g.groupId, g.name, g.label, g.displayName,
      w['5h'] && w['5h'].id, w.weekly && w.weekly.id,
      g.fiveHour && g.fiveHour.id, g.weekly && g.weekly.id,
    ].filter(Boolean).join(' ');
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
      const snap = win.__agPrismTelemetry && typeof win.__agPrismTelemetry.getLatestSnapshot === 'function'
        ? win.__agPrismTelemetry.getLatestSnapshot()
        : null;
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

    if (teleGroups && teleGroups.length) {
      const byFam = new Map();
      for (let i = 0; i < teleGroups.length; i++) {
        const g = teleGroups[i];
        const fam = classifyUsageFamily(g);
        if (fam !== 'Gemini' && fam !== 'Claude') continue;
        const w5 = normalizeTelemetryWindow((g.windows && g.windows['5h']) || g.fiveHour, now);
        const w7 = normalizeTelemetryWindow((g.windows && g.windows.weekly) || g.weekly, now);
        const windows = [];
        if (w5) {
          windows.push({
            label: '5h',
            pct: w5.pct,
            remainingFraction: w5.remaining,
            resetText: w5.resetAt ? formatResetSubtext(w5.resetAt, isZh, now) : '',
            disabled: w5.disabled,
          });
        }
        if (w7) {
          windows.push({
            label: '7d',
            pct: w7.pct,
            remainingFraction: w7.remaining,
            resetText: w7.resetAt ? formatResetSubtext(w7.resetAt, isZh, now) : '',
            disabled: w7.disabled,
          });
        }
        if (!windows.length) continue;
        if (!byFam.has(fam)) byFam.set(fam, { title: fam, windows });
      }
      const ordered = [];
      if (byFam.has('Gemini')) ordered.push(byFam.get('Gemini'));
      if (byFam.has('Claude')) ordered.push(byFam.get('Claude'));
      if (ordered.length) return ordered;
    }

    // Fallback when Prism telemetry has not populated yet: still keep ONLY Gemini & Claude, zero model names
    const opts = Array.isArray(ctx && ctx.modelOptions) ? ctx.modelOptions : [];
    const fb = new Map();
    for (let i = 0; i < opts.length; i++) {
      const opt = opts[i];
      if (!opt || !opt.quotaInfo || typeof opt.quotaInfo.remainingFraction !== 'number') continue;
      const mid = String(opt.modelId || '');
      const lbl = String(opt.label || '');
      const fam = (/^gemini/i.test(lbl) || /^gemini/i.test(mid)) ? 'Gemini' : (/^claude/i.test(lbl) || /^claude/i.test(mid)) ? 'Claude' : '';
      if (!fam || fb.has(fam)) continue;
      const frac = Math.max(0, Math.min(1, opt.quotaInfo.remainingFraction));
      const resetSec = opt.quotaInfo.resetTime && opt.quotaInfo.resetTime.seconds ? String(opt.quotaInfo.resetTime.seconds) : '';
      fb.set(fam, {
        title: fam,
        windows: [{
          label: '5h',
          pct: Math.round(frac * 100),
          remainingFraction: frac,
          resetText: resetSec ? formatResetSubtext(resetSec, isZh, now) : '',
          disabled: Boolean(opt.disabled),
        }],
      });
    }
    const out = [];
    if (fb.has('Gemini')) out.push(fb.get('Gemini'));
    if (fb.has('Claude')) out.push(fb.get('Claude'));
    return out;
  }

  function isCompletedAssistantStep(step) {
    if (!step || !step.step) return false;
    const c = step.step.case;
    const v = step.step.value || {};
    if (c === 'notifyUser') return true;
    if (c !== 'plannerResponse') return false;
    if (Array.isArray(v.toolCalls) && v.toolCalls.length > 0) return false;
    const txt = String(v.response || v.modifiedResponse || '').trim();
    return txt.length > 0;
  }

  function classifyMidRunTurnSteps(steps) {
    const midRun = new Set();
    if (!Array.isArray(steps) || !steps.length) return midRun;
    for (let i = 0; i < steps.length; i++) {
      const st = steps[i];
      if (!st || !st.step || st.step.case !== 'userInput') continue;
      const metaIdx = st.metadata && st.metadata.sourceTrajectoryStepInfo && st.metadata.sourceTrajectoryStepInfo.stepIndex;
      const absIdx = typeof metaIdx === 'number' ? metaIdx : i;
      if (absIdx === 0) continue;
      const val = st.step.value || {};
      if (val.isQueuedMessage === true) {
        midRun.add(absIdx);
        continue;
      }
      if (i > 0) {
        const prev = steps[i - 1];
        if (!isCompletedAssistantStep(prev)) {
          midRun.add(absIdx);
        }
      }
    }
    return midRun;
  }

  function buildQuotaRingSvg(fraction, disabled) {
    const f = Math.max(0, Math.min(1, Number(fraction) || 0));
    const r = 5.5;
    const c = 2 * Math.PI * r;
    const dash = (c * f).toFixed(2);
    const color = disabled || f <= 0.15 ? '#DC2626' : f <= 0.35 ? '#D97706' : 'var(--ag-cs-accent, var(--primary, #2563EB))';
    return (
      '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style="flex:0 0 14px;transform:rotate(-90deg);">' +
      `<circle cx="7" cy="7" r="${r}" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.8"/>` +
      `<circle cx="7" cy="7" r="${r}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="${dash} ${c.toFixed(2)}"/>` +
      '</svg>'
    );
  }

  function invokeSelection(ctx, opt) {
    if (!ctx || !opt || opt.disabled) return false;
    try {
      if (typeof ctx.setSelectedModel === 'function') {
        ctx.setSelectedModel(opt);
        return true;
      }
    } catch {}
    try {
      if (typeof ctx.setModelConfigByLabelForConversation === 'function' && ctx.conversationId !== undefined) {
        ctx.setModelConfigByLabelForConversation(opt.label, ctx.conversationId, true);
        return true;
      }
    } catch {}
    try {
      if (typeof ctx.setCurrentModelConfigByLabel === 'function') {
        ctx.setCurrentModelConfigByLabel(opt.label);
        return true;
      }
    } catch {}
    return false;
  }

  function isTriggerDisabled(trig) {
    if (!trig) return true;
    if (trig.disabled) return true;
    const ad = trig.getAttribute && trig.getAttribute('aria-disabled');
    if (ad === 'true') return true;
    const dd = trig.getAttribute && trig.getAttribute('data-disabled');
    if (dd === '' || dd === 'true') return true;
    return false;
  }

  function detectZhLocale(doc) {
    try {
      const html = doc && doc.documentElement;
      const lang = String(
        (html && (html.getAttribute('data-ag-cs-lang') || html.getAttribute('lang'))) ||
        (typeof navigator !== 'undefined' && navigator.language) ||
        ''
      ).toLowerCase();
      if (lang.startsWith('zh')) return true;
      if (doc && doc.title && /[\u4e00-\u9fff]/.test(doc.title)) return true;
    } catch {}
    return false;
  }

  function translateTag(tagTitle, isZh) {
    if (!tagTitle) return '';
    if (isZh && /^new$/i.test(String(tagTitle).trim())) return '新';
    return String(tagTitle);
  }

  function mountFastModelPicker(options) {
    const opts = options || {};
    const doc = opts.doc || (typeof document !== 'undefined' ? document : null);
    const win = opts.root || (typeof window !== 'undefined' ? window : globalThis);
    if (!doc || !win) {
      return { destroy() {}, sync() {}, isOpen: () => false, getStatus: () => ({ status: 'unavailable', version: VERSION }) };
    }

    let destroyed = false;
    let enabled = true;
    let popupEl = null;
    let sub1El = null;
    let sub2El = null;
    let activeTrigger = null;
    let activeCtx = null;
    let mainRows = [];
    let hiMainIdx = -1;
    let openSub1Key = '';
    let openSub2Key = '';
    let closeTimer = 0;
    let sub1HoverTimer = 0;
    let sub1LeaveTimer = 0;
    let sub2LeaveTimer = 0;
    let gesture = null;
    let postUpSupUntil = 0;
    let postUpSupTrig = null;
    let periodicModeOff = false;
    let openCount = 0;
    let lastOpenMs = 0;
    let lastCloseMs = 0;

    function ensureStyle() {
      if (!doc || !doc.head) return;
      let st = doc.getElementById(STYLE_ID);
      if (!st) {
        st = doc.createElement('style');
        st.id = STYLE_ID;
        st.setAttribute('data-ag-prism-fmp', '1');
        st.textContent = CSS_TEXT;
        doc.head.appendChild(st);
      } else if (st.textContent !== CSS_TEXT) {
        st.textContent = CSS_TEXT;
      }
    }

    function clearTimer(t) {
      if (t) {
        try { win.clearTimeout(t); } catch {}
      }
      return 0;
    }

    function setHostMenuFlag() {
      // Intentionally avoid mutating <html> or trigger attributes on open/close:
      // attribute writes on <html> invalidate style across the full 8,000+ node DOM tree (~50-95 ms).
    }

    function positionMainPopup(el, trig) {
      if (!el || !trig) return;
      const tr = trig.getBoundingClientRect();
      const vw = win.innerWidth || 1280;
      const vh = win.innerHeight || 800;
      const rect = el.getBoundingClientRect();
      const pw = rect.width || 300;
      const ph = rect.height || 260;

      const spaceAbove = tr.top - 10;
      const spaceBelow = vh - tr.bottom - 10;
      const openAbove = spaceAbove >= ph || spaceAbove >= spaceBelow;

      let top = openAbove ? tr.top - ph - 6 : tr.bottom + 6;
      top = Math.max(8, Math.min(vh - ph - 8, top));

      let left = tr.left;
      if (left + pw > vw - 8) left = vw - pw - 8;
      if (left < 8) left = 8;

      const originX = Math.max(12, Math.min(pw - 12, tr.left + tr.width / 2 - left));
      const originY = openAbove ? '100%' : '0%';
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
      el.style.setProperty('--fmp-origin', `${Math.round(originX)}px ${originY}`);
    }

    function positionSubPopup(subEl, anchorRow, parentPopup) {
      if (!subEl || !anchorRow) return;
      const ar = anchorRow.getBoundingClientRect();
      const pr = parentPopup ? parentPopup.getBoundingClientRect() : ar;
      const vw = win.innerWidth || 1280;
      const vh = win.innerHeight || 800;
      const sr = subEl.getBoundingClientRect();
      const sw = sr.width || 180;
      const sh = sr.height || 160;

      const gap = 6;
      const canRight = pr.right + gap + sw <= vw - 8;
      let left = canRight ? pr.right + gap : pr.left - gap - sw;
      if (left < 8) left = Math.max(8, vw - sw - 8);

      let top = ar.top - 5;
      if (top + sh > vh - 8) top = Math.max(8, vh - sh - 8);
      if (top < 8) top = 8;

      subEl.style.left = `${Math.round(left)}px`;
      subEl.style.top = `${Math.round(top)}px`;
      subEl.style.setProperty('--fmp-sub-dx', canRight ? '-4px' : '4px');
      subEl.style.setProperty('--fmp-sub-origin', canRight ? '0% 18%' : '100% 18%');
    }

    function removeSurfaceAnimated(el, immediate, durationMs) {
      if (!el) return;
      if (immediate) {
        try { el.remove(); } catch {}
        return;
      }
      el.classList.remove('is-open');
      el.classList.add('is-closing');
      let done = false;
      let fallbackTm = 0;
      const onEnd = (ev) => {
        if (ev && ev.target !== el) return;
        cleanup();
      };
      const cleanup = () => {
        if (done) return;
        done = true;
        fallbackTm = clearTimer(fallbackTm);
        try { el.removeEventListener('transitionend', onEnd); } catch {}
        try { el.remove(); } catch {}
      };
      el.addEventListener('transitionend', onEnd);
      fallbackTm = win.setTimeout(cleanup, (durationMs || SUB_CLOSE_MS) + 45);
    }

    function closeSub2(immediate) {
      sub2LeaveTimer = clearTimer(sub2LeaveTimer);
      if (!sub2El) {
        openSub2Key = '';
        return;
      }
      const el = sub2El;
      sub2El = null;
      openSub2Key = '';
      removeSurfaceAnimated(el, immediate, SUB_CLOSE_MS);
    }

    function closeSub1(immediate) {
      sub1HoverTimer = clearTimer(sub1HoverTimer);
      sub1LeaveTimer = clearTimer(sub1LeaveTimer);
      closeSub2(immediate);
      if (!sub1El) {
        openSub1Key = '';
        return;
      }
      const el = sub1El;
      sub1El = null;
      openSub1Key = '';
      removeSurfaceAnimated(el, immediate, SUB_CLOSE_MS);
      if (popupEl) {
        const rows = popupEl.querySelectorAll('.ag-fmp-row.is-hi');
        for (let i = 0; i < rows.length; i++) rows[i].classList.remove('is-hi');
      }
    }

    function isNodeInsideMenus(node) {
      if (!node) return false;
      if (popupEl && popupEl.contains(node)) return true;
      if (sub1El && sub1El.contains(node)) return true;
      if (sub2El && sub2El.contains(node)) return true;
      return false;
    }

    function closePopup(immediate) {
      const t0 = performance.now();
      closeTimer = clearTimer(closeTimer);
      sub1HoverTimer = clearTimer(sub1HoverTimer);
      sub1LeaveTimer = clearTimer(sub1LeaveTimer);
      sub2LeaveTimer = clearTimer(sub2LeaveTimer);
      closeSub1(Boolean(immediate));
      setHostMenuFlag(false);

      if (!popupEl) {
        activeTrigger = null;
        activeCtx = null;
        mainRows = [];
        hiMainIdx = -1;
        return;
      }

      const el = popupEl;
      popupEl = null;
      activeTrigger = null;
      activeCtx = null;
      mainRows = [];
      hiMainIdx = -1;

      if (immediate) {
        try { el.remove(); } catch {}
        lastCloseMs = performance.now() - t0;
        return;
      }

      el.classList.remove('is-open');
      el.classList.add('is-closing');
      let finished = false;
      const onEnd = (ev) => {
        if (ev && ev.target !== el) return;
        cleanup();
      };
      const cleanup = () => {
        if (finished) return;
        finished = true;
        closeTimer = clearTimer(closeTimer);
        try { el.removeEventListener('transitionend', onEnd); } catch {}
        try { el.remove(); } catch {}
      };
      el.addEventListener('transitionend', onEnd);
      closeTimer = win.setTimeout(cleanup, CLOSE_MS + 55);
      lastCloseMs = performance.now() - t0;
    }

    function createSurface(extraClass, testId) {
      const el = doc.createElement('div');
      el.className = `ag-fmp-surface ${extraClass}`;
      el.setAttribute('role', 'menu');
      el.setAttribute('data-ag-prism-fmp', '1');
      if (testId) el.setAttribute('data-testid', testId);
      return el;
    }

    function revealSurface(el) {
      void el.offsetWidth;
      win.requestAnimationFrame(() => {
        if (el.isConnected && !el.classList.contains('is-closing')) {
          el.classList.add('is-open');
        }
      });
    }

    function makeIconEl(iconUrl, reserveSlot) {
      if (iconUrl) {
        const img = doc.createElement('img');
        img.className = 'ag-fmp-ico';
        img.src = iconUrl;
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        img.draggable = false;
        img.referrerPolicy = 'no-referrer';
        img.width = 14;
        img.height = 14;
        return img;
      }
      if (reserveSlot) {
        const sp = doc.createElement('span');
        sp.className = 'ag-fmp-ico';
        sp.setAttribute('aria-hidden', 'true');
        return sp;
      }
      return null;
    }

    function makeBadgeEl(tagTitle, tagDescription, isZh) {
      const txt = translateTag(tagTitle, isZh);
      if (!txt) return null;
      const b = doc.createElement('span');
      b.className = 'ag-fmp-badge';
      if (tagDescription) b.title = tagDescription;
      const s = doc.createElement('span');
      s.textContent = txt;
      b.appendChild(s);
      b.insertAdjacentHTML('beforeend', SVG_INFO);
      return b;
    }

    function makeRightIndicator(selected, hasSub) {
      const right = doc.createElement('span');
      right.className = 'ag-fmp-right';
      if (selected) {
        const chk = doc.createElement('span');
        chk.className = 'ag-fmp-right-check';
        chk.innerHTML = SVG_CHECK;
        right.appendChild(chk);
      }
      if (hasSub) {
        const chv = doc.createElement('span');
        chv.className = 'ag-fmp-right-chev';
        chv.innerHTML = SVG_CHEVRON;
        right.appendChild(chv);
      }
      return right;
    }

    function openEffortSubmenu(rowData, rowEl, isZh) {
      if (openSub1Key === rowData.key && sub1El) return;
      closeSub1(true);
      openSub1Key = rowData.key;
      rowEl.classList.add('is-hi');

      const sub = createSurface('ag-fmp-sub', 'ag-fmp-effort-submenu');
      sub.addEventListener('pointerenter', () => { sub1LeaveTimer = clearTimer(sub1LeaveTimer); });
      sub.addEventListener('pointerleave', () => {
        sub1LeaveTimer = clearTimer(sub1LeaveTimer);
        sub1LeaveTimer = win.setTimeout(() => closeSub1(false), 140);
      });

      const hdr = doc.createElement('div');
      hdr.className = 'ag-fmp-sub-hdr';
      const title = doc.createElement('span');
      title.textContent = isZh ? '思考强度' : 'Thinking effort';
      const info = doc.createElement('span');
      info.className = 'ag-fmp-sub-hdr-info';
      info.title = isZh
        ? '控制模型回答前的推理时间与额度消耗。更高强度可提升复杂问题准确度，但响应更慢且消耗更多额度。'
        : 'Controls how much time and quota the model spends reasoning before responding. Higher effort improves accuracy on hard problems, at the cost of slower responses and higher quota use.';
      info.innerHTML = SVG_INFO;
      hdr.appendChild(title);
      hdr.appendChild(info);
      sub.appendChild(hdr);

      const list = doc.createElement('div');
      list.className = 'ag-fmp-scroll';
      for (let i = 0; i < rowData.efforts.length; i++) {
        const ef = rowData.efforts[i];
        const isEffSel = rowData.selected && rowData.effective && rowData.effective.effortKey === ef.effortKey;
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'ag-fmp-row' + (isEffSel ? ' is-selected' : '') + (ef.option.disabled ? ' is-disabled' : '');
        btn.setAttribute('role', 'menuitemradio');
        btn.setAttribute('aria-checked', isEffSel ? 'true' : 'false');
        btn.disabled = Boolean(ef.option.disabled);

        const left = doc.createElement('span');
        left.className = 'ag-fmp-left';
        const nm = doc.createElement('span');
        nm.className = 'ag-fmp-name';
        nm.textContent = ef.effortLabel;
        left.appendChild(nm);
        btn.appendChild(left);
        if (isEffSel) btn.appendChild(makeRightIndicator(true, false));

        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (ef.option.disabled) return;
          invokeSelection(activeCtx, ef.option);
          closePopup(false);
        });
        list.appendChild(btn);
      }
      sub.appendChild(list);

      doc.body.appendChild(sub);
      sub1El = sub;
      positionSubPopup(sub, rowEl, popupEl);
      revealSurface(sub);
    }

    function openOrchPlannerEffortSubmenu(orchData, fam, famBtn) {
      const k2 = `${orchData.key}:${fam.key}`;
      if (openSub2Key === k2 && sub2El) return;
      closeSub2(true);
      openSub2Key = k2;

      const sub2 = createSurface('ag-fmp-sub ag-fmp-sub-l2', 'ag-fmp-orch-effort-submenu');
      sub2.addEventListener('pointerenter', () => {
        sub1LeaveTimer = clearTimer(sub1LeaveTimer);
        sub2LeaveTimer = clearTimer(sub2LeaveTimer);
      });
      sub2.addEventListener('pointerleave', () => {
        sub2LeaveTimer = clearTimer(sub2LeaveTimer);
        sub2LeaveTimer = win.setTimeout(() => closeSub2(false), 140);
      });

      const list = doc.createElement('div');
      list.className = 'ag-fmp-scroll';
      for (let i = 0; i < fam.efforts.length; i++) {
        const ef = fam.efforts[i];
        const isSel = fam.selected && fam.effective && fam.effective.effortKey === ef.effortKey;
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'ag-fmp-row' + (isSel ? ' is-selected' : '') + (ef.option.disabled ? ' is-disabled' : '');
        btn.setAttribute('role', 'menuitemradio');
        btn.setAttribute('aria-checked', isSel ? 'true' : 'false');
        btn.disabled = Boolean(ef.option.disabled);

        const left = doc.createElement('span');
        left.className = 'ag-fmp-left';
        const nm = doc.createElement('span');
        nm.className = 'ag-fmp-name';
        nm.textContent = ef.effortLabel;
        left.appendChild(nm);
        btn.appendChild(left);
        if (isSel) btn.appendChild(makeRightIndicator(true, false));

        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (ef.option.disabled) return;
          selectOrchestratorPlanner(orchData, ef.option);
        });
        list.appendChild(btn);
      }
      sub2.appendChild(list);

      doc.body.appendChild(sub2);
      sub2El = sub2;
      positionSubPopup(sub2, famBtn, sub1El);
      revealSurface(sub2);
    }

    function selectOrchestratorPlanner(orchData, plannerOpt) {
      try {
        if (activeCtx && activeCtx.orchestratorPick && typeof activeCtx.orchestratorPick.select === 'function') {
          const isDef = orchData.defaultPlanner && plannerOpt && plannerOpt.value === orchData.defaultPlanner.value;
          activeCtx.orchestratorPick.select(isDef ? 0 : plannerOpt.value);
        }
      } catch {}
      invokeSelection(activeCtx, orchData.keptRow);
      closePopup(false);
    }

    function openOrchestratorSubmenu(orchData, rowEl) {
      if (openSub1Key === orchData.key && sub1El) return;
      closeSub1(true);
      openSub1Key = orchData.key;
      rowEl.classList.add('is-hi');

      const sub = createSurface('ag-fmp-sub ag-fmp-sub-orch', 'ag-fmp-orch-submenu');
      sub.addEventListener('pointerenter', () => { sub1LeaveTimer = clearTimer(sub1LeaveTimer); });
      sub.addEventListener('pointerleave', () => {
        sub1LeaveTimer = clearTimer(sub1LeaveTimer);
        sub1LeaveTimer = win.setTimeout(() => {
          if (!sub2El || !sub2El.matches(':hover')) closeSub1(false);
        }, 150);
      });

      const list = doc.createElement('div');
      list.className = 'ag-fmp-scroll';
      const hasIcons = orchData.plannerFamilies.some((f) => Boolean(f.iconUrl));

      for (let i = 0; i < orchData.plannerFamilies.length; i++) {
        const fam = orchData.plannerFamilies[i];
        const hasSub2 = fam.kind === 'family' && fam.efforts && fam.efforts.length > 1;
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'ag-fmp-row' + (fam.selected ? ' is-selected' : '') + (hasSub2 ? ' has-sub' : '');
        btn.setAttribute('role', 'menuitem');

        const left = doc.createElement('span');
        left.className = 'ag-fmp-left';
        const ico = makeIconEl(fam.iconUrl, hasIcons);
        if (ico) left.appendChild(ico);
        const nm = doc.createElement('span');
        nm.className = 'ag-fmp-name';
        nm.textContent = fam.baseName;
        left.appendChild(nm);
        if (hasSub2 && fam.effective) {
          const sl = doc.createElement('span');
          sl.className = 'ag-fmp-sublabel';
          sl.textContent = fam.effective.effortLabel;
          left.appendChild(sl);
        }
        btn.appendChild(left);
        btn.appendChild(makeRightIndicator(fam.selected, hasSub2));

        btn.addEventListener('pointerenter', () => {
          sub2LeaveTimer = clearTimer(sub2LeaveTimer);
          if (hasSub2) openOrchPlannerEffortSubmenu(orchData, fam, btn);
          else closeSub2(false);
        });
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const targetOpt = hasSub2 ? (fam.effective && fam.effective.option) : fam.option;
          if (targetOpt) selectOrchestratorPlanner(orchData, targetOpt);
        });
        list.appendChild(btn);
      }
      sub.appendChild(list);

      doc.body.appendChild(sub);
      sub1El = sub;
      positionSubPopup(sub, rowEl, popupEl);
      revealSurface(sub);
    }

    function openUsageSubmenu(rowEl, isZh) {
      if (openSub1Key === '__usage__' && sub1El) return;
      closeSub1(true);
      openSub1Key = '__usage__';
      rowEl.classList.add('is-hi');

      const sub = createSurface('ag-fmp-sub ag-fmp-sub-usage', 'ag-fmp-usage-submenu');
      sub.addEventListener('pointerenter', () => { sub1LeaveTimer = clearTimer(sub1LeaveTimer); });
      sub.addEventListener('pointerleave', () => {
        sub1LeaveTimer = clearTimer(sub1LeaveTimer);
        sub1LeaveTimer = win.setTimeout(() => closeSub1(false), 150);
      });

      const hdr = doc.createElement('div');
      hdr.className = 'ag-fmp-sub-hdr';
      hdr.textContent = isZh ? '用量' : 'Usage';
      sub.appendChild(hdr);

      try {
        const lastQt = win.__agPrismMetricsLast && win.__agPrismMetricsLast.qg && win.__agPrismMetricsLast.qg.qt;
        if ((!lastQt || Date.now() - lastQt > 45000) && win.__agPrismTelemetry && typeof win.__agPrismTelemetry.refresh === 'function') {
          win.__agPrismTelemetry.refresh();
        }
      } catch {}

      const list = doc.createElement('div');
      list.className = 'ag-fmp-scroll ag-fmp-usage-list';
      const groups = buildUsageBuckets(activeCtx, isZh, Date.now(), win);
      if (!groups.length) {
        const emp = doc.createElement('div');
        emp.className = 'ag-fmp-usage-empty';
        emp.textContent = isZh ? '暂无可用额度信息' : 'No quota information available.';
        list.appendChild(emp);
      } else {
        for (let i = 0; i < groups.length; i++) {
          if (i > 0) {
            const sep = doc.createElement('div');
            sep.className = 'ag-fmp-usage-sep';
            list.appendChild(sep);
          }
          const grp = groups[i];
          const box = doc.createElement('div');
          box.className = 'ag-fmp-usage-group';

          const gt = doc.createElement('div');
          gt.className = 'ag-fmp-usage-gtitle';
          gt.textContent = grp.title;
          box.appendChild(gt);

          for (let j = 0; j < grp.windows.length; j++) {
            const w = grp.windows[j];
            const row = doc.createElement('div');
            row.className = 'ag-fmp-usage-wrow';

            const lbl = doc.createElement('span');
            lbl.className = 'ag-fmp-usage-wlbl';
            lbl.textContent = w.label;
            row.appendChild(lbl);

            const rst = doc.createElement('span');
            rst.className = 'ag-fmp-usage-reset';
            rst.textContent = w.resetText || (isZh ? '满额' : 'Full');
            row.appendChild(rst);

            const right = doc.createElement('span');
            right.className = 'ag-fmp-usage-right';
            const pct = doc.createElement('span');
            pct.className = 'ag-fmp-usage-pct' + (w.remainingFraction <= 0.15 ? ' is-crit' : w.remainingFraction <= 0.35 ? ' is-warn' : '');
            pct.textContent = `${w.pct}%`;
            right.appendChild(pct);
            right.insertAdjacentHTML('beforeend', buildQuotaRingSvg(w.remainingFraction, w.disabled));
            row.appendChild(right);

            box.appendChild(row);
          }
          list.appendChild(box);
        }
      }
      sub.appendChild(list);

      doc.body.appendChild(sub);
      sub1El = sub;
      positionSubPopup(sub, rowEl, popupEl);
      revealSurface(sub);
    }

    function openPopup(trig) {
      const t0 = performance.now();
      if (!enabled || destroyed || !trig || isTriggerDisabled(trig)) return false;

      if (popupEl && activeTrigger === trig) {
        closePopup(false);
        return true;
      }

      const ctx = readModelSelectorContext(trig);
      if (!ctx || !ctx.modelOptions || !ctx.modelOptions.length) return false;
      if (ctx.locked) return false;

      ensureStyle();
      closePopup(true);

      activeTrigger = trig;
      activeCtx = ctx;
      mainRows = buildMainMenuModel(ctx);
      hiMainIdx = mainRows.findIndex((r) => r.selected);

      const isZh = detectZhLocale(doc);
      const hasAnyIcons = ctx.hasModelIcons && mainRows.some((r) => Boolean(r.iconUrl));

      const el = createSurface('ag-fmp-main', 'ag-fmp-popup');
      const scroll = doc.createElement('div');
      scroll.className = 'ag-fmp-scroll';

      const hdr = doc.createElement('div');
      hdr.className = 'ag-fmp-hdr';
      hdr.setAttribute('data-testid', 'ag-fmp-header');
      hdr.textContent = isZh ? '模型' : 'Model';
      scroll.appendChild(hdr);

      const list = doc.createElement('div');
      list.className = 'ag-fmp-list';

      for (let i = 0; i < mainRows.length; i++) {
        const r = mainRows[i];
        const hasSub = r.kind === 'effortGroup' || r.kind === 'orchestrator';
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.className =
          'ag-fmp-row' +
          (r.selected ? ' is-selected' : '') +
          (r.disabled ? ' is-disabled' : '') +
          (hasSub ? ' has-sub' : '');
        btn.setAttribute('role', 'menuitem');
        btn.setAttribute('data-fmp-idx', String(i));
        if (hasSub) btn.setAttribute('aria-haspopup', 'menu');
        btn.disabled = Boolean(r.disabled);

        const left = doc.createElement('span');
        left.className = 'ag-fmp-left';

        const ico = makeIconEl(r.iconUrl, hasAnyIcons || r.reserveIconSlot);
        if (ico) left.appendChild(ico);

        const name = doc.createElement('span');
        name.className = 'ag-fmp-name' + (r.kind === 'orchestrator' ? ' is-shrink0' : '');
        name.textContent = r.baseName;
        left.appendChild(name);

        if (r.subtitle) {
          const subLbl = doc.createElement('span');
          subLbl.className = 'ag-fmp-sublabel' + (r.kind === 'orchestrator' ? ' is-trunc' : '');
          subLbl.textContent = r.subtitle;
          left.appendChild(subLbl);
        }

        if (r.tagTitle) {
          const badge = makeBadgeEl(r.tagTitle, r.tagDescription, isZh);
          if (badge) left.appendChild(badge);
        }

        btn.appendChild(left);
        if (r.selected || hasSub) {
          btn.appendChild(makeRightIndicator(r.selected, hasSub));
        }

        btn.addEventListener('pointerenter', () => {
          hiMainIdx = i;
          sub1LeaveTimer = clearTimer(sub1LeaveTimer);
          sub1HoverTimer = clearTimer(sub1HoverTimer);
          if (r.disabled) {
            closeSub1(false);
            return;
          }
          if (r.kind === 'effortGroup') {
            sub1HoverTimer = win.setTimeout(() => {
              if (popupEl) openEffortSubmenu(r, btn, isZh);
            }, openSub1Key ? 45 : 15);
          } else if (r.kind === 'orchestrator') {
            sub1HoverTimer = win.setTimeout(() => {
              if (popupEl) openOrchestratorSubmenu(r, btn);
            }, openSub1Key ? 45 : 15);
          } else {
            closeSub1(false);
          }
        });

        btn.addEventListener('pointerleave', () => {
          sub1HoverTimer = clearTimer(sub1HoverTimer);
          if (hasSub && openSub1Key === r.key) {
            sub1LeaveTimer = clearTimer(sub1LeaveTimer);
            sub1LeaveTimer = win.setTimeout(() => {
              if (!sub1El || !sub1El.matches(':hover')) closeSub1(false);
            }, 150);
          }
        });

        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (r.disabled) return;
          if (r.kind === 'effortGroup' && r.effective && r.effective.option) {
            invokeSelection(activeCtx, r.effective.option);
            closePopup(false);
          } else if (r.kind === 'orchestrator' && r.keptRow) {
            invokeSelection(activeCtx, r.keptRow);
            closePopup(false);
          } else if (r.kind === 'single' && r.option) {
            invokeSelection(activeCtx, r.option);
            closePopup(false);
          }
        });

        list.appendChild(btn);
      }

      scroll.appendChild(list);
      el.appendChild(scroll);

      if (!ctx.hidePlanAndUsage) {
        const sep = doc.createElement('div');
        sep.className = 'ag-fmp-sep';
        sep.setAttribute('role', 'separator');
        el.appendChild(sep);

        const usageBtn = doc.createElement('button');
        usageBtn.type = 'button';
        usageBtn.className = 'ag-fmp-row has-sub';
        usageBtn.setAttribute('role', 'menuitem');
        usageBtn.setAttribute('data-testid', 'ag-fmp-view-usage');
        usageBtn.setAttribute('aria-haspopup', 'menu');

        const uLeft = doc.createElement('span');
        uLeft.className = 'ag-fmp-left';
        uLeft.insertAdjacentHTML('beforeend', SVG_USAGE);
        const uTxt = doc.createElement('span');
        uTxt.className = 'ag-fmp-name';
        uTxt.textContent = isZh ? '查看用量明细' : 'View Usage';
        uLeft.appendChild(uTxt);
        usageBtn.appendChild(uLeft);
        usageBtn.appendChild(makeRightIndicator(false, true));

        usageBtn.addEventListener('pointerenter', () => {
          sub1LeaveTimer = clearTimer(sub1LeaveTimer);
          sub1HoverTimer = clearTimer(sub1HoverTimer);
          sub1HoverTimer = win.setTimeout(() => {
            if (popupEl) openUsageSubmenu(usageBtn, isZh);
          }, openSub1Key ? 45 : 15);
        });
        usageBtn.addEventListener('pointerleave', () => {
          sub1HoverTimer = clearTimer(sub1HoverTimer);
          if (openSub1Key === '__usage__') {
            sub1LeaveTimer = clearTimer(sub1LeaveTimer);
            sub1LeaveTimer = win.setTimeout(() => {
              if (!sub1El || !sub1El.matches(':hover')) closeSub1(false);
            }, 150);
          }
        });
        usageBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openUsageSubmenu(usageBtn, isZh);
        });

        el.appendChild(usageBtn);
      }

      doc.body.appendChild(el);
      popupEl = el;
      setHostMenuFlag(true);
      positionMainPopup(el, trig);
      revealSurface(el);

      openCount += 1;
      lastOpenMs = performance.now() - t0;
      return true;
    }

    function updateMainHighlight() {
      if (!popupEl) return;
      const btns = popupEl.querySelectorAll('.ag-fmp-row[data-fmp-idx]');
      for (let i = 0; i < btns.length; i++) {
        const idx = Number(btns[i].getAttribute('data-fmp-idx'));
        btns[i].classList.toggle('is-hi', idx === hiMainIdx);
      }
    }

    function matchTrigger(node) {
      if (!node) return null;
      const el = node.nodeType === 3 ? node.parentNode : node;
      return el && typeof el.closest === 'function' ? el.closest(TRIGGER_SEL) : null;
    }

    function isInsideTrigger(node, trig) {
      if (!node || !trig) return false;
      const el = node.nodeType === 3 ? node.parentNode : node;
      return el === trig || (typeof trig.contains === 'function' && trig.contains(el));
    }

    function resolvePeriodicPicker() {
      if (periodicModeOff) return null;
      const pp = win.__agPrismPeriodicPicker;
      if (pp && typeof pp.open === 'function') {
        const st = typeof pp.getStatus === 'function' ? pp.getStatus() : null;
        if (!st || (st.mode !== 'off' && st.status !== 'off' && st.status !== 'destroyed')) {
          return { mode: 'loaded', api: pp };
        }
      }
      const stub = win.__agPrismPeriodicStub;
      if (stub) {
        const st = typeof stub.getStatus === 'function' ? stub.getStatus() : null;
        if (!st || (st.mode !== 'off' && st.status !== 'off' && st.status !== 'destroyed')) {
          return { mode: 'stub', stub };
        }
      }
      return null;
    }

    function dismissNativeMenu(trig) {
      try {
        if (!doc.querySelector('[data-testid="model-selector-panel"]')) return;
        const ctx = readModelSelectorContext(trig || doc.querySelector(TRIGGER_SEL));
        if (ctx && typeof ctx.setIsOpen === 'function') ctx.setIsOpen(false);
      } catch {}
    }

    function removeHoldRing(ring) {
      if (ring) {
        try {
          if (typeof ring.remove === 'function') ring.remove();
          else {
            if (ring.raf && win.cancelAnimationFrame) win.cancelAnimationFrame(ring.raf);
            if (ring.el && ring.el.remove) ring.el.remove();
          }
        } catch {}
      }
      try {
        const leftover = doc.querySelectorAll('.ag-pp-hold-ring');
        for (let i = 0; i < leftover.length; i++) leftover[i].remove();
      } catch {}
    }

    function spawnPeriodicHoldRing(trig) {
      try {
        const sy = win.__agPeriodic2dView && win.__agPeriodic2dView.__sync;
        const sty = win.__agPeriodic2dStyle;
        if (sy && typeof sy.spawnHoldRing === 'function' && sty) {
          const reqRaf = typeof win.requestAnimationFrame === 'function' ? win.requestAnimationFrame.bind(win) : null;
          return sy.spawnHoldRing(doc, win, sty, trig, reqRaf, HOLD_OPEN_MS, HOLD_RING_MS);
        }
      } catch {}
      return null;
    }

    function cancelGesture(keepRingCleanup) {
      const g = gesture;
      gesture = null;
      if (!g) return null;
      g.ringTm = clearTimer(g.ringTm);
      g.holdTm = clearTimer(g.holdTm);
      if (keepRingCleanup !== false) removeHoldRing(g.ring);
      g.ring = null;
      return g;
    }

    function openOrTogglePeriodic(trig, downAt) {
      closePopup(true);
      dismissNativeMenu(trig);
      const pp = resolvePeriodicPicker();
      if (!pp) return false;
      if (pp.mode === 'loaded') {
        try {
          if (typeof pp.api.isOpen === 'function' && pp.api.isOpen()) {
            pp.api.close();
          } else {
            pp.api.open(trig);
          }
          return true;
        } catch {
          return false;
        }
      }
      if (pp.mode === 'stub') {
        try {
          win.__agPeriodicPendingOpen = { trigger: trig, pointerDownAt: downAt || Date.now(), autoOpen: true };
          if (typeof win.__agPrismSetting === 'function') {
            win.__agPrismSetting('{"action":"request-periodic-picker","reason":"pointerdown"}');
          }
          return true;
        } catch {
          return false;
        }
      }
      return false;
    }

    function armPostUpSuppression(trig) {
      postUpSupUntil = Date.now() + POST_UP_SUP_MS;
      postUpSupTrig = trig || null;
    }

    function onWindowPointerDown(ev) {
      if (!enabled || destroyed) return;
      if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;

      const target = ev.target;
      if (isNodeInsideMenus(target)) return;

      const trig = matchTrigger(target);
      if (!trig) {
        if (popupEl) closePopup(false);
        return;
      }

      // Completely block native Base UI & duplicate document listeners on the trigger
      ev.preventDefault();
      ev.stopImmediatePropagation();

      if (isTriggerDisabled(trig)) return;

      cancelGesture();
      const wasOpen = Boolean(popupEl);
      if (wasOpen) closePopup(false);

      const sx = Number(ev.clientX) || 0;
      const sy = Number(ev.clientY) || 0;
      const downAt = Date.now();
      const pp = resolvePeriodicPicker();

      if (!pp) {
        const opened = !wasOpen ? openPopup(trig) : false;
        gesture = {
          trig,
          pid: ev.pointerId,
          sx,
          sy,
          downAt,
          drifted: false,
          longPressed: false,
          openedOnDown: opened,
          wasOpen,
          ringTm: 0,
          holdTm: 0,
          ring: null,
        };
        return;
      }

      if (pp.mode === 'stub' && typeof win.__agPrismSetting === 'function') {
        try {
          win.__agPrismSetting('{"action":"request-periodic-picker","reason":"pointerdown"}');
        } catch {}
      }

      const st = {
        trig,
        pid: ev.pointerId,
        sx,
        sy,
        downAt,
        drifted: false,
        longPressed: false,
        openedOnDown: false,
        wasOpen,
        ringTm: 0,
        holdTm: 0,
        ring: null,
      };
      gesture = st;

      st.ringTm = win.setTimeout(() => {
        if (gesture !== st || destroyed || isTriggerDisabled(trig)) return;
        st.ringTm = 0;
        st.ring = spawnPeriodicHoldRing(trig);
      }, HOLD_RING_MS);

      st.holdTm = win.setTimeout(() => {
        if (gesture !== st || destroyed || isTriggerDisabled(trig)) return;
        st.holdTm = 0;
        st.longPressed = true;
        removeHoldRing(st.ring);
        st.ring = null;
        armPostUpSuppression(trig);
        openOrTogglePeriodic(trig, st.downAt);
      }, HOLD_OPEN_MS);
    }

    function onWindowPointerMove(ev) {
      if (!gesture || destroyed || gesture.longPressed || gesture.drifted) return;
      const mx = Number(ev.clientX) || 0;
      const my = Number(ev.clientY) || 0;
      const dx = mx - gesture.sx;
      const dy = my - gesture.sy;
      if (dx * dx + dy * dy >= HOLD_DRIFT_SQ) {
        gesture.drifted = true;
        gesture.ringTm = clearTimer(gesture.ringTm);
        gesture.holdTm = clearTimer(gesture.holdTm);
        removeHoldRing(gesture.ring);
        gesture.ring = null;
      }
    }

    function onWindowPointerUp(ev) {
      if (!enabled || destroyed) return;
      if (ev.button !== undefined && ev.button !== 0) return;

      const trigTarget = matchTrigger(ev.target);
      if (!gesture) {
        if (trigTarget) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
        }
        return;
      }

      const g = cancelGesture();
      armPostUpSuppression(g.trig);
      if (trigTarget || isInsideTrigger(ev.target, g.trig)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }

      if (ev.type === 'pointerup' && !g.longPressed && !g.openedOnDown && !g.wasOpen) {
        const inBtn = isInsideTrigger(ev.target, g.trig);
        if (!g.drifted || inBtn) {
          const pp = resolvePeriodicPicker();
          if (pp && pp.mode === 'loaded' && typeof pp.api.isOpen === 'function' && pp.api.isOpen()) {
            try { pp.api.close(true); } catch {}
          }
          dismissNativeMenu(g.trig);
          openPopup(g.trig);
        }
      }
    }

    function onWindowPointerCancel() {
      const g = cancelGesture();
      if (g) armPostUpSuppression(g.trig);
    }

    function onWindowNativeClickBlocker(ev) {
      if (!enabled || destroyed) return;
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      if (ev.button !== undefined && ev.button !== 0) return;

      const trig = matchTrigger(ev.target);
      if (!trig) {
        if (postUpSupUntil && Date.now() <= postUpSupUntil && isInsideTrigger(ev.target, postUpSupTrig)) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
        }
        return;
      }

      // Unconditionally block native Base UI from ever receiving mousedown/mouseup/click on the trigger
      ev.preventDefault();
      ev.stopImmediatePropagation();

      // Handle keyboard-synthesized click (Enter/Space on focused trigger button)
      if (ev.type === 'click' && ev.detail === 0 && !gesture && (!postUpSupUntil || Date.now() > postUpSupUntil)) {
        if (!isTriggerDisabled(trig)) openPopup(trig);
      }
    }

    function onWindowKeyDown(ev) {
      if (destroyed) return;
      if (!popupEl) {
        if (enabled && (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) {
          const trig = matchTrigger(ev.target);
          if (trig && !isTriggerDisabled(trig)) {
            ev.preventDefault();
            ev.stopImmediatePropagation();
            openPopup(trig);
          }
        }
        return;
      }
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        if (sub2El) closeSub2(false);
        else if (sub1El) closeSub1(false);
        else closePopup(false);
        return;
      }
      if (!mainRows.length) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const delta = ev.key === 'ArrowDown' ? 1 : -1;
        hiMainIdx = (hiMainIdx + delta + mainRows.length) % mainRows.length;
        updateMainHighlight();
        return;
      }
      if (ev.key === 'ArrowRight') {
        const r = mainRows[hiMainIdx];
        const btn = popupEl.querySelector(`.ag-fmp-row[data-fmp-idx="${hiMainIdx}"]`);
        if (r && btn) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          const isZh = detectZhLocale(doc);
          if (r.kind === 'effortGroup') openEffortSubmenu(r, btn, isZh);
          else if (r.kind === 'orchestrator') openOrchestratorSubmenu(r, btn);
        }
        return;
      }
      if (ev.key === 'ArrowLeft') {
        if (sub2El) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          closeSub2(false);
        } else if (sub1El) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          closeSub1(false);
        }
        return;
      }
      if (ev.key === 'Enter') {
        const r = mainRows[hiMainIdx];
        if (r && !r.disabled) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          if (r.kind === 'effortGroup' && r.effective && r.effective.option) {
            invokeSelection(activeCtx, r.effective.option);
            closePopup(false);
          } else if (r.kind === 'orchestrator' && r.keptRow) {
            invokeSelection(activeCtx, r.keptRow);
            closePopup(false);
          } else if (r.kind === 'single' && r.option) {
            invokeSelection(activeCtx, r.option);
            closePopup(false);
          }
        }
      }
    }

    function onWindowResize() {
      if (!popupEl || !activeTrigger) return;
      positionMainPopup(popupEl, activeTrigger);
    }

    function stripTriggerTooltip(trig) {
      if (!trig || typeof trig.getAttribute !== 'function') return;
      try {
        const tid = trig.getAttribute('data-tooltip-id');
        if (tid !== null) {
          if (!trig._agFmpOrigTip) trig._agFmpOrigTip = {};
          trig._agFmpOrigTip.id = tid;
          trig.removeAttribute('data-tooltip-id');
        }
        const tct = trig.getAttribute('data-tooltip-content');
        if (tct !== null) {
          if (!trig._agFmpOrigTip) trig._agFmpOrigTip = {};
          trig._agFmpOrigTip.content = tct;
          trig.removeAttribute('data-tooltip-content');
        }
        const ttl = trig.getAttribute('title');
        if (ttl !== null) {
          if (!trig._agFmpOrigTip) trig._agFmpOrigTip = {};
          trig._agFmpOrigTip.title = ttl;
          trig.removeAttribute('title');
        }
      } catch {}
    }

    function stripAllTriggerTooltips() {
      try {
        const nodes = doc.querySelectorAll(TRIGGER_SEL);
        for (let i = 0; i < nodes.length; i++) stripTriggerTooltip(nodes[i]);
      } catch {}
    }

    function restoreAllTriggerTooltips() {
      try {
        const nodes = doc.querySelectorAll(TRIGGER_SEL);
        for (let i = 0; i < nodes.length; i++) {
          const trig = nodes[i];
          const orig = trig && trig._agFmpOrigTip;
          if (!orig) continue;
          if (orig.id !== undefined) trig.setAttribute('data-tooltip-id', orig.id);
          if (orig.content !== undefined) trig.setAttribute('data-tooltip-content', orig.content);
          if (orig.title !== undefined) trig.setAttribute('title', orig.title);
          delete trig._agFmpOrigTip;
        }
      } catch {}
    }

    function onWindowTriggerHoverGuard(ev) {
      if (!enabled || destroyed) return;
      const trig = matchTrigger(ev.target);
      if (!trig) return;
      stripTriggerTooltip(trig);
      ev.stopImmediatePropagation();
    }

    // ── Left Navigation Dots Filter (Complete Standalone Turns Only) & KaTeX Self-Heal ──
    const navCache = new Map(); // convId -> { turnCount, midRun: Set<number>, fetching: boolean }
    let navTimer = 0;
    let navPollTimer = 0;
    let navObs = null;
    let observedNavEl = null;
    let katexHealTried = false;

    function readNavFiberContext(navEl) {
      const start = getReactFiber(navEl);
      if (!start) return null;
      let h0d = null;
      let navCtx = null;
      let trajClient = null;
      for (let f = start, s = 0; f && s < 240; f = f.return, s++) {
        const p = f.memoizedProps;
        if (!navCtx && p && p.value && typeof p.value === 'object' && Array.isArray(p.value.turns)) {
          navCtx = p.value;
        }
        if (!h0d && f.type && f.type.name === 'H0d' && p && Array.isArray(p.turns)) {
          h0d = p;
        }
        if (!trajClient && p && p.value && typeof p.value === 'object' && typeof p.value.getCascadeTrajectory === 'function') {
          trajClient = p.value;
        }
        if (h0d && navCtx && trajClient) break;
      }
      return h0d ? { h0d, navCtx, trajClient } : null;
    }

    function applyNavDotVisibility(navEl, turns, activeIndex, midRunSet) {
      if (!navEl || !Array.isArray(turns)) return;
      const btns = navEl.querySelectorAll('[data-testid="conversation-navigator-turn"]');
      const visibleIndices = [];
      const btnByIdx = new Map();
      for (let i = 0; i < btns.length; i++) {
        const btn = btns[i];
        const idx = Number(btn.getAttribute('data-turn-index'));
        if (!Number.isFinite(idx)) continue;
        btnByIdx.set(idx, btn);
        const turn = turns[idx];
        const isHidden = Boolean(turn && midRunSet && midRunSet.has(turn.startStepIndex));
        const slot = btn.parentElement && btn.parentElement.childElementCount === 1 ? btn.parentElement : btn;
        if (isHidden) {
          slot.setAttribute('data-ag-nav-midrun-hidden', '1');
        } else {
          slot.removeAttribute('data-ag-nav-midrun-hidden');
          visibleIndices.push(idx);
        }
        btn.removeAttribute('data-ag-nav-proxy-active');
      }
      if (typeof activeIndex === 'number' && Number.isFinite(activeIndex)) {
        const activeTurn = turns[activeIndex];
        if (activeTurn && midRunSet && midRunSet.has(activeTurn.startStepIndex)) {
          let proxyIdx = -1;
          for (let i = visibleIndices.length - 1; i >= 0; i--) {
            if (visibleIndices[i] < activeIndex) {
              proxyIdx = visibleIndices[i];
              break;
            }
          }
          if (proxyIdx >= 0 && btnByIdx.has(proxyIdx)) {
            btnByIdx.get(proxyIdx).setAttribute('data-ag-nav-proxy-active', '1');
          }
        }
      }
    }

    function clearNavDotFiltering() {
      try {
        const hidden = doc.querySelectorAll('[data-ag-nav-midrun-hidden="1"]');
        for (let i = 0; i < hidden.length; i++) hidden[i].removeAttribute('data-ag-nav-midrun-hidden');
        const proxy = doc.querySelectorAll('[data-ag-nav-proxy-active="1"]');
        for (let i = 0; i < proxy.length; i++) proxy[i].removeAttribute('data-ag-nav-proxy-active');
      } catch {}
    }

    function ensureKatexStylesheet() {
      if (katexHealTried || destroyed || !doc || !win.CSSStyleSheet) return;
      try {
        const mml = doc.querySelector('.katex .katex-mathml');
        if (!mml) return;
        const pos = win.getComputedStyle && win.getComputedStyle(mml).position;
        if (pos === 'absolute') {
          katexHealTried = true;
          return;
        }
        katexHealTried = true;
        const scripts = doc.querySelectorAll('script[src]');
        for (let i = 0; i < scripts.length; i++) {
          const src = scripts[i].src;
          if (!src || !/main\.js/i.test(src)) continue;
          if (typeof win.fetch !== 'function') break;
          win.fetch(src).then((r) => r.text()).then((txt) => {
            if (destroyed) return;
            const idx = txt.indexOf("h.replaceSync('/**");
            if (idx < 0) return;
            const qOpen = txt.indexOf("'", idx);
            let p = qOpen + 1;
            let raw = '';
            while (p < txt.length) {
              const ch = txt[p];
              if (ch === '\\') {
                const nxt = txt[p + 1];
                if (nxt === 'n') raw += '\n';
                else if (nxt === 't') raw += '\t';
                else if (nxt === 'r') raw += '\r';
                else raw += nxt;
                p += 2;
                continue;
              }
              if (ch === "'") break;
              raw += ch;
              p++;
            }
            if (raw.includes('.katex-mathml') && raw.length > 10000 && doc.adoptedStyleSheets) {
              const sh = new win.CSSStyleSheet();
              sh.replaceSync(raw);
              sh.__agKatexRestored = 1;
              doc.adoptedStyleSheets = Array.from(doc.adoptedStyleSheets).concat(sh);
            }
          }).catch(() => {});
          break;
        }
      } catch {}
    }

    function syncConversationNavigators() {
      if (destroyed || !enabled) return;
      ensureKatexStylesheet();
      let navs;
      try {
        navs = doc.querySelectorAll('[data-testid="conversation-navigator"]');
      } catch {
        return;
      }
      if (!navs || !navs.length) return;

      const primaryNav = navs[0];
      if (primaryNav !== observedNavEl && typeof win.MutationObserver === 'function') {
        if (navObs) { try { navObs.disconnect(); } catch {} navObs = null; }
        observedNavEl = primaryNav;
        try {
          navObs = new win.MutationObserver(() => scheduleNavSync(90));
          navObs.observe(primaryNav, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current', 'data-active'] });
        } catch {}
      }

      for (let i = 0; i < navs.length; i++) {
        const navEl = navs[i];
        const ctx = readNavFiberContext(navEl);
        if (!ctx || !ctx.h0d) continue;
        const convId = String(ctx.h0d.conversationId || '');
        const turns = ctx.h0d.turns || [];
        const activeIdx = ctx.navCtx ? ctx.navCtx.activeIndex : undefined;
        if (!convId || !turns.length) continue;

        let entry = navCache.get(convId);
        if (!entry) {
          entry = { turnCount: -1, midRun: new Set(), fetching: false };
          navCache.set(convId, entry);
        }

        // Fast synchronous pass from currently mounted trajectorySlice.stepsInSlice
        const sliceSteps = ctx.h0d.trajectorySlice && ctx.h0d.trajectorySlice.stepsInSlice;
        if (Array.isArray(sliceSteps) && sliceSteps.length) {
          const liveMid = classifyMidRunTurnSteps(sliceSteps);
          for (const idx of liveMid) entry.midRun.add(idx);
        }

        applyNavDotVisibility(navEl, turns, activeIdx, entry.midRun);

        // Full trajectory pass (cached per convId + turnCount) so older historical turns also filter accurately
        if (entry.turnCount !== turns.length && !entry.fetching && ctx.trajClient && typeof ctx.trajClient.getCascadeTrajectory === 'function') {
          entry.fetching = true;
          const targetCount = turns.length;
          ctx.trajClient.getCascadeTrajectory({ cascadeId: convId }).then((res) => {
            entry.fetching = false;
            if (destroyed) return;
            const allSteps = (res && res.trajectory && res.trajectory.steps) || (res && res.steps) || [];
            if (allSteps.length) {
              entry.midRun = classifyMidRunTurnSteps(allSteps);
              entry.turnCount = targetCount;
              if (navEl.isConnected) {
                const fresh = readNavFiberContext(navEl);
                applyNavDotVisibility(
                  navEl,
                  (fresh && fresh.h0d && fresh.h0d.turns) || turns,
                  fresh && fresh.navCtx ? fresh.navCtx.activeIndex : activeIdx,
                  entry.midRun
                );
              }
            }
          }).catch(() => {
            entry.fetching = false;
          });
        }
      }
    }

    function scheduleNavSync(delayMs) {
      if (destroyed || !enabled) return;
      navTimer = clearTimer(navTimer);
      navTimer = win.setTimeout(() => {
        navTimer = 0;
        syncConversationNavigators();
      }, delayMs || 120);
    }

    function onWindowPopState() {
      scheduleNavSync(220);
    }

    function onWindowBlur() {
      cancelGesture();
      if (popupEl) closePopup(false);
    }

    ensureStyle();
    stripAllTriggerTooltips();
    scheduleNavSync(200);
    if (typeof win.setInterval === 'function') {
      navPollTimer = win.setInterval(() => {
        if (!destroyed && enabled) syncConversationNavigators();
      }, 2000);
    }
    win.addEventListener('pointerdown', onWindowPointerDown, true);
    win.addEventListener('pointermove', onWindowPointerMove, true);
    win.addEventListener('pointerup', onWindowPointerUp, true);
    win.addEventListener('pointercancel', onWindowPointerCancel, true);
    win.addEventListener('pointerenter', onWindowTriggerHoverGuard, true);
    win.addEventListener('pointerover', onWindowTriggerHoverGuard, true);
    win.addEventListener('mouseenter', onWindowTriggerHoverGuard, true);
    win.addEventListener('mouseover', onWindowTriggerHoverGuard, true);
    win.addEventListener('focusin', onWindowTriggerHoverGuard, true);
    win.addEventListener('mousedown', onWindowNativeClickBlocker, true);
    win.addEventListener('mouseup', onWindowNativeClickBlocker, true);
    win.addEventListener('click', onWindowNativeClickBlocker, true);
    win.addEventListener('keydown', onWindowKeyDown, true);
    win.addEventListener('resize', onWindowResize, { passive: true });
    win.addEventListener('popstate', onWindowPopState);
    win.addEventListener('blur', onWindowBlur);

    return {
      version: VERSION,
      sync(cfg) {
        if (destroyed) return;
        enabled = !(cfg && cfg.fastModelPicker === 'off');
        periodicModeOff = Boolean(cfg && (cfg.periodicModelPicker === 'off' || cfg.periodicModelPicker === false));
        if (enabled) {
          stripAllTriggerTooltips();
          scheduleNavSync(120);
        } else {
          cancelGesture();
          restoreAllTriggerTooltips();
          clearNavDotFiltering();
          if (popupEl) closePopup(true);
        }
      },
      syncNav() {
        syncConversationNavigators();
      },
      open(trig) {
        return openPopup(trig || doc.querySelector(TRIGGER_SEL));
      },
      close(immediate) {
        closePopup(Boolean(immediate));
      },
      isOpen() {
        return Boolean(popupEl);
      },
      getStatus() {
        return {
          status: destroyed ? 'destroyed' : enabled ? 'active' : 'disabled',
          version: VERSION,
          open: Boolean(popupEl),
          sub1Open: Boolean(sub1El),
          sub2Open: Boolean(sub2El),
          periodicLinked: Boolean(resolvePeriodicPicker()),
          openCount,
          lastOpenMs: Number(lastOpenMs.toFixed(2)),
          lastCloseMs: Number(lastCloseMs.toFixed(2)),
        };
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        cancelGesture();
        navTimer = clearTimer(navTimer);
        if (navPollTimer && typeof win.clearInterval === 'function') {
          try { win.clearInterval(navPollTimer); } catch {}
          navPollTimer = 0;
        }
        if (navObs) { try { navObs.disconnect(); } catch {} navObs = null; }
        observedNavEl = null;
        clearNavDotFiltering();
        closePopup(true);
        restoreAllTriggerTooltips();
        win.removeEventListener('pointerdown', onWindowPointerDown, true);
        win.removeEventListener('pointermove', onWindowPointerMove, true);
        win.removeEventListener('pointerup', onWindowPointerUp, true);
        win.removeEventListener('pointercancel', onWindowPointerCancel, true);
        win.removeEventListener('pointerenter', onWindowTriggerHoverGuard, true);
        win.removeEventListener('pointerover', onWindowTriggerHoverGuard, true);
        win.removeEventListener('mouseenter', onWindowTriggerHoverGuard, true);
        win.removeEventListener('mouseover', onWindowTriggerHoverGuard, true);
        win.removeEventListener('focusin', onWindowTriggerHoverGuard, true);
        win.removeEventListener('mousedown', onWindowNativeClickBlocker, true);
        win.removeEventListener('mouseup', onWindowNativeClickBlocker, true);
        win.removeEventListener('click', onWindowNativeClickBlocker, true);
        win.removeEventListener('keydown', onWindowKeyDown, true);
        win.removeEventListener('resize', onWindowResize);
        win.removeEventListener('popstate', onWindowPopState);
        win.removeEventListener('blur', onWindowBlur);
        try {
          const st = doc.getElementById(STYLE_ID);
          if (st) st.remove();
        } catch {}
      },
    };
  }

  return {
    version: VERSION,
    CSS_TEXT,
    mountFastModelPicker,
    readModelSelectorContext,
    buildMainMenuModel,
    buildPlannerFamilies,
    buildUsageBuckets,
    classifyMidRunTurnSteps,
    isCompletedAssistantStep,
    parseVariantFromLabel,
    formatEffortLabel,
    formatResetSubtext,
  };
});
