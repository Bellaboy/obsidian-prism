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

test('buildUsageBuckets deduplicates shared quota pools and formats reset time', () => {
  const ctx = makeFixtureCtx();
  const nowMs = (1796845157 - 3600 * 2 - 60 * 15) * 1000;
  const bucketsZh = fmp.buildUsageBuckets(ctx, true, nowMs);

  assert.equal(bucketsZh.length, 2); // Gemini (+ Gemini-based Orchestrator) & Claude
  const gemini = bucketsZh.find((b) => b.title === 'Gemini');
  assert.ok(gemini);
  assert.equal(gemini.pct, 61);
  assert.match(gemini.detail, /2 小时 15 分钟后重置/);

  const bucketsEn = fmp.buildUsageBuckets(ctx, false, nowMs);
  const geminiEn = bucketsEn.find((b) => b.title === 'Gemini');
  assert.match(geminiEn.detail, /Resets in 2h 15m/);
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
