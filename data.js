// 예시 데이터. REAL_FILAMENTS를 뺀 브랜드, 판매처, 가격, 이용자, 출력 기록은 모두 가상입니다.
const MATERIALS = ['PLA', 'PETG', 'TPU', 'ABS'];

// room: 최대 출력 크기(mm)
const PRINTERS = [
  { id: 'a1mini', room: [180, 180, 180], name: 'Bambu Lab A1 mini', short: 'A1 mini', enclosed: false, pace: 1 },
  { id: 'a1', room: [256, 256, 256], name: 'Bambu Lab A1', short: 'A1', enclosed: false, pace: 1 },
  { id: 'p1s', room: [256, 256, 256], name: 'Bambu Lab P1S', short: 'P1S', enclosed: true, pace: 1.1 },
  { id: 'k1c', room: [220, 220, 250], name: 'Creality K1C', short: 'K1C', enclosed: true, pace: 1.1 },
  { id: 'ender3', room: [220, 220, 250], name: 'Creality Ender-3 V3 SE', short: 'Ender-3 V3 SE', enclosed: false, pace: 0.6 },
  { id: 'cubicon', room: [240, 190, 200], name: '큐비콘 싱글 플러스', short: '큐비콘 싱글 플러스', enclosed: true, pace: 0.4 }
];

const COLORS = {
  흰색: '#f4f4f0', 검정: '#2b2d33', 회색: '#9aa1a8', 빨강: '#d8342b', 주황: '#f07a1d', 노랑: '#f5bd16',
  초록: '#2f9e57', 하늘: '#4aa8dc', 파랑: '#2456c8', 보라: '#7a4bb8', 분홍: '#ee86a7', 투명: '#cfe3ea', 구리: '#b8683f'
};

// offers: price 롤당 가격, ship 배송비, freeOver 무료배송 기준(null이면 항상 부과), days 예상 도착일
// 실제 PLA 사진. SparkFun Electronics, CC BY 2.0 (출처는 소개 화면에 표시)
const PHOTOS = { '빨강': ['img/pla-red.jpg', '14604082664'], '흰색': ['img/pla-white.jpg', '14396014211'], '파랑': ['img/pla-blue.jpg', '14398272924'], '검정': ['img/pla-black.jpg', '14376248296'] };
const FILAMENTS = [
  { id: 'f1', brand: '한올', name: 'PLA 베이직', material: 'PLA', cover: '빨강', origin: '국산', colors: ['노랑', '흰색', '검정', '빨강', '파랑'], rate: .93, offers: [
    { seller: '한올 공식몰', price: 17900, ship: 3000, freeOver: 50000, days: 2 },
    { seller: '빠른장터', price: 19800, ship: 0, freeOver: null, days: 1 }] },
  { id: 'f2', brand: '두루필', name: 'PLA 플러스', material: 'PLA', cover: '파랑', origin: '국산', colors: ['파랑', '흰색', '회색', '초록'], rate: .9, offers: [
    { seller: '두루필 공식몰', price: 18700, ship: 3000, freeOver: 30000, days: 2 }] },
  { id: 'f3', brand: '결소재', name: '매트 PLA', material: 'PLA', cover: '흰색', origin: '국산', colors: ['분홍', '흰색', '회색', '초록'], rate: .86, offers: [
    { seller: '결소재 공식몰', price: 22500, ship: 3000, freeOver: 50000, days: 2 }] },
  { id: 'f4', brand: '퀼', name: 'PLA 스탠다드', material: 'PLA', cover: '검정', origin: '중국산', colors: ['초록', '흰색', '검정', '주황', '하늘'], rate: .95, offers: [
    { seller: '퀼 국내몰', price: 18000, ship: 3000, freeOver: 50000, days: 3 },
    { seller: '퀼 해외 직구', price: 9900, ship: 5000, freeOver: 60000, days: 9, abroad: true, refill: true }] },
  { id: 'f5', brand: '루미', name: 'PLA 에코', material: 'PLA', cover: '주황', origin: '중국산', colors: ['주황', '흰색', '검정', '보라'], rate: .68, offers: [
    { seller: '루미 해외 직구', price: 6200, ship: 8000, freeOver: null, days: 12, abroad: true, refill: true },
    { seller: '빠른장터', price: 13500, ship: 0, freeOver: null, days: 1 }] },
  { id: 'f6', brand: '노도', name: '실크 PLA', material: 'PLA', cover: '구리', origin: '중국산', colors: ['구리', '보라', '하늘'], rate: .78, offers: [
    { seller: '메이커상회', price: 24800, ship: 3000, freeOver: 50000, days: 3 }] },
  { id: 'f7', brand: '한올', name: 'PETG 터프', material: 'PETG', origin: '국산', colors: ['투명', '검정', '흰색'], rate: .85, offers: [
    { seller: '한올 공식몰', price: 19900, ship: 3000, freeOver: 50000, days: 2 }] },
  { id: 'f8', brand: '퀼', name: 'PETG 고속', material: 'PETG', origin: '중국산', colors: ['하늘', '검정', '주황'], rate: .91, offers: [
    { seller: '퀼 국내몰', price: 21000, ship: 3000, freeOver: 50000, days: 3 },
    { seller: '퀼 해외 직구', price: 12500, ship: 5000, freeOver: 60000, days: 9, abroad: true, refill: true }] },
  { id: 'f9', brand: '루미', name: 'PETG 에코', material: 'PETG', origin: '중국산', colors: ['회색', '검정', '투명'], rate: .6, offers: [
    { seller: '루미 해외 직구', price: 7400, ship: 8000, freeOver: null, days: 12, abroad: true, refill: true },
    { seller: '빠른장터', price: 14800, ship: 0, freeOver: null, days: 1 }] },
  { id: 'f10', brand: '두루필', name: 'TPU 95A', material: 'TPU', origin: '국산', colors: ['빨강', '검정', '투명'], rate: .8, offers: [
    { seller: '두루필 공식몰', price: 29000, ship: 3000, freeOver: 30000, days: 2 }] },
  { id: 'f11', brand: '노도', name: 'TPU 95A', material: 'TPU', origin: '중국산', colors: ['검정', '흰색', '하늘'], rate: .7, offers: [
    { seller: '메이커상회', price: 23500, ship: 3000, freeOver: 50000, days: 3 }] },
  { id: 'f12', brand: '결소재', name: 'ABS', material: 'ABS', origin: '국산', colors: ['회색', '검정', '흰색', '빨강'], rate: .88, offers: [
    { seller: '결소재 공식몰', price: 16500, ship: 3000, freeOver: 50000, days: 2 }] },
  { id: 'f13', brand: '퀼', name: 'ABS 스탠다드', material: 'ABS', origin: '중국산', colors: ['검정', '흰색', '파랑'], rate: .86, offers: [
    { seller: '퀼 국내몰', price: 19000, ship: 3000, freeOver: 50000, days: 3 }] }
];

