{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = Art.icon;
const mem = { get(k) { try { return localStorage.getItem('fit-' + k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('fit-' + k) : localStorage.setItem('fit-' + k, v); } catch { } } };
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const TABS = [['today', 'sun', '오늘'], ['plan', 'bell', '운동하기'], ['log', 'cal', '기록'], ['shop', 'ticket', '쿠폰']];

const ui = { tab: 'today', sheet: null, party: null, me: null, cast: null, nick: '', shop: 'cp', month: null, mview: mem.get('mview') ? 'now' : null, day: null, wk: null, grow: null };
let mode = 'load', uid = null, C = null;

let sound = mem.get('mute') !== '1';

/* ---------- 말 다듬기 ---------- */
const charOf = w => (Art.CH[S.people[w]?.char] ? S.people[w].char : '');
/* 아직 고르지 않은 사람은 상대와 겹치지 않는 캐릭터로 잠시 보여 준다 */
const castOf = w => charOf(w) || [{ rabbit: 'gourd', bear: 'pebble' }[w], 'pebble', 'gourd'].find(k => k !== charOf(other(w)));
const nameOf = w => (S.people[w]?.name || '').trim() || (charOf(w) ? Art.CH[charOf(w)].name : w === ui.me ? '나' : '짝꿍');
const tint = k => Art.ld(Art.CH[k].t, Art.mix(Art.CH[k].d, Art.NIGHT, .72));
/* 산 것은 쿠폰과 같은 장부(tickets)에 kind 를 달아 적는다. 값이 0이면 처음부터 가진 것 */
const owns = (w, kind, id) => ((kind === 'bg' ? PLACES.find(p => p.id === id) : ITEMS[id])?.cost === 0) || S.tickets.some(t => t.by === w && t.kind === kind && t.item === id);
const SLOTS = ['head', 'face', 'neck', 'hand', 'feet'], itemOf = id => ITEMS[id] || HID[id];
function outfit(w) {
  const p = S.people[w] || {}, out = {};
  for (const s of SLOTS) { const id = p['w_' + s] ?? (s === 'head' && p.wear === 1 ? 'pin' : ''); if (id && Art.slotOf(id) === s && owns(w, 'item', id)) out[s] = id; }
  return out;
}
const bgOf = w => { const id = S.people[w]?.bg; return Math.max(0, PLACES.findIndex(p => p.id === (id && owns(w, 'bg', id) ? id : 'flower'))); };
const needCast = () => mode !== 'read' && !charOf(ui.me);
/* 두 사람이 고른 캐릭터의 색을 화면 전체에 입힌다 */
function dress() {
  const st = document.documentElement.style, me = ui.me || 'bear';
  for (const w of WHO) { Art.cast[w] = castOf(w); const o = Art.CH[Art.cast[w]], p = w === me ? '--me' : '--you'; for (const [k, v] of [['--' + w, o.d], [p, o.d], [p + 'C', o.c], [p + 'T', tint(Art.cast[w])], [p + 'K', Art.ld(o.k, o.h)]]) st.setProperty(k, v); }
}
/* 장소 이야기 속 {a} {b} 자리에 두 사람 이름을 넣는다. {a|이|가} 처럼 조사도 맞춘다 */
const tell = t => esc(t.replace(/\{([ab])(?:\|([^|}]*)\|([^}]*))?\}/g, (_, k, x, y) => { const n = nameOf(k === 'a' ? 'rabbit' : 'bear'); return x === undefined ? n : j(n, x, y); }));
const jong = s => { const c = s.charCodeAt(s.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 > 0 : false; };
const j = (s, a, b) => s + (jong(s) ? a : b);
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const dayText = s => { const d = toDate(s); return s === S.today ? '오늘' : s === addDays(S.today, -1) ? '어제' : `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`; };

/* ---------- 루틴 ---------- */
const norm = it => (Array.isArray(it) ? { ex: it[0], sets: it[1], n: it[2], kg: it[3] || 0 } : it);
const exOf = it => EX[it.ex] || { name: it.name || '운동', part: it.u === 'm' ? 'cardio' : PARTS[it.part] ? it.part : 'up', u: ['s', 'm'].includes(it.u) ? it.u : 'r', w: it.u === 'm' ? 0 : 1, tip: '' };
const unit = e => ({ s: '초', m: '분' }[e.u] || '회');
/* 분으로 재는 운동: 이름으로 종류를 짐작한다 (매달리기는 달리기가 아니다) */
const KIND = [['walk', /걷|산책|워킹/], ['run', /(^|[^매])달리|러닝|런닝|조깅/], ['bike', /자전거|사이클|스피닝/], ['swim', /수영/], ['hike', /등산|하이킹/], ['yoga', /요가|스트레칭|필라테스/]];
const actOf = n => (KIND.find(([, x]) => x.test(n)) || ['etc'])[0];
const byMin = n => actOf(n) !== 'etc' || /계단|줄넘기|테니스|배드민턴|탁구|축구|농구|골프|볼링|스키|클라이밍|로잉|댄스|에어로빅/.test(n);

const goalOf = w => S.people[w]?.goal || 3;

/* ---------- 소리 ---------- */
let ac = null;
function play(notes, type = 'sine') {
  if (!sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.();
    notes.forEach(([f, t, d]) => { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(.16, s + .015); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d + .03); });
  } catch { }
}
const SFX = { tap: () => play([[620, 0, .1], [930, .05, .12]]), ding: () => play([[880, 0, .25], [1174, .16, .4]]), win: () => play([[523, 0, .18], [659, .12, .18], [784, .24, .18], [1047, .36, .5]], 'triangle'), acorn: () => play([[988, 0, .1], [1319, .08, .35]], 'triangle') };

/* ---------- 알림 ---------- */
let toastT = 0, toastDo = null;
function toast(msg, label, fn, ms = 4200) {
  const t = $('#toast'); t.replaceChildren(); const s = document.createElement('span'); s.textContent = msg; t.append(s);
  toastDo = fn || null; if (label) { const b = document.createElement('button'); b.textContent = label; b.dataset.a = 'toast'; t.append(b); }
  t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, label ? 7000 : ms);
}
function note(msg) { const n = $('#note'); n.hidden = !msg; n.textContent = msg || ''; }

/* ---------- 작은 조각 ---------- */
const pf = (w, o) => Art.portrait(w, { wear: outfit(w), ...o }).replace('<svg ', '<svg class="pf" ');
const bar = (v, n) => `<div class="bar ${v >= n ? 'done' : ''}"><i style="width:${Math.min(100, v / n * 100)}%"></i></div>`;
const stepper = (field, val, label, d, lo, hi) => `<div class="step"><button class="rb" data-a="st|${field}|${-d}|${lo}|${hi}" aria-label="${label} 줄이기">${I('minus')}</button><b class="num">${val}</b><button class="rb" data-a="st|${field}|${d}|${lo}|${hi}" aria-label="${label} 늘리기">${I('plus')}</button></div>`;
const FEELS = { easy: '가뿐해요', ok: '딱 좋아요', hard: '힘들었어요' };
const onlyMine = w => `<small>${esc(nameOf(w))}의 기록은 ${esc(nameOf(w))}만 고치거나 지울 수 있어요.</small>`;
const isMine = w => { if (w === ui.me) return true; toast(`${nameOf(w)}의 기록은 ${nameOf(w)}만 고치거나 지울 수 있어요.`); return false; };
const feelBtns = v => `<div class="feel">${Object.entries(FEELS).map(([k, t]) => `<button class="${v === k ? 'on' : ''}" aria-pressed="${v === k}" data-a="set|feel|${k}">${Art.face(k)}${t}</button>`).join('')}</div>`;
const tog = (field, on, txt) => `<button class="tog" aria-pressed="${!!on}" data-a="flip|${field}"><i>${I('check')}</i><span>${txt}</span></button>`;
const head = (t, back) => `<div class="row between"><h2>${t}</h2><button class="rb" data-a="${back || 'close'}" aria-label="닫기">${I('x')}</button></div>`;

const logSum = l => l.kind === 'move' ? [`${l.min}분`, l.km ? `${l.km}km` : '', l.act === 'run' && l.km ? pace(l) : ''].filter(Boolean).join(' · ') : `${l.items.filter(i => i.done.length).length}가지 · ${setsOf(l)}세트${l.min ? ` · ${l.min}분` : ''}`;
const pace = l => { const s = Math.round(l.min * 60 / l.km); return `1km ${Math.floor(s / 60)}분 ${pad(s % 60)}초`; };

/* ---------- 소모 칼로리: 한 사람이 하루에 한 번 적는 값 ---------- */
const KMAX = 5000, kcalOf = (w, d) => S.kcal.find(x => x.who === w && x.date === d)?.kcal || 0;
/* 적다 만 숫자. 사람이나 날짜가 바뀌면 버린다 */
const kcKey = () => `${ui.me}-${S.today}`, kcDraft = () => (ui.kc?.k === kcKey() ? ui.kc.v : null);
const kcSay = () => { const v = Number(kcDraft() ?? kcalOf(ui.me, S.today)) || 0; return v > KMAX ? `하루 ${fmt(KMAX)}칼로리까지 적을 수 있어요.` : kcalAc(v) ? `${fmt(v)}칼로리면 도토리 ${kcalAc(v)}개예요.` : `100칼로리마다 도토리 ${RULE.kcal}개를 받아요.`; };
const kcCard = () => { const k = kcalOf(ui.me, S.today); return `<section class="card kc"><div class="row between"><h2><label for="f-kcal">오늘 소모 칼로리</label></h2>${kcalAc(k) ? `<b class="got num" aria-label="받은 도토리 ${kcalAc(k)}개">+${kcalAc(k)}${Art.acorn}</b>` : ''}</div><div class="row"><label class="nbox"><input type="text" inputmode="numeric" id="f-kcal" value="${k || ''}" maxlength="6" placeholder="0" autocomplete="off" enterkeyhint="done" aria-describedby="kcs"><span>kcal</span></label><button class="pill on" data-a="savekc">${k ? '고치기' : '저장'}</button></div><small id="kcs">${kcSay()}</small></section>`; };

/* ---------- 인증사진: 한 사람이 하루에 한 장 ---------- */
const pic = id => `src="${esc(Store.photoUrl(id))}" data-p="${esc(id)}" crossorigin="anonymous"`;
const shotOf = (w, d) => S.shots.find(x => x.who === w && x.date === d);
const shotsBy = w => S.shots.filter(x => x.who === w);
const hasShot = d => S.shots.some(x => x.date === d);
const shotImg = x => `<img ${pic(x.p)} alt="${esc(nameOf(x.who))}의 ${dayText(x.date)} 인증사진" loading="lazy">`;
const PHERR = { decode: '이 사진은 열 수 없어요. JPG나 PNG로 골라 주세요.', quota_or_state: '사진 저장 공간이 가득 찼어요. 오래된 사진을 지우면 다시 넣을 수 있어요.', rate_limited: '잠시 뒤에 다시 시도해 주세요.', too_large: '사진이 너무 커요.' };
const up = {};   /* 올리는 중인 사진: '사람-날짜' → { url, file, state } */
const camera = (d, txt, cls = '', swap) => `<label class="${cls}"><input type="file" accept="image/*" data-shot="${d}"${swap ? ' data-swap="1"' : ''}>${I(swap ? 'swap' : 'cam')}<span>${txt}</span></label>`;
const upTile = (u, k) => `<span class="ph ${u.state}"><img src="${u.url}" alt="올리는 사진">${u.state === 'up' ? '<i aria-label="올리는 중"></i>' : `<button class="again" data-a="shotagain|${k}">다시</button>`}</span>`;
function paintShots() {
  lastHtml = ''; render(); if (ui.sheet && ['dayp', 'photo'].includes(ui.sheet.t)) drawSheet();
  const b = $('#ph'); if (b && ui.party) b.innerHTML = partyShot();
}
async function putShot(file, d, swap) {
  if (!guard()) return; const w = ui.me, k = `${w}-${d}`, old = shotOf(w, d);
  if (old && !swap) { toast('사진은 하루에 한 장이에요. 바꾸려면 날짜를 눌러 ‘바꾸기’를 골라 주세요.'); return; }
  const u = up[k] = { file, d, swap, url: URL.createObjectURL(file), state: 'up' }; paintShots();
  try { const p = await Store.upload(file); if (up[k] !== u) { Store.dropPhoto(p); return; } delete up[k]; Store.set('shots/' + k, { who: w, date: d, p, at: Date.now() }); if (old) Store.dropPhoto(old.p); SFX.acorn(); }
  catch (e) { if (up[k] !== u) return; if (e?.code === 'decode') delete up[k]; else u.state = 'err'; toast(PHERR[e?.code] || '사진을 올리지 못했어요. 연결을 확인하고 다시 눌러 주세요.'); }
  paintShots();
}
const partyShot = () => { const { me, date } = ui.party, k = `${me}-${date}`, x = shotOf(me, date); return up[k] ? upTile(up[k], k) : x ? `<span class="ph">${shotImg(x)}</span><span class="sub">${dayText(date)}의 사진이에요.</span>` : camera(date, '오늘의 사진 한 장 남기기', 'phadd wide'); };
/* 사진첩의 작은 사진 */
const thumb = x => `<button class="th" data-a="sheet|photo|${x.who}|${x.date}">${shotImg(x)}<span class="num">${Number(x.date.slice(5, 7))}/${Number(x.date.slice(8))}</span></button>`;

