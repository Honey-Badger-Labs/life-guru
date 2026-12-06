import { EVIDENCE, LOOP, emptyReading, focusOrder, radarPoints, newJourney, nextStep, loopAgain, exportData, importData, isDue } from './core.js';

const KEY = 'life-guru/v1';
const $ = (s, el = document) => el.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = iso => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ }
}

let state = load();
state.readings ||= [];
state.journeys ||= [];
let compass, knowledge, sources, draft, openJourney = null;

async function getJSON(p) {
  const r = await fetch(p);
  if (!r.ok) throw new Error(p + ' ' + r.status);
  return r.json();
}

// ---------- tabs ----------
function setupTabs() {
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const show = id => {
    for (const t of tabs) {
      const on = t.getAttribute('aria-controls') === id;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    }
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t.getAttribute('aria-controls')));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const n = tabs[(i + d + tabs.length) % tabs.length];
      n.focus(); n.click();
    });
  });
  const want = location.hash.slice(1);
  show(tabs.some(t => t.getAttribute('aria-controls') === want) ? want : 'compass');
}

// ---------- compass ----------
const dimName = id => compass.dimensions.find(d => d.id === id)?.name || id;

function drawRadar() {
  const svg = $('#radar');
  const ns = 'http://www.w3.org/2000/svg';
  const s = (tag, a) => { const e = document.createElementNS(ns, tag); for (const k in a) e.setAttribute(k, a[k]); return e; };
  [...svg.querySelectorAll(':not(title)')].forEach(e => e.remove());
  const dims = compass.dimensions, cx = 180, cy = 180, r = 120;
  for (const ring of [2.5, 5, 7.5, 10]) {
    svg.append(s('polygon', { points: radarPoints(dims.map(() => ring), cx, cy, r).map(p => p.join(',')).join(' '), class: 'ring' }));
  }
  radarPoints(dims.map(() => 10), cx, cy, r).forEach(([x, y], k) => {
    svg.append(s('line', { x1: cx, y1: cy, x2: x, y2: y, class: 'spoke' }));
    const [lx, ly] = radarPoints(dims.map(() => 10), cx, cy, r + 26)[k];
    const t = s('text', { x: lx, y: ly + 4, class: 'axis', 'text-anchor': Math.abs(lx - cx) < 4 ? 'middle' : lx > cx ? 'start' : 'end', fill: dims[k].colour });
    t.textContent = dims[k].name;
    svg.append(t);
  });
  const poly = (key, cls) => svg.append(s('polygon', { points: radarPoints(dims.map(d => draft.scores[d.id][key]), cx, cy, r).map(p => p.join(',')).join(' '), class: cls }));
  poly('matters', 'shape matters');
  poly('now', 'shape now');
  const nowTxt = dims.map(d => `${d.name} now ${draft.scores[d.id].now}, matters ${draft.scores[d.id].matters}`).join('; ');
  $('#radar-title').textContent = 'Your compass: ' + nowTxt;
}

function renderSliders() {
  const form = $('#compass-form');
  form.replaceChildren(...compass.dimensions.map(d => {
    const sc = draft.scores[d.id];
    const row = (key, label) => {
      const id = `s-${d.id}-${key}`;
      const out = h('output', { for: id }, String(sc[key]));
      return h('div', { class: 'slider' },
        h('label', { for: id }, label),
        h('input', { type: 'range', id, min: 0, max: 10, step: 1, value: sc[key], style: `--c:${d.colour}`,
          oninput: e => { sc[key] = +e.target.value; out.textContent = e.target.value; drawRadar(); renderFocus(); } }),
        out);
    };
    return h('fieldset', { class: 'dim', style: `--c:${d.colour}` },
      h('legend', {}, d.name),
      h('p', { class: 'about' }, d.about),
      row('now', 'Now'), row('matters', 'Matters'));
  }));
}

function renderFocus() {
  const order = focusOrder(compass.dimensions, draft).filter(o => o.weight > 0);
  const box = $('#focus');
  if (!order.length) {
    box.replaceChildren(h('p', {}, 'Nothing stands out as a gap right now. That is worth noticing too.'));
    return;
  }
  const top = order[0];
  box.replaceChildren(
    h('p', {}, h('strong', {}, dimName(top.id)), ` matters to you and has the most room to grow. You might start a journey there, or anywhere else that feels right.`),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => startJourney(top.id) }, `Navigate ${dimName(top.id)}`));
}

function renderHistory() {
  const list = $('#history-list');
  list.replaceChildren(...state.readings.slice().reverse().map(r =>
    h('li', {}, h('span', {}, fmtDate(r.date)), ' ',
      compass.dimensions.map(d => h('span', { class: 'chip', style: `--c:${d.colour}` }, `${d.name} ${r.scores[d.id]?.now ?? '–'}`)))));
  $('#history').hidden = !state.readings.length;
}

