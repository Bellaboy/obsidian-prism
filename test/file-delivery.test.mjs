import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  normalizeRawFilePath,
  revealLocalFile,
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
    const missRes = await revealLocalFile({ filePath: missingPath }, { platform: 'win32', spawn: () => ({ on() {}, unref() {} }) });
    assert.equal(missRes.ok, true);
    assert.equal(missRes.action, 'reveal_parent');
    assert.equal(missRes.fallbackDir, tmpDir);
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