const BASE_SETTINGS = {
  PLA: { nozzle: 215, bed: 60, speed: 180 }, PETG: { nozzle: 245, bed: 75, speed: 130 },
  TPU: { nozzle: 228, bed: 45, speed: 40 }, ABS: { nozzle: 255, bed: 95, speed: 160 }
};

const ISSUES = ['바닥 들뜸', '거미줄', '노즐 막힘', '층 벌어짐', '모서리 휘어짐', '층 밀림', '표면 거침', '기타'];

const USERS = [
  { id: 'u1', name: '레이어장인', printer: 'p1s', region: '서울 마포구', bio: '생활용품 위주로 뽑습니다.' },
  { id: 'u2', name: '베란다공방', printer: 'a1', region: '경기 수원시', bio: '베란다에서 출력합니다. 겨울이 무섭습니다.' },
  { id: 'u3', name: '첫출력중', printer: 'a1mini', region: '부산 해운대구', bio: '입문 두 달 차.' },
  { id: 'u4', name: '기어박스', printer: 'k1c', region: '대전 유성구', bio: '기능성 부품과 로봇을 만듭니다.' },
  { id: 'u5', name: '도색은내일', printer: 'p1s', region: '인천 연수구', bio: '피규어를 뽑고 도색은 미룹니다.' },
  { id: 'u6', name: '엔더수리공', printer: 'ender3', region: '대구 수성구', bio: '고장 나면 고쳐서 씁니다.' }
];

