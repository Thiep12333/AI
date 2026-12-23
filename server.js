// Hội Làng Sapo - bản trực tuyến nhiều phòng. Chạy: npm start
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = +process.env.PORT || 3000;
const MAX = 300;
const MAX_ROOMS = 40, ROOM_IDLE = 2 * 3600e3;
const QDEFAULT = fs.readFileSync(path.join(__dirname, 'cauhoi.txt'), 'utf8');
const MDEFAULT = fs.readFileSync(path.join(__dirname, 'sodong.txt'), 'utf8');
const FILES = {
  '/': ['play.html', 'text/html; charset=utf-8'], '/host': ['host.html', 'text/html; charset=utf-8'],
  '/qr.js': ['qr.js', 'text/javascript'], '/scene.js': ['scene.js', 'text/javascript; charset=utf-8'],
  '/b6v.woff2': ['b6v.woff2', 'font/woff2'], '/b6l.woff2': ['b6l.woff2', 'font/woff2'],
  '/b8v.woff2': ['b8v.woff2', 'font/woff2'], '/b8l.woff2': ['b8l.woff2', 'font/woff2'],
};
const server = http.createServer((q, r) => {
  if (q.url === '/healthz') return r.end('ok');
  const f = FILES[q.url.split('?')[0]];
  if (!f) { r.writeHead(404); return r.end('404'); }
  fs.readFile(path.join(__dirname, 'public', f[0]), (e, b) => {
    if (e) { r.writeHead(500); return r.end(); }
    r.writeHead(200, { 'Content-Type': f[1], 'Cache-Control': f[1].startsWith('font') ? 'max-age=86400' : 'no-cache' });
    r.end(b);
  });
});

/* ---------- Luật chơi (chỉnh số ở đây) ---------- */
const INTRO = 6000;              // thời gian đọc luật
const TUG_TIME = 30000;          // kéo co
const DUCK_TIME = 45000, DUCK_TAPS = 130;
const BUFF_TIME = 60000, BUFF_TAPS = 110; // số lần bấm để tới đích
const GRACE = 1000;               // thời gian kịp dừng tay khi trâu thức
const Q_TIME = 10000, Q_SHOW = 5000;
const Q_MAX = 15;                // tối đa số câu mỗi ván (chọn ngẫu nhiên từ bộ câu hỏi)
const MOLE_TIME = 30000, MOLE_FULL = 45; // đập chuột: số con để đi hết sân
const CAKE_ROUNDS = 3;           // canh giờ vớt bánh: số nồi
const RPS_PICK = 6000, RPS_SHOW = 4000, RPS_MAX = 15;
const MAJ_ROUNDS = 8, MAJ_PICK = 10000, MAJ_SHOW = 5000, MAJ_PTS = [15, 5]; // điểm khi trùng nhóm đông nhất, đông nhì
const SAP_TIME = 45000;          // nhảy sạp
const SAP_GAP = [900, 430];      // khoảng cách giữa hai nhịp (ms): lúc đầu và lúc cuối
const COM_TIME = 45000, COM_FULL = 27000; // thổi cơm: tổng thời gian, và số ms giữ đúng lửa để cơm chín
const GAMES = ['tug', 'duck', 'buff', 'quiz', 'mole', 'cake', 'rps', 'major', 'sap', 'com', 'boat', 'pot', 'pole', 'con', 'dragon', 'paint'];
const BOAT_TIME = 45000, BOAT_GAP = [850, 560], BOAT_NEED = 0.7; // đua thuyền: cần đạt bao nhiêu phần điểm nhịp tối đa để tới đích
const POT_ROUNDS = 4, POT_DARK = [2600, 3400], POT_GO = 9500;    // đập niêu: gậy biến mất sau ..., hết lượt sau ...
const POLE_TIME = 45000;         // leo cột mỡ (sức bền chỉnh ở play.html)
const CON_TIME = 45000, CON_FULL = 15; // ném còn
const DR_TIME = 75000, DR_STEP = 6, DW = 26, DH = 13, DR_FRUIT = 6; // rồng rắn: DR_STEP x 100ms mỗi bước
const PAINT_TIME = 75000, PAINT_EACH = 12; // vẽ tranh: số ô trung bình mỗi người
const SIGN = ['Búa', 'Kéo', 'Bao'];
const MAX_RATE = 15;             // tối đa số lần bấm mỗi giây được tính

/* ---------- Một phòng chơi ---------- */
function makeRoom(code, key) {
let qtext = QDEFAULT, mtext = MDEFAULT, seen = Date.now();
const players = new Map();       // token -> người chơi
const hosts = new Set();
let phase = 'lobby', game = null, until = 0, G = {}, nextId = 1;
const teams = ['Đội Đỏ', 'Đội Xanh'];
const now = () => Date.now();
const list = () => [...players.values()];
const active = () => list().filter(p => p.on);

function questions() {
  return qtext.replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.trim())
      .filter(l => l && l[0] !== '#').map(l => l.split('|').map(s => s.trim()))
      .filter(a => a.length === 4 && a[0] && a[1] && a[2] && /^[ab]$/i.test(a[3]))
      .map(a => ({ q: a[0], o: [a[1], a[2]], c: a[3].toUpperCase() === 'A' ? 0 : 1 }));
}

const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const asked = new Set();         // câu đã hỏi trong phòng này
function deck() {                // xáo ngẫu nhiên, câu chưa hỏi lên trước
  const all = mix(questions()); let fresh = all.filter(q => !asked.has(q.q));
  if (!fresh.length) { asked.clear(); fresh = all; }
  return [...fresh, ...all.filter(q => !fresh.includes(q))].slice(0, Q_MAX).map(q =>
    /^(đúng|sai)$/i.test(q.o[0]) || Math.random() < 0.5 ? q : { q: q.q, o: [q.o[1], q.o[0]], c: 1 - q.c });
}

/* Trò chơi theo lượt: vớt bánh (cake), oẳn tù tì (rps), số đông (major) */
const byRound = () => game === 'cake' || game === 'rps' || game === 'major' || game === 'pot';
const majQs = () => mtext.replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.trim()).filter(l => l && l[0] !== '#')
  .map(l => l.split('|').map(s => s.trim())).filter(a => a.length >= 3 && a.length <= 5 && a.every(Boolean)).map(a => ({ q: a[0], o: a.slice(1) }));
