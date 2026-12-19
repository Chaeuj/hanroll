// 처음 시작하기: 3D 프린터를 처음 쓰는 사람을 위한 안내. 단계를 끝낼 때마다 출력물이 한 층씩 쌓인다.
// 사진과 실제 화면. tag가 'ai'면 AI 예시 이미지라고 표시한다.
const shot = (src, alt, tag, w = 4, h = 3) => `<span class="gpic" style="aspect-ratio:${w}/${h}"><img loading="lazy" src="img/${src}.jpg" alt="${alt}">${tag === 'ai' ? '<small>AI 예시 이미지</small>' : ''}</span>`;
const more = (t, body) => `<details class="peek"><summary>${t}</summary>${body}</details>`;
const SAFE = [
  ['환기하기', '쓰는 동안과 끝난 뒤에. 침실은 피하세요.', '<path d="M8 8h32v32H8zM24 8v32M8 24h32"/><path d="M46 18c6-5 8 4 14 0M46 30c6-5 8 4 14 0" class="hi"/>'],
  ['만지지 않기', '노즐은 200°C 안팎입니다. 식을 때까지 기다리세요.', '<path d="M22 8h24v14l-8 12h-8l-8-12zM12 54h44"/><path d="M34 40v6M20 40l-3 6M48 40l3 6" class="hi"/>'],
  ['지켜보기', '이상한 소리나 냄새가 나면 멈추고 전원을 끄세요.', '<path d="M6 32c10-16 46-16 56 0-10 16-46 16-56 0z"/><circle cx="34" cy="32" r="8" class="hi"/>'],
  ['단단한 곳에 두기', '흔들리지 않는 책상에. 불에 잘 타는 물건은 치우세요.', '<path d="M4 44h60M12 44v14M56 44v14"/><path d="M20 12h28v32H20zM20 22h28M34 22v8" class="hi"/>']
];
const GUIDE = [
  ['know', '어떻게 물건이 나오는지 알기', () => `<p class="say">플라스틱 실을 녹여 <b>한 층씩 쌓습니다.</b></p>
    <span class="gpic film"><video ${matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : 'autoplay'} muted loop playsinline controls preload="metadata" poster="img/g-pot.jpg" src="img/g-print.mp4" aria-label="노즐이 노란 화분의 테두리를 따라 움직이며 쌓는 영상"></video><small>AI 예시 영상</small></span>
    <ol class="pics three"><li>${shot('s-open', '화면에 놓인 고리 모양의 모형 파일')}<b>모형 파일</b><span>물건의 모양. 보통 STL 파일</span></li><li>${shot('s-slice', '얇은 층으로 나뉜 고리 모형')}<b>슬라이서</b><span>모형을 얇은 층으로 나누는 프로그램</span></li><li>${shot('g-off', '출력판에서 떼어 낸 노란 고리', 'ai')}<b>출력</b><span>첫 층부터 쌓아 완성</span></li></ol>`],
  ['printer', '쓸 프린터 정하기', () => `${shot('g-desk', '창가 책상 위에 놓인 3D 프린터와 노란 화분', 'ai', 16, 9)}
    <p class="say">사기 전에 <b>학교 메이커실이나 메이커 스페이스</b>에서 먼저 써 보세요.</p>
    <ul class="asks"><li><b>크기</b><span>만들 물건이 들어가나요?</span></li><li><b>수리</b><span>국내에서 고칠 수 있나요?</span></li><li><b>이용자</b><span>물어볼 사람이 많나요?</span></li></ul>
    <label class="field pick"><span>쓰고 있거나 살펴보는 기종</span><select id="g-printer">${opt(PRINTERS.map(p => [p.id, p.name]), db.me.printer)}</select></label>
    <p class="note">${esc(printer(db.me.printer).name)}: 최대 ${printer(db.me.printer).room.join(' × ')} mm, ${printer(db.me.printer).enclosed ? '바깥을 막은 밀폐형' : '앞이 트인 개방형'}. 한롤의 모든 화면에 적용됩니다.</p>`],
  ['pla', '첫 재료로 PLA 한 롤 사기', () => `<p class="say">처음에는 <b>PLA 1kg 한 롤</b>이면 충분합니다. 두께가 프린터에 맞는지(보통 1.75mm) 확인하세요.</p>
    <ul class="pics four"><li class="on">${shot('g-pla', 'PLA로 뽑은 노란 공룡 모형', 'ai', 1, 1)}<b>PLA</b><span>장식품. 뜨거운 차 안에서는 휩니다</span></li><li>${shot('g-petg', 'PETG로 뽑은 파란 벽걸이', 'ai', 1, 1)}<b>PETG</b><span>튼튼한 생활용품. 익숙해진 뒤에</span></li><li>${shot('g-tpu', '손으로 휘어 본 검은 TPU 휴대폰 케이스', 'ai', 1, 1)}<b>TPU</b><span>고무처럼 휘는 물건. 천천히 뽑기</span></li><li>${shot('g-abs', 'ABS로 뽑은 흰 기어와 부품', 'ai', 1, 1)}<b>ABS</b><span>잘 휘고 냄새가 나서 나중에</span></li></ul>
    <button class="btn" data-act="guide-pla">내 기종에서 잘 나온 PLA 보기</button>`],
  ['safe', '놓을 자리와 안전 확인하기', () => `<ul class="safe">${SAFE.map(([t, s, d]) => `<li><svg viewBox="0 0 68 62" aria-hidden="true">${d}</svg><b>${t}</b><span>${s}</span></li>`).join('')}</ul>
    ${more('왜 환기해야 하나요?', '<p>플라스틱을 녹일 때 눈에 보이지 않는 작은 입자와 기체가 나옵니다. PLA도 마찬가지입니다.</p>')}`],
  ['file', '작은 물건 하나 고르기', () => `<p class="say"><b>한 시간 안에 끝나는 작은 물건</b>부터 시작하세요. 낮고 넓적한 모양이 좋습니다.</p>
    <a class="gpic edge" href="#/make/ring" style="aspect-ratio:3/2"><img loading="lazy" src="img/a-make.jpg" alt="치수를 바꿔 스풀 어댑터를 만드는 한롤의 만들기 화면"></a>
    <a class="btn" href="#/make/ring">만들기에서 파일 받기</a>`],
  ['print', '첫 출력 하기', () => `<ol class="pics two num"><li>${shot('s-open', '슬라이서에서 연 고리 모형')}<b>파일 열기</b><span>제조사가 안내하는 슬라이서에서 STL 파일을 엽니다</span></li><li>${shot('s-pick', '슬라이서에서 프린터와 PLA를 고르는 칸')}<b>프린터와 PLA 고르기</b><span>온도와 속도는 들어 있는 값 그대로</span></li><li>${shot('s-time', '슬라이서가 계산한 재료 15.38g과 시간 27분 18초')}<b>슬라이스 누르기</b><span>걸리는 시간과 재료를 확인합니다</span></li><li>${shot('g-pot', '노란 화분을 쌓고 있는 프린터', 'ai')}<b>보정하고 출력 시작</b><span>자동 보정이나 수평 맞추기를 먼저 합니다</span></li><li>${shot('g-layer', '출력판에 고르게 붙은 첫 층', 'ai')}<b>첫 층 지켜보기</b><span>이렇게 선이 붙고 이어지면 성공. 들뜨면 멈추세요</span></li><li>${shot('g-off', '출력판을 휘어 고리를 떼어 내는 손', 'ai')}<b>식힌 뒤 떼기</b><span>출력판이 식을 때까지 기다립니다</span></li></ol>
    ${more('PLA는 몇 도로 뽑나요?', '<p>보통 노즐 190~240°C, 출력판 35~65°C입니다. 들어 있는 값이 필라멘트 상자에 적힌 온도와 크게 다르면 상자를 따르세요.</p>')}`],
  ['fix', '결과를 남기고, 막히면 물어보기', () => `<p class="say">사진과 비슷한 문제를 찾아 <b>한 번에 하나만</b> 바꿔 보세요.</p>
    <ul class="pics three"><li>${shot('g-warp', '모서리가 출력판에서 들뜬 출력물', 'ai')}<b>바닥에서 떨어져요</b><span>출력판이 식었을 때 손기름을 닦고, 첫 층 높이를 다시 맞춥니다</span></li><li>${shot('g-string', '두 기둥 사이에 가는 실이 생긴 출력물', 'ai')}<b>거미줄이 생겨요</b><span>필라멘트를 말리고, 남은 롤은 밀봉합니다</span></li><li>${shot('g-clog', '위쪽 층이 끊기고 빈 출력물', 'ai')}<b>나오다가 막혀요</b><span>PLA는 열에 약합니다. 밀폐형이면 문을 열고 뽑습니다</span></li></ul>
    <div class="acts"><button class="btn" data-act="open-record">출력 기록 올리기</button><button class="btn quiet" data-act="open-thread">커뮤니티에 질문하기</button></div>`]
];
const WORDS = [['필라멘트', '실처럼 감긴 플라스틱 재료'], ['스풀', '필라멘트를 감는 통. 한 통을 ‘한 롤’이라고 부릅니다'], ['노즐', '녹은 플라스틱이 나오는 뾰족한 끝'], ['베드', '물건이 쌓이는 바닥판. 출력판이라고도 합니다'], ['레이어', '한 번에 쌓는 얇은 층'], ['서포트', '공중에 뜬 부분을 받치려고 함께 뽑는 지지대. 다 뽑은 뒤 떼어 냅니다'], ['인필', '물건 속을 채우는 정도. 낮을수록 가볍고 빨리 나옵니다'], ['브림', '바닥에 잘 붙도록 물건 둘레에 얇게 덧대는 테두리']];
const GUIDE_SOURCES = [['고용노동부, 2024년 3D프린터 안전이용 가이드라인', 'https://www.moel.go.kr/local/goyang/info/dataroom/view.do?bbs_seq=20241000595'], ['Bambu Lab, PLA 사용 안내', 'https://wiki.bambulab.com/en/filament/pla'], ['Bambu Lab, 재료별 온도표', 'https://wiki.bambulab.com/en/general/filament-guide-material-table'], ['Bambu Lab, 노즐 막힘 예방', 'https://wiki.bambulab.com/en/knowledge-sharing/how_to_avoid_nozzle_clogs'], ['Prusa, 첫 층 문제', 'https://help.prusa3d.com/article/first-layer-issues_1804'], ['미국 NIOSH, 3D 프린팅 노출 줄이기', 'https://archive.cdc.gov/www_cdc_gov/niosh/newsroom/feature/2022print3D.html']];
// 끝낸 단계 수만큼 쌓이는 화분. 노즐은 다음에 쌓을 층 위에 있다.
function guideTower(n) {
  const w = [84, 92, 100, 108, 116, 124, 136], y = i => 206 - i * 20, top = y(Math.min(n, 6)) - (n > 6 ? 22 : 2);
  return `<svg viewBox="0 0 200 250" role="img" aria-label="${GUIDE.length}층 가운데 ${n}층을 쌓은 화분"><rect x="14" y="228" width="172" height="9" rx="4.500" fill="#56627a"/>${w.map((v, i) => `<rect x="${100 - v / 2}" y="${y(i)}" width="${v}" height="18" rx="9" ${i < n ? 'fill="#ffc72c"' : 'fill="none" stroke="#56627a" stroke-width="1.500" stroke-dasharray="5 5"'}/>`).join('')}<g transform="translate(100 ${top})"><path d="M-17-40h34v16L6-8H-6l-11-16z" fill="#fff"/><path d="M-17-30h34" stroke="#1d2433" stroke-width="3"/></g></svg>`;
}
function viewStart() {
  const did = GUIDE.filter(g => db.guide.includes(g[0])).length, next = GUIDE.findIndex(g => !db.guide.includes(g[0]));
  return `<div class="wrap start"><div class="head"><h1>처음 시작하기</h1><p>3D 프린터를 한 번도 써 보지 않았다면 이 순서대로 따라오세요.</p></div>
    <div class="start-in"><aside class="stage tower" aria-label="진행 상황">${guideTower(did)}<div><p class="done-n" role="status">${next < 0 ? '다 쌓았습니다' : `${GUIDE.length}단계 중 ${did}단계 완료`}</p><p>${next < 0 ? '이제 처음이 아닙니다. 첫 출력물을 자랑해 보세요.' : '점점 한 단계씩 쌓아 나아가 봐요!'}</p>${next < 0 ? '<a class="btn sun" href="#/feed">피드 구경하기</a>' : `<button class="btn sun" data-act="guide-go" data-id="${GUIDE[next][0]}">${did ? '이어서 하기' : '1단계 시작'}</button>`}</div></aside>
    <ol class="steps">${GUIDE.map(([id, t, body], i) => { const on = db.guide.includes(id); return `<li id="step-${id}" class="sheet${on ? ' on' : ''}" tabindex="-1"><h2><i aria-hidden="true">${i + 1}</i>${t}</h2><div class="step">${body()}</div><button class="check" data-act="guide-done" data-id="${id}" aria-pressed="${on}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.500" y="2.500" width="19" height="19" rx="5"/>${on ? '<path d="M7 12.500l3.500 3.500L17 8.500"/>' : ''}</svg>${on ? '마쳤습니다' : '이 단계 마침'}</button></li>`; }).join('')}</ol></div>
    <section class="sheet words"><h2>자주 나오는 말</h2><dl>${WORDS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
    <p class="small muted from">참고한 자료: ${GUIDE_SOURCES.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(', ')}. 프린터마다 다를 수 있으니 제조사 설명서를 먼저 따르세요.</p></div>`;
}