/* ---------- 오늘 ---------- */
const lines = t => { if (t.length <= 9) return [t]; const c = [...t.matchAll(/ /g)].map(m => m.index).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0]; return c ? [t.slice(0, c), t.slice(c + 1)] : [t.slice(0, Math.ceil(t.length / 2)), t.slice(Math.ceil(t.length / 2))]; };
const bubble = (at, y0, t) => { const ls = lines(t), w = Math.max(64, Math.max(...ls.map(l => l.length)) * 15 + 28), h = 15 + ls.length * 20, x = Math.min(356 - w / 2, Math.max(4 + w / 2, at)), y = Math.max(y0, h + 57); return `<g style="fill:var(--card)"><rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="17"/><path d="M${at - 8} ${y - 2}h16L${at} ${y + 9}Z"/></g>${ls.map((l, i) => `<text x="${x}" y="${y - 12.5 - (ls.length - 1 - i) * 20}" text-anchor="middle" font-size="15" font-weight="600" style="font-family:var(--b);fill:var(--ink)">${esc(l)}</text>`).join('')}`; };
const isNight = () => { const h = new Date().getHours(); return h >= 19 || h < 6; };
/* 내가 왼쪽, 상대가 오른쪽. 화면 왼쪽·오른쪽 바탕색도 같은 순서다 */
function duo(poses, says = {}, tap) {
  const L = ui.me || 'bear', R = other(L), five = poses[L] === 'five' && poses[R] === 'five', [a, b] = five ? [116, 244] : [94, 266], k = 1.08, y = 296 - 90 * k;
  const one = (w, x, flip) => `<g data-a="hop|${w}" ${tap ? `role="button" tabindex="0" aria-label="${esc(nameOf(w))}, 오늘 한 운동 보기"` : ''} style="cursor:pointer" transform="translate(${x} ${y}) scale(${k})">${Art.char(w, { pose: poses[w], wear: outfit(w), flip, reach: five ? (180 - a) / k : 0 })}<rect x="-64" y="-72" width="128" height="168" fill="transparent"/></g>`;
  const say = (w, x) => (says[w] ? bubble(x, y + (Art.topOf(w, outfit(w)) + (poses[w] === 'sleep' ? 43 : 0)) * k - 13, says[w]) : '');
  return `<svg class="duo" viewBox="0 0 360 310" preserveAspectRatio="xMidYMax meet" role="${tap ? 'group' : 'img'}" aria-label="${esc(nameOf(L))}, ${esc(nameOf(R))}">${one(L, a)}${one(R, b, 1)}${say(L, a)}${say(R, b)}</svg>`;
}
const meet = quiet => Art.meet(bgOf(ui.me || 'bear'), castOf(ui.me || 'bear'), castOf(other(ui.me || 'bear')), isNight()) + (quiet ? '' : Art.sky(isNight()));
/* 한마디: 정해 둔 대사이거나 직접 쓴 말 */
const wordOf = c => CHEERS[c.kind] || (typeof c.text === 'string' ? c.text.trim().slice(0, 16) : '');
/* 이번 주 칸을 월별 달력으로 바꿔 보여 준다 */
function monthCard(me, you) {
  const nowM = S.today.slice(0, 7), mon = ui.mview === 'now' ? nowM : ui.mview, [y, m] = mon.split('-').map(Number), days = new Date(y, m, 0).getDate(), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, key = i => `${mon}-${pad(i)}`;
  const cnt = w => Array.from({ length: days }, (_, i) => C.days[key(i + 1)]?.[w]).filter(Boolean).length;
  return `<section class="card"><div class="row between"><h2>${y === toDate(S.today).getFullYear() ? '' : y + '년 '}${m}월</h2><button class="pill" data-a="mview">${I('cal')}주별로 보기</button></div>
<div class="row between"><button class="rb" data-a="mgo|-1" aria-label="지난달">${I('left')}</button><div class="row wrap" style="gap:2px 16px;justify-content:center">${[me, you].map(w => `<span class="row key">${Art.stamp(w)}${esc(nameOf(w))} <b class="num">${cnt(w)}일</b></span>`).join('')}</div><button class="rb" data-a="mgo|1" aria-label="다음 달" ${mon >= nowM ? 'disabled style="opacity:.35"' : ''}>${I('right')}</button></div>
<div class="calg">${ORDER.map(d => `<b>${DOW[d]}</b>`).join('')}${'<span></span>'.repeat(lead)}${Array.from({ length: days }, (_, i) => { const k = key(i + 1), d = C.days[k] || {}; return `<button data-a="sheet|dayp|${k}" ${k > S.today ? 'disabled' : ''} class="${hasShot(k) ? 'has ' : ''}${d.rabbit && d.bear ? 'both' : ''} ${k === S.today ? 't' : ''}" aria-label="${i + 1}일${WHO.filter(w => d[w]).map(w => ' ' + esc(nameOf(w)) + ' 운동').join('')}">${i + 1}<i>${WHO.map(w => (d[w] ? Art.stamp(w, { key: k }) : '')).join('')}</i></button>`; }).join('')}</div><small>날짜를 누르면 그날의 사진과 운동이 나와요. 작은 점은 사진이 있는 날, 칠해진 날은 둘 다 운동한 날이에요.</small></section>`;
}
function weekCard(me, you) {
  const t = S.today, dow = toDate(t).getDay(), W = C.weekInfo[C.nowWeek];
  return `<section class="card" id="c-week"><div class="row between"><h2>이번 주</h2><button class="pill" data-a="mview">${I('cal')}월별로 보기</button></div>
<div class="week"><span></span>${ORDER.map((d, i) => { const k = addDays(C.nowWeek, i); return `<button class="wday ${d === dow ? 't' : ''} ${hasShot(k) ? 'has' : ''}" data-a="sheet|dayp|${k}" ${k > t ? 'disabled' : ''} aria-label="${dayText(k)}${hasShot(k) ? ', 사진 있음' : ''}"><b>${DOW[d]}</b><span class="num">${toDate(k).getDate()}</span></button>`; }).join('')}${[me, you].map(w => pf(w) + ORDER.map((d, i) => { const k = addDays(C.nowWeek, i), on = C.days[k]?.[w]; return `<button class="pip ${w} ${on ? 'on' : ''}" data-a="sheet|dayp|${k}" ${k > t ? 'disabled' : ''} aria-label="${esc(nameOf(w))} ${DOW[d]}요일 ${on ? '운동함' : '기록 없음'}">${on ? Art.stamp(w, { key: k }) : ''}</button>`; }).join('')).join('')}</div>
<div class="row wrap" style="gap:4px 18px">${[me, you].map(w => `<span class="row key">${Art.stamp(w)}${esc(nameOf(w))} <b class="num">${W.cnt[w]}/${W.goal[w]}일</b></span>`).join('')}${C.streak ? `<span class="sub">${C.streak}주째 함께 달성</span>` : ''}</div><small>날짜를 누르면 그날의 사진과 운동이, 위의 캐릭터를 누르면 오늘 한 운동이 나와요.</small></section>`;
}
/* 현재 시간: 화면을 다시 그리지 않고 글자만 바꾼다 */
function tickClock() {
  const el = $('#clock'); if (!el) return; const n = new Date(), h = n.getHours(), v = `${pad(h)}:${pad(n.getMinutes())}`; if (el.dateTime === v) return;
  el.dateTime = v; el.innerHTML = `<small>${h < 12 ? '오전' : '오후'}</small>${h % 12 || 12}:${pad(n.getMinutes())}`;
}
/* 오늘 창의 한 사람 몫 */
const nowRow = w => {
  const t = S.today, D = C.days[t] || {};
  const ls = S.logs.filter(l => l.who === w && l.date === t).sort((a, b) => a.at - b.at), kc = kcalOf(w, t), say = ls.length || kc ? '' : '아직 기록이 없어요';
  return `<div class="now">${pf(w)}<div><b>${esc(nameOf(w))}${C.earn[t]?.[w] ? `<strong class="num">+${C.earn[t][w]}${Art.acorn}</strong>` : ''}</b>${say ? `<small>${esc(say)}</small>` : ''}${ls.map(l => `<span><em>${esc(l.title)}</em> <i>${esc(logSum(l))}</i></span>`).join('')}${kc ? `<span><em>소모 칼로리</em> <i>${fmt(kc)}kcal</i></span>` : ''}</div>${D[w] ? `<span class="spot" role="img" aria-label="참 잘했어요 도장">${Art.stamp(w, { big: 1, key: t })}</span>` : '<span class="spot none">도장<br>자리</span>'}</div>`;
}
function vToday() {
  const me = ui.me, you = other(me), t = S.today, D = C.days[t] || {}, both = D.rabbit && D.bear;
  const poses = { rabbit: both ? 'five' : D.rabbit ? 'walk' : 'sleep', bear: both ? 'five' : D.bear ? 'walk' : 'sleep' };
  const says = {};
  for (const w of WHO) { const c = S.cheers.filter(c => c.from === w && c.date === t && wordOf(c)).sort((a, b) => b.at - a.at)[0]; if (c) says[w] = wordOf(c); }


  return `<section class="hero">${meet(says[me] || says[you])}${duo(poses, says, 1)}
<header><div class="when"><time id="clock"></time><span>${toDate(t).getMonth() + 1}월 ${toDate(t).getDate()}일 ${DOW[toDate(t).getDay()]}요일</span></div><div class="row"><button class="word tap" data-a="sheet|word">${I('say')}오늘의 한마디</button><button class="me tap" data-a="sheet|who" aria-label="내 정보 열기, 지금은 ${esc(nameOf(me))}">${pf(me)}</button></div></header></section>
<div class="one">${ui.mview ? monthCard(me, you) : weekCard(me, you)}</div>`;
}
const logRow = l => `<button class="log" data-a="sheet|log|${esc(l.id)}">${pf(l.who)}<span><b>${esc(l.title)}</b><small>${esc(logSum(l))}${l.memo ? ` · ${esc(l.memo)}` : ''}</small></span></button>`;

/* ---------- 루틴 ---------- */
function vPlan() {
  const me = ui.me, d = toDate(S.today), draft = readDraft(), mine = S.logs.filter(l => l.who === me && l.date === S.today).sort((a, b) => a.at - b.at);
  const say = mine.length ? '오늘도 해냈다! 더 한 게 있으면 적어 줘.' : draft ? '적다 만 게 있어. 이어서 적을까?' : '오늘은 어떤 운동 했어?';
  return `<div class="title"><h1>운동하기</h1><p>${d.getMonth() + 1}월 ${d.getDate()}일 ${DOW[d.getDay()]}요일</p></div><div class="solo">
<div class="stage">${Art.portrait(me, { full: 1, pose: mine.length ? 'cheer' : 'squat', wear: outfit(me) })}<p>${say}</p></div>
<button class="big" data-a="sheet|entry">${I('edit')}${draft ? '이어서 입력하기' : mine.length ? '운동 더 입력하기' : '오늘의 운동 입력하기'}</button>
${mine.length ? `<section class="card"><h2>오늘 한 운동</h2><div>${mine.map(logRow).join('')}</div><small>누르면 고치거나 지울 수 있어요.</small></section>` : ''}
${kcCard()}
<p class="sub">아프거나 어지러우면 바로 멈춰요. 다쳤던 곳이 있거나 수술·출산 뒤 처음이라면, 강도를 올리기 전에 진료 때 먼저 물어보세요.</p></div>`;
}