const majAsked = new Set();
function majDeck() {
  const all = mix(majQs()); let f = all.filter(q => !majAsked.has(q.q)); if (!f.length) { majAsked.clear(); f = all; }
  return [...f, ...all.filter(q => !f.includes(q))].slice(0, MAJ_ROUNDS).map(q => ({ q: q.q, o: mix([...q.o]) }));
}
function nextR() {
  const t = now(); G.i++; G.st = 'go'; G.note = '';
  for (const p of list()) Object.assign(p.r, { ans: -1, ms: 0, hit: false, x: 0, bAt: t + 600 + Math.random() * 4500 });
  if (game === 'cake') { G.st = 'ready'; G.T = G.Ts[G.i]; until = t + 4000; }
  if (game === 'pot') { G.st = 'ready'; until = t + 3000; G.prize = crypto.randomInt(0, 5); G.per = 2300 + Math.random() * 1300 - G.i * 150; G.ph = Math.random() * 6.28; G.dk = POT_DARK[0] + Math.random() * (POT_DARK[1] - POT_DARK[0]); }
  if (game === 'rps') until = t + RPS_PICK;
  if (game === 'major') { majAsked.add(G.qs[G.i].q); G.w = G.qs[G.i].o.map(() => Math.random() ** 2 + 0.1); until = t + MAJ_PICK; }
}
const potPos = ms => 0.5 - 0.45 * Math.cos(ms / G.per * 6.2832 + G.ph);
function goR() { // nồi bánh bắt đầu tính giờ
  if (game === 'pot') { G.st = 'go'; G.t0 = now(); until = G.t0 + POT_GO; for (const p of list()) p.r.bAt = G.t0 + G.dk + 500 + Math.random() * 4500; return; }
  G.st = 'go'; G.t0 = now(); until = G.t0 + G.T * 1000 + 4000;
  for (const p of list()) p.r.bAt = G.t0 + G.T * 1000 + (Math.random() + Math.random() + Math.random() - 1.5) * 2600;
}
const sec = ms => (ms / 1000).toFixed(2).replace('.', ',');
function showR() {
  G.st = 'show'; const a = active().filter(p => p.r.alive);
  if (game === 'cake') {
    let best = null; until = now() + 6000;
    for (const p of a) { const r = p.r, T = G.T * 1000; r.e = r.ans < 0 ? 5000 : Math.min(5000, Math.abs(r.ms - T)); r.err += r.e; r.x = r.ans < 0 ? 0.02 : Math.max(0.03, Math.min(0.97, 0.5 + (r.ms - T) / 8000)); if (r.ans >= 0 && (!best || r.e < best.r.e)) best = p; }
    for (const p of list()) if (!a.includes(p)) p.r.err += 5000;
    if (best) { best.r.hit = true; G.note = `Chuẩn nhất: ${best.name}, lệch ${sec(best.r.e)} giây`; } else G.note = 'Không ai vớt bánh, bánh nhừ hết rồi!';
  }
  if (game === 'pot') {
    until = now() + 5000; let n = 0;
    for (const p of a) { const r = p.r, c = 0.1 + 0.2 * G.prize; if (r.ans < 0) { r.e = 0; r.err += 1; r.x = 0.02; continue; }
      const d = Math.abs((r.x = potPos(r.ms)) - c); r.err += d; r.e = d < 0.035 ? 3 : d < 0.1 ? 2 : 0; r.ok += r.e; r.hit = r.e > 0; if (r.hit) n++; }
    G.note = n ? n + ' người đập trúng niêu có quà!' : 'Không ai đập trúng, quà còn nguyên!';
  }
  if (game === 'rps') {
    until = now() + RPS_SHOW; const c = G.chief = crypto.randomInt(0, 3);
    const stay = a.filter(p => p.r.ans >= 0 && (p.r.ans === c || (p.r.ans + 1) % 3 === c));
    for (const p of stay) p.r.ok++;
    if (!stay.length && a.length) G.note = 'Trưởng làng thắng tất cả! Cả làng được chơi lại.';
    else { for (const p of list()) if (p.r.alive && !stay.includes(p)) { p.r.alive = false; p.r.out = G.i; } G.note = `Trưởng làng ra ${SIGN[c]}: ${a.length - stay.length} người bị loại, còn ${stay.length}`; }
  }
  if (game === 'major') {
    until = now() + MAJ_SHOW; const o = G.qs[G.i].o;
    G.cnt = o.map((_, k) => a.filter(p => p.r.ans === k).length);
    const lv = [...new Set(G.cnt.filter(Boolean))].sort((x, y) => y - x);
    G.lv = G.cnt.map(c => c ? lv.indexOf(c) : -1);
    for (const p of a) if (p.r.ans >= 0) { const k = G.lv[p.r.ans]; p.r.e = MAJ_PTS[k] || 0; p.r.ok += p.r.e; p.r.hit = k === 0; } else p.r.e = 0;
    G.note = lv.length ? 'Số đông chọn: ' + o.filter((_, k) => G.lv[k] === 0).join(' và ') : 'Chưa có ai chọn!';
  }
}
function lastR() {
  if (game === 'rps') return G.i + 1 >= RPS_MAX || (!G.solo && active().filter(p => p.r.alive).length <= 1);
  return G.i + 1 >= G.n;
}
function act(p, m) { // người chơi chọn trong lượt
  const r = p.r; if (phase !== 'play' || !byRound() || G.st !== 'go' || !r.alive || r.ans >= 0) return;
  if (game === 'cake' || game === 'pot') { const el = now() - G.t0; r.ms = Number.isFinite(m.ms) && Math.abs(m.ms - el) < 2500 ? Math.max(0, m.ms) : el; r.ans = 0; if (game === 'pot' && r.ms < G.dk - 60) { r.ans = -1; return; } }
  else { const n = game === 'rps' ? 3 : G.qs[G.i].o.length; if (!Number.isInteger(m.i) || m.i < 0 || m.i >= n) return; r.ans = m.i; }
  r.taps++; send(p);
}
function rInfo() {
  const o = { i: G.i + 1, n: G.n, st: G.st, note: G.note };
  if (game === 'cake') { o.T = G.T; if (G.st === 'go') o.el = now() - G.t0; }
  if (game === 'pot') { o.pz = G.prize; o.per = G.per; o.ph = G.ph; o.dk = G.dk; if (G.st === 'go') o.el = now() - G.t0; }
  if (game === 'rps' && G.st === 'show') o.chief = G.chief;
  if (game === 'major') { o.q = G.qs[G.i].q; o.o = G.qs[G.i].o; if (G.st === 'show') { o.cnt = G.cnt; o.lv = G.lv; } }
  return o;
}
function mole(p, m) { // số chuột và gà vừa đập
  if (phase !== 'play' || game !== 'mole') return; const t = now(), r = p.r;
  r.budget = Math.min(8, r.budget + (t - r.bt) / 1000 * 6); r.bt = t;
  const g = Math.min(Math.max(0, m.g | 0), Math.floor(r.budget)), b = Math.min(9, Math.max(0, m.b | 0)); r.budget -= g;
  r.taps += g + b; r.ok = Math.max(0, r.ok + g - 2 * b); r.x = Math.min(1, r.ok / MOLE_FULL);
}

