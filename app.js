'use strict';
/* ---------- 저장소 ---------- */
const KEY = 'hanroll-v1';
const blank = () => ({
  me: { name: '나', printer: 'a1mini', region: '', bio: '', materials: ['PLA'] },
  posts: [], threads: [], items: [], comments: {}, likes: [], follows: ['u1'], saved: [], solved: {},
  qty: 2, material: 'PLA', src: 'demo', ship: {}, views: {}, client: '', keys: {}, sent: {}, guide: []
});
let db = blank();
try { db = { ...db, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* 손상된 값은 무시하고 새로 시작 */ }
if (!db.client) db.client = 'c' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
  catch (e) { toast('브라우저 저장 공간이 부족해 저장하지 못했습니다. 사진이 있는 기록을 지우고 다시 시도하세요.'); return false; }
}
// 화면에서만 쓰는 상태
const ui = { sort: 'real', kr: false, noAbroad: false, noRefill: false, feed: 'all', feedSort: 'new', fq: '', fscope: 'all', fpage: 1, cat: '전체', best: false, scope: 'both', model: '', page: 1, seen: '', kind: '전체', onSale: false, q: '', mq: '', color: {}, shown: {} };

/* ---------- 도구 ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const printer = id => PRINTERS.find(p => p.id === id) || PRINTERS[0];
const fil = id => FILAMENTS.find(f => f.id === id);
const user = id => id === 'me' ? { id: 'me', ...db.me } : USERS.find(u => u.id === id);
const at = x => x.at || Date.now() - x.day * 864e5;
const ago = x => { const m = (Date.now() - at(x)) / 6e4; return m < 1 ? '방금' : m < 60 ? Math.floor(m) + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : Math.floor(m / 1440) + '일 전'; };
const recent = (a, b) => at(b) - at(a);
// 함께 쓰는 저장소의 글. 내 브라우저에 이미 있는 것은 뺀다
const others = kind => Share.data[kind].filter(x => !db[kind].some(m => m.id === x.id));
const posts = () => [...db.posts, ...others('posts'), ...SEED_POSTS].sort(recent);
const threads = () => [...db.threads, ...others('threads'), ...SEED_THREADS].sort(recent);
const items = () => [...db.items, ...SEED_ITEMS].sort(recent);
const comments = id => { const mine = db.comments[id] || []; return [...(SEED_COMMENTS[id] || []), ...(Share.data.comments[id] || []).filter(c => !mine.some(m => m.id === c.id)), ...mine]; };
const toggle = (list, id) => list.includes(id) ? list.filter(x => x !== id) : [...list, id];
const opt = (list, cur) => list.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(t)}</option>`).join('');
let toastTimer;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3200); }

/* ---------- 핵심 계산 ---------- */
// 배송비까지 더한 실제 비용
function quote(o, qty) {
  const goods = o.price * qty;
  const known = o.ship ?? db.ship[o.seller] ?? null; // 실제 판매처는 이용자가 넣은 배송비를 쓴다
  const free = o.freeOver && goods >= o.freeOver, ship = free ? 0 : known || 0;
  return { ...o, ship, unknown: !free && known === null, total: goods + ship, each: (goods + ship) / qty };
}
const allow = o => !(ui.noAbroad && o.abroad) && !(ui.noRefill && o.refill);
const bestOffer = (f, qty) => f.offers.filter(allow).map(o => quote(o, qty)).sort((a, b) => a.each - b.each)[0];
// 실패까지 감안한 비용: 실패한 출력에 쓴 양을 모두 버린다고 보고 낮춰 잡은 성공률로 나눈다
const realEach = (o, s) => s.enough && s.good ? o.each / s.safe : null;
const LOW = .7; // 성공률이 이보다 낮으면 추천하지 않고 경고한다
const isKr = f => f.origin === '국산' || f.origin === '한국 제조사';
// 추천: 실패가 잦지 않은 제품 가운데 실패 감안 비용이 가장 낮은 것
const recommend = rows => rows.filter(r => r.real && !r.s.risky).sort((a, b) => a.real - b.real)[0] || null;
const shipText = o => o.unknown ? '배송비 제외' : o.ship ? '배송비 ' + won(o.ship) + ' 포함' : '무료배송';
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const round5 = n => Math.round(n / 5) * 5;
const MIN = 3; // 이보다 기록이 적으면 성공률을 말하지 않음
function stats(fid, pid) {
  const all = [...SEED_RECORDS, ...SEED_POSTS, ...db.posts].filter(r => r.filament === fid && (!pid || r.printer === pid));
  const good = all.filter(r => r.ok), n = all.length;
  const count = {}; all.forEach(r => { if (!r.ok && r.issue) count[r.issue] = (count[r.issue] || 0) + 1; });
  const issue = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  // score: 기록이 적을수록 50%에 가깝게 당겨, 3번 중 3번이 15번 중 14번을 앞서지 않게 함
  const rate = n ? good.length / n : 0, score = (good.length + 2) / (n + 4);
  // safe: 실패가 없어도 100%로 치지 않고, 성공률이 낮은 제품을 실제보다 좋게 보지도 않는다
  return { n, good: good.length, rate, score: n >= MIN ? score : -1, safe: Math.min(rate, score), risky: n >= MIN && rate < LOW, enough: n >= MIN, issue: issue && issue[0],
    set: good.length >= MIN ? { nozzle: round5(median(good.map(r => r.nozzle))), bed: round5(median(good.map(r => r.bed))), speed: round5(median(good.map(r => r.speed))) } : null };
}

/* ---------- 그림 ---------- */
const spoolPic = (color, light) => `<img class="roll" src="${Models.url('spool', COLORS[color] || '#999999', '', light)}" width="400" height="340" alt="${esc(color)} 필라멘트 롤">`;
// PLA 제품은 실제 사진을 쓴다. 그 색 사진이 없으면 흰색 PLA 사진에 색을 입힌다.
function product(f, color) {
  if (f.material !== 'PLA') return `<span class="shot drawn">${spoolPic(color, true)}</span>`;
  const own = PHOTOS[color];
  return `<span class="shot"${own ? '' : ` style="background:${COLORS[color]}"`}><img class="${own ? '' : 'tint'}" src="${(own || PHOTOS['흰색'])[0]}" width="500" height="500" alt="${color} PLA 필라멘트 ${own ? '근접 사진' : '색 예시'}"></span>`;
}
const shotNote = (f, color) => f.material !== 'PLA' ? '' : `<p class="small muted shotnote">${PHOTOS[color] ? '실제 PLA를 찍은 참고 사진입니다.' : '흰색 PLA 사진에 색을 입힌 예시입니다.'} 이 제품을 찍은 사진은 아닙니다. <a href="#/about">사진 출처</a></p>`;
// 만들기에서 뽑은 기록이면 그 치수의 모형을 돌려준다
const makeOf = p => p.make && Object.hasOwn(Maker.KINDS, p.make.kind) ? Maker.view(p.make.kind, Maker.values(p.make.kind, p.make.code)) : null;
function picture(p) {
  if (p.photo) return `<img class="pic photo" src="${esc(p.photo)}" alt="${esc(p.title)} 사진">`;
  if (SHOTS.includes(p.id)) return `<span class="aishot"><img class="pic photo" loading="lazy" src="img/print-${p.id}.jpg" width="800" height="600" alt="${esc(p.title)}"><small>AI 예시 이미지</small></span>`;
  const made = makeOf(p);
  if (made) return `<img class="pic" src="${Models.url(made, COLORS[p.color], p.ok ? '' : p.issue)}" width="400" height="340" alt="${esc(p.title)}">`;
  if (!p.shape) return `<div class="pic nopic">${spoolPic(p.color)}</div>`;
  return `<img class="pic" src="${Models.url(p.shape, COLORS[p.color], p.ok ? '' : p.issue)}" width="400" height="340" alt="${esc(p.title)}">`;
}
const avatar = u => { const p = ['#2346c7', '#1f7f4c', '#a33b7c', '#8a5a10', '#5a4bb0', '#b23c24']; return `<span class="ava" style="background:${u.id === 'me' ? '#1d2433' : p[USERS.indexOf(USERS.find(x => x.id === u.id)) % 6]}" aria-hidden="true">${esc(u.name.slice(0, 1))}</span>`; };

/* ---------- 조각 ---------- */
const settingsLine = (r, cls = 'mini') => `<dl class="set ${cls}"><div><dt>노즐</dt><dd>${esc(r.nozzle)}°C</dd></div><div><dt>베드</dt><dd>${esc(r.bed)}°C</dd></div><div><dt>속도</dt><dd>${esc(r.speed)}mm/s</dd></div></dl>`;
const dots = s => { const n = Math.min(s.n, 20), g = Math.round(s.rate * n); return `<div class="dots" aria-hidden="true">${'<i></i>'.repeat(g)}${'<i class="x"></i>'.repeat(n - g)}</div>`; };
const originTag = f => `<span class="tag${f.origin === '국산' ? ' kr' : ''}">${f.origin}</span>`;
const followBtn = id => id === 'me' ? '' : `<button class="btn quiet push${db.follows.includes(id) ? ' on' : ''}" data-act="follow" data-id="${id}" aria-pressed="${db.follows.includes(id)}">${db.follows.includes(id) ? '팔로잉' : '팔로우'}</button>`;
const byline = (x, extra = '') => { const u = user(x.user); return `<div class="who">${avatar(u)}<div><a href="#/u/${u.id}">${esc(u.name)}</a><div class="small muted">${ago(x)}</div></div>${extra}</div>`; };
const commentBox = (id, label = '댓글') => `<div class="comments">${comments(id).map(c => `<p><a href="#/u/${c.user}"><b>${esc(user(c.user).name)}</b></a> ${esc(c.text)}</p>`).join('')}<form data-form="comment" data-id="${id}"><input type="text" name="text" required maxlength="300" aria-label="${label} 쓰기" placeholder="${label} 쓰기"><button class="btn">등록</button></form></div>`;