/* ---------- 기록 ---------- */
function vLog() {
  const mon = ui.month || S.today.slice(0, 7), [y, m] = mon.split('-').map(Number), first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7;
  const ml = S.logs.filter(l => l.date.startsWith(mon)), dcount = w => new Set(ml.filter(l => l.who === w).map(l => l.date)).size;
  const bothDays = Object.entries(C.days).filter(([d, v]) => d.startsWith(mon) && v.rabbit && v.bear).length, km = ml.reduce((n, l) => n + (l.km || 0), 0);
  const sel = ui.day, list = S.logs.filter(l => l.date === sel).sort((a, b) => a.at - b.at);
  const wks = Array.from({ length: 8 }, (_, i) => addDays(C.nowWeek, (i - 7) * 7)), wi = ui.wk || C.nowWeek, info = k => C.weekInfo[k] || { cnt: { rabbit: 0, bear: 0 }, both: 0 };
  const album = S.shots.filter(x => x.date.startsWith(mon));
  const g = ui.grow || ui.me, growth = {};
  S.logs.filter(l => l.who === g).sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at).forEach(l => l.items.forEach(i => { if (i.done.length) (growth[i.ex] ||= []).push({ it: i, top: Math.max(...i.done) }); }));
  const gl = Object.values(growth).filter(a => a.length > 1).sort((a, b) => b.length - a.length).slice(0, 8);
  const wd = k => { const d = toDate(k); return `${d.getMonth() + 1}/${d.getDate()}`; };
  return `<div class="title row between"><h1>둘의 기록</h1><button class="pill" data-a="excel">${I('down')}엑셀로 받기</button></div><div class="cols ${sel ? '' : 'nosel'}">
<section class="card"><div class="row between"><button class="rb" data-a="month|-1" aria-label="지난달">${I('left')}</button><h2>${y}년 ${m}월</h2><button class="rb" data-a="month|1" aria-label="다음 달" ${mon >= S.today.slice(0, 7) ? 'disabled style="opacity:.35"' : ''}>${I('right')}</button></div>
<div class="calg">${ORDER.map(d => `<b>${DOW[d]}</b>`).join('')}${'<span></span>'.repeat(lead)}${Array.from({ length: days }, (_, i) => { const k = `${mon}-${pad(i + 1)}`, d = C.days[k] || {}; return `<button class="${d.rabbit && d.bear ? 'both' : ''} ${k === S.today ? 't' : ''} ${k === sel ? 'sel' : ''}" ${k > S.today ? 'disabled' : ''} data-a="day|${k}" aria-label="${i + 1}일${d.rabbit ? ' ' + esc(nameOf('rabbit')) + ' 운동' : ''}${d.bear ? ' ' + esc(nameOf('bear')) + ' 운동' : ''}">${i + 1}<i>${WHO.map(w => (d[w] ? Art.stamp(w, { key: k }) : '')).join('')}</i></button>`; }).join('')}</div>
<div class="row wrap sub" style="gap:4px 16px">${WHO.map(w => `<span class="row key">${Art.stamp(w)}${esc(nameOf(w))}</span>`).join('')}<span>칠해진 날은 둘 다 한 날</span></div><small>날짜를 누르면 그날 기록이 나와요.</small></section>
${sel ? `<section class="card"><div class="row between"><h2>${dayText(sel)}</h2><button class="pill" data-a="sheet|entry||${sel}">${I('plus')}이날 추가</button></div>${list.length ? `<div>${list.map(logRow).join('')}</div>` : '<div class="empty">이날은 푹 쉬었어요.</div>'}</section>` : ''}
<section class="card wide"><div class="row between"><h2>${m}월 사진첩</h2>${album.length ? `<span class="sub">${album.length}장</span>` : ''}</div>${album.length ? `<div class="album">${album.map(x => thumb(x).replace('class="th"', '').replace('</button>', `<i>${Art.stamp(x.who)}</i></button>`)).join('')}</div>` : '<div class="empty">하루 한 장씩 남기면 여기에 모여요.</div>'}</section>
<section class="card"><h2>${m}월 한눈에</h2><div class="stats">${WHO.map(w => `<div><b>${dcount(w)}일</b><span>${esc(nameOf(w))}</span></div>`).join('')}<div><b>${bothDays}일</b><span>함께한 날</span></div></div>${km ? `<p class="sub" style="text-align:center">둘이 합쳐 ${Math.round(km * 10) / 10}km를 걷고 달렸어요.</p>` : ''}</section>
<section class="card"><div class="row between"><h2>8주 흐름</h2><span class="sub">주마다 운동한 날</span></div><div class="chart">${wks.map(k => `<button class="${k === wi ? 'on' : ''}" data-a="wk|${k}" aria-label="${wd(k)} 주, ${esc(nameOf('rabbit'))} ${info(k).cnt.rabbit}일, ${esc(nameOf('bear'))} ${info(k).cnt.bear}일">${WHO.map(w => `<i class="${w}" style="height:${info(k).cnt[w] / 7 * 100}%"></i>`).join('')}</button>`).join('')}</div><div class="xl">${wks.map(k => `<span>${wd(k)}</span>`).join('')}</div><div class="row wrap" style="gap:4px 16px"><span class="sub">${wd(wi)} 주</span>${WHO.map(w => `<span class="row" style="gap:6px"><i class="dot ${w}"></i>${esc(nameOf(w))} ${info(wi).cnt[w]}일</span>`).join('')}</div></section>
<section class="card wide"><div class="row between wrap"><h2>얼마나 늘었나</h2><div class="row">${[ui.me, other(ui.me)].map(w => `<button class="pill ${g === w ? 'on' : ''}" data-a="grow|${w}">${esc(nameOf(w))}</button>`).join('')}</div></div>${gl.length ? `<div>${gl.map(a => { const e = exOf(a[0].it), z = a[a.length - 1], f = a[0]; return `<div class="gr"><span>${esc(e.name)} <small>${a.length}번</small></span><b>${f.top}${unit(e)} → ${z.top}${unit(e)}${z.it.kg ? ` · ${f.it.kg} → ${z.it.kg}kg` : ''}</b></div>`; }).join('')}</div>` : '<div class="empty">같은 운동을 두 번 기록하면 처음과 지금을 나란히 보여 줘요.</div>'}</section></div>`;
}

/* ---------- 쿠폰 ---------- */
function coupons() {
  const out = {}; for (const [id, c] of Object.entries(COUPONS)) out[id] = { ...c, id };
  for (const [id, c] of Object.entries(S.coupons)) out[id] = { ...(out[id] || {}), ...c, id };
  return Object.values(out).filter(c => !c.gone).map(c => ({ ...c, cost: Math.max(0, Number(c.cost) || 0) })).sort((a, b) => a.cost - b.cost);
}
function vShop() {
  const me = ui.me, you = other(me), tab = ui.shop;
  return `<div class="title"><h1>도토리 가게</h1><p>운동해서 모은 도토리로 쿠폰과 소품, 배경을 사요.</p></div><div class="wallet">${[me, you].map(w => `<div>${pf(w)}<span><small>${esc(nameOf(w))}</small><b>${Art.acorn}${fmt(C.ac[w])}</b></span></div>`).join('')}</div>
<div class="seg shop" role="group" aria-label="무엇을 볼까요">${[['cp', '쿠폰'], ['item', '소품'], ['bg', '배경']].map(([k, t]) => `<button aria-pressed="${tab === k}" data-a="shop|${k}">${t}</button>`).join('')}</div>${{ item: shopItems, bg: shopBgs, cp: shopCoupons }[tab](me, you)}`;
}
const price = n => `<span class="num">${Art.acorn}${n}</span>`;
function shopItems(me) {
  const on = outfit(me), worn = Object.values(on), count = Object.keys(ITEMS).filter(id => owns(me, 'item', id)).length;
  return `<div class="cols"><section class="stage wide">${Art.portrait(me, { full: 1, pose: 'stand', wear: on })}<div><p>${worn.length ? worn.map(id => itemOf(id).name).join(', ') : '오늘은 뭘 입어 볼까?'}</p><small>소품 ${count}/${Object.keys(ITEMS).length}개, 숨은 소품 ${HIDDEN.filter(h => owns(me, 'item', h.id)).length}/${HIDDEN.length}개</small>${worn.length ? '<button class="pill" data-a="undress">모두 벗기</button>' : ''}</div></section>
${hidCard(me, worn)}
${THEMES.map(t => `<section class="card"><div class="row between"><h2>${t.name}</h2><span class="sub">${t.items.filter(([id]) => owns(me, 'item', id)).length}/${t.items.length}</span></div><div class="its">${t.items.map(([id, name, cost]) => { const mine = owns(me, 'item', id), w = worn.includes(id); return `<button class="${w ? 'on' : mine ? 'mine' : ''}" data-a="item|${id}" ${mine ? `aria-pressed="${w}"` : ''} aria-label="${name}${mine ? (w ? ', 입는 중' : ', 가진 것') : `, 도토리 ${cost}개`}"><i>${Art.wearIcon(id)}</i>${mine ? `<span>${w ? '입는 중' : '입기'}</span>` : price(cost)}</button>`; }).join('')}</div></section>`).join('')}</div>`;
}
/* 숨은 소품: 찾기 전에는 물음표만 보이고, 누르면 힌트가 나온다 */
function hidCard(me, worn) {
  const got = HIDDEN.filter(h => owns(me, 'item', h.id)).length;
  return `<section class="card wide hid"><div class="row between"><h2>숨은 소품</h2><span class="sub">${got}/${HIDDEN.length}</span></div><div class="its">${HIDDEN.map((h, i) => { const mine = owns(me, 'item', h.id), w = worn.includes(h.id); return mine ? `<button class="${w ? 'on' : 'mine'}" data-a="item|${h.id}" aria-pressed="${w}" aria-label="${h.name}, ${w ? '입는 중' : '찾은 것'}"><i>${Art.wearIcon(h.id)}</i><span>${w ? '입는 중' : '입기'}</span></button>` : `<button class="q" data-a="sheet|hint|${h.id}" aria-label="${i + 1}번째 숨은 소품, 힌트 보기"><i><b>?</b></i><span>힌트</span></button>`; }).join('')}</div><small>살 수 없는 소품이에요. 조건을 채우면 깜짝 선물로 나와요.</small></section>`;
}
function shopBgs(me, you) {
  const now = bgOf(me);
  return `<p class="sub" style="margin:0 4px 12px">내 폰의 오늘 탭 배경이 바뀌어요.</p><div class="bgs">${PLACES.map((p, i) => { const mine = owns(me, 'bg', p.id); return `<button class="${i === now ? 'on' : ''}" data-a="${mine && i !== now ? 'setbg' : 'sheet|bg'}|${p.id}" aria-label="${p.name}${i === now ? ', 쓰는 중' : mine ? ', 가진 것' : `, 도토리 ${p.cost}개`}">${Art.meet(i, castOf(me), castOf(you))}<span class="row between"><b>${p.name}</b>${i === now ? '<small>쓰는 중</small>' : mine ? '<small>쓰기</small>' : price(p.cost)}</span></button>`; }).join('')}</div>`;
}
function shopCoupons(me, you) {
  const cps = S.tickets.filter(t => !t.kind), A = C.ac[me], mine = cps.filter(t => t.by === me && !t.used).sort((a, b) => b.at - a.at), yours = cps.filter(t => t.by === you && !t.used), used = cps.filter(t => t.used).sort((a, b) => (b.used > a.used ? 1 : -1)).slice(0, 6);
  return `<div class="cols"><section class="card"><h2>내가 가진 쿠폰</h2>${mine.length ? mine.map(t => `<div class="cp mine"><b>${esc(t.name)}</b><button class="pill" data-a="use|${esc(t.id)}">쓰기</button></div>`).join('') : '<div class="empty">아직 없어요. 아래에서 골라 보세요.</div>'}${yours.length ? `<small>${esc(j(nameOf(you), '은', '는'))} ${yours.map(t => `‘${esc(t.name)}’`).join(', ')} 쿠폰을 쥐고 있어요.</small>` : ''}</section>
<section class="card"><div class="row between"><h2>쿠폰 고르기</h2><button class="rb" data-a="sheet|coupon|new" aria-label="쿠폰 직접 만들기">${I('plus')}</button></div>${coupons().map(c => `<div class="cp"><button data-a="sheet|coupon|${esc(c.id)}" style="text-align:left" aria-label="${esc(c.name)} 고치기"><b>${esc(c.name)}</b></button><button class="pill" data-a="buy|${esc(c.id)}" ${A < c.cost ? 'disabled' : ''} aria-label="도토리 ${c.cost}개로 사기">${Art.acorn}${c.cost}</button></div>`).join('')}<small>이름을 누르면 내용과 값을 바꿀 수 있어요.</small></section>
<section class="card"><h2>도토리 모으는 법</h2><div class="gr"><span>운동한 날</span><b>+${RULE.day}</b></div><div class="gr"><span>운동한 만큼 <small>세트와 시간이 많을수록</small></span><b>+1~${RULE.more}</b></div><div class="gr"><span>소모 칼로리 100마다</span><b>+${RULE.kcal}</b></div><div class="gr"><span>인증사진을 남긴 날</span><b>+${RULE.photo}</b></div><div class="gr"><span>같은 날 둘 다 하면</span><b>+${RULE.both}씩</b></div></section>
${used.length ? `<section class="card"><h2>다 쓴 쿠폰</h2><div>${used.map(t => `<div class="gr"><span>${esc(t.name)}</span><small>${esc(nameOf(t.by))} · ${isNaN(toDate(t.used)) ? '' : dayText(t.used)}</small></div>`).join('')}</div></section>` : ''}</div>`;
}