/* Nhảy sạp: danh sách nhịp [thời điểm, chân 0 trái / 1 phải], gửi một lần đầu ván */
function sapNotes(T = SAP_TIME, GAP = SAP_GAP) {
  const n = []; let t = 2600, a = -1, same = 0;
  while (t < T - 2500) {
    let s = Math.random() * 2 | 0; if (s === a && ++same > 1) { s = 1 - s; } if (s !== a) same = 0; a = s;
    n.push([Math.round(t), s]); t += GAP[0] + (GAP[1] - GAP[0]) * t / T;
  }
  return n;
}
function sendNotes(ws) { if ((game === 'sap' || game === 'boat') && G.notes) out(ws, { t: 'notes', n: G.notes }); if (game === 'paint' && G.tg) out(ws, { t: 'pic', w: G.w, h: G.h, tg: G.tg.join(''), g: G.g.map(a => a.map(c => c < 0 ? '.' : c).join('')) }); }
const crew = k => Math.max(1, active().filter(p => p.team === k).length);
/* Đua thuyền rồng: điểm nhịp của cả đội đẩy thuyền đi; s: số lần chèo loạn */
function rowBoat(p, m) {
  if (phase !== 'play' || game !== 'boat') return; const r = p.r, el = now() - G.t0 + 500, cap = 2 * G.notes.filter(n => n[0] <= el).length, old = r.ok;
  r.ok = Math.max(0, Math.min(cap, r.ok + Math.max(0, m.p | 0) - Math.min(5, Math.max(0, m.s | 0)))); r.taps++; G.sum[p.team] += r.ok - old;
  r.x = Math.min(1, r.ok / (2 * G.notes.length));
}
/* Leo cột mỡ: máy người chơi tính sức, máy chủ chỉ chặn leo nhanh bất thường */
function pole(p, m) {
  if (phase !== 'play' || game !== 'pole' || p.r.fin || !Number.isFinite(m.x)) return; const r = p.r, t = now(), x = Math.max(0, Math.min(1, m.x));
  r.taps++; r.hit = x < r.x - 0.05; r.x = Math.min(x, r.x + 0.03 + (t - r.bt) / 1000 * 0.2); r.bt = t;
  if (r.x >= 1) { r.fin = ++G.fin; r.hit = false; send(p); }
}
function con(p) {
  if (phase !== 'play' || game !== 'con') return; const r = p.r, t = now(); if (t - r.bt < 700) return;
  r.bt = t; r.ms = t; r.taps++; r.ok++; r.x = Math.min(1, r.ok / CON_FULL); r.hit = true; setTimeout(() => { r.hit = false; }, 700);
}
/* Rồng rắn lên mây: cả đội bỏ phiếu hướng đi. 0 phải, 1 xuống, 2 trái, 3 lên */
function newDragons() {
  const mk = (x, y, d) => ({ c: [0, 1, 2, 3, 4].map(i => y * DW + (x + (d ? i : -i))), d: d ? 2 : 0, z: 0 });
  G.dr = [mk(6, 3, 0), mk(DW - 7, DH - 4, 1)]; G.fr = []; G.n = 0; while (G.fr.length < DR_FRUIT) fruit();
}
function fruit() { const c = crypto.randomInt(0, DW * DH); if (!G.fr.includes(c) && !G.dr.some(d => d.c.includes(c))) G.fr.push(c); }
function vote(p, d) { if (phase !== 'play' || game !== 'dragon' || !Number.isInteger(d) || d < 0 || d > 3) return; p.r.v = d; p.r.vt = G.n; p.r.taps++; }
function stepDragons() {
  G.n++; const eaten = [];
  G.dr.forEach((D, k) => {
    const v = [0, 0, 0, 0], team = active().filter(p => p.team === k && p.r.v >= 0 && G.n - p.r.vt <= 4); for (const p of team) v[p.r.v]++;
    v[(D.d + 2) % 4] = 0; let b = D.d; for (let i = 0; i < 4; i++) if (v[i] > v[b]) b = i;
    D.v = v; D.d = b; for (const p of team) if (p.r.v === b && p.r.vt === G.n - 1) p.r.ok++;
    if (D.z > 0) { D.z--; return; }
    const h = D.c[0], x = (h % DW + [1, 0, -1, 0][b] + DW) % DW, y = ((h / DW | 0) + [0, 1, 0, -1][b] + DH) % DH, n = y * DW + x; D.c.unshift(n);
    const f = G.fr.indexOf(n); if (f >= 0) { G.fr.splice(f, 1); eaten.push(k); } else D.c.pop();
  });
  const hit = [0, 1].map(k => !G.dr[k].z && G.dr[1 - k].c.includes(G.dr[k].c[0]));
  hit.forEach((h, k) => { if (h) { const D = G.dr[k]; D.c.length = Math.max(3, D.c.length - 3); D.z = 3; } });
  let q = 0; while (G.fr.length < DR_FRUIT && q++ < 200) fruit();
}
/* Vẽ tranh cả làng: hai đội tô cùng một bức tranh mẫu */
const PICS = [
  (x, y) => { const a = Math.abs(x - 0.6); if (y > 0.82) return 3; if (Math.hypot(x - 1.13, y - 0.18) < 0.12) return 1; if (y > 0.2 && y < 0.27 && a < 0.42) return 1; if (y >= 0.27 && y < 0.5 && a < 0.4 + (y - 0.27) * 0.75) return 2; if (y >= 0.5 && a < 0.42) return a < 0.09 && y > 0.58 ? 4 : a > 0.36 || Math.abs(a - 0.2) < 0.03 ? 2 : 5; return 0; },
  (x, y) => { if (y > 0.88 + 0.05 * Math.sin(x * 14)) return 3; if (Math.hypot(x - 0.33, y - 0.43) < 0.035) return 4; if (Math.hypot(x - 0.33, y - 0.43) < 0.075) return 5; const e = ((x - 0.58) / 0.4) ** 2 + ((y - 0.5) / 0.26) ** 2; if (e < 1) return y > 0.6 ? 1 : Math.abs((x * 7) % 1 - 0.5) < 0.12 && x > 0.5 ? 1 : 2; if (x > 0.9 && x < 1.22 && Math.abs(y - 0.5) < (x - 0.88) * 0.95) return 1; if (y > 0.13 && y < 0.3 && Math.abs(x - 0.62) < (y - 0.1) * 1.3) return 2; if (Math.hypot(x - 0.12, y - 0.3) < 0.05 || Math.hypot(x - 0.2, y - 0.14) < 0.04) return 5; return 0; },
  (x, y) => { const X = x - 0.667, P = (a, l, w) => { const c = Math.cos(a), s = Math.sin(a), u = X * c + (y - 0.62) * s, v = -X * s + (y - 0.62) * c; return ((u - l) / l) ** 2 + (v / w) ** 2 < 1; }; if (Math.hypot(X, (y - 0.6) * 1.3) < 0.09) return 1; if (P(-1.571, 0.25, 0.11)) return 5; if (P(-1.05, 0.25, 0.1) || P(-2.09, 0.25, 0.1)) return 2; if (P(-0.5, 0.25, 0.09) || P(-2.64, 0.25, 0.09)) return 5; if (P(-0.08, 0.24, 0.07) || P(-3.06, 0.24, 0.07)) return 2; if (((x - 0.3) / 0.24) ** 2 + ((y - 0.86) / 0.07) ** 2 < 1 || ((x - 1.05) / 0.22) ** 2 + ((y - 0.88) / 0.06) ** 2 < 1) return 3; if (Math.abs(X) < 0.025 && y > 0.6) return 4; return 0; },
];
function newPaint() {
  const n = Math.max(crew(0), crew(1)) * PAINT_EACH; let k = 3; while (k < 8 && (k + 1) * 4 * (k + 1) * 3 <= n) k++;
  G.w = k * 4; G.h = k * 3; const f = PICS[crypto.randomInt(0, PICS.length)]; G.tg = [];
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) G.tg.push(f((x + 0.5) / G.w * 4 / 3, (y + 0.5) / G.h));
  G.g = [0, 1].map(() => G.tg.map(() => -1)); G.good = [0, 0]; G.pc = [];
  G.pool = [0, 1].map(() => mix(G.tg.map((_, i) => i)));
}
function nextCell(p) { // giao ô tiếp theo: ô trống trước, rồi ô tô sai, rồi ô người khác đang giữ
  const k = p.team, g = G.g[k]; let i; while ((i = G.pool[k].pop()) !== undefined) if (g[i] !== G.tg[i] && !p.r.q.includes(i)) break;
  if (i === undefined) { const left = []; for (let j = 0; j < g.length; j++) if (g[j] !== G.tg[j] && !p.r.q.includes(j)) left.push(j); if (!left.length) return; i = left[Math.random() * left.length | 0]; }
  p.r.q.push(i); return i;
}
function giveCells(p) { if (game !== 'paint' || !G.g) return; p.r.q = []; for (let i = 0; i < 3; i++) nextCell(p); out(p.ws, { t: 'cell', q: p.r.q, all: 1 }); }
function paint(p, m) {
  if (phase !== 'play' || game !== 'paint') return; const r = p.r, k = p.team, q = r.q.indexOf(m.i), t = now();
  if (q < 0 || !Number.isInteger(m.c) || m.c < 0 || m.c > 5) return; r.q.splice(q, 1); r.taps++;
  if (G.g[k][m.i] !== G.tg[m.i]) { G.g[k][m.i] = m.c; G.pc.push(k, m.i, m.c); if (m.c === G.tg[m.i]) { r.ok++; G.good[k]++; } else G.pool[k].unshift(m.i); }
  const n = nextCell(p); out(p.ws, { t: 'cell', q: n === undefined ? [] : [n] }); if (!r.q.length) r.vt = t;
}
const TEAMG = ['boat', 'dragon', 'paint'];
const teamScore = () => game === 'boat' ? G.b : game === 'dragon' ? G.dr.map(d => d.c.length) : G.good.map(n => n / G.tg.length);
function extra() { // phần diễn biến chung của các trò đồng đội
  if (game === 'boat') return { b: G.b.map(v => +v.toFixed(3)) };
  if (game === 'dragon') return { d: { c: G.dr.map(d => d.c), d: G.dr.map(d => d.d), z: G.dr.map(d => d.z), v: G.dr.map(d => d.v), f: G.fr, w: DW, h: DH } };
  if (game === 'paint') return { gd: G.good };
}
function sap(p, m) { // điểm nhịp và số lần bị kẹp chân
  if (phase !== 'play' || game !== 'sap') return; const r = p.r, el = now() - G.t0 + 500;
  const cap = 2 * G.notes.filter(n => n[0] <= el).length, miss = Math.max(0, m.m | 0);
  r.ok = Math.min(cap, r.ok + Math.max(0, m.p | 0)); r.taps++; r.hit = miss > 0; r.x = Math.min(1, r.ok / (2 * G.notes.length));
}
function com(p, m) { // thêm số ms giữ lửa đúng vùng; h: đang cháy khét
  if (phase !== 'play' || game !== 'com' || p.r.fin) return; const r = p.r, el = now() - G.t0;
  r.taps++; r.hit = !!m.h; r.ok = Math.min(el + 300, r.ok + Math.min(1000, Math.max(0, +m.ms || 0))); r.x = Math.min(1, r.ok / COM_FULL);
  if (r.x >= 1) { r.fin = ++G.fin; r.hit = false; send(p); }
}