const svg = (d, extra = '') => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"${extra}>${d}</svg>`;
const ICON = {
  home: svg('<path d="M3.500 11.500L12 4l8.500 7.500"/><path d="M6 9.500V20h12V9.500"/><path d="M10 20v-5.500h4V20"/>'),
  filaments: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.8"/><circle cx="12" cy="12" r="2"/><path d="M21 12v9h-5"/>'),
  feed: svg('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>'),
  community: svg('<path d="M4 4h12v9H9l-4 3.5V13H4z"/><path d="M19 8.500h1.500V17H19v3l-3.500-3H11"/>'),
  market: svg('<path d="M4 9.500V20h16V9.500"/><path d="M3 9l2-5h14l2 5c0 3-4.500 3-4.500 0 0 3-4.500 3-4.500 0 0 3-4.500 3-4.500 0 0 3-4.500 3-4.500 0z"/><path d="M10 20v-5h4v5"/>'),
  settings: svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>'),
  heart: svg('<path d="M12 20S4 15 4 9.200C4 6.500 6 5 8 5c1.800 0 3.200 1 4 2.500C12.800 6 14.200 5 16 5c2 0 4 1.500 4 4.200C20 15 12 20 12 20z"/>'),
  follow: svg('<circle cx="9" cy="8" r="3.500"/><path d="M2.500 19.500c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5c2 .4 3 1.700 3 3.200s-1 2.800-3 3.200M18.500 14c2 .8 3 2.600 3 5.500"/>'),
  me: svg('<rect x="4" y="4" width="16" height="16" rx="2.500"/><path d="M4 16l4.500-4.500 3.500 3.500 3-3 5 5"/><circle cx="15" cy="8.500" r="1.300"/>'),
  make: svg('<path d="M4 7h16M4 17h16M8 3.500v7M16 13.500v7"/><path d="M12 10v4"/>'),
  start: svg('<path d="M6 21V4"/><path d="M6 4.500c4-2.500 8 2.500 13 0v9c-5 2.500-9-2.500-13 0"/><path d="M3.500 21h5"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  part: svg('<path d="M7 3h10v6H7zM8 9l1 6h6l1-6M10 15l2 5 2-5"/>'),
  talk: svg('<path d="M4 5h16v11h-8l-5 4v-4H4z"/>')
};
const backLink = (to, t) => `<a class="back" href="${to}">${ICON.back}${t}</a>`;
const likeCount = p => (p.likes || 0) + Share.likesOf(p.id) + (db.likes.includes(p.id) ? 1 : 0);
// 갤러리 한 칸: 출력물이 떠 있고 그 아래 제목, 설정 단서, 올린 사람
function tile(p) {
  const f = fil(p.filament), u = user(p.user), liked = db.likes.includes(p.id);
  return `<li class="tile"><a class="obj" href="#/post/${p.id}">${picture(p)}<h3>${esc(p.title)}</h3></a>
    <p class="spec">${p.ok ? '' : '<span class="failed">실패</span> '}${esc(printer(p.printer).short)}, ${esc(f.brand + ' ' + f.name)}</p>
    <div class="meta">${avatar(u)}<a class="by" href="#/u/${u.id}">${esc(u.name)}</a><button data-act="like" data-id="${p.id}" aria-pressed="${liked}" aria-label="${liked ? '좋아요 취소' : '좋아요'}, ${likeCount(p)}개">${ICON.heart}${likeCount(p)}</button><span aria-label="댓글 ${comments(p.id).length}개">${ICON.talk}${comments(p.id).length}</span></div></li>`;
}
/* 광고 자리. 구글 애드센스의 가로형 크기(PC 728×90, 휴대폰 320×100)에 맞췄다. 승인을 받으면 .ad-box 안에 광고 단위 코드를 넣는다.
   제품 추천과 비교 목록 사이, 글쓰기와 기록 입력 화면에는 넣지 않는다. */
const adSlot = (place, tag = 'aside') => `<${tag} class="ad" data-ad="${place}"${tag === 'aside' ? ' aria-label="광고"' : ''}><span class="ad-mark">광고</span><div class="ad-box"><p>광고가 들어갈 자리입니다</p></div></${tag}>`;
// 목록의 n번째 뒤에 광고 자리를 끼운다. 뒤에 이어질 내용이 없으면 넣지 않는다
const withAd = (cells, n, place) => (cells.length > n ? [...cells.slice(0, n), adSlot(place, 'li'), ...cells.slice(n)] : cells).join('');
const gallery = list => `<ul class="gallery">${list.map(tile).join('')}</ul>`;

/* ---------- 화면: 출력물 상세 ---------- */
function viewPost(id) {
  const p = posts().find(x => x.id === id); if (!p) return missing();
  const f = fil(p.filament), liked = db.likes.includes(id);
  return `<div class="wrap">${backLink(feedBase() + (ui.fpage > 1 ? '/page/' + ui.fpage : ''), '피드')}<div class="one"><div class="stage show">${(p.shape || makeOf(p)) && !p.photo && !SHOTS.includes(p.id) ? `<canvas id="viewer" width="900" height="780" tabindex="0" role="img" aria-label="${esc(p.title)}. 왼쪽, 오른쪽 화살표로 돌려 볼 수 있습니다."></canvas><p>끌어서 돌려 보세요</p>` : picture(p)}</div>
    <div class="sheet">${byline(p, followBtn(p.user))}<h1>${esc(p.title)}</h1><p style="white-space:pre-line">${esc(p.text)}</p>
    <p style="margin-top:14px"><span class="${p.ok ? 'ok' : 'bad'}">${p.ok ? '출력 성공' : '출력 실패: ' + esc(p.issue)}</span><br>${esc(printer(p.printer).name)}<br><a href="#/filaments/${f.id}">${esc(f.brand + ' ' + f.name)} ${esc(p.color)}</a></p>${settingsLine(p, '')}${makeOf(p) ? `<p style="margin-top:14px"><a href="#/make/${p.make.kind}/${p.make.code}">이 치수로 만들기 열기</a></p>` : ''}
    <div class="acts"><button class="btn" data-act="copy" data-id="${id}">설정 복사</button><button class="btn quiet" data-act="like" data-id="${id}" aria-pressed="${liked}">${liked ? '좋아요 취소' : '좋아요'} ${likeCount(p)}</button>
    ${p.user === 'me' ? `${p.ok ? '' : `<button class="link" data-act="ask" data-id="${id}">이 기록으로 질문하기</button>`}<button class="link" data-act="del-post" data-id="${id}">삭제</button>` : ''}</div>${commentBox(id)}</div></div></div>`;
}
// 끌거나 화살표 키로 돌리기
function turnable(c, get, set) {
  let from = null;
  c.onpointerdown = e => { from = [e.clientX, get()]; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (from) set(from[1] + (e.clientX - from[0]) * .01); };
  c.onpointerup = c.onpointercancel = () => { from = null; };
  c.onkeydown = e => { const s = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (s) { e.preventDefault(); set(get() + s); } };
}
const frame = fn => { let wait = false; return () => { if (!wait) { wait = true; requestAnimationFrame(() => { wait = false; fn(); }); } }; };
let turnYaw = .5, turnId = '';
function startViewer() {
  const c = $('#viewer'); if (!c) return;
  const p = posts().find(x => x.id === route()[1]); if (turnId !== p.id) { turnId = p.id; turnYaw = .5; }
  const paint = frame(() => Models.draw(c, makeOf(p) || p.shape, COLORS[p.color], p.ok ? '' : p.issue, turnYaw));
  turnable(c, () => turnYaw, y => { turnYaw = y; paint(); }); paint();
}
// 첫 화면: 고른 재료로 출력물이 한 층씩 쌓인다. 재료를 바꾸면 다시 뽑는다.
const HERO = { PLA: ['octopus', '파랑'], PETG: ['lamp', '하늘'], TPU: ['cat', '빨강'], ABS: ['gear', '흰색'] };
const job = { material: '', start: 0, done: 0, yaw: .5 };
function startHero() {
  const c = $('#hero'); if (!c) return;
  const [shape, color] = HERO[db.material];
  if (job.material !== db.material) Object.assign(job, { material: db.material, start: performance.now(), yaw: .5, done: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0 });
  const paint = frame(() => {
    if (!c.isConnected) return;
    if (job.done < 1) { const t = performance.now() - job.start; job.done = Math.min(1, t / 4500 + .02); if (job.done < 1) paint(); }
    Models.draw(c, shape, COLORS[color], '', job.yaw, .42, { bed: true, shadow: .25, done: job.done, head: performance.now() / 160 });
  });
  turnable(c, () => job.yaw, y => { job.yaw = y; paint(); }); paint();
}

/* ---------- 화면: 홈 ---------- */
const PARADE = ['s14', 's6', 's12', 's11', 's13', 's4']; // 풀려 나온 필라멘트 위에 서는 출력물
let homePlayed = false, homeYaw = .5;
// 값이 싸도 실패를 감안하면 더 비싸지는 두 제품을 찾는다
function twist() {
  const rows = FILAMENTS.filter(f => !f.real && f.material === 'PLA').map(f => { const o = f.offers.map(o => quote(o, 1)).sort((a, b) => a.each - b.each)[0], s = stats(f.id, db.me.printer); return { f, o, s, real: realEach(o, s) }; }).filter(r => r.real);
  let out = null;
  for (const a of rows) for (const b of rows) if (a.o.each < b.o.each && a.real > b.real && !b.s.risky && (!out || a.real - b.real > out[0].real - out[1].real)) out = [a, b];
  return out;
}
function viewHome() {
  const show = PARADE.map(id => SEED_POSTS.find(p => p.id === id)), pair = twist(), top = pair ? Math.max(...pair.map(r => r.real)) : 1, me = printer(db.me.printer);
  const bar = r => `<li><a href="#/filaments/${r.f.id}">${product(r.f, r.f.cover || r.f.colors[0])}<b>${esc(r.f.brand + ' ' + r.f.name)}</b></a>
    <div class="bars"><p style="--w:${r.o.each / top * 100}%"><span>살 때</span><i></i><em>${won(r.o.each)}</em></p><p class="real" style="--w:${r.real / top * 100}%"><span>실패 감안</span><i></i><em>${won(r.real)}</em></p></div></li>`;
  const talk = threads().slice(0, 4), sale = items().filter(i => i.status !== '거래완료').slice(0, 3);
  return `<div class="home${homePlayed ? '' : ' play'}">
  <section class="h-hero"><div class="h-in"><div class="h-say"><h1>먼저 뽑아 본<br>사람에게 묻고<br>뽑으세요</h1><p>국내 3D 프린터 이용자의 출력 기록으로 재료와 설정을 고르는 곳, 한롤입니다. 찾기 어려운 국산 제품 정보도 함께 모읍니다.</p>
    <div class="acts"><a class="btn sun" href="#/filaments">내 필라멘트 찾기</a><a class="btn line" href="#/feed">출력물 구경하기</a></div><a class="h-start" href="#/start">3D 프린터가 처음인가요? 7단계로 시작하기</a></div>
    <canvas id="home-roll" width="1000" height="850" tabindex="0" role="img" aria-label="노란 필라멘트 한 롤. 왼쪽, 오른쪽 화살표로 돌려 볼 수 있습니다."></canvas></div>
    <div class="parade"><svg class="strand" viewBox="0 0 1200 260" preserveAspectRatio="none" aria-hidden="true"><path d="M960 -104C1010 50 1230 40 1190 150C1150 250 1010 190 860 196S560 226 420 200S160 190 -20 214"/></svg>
    <ul>${show.map((p, i) => `<li style="--i:${i}"><a href="#/post/${p.id}" title="${esc(p.title)}"><img src="${Models.url(p.shape, COLORS[p.color], '', true)}" width="400" height="340" alt="${esc(p.title)}"></a></li>`).join('')}</ul></div></section>
  ${pair ? `<section class="h-cost"><div class="h-in"><div class="h-say"><h2>싸게 산 롤이<br>더 비쌀 수 있습니다</h2><p>${me.short}에서 실패한 만큼을 값에 더해 보면 순서가 바뀝니다. 한롤은 롤당 비용을 같은 기종의 성공률로 나눠 비교합니다.</p><div class="acts"><a class="btn" href="#/filaments">내 프린터로 비교하기</a><button class="btn quiet" data-act="kr-only">국내 제조사만 비교하기</button></div><p class="small">가상의 예시 제품과 기록입니다.</p></div><ul>${pair.map(bar).join('')}</ul></div></section>` : ''}
  <section class="h-rooms"><div class="h-in">
    <a class="room make" href="#/make"><h2>치수만 바꾸면<br>내 물건이 됩니다</h2><p>모델링을 몰라도 화분, 거치대, 정리함의 크기를 정해 STL 파일을 받습니다.</p><span class="btn sun">만들기 열기</span><img src="${Models.url(Maker.view('pot', Maker.values('pot')), '#ff7a2f', '', true)}" width="400" height="340" alt=""></a>
    <div class="room talkroom"><h2>방금 올라온 이야기</h2><ul>${talk.map(t => `<li>${threadIcon(t)}<a href="#/community/${t.id}">${esc(t.title)}</a></li>`).join('')}</ul><a class="more" href="#/community">커뮤니티 가기</a></div>
    <div class="room saleroom"><h2>중고 거래</h2><ul>${sale.map(i => `<li><a href="#/market">${esc(i.title)}</a><b>${won(i.price)}</b></li>`).join('')}</ul><a class="more" href="#/market">모두 보기</a></div></div></section>
  ${adSlot('home')}
  <section class="h-first"><div class="h-in"><h2>처음이라면 이 순서로</h2><p class="h-more"><a href="#/start">한 번도 써 보지 않았다면 7단계 안내를 따라오세요</a></p><ol><li><a href="#/settings">프린터 고르기</a><p>쓰고 있거나 사려는 기종을 정하면, 모든 화면이 그 기종 기록으로 바뀝니다.</p></li><li><a href="#/filaments">재료 고르기</a><p>같은 기종에서 잘 나온 필라멘트와 설정을 확인합니다.</p></li><li><a href="#/make">첫 물건 뽑기</a><p>필요한 크기로 바꾼 파일을 받아 출력합니다.</p></li><li><button data-act="open-record">기록 남기기</button><p>성공이든 실패든 올리면, 다음 사람이 덜 헤맵니다.</p></li></ol></div></section></div>`;
}
function startHome() {
  const c = $('#home-roll'); if (!c) return; homePlayed = true;
  const paint = frame(() => c.isConnected && Models.draw(c, 'spool', COLORS['노랑'], '', homeYaw, .42, { shadow: .3 }));
  turnable(c, () => homeYaw, y => { homeYaw = y; paint(); }); paint();
}

/* ---------- 화면: 필라멘트 ---------- */

function shelfRows() {
  const pid = db.me.printer, rows = FILAMENTS.filter(f => f.material === db.material && !!f.real === (db.src === 'real') && (!ui.kr || isKr(f)))
    .map(f => ({ f, o: bestOffer(f, db.qty), s: stats(f.id, pid) })).filter(r => r.o);
  rows.forEach(r => { r.real = realEach(r.o, r.s); });
  // 배송비를 모르는 제품은 싸 보이기만 하므로 비용순에서 뒤로 보낸다
  const cost = (a, b) => a.o.unknown - b.o.unknown || a.o.each - b.o.each;
  const by = { real: (a, b) => a.s.risky - b.s.risky || (a.real ?? 1e9) - (b.real ?? 1e9) || cost(a, b), cost, rate: (a, b) => b.s.score - a.s.score, days: (a, b) => (a.o.days || 99) - (b.o.days || 99) || cost(a, b) };
  return rows.sort(by[ui.sort]);
}
const chips = list => `<span class="colors" role="img" aria-label="색상: ${list.join(', ')}">${list.map(c => `<i style="background:${COLORS[c]}"></i>`).join('')}</span>`;
function shelf() {
  const pid = db.me.printer, rows = shelfRows();
  if (db.src === 'real' && db.material !== 'PLA') return `<div class="empty"><p>실제 가격은 PLA 8종만 조사했습니다.</p><button class="btn" data-act="pla">PLA 보기</button></div>`;
  if (!rows.length) return `<div class="empty"><p>이 조건에 맞는 필라멘트가 없습니다.</p><button class="btn" data-act="clear-filter">조건 지우기</button></div>`;
  return `<ul class="shelf">${rows.map(({ f, o, s, real }) => `<li>${product(f, f.cover || f.colors[0])}
    <div class="name"><h2><a href="#/filaments/${f.id}">${esc(f.brand)} ${esc(f.name)}</a></h2><p>${originTag(f)} ${o.refill ? '<span class="tag warn">스풀 없는 리필</span>' : ''}</p>${f.real ? '' : chips(f.colors)}</div>
    <div class="result">${s.enough ? `<p><b>${s.n}번 중 ${s.good}번 성공</b>${s.risky ? ' <span class="tag bad">실패 잦음</span>' : ''}</p>${dots(s)}<p class="small muted">${s.issue && s.rate < .85 ? '자주 겪는 문제: ' + s.issue : printer(pid).short + ' 이용자 기록'}</p>` : `<p><b>기록 ${s.n}개</b></p><p class="small muted">${printer(pid).short} 기록이 ${MIN}개 모이면 성공률을 보여 줍니다.</p>`}</div>
    <div class="price"><p class="cost">${won(o.each)}<small>/ 롤</small></p>${real ? `<p class="waste">실패 감안 ${won(real)}</p>` : ''}<p class="small muted">${esc(o.seller)}<br>${shipText(o)}${o.days ? `, ${o.when || `약 ${o.days}일`}` : ''}</p></div></li>`).join('')}</ul>`;
}
// 첫 화면에서 바로 주는 답
function answer() {
  const rows = shelfRows(); if (!rows.length) return '';
  const cheap = list => list.reduce((a, b) => (b.o.unknown - a.o.unknown || b.o.each - a.o.each) < 0 ? b : a), low = cheap(rows), known = rows.some(r => r.real || r.s.risky), best = recommend(rows);
  const kr = rows.filter(r => isKr(r.f)), krBest = known ? recommend(kr) : kr.length ? cheap(kr) : null;
  const safe = rows.filter(r => r.s.enough).sort((a, b) => b.s.score - a.s.score)[0];
  const item = (t, r, v) => `<a href="#/filaments/${r.f.id}"><span>${t}</span><b>${esc(r.f.brand + ' ' + r.f.name)}</b><em>${v}</em></a>`;
  const price = item(low.o.unknown ? '상품값만 보면' : '상품값과 배송비만 보면', low, `롤당 ${won(low.o.each)}${low.o.unknown ? ', 배송비 제외' : ''}${low.s.risky ? `<i>${low.s.n}번 중 ${low.s.n - low.s.good}번 실패</i>` : ''}`);
  // 국내 제조사 제품은 정보를 찾기 어려우므로, 1위가 아니어도 따로 보여 준다
  const home = !ui.kr && krBest && krBest !== (known ? best : low) ? item('국내 제조사 중에서는', krBest, `롤당 ${won(krBest.real || krBest.o.each)}${krBest.o.unknown ? ', 배송비 제외' : ''}`) : '';
  if (!known || !best && !rows.every(r => r.s.risky)) return `<div class="answer">${price}${home}</div>`;
  if (!best) return `<div class="answer"><p class="none"><b>추천할 만한 제품이 없습니다</b>${printer(db.me.printer).short}에서 ${db.material} 제품은 모두 10번 중 3번 넘게 실패했습니다. 다른 재료를 고르거나 아래 기록에서 원인을 먼저 확인하세요.</p></div>`;
  return `<div class="answer">${item('실패까지 감안하면', best, `롤당 ${won(best.real)}`)}${best === low && safe !== best && safe !== krBest ? item('가장 잘 나온 제품', safe, `${safe.s.n}번 중 ${safe.s.good}번 성공`) : best === low ? '' : price}${home}</div>`;
}
// 예시 기록과 실제 가격을 섞지 않고 나눠 보여 준다
function sourceBox() {
  const real = db.src === 'real', tab = (k, t) => `<button data-act="src" data-id="${k}" aria-pressed="${db.src === k}">${t}</button>`;
  return `<div class="source"><div class="seg" role="group" aria-label="볼 자료">${tab('demo', '예시로 체험')}${tab('real', '실제 판매 가격')}</div><p>${real
    ? `${PRICE_DATE}에 판매처 상품 페이지에서 확인한 1kg 가격입니다. 지금은 다를 수 있습니다. 출력 기록은 아직 없어 직접 올린 기록만 반영됩니다.`
    : '브랜드, 가격, 출력 기록이 모두 가상입니다. 기록이 쌓였을 때 어떻게 고르는지 체험해 보세요. <button class="link" data-act="src" data-id="loss">실제 가격으로 손해 기준 보기</button>'}</p>
    ${real ? `<div class="ships"><p>3D프린터스토어 배송비는 <a href="${SHOP_GUIDE}" target="_blank" rel="noopener">배송 안내</a>에 나온 4,000원(12만 원 이상 무료)입니다. JPM은 배송비를 확인하지 못했습니다. 장바구니에서 본 금액을 넣으면 롤당 비용에 더합니다.</p>${[...new Set(REAL_FILAMENTS.filter(f => f.offers[0].ship === null).map(f => f.offers[0].seller))].map((s, i) => `<label>${s} 배송비<input type="number" id="ship-${i}" data-ship="${s}" min="0" max="100000" step="100" inputmode="numeric" placeholder="원" value="${db.ship[s] ?? ''}"></label>`).join('')}</div>` : ''}</div>`;
}
// 손익 기준: 싼 제품이 10번 중 몇 번 실패하면, 실패 없는 비싼 제품보다 비싸지는가. 실제 가격만 쓰므로 출력 기록이 없어도 된다
const failLimit = (low, high) => { for (let k = 1; k < 10; k++) if (low * 10 > high * (10 - k)) return k; return null; };
function lossBox() {
  const all = REAL_FILAMENTS.map(f => ({ f, o: quote(f.offers[0], db.qty) })), list = all.filter(r => !r.o.unknown).sort((a, b) => a.o.each - b.o.each);
  const find = id => list.find(r => r.f.id === id), first = find(ui.lossA) || list[0];
  const second = find(ui.lossB) || list.find(r => isKr(r.f) && r.o.each > first.o.each) || list.at(-1);
  const [a, b] = first.o.each <= second.o.each ? [first, second] : [second, first], name = r => esc(r.f.brand + ' ' + r.f.name);
  const k = failLimit(a.o.each, b.o.each), at = n => a.o.each * 10 / (10 - n), pick = (id, cur, t) => `<label class="sort">${t}<select id="${id}">${opt(list.map(r => [r.f.id, `${r.f.brand} ${r.f.name}, ${won(r.o.each)}`]), cur.f.id)}</select></label>`;
  const same = a.o.each === b.o.each, steps = k ? [...new Set([0, k - 1, k])] : [0], top = Math.max(b.o.each, at(steps.at(-1)));
  const row = (t, v, c) => `<li class="${c}" style="--w:${v / top * 100}%"><span>${t}</span><i></i><b>${won(v)}</b></li>`;
  return `<section class="loss" aria-labelledby="loss-t"><h2 id="loss-t">싼 제품, 몇 번 실패하면 손해일까요?</h2>
    <div class="picks">${pick('loss-a', first, '제품 1')}${pick('loss-b', second, '제품 2')}</div>
    <p class="say" aria-live="polite">${same ? '두 제품의 롤당 비용이 같습니다. 실패가 적은 쪽이 이득입니다.' : `${name(a)}는 ${won(b.o.each - a.o.each)} 싸지만, <b>${k ? `10번 중 ${k}번 실패하면` : '10번 중 9번 실패해도'}</b> 실패 없는 ${name(b)}보다 ${k ? '비싸집니다' : '쌉니다'}.`}</p>
    ${same ? '' : `<ul>${steps.map(n => row(n ? `${name(a)}, 10번 중 ${n}번 실패` : `${name(a)}, 실패 없음`, at(n), n === k ? 'over' : '')).join('')}${row(`${name(b)}, 실패 없음`, b.o.each, 'base')}</ul>`}
    <p class="small muted">${db.qty}롤을 살 때 배송비를 더한 롤당 비용입니다. 실패한 출력에 쓴 재료를 모두 버린다고 본 어림값이며, 실제로 이만큼 실패한다는 뜻은 아닙니다.${all.length > list.length ? ' 배송비를 모르는 제품은 위에서 배송비를 넣으면 고를 수 있습니다.' : ''}</p></section>`;
}
function viewFilaments() {
  const chip = (k, t) => `<button class="chip" data-act="flag" data-id="${k}" aria-pressed="${ui[k]}">${t}</button>`;
  const p = printer(db.me.printer), best = posts().sort((a, b) => likeCount(b) - likeCount(a)).slice(0, 14);
  return `<section class="ask"><div class="ask-in"><form onsubmit="return false"><h1>내 <select id="q-printer" aria-label="내 프린터">${opt(PRINTERS.map(x => [x.id, x.short]), db.me.printer)}</select>에 쓸<br><select id="q-material" aria-label="재료">${opt(MATERIALS.map(m => [m, m]), db.material)}</select> <select id="q-qty" aria-label="구매 수량">${opt([1, 2, 3, 4, 5, 6, 8, 10].map(n => [n, n + '롤']), db.qty)}</select> 산다면</h1>
    <p>배송비와 실패할 가능성까지 더해, 내 프린터에 맞는 필라멘트를 비교해 드립니다.</p>${answer()}</form><canvas id="hero" width="${innerWidth < 820 ? 560 : 880}" height="${innerWidth < 820 ? 460 : 760}" tabindex="0" role="img" aria-label="${db.material}로 뽑는 출력물 예시. 왼쪽, 오른쪽 화살표로 돌려 볼 수 있습니다."></canvas></div></section>
    <div class="wrap">${db.material === 'ABS' && !p.enclosed ? `<p class="attach">${p.short}는 덮개가 없는 프린터입니다. ABS는 식으면서 휘기 쉬우니 아래 성공 기록을 꼭 확인하세요.</p>` : ''}
    ${sourceBox()}${db.src === 'real' && db.material === 'PLA' ? lossBox() : ''}<div class="bar">${chip('kr', '국내 제조사만')}${chip('noAbroad', '해외 직구 제외')}${chip('noRefill', '리필 제외')}<label class="sort">정렬<select id="q-sort">${opt([['real', '실패 감안 비용순'], ['cost', '롤당 비용 낮은 순'], ['rate', '성공률 높은 순'], ['days', '빨리 도착하는 순']], ui.sort)}</select></label></div>
    <div id="list">${shelf()}</div><p class="small muted how">실패 감안 비용은 롤당 비용을 성공률로 나눈 어림값이며, 실패한 출력에 쓴 양을 모두 버린다고 봅니다. 기록이 적으면 우연일 수 있어 성공 2번과 실패 2번을 더해 성공률을 낮춰 잡습니다. 10번 중 3번 넘게 실패한 제품은 추천하지 않습니다.</p>${adSlot('filaments')}</div>
    <section class="stage strip"><h2>인기 출력물</h2><p>이용자들이 좋아요를 많이 누른 출력물입니다. 눌러서 설정을 확인하세요.</p><div class="rows" tabindex="0" role="group" aria-label="인기 출력물, 옆으로 넘겨 보기">${gallery(best.filter((_, i) => i % 2 === 0))}${gallery(best.filter((_, i) => i % 2))}</div><a class="btn light" href="#/feed">피드에서 모두 보기</a></section>`;
}
function viewFilament(id) {
  const f = fil(id); if (!f) return missing();
  const color = ui.color[id] || f.cover || f.colors[0], p = printer(db.me.printer), s = stats(id, p.id), all = stats(id);
  const set = s.set || all.set, offers = f.offers.map(o => quote(o, db.qty)).sort((a, b) => a.each - b.each);
  const rel = posts().filter(x => x.filament === id), real = offers[0] && realEach(offers[0], s);
  return `<div class="wrap">${backLink('#/filaments', '필라멘트 목록')}<div class="detail"><div>${product(f, color)}<div class="swatches">${f.colors.map(c => `<button style="background:${COLORS[c]}" data-act="color" data-id="${id}" data-v="${c}" aria-pressed="${c === color}" aria-label="${c}" title="${c}"></button>`).join('')}</div>${shotNote(f, color)}</div>
    <div><p>${originTag(f)} <span class="tag">${f.material}</span></p><h1>${esc(f.brand)} ${esc(f.name)}</h1><p class="small muted">${f.real ? `${PRICE_DATE}에 확인한 실제 가격` : '가상의 예시 제품'}</p>
    ${offers[0] ? `<p class="cost big">${won(offers[0].each)}<small>/ 롤</small></p><p class="muted">${db.qty}롤을 ${esc(offers[0].seller)}에서 살 때, ${shipText(offers[0])}</p>${real ? `<p class="waste big">실패까지 감안하면 롤당 약 ${won(real)}</p><p class="small muted">${won(offers[0].each)} ÷ 낮춰 잡은 성공률 ${Math.round(s.safe * 100)}%. ${s.safe < s.rate ? '기록이 적을수록 더 조심스럽게 계산합니다.' : ''}</p>` : ''}<hr>` : ''}
    ${s.risky ? `<p class="attach">${p.short}에서 10번 중 3번 넘게 실패한 제품이라 추천하지 않습니다.</p>` : ''}${s.enough ? `<p><b>${p.short}에서 ${s.n}번 중 ${s.good}번 성공</b>했습니다.${s.issue ? ' 가장 잦은 문제는 ' + s.issue + '입니다.' : ''}</p>${dots(s)}` : `<p><b>${p.short} 기록이 ${s.n}개</b>라 아직 성공률을 말하기 어렵습니다.${all.n ? ` 전체 기종에서는 ${all.n}번 중 ${all.good}번 성공했습니다.` : ''}</p>`}
    ${set ? `<h2>${s.set ? p.short + '에서 성공한 사람들의 중간값' : '다른 기종을 포함한 중간값'}</h2>${settingsLine(set, '')}<div class="acts"><button class="btn quiet" data-act="copy-set" data-v="${set.nozzle}/${set.bed}/${set.speed}">설정 복사</button>` : `<h2>첫 시험 출력</h2><p>아직 성공 기록이 없습니다. 포장이나 제조사 페이지의 권장 온도로 작은 출력물을 하나 뽑은 뒤, 결과를 올려 주세요.</p><div class="acts">`}<button class="btn" data-act="open-record" data-id="${id}">이 필라멘트로 기록 올리기</button></div></div></div>
    <section class="block"><h2>${db.qty}롤 살 때 판매처별 비용</h2><div class="scroll"><table><thead><tr><th>판매처</th><th>롤당 비용</th><th>실패 감안</th><th>총액</th><th>배송비</th><th>도착</th><th>참고</th></tr></thead><tbody>${offers.map((o, i) => `<tr${i ? '' : ' class="best"'}><td>${o.link ? `<a href="${esc(o.link)}" target="_blank" rel="noopener">${esc(o.seller)}</a>` : esc(o.seller)}</td><td><b>${won(o.each)}</b></td><td>${realEach(o, s) ? won(realEach(o, s)) : '기록 부족'}</td><td>${won(o.total)}</td><td>${o.unknown ? '확인 필요' : o.ship ? won(o.ship) : '무료'}</td><td>${o.days ? o.when || `약 ${o.days}일` : '확인 필요'}</td><td>${[o.abroad && '해외 직구', o.refill && '스풀 따로 필요'].filter(Boolean).join(', ') || '-'}</td></tr>`).join('')}</tbody></table></div></section>
    <section class="block"><h2>이 필라멘트로 뽑은 출력물</h2>${rel.length ? `<div class="stage box">${gallery(rel)}</div>` : '<div class="empty"><p>아직 올라온 출력물이 없습니다. 첫 기록을 남겨 보세요.</p></div>'}</section></div>`;
}

/* ---------- 화면: 만들기 ---------- */
const DENSITY = { PLA: 1.24, PETG: 1.27, TPU: 1.21, ABS: 1.04 }; // g/cm³
const mk = { kind: 'ring', v: null, yaw: .5, model: null };
const num = n => String(+n.toFixed(1));
function viewMake() {
  const [, kind, text] = route(); mk.kind = Object.hasOwn(Maker.KINDS, kind) ? kind : 'ring'; mk.v = Maker.values(mk.kind, text);
  const K = Maker.KINDS[mk.kind];
  return `<div class="wrap"><div class="head"><div><h1>만들기</h1><p>모델링을 몰라도 치수만 바꿔 STL 파일을 받을 수 있습니다.</p></div></div>
    <nav class="kinds" aria-label="모형 고르기">${Object.entries(Maker.KINDS).map(([k, x]) => `<a class="chip" href="#/make/${k}"${k === mk.kind ? ' aria-current="page"' : ''}>${x.name}</a>`).join('')}</nav>
    <div class="maker"><div class="stage show"><canvas id="make-view" width="900" height="720" tabindex="0" role="img" aria-label="${K.name} 미리보기. 왼쪽, 오른쪽 화살표로 돌려 볼 수 있습니다."></canvas><p>끌어서 돌려 보세요</p></div>
    <div class="sheet"><h2>${K.name}</h2><p class="muted">${K.use}</p>
      <div class="dials">${K.params.map(([k, t, lo, hi, step, , unit]) => `<div class="dial"><label for="d-${k}">${t}</label><span><input type="number" data-dial="${k}" min="${lo}" max="${hi}" step="${step}" value="${mk.v[k]}" aria-label="${t} 숫자로 입력"> ${unit}</span><input type="range" id="d-${k}" data-dial="${k}" min="${lo}" max="${hi}" step="${step}" value="${mk.v[k]}"></div>`).join('')}</div>
      <div id="make-info" aria-live="polite"></div>
      <div class="acts"><button class="btn" id="make-save" data-act="stl">STL 내려받기</button><button class="btn quiet" data-act="make-record">뽑은 결과 올리기</button><button class="link" data-act="make-reset">처음 치수로</button></div>
      <p class="small muted" style="margin-top:14px">기본 모형 4개는 생성형 AI로 만들었고, 실제 프린터로 뽑아 확인하지는 않았습니다. 맞물리는 부품은 작게 시험해 보세요.</p></div></div></div>`;
}
function makeInfo() {
  const K = Maker.KINDS[mk.kind], bad = K.check(mk.v), m = mk.model, p = printer(db.me.printer), [x, y, z] = m.size, [X, Y, Z] = p.room;
  const fits = z <= Z && (x <= X && y <= Y || x <= Y && y <= X), g = m.cm3 * DENSITY[db.material];
  const list = shelfRows(), r = recommend(list) || list[0], best = r && { f: r.f, cost: r.real || r.o.each };
  return bad ? `<p class="attach">${bad}</p>` : `<dl class="set"><div><dt>크기</dt><dd>${[x, y, z].map(n => num(n)).join(' × ')} mm</dd></div><div><dt>재료 최대 사용량</dt><dd>${num(g)} g</dd></div></dl>
    <p class="${fits ? 'ok' : 'bad'}">${fits ? `내 ${p.short}에서 뽑을 수 있는 크기입니다.` : `내 ${p.short}의 최대 크기 ${p.room.join(' × ')} mm를 넘습니다. 치수를 줄여 주세요.`}</p>
    ${best ? `<p class="small">재료비는 많아야 약 <b>${won(best.cost * g / 1000)}</b>입니다. <a href="#/filaments/${best.f.id}">${esc(best.f.brand + ' ' + best.f.name)}</a>${db.src === 'demo' ? '(가상 제품)' : ''} 기준이며, 속을 꽉 채운 경우입니다.</p>` : ''}`;
}
function startMake() {
  const c = $('#make-view'); if (!c) return;
  const paint = frame(() => { if (c.isConnected) Models.draw(c, Maker.view(mk.kind, mk.v), COLORS['노랑'], '', mk.yaw, .5); });
  mk.update = () => { mk.model = Maker.build(mk.kind, mk.v); $('#make-info').innerHTML = makeInfo(); $('#make-save').disabled = !!Maker.KINDS[mk.kind].check(mk.v); paint(); };
  turnable(c, () => mk.yaw, y => { mk.yaw = y; paint(); }); mk.update();
}
// 치수를 주소에 남겨 새로고침하거나 주소를 보내도 같은 모형이 열린다
function dial(el, final) {
  const k = el.dataset.dial, next = { ...mk.v, [k]: el.value === '' ? NaN : Number(el.value) };
  if (Number.isNaN(next[k])) { if (final) el.value = mk.v[k]; return; }
  const [, , lo, hi] = Maker.KINDS[mk.kind].params.find(p => p[0] === k); if (!final && (next[k] < lo || next[k] > hi)) return; // 숫자를 치는 중
  mk.v = Maker.values(mk.kind, Maker.code(mk.kind, next));
  document.querySelectorAll(`[data-dial="${k}"]`).forEach(x => { if (x !== el || final) x.value = mk.v[k]; });
  history.replaceState(null, '', `#/make/${mk.kind}/${Maker.code(mk.kind, mk.v)}`); mk.update();
}
function saveStl() {
  if (Maker.KINDS[mk.kind].check(mk.v)) return;
  const a = document.createElement('a'), url = URL.createObjectURL(Maker.stl(mk.model)); a.href = url; a.download = `hanroll-${mk.kind}-${Maker.code(mk.kind, mk.v)}.stl`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1e4);
  toast('STL 파일을 만들었습니다. 슬라이서에서 열어 주세요.');
}

