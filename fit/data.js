/* 앱에 들어 있는 기본 자료. 기록(db)에는 id 만 저장되므로 기존 id 와 순서는 바꾸지 말고 뒤에 덧붙인다. */
const PARTS = { leg: '하체', up: '상체', core: '코어', cardio: '유산소', flex: '스트레칭' };

/* u: r=회, s=초 / w: 무게 기록 가능 / sq: 스쿼트 미션에 포함 */
const EX = {
  chairsq: { name: '의자 스쿼트', part: 'leg', u: 'r', sq: 1, tip: '의자에 살짝 앉았다 일어나요. 무릎은 발끝 방향.' },
  squat: { name: '스쿼트', part: 'leg', u: 'r', w: 1, sq: 1, tip: '엉덩이를 뒤로 빼며 앉고, 발바닥 전체로 밀어 올려요.' },
  bridge: { name: '글루트 브릿지', part: 'leg', u: 'r', tip: '누워서 엉덩이를 들고 위에서 1초 꽉 조여요.' },
  lunge: { name: '제자리 런지', part: 'leg', u: 'r', w: 1, tip: '한쪽 횟수예요. 뒷무릎을 바닥 쪽으로 천천히.' },
  calf: { name: '발뒤꿈치 들기', part: 'leg', u: 'r', w: 1, tip: '벽을 짚고 끝까지 올렸다가 천천히 내려요.' },
  hinge: { name: '힙 힌지 데드리프트', part: 'leg', u: 'r', w: 1, tip: '등은 곧게, 엉덩이를 뒤로 접었다 펴요.' },
  wallpu: { name: '벽 푸시업', part: 'up', u: 'r', tip: '벽에서 한 걸음 떨어져 몸을 일자로 유지해요.' },
  kneepu: { name: '무릎 푸시업', part: 'up', u: 'r', tip: '머리부터 무릎까지 일자. 팔꿈치는 45도.' },
  pushup: { name: '푸시업', part: 'up', u: 'r', tip: '엉덩이가 처지지 않게 배를 단단히.' },
  row: { name: '덤벨 로우', part: 'up', u: 'r', w: 1, tip: '한쪽 횟수예요. 팔꿈치를 주머니 쪽으로 당겨요.' },
  press: { name: '숄더 프레스', part: 'up', u: 'r', w: 1, tip: '물병도 좋아요. 허리가 꺾이지 않게 밀어 올려요.' },
  curl: { name: '이두 컬', part: 'up', u: 'r', w: 1, tip: '팔꿈치를 옆구리에 붙이고 천천히.' },
  breath: { name: '복식호흡', part: 'core', u: 'r', tip: '숨을 길게 내쉬며 아랫배를 살며시 당겨요.' },
  tilt: { name: '골반 기울이기', part: 'core', u: 'r', tip: '누워서 허리를 바닥에 지그시 붙였다 놓아요.' },
  slide: { name: '힐 슬라이드', part: 'core', u: 'r', tip: '한쪽 횟수예요. 배가 볼록 솟으면 범위를 줄여요.' },
  birddog: { name: '버드독', part: 'core', u: 'r', tip: '한쪽 횟수예요. 반대쪽 팔과 다리를 길게 뻗어요.' },
  deadbug: { name: '데드버그', part: 'core', u: 'r', tip: '한쪽 횟수예요. 허리는 바닥에서 떨어지지 않게.' },
  plank: { name: '플랭크', part: 'core', u: 's', tip: '숨을 참지 말고, 자세가 무너지면 바로 쉬어요.' },
  march: { name: '제자리 걷기', part: 'cardio', u: 's', tip: '무릎을 골반 높이까지. 팔도 크게 흔들어요.' },
  jack: { name: '스텝 잭', part: 'cardio', u: 's', tip: '뛰지 않고 좌우로 한 발씩 벌리며 팔을 올려요.' },
  neck: { name: '목·어깨 풀기', part: 'flex', u: 's', tip: '어깨를 내리고 귀를 어깨 쪽으로 천천히.' },
  cat: { name: '고양이와 소', part: 'flex', u: 'r', tip: '네발 자세에서 등을 둥글게, 다시 길게.' },
  hip: { name: '고관절 늘리기', part: 'flex', u: 's', tip: '한쪽 시간이에요. 런지 자세에서 골반을 앞으로.' },
  ham: { name: '허벅지 뒤 늘리기', part: 'flex', u: 's', tip: '무릎을 살짝 굽힌 채 상체를 숙여요.' },
  chest: { name: '가슴 열기', part: 'flex', u: 's', tip: '문틀에 팔을 대고 가슴을 앞으로 보내요.' }
};

const ACTS = { walk: '걷기', run: '달리기', bike: '자전거', swim: '수영', hike: '등산', yoga: '요가', etc: '그 밖의 운동' };
const KM_ACTS = ['walk', 'run', 'bike', 'hike'];