/* ---------- 시트 ---------- */
/* 숫자를 바로 적는 칸 */
const LIM = { sets: [1, 10], n: [1, 300], kg: [0, 300], min: [1, 600], km: [0, 300] };
const box = (k, f, v, u) => `<label class="nbox"><input type="text" inputmode="${f === 'kg' || f === 'km' ? 'decimal' : 'numeric'}" id="n-${k}-${f}" data-num="${k}|${f}" value="${v}" maxlength="5" autocomplete="off"><span>${u}</span></label>`;
const itemBox = (it, k) => { const e = exOf(it); return `<div class="ed"><div class="row between"><h3>${esc(e.name)}</h3><div class="row" style="gap:4px"><button class="rb" data-a="rmex|${k}" aria-label="${esc(e.name)} 빼기">${I('x')}</button></div></div><div class="three">${it.u === 'm' ? box(k, 'min', it.min, '분') + box(k, 'km', it.km || 0, 'km') : `${box(k, 'sets', it.sets, '세트')}${box(k, 'n', it.n, unit(e))}${e.u === 's' ? '' : box(k, 'kg', it.kg || 0, 'kg')}`}</div></div>`; };
/* 내 운동 버튼: 사람마다 따로. 아직 손대지 않았으면 처음 목록을 보여 주고, 등록하거나 지우는 순간부터 그 사람 목록이 된다 */
const PICKS = ['걷기', '달리기', '스쿼트', '글루트 브릿지', '무릎 푸시업', '덤벨 로우', '플랭크'];
function picks(w = ui.me) {
  const m = S.people[w]?.moves;
  if (Array.isArray(m)) return m.filter(x => x && typeof x.n === 'string' && x.n.trim()).slice(0, 40).map(x => ({ n: x.n.slice(0, 16), u: ['r', 's', 'm'].includes(x.u) ? x.u : 'r', ex: String(x.ex || '') }));
  const k = known().all; return PICKS.map(n => ({ n, u: k.get(n).u, ex: k.get(n).ex }));
}
const savePicks = a => Store.patch('people/' + ui.me, { moves: a });
const holds = (s, n) => s.items.findIndex(it => exOf(it).name === n);
const pickBlock = s => `<div class="fl"><span>${esc(nameOf(ui.me))}의 운동 버튼 · 누르면 아래에 담겨요</span><div class="tiles">${picks().map(({ n }) => { const on = holds(s, n) >= 0; return `<div class="tile ${on ? 'on' : ''}"><button data-a="pick|${esc(n)}" aria-pressed="${on}">${on ? I('check') : ''}<span>${esc(n)}</span></button><button class="tx" data-a="unpick|${esc(n)}" aria-label="${esc(n)} 버튼 지우기"><i>${I('x')}</i></button></div>`; }).join('')}<button class="tile add" data-a="regopen" aria-expanded="${!!s.reg}">${I(s.reg ? 'up' : 'plus')}<span>${s.reg ? '등록 닫기' : '운동 등록'}</span></button></div></div>`
  + (s.reg ? `<div class="addx"><label for="f-cname">등록할 운동 이름<input type="text" id="f-cname" data-f="cname" maxlength="16" value="${esc(s.cname)}" placeholder="케틀벨 스윙, 실내 자전거" autocomplete="off" enterkeyhint="done"></label><div class="row"><div class="seg" role="group" aria-label="세는 방법">${[['r', '횟수'], ['s', '초'], ['m', '분']].map(([k, t]) => `<button aria-pressed="${s.u === k}" data-a="unit|${k}">${t}</button>`).join('')}</div><button class="pill on grow" data-a="register">${I('plus')}등록</button></div><div class="chips sug" id="sug">${sugHtml(s)}</div></div>` : '')
  + (s.items.length ? '<div class="fl"><span>담은 운동</span></div>' : '');