/* ---------- 화면: 피드, 프로필 ---------- */

const FEED_PAGE = 8; // 한 쪽에 보이는 출력물 수
const filText = p => { const f = fil(p.filament); return [f.brand, f.name, f.material].join(' '); };
const FEED_SCOPES = { all: ['전체', p => [p.title, p.text, filText(p), printer(p.printer).name, p.color, p.issue, user(p.user).name].join('\n')], text: ['제목+내용', p => p.title + '\n' + (p.text || '')], fil: ['필라멘트', filText], printer: ['기종', p => printer(p.printer).name], user: ['올린 사람', p => user(p.user).name] };
const feedBase = () => '#/feed' + (ui.feed === 'all' ? '' : '/' + ui.feed);
function viewFeed() {
  const pid = db.me.printer, tabs = [['all', '전체'], ['follow', '팔로잉'], ['same', printer(pid).short + '만']];
  const words = ui.fq.trim().toLowerCase().split(/\s+/).filter(Boolean), read = FEED_SCOPES[ui.fscope][1];
  const list = posts().filter(p => (ui.feed === 'all' || (ui.feed === 'follow' ? db.follows.includes(p.user) || p.user === 'me' : p.printer === pid)) && (!words.length || words.every(w => read(p).toLowerCase().includes(w))));
  if (ui.feedSort === 'like') list.sort((a, b) => likeCount(b) - likeCount(a));
  const last = Math.max(1, Math.ceil(list.length / FEED_PAGE)), at = route(); ui.fpage = Math.min(last, Math.max(1, parseInt(at[at.indexOf('page') + 1], 10) || 1));
  return `<div class="stage page"><div class="wrap"><div class="head"><h1>피드</h1><p>출력물을 누르면 실제로 쓴 설정을 볼 수 있습니다.</p></div><div class="bar">${tabs.map(([k, t]) => `<button class="chip" data-act="feed" data-id="${k}" aria-pressed="${ui.feed === k}">${esc(t)}</button>`).join('')}<label class="sort">정렬<select id="f-sort">${opt([['new', '최신순'], ['like', '좋아요순']], ui.feedSort)}</select></label></div>
    <p class="small found">${words.length ? `찾은 출력물 ${list.length}개 <button class="link" data-act="clear-feed">검색 지우기</button>` : `출력물 ${list.length}개`}</p>
    ${list.length ? `<ul class="gallery">${withAd(list.slice((ui.fpage - 1) * FEED_PAGE, ui.fpage * FEED_PAGE).map(tile), 6, 'feed')}</ul>` : words.length ? '<div class="empty"><p>찾는 출력물이 없습니다. 검색어를 줄이거나 검색 범위를 바꿔 보세요.</p></div>' : `<div class="empty"><p>${ui.feed === 'follow' ? '팔로우한 사람의 출력물이 없습니다. 전체 피드에서 마음에 드는 사람을 팔로우하세요.' : '이 기종의 출력물이 아직 없습니다. 첫 기록을 올려 보세요.'}</p><button class="btn" data-act="open-record">출력 기록 올리기</button></div>`}
    ${pager(ui.fpage, last, feedBase(), '출력물')}
    ${seekForm('seek-feed', FEED_SCOPES, ui.fscope, ui.fq)}</div></div>`;
}
function viewUser(id) {
  const u = user(id); if (!u) return missing();
  const ps = posts().filter(p => p.user === id), its = items().filter(i => i.user === id), good = ps.filter(p => p.ok).length;
  return `<div class="wrap"><div class="sheet"><div class="who" style="padding:0">${avatar(u)}<div><h1 style="font-size:22px">${esc(u.name)}</h1><p class="muted small">${esc(printer(u.printer).name)}${u.region ? ', ' + esc(u.region) : ''}</p></div>${id === 'me' ? '<a class="btn quiet push" href="#/settings">설정</a>' : followBtn(id)}</div>${u.bio ? `<p style="margin-top:12px">${esc(u.bio)}</p>` : ''}<p class="small muted" style="margin-top:8px">출력 기록 ${ps.length}개, 성공 ${good}개</p></div>
    <section class="block"><h2>출력물</h2>${ps.length ? `<div class="stage box">${gallery(ps)}</div>` : `<div class="empty"><p>아직 올린 출력물이 없습니다.</p>${id === 'me' ? '<button class="btn" data-act="open-record">출력 기록 올리기</button>' : ''}</div>`}</section>
    ${its.length ? `<section class="block"><h2>판매 글</h2><ul class="list goods">${its.map(itemCard).join('')}</ul></section>` : ''}</div>`;
}