const COUPONS = {
  c1: { name: '어깨 안마 10분', cost: 30 },
  c2: { name: '설거지 대신 해주기', cost: 40 },
  c3: { name: '오늘 메뉴 내가 정하기', cost: 50 },
  c4: { name: '늦잠 한 시간', cost: 70 },
  c5: { name: '혼자만의 자유시간 2시간', cost: 120 },
  c6: { name: '소원 하나', cost: 300 }
};

const CHEERS = { best: '최고야!', go: '같이 하자!', poke: '콕콕, 운동할 시간', rest: '오늘은 푹 쉬어', proud: '네가 자랑스러워', walk: '한 바퀴 걸을까?', tired: '오늘도 고생했어', love: '사랑해' };

/* 배경. 순서는 art.js 의 그림 순서와 같다. 값이 0이면 처음부터 쓸 수 있다 */
const PLACES = [
  { id: 'home', name: '우리 집', cost: 0, say: '모든 운동이 여기서 시작해요. 매트 한 장이면 충분하니까.' },
  { id: 'flower', name: '들꽃 언덕', cost: 0, say: '{a|이|가} 꽃을 고르는 동안, {b|은|는} 벌 한 마리와 정중하게 인사를 나눴다. 벌은 답이 없었다.' },
  { id: 'birch', name: '자작나무 숲', cost: 30, say: '{b|이|가} 나무 뒤에 숨었다. {a|은|는} 못 찾는 척을 십 분이나 해 줬다.' },
  { id: 'stream', name: '개울 징검다리', cost: 40, say: '{a|은|는} 다섯 걸음에 건넜고, {b|은|는} 다섯 번 빠졌다. 둘 다 신났다.' },
  { id: 'lake', name: '노을 호수', cost: 50, say: '물에 비친 둘을 보고 {b|이|가} 말했다. “저 팀, 꽤 튼튼해 보이는데?”' },
  { id: 'barley', name: '보리밭', cost: 40, say: '바람이 불 때마다 보리가 박수를 쳤다. {b|은|는} 매번 손을 흔들어 답했다.' },
  { id: 'sea', name: '여름 바다', cost: 60, say: '{b|은|는} 모래성을 지었고 {a|은|는} 모래 계단을 지었다. 하체 운동하는 날이었기 때문이다.' },
  { id: 'light', name: '등대 곶', cost: 60, say: '계단이 이백 개. 연초라면 돌아섰을 둘이, 수다를 떨다 보니 꼭대기였다.' },
  { id: 'maple', name: '단풍 고개', cost: 50, say: '{a|이|가} 제일 예쁜 잎을 골라 {b}에게 줬다. {b|은|는} 그걸 하루 종일 들고 다녔다.' },
  { id: 'persimmon', name: '감나무 마을', cost: 50, say: '마을 할머니가 둘을 보고 “다리가 좋네” 하셨다. {b|은|는} 사흘째 그 얘기를 한다.' },
  { id: 'star', name: '별빛 들판', cost: 80, say: '별똥별에 소원을 빌었다. 둘이 같은 걸 빌었다는 건 나중에 알았다.' },
  { id: 'snow', name: '눈꽃 마을', cost: 80, say: '목도리는 하나인데 목이 둘이라, 둘은 꼭 붙어서 걸었다.' },
  { id: 'sunrise', name: '해돋이 봉우리', cost: 150, say: '해가 떴다. 둘은 아무 말 없이 손바닥을 맞댔다. 일 년 치 하이파이브였다.' }
];

/* 소품 테마. [소품 id, 이름, 도토리]. 그림은 art.js 의 ITEM */
const THEMES = [
  { name: '모자 모음', items: [['pin', '들꽃 핀', 0], ['maple', '단풍잎 핀', 12], ['lily', '연잎 모자', 15], ['boat', '종이배 모자', 20], ['sailor', '선원 모자', 25]] },
  { name: '운동 클럽', items: [['band', '헤어밴드', 18], ['sport', '스포츠 고글', 20], ['towel', '수건', 15], ['dumbbell', '아령', 15], ['runner', '러닝화', 12]] },
  { name: '숲속 소풍', items: [['acorncap', '도토리 모자', 25], ['round', '동그란 안경', 20], ['lei', '들꽃 목걸이', 18], ['bouquet', '들꽃 다발', 15], ['boots', '초록 장화', 12]] },
  { name: '여름 바다', items: [['straw', '밀짚모자', 25], ['sun', '선글라스', 20], ['shell', '조개 목걸이', 18], ['icecream', '아이스크림', 15], ['flipper', '오리발', 12]] },
  { name: '동네 카페', items: [['beret', '베레모', 25], ['horn', '뿔테 안경', 20], ['kerchief', '물방울 스카프', 18], ['coffee', '커피', 15], ['loafer', '로퍼', 12]] },
  { name: '포근한 겨울', items: [['beanie', '털모자', 25], ['carrot', '당근 코', 20], ['scarf', '목도리', 18], ['cocoa', '코코아', 15], ['furboots', '털장화', 12]] },
  { name: '생일 파티', items: [['cone', '고깔모자', 30], ['stars', '별 안경', 25], ['bowtie', '나비넥타이', 22], ['balloon', '풍선', 18], ['ruby', '빨간 구두', 15]] },
  { name: '별빛 우주', items: [['antenna', '별 머리띠', 35], ['visor', '우주 고글', 30], ['moon', '달 목걸이', 25], ['wand', '별 지팡이', 25], ['rocket', '로켓 부츠', 20]] },
  { name: '해돋이 왕국', items: [['crown', '햇살 왕관', 70], ['monocle', '외알 안경', 45], ['medal', '금메달', 50], ['trophy', '트로피', 45], ['gold', '황금 신발', 40]] }
];
const ITEMS = Object.fromEntries(THEMES.flatMap(t => t.items.map(([id, name, cost]) => [id, { id, name, cost, theme: t.name }])));

