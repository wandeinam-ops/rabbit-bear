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
  const gate = html => { const g = $('#gate'); g.innerHTML = html ? `<div class="gate"><section class="hero">${Art.meet(0, 'pebble', 'gourd')}${pair()}</section><div class="card">${html}</div></div>` : ''; $('#view').hidden = !!html; };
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
  function askLogin(msg) {
    Art.scope('g');
    gate(`<h1>둘만의 공간</h1><p class="sub">둘이 같은 이메일과 비밀번호로 들어와요. 폰마다 한 번만 로그인하면 계속 열려 있어요.</p>${openOut()}
<form id="gf"><label for="g-mail">이메일<input type="email" id="g-mail" autocomplete="username" autocapitalize="off"></label><label for="g-pw">비밀번호<input type="password" id="g-pw" autocomplete="current-password"></label><p id="gmsg" role="alert">${E(msg)}</p><button class="big">들어가기</button></form><button class="pill" id="g-re">연결 정보 바꾸기</button>`);
    return new Promise(done => {
      $('#g-re').onclick = () => { LS.set('conf', null); history.replaceState(null, '', location.pathname); location.reload(); };
      $('#gf').onsubmit = async e => {
        e.preventDefault(); const b = e.submitter || $('#gf .big'), m = $('#g-mail').value.trim(), p = $('#g-pw').value;
        if (!m || !p) { say('이메일과 비밀번호를 모두 적어 주세요.'); return; }
        busy(b, true); say('');
        const { data, error } = await sb.auth.signInWithPassword({ email: m, password: p }); busy(b, false);
        if (data?.session) { done(data.session.user.id); return; }
        say(/invalid login/i.test(error?.message || '') ? '이메일이나 비밀번호가 맞지 않아요.' : /confirm/i.test(error?.message || '') ? '이 계정은 아직 확인 전이에요. Supabase에서 Auto Confirm User로 다시 만들어 주세요.' : /api key/i.test(error?.message || '') ? '공개 키가 맞지 않아요. 연결 정보를 다시 넣어 주세요.' : '연결하지 못했어요. 인터넷이 된다면, 오래 쉬어서 저장소가 멈췄을 수 있어요. Supabase에서 다시 켜 주세요.');
      };
    });
  }
  const stored = () => { try { return JSON.parse(localStorage.getItem('fit-auth'))?.user?.id || null; } catch { return null; } };

  async function ready() {
    const c = config() || await askConfig();
    /* 아이폰은 홈 화면에 추가할 때 지금 주소를 그대로 쓰므로 연결 정보를 주소에 남겨 둔다 */
    if (ios && !standalone()) history.replaceState(null, '', '#c=' + enc(c)); else if (location.hash) history.replaceState(null, '', location.pathname);
    sb = supabase.createClient(c.url, c.key, { auth: { storageKey: 'fit-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    let uid = null;
    const { data } = await sb.auth.getSession().catch(() => ({}));
    uid = data?.session?.user?.id || stored();           /* 신호가 없어도 전에 로그인했으면 그대로 연다 */
    if (!uid) uid = await askLogin();
    sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') setTimeout(() => location.reload(), 50); });
    gate(''); navigator.storage?.persist?.().catch(() => {});
    return { sb, uid };
  }
  async function logout() { Store.forget(); await sb.auth.signOut({ scope: 'local' }).catch(() => {}); localStorage.removeItem('fit-auth'); location.reload(); }

  /* ---------- 홈 화면 추가 ---------- */
  function card() {
    if (standalone() || LS.get('noinst')) return '';
    const how = prompt ? '<button class="big" data-a="install">홈 화면에 추가</button>' : ios ? '<p>아래(또는 위)의 공유 버튼을 누르고 <b>홈 화면에 추가</b>를 고르세요. 앱으로 처음 열 때 한 번 더 로그인해요.</p>' : inapp ? '<p>크롬이나 삼성 인터넷으로 열면 홈 화면에 추가할 수 있어요.</p>' : '<p>브라우저 메뉴에서 <b>홈 화면에 추가</b>나 <b>앱 설치</b>를 고르세요.</p>';
    return `<section class="card wide inst"><div class="row"><img src="icons/icon-192.png" alt="" width="60" height="60"><div class="grow"><h2>앱처럼 쓰기</h2><p class="sub">아이콘이 생기고 전체 화면으로 열려요.</p></div><button class="rb" data-a="noinst" aria-label="이 안내 닫기">${Art.icon('x')}</button></div>${kakao ? openOut() : how}</section>`;
  }
  async function install() { if (!prompt) return; prompt.prompt(); await prompt.userChoice.catch(() => {}); prompt = null; }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  return { ready, link, logout, card, install, standalone };
})();
