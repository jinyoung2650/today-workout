(async function () {
'use strict';
const C = Core, $ = s => document.querySelector(s), app = $('#app'), DAY = 864e5;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fresh = () => ({ v: 2, profile: null, mode: 'gym', cardio: 1, pid: { gym: 'gym_fighter', mma: 'mma_solo' }, done: {}, next: {}, minutes: 60, cond: 1, pain: [], set: { sound: true, voice: true, auto: true, noEquip: [] }, notes: {}, custom: {}, bodylog: [], hist: [], active: null, draft: {} });
const fill = s => {
  const f = fresh(); if (!s) return f; const n = { ...f, ...s, set: { ...f.set, ...s.set }, pid: { ...f.pid, ...s.pid } };
  if ((s.v || 1) < 2) { n.v = 2; if (n.pid.gym === 'gym_full') { n.pid.gym = 'gym_fighter'; view.moved = 1; } } // v2: the goal became a fighter's physique
  return n;
};
let S = fresh(), tab = 'today', sheet = null, view = {}, ticker = 0, tt = 0;
const save = () => { if (!Store.save(S) && !view.warned) { view.warned = 1; toast('이 화면에서는 기록이 저장되지 않습니다. 내 몸 탭에서 백업해 주세요.'); } };
const EXN = id => C.EX[id].name, now = () => Date.now();
const fmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const kg = w => (Math.round(w * 100) / 100) + 'kg';
const say = s => s >= 60 ? Math.floor(s / 60) + '분' + (s % 60 ? ' ' + s % 60 + '초' : '') : s + '초';
const wtext = (ex, w) => !C.loaded(ex) ? '' : (C.EX[ex].type === 'db' || C.EX[ex].type === 'carry') && !C.EX[ex].one ? '한 손 ' + kg(w) : kg(w);
const reps = i => C.unit(i.ex) === 'sec' ? (i.lo === i.hi ? say(i.lo) : i.lo + '~' + i.hi + '초') : (i.lo === i.hi ? i.lo : i.lo + '~' + i.hi) + '회';
const dkey = d => { d = new Date(d); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
const program = () => C.PROGRAMS.find(p => p.id === S.pid[S.mode]);
const day = () => (S.next[program().id] || 0) % program().days.length;
const plan = (pid = program().id, di = day()) => C.build(pid, di, { minutes: S.minutes, cond: S.cond, pain: S.pain, noEquip: S.set.noEquip, done: S.done[pid] || 0, cardio: S.mode === 'gym' && S.cardio, custom: S.custom[pid + ':' + di] });
const sugg = i => C.suggest(i.ex, S.profile, S.hist, i, now());
const WHY = { first: '몸 수치로 잡은 첫 무게예요. 첫 세트 뒤 바로 맞춰 드려요.', calib: '다른 기록에서 계산한 무게예요.', up: '지난번에 다 채워서 무게를 올렸어요.', hold: '지난번과 같은 무게로 한 번 더 해 봐요.', down: '지난번이 버거워서 조금 낮췄어요.', back: '오래 쉬었으니 10% 낮춰 다시 시작해요.', body: '지난번보다 한 번 더 해 봐요.', fixed: '시간에 맞춰 진행해요.' };
const whyText = (i, p) => p.why === 'first' && !C.loaded(i.ex) ? '처음 하는 운동이에요. 자세부터 익혀요.' : p.why === 'first' && ['neck', 'ball'].includes(C.EX[i.ex].type) ? '아주 가볍게 시작해요.' : WHY[p.why];

/* ---------- sound, voice, screen ---------- */
let ac = null, lock = null;
function unlock() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { } }
function beep(f = 880, d = .16, at = 0) { if (!S.set.sound || !ac) return; try { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.frequency.value = f; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch { } }
const bell = () => { beep(1046, .5); beep(1318, .5, .18); beep(1568, .7, .36); buzz('heavy'); };
const buzz = k => { Store.native({ type: 'haptic', kind: k || 'light' }) || navigator.vibrate?.(k ? 200 : 20); };
function speak(t) { if (!S.set.voice || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = 1.05; speechSynthesis.speak(u); } catch { } }
async function awake(on) { if (Store.native({ type: 'awake', on })) return; try { if (on && !lock) { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => lock = null); } else if (!on) { await lock?.release(); lock = null; } } catch { } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.active) { awake(true); draw(); } });
function toast(t, act, label) { document.querySelector('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; if (act) { const b = document.createElement('button'); b.dataset.a = act; b.textContent = label; e.append(b); } document.body.append(e); clearTimeout(tt); tt = setTimeout(() => e.remove(), act ? 7000 : 3800); }
const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.4"/></svg>';
/* Only the changed digits move. The final number is plain text from the start, so nothing depends on the animation. */
const roll = (from, to) => { let n = 0; return `<span class="roll">${C.digits(from, to).map(d => d.o === undefined ? d.c : `<i data-o="${d.o}" style="--n:${n++}">${d.c}</i>`).join('')}</span>`; };

/* ---------- screens ---------- */
const seg = (name, list, cur) => `<div class="seg" role="group">${list.map(([v, t]) => `<button data-a="${name}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${t}</button>`).join('')}</div>`;
const li = (i, extra = '') => { const p = sugg(i); return `<li class="ex">${Fig.svg(i.ex, Fig.FIGS[i.ex].p.length > 2 ? 1 : .9)}<div class="x" style="flex:1"><b>${EXN(i.ex)}</b><small>${i.sets}${C.EX[i.ex].type === 'round' ? '라운드' : '세트'} · ${reps(i)}${i.rest ? ' · 휴식 ' + say(i.rest) : ''}${i.from ? '<br>' + EXN(i.from) + ' 대신' : ''}</small></div><div class="w">${C.loaded(i.ex) ? kg(p.w) : ''}${extra}</div></li>`; };
function today() {
  const P = program(), b = plan(), l = S.hist[S.hist.length - 1], hrs = l ? (now() - l.date) / 36e5 : 99, A = S.active;
  const ph = b.phase, info = ph.deload ? '이번 주는 회복 주간이에요. 무게는 그대로, 세트는 절반만 해요.' : ph.week <= 2 ? `${ph.week}주차 · 3회쯤 더 할 수 있을 때 세트를 끝내요.` : `${ph.week}주차 · 2회쯤 더 할 수 있을 때 세트를 끝내요.`;
  return `<main><header class="hero">${seg('mode', [['gym', '헬스'], ['mma', 'MMA']], S.mode)}
  ${A ? `<h1>${esc(A.title)}</h1><p class="s" style="margin-top:8px">하던 운동이 남아 있어요. ${A.items.reduce((n, i) => n + i.sets.length, 0)}세트 완료</p><button class="go" data-a="resume">이어서 하기</button>`
    : `<h1>${b.title}</h1><p style="margin-top:6px;font-weight:600">${b.note} · 약 ${C.duration(b.items)}분${b.items.some(i => i.cardio) ? ' (걷기 20분 포함)' : ''}</p><p class="s" style="margin-top:4px">${info}</p><button class="go" data-a="start">운동 시작</button>`}</header>
  ${hrs < 20 && !A ? `<p class="warn">마지막 운동이 ${Math.max(1, Math.round(hrs))}시간 전이에요. 근육통이 있으면 하루 쉬는 편이 좋아요.</p>` : ''}
  <h2>오늘 상태</h2>${seg('cond', [[0, '피곤해요'], [1, '보통이에요']], S.cond)}
  <div style="height:8px"></div>${seg('minutes', [[30, '30분'], [45, '45분'], [60, '60분'], [90, '제한 없음']], S.minutes)}
  ${S.mode === 'gym' ? `<div style="height:8px"></div>${seg('cardio', [[1, '끝나고 걷기 20분'], [0, '걷기 안 함']], S.cardio)}` : ''}
  <div class="row" style="margin-top:12px"><small style="flex:none">불편한 곳</small><div class="wrap">${Object.entries(C.PAIN).map(([k, t]) => `<button class="chip" data-a="pain" data-v="${k}" aria-pressed="${S.pain.includes(k)}">${t}</button>`).join('')}</div></div>
  ${S.pain.length ? '<p class="warn">부담이 큰 운동을 다른 운동으로 바꿨어요. 아픈 느낌이 계속되면 운동을 멈추고 진료를 받으세요.</p>' : ''}
  <div class="row" style="margin-top:22px"><h2 class="x" style="margin:0">오늘 할 운동</h2><button class="plain" data-a="edit">편집</button></div>
  ${P.days.length > 1 ? seg('day', P.days.map((d, i) => [i, d.name]), day()) : ''}
  <ul>${A ? A.items.map(i => `<li class="ex">${Fig.svg(i.ex, .9)}<div class="x" style="flex:1"><b>${EXN(i.ex)}</b><small>${count(i)} 완료</small></div><div class="w">${i.sets.length >= i.n ? '✓' : ''}</div></li>`).join('') : b.items.map(i => li(i)).join('')}</ul>
  <h2>루틴 고르기</h2>${C.PROGRAMS.filter(p => p.mode === S.mode).map(p => `<button class="prog" data-a="pid" data-v="${p.id}" aria-pressed="${p.id === P.id}"><b>${p.name}</b> <small>${p.tag}</small><br><small>${p.desc}</small></button>`).join('')}</main>${nav()}`;
}
const ICON = { today: '<path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"/>', log: '<path d="M4 19V11M10 19V5M16 19v-6M21 19H3"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>' };
const nav = () => `<nav aria-label="메뉴">${[['today', '오늘'], ['log', '기록'], ['me', '내 몸']].map(([k, t]) => `<button data-a="tab" data-v="${k}" ${tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${t}</button>`).join('')}</nav>`;

/* ---------- workout ---------- */
const cur = () => S.active.items[S.active.idx];
function startWorkout() {
  unlock(); const b = plan();
  S.active = { pid: b.pid, di: b.di, title: b.title, mode: S.mode, deload: b.phase.deload, start: now(), idx: 0, rest: null, clock: null, items: b.items.map(i => prep(i)) };
  const seen = new Set(); // full warm-up once per half of the body, one lighter set after that
  for (const i of S.active.items) if (i.warm.length) { const half = ['leg', 'hinge'].includes(C.EX[i.ex].grp); if (seen.has(half)) i.warm = i.warm.slice(-2, -1); seen.add(half); }
  if (S.set.voice) speak(b.title + ' 시작합니다. 첫 운동은 ' + EXN(b.items[0].ex) + '입니다.');
  Store.native({ type: 'ask' }); awake(true); save(); draw();
}
function prep(i) { const p = sugg(i); return { ...i, n: i.sets, sets: [], plan: p, cur: { w: p.w, r: p.r }, warm: C.warmup(i.ex, p.w), wd: 0 }; }
function plateView(i) {
  if (C.EX[i.ex].type !== 'bar') return ''; const bar = i.bar || 20, w = warmNow(i)?.w ?? i.cur.w, p = C.plates(w, bar);
  const col = { 25: '#d42b2b', 20: '#2460c8', 15: '#f0c419', 10: '#2f9e55', 5: '#fff', 2.5: '#333', 1.25: '#a9afb8' };
  return `<div class="plates" aria-label="한쪽 원판 ${p.join(', ') || '없음'}"><i class="stick"></i>${p.map(x => `<i style="background:${col[x]};height:${18 + Math.sqrt(x) * 5.4}px"></i>`).join('')}<small>${p.length ? '한쪽에 ' + p.map(x => x + 'kg').join(' + ') : '빈 봉만'} · 봉 ${bar}kg</small></div>`;
}
const warmNow = i => !i.sets.length && i.wd < i.warm.length ? i.warm[i.wd] : null;
const word = i => C.EX[i.ex].type === 'round' ? '라운드' : '세트';
const setText = (i, s) => (s.w ? kg(s.w) + '×' : '') + (C.unit(i.ex) === 'sec' ? say(s.r) : s.r + (s.w ? '' : '회'));
const count = i => `${Math.min(i.sets.length, i.n)}/${i.n}${word(i)}`;
/* One box per set. Tap the next box to check it off, tap a checked box to uncheck it. */
function checks(i, tap) {
  const n = Math.max(i.n, i.sets.length), d = i.sets.length;
  return `<div class="ck" role="group" aria-label="${n}${word(i)} 중 ${d}${word(i)} 완료">${Array.from({ length: n }, (_, k) => {
    const s = i.sets[k], c = s ? (view.pop && k === d - 1 ? 'ok new' : 'ok') : k === d ? 'now' : '', body = `<i>${s ? TICK : k + 1}</i><small>${s ? setText(i, s) : k === d && tap ? '눌러서 체크' : word(i)}</small>`;
    return tap ? `<button class="${c}" data-a="check" data-v="${k}" aria-pressed="${!!s}" aria-label="${k + 1}${word(i)} ${s ? '완료, 누르면 체크 풀기' : '체크'}" ${k > d ? 'disabled' : ''}>${body}</button>` : `<span class="${c}">${body}</span>`;
  }).join('')}</div>`;
}
function setsView(i) {
  const wm = warmNow(i);
  return (wm ? `<div class="sets">${i.warm.map((s, k) => `<span class="${k < i.wd ? 'ok' : k === i.wd ? 'now' : ''}">${k < i.wd ? '✓ ' : ''}웜업 ${kg(s.w)}×${s.r}</span>`).join('')}</div>` : '')
    + `<p class="cnt"><b>${count(i)} 완료</b></p>${checks(i, !wm)}`;
}
function workout() {
  const A = S.active, i = cur(), e = C.EX[i.ex], total = A.items.reduce((a, x) => a + x.n, 0), did = A.items.reduce((a, x) => a + Math.min(x.n, x.sets.length), 0);
  if (A.rest) return restView(); if (A.clock) return clockView();
  const wm = warmNow(i), l = C.last(i.ex, S.hist), full = i.sets.length >= i.n, sec = C.unit(i.ex) === 'sec', left = A.items.some(x => x.sets.length < x.n);
  const head = `<div class="top"><button data-a="pause" class="plain" aria-label="운동 화면 닫기">닫기</button><div class="x"><b id="el">${fmt((now() - A.start) / 1000)}</b><small> · 전체 ${did}/${total}세트</small></div><button data-a="list" class="plain">${A.idx + 1}/${A.items.length} 목록</button></div><div class="bar"><i style="width:${did / total * 100}%"></i></div>`;
  const loadStep = C.loaded(i.ex) && !wm ? stepper('w', i.cur.w, 'kg', '무게') : '';
  return `${head}<main><div class="fig" id="fig"></div>
  <div class="name"><h1>${e.name}</h1><button data-a="swap">바꾸기</button></div>
  <p class="why">${wm ? '웜업부터 해요. 근육을 깨우는 가벼운 세트예요.' : whyText(i, i.plan)}</p>${setsView(i)}
  ${full ? `<p class="warn">목표 세트를 모두 끝냈어요.</p>` : wm ? `<div class="big">${kg(wm.w)} × ${wm.r}회</div>` : loadStep + (e.type === 'round' ? `<div class="big">${say(i.lo)}</div>` : stepper('r', i.cur.r, sec ? '초' : '회', sec ? '시간' : '횟수'))}
  ${plateView(i)}
  <p class="s">${[e.uni ? '한쪽씩 양쪽 모두' : '', wtext(i.ex, 1).startsWith('한 손') ? '무게는 한 손 기준' : '', '목표 ' + reps(i), i.rest ? '휴식 ' + say(i.rest) : ''].filter(Boolean).join(' · ')}</p>
  ${l ? `<p class="s">지난번(${new Date(l.date).getMonth() + 1}/${new Date(l.date).getDate()}) ${l.sets.map(s => (s.w ? kg(s.w) + '×' : '') + s.r).join(', ')}</p>` : ''}
  <h2>이렇게 하세요</h2><ol>${e.how.map(t => `<li>${t}</li>`).join('')}</ol><p class="warn"><b>주의</b> ${e.err}</p>
  <p style="margin:14px 0"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.name + ' 자세')}" target="_blank" rel="noopener">유튜브에서 자세 영상 찾기</a></p>
  <label class="s" for="note">내 메모 (의자 높이, 느낌)</label><textarea id="note" data-note="${i.ex}" maxlength="400">${esc(S.notes[i.ex])}</textarea></main>
  <div class="foot-act">${full ? `<button class="go" data-a="${left ? 'nextex' : 'finish'}">${left ? '다음 운동' : '운동 마치기'}</button>`
    : wm ? `<div class="row"><button data-a="skipwarm" style="min-height:60px">웜업 건너뛰기</button><button class="go" data-a="warm">웜업 완료</button></div>`
      : `<button class="go" data-a="${sec ? 'clock' : 'done'}">${sec ? (e.type === 'round' ? i.sets.length + 1 + '라운드 시작' : '타이머 시작') : i.sets.length + 1 + '세트 완료'}</button>`}</div>`;
}
const stepper = (k, v, u, name) => `<div class="step"><button data-a="dec" data-v="${k}" aria-label="${name} 줄이기">−</button><label for="in-${k}"><input id="in-${k}" data-in="${k}" inputmode="decimal" value="${v}" aria-label="${name}">${u}</label><button data-a="inc" data-v="${k}" aria-label="${name} 늘리기">+</button></div>`;
const ring = () => `<div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle id="arc" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="100"/></svg><b id="count" role="timer"></b></div>`;
function upNext() { const A = S.active, r = A.rest, i = A.items[r.to]; return i; }
function restView() {
  const A = S.active, r = A.rest, i = A.items[r.from], n = upNext(), e = C.EX[n.ex], s = i.sets[i.sets.length - 1], w = warmNow(n), ask = !r.warm && s && C.unit(i.ex) === 'rep' && C.EX[i.ex].grp !== 'power';
  return `<div class="rest"><p style="text-align:center;font-weight:700">${r.warm ? '웜업 완료' : `${EXN(i.ex)} ${count(i)} 완료`} · 휴식</p>${r.warm ? '' : checks(i)}${ring()}
  <div class="row" style="justify-content:center"><button data-a="rest-15">−15초</button><button data-a="rest15">+15초</button><button data-a="undo">방금 세트 취소</button></div>
  ${ask ? `<p style="margin-top:18px;font-weight:700">몇 회 더 할 수 있었나요?</p><div class="rir" role="group" aria-label="더 할 수 있었던 횟수">${[0, 1, 2, 3, 4].map(v => `<button data-a="rir" data-v="${v}" aria-pressed="${s.asked && s.rir === v}">${v}${v === 4 ? '+' : ''}</button>`).join('')}</div><p class="ends">${r.msg || '<small>더는 못 함</small><small>많이 남음</small>'}</p>` : ''}
  <div class="next row">${Fig.svg(n.ex, .9)}<div style="flex:1"><small>${n === i ? '다음 세트' : '다음 운동'}</small><br><b>${e.name}</b><br>${w ? '웜업 ' + kg(w.w) + ' × ' + w.r + '회' : [view.roll && n === i ? wtext(n.ex, n.cur.w).replace(kg(n.cur.w), roll(...view.roll) + 'kg') : wtext(n.ex, n.cur.w), e.type === 'round' ? say(n.lo) : C.unit(n.ex) === 'sec' ? say(n.cur.r) : n.cur.r + '회'].filter(Boolean).join(' × ')}</div></div>
  <button class="go" data-a="skip">바로 시작</button></div>`;
}
function clockView() {
  const A = S.active, i = cur(), e = C.EX[i.ex];
  return `<div class="rest"><p style="text-align:center;font-weight:700;font-size:20px">${e.name}</p><p style="text-align:center">${i.sets.length + 1}번째 ${word(i)} · ${count(i)} 완료${A.clock.ready ? ' · 준비' : ''}</p>${ring()}
  <div class="fig" id="fig"></div><div class="next"><b>${e.how[1]}</b></div><button class="go" data-a="clockend">${e.uni ? '완료' : '여기까지 하고 완료'}</button></div>`;
}
const isLast = () => S.active.items.every(x => x.sets.length >= x.n);
function complete(r, w) {
  const A = S.active, i = cur(); i.sets.push({ w: C.loaded(i.ex) ? w ?? i.cur.w : 0, r, rir: i.rir, t: now() }); view.pop = 1; buzz('heavy'); afterSet(A.idx, false);
}
function afterSet(from, warm) {
  const A = S.active, i = A.items[from]; let to = from;
  if (isLast()) { A.rest = null; save(); return draw(); }
  if (i.sets.length >= i.n) { to = A.items.findIndex((x, k) => k > from && x.sets.length < x.n); if (to < 0) to = A.items.findIndex(x => x.sets.length < x.n); }
  const sec = warm ? 45 : to !== from ? Math.max(i.rest, 90) : i.rest;
  A.rest = { from, to, warm, total: sec, end: now() + sec * 1000, said: 0 }; notify(); save(); draw();
}
function notify() { const A = S.active, r = A?.rest; if (r) { const n = A.items[r.to]; Store.native({ type: 'rest', sec: Math.max(1, (r.end - now()) / 1000), title: '휴식 끝', body: EXN(n.ex) + ' ' + [wtext(n.ex, n.cur.w), C.unit(n.ex) === 'sec' ? '' : n.cur.r + '회'].filter(Boolean).join(' × ') }); } else Store.native({ type: 'cancel' }); }
function endRest(auto) {
  const A = S.active, r = A.rest; if (!r) return; A.idx = r.to; A.rest = null; notify();
  if (auto) { bell(); }
  const i = cur(); if (C.EX[i.ex].type === 'round' && i.sets.length) return startClock(0);
  if (auto) speak('시작하세요'); save(); draw();
}
function startClock(ready) { const i = cur(), len = C.EX[i.ex].type === 'round' ? i.lo : i.cur.r; S.active.clock = { ready, len, end: now() + (ready || len) * 1000, total: ready || len, said: 0 }; if (!ready) bell(); save(); draw(); }
function tick() {
  const A = S.active; if (!A) return; const el = $('#el'); if (el) el.textContent = fmt((now() - A.start) / 1000);
  const t = A.rest || A.clock; if (!t) return;
  const left = Math.ceil((t.end - now()) / 1000), c = $('#count'), arc = $('#arc');
  if (c) c.textContent = left > 59 ? fmt(left) : Math.max(0, left); if (arc) arc.style.strokeDashoffset = 100 - Math.max(0, (t.end - now()) / 10 / t.total);
  if (left <= 10 && t.said < 1 && t.total > 20 && left > 5) { t.said = 1; if (A.rest) { const n = upNext(), w = warmNow(n); speak('10초 전. ' + EXN(n.ex) + ' ' + (w ? w.w + '킬로 ' + w.r + '회' : (C.loaded(n.ex) ? n.cur.w + '킬로 ' : '') + (C.unit(n.ex) === 'sec' ? '' : n.cur.r + '회'))); } else speak('10초 남았습니다'); }
  if (left <= 3 && left > 0 && t.b !== left) { t.b = left; beep(660, .12); }
  if (left <= 0) { if (A.rest) endRest(now() - t.end < 5000); else if (A.clock.ready) startClock(0); else { const len = A.clock.len; A.clock = null; bell(); complete(len); } }
}
function finish() {
  const A = S.active, items = A.items.filter(i => i.sets.length).map(i => ({ ex: i.ex, lo: i.lo, hi: i.hi, sets: i.sets.map(({ w, r, rir }) => ({ w, r, rir })) }));
  Store.native({ type: 'cancel' }); awake(false); S.active = null;
  if (!items.length) { save(); toast('기록한 세트가 없어 저장하지 않았어요.'); return draw(); }
  const pr = items.filter(i => { const l = Math.max(0, ...S.hist.flatMap(h => h.items).filter(x => x.ex === i.ex).map(C.best)), b = C.best(i); return l && b > l * 1.001; }).map(i => i.ex);
  const h = { date: A.start, pid: A.pid, di: A.di, title: A.title, mode: A.mode, min: Math.max(1, Math.round((Math.max(...A.items.flatMap(i => i.sets.map(s => s.t))) - A.start) / 60000)), deload: A.deload, items, skip: A.items.filter(i => !i.sets.length && !i.cardio && !items.some(x => x.ex === i.ex)).map(i => i.ex) };
  S.hist.push(h); S.done[A.pid] = (S.done[A.pid] || 0) + 1; S.next[A.pid] = (A.di + 1) % C.PROGRAMS.find(p => p.id === A.pid).days.length;
  view.sum = { h, pr }; speak('수고하셨습니다'); save(); draw();
}
const volOf = h => h.items.reduce((a, i) => a + i.sets.reduce((b, s) => b + (C.unit(i.ex) === 'rep' ? s.w * s.r * (C.EX[i.ex].type === 'db' && !C.EX[i.ex].one ? 2 : 1) : 0), 0), 0);
function summary() {
  const { h, pr } = view.sum;
  return `<main><header class="hero"><h1>${esc(h.title)} 완료</h1></header><div class="stat"><div><b>${h.min}분</b><small>운동 시간</small></div><div><b>${h.items.reduce((a, i) => a + i.sets.length, 0)}</b><small>세트</small></div><div><b>${Math.round(volOf(h)).toLocaleString()}</b><small>총 kg</small></div></div>
  ${pr.length ? `<p class="warn"><b>최고 기록</b> ${pr.map(EXN).join(', ')}</p>` : ''}<h2>다음번 무게</h2><ul>${h.items.filter(i => C.loaded(i.ex)).map(i => { const g = { lo: i.lo, hi: i.hi, rir: i.sets[0].rir ?? 2 }, s = C.suggest(i.ex, S.profile, S.hist, { ...g, rir: 2 }), o = i.sets[i.sets.length - 1].w; return `<li class="ex"><div class="x" style="flex:1"><b>${EXN(i.ex)}</b><small>오늘 ${kg(o)} × ${i.sets.map(x => x.r).join(', ')}</small></div><div class="w">${kg(s.w)}${s.w > o ? ' ↑' : s.w < o ? ' ↓' : ''}</div></li>`; }).join('')}</ul></main><div class="foot-act"><button class="go" data-a="closesum">확인</button></div>`;
}

/* ---------- log ---------- */
function habitView() {
  const b = C.habits(S.hist, now()); if (!b.tracked && !b.skip.length) return '';
  const fast = C.pace(S.bodylog)?.state === 'fast';
  return `<h2>기록이 말해 주는 것</h2>${b.tracked ? `<p>네 번 넘게 한 운동 ${b.tracked}개 중 <b>${b.kept}개</b>는 드는 힘이 그대로거나 올랐어요.${b.kept === b.tracked ? ' 살을 빼는 중이라면 근육을 잘 지키고 있다는 신호예요.' : ''}</p>` : ''}
  ${b.drop.slice(0, 2).map(d => `<p class="warn"><b>${EXN(d.ex)}</b> 최근 두 번이 그 전 두 번보다 ${d.pct}% 약해요. ${fast ? '체중이 너무 빨리 빠지고 있으니 밥을 늘리고 ' : ''}잠과 단백질부터 챙겨 보세요.</p>`).join('')}
  ${b.skip.slice(0, 2).map(d => `<p class="warn"><b>${EXN(d.ex)}</b> 최근 ${d.of}번 중 ${d.n}번 건너뛰었어요. 편집에서 앞으로 옮기거나 다른 운동으로 바꿔 보세요.</p>`).join('')}`;
}
function log() {
  const m = view.month || new Date(new Date().getFullYear(), new Date().getMonth(), 1), days = new Set(S.hist.map(h => dkey(h.date))), first = m.getDay(), n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const v = C.volume(S.hist, now()), order = ['가슴', '등', '어깨 앞', '어깨 옆', '어깨 뒤', '승모', '이두', '삼두', '대퇴사두', '햄스트링', '둔근', '종아리', '복근', '목'];
  const exs = [...new Set(S.hist.flatMap(h => h.items.map(i => i.ex)))].filter(x => S.hist.some(h => h.items.some(i => i.ex === x && C.best(i))));
  const ex = exs.includes(view.ex) ? view.ex : exs[0];
  return `<main><div style="height:calc(18px + env(safe-area-inset-top))"></div><h1>기록</h1>
  ${S.hist.length ? '' : '<p class="warn">첫 운동을 마치면 달력, 부위별 세트, 무게 그래프가 여기에 쌓여요.</p>'}
  <div class="row" style="margin-top:18px"><button class="ico" data-a="mon" data-v="-1" aria-label="지난달">‹</button><b style="flex:1;text-align:center">${m.getFullYear()}년 ${m.getMonth() + 1}월</b><button class="ico" data-a="mon" data-v="1" aria-label="다음 달">›</button></div>
  <div class="cal" style="margin-top:8px">${'일월화수목금토'.split('').map(d => `<em>${d}</em>`).join('')}${'<i></i>'.repeat(first)}${Array.from({ length: n }, (_, k) => { const d = dkey(new Date(m.getFullYear(), m.getMonth(), k + 1)); return `<span class="${days.has(d) ? 'd' : ''} ${d === dkey(now()) ? 't' : ''}">${k + 1}</span>`; }).join('')}</div>
  ${habitView()}
  <h2>최근 7일 부위별 세트</h2><p class="s" style="margin-bottom:8px">막대가 가운데를 넘으면 주 10세트, 끝까지 차면 20세트예요. 근육을 키울 때 흔히 권하는 범위입니다. 보조로 쓰인 근육은 반 세트로 셌어요.</p>
  ${order.map(k => `<div class="vol"><span>${k}</span><div><i style="width:${Math.min(100, (v[k] || 0) * 5)}%"></i></div><b>${v[k] || 0}</b></div>`).join('')}
  ${ex ? `<h2>무게 변화</h2><select data-in="chart" id="chart-ex" aria-label="운동 고르기">${exs.map(x => `<option value="${x}" ${x === ex ? 'selected' : ''}>${EXN(x)}</option>`).join('')}</select>${chart(S.hist.flatMap(h => h.items.filter(i => i.ex === ex && C.best(i)).map(i => [h.date, C.best(i)])), '추정 1회 최대 무게')}` : ''}
  ${S.bodylog.length > 1 ? `<h2>체중</h2>${chart(S.bodylog.map(b => [b.date, b.weight]), '체중')}` : ''}
  ${S.hist.length ? `<h2>지난 운동</h2><ul>${S.hist.slice().reverse().slice(0, view.all ? 9999 : 12).map(h => `<li><details><summary>${new Date(h.date).getMonth() + 1}/${new Date(h.date).getDate()} ${esc(h.title)} <small>${h.min}분 · ${h.items.reduce((a, i) => a + i.sets.length, 0)}세트</small></summary>${h.items.map(i => `<p class="s">${EXN(i.ex)} ${i.sets.map(s => (s.w ? kg(s.w) + '×' : '') + s.r).join(', ')}</p>`).join('')}<button data-a="${view.del === h.date ? 'del2' : 'del'}" data-v="${h.date}" style="margin:8px 0">${view.del === h.date ? '한 번 더 누르면 지워져요' : '이 기록 지우기'}</button></details></li>`).join('')}</ul>${S.hist.length > 12 && !view.all ? '<button data-a="all">모두 보기</button>' : ''}` : ''}</main>${nav()}`;
}
function chart(p, label) {
  const W = 340, H = 150, v = p.map(x => x[1]), a = Math.min(...v), b = Math.max(...v), pad = Math.max(1, (b - a) * .15), y = q => 118 - (q - a + pad) / (b - a + 2 * pad) * 96, t0 = p[0][0], t1 = p[p.length - 1][0], x = t => t1 === t0 ? W / 2 : 14 + (t - t0) / (t1 - t0) * (W - 74), d = t => (new Date(t).getMonth() + 1) + '/' + new Date(t).getDate(), e = p[p.length - 1];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label} 그래프"><path d="M14 122H${W - 10}" stroke="var(--line)"/><path d="M${p.map(q => x(q[0]).toFixed(1) + ' ' + y(q[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--modetext)" stroke-width="2.5" stroke-linejoin="round"/>${p.map(q => `<circle cx="${x(q[0]).toFixed(1)}" cy="${y(q[1]).toFixed(1)}" r="4" fill="var(--modetext)"/>`).join('')}<text x="${x(e[0]) + 9}" y="${y(e[1]) + 5}" style="font-size:16px;font-weight:700;fill:var(--ink)">${Math.round(e[1] * 10) / 10}kg</text><text x="14" y="140">${d(t0)}</text>${t1 !== t0 ? `<text x="${x(t1)}" y="140" text-anchor="middle">${d(t1)}</text>` : ''}<text x="14" y="14">${label} (kg)</text></svg>`;
}

/* ---------- body and settings ---------- */
const F = [['height', '키 (cm)', 120, 230, 1], ['weight', '몸무게 (kg)', 30, 250, 1], ['age', '나이', 14, 95, 1], ['bf', '체지방률 (%)', 3, 60], ['smm', '골격근량 (kg)', 10, 80]];
const SEGF = [['armL', '왼팔 (kg)', 1, 9], ['armR', '오른팔 (kg)', 1, 9], ['trunk', '몸통 (kg)', 8, 60], ['legL', '왼다리 (kg)', 3, 22], ['legR', '오른다리 (kg)', 3, 22]];
const val = k => S.draft[k] ?? S.profile?.[k] ?? window.__profile?.[k] ?? '';
const bad = k => view.err?.k === k ? `aria-invalid="true" aria-describedby="e-${k}"` : '', errOf = k => view.err?.k === k ? `<small class="err" id="e-${k}">${esc(view.err.t)}</small>` : '';
const fail = (k, t, id) => { view.err = { k, t }; draw(1); const e = $('#' + id); e?.focus({ preventScroll: true }); e?.scrollIntoView({ block: 'center' }); return 1; }; // stays until the value is fixed
const field = ([k, t, a, b]) => `<label for="p-${k}">${t}<input id="p-${k}" data-p="${k}" inputmode="decimal" value="${esc(val(k))}" ${bad(k)}>${errOf(k)}</label>`;
const form = btn => `<div class="form"><label for="p-sex">성별<select id="p-sex" data-p="sex"><option value="m" ${val('sex') !== 'f' ? 'selected' : ''}>남성</option><option value="f" ${val('sex') === 'f' ? 'selected' : ''}>여성</option></select></label>${F.map(field).join('')}
  <label class="w2" for="p-level">운동 경력<select id="p-level" data-p="level">${['처음이에요', '6개월 안팎', '1~3년 꾸준히', '3년 넘게 무겁게'].map((t, i) => `<option value="${i}" ${+(val('level') === '' ? 1 : val('level')) === i ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="w2" for="p-layoff">최근에 쉰 기간<select id="p-layoff" data-p="layoff">${['꾸준히 했어요', '1~4주', '1~3개월', '3개월 넘게'].map((t, i) => `<option value="${i}" ${+(val('layoff') || 0) === i ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
  <details ${SEGF.some(f => val(f[0]) !== '') ? 'open' : ''}><summary>부위별 근육량 (인바디 결과지, 선택)</summary><div class="form">${SEGF.map(field).join('')}</div></details><button class="go" data-a="saveprofile" style="margin-top:14px">${btn}</button>`;
const welcome = () => `<main><header class="hero"><h1>몸에 맞는 무게로<br>시작할게요</h1><p class="s" style="margin-top:10px">아는 것만 적어도 돼요. 체지방률과 골격근량이 없으면 추정해서 씁니다.</p></header><div style="height:18px"></div>${form('저장하고 시작')}<p style="margin-top:12px"><button class="plain" data-a="backup">백업에서 불러오기</button></p></main>`;
const PACE = { ok: '좋은 속도예요. 그대로 가세요.', fast: '너무 빨라요. 근육도 같이 빠질 수 있으니 운동하는 날 밥을 반 공기 늘리세요.', slow: '거의 안 빠지고 있어요. 2주 더 이어지면 저녁 밥을 반 공기 줄여 보세요.' };
function goalView() {
  const g = C.goal(S.profile, S.bodylog); if (!g) return '';
  const p = C.pace(S.bodylog), t = p && (p.kg > 0 ? '+' : '') + p.kg + 'kg', m = g.weeks.map(w => Math.max(1, Math.round(w / 4.35)));
  return `<h2>목표: MMA 선수 몸매</h2><div class="stat"><div><b>${g.bf}%</b><small>지금 체지방${g.estimated ? ' 추정' : ''}</small></div><div><b>12~14</b><small>목표 체지방 (%)</small></div><div><b>${Math.round(g.lo)}~${Math.round(g.hi)}</b><small>목표 체중 (kg)</small></div></div>
  <p class="s">${g.done ? '목표 구간에 들어왔어요. 이제 체중을 유지하면서 등·어깨·승모·목을 키워요.' : `근육을 지키면 ${g.left[0]}~${g.left[1]}kg만 빼면 돼요. 일주일에 ${g.pace[0]}~${g.pace[1]}kg씩, 빠르면 ${m[0]}개월, 천천히 빼면 ${m[1]}개월쯤 걸려요. 빼는 동안에는 드는 무게가 그대로면 잘하고 있는 거예요.`}</p>
  ${p && !g.done ? `<p class="warn"><b>최근 일주일에 ${t}</b> ${PACE[p.state]}</p>` : ''}
  <div class="form" style="margin-top:12px"><label for="wt">아침 체중 (kg)<input id="wt" inputmode="decimal" value="${esc(view.wt ?? S.profile.weight)}" ${bad('wt')}>${errOf('wt')}</label><button data-a="logw" style="align-self:end;min-height:48px">오늘 체중 적기</button></div>
  <p class="s" style="margin-top:6px">일주일에 2~3번, 일어나서 화장실 다녀온 뒤에 재세요. 열흘 넘게 쌓이면 속도를 알려 드려요. 경기 전날 사진 속 선수 몸은 물까지 뺀 순간이라 목표로 삼지 않아요.</p>`;
}
function me() {
  const p = S.profile, b = C.body(p), im = C.imbalance(p), z = b.bmi < 18.5 ? '저체중' : b.bmi < 23 ? '정상' : b.bmi < 25 ? '과체중' : '비만', low = p.sex === 'f' ? 30 : 25;
  return `<main><div style="height:calc(18px + env(safe-area-inset-top))"></div><h1>내 몸</h1>
  <div class="stat"><div><b>${b.bmi}</b><small>BMI</small></div><div><b>${b.smm}kg</b><small>골격근${b.estimated ? ' 추정' : ''}</small></div><div><b>${b.protein}g</b><small>하루 단백질</small></div></div>
  <p class="s">BMI 기준으로는 '${z}'이에요. ${b.bmi >= 23 && b.bf < low ? `체지방률이 ${b.bf}%라서 근육 때문에 높게 나온 몫이 있어요. ` : ''}BMI는 근육과 지방을 구분하지 못해서 무게 추천에는 골격근량을 써요. 골격근량을 모를 때만 BMI로 추정합니다.</p>
  ${goalView()}
  ${im.map(x => `<p class="warn">${x.part} 근육량이 ${x.weak}이 ${x.pct}% 적어요. 한쪽씩 하는 운동은 ${x.weak}부터 하고, 반대쪽도 같은 횟수로 맞추세요.</p>`).join('')}
  <h2>몸 수치</h2>${form('새 수치 저장')}
  <h2>안내</h2>${[['sound', '신호음'], ['voice', '음성 안내']].map(([k, t]) => `<div class="row" style="margin-bottom:8px"><b style="flex:1">${t}</b><button class="chip" data-a="toggle" data-v="${k}" aria-pressed="${S.set[k]}">${S.set[k] ? '켜짐' : '꺼짐'}</button></div>`).join('')}
  <h2>우리 헬스장에 없는 기구</h2><p class="s" style="margin-bottom:8px">누르면 그 기구가 필요한 운동을 다른 운동으로 바꿔요.</p><div class="wrap">${Object.entries(C.EQUIP).map(([k, t]) => `<button class="chip" data-a="equip" data-v="${k}" aria-pressed="${S.set.noEquip.includes(k)}">${t}</button>`).join('')}</div>
  <h2>백업</h2><p class="s">기록은 ${Store.isNative ? '이 아이폰에만' : '이 앱에만'} 저장돼요. 앱을 지우기 전에 백업해 두세요.</p><button data-a="backup" style="margin-top:8px">백업하고 불러오기</button>
  <h2>무게는 이렇게 정해요</h2><p class="s">첫 무게는 골격근량, 경력, 쉰 기간으로 어림잡고 안전하게 10% 낮춰요. 이 어림값은 검증된 공식이 아니라 출발점이에요. 그다음부터는 실제로 든 무게와 "몇 회 더 할 수 있었나요" 답으로 정합니다. 기계는 헬스장마다 무게 표시가 달라서 처음에 차이가 클 수 있어요.</p></main>${nav()}`;
}

/* ---------- sheets ---------- */
function sheetView() {
  if (!sheet) return ''; const k = sheet.k; let h = '';
  const head = t => `<div class="row"><h2 style="flex:1;margin:4px 0">${t}</h2><button data-a="close">닫기</button></div>`;
  if (k === 'list') h = head('운동 목록') + `<p class="s">기구를 누가 쓰고 있으면 다른 운동을 먼저 누르세요.</p><ul>${S.active.items.map((i, n) => `<li class="ex"><button data-a="goto" data-v="${n}" style="flex:1;text-align:left;${n === S.active.idx ? 'background:var(--soft)' : ''}"><b>${i.sets.length >= i.n ? '✓ ' : ''}${EXN(i.ex)}</b><small>${count(i)} 완료${i.sets.length ? ' · ' + i.sets.map(s => setText(i, s)).join(', ') : ''}</small></button></li>`).join('')}</ul><button data-a="add" style="width:100%;margin:12px 0">운동 추가</button><button data-a="${sheet.sure ? 'finish' : 'sure'}" class="${sheet.sure ? 'go' : ''}" style="width:100%">${sheet.sure ? '여기까지 저장하고 마치기' : '운동 일찍 마치기'}</button>`;
  if (k === 'swap' || k === 'add') {
    const me = sheet.ex, ids = k === 'swap' ? [...new Set([...(C.EX[me].alt || []), ...Object.keys(C.EX).filter(x => C.EX[x].grp === C.EX[me].grp)])].filter(x => x !== me) : Object.keys(C.EX);
    h = head(k === 'swap' ? '다른 운동으로 바꾸기' : '운동 추가') + (k === 'swap' && sheet.live ? `<div class="row" style="margin:6px 0"><span style="flex:1">다음에도 계속 바꾸기</span><button class="chip" data-a="keep" aria-pressed="${!!sheet.keep}">${sheet.keep ? '켜짐' : '꺼짐'}</button></div>` : '') + `<ul>${ids.map(x => `<li class="ex">${Fig.svg(x, .9)}<div style="flex:1"><b>${EXN(x)}</b><small>${C.EX[x].m.join(', ')}</small></div><button data-a="pick" data-v="${x}">선택</button></li>`).join('')}</ul>`;
  }
  if (k === 'edit') h = head(program().days[day()].name + ' 편집') + sheet.items.map((i, n) => `<div class="ed"><div class="row"><b style="flex:1">${EXN(i[0])}</b><button class="ico" data-a="up" data-v="${n}" ${n ? '' : 'disabled'} aria-label="위로">↑</button><button class="ico" data-a="esw" data-v="${n}" aria-label="바꾸기">⇄</button><button class="ico" data-a="rm" data-v="${n}" ${sheet.items.length > 1 ? '' : 'disabled'} aria-label="빼기">×</button></div><div class="g">${[[1, '세트'], [2, '최소'], [3, '최대'], [4, '휴식(초)']].map(([c, t]) => `<label>${t}<input type="text" inputmode="numeric" data-ed="${n}:${c}" value="${i[c]}"></label>`).join('')}</div></div>`).join('') + `<button data-a="add" style="width:100%;margin:14px 0 8px">운동 추가</button><button class="go" data-a="savecustom">저장</button><button class="plain" data-a="reset" style="width:100%;margin-top:6px">기본 루틴으로 되돌리기</button>`;
  if (k === 'backup') h = head('백업') + (S.profile ? `<p class="s">아래 글자를 메모 앱이나 나에게 보내기로 보관하세요.</p><textarea id="bk" readonly>${esc(JSON.stringify(S))}</textarea><button data-a="copy" style="width:100%;margin:8px 0 18px">${Store.isNative ? '파일로 내보내기' : '복사하기'}</button>` : '') + `<label class="s" for="bkin">불러올 백업을 붙여 넣으세요</label><textarea id="bkin"></textarea><button data-a="restore" style="width:100%;margin-top:8px">${sheet.sure ? '한 번 더 누르면 지금 기록을 덮어써요' : '불러오기'}</button>`;
  return `<div class="sheet" data-a="bg"><div role="dialog" aria-modal="true">${h}</div></div>`;
}
function draw(keep) {
  const m = $('main'), top = m && keep ? m.scrollTop : 0, st = $('.sheet>div')?.scrollTop || 0; Fig.stop();
  document.body.classList.toggle('mma', (S.active && !view.min ? S.active.mode : view.sum?.h.mode || S.mode) === 'mma');
  app.innerHTML = (!S.profile ? welcome() : view.sum ? summary() : S.active && !view.min ? workout() : tab === 'log' ? log() : tab === 'me' ? me() : today()) + sheetView();
  view.pop = view.roll = 0; if (top) $('main').scrollTop = top; const sh = $('.sheet>div'); if (sh) sh.scrollTop = st;
  const f = $('#fig'); if (f) Fig.play(f, cur().ex); tick();
}

/* ---------- actions ---------- */
const flip = (a, v) => a.includes(v) ? a.filter(x => x !== v) : [...a, v];
function bump(k, dir) { const i = cur(), e = C.EX[i.ex]; if (k === 'w') { const [s, min] = C.STEP[e.type]; i.cur.w = Math.max(e.light ? 10 : min, Math.round((i.cur.w + dir * s) * 100) / 100); } else i.cur.r = Math.max(1, i.cur.r + dir * (C.unit(i.ex) === 'sec' ? 5 : 1)); }
const ACT = {
  mode(v) { S.mode = v; }, pid(v) { S.pid[S.mode] = v; }, day(v) { S.next[program().id] = +v; }, cond(v) { S.cond = +v; }, cardio(v) { S.cardio = +v; }, logw() { const w = parseFloat($('#wt').value.replace(',', '.')); if (!(w >= 30 && w <= 250)) { view.wt = $('#wt').value; return fail('wt', '30~250 사이로 적어 주세요.', 'wt'); } view.err = view.wt = null; S.profile.weight = w; delete S.draft.weight; const l = S.bodylog[S.bodylog.length - 1], b = { date: now(), weight: w, bf: null, smm: null }; if (l && l.bf == null && dkey(l.date) === dkey(b.date)) S.bodylog[S.bodylog.length - 1] = b; else S.bodylog.push(b); toast('오늘 체중을 적었어요.'); }, minutes(v) { S.minutes = +v; }, pain(v) { S.pain = flip(S.pain, v); },
  tab(v) { tab = v; view.month = view.err = view.wt = null; }, start() { view.min = 0; startWorkout(); return 1; }, resume() { unlock(); view.min = 0; awake(true); }, pause() { view.min = 1; tab = 'today'; },
  inc(v) { bump(v, 1); }, dec(v) { bump(v, -1); },
  warm() { const i = cur(); i.wd++; buzz(); afterSet(S.active.idx, true); return 1; }, skipwarm() { cur().wd = cur().warm.length; },
  done() { complete(cur().cur.r); return 1; },
  check(v) {
    const i = cur(); v = +v;
    if (v < i.sets.length) { view.back = [i, v, i.sets.splice(v, 1)[0]]; toast(`${v + 1}${word(i)} 체크를 풀었어요.`, 'putback', '되돌리기'); return; }
    i.wd = i.warm.length; complete(C.EX[i.ex].type === 'round' ? i.lo : i.cur.r); return 1;
  }, clock() { unlock(); startClock(5); return 1; },
  putback() { const [i, k, set] = view.back || []; view.back = null; if (set && S.active?.items.includes(i)) i.sets.splice(k, 0, set); },
  clockend() { const c = S.active.clock, r = c.ready ? 0 : Math.round(c.len - (c.end - now()) / 1000); S.active.clock = null; if (r > 0) { complete(r); return 1; } },
  'rest15'() { const r = S.active.rest; r.end += 15000; r.total += 15; r.said = 0; notify(); }, 'rest-15'() { const r = S.active.rest; r.end -= 15000; r.total = Math.max(15, r.total - 15); notify(); }, skip() { endRest(false); return 1; },
  undo() { const A = S.active, r = A.rest, i = A.items[r.from]; if (r.warm) i.wd = Math.max(0, i.wd - 1); else i.sets.pop(); A.idx = r.from; A.rest = null; notify(); },
  rir(v) {
    const r = S.active.rest, i = S.active.items[r.from], s = i.sets[i.sets.length - 1]; s.rir = +v; s.asked = 1; r.msg = '';
    if (i.sets.length < i.n) { const w = C.nextSet(i.ex, s, i); if (w !== i.cur.w) view.roll = [i.cur.w, w]; i.cur.w = w; if (w !== s.w) { i.cur.r = i.lo; r.msg = w > s.w ? `여유가 많아서 다음 세트는 ${kg(w)}으로 올려요.` : `다음 세트는 ${kg(w)}으로 낮춰요.`; } else i.cur.r = i.plan.r; notify(); }
  },
  nextex() { const A = S.active, n = A.items.findIndex(x => x.sets.length < x.n); if (n >= 0) A.idx = n; }, list() { sheet = { k: 'list' }; }, sure() { sheet.sure = 1; },
  goto(v) { S.active.idx = +v; sheet = null; }, finish() { sheet = null; finish(); return 1; }, closesum() { view.sum = null; tab = 'today'; },
  swap() { sheet = { k: 'swap', ex: cur().ex, live: 1 }; }, keep() { sheet.keep = !sheet.keep; }, add() { sheet = { k: 'add', back: sheet }; },
  pick(v) {
    const A = S.active, sh = sheet;
    if (sh.k === 'swap' && sh.live) {
      const o = cur(), n = C.fit(o.ex, v, { ex: v, sets: o.n - o.sets.length || o.n, lo: o.lo, hi: o.hi, rest: o.rest, rir: o.rir, key: o.key });
      if (sh.keep) { const key = A.pid + ':' + A.di, base = S.custom[key] || C.PROGRAMS.find(p => p.id === A.pid).days[A.di].items; S.custom[key] = base.map(b => b[0] === o.ex || b[0] === o.from ? [v, b[1], n.lo, n.hi, n.rest, b[5] || 0] : b); }
      if (o.sets.length) { o.n = o.sets.length; A.items.splice(A.idx + 1, 0, prep({ ...n, ex: v })); A.idx++; } else A.items[A.idx] = prep({ ...n, ex: v });
      sheet = null; return;
    }
    const t = C.EX[v].type, d = t === 'round' ? [v, 6, 30, 30, 60] : v === 'walk' ? [v, 1, 1200, 1200, 0] : C.unit(v) === 'sec' ? [v, 3, 30, 45, 60] : [v, 3, 8, 12, 90];
    if (sh.back.k === 'list') { A.items.push(prep({ ex: v, sets: d[1], lo: d[2], hi: d[3], rest: d[4], rir: 2 })); sheet = { k: 'list' }; } else { sheet = sh.back; if (sh.at !== undefined) sheet.items[sh.at] = d; else sheet.items.push(d); }
  },
  edit() { const key = program().id + ':' + day(); sheet = { k: 'edit', items: (S.custom[key] || program().days[day()].items).map(x => [...x]) }; },
  up(v) { const a = sheet.items; v = +v; [a[v - 1], a[v]] = [a[v], a[v - 1]]; }, rm(v) { sheet.items.splice(+v, 1); }, esw(v) { sheet = { k: 'swap', ex: sheet.items[+v][0], at: +v, back: sheet }; },
  savecustom() { S.custom[program().id + ':' + day()] = sheet.items.map(i => { const [ex, s, lo, hi, r, k] = i, L = C.clamp(Math.round(+lo) || 8, 1, 3600); return [ex, C.clamp(Math.round(+s) || 3, 1, 12), L, C.clamp(Math.round(+hi) || L, L, 3600), C.clamp(Math.round(+r) || 0, 0, 600), k || 0]; }); sheet = null; toast('루틴을 저장했어요.'); },
  reset() { delete S.custom[program().id + ':' + day()]; sheet = null; toast('기본 루틴으로 되돌렸어요.'); },
  close() { sheet = sheet?.back && sheet.back.k !== 'list' ? sheet.back : null; }, backup() { sheet = { k: 'backup' }; },
  async copy() { const t = $('#bk').value; if (Store.native({ type: 'export', json: t })) return 1; try { await navigator.clipboard.writeText(t); toast('복사했어요. 메모 앱에 붙여 넣어 두세요.'); } catch { $('#bk').select(); toast('글자를 길게 눌러 복사해 주세요.'); } return 1; },
  restore() { const s = Store.parse($('#bkin').value.trim()); if (!s || !s.profile || !s.hist.every(h => h && h.date > 0 && Array.isArray(h.items) && h.items.every(i => C.EX[i.ex] && Array.isArray(i.sets)))) { toast('백업 글자가 온전하지 않아요. 처음부터 끝까지 복사했는지 확인해 주세요.'); return 1; } if (S.hist.length && !sheet.sure) { const t = $('#bkin').value; sheet.sure = 1; draw(1); $('#bkin').value = t; return 1; } S = fill(s); sheet = null; toast('기록을 불러왔어요.'); },
  toggle(v) { S.set[v] = !S.set[v]; }, equip(v) { S.set.noEquip = flip(S.set.noEquip, v); }, mon(v) { const m = view.month || new Date(); view.month = new Date(m.getFullYear(), m.getMonth() + +v, 1); }, all() { view.all = 1; },
  del(v) { view.del = +v; }, del2(v) { S.hist = S.hist.filter(h => h.date !== +v); view.del = 0; toast('기록을 지웠어요.'); },
  saveprofile() {
    const p = { sex: val('sex') === 'f' ? 'f' : 'm', level: +(val('level') === '' ? 1 : val('level')), layoff: +(val('layoff') || 0) };
    for (const [k, t, a, b, must] of [...F, ...SEGF]) { const raw = String(val(k)).replace(',', '.').trim(), n = raw === '' ? null : +raw; if (n === null && !must) continue; if (n === null || !(n >= a && n <= b)) return fail(k, n === null ? '꼭 필요한 값이에요.' : `${a}~${b} 사이로 적어 주세요.`, 'p-' + k); p[k] = n; }
    if (p.smm && p.smm > p.weight * .65) return fail('smm', '몸무게에 비해 너무 커요. 결과지를 다시 확인해 주세요.', 'p-smm');
    view.err = null;
    const first = !S.profile; S.profile = p; S.draft = {}; S.bodylog.push({ date: now(), weight: p.weight, bf: p.bf ?? null, smm: p.smm ?? null }); if (first) tab = 'today'; else toast('저장했어요. 무게 추천에 바로 반영됩니다.');
  },
};
const KEEP = ['putback', 'inc', 'dec', 'check', 'cardio', 'logw', 'cond', 'minutes', 'pain', 'day', 'toggle', 'equip', 'mon', 'del', 'up', 'rm', 'keep', 'rir', 'list', 'close', 'swap', 'edit', 'add', 'sure', 'backup', 'all', 'pid', 'del2', 'savecustom', 'reset'];
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a; document.querySelector('.toast')?.remove();
  if (a === 'bg') { if (ev.target !== b) return; sheet = null; return draw(1); }
  const open = [...document.querySelectorAll('details')].map(d => d.open), stop = await ACT[a](b.dataset.v); save(); if (stop) return;
  draw(KEEP.includes(a)); if (KEEP.includes(a)) document.querySelectorAll('details').forEach((d, i) => { if (open[i]) d.open = true; });
  if (['inc', 'dec'].includes(a)) document.querySelector(`[data-a=${a}][data-v=${b.dataset.v}]`)?.focus({ preventScroll: true });
});
document.addEventListener('input', ev => { const d = ev.target.dataset; if (d.p) S.draft[d.p] = ev.target.value; else if (d.note) S.notes[d.note] = ev.target.value; else if (d.ed) { const [n, c] = d.ed.split(':'); sheet.items[n][c] = ev.target.value; return; } else return; save(); });
document.addEventListener('change', ev => {
  const d = ev.target.dataset; if (d.in === 'chart') { view.ex = ev.target.value; return draw(1); }
  if (d.in) { const v = parseFloat(ev.target.value.replace(',', '.')), i = cur(); if (v > 0 && v < 1000) i.cur[d.in] = d.in === 'r' ? Math.round(v) : v; save(); draw(1); }
});
document.addEventListener('focusin', ev => { if (ev.target.dataset?.in && ev.target.select) ev.target.select(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && sheet) { sheet = null; draw(1); } });

S = fill(await Store.load(late => { if (!S.active) { S = fill(late); draw(); } })); setInterval(tick, 200);
if (S.active) view.min = 1; draw(); if (view.moved && S.profile) { toast('헬스 루틴을 MMA 선수 몸매로 바꿨어요. 아래 루틴 고르기에서 되돌릴 수 있어요.'); save(); }
if ('serviceWorker' in navigator && !Store.isNative && location.protocol === 'https:' && window.top === window && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => { });
if (/[?&]test\b/.test(location.search)) window.__t = { get S() { return S; }, tick, draw, jump(ms) { const t = S.active.rest || S.active.clock; t.end -= ms; tick(); } };
})();