function setupCompass() {
  resetDraft();
  $('#save-reading').addEventListener('click', () => {
    state.readings.push(structuredClone({ ...draft, date: new Date().toISOString() }));
    save(); renderHistory(); renderDataSummary();
    $('#saved-note').textContent = 'Saved on this device.';
    setTimeout(() => ($('#saved-note').textContent = ''), 3000);
  });
}

function resetDraft() {
  const last = state.readings.at(-1);
  draft = last ? structuredClone({ ...last, date: new Date().toISOString() }) : emptyReading(compass.dimensions);
  for (const d of compass.dimensions) draft.scores[d.id] ||= { now: 5, matters: 5 };
  renderSliders(); drawRadar(); renderFocus(); renderHistory();
}

// ---------- navigate ----------
function startJourney(dim) {
  const j = newJourney(dim);
  state.journeys.push(j); save();
  openJourney = j.id;
  document.getElementById('tab-navigate').click();
  renderJourneys(); renderJourney(); renderDataSummary();
  $('#journey').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderJourney() {
  const box = $('#journey');
  const j = state.journeys.find(x => x.id === openJourney);
  if (!j) { box.replaceChildren(); return; }
  const dim = compass.dimensions.find(d => d.id === j.dimension);
  const steps = compass.loop.steps;
  const st = steps[j.step];
  const answers = (j.answers[j.step] ||= st.prompts.map(() => ''));
  const progress = h('ol', { class: 'steps' }, LOOP.map(k =>
    h('li', { class: k === j.step ? 'on' : LOOP.indexOf(k) < LOOP.indexOf(j.step) ? 'done' : '' },
      h('button', { type: 'button', disabled: LOOP.indexOf(k) > LOOP.indexOf(j.step) && !j.answers[k],
        onclick: () => { j.step = k; save(); renderJourney(); } }, steps[k].name))));
  const fields = st.prompts.map((p, i) => {
    const id = `a-${j.id}-${j.step}-${i}`;
    return h('div', { class: 'prompt' }, h('label', { for: id }, p),
      h('textarea', { id, rows: 3, oninput: e => { answers[i] = e.target.value; j.updated = new Date().toISOString(); save(); } }, answers[i]));
  });
  const nxt = nextStep(j.step);
  const actions = h('div', { class: 'journey-actions' },
    nxt ? h('button', { class: 'btn', type: 'button', onclick: () => { j.step = nxt; save(); renderJourney(); renderJourneys(); } }, `Next: ${steps[nxt].name}`)
        : h('button', { class: 'btn', type: 'button', onclick: () => { Object.assign(j, loopAgain(j)); save(); renderJourney(); renderJourneys(); } }, 'Go round again'),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => { openJourney = null; renderJourney(); } }, 'Close'));
  const related = knowledge.entries.filter(e => e.domain === j.dimension);
  box.replaceChildren(h('article', { class: 'journey', style: `--c:${dim.colour}` },
    h('p', { class: 'kicker' }, `${dim.name} · round ${j.round}`),
    progress,
    h('h2', {}, `${st.name}: ${st.lead}`),
    fields, actions,
    related.length ? h('aside', { class: 'related' }, h('p', {}, 'From the Commons'),
      related.map(e => h('a', { href: '#commons', onclick: () => showEntry(e.id) }, e.title))) : null,
    j.history.length ? h('details', { class: 'past' }, h('summary', {}, `Earlier rounds (${j.history.length})`),
      j.history.map(r => h('div', {}, h('p', { class: 'kicker' }, `Round ${r.round}`),
        LOOP.map(k => (r.answers[k] || []).filter(Boolean).length
          ? h('p', {}, h('strong', {}, steps[k].name + ': '), r.answers[k].filter(Boolean).join(' / ')) : null)))) : null));
}

function renderJourneys() {
  const list = $('#journeys');
  if (!state.journeys.length) { list.replaceChildren(h('li', { class: 'empty' }, 'No journeys yet.')); return; }
  list.replaceChildren(...state.journeys.slice().reverse().map(j => {
    const d = compass.dimensions.find(x => x.id === j.dimension);
    return h('li', { style: `--c:${d.colour}` },
      h('button', { type: 'button', onclick: () => { openJourney = j.id; renderJourney(); $('#journey').scrollIntoView({ behavior: 'smooth' }); } },
        h('strong', {}, d.name), ` · ${compass.loop.steps[j.step].name} · round ${j.round}`),
      h('span', { class: 'note' }, fmtDate(j.updated)),
      h('button', { type: 'button', class: 'link', 'aria-label': `Delete ${d.name} journey`, onclick: () => {
        if (!confirm('Delete this journey from this device?')) return;
        state.journeys = state.journeys.filter(x => x.id !== j.id);
        if (openJourney === j.id) openJourney = null;
        save(); renderJourneys(); renderJourney(); renderDataSummary();
      } }, 'Delete'));
  }));
}