/* 쓰던 입력은 오늘 하루 이 폰에 남겨 둔다 */
function readDraft() { let d; try { d = JSON.parse(mem.get('draft')); } catch { } if (!d) return null; if (d.date !== S.today) { mem.set('draft', null); return null; } return d.who === ui.me && d.items?.length ? d : null; }
function keepDraft() { const s = ui.sheet; if (s?.t !== 'entry' || s.date !== S.today || s.back) return; mem.set('draft', s.items.length ? JSON.stringify({ ...s, t: undefined, who: ui.me }) : null); }
/* 입력한 운동 → 기록. 세트 운동은 한 건으로 묶고, 분으로 잰 운동은 하나씩 남긴다 */
/* 저절로 붙은 제목이면 남은 운동에 맞춰 다시 붙인다 */
const retitle = (l, items) => (l.items.length && items.length && l.title === autoName(l.items) ? autoName(items) : l.title);
const autoName = a => exOf(a[0]).name + (a.length > 1 ? ` 외 ${a.length - 1}가지` : '');
function toLogs(items, b) {
  const st = items.filter(i => i.u !== 'm'), out = [], same = { date: b.date, feel: b.feel };
  if (st.length) out.push({ ...same, kind: 'routine', title: autoName(st), min: 0, memo: '', items: st.map(i => { const e = exOf(i); return { ex: i.ex, name: e.name, u: e.u, part: e.part, kg: i.kg || 0, n: i.n, sets: i.all || i.sets, done: i.done || Array(i.sets).fill(i.n) }; }) });
  items.filter(i => i.u === 'm').forEach(i => out.push({ ...same, kind: 'move', act: actOf(i.name), title: i.name, min: i.min, km: i.km || 0, memo: '', items: [] }));
  out[0].memo = b.memo || ''; return out;
}
function lastWork() {
  const ls = S.logs.filter(l => l.who === ui.me && l.date < S.today), day = ls.reduce((m, l) => (l.date > m ? l.date : m), ''); if (!day) return null;
  return { day, items: ls.filter(l => l.date === day).sort((a, b) => a.at - b.at).flatMap(l => (l.kind === 'move' ? [{ ex: 'act', name: l.title, u: 'm', min: l.min, km: l.km }] : l.items.filter(i => i.done.length).map(i => ({ ex: i.ex, sets: i.done.length, n: Math.max(...i.done), kg: i.kg, ...(EX[i.ex] ? {} : { name: exOf(i).name, u: exOf(i).u }) })))) };
}
/* 전에 적은 운동과 사전에서 이름을 찾아 추천한다 */
function known() {
  const out = new Map(); const add = (ex, name, u) => { if (name && !out.has(name)) out.set(name, { ex, u }); };
  WHO.forEach(w => (Array.isArray(S.people[w]?.moves) ? S.people[w].moves : []).forEach(x => x && typeof x.n === 'string' && add(String(x.ex || 'my-' + x.n), x.n.slice(0, 16), ['r', 's', 'm'].includes(x.u) ? x.u : 'r')));
  S.logs.forEach(l => (l.kind === 'move' ? add('act', l.title, 'm') : l.items.forEach(i => add(i.ex, exOf(i).name, exOf(i).u))));
  Object.entries(ACTS).forEach(([k, v]) => k !== 'etc' && add('act', v, 'm')); Object.entries(EX).forEach(([k, e]) => add(k, e.name, e.u)); return { all: out };
}
const squash = t => t.replace(/\s+/g, '').toLowerCase();
function sugHtml(s) {
  const q = squash(s.cname), have = new Set(picks().map(x => x.n)); if (!q) return '';
  return [...known().all.keys()].filter(n => !have.has(n) && squash(n).includes(q)).slice(0, 6).map(n => `<button class="pill" data-a="regknown|${esc(n)}">${esc(n)}</button>`).join('');
}
const casts = on => `<div class="casts">${Object.entries(Art.CH).map(([k, o]) => { const gone = charOf(other(ui.me)) === k; return `<button class="${on === k ? 'on' : ''}" aria-pressed="${on === k}" style="--t:${tint(k)}" data-a="cast|${k}" ${gone ? `disabled aria-label="${o.name}, 짝꿍이 골랐어요"` : ''}>${Art.portrait(k)}${gone ? '짝꿍' : o.name}</button>`; }).join('')}</div>`;
const SHEET = {
  who(s) {
    return head('내 정보') + `<label for="f-name">이름이나 애칭<input type="text" id="f-name" data-f="name" maxlength="8" value="${esc(s.name)}" placeholder="${esc(Art.CH[castOf(ui.me)].name)}" autocomplete="off"></label>
<div class="fl">캐릭터${casts(castOf(ui.me))}</div>
<div class="row wrap between"><span>일주일 목표</span>${stepper('goal', goalOf(ui.me) + '일', '목표', 1, 1, 7)}</div>${tog('sound', sound, '효과음 켜기')}<button class="big" data-a="savewho">저장</button>
<div class="chips"><button class="pill" data-a="mycode">내 코드 보기</button><button class="pill" data-a="invite">${I('swap')}앱 링크 복사</button><button class="pill" data-a="logout">로그아웃</button></div>${Web.card()}`;
  },
  word(s) {
    return head('오늘의 한마디') + `<p class="sub">고르면 ${esc(j(nameOf(ui.me), '이', '가'))} 말해요. ${esc(nameOf(other(ui.me)))} 화면에도 오늘 하루 떠 있어요.</p><div class="cheers">${Object.entries(CHEERS).map(([k, v]) => `<button class="pill" data-a="cheer|${k}">${v}</button>`).join('')}</div>
<label for="f-own">직접 쓰기<input type="text" id="f-own" data-f="own" maxlength="16" value="${esc(s.own)}" placeholder="저녁은 내가 할게" autocomplete="off" enterkeyhint="send"></label><button class="big" data-a="cheer|own">${I('say')}말하기</button>`;
  },
  now(s) {
    const D = C.days[S.today] || {}, used = S.tickets.filter(x => !x.kind && x.used && x.used >= addDays(S.today, -1)).sort((a, b) => b.at - a.at).slice(0, 2);
    return head('오늘') + [s.w, other(s.w)].map(nowRow).join('') + (D.rabbit && D.bear ? `<small>둘 다 운동해서 하이파이브 도토리 ${RULE.both}개씩 더 받았어요.</small>` : '') + used.map(x => `<small>${esc(j(nameOf(x.by), '이', '가'))} ‘${esc(x.name)}’ 쿠폰을 썼어요.</small>`).join('');
  },
  entry(s) {
    const last = lastWork(), full = s.items.length > 0;
    return head(s.date === S.today ? '오늘의 운동 입력하기' : `${dayText(s.date)} 운동`) + (full || !last ? '' : `<button class="pill" data-a="load">${I('swap')}지난번 운동 그대로 담기</button>`)
      + pickBlock(s) + s.items.map(itemBox).join('')
      + (full ? `<div class="fl">어땠어요?${feelBtns(s.feel)}</div>${tog('together', s.together, `${esc(nameOf(other(ui.me)))}도 똑같이 했어요`)}
<label for="f-memo">한 줄 남기기<input type="text" id="f-memo" data-f="memo" maxlength="60" value="${esc(s.memo)}" placeholder="무릎이 덜 아팠다, 노래가 좋았다"></label>
<div class="row"><button class="pill" data-a="wipe">${I('trash')}비우기</button><button class="big grow" data-a="saveentry">${I('check')}저장하기</button></div>` : '');
  },
  log(s) {
    const l = S.logs.find(x => x.id === s.id); if (!l) return head('지워진 기록이에요');
    if (l.who !== ui.me) return head(esc(l.title)) + `<div class="row">${pf(l.who).replace('class="pf"', 'style="width:44px;height:44px"')}<span>${esc(nameOf(l.who))} · ${dayText(l.date)} · ${esc(logSum(l))}</span></div>${l.items.some(i => i.done.length) ? `<div>${l.items.filter(i => i.done.length).map(i => `<div class="ro"><b>${esc(exOf(i).name)}</b><span>${Math.max(...i.done)}${unit(exOf(i))} · ${i.done.length}세트${i.kg ? ` · ${i.kg}kg` : ''}</span></div>`).join('')}</div>` : ''}${FEELS[l.feel] ? `<div class="row key">${Art.face(l.feel)}${FEELS[l.feel]}</div>` : ''}${l.memo ? `<p>“${esc(l.memo)}”</p>` : ''}${onlyMine(l.who)}`;
    return head(esc(l.title)) + `<div class="row">${pf(l.who).replace('class="pf"', 'style="width:44px;height:44px"')}<span>${esc(nameOf(l.who))} · ${esc(logSum(l))}</span></div>
${(s.items || []).map(itemBox).join('')}
${l.kind === 'move' ? `<div class="fl">시간${stepper('min', s.min + '분', '시간', 5, 5, 600)}</div>${KM_ACTS.includes(l.act) ? `<div class="fl">거리${stepper('km', s.km ? s.km + 'km' : '-', '거리', .5, 0, 200)}</div>` : ''}` : ''}
${feelBtns(s.feel)}<label for="f-date2">날짜<input type="date" id="f-date2" data-f="date" value="${s.date}" max="${S.today}"></label><label for="f-memo3">한 줄<input type="text" id="f-memo3" data-f="memo" maxlength="60" value="${esc(s.memo)}"></label>
<div class="row"><button class="pill" data-a="dellog|${esc(l.id)}">${I('trash')}지우기</button><button class="big grow" data-a="savelog">저장</button></div>`;
  },
  coupon(s) {
    return head(s.id === 'new' ? '쿠폰 만들기' : '쿠폰 고치기') + `<label for="f-cp">무엇을 부탁할까요?<input type="text" id="f-cp" data-f="name" maxlength="24" value="${esc(s.name)}" placeholder="커피 내려주기"></label><div class="fl">도토리${stepper('cost', s.cost + '개', '값', 10, 10, 900)}</div><div class="row">${s.id !== 'new' ? `<button class="pill" data-a="delcp">${I('trash')}지우기</button>` : ''}<button class="big grow" data-a="savecp">저장</button></div>`;
  },
  /* 그날 보기: 두 사람의 사진 한 장씩과 그날 한 운동 */
  dayp(s) {
    const d = s.d, go = (n, ic, t) => { const k = addDays(d, n); return `<button class="rb" ${k > S.today ? 'disabled style="opacity:.3"' : `data-a="sheet|dayp|${k}"`} aria-label="${t}">${I(ic)}</button>`; };
    /* 한 사람이 한 줄: 이름, 사진, 그날 한 운동. 내가 왼쪽, 짝꿍이 오른쪽 */
    const side = w => {
      const k = `${w}-${d}`, me = w === ui.me, u = me && up[k], x = shotOf(w, d), mine = me && Store.photos(), ls = S.logs.filter(l => l.who === w && l.date === d).sort((a, b) => a.at - b.at), kc = kcalOf(w, d);
      const photo = u ? upTile(u, k) : x ? `<button data-a="sheet|photo|${w}|${d}" aria-label="크게 보기">${shotImg(x)}</button>${mine ? `<div class="tools">${camera(d, '바꾸기', 'pill chg', 1)}<button class="rb" data-a="delshot|${d}" aria-label="사진 지우기">${I('trash')}</button></div>` : ''}` : mine ? camera(d, '사진 넣기', 'phadd') : '<span class="noph">사진이 없어요</span>';
      return `<section class="side ${me ? '' : 'you'}" aria-label="${esc(nameOf(w))}"><div class="row key">${Art.stamp(w, { key: d })}<b>${esc(nameOf(w))}</b></div><div class="frame">${photo}</div>${ls.length ? `<div class="dls">${ls.map(l => `<button data-a="sheet|log|${esc(l.id)}"><b>${esc(l.title)}</b><small>${logSum(l).split(' · ').map(x => `<i>${esc(x)}</i>`).join(' · ')}</small>${l.memo ? `<small>“${esc(l.memo)}”</small>` : ''}</button>`).join('')}</div>` : '<p class="noph">운동 기록이 없어요</p>'}${kc ? `<p class="kcl"><span>소모 칼로리</span> <b class="num">${fmt(kc)}kcal</b></p>` : ''}</section>`;
    };
    return `<div class="row between">${go(-1, 'left', '하루 전')}<h2>${dayText(d)}</h2><div class="row" style="gap:6px">${go(1, 'right', '하루 뒤')}<button class="rb" data-a="close" aria-label="닫기">${I('x')}</button></div></div><div class="sides">${side(ui.me)}${side(other(ui.me))}</div>`;
  },
  photo(s) {
    const x = shotOf(s.w, s.d); if (!x) return head('지워진 사진이에요');
    const a = shotsBy(s.w), k = a.indexOf(x), btn = (n, ic, t) => `<button class="rb" ${a[k + n] ? `data-a="sheet|photo|${s.w}|${a[k + n].date}"` : 'disabled style="opacity:.3"'} aria-label="${t}">${I(ic)}</button>`;
    return head(`${esc(nameOf(s.w))}의 사진첩`) + `<div class="show"><div class="pol">${shotImg(x)}<b>${dayText(x.date)}</b><small>${esc(S.logs.filter(l => l.who === s.w && l.date === s.d).map(l => l.title).join(', ')) || '사진만 남긴 날'}</small><span class="stk">${Art.stamp(s.w, { big: 1, key: s.d })}</span></div></div><div class="row between">${btn(-1, 'left', '더 최근 사진')}<button class="pill" data-a="sheet|dayp|${s.d}">이날 보기</button>${btn(1, 'right', '더 지난 사진')}</div>`;
  },
  item(s) {
    const t = ITEMS[s.id], me = ui.me, lack = t.cost - C.ac[me], on = { ...outfit(me), [Art.slotOf(s.id)]: s.id };
    return head(t.name) + `<div class="prev" style="--t:${tint(castOf(me))}">${Art.portrait(me, { full: 1, wear: on })}</div><div class="row between"><span class="sub">${t.theme} 테마</span><span class="row num" style="gap:5px">내 도토리 ${Art.acorn}${fmt(C.ac[me])}</span></div><button class="big" data-a="buyit|item|${s.id}" ${lack > 0 ? 'disabled' : ''}>${Art.acorn}${t.cost}개로 사기</button>${lack > 0 ? `<small style="text-align:center">도토리 ${lack}개만 더 모으면 살 수 있어요.</small>` : ''}`;
  },
  hint(s) {
    const h = HID[s.id]; return head('아직 못 찾은 소품') + `<div class="qbox"><b>?</b><p>${h.hint}</p></div><small style="text-align:center">조건은 찾은 뒤에 알려 드려요.</small>`;
  },
  found(s) {
    const h = HID[s.id], me = ui.me, on = { ...outfit(me), [Art.slotOf(s.id)]: s.id };
    return `<div class="row between"><h2>숨은 소품을 찾았어요!</h2><button class="rb" data-a="close" aria-label="닫기">${I('x')}</button></div><div class="prev found" style="--t:${tint(castOf(me))}">${Art.portrait(me, { full: 1, pose: 'cheer', wear: on })}<b>${h.name}</b><small>${h.how}</small></div><div class="row"><button class="pill" data-a="close">나중에</button><button class="big grow" data-a="wearit|${s.id}">바로 입기</button></div>`;
  },
  bg(s) {
    const i = PLACES.findIndex(p => p.id === s.id), p = PLACES[i], me = ui.me, mine = owns(me, 'bg', s.id), lack = p.cost - C.ac[me];
    return { cls: 'post', html: `<div class="pic">${Art.meet(i, castOf(me), castOf(other(me)), isNight())}${duo({ rabbit: 'cheer', bear: 'cheer' })}</div><div class="in"><h2>${p.name}</h2><p>${tell(p.say)}</p>${mine ? `<button class="big" data-a="setbg|${s.id}">이 배경 쓰기</button>` : `<button class="big" data-a="buyit|bg|${s.id}" ${lack > 0 ? 'disabled' : ''}>${Art.acorn}${p.cost}개로 사기</button>${lack > 0 ? `<small>도토리 ${lack}개만 더 모으면 살 수 있어요.</small>` : ''}`}<button class="pill" data-a="close">닫기</button></div>` };
  }
};
const INIT = {
  who: () => ({ name: S.people[ui.me]?.name || '' }), word: () => ({ own: '' }), now: w => ({ w }), item: id => ({ id }), bg: id => ({ id }), hint: id => ({ id }), found: id => ({ id }),
  entry: (_, date) => {
    const d = !date && readDraft(); if (d) return { ...d };
    return { date: date || S.today, back: !!date && date !== S.today, items: [], reg: false, cname: '', u: 'r', ut: false, feel: 'ok', memo: '', together: false };
  },
  log: id => { const l = S.logs.find(x => x.id === id) || {}; return { id, min: l.min || 0, km: l.km || 0, feel: l.feel || 'ok', memo: l.memo || '', date: l.date, items: (l.items || []).filter(i => i.done.length).map(i => ({ ...i, sets: i.done.length, n: Math.max(...i.done), was: i })) }; },
  dayp: d => ({ d }), photo: (w, d) => ({ w, d }),
  coupon: id => { const c = coupons().find(x => x.id === id); return { id, name: c?.name || '', cost: c?.cost || 50 }; },
  
};
function openSheet(t, ...a) { $('#toast').hidden = true; ui.sheet = { ...INIT[t](...a), t }; drawSheet(true); }
function closeSheet() { ui.sheet = null; drawSheet(); }
/* 저장하지 않고 닫을 때: 오늘의 운동 입력은 적던 것을 남겨 두고, 나머지는 그냥 닫는다 */
function cancelSheet() { const s = ui.sheet; if (s?.t === 'entry' && !s.back) { keepDraft(); if (s.items.length) setTimeout(() => toast('적던 내용은 남겨 뒀어요. 다시 열면 이어서 적을 수 있어요.'), 0); } const again = s?.t === 'entry'; closeSheet(); if (again) render(); }
function drawSheet(top) {
  const box = $('#sheet'), s = ui.sheet; settle(); if (!s) { box.innerHTML = ''; hunt(); return; }
  const y = top ? 0 : box.querySelector('.sheet')?.scrollTop || 0; Art.scope('k');
  const r = SHEET[s.t](s), o = typeof r === 'string' ? { html: r, cls: 'sheet' } : { html: r.html, cls: 'sheet card ' + r.cls };
  const old = box.querySelector('.sheet');
  if (old && !top) { old.innerHTML = o.html; old.scrollTop = y; }
  else box.innerHTML = `<div class="back" data-a="backdrop"><div class="${o.cls}" role="dialog" aria-modal="true">${o.html}</div></div>`;
  keepDraft();
}

/* ---------- 자판 ---------- */
/* 앱 안에서는 자판이 어디까지 올라오는지 알 수 없다. 그래서 글 칸을 누르면 그 칸 묶음을 화면 위쪽으로 올려, 칸과 버튼이 자판 위에 보이게 한다 */
const isField = el => !!el?.matches?.('input[type=text],textarea'), onPhone = () => matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600;
let liftT = 0; const typing = on => { clearTimeout(liftT); document.documentElement.classList.toggle('typing', on); };
function lift(el) {
  if (!isField(el) || !onPhone()) return false; typing(true);
  const sh = el.closest('.sheet'), top = (el.closest('.addx,.ed,.kc') || el.closest('label') || el).getBoundingClientRect().top - 14;
  if (sh) sh.scrollTop += top - sh.getBoundingClientRect().top; else scrollBy(0, top);
  return true;
}
/* 다 적고 나면 늘려 둔 자리를 되돌린다. 바로 줄이면 막 누른 버튼이 움직이므로 조금 뒤에 한다 */
const settle = () => { clearTimeout(liftT); liftT = setTimeout(() => { if (!isField(document.activeElement)) typing(false); }, 350); };
document.addEventListener('mousedown', e => { if (e.target !== document.activeElement) lift(e.target); });
document.addEventListener('focusin', e => lift(e.target));
document.addEventListener('focusout', e => { if (isField(e.target)) settle(); });
addEventListener('resize', () => lift(document.activeElement));