// day: 며칠 전인지. shape: 출력물 그림 종류
const SEED_POSTS = [
  { id: 's1', user: 'u1', printer: 'p1s', filament: 'f1', color: '노랑', shape: 'boat', nozzle: 220, bed: 60, speed: 200, ok: true, title: '새 롤 테스트용 배 출력', text: '기본 설정에서 노즐만 5도 올렸습니다. 굴뚝 쪽 거미줄이 사라졌어요.', likes: 24, day: 0.2 },
  { id: 's2', user: 'u2', printer: 'a1', filament: 'f5', color: '주황', shape: 'vase', nozzle: 205, bed: 55, speed: 180, ok: false, issue: '바닥 들뜸', title: '베란다에서 밤새 돌린 화병', text: '새벽에 온도가 떨어지면서 한쪽이 들렸습니다. 베드를 65도로 올려서 다시 해 보려고 합니다.', likes: 9, day: 0.6 },
  { id: 's3', user: 'u4', printer: 'k1c', filament: 'f12', color: '회색', shape: 'gear', nozzle: 260, bed: 100, speed: 180, ok: true, title: '로봇 관절용 감속 기어', text: '문을 닫고 10분 예열한 뒤 출력했습니다. 치수 오차는 0.1mm 안쪽입니다.', likes: 41, day: 1.1 },
  { id: 's4', user: 'u5', printer: 'p1s', filament: 'f3', color: '분홍', shape: 'cat', nozzle: 220, bed: 60, speed: 120, ok: true, title: '매트 재질 고양이', text: '매트라 층 자국이 거의 안 보입니다. 속도를 낮춘 게 도움이 됐어요.', likes: 57, day: 1.8 },
  { id: 's5', user: 'u3', printer: 'a1mini', filament: 'f4', color: '초록', shape: 'stand', nozzle: 220, bed: 60, speed: 180, ok: true, title: '첫 실사용 출력, 휴대폰 거치대', text: '입문하고 처음으로 쓸 만한 걸 뽑았습니다.', likes: 33, day: 2.5 },
  { id: 's6', user: 'u6', printer: 'ender3', filament: 'f2', color: '파랑', shape: 'rocket', nozzle: 210, bed: 60, speed: 110, ok: true, title: '조카 선물 로켓', text: '엔더는 110 정도가 가장 깔끔하게 나옵니다.', likes: 18, day: 3.2 },
  { id: 's7', user: 'u1', printer: 'p1s', filament: 'f9', color: '회색', shape: 'stand', nozzle: 235, bed: 70, speed: 150, ok: false, issue: '거미줄', title: '직구 PETG 첫 시도 실패', text: '건조 없이 바로 썼더니 거미줄이 심합니다. 65도에서 6시간 말리고 다시 올릴게요.', likes: 12, day: 4.1 },
  { id: 's8', user: 'u5', printer: 'p1s', filament: 'f6', color: '구리', shape: 'vase', nozzle: 230, bed: 60, speed: 80, ok: true, title: '실크 구리색 화병', text: '실크는 노즐을 높이고 천천히 뽑아야 광이 삽니다.', likes: 46, day: 5.4 },
  { id: 's9', user: 'u2', printer: 'a1', filament: 'f8', color: '하늘', shape: 'gear', nozzle: 250, bed: 75, speed: 140, ok: true, title: '자전거 물통 고정 부품', text: '야외에서 쓸 거라 PETG로 뽑았습니다.', likes: 15, day: 6.3 },
  { id: 's10', user: 'u4', printer: 'k1c', filament: 'f10', color: '빨강', shape: 'cat', nozzle: 230, bed: 45, speed: 35, ok: true, title: '말랑한 고양이 키링', text: 'TPU는 속도가 전부입니다. 35에서 안정됐어요.', likes: 29, day: 8 },
  { id: 's11', user: 'u5', printer: 'p1s', filament: 'f4', color: '주황', shape: 'octopus', nozzle: 220, bed: 60, speed: 200, ok: true, title: '책상 위 문어', text: '서포트 없이 한 번에 나왔습니다. 다리 끝만 살짝 다듬었어요.', likes: 88, day: 2.1 },
  { id: 's12', user: 'u2', printer: 'a1', filament: 'f3', color: '초록', shape: 'planter', nozzle: 220, bed: 60, speed: 170, ok: true, title: '물 안 줘도 되는 선인장', text: '화분과 선인장을 한 번에 출력했습니다.', likes: 64, day: 3.6 },
  { id: 's13', user: 'u1', printer: 'p1s', filament: 'f7', color: '투명', shape: 'lamp', nozzle: 250, bed: 75, speed: 60, ok: true, title: '비틀린 무드등 갓', text: '투명 PETG는 천천히 뽑을수록 맑아집니다.', likes: 72, day: 4.8 },
  { id: 's14', user: 'u6', printer: 'ender3', filament: 'f2', color: '회색', shape: 'tower', nozzle: 215, bed: 60, speed: 100, ok: true, title: '보드게임용 성탑', text: '네 개를 나눠서 이틀 동안 뽑았습니다.', likes: 37, day: 5.9 },
  { id: 's15', user: 'u3', printer: 'a1mini', filament: 'f5', color: '보라', shape: 'octopus', nozzle: 210, bed: 60, speed: 180, ok: false, issue: '층 밀림', title: '머리가 밀린 문어', text: '중간에 프린터를 건드렸더니 위쪽이 통째로 밀렸습니다.', likes: 21, day: 6.8 },
  { id: 's16', user: 'u4', printer: 'k1c', filament: 'f8', color: '주황', shape: 'rocket', nozzle: 250, bed: 80, speed: 150, ok: true, title: '모형 로켓 시제품', text: 'PETG라 떨어뜨려도 날개가 안 부러집니다.', likes: 44, day: 7.4 }
];

