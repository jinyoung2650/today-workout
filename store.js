/* Saves to: iPhone app file (native bridge) > private artifact database > this browser. */
(function () {
'use strict';
const KEY = 'today-workout-v1', nat = window.webkit?.messageHandlers?.app;
const native = m => { try { nat?.postMessage(m); } catch { } return !!nat; };
const parse = t => { try { const s = JSON.parse(t); return s && typeof s === 'object' && Array.isArray(s.hist) ? s : null; } catch { return null; } };
let db = null, timer = 0, busy = false, again = null, sent = {};
const local = { get() { try { return parse(localStorage.getItem(KEY)); } catch { return null; } }, set(t) { try { localStorage.setItem(KEY, t); return true; } catch { return false; } } };
const within = (p, ms) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error('timeout')), ms))]);
async function load(onLate) {
  if (nat) return parse(window.__saved);
  const mine = local.get();
  if (window.claude?.use) remote().then(r => { if (r && (!mine || (r.saved || 0) > (mine.saved || 0))) onLate(r); }).catch(() => { });
  return mine;
}
async function remote() {
  const d = await window.claude.use('db'); if (!d) return null;
  const [st, logs] = await within(Promise.all([d.doc('app/state').get(), d.collection('log').get()]), 15000);
  if (st.metadata?.fromCache) return null; // cannot trust what is stored, so never overwrite it
  db = d; if (!st.exists) return null;
  const s = parse(st.data().json); if (!s) return null;
  s.hist = logs.docs.map(x => { try { sent[x.id] = x.data().json; return JSON.parse(x.data().json); } catch { return null; } }).filter(Boolean).sort((a, b) => a.date - b.date);
  return s;
}
async function push(s) {
  if (!db) return; if (busy) { again = s; return; } busy = true;
  try {
    const { hist, ...rest } = s; await db.doc('app/state').set({ json: JSON.stringify({ ...rest, hist: [] }) });
    const keep = new Set();
    for (const h of hist) { const id = 's' + h.date, j = JSON.stringify(h); keep.add(id); if (sent[id] !== j) { await db.doc('log/' + id).set({ json: j }); sent[id] = j; } }
    for (const id in sent) if (!keep.has(id)) { await db.doc('log/' + id).delete(); delete sent[id]; }
  } catch { } busy = false; if (again) { const x = again; again = null; push(x); }
}
function save(s) { s.saved = Date.now(); const t = JSON.stringify(s), ok = nat ? native({ type: 'save', json: t }) : local.set(t); clearTimeout(timer); timer = setTimeout(() => push(JSON.parse(t)), 1200); return ok || !!db; }
window.Store = { load, save, parse, native, isNative: !!nat };
})();