/* 숨은 소품. 살 수 없고, 조건을 채우면 저절로 나온다. hint 는 찾기 전에, how 는 찾은 뒤에 보여 준다. ok 가 받는 m 은 app.js 의 feats */
const HIDDEN = [
  { id: 'sprout', name: '새싹 머리핀', hint: '무엇이든 첫 줄이 제일 어려워요.', how: '첫 운동을 기록했어요.', ok: m => m.days.length >= 1 },
  { id: 'wings', name: '날개 운동화', hint: '하루, 이틀, 그리고 하루 더.', how: '3일 연속으로 운동했어요.', ok: m => m.row >= 3 },
  { id: 'dawn', name: '아침 해 머리띠', hint: '해와 누가 먼저 일어나나 겨뤄 보세요.', how: '아침 7시가 되기 전에 운동을 기록했어요.', ok: m => m.early },
  { id: 'nightcap', name: '별밤 잠모자', hint: '다들 하품하는 시간에도 움직였다면.', how: '밤 10시가 넘어서 운동을 기록했어요.', ok: m => m.late },
  { id: 'rainbow', name: '무지개 머리띠', hint: '한 주를 여러 가지 색으로 채워 보세요.', how: '한 주에 다섯 가지 운동을 했어요.', ok: m => m.kinds >= 5 },
  { id: 'hearts', name: '하트 안경', hint: '이건 혼자서는 찾을 수 없어요.', how: '둘 다 운동한 날이 7일이 됐어요.', ok: m => m.both >= 7 },
  { id: 'blush', name: '발그레 볼', hint: '다정한 말이 쌓이면 볼이 따뜻해져요.', how: '오늘의 한마디를 7일 건넸어요.', ok: m => m.words >= 7 },
  { id: 'clover', name: '네잎클로버 목걸이', hint: '쉬어도 괜찮아요. 돌아오는 게 행운이니까요.', how: '일주일 넘게 쉬었다가 다시 운동했어요.', ok: m => m.back },
  { id: 'camera', name: '꼬마 카메라', hint: '남는 건 역시 사진이래요.', how: '인증사진을 10장 남겼어요.', ok: m => m.shots >= 10 },
  { id: 'flame', name: '불꽃 머리', hint: '얼마나 태웠는지 꼬박꼬박 적어 보세요.', how: '소모 칼로리를 10일 적었어요.', ok: m => m.kcal >= 10 },
  { id: 'golddb', name: '황금 아령', hint: '세트가 쌓이면 쇠도 금이 된대요.', how: '지금까지 100세트를 했어요.', ok: m => m.sets >= 100 },
  { id: 'flag', name: '결승 깃발', hint: '걷고 달리다 보면 언젠가 결승선이 나와요.', how: '걷고 달린 거리가 마라톤 한 번(42.195km)을 넘었어요.', ok: m => m.km >= 42.195 },
  { id: 'acorns', name: '도토리 목걸이', hint: '많이 모으면 목에 걸고 싶어져요.', how: '운동으로 도토리 300개를 모았어요.', ok: m => m.earned >= 300 },
  { id: 'pompom', name: '응원 폼폼', hint: '한 달 내내 서로의 응원단이 되어 주세요.', how: '둘 다 일주일 목표를 4주 연속 채웠어요.', ok: m => m.streak >= 4 },
  { id: 'glass', name: '유리 구두', hint: '한 걸음씩 서른 번. 자정이 지나도 사라지지 않아요.', how: '운동한 날이 30일이 됐어요.', ok: m => m.days.length >= 30 }
];
const HID = Object.fromEntries(HIDDEN.map(h => [h.id, h]));