const SEED_COMMENTS = {
  s1: [{ user: 'u3', text: '저도 5도 올려 볼게요. 감사합니다.' }],
  s2: [{ user: 'u1', text: '바람막이로 감싸면 들뜸이 훨씬 줄어듭니다.' }, { user: 'u6', text: '첫 층 속도도 낮춰 보세요.' }],
  s4: [{ user: 'u2', text: '층 자국이 정말 안 보이네요.' }],
  t1: [{ user: 'u1', text: '온도 타워를 먼저 뽑고, 그다음 유량을 맞추세요. 두 개만 해도 대부분 잡힙니다.' }],
  t2: [{ user: 'u5', text: '일체형 스풀에 옮겨 감는 거치대를 출력해서 쓰고 있습니다.' }],
  t3: [{ user: 'u4', text: '베란다라면 바람막이와 베드 65도 조합을 추천합니다.' }, { user: 'u2', text: '바람막이로 해결했습니다. 고맙습니다.' }]
};

const SEED_THREADS = [
  { id: 't1', user: 'u3', cat: '질문', title: '정품만 쓰다가 다른 PLA를 샀는데 뭐부터 맞춰야 하나요?', text: '지금까지 프린터 회사 필라멘트만 썼습니다. 다른 브랜드로 바꾸면 어떤 테스트를 먼저 해야 하나요?', day: 0.4, solved: false },
  { id: 't2', user: 'u6', cat: '정보', title: '리필 필라멘트 사기 전에 스풀 안쪽 지름을 확인하세요', text: '직구 리필은 가지고 있는 스풀에 안 들어가는 경우가 있습니다. 판매 페이지에서 안쪽 지름을 먼저 확인하세요.', day: 1.5 },
  { id: 't3', user: 'u2', cat: '질문', title: '베란다 출력에서 바닥 들뜸, 원인이 뭘까요?', text: '첨부한 설정으로 출력했는데 한쪽 모서리가 들립니다.', record: 's2', day: 0.5, solved: true },
  { id: 't4', user: 'u5', cat: '잡담', title: '도색하려고 뽑은 피규어가 열두 개째', text: '출력은 빠른데 도색이 안 따라갑니다. 다들 어떻게 하시나요?', day: 3 }
];

const SEED_ITEMS = [
  { id: 'm1', user: 'u5', kind: '프린터', printer: 'p1s', title: 'P1S 콤보, 기변으로 정리합니다', price: 480000, hours: 810, parts: '올해 7월 핫엔드 교체', text: '상자와 여분 노즐을 같이 드립니다. 직접 오셔서 출력해 보셔도 됩니다.', status: '판매중', day: 0.8 },
  { id: 'm2', user: 'u6', kind: '프린터', printer: 'ender3', title: 'Ender-3 V3 SE 입문용으로 좋습니다', price: 110000, hours: 1450, parts: '벨트, 노즐, 베드 시트 교체', text: '정비를 꾸준히 했습니다. 소음은 조금 있습니다.', status: '판매중', day: 2.2 },
  { id: 'm3', user: 'u2', kind: '필라멘트', title: '미개봉 PETG 3롤 묶음', price: 36000, text: '색을 잘못 샀습니다. 검정 2롤, 흰색 1롤입니다.', status: '예약중', day: 2.9 },
  { id: 'm4', user: 'u4', kind: '부품', title: 'K1C 경화강 노즐 0.6mm 새것', price: 15000, text: '한 번도 쓰지 않았습니다.', status: '판매중', day: 4 },
  { id: 'm5', user: 'u3', kind: '부품', title: '필라멘트 건조기 1구', price: 25000, text: '4구짜리를 사서 정리합니다. 작동 잘 됩니다.', status: '거래완료', day: 6 }
];

