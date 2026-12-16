import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fmp = require('../vendor/omni-viewer/fast-model-picker.js');

function makeFixtureCtx() {
  const neonHigh = {
    label: 'Gemini 4 Neon (High)',
    value: 1532,
    modelId: 'gemini-4-neon-high',
    tagTitle: 'New',
    tagDescription: 'Deep reasoning',
    iconDetails: { uri: 'https://www.gstatic.com/antigravity/logos/gemini-model-icon.png' },
    quotaInfo: { remainingFraction: 0.6115, resetTime: { seconds: '1796845157' } },
  };
  const neonXHigh = { ...neonHigh, label: 'Gemini 4 Neon (XHigh)', value: 1535, modelId: 'gemini-4-neon-xhigh' };
  const neonMed = { ...neonHigh, label: 'Gemini 4 Neon (Medium)', value: 1533, modelId: 'gemini-4-neon-medium' };
  const neonLow = { ...neonHigh, label: 'Gemini 4 Neon (Low)', value: 1534, modelId: 'gemini-4-neon-low' };

  const carbMed = {
    label: 'Gemini 4 Carbon (Medium)',
    value: 1437,
    modelId: 'gemini-4-carbon-medium',
    tagTitle: '',
    iconDetails: { uri: 'https://www.gstatic.com/antigravity/logos/gemini-model-icon.png' },
    quotaInfo: { remainingFraction: 0.6115, resetTime: { seconds: '1796845157' } },
  };
  const carbHigh = { ...carbMed, label: 'Gemini 4 Carbon (High)', value: 1427, modelId: 'gemini-4-carbon-high' };
  const carbLow = { ...carbMed, label: 'Gemini 4 Carbon (Low)', value: 1438, modelId: 'gemini-4-carbon-low' };

  const orchNeon = {
    label: 'Orchestrator (Neon)',
    value: 1680,
    modelId: 'gemini-pro-orchestrator-neon',
    tagTitle: 'New',
    quotaInfo: { remainingFraction: 0.6115, resetTime: { seconds: '1796845157' } },
  };
  const orchCarb = {
    label: 'Orchestrator (Carbon)',
    value: 1682,
    modelId: 'gemini-pro-orchestrator-carbon',
    tagTitle: 'New',
    quotaInfo: { remainingFraction: 0.6115, resetTime: { seconds: '1796845157' } },
  };

  const claudeLow = {
    label: 'Claude Opus 5.5 (Low)',
    value: 1400,
    modelId: 'claude-opus-5-5-low',
    iconDetails: { uri: 'https://www.gstatic.com/vertexaisearch/icons/svg/claude.svg' },
    quotaInfo: { remainingFraction: 1, resetTime: { seconds: '1796849477' } },
  };
  const claudeMed = { ...claudeLow, label: 'Claude Opus 5.5 (Medium)', value: 1401, modelId: 'claude-opus-5-5-medium' };
  const claudeHigh = { ...claudeLow, label: 'Claude Opus 5.5 (High)', value: 1402, modelId: 'claude-opus-5-5-high' };

  const effortIndex = new Map([
    ['gemini-4-neon', new Map([['low', neonLow], ['medium', neonMed], ['high', neonHigh], ['xhigh', neonXHigh]])],
    ['gemini-4-carbon', new Map([['low', carbLow], ['medium', carbMed], ['high', carbHigh]])],
    ['claude-opus-5-5', new Map([['low', claudeLow], ['medium', claudeMed], ['high', claudeHigh]])],
  ]);

  const modelOptions = [
    neonHigh, neonXHigh, neonMed, neonLow,
    carbMed, carbHigh, carbLow,
    orchNeon, orchCarb,
    claudeLow, claudeMed, claudeHigh,
  ];

  return {
    modelOptions,
    groups: [{ groupName: 'Recommended', options: modelOptions }],
    effortIndex,
    orchestratorPlanners: [neonHigh, neonXHigh, neonMed, neonLow, carbMed, carbHigh, carbLow, claudeLow, claudeMed, claudeHigh],
    orchestratorPlannerIndex: effortIndex,
    orchestratorDefaultPlanner: neonXHigh,
    orchestratorPick: { model: 0, select() {} },
    selectedModel: neonHigh,
    hasModelIcons: true,
    hidePlanAndUsage: false,
    hideThinkingEffort: false,
  };
}