/* ---------- 화면: 커뮤니티 ---------- */
const isSolved = t => db.solved[t.id] ?? t.solved;
// 글 종류 표시: 출력물을 첨부한 글은 노즐 아래 쌓이는 층, 글만 있으면 롤에서 풀려 글줄이 되는 선
const threadIcon = t => t.record && posts().some(p => p.id === t.record)
  ? '<svg class="kind" viewBox="0 0 24 24" role="img" aria-label="출력물이 있는 글"><title>출력물이 있는 글</title><rect x="1" y="1" width="22" height="22" rx="6" fill="#ffc72c"/><path d="M8.500 4h7v3.500L13 10.500h-2L8.500 7.500z" fill="#1d2433"/><path d="M9.500 13.500h5M7.500 16.500h9M5.500 19.500h13" stroke="#1d2433" stroke-width="2" stroke-linecap="round"/></svg>'
  : '<svg class="kind" viewBox="0 0 24 24" role="img" aria-label="글만 있는 글"><title>글만 있는 글</title><g fill="none" stroke="#8794a1" stroke-width="2" stroke-linecap="round"><circle cx="8" cy="8.500" r="5.500"/><path d="M13.500 8.500V11c0 1.700 1 2.500 2.500 2.500h5M4 18h17"/></g><circle cx="8" cy="8.500" r="1.700" fill="#8794a1"/></svg>';