/* Danh sách nhân vật của ván đang chơi, để điện thoại vẽ lại diễn biến */
let roster = [];
const row = p => [p.id, p.name, p.team];
function sendRoster(p) { out(p.ws, { t: 'r', l: roster.map(row), teams }); }
function enlist(p) {
  if (!roster.includes(p)) { roster.push(p); for (const q of active()) if (q !== p) out(q.ws, { t: 'ra', p: row(p) }); }
  sendRoster(p);
}
function sendWorld() {           // mỗi nhân vật chỉ tốn 2 ký tự: vị trí và trạng thái
  let w = '';
  for (const p of roster) { const r = p.r; w += String.fromCharCode(40 + Math.round(r.x * 80), 40 + (p.on ? 1 : 0) + (r.hit ? 2 : 0) + (r.alive ? 4 : 0) + (r.ans >= 0 ? 8 : 0) + (r.fin ? 16 : 0)); }
  const s = JSON.stringify({ t: 'w', w, pos: game === 'tug' ? +G.pos.toFixed(3) : undefined, red: game === 'buff' ? G.red : undefined, ...extra(), pc: game === 'paint' && G.pc.length ? G.pc : undefined }); if (game === 'paint') G.pc = [];
  for (const p of active()) if (p.ws && p.ws.readyState === 1 && p.ws.bufferedAmount < 2e5) p.ws.send(s);
}

