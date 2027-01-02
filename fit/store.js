/* 공유 저장소(홈 화면 앱용). 화면은 S 만 읽고, 쓰기는 Store.set / patch / del 로만 한다.
   모든 기록은 먼저 이 폰에 담고, 연결되면 차례로 올린다. 다른 폰의 변경은 몇 초마다 바뀐 것만 받아 온다. */
const S = { people: {}, routines: {}, coupons: {}, logs: [], tickets: [], cheers: [], shots: [], kcal: [], members: {}, today: ymd(new Date()) };
const LS = {
  get(k, d = null) { try { const v = localStorage.getItem('fit-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem('fit-' + k) : localStorage.setItem('fit-' + k, JSON.stringify(v)); return true; } catch { return false; } }
};
const Store = (() => {
  const COLS = ['people', 'routines', 'coupons', 'logs', 'tickets', 'cheers', 'members', 'shots', 'kcal'];
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const raw = Object.fromEntries(COLS.map(c => [c, {}]));
  let sb = null, uid = null, since = '', out = [], emit = () => {}, fail = () => {}, state = () => {}, flushing = null, pulling = null, timer = 0;
  const num = (v, a, b) => { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a; };
  const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '');

  /* 모양이 어긋난 문서가 있어도 화면이 깨지지 않도록 한 번 다듬는다 */
  /* 사진은 '사람-날짜' 마다 하나. 예전에 기록에 붙여 둔 사진도 그날 사진으로 보여 준다 */
  function shapeShots() {
    const m = {}, ok = p => /^[\w-]{8,64}$/.test(p || '');
    Object.values(raw.shots).forEach(x => { if (WHO.includes(x?.who) && isDate(x.date) && ok(x.p)) m[x.who + '-' + x.date] = { who: x.who, date: x.date, p: x.p, at: num(x.at, 0, 9e15) }; });
    Object.values(raw.logs).forEach(l => { const k = l?.who + '-' + l?.date, p = Array.isArray(l?.photos) ? l.photos[0] : ''; if (!m[k] && WHO.includes(l?.who) && isDate(l.date) && ok(p)) m[k] = { who: l.who, date: l.date, p, at: num(l.at, 0, 9e15) }; });
    S.shots = Object.values(m).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  }
  function shape(col) {
    if (col === 'shots' || col === 'logs') shapeShots();
    if (col === 'shots') return;
    const all = Object.entries(raw[col]).map(([id, d]) => ({ ...d, id }));
    if (col === 'logs') S.logs = all.filter(l => WHO.includes(l.who) && isDate(l.date)).map(l => ({ ...l, min: num(l.min, 0, 1440), km: num(l.km, 0, 500), luck: num(l.luck, 0, 50), goal: num(l.goal, 0, 7), at: num(l.at, 0, 9e15), photos: (Array.isArray(l.photos) ? l.photos : []).filter(p => /^[\w-]{8,64}$/.test(p)).slice(0, 3), items: (Array.isArray(l.items) ? l.items : []).map(i => ({ ...i, kg: num(i.kg, 0, 500), n: num(i.n, 0, 999), sets: num(i.sets, 0, 30), done: (Array.isArray(i.done) ? i.done : []).map(n => num(n, 0, 999)) })) }));
    /* 소모 칼로리도 '사람-날짜' 마다 하나 */
    else if (col === 'kcal') S.kcal = all.filter(x => WHO.includes(x.who) && isDate(x.date) && x.id === x.who + '-' + x.date).map(x => ({ who: x.who, date: x.date, kcal: Math.round(num(x.kcal, 0, 5000)) })).filter(x => x.kcal);
    else if (col === 'tickets') S.tickets = all.filter(t => WHO.includes(t.by)).map(t => ({ ...t, cost: num(t.cost, 0, 9999), at: num(t.at, 0, 9e15) }));
    else if (col === 'cheers') S.cheers = all.filter(c => WHO.includes(c.from) && isDate(c.date)).map(c => ({ ...c, n: num(c.n, 1, 99), at: num(c.at, 0, 9e15) }));
    else S[col] = { ...raw[col] };
  }
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(o[k] || {}, b[k]) : b[k]; return o; };
  const waiting = (col, id) => out.some(o => o.col === col && o.id === id);
  const keep = () => { if (!LS.set('docs', { uid, since, raw })) fail({ code: 'full' }); };
  const keepOut = () => LS.set('out', { uid, out });

  function write(path, op, data) {
    const [col, id] = path.split('/'), before = raw[col][id];
    let body = data;
    if (op === 'del') delete raw[col][id];
    else if (op === 'patch') { const next = merge(before || {}, data); raw[col][id] = next; body = Object.fromEntries(Object.keys(data).map(k => [k, next[k]])); }
    else raw[col][id] = data;
    shape(col); emit();
    out.push({ col, id, op: op === 'patch' ? 'merge' : op, data: op === 'del' ? {} : body, k: Date.now() + Math.random() });
    keepOut(); keep(); return flush();
  }

  const down = () => state(navigator.onLine ? 'lost' : 'off');
  const offline = e => !navigator.onLine || !e || /fetch|network|load failed|timeout|abort/i.test(e.message || '') || !e.code && !e.status;
  /* 담아 둔 것을 순서대로 올린다. 연결 문제면 그대로 두고 다음에 다시 한다. */
  function flush() {
    return flushing ||= (async () => {
      try {
        while (sb && uid && out.length) {
          const o = out[0], { error } = await sb.rpc('rb_put', { p_col: o.col, p_id: o.id, p_data: o.data, p_op: o.op });
          if (error) {
            if (offline(error) || /^(PGRST30|5)/.test(error.code || '')) { down(); return false; }
            out.shift(); keepOut(); fail(error); since = ''; continue;
          }
          const i = out.findIndex(x => x.k === o.k); if (i >= 0) out.splice(i, 1); keepOut();
        }
        return true;
      } catch { down(); return false; } finally { flushing = null; }
    })();
  }
  function pull() {
    return pulling ||= (async () => {
      try {
        if (!sb || !uid) return; let changed = new Set(), cur = since, more = true;
        /* 시계와 저장 순서가 살짝 어긋나도 놓치지 않게 10초를 겹쳐 읽는다 */
        let from = cur ? new Date(Date.parse(cur) - 10000).toISOString() : '1970-01-01T00:00:00Z';
        while (more) {
          const { data, error } = await sb.from('rb_docs').select('col,id,data,deleted,updated_at').gt('updated_at', from).order('updated_at', { ascending: true }).limit(1000);
          if (error) { down(); return; }
          for (const r of data) {
            if (!raw[r.col]) continue; cur = from = r.updated_at;
            if (waiting(r.col, r.id)) continue;
            const had = raw[r.col][r.id];
            if (r.deleted) { if (had) { delete raw[r.col][r.id]; changed.add(r.col); } }
            else if (JSON.stringify(had) !== JSON.stringify(r.data)) { raw[r.col][r.id] = r.data; changed.add(r.col); }
          }
          more = data.length === 1000;
        }
        since = cur; changed.forEach(shape); if (changed.size) { keep(); } state('ok'); if (changed.size) emit();
      } catch { down(); } finally { pulling = null; }
    })();
  }
  const sync = async () => { if (document.hidden) return; if (!navigator.onLine) { state('off'); return; } if (out.length) await flush(); await pull(); };

  async function open(onChange, onFail, onState) {
    emit = onChange; fail = onFail; state = onState;
    ({ sb, uid } = await Web.ready());
    const d = LS.get('docs'), q = LS.get('out');
    if (d && d.uid === uid) { since = d.since || ''; COLS.forEach(c => { raw[c] = d.raw?.[c] || {}; }); }
    if (q && q.uid === uid) out = q.out || [];
    COLS.forEach(shape);
    if (since) onState('ok'); else { const t = setTimeout(() => onState('slow'), 8000); await pull(); clearTimeout(t); if (!since) onState('ok'); }
    sync(); clearInterval(timer); timer = setInterval(sync, 5000);
    addEventListener('online', sync); addEventListener('offline', sync); document.addEventListener('visibilitychange', sync);
    return { uid: null };
  }

  /* ---------- 사진 ---------- */
  const signs = LS.get('signs', {}); let asks = new Set(), asking = 0;
  const local = {};
  const path = id => `${uid}/${id}.jpg`;
  function photoUrl(id) {
    if (local[id]) return local[id];
    const s = signs[id]; if (s && s.u && s.t > Date.now() + 864e5) return s.u;
    asks.add(id); clearTimeout(asking); asking = setTimeout(sign, 30); return s?.u || BLANK;
  }
  async function sign() {
    const ids = [...asks].slice(0, 100); if (!ids.length || !sb) return; ids.forEach(i => asks.delete(i));
    const { data } = await sb.storage.from('rb-photos').createSignedUrls(ids.map(path), 30 * 86400).catch(() => ({}));
    (data || []).forEach((r, i) => { const id = ids[i]; if (!r.signedUrl) return; signs[id] = { u: r.signedUrl, t: Date.now() + 30 * 864e5 }; document.querySelectorAll(`img[data-p="${id}"]`).forEach(m => { m.classList.remove('lost'); m.src = r.signedUrl; }); });
    for (const k in signs) if (signs[k].t < Date.now()) delete signs[k];
    LS.set('signs', signs); if (asks.size) sign();
  }
  /* 긴 변 1280px JPEG 로 줄여서 올린다. 다시 그리면서 촬영 위치 같은 숨은 정보는 빠진다. */
  async function upload(file) {
    const src = URL.createObjectURL(file), img = new Image();
    try { img.src = src; await img.decode(); } catch { URL.revokeObjectURL(src); throw { code: 'decode' }; }
    const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(src);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); if (!blob) throw { code: 'decode' };
    const id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    const { error } = await sb.storage.from('rb-photos').upload(path(id), blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (error) throw { code: /quota|exceeded|full/i.test(error.message || '') ? 'quota_or_state' : 'net' };
    local[id] = URL.createObjectURL(blob); return id;
  }
  /* 어느 기록에도 남아 있지 않은 사진만 지운다 */
  const dropPhoto = p => { if (p && sb && !S.shots.some(x => x.p === p)) { delete signs[p]; sb.storage.from('rb-photos').remove([path(p)]).catch(() => {}); } };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const forget = () => { ['docs', 'out', 'signs'].forEach(k => LS.set(k, null)); out = []; };
  return { open, id, upload, dropPhoto, photoUrl, photos: () => !!sb, left: () => out.length, sync, forget, set: (p, d) => write(p, 'set', d), patch: (p, d) => write(p, 'patch', d), del: p => write(p, 'del') };
})();