test('buildMainMenuModel matches native grouping, active effort, default Medium, and collapsed Orchestrator', () => {
  const ctx = makeFixtureCtx();
  const rows = fmp.buildMainMenuModel(ctx);

  assert.equal(rows.length, 4);
  assert.deepEqual(rows.map((r) => r.baseName), [
    'Gemini 4 Neon',
    'Gemini 4 Carbon',
    'Orchestrator',
    'Claude Opus 5.5',
  ]);

  // Active group displays selected effort (High) and ascending efforts list
  assert.equal(rows[0].kind, 'effortGroup');
  assert.equal(rows[0].selected, true);
  assert.equal(rows[0].subtitle, 'High');
  assert.deepEqual(rows[0].efforts.map((e) => e.effortLabel), ['Low', 'Medium', 'High', 'Extra High']);

  // Inactive groups default to Medium just like native Antigravity
  assert.equal(rows[1].subtitle, 'Medium');
  assert.equal(rows[3].subtitle, 'Medium');

  // Orchestrator collapses variants and shows formatted default planner subtitle
  assert.equal(rows[2].kind, 'orchestrator');
  assert.equal(rows[2].subtitle, 'Gemini 4 Neon Extra High');
  assert.equal(rows[2].plannerFamilies.length, 3);
});

test('buildUsageBuckets unifies with Prism telemetry (5h + 7d + refresh time) and keeps only Gemini & Claude without model lists', () => {
  const ctx = makeFixtureCtx();
  const nowMs = Date.parse('2026-12-10T01:47:34.000Z');
  const mockWin = {
    __agPrismMetricsLast: {
      qg: {
        qt: nowMs,
        gs: [
          {
            id: 'gemini',
            name: 'Gemini Models',
            description: 'Models within this group: Gemini 4 Neon, Gemini 4 Carbon',
            windows: {
              '5h': { available: true, remaining: 0.8646, resetAt: '2026-12-10T05:39:17.000Z' },
              weekly: { available: true, remaining: 0.5661, resetAt: '2026-12-16T09:39:17.000Z' },
            },
          },
          {
            id: '3p',
            name: 'Claude and GPT models',
            description: 'Models within this group: Claude Opus 5.5, Claude Sonnet 5.5',
            windows: {
              '5h': { available: true, remaining: 1, resetAt: null },
              weekly: { available: true, remaining: 1, resetAt: null },
            },
          },
        ],
      },
    },
  };

  const groups = fmp.buildUsageBuckets(ctx, true, nowMs, mockWin);
  assert.deepEqual(groups.map((g) => g.title), ['Gemini', 'Claude']);
  assert.equal(groups[0].windows.length, 2);
  assert.equal(groups[0].windows[0].label, '5h');
  assert.equal(groups[0].windows[0].pct, 86);
  assert.match(groups[0].windows[0].resetText, /\d{2}:\d{2}\s*\(3h51m\)/);
  assert.equal(groups[0].windows[1].label, '7d');
  assert.equal(groups[0].windows[1].pct, 57);
  assert.match(groups[0].windows[1].resetText, /\d{2}\/\d{2}\s+\d{2}:\d{2}\s*\(6d7h\)/);
  assert.equal(groups[1].windows[0].pct, 100);
  assert.equal(groups[1].windows[0].resetText, '');

  // Ensure no individual model names leak anywhere
  const serialized = JSON.stringify(groups);
  assert.equal(/Neon|Carbon|Hydrogen|Opus|Sonnet|Orchestrator/i.test(serialized), false);
});