const PER_PAGE = 10, BEST = 10; // 한 쪽에 보이는 글 수, 개념글이 되는 추천 수
const viewCount = t => (t.views || 0) + (Share.on ? Share.viewsOf(t.id) : db.views[t.id] || 0);
const threadPrinter = t => t.printer || (t.record && (posts().find(p => p.id === t.record) || {}).printer) || '';
const SCOPES = { both: ['제목+내용', t => t.title + '\n' + t.text], title: ['제목', t => t.title], text: ['내용', t => t.text], user: ['글쓴이', t => user(t.user).name], comment: ['댓글', t => comments(t.id).map(c => c.text).join('\n')] };
function foundThreads() {
  const q = ui.q.trim().toLowerCase(), read = SCOPES[ui.scope][1];
  return threads().filter(t => (ui.cat === '전체' || t.cat === ui.cat) && (!ui.best || likeCount(t) >= BEST) && (!ui.model || threadPrinter(t) === ui.model) && (!q || read(t).toLowerCase().includes(q)));
}
const seekForm = (name, scopes, scope, q) => `<form class="seek" data-form="${name}"><select name="scope" aria-label="검색 범위">${opt(Object.entries(scopes).map(([k, v]) => [k, v[0]]), scope)}</select><input type="search" name="q" aria-label="검색어" placeholder="검색어" maxlength="60" value="${esc(q)}"><button class="btn">검색</button></form>`;
function pager(now, last, base = '#/community', what = '글') {
  if (last < 2) return '';
  const size = innerWidth < 600 ? 5 : 10, from = Math.floor((now - 1) / size) * size + 1, to = Math.min(last, from + size - 1);
  const a = (n, t, label) => `<a href="${base}/page/${n}" aria-label="${label}">${t}</a>`, arrow = d => svg(`<path d="${d}"/>`);
  return `<div class="pages"><nav aria-label="${what} 목록 쪽">${from > 1 ? a(1, arrow('M18 6l-6 6 6 6M7 6v12'), '첫 쪽') + a(from - 1, arrow('M15 6l-6 6 6 6'), '이전 쪽 묶음') : ''}${Array.from({ length: to - from + 1 }, (_, i) => from + i).map(n => n === now ? `<b aria-current="page" aria-label="${n}쪽, 지금 보는 쪽">${n}</b>` : a(n, n, n + '쪽')).join('')}${to < last ? a(to + 1, arrow('M9 6l6 6-6 6'), '다음 쪽 묶음') + a(last, arrow('M6 6l6 6-6 6M17 6v12'), '마지막 쪽') : ''}</nav>
    ${last >= 5 ? `<form data-form="page" data-base="${base}"><input type="number" name="n" min="1" max="${last}" required aria-label="이동할 쪽 번호" placeholder="1~${last}"><button class="btn quiet">이동</button></form>` : ''}</div>`;
}
function viewCommunity() {
  const all = foundThreads(), last = Math.max(1, Math.ceil(all.length / PER_PAGE)), [, , n] = route();
  ui.page = Math.min(last, Math.max(1, parseInt(n, 10) || 1));
  const rows = all.slice((ui.page - 1) * PER_PAGE, ui.page * PER_PAGE), tab = (on, v, t) => `<button data-act="best" data-v="${v}" data-id="${v}" aria-pressed="${on}">${t}</button>`;
  const searching = ui.q.trim() || ui.model || ui.cat !== '전체';
  return `<div class="wrap"><div class="head"><h1>커뮤니티</h1><button class="btn" data-act="open-thread">글쓰기</button></div>
    ${adSlot('community-top')}
    <div class="bar"><div class="seg" role="group" aria-label="글 모아 보기">${tab(!ui.best, '', '전체글')}${tab(ui.best, '1', '개념글')}</div>${['전체', '질문', '정보', '잡담'].map(c => `<button class="chip" data-act="cat" data-id="${c}" aria-pressed="${ui.cat === c}">${c}</button>`).join('')}<label class="sort">기종<select id="t-model">${opt([['', '전체'], ...PRINTERS.map(p => [p.id, p.short])], ui.model)}</select></label></div>
    <p class="small muted found">${searching ? `찾은 글 ${all.length}개 <button class="link" data-act="clear-thread">조건 지우기</button>` : `글 ${all.length}개`}${ui.best ? `, 추천을 ${BEST}개 이상 받은 글입니다.` : ''}</p>
    ${rows.length ? `<div class="board"><div class="row cap" aria-hidden="true"><span>분류</span><span></span><span>제목</span><span>글쓴이</span><span>작성</span><span>조회</span><span>추천</span></div><ul>${rows.map(t => { const c = comments(t.id).length, m = threadPrinter(t); return `<li class="row"><span class="cat">${esc(t.cat)}</span>${threadIcon(t)}<span class="ttl"><a href="#/community/${t.id}">${esc(t.title)}</a>${c ? ` <em aria-label="댓글 ${c}개">${c}</em>` : ''}${t.cat === '질문' && isSolved(t) ? ' <span class="tag good">해결</span>' : ''}${m ? `<small>${printer(m).short}</small>` : ''}</span><span class="by">${esc(user(t.user).name)}</span><span class="when">${ago(t)}</span><span class="num" data-t="조회">${viewCount(t)}</span><span class="num${likeCount(t) >= BEST ? ' hot' : ''}" data-t="추천">${likeCount(t)}</span></li>`; }).join('')}</ul></div>` : '<div class="empty"><p>찾는 글이 없습니다. 조건을 바꾸거나 새 글을 써 보세요.</p></div>'}
    ${pager(ui.page, last)}
    ${seekForm('seek', SCOPES, ui.scope, ui.q)}
    ${adSlot('community-bottom')}</div>`;
}
function recordBox(id) {
  const p = posts().find(x => x.id === id); if (!p) return '<p class="attach muted">첨부한 출력 기록이 삭제되었습니다.</p>';
  const s = stats(p.filament, p.printer), f = fil(p.filament);
  return `<div class="attach"><p><b>${esc(printer(p.printer).short)}, ${esc(f.brand + ' ' + f.name)}</b> <span class="${p.ok ? 'ok' : 'bad'}">${p.ok ? '성공' : '실패: ' + esc(p.issue)}</span></p>${settingsLine(p)}${!p.ok && s.set ? `<p class="small">같은 기종에서 성공한 사람들의 중간값은 노즐 ${s.set.nozzle}°C, 베드 ${s.set.bed}°C, 속도 ${s.set.speed}mm/s입니다.</p>` : ''}</div>`;
}
function viewThread(id) {
  const t = threads().find(x => x.id === id); if (!t) return missing();
  if (ui.seen !== id) { ui.seen = id; db.views[id] = (db.views[id] || 0) + 1; save(); Share.view(id); }
  const liked = db.likes.includes(id), m = threadPrinter(t);
  return `<div class="wrap narrow">${backLink('#/community' + (ui.page > 1 ? '/page/' + ui.page : ''), '글 목록')}<article class="sheet"><h1 style="font-size:25px;line-height:1.4">${esc(t.title)}</h1><p class="small muted" style="margin:6px 0 16px"><a href="#/u/${t.user}">${esc(user(t.user).name)}</a>, ${ago(t)}, 조회 ${viewCount(t)}${m ? ', ' + printer(m).short : ''} ${isSolved(t) ? '<span class="tag good">해결됨</span>' : ''}</p><p style="white-space:pre-line">${esc(t.text)}</p>${t.record ? recordBox(t.record) : ''}
    <div class="vote"><button class="btn quiet${liked ? ' on' : ''}" data-act="like" data-id="${id}" aria-pressed="${liked}">${liked ? '추천 취소' : '추천'} ${likeCount(t)}</button></div>
    ${t.user === 'me' ? `<div class="acts">${t.cat === '질문' ? `<button class="link" data-act="solve" data-id="${id}">${isSolved(t) ? '해결 표시 지우기' : '해결됨으로 표시'}</button>` : ''}<button class="link" data-act="del-thread" data-id="${id}">삭제</button></div>` : ''}${commentBox(id)}</article></div>`;
}

