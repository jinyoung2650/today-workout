/* Moving exercise figures. Joints come from two-bone IK so limb length never changes.
   Pose keys: h hip, t torso lean (deg, + = forward), w hand, f foot, w2/f2 far side,
   th/sh thigh+shin angles, ua/fa upper arm+forearm angles (deg from straight down, + = forward), nod neck angle, sy shoulder shift, to toe. */
(function (root) {
'use strict';
const T = 46, U = 25, F = 24, H = 38, S = 37, rad = d => d * Math.PI / 180;
const bench = '<path class="prop" d="M52 128H136M64 128V164M124 128V164"/>';
const inc = '<path class="prop" d="M58 101L112 134L142 134M112 134V164M72 112V164"/>';
const chair = '<path class="prop" d="M72 70L84 130H120M100 130V164"/>';
const seat = '<path class="prop" d="M68 124H118M94 124V164"/>';
const topbar = '<path class="prop" d="M40 -8H160"/>';
const chairLow = '<path class="prop" d="M66 72L70 134H104M86 134V164"/>';
const stand = { h: [100, 86], t: 2, f: [100, 160] };
const guard = { h: [94, 90], t: 6, f: [116, 160], f2: [74, 160], w: [122, 36], w2: [116, 42] };
const L = { // lying on a bench, head to the left
  h: [110, 118], t: -90, f: [140, 160] };
const FIGS = {
squat: { p: [{ h: [98, 86], t: 4, f: [100, 160], w: [107, 52] }, { h: [72, 126], t: 42, f: [100, 160], w: [112, 102] }], eq: 'barback' },
goblet: { p: [{ h: [98, 86], t: 4, f: [100, 160], w: [116, 56] }, { h: [74, 127], t: 28, f: [100, 160], w: [112, 102] }], eq: 'dbv' },
legpress: { p: [{ h: [70, 134], t: -48, f: [102, 108], w: [70, 137], to: [108, 97] }, { h: [70, 134], t: -48, f: [124, 86], w: [70, 137], to: [130, 75] }], eq: 'sled', set: '<path class="prop" d="M28 104L74 148H92M60 146V164M96 164L172 92"/>' },
bulgarian: { p: [{ h: [96, 92], t: 8, f: [116, 160], f2: [40, 126], w: [104, 93] }, { h: [86, 122], t: 14, f: [116, 160], f2: [40, 126], w: [99, 126] }], eq: 'db', set: '<path class="prop" d="M18 134H56M26 134V164M48 134V164"/>' },
lunge: { p: [{ h: [98, 87], t: 3, f: [104, 160], f2: [94, 160], w: [102, 90] }, { h: [95, 118], t: 5, f: [128, 160], f2: [62, 156], w: [101, 120] }], eq: 'db', lift: 14 },
legext: { p: [{ h: [82, 118], t: -12, th: 88, sh: -5, w: [88, 118] }, { h: [82, 118], t: -12, th: 88, sh: 82, w: [88, 118] }], eq: 'pad', set: chair },
legcurl: { p: [{ h: [82, 118], t: -12, th: 88, sh: 72, w: [88, 118] }, { h: [82, 118], t: -12, th: 88, sh: -28, w: [88, 118] }], eq: 'padb', set: chair },
hipthrust: { p: [{ h: [92, 148], t: -47, f: [140, 160], w: [94, 138] }, { h: [104, 119], t: -90, f: [140, 160], w: [100, 108] }], eq: 'barhip', set: '<path class="prop" d="M22 128H66M30 128V164M58 128V164"/>' },
rdl: { p: [{ h: [98, 87], t: 4, f: [100, 160], w: [106, 90] }, { h: [78, 92], t: 68, f: [100, 160], w: [116, 122] }], eq: 'bar' },
deadlift: { p: [{ h: [70, 120], t: 50, f: [98, 160], w: [106, 140] }, { h: [98, 87], t: 2, f: [98, 160], w: [106, 88] }], eq: 'bar' },
trapbar: { p: [{ h: [76, 122], t: 40, f: [98, 160], w: [104, 135] }, { h: [98, 87], t: 2, f: [98, 160], w: [101, 90] }], eq: 'bar' },
calf: { p: [{ h: [100, 86], t: 0, f: [100, 161], to: [113, 154], w: [116, 60] }, { h: [100, 72], t: 0, f: [102, 146], to: [113, 154], w: [116, 46] }], eq: '', set: '<path class="prop" d="M106 160H140"/>' },
bench: { p: [{ ...L, w: [66, 70] }, { ...L, w: [73, 104] }], eq: 'bar', set: bench },
dbbench: { p: [{ ...L, w: [66, 70] }, { ...L, w: [74, 108] }], eq: 'db', set: bench },
incdb: { p: [{ h: [110, 122], t: -60, f: [146, 160], w: [78, 52] }, { h: [110, 122], t: -60, f: [146, 160], w: [84, 92] }], eq: 'db', set: inc },
chestpress: { p: [{ h: [84, 122], t: -6, f: [122, 160], w: [98, 84] }, { h: [84, 122], t: -6, f: [122, 160], w: [126, 80] }], eq: 'grip', set: chairLow },
pushup: { p: [{ h: [92, 131], t: 69, f: [22, 158], w: [137, 161] }, { h: [96, 147], t: 82, f: [22, 158], w: [137, 161] }], eq: '' },
plyopush: { p: [{ h: [96, 147], t: 82, f: [22, 158], w: [137, 161] }, { h: [88.4, 124], t: 62, f: [22, 158], w: [135, 146] }], eq: '' },
ohp: { p: [{ h: [100, 86], t: 0, f: [100, 160], w: [111, 40] }, { h: [100, 86], t: 3, f: [100, 160], w: [103, -8] }], eq: 'bar' },
dbsp: { v: 'f', p: [{ y: 116, w: [36, 58], f: [18, 160] }, { y: 116, w: [22, 22], f: [18, 160] }], eq: 'dbh', set: '<path class="prop" d="M84 58V122M116 58V122M74 126H126M100 126V164"/>', eb: 1 },
lateral: { v: 'f', p: [{ y: 86, w: [25, 88], f: [12, 160] }, { y: 86, w: [64, 38], f: [12, 160] }], eq: 'dbh', eb: -1 },
cablelat: { v: 'f', p: [{ y: 86, w: [4, 86], w2: [-30, 72], f: [12, 160] }, { y: 86, w: [64, 38], w2: [-30, 72], f: [12, 160] }], eq: 'cable1', at: [24, 156], eb: -1 },
facepull: { p: [{ ...stand, w: [146, 36] }, { ...stand, t: -4, w: [112, 30] }], eq: 'cable', at: [188, 26], eb: 1 },
reardelt: { v: 'f', p: [{ y: 116, w: [12, 74], f: [18, 160] }, { y: 116, w: [64, 68], f: [18, 160] }], eq: 'grip2', eb: -1, set: '<path class="prop" d="M74 126H126M100 126V164"/>' },
dbreardelt: { v: 'f', p: [{ y: 100, sy: 20, w: [14, 122], f: [16, 160] }, { y: 100, sy: 20, w: [64, 72], f: [16, 160] }], eq: 'dbh', eb: -1 },
row: { p: [{ h: [76, 94], t: 55, f: [98, 160], w: [114, 115] }, { h: [76, 94], t: 55, f: [98, 160], w: [92, 94] }], eq: 'bar' },
csrow: { p: [{ h: [76, 112], t: 46, f: [64, 160], w: [122, 126] }, { h: [76, 112], t: 46, f: [64, 160], w: [98, 108] }], eq: 'grip', set: '<path class="prop" d="M90 122L124 90M106 106L118 164"/>' },
cablerow: { p: [{ h: [68, 128], t: 12, f: [136, 134], w: [122, 96] }, { h: [68, 128], t: -4, f: [136, 134], w: [86, 104] }], eq: 'cable', at: [188, 100], set: '<path class="prop" d="M46 138H104M60 138V164M142 120V150"/>' },
dbrow: { p: [{ h: [70, 98], t: 78, f: [60, 160], f2: [80, 160], w: [114, 136], w2: [128, 134] }, { h: [70, 98], t: 78, f: [60, 160], f2: [80, 160], w: [92, 104], w2: [128, 134] }], eq: 'db', set: '<path class="prop" d="M102 140H176M112 140V164M166 140V164"/>' },
latpull: { v: 'f', p: [{ y: 116, w: [42, 28], f: [18, 160] }, { y: 116, w: [38, 74], f: [18, 160] }], eq: 'barh', at: [100, -26], eb: 1, set: '<path class="prop" d="M74 126H126M100 126V164"/>' },
pullup: { v: 'f', p: [{ y: 82, w: [34, -8], f: [8, 152] }, { y: 50, w: [34, -8], f: [8, 120] }], eq: '', eb: 1, set: topbar },
shrug: { v: 'f', p: [{ y: 86, w: [25, 90], f: [12, 160], sy: 3 }, { y: 86, w: [25, 80], f: [12, 160], sy: -7 }], eq: 'dbh', eb: -1 },
bbshrug: { v: 'f', p: [{ y: 86, w: [25, 90], f: [12, 160], sy: 3 }, { y: 86, w: [25, 80], f: [12, 160], sy: -7 }], eq: 'barlong', eb: -1 },
curl: { p: [{ ...stand, ua: 0, fa: 12 }, { ...stand, ua: 10, fa: 142 }], eq: 'bar' },
inccurl: { p: [{ h: [108, 124], t: -42, f: [146, 160], ua: -4, fa: 6 }, { h: [108, 124], t: -42, f: [146, 160], ua: 4, fa: 138 }], eq: 'db', set: '<path class="prop" d="M64 78L104 134H140M112 134V164M82 104V164"/>' },
pushdown: { p: [{ h: [98, 86], t: 8, f: [100, 160], ua: 4, fa: 118 }, { h: [98, 86], t: 8, f: [100, 160], ua: 0, fa: 6 }], eq: 'cable', at: [134, -22] },
ohtri: { p: [{ h: [98, 88], t: 14, f: [116, 160], f2: [80, 160], ua: 160, fa: 262 }, { h: [98, 88], t: 14, f: [116, 160], f2: [80, 160], ua: 158, fa: 160 }], eq: 'cable', at: [14, 8] },
extrot: { v: 'f', p: [{ y: 86, w: [2, 64], w2: [-26, 88], f: [12, 160] }, { y: 86, w: [46, 62], w2: [-26, 88], f: [12, 160] }], eq: 'cable1', at: [16, 62], eb: -1, elbow: [22, 64] },
plank: { p: [{ h: [95.4, 145], t: 80, f: [22, 158], w: [164, 161] }, { h: [95.2, 143], t: 80, f: [22, 158], w: [164, 161] }], eq: '' },
pallof: { v: 'f', p: [{ y: 90, w: [3, 62], w2: [-3, 62], f: [18, 160] }, { y: 90, w: [3, 54], w2: [-3, 54], f: [18, 160] }], eq: 'cablep', at: [16, 58], eb: -1 },
hangknee: { p: [{ h: [100, 87], t: 0, th: 0, sh: 0, w: [100, -8] }, { h: [103, 86], t: -6, th: 108, sh: 8, w: [100, -8] }], eq: '', set: topbar },
backext: { p: [{ h: [97, 105], t: 128, f: [44, 158], w: [122, 122] }, { h: [97, 105], t: 46, f: [44, 158], w: [128, 92] }], eq: '', set: '<path class="prop" d="M82 122L108 112M96 118V164M32 150L50 164"/>' },
neckflex: { p: [{ ...L, w: [90, 104], nod: -12 }, { ...L, w: [90, 104], nod: 42 }], eq: 'head', set: bench, face: 1 },
neckext: { p: [{ h: [110, 116], t: -90, f: [182, 122], w: [70, 150], nod: -42 }, { h: [110, 116], t: -90, f: [182, 122], w: [70, 150], nod: 2 }], eq: 'headt', set: bench, face: -1 },
neckside: { v: 'f', p: [{ y: 86, w: [24, 90], f: [12, 160], nod: -4 }, { y: 86, w: [24, 90], f: [12, 160], nod: 34 }], eq: '', eb: -1 },
boxjump: { p: [{ h: [44, 122], t: 42, f: [62, 160], w: [44, 122] }, { h: [92, 48], t: 14, f: [98, 104], w: [124, 34] }, { h: [122, 78], t: 34, f: [142, 124], w: [166, 66] }, { h: [138, 50], t: 2, f: [140, 124], w: [146, 52] }], eq: '', set: '<rect class="box" x="116" y="130" width="62" height="34" rx="3"/>' },
jumpsquat: { p: [{ h: [76, 120], t: 38, f: [100, 160], w: [78, 126] }, { h: [100, 56], t: 2, f: [98, 131], w: [120, 6] }], eq: '' },
medslam: { p: [{ h: [100, 86], t: -4, f: [100, 160], w: [104, -6] }, { h: [72, 116], t: 52, f: [98, 160], w: [126, 132] }], eq: 'ball' },
medrot: { p: [{ h: [84, 94], t: -8, f: [112, 160], f2: [66, 160], w: [58, 84], w2: [58, 84] }, { h: [98, 92], t: 8, f: [112, 160], f2: [70, 158], w: [150, 58], w2: [150, 58] }], eq: 'ball', set: '<path class="prop" d="M186 0V164"/>' },
farmer: { p: [{ h: [100, 88], t: 2, f: [120, 160], f2: [82, 157], w: [102, 91], w2: [102, 91] }, { h: [100, 86], t: 2, f: [100, 160], f2: [102, 152], w: [102, 89], w2: [102, 89] }, { h: [100, 88], t: 2, f: [82, 157], f2: [120, 160], w: [102, 91], w2: [102, 91] }], eq: 'db' },
shadow: { p: [guard, { ...guard, t: 10, w: [148, 38] }, guard, { ...guard, h: [98, 90], t: 14, w2: [156, 40] }], loop: 1, eq: '', ms: 700 },
sprawl: { p: [{ ...guard, h: [90, 100], t: 24, w: [128, 60], w2: [122, 64] }, { h: [84, 126], t: 74, f: [82, 160], f2: [72, 160], w: [134, 160], w2: [128, 160] }, { h: [88, 115], t: 74, f: [24, 150], f2: [28, 153], w: [133, 160], w2: [128, 160] }, { h: [88, 148], t: 62, f: [14, 157], f2: [15.5, 159], w: [130, 161], w2: [126, 161] }], eq: '', ms: 560, hold: 90, lift: 6 },
bikeint: { p: [[12, 0], [0, 12], [-12, 0], [0, -12]].map(([x, y]) => ({ h: [78, 80], t: 34, f: [106 + x, 136 + y], f2: [106 - x, 136 - y], w: [136, 66] })), loop: 1, ms: 330, eq: '', set: '<circle class="wheel" cx="156" cy="138" r="24"/><circle class="wheel" cx="106" cy="136" r="12"/><path class="prop" d="M66 88H88M78 88L104 136L156 138L138 66"/>' },
walk: { p: [{ h: [98, 80], t: 8, f: [120, 146], f2: [80, 153], w: [92, 82], w2: [122, 72] }, { h: [98, 78], t: 8, f: [100, 151], f2: [102, 144], w: [106, 82], w2: [106, 82] }, { h: [98, 80], t: 8, f: [80, 153], f2: [120, 146], w: [122, 72], w2: [92, 82] }], eq: '', set: '<path class="prop" d="M40 164L164 144M164 144V70L148 66"/>' },
};
const mix = (a, b, k) => { const o = {}; for (const i in a) { const x = a[i], y = b[i] ?? x; o[i] = Array.isArray(x) ? [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k] : x + (y - x) * k; } return o; };
function ik(a, c, l1, l2, s) {
  let dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || .01;
  if (d > l1 + l2 - .1) { const k = (l1 + l2 - .1) / d; dx *= k; dy *= k; d *= k; }
  const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - m * m));
  return [[a[0] + dx * m / d + s * h * dy / d, a[1] + dy * m / d - s * h * dx / d], [a[0] + dx, a[1] + dy]];
}
const fk = (a, d1, d2, l1, l2) => { const j = [a[0] + l1 * Math.sin(rad(d1)), a[1] + l1 * Math.cos(rad(d1))]; return [j, [j[0] + l2 * Math.sin(rad(d2)), j[1] + l2 * Math.cos(rad(d2))]]; };
const n = v => v.toFixed(1), ln = (c, ...p) => `<path class="${c}" d="M${p.map(q => n(q[0]) + ' ' + n(q[1])).join('L')}"/>`, ci = (c, p, r) => `<circle class="${c}" cx="${n(p[0])}" cy="${n(p[1])}" r="${r}"/>`;
const SEG = { 대퇴사두: 'th', 햄스트링: 'th', 둔근: 'gl', 종아리: 'sh', 가슴: 'to', 등: 'to', 복근: 'to', 허리: 'to', 심폐: 'to', '어깨 앞': 'de', '어깨 옆': 'de', '어깨 뒤': 'de', 회전근개: 'de', 승모: 'nk', 목: 'nk', 이두: 'ua', 삼두: 'ua', 전완: 'fa' };
const db = p => `<path class="iron" d="M${n(p[0] - 9)} ${n(p[1])}h18"/><path class="iron2" d="M${n(p[0] - 9)} ${n(p[1] - 5)}v10M${n(p[0] + 9)} ${n(p[1] - 5)}v10"/>`;
const plate = (p, r = 19) => ci('plate', p, r) + ci('hub', p, 4);
const cable = (a, p) => ln('cable', a, p) + ci('pulley', a, 5);
function frame(id, k) {
  const g = FIGS[id], q = pose(g, k), on = {}; for (const m of (root.Core ? root.Core.EX[id].m : [])) on[SEG[m]] = 1;
  const c = (s, far) => (far ? 'far' : 'near') + (on[s] ? ' on' : '');
  let o = '<path class="floor" d="M6 166H194"/>' + (g.set || '');
  if (g.v === 'f') {
    const cx = 100, sy = q.y - T + (q.sy || 0), hd = [cx + 20 * Math.sin(rad(q.nod || 0)), sy - 20 * Math.cos(rad(q.nod || 0))], M = p => [200 - p[0], p[1]];
    const arm = (w, s) => { const a = [cx + 17, sy + 2]; return g.elbow ? [a, [cx + g.elbow[0], g.elbow[1]], w] : [a, ...ik(a, w, U, F, s)]; };
    const leg = (() => { const a = [cx + 8, q.y], [kn, ft] = ik(a, [cx + q.f[0], q.f[1]], H, S, 1); return [a, kn, ft]; })();
    const R = arm([cx + q.w[0], q.w[1]], g.eb), l = q.w2 ? (() => { const a = [cx - 17, sy + 2], w = [cx + q.w2[0], q.w2[1]]; return [a, ...ik(a, w, U, F, 1)]; })() : R.map(M);
    for (const A of [leg, leg.map(M)]) o += ln(c('th'), A[0], A[1]) + ln(c('sh'), A[1], A[2]) + ln('near foot', A[2], [A[2][0] + (A[2][0] > 100 ? 5 : -5), A[2][1] + 4]);
    if (on.gl) o += ci('spot', [cx, q.y], 9);
    o += `<path class="body ${on.to ? 'on' : ''}" d="M${cx - 16} ${n(sy + 1)}L${cx + 16} ${n(sy + 1)}L${cx + 9} ${n(q.y)}L${cx - 9} ${n(q.y)}Z"/>` + ln(c('nk') + ' neck', [cx, sy], hd) + ci('head', hd, 10.5);
    if (g.eq === 'cable1') o += cable(g.at, R[2]);
    if (g.eq === 'cablep') o += cable(g.at, [97, q.w[1]]);
    for (const A of [R, l]) o += ln(c('ua'), A[0], A[1]) + ln(c('fa'), A[1], A[2]) + (on.de ? ci('spot', A[0], 7) : '');
    if (g.eq === 'dbh') o += db(R[2]) + db(l[2]);
    if (g.eq === 'grip2') o += ci('hub', R[2], 4) + ci('hub', l[2], 4);
    if (g.eq === 'barh') o += cable(g.at, [100, R[2][1]]) + ln('iron', [48, R[2][1] + 3], [100, R[2][1]], [152, R[2][1] + 3]);
    if (g.eq === 'barlong') o += ln('iron', [28, R[2][1]], [172, R[2][1]]) + `<path class="plateedge" d="M36 ${n(R[2][1] - 18)}v36M164 ${n(R[2][1] - 18)}v36"/>`;
    return o;
  }
  const h = q.h, sh = [h[0] + T * Math.sin(rad(q.t)), h[1] - T * Math.cos(rad(q.t))], na = rad(q.t + (q.nod || 0)), hd = [sh[0] + 20 * Math.sin(na), sh[1] - 20 * Math.cos(na)];
  const arm = (w, u) => [sh, ...(u !== undefined ? fk(sh, u, q.fa, U, F) : ik(sh, w, U, F, g.eb ?? -1))];
  const leg = (f, th) => [h, ...(th !== undefined ? fk(h, th, q.sh, H, S) : ik(h, f, H, S, 1))];
  const A = arm(q.w, q.ua), G = leg(q.f, q.th), A2 = q.w2 ? arm(q.w2) : null, G2 = q.f2 ? leg(q.f2) : null;
  const dl = (X, far) => ln(c('th', far), X[0], X[1]) + ln(c('sh', far), X[1], X[2]) + ln((far ? 'far' : 'near') + ' foot', X[2], far || !q.to ? foot(X, id) : q.to);
  const da = (X, far) => ln(c('ua', far), X[0], X[1]) + ln(c('fa', far), X[1], X[2]);
  if (A2) o += da(A2, 1); if (G2) o += dl(G2, 1);
  if (g.eq === 'barback') o += plate([sh[0] - 5, sh[1] - 3]);
  o += dl(G) + (on.gl ? ci('spot', h, 10) : '') + ln('trunk' + (on.to ? ' on' : ''), h, sh) + ln(c('nk') + ' neck', sh, hd) + ci('head', hd, 10.5);
  const fa = g.face ?? 1; o += ln('nose', [hd[0] + fa * 9 * Math.cos(na), hd[1] + fa * 9 * Math.sin(na)], [hd[0] + fa * 13 * Math.cos(na), hd[1] + fa * 13 * Math.sin(na)]);
  if (g.eq === 'cable') o += cable(g.at, A[2]);
  if (g.eq === 'bar') o += plate(A[2]);
  if (g.eq === 'barhip') o += plate([h[0] - 1, h[1] - 13]);
  o += da(A) + (on.de ? ci('spot', sh, 7.5) : '');
  if (g.eq === 'db') o += db(A[2]);
  if (g.eq === 'dbv') o += `<path class="iron2" d="M${n(A[2][0] - 6)} ${n(A[2][1] - 9)}h12M${n(A[2][0] - 6)} ${n(A[2][1] + 9)}h12"/><path class="iron" d="M${n(A[2][0])} ${n(A[2][1] - 9)}v18"/>`;
  if (g.eq === 'ball') o += ci('ball', A[2], 10);
  if (g.eq === 'grip') o += ci('hub', A[2], 5);
  if (g.eq === 'pad') o += ci('pad', [G[2][0] + 7 * Math.cos(rad(q.sh)), G[2][1] - 7 * Math.sin(rad(q.sh))], 6);
  if (g.eq === 'padb') o += ci('pad', [G[2][0] - 7 * Math.cos(rad(q.sh)), G[2][1] + 7 * Math.sin(rad(q.sh))], 6);
  if (g.eq === 'sled') o += ln('plateedge', [G[2][0] - 8, G[2][1] + 14], [G[2][0] + 14, G[2][1] - 22]);
  if (g.eq === 'head') o += plate([hd[0] + 13 * Math.cos(na), hd[1] + 13 * Math.sin(na)], 7);
  if (g.eq === 'headt') o += plate([hd[0] + 13 * Math.cos(na), hd[1] + 13 * Math.sin(na)], 7);
  return o;
}
function foot(X) { // toes: flat on the floor, or in line with the shin when the leg is off the ground
  const [, k, f] = X; if (f[1] > 140 && f[1] <= 162 && Math.abs(f[0] - k[0]) < 34) return [f[0] + 11, f[1] + 3];
  const a = Math.atan2(f[1] - k[1], f[0] - k[0]) - Math.PI / 2; if (f[1] > 140) return [f[0] + 4, f[1] + 6];
  return [f[0] + 10 * Math.cos(a), f[1] + 10 * Math.sin(a)];
}
const ease = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
function pose(g, k) {
  const m = g.p.length, a = Math.floor(k), f = k - a, A = g.p[a % m], B = g.p[(a + 1) % m], q = mix(A, B, f);
  if (g.lift) for (const i of ['f', 'f2']) if (q[i] && Math.abs(A[i][0] - B[i][0]) > 8) q[i][1] -= 4 * f * (1 - f) * g.lift; // a stepping foot leaves the floor
  return q;
}
function at(g, ms) {
  const m = g.p.length, seg = g.ms || 1150, hold = g.loop ? 0 : g.hold ?? 260, u = seg + hold; let i = Math.floor(ms / u), f = Math.min(1, (ms % u) / seg);
  if (g.loop) return (i % m) + (g.ms < 500 ? f : ease(f));
  const c = 2 * (m - 1); i %= c; return i < m - 1 ? i + ease(f) : c - i - ease(f);
}
const svg = (id, k = 0) => `<svg viewBox="0 -30 200 202" role="img" aria-label="${root.Core ? root.Core.EX[id].name : id} 동작 그림">${frame(id, k)}</svg>`;
let live = null;
function play(el, id) {
  stop(); el.innerHTML = svg(id); const s = el.firstChild, g = FIGS[id], t0 = performance.now(); let prev = 0;
  if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.innerHTML = svg(id, 0) + svg(id, g.p.length - 1); el.classList.add('two'); return; }
  const me = live = {}; (function loop(t) { if (live !== me || !s.isConnected) return; if (t - prev > 30) { prev = t; s.innerHTML = frame(id, at(g, Math.max(0, t - t0))); } requestAnimationFrame(loop); })(t0);
}
function stop() { live = null; }
const api = { FIGS, LEN: { T, U, F, H, S }, pose, ik, svg, play, stop, frame };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Fig = api;
})(typeof window !== 'undefined' ? window : globalThis);
