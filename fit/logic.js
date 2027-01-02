/* 기록 → 도토리 계산. 전부 기록에서 다시 계산하므로, 지우거나 고쳐도 숫자가 맞는다. */
const WHO = ['rabbit', 'bear'];
const other = w => (w === 'rabbit' ? 'bear' : 'rabbit');
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
const monday = s => addDays(s, -((toDate(s).getDay() + 6) % 7));

/* start 시작 선물 / day 운동한 날 / more 운동한 만큼(세트와 시간이 많을수록, 하루 최대) / photo 인증사진 / both 같은 날 둘 다 / kcal 소모 칼로리 100마다 */
const RULE = { start: 20, day: 5, more: 6, photo: 3, both: 3, kcal: 3 };
/* 소모 칼로리 → 도토리. 100칼로리를 채울 때마다 */
const kcalAc = n => Math.floor((Number(n) || 0) / 100) * RULE.kcal;

const setsOf = l => (l.items || []).reduce((n, i) => n + (i.done || []).length, 0);
/* 운동량 점수(하루 120까지). 20점마다 도토리 하나가 된다 */
const scoreLog = l => Math.min(120, 20 + setsOf(l) * 6 + (l.kind === 'move' ? (Number(l.min) || 0) * 3 : 0));

function calc(S) {
  const logs = S.logs, days = {}, weeks = {};
  for (const l of logs) {
    const d = (days[l.date] ||= { rabbit: 0, bear: 0 });
    d[l.who] = Math.min(120, d[l.who] + scoreLog(l));
    (weeks[monday(l.date)] ||= []).push(l);
  }
  const today = S.today, nowWeek = monday(today);
  weeks[nowWeek] ||= [];
  const goalNow = w => S.people[w]?.goal || 3;
  const weekInfo = {};
  /* earn: 날마다 사람마다 받은 도토리 */
  const earn = {}, give = (date, w, n) => { if (w in ac) { (earn[date] ||= { rabbit: 0, bear: 0 })[w] += n; ac[w] += n; } }, ac = { rabbit: RULE.start, bear: RULE.start };
  for (const [date, d] of Object.entries(days)) for (const w of WHO) if (d[w]) give(date, w, RULE.day + Math.min(RULE.more, Math.floor(d[w] / 20)) + (d.rabbit && d.bear ? RULE.both : 0));
  for (const l of logs) give(l.date, l.who, Number(l.luck) || 0); /* 지금은 없앤 덤불 놀이에서 받았던 몫 */
  for (const x of S.shots || []) give(x.date, x.who, RULE.photo);
  for (const x of S.kcal || []) if (kcalAc(x.kcal)) give(x.date, x.who, kcalAc(x.kcal));
  for (const [mon, ls] of Object.entries(weeks)) {
    const cnt = {}, goal = {};
    for (const w of WHO) {
      const mine = ls.filter(l => l.who === w);
      cnt[w] = new Set(mine.map(l => l.date)).size;
      goal[w] = mon === nowWeek ? goalNow(w) : Math.max(0, ...mine.map(l => l.goal || 0)) || goalNow(w);
    }
    let both = 0;
    for (let i = 0; i < 7; i++) { const d = days[addDays(mon, i)]; if (d && d.rabbit && d.bear) both++; }
    const met = WHO.filter(w => cnt[w] >= goal[w]).length;
    weekInfo[mon] = { cnt, goal, both, met };
  }
  for (const t of S.tickets) if (t.by in ac) ac[t.by] -= Number(t.cost) || 0;
  let streak = weekInfo[nowWeek].met === 2 ? 1 : 0;
  for (let m = addDays(nowWeek, -7); weekInfo[m]?.met === 2; m = addDays(m, -7)) streak++;
  return { days, weekInfo, nowWeek, ac, earn, streak };
}

/* 그 운동을 마지막으로 한 기록. 새로 담을 때 세트와 무게의 시작값이 된다 */
function lastOf(S, who, ex, before) {
  return S.logs.filter(l => l.who === who && (!before || l.at < before) && (l.items || []).some(i => i.ex === ex && i.done.length))
    .sort((a, b) => (b.date + b.at > a.date + a.at ? 1 : -1))
    .map(l => ({ log: l, it: l.items.find(i => i.ex === ex) }))[0];
}
if (typeof module !== 'undefined') module.exports = { kcalAc, calc, ymd, monday, addDays, scoreLog };
