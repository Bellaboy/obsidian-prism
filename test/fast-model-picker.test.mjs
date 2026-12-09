import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fmp = require('../vendor/omni-viewer/fast-model-picker.js');

test('groupModelOptions groups effort variants in ascending order and preserves orchestrator/standalone models', () => {
  const opts = [
    { label: 'Gemini 4 Neon (High)', value: 1532, tagTitle: 'New', quotaInfo: { remainingFraction: 0.73 } },
    { label: 'Gemini 4 Neon (XHigh)', value: 1535, tagTitle: 'New', quotaInfo: { remainingFraction: 0.73 } },
    { label: 'Gemini 4 Neon (Low)', value: 1534, tagTitle: 'New', quotaInfo: { remainingFraction: 0.73 } },
    { label: 'Gemini 4 Neon (Medium)', value: 1533, tagTitle: 'New', quotaInfo: { remainingFraction: 0.73 } },
    { label: 'Orchestrator (Neon)', value: 1537, tagTitle: 'New', quotaInfo: { remainingFraction: 0.73 } },
    { label: 'Orchestrator (Carbon)', value: 1667, tagTitle: 'New', quotaInfo: { remainingFraction: 0.73 } },
    { label: 'Standalone Model', value: 2000, quotaInfo: { remainingFraction: 1 } },
  ];

  const groups = fmp.groupModelOptions(opts, opts[0]);
  assert.equal(groups.length, 3);
  assert.equal(groups[0].baseName, 'Gemini 4 Neon');
  assert.deepEqual(groups[0].variants.map((v) => v.shortLabel), ['Low', 'Med', 'High', 'XHigh']);
  assert.equal(groups[0].selectedVariant.option.value, 1532);

  assert.equal(groups[1].baseName, 'Orchestrator');
  assert.equal(groups[1].isOrchestrator, true);
  assert.deepEqual(groups[1].variants.map((v) => v.shortLabel), ['Neon', 'Carbon']);

  assert.equal(groups[2].baseName, 'Standalone Model');
  assert.equal(groups[2].variants.length, 1);
});

test('mountFastModelPicker opens on pointerdown, selects variant via Fiber callback, and closes with fade-out class', () => {
  function makeEl(tag, attrs = {}) {
    const listeners = new Map();
    const classes = new Set();
    const children = [];
    const el = {
      tagName: tag.toUpperCase(),
      nodeType: 1,
      className: '',
      textContent: '',
      style: { setProperty(k, v) { this[k] = v; } },
      offsetWidth: 320,
      offsetHeight: 240,
      attrs: new Map(Object.entries(attrs)),
      children,
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        contains(c) { return classes.has(c); },
      },
      setAttribute(k, v) { this.attrs.set(k, String(v)); },
      getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; },
      appendChild(c) { c.parentElement = this; children.push(c); return c; },
      contains(node) {
        if (node === this) return true;
        return children.some((ch) => ch === node || (typeof ch.contains === 'function' && ch.contains(node)));
      },
      remove() {
        if (this.parentElement) {
          const idx = this.parentElement.children.indexOf(this);
          if (idx >= 0) this.parentElement.children.splice(idx, 1);
        }
      },
      addEventListener(t, fn) { listeners.set(t, fn); },
      removeEventListener(t) { listeners.delete(t); },
      getBoundingClientRect() { return { left: 100, top: 500, right: 260, bottom: 528, width: 160, height: 28 }; },
      closest(sel) {
        if (sel === '[data-testid="model-selector-trigger"]' && this.getAttribute('data-testid') === 'model-selector-trigger') return this;
        if (sel === '.ag-fmp-pill' && this.className.includes('ag-fmp-pill')) return this;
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
  let committedLabel = '';
  const opts = [
    { label: 'Gemini 4 Neon (High)', value: 1532 },
    { label: 'Gemini 4 Neon (Medium)', value: 1533 },
  ];
  const trig = makeEl('button', { 'data-testid': 'model-selector-trigger' });
  trig.__reactFiber$test = {
    memoizedProps: {},
    return: {
      memoizedProps: {
        modelOptions: opts,
        selectedModel: opts[0],
        setSelectedModel(o) { committedLabel = o.label; },
        setIsOpen() {},
      },
      return: null,
    },
  };

  const doc = {
    body,
    head,
    documentElement: makeEl('html', { 'data-ag-cs-lang': 'zh-CN' }),
    createElement: (t) => makeEl(t),
    getElementById: () => null,
  };
  const win = {
    innerWidth: 1280,
    innerHeight: 720,
    navigator: { language: 'zh-CN' },
    addEventListener(t, fn) { winListeners.set(t, fn); },
    removeEventListener(t) { winListeners.delete(t); },
    requestAnimationFrame(fn) { fn(); return 1; },
    cancelAnimationFrame() {},
  };

  const inst = fmp.mountFastModelPicker({ doc, root: win });
  try {
    const onDown = winListeners.get('pointerdown');
    assert.equal(typeof onDown, 'function');

    // Open immediately on pointerdown
    let stopped = false;
    onDown({ button: 0, target: trig, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stopped = true; } });
    assert.equal(stopped, true);
    assert.equal(inst.isOpen(), true);
    const popup = body.children.find((c) => c.getAttribute('data-ag-fmp') === '1');
    assert.ok(popup);
    assert.equal(popup.classList.contains('is-open'), true);

    // Click trigger again -> starts smooth fade-out (is-closing, not immediately destroyed)
    onDown({ button: 0, target: trig, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(inst.isOpen(), false);
    assert.equal(popup.classList.contains('is-closing'), true);
    assert.equal(popup.classList.contains('is-open'), false);
    assert.ok(body.children.includes(popup), 'popup stays mounted during fade-out transition');

    // Complete transitionend -> removes DOM node cleanly
    const onEnd = popup._listeners.get('transitionend');
    assert.equal(typeof onEnd, 'function');
    onEnd({ target: popup });
    assert.equal(body.children.includes(popup), false);

    // Reopen and click Medium pill -> commits selection directly
    onDown({ button: 0, target: trig, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
    const popup2 = body.children.find((c) => c.getAttribute('data-ag-fmp') === '1');
    const findButtons = (node, acc = []) => {
      if (node.tagName === 'BUTTON' && node.className.includes('ag-fmp-pill')) acc.push(node);
      for (const ch of node.children || []) findButtons(ch, acc);
      return acc;
    };
    const pills = findButtons(popup2);
    const medPill = pills.find((p) => p.textContent === 'Med');
    assert.ok(medPill);
    medPill._listeners.get('click')({ preventDefault() {}, stopPropagation() {} });
    assert.equal(committedLabel, 'Gemini 4 Neon (Medium)');
    assert.equal(popup2.classList.contains('is-closing'), true);
  } finally {
    inst.destroy();
  }
});