test('classifyMidRunTurnSteps filters mid-run appended messages while keeping complete standalone turns', () => {
  const steps = [
    { step: { case: 'userInput', value: { userResponse: 'turn 0' } } },
    { step: { case: 'plannerResponse', value: { response: 'done 0', toolCalls: [] } } },
    { step: { case: 'userInput', value: { userResponse: 'turn 1 complete' } } },
    { step: { case: 'plannerResponse', value: { response: 'working...', toolCalls: [{ id: '1' }] } } },
    { step: { case: 'runCommand', value: {} } },
    { step: { case: 'userInput', value: { userResponse: 'mid-run appended 1' } } },
    { step: { case: 'systemMessage', value: {} } },
    { step: { case: 'userInput', value: { userResponse: 'mid-run appended 2' } } },
    { step: { case: 'plannerResponse', value: { response: 'final done', toolCalls: [] } } },
    { step: { case: 'userInput', value: { userResponse: 'turn 2 complete' } } },
  ];
  const mid = fmp.classifyMidRunTurnSteps(steps);
  assert.deepEqual(Array.from(mid).sort((a, b) => a - b), [5, 7]);
});

test('CSS_TEXT has zero :has() selectors and uses active Obsidian Prism theme variables', () => {
  assert.equal(fmp.CSS_TEXT.includes(':has('), false);
  for (const token of [
    '--ag-cs-menu-bg-l',
    '--ag-cs-menu-bg',
    '--ag-cs-menu-sheen',
    '--ag-cs-menu-bd',
    '--_fs2',
    '--ag-cs-hover-wash',
    '--ag-cs-border-1',
    '--nux-radius-lg',
  ]) {
    assert.ok(fmp.CSS_TEXT.includes(token), `expected theme token ${token}`);
  }
});

