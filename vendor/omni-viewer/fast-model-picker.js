// Obsidian Prism — Native-Clone Zero-Lag Model Selector, Unified Usage & Complete-Turn Nav Filter
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const W = root || (typeof window !== 'undefined' ? window : globalThis);
  if (W) W.__agPrismFastModelPickerFactory = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const G_ROOT = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : {});
  const M = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./fast-model-picker-model.js')
    : (G_ROOT.__agPrismFastModelPickerModel || {});
  const {
    VERSION, STYLE_ID, TRIGGER_SEL, CLOSE_MS, SUB_CLOSE_MS, HOLD_RING_MS, HOLD_OPEN_MS, HOLD_DRIFT_SQ, POST_UP_SUP_MS,
    CSS_TEXT, createIconSvg, createQuotaRingSvg, readModelSelectorContext, buildMainMenuModel, buildPlannerFamilies,
    buildUsageBuckets, classifyMidRunTurnSteps, isCompletedAssistantStep, parseVariantFromLabel, formatEffortLabel,
    formatResetSubtext, invokeSelection, isTriggerDisabled, detectZhLocale, readNavFiberContext, applyNavDotVisibility,
  } = M;

  function mountFastModelPicker(options) {
    const opts = options || {};
    const doc = opts.doc || (typeof document !== 'undefined' ? document : null);
    const win = opts.root || (typeof window !== 'undefined' ? window : globalThis);
    if (!doc || !win) return { destroy() {}, sync() {}, isOpen: () => false, getStatus: () => ({ status: 'unavailable', version: VERSION }) };

    let destroyed = false, enabled = true, periodicModeOff = false;
    let popupEl = null, sub1El = null, sub2El = null;
    let activeTrigger = null, activeCtx = null, mainRows = [], hiMainIdx = -1;
    let openSub1Key = '', openSub2Key = '';
    let closeTimer = 0, sub1HoverTimer = 0, sub1LeaveTimer = 0, sub2LeaveTimer = 0;
    let gesture = null, postUpSupUntil = 0, openCount = 0, lastOpenMs = 0, lastCloseMs = 0;
    const navCache = new Map();
    const lastNavSig = new WeakMap();
    let navTimer = 0, navPollTimer = 0, navObs = null, observedNavEl = null;

    const clearTimer = (t) => { if (t) try { win.clearTimeout(t); } catch {} return 0; };
    const matchTrigger = (node) => { const el = node && (node.nodeType === 3 ? node.parentNode : node); return el && typeof el.closest === 'function' ? el.closest(TRIGGER_SEL) : null; };
    const isInsideTrigger = (node, trig) => { const el = node && (node.nodeType === 3 ? node.parentNode : node); return Boolean(el && trig && (el === trig || (typeof trig.contains === 'function' && trig.contains(el)))); };
    const isNodeInsideMenus = (node) => Boolean(node && ((popupEl && popupEl.contains(node)) || (sub1El && sub1El.contains(node)) || (sub2El && sub2El.contains(node))));

    function ensureStyle() {
      if (!doc || !doc.head) return;
      let st = doc.getElementById(STYLE_ID);
      if (!st) {
        st = doc.createElement('style');
        st.id = STYLE_ID;
        st.setAttribute('data-ag-prism-fmp', '1');
        st.textContent = CSS_TEXT;
        doc.head.appendChild(st);
      } else if (st.textContent !== CSS_TEXT) st.textContent = CSS_TEXT;
    }

    function positionMainPopup(el, trig) {
      if (!el || !trig) return;
      const tr = trig.getBoundingClientRect();
      const vw = win.innerWidth || 1280, vh = win.innerHeight || 800;
      const rect = el.getBoundingClientRect();
      const pw = rect.width || 300, ph = rect.height || 260;
      const openAbove = tr.top - 10 >= ph || tr.top - 10 >= vh - tr.bottom - 10;
      const top = Math.max(8, Math.min(vh - ph - 8, openAbove ? tr.top - ph - 6 : tr.bottom + 6));
      const left = Math.max(8, Math.min(vw - pw - 8, tr.left));
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
      el.style.setProperty('--fmp-origin', `${Math.round(Math.max(12, Math.min(pw - 12, tr.left + tr.width / 2 - left)))}px ${openAbove ? '100%' : '0%'}`);
    }

    function positionSubPopup(subEl, anchorRow, parentPopup) {
      if (!subEl || !anchorRow) return;
      const ar = anchorRow.getBoundingClientRect(), pr = parentPopup ? parentPopup.getBoundingClientRect() : ar;
      const vw = win.innerWidth || 1280, vh = win.innerHeight || 800;
      const sr = subEl.getBoundingClientRect();
      const sw = sr.width || 180, sh = sr.height || 160;
      const canRight = pr.right + 6 + sw <= vw - 8;
      const left = Math.max(8, canRight ? pr.right + 6 : Math.min(vw - sw - 8, pr.left - 6 - sw));
      const top = Math.max(8, Math.min(vh - sh - 8, ar.top - 5));
      subEl.style.left = `${Math.round(left)}px`;
      subEl.style.top = `${Math.round(top)}px`;
      subEl.style.setProperty('--fmp-sub-dx', canRight ? '-4px' : '4px');
      subEl.style.setProperty('--fmp-sub-origin', canRight ? '0% 18%' : '100% 18%');
    }

    function removeSurfaceAnimated(el, immediate, durationMs) {
      if (!el) return;
      if (immediate) { try { el.remove(); } catch {} return; }
      el.classList.remove('is-open');
      el.classList.add('is-closing');
      let done = false, fbTm = 0;
      const onEnd = (ev) => { if (!ev || ev.target === el) cleanup(); };
      const cleanup = () => {
        if (done) return;
        done = true;
        fbTm = clearTimer(fbTm);
        try { el.removeEventListener('transitionend', onEnd); el.remove(); } catch {}
      };
      el.addEventListener('transitionend', onEnd);
      fbTm = win.setTimeout(cleanup, (durationMs || SUB_CLOSE_MS) + 45);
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
      win.requestAnimationFrame(() => { if (el.isConnected && !el.classList.contains('is-closing')) el.classList.add('is-open'); });
    }

    function closeSub2(immediate) {
      sub2LeaveTimer = clearTimer(sub2LeaveTimer);
      openSub2Key = '';
      if (!sub2El) return;
      const el = sub2El; sub2El = null;
      removeSurfaceAnimated(el, immediate, SUB_CLOSE_MS);
    }

    function closeSub1(immediate) {
      sub1HoverTimer = clearTimer(sub1HoverTimer);
      sub1LeaveTimer = clearTimer(sub1LeaveTimer);
      closeSub2(immediate);
      openSub1Key = '';
      if (!sub1El) return;
      const el = sub1El; sub1El = null;
      removeSurfaceAnimated(el, immediate, SUB_CLOSE_MS);
      if (popupEl) popupEl.querySelectorAll('.ag-fmp-row.is-hi').forEach((r) => r.classList.remove('is-hi'));
    }

    function closePopup(immediate) {
      const t0 = performance.now();
      closeTimer = clearTimer(closeTimer);
      sub1HoverTimer = clearTimer(sub1HoverTimer);
      sub1LeaveTimer = clearTimer(sub1LeaveTimer);
      sub2LeaveTimer = clearTimer(sub2LeaveTimer);
      closeSub1(Boolean(immediate));
      activeTrigger = null; activeCtx = null; mainRows = []; hiMainIdx = -1;
      if (!popupEl) return;
      const el = popupEl; popupEl = null;
      removeSurfaceAnimated(el, Boolean(immediate), CLOSE_MS);
      lastCloseMs = performance.now() - t0;
    }

    function makeIconEl(iconUrl, reserveSlot) {
      if (iconUrl) {
        const img = doc.createElement('img');
        img.className = 'ag-fmp-ico'; img.src = iconUrl; img.alt = ''; img.draggable = false;
        img.referrerPolicy = 'no-referrer'; img.width = 14; img.height = 14;
        img.setAttribute('aria-hidden', 'true');
        return img;
      }
      if (!reserveSlot) return null;
      const sp = doc.createElement('span'); sp.className = 'ag-fmp-ico'; sp.setAttribute('aria-hidden', 'true');
      return sp;
    }

    function makeRightIndicator(selected, hasSub) {
      const right = doc.createElement('span'); right.className = 'ag-fmp-right';
      if (selected) { const c = doc.createElement('span'); c.className = 'ag-fmp-right-check'; const ico = createIconSvg(doc, 'check'); if (ico) c.appendChild(ico); right.appendChild(c); }
      if (hasSub) { const c = doc.createElement('span'); c.className = 'ag-fmp-right-chev'; const ico = createIconSvg(doc, 'chevron'); if (ico) c.appendChild(ico); right.appendChild(c); }
      return right;
    }

    function makeRowBtn({ label, subtitle, iconUrl, reserveIconSlot, tagTitle, tagDescription, isZh, selected, disabled, hasSub, shrink0, role, testId, onClick }) {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = `ag-fmp-row${selected ? ' is-selected' : ''}${disabled ? ' is-disabled' : ''}${hasSub ? ' has-sub' : ''}`;
      btn.setAttribute('role', role || 'menuitem');
      if (role === 'menuitemradio') btn.setAttribute('aria-checked', selected ? 'true' : 'false');
      if (hasSub) btn.setAttribute('aria-haspopup', 'menu');
      if (testId) btn.setAttribute('data-testid', testId);
      btn.disabled = Boolean(disabled);

      const left = doc.createElement('span'); left.className = 'ag-fmp-left';
      const ico = makeIconEl(iconUrl, reserveIconSlot);
      if (ico) left.appendChild(ico);
      const nm = doc.createElement('span');
      nm.className = `ag-fmp-name${shrink0 ? ' is-shrink0' : ''}`;
      nm.textContent = label;
      left.appendChild(nm);
      if (subtitle) {
        const sl = doc.createElement('span');
        sl.className = `ag-fmp-sublabel${shrink0 ? ' is-trunc' : ''}`;
        sl.textContent = subtitle;
        left.appendChild(sl);
      }
      if (tagTitle) {
        const txt = isZh && /^new$/i.test(String(tagTitle).trim()) ? '新' : String(tagTitle);
        const b = doc.createElement('span'); b.className = 'ag-fmp-badge';
        if (tagDescription) b.title = tagDescription;
        const s = doc.createElement('span'); s.textContent = txt;
        b.appendChild(s); const ico = createIconSvg(doc, 'info'); if (ico) b.appendChild(ico);
        left.appendChild(b);
      }
      btn.appendChild(left);
      if (selected || hasSub) btn.appendChild(makeRightIndicator(selected, hasSub));
      if (onClick) btn.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); if (!disabled) onClick(ev); });
      return btn;
    }

    function mountSub1(key, rowEl, extraClass, testId, buildContent) {
      if (openSub1Key === key && sub1El) return;
      closeSub1(true);
      openSub1Key = key;
      rowEl.classList.add('is-hi');
      const sub = createSurface(`ag-fmp-sub ${extraClass || ''}`.trim(), testId);
      sub.addEventListener('pointerenter', () => { sub1LeaveTimer = clearTimer(sub1LeaveTimer); });
      sub.addEventListener('pointerleave', () => {
        sub1LeaveTimer = clearTimer(sub1LeaveTimer);
        sub1LeaveTimer = win.setTimeout(() => { if (!sub2El || !sub2El.matches(':hover')) closeSub1(false); }, 150);
      });
      buildContent(sub);
      doc.body.appendChild(sub);
      sub1El = sub;
      positionSubPopup(sub, rowEl, popupEl);
      revealSurface(sub);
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

    function openEffortSubmenu(rowData, rowEl, isZh) {
      mountSub1(rowData.key, rowEl, '', 'ag-fmp-effort-submenu', (sub) => {
        const hdr = doc.createElement('div'); hdr.className = 'ag-fmp-sub-hdr';
        const t = doc.createElement('span'); t.textContent = isZh ? '思考强度' : 'Thinking effort';
        const info = doc.createElement('span'); info.className = 'ag-fmp-sub-hdr-info';
        info.title = isZh ? '控制模型回答前的推理时间与额度消耗。更高强度可提升复杂问题准确度，但响应更慢且消耗更多额度。' : 'Controls how much time and quota the model spends reasoning before responding.';
        const infoIco = createIconSvg(doc, 'info'); if (infoIco) info.appendChild(infoIco);
        hdr.appendChild(t);
        hdr.appendChild(info);
        sub.appendChild(hdr);
        const list = doc.createElement('div'); list.className = 'ag-fmp-scroll';
        for (const ef of rowData.efforts) {
          const isSel = Boolean(rowData.selected && rowData.effective && rowData.effective.effortKey === ef.effortKey);
          list.appendChild(makeRowBtn({
            label: ef.effortLabel, role: 'menuitemradio', selected: isSel, disabled: ef.option.disabled,
            onClick: () => { invokeSelection(activeCtx, ef.option); closePopup(false); },
          }));
        }
        sub.appendChild(list);
      });
    }

    function openOrchPlannerEffortSubmenu(orchData, fam, famBtn) {
      const k2 = `${orchData.key}:${fam.key}`;
      if (openSub2Key === k2 && sub2El) return;
      closeSub2(true);
      openSub2Key = k2;
      const sub2 = createSurface('ag-fmp-sub ag-fmp-sub-l2', 'ag-fmp-orch-effort-submenu');
      sub2.addEventListener('pointerenter', () => { sub1LeaveTimer = clearTimer(sub1LeaveTimer); sub2LeaveTimer = clearTimer(sub2LeaveTimer); });
      sub2.addEventListener('pointerleave', () => { sub2LeaveTimer = clearTimer(sub2LeaveTimer); sub2LeaveTimer = win.setTimeout(() => closeSub2(false), 140); });
      const list = doc.createElement('div'); list.className = 'ag-fmp-scroll';
      for (const ef of fam.efforts) {
        const isSel = Boolean(fam.selected && fam.effective && fam.effective.effortKey === ef.effortKey);
        list.appendChild(makeRowBtn({
          label: ef.effortLabel, role: 'menuitemradio', selected: isSel, disabled: ef.option.disabled,
          onClick: () => selectOrchestratorPlanner(orchData, ef.option),
        }));
      }
      sub2.appendChild(list);
      doc.body.appendChild(sub2);
      sub2El = sub2;
      positionSubPopup(sub2, famBtn, sub1El);
      revealSurface(sub2);
    }

    function openOrchestratorSubmenu(orchData, rowEl) {
      mountSub1(orchData.key, rowEl, 'ag-fmp-sub-orch', 'ag-fmp-orch-submenu', (sub) => {
        const list = doc.createElement('div'); list.className = 'ag-fmp-scroll';
        const hasIcons = orchData.plannerFamilies.some((f) => Boolean(f.iconUrl));
        for (const fam of orchData.plannerFamilies) {
          const hasSub2 = fam.kind === 'family' && fam.efforts && fam.efforts.length > 1;
          const btn = makeRowBtn({
            label: fam.baseName, subtitle: hasSub2 && fam.effective ? fam.effective.effortLabel : '',
            iconUrl: fam.iconUrl, reserveIconSlot: hasIcons, selected: fam.selected, hasSub: hasSub2,
            onClick: () => { const target = hasSub2 ? (fam.effective && fam.effective.option) : fam.option; if (target) selectOrchestratorPlanner(orchData, target); },
          });
          btn.addEventListener('pointerenter', () => {
            sub2LeaveTimer = clearTimer(sub2LeaveTimer);
            if (hasSub2) openOrchPlannerEffortSubmenu(orchData, fam, btn);
            else closeSub2(false);
          });
          list.appendChild(btn);
        }
        sub.appendChild(list);
      });
    }

    function openUsageSubmenu(rowEl, isZh) {
      mountSub1('__usage__', rowEl, 'ag-fmp-sub-usage', 'ag-fmp-usage-submenu', (sub) => {
        const hdr = doc.createElement('div'); hdr.className = 'ag-fmp-sub-hdr'; hdr.textContent = isZh ? '用量' : 'Usage';
        sub.appendChild(hdr);
        try {
          const lastQt = win.__agPrismMetricsLast && win.__agPrismMetricsLast.qg && win.__agPrismMetricsLast.qg.qt;
          if ((!lastQt || Date.now() - lastQt > 45000) && win.__agPrismTelemetry && typeof win.__agPrismTelemetry.refresh === 'function') win.__agPrismTelemetry.refresh();
        } catch {}
        const list = doc.createElement('div'); list.className = 'ag-fmp-scroll ag-fmp-usage-list';
        const groups = buildUsageBuckets(activeCtx, isZh, Date.now(), win);
        if (!groups.length) {
          const emp = doc.createElement('div'); emp.className = 'ag-fmp-usage-empty';
          emp.textContent = isZh ? '暂无可用额度信息' : 'No quota information available.';
          list.appendChild(emp);
        } else {
          groups.forEach((grp, idx) => {
            if (idx > 0) { const sep = doc.createElement('div'); sep.className = 'ag-fmp-usage-sep'; list.appendChild(sep); }
            const box = doc.createElement('div'); box.className = 'ag-fmp-usage-group';
            const gt = doc.createElement('div'); gt.className = 'ag-fmp-usage-gtitle'; gt.textContent = grp.title;
            box.appendChild(gt);
            for (const w of grp.windows) {
              const row = doc.createElement('div'); row.className = 'ag-fmp-usage-wrow';
              const lbl = doc.createElement('span'); lbl.className = 'ag-fmp-usage-wlbl'; lbl.textContent = w.label;
              const rst = doc.createElement('span'); rst.className = 'ag-fmp-usage-reset'; rst.textContent = w.resetText || (isZh ? '满额' : 'Full');
              const right = doc.createElement('span'); right.className = 'ag-fmp-usage-right';
              const pct = doc.createElement('span');
              pct.className = `ag-fmp-usage-pct${w.remainingFraction <= 0.15 ? ' is-crit' : w.remainingFraction <= 0.35 ? ' is-warn' : ''}`;
              pct.textContent = `${w.pct}%`;
              right.appendChild(pct); const ringSvg = createQuotaRingSvg(doc, w.remainingFraction, w.disabled); if (ringSvg) right.appendChild(ringSvg);
              row.appendChild(lbl);
              row.appendChild(rst);
              row.appendChild(right);
              box.appendChild(row);
            }
            list.appendChild(box);
          });
        }
        sub.appendChild(list);
      });
    }

    function openPopup(trig) {
      const t0 = performance.now();
      if (!enabled || destroyed || !trig || isTriggerDisabled(trig)) return false;
      if (popupEl && activeTrigger === trig) { closePopup(false); return true; }
      const ctx = readModelSelectorContext(trig);
      if (!ctx || !ctx.modelOptions.length || ctx.locked) return false;

      ensureStyle();
      closePopup(true);
      activeTrigger = trig; activeCtx = ctx;
      mainRows = buildMainMenuModel(ctx);
      hiMainIdx = mainRows.findIndex((r) => r.selected);

      const isZh = detectZhLocale(doc);
      const hasAnyIcons = ctx.hasModelIcons && mainRows.some((r) => Boolean(r.iconUrl));
      const el = createSurface('ag-fmp-main', 'ag-fmp-popup');
      const scroll = doc.createElement('div'); scroll.className = 'ag-fmp-scroll';
      const hdr = doc.createElement('div'); hdr.className = 'ag-fmp-hdr'; hdr.setAttribute('data-testid', 'ag-fmp-header');
      hdr.textContent = isZh ? '模型' : 'Model';
      scroll.appendChild(hdr);

      const list = doc.createElement('div'); list.className = 'ag-fmp-list';
      const bindSubHover = (btn, key, openFn) => {
        btn.addEventListener('pointerenter', () => {
          sub1LeaveTimer = clearTimer(sub1LeaveTimer);
          sub1HoverTimer = clearTimer(sub1HoverTimer);
          sub1HoverTimer = win.setTimeout(() => { if (popupEl) openFn(); }, openSub1Key ? 45 : 15);
        });
        btn.addEventListener('pointerleave', () => {
          sub1HoverTimer = clearTimer(sub1HoverTimer);
          if (openSub1Key === key) {
            sub1LeaveTimer = clearTimer(sub1LeaveTimer);
            sub1LeaveTimer = win.setTimeout(() => { if (!sub1El || !sub1El.matches(':hover')) closeSub1(false); }, 150);
          }
        });
      };

      mainRows.forEach((r, i) => {
        const hasSub = r.kind === 'effortGroup' || r.kind === 'orchestrator';
        const btn = makeRowBtn({
          label: r.baseName, subtitle: r.subtitle, iconUrl: r.iconUrl,
          reserveIconSlot: hasAnyIcons || r.reserveIconSlot,
          tagTitle: r.tagTitle, tagDescription: r.tagDescription, isZh,
          selected: r.selected, disabled: r.disabled, hasSub, shrink0: r.kind === 'orchestrator',
          onClick: () => {
            const target = r.kind === 'effortGroup' ? (r.effective && r.effective.option) : r.kind === 'orchestrator' ? r.keptRow : r.option;
            if (target) { invokeSelection(activeCtx, target); closePopup(false); }
          },
        });
        btn.setAttribute('data-fmp-idx', String(i));
        btn.addEventListener('pointerenter', () => { hiMainIdx = i; if (r.disabled || !hasSub) closeSub1(false); });
        if (hasSub && !r.disabled) {
          bindSubHover(btn, r.key, () => (r.kind === 'effortGroup' ? openEffortSubmenu(r, btn, isZh) : openOrchestratorSubmenu(r, btn)));
        }
        list.appendChild(btn);
      });

      scroll.appendChild(list);
      el.appendChild(scroll);

      if (!ctx.hidePlanAndUsage) {
        const sep = doc.createElement('div'); sep.className = 'ag-fmp-sep'; sep.setAttribute('role', 'separator');
        el.appendChild(sep);
        const usageBtn = doc.createElement('button');
        usageBtn.type = 'button'; usageBtn.className = 'ag-fmp-row has-sub';
        usageBtn.setAttribute('role', 'menuitem'); usageBtn.setAttribute('data-testid', 'ag-fmp-view-usage'); usageBtn.setAttribute('aria-haspopup', 'menu');
        const uLeft = doc.createElement('span'); uLeft.className = 'ag-fmp-left'; const uIco = createIconSvg(doc, 'usage'); if (uIco) uLeft.appendChild(uIco);
        const uTxt = doc.createElement('span'); uTxt.className = 'ag-fmp-name'; uTxt.textContent = isZh ? '查看用量明细' : 'View Usage';
        uLeft.appendChild(uTxt);
        usageBtn.appendChild(uLeft);
        usageBtn.appendChild(makeRightIndicator(false, true));
        bindSubHover(usageBtn, '__usage__', () => openUsageSubmenu(usageBtn, isZh));
        usageBtn.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); openUsageSubmenu(usageBtn, isZh); });
        el.appendChild(usageBtn);
      }

      doc.body.appendChild(el);
      popupEl = el;
      positionMainPopup(el, trig);
      revealSurface(el);
      openCount += 1;
      lastOpenMs = performance.now() - t0;
      return true;
    }

    function resolvePeriodicPicker() {
      if (periodicModeOff) return null;
      const pp = win.__agPrismPeriodicPicker;
      if (pp && typeof pp.open === 'function') {
        const st = typeof pp.getStatus === 'function' ? pp.getStatus() : null;
        if (!st || (st.mode !== 'off' && st.status !== 'off' && st.status !== 'destroyed')) return { mode: 'loaded', api: pp };
      }
      const stub = win.__agPrismPeriodicStub;
      if (stub) {
        const st = typeof stub.getStatus === 'function' ? stub.getStatus() : null;
        if (!st || (st.mode !== 'off' && st.status !== 'off' && st.status !== 'destroyed')) return { mode: 'stub', stub };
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
          else { if (ring.raf && win.cancelAnimationFrame) win.cancelAnimationFrame(ring.raf); if (ring.el && ring.el.remove) ring.el.remove(); }
        } catch {}
      }
      try { doc.querySelectorAll('.ag-pp-hold-ring').forEach((n) => n.remove()); } catch {}
    }

    function cancelGesture() {
      const g = gesture; gesture = null;
      if (!g) return null;
      g.ringTm = clearTimer(g.ringTm); g.holdTm = clearTimer(g.holdTm);
      removeHoldRing(g.ring); g.ring = null;
      return g;
    }

    function openOrTogglePeriodic(trig, downAt) {
      closePopup(true);
      dismissNativeMenu(trig);
      const pp = resolvePeriodicPicker();
      if (!pp) return false;
      try {
        if (pp.mode === 'loaded') {
          if (typeof pp.api.isOpen === 'function' && pp.api.isOpen()) pp.api.close();
          else pp.api.open(trig);
          return true;
        }
        win.__agPeriodicPendingOpen = { trigger: trig, pointerDownAt: downAt || Date.now(), autoOpen: true };
        if (typeof win.__agPrismSetting === 'function') win.__agPrismSetting('{"action":"request-periodic-picker","reason":"pointerdown"}');
        return true;
      } catch { return false; }
    }

    function onWindowPointerDown(ev) {
      if (!enabled || destroyed || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      if (isNodeInsideMenus(ev.target)) return;
      const trig = matchTrigger(ev.target);
      if (!trig) { if (popupEl) closePopup(false); return; }

      ev.preventDefault(); ev.stopImmediatePropagation();
      if (isTriggerDisabled(trig)) return;
      cancelGesture();
      const wasOpen = Boolean(popupEl);
      if (wasOpen) closePopup(false);

      const pp = resolvePeriodicPicker();
      const st = { trig, sx: Number(ev.clientX) || 0, sy: Number(ev.clientY) || 0, downAt: Date.now(), drifted: false, longPressed: false, openedOnDown: false, wasOpen, ringTm: 0, holdTm: 0, ring: null };
      if (!pp) {
        st.openedOnDown = !wasOpen ? openPopup(trig) : false;
        gesture = st;
        return;
      }
      if (pp.mode === 'stub' && typeof win.__agPrismSetting === 'function') {
        try { win.__agPrismSetting('{"action":"request-periodic-picker","reason":"pointerdown"}'); } catch {}
      }
      gesture = st;
      st.ringTm = win.setTimeout(() => {
        if (gesture !== st || destroyed || isTriggerDisabled(trig)) return;
        st.ringTm = 0;
        try {
          const sy = win.__agPeriodic2dView && win.__agPeriodic2dView.__sync, sty = win.__agPeriodic2dStyle;
          if (sy && typeof sy.spawnHoldRing === 'function' && sty) {
            st.ring = sy.spawnHoldRing(doc, win, sty, trig, typeof win.requestAnimationFrame === 'function' ? win.requestAnimationFrame.bind(win) : null, HOLD_OPEN_MS, HOLD_RING_MS);
          }
        } catch {}
      }, HOLD_RING_MS);
      st.holdTm = win.setTimeout(() => {
        if (gesture !== st || destroyed || isTriggerDisabled(trig)) return;
        st.holdTm = 0; st.longPressed = true; removeHoldRing(st.ring); st.ring = null;
        postUpSupUntil = Date.now() + POST_UP_SUP_MS;
        openOrTogglePeriodic(trig, st.downAt);
      }, HOLD_OPEN_MS);
    }

    function onWindowPointerMove(ev) {
      if (!gesture || destroyed || gesture.longPressed || gesture.drifted) return;
      const dx = (Number(ev.clientX) || 0) - gesture.sx, dy = (Number(ev.clientY) || 0) - gesture.sy;
      if (dx * dx + dy * dy >= HOLD_DRIFT_SQ) {
        gesture.drifted = true;
        gesture.ringTm = clearTimer(gesture.ringTm); gesture.holdTm = clearTimer(gesture.holdTm);
        removeHoldRing(gesture.ring); gesture.ring = null;
      }
    }

    function onWindowPointerUp(ev) {
      if (!enabled || destroyed || (ev.button !== undefined && ev.button !== 0)) return;
      const trigTarget = matchTrigger(ev.target);
      if (!gesture) { if (trigTarget) { ev.preventDefault(); ev.stopImmediatePropagation(); } return; }
      const g = cancelGesture();
      postUpSupUntil = Date.now() + POST_UP_SUP_MS;
      if (trigTarget || isInsideTrigger(ev.target, g.trig)) { ev.preventDefault(); ev.stopImmediatePropagation(); }
      if (ev.type === 'pointerup' && !g.longPressed && !g.openedOnDown && !g.wasOpen && (!g.drifted || isInsideTrigger(ev.target, g.trig))) {
        const pp = resolvePeriodicPicker();
        if (pp && pp.mode === 'loaded' && typeof pp.api.isOpen === 'function' && pp.api.isOpen()) try { pp.api.close(true); } catch {}
        dismissNativeMenu(g.trig);
        openPopup(g.trig);
      }
    }

    function onWindowPointerCancel() { if (cancelGesture()) postUpSupUntil = Date.now() + POST_UP_SUP_MS; }

    function onWindowNativeClickBlocker(ev) {
      if (!enabled || destroyed || ev.metaKey || ev.ctrlKey || ev.shiftKey || (ev.button !== undefined && ev.button !== 0)) return;
      const trig = matchTrigger(ev.target);
      if (!trig) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (ev.type === 'click' && ev.detail === 0 && !gesture && Date.now() > postUpSupUntil && !isTriggerDisabled(trig)) openPopup(trig);
    }

    function onWindowKeyDown(ev) {
      if (destroyed) return;
      if (!popupEl) {
        if (enabled && (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) {
          const trig = matchTrigger(ev.target);
          if (trig && !isTriggerDisabled(trig)) { ev.preventDefault(); ev.stopImmediatePropagation(); openPopup(trig); }
        }
        return;
      }
      if (ev.key === 'Escape') {
        ev.preventDefault(); ev.stopImmediatePropagation();
        if (sub2El) closeSub2(false); else if (sub1El) closeSub1(false); else closePopup(false);
        return;
      }
      if (!mainRows.length) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault(); ev.stopImmediatePropagation();
        hiMainIdx = (hiMainIdx + (ev.key === 'ArrowDown' ? 1 : -1) + mainRows.length) % mainRows.length;
        popupEl.querySelectorAll('.ag-fmp-row[data-fmp-idx]').forEach((b) => b.classList.toggle('is-hi', Number(b.getAttribute('data-fmp-idx')) === hiMainIdx));
      } else if (ev.key === 'ArrowRight') {
        const r = mainRows[hiMainIdx], btn = popupEl.querySelector(`.ag-fmp-row[data-fmp-idx="${hiMainIdx}"]`);
        if (r && btn && (r.kind === 'effortGroup' || r.kind === 'orchestrator')) {
          ev.preventDefault(); ev.stopImmediatePropagation();
          if (r.kind === 'effortGroup') openEffortSubmenu(r, btn, detectZhLocale(doc));
          else openOrchestratorSubmenu(r, btn);
        }
      } else if (ev.key === 'ArrowLeft' && (sub2El || sub1El)) {
        ev.preventDefault(); ev.stopImmediatePropagation();
        if (sub2El) closeSub2(false); else closeSub1(false);
      } else if (ev.key === 'Enter') {
        const r = mainRows[hiMainIdx];
        const target = r && !r.disabled ? (r.kind === 'effortGroup' ? r.effective && r.effective.option : r.kind === 'orchestrator' ? r.keptRow : r.option) : null;
        if (target) { ev.preventDefault(); ev.stopImmediatePropagation(); invokeSelection(activeCtx, target); closePopup(false); }
      }
    }

    const TIP_ATTRS = ['data-tooltip-id', 'data-tooltip-content', 'title'];
    function stripTriggerTooltip(trig) {
      if (!trig || typeof trig.getAttribute !== 'function') return;
      try {
        for (const a of TIP_ATTRS) {
          const v = trig.getAttribute(a);
          if (v !== null) { (trig._agFmpOrigTip ||= {})[a] = v; trig.removeAttribute(a); }
        }
      } catch {}
    }
    function stripAllTriggerTooltips() { try { doc.querySelectorAll(TRIGGER_SEL).forEach(stripTriggerTooltip); } catch {} }
    function restoreAllTriggerTooltips() {
      try {
        doc.querySelectorAll(TRIGGER_SEL).forEach((trig) => {
          const orig = trig && trig._agFmpOrigTip;
          if (!orig) return;
          for (const a of TIP_ATTRS) if (orig[a] !== undefined) trig.setAttribute(a, orig[a]);
          delete trig._agFmpOrigTip;
        });
      } catch {}
    }
    function onWindowTriggerHoverGuard(ev) {
      if (!enabled || destroyed) return;
      const trig = matchTrigger(ev.target);
      if (!trig) return;
      stripTriggerTooltip(trig);
      ev.stopImmediatePropagation();
    }

    function clearNavDotFiltering() {
      try {
        doc.querySelectorAll('[data-ag-nav-midrun-hidden="1"]').forEach((n) => n.removeAttribute('data-ag-nav-midrun-hidden'));
        doc.querySelectorAll('[data-ag-nav-proxy-active="1"]').forEach((n) => n.removeAttribute('data-ag-nav-proxy-active'));
      } catch {}
    }

    function syncConversationNavigators() {
      if (destroyed || !enabled || doc.hidden) return;
      const domBus = win.__agDomBus || win.__agPrismDomBus;
      if (domBus && typeof domBus.getDebugState === 'function' && domBus.getDebugState()?.scrollBusy) {
        scheduleNavSync(220);
        return;
      }
      let navs;
      try { navs = doc.querySelectorAll('[data-testid="conversation-navigator"]'); } catch { return; }
      if (!navs || !navs.length) return;
      if (navs[0] !== observedNavEl && typeof win.MutationObserver === 'function') {
        if (navObs) { try { navObs.disconnect(); } catch {} navObs = null; }
        observedNavEl = navs[0];
        try {
          navObs = new win.MutationObserver(() => scheduleNavSync(120));
          navObs.observe(navs[0], { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current', 'data-active'] });
        } catch {}
      }
      for (let i = 0; i < navs.length; i++) {
        const navEl = navs[i], ctx = readNavFiberContext(navEl);
        if (!ctx || !ctx.h0d) continue;
        const convId = String(ctx.h0d.conversationId || ''), turns = ctx.h0d.turns || [];
        const activeIdx = ctx.navCtx ? ctx.navCtx.activeIndex : undefined;
        if (!convId || !turns.length) continue;
        let entry = navCache.get(convId);
        if (!entry) { entry = { turnCount: -1, midRun: new Set(), fetching: false }; navCache.set(convId, entry); }
        if (entry.turnCount !== turns.length) {
          const sliceSteps = ctx.h0d.trajectorySlice && ctx.h0d.trajectorySlice.stepsInSlice;
          if (Array.isArray(sliceSteps) && sliceSteps.length) {
            for (const idx of classifyMidRunTurnSteps(sliceSteps)) entry.midRun.add(idx);
          }
        }
        const sig = `${convId}:${turns.length}:${activeIdx}:${entry.midRun.size}`;
        if (lastNavSig.get(navEl) !== sig) {
          applyNavDotVisibility(navEl, turns, activeIdx, entry.midRun);
          lastNavSig.set(navEl, sig);
        }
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
                const fTurns = (fresh && fresh.h0d && fresh.h0d.turns) || turns;
                const fActive = fresh && fresh.navCtx ? fresh.navCtx.activeIndex : activeIdx;
                applyNavDotVisibility(navEl, fTurns, fActive, entry.midRun);
                lastNavSig.set(navEl, `${convId}:${fTurns.length}:${fActive}:${entry.midRun.size}`);
              }
            }
          }).catch(() => { entry.fetching = false; });
        }
      }
    }

    function scheduleNavSync(delayMs) {
      if (destroyed || !enabled) return;
      navTimer = clearTimer(navTimer);
      navTimer = win.setTimeout(() => { navTimer = 0; syncConversationNavigators(); }, delayMs || 120);
    }

    const onWindowResize = () => { if (popupEl && activeTrigger) positionMainPopup(popupEl, activeTrigger); };
    const onWindowPopState = () => scheduleNavSync(220);
    const onWindowBlur = () => { cancelGesture(); if (popupEl) closePopup(false); };

    const winListeners = [
      ['pointerdown', onWindowPointerDown, true],
      ['pointermove', onWindowPointerMove, true],
      ['pointerup', onWindowPointerUp, true],
      ['pointercancel', onWindowPointerCancel, true],
      ['pointerenter', onWindowTriggerHoverGuard, true],
      ['pointerover', onWindowTriggerHoverGuard, true],
      ['mouseenter', onWindowTriggerHoverGuard, true],
      ['mouseover', onWindowTriggerHoverGuard, true],
      ['focusin', onWindowTriggerHoverGuard, true],
      ['mousedown', onWindowNativeClickBlocker, true],
      ['mouseup', onWindowNativeClickBlocker, true],
      ['click', onWindowNativeClickBlocker, true],
      ['keydown', onWindowKeyDown, true],
      ['resize', onWindowResize, { passive: true }],
      ['popstate', onWindowPopState, false],
      ['blur', onWindowBlur, false],
    ];

    ensureStyle();
    stripAllTriggerTooltips();
    scheduleNavSync(200);
    if (typeof win.setInterval === 'function') navPollTimer = win.setInterval(() => { if (!destroyed && enabled && !doc.hidden) syncConversationNavigators(); }, 4000);
    for (const [ev, fn, opt] of winListeners) win.addEventListener(ev, fn, opt);

    return {
      version: VERSION,
      sync(cfg) {
        if (destroyed) return;
        enabled = !(cfg && cfg.fastModelPicker === 'off');
        periodicModeOff = Boolean(cfg && (cfg.periodicModelPicker === 'off' || cfg.periodicModelPicker === false));
        if (enabled) { stripAllTriggerTooltips(); scheduleNavSync(120); }
        else { cancelGesture(); restoreAllTriggerTooltips(); clearNavDotFiltering(); if (popupEl) closePopup(true); }
      },
      syncNav: syncConversationNavigators,
      open: (trig) => openPopup(trig || doc.querySelector(TRIGGER_SEL)),
      close: (immediate) => closePopup(Boolean(immediate)),
      isOpen: () => Boolean(popupEl),
      getStatus: () => ({
        status: destroyed ? 'destroyed' : enabled ? 'active' : 'disabled',
        version: VERSION,
        open: Boolean(popupEl),
        sub1Open: Boolean(sub1El),
        sub2Open: Boolean(sub2El),
        periodicLinked: Boolean(resolvePeriodicPicker()),
        openCount,
        lastOpenMs: Number(lastOpenMs.toFixed(2)),
        lastCloseMs: Number(lastCloseMs.toFixed(2)),
      }),
      destroy() {
        if (destroyed) return;
        destroyed = true;
        cancelGesture();
        navTimer = clearTimer(navTimer);
        if (navPollTimer && typeof win.clearInterval === 'function') { try { win.clearInterval(navPollTimer); } catch {} navPollTimer = 0; }
        if (navObs) { try { navObs.disconnect(); } catch {} navObs = null; }
        observedNavEl = null;
        clearNavDotFiltering();
        closePopup(true);
        restoreAllTriggerTooltips();
        for (const [ev, fn, opt] of winListeners) win.removeEventListener(ev, fn, typeof opt === 'boolean' ? opt : false);
        try { const st = doc.getElementById(STYLE_ID); if (st) st.remove(); } catch {}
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