function setupNavigate() {
  $('#loop-status').textContent = compass.loop.status;
  $('#new-dim').replaceChildren(...compass.dimensions.map(d => h('option', { value: d.id }, d.name)));
  $('#start-journey').addEventListener('click', () => startJourney($('#new-dim').value));
  renderJourneys();
}

// ---------- commons ----------
function entryCard(e) {
  const d = compass.dimensions.find(x => x.id === e.domain);
  const ev = EVIDENCE[e.evidence];
  return h('article', { class: 'entry', id: 'e-' + e.id, style: `--c:${d?.colour || '#555'}` },
    h('p', { class: 'kicker' }, d?.name || e.domain, h('span', { class: `badge ev-${e.evidence}` }, ev.label)),
    h('h2', {}, e.title),
    h('p', {}, e.summary),
    h('dl', { class: 'meta' },
      h('dt', {}, 'What it cannot tell you'), h('dd', {}, e.limitations),
      e.perspectives?.length ? [h('dt', {}, 'Other perspectives'), h('dd', {}, e.perspectives.join(' '))] : null,
      e.applicability ? [h('dt', {}, 'Where it applies'), h('dd', {}, e.applicability)] : null,
      h('dt', {}, 'Sources'), h('dd', {}, e.sources.length
        ? e.sources.map(s => h('a', { href: sources[s].url, rel: 'noopener' }, `${sources[s].title}, ${sources[s].publisher}`))
        : 'None: this is general reasoning, not evidence.'),
      h('dt', {}, 'Record'), h('dd', {}, `${e.contributor} · ${e.licence} · published ${e.published} · ${isDue(e, today()) ? 'review due' : 'next review ' + e.review}`)));
}

function renderEntries() {
  const dom = $('#f-domain').value, ev = $('#f-evidence').value;
  const list = knowledge.entries.filter(e => (!dom || e.domain === dom) && (!ev || e.evidence === ev));
  const box = $('#entries');
  box.replaceChildren(...list.map(entryCard));
  if (!list.length) box.append(h('p', { class: 'empty' }, 'No reviewed entries of this kind yet. This is where yours could go.'));
}

function showEntry(id) {
  $('#f-domain').value = ''; $('#f-evidence').value = '';
  renderEntries();
  document.getElementById('tab-commons').click();
  requestAnimationFrame(() => document.getElementById('e-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}

function setupCommons() {
  $('#f-domain').append(...compass.dimensions.map(d => h('option', { value: d.id }, d.name)));
  $('#f-evidence').append(...Object.entries(EVIDENCE).map(([k, v]) => h('option', { value: k }, v.label)));
  $('#f-domain').addEventListener('change', renderEntries);
  $('#f-evidence').addEventListener('change', renderEntries);
  $('#evidence-key').replaceChildren(...Object.entries(EVIDENCE).map(([k, v]) => [h('dt', {}, h('span', { class: `badge ev-${k}` }, v.label))]).flat());
  renderEntries();
}

// ---------- data ----------
function renderDataSummary() {
  const r = state.readings.length, j = state.journeys.length;
  $('#data-summary').textContent = `This device holds ${r} compass reading${r === 1 ? '' : 's'} and ${j} journe${j === 1 ? 'y' : 'ys'}.`;
}

function setupData() {
  renderDataSummary();
  $('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(exportData(state), null, 2)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `life-guru-${today()}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#import').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const got = importData(JSON.parse(await f.text()));
      if (!confirm(`Replace what is on this device with ${got.readings.length} readings and ${got.journeys.length} journeys from the file?`)) return;
      state = { ...state, ...got }; save();
      $('#data-note').textContent = 'Loaded.';
      resetDraft(); renderJourneys(); renderJourney(); renderDataSummary();
    } catch (err) {
      $('#data-note').textContent = err.message;
    } finally { e.target.value = ''; }
  });
  $('#wipe').addEventListener('click', () => {
    if (!confirm('Delete every reading and journey from this device? This cannot be undone.')) return;
    localStorage.removeItem(KEY);
    state = { readings: [], journeys: [] }; openJourney = null;
    resetDraft(); renderJourneys(); renderJourney(); renderDataSummary();
    $('#data-note').textContent = 'Everything was deleted from this device.';
  });
}

// ---------- start ----------
(async () => {
  try {
    [compass, knowledge, sources] = await Promise.all(['data/compass.json', 'data/knowledge.json', 'data/sources.json'].map(getJSON));
    sources = sources.sources;
  } catch (e) {
    $('#main').prepend(h('p', { class: 'error' }, 'Life Guru could not load its data. Open it from a web server, not from a file. (' + e.message + ')'));
    return;
  }
  setupTabs(); setupCompass(); setupNavigate(); setupCommons(); setupData();
})();
