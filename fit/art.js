/* 그림: 여덟 캐릭터, 소품, 장소, 도장, 아이콘. 모두 SVG 문자열을 돌려준다. */
const Art = (() => {
  let uid = 0, ns = 'm';
  const scope = k => { ns = k; uid = 0; };
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const ld = (a, b) => `light-dark(${a},${b})`;
  const INK = '#35314a', NIGHT = '#1f1e29';
  const still = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch { return false; } };

  /* ---------- 캐릭터 ----------
     몸 가운데가 (0,0), 발이 90. c 몸 / d 짙은 조각 / h 밝은 조각 / t 아주 연한 바탕 / k 글씨
     in 짙은 조각 모양, hi 밝은 원, e 왼쪽 눈, a 팔(왼x,왼y,오른x,오른y), l 다리(왼,오른,높이), top 모자 자리(x,y,기울기) */
  const WAVE = 'M-70,16C-34,-6 -14,26 8,12C26,0 40,10 70,4V70H-70Z';
  const petal = (() => { const q = i => { const a = i * Math.PI / 3; return `${(Math.cos(a) * 41).toFixed(1)},${(Math.sin(a) * 41 - 3).toFixed(1)}`; }; let d = 'M' + q(0); for (let i = 1; i < 7; i++) d += `A21.5,21.5 0 0 1 ${q(i)}`; return d + 'Z'; })();
  const CH = {
    pebble: { name: '조약돌', c: '#a9b6ee', d: '#8493dc', h: '#c6cff6', t: '#e8ecfc', k: '#4a58a6', b: 'M-30,-38C-12,-58 20,-52 34,-34C46,-18 38,-4 44,12C51,34 26,50 0,47C-28,45 -50,30 -46,4C-44,-12 -42,-25 -30,-38Z', in: WAVE, hi: [-26, -34, 25], e: [2, -16], a: [-41, 2, 40, 0], l: [-13, 14, 42], top: [7, -48, 5] },
    gourd: { name: '표주박', c: '#f7b7a3', d: '#ec967d', h: '#fbd3c5', t: '#fdeae3', k: '#ad4f34', b: 'M-8,-50C17,-60 41,-41 37,-17C35,-4 47,6 43,24C37,49 3,52 -18,46C-45,38 -51,10 -37,-8C-29,-19 -31,-40 -8,-50Z', in: 'M-60,2C-38,-4 -30,30 -6,24C18,18 22,44 60,30V60H-60Z', hi: [32, -44, 24], e: [-6, -22], a: [-37, -4, 40, 4], l: [-12, 14, 43], top: [8, -51, 8] },
    leaf: { name: '잎사귀', c: '#a8ccb7', d: '#82b499', h: '#c9e0d3', t: '#e6f2eb', k: '#36704f', b: 'M24,-64C44,-40 52,-8 42,18C34,42 8,52 -14,46C-42,38 -50,10 -38,-14C-28,-34 2,-38 24,-64Z', in: 'M24,-66C2,-34 28,4 -8,52H70V-66Z', hi: [-34, 14, 20], e: [-16, -8], a: [-41, 2, 45, 0], l: [-12, 14, 43], top: [10, -41, -14] },
    butter: { name: '버터', c: '#f5d891', d: '#e8bd62', h: '#fae8bb', t: '#fcf3da', k: '#86620f', b: 'M-32,-44C-14,-51 18,-52 34,-45C46,-40 44,-24 45,-4C46,16 50,32 36,41C20,49 -20,50 -35,42C-48,34 -43,14 -45,-6C-47,-26 -46,-38 -32,-44Z', in: 'M70,-8C34,-8 30,26 -12,24C-24,24 -30,40 -28,60H70Z', hi: [-30, -34, 24], e: [-4, -16], a: [-43, -2, 44, -2], l: [-15, 15, 43], top: [3, -47, 0] },
    cloud: { name: '구름', c: '#a1cbe5', d: '#74add0', h: '#c8e2f1', t: '#e4f1f9', k: '#28678d', b: 'M-30,42C-58,40 -62,8 -40,0C-46,-24 -22,-40 -5,-31C8,-54 44,-45 41,-18C62,-10 60,36 32,42C16,49 -14,49 -30,42Z', in: 'M-70,26C-44,8 -26,34 -4,24C18,12 34,30 70,14V60H-70Z', hi: [22, -34, 20], e: [-8, -6], a: [-50, 18, 52, 14], l: [-14, 15, 43], top: [20, -43, 8] },
    petal: { name: '꽃잎', c: '#f2b3c3', d: '#e189a1', h: '#f9d6df', t: '#fce9ee', k: '#a84361', b: petal, in: 'M-70,22C-34,10 -18,38 6,26C28,16 44,28 70,18V70H-70Z', hi: [0, -7, 24], e: [-6.5, -8], a: [-41, 0, 41, 0], l: [-13, 13, 40], top: [0, -50, 0] },
    bean: { name: '콩', c: '#c3b2e4', d: '#a08ad0', h: '#ddd2f2', t: '#f0eafa', k: '#6447a3', b: 'M-10,-62C13,-68 32,-52 29,-30C27,-14 15,-6 21,10C27,26 37,34 26,44C12,54 -20,53 -31,41C-43,26 -31,8 -33,-8C-35,-26 -35,-56 -10,-62Z', in: 'M-70,20C-40,4 -18,28 0,16C18,4 30,14 70,2V70H-70Z', hi: [-26, -54, 22], e: [-6, -38], a: [-32, -4, 19, -4], l: [-13, 10, 46], top: [0, -60, 4] },
    dune: { name: '모래언덕', c: '#ecc3a0', d: '#d99f74', h: '#f5dcc5', t: '#faeee3', k: '#8f5a2f', b: 'M-57,34C-55,10 -35,0 -19,-20C-6,-38 14,-43 25,-28C37,-12 36,4 51,20C61,34 51,46 34,46C8,50 -20,50 -40,46C-52,46 -58,42 -57,34Z', in: 'M18,-46C2,-16 30,8 8,54H76V-46Z', hi: [-34, 34, 20], e: [-9, -10], a: [-33, -4, 43, 8], l: [-16, 18, 45], top: [9, -35, 8] }
  };
  /* 누가 어떤 캐릭터인지. 앱이 사람별로 채운다 */
  const cast = { rabbit: 'gourd', bear: 'pebble' };
  const of = w => CH[w] || CH[cast[w]] || CH.pebble;

  /* ---------- 소품. 자리마다 기준점이 다르다 ----------
     head 모자 밑 가운데 / face 두 눈 사이 / neck 눈에서 20 아래 / hand 손 / feet 발목(오른쪽을 본 신발 한 짝) */
  const star = (x, y, r, c) => `<path fill="${c}" stroke="${c}" stroke-width="${r * .28}" stroke-linejoin="round" d="M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .5 : r; return (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); }).join('L')}Z"/>`;
  const bloom = (x, y, r, c, m = '#f5d891') => rep(5, i => `<circle cx="${(x + r * .95 * Math.cos(i * 1.257 - 1.57)).toFixed(1)}" cy="${(y + r * .95 * Math.sin(i * 1.257 - 1.57)).toFixed(1)}" r="${r * .68}" fill="${c}"/>`) + `<circle cx="${x}" cy="${y}" r="${r * .55}" fill="${m}"/>`;
  const cord = c => `<path d="M-60-34Q0 32 60-34" fill="none" stroke="${c}" stroke-width="2.200"/>`;
  const wrap = (c, w = 11) => `<path d="M-80-5Q0 12 80-5" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const shoe = (d, c, more = '') => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="1.500" stroke-linejoin="round"/>${more}`;
  const sole = c => `<path d="M-6 4H13" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
  /* clip: 몸 모양 안에만 그린다 */
  const ITEM = {
    pin: ['head', () => bloom(-15, 3, 8, '#f2b3c3') + bloom(1, -4, 5.5, '#fff', '#e8bd62')], lily: ['head', () => '<path d="M-31 4C-24-13 22-15 31 2 15 10-15 11-31 4Z" fill="#82b499"/><path d="M2-3L-6-12 12-12Z" fill="#a8ccb7"/>' + bloom(-13, -8, 5.5, '#f9d6df')], boat: ['head', () => '<path d="M0-27L19-3H-19Z" fill="#fff"/><path d="M0-27V-3H-19Z" fill="#dfe4f4"/><path d="M-32-7Q0 4 32-7L21 7Q0 11-21 7Z" fill="#fff"/><path d="M-32-7Q0 4 32-7L29-3Q0 8-29-3Z" fill="#c9d1ec"/>'], sailor: ['head', () => '<path d="M-21-3C-25-22 25-22 21-3V3H-21Z" fill="#fff"/><path d="M-23-4C-9 2 9 2 23-4V4C9 10-9 10-23 4Z" fill="#8493dc"/><circle cx="0" cy="-19" r="4" fill="#ec967d"/>'], maple: ['head', () => '<g transform="translate(-17 -3) rotate(-16)"><path d="M0 12L-3 4-11 5-7-1-12-7-5-6 0-15 5-6 12-7 7-1 11 5 3 4Z" fill="#e58a63" stroke="#e58a63" stroke-width="2" stroke-linejoin="round"/><path d="M0 16V-7" stroke="#b95f3b" stroke-width="1.600" stroke-linecap="round"/></g>'],
    band: ['head', () => '<path d="M-90 9Q0-3 90 9" fill="none" stroke="#fff" stroke-width="13"/><path d="M-90 9Q0-3 90 9" fill="none" stroke="#ec967d" stroke-width="4"/>', 1],
    sport: ['face', () => '<path d="M-18-6Q0-9 18-6L16 3Q9 9 3 3 0 1-3 3-9 9-16 3Z" fill="#ec967d" stroke="#35314a" stroke-width="2" stroke-linejoin="round"/><path d="M-12-3h7M5-3h7" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>'],
    towel: ['neck', () => wrap('#fff', 12) + '<path d="M-80-2Q0 15 80-2" fill="none" stroke="#a9b6ee" stroke-width="2.500"/><path d="M-14 4v22h11V6Z" fill="#fff"/><path d="M-14 21h11" stroke="#a9b6ee" stroke-width="2.500"/><path d="M5 6v17h11V4Z" fill="#f3f4fb"/><path d="M5 18h11" stroke="#a9b6ee" stroke-width="2.500"/>', 1],
    dumbbell: ['hand', () => '<path d="M-10 0H10" stroke="#35314a" stroke-width="4"/><rect x="-18" y="-9" width="8" height="18" rx="3.500" fill="#8493dc"/><rect x="10" y="-9" width="8" height="18" rx="3.500" fill="#8493dc"/><rect x="-22" y="-5.500" width="5" height="11" rx="2.500" fill="#a9b6ee"/><rect x="17" y="-5.500" width="5" height="11" rx="2.500" fill="#a9b6ee"/>'],
    runner: ['feet', () => shoe('M-6-7H2L6-3 13-.500Q15 2 14 3H-6Z', '#ec967d', sole('#fff') + '<path d="M1-4l4-1.500M4-2l4-1.500" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>')],
    acorncap: ['head', () => '<path d="M-25 4C-25-21 25-21 25 4 11 10-11 10-25 4Z" fill="#b98f6c"/><path d="M-25 4C-11 10 11 10 25 4L24-2C10 4-10 4-24-2Z" fill="#93694a"/><path d="M1-15q-1-7 5-9" stroke="#93694a" stroke-width="4" fill="none" stroke-linecap="round"/>'],
    round: ['face', () => '<path d="M-24-3L-13-1M24-3L13-1" stroke="#35314a" stroke-width="2"/><circle cx="-7" r="7" fill="#ffffff66" stroke="#35314a" stroke-width="2"/><circle cx="7" r="7" fill="#ffffff66" stroke="#35314a" stroke-width="2"/>'],
    lei: ['neck', () => rep(9, i => { const x = -48 + i * 12; return bloom(x, 7 - x * x / 190, 4.6, ['#f2b3c3', '#fff', '#f7b7a3'][i % 3], i % 3 === 1 ? '#e8bd62' : '#fff'); }), 1],
    bouquet: ['hand', () => '<path d="M0 8L-9-14M0 8L0-18M0 8L9-13" stroke="#82b499" stroke-width="2.400" stroke-linecap="round"/>' + bloom(-9, -16, 5.5, '#f2b3c3') + bloom(1, -22, 6, '#fff', '#e8bd62') + bloom(10, -14, 5.5, '#c3b2e4') + '<path d="M-9-6L9-5 3 11H-3Z" fill="#fae8bb"/><path d="M-5 3h9" stroke="#ec967d" stroke-width="3" stroke-linecap="round"/>'],
    boots: ['feet', () => shoe('M-6-18H5V-5L12-1.500Q14 1 13 3H-6Z', '#82b499', sole('#5f967a') + '<path d="M-6-14H5" stroke="#c9e0d3" stroke-width="3"/>')],
    straw: ['head', () => '<ellipse cx="0" cy="3" rx="35" ry="6.500" fill="#e8bd62"/><path d="M-19 2C-19-22 19-22 19 2 8 7-8 7-19 2Z" fill="#f5d891"/><path d="M-19 2C-8 7 8 7 19 2L18.500-4C8 1-8 1-18.500-4Z" fill="#ec967d"/>'], sun: ['face', () => '<path d="M-22-2.500L-12-1.500M22-2.500L12-1.500" stroke="#35314a" stroke-width="2.600" stroke-linecap="round"/><rect x="-15" y="-7" width="14" height="12" rx="5.500" fill="#35314a"/><rect x="1" y="-7" width="14" height="12" rx="5.500" fill="#35314a"/><path d="M-2-2.500h4" stroke="#35314a" stroke-width="3"/><path d="M-11.500-3.500l3.500 0M4.500-3.500l3.500 0" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".65"/>'],
    shell: ['neck', () => cord('#fff'), 1, () => '<circle cx="-13" cy="-4" r="3.200" fill="#fff"/><circle cx="13" cy="-4" r="3.200" fill="#fff"/><path d="M0 11C-12 6-11-6 0-6S12 6 0 11Z" fill="#f7c9b5"/><path d="M0 10V-4M0 10L-6-2M0 10L6-2" stroke="#ec967d" stroke-width="1.500" stroke-linecap="round"/>'],
    icecream: ['hand', () => '<path d="M-7-5H7L0 13Z" fill="#e8bd62"/><path d="M-4 0L3 6M4 0L-3 6" stroke="#c99a3f" stroke-width="1.300"/><circle cy="-10" r="8.500" fill="#f9d6df"/><circle cy="-21" r="7" fill="#c9e0d3"/><circle cy="-29" r="2.600" fill="#d9667a"/>'],
    flipper: ['feet', () => shoe('M-6-5H3L21 1Q24 3 21 4H-6Z', '#74add0', '<path d="M6-1.500L18 2M4 1h10" stroke="#c8e2f1" stroke-width="1.800" stroke-linecap="round"/>')],
    beanie: ['head', () => '<path d="M-25 4C-27-24 27-24 25 4Z" fill="#8fb6d9"/><path d="M-12-14q-4 8-3 15M0-17v17M12-14q4 8 3 15" stroke="#a9cbe6" stroke-width="2.600" fill="none" stroke-linecap="round"/><rect x="-29" y="-3" width="58" height="12" rx="6" fill="#dbe8f4"/><circle cy="-21" r="7" fill="#fff"/>'],
    carrot: ['face', () => '<path d="M-3 5Q2 2 5 6L19 11 4 13Q-3 12-3 5Z" fill="#ee9a5b"/><path d="M7 7.500l1 2.500M12 9l.6 2" stroke="#d27c3d" stroke-width="1.400" stroke-linecap="round"/>'],
    scarf: ['neck', () => wrap('#e08a8a'), 1, () => '<path d="M8 6l6 19" stroke="#cf7272" stroke-width="10" stroke-linecap="round"/><path d="M11.500 19l7-2M13 24l6.500-2" stroke="#f4c6c6" stroke-width="1.800"/>'],
    cocoa: ['hand', () => '<path d="M-9-8C-18-8-18 3-9 3" fill="none" stroke="#e189a1" stroke-width="3.400"/><path d="M-9-12H9V2Q9 8 3 8H-3Q-9 8-9 2Z" fill="#e189a1"/><ellipse cy="-12" rx="9" ry="3" fill="#8a5f47"/><rect x="-5" y="-16" width="5" height="5" rx="1.500" fill="#fff"/><rect x="1" y="-15" width="5" height="4.500" rx="1.500" fill="#fff"/><path d="M-3-21q3-3 0-6M4-21q3-3 0-6" stroke="var(--limb)" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".35"/>'],
    furboots: ['feet', () => shoe('M-6-12H5V-5L12-1.500Q14 1 13 3H-6Z', '#c08d68', sole('#93694a') + '<rect x="-9" y="-18" width="17" height="8" rx="4" fill="#fff"/>')],
    cone: ['head', () => '<path d="M0-37L18 3Q0 9-18 3Z" fill="#f2b3c3"/><path d="M-5-26L7-20M-9-16L13-8M-14-6L16-1" stroke="#fff" stroke-width="3.400"/><path d="M-18 3Q0 9 18 3L16-1Q0 5-16-1Z" fill="#e189a1"/><circle cy="-37" r="5.500" fill="#f5d891"/>'],
    stars: ['face', () => '<path d="M-3-1h6" stroke="#e0a94a" stroke-width="2.600"/>' + star(-8, 0, 10, '#f5cf78') + star(8, 0, 10, '#f5cf78') + '<circle cx="-8" cy=".5" r="4" fill="#35314a"/><circle cx="8" cy=".5" r="4" fill="#35314a"/><circle cx="-9" cy="-.8" r="1.200" fill="#fff"/><circle cx="7" cy="-.8" r="1.200" fill="#fff"/>'],
    bowtie: ['neck', () => '<path d="M0 3L-14-6Q-17 3-14 12ZM0 3L14-6Q17 3 14 12Z" fill="#d9667a" stroke="#d9667a" stroke-width="2" stroke-linejoin="round"/><rect x="-4" y="-2" width="8" height="10" rx="3.500" fill="#b94d62"/>'],
    balloon: ['hand', () => '<path d="M0 0Q-7-20-2-42" stroke="var(--limb)" stroke-width="1.600" fill="none"/><ellipse cx="-2" cy="-60" rx="15" ry="18" fill="#a1cbe5"/><path d="M-5-41h6l-3-4Z" fill="#74add0"/><ellipse cx="-8" cy="-66" rx="3.500" ry="6" fill="#e4f1f9" transform="rotate(20 -8 -66)"/>'],
    ruby: ['feet', () => shoe('M-6-6H1Q5-2 12-1 15 1 13 3H-6Z', '#d9667a', sole('#a34557') + '<circle cx="3" cy="-4" r="2.400" fill="#f9d6df"/>')],
    antenna: ['head', () => '<path d="M-25 3Q0-9 25 3" stroke="#a08ad0" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-11-2L-17-17M11-2L17-17" stroke="#a08ad0" stroke-width="2.600"/>' + star(-18, -21, 7, '#f5d891') + star(18, -21, 7, '#f5d891')],
    visor: ['face', () => '<rect x="-21" y="-10" width="42" height="19" rx="9.500" fill="#a08ad0"/><rect x="-16.500" y="-6.500" width="33" height="12" rx="6" fill="#e9e2f8" opacity=".38"/><path d="M-11-3.500l5 0" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>'],
    moon: ['neck', () => cord('#f5cf78'), 1, () => '<path d="M3-5A9 9 0 1 0 9 8 7.500 7.500 0 0 1 3-5Z" fill="#f5cf78"/>' + star(7, -1, 3, '#fff')],
    wand: ['hand', () => '<path d="M5 15L-5-18" stroke="#a08ad0" stroke-width="3.600" stroke-linecap="round"/>' + star(-7, -25, 10, '#f5cf78') + '<circle cx="8" cy="-26" r="1.800" fill="#f5cf78"/><circle cx="-20" cy="-14" r="1.600" fill="#f5cf78"/>'],
    rocket: ['feet', () => shoe('M-6-16H5V-5L12-1.500Q14 1 13 3H-6Z', '#a08ad0', sole('#6447a3') + '<path d="M-6-9H5" stroke="#f5cf78" stroke-width="3"/><path d="M-9-1L-16 2-9 4Z" fill="#ec967d"/>')],
    beret: ['head', () => '<path d="M-28 3C-37-13-10-21 7-19 28-17 35-3 25 5 8 10-14 9-28 3Z" fill="#a8596d"/><path d="M-28 3C-14 9 8 10 25 5L24 0C8 5-12 4-25-2Z" fill="#874356"/><path d="M4-18l2-6" stroke="#874356" stroke-width="3.600" stroke-linecap="round"/>'],
    horn: ['face', () => '<path d="M-24-3L-14-2M24-3L14-2M-2-1h4" stroke="#8a5a3c" stroke-width="2.600"/><rect x="-14.500" y="-7" width="13" height="12.500" rx="4" fill="#ffffff55" stroke="#8a5a3c" stroke-width="2.600"/><rect x="1.500" y="-7" width="13" height="12.500" rx="4" fill="#ffffff55" stroke="#8a5a3c" stroke-width="2.600"/>'],
    kerchief: ['neck', () => wrap('#74add0', 9), 1, () => '<path d="M-17 2Q0 8 17 2L1 22Z" fill="#74add0" stroke="#74add0" stroke-width="2" stroke-linejoin="round"/><circle cx="-5" cy="8" r="1.700" fill="#fff"/><circle cx="5" cy="8" r="1.700" fill="#fff"/><circle cx="1" cy="14" r="1.700" fill="#fff"/>'],
    coffee: ['hand', () => '<path d="M-8-15H8L5.500 9H-5.500Z" fill="#fff"/><path d="M-7.300-9H7.300L6 2H-6Z" fill="#b98f6c"/><rect x="-9.500" y="-19" width="19" height="5" rx="2.500" fill="#35314a"/><circle cy="-3.500" r="2.400" fill="#fff"/>'],
    loafer: ['feet', () => shoe('M-6-6H1Q4-3 12-1.500 15 1 13 3H-6Z', '#93694a', sole('#5f412c') + '<path d="M0-5l4 3" stroke="#f5dcc5" stroke-width="2.600" stroke-linecap="round"/>')],
    crown: ['head', () => '<path d="M-22 5L-26-18-12-7 0-25 12-7 26-18 22 5Q0 11-22 5Z" fill="#f5cf78" stroke="#f5cf78" stroke-width="3" stroke-linejoin="round"/><path d="M-22 5Q0 11 22 5L22.500 0Q0 6-22.500 0Z" fill="#e0a94a"/><circle cx="0" cy="-5" r="3.200" fill="#ec967d"/>'],
    monocle: ['face', () => '<circle cx="7" r="8" fill="#ffffff66" stroke="#dba63f" stroke-width="2.400"/><path d="M14 4Q20 16 13 26" stroke="#dba63f" stroke-width="1.600" fill="none"/>'],
    medal: ['neck', () => '<path d="M-44-40L0 6 44-40" fill="none" stroke="#8493dc" stroke-width="6"/>', 1, () => '<circle cy="11" r="9" fill="#f5cf78"/><circle cy="11" r="6.200" fill="#e0a94a"/>' + star(0, 11, 3.6, '#fff')],
    trophy: ['hand', () => '<path d="M-8-22C-18-22-16-10-7-10M8-22C18-22 16-10 7-10" fill="none" stroke="#e0a94a" stroke-width="2.800"/><path d="M-10-26H10C10-12 6-6 0-6S-10-12-10-26Z" fill="#f5cf78"/><path d="M0-6V3" stroke="#e0a94a" stroke-width="4"/><rect x="-8" y="2" width="16" height="6" rx="2" fill="#93694a"/>' + star(0, -18, 4, '#fff')],
    gold: ['feet', () => shoe('M-6-7H1L6-3 13-1Q15 1 13 3H-6Z', '#f5cf78', sole('#d99a35') + star(3, -2.5, 2.4, '#fff'))]
  };
  const slotOf = id => ITEM[id]?.[0];

  const line = (d, cls = '', more = '') => `<path ${cls ? `class="${cls}" ` : ''}d="${d}" fill="none" stroke="var(--limb)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"${more ? `>${more}</path>` : '/>'}`;
  const bodyArt = (o, id) => `<clipPath id="${id}"><path d="${o.b}"/></clipPath><path d="${o.b}" fill="${o.c}"/><g clip-path="url(#${id})"><path d="${o.in}" fill="${o.d}"/><circle cx="${o.hi[0]}" cy="${o.hi[1]}" r="${o.hi[2]}" fill="${o.h}"/></g>`;
  const eyes = (o, m = 'dot', r = 3.1) => [0, 13].map(g => { const x = o.e[0] + g, y = o.e[1]; return m === 'dot' ? `<circle cx="${x}" cy="${y}" r="${r}"/>` : `<path d="M${x - 4.200} ${y + (m === 'joy' ? 1.5 : -1)}q4.200 ${m === 'joy' ? -5.500 : 4} 8.400 0" fill="none" stroke="${INK}" stroke-width="2.800" stroke-linecap="round"/>`; }).join('');
  const face_ = (o, m, r) => `<g class="eye" fill="${INK}">${eyes(o, m, r)}</g>`;
  /* 몸에 붙는 소품(모자·얼굴·목)을 한 번에. w 는 { head, face, neck, hand, feet } */
  function wearArt(o, w, id) {
    const at = { head: `translate(${o.top[0]} ${o.top[1]}) rotate(${o.top[2]})`, face: `translate(${o.e[0] + 6.5} ${o.e[1]})`, neck: `translate(${o.e[0] + 6.5} ${o.e[1] + 20})` };
    return ['neck', 'face', 'head'].map(s => { const t = ITEM[w?.[s]]; if (!t || t[0] !== s) return ''; const g = h => `<g transform="${at[s]}">${h}</g>`; return (t[2] ? `<g clip-path="url(#${id})">${g(t[1]())}</g>` : g(t[1]())) + (t[3] ? g(t[3]()) : ''); }).join('');
  }

  /* pose: stand walk sleep five cheer squat / reach: 하이파이브 손이 닿는 x / flip: 좌우 뒤집기 */
  function char(who, p = {}) {
    const o = of(who), id = ns + 'c' + (++uid), pose = p.pose || 'stand', [lx, ly, rx, ry] = o.a, [h1, h2, hy] = o.l, wear = p.wear || {}, shoeArt = ITEM[wear.feet]?.[0] === 'feet' ? ITEM[wear.feet][1]() : '', inHand = ITEM[wear.hand]?.[0] === 'hand' ? ITEM[wear.hand][1]() : '';
    const up = (x, y, s) => `M${x},${y}q${s * 24},-8 ${s * 19},-38`, down = (x, y, s) => `M${x},${y}q${s * 22},12 ${s * 15},32`;
    let back = '', front = '', shift = 0, a1 = down(lx, ly, -1), a2 = down(rx, ry, 1);
    const foot = (x, s) => `M${x},${hy - 4}Q${x + s * 5},66 ${x + s * 2},88L${x + s * 14},90`;
    const put = (x, y, s, rot = 0, mv = '') => (shoeArt ? `<g transform="translate(${x} ${y}) scale(${s} 1) rotate(${rot})"><g>${shoeArt}${mv}</g></g>` : '');
    /* 소품은 언제나 바깥쪽 손에 든다 */
    const grip = { cheer: [lx - 19, ly - 38], walk: [lx - 17, ly + 32], squat: [lx - 30, ly + 2], sleep: [lx - 4, ly + 32] }[pose] || [lx - 15, ly + 32];
    if (pose === 'cheer') { a1 = up(lx, ly, -1); a2 = up(rx, ry, 1); }
    if (pose === 'five') { const x = p.reach || rx + 24; a2 = `M${rx},${ry}Q${rx + (x - rx) * .85},${ry - 3} ${x},-37`; }
    if (pose === 'walk') { a1 = `M${lx},${ly}q-24,8 -17,32`; a2 = `M${rx},${ry}q20,17 33,-7`; }
    if (pose === 'squat') { a1 = `M${lx},${ly}q-16,16 -30,2`; a2 = `M${rx},${ry}q16,16 30,2`; }
    if (pose === 'walk') {
      const L = 88 - hy + 4, leg = (x, c) => `<g transform="translate(${x} ${hy - 4})"><g class="leg ${c}">${line(`M0,0Q5,${L * .5} 0,${L}L13,${L + 1.5}`)}${put(0, L - 1, 1)}</g></g>`;
      back = leg(h1, 'l'); front = leg(h2, 'r');
    } else if (pose === 'sleep') {
      shift = 89 - 46; a1 = `M${lx},${ly}q-14,16 -4,32`; a2 = `M${rx},${ry}q14,14 5,30`;
      const sit = (x, w) => line(`M${x},84Q${x + w * .55},72 ${x + w},87L${x + w + 4},75`) + put(x + w, 86, 1, -70); back = sit(h2 + 12, 40); front = sit(h2 - 8, 42);
    } else if (pose === 'squat') {
      const low = (x, s) => `M${x},${hy + 18}Q${x + s * 30},${hy + 14} ${x + s * 10},88L${x + s * 22},90`, mv = (x, s) => still() ? '' : `<animate attributeName="d" dur="2s" repeatCount="indefinite" keyTimes="0;.4;.58;1" values="${foot(x, s)};${low(x, s)};${low(x, s)};${foot(x, s)}"/>`;
      const step = still() ? '' : '<animateTransform attributeName="transform" type="translate" dur="2s" repeatCount="indefinite" keyTimes="0;.4;.58;1" values="0 0;8 0;8 0;0 0"/>';
      back = line(foot(h1, -1), '', mv(h1, -1)) + put(h1 - 2, 87, -1, 0, step); front = line(foot(h2, 1), '', mv(h2, 1)) + put(h2 + 2, 87, 1, 0, step);
    } else { back = line(foot(h1, -1)) + put(h1 - 2, 87, -1); front = line(foot(h2, 1)) + put(h2 + 2, 87, 1); }
    const sink = pose === 'squat' && !still() ? '<animateTransform attributeName="transform" type="translate" dur="2s" repeatCount="indefinite" keyTimes="0;.4;.58;1" values="0 0;0 22;0 22;0 0"/>' : '';
    const g = h => `<g transform="translate(0 ${shift})"><g class="bd"><g>${h}${sink}</g></g></g>`, mood = pose === 'sleep' ? 'shut' : ['five', 'cheer'].includes(pose) ? 'joy' : 'dot';
    return `<g class="ch p-${pose}"${p.flip ? ' transform="scale(-1 1)"' : ''}><ellipse cx="0" cy="91" rx="38" ry="4.500" fill="var(--limb)" opacity=".1"/><g class="all">${back}${g(line(a1))}${g(bodyArt(o, id) + face_(o, mood) + wearArt(o, wear, id))}${front}${g(line(a2) + (inHand ? `<g transform="translate(${grip[0]} ${grip[1]})${p.flip ? ' scale(-1 1)' : ''}">${inHand}</g>` : ''))}</g>${pose === 'sleep' ? `<g class="zz"><path d="M${h2 + 30} -14h9l-9 11h9M${h2 + 45} -32h7l-7 8h7" fill="none" stroke="var(--limb)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".55"${p.flip ? ` transform="translate(${2 * (h2 + 41)} 0) scale(-1 1)"` : ''}/></g>` : ''}</g>`;
  }
  /* 머리 꼭대기 높이(모자 포함). 말풍선 자리를 잡는 데 쓴다 */
  const TOP = { pebble: -53, gourd: -55, leaf: -64, butter: -51, cloud: -49, petal: -59, bean: -65, dune: -38 }, HAT = { pin: 16, lily: 15, boat: 28, sailor: 24, maple: 18, acorncap: 27, straw: 20, beanie: 29, cone: 43, antenna: 30, beret: 24, crown: 27 };
  const topOf = (who, wear) => { const k = CH[who] ? who : cast[who]; return Math.min(TOP[k], HAT[wear?.head] ? CH[k].top[1] - HAT[wear.head] : 0); };
  /* 전신 또는 얼굴만 */
  function portrait(who, p = {}) {
    if (p.full) return `<svg viewBox="-80 -94 160 192" overflow="visible" aria-hidden="true">${char(who, p)}</svg>`;
    const o = of(who), id = ns + 'f' + (++uid); return `<svg viewBox="${p.wear?.head ? '-68 -86 136 136' : '-62 -72 124 124'}" aria-hidden="true">${bodyArt(o, id)}${face_(o, 'dot', 4)}${wearArt(o, p.wear, id)}</svg>`;
  }
  const wearIcon = id => { const t = ITEM[id], q = ns + 'w' + (++uid), box = { head: [-36, -42, 72, 56], face: [-26, -18, 52, 36], neck: [-30, -14, 60, 46], hand: [-26, -36, 52, 54], feet: [-14, -22, 42, 32] }[t[0]], b = { pin: [-31, -18, 44, 34], maple: [-36, -22, 38, 38], monocle: [-10, -14, 36, 44], balloon: [-32, -82, 60, 84], carrot: [-10, -4, 36, 26], band: [-32, -14, 64, 34], medal: [-26, -20, 52, 44] }[id] || box; return `<svg viewBox="${b.join(' ')}" aria-hidden="true"><clipPath id="${q}"><rect x="-27" y="-60" width="54" height="120" rx="6"/></clipPath>${t[2] ? `<g clip-path="url(#${q})">${t[1]()}</g>` : t[1]()}${t[3] ? t[3]() : ''}</svg>`; };

  /* ---------- 장소: 바닥선 y=372 위에 놓는 단순한 도형. a 기본 b 짙은 c 밝은 강조 ---------- */
  const pine = (x, y, s, a, b) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-120C14-92 34-58 42-22 44-12 36-6 24-6H-24C-36-6-44-12-42-22-34-58-14-92 0-120Z" fill="${a}"/><path d="M0-120C14-92 34-58 42-22 44-12 36-6 24-6H6C22-40 14-84 0-120Z" fill="${b}"/><path d="M0-50V4" stroke="${b}" stroke-width="5" stroke-linecap="round"/></g>`;
  const round = (x, y, s, a, b) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-60V6" stroke="${b}" stroke-width="7" stroke-linecap="round"/><path d="M-4-142C26-146 46-120 42-92 40-64 22-46-4-48-34-48-46-70-42-98-40-122-26-140-4-142Z" fill="${a}"/><path d="M14-140C40-130 46-108 42-88 39-64 22-46-4-48 20-70 26-106 14-140Z" fill="${b}"/></g>`;
  const home = (x, y, s, a, b, c) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-54" y="-74" width="108" height="80" rx="8" fill="${a}"/><path d="M-66-66Q-70-74-62-80L-8-120Q0-126 8-120L62-80Q70-74 66-66Q64-62 56-62H-56Q-64-62-66-66Z" fill="${b}"/><path d="M6 6V-26Q6-42 22-42T38-26V6Z" fill="${c}"/><circle cx="-24" cy="-32" r="12" fill="${c}"/></g>`;
  const hill = (x, w, h, a) => `<path d="M${x - w} 380C${x - w * .5} 380 ${x - w * .45} ${372 - h} ${x} ${372 - h}S${x + w * .5} 380 ${x + w} 380Z" fill="${a}"/>`;
  const flower = (x, y, s, c, b) => `<path d="M${x} ${y}V${y - 44 * s}" stroke="${b}" stroke-width="${4 * s}" stroke-linecap="round"/>` + bloom(x, y - 50 * s, 13 * s, c, '#fff');
  const rip = (y, c, n = 6) => rep(n, i => `<path d="M${40 + i * 130 + (y % 3) * 24} ${y}q16-9 32 0t32 0" stroke="${c}" stroke-width="4.500" fill="none" stroke-linecap="round"/>`);
  const M = [
    (a, b, c) => hill(660, 300, 90, a) + home(170, 372, 1.25, a, b, c) + round(640, 372, 1, a, b) + round(330, 374, .62, a, b),
    (a, b, c) => hill(180, 330, 120, a) + hill(640, 300, 80, a) + [[70, 330, 1.1], [150, 296, 1.5], [236, 326, 1], [560, 344, 1.100], [640, 326, 1.45], [726, 350, 1]].map(([x, y, s]) => flower(x, y, s, c, b)).join(''),
    (a, b, c) => rep(9, i => { const x = 40 + i * 92, w = 15 + rnd(i) * 8; return `<rect x="${x}" y="120" width="${w}" height="262" rx="4" fill="${c}"/>` + rep(4, k => `<path d="M${x + 2} ${176 + k * 48 + rnd(i * 3 + k) * 16}h${w * .5}" stroke="${b}" stroke-width="4" stroke-linecap="round"/>`); }) + rep(9, i => `<ellipse cx="${46 + i * 92}" cy="${124 + rnd(i) * 30}" rx="${50 + rnd(i + 2) * 18}" ry="${40 + rnd(i + 5) * 12}" fill="${i % 2 ? a : b}"/>`),
    (a, b, c) => hill(140, 300, 70, a) + round(90, 360, .9, a, b) + `<path d="M0 340Q200 318 400 334T800 326V382H0Z" fill="${b}"/>` + rep(6, i => `<ellipse cx="${100 + i * 122}" cy="${352 + (i % 2) * 8}" rx="40" ry="12" fill="${c}"/>`),
    (a, b, c) => `<path d="M490 322A95 95 0 0 1 680 322Z" fill="${c}"/><path d="M0 322H800V382H0Z" fill="${b}"/>` + [[585, 340, 150], [585, 358, 96], [150, 342, 110], [210, 362, 70]].map(([x, y, w]) => `<rect x="${x - w / 2}" y="${y - 4}" width="${w}" height="8" rx="4" fill="${c}"/>`).join('') + pine(90, 334, 1, a, b) + pine(180, 336, .7, a, b),
    (a, b, c) => hill(600, 340, 90, a) + `<g transform="translate(600 300)"><path d="M-20 0L-12-96H12L20 0Z" fill="${c}"/><path d="M-16-92Q0-124 16-92Z" fill="${b}"/><path d="M0-92l52-26M0-92l26 52M0-92l-52 26M0-92l-26-52" stroke="${b}" stroke-width="7" stroke-linecap="round"/></g>` + rep(15, i => { const x = 14 + i * 24 + (i % 2) * 6, h = 96 + rnd(i) * 50; return `<path d="M${x} 380Q${x + 2} ${340 - h * .3} ${x + 12} ${372 - h}" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="${x + 15}" cy="${364 - h}" rx="7" ry="19" transform="rotate(18 ${x + 15} ${364 - h})" fill="${i % 3 ? a : b}"/>`; }),
    (a, b, c) => `<path d="M0 306H800V382H0Z" fill="${a}"/>` + rip(322, c) + rip(340, c) + `<path d="M0 362Q100 346 200 360T400 358 600 362 800 354V384H0Z" fill="${c}"/><g transform="translate(610 306)"><path d="M0-8V-116Q56-62 50-14Q48-8 40-8Z" fill="${c}"/><path d="M-9-8V-88Q-46-48-42-14-41-8-35-8Z" fill="${b}"/><path d="M-54 0H62Q56 24 34 24H-28Q-48 24-54 0Z" fill="${b}"/></g><g transform="translate(150 362)"><path d="M0 4L16-118" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M-62-84C-40-136 60-150 92-92 62-104 46-100 16-100-14-100-36-96-62-84Z" fill="${b}"/></g>`,
    (a, b, c) => `<path d="M0 330H640V382H0Z" fill="${a}"/>` + rip(346, '#fff', 3) + hill(640, 340, 96, a) + `<g transform="translate(630 288)"><path d="M-30 0L-19-132H19L30 0Z" fill="#fff"/><path d="M-26.500-44L-23-84H23L26.500-44ZM-30 0L-28.500-18H28.500L30 0Z" fill="${c}"/><rect x="-25" y="-142" width="50" height="11" rx="5" fill="${b}"/><rect x="-14" y="-168" width="28" height="28" rx="6" fill="#fbe8b4"/><path d="M-20-166Q0-196 20-166Z" fill="${c}"/><path d="M-18-160L-200-196V-116L-18-148Z" fill="#fbe8b4" opacity=".45"/></g>`,
    (a, b, c) => hill(400, 560, 70, a) + [[80, 372, 1.1, 0], [190, 366, .8, 1], [300, 374, .6, 2], [540, 372, .66, 1], [630, 368, 1.15, 0], [735, 374, .85, 2]].map(([x, y, s, k]) => round(x, y, s, [a, c, b][k], [b, a, a][k])).join('') + rep(12, i => `<ellipse cx="${30 + i * 66}" cy="${(190 + rnd(i) * 120).toFixed(0)}" rx="7" ry="4" transform="rotate(${(rnd(i + 4) * 90).toFixed(0)} ${30 + i * 66} ${(190 + rnd(i) * 120).toFixed(0)})" fill="${i % 2 ? b : c}"/>`),
    (a, b, c) => hill(230, 360, 60, a) + home(650, 372, 1.15, a, b, '#fff') + `<g transform="translate(170 374)"><path d="M0 4V-70M0-56L-46-112M0-66L44-118M-24-84L-62-86M22-92L62-92M0-66L-4-132" stroke="${b}" stroke-width="9" stroke-linecap="round" fill="none"/>${[[-48, -102], [-62, -74], [-28, -72], [46, -106], [62, -80], [28, -78], [-4, -124], [16, -104], [-22, -118]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${c}"/>`).join('')}</g>`,
    (a, b, c) => rep(16, i => `<circle cx="${(30 + rnd(i + 3) * 740).toFixed(0)}" cy="${(60 + rnd(i + 53) * 190).toFixed(0)}" r="${(2.5 + rnd(i) * 2.5).toFixed(1)}" fill="${c}"/>`) + star(170, 120, 20, c) + star(610, 96, 14, c) + star(700, 176, 10, c) + `<path d="M196 138Q270 176 330 226" stroke="${c}" stroke-width="5" stroke-linecap="round" fill="none" opacity=".6"/>` + hill(400, 560, 64, a) + `<g transform="translate(630 372)"><path d="M-84 4L0-112 84 4Z" fill="${b}" stroke="${b}" stroke-width="10" stroke-linejoin="round"/><path d="M-28 6L0-62 28 6Z" fill="${c}"/></g>`,
    (a, b, c) => hill(200, 340, 80, c) + hill(640, 320, 60, c) + pine(80, 372, 1.100, a, b) + home(210, 372, 1.05, b, '#fff', c) + pine(570, 374, .8, a, b) + pine(680, 372, 1.3, a, b) + rep(26, i => `<circle cx="${(rnd(i + 4) * 800).toFixed(0)}" cy="${(40 + rnd(i + 31) * 290).toFixed(0)}" r="${(3 + rnd(i) * 3.5).toFixed(1)}" fill="#fff"/>`),
    (a, b, c) => `<circle cx="400" cy="262" r="210" fill="${c}" opacity=".35"/><circle cx="400" cy="262" r="152" fill="${c}" opacity=".55"/><circle cx="400" cy="262" r="96" fill="${c}"/>` + `<path d="M-20 384L120 236Q134 222 148 236L220 316 268 268Q280 258 292 268L400 384Z" fill="${a}"/><path d="M420 384L560 254Q574 242 588 254L640 306 684 268Q696 258 708 270L830 384Z" fill="${b}"/>`
  ];
  /* 바탕, a, b, c, 작은 그림에서 가운데로 볼 곳 [x, y, 크기] */
  const PAL = [
    ['#f8f0e7', '#ecc3a0', '#d99f74', '#fffaf4', [60, 190, 220]], ['#eff6ec', '#c5e0ba', '#9cc78f', '#f2b3c3', [60, 180, 200]], ['#eef5f0', '#b5d4c1', '#8fbda3', '#ffffff', [130, 100, 270]],
    ['#eaf4f8', '#b9dbc8', '#9ccbe2', '#e9e5ef', [60, 190, 210]], ['#fdeee7', '#eaa890', '#d98a78', '#fbdf9f', [470, 200, 190]], ['#fdf7e5', '#f2d488', '#dfb45a', '#fff8e6', [500, 150, 220]],
    ['#e9f6f8', '#9bd3de', '#ec9f8b', '#fff4dc', [500, 170, 210]], ['#edf1fb', '#a9c3e8', '#7f93d6', '#ef9f93', [530, 110, 210]], ['#fdf1ea', '#efb190', '#dd8a66', '#efc873', [540, 180, 200]],
    ['#faf3ea', '#dfc8ab', '#bd9c78', '#f0a06a', [70, 220, 190]], ['#e9e7f8', '#a9a0dd', '#8478c4', '#fbe8b4', [520, 220, 190]], ['#edf2f9', '#bcd0e8', '#97b2d4', '#ffffff', [560, 210, 200]], ['#feefe5', '#f4b596', '#e39678', '#fbdc9c', [270, 130, 260]]
  ];
  const sky = night => `<svg class="sky" viewBox="-28 -28 56 56" aria-hidden="true">${night ? '<path d="M5-25A26 26 0 1 0 25 10 21 21 0 0 1 5-25Z" fill="#fff3cf"/>' + [[-78, -18, 2.6], [66, -24, 2], [-52, 34, 2], [92, 20, 2.600], [-126, 12, 2], [132, -10, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff3cf"/>`).join('') : '<circle r="25" fill="#fff" opacity=".8"/>'}</svg>`;
  /* 오늘 화면: 두 사람의 색이 가운데에서 만나고, 지금 있는 곳이 그 위에 은은하게 비친다 */
  function meet(i, left, right, night) {
    const L = of(left), R = of(right), dusk = i === 10, base = o => (dusk ? mix(mix(o.t, o.c, .5), '#a9a0dd', .42) : night ? mix(o.t, o.c, .34) : o.t), f = o => ld(base(o), mix(o.d, NIGHT, night ? .7 : .62));
    return `<svg class="scene" viewBox="0 0 800 440" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${PLACES[i].name}"><rect width="800" height="440" style="fill:${f(L)}"/><path d="M428 0C366 80 452 150 396 236 350 306 430 372 388 440H800V0Z" style="fill:${f(R)}"/><g class="far">${M[i](PAL[i][1], PAL[i][2], PAL[i][3])}</g><path d="M0 378Q200 366 400 374T800 370V440H0Z" class="ground"/></svg>`;
  }
  /* 엽서와 지도에 쓰는 그곳의 색 */
  function place(i, o = {}) {
    const [bg, a, b, c, [x, y, z]] = PAL[i], box = o.at ? `x="${o.at[0]}" y="${o.at[1]}" width="${o.at[2]}" height="${o.at[2]}" viewBox="${x} ${y} ${z} ${z}"` : 'class="scene" viewBox="0 0 800 440" preserveAspectRatio="xMidYMax slice"';
    return `<svg ${box} role="img" aria-label="${PLACES[i].name} 풍경"><rect x="-10" y="-10" width="820" height="460" fill="${bg}"/>${i === 12 || i === 4 || i === 10 ? '' : `<circle cx="400" cy="92" r="32" fill="#fff" opacity=".85"/>`}${M[i](a, b, c)}<path d="M0 372Q200 362 400 370T800 366V440H0Z" fill="${mix(a, bg, .45)}"/></svg>`;
  }


  /* ---------- 아이콘 ---------- */
  const P = {
    say: '<path d="M4 6.500A2.500 2.500 0 0 1 6.500 4h11A2.500 2.500 0 0 1 20 6.500v7a2.500 2.500 0 0 1-2.500 2.500H11l-4.500 4v-4A2.500 2.500 0 0 1 4 13.500Z"/><path d="M8.500 10h.1M12 10h.1M15.500 10h.1" stroke-width="2.600"/>',
    cam: '<path d="M3.500 9A2.500 2.500 0 0 1 6 6.500h1.800L9.300 4.300h5.400l1.500 2.200H18A2.500 2.500 0 0 1 20.500 9v8a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 17Z"/><circle cx="12" cy="12.800" r="3.600"/>',
    sun: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M5.300 18.700l1.800-1.800M16.900 7.100l1.800-1.800"/>',
    bell: '<path d="M8 12h8"/><rect x="5" y="6.500" width="3.500" height="11" rx="1.500"/><rect x="15.500" y="6.500" width="3.500" height="11" rx="1.500"/><path d="M2.500 10v4M21.500 10v4"/>',
    trail: '<path d="M6 21c0-4 12-3 12-7S6 11 6 7"/><path d="M6 7V2.500l6 2-6 2.300"/><circle cx="18" cy="20" r="1.500"/>',
    cal: '<rect x="3.500" y="5" width="17" height="15.500" rx="3.500"/><path d="M3.500 10h17M8 2.800v4M16 2.800v4M8 14.500l2.500 2.300L16 13"/>',
    ticket: '<path d="M3 8.500A2.500 2.500 0 0 1 5.500 6h13A2.500 2.500 0 0 1 21 8.500v1.700a2 2 0 0 0 0 3.600v1.700a2.500 2.500 0 0 1-2.500 2.500h-13A2.500 2.500 0 0 1 3 15.500v-1.700a2 2 0 0 0 0-3.600Z"/><path d="M14.500 9v1.500M14.500 13.500V15"/>',
    play: '<path d="M8 5.500v13l10.500-6.500Z" fill="currentColor"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    edit: '<path d="M4 20l1-4.500L16 4.500a2 2 0 0 1 3 0l.5.500a2 2 0 0 1 0 3L8.500 19Z"/>', trash: '<path d="M4.500 7h15M9 7V4.500h6V7M6.500 7l1 13h9l1-13M10 11v5M14 11v5"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
    shoe: '<path d="M3 17.500V9l3.500 1.500c1 2 3 2 4.500 1l6 3.500c2.500.800 4 1 4 2.500v1.500H3ZM12 12.500l-1.500 2M15 14.200l-1.500 2"/>',
    hand: '<path d="M7 13V7a1.600 1.600 0 0 1 3.200 0v4-6a1.600 1.600 0 0 1 3.200 0v6-4.500a1.600 1.600 0 0 1 3.200 0V14c0 4-2.300 7-5.800 7-3 0-4.500-1.500-5.800-4l-1.700-3.300c-.6-1.200 1-2.300 2-1.300Z"/>',
    moon: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z"/>', leg: '<path d="M8 3v7l-2 5v5h5M15 3v8l1 4v5h4"/>', up_: '<path d="M4 15c0-5 3-9 5-9l2 1-1 3 2 2c4-1 8 1 8 4s-3 5-8 5-8-2-8-6Z"/>', core: '<rect x="6" y="4" width="12" height="16" rx="5"/><path d="M12 4v16M7 9.500h10M7 14.500h10"/>', cardio: '<path d="M3 12h4l2-5 4 10 2-5h6"/>', flex: '<circle cx="6" cy="6" r="2"/><path d="M8 9c3 2 3 6 7 6h5M8 9v6l-4 5M9 14l6 6"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', heart: '<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20Z"/>'
  };
  const icon = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
  const face = k => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/>${k === 'easy' ? '<path d="M7.500 10q1.500-2 3 0M13.500 10q1.500-2 3 0M8 14q4 4.500 8 0"/>' : k === 'ok' ? '<path d="M9 10v.1M15 10v.1M8.500 14.500q3.500 2.500 7 0"/>' : '<path d="M7.500 9.500l2.500 1M16.500 9.500l-2.500 1M8.500 16q3.500-3 7 0"/><path d="M18.500 5.500v.1"/>'}</svg>`;
  const acorn = `<svg class="ic ac" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14c0 6-4 10-7 11-3-1-7-5-7-11Z" fill="#e3ab72"/><path d="M13 11h6c0 6-4 10-7 11 2-3 2-7 1-11Z" fill="#cf9058"/><path d="M3.500 11.500C3.500 7 7 5 12 5s8.500 2 8.500 6.500q-8.500 2-17 0Z" fill="#9a7154"/><path d="M12 5q0-2 2-3" stroke="#9a7154" stroke-width="2.400" fill="none" stroke-linecap="round"/></svg>`;
  /* 발자국 */
  const paw = `<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><g transform="rotate(14 8 13)"><path d="M7.600 4.500c2.500 0 3.700 2.300 3.500 5-.2 2.200-1 3.200-1.100 5H5.700c-.1-1.900-1.300-3-1.400-5.400C4.200 6.400 5.400 4.500 7.600 4.500Z"/><path d="M5.900 16.300h4.100c.2 2-.5 3.400-2 3.400s-2.300-1.400-2.100-3.400Z"/></g><g transform="rotate(14 17 10)"><path d="M16.800 1.800c2.300 0 3.400 2.100 3.200 4.600-.2 2-.9 3-1 4.700h-4c-.1-1.800-1.200-2.800-1.300-5C13.600 3.600 14.800 1.800 16.800 1.800Z"/><path d="M15.200 12.800h3.800c.2 1.900-.5 3.200-1.800 3.200s-2.200-1.300-2-3.200Z"/></g></svg>`;

  /* ---------- 도장: 자기 캐릭터 모양. 큰 도장은 둘레에 글자 ---------- */
  const tilt = k => { let h = 7; for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) % 997; return h % 21 - 10; };
  function stamp(who, { big, key = '' } = {}) {
    const o = of(who), id = ns + 'st' + (++uid), turn = tilt(key + who);
    if (!big) return `<svg class="stp" viewBox="-60 -68 120 120" aria-hidden="true"><g transform="rotate(${turn})">${bodyArt(o, id)}${eyes(o, 'joy')}</g></svg>`;
    const edge = ld(o.d, o.c), word = ld(o.k, o.h), fill = ld(o.t, mix(o.d, NIGHT, .76));
    return `<svg class="stp stpb" viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(${turn} 50 50)"><circle cx="50" cy="50" r="48.500" style="fill:${fill}"/><circle cx="50" cy="50" r="46" fill="none" style="stroke:${edge}" stroke-width="2"/><defs><path id="${id}t" d="M15.500 52A34.500 34.500 0 0 1 84.500 52"/></defs><text font-size="11.800" font-weight="700" letter-spacing=".9" style="font-family:var(--b);fill:${word}"><textPath href="#${id}t" startOffset="50%" text-anchor="middle">참 잘했어요</textPath></text><g style="fill:${edge}">${[-2, -1, 0, 1, 2].map(i => `<circle cx="${(50 + 38 * Math.sin(i * .3)).toFixed(1)}" cy="${(50 + 38 * Math.cos(i * .3)).toFixed(1)}" r="1.700"/>`).join('')}</g><g transform="translate(50 57) scale(.43)">${bodyArt(o, id)}${eyes(o, 'joy')}</g></g></svg>`;
  }
  const PART_ICON = { leg: 'leg', up: 'bell', core: 'core', cardio: 'cardio', flex: 'flex' };
  return { CH, cast, of, topOf, mix, ld, INK, NIGHT, scope, stamp, char, portrait, ITEM, slotOf, wearIcon, meet, sky, place, icon, acorn, paw, face, partIcon: p => icon(PART_ICON[p] || 'bell') };
})();
