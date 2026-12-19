// 처음 시작하기: 3D 프린터를 처음 쓰는 사람을 위한 안내. 단계를 끝낼 때마다 출력물이 한 층씩 쌓인다.
const GUIDE = [
  ['know', '어떻게 물건이 나오는지 알기', () => `<p>3D 프린터는 실처럼 감긴 플라스틱을 녹여 <b>한 층씩 쌓아</b> 물건을 만듭니다. 이 안내는 집과 학교에서 가장 많이 쓰는, 실 모양 재료를 녹이는 방식을 다룹니다.</p>
    <ol class="flow"><li><b>모형 파일</b><span>물건의 모양을 담은 파일입니다. 보통 STL 파일을 씁니다.</span></li><li><b>슬라이서</b><span>모형을 얇은 층으로 나눠 프린터가 알아듣는 파일로 바꾸는 프로그램입니다.</span></li><li><b>출력</b><span>프린터가 첫 층부터 차례로 쌓습니다.</span></li></ol>`],
  ['printer', '쓸 프린터 정하기', () => `<p>학교 메이커실이나 가까운 메이커 스페이스에 프린터가 있다면, 사기 전에 먼저 써 보는 편이 좋습니다. 살 때는 이 세 가지를 확인하세요.</p>
    <ul><li><b>크기:</b> 만들고 싶은 물건이 들어가는지 봅니다.</li><li><b>수리:</b> 부품과 수리를 국내에서 받을 수 있는지 봅니다.</li><li><b>이용자:</b> 같은 기종을 쓰는 사람이 많을수록 물어볼 곳도 많습니다.</li></ul>
    <label class="field pick"><span>쓰고 있거나 살펴보는 기종</span><select id="g-printer">${opt(PRINTERS.map(p => [p.id, p.name]), db.me.printer)}</select></label>
    <p class="note">${esc(printer(db.me.printer).name)}는 한 번에 최대 ${printer(db.me.printer).room.join(' × ')} mm까지 뽑고, ${printer(db.me.printer).enclosed ? '바깥을 막은 밀폐형' : '앞이 트인 개방형'}입니다. 고른 기종은 한롤의 모든 화면에 적용됩니다.</p>`],
  ['pla', '첫 재료로 PLA 한 롤 사기', () => `<p>처음에는 <b>PLA</b>를 고르세요. 다루기 쉽고, 대부분의 프린터에서 쓸 수 있습니다. 두께가 내 프린터에 맞는지(보통 1.75mm) 확인하고 1kg 한 롤부터 시작하면 충분합니다.</p>
    <dl class="mats"><div class="on"><dt>PLA</dt><dd>첫 출력, 장식품. 뜨거운 차 안에 두면 휠 수 있습니다.</dd></div><div><dt>PETG</dt><dd>PLA에 익숙해진 뒤. 튼튼한 생활용품에 씁니다.</dd></div><div><dt>TPU</dt><dd>고무처럼 휘는 재료. 천천히 뽑아야 합니다.</dd></div><div><dt>ABS</dt><dd>잘 휘고 냄새가 나서 처음에는 권하지 않습니다.</dd></div></dl>
    <button class="btn" data-act="guide-pla">내 기종에서 잘 나온 PLA 보기</button>`],
  ['safe', '놓을 자리와 안전 확인하기', () => `<ul class="safe"><li><b>환기하세요.</b> 플라스틱을 녹일 때 눈에 보이지 않는 작은 입자와 기체가 나옵니다. PLA도 마찬가지입니다. 침실은 피하고, 쓰는 동안과 끝난 뒤에 환기하세요.</li><li><b>노즐과 출력판을 만지지 마세요.</b> 노즐은 200°C 안팎까지 뜨거워집니다. 끝난 뒤에도 식을 때까지 기다리세요.</li><li><b>첫 출력은 곁에서 지켜보세요.</b> 이상한 소리나 냄새가 나면 바로 멈추고 전원을 끄세요.</li><li><b>흔들리지 않는 곳에 두세요.</b> 불에 잘 타는 물건은 가까이 두지 않습니다.</li></ul>`],
  ['file', '작은 물건 하나 고르기', () => `<p>첫 출력은 <b>한 시간 안에 끝나는 작은 물건</b>이 좋습니다. 실패해도 재료와 시간이 적게 들고, 원인도 빨리 찾습니다. 공중에 뜬 부분이 많은 모양은 나중에 해 보세요.</p>
    <p>한롤에서는 치수만 정하면 STL 파일을 받을 수 있습니다. 스풀 어댑터처럼 낮고 넓적한 모양부터 시작해 보세요.</p><a class="btn" href="#/make/ring">만들기에서 파일 받기</a>`],
  ['print', '첫 출력 하기', () => `<ol><li>프린터 제조사가 안내하는 슬라이서를 설치하고, 받은 STL 파일을 엽니다.</li><li>목록에서 <b>내 프린터</b>와 <b>PLA</b>를 고릅니다. 온도와 속도는 들어 있는 값을 그대로 씁니다. 필라멘트 상자에 적힌 온도와 크게 다르면 상자를 따르세요.</li><li><b>슬라이스</b>를 눌러 예상 시간과 재료 사용량을 확인합니다.</li><li>프린터의 자동 보정이나 수평 맞추기를 한 번 하고 출력을 시작합니다.</li><li><b>첫 층이 끝날 때까지 지켜봅니다.</b> 선이 바닥에 붙고 서로 이어지면 잘되고 있는 것입니다. 들뜨거나 뭉치면 멈추고 다시 시작하세요.</li><li>다 되면 출력판을 충분히 식힌 뒤 떼어 냅니다.</li></ol>
    <p class="note">PLA는 보통 노즐 190~240°C, 출력판 35~65°C에서 뽑습니다. 제품과 출력판에 따라 다릅니다.</p>`],
  ['fix', '결과를 남기고, 막히면 물어보기', () => `<p>첫 출력은 실패하는 일이 흔합니다. 아래부터 하나씩 확인해 보세요. 한 번에 하나만 바꿔야 원인을 알 수 있습니다.</p>
    <dl class="fixes"><div><dt>바닥에서 떨어져요</dt><dd>출력판의 손기름이 흔한 원인입니다. 식은 상태에서 제조사가 안내한 방법으로 닦고, 첫 층 높이를 다시 맞춥니다.</dd></div><div><dt>거미줄 같은 실이 생겨요</dt><dd>필라멘트가 습기를 먹었을 수 있습니다. 말려서 다시 뽑아 보고, 남은 롤은 밀봉해 둡니다.</dd></div><div><dt>나오다가 막혀요</dt><dd>PLA는 열에 약합니다. 밀폐형 프린터라면 문이나 뚜껑을 열고 뽑습니다.</dd></div></dl>
    <p>뽑은 결과를 설정과 함께 올리면 다음 사람이 덜 헤맵니다. 실패한 기록도 도움이 됩니다.</p><div class="acts"><button class="btn" data-act="open-record">출력 기록 올리기</button><button class="btn quiet" data-act="open-thread">커뮤니티에 질문하기</button></div>`]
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