/* ---------- 화면: 중고 거래 ---------- */
function itemCard(i) {
  const u = user(i.user), proof = i.kind === '프린터' ? posts().filter(p => p.user === i.user && p.printer === i.printer) : [];
  const saved = db.saved.includes(i.id), n = comments(i.id).length;
  return `<li class="${i.status === '거래완료' ? 'done' : ''}"><div class="media">${proof.length ? proof.slice(0, 4).map(p => `<a href="#/post/${p.id}" title="${esc(p.title)}">${picture(p)}</a>`).join('') : i.kind === '필라멘트' ? spoolPic('검정', true) : ICON[i.kind === '부품' ? 'part' : 'feed']}</div><div><h2><span class="tag${i.status === '판매중' ? ' good' : i.status === '예약중' ? ' warn' : ''}">${i.status}</span> ${esc(i.title)}</h2><p class="cost">${won(i.price)}</p><p class="small muted"><a href="#/u/${i.user}">${esc(u.name)}</a>${u.region ? ', ' + esc(u.region) : ''}, ${ago(i)}</p>
    ${i.kind === '프린터' ? `<dl class="set mini"><div><dt>기종</dt><dd>${esc(printer(i.printer).short)}</dd></div><div><dt>사용 시간</dt><dd>${Number(i.hours || 0).toLocaleString()}시간</dd></div><div><dt>교체 부품</dt><dd>${esc(i.parts || '없음')}</dd></div></dl>` : ''}${i.kind === '프린터' ? `<p class="proofline">${proof.length ? `판매자가 같은 기종으로 올린 출력물 ${proof.length}개, 성공 ${proof.filter(p => p.ok).length}개` : '판매자가 이 기종으로 올린 출력물이 없습니다. 거래 전에 시험 출력을 요청하세요.'}</p>` : ''}<p style="white-space:pre-line">${esc(i.text)}</p>
    <div class="acts"><button class="link" data-act="save-item" data-id="${i.id}" aria-pressed="${saved}">${saved ? '찜 취소' : '찜하기'}</button><button class="link" data-act="comments" data-id="${i.id}" aria-expanded="${!!ui.shown[i.id]}">문의 ${n}</button>${i.user === 'me' ? `<label class="small">상태 <select data-status="${i.id}">${opt(['판매중', '예약중', '거래완료'].map(x => [x, x]), i.status)}</select></label><button class="link" data-act="del-item" data-id="${i.id}">삭제</button>` : ''}</div>${ui.shown[i.id] ? commentBox(i.id, '문의') : ''}</div>
</li>`;
}
function itemList() {
  const q = ui.mq.trim().toLowerCase(), list = items().filter(i => (ui.kind === '전체' || (ui.kind === '찜' ? db.saved.includes(i.id) : i.kind === ui.kind)) && (!ui.onSale || i.status === '판매중') && (!q || (i.title + i.text).toLowerCase().includes(q)));
  return list.length ? `<ul class="list goods">${withAd(list.map(itemCard), 2, 'market')}</ul>` : `<div class="empty"><p>${ui.kind === '찜' ? '찜한 물건이 없습니다.' : '조건에 맞는 물건이 없습니다. 검색어나 조건을 바꿔 보세요.'}</p></div>`;
}
function viewMarket() {
  return `<div class="wrap"><div class="head"><h1>중고 거래</h1><button class="btn" data-act="open-item">판매 글 올리기</button></div><p class="lead">쌓인 출력 기록을 거래에도 씁니다. 프린터를 팔면 판매자가 같은 기종으로 뽑은 출력물이 자동으로 붙습니다.</p><div class="bar"><input class="grow" type="search" id="s-item" aria-label="물건 검색" placeholder="물건 검색" value="${esc(ui.mq)}">${['전체', '프린터', '필라멘트', '부품', '찜'].map(c => `<button class="chip" data-act="kind" data-id="${c}" aria-pressed="${ui.kind === c}">${c}</button>`).join('')}<button class="chip" data-act="flag" data-id="onSale" aria-pressed="${ui.onSale}">판매중만</button></div><div id="list">${itemList()}</div></div>`;
}

/* ---------- 화면: 설정, 소개 ---------- */
function viewSettings() {
  const m = db.me;
  return `<div class="wrap narrow"><div class="head"><h1>설정</h1><a href="#/u/me">내 프로필 보기</a></div><form class="sheet" data-form="settings"><h2>내 프린터와 재료</h2><p class="muted" style="margin-bottom:14px">필라멘트 비교, 피드, 기록 작성에 바로 적용됩니다.</p>
    <label class="field"><span>내 프린터</span><select name="printer">${opt(PRINTERS.map(p => [p.id, p.name]), m.printer)}</select></label>
    <fieldset class="field"><legend>자주 쓰는 재료</legend><div class="radios">${MATERIALS.map(x => `<label><input type="checkbox" name="materials" value="${x}"${m.materials.includes(x) ? ' checked' : ''}>${x}</label>`).join('')}</div></fieldset>
    <h2 style="margin-top:24px">프로필</h2><label class="field"><span>별명</span><input type="text" name="name" required maxlength="16" value="${esc(m.name)}"></label><label class="field"><span>거래 지역</span><input type="text" name="region" maxlength="30" placeholder="예: 서울 마포구" value="${esc(m.region)}"></label><label class="field"><span>소개</span><textarea name="bio" rows="3" maxlength="120">${esc(m.bio)}</textarea></label><button class="btn">설정 저장</button></form>
    <div class="sheet"><h2>저장된 내용</h2><p>출력 기록 ${db.posts.length}개, 글 ${db.threads.length}개, 판매 글 ${db.items.length}개가 이 브라우저에 저장되어 있습니다.</p><button class="btn quiet" style="margin-top:12px" data-act="reset">모두 지우고 처음으로</button></div></div>`;
}
function viewAbout() {
  const G = 'https://gall.dcinside.com/mgallery/board', post = (n, t) => `<a href="${G}/view/?id=3dprinting&no=${n}" target="_blank" rel="noopener">${t}</a>`;
  const doors = [['start', 'a-start', '완전히 처음이에요', '첫 출력까지 7단계로 따라 하기'], ['filaments', 'a-filaments', '재료를 사려고 해요', '실패까지 감안한 롤당 비용 비교'], ['make', 'a-make', '필요한 물건이 있어요', '치수만 바꿔 STL 파일 받기'], ['community', 'a-community', '출력이 잘 안 돼요', '실패한 기록으로 질문하기'], ['feed', 'a-feed', '결과를 나누고 싶어요', '출력물과 설정 올리기'], ['market', 'a-market', '장비를 사고팔래요', '판매자의 출력물을 보고 고르기']];
  return `<div class="wrap narrow"><article class="sheet about"><h1>국내 3D 프린터 이용자가 덜 헤매도록</h1><p class="intro">재료비, 설정, 출력 결과를 한곳에 모았습니다. 이미 쓰는 사람도, 이제 시작하는 사람도 쓸 수 있습니다.</p>
    <h2>무엇이 불편했나요</h2><ul class="pics three"><li>${shot('g-spool', '노란 필라멘트 한 롤과 빈 상자', 'ai')}<b>진짜 비용을 모른다</b><span>배송비와 실패한 재료비는 따로 계산해야 합니다</span></li><li>${shot('g-string', '거미줄 같은 실이 생긴 출력물', 'ai')}<b>왜 실패했는지 모른다</b><span>내 기종에서 나온 결과가 여기저기 흩어져 있습니다</span></li><li>${shot('g-desk', '책상 위의 3D 프린터', 'ai')}<b>국산 정보가 적다</b><span>만든 사람도 국산 프린터와 필라멘트를 쓰며 겪었습니다</span></li></ul>
    <h2>정말 그런지 세어 봤습니다</h2><p><a href="${G}/lists/?id=3dprinting" target="_blank" rel="noopener">3D프린팅 갤러리</a>의 2026년 11월 1일~12월 19일 글 4,064개</p>
    <div class="count-up" role="img" aria-label="제목에 뱀부랩 이름이 든 글 217개, 국산 제품을 다룬 글 10개"><p><span>뱀부랩 이름이 든 글</span><i style="width:100%"></i><b>217개</b></p><p><span>국산 제품을 다룬 글</span><i class="kr" style="width:4.6%"></i><b>10개</b></p></div>
    <p class="sub">질문 561개는 무엇을 물었나요</p><div class="split" role="img" aria-label="무엇을 살지 약 145개, 출력이 왜 잘못됐는지 약 140개, 그 밖 약 276개"><p style="flex:145"><b>약 145개</b><span>무엇을 살지</span></p><p style="flex:140"><b>약 140개</b><span>왜 실패했는지</span></p><p style="flex:276"><b>약 276개</b><span>그 밖</span></p></div>
    <p class="small muted">한 커뮤니티의 제목만 보고 나눈 대략적인 수입니다. 국산 제품 글이 적은 데는 쓰는 사람이 적은 영향도 있을 수 있습니다.</p>
    ${more('이용자 글과 조사한 가격 보기', `<ul><li>${post(173171, '국산 필라멘트를 써 본 사람을 찾는 글')}</li><li>${post(169155, '큐비콘 필라멘트를 A1 mini에 써도 되는지 묻는 글')}(9월)</li><li>${post(175949, '정품만 쓰다가 다른 회사 필라멘트를 어떻게 시험할지 묻는 글')}</li><li>같은 1kg PLA도 15,000원부터 27,500원까지 차이가 났습니다. 배송비는 따로이고, 한 곳은 금액을 확인하지 못했습니다. <a href="#/filaments" data-act="src" data-id="real">조사한 가격 보기</a></li></ul>`)}
    <h2>그래서 실패까지 넣어 계산합니다</h2><div class="sum"><div><span>배송비를 더한 한 롤</span><b>8,200원</b></div><div><span>같은 기종에서 11번 중 7번 성공</span><p class="tries" role="img" aria-label="11번 중 7번 성공">${Array.from({ length: 11 }, (_, i) => `<i${i < 7 ? ' class="ok"' : ''}></i>`).join('')}</p></div><div class="res"><span>성공한 출력 기준</span><b>약 13,700원</b></div></div>
    ${more('계산 방법 자세히 보기', '<p>롤당 비용을 성공률로 나눕니다. 기록이 적을 때는 우연일 수 있어 성공률을 조금 낮춰 잡고, 10번 중 3번 넘게 실패한 제품은 추천하지 않습니다.</p><p>국내 제조사 제품은 1위가 아니어도 따로 보여 줍니다. 순위 계산은 모든 제품에 똑같이 적용합니다.</p>')}
    <h2>어디서 시작할까요</h2><ul class="doors">${doors.map(([h, i, t, s]) => `<li><a href="#/${h}"><span class="gpic" style="aspect-ratio:3/2"><img loading="lazy" src="img/${i}.jpg" alt=""></span><b>${t}</b><span>${s}</span></a></li>`).join('')}</ul>
    <h2>더 알아보기</h2>
    ${more('가장 중요한 기능은 무엇인가요?', '<p>필라멘트 비교입니다. 나머지 메뉴는 비교에 필요한 출력 기록을 모으고 활용하게 돕습니다.</p>')}
    ${more('처음에는 기록을 어떻게 모으나요?', `<p>실제로 운영한다면 이용자가 많은 기종 한두 개와 PLA부터 시작할 계획입니다. 학교 메이커실과 동아리에서 같은 시험 출력물을 뽑아 첫 기록을 모으고, 기록이 ${MIN}개가 되기 전에는 성공률을 보여 주지 않습니다.</p>`)}
    ${more('체험판에서 진짜와 예시는 무엇인가요?', `<p>‘실제 판매 가격’의 PLA 8종만 실제 제품과 가격입니다. 나머지 브랜드, 가격, 이용자, 글, 조회수, 추천수, 출력 기록은 가상의 예시입니다. 로그인, 결제, 실시간 채팅은 없고, ${Share.on ? '커뮤니티 글, 댓글, 출력 기록은 다른 이용자에게도 보이고, 사진과 판매 글, 설정은 이 브라우저에만 저장됩니다.' : '직접 쓴 내용은 이 브라우저에만 저장되어 다른 사람에게 보이지 않습니다.'}</p>`)}
    ${more('사진과 영상은 어디서 왔나요?', `<p>‘AI 예시 이미지’와 ‘AI 예시 영상’ 표시가 있는 것은 생성형 AI(Higgsfield)로 만들었으며, 실제 출력물을 찍은 것이 아닙니다. 슬라이서 화면은 한롤에서 받은 STL 파일을 OrcaSlicer에서 연 실제 화면입니다.</p><p>PLA 사진은 SparkFun Electronics가 공개한 ‘PLA Filament 3mm - 1kg’ 사진입니다(${Object.entries(PHOTOS).map(([c, p]) => `<a href="https://www.flickr.com/photos/41898857@N04/${p[1]}">${c}</a>`).join(', ')}). <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a> 조건으로 사용했고, 사진이 없는 색은 흰색 사진에 색을 입혔습니다. 화면의 제품과 SparkFun은 관련이 없습니다.</p>`)}</article></div>`;
}
const missing = () => '<div class="wrap"><div class="empty"><p>페이지를 찾을 수 없습니다. 삭제되었거나 주소가 바뀌었습니다.</p><a class="btn" href="#/filaments">필라멘트 보러 가기</a></div></div>';

