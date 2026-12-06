// Life Guru core: pure functions, no DOM, no network. Tested in test/core.test.mjs.

export const EVIDENCE = {
  research:      { label: 'Well supported by research', rank: 1 },
  professional:  { label: 'Recognised professional perspective', rank: 2 },
  philosophical: { label: 'Philosophical interpretation', rank: 3 },
  emerging:      { label: 'Emerging hypothesis', rank: 4 },
  lived:         { label: 'Lived experience', rank: 5 },
  disputed:      { label: 'Experts disagree', rank: 6 },
  reasoning:     { label: 'General reasoning (not evidence)', rank: 7 },
};

// Classes that make a claim about the world must cite at least one source that has been read.
export const NEEDS_READ_SOURCE = ['research', 'professional', 'emerging', 'disputed'];

export const LOOP = ['look', 'imagine', 'focus', 'evaluate'];

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// A compass reading: { date, scores: { id: { now: 0..10, matters: 0..10 } } }
export function emptyReading(dimensions, date = new Date().toISOString()) {
  const scores = {};
  for (const d of dimensions) scores[d.id] = { now: 5, matters: 5 };
  return { date, scores };
}

// Where to look first: what matters most and is furthest from where you are.
// Weight = matters/10 * (matters - now), only when positive. Ties keep dimension order.
export function focusOrder(dimensions, reading) {
  return dimensions
    .map((d, i) => {
      const s = reading.scores[d.id] || { now: 0, matters: 0 };
      const gap = s.matters - s.now;
      return { id: d.id, i, gap, weight: gap > 0 ? (s.matters / 10) * gap : 0 };
    })
    .sort((a, b) => b.weight - a.weight || a.i - b.i);
}

// Points of a radar polygon: n axes from the top, clockwise. value 0..10 maps to 0..r.
export function radarPoints(values, cx, cy, r) {
  const n = values.length;
  return values.map((v, k) => {
    const a = -Math.PI / 2 + (2 * Math.PI * k) / n;
    const rr = (clamp(v, 0, 10) / 10) * r;
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  });
}

// A journey through the LIFE loop.
export function newJourney(dimension, date = new Date().toISOString(), id = 'j' + Date.now().toString(36)) {
  return { id, dimension, created: date, updated: date, round: 1, step: 'look', answers: {}, history: [] };
}

export function nextStep(step) {
  const i = LOOP.indexOf(step);
  if (i < 0) throw new Error('unknown step ' + step);
  return i === LOOP.length - 1 ? null : LOOP[i + 1];
}

// Finish evaluate and start another round, keeping the last round in history.
export function loopAgain(j, date = new Date().toISOString()) {
  return {
    ...j,
    updated: date,
    round: j.round + 1,
    step: 'look',
    history: [...j.history, { round: j.round, answers: j.answers, closed: date }],
    answers: {},
  };
}

// Knowledge entry check. Returns a list of problems (empty if fine).
export function checkEntry(e, sources, domains) {
  const p = [];
  const need = ['id', 'title', 'domain', 'evidence', 'summary', 'limitations', 'licence', 'contributor', 'published', 'review'];
  for (const k of need) if (e[k] === undefined || e[k] === '' || (Array.isArray(e[k]) && !e[k].length)) p.push(`${e.id}: missing ${k}`);
  if (e.domain && !domains.includes(e.domain)) p.push(`${e.id}: unknown domain ${e.domain}`);
  if (e.evidence && !EVIDENCE[e.evidence]) p.push(`${e.id}: unknown evidence class ${e.evidence}`);
  for (const s of e.sources || []) if (!sources[s]) p.push(`${e.id}: unknown source ${s}`);
  if (NEEDS_READ_SOURCE.includes(e.evidence)) {
    const read = (e.sources || []).filter(s => sources[s] && sources[s].read);
    if (!read.length) p.push(`${e.id}: ${e.evidence} entry needs a source that has been read`);
  }
  if (e.published && e.review && !(e.review > e.published)) p.push(`${e.id}: review date must follow publication`);
  return p;
}

export function isDue(entry, today) {
  return entry.review <= today;
}

// Personal data export: everything this device holds, nothing else.
export const EXPORT_KIND = 'life-guru/personal-data';

export function exportData(state, date = new Date().toISOString()) {
  return { kind: EXPORT_KIND, version: 1, exported: date, readings: state.readings || [], journeys: state.journeys || [] };
}

export function importData(obj) {
  if (!obj || obj.kind !== EXPORT_KIND) throw new Error('This is not a Life Guru export.');
  if (obj.version !== 1) throw new Error('This export comes from a newer version.');
  const readings = Array.isArray(obj.readings) ? obj.readings.filter(r => r && r.date && r.scores) : [];
  const journeys = Array.isArray(obj.journeys) ? obj.journeys.filter(j => j && j.id && LOOP.includes(j.step)) : [];
  return { readings, journeys };
}