function addPlayer(name, bot) {
  name = String(name || '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim();
  name = [...name].slice(0, 16).join('') || 'Ẩn danh';
  const used = new Set(list().map(p => p.name));
  let n = name, i = 2; while (used.has(n)) n = name + ' ' + i++;
  const c = [0, 0]; for (const p of active()) c[p.team]++;
  const p = { id: nextId++, token: crypto.randomBytes(12).toString('hex'), name: n, team: c[0] <= c[1] ? 0 : 1, ws: null, on: true, bot: !!bot, score: 0, r: null };
  p.r = fresh(p, phase === 'play' && (game === 'quiz' || game === 'rps'));
  if (phase === 'play' && game === 'cake') p.r.err = 5000 * (G.i + (G.st === 'show' ? 1 : 0));
  players.set(p.token, p);
  return p;
}
function fresh(p, late) {
  return { x: 0, taps: 0, fin: 0, caught: 0, hit: false, alive: !late, out: -1, ans: -1, ok: 0, ms: 0, e: 0, err: 0, v: -1, vt: 0, q: [], pts: 0, rank: 0, budget: MAX_RATE, bt: now(), skill: 4 + Math.random() * 5, acc: 0 };
}

function start(g) {
  if (phase === 'play' || phase === 'intro' || active().length < 1) return;
  if (g === 'quiz' && !questions().length) return tellHosts({ t: 'msg', m: 'Chưa có câu hỏi hợp lệ. Bấm "Sửa câu hỏi" để thêm.' });
  if (g === 'major' && !majQs().length) return tellHosts({ t: 'msg', m: 'Chưa có câu hợp lệ cho trò số đông. Bấm "Sửa câu số đông" để thêm.' });
  game = g; phase = 'intro'; until = now() + INTRO; G = {};
  for (const p of list()) p.r = fresh(p, false);
  roster = active(); for (const p of roster) sendRoster(p);
  push();
}
function play() {
  phase = 'play'; const t = now();
  if (game === 'tug') { G = { pos: 0, taps: [0, 0] }; until = t + TUG_TIME; }
  if (game === 'duck') { G = { fin: 0 }; until = t + DUCK_TIME; }
  if (game === 'buff') { G = { fin: 0, red: false, next: t + 3500, check: 0 }; until = t + BUFF_TIME; }
  if (game === 'quiz') { G = { qs: deck(), i: -1, show: false, solo: active().length < 2 }; nextQ(); }
  if (game === 'mole') { G = {}; until = t + MOLE_TIME; }
  if (game === 'sap') { G = { t0: t, notes: sapNotes() }; until = t + SAP_TIME; for (const p of active()) sendNotes(p.ws); for (const h of hosts) sendNotes(h); }
  if (game === 'com') { G = { t0: t, fin: 0 }; until = t + COM_TIME; }
  if (game === 'boat') { G = { t0: t, notes: sapNotes(BOAT_TIME, BOAT_GAP), sum: [0, 0], b: [0, 0] }; until = t + BOAT_TIME; for (const p of active()) sendNotes(p.ws); for (const h of hosts) sendNotes(h); }
  if (game === 'pot') { G = { i: -1, n: POT_ROUNDS }; nextR(); }
  if (game === 'pole') { G = { t0: t, fin: 0 }; until = t + POLE_TIME; for (const p of list()) p.r.bt = t; }
  if (game === 'con') { G = { t0: t }; until = t + CON_TIME; }
  if (game === 'dragon') { G = {}; newDragons(); until = t + DR_TIME; }
  if (game === 'paint') { G = {}; newPaint(); until = t + PAINT_TIME; for (const p of active()) { sendNotes(p.ws); giveCells(p); } for (const h of hosts) sendNotes(h); }
  if (game === 'cake') { G = { i: -1, n: CAKE_ROUNDS, Ts: mix([5, 6, 7, 8, 9, 10, 11, 12]).slice(0, CAKE_ROUNDS) }; nextR(); }
  if (game === 'rps') { G = { i: -1, n: RPS_MAX, solo: active().length < 2 }; nextR(); }
  if (game === 'major') { const qs = majDeck(); G = { i: -1, n: qs.length, qs }; nextR(); }
  push();
}
function nextQ() {
  G.i++; asked.add(G.qs[G.i].q); G.show = false; G.note = ''; until = now() + Q_TIME;
  for (const p of list()) { p.r.ans = -1; p.r.bAt = now() + 1000 + Math.random() * 7000; }
}
function reveal() {
  G.show = true; until = now() + Q_SHOW;
  const c = G.qs[G.i].c, was = active().filter(p => p.r.alive);
  G.cnt = [0, 1].map(k => was.filter(p => p.r.ans === k).length);
  for (const p of was) if (p.r.ans === c) p.r.ok++; // chỉ người còn sống được trả lời và tính điểm
  const left = was.filter(p => p.r.ans === c);
  if (!left.length && was.length) G.note = 'Cả làng cùng sai: tất cả được hồi sinh!';
  else { for (const p of list()) if (p.r.alive && p.r.ans !== c) { p.r.alive = false; p.r.out = G.i; } G.note = was.length - left.length + ' người bị loại, còn ' + left.length + ' người'; }
}
function finish() {
  phase = 'result'; until = 0;
  const all = list().filter(p => p.on || p.r.x > 0 || p.r.taps > 0);
  if (game === 'tug') {
    G.win = Math.abs(G.pos) < 0.02 ? -1 : G.pos < 0 ? 0 : 1;
    all.sort((a, b) => b.r.taps - a.r.taps);
    all.forEach((p, i) => { p.r.rank = i + 1; if (p.r.taps) p.r.pts = (G.win < 0 ? 70 : p.team === G.win ? 100 : 40) + (i < 3 ? 30 : 0); });
  } else if (TEAMG.includes(game)) {
    const s = teamScore(); G.win = Math.abs(s[0] - s[1]) < 0.004 ? -1 : s[0] > s[1] ? 0 : 1; G.sc = s;
    all.sort((a, b) => b.r.ok - a.r.ok);
    all.forEach((p, i) => { p.r.rank = i + 1; if (p.r.taps) p.r.pts = (G.win < 0 ? 70 : p.team === G.win ? 100 : 40) + (i < 3 && p.r.ok ? 30 : 0); });
  } else if (game === 'pot' || game === 'con') {
    all.sort((a, b) => b.r.ok - a.r.ok || (game === 'pot' ? a.r.err - b.r.err : a.r.ms - b.r.ms));
    all.forEach((p, i) => { p.r.rank = i + 1; p.r.pts = p.r.ok ? Math.max(10, 100 - i * 2) : 0; });
  } else if (game === 'quiz') {
    all.sort((a, b) => b.r.alive - a.r.alive || b.r.ok - a.r.ok);
    all.forEach((p, i) => { p.r.rank = i + 1; p.r.pts = p.r.ok * 10 + (p.r.alive ? 100 : 0); });
    G.surv = all.filter(p => p.r.alive).length;
  } else if (game === 'rps') {
    all.sort((a, b) => b.r.alive - a.r.alive || b.r.ok - a.r.ok);
    all.forEach((p, i) => { p.r.rank = i + 1; p.r.pts = p.r.ok * 10 + (p.r.alive && p.r.ok ? 100 : 0); });
    G.surv = all.filter(p => p.r.alive).length;
  } else if (game === 'major') {
    all.sort((a, b) => b.r.ok - a.r.ok);
    all.forEach((p, i) => { p.r.rank = i + 1; p.r.pts = p.r.ok; });
  } else if (game === 'mole' || game === 'cake' || game === 'sap') {
    if (game !== 'cake') all.sort((a, b) => b.r.ok - a.r.ok); else all.sort((a, b) => !!b.r.taps - !!a.r.taps || a.r.err - b.r.err);
    all.forEach((p, i) => { p.r.rank = i + 1; p.r.pts = (game === 'cake' ? p.r.taps : p.r.ok) > 0 ? Math.max(10, 100 - i * 2) : 0; });
  } else {
    all.sort((a, b) => (a.r.fin || 1e9) - (b.r.fin || 1e9) || b.r.x - a.r.x);
    all.forEach((p, i) => { p.r.rank = i + 1; p.r.pts = p.r.x > 0 ? Math.max(10, 100 - i * 2) : 0; });
  }
  for (const p of all) p.score += p.r.pts;
  G.top = all.slice(0, 5).map(p => ({ name: p.name, team: p.team, pts: p.r.pts, d: game === 'tug' ? p.r.taps + ' lần kéo' : game === 'quiz' ? p.r.ok + ' câu đúng' : game === 'mole' ? p.r.ok + ' con chuột' : game === 'cake' ? 'lệch tổng ' + sec(p.r.err) + ' giây' : game === 'rps' ? 'qua ' + p.r.ok + ' lượt' : game === 'major' ? 'hợp ý làng' : game === 'sap' || game === 'boat' ? p.r.ok + ' điểm nhịp' : game === 'pot' ? p.r.ok + ' điểm đập' : game === 'con' ? p.r.ok + ' quả trúng' : game === 'dragon' ? p.r.ok + ' phiếu đúng hướng' : game === 'paint' ? p.r.ok + ' ô đúng' : game === 'pole' && p.r.fin ? 'lên đỉnh thứ ' + p.r.fin : game === 'com' ? (p.r.fin ? 'cơm chín thứ ' + p.r.fin : 'chín ' + Math.round(p.r.x * 100) + '%') : p.r.fin ? 'về đích' : Math.round(p.r.x * 100) + '%' }));
  push();
}

function tap(p, n) {
  if (phase !== 'play' || !['tug', 'duck', 'buff'].includes(game) || p.r.fin) return;
  const t = now(), r = p.r;
  r.budget = Math.min(MAX_RATE, r.budget + (t - r.bt) / 1000 * MAX_RATE); r.bt = t;
  n = Math.min(Math.max(0, n | 0), Math.floor(r.budget)); if (!n) return;
  if (game === 'buff' && G.red) { // trâu thức: bấm là bị bắt
    if (t >= G.check && !r.hit) { r.hit = true; r.caught++; r.taps = Math.max(0, r.taps - Math.round(BUFF_TAPS * 0.4)); r.x = r.taps / BUFF_TAPS; send(p); }
    return;
  }
  r.budget -= n; r.taps += n;
  if (game === 'tug') G.taps[p.team] += n;
  else { r.x = Math.min(1, r.taps / (game === 'duck' ? DUCK_TAPS : BUFF_TAPS)); if (r.x >= 1) { r.fin = ++G.fin; send(p); } }
}

const DT = 100; let beat = 0;
const timer = setInterval(() => {
  const t = now(); beat++;
  if (phase === 'intro' && t >= until) play();
  else if (phase === 'play') {
    for (const p of active()) if (p.bot) bot(p, t);
    if (game === 'tug') {
      const c = [0, 0]; for (const p of active()) c[p.team]++;
      const v = [0, 1].map(k => G.taps[k] / Math.max(1, c[k])); G.taps = [0, 0];
      G.pos = Math.max(-1, Math.min(1, G.pos + (v[1] - v[0]) * 0.035));
      if (Math.abs(G.pos) >= 1 || t >= until) return finish();
    }
    if (game === 'duck') {
      if (G.fin >= 3 && until > t + 10000) until = t + 10000;
      if (t >= until || active().every(p => p.r.fin)) return finish();
    }
    if (game === 'buff') {
      if (t >= G.next) {
        G.red = !G.red; G.check = t + GRACE; G.next = t + (G.red ? 2600 + Math.random() * 1400 : 1800 + Math.random() * 3000);
        if (G.red) for (const p of list()) p.r.hit = false;
        push(); sendWorld();
      }
      if (t >= until || active().every(p => p.r.fin)) return finish();
    }
    if ((game === 'mole' || game === 'sap') && t >= until) return finish();
    if (game === 'con' && t >= until) return finish();
    if (game === 'boat') { for (const k of [0, 1]) G.b[k] = Math.min(1, Math.max(G.b[k], G.sum[k] / (crew(k) * 2 * G.notes.length * BOAT_NEED))); if (t >= until || G.b[0] >= 1 || G.b[1] >= 1) return finish(); }
    if (game === 'dragon') { if (t >= until) return finish(); if (beat % DR_STEP === 0) stepDragons(); }
    if (game === 'paint' && (t >= until || G.good.some(n => n >= G.tg.length))) { sendWorld(); return finish(); }
    if ((game === 'com' || game === 'pole') && (t >= until || active().every(p => p.r.fin))) return finish();
    if (byRound()) {
      if (G.st === 'ready' && t >= until) { goR(); push(); sendWorld(); }
      else if (G.st === 'go' && (t >= until || active().every(p => !p.r.alive || p.r.ans >= 0))) { showR(); push(); sendWorld(); }
      else if (G.st === 'show' && t >= until) { if (lastR()) return finish(); nextR(); push(); sendWorld(); }
    }
    if (game === 'quiz') {
      if (!G.show && (t >= until || active().every(p => !p.r.alive || p.r.ans >= 0))) { reveal(); push(); sendWorld(); }
      else if (G.show && t >= until) {
        if ((!G.solo && active().filter(p => p.r.alive).length <= 1) || G.i + 1 >= G.qs.length) return finish();
        nextQ(); push();
      }
    }
    if (phase === 'play' && beat % (game === 'quiz' || byRound() ? 5 : game === 'dragon' ? DR_STEP : 2) === 0) sendWorld();
    if (beat % 5 === 0) for (const p of active()) send(p);
  }
  if (phase === 'play' || beat % 10 === 0) sendHosts();
}, DT);

function bot(p, t) {
  const r = p.r;
  if (game === 'mole') { r.acc += r.skill * DT / 1000 * 0.2 * (0.5 + Math.random()); if (r.acc >= 1) { r.acc--; mole(p, Math.random() < 0.07 ? { b: 1 } : { g: 1 }); } }
  if (game === 'sap') { const k = G.notes.filter(n => n[0] <= t - G.t0).length; if (k > r.e) { r.e = k; const q = Math.random() * 12 < r.skill; sap(p, q ? { p: Math.random() * 10 < r.skill ? 2 : 1 } : { m: 1 }); } }
  if (game === 'com' && Math.random() < 0.25 + r.skill * 0.06) com(p, { ms: DT, h: Math.random() < 0.05 });
  if (game === 'boat') { const k = G.notes.filter(n => n[0] <= t - G.t0).length; if (k > r.e) { r.e = k; rowBoat(p, Math.random() * 11 < r.skill ? { p: Math.random() * 10 < r.skill ? 2 : 1 } : { s: 0 }); } }
  if (game === 'pole') { r.acc += (0.5 + r.skill / 10) * DT / 1000 / 42 * (0.4 + Math.random() * 1.2) * 1.05; if (Math.random() < 0.004) r.acc = Math.max(0, r.acc - 0.15); pole(p, { x: r.acc }); }
  if (game === 'con' && t > r.vt) { r.vt = t + 1500 + Math.random() * 1500; if (Math.random() * 12 < r.skill) con(p); }
  if (game === 'paint' && t > r.vt && r.q.length) { r.vt = t + 9000 / r.skill * (0.6 + Math.random()); const i = r.q[0]; paint(p, { i, c: Math.random() < 0.93 ? G.tg[i] : crypto.randomInt(0, 6) }); }
  if (game === 'dragon' && Math.random() < 0.08) {
    const D = G.dr[p.team], h = D.c[0], x = h % DW, y = h / DW | 0; let best = null, bd = 1e9; for (const f of G.fr) { const dx = f % DW - x, dy = (f / DW | 0) - y, q = Math.abs(dx) + Math.abs(dy); if (q < bd) { bd = q; best = [dx, dy]; } }
    vote(p, Math.random() < 0.2 ? crypto.randomInt(0, 4) : best && Math.abs(best[0]) >= Math.abs(best[1]) ? (best[0] > 0 ? 0 : 2) : best && best[1] > 0 ? 1 : 3);
  }
  if (byRound() && G.st === 'go' && r.alive && r.ans < 0 && t > r.bAt) {
    let i = Math.random() * 3 | 0;
    if (game === 'major') { let x = Math.random() * G.w.reduce((a, b) => a + b, 0); i = 0; while (i < G.w.length - 1 && (x -= G.w[i]) > 0) i++; }
    act(p, { i });
  }
  if (game === 'tug' || game === 'duck' || (game === 'buff' && !G.red)) { r.acc += r.skill * DT / 1000 * (0.5 + Math.random()); const n = Math.floor(r.acc); r.acc -= n; if (n) tap(p, n); }
  if (game === 'buff' && G.red && t < G.check + 300 && Math.random() < 0.05) tap(p, 1);
  if (game === 'quiz' && !G.show && r.alive && r.ans < 0 && t > r.bAt) r.ans = Math.random() < 0.68 ? G.qs[G.i].c : 1 - G.qs[G.i].c;
}

/* ---------- Gửi dữ liệu ---------- */
let rankMap = new Map();
function ranks() { rankMap = new Map(); list().sort((a, b) => b.score - a.score).forEach((p, i) => rankMap.set(p.id, i + 1)); }
function out(ws, o) { if (ws && ws.readyState === 1 && ws.bufferedAmount < 1e6) ws.send(JSON.stringify(o)); }
function qInfo() { const q = G.qs[G.i]; return { q: q.q, o: q.o, i: G.i + 1, n: G.qs.length, show: G.show, c: G.show ? q.c : undefined, cnt: G.show ? G.cnt : undefined, note: G.note }; }
function send(p) {
  if (!p.ws) return; const r = p.r;
  const o = { t: 's', id: p.id, on: active().length, phase, game, left: Math.max(0, until - now()), name: p.name, team: p.team, tn: teams[p.team], score: p.score, place: rankMap.get(p.id), n: list().filter(q => q.on || q.score).length, x: r.x, taps: r.taps, fin: r.fin, caught: r.caught, hit: r.hit, alive: r.alive, ans: r.ans, pts: r.pts, rank: r.rank };
  if (phase === 'play' && game === 'buff') o.red = G.red;
  if (phase === 'play' && game === 'quiz') { o.quiz = qInfo(); o.lost = r.out === G.i; o.ok = r.ok; }
  if (['mole', 'sap', 'boat', 'con', 'dragon', 'paint'].includes(game)) o.ok = r.ok;
  if (phase === 'play' && ['sap', 'com', 'boat', 'pole', 'con'].includes(game)) { o.el = now() - G.t0; o.full = COM_FULL; }
  if (phase === 'play' && byRound()) { o.rd = rInfo(); o.lost = r.out === G.i; o.ok = r.ok; o.ms = r.ms; o.e = r.e; }
  if (phase === 'result') { o.win = G.win; o.top = G.top; }
  out(p.ws, o);
}
function sendHosts() {
  if (!hosts.size) return;
  const show = list().filter(p => p.on || p.score || p.r.x);
  const o = { t: 'h', phase, game, left: Math.max(0, until - now()), teams, on: active().length,
    ps: show.map(p => [p.id, p.name, p.team, p.score, +p.r.x.toFixed(3), p.r.fin, p.on ? 1 : 0, p.r.hit ? 1 : 0, 0, p.r.alive ? 1 : 0, p.r.ans >= 0 ? 1 : 0, p.bot ? 1 : 0]) };
  if (phase === 'play' && game === 'tug') o.pos = G.pos;
  if (phase === 'play' && game === 'buff') o.red = G.red;
  if (phase === 'play' && game === 'quiz') o.quiz = qInfo();
  if (phase === 'play' && (game === 'sap' || game === 'boat')) o.el = now() - G.t0;
  if (phase === 'play' && TEAMG.includes(game)) { Object.assign(o, extra()); if (game === 'paint') o.g = G.g.map(a => a.map(c => c < 0 ? '.' : c).join('')); }
  if (phase === 'play' && byRound()) o.rd = rInfo();
  if (phase === 'result') { o.top = G.top; o.win = G.win; o.sc = G.sc; o.surv = G.surv; }
  for (const h of hosts) out(h, o);
}
function tellHosts(o) { for (const h of hosts) out(h, o); }
function push() { ranks(); for (const p of active()) send(p); sendHosts(); }

// Chỉ dọn người đã thoát khi phòng gần đầy, để ai tắt màn hình vẫn quay lại được
function prune() { if (players.size >= MAX) for (const p of list()) if (!p.on && !p.score && phase === 'lobby') players.delete(p.token); return players.size; }
function drop(p) { out(p.ws, { t: 'kicked' }); players.delete(p.token); if (p.ws) p.ws.close(4002); }
function hostMsg(ws, m) {
  if (m.t === 'start' && GAMES.includes(m.g)) start(m.g);
  if (m.t === 'stop' && phase === 'play') finish();
  if (m.t === 'lobby' && (phase === 'result' || phase === 'final')) { phase = 'lobby'; push(); }
  if (m.t === 'final' && (phase === 'lobby' || phase === 'result')) { phase = 'final'; push(); }
  if (m.t === 'reset' && phase !== 'play' && phase !== 'intro') { for (const p of list()) { p.score = 0; p.r = fresh(p); if (!p.on) players.delete(p.token); } phase = 'lobby'; push(); }
  if (m.t === 'bots' && phase === 'lobby') { for (let i = 0; i < 50 && players.size < MAX; i++) addPlayer('Máy ' + (i + 1), true); push(); }
  if (m.t === 'nobots' && phase !== 'play' && phase !== 'intro') { for (const p of list()) if (p.bot) players.delete(p.token); push(); }
  if (m.t === 'kick') { const p = list().find(p => p.id === m.id); if (p) { drop(p); push(); } }
  if (m.t === 'team' && (m.i === 0 || m.i === 1)) { teams[m.i] = String(m.v || '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 18) || ['Đội Đỏ', 'Đội Xanh'][m.i]; push(); }
  if (m.t === 'getq') out(ws, { t: 'q', k: m.k === 'm' ? 'm' : 'q', text: m.k === 'm' ? mtext : qtext });
  if (m.t === 'setq' && typeof m.text === 'string') { if (m.k === 'm') mtext = m.text.slice(0, 60000); else qtext = m.text.slice(0, 60000); out(ws, { t: 'msg', m: 'Đã lưu. Có ' + (m.k === 'm' ? majQs() : questions()).length + ' câu hợp lệ.' }); }
}
function player(ws) {
  let p = null;
  ws.on('message', d => {
    let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !p) {
      const old = typeof m.token === 'string' && players.get(m.token);
      if (old) { p = old; if (p.ws && p.ws !== ws) p.ws.close(4001); }
      else if (!m.name) return out(ws, { t: 'need' });
      else if (prune() >= MAX) return out(ws, { t: 'full' });
      else p = addPlayer(m.name);
      p.ws = ws; p.on = true; ranks();
      out(ws, { t: 'token', token: p.token }); if (phase === 'play' || phase === 'intro') { enlist(p); if (phase === 'play') { sendNotes(ws); if (game === 'paint') giveCells(p); } } send(p); if (phase !== 'play') sendHosts();
    } else if (!p || p.ws !== ws) return;
    else if (m.t === 'tap') tap(p, m.n);
    else if (m.t === 'act') act(p, m);
    else if (m.t === 'mole') mole(p, m);
    else if (m.t === 'sap') sap(p, m);
    else if (m.t === 'com') com(p, m);
    else if (m.t === 'row') rowBoat(p, m);
    else if (m.t === 'pole') pole(p, m);
    else if (m.t === 'con') con(p);
    else if (m.t === 'vote') vote(p, m.d);
    else if (m.t === 'pt') paint(p, m);
    else if (m.t === 'ans') { if (phase === 'play' && game === 'quiz' && !G.show && p.r.alive && p.r.ans < 0 && (m.i === 0 || m.i === 1)) { p.r.ans = m.i; send(p); } }
  });
  ws.on('close', () => { if (p && p.ws === ws) { p.ws = null; p.on = false; if (phase !== 'play') sendHosts(); } });
}
function host(ws, addrs) {
  hosts.add(ws); ws.on('close', () => hosts.delete(ws));
  out(ws, { t: 'hello', code, key, addrs }); if (phase === 'play') sendNotes(ws); sendHosts();
  ws.on('message', d => { try { hostMsg(ws, JSON.parse(d)); } catch {} });
}
return { key, host, player,
  idle: () => { if (hosts.size || active().some(p => p.ws)) seen = Date.now(); return Date.now() - seen > ROOM_IDLE; },
  end: () => clearInterval(timer) };
}

/* ---------- Kết nối ---------- */
const LAN = h => /^(localhost|127\.)/.test(h || '') && !process.env.RENDER;
function addrs() {               // chạy tại laptop: địa chỉ wifi để tạo mã QR
  const a = [];
  for (const [n, l] of Object.entries(os.networkInterfaces())) for (const i of l || [])
    if (i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254'))
      a.push([(i.address.startsWith('192.168.') ? 0 : i.address.startsWith('10.') ? 1 : 2) + (/vethernet|virtual|vmware|docker|wsl|hyper|br-/i.test(n) ? 10 : 0), 'http://' + i.address + ':' + PORT]);
  return a.sort((x, y) => x[0] - y[0]).map(x => x[1]);
}
const rooms = new Map();
const wss = new WebSocketServer({ server, maxPayload: 65536 });
const say = (ws, o) => { ws.send(JSON.stringify(o)); ws.close(); };
wss.on('connection', (ws, req) => {
  ws.alive = true; ws.on('pong', () => ws.alive = true); ws.on('error', () => {});
  const u = new URL(req.url, 'http://x'), code = u.searchParams.get('room') || '';
  const la = LAN(req.headers && req.headers.host) ? addrs() : undefined;
  let r = rooms.get(code);
  if (u.searchParams.get('role') !== 'host') return r ? r.player(ws) : say(ws, { t: 'noroom' });
  const key = u.searchParams.get('key') || '';
  if (r && r.key === key) return r.host(ws, la);
  if (rooms.size >= MAX_ROOMS) return say(ws, { t: 'busy' });
  // Máy chủ vừa khởi động lại: MC giữ nguyên mã phòng cũ, QR đã in vẫn dùng được
  let c = !r && /^\d{4}$/.test(code) && /^[0-9a-f]{24}$/.test(key) ? code : '';
  while (!c || rooms.has(c)) c = String(crypto.randomInt(1000, 10000));
  r = makeRoom(c, c === code ? key : crypto.randomBytes(12).toString('hex'));
  rooms.set(c, r); r.host(ws, la);
});
setInterval(() => {
  for (const c of wss.clients) { if (!c.alive) { c.terminate(); continue; } c.alive = false; c.ping(); }
  for (const [c, r] of rooms) if (r.idle()) { r.end(); rooms.delete(c); }
}, 15000);
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Cổng ${PORT} đang bận: có thể trò chơi đã mở ở cửa sổ khác.` : e.message); setTimeout(() => process.exit(1), 8000); });
server.listen(PORT, () => {
  const h = `http://localhost:${PORT}/host`;
  console.log(`\n  HỘI LÀNG SAPO đang chạy. Đừng đóng cửa sổ này.\n  Màn hình MC: ${h}\n`);
  if (process.platform === 'win32' && !process.env.PORT) require('child_process').exec(`start "" "${h}"`);
});