test('gesture state machine routes short-click to fast menu, long-press to periodic picker, and unconditionally blocks native click', () => {
  const listeners = new Map();
  const timers = [];
  let now = 1000;
  let periodicOpenCalls = 0;
  let periodicOpen = false;
  let fastOpened = 0;

  const trigAttrs = new Map([['data-tooltip-id', ':r6hp:']]);
  const trig = {
    nodeType: 1,
    disabled: false,
    getAttribute: (k) => (trigAttrs.has(k) ? trigAttrs.get(k) : null),
    setAttribute: (k, v) => trigAttrs.set(k, String(v)),
    removeAttribute: (k) => trigAttrs.delete(k),
    closest: (sel) => (sel === '[data-testid="model-selector-trigger"]' ? trig : null),
    contains: (n) => n === trig,
    getBoundingClientRect: () => ({ left: 100, top: 600, width: 120, height: 28, right: 220, bottom: 628 }),
    ['__reactFiber$test']: {
      memoizedProps: {
        ...makeFixtureCtx(),
        setSelectedModel() {},
        setIsOpen() {},
      },
      return: null,
    },
  };

  const makeEl = (tag) => {
    const cls = new Set();
    const attrs = new Map();
    const el = {
      tagName: String(tag || 'DIV').toUpperCase(),
      nodeType: 1,
      isConnected: true,
      children: [],
      style: { setProperty() {} },
      classList: {
        add: (...xs) => xs.forEach((x) => cls.add(x)),
        remove: (...xs) => xs.forEach((x) => cls.delete(x)),
        contains: (x) => cls.has(x),
        toggle: (x, f) => (f ? cls.add(x) : cls.delete(x)),
      },
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getAttribute: (k) => attrs.get(k) ?? null,
      appendChild: (c) => { el.children.push(c); return c; },
      insertAdjacentHTML() {},
      addEventListener() {},
      removeEventListener() {},
      querySelectorAll: () => [],
      querySelector: () => null,
      contains: () => false,
      getBoundingClientRect: () => ({ width: 300, height: 260, left: 100, top: 300, right: 400, bottom: 560 }),
      remove() { el.isConnected = false; },
    };
    return el;
  };

  const doc = {
    documentElement: { getAttribute: () => 'zh-CN' },
    title: 'Antigravity',
    head: makeEl('head'),
    body: {
      appendChild(el) {
        if (el.getAttribute('data-testid') === 'ag-fmp-popup') fastOpened += 1;
        return el;
      },
    },
    getElementById: () => null,
    createElement: makeEl,
    createElementNS: (_ns, t) => makeEl(t),
    querySelector: () => null,
    querySelectorAll: (sel) => (sel === '[data-testid="model-selector-trigger"]' ? [trig] : []),
  };

  const win = {
    innerWidth: 1280,
    innerHeight: 800,
    __agPrismPeriodicPicker: {
      open: () => { periodicOpenCalls += 1; periodicOpen = true; return true; },
      close: () => { periodicOpen = false; },
      isOpen: () => periodicOpen,
      getStatus: () => ({ status: 'active', mode: 'on' }),
    },
    addEventListener: (t, fn) => {
      if (!listeners.has(t)) listeners.set(t, []);
      listeners.get(t).push(fn);
    },
    removeEventListener: () => {},
    setTimeout: (fn, ms) => {
      const id = timers.length + 1;
      timers.push({ id, fn, at: now + ms, cleared: false });
      return id;
    },
    clearTimeout: (id) => {
      const t = timers.find((x) => x.id === id);
      if (t) t.cleared = true;
    },
    requestAnimationFrame: (fn) => { fn(); return 1; },
  };

  const emit = (type, extra = {}) => {
    let prevented = false;
    let stopped = false;
    const ev = {
      type,
      button: 0,
      clientX: 110,
      clientY: 610,
      pointerId: 1,
      target: trig,
      detail: 1,
      preventDefault: () => { prevented = true; },
      stopImmediatePropagation: () => { stopped = true; },
      ...extra,
    };
    for (const fn of listeners.get(type) || []) fn(ev);
    return { prevented, stopped };
  };

  const runTimersUpTo = (targetNow) => {
    now = targetNow;
    for (const t of timers) {
      if (!t.cleared && t.at <= now) {
        t.cleared = true;
        t.fn();
      }
    }
  };

  const inst = fmp.mountFastModelPicker({ doc, root: win });

  // Tooltip stripped on mount and hover events blocked
  assert.equal(trig.getAttribute('data-tooltip-id'), null);
  assert.equal(emit('mouseover').stopped, true);
  assert.equal(emit('pointerenter').stopped, true);

  // 1) Long-press (>= 420 ms): opens Periodic Picker, does NOT open fast menu, blocks trailing click even at 1200ms
  const d1 = emit('pointerdown');
  assert.equal(d1.stopped, true);
  assert.equal(fastOpened, 0);
  runTimersUpTo(now + 450);
  assert.equal(periodicOpenCalls, 1);
  assert.equal(periodicOpen, true);
  assert.equal(fastOpened, 0);

  // Release after 1200ms hold -> click MUST still be blocked and fast menu MUST stay closed
  now += 800;
  const u1 = emit('pointerup');
  const m1 = emit('mouseup');
  const c1 = emit('click');
  assert.equal(u1.stopped, true);
  assert.equal(m1.stopped, true);
  assert.equal(c1.stopped, true);
  assert.equal(fastOpened, 0);
  assert.equal(periodicOpen, true);

  // 2) Short-click (< 420 ms): closes periodic picker and opens fast menu on pointerup, blocks native click
  emit('pointerdown');
  runTimersUpTo(now + 80);
  emit('pointerup');
  const c2 = emit('click');
  assert.equal(c2.stopped, true);
  assert.equal(periodicOpen, false);
  assert.equal(fastOpened, 1);
  assert.equal(inst.isOpen(), true);

  inst.destroy();
  assert.equal(trig.getAttribute('data-tooltip-id'), ':r6hp:');
});