const suggest = (fid, pid) => stats(fid, pid).set || stats(fid).set || BASE_SETTINGS[fil(fid).material];

/* ---------- 이동과 그리기 ---------- */
// 휴대폰 상단에는 extra가 아닌 여섯 개만 나온다
const NAV = [['home', '홈', ''], ['filaments', '필라멘트', 'filaments'], ['make', '만들기', 'make'], ['feed', '피드', 'feed'], ['community', '커뮤니티', 'community'], ['market', '중고 거래', 'market'], ['start', '처음 시작하기', 'start', ''], ['', '내 활동'],
  ['follow', '팔로잉', 'feed/follow', 'feed'], ['me', '내 출력물', 'u/me', ''], ['heart', '찜한 물건', 'market/saved', 'market'], ['settings', '설정', 'settings']];
function drawNav(page, id) {
  const path = page + (id ? '/' + id : ''), now = { 'feed/follow': 'follow', 'u/me': 'me', 'market/saved': 'heart' }[path] || { '': 'home', post: 'feed' }[page] || page;
  const parent = (NAV.find(n => n[0] === now) || [])[3];
  $('#nav').innerHTML = NAV.map(([k, t, to, up]) => k ? `<a href="#/${to}" title="${t}" class="${up !== undefined ? 'extra' : ''}${k === parent ? ' parent' : ''}"${k === now ? ' aria-current="page"' : ''}>${ICON[k]}<span>${t}</span></a>` : `<h2 class="extra">${t}</h2>`).join('');
}
function fold(on) {
  document.documentElement.classList.toggle('folded', on);
  const b = $('.fold'); b.title = on ? '메뉴 펼치기' : '메뉴 접기'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-expanded', String(!on));
}
let folded = false, foldTimer = 0; try { folded = localStorage.getItem('hanroll-fold') === '1'; } catch (e) { /* 저장을 못 하면 펼친 상태로 시작 */ }
fold(folded);
// 고른 글자 길이에 맞춰 문장 속 선택칸 너비를 조절
function fitSelects() {
  document.querySelectorAll('.ask select').forEach(s => {
    const t = document.createElement('span'); t.textContent = s.selectedOptions[0].text; t.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
    s.parentNode.append(t); s.style.width = `calc(${t.offsetWidth}px + .68em)`; t.remove();
  });
}
window.addEventListener('resize', fitSelects);
if (document.fonts) document.fonts.ready.then(fitSelects);
const route = () => location.hash.replace(/^#\/?/, '').split('/');
function render() {
  const [page = '', id] = route(), active = document.activeElement, fid = active && active.id;
  const key = active && active.dataset && active.dataset.act ? `[data-act="${active.dataset.act}"][data-id="${active.dataset.id}"]` : null;
  if (page !== 'community' || id !== ui.seen) ui.seen = '';
  if (page === 'feed') ui.feed = ['follow', 'same'].includes(id) ? id : 'all';
  if (page === 'market') ui.kind = id === 'saved' ? '찜' : ui.kind === '찜' ? '전체' : ui.kind;
  const pages = { filaments: id ? () => viewFilament(id) : viewFilaments, make: viewMake, feed: viewFeed, post: () => viewPost(id), community: id && id !== 'page' ? () => viewThread(id) : viewCommunity, market: viewMarket, start: viewStart, settings: viewSettings, about: viewAbout, u: () => viewUser(id) };
  $('#view').innerHTML = (page ? Object.hasOwn(pages, page) ? pages[page] : missing : viewHome)();
  drawNav(page, id);
  fitSelects(); startViewer(); startHero(); startMake(); startHome();
  const back = fid && fid !== 'view' ? document.getElementById(fid) : key ? document.querySelector(key) : null;
  if (back) back.focus({ preventScroll: true });
}
// 화면을 옮길 때 부드럽게 바꾼다. 지원하지 않는 브라우저와 동작 줄이기 설정에서는 바로 바뀐다
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function turnPage() { render(); window.scrollTo(0, 0); $('#view').focus({ preventScroll: true }); refresh(); }
window.addEventListener('hashchange', () => {
  if (!document.startViewTransition || calm.matches) return turnPage();
  document.startViewTransition(turnPage).ready.catch(() => { /* 빠르게 연달아 옮기면 앞 전환만 건너뛴다 */ });
});

/* ---------- 입력창 ---------- */
const dlg = $('#dlg');
function open(html) { dlg.innerHTML = html; dlg.showModal(); }
const foot = t => `<div class="end"><button type="button" class="btn quiet" data-act="close">취소</button><button class="btn">${t}</button></div>`;
const colorOpts = fid => opt(fil(fid).colors.map(c => [c, c]));
function recordForm(fid, made) {
  const f = fil(fid) || FILAMENTS.find(x => x.material === db.material && !!x.real === (db.src === 'real')) || FILAMENTS.find(x => x.material === db.material), s = suggest(f.id, db.me.printer);
  open(`<form data-form="record"${made ? ` data-make="${made.kind}/${made.code}"` : ''}><h2 id="dlg-title">출력 기록 올리기</h2>
    <label class="field"><span>제목</span><input type="text" name="title" required maxlength="50" placeholder="무엇을 뽑았나요?" value="${made ? esc(made.title) : ''}"></label>
    <div class="cols two"><label class="field"><span>프린터</span><select name="printer" id="r-printer">${opt(PRINTERS.map(p => [p.id, p.short]), db.me.printer)}</select></label><label class="field"><span>필라멘트</span><select name="filament" id="r-fil">${opt(FILAMENTS.map(x => [x.id, x.brand + ' ' + x.name]), f.id)}</select></label></div>
    <div class="cols two"><label class="field"><span>색상</span><select name="color" id="r-color">${colorOpts(f.id)}</select></label><label class="field"><span>사진 (선택)</span><input type="file" name="photo" accept="image/*"></label></div>
    <div class="cols"><label class="field"><span>노즐 °C</span><input type="number" name="nozzle" required min="150" max="350" value="${s.nozzle}"></label><label class="field"><span>베드 °C</span><input type="number" name="bed" required min="0" max="130" value="${s.bed}"></label><label class="field"><span>속도 mm/s</span><input type="number" name="speed" required min="5" max="600" value="${s.speed}"></label></div>
    <p class="small muted" style="margin:-6px 0 14px">성공 기록의 중간값이나 재료별 일반값을 채워 두었습니다. 실제로 쓴 값으로 바꿔 주세요.</p>
    <fieldset class="field"><legend>결과</legend><div class="radios"><label><input type="radio" name="ok" value="1" checked>성공</label><label><input type="radio" name="ok" value="0">실패</label></div></fieldset>
    <label class="field" id="r-issue" hidden><span>어떤 문제였나요?</span><select name="issue">${opt(ISSUES.map(i => [i, i]))}</select></label>
    <label class="field"><span>설명 (선택)</span><textarea name="text" rows="3" maxlength="500" placeholder="바꾼 설정이나 배운 점을 적어 주세요."></textarea></label>${NOTE}${Share.on ? '<p class="small muted" style="margin:-6px 0 14px">사진은 다른 사람에게 보내지 않고 이 브라우저에만 저장합니다.</p>' : ''}${foot('기록 올리기')}</form>`);
}
function threadForm(rid) {
  const mine = db.posts;
  open(`<form data-form="thread"><h2 id="dlg-title">글쓰기</h2><div class="cols two"><label class="field"><span>분류</span><select name="cat">${opt(['질문', '정보', '잡담'].map(c => [c, c]))}</select></label><label class="field"><span>기종 (선택)</span><select name="printer">${opt([['', '상관없음'], ...PRINTERS.map(p => [p.id, p.short])], db.me.printer)}</select></label></div><label class="field"><span>제목</span><input type="text" name="title" required maxlength="80"></label><label class="field"><span>내용</span><textarea name="text" rows="5" required maxlength="2000"></textarea></label><label class="field"><span>내 출력 기록 첨부 (선택)</span><select name="record">${opt([['', '첨부 안 함'], ...mine.map(p => [p.id, p.title + (p.ok ? ' (성공)' : ' (실패)')])], rid || '')}</select></label>${NOTE}${foot('글 올리기')}</form>`);
}
function itemForm() {
  open(`<form data-form="item"><h2 id="dlg-title">판매 글 올리기</h2><label class="field"><span>종류</span><select name="kind" id="i-kind">${opt(['프린터', '필라멘트', '부품'].map(c => [c, c]))}</select></label><label class="field"><span>제목</span><input type="text" name="title" required maxlength="60"></label><label class="field"><span>가격 (원)</span><input type="number" name="price" required min="0" max="100000000" step="1"></label>
    <div id="i-printer"><div class="cols two"><label class="field"><span>기종</span><select name="printer">${opt(PRINTERS.map(p => [p.id, p.short]), db.me.printer)}</select></label><label class="field"><span>사용 시간</span><input type="number" name="hours" min="0" max="100000" value="0"></label></div><label class="field"><span>교체한 부품 (선택)</span><input type="text" name="parts" maxlength="80"></label></div>
    <label class="field"><span>설명</span><textarea name="text" rows="4" required maxlength="1000" placeholder="상태와 거래 방법을 적어 주세요. 전화번호나 주소는 적지 마세요."></textarea></label>${foot('판매 글 올리기')}</form>`);
}
// 사진은 줄여서 저장(저장 공간 보호)
function shrink(file) {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, 800 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', .75)); };
    img.onerror = () => { URL.revokeObjectURL(url); no(); }; img.src = url;
  });
}
async function copy(r) {
  const t = `노즐 ${r.nozzle}°C / 베드 ${r.bed}°C / 속도 ${r.speed}mm/s`;
  try { await navigator.clipboard.writeText(t); toast('설정을 복사했습니다: ' + t); } catch (e) { toast('복사 권한이 없습니다. 직접 적어 두세요: ' + t); }
}

