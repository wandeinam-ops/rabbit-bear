/* 처음 연결, 로그인, 홈 화면 추가 안내 */
const Web = (() => {
  const $ = s => document.querySelector(s), E = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), kakao = /KAKAOTALK/i.test(ua), inapp = kakao || /NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(ua);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let prompt = null, sb = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; dispatchEvent(new Event('fit-install')); });
  addEventListener('appinstalled', () => { prompt = null; dispatchEvent(new Event('fit-install')); });

  /* ---------- 연결 정보: 프로젝트 주소와 공개 키. 둘 다 공개돼도 되는 값이고, 기록은 로그인해야 보인다 ---------- */
  const enc = c => btoa(JSON.stringify([c.url, c.key])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const dec = s => { try { const [url, key] = JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/'))); return check(url, key); } catch { return null; } };
  function role(key) { try { return JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role; } catch { return ''; } }
  function check(url, key) {
    url = String(url || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, ''); key = String(key || '').trim();
    const okUrl = /^https:\/\/[a-z0-9]{15,30}\.supabase\.co$/.test(url) || /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) && /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
    const okKey = /^sb_publishable_[\w-]{10,80}$/.test(key) || role(key) === 'anon';
    return okUrl && okKey ? { url, key } : null;
  }
  const secret = key => /^sb_secret_/.test(key.trim()) || role(key) === 'service_role';
  const fromText = t => { const m = String(t).match(/#c=([\w-]+)/); return m ? dec(m[1]) : null; };
  function config() {
    const h = fromText(location.hash); if (h) { LS.set('conf', h); return h; }
    const c = LS.get('conf'); return c ? check(c.url, c.key) : null;
  }
  const link = () => { const c = LS.get('conf'); return location.origin + location.pathname.replace(/index\.html$/, '') + '#c=' + enc(c); };

  /* ---------- 문 앞 화면 ---------- */
  const gate = (html, more = '') => { const g = $('#gate'); g.innerHTML = html ? `<div class="gate"><section class="hero">${Art.meet(0, 'pebble', 'gourd')}${pair()}</section><div class="card">${html}</div>${more}</div>` : ''; $('#view').hidden = !!html; };
  const pair = () => `<svg class="duo" viewBox="0 0 360 310" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${[['pebble', 94], ['gourd', 266]].map(([c, x]) => `<g transform="translate(${x} 198.8) scale(1.08)">${Art.char(c, { pose: 'cheer', flip: x > 200 })}</g>`).join('')}</svg>`;
  const busy = (b, on) => { b.disabled = on; b.classList.toggle('busy', on); };
  const say = t => { const m = $('#gmsg'); if (m) m.textContent = t || ''; };
  const openOut = () => kakao ? `<a class="big" href="kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}">기본 브라우저로 열기</a><small>카카오톡 안에서는 홈 화면에 추가할 수 없어요.</small>` : '';

  function askConfig() {
    Art.scope('g');
    gate(`<h1>처음 연결하기</h1><p class="sub">한 번만 하면 돼요. 아내나 남편에게 받은 링크가 있으면 첫 칸에 그대로 붙여 넣으세요.</p>
<form id="gf"><label for="g-url">프로젝트 주소 또는 받은 링크<input type="url" id="g-url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://….supabase.co"></label>
<label for="g-key" id="g-kl">공개 키 (publishable key)<input type="text" id="g-key" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sb_publishable_…"></label><p id="gmsg" role="alert"></p><button class="big">연결하기</button></form>`);
    return new Promise(done => {
      const u = $('#g-url'), k = $('#g-key');
      u.oninput = () => { $('#g-kl').hidden = !!fromText(u.value); };
      $('#gf').onsubmit = e => {
        e.preventDefault(); const l = fromText(u.value);
        if (!l && secret(k.value)) { k.value = ''; say('그건 비밀 키라서 넣으면 안 돼요. sb_publishable_ 로 시작하는 공개 키를 넣어 주세요.'); return; }
        const c = l || check(u.value, k.value); if (!c) { say('주소는 https://영문숫자.supabase.co, 키는 sb_publishable_ 로 시작해야 해요.'); return; }
        LS.set('conf', c); done(c);
      };
    });
  }
  /* ---------- 각자의 코드 ----------
     코드 하나가 한 사람의 것이라, 코드를 넣으면 누구인지도 함께 정해진다. 첫 숫자가 홀수면 남편, 짝수면 아내 */
  const SEAT = { bear: '남편', rabbit: '아내' }, clean = t => String(t || '').replace(/\D/g, '').slice(0, 8), spaced = c => c.slice(0, 4) + ' ' + c.slice(4);
  const mailOf = c => (Number(c[0]) % 2 ? 'bear' : 'rabbit') + '@mallang.invalid';
  const seatOf = s => { const w = s?.user?.app_metadata?.who; return SEAT[w] ? w : null; };
  async function seats(body) {
    const c = LS.get('conf'), r = await fetch(c.url + '/functions/v1/seat', { method: 'POST', headers: { apikey: c.key, 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({})); return r.ok ? j : { error: j.error || 'fail', taken: j.taken };
  }
  async function enter(code) {
    const { data, error } = await sb.auth.signInWithPassword({ email: mailOf(code), password: code }).catch(e => ({ error: e }));
    if (seatOf(data?.session)) { LS.set('code', code); return { session: data.session }; }
    return { bad: /invalid login/i.test(error?.message || ''), many: error?.status === 429, error };
  }
  function askCode(msg) {
    Art.scope('g');
    gate(`<h1>코드로 들어가기</h1><p class="sub">받은 숫자 8자리를 넣으세요. 폰마다 한 번만 하면 계속 열려 있어요.</p>
<form id="gf"><label for="g-code">내 코드<input type="text" inputmode="numeric" id="g-code" maxlength="9" placeholder="0000 0000" autocomplete="off" enterkeyhint="go"></label><p id="gmsg" role="alert">${E(msg)}</p><button class="big">들어가기</button></form>
<div id="g-new" hidden><p class="sub">처음이면 내 코드를 먼저 받으세요.</p><div class="row">${Object.entries(SEAT).map(([w, n]) => `<button class="pill grow" data-seat="${w}">${n} 코드 받기</button>`).join('')}</div></div>`, `<div id="g-inst">${card(1)}</div>`);
    const mark = taken => { const bs = [...document.querySelectorAll('[data-seat]')]; if (!Array.isArray(taken) || !bs.length) return; bs.forEach(b => { const t = taken.includes(b.dataset.seat); b.disabled = t; if (t) b.textContent = SEAT[b.dataset.seat] + ' 코드는 받았어요'; }); $('#g-new').hidden = taken.length > 1; };
    seats().then(r => mark(r.taken)).catch(() => {});
    return new Promise(done => {
      const i = $('#g-code'); i.oninput = () => { const c = clean(i.value); i.value = c.length > 4 ? spaced(c) : c; };
      $('#gf').onsubmit = async e => {
        e.preventDefault(); const b = $('#gf .big'), c = clean(i.value); if (c.length < 8) { say('숫자 8자리를 모두 넣어 주세요.'); i.focus(); return; }
        busy(b, true); say(''); const r = await enter(c); busy(b, false); if (r.session) { done(r.session); return; }
        say(r.bad ? '맞는 코드가 아니에요. 숫자를 다시 확인해 주세요.' : r.many ? '여러 번 틀려서 잠시 막혔어요. 몇 분 뒤에 다시 해 주세요.' : '연결하지 못했어요. 인터넷이 된다면, 오래 쉬어서 저장소가 멈췄을 수 있어요. Supabase에서 다시 켜 주세요.');
      };
      document.querySelectorAll('[data-seat]').forEach(b => { b.onclick = async () => {
        busy(b, true); say(''); const r = await seats({ seat: b.dataset.seat }).catch(() => ({ error: 'net' })); busy(b, false);
        if (r.code) { LS.set('code', r.code); showCode(r.seat, r.code, done); return; }
        if (r.taken) mark(r.taken); say(r.error === 'taken' ? '이 코드는 이미 받았어요. 받은 숫자를 위에 넣어 주세요.' : '코드를 받지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.');
      }; });
    });
  }
  function showCode(seat, code, done) {
    gate(`<h1>${SEAT[seat]} 코드가 나왔어요</h1><p class="code num">${spaced(code)}</p><p class="sub">다른 폰이나 홈 화면 앱에서 들어올 때 이 숫자만 넣으면 돼요. 잊지 않게 지금 적어 두세요.</p><p id="gmsg" role="alert"></p><div class="row"><button class="pill" id="g-copy">복사하기</button><button class="big grow" id="g-go">시작하기</button></div>`);
    $('#g-copy').onclick = e => navigator.clipboard.writeText(spaced(code)).then(() => { e.target.textContent = '복사했어요'; }, () => say('복사하지 못했어요. 숫자를 적어 두세요.'));
    $('#g-go').onclick = async e => { const b = e.target; busy(b, true); const r = await enter(code); busy(b, false); if (r.session) done(r.session); else say('연결하지 못했어요. 잠시 뒤에 다시 눌러 주세요.'); };
  }
  const stored = () => { try { const s = JSON.parse(localStorage.getItem('fit-auth')); return seatOf(s) ? s : null; } catch { return null; } };
  let who = null;

  async function ready() {
    const c = config() || await askConfig();
    /* 아이폰은 홈 화면에 추가할 때 지금 주소를 그대로 쓰므로 연결 정보를 주소에 남겨 둔다 */
    if (ios && !standalone()) history.replaceState(null, '', '#c=' + enc(c)); else if (location.hash) history.replaceState(null, '', location.pathname);
    sb = supabase.createClient(c.url, c.key, { auth: { storageKey: 'fit-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    const { data } = await sb.auth.getSession().catch(() => ({}));
    let s = seatOf(data?.session) ? data.session : stored();           /* 신호가 없어도 전에 들어왔으면 그대로 연다 */
    const code = clean(LS.get('code'));
    if (!s && code.length === 8) { const r = await enter(code); if (r.session) s = r.session; else if (r.bad) LS.set('code', null); }
    if (!s) s = await askCode();
    who = seatOf(s);
    sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') setTimeout(() => location.reload(), 50); });
    gate(''); navigator.storage?.persist?.().catch(() => {});
    return { sb, uid: s.user.id };
  }
  async function logout() { Store.forget(); LS.set('code', null); await sb.auth.signOut({ scope: 'local' }).catch(() => {}); localStorage.removeItem('fit-auth'); location.reload(); }

  /* ---------- 홈 화면 추가 ---------- */
  /* first: 코드를 넣는 첫 화면. 먼저 홈 화면에 추가하면 코드를 한 번만 넣어도 된다 */
  function card(first) {
    if (standalone() || !first && LS.get('noinst')) return '';
    const how = prompt ? '<button class="big" data-a="install">홈 화면에 추가</button>' : ios ? '<p>아래(또는 위)의 공유 버튼을 누르고 <b>홈 화면에 추가</b>를 고르세요. 홈 화면 앱은 처음 열 때 코드를 넣어야 해요.</p>' : inapp ? '<p>크롬이나 삼성 인터넷으로 열면 홈 화면에 추가할 수 있어요.</p>' : '<p>브라우저 메뉴에서 <b>홈 화면에 추가</b>나 <b>앱 설치</b>를 고르세요.</p>';
    return `<section class="card wide inst"><div class="row"><img src="icons/icon-192.png" alt="" width="60" height="60"><div class="grow"><h2>${first ? '먼저 홈 화면에 추가하기' : '앱처럼 쓰기'}</h2><p class="sub">${first ? '추가한 앱을 열어서 코드를 받으면 더 편해요.' : '아이콘이 생기고 전체 화면으로 열려요.'}</p></div>${first ? '' : `<button class="rb" data-a="noinst" aria-label="이 안내 닫기">${Art.icon('x')}</button>`}</div>${kakao ? openOut() : how}</section>`;
  }
  async function install() { if (!prompt) return; prompt.prompt(); await prompt.userChoice.catch(() => {}); prompt = null; }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  addEventListener('fit-install', () => { const el = $('#g-inst'); if (el) el.innerHTML = card(1); });
  return { ios, ready, link, logout, card, install, standalone, who: () => who, code: () => { const c = clean(LS.get('code')); return c.length === 8 ? spaced(c) : ''; } };
})();