/* ---------- 숨은 소품 찾기 ---------- */
function feats(w) {
  const ls = S.logs.filter(l => l.who === w), days = [...new Set(ls.map(l => l.date))].sort(), gap = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5), weeks = {};
  let row = days.length ? 1 : 0, run = 1, back = false;
  for (let i = 1; i < days.length; i++) { const g = gap(days[i - 1], days[i]); run = g === 1 ? run + 1 : 1; row = Math.max(row, run); if (g > 7) back = true; }
  /* 시각은 그날 바로 적은 기록만 본다. 지난 날짜에 나중에 적은 것은 뺀다 */
  const hour = ls.filter(l => { const d = new Date(l.at); return l.at && (ymd(d) === l.date); }).map(l => new Date(l.at).getHours());
  ls.forEach(l => { const k = weeks[monday(l.date)] ||= new Set(); l.kind === 'move' ? k.add(l.title) : l.items.forEach(i => i.done.length && k.add(exOf(i).name)); });
  return { days, row, back, early: hour.some(h => h >= 4 && h < 7), late: hour.some(h => h >= 22 || h < 4), kinds: Math.max(0, ...Object.values(weeks).map(k => k.size)),
    both: Object.values(C.days).filter(d => d.rabbit && d.bear).length, words: new Set(S.cheers.filter(c => c.from === w).map(c => c.date)).size, shots: S.shots.filter(x => x.who === w).length, kcal: S.kcal.filter(x => x.who === w).length,
    sets: ls.reduce((n, l) => n + setsOf(l), 0), km: ls.reduce((n, l) => n + (l.km || 0), 0), earned: Object.values(C.earn).reduce((n, e) => n + e[w], 0), streak: C.streak };
}
/* 조건을 채웠으면 내 것으로 남기고 알려 준다. 한 번 찾은 것은 기록을 지워도 남는다. 창이 열려 있거나 글을 적는 중이면 나중에 한다 */
let huntT = 0, calm = Date.now() + 3500;
function hunt() {
  clearTimeout(huntT); huntT = setTimeout(() => {
    if (!ui.me || mode !== 'ok' || needCast() || ui.sheet || ui.party || document.hidden || isField(document.activeElement)) return;
    const me = ui.me, left = HIDDEN.filter(h => !owns(me, 'item', h.id)); if (!left.length) return;
    const m = feats(me), h = left.find(x => x.ok(m)); if (!h) return;
    Store.set('tickets/' + [me, 'item', h.id].join('-'), { kind: 'item', item: h.id, name: h.name, cost: 0, by: me, at: Date.now(), used: '' });
    openSheet('found', h.id); SFX.win(); confetti(); render();
  }, Math.max(800, calm - Date.now()));
}

/* ---------- 저장과 보상 ---------- */
function commit(list, together) {
  const log = list[0], before = calc(S), me = ui.me, you = other(me), at = Date.now();
  const docs = [], rest_ = []; list.forEach((l, i) => [me, ...(together ? [you] : [])].forEach(w => (i ? rest_ : docs).push([Store.id(), { ...l, who: w, goal: goalOf(w), at: at + i }])));
  const mine = docs[0][0]; [...docs, ...rest_].forEach(([id, d]) => Store.set('logs/' + id, d));

  C = calc(S);
  const d = C.days[log.date];
  ui.party = { id: mine, date: log.date, gain: C.ac[me] - before.ac[me], both: !!(d.rabbit && d.bear), high: !!(d.rabbit && d.bear) && !(before.days[log.date]?.rabbit && before.days[log.date]?.bear), me };
  closeSheet(); drawParty(); SFX.win(); confetti();
}
function drawParty() {
  const p = ui.party, box = $('#party'); if (!p) { box.innerHTML = ''; return; }
  Art.scope('p'); const poses = p.both ? { rabbit: 'five', bear: 'five' } : { [p.me]: 'cheer', [other(p.me)]: 'sleep' };
  box.innerHTML = `<div class="party" role="dialog" aria-modal="true"><section class="hero">${meet()}${duo(poses)}<div class="slam">${(p.both ? [p.me, other(p.me)] : [p.me]).map(w => Art.stamp(w, { big: 1, key: 'party' })).join('')}</div></section><div class="in"><h2>${p.high ? '하이파이브!' : '참 잘했어요'}</h2>${p.gain > 0 ? `<div class="gain num">${Art.acorn}+${fmt(p.gain)}</div>` : ''}
<p>${p.high ? `오늘은 둘 다 움직였어요. 함께한 보너스 도토리 ${RULE.both}개가 들어 있어요.` : p.both ? p.gain > 0 ? '오늘도 나란히 탄탄해지는 중이에요.' : '오늘 받을 도토리는 이미 다 모았어요. 몸은 더 탄탄해졌고요!' : `${esc(j(nameOf(other(p.me)), '이', '가'))} 일어나면 둘 다 도토리 ${RULE.both}개를 더 받아요.`}</p>
${Store.photos() ? `<div class="phs" id="ph">${partyShot()}</div>` : ''}<button class="big" data-a="endparty">좋아요</button></div></div>`;
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = WHO.flatMap(w => { const o = Art.of(w); return [o.c, o.d, o.h]; });
  for (let i = 0; i < 46; i++) { const e = document.createElement('i'); e.className = 'conf'; e.style.cssText = `left:${Math.random() * 100}%;background:${c[i % 6]};animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * .5}s`; document.body.append(e); setTimeout(() => e.remove(), 4300); }
}

/* ---------- 시작: 누구인지, 어떤 캐릭터인지 ---------- */
function vWho() {
  return `<div class="start"><div class="title"><h1>말랑탄탄</h1><p>말랑한 둘이 탄탄해지는 중. 운동하고 도토리를 모아 캐릭터를 꾸미고, 서로에게 쿠폰도 써요.</p></div><div class="card"><h2>누가 들어오셨어요?</h2><div class="pick">${['bear', 'rabbit'].map((w, i) => {
    const ok = charOf(w), last = S.logs.filter(l => l.who === w).sort((a, b) => b.at - a.at)[0];
    return `<button class="${w} tap" style="--t:${ok ? tint(ok) : 'var(--soft)'}" data-a="iam|${w}">${ok ? Art.portrait(w, { full: 1, wear: outfit(w) }) : `<svg viewBox="-80 -94 160 192" aria-hidden="true"><circle cy="0" r="46" fill="none" style="stroke:var(--sub)" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round"/><path d="M-13 0H13M0-13V13" style="stroke:var(--sub)" stroke-width="4" stroke-linecap="round"/></svg>`}${ok || S.people[w]?.name ? esc(nameOf(w)) : last ? (w === 'bear' ? '곰으로 쓰던 분' : '토끼로 쓰던 분') : '새로 시작하기'}<small>${ok ? '이어서 하기' : last ? '최근 ' + esc(last.title) : i ? '두 번째 자리' : '첫 번째 자리'}</small></button>`; }).join('')}</div></div><div>${Web.card()}</div></div>`;
}
const castNow = () => ui.cast && ui.cast !== charOf(other(ui.me)) ? ui.cast : castOf(ui.me);
function vCast() {
  const k = castNow(), old = S.logs.some(l => l.who === ui.me);
  return `<div class="start"><div class="title"><h1>함께할 캐릭터를 골라 주세요</h1><p>${old ? '지금까지의 기록은 그대로 있어요. 캐릭터와 이름만 새로 정하면 돼요.' : '캐릭터와 이름은 나중에도 바꿀 수 있어요.'}</p></div>
<div class="prev" style="--t:${tint(k)}">${Art.portrait(k, { full: 1, pose: 'cheer' })}<b>${Art.CH[k].name}</b></div>${casts(k)}
<label for="f-nick">이름이나 애칭<input type="text" id="f-nick" maxlength="8" placeholder="${Art.CH[k].name}" autocomplete="off" enterkeyhint="done"></label><button class="big" data-a="start">이 캐릭터로 시작하기</button></div>`;
}

/* ---------- 엑셀로 받기: 지금까지의 모든 기록 ---------- */
function sheets() {
  const N = v => v || '', dow = d => DOW[toDate(d).getDay()], two = ['bear', 'rabbit'], km1 = v => Math.round(v * 10) / 10, sum = (a, f) => a.reduce((n, x) => n + (f(x) || 0), 0);
  const logs = S.logs.slice().sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at), shots = new Set(S.shots.map(x => x.who + '-' + x.date));
  const moves = logs.flatMap(l => {
    const base = [l.date, dow(l.date), nameOf(l.who)], end = i => [FEELS[l.feel] || '', i ? '' : l.memo || ''], its = l.kind === 'move' ? [] : l.items.filter(i => i.done.length);
    if (!its.length) return [[...base, l.title, '', '', '', '', N(l.min), N(l.km), ...end(0)]];
    return its.map((i, n) => { const e = exOf(i), same = i.done.every(x => x === i.done[0]); return [...base, e.name, i.done.length, same ? i.done[0] : i.done.join(', '), unit(e), N(i.kg), n ? '' : N(l.min), '', ...end(n)]; });
  });
  const keys = new Map(); const on = (d, w) => keys.set(d + w, [d, w]); logs.forEach(l => on(l.date, l.who)); S.kcal.forEach(x => on(x.date, x.who)); S.shots.forEach(x => on(x.date, x.who));
  const days = [...keys.values()].sort((a, b) => a[0].localeCompare(b[0]) || two.indexOf(a[1]) - two.indexOf(b[1])).map(([d, w]) => { const ls = logs.filter(l => l.date === d && l.who === w); return { d, w, ls, set: sum(ls, setsOf), min: sum(ls, l => l.min), km: km1(sum(ls, l => l.km)), kc: kcalOf(w, d), ac: C.earn[d]?.[w] || 0, pic: shots.has(w + '-' + d) }; });
  const both = new Set(days.filter(x => x.ls.length && x.w === 'bear' && days.some(y => y.d === x.d && y.w === 'rabbit' && y.ls.length)).map(x => x.d));
  const months = [...new Set(days.map(x => x.d.slice(0, 7)))].flatMap(m => two.map(w => { const a = days.filter(x => x.w === w && x.d.startsWith(m)); return [m, nameOf(w), a.filter(x => x.ls.length).length, [...both].filter(d => d.startsWith(m)).length, sum(a, x => x.set), sum(a, x => x.min), km1(sum(a, x => x.km)), sum(a, x => x.kc), sum(a, x => x.ac), a.filter(x => x.pic).length]; }));
  const buys = S.tickets.slice().sort((a, b) => a.at - b.at).map(t => [ymd(new Date(t.at)), nameOf(t.by), HID[t.item] ? '숨은 소품' : { item: '소품', bg: '배경' }[t.kind] || '쿠폰', t.name || '', t.cost, t.kind ? '' : t.used || '']);
  return [
    { name: '운동', cols: [['날짜', 13, 'date'], ['요일', 7, 'mid'], ['이름', 11, 'mid'], ['운동', 24, 'text'], ['세트', 8, 'int'], ['한 세트에', 11, 'int'], ['단위', 7, 'mid'], ['무게(kg)', 10, 'dec'], ['시간(분)', 10, 'int'], ['거리(km)', 10, 'dec'], ['느낌', 12, 'mid'], ['한 줄 남기기', 34, 'text']], rows: moves },
    { name: '하루 정리', cols: [['날짜', 13, 'date'], ['요일', 7, 'mid'], ['이름', 11, 'mid'], ['한 운동', 40, 'text'], ['세트', 8, 'int'], ['시간(분)', 10, 'int'], ['거리(km)', 10, 'dec'], ['소모 칼로리', 13, 'int'], ['받은 도토리', 13, 'int'], ['인증사진', 10, 'mid']], rows: days.map(x => [x.d, dow(x.d), nameOf(x.w), x.ls.map(l => l.title).join(', '), N(x.set), N(x.min), N(x.km), N(x.kc), N(x.ac), x.pic ? '있음' : '']) },
    { name: '월별 정리', cols: [['달', 14, 'month'], ['이름', 11, 'mid'], ['운동한 날', 11, 'int'], ['둘 다 한 날', 12, 'int'], ['세트', 9, 'int'], ['시간(분)', 10, 'int'], ['거리(km)', 10, 'dec'], ['소모 칼로리', 13, 'int'], ['받은 도토리', 13, 'int'], ['인증사진', 10, 'int']], rows: months },
    { name: '도토리 쓴 내역', cols: [['산 날', 13, 'date'], ['이름', 11, 'mid'], ['종류', 9, 'mid'], ['내용', 26, 'text'], ['도토리', 9, 'int'], ['쿠폰 쓴 날', 13, 'date']], rows: buys }
  ].filter(s => s.rows.length);
}