/* ---------- 함께 쓰는 글 ---------- */
const NOTE = Share.on ? '<p class="small muted" style="margin:-6px 0 14px">올리면 누구나 볼 수 있습니다. 연락처나 주소는 적지 마세요.</p>' : '';
// 저장한 것을 다른 이용자에게도 보낸다. 실패하면 다음에 다시 보낸다
const share = (send, done) => Share.on ? send().then(() => toast(done), () => toast('인터넷 연결이 불안정해 이 브라우저에만 저장했습니다. 연결되면 다시 보냅니다.')) : toast(done);
async function unshare(kind, id) {
  if (!db.sent[id]) return true;
  try { await Share.remove(kind, id); Share.data[kind] = Share.data[kind].filter(x => x.id !== id); return true; } catch (e) { toast('지우지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.'); return false; }
}
async function refresh() {
  if (!Share.on || document.hidden) return;
  try { if (!await Share.pull()) return; } catch (e) { return; }
  const el = document.activeElement; // 쓰는 중이면 다음 이동 때 반영한다
  if (!dlg.open && !(el && /INPUT|TEXTAREA|SELECT/.test(el.tagName)) && /^(community|feed|filaments|post|u)?$/.test(route()[0])) render();
}

/* ---------- 동작 ---------- */

const ACTS = {
  'guide-done': id => { db.guide = toggle(db.guide, id); save(); render(); if (GUIDE.every(g => db.guide.includes(g[0]))) toast('7단계를 모두 마쳤습니다.'); },
  'guide-go': id => { const el = $('#step-' + id); el.scrollIntoView({ block: 'start' }); el.focus({ preventScroll: true }); },
  'guide-pla': () => { db.material = 'PLA'; db.qty = 1; save(); go('#/filaments'); },
  'open-record': id => recordForm(id), 'open-thread': () => threadForm(), 'open-item': itemForm, close: () => dlg.close(),
  stl: saveStl, 'make-reset': () => go('#/make/' + mk.kind), 'make-record': () => recordForm(null, { kind: mk.kind, code: Maker.code(mk.kind, mk.v), title: `${Maker.KINDS[mk.kind].name} ${mk.model.size.map(num).join('×')}mm` }),
  ask: id => threadForm(id), 'kr-only': () => { ui.kr = true; go('#/filaments'); },
  flag: id => { ui[id] = !ui[id]; render(); }, src: id => { if (id === 'loss') db.material = 'PLA'; db.src = id === 'demo' ? id : 'real'; save(); render(); if (id === 'loss') $('.loss').scrollIntoView({ block: 'center' }); }, pla: () => { db.material = 'PLA'; save(); render(); }, 'clear-filter': () => { ui.kr = ui.noAbroad = ui.noRefill = false; render(); },
  color: (id, v) => { ui.color[id] = v; render(); }, feed: id => go('#/feed' + (id === 'all' ? '' : '/' + id)), cat: id => { ui.cat = id; go('#/community'); }, best: (_, v) => { ui.best = !!v; go('#/community'); }, 'clear-feed': () => { ui.fq = ''; ui.fscope = 'all'; go(feedBase()); }, 'clear-thread': () => { Object.assign(ui, { q: '', model: '', cat: '전체', scope: 'both' }); go('#/community'); }, kind: id => { ui.kind = id; go(id === '찜' ? '#/market/saved' : '#/market'); }, fold: () => { const root = document.documentElement; clearTimeout(foldTimer); root.classList.add('folding'); foldTimer = setTimeout(() => root.classList.remove('folding'), 350); folded = !folded; fold(folded); fitSelects(); try { localStorage.setItem('hanroll-fold', folded ? '1' : '0'); } catch (e) { /* 이번에만 적용 */ } },
  comments: id => { ui.shown[id] = !ui.shown[id]; render(); },
  like: id => { db.likes = toggle(db.likes, id); save(); render(); Share.like(id, db.likes.includes(id)); },
  follow: id => { db.follows = toggle(db.follows, id); save(); render(); toast(user(id).name + (db.follows.includes(id) ? ' 님을 팔로우했습니다.' : ' 님 팔로우를 취소했습니다.')); },
  'save-item': id => { db.saved = toggle(db.saved, id); save(); render(); },
  copy: id => copy(posts().find(p => p.id === id)),
  'copy-set': (_, v) => { const [nozzle, bed, speed] = v.split('/'); copy({ nozzle, bed, speed }); },
  solve: id => { db.solved[id] = !isSolved(threads().find(t => t.id === id)); save(); render(); },
  'del-post': async id => { if (confirm('이 출력 기록을 지울까요? 성공률 계산에서도 빠집니다.') && await unshare('posts', id)) { db.posts = db.posts.filter(p => p.id !== id); save(); go('#/feed'); toast('기록을 지웠습니다.'); } },
  'del-thread': async id => { if (confirm('이 글을 지울까요?') && await unshare('threads', id)) { db.threads = db.threads.filter(t => t.id !== id); save(); location.hash = '#/community'; toast('글을 지웠습니다.'); } },
  'del-item': id => { if (confirm('이 판매 글을 지울까요?')) { db.items = db.items.filter(i => i.id !== id); save(); render(); toast('판매 글을 지웠습니다.'); } },
  reset: () => { if (confirm('직접 쓴 기록, 글, 설정이 모두 지워집니다. 계속할까요?')) { db = blank(); save(); render(); toast('처음 상태로 돌아갔습니다.'); } }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && ACTS[b.dataset.act]) ACTS[b.dataset.act](b.dataset.id, b.dataset.v); });

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.dial) return dial(t, true);
  if (t.id === 'q-printer' || t.id === 'g-printer') db.me.printer = t.value;
  else if (t.id === 'q-material') db.material = t.value;
  else if (t.id === 'q-qty') db.qty = Number(t.value);
  else if (t.dataset.ship) { const v = t.value.trim(); if (v === '' || !(+v >= 0)) delete db.ship[t.dataset.ship]; else db.ship[t.dataset.ship] = Math.min(+v, 1e5); }
  else if (t.id === 't-model') { ui.model = t.value; return go('#/community'); }
  else if (t.id === 'q-sort') ui.sort = t.value;
  else if (t.id === 'loss-a') ui.lossA = t.value;
  else if (t.id === 'loss-b') ui.lossB = t.value;
  else if (t.id === 'f-sort') { ui.feedSort = t.value; return go(feedBase()); }
  else if (t.dataset.status) db.items.find(i => i.id === t.dataset.status).status = t.value;
  else if (t.id === 'r-fil' || t.id === 'r-printer') {
    if (t.id === 'r-fil') $('#r-color').innerHTML = colorOpts(t.value);
    const s = suggest($('#r-fil').value, $('#r-printer').value);
    ['nozzle', 'bed', 'speed'].forEach(k => { const el = dlg.querySelector(`[name=${k}]`); if (!el.dataset.touched) el.value = s[k]; });
    return;
  }
  else if (t.name === 'ok') { $('#r-issue').hidden = t.value === '1'; return; }
  else if (t.id === 'i-kind') { $('#i-printer').hidden = t.value !== '프린터'; return; }
  else return;
  save(); render();
});
// 검색은 목록만 다시 그림(한글 입력이 끊기지 않도록)
document.addEventListener('input', e => {
  if (e.target.dataset.dial) return dial(e.target, false);
  if (e.target.type === 'number') e.target.dataset.touched = '1'; // 직접 고친 값은 덮어쓰지 않음
  if (e.target.id === 's-item') { ui.mq = e.target.value; $('#list').innerHTML = itemList(); }
});

const FORMS = {
  seek: d => { ui.q = d.get('q'); ui.scope = SCOPES[d.get('scope')] ? d.get('scope') : 'both'; go('#/community'); },
  'seek-feed': d => { ui.fq = d.get('q'); ui.fscope = FEED_SCOPES[d.get('scope')] ? d.get('scope') : 'all'; go(feedBase()); },
  page: (d, f) => go(f.dataset.base + '/page/' + (parseInt(d.get('n'), 10) || 1)),
  comment: (d, form) => { const id = form.dataset.id, text = d.get('text').trim(); if (!text) return; const c = { id: uid(), user: 'me', at: Date.now(), text, ...(Share.on ? { share: true } : {}) }; (db.comments[id] = db.comments[id] || []).push(c); if (save()) { render(); share(() => Share.sendComment(id, c), '댓글을 올렸습니다.'); } },
  settings: d => {
    const name = d.get('name').trim(); if (!name) return toast('별명을 입력하세요.');
    db.me = { name, printer: d.get('printer'), region: d.get('region').trim(), bio: d.get('bio').trim(), materials: d.getAll('materials') };
    if (db.me.materials.length && !db.me.materials.includes(db.material)) db.material = db.me.materials[0];
    if (save()) { render(); toast('설정을 저장했습니다.'); }
  },
  record: async (d, form) => {
    const ok = d.get('ok') === '1', file = d.get('photo'), p = { id: uid(), user: 'me', at: Date.now(), likes: 0, ok, issue: ok ? null : d.get('issue'), title: d.get('title').trim(), text: d.get('text').trim(), printer: d.get('printer'), filament: d.get('filament'), color: d.get('color'), nozzle: +d.get('nozzle'), bed: +d.get('bed'), speed: +d.get('speed') };
    if (!p.title) return toast('제목을 입력하세요.');
    if (form.dataset.make) { const [kind, code] = form.dataset.make.split('/'); p.make = { kind, code }; }
    if (file && file.size) { try { p.photo = await shrink(file); } catch (e) { return toast('이 사진은 열 수 없습니다. JPG나 PNG 파일을 골라 주세요.'); } }
    db.posts.unshift(p); if (!save()) { db.posts.shift(); return; }
    if (Share.on) p.share = true; dlg.close(); Object.assign(ui, { feed: 'all', feedSort: 'new', fq: '', fscope: 'all' }); go('#/feed'); const s = stats(p.filament, p.printer), f = fil(p.filament);
    save(); share(() => Share.send('posts', p), `기록을 올렸습니다. ${f.brand} ${f.name}: ${printer(p.printer).short}에서 ${s.n}번 중 ${s.good}번 성공`);
  },
  thread: d => {
    const t = { id: uid(), user: 'me', at: Date.now(), cat: d.get('cat'), title: d.get('title').trim(), text: d.get('text').trim(), printer: d.get('printer'), record: d.get('record') || null, ...(Share.on ? { share: true } : {}) };
    if (!t.title || !t.text) return toast('제목과 내용을 입력하세요.');
    db.threads.unshift(t); if (!save()) { db.threads.shift(); return; } dlg.close(); go('#/community/' + t.id); share(() => Share.send('threads', t), '글을 올렸습니다.');
  },
  item: d => {
    const i = { id: uid(), user: 'me', at: Date.now(), status: '판매중', kind: d.get('kind'), title: d.get('title').trim(), price: +d.get('price'), text: d.get('text').trim(), printer: d.get('printer'), hours: +d.get('hours'), parts: d.get('parts').trim() };
    if (!i.title || !i.text) return toast('제목과 설명을 입력하세요.');
    db.items.unshift(i); if (!save()) { db.items.shift(); return; } dlg.close(); ui.kind = '전체'; ui.mq = ''; go('#/market'); toast('판매 글을 올렸습니다.');
  }
};
function go(h) { if (location.hash === h) { render(); window.scrollTo(0, 0); } else location.hash = h; }
document.addEventListener('submit', e => { const k = e.target.dataset.form; if (!k) return; e.preventDefault(); FORMS[k](new FormData(e.target), e.target); });

if (Share.on) $('#where').textContent = '커뮤니티 글, 댓글, 출력 기록은 다른 이용자에게도 보입니다.';
render();
refresh(); setInterval(refresh, 20000); document.addEventListener('visibilitychange', refresh);