// 비교 화면용 간단 출력 기록(예시). 같은 값이 항상 나오도록 고정된 난수를 씁니다.
const SEED_RECORDS = (() => {
  let s = 20261219;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const weight = { p1s: 13, a1: 11, a1mini: 10, k1c: 7, ender3: 7, cubicon: 3 };
  const out = [];
  const fill = (f, p, w) => {
    const n = Math.round(w * (f.material === 'PLA' ? 1 : .6) * (.6 + rnd() * .8));
    let rate = f.rate;
    if (f.material === 'ABS' && !p.enclosed) rate -= .45;
    const b = BASE_SETTINGS[f.material];
    for (let i = 0; i < n; i++) {
      const ok = rnd() < rate;
      out.push({ filament: f.id, printer: p.id, ok,
        nozzle: b.nozzle + Math.round((rnd() * 3 - 1)) * 5,
        bed: b.bed + Math.round(rnd() * 2 - 1) * 5,
        speed: Math.round(b.speed * (f.material === 'TPU' ? 1 : p.pace) * (.9 + rnd() * .2) / 10) * 10,
        issue: ok ? null : (f.material === 'ABS' ? '모서리 휘어짐' : ISSUES[Math.floor(rnd() * 4)]) });
    }
  };
  FILAMENTS.forEach(f => PRINTERS.forEach(p => fill(f, p, weight[p.id])));
  // 국산 프린터도 모든 재료의 성공률을 볼 수 있게 기록을 더한다(제품과 상관없이 같은 양)
  FILAMENTS.forEach(f => fill(f, PRINTERS.find(p => p.id === 'cubicon'), 7));
  return out;
})();

// 실제 판매 가격. 2026-12-19에 판매처 상품 페이지에서 확인했다(1kg 기준).
// 3D프린터스토어 배송비와 기간은 배송 안내에서 확인했다. JPM은 안내 금액이 '100원 미만 3원'으로 적혀 있어 믿기 어려우므로 null로 둔다.
// 출력 기록은 지어내지 않고 비워 둔다.
const SHOP_GUIDE = 'https://3dprinterstore.co.kr/shopinfo/guide.html';
const PRICE_DATE = '2026년 12월 19일';
const REAL_FILAMENTS = (() => {
  const A = '3D프린터스토어', J = 'JPM', url = (n, c = 267) => `https://3dprinterstore.co.kr/product/detail.html?product_no=${n}&cate_no=${c}`;
  return [
    ['r1', '크리얼리티', 'Ender PLA', '중국 제조사', '빨강', A, 15000, url(471)],
    ['r2', '뱀부랩', 'PLA Basic', '중국 제조사', '검정', A, 18000, url(525)],
    ['r3', '프린트보드', '프리미엄 PLA', '원산지 미표기', '흰색', A, 18000, url(688)],
    ['r4', '태강쓰리디', 'PLA+', '국산', '파랑', A, 18000, url(632, 268)],
    ['r5', 'JPM', 'iNOVA PLA', '국산', '빨강', J, 18700, 'https://www.jpm3d.com/shop/item.php?it_id=1451033828'],
    ['r6', '썬루', 'PLA+', '중국 제조사', '검정', A, 19500, url(611, 268)],
    ['r7', '썬루', 'PLA', '중국 제조사', '흰색', A, 19800, url(610)],
    ['r8', '루고랩스', 'LPLA-n', '한국 제조사', '파랑', A, 27500, url(285)]
  ].map(([id, brand, name, origin, cover, seller, price, link]) => ({ id, brand, name, origin, cover, material: 'PLA', real: true, colors: Object.keys(PHOTOS), offers: [seller === A ? { seller, price, ship: 4000, freeOver: 120000, days: 7, when: '3~7일', link } : { seller, price, ship: null, link }] }));
})();
FILAMENTS.push(...REAL_FILAMENTS);

// AI(Higgsfield)로 만든 출력물 예시 그림. 실제 이용자 사진이 아니므로 화면에 표시를 붙인다. 파일은 img/print-번호.jpg
const SHOTS = Array.from({ length: 16 }, (_, i) => 's' + (i + 1));