/* ---------- 그리기 ---------- */
let lastHtml = '';
function render() {
  S.today = ymd(new Date()); C = calc(S); dress(); Art.scope('m');
  let html;
  const nav = $('#nav');
  if (!ui.me) {
    nav.hidden = true;
html = vWho();
  } else if (needCast()) {
    nav.hidden = true; html = vCast();
  } else {
    nav.hidden = false;
    nav.firstElementChild.innerHTML = TABS.map(([k, ic, t]) => `<button data-a="tab|${k}" ${ui.tab === k ? 'aria-current="page"' : ''}>${I(ic)}${t}</button>`).join('');
    html = { today: vToday, plan: vPlan, log: vLog, shop: vShop }[ui.tab]();
  }
  if (html !== lastHtml) { const at = document.activeElement?.id === 'f-kcal' ? document.activeElement.selectionStart : null; $('#view').innerHTML = html; lastHtml = html; tickClock(); const n = $('#f-nick'); if (n) n.value = ui.nick; const kc = $('#f-kcal'); if (kc) { if (kcDraft() != null) kc.value = kcDraft(); if (at != null) { kc.focus({ preventScroll: true }); kc.setSelectionRange(at, at); } } }
  hunt();

}
/* 칼로리를 적는 동안에는 짝꿍 소식이 와도 화면을 다시 그리지 않고, 다 적은 뒤에 그린다 */
let raf = 0, late = 0; const soon = () => { if (document.activeElement?.id === 'f-kcal') { late = 1; return; } cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (mode !== 'load') { render(); if (ui.sheet?.t === 'now') drawSheet(); } }); };

/* ---------- 누르기 ---------- */
function putEx(ex, name, u) {
  const f = ui.sheet; if (f.items.length >= 20) { toast('한 루틴에는 20가지까지 적을 수 있어요.'); return; }
  if (u === 'm') { const p = S.logs.filter(l => l.who === ui.me && l.kind === 'move' && l.title === name).sort((a, b) => (b.date + b.at > a.date + a.at ? 1 : -1))[0]; f.items.push({ ex: 'act', name, u, min: p?.min || 30, km: p?.km || 0 }); }
  else { const p = lastOf(S, ui.me, ex)?.it; f.items.push({ ex, sets: p?.done.length || 3, n: p ? Math.max(...p.done) : u === 's' ? 30 : 10, kg: p?.kg || 0, ...(EX[ex] ? {} : { name, u }) }); }
  f.cname = ''; f.u = 'r'; f.ut = false; SFX.tap(); drawSheet();
}
const guard = () => { if (mode === 'read') { toast('보기 전용으로 열려 있어요. 편집자로 초대받으면 기록할 수 있어요.'); return false; } return true; };
const setIn = (path, v) => { const ks = path.split('.'); let o = ui.sheet; while (ks.length > 1) o = o[ks.shift()]; o[ks[0]] = v; };
const getIn = path => path.split('.').reduce((o, k) => o?.[k], ui.sheet);
const A = {
  tab(t) { ui.tab = t; if (t === 'log') { ui.day = null; ui.month = null; } render(); scrollTo(0, 0); },
  sheet(t, ...a) { a.pop(); openSheet(t, ...a); }, close: () => cancelSheet(), backdrop() { if (ui.sheet?.t !== 'entry') cancelSheet(); },
  shotagain(k) { const u = up[k]; if (u) putShot(u.file, u.d, u.swap); },
  delshot(d) {
    if (!guard()) return; const k = `${ui.me}-${d}`, x = shotOf(ui.me, d); if (!x) return; Store.del('shots/' + k); paintShots();
    setTimeout(() => Store.dropPhoto(x.p), 9000); toast('사진을 지웠어요.', '되돌리기', () => { Store.set('shots/' + k, { who: x.who, date: x.date, p: x.p, at: x.at || Date.now() }); paintShots(); });
  },
  toast() { $('#toast').hidden = true; toastDo?.(); toastDo = null; },
  install() { Web.install().then(() => { lastHtml = ''; render(); }); }, noinst() { LS.set('noinst', 1); lastHtml = ''; render(); if (ui.sheet) drawSheet(); },
  invite() { const u = Web.link(); navigator.clipboard.writeText(u).then(() => toast('링크를 복사했어요. 상대 폰에서 열고 각자 코드를 넣으면 돼요.'), () => toast(u, '', null, 15000)); },
  async excel() {
    const list = sheets(); if (!list.length) { toast('아직 받을 기록이 없어요. 운동을 하나 남긴 뒤에 받아 보세요.'); return; }
    const name = `말랑탄탄 기록 ${S.today}.xlsx`, blob = Excel.make(list), file = new File([blob], name, { type: blob.type });
    const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('엑셀 파일을 받았어요. 다운로드 폴더에서 열어 보세요.'); };
    /* 아이폰의 홈 화면 앱은 내려받기가 막힐 때가 있어서 공유 창으로 저장한다 */
    if (!Web.ios || !navigator.canShare?.({ files: [file] })) { save(); return; }
    try { await navigator.share({ files: [file] }); } catch (e) { if (e?.name !== 'AbortError') save(); }
  },
  mycode() { const c = Web.code(); if (!c) { toast('이 폰에는 코드가 남아 있지 않아요.'); return; } toast(`내 코드는 ${c}`, '복사', () => navigator.clipboard.writeText(c).then(() => toast('코드를 복사했어요.'), () => {})); },
  logout() { const n = Store.left(); if (n && !ui.sure) { ui.sure = 1; toast(`아직 올리지 못한 기록이 ${n}개 있어요. 지금 나가면 사라져요.`, '그래도 나가기', () => Web.logout()); return; } Web.logout(); },
  hop(w, el) { const c = el.querySelector('.ch'); c.classList.remove('hop'); void c.getBoundingClientRect(); c.classList.add('hop'); setTimeout(() => c.classList.remove('hop'), 560); SFX.tap(); if (ui.tab === 'today' && !ui.sheet && !ui.party && el.closest('#view')) openSheet('now', w); },
  cast(k) {
    if (charOf(other(ui.me)) === k) { toast('짝꿍이 고른 캐릭터예요.'); return; } SFX.tap();
    if (ui.sheet) { if (!guard()) return; Store.patch('people/' + ui.me, { char: k }); render(); drawSheet(); } else { ui.cast = k; render(); }
  },
  start() {
    if (!guard()) return; const k = castNow(); if (charOf(other(ui.me)) === k) { toast('방금 짝꿍이 고른 캐릭터예요. 다른 걸 골라 주세요.'); render(); return; }
    Store.patch('people/' + ui.me, { char: k, name: ui.nick.trim() || S.people[ui.me]?.name || '' }); ui.cast = null; ui.nick = ''; ui.tab = 'today'; SFX.win(); lastHtml = ''; render(); scrollTo(0, 0);
  },
  iam(w) { ui.me = w; ui.cast = null; if (!charOf(w)) ui.sheet = null, $('#sheet').innerHTML = ''; mem.set('me', w); if (uid && mode === 'ok' && S.members[uid]?.who !== w) Store.set('members/' + uid, { who: w }); if (ui.sheet) { ui.sheet.name = S.people[w]?.name || ''; drawSheet(); } lastHtml = ''; render(); if (!ui.sheet) scrollTo(0, 0); },
  savewho() { if (!guard()) return; const n = ui.sheet.name.trim(); if (n !== (S.people[ui.me]?.name || '')) Store.patch('people/' + ui.me, { name: n }); closeSheet(); render(); },
  st(path, d, lo, hi) {
    const clamp = v => Math.round(Math.min(Number(hi), Math.max(Number(lo), v + Number(d))) * 10) / 10;
    if (path === 'goal') { if (guard()) Store.patch('people/' + ui.me, { goal: clamp(goalOf(ui.me)) }); render(); if (ui.sheet) drawSheet(); return; }

    setIn(path, clamp(Number(getIn(path)) || 0)); drawSheet();
  },
  set(f, v) { setIn(f, f === 'min' ? Number(v) : v); drawSheet(f === 'add'); },
  flip(f) { if (f === 'sound') { sound = !sound; mem.set('mute', sound ? null : '1'); } else ui.sheet[f] = !ui.sheet[f]; SFX.tap(); drawSheet(); },
  savekc() {
    if (!guard()) return; const old = kcalOf(ui.me, S.today), d = kcDraft(), v = Number(d ?? old) || 0, key = `kcal/${ui.me}-${S.today}`, put = n => { n ? Store.set(key, { who: me, date: day, kcal: n, at: Date.now() }) : Store.del(key); render(); }, me = ui.me, day = S.today;
    if (!v && !old) { toast('소모한 칼로리를 숫자로 적어 주세요.'); $('#f-kcal')?.focus(); return; } if (v > KMAX) { toast(`하루 ${fmt(KMAX)}칼로리까지 적을 수 있어요.`); $('#f-kcal')?.focus(); return; }
    $('#f-kcal')?.blur(); ui.kc = null; if (v === old) { render(); toast('이미 저장돼 있어요.'); return; }
    put(v); if (!v) { toast('소모 칼로리를 지웠어요.', '되돌리기', () => put(old)); return; }
    if (kcalAc(v) > kcalAc(old)) SFX.acorn(); else SFX.tap(); toast(`${fmt(v)}칼로리 저장! ${kcalAc(v) ? `도토리 ${kcalAc(v)}개를 받았어요.` : `100칼로리부터 도토리를 받아요.`}`, ...(old ? ['되돌리기', () => put(old)] : []));
  },
  cheer(k) {
    if (!guard()) return; const own = k === 'own' ? (ui.sheet?.own || '').trim().slice(0, 16) : ''; if (k === 'own' && !own) { toast('하고 싶은 말을 적어 주세요.'); $('#f-own')?.focus(); return; }
    const id = `${ui.me}-${S.today}`, c = S.cheers.find(x => x.id === id);
    Store.set('cheers/' + id, { from: ui.me, date: S.today, kind: k, ...(own ? { text: own } : {}), n: Math.min(3, (c?.n || 0) + 1), at: Date.now() });
    SFX.acorn(); closeSheet(); render(); scrollTo({ top: 0, behavior: 'smooth' }); const ch = document.querySelector(`.hero .ch.${ui.me}`); ch?.classList.add('hop'); setTimeout(() => ch?.classList.remove('hop'), 560);
  },
  mview() { ui.mview = ui.mview ? null : 'now'; mem.set('mview', ui.mview ? '1' : null); render(); },
  mgo(d) { const [y, m] = (ui.mview === 'now' ? S.today.slice(0, 7) : ui.mview).split('-').map(Number), k = ymd(new Date(y, m - 1 + Number(d), 1)).slice(0, 7); ui.mview = k >= S.today.slice(0, 7) ? 'now' : k; render(); },
  load() { const w = lastWork(); if (!w) return; ui.sheet.items = w.items.map(i => ({ ...i })); SFX.tap(); drawSheet(true); },
  wipe() { const f = ui.sheet, was = { ...f }; f.items = []; f.memo = ''; drawSheet(true); toast('입력을 비웠어요.', '되돌리기', () => { if (ui.sheet?.t === 'entry') { Object.assign(ui.sheet, was); drawSheet(true); } }); },
  saveentry() {
    if (!guard()) return; const f = ui.sheet; if (f.cname.trim()) A.register(true); if (!f.items.length) { toast('운동 버튼을 눌러 하나 이상 담아 주세요.'); return; }
    const logs = toLogs(f.items, { date: f.date, feel: f.feel, memo: f.memo.trim() });
    ui.sheet = null; if (f.date === S.today) mem.set('draft', null); commit(logs, f.together);
  },
  savelog() { if (!guard()) return; const f = ui.sheet; if (!isMine(S.logs.find(x => x.id === f.id)?.who)) return; if (!f.date || f.date > S.today) { toast('오늘까지의 날짜로 골라 주세요.'); return; } const l = S.logs.find(x => x.id === f.id); if (l.kind !== 'move' && !f.items.length) { toast('운동이 하나도 없으면 아래 ‘지우기’로 기록을 지워 주세요.'); return; } Store.patch('logs/' + f.id, { feel: f.feel, memo: f.memo.trim(), date: f.date, ...(l.kind === 'move' ? { min: f.min, km: f.km } : { title: retitle(l, f.items), items: f.items.map(({ was, ...i }) => (i.sets === was.done.length && i.n === Math.max(...was.done) ? { ...was, kg: i.kg } : { ...was, kg: i.kg, n: i.n, sets: i.sets, done: Array(i.sets).fill(i.n) })) }) }); closeSheet(); render(); toast('고쳤어요.'); },
  dellog(id) { if (!guard() || !isMine(S.logs.find(l => l.id === id)?.who)) return; const { id: _, ...old } = S.logs.find(l => l.id === id); Store.del('logs/' + id); closeSheet(); render(); toast('기록을 지웠어요.', '되돌리기', () => { Store.set('logs/' + id, old); render(); }); },
  rmex(k) { ui.sheet.items.splice(Number(k), 1); drawSheet(); },
  pick(n) {
    const f = ui.sheet, i = holds(f, n);
    if (i >= 0) { const el = document.querySelector(`[data-num^="${i}|"]`); if (!lift(el)) el?.closest('.ed').scrollIntoView({ block: 'center', behavior: 'smooth' }); el?.focus({ preventScroll: true }); return; }
    const p = picks().find(x => x.n === n); if (p) putEx(p.ex || 'my-' + Store.id(), n, p.u);
  },
  unpick(n) {
    if (!guard()) return; const was = S.people[ui.me]?.moves ?? null, all = picks(); savePicks(all.filter(x => x.n !== n)); drawSheet();
    toast(`‘${n}’ 버튼을 지웠어요. 지난 기록은 그대로예요.`, '되돌리기', () => { savePicks(was || all); if (ui.sheet?.items) drawSheet(); });
  },
  regopen() { const f = ui.sheet; f.reg = !f.reg; f.cname = ''; f.u = 'r'; f.ut = false; drawSheet(); if (f.reg) { const el = $('#f-cname'); if (!lift(el)) el?.closest('.addx').scrollIntoView({ block: 'center' }); el?.focus({ preventScroll: true }); } },
  register(also) {
    if (!guard()) return; const f = ui.sheet, n = f.cname.trim().replace(/[|\s]+/g, ' ').trim(); if (!n) { toast('등록할 운동 이름을 적어 주세요.'); $('#f-cname')?.focus(); return; }
    const all = picks(), dup = all.find(x => squash(x.n) === squash(n)); if (dup && also !== true) { toast(`‘${dup.n}’ 버튼은 이미 있어요.`); return; }
    const hit = [...known().all.entries()].find(([k]) => squash(k) === squash(n)), u = f.ut ? f.u : hit ? hit[1].u : byMin(n) ? 'm' : f.u, ok = hit && hit[1].u === u;
    const x = dup || { n: ok ? hit[0] : n, u, ex: ok ? hit[1].ex : u === 'm' ? 'act' : 'my-' + Store.id() };
    if (!dup) { if (all.length >= 40) { toast('운동 버튼은 40개까지 만들 수 있어요.'); return; } savePicks([...all, x]); }
    f.reg = false; f.cname = ''; f.u = 'r'; f.ut = false; SFX.tap();
    if (also === true) { if (holds(f, x.n) < 0) putEx(x.ex, x.n, x.u); return; }
    drawSheet(); typing(false); document.querySelector(`[data-a="pick|${CSS.escape(x.n)}"]`)?.scrollIntoView({ block: 'center' }); toast(`‘${x.n}’ 등록! 버튼을 누르면 담겨요.`);
  },
  regknown(n) { ui.sheet.cname = n; ui.sheet.ut = false; A.register(); },
  unit(u) { ui.sheet.u = u; ui.sheet.ut = true; document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === 'unit|' + u)); },


  month(d) { const [y, m] = (ui.month || S.today.slice(0, 7)).split('-').map(Number), n = new Date(y, m - 1 + Number(d), 1); ui.month = ymd(n).slice(0, 7); ui.day = null; render(); },
  day(k) { ui.day = ui.day === k ? null : k; render(); }, wk(k) { ui.wk = k; render(); }, grow(w) { ui.grow = w; render(); },
  shop(k) { ui.shop = k; render(); },
  /* 가진 소품은 누르면 입고 벗고, 아직 없는 것은 입어 본 모습을 먼저 보여 준다 */
  item(id) {
    if (!owns(ui.me, 'item', id)) { openSheet('item', id); return; } if (!guard()) return;
    const s = Art.slotOf(id), on = outfit(ui.me)[s] === id; Store.patch('people/' + ui.me, { ['w_' + s]: on ? '' : id }); SFX.tap(); render();
  },
  wearit(id) { if (!guard()) return; Store.patch('people/' + ui.me, { ['w_' + Art.slotOf(id)]: id }); closeSheet(); SFX.tap(); render(); toast(`${j(HID[id].name, '을', '를')} 입었어요.`); },
  undress() { if (!guard()) return; const was = outfit(ui.me), set = o => { Store.patch('people/' + ui.me, Object.fromEntries(SLOTS.map(s => ['w_' + s, o[s] || '']))); render(); }; set({}); toast('모두 벗었어요.', '되돌리기', () => set(was)); },
  buyit(kind, id) {
    if (!guard()) return; const me = ui.me, t = kind === 'bg' ? PLACES.find(p => p.id === id) : ITEMS[id]; if (!t || owns(me, kind, id) || C.ac[me] < t.cost) return;
    const key = 'tickets/' + [me, kind, id].join('-'), f = kind === 'bg' ? 'bg' : 'w_' + Art.slotOf(id), was = kind === 'bg' ? S.people[me]?.bg || '' : outfit(me)[Art.slotOf(id)] || '';
    Store.set(key, { kind, item: id, name: t.name, cost: t.cost, by: me, at: Date.now(), used: '' }); Store.patch('people/' + me, { [f]: id }); closeSheet(); SFX.win(); confetti(); render();
    toast(`${j(t.name, '을', '를')} 샀어요.`, '무르기', () => { Store.del(key); Store.patch('people/' + me, { [f]: was }); render(); });
  },
  setbg(id) { if (!guard()) return; Store.patch('people/' + ui.me, { bg: id }); closeSheet(); SFX.tap(); render(); toast(`오늘 탭 배경을 ${j(PLACES.find(p => p.id === id).name, '으로', '로')} 바꿨어요.`); },
  buy(id) { if (!guard()) return; const c = coupons().find(x => x.id === id); if (!c || C.ac[ui.me] < c.cost) return; const t = Store.id(); Store.set('tickets/' + t, { name: c.name, cost: c.cost, by: ui.me, at: Date.now(), used: '' }); SFX.acorn(); render(); toast(`‘${c.name}’ 쿠폰을 샀어요.`, '무르기', () => { Store.del('tickets/' + t); render(); }); },
  use(id) { if (!guard()) return; const t = S.tickets.find(x => x.id === id); Store.patch('tickets/' + id, { used: S.today }); SFX.win(); confetti(); render(); toast(`‘${t.name}’ 쿠폰을 썼어요. ${nameOf(other(ui.me))} 화면에도 떠요.`, '되돌리기', () => { Store.patch('tickets/' + id, { used: '' }); render(); }); },
  savecp() { if (!guard()) return; const s = ui.sheet, name = s.name.trim(); if (!name) { toast('쿠폰 내용을 적어 주세요.'); return; } Store.set('coupons/' + (s.id === 'new' ? 'n-' + Store.id() : s.id), { name, cost: s.cost }); closeSheet(); render(); },
  delcp() { if (!guard()) return; const id = ui.sheet.id, old = S.coupons[id]; COUPONS[id] ? Store.set('coupons/' + id, { gone: true }) : Store.del('coupons/' + id); closeSheet(); render(); toast('쿠폰을 뺐어요.', '되돌리기', () => { old ? Store.set('coupons/' + id, old) : Store.del('coupons/' + id); render(); }); },
  endparty() { ui.party = null; drawParty(); ui.tab = 'today'; lastHtml = ''; render(); scrollTo(0, 0); }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  const [k, ...a] = el.dataset.a.split('|'); if (k === 'backdrop' && e.target !== el) return;
  A[k]?.(...a, el);
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.id === 'f-nick') { e.preventDefault(); A.start(); return; } if (e.key === 'Enter' && !e.isComposing && e.target.id === 'f-cname') { e.preventDefault(); A.register(); return; } if (e.key === 'Enter' && !e.isComposing && e.target.id === 'f-own') { e.preventDefault(); A.cheer('own'); return; } if (e.key === 'Enter' && e.target.id === 'f-kcal') { e.preventDefault(); A.savekc(); return; } if (e.key === 'Enter' && e.target.dataset?.num) { e.target.blur(); return; } if (e.key === 'Escape' && ui.sheet) cancelSheet(); if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[role=button]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
document.addEventListener('input', e => {
  if (e.target.id === 'f-nick') { ui.nick = e.target.value; return; }
  if (e.target.id === 'f-kcal') { const v = e.target.value.split('.')[0].replace(/\D/g, '').slice(0, 4); if (v !== e.target.value) e.target.value = v; ui.kc = { k: kcKey(), v }; $('#kcs').textContent = kcSay(); return; }
  const f = e.target.dataset?.f, n = e.target.dataset?.num; if (!ui.sheet) return;
  if (f) { setIn(f, e.target.value); if (f === 'cname') { const b = $('#sug'); if (b) b.innerHTML = sugHtml(ui.sheet); } }
  if (n) { const [k, g] = n.split('|'), v = parseFloat(e.target.value.replace(',', '.')), [lo, hi] = LIM[g]; if (Number.isFinite(v)) ui.sheet.items[k][g] = Math.min(hi, Math.max(lo, g === 'kg' || g === 'km' ? Math.round(v * 10) / 10 : Math.round(v))); }
  keepDraft();
});
document.addEventListener('focusin', e => { if (e.target.dataset?.num) setTimeout(() => e.target.select?.(), 0); });
document.addEventListener('focusout', e => { if (e.target.id === 'f-kcal' && late) { late = 0; setTimeout(soon, 400); } const n = e.target.dataset?.num; if (n && ui.sheet?.items) { const [k, g] = n.split('|'); if (ui.sheet.items[k]) e.target.value = ui.sheet.items[k][g] || 0; } });
document.addEventListener('change', e => { const i = e.target; if (i.matches?.('[data-shot]')) { const f = i.files[0], d = i.dataset.shot, sw = !!i.dataset.swap; i.value = ''; if (f) putShot(f, d, sw); } });
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.classList.add('lost'); }, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden && mode !== 'load') render(); });
let night = isNight();
setInterval(() => { if (mode === 'load') return; if (ymd(new Date()) !== S.today || isNight() !== night) { night = isNight(); render(); } tickClock(); }, 1000);

