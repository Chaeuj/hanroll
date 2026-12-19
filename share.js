'use strict';
// 글, 댓글, 출력 기록을 다른 이용자와 함께 쓰는 저장소(Firebase Realtime Database, REST).
// 아래 주소를 넣으면 켜지고, 비워 두면 예전처럼 이 브라우저에만 저장한다. 비밀 키는 쓰지 않는다.
const SHARE_URL = '';

const Share = (() => {
  const base = SHARE_URL.trim().replace(/\/+$/, ''), on = /^https:\/\/[\w.-]+\.(firebaseio\.com|firebasedatabase\.app)$/.test(base);
  const ID = /^[\w-]{1,40}$/, str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', num = (v, lo, hi) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
  const data = { threads: [], posts: [], comments: {}, likes: {}, views: {} };
  let before = '', busy = false;

  async function call(path, method = 'GET', body) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
    try {
      const r = await fetch(`${base}/${path}.json`, { method, signal: stop.signal, body: body === undefined ? undefined : JSON.stringify(body) });
      if (!r.ok) throw new Error('저장소 응답 ' + r.status);
      return await r.json();
    } finally { clearTimeout(timer); }
  }
  // 남이 쓴 값은 믿지 않고, 화면에서 쓰는 모양으로 다시 만든다
  const person = x => {
    if (x.by === db.client) return 'me';
    const id = 'r' + x.by; let u = USERS.find(u => u.id === id);
    if (!u) USERS.push(u = { id, region: '', bio: '' });
    u.name = str(x.name, 20).trim() || '이름 없음'; u.printer = PRINTERS.some(p => p.id === x.machine) ? x.machine : 'a1mini';
    return id;
  };
  const rows = (o, fn) => Object.entries(o || {}).filter(([id, x]) => ID.test(id) && x && !x.gone && ID.test(x.by || '') && Number.isFinite(x.at)).map(([id, x]) => fn(id, x)).filter(Boolean);
  const thread = (id, x) => ({ id, user: person(x), at: x.at, cat: ['질문', '정보', '잡담'].includes(x.cat) ? x.cat : '잡담', title: str(x.title, 80), text: str(x.text, 2000), printer: PRINTERS.some(p => p.id === x.printer) ? x.printer : '', record: ID.test(x.record || '') ? x.record : null });
  const post = (id, x) => {
    const f = FILAMENTS.find(f => f.id === x.filament); if (!f || !PRINTERS.some(p => p.id === x.printer)) return null;
    const make = x.make && Object.hasOwn(Maker.KINDS, x.make.kind) && /^[\d._]{1,80}$/.test(x.make.code) ? { kind: x.make.kind, code: x.make.code } : undefined;
    return { id, user: person(x), at: x.at, likes: 0, ok: x.ok === true, issue: x.ok === true ? null : ISSUES.includes(x.issue) ? x.issue : '기타', title: str(x.title, 50), text: str(x.text, 500), printer: x.printer, filament: f.id, color: f.colors.includes(x.color) ? x.color : f.colors[0], nozzle: num(x.nozzle, 150, 350), bed: num(x.bed, 0, 130), speed: num(x.speed, 5, 600), make };
  };

  function pack(kind, x) {
    const o = { by: db.client, name: db.me.name === '나' ? '이름 없음' : db.me.name.slice(0, 20), machine: db.me.printer, at: { '.sv': 'timestamp' }, title: x.title, text: x.text, printer: x.printer || '' };
    return kind === 'threads' ? { ...o, cat: x.cat, record: x.record || '' } : { ...o, ok: x.ok, issue: x.issue || '', filament: x.filament, color: x.color, nozzle: x.nozzle, bed: x.bed, speed: x.speed, ...(x.make ? { make: x.make } : {}) };
  }
  // 글과 지우기 열쇠를 함께 저장한다. 열쇠는 규칙으로 막혀 있어 쓴 사람의 브라우저만 안다
  async function send(kind, x) {
    const key = db.keys[x.id] || (db.keys[x.id] = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')); save();
    await call('', 'PATCH', { [`${kind}/${x.id}`]: pack(kind, x), [`keys/${x.id}`]: key }); db.sent[x.id] = 1; save();
  }
  async function sendComment(id, c) { await call(`comments/${id}/${c.id}`, 'PUT', { by: db.client, name: db.me.name === '나' ? '이름 없음' : db.me.name.slice(0, 20), machine: db.me.printer, at: { '.sv': 'timestamp' }, text: c.text }); db.sent[c.id] = 1; save(); }

  // 최근 것부터 받아 온다. 바뀐 것이 있으면 true
  async function pull() {
    if (!on || busy) return false; busy = true;
    try {
      const [t, p, c, l, v] = await Promise.all(['threads', 'posts', 'comments', 'likes', 'views'].map(k => call(k)));
      // 연결이 끊겨 못 보낸 것만 다시 보낸다. 이미 올라가 있으면 보낸 것으로 적는다. 실패해도 새 글은 계속 받는다
      const again = async (x, there, go) => { if (!x.share || db.sent[x.id] || Date.now() - x.at < 15000) return; if (there) { db.sent[x.id] = 1; save(); } else await go().catch(() => {}); };
      for (const x of db.threads) await again(x, t && t[x.id], () => send('threads', x));
      for (const x of db.posts) await again(x, p && p[x.id], () => send('posts', x));
      for (const [id, list] of Object.entries(db.comments)) for (const x of list) await again(x, c && c[id] && c[id][x.id], () => sendComment(id, x));
      const now = JSON.stringify([t, p, c, l, v]); if (now === before) return false; before = now;
      data.threads = rows(t, thread); data.posts = rows(p, post);
      data.comments = Object.fromEntries(Object.entries(c || {}).map(([id, o]) => [id, rows(o, (cid, x) => ({ id: cid, user: person(x), at: x.at, text: str(x.text, 300) })).sort((a, b) => a.at - b.at)]));
      data.likes = l || {}; data.views = v || {}; return true;
    } finally { busy = false; }
  }
  const quiet = p => { if (on) p().catch(() => {}); };
  return {
    on, data, pull, send, sendComment,
    remove: (kind, id) => call(`${kind}/${id}`, 'PUT', { gone: db.keys[id] }),
    like: (id, yes) => quiet(() => call(`likes/${id}/${db.client}`, yes ? 'PUT' : 'DELETE', yes ? true : undefined)),
    view: id => quiet(() => call(`views/${id}`, 'PUT', { '.sv': { increment: 1 } })),
    likesOf: id => Object.keys(data.likes[id] || {}).filter(c => c !== db.client).length,
    viewsOf: id => Number.isFinite(data.views[id]) ? data.views[id] : 0
  };
})();
