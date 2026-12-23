// Hội Làng Sapo - bản trực tuyến nhiều phòng. Chạy: npm start
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = +process.env.PORT || 3000;
const MAX = 300;
const MAX_ROOMS = 40, ROOM_IDLE = 2 * 3600e3;
const QDEFAULT = fs.readFileSync(path.join(__dirname, 'cauhoi.txt'), 'utf8');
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
const MAX_RATE = 15;             // tối đa số lần bấm mỗi giây được tính

/* ---------- Một phòng chơi ---------- */
function makeRoom(code, key) {
let qtext = QDEFAULT, seen = Date.now();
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
  const s = JSON.stringify({ t: 'w', w, pos: game === 'tug' ? +G.pos.toFixed(3) : undefined, red: game === 'buff' ? G.red : undefined });
  for (const p of active()) if (p.ws && p.ws.readyState === 1 && p.ws.bufferedAmount < 2e5) p.ws.send(s);
}

function addPlayer(name, bot) {
  name = String(name || '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim();
  name = [...name].slice(0, 16).join('') || 'Ẩn danh';
  const used = new Set(list().map(p => p.name));
  let n = name, i = 2; while (used.has(n)) n = name + ' ' + i++;
  const c = [0, 0]; for (const p of active()) c[p.team]++;
  const p = { id: nextId++, token: crypto.randomBytes(12).toString('hex'), name: n, team: c[0] <= c[1] ? 0 : 1, ws: null, on: true, bot: !!bot, score: 0, r: null };
  p.r = fresh(p, phase !== 'intro');
  players.set(p.token, p);
  return p;
}
function fresh(p, late) {
  return { x: 0, taps: 0, fin: 0, caught: 0, hit: false, alive: !late, out: -1, ans: -1, ok: 0, pts: 0, rank: 0, budget: MAX_RATE, bt: now(), skill: 4 + Math.random() * 5, acc: 0 };
}

function start(g) {
  if (phase === 'play' || phase === 'intro' || active().length < 1) return;
  if (g === 'quiz' && !questions().length) return tellHosts({ t: 'msg', m: 'Chưa có câu hỏi hợp lệ. Bấm "Sửa câu hỏi" để thêm.' });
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
  } else if (game === 'quiz') {
    all.sort((a, b) => b.r.alive - a.r.alive || b.r.ok - a.r.ok);
    all.forEach((p, i) => { p.r.rank = i + 1; p.r.pts = p.r.ok * 10 + (p.r.alive ? 100 : 0); });
    G.surv = all.filter(p => p.r.alive).length;
  } else {
    all.sort((a, b) => (a.r.fin || 1e9) - (b.r.fin || 1e9) || b.r.x - a.r.x);
    all.forEach((p, i) => { p.r.rank = i + 1; p.r.pts = p.r.x > 0 ? Math.max(10, 100 - i * 2) : 0; });
  }
  for (const p of all) p.score += p.r.pts;
  G.top = all.slice(0, 5).map(p => ({ name: p.name, team: p.team, pts: p.r.pts, d: game === 'tug' ? p.r.taps + ' lần kéo' : game === 'quiz' ? p.r.ok + ' câu đúng' : p.r.fin ? 'về đích' : Math.round(p.r.x * 100) + '%' }));
  push();
}

function tap(p, n) {
  if (phase !== 'play' || game === 'quiz' || p.r.fin) return;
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
    if (game === 'quiz') {
      if (!G.show && (t >= until || active().every(p => !p.r.alive || p.r.ans >= 0))) { reveal(); push(); sendWorld(); }
      else if (G.show && t >= until) {
        if ((!G.solo && active().filter(p => p.r.alive).length <= 1) || G.i + 1 >= G.qs.length) return finish();
        nextQ(); push();
      }
    }
    if (phase === 'play' && beat % (game === 'quiz' ? 10 : 2) === 0) sendWorld();
    if (beat % 5 === 0) for (const p of active()) send(p);
  }
  if (phase === 'play' || beat % 10 === 0) sendHosts();
}, DT);

function bot(p, t) {
  const r = p.r;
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
  if (phase === 'result') { o.top = G.top; o.win = G.win; o.surv = G.surv; }
  for (const h of hosts) out(h, o);
}
function tellHosts(o) { for (const h of hosts) out(h, o); }
function push() { ranks(); for (const p of active()) send(p); sendHosts(); }

// Chỉ dọn người đã thoát khi phòng gần đầy, để ai tắt màn hình vẫn quay lại được
function prune() { if (players.size >= MAX) for (const p of list()) if (!p.on && !p.score && phase === 'lobby') players.delete(p.token); return players.size; }
function drop(p) { out(p.ws, { t: 'kicked' }); players.delete(p.token); if (p.ws) p.ws.close(4002); }
function hostMsg(ws, m) {
  if (m.t === 'start' && ['tug', 'duck', 'buff', 'quiz'].includes(m.g)) start(m.g);
  if (m.t === 'stop' && phase === 'play') finish();
  if (m.t === 'lobby' && (phase === 'result' || phase === 'final')) { phase = 'lobby'; push(); }
  if (m.t === 'final' && (phase === 'lobby' || phase === 'result')) { phase = 'final'; push(); }
  if (m.t === 'reset' && phase !== 'play' && phase !== 'intro') { for (const p of list()) { p.score = 0; p.r = fresh(p); if (!p.on) players.delete(p.token); } phase = 'lobby'; push(); }
  if (m.t === 'bots' && phase === 'lobby') { for (let i = 0; i < 50 && players.size < MAX; i++) addPlayer('Máy ' + (i + 1), true); push(); }
  if (m.t === 'nobots' && phase !== 'play' && phase !== 'intro') { for (const p of list()) if (p.bot) players.delete(p.token); push(); }
  if (m.t === 'kick') { const p = list().find(p => p.id === m.id); if (p) { drop(p); push(); } }
  if (m.t === 'team' && (m.i === 0 || m.i === 1)) { teams[m.i] = String(m.v || '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 18) || ['Đội Đỏ', 'Đội Xanh'][m.i]; push(); }
  if (m.t === 'getq') out(ws, { t: 'q', text: qtext });
  if (m.t === 'setq' && typeof m.text === 'string') { qtext = m.text.slice(0, 60000); out(ws, { t: 'msg', m: 'Đã lưu. Có ' + questions().length + ' câu hỏi hợp lệ.' }); }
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
      out(ws, { t: 'token', token: p.token }); if (phase === 'play' || phase === 'intro') enlist(p); send(p); if (phase !== 'play') sendHosts();
    } else if (!p || p.ws !== ws) return;
    else if (m.t === 'tap') tap(p, m.n);
    else if (m.t === 'ans') { if (phase === 'play' && game === 'quiz' && !G.show && p.r.alive && p.r.ans < 0 && (m.i === 0 || m.i === 1)) { p.r.ans = m.i; send(p); } }
  });
  ws.on('close', () => { if (p && p.ws === ws) { p.ws = null; p.on = false; if (phase !== 'play') sendHosts(); } });
}
function host(ws, addrs) {
  hosts.add(ws); ws.on('close', () => hosts.delete(ws));
  out(ws, { t: 'hello', code, key, addrs }); sendHosts();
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