addEventListener('fit-install', () => { if (mode !== 'load') { lastHtml = ''; render(); } });

/* ---------- 뒤로가기 (안드로이드) ----------
   열린 창이 있으면 창부터 닫고, 없으면 한 번 물어본다. 안내가 떠 있는 동안 한 번 더 누르면 앱이 꺼진다 */
if (/Android/i.test(navigator.userAgent)) {
  const ASK = 3000, CW = 'CloseWatcher' in window; let armed = false, wait = 0;
  const arm = () => {
    clearTimeout(wait); wait = 0; if (armed) return; armed = true;
    if (CW) new CloseWatcher().onclose = back; else if (!history.state?.back) history.pushState({ back: 1 }, '');
  };
  const back = () => {
    if (!armed) return; armed = false;
    if (ui.party) { A.endparty(); arm(); return; }
    if (ui.sheet) { cancelSheet(); arm(); return; }
    toast('정말 종료하시겠어요? 한 번 더 누르면 꺼져요.', '', null, ASK); wait = setTimeout(arm, ASK);
  };
  if (!CW) addEventListener('popstate', back);
  /* 안내가 뜬 뒤 화면을 만지면 계속 쓰려는 것이므로 처음으로 되돌린다 */
  document.addEventListener('pointerdown', () => { if (wait) { $('#toast').hidden = true; arm(); } }, true);
  arm();
}

/* ---------- 시작 ---------- */
async function start(d = {}) {
  ui.me = null;
  mem.set('ses', null);
  if (d.tab) ui.tab = d.tab;
  const r = await Store.open(soon, (e, again) => toast(e?.code === 'full' ? '이 폰의 저장 공간이 가득 찼어요.' : '저장소가 기록 하나를 받지 않았어요. 방금 적은 내용을 확인해 주세요.'), m => {
    ui.me = Web.who(); const first = mode === 'load'; if (m === 'slow') { note('기록을 아직 불러오지 못했어요. 연결되면 바로 채워져요.'); return; }
    if (mode === m) return; mode = m;
    note({ off: '오프라인이에요. 기록은 이 폰에 담아 두었다가 연결되면 올려요.', lost: '저장소가 답하지 않아요. 기록은 이 폰에 담아 두고 있어요. 계속되면 Supabase에서 멈췄는지 확인해 주세요.' }[m]);
    if (first) { render(); if (d.sheet && SHEET[d.sheet.t] && ui.me) { ui.sheet = d.sheet; drawSheet(true); } }
  });
  uid = r.uid;
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ tab: ui.tab, sheet: ui.sheet }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
