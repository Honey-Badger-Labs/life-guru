import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as core from '../core.js';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const compass = json('data/compass.json');
const knowledge = json('data/knowledge.json');
const { sources } = json('data/sources.json');
const domains = compass.dimensions.map(d => d.id);

test('six compass dimensions, unique ids and colours', () => {
  assert.equal(compass.dimensions.length, 6);
  assert.equal(new Set(domains).size, 6);
  for (const d of compass.dimensions) assert.match(d.colour, /^#[0-9A-F]{6}$/i);
});

test('the loop has every step with prompts', () => {
  for (const k of core.LOOP) {
    const s = compass.loop.steps[k];
    assert.ok(s && s.name && s.lead && s.prompts.length, k);
  }
  assert.deepEqual(Object.keys(compass.loop.steps), core.LOOP);
});

test('every knowledge entry passes its checks', () => {
  const ids = new Set();
  for (const e of knowledge.entries) {
    assert.deepEqual(core.checkEntry(e, sources, domains), [], e.id);
    assert.ok(!ids.has(e.id), 'duplicate ' + e.id);
    ids.add(e.id);
  }
});

test('every domain has at least one entry', () => {
  for (const d of domains) assert.ok(knowledge.entries.some(e => e.domain === d), d);
});

test('every source has a title, publisher, url and read flag; read ones say when', () => {
  for (const [id, s] of Object.entries(sources)) {
    assert.ok(s.title && s.publisher && /^https?:\/\//.test(s.url), id);
    assert.equal(typeof s.read, 'boolean', id);
    if (s.read) assert.match(s.readOn || '', /^\d{4}-\d{2}-\d{2}$/, id + ' readOn');
  }
});

test('an evidence claim without a read source is refused', () => {
  const e = { id: 'x', title: 't', domain: 'health', evidence: 'research', summary: 's', limitations: 'l', licence: 'CC BY 4.0', contributor: 'c', published: '2026-01-01', review: '2027-01-01', sources: ['cdc-sleep'] };
  assert.ok(core.checkEntry(e, sources, domains).some(p => p.includes('needs a source that has been read')));
  const ok = core.checkEntry(e, { 'cdc-sleep': { ...sources['cdc-sleep'], read: true } }, domains);
  assert.deepEqual(ok, []);
});

test('checkEntry catches unknown domain, class, source and bad dates', () => {
  const p = core.checkEntry({ id: 'y', title: 't', domain: 'moon', evidence: 'vibes', summary: 's', limitations: 'l', licence: 'x', contributor: 'c', published: '2027-01-01', review: '2026-01-01', sources: ['nope'] }, sources, domains);
  assert.equal(p.length, 4);
});

test('focusOrder puts what matters and lags first, ignores no-gap areas', () => {
  const r = core.emptyReading(compass.dimensions, 'd');
  r.scores.health = { now: 2, matters: 9 };
  r.scores.joy = { now: 3, matters: 5 };
  r.scores.security = { now: 9, matters: 4 };
  const o = core.focusOrder(compass.dimensions, r);
  assert.equal(o[0].id, 'health');
  assert.equal(o[1].id, 'joy');
  assert.equal(o.find(x => x.id === 'security').weight, 0);
});

test('radarPoints: first axis points up, full value reaches the radius', () => {
  const p = core.radarPoints([10, 0, 5, 0, 0, 0], 100, 100, 50);
  assert.ok(Math.abs(p[0][0] - 100) < 1e-9 && Math.abs(p[0][1] - 50) < 1e-9);
  assert.deepEqual(p[1], [100, 100]);
  assert.ok(Math.abs(Math.hypot(p[2][0] - 100, p[2][1] - 100) - 25) < 1e-9);
  assert.deepEqual(core.radarPoints([20], 0, 0, 10)[0].map(Math.round), [0, -10]);
});

test('the LIFE loop runs look → imagine → focus → evaluate, then round again', () => {
  let j = core.newJourney('joy', 't0', 'j1');
  const seen = [j.step];
  for (let s = core.nextStep(j.step); s; s = core.nextStep(s)) seen.push(s);
  assert.deepEqual(seen, core.LOOP);
  j = { ...j, step: 'evaluate', answers: { look: ['a'] } };
  const k = core.loopAgain(j, 't1');
  assert.equal(k.round, 2);
  assert.equal(k.step, 'look');
  assert.deepEqual(k.answers, {});
  assert.deepEqual(k.history[0], { round: 1, answers: { look: ['a'] }, closed: 't1' });
  assert.throws(() => core.nextStep('dance'));
});

test('export and import round-trip; foreign files are refused', () => {
  const state = { readings: [core.emptyReading(compass.dimensions, 'd')], journeys: [core.newJourney('health', 't', 'j')] };
  const back = core.importData(JSON.parse(JSON.stringify(core.exportData(state, 'now'))));
  assert.deepEqual(back, state);
  assert.throws(() => core.importData({ kind: 'other' }), /not a Life Guru export/);
  assert.throws(() => core.importData({ kind: core.EXPORT_KIND, version: 9 }), /newer/);
  assert.deepEqual(core.importData({ kind: core.EXPORT_KIND, version: 1, readings: [null, {}], journeys: [{ id: 'x', step: 'nope' }] }), { readings: [], journeys: [] });
});

test('the page makes no network calls beyond its own data', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const fetches = [...app.matchAll(/fetch\(([^)]*)\)/g)].map(m => m[1]);
  assert.deepEqual(fetches, ['p']);
  assert.ok(!/https?:\/\/(?!github\.com\/Honey-Badger-Labs)/.test(app.replace(/http:\/\/www\.w3\.org\/2000\/svg/, '')), 'no outside URLs in app.js');
});
