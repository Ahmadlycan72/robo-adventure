/* Robo Adventure — simple username account (Supabase Auth REST).
   The user only ever sees a username + password. Internally the
   normalised username becomes a unique internal e-mail address:
   <username>@robo-adventure.internal  (never shown, never mailed). */
(() => {
  'use strict';
  const SUPABASE_URL = 'https://vnxlztjpdphftrjkcqmw.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_Lc6K64APMELYIBshAWHMzg_kfmbrKFk'; // publishable (client) key
  const EMAIL_DOMAIN = 'robo-adventure.internal';
  const STORE_KEY = 'robo-auth-session-v1';

  let session = loadSession();
  let mode = 'login'; // 'login' | 'signup'
  let busy = false;

  /* ---------- helpers ---------- */
  function normalizeUsername(raw) {
    return String(raw || '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0)) // Persian digits
      .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660)) // Arabic digits
      .replace(/\s+/g, '');
  }
  const usernameOk = u => /^[a-z0-9][a-z0-9._-]{2,23}$/.test(u) && !/[._-]$/.test(u) && !/\.\./.test(u);
  const emailFor = u => u + '@' + EMAIL_DOMAIN;

  function loadSession() {
    try { const s = JSON.parse(localStorage.getItem(STORE_KEY)); return s && s.access_token ? s : null; }
    catch { return null; }
  }
  function saveSession(data, username) {
    if (!data || !data.access_token) return null;
    session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || '',
      expires_at: data.expires_at || (Math.floor(Date.now() / 1000) + (data.expires_in || 3600)),
      username: username || (data.user && data.user.user_metadata && data.user.user_metadata.username) ||
        (data.user && data.user.email ? data.user.email.split('@')[0] : ''),
      user_id: data.user ? data.user.id : '',
      badge: (data.user && data.user.user_metadata && data.user.user_metadata.season1_badge) ||
        (session && session.username === (username || (data.user && data.user.user_metadata && data.user.user_metadata.username)) ? session.badge : null) || null
    };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(session)); } catch {}
    renderAccount();
    window.dispatchEvent(new CustomEvent('robo-auth-change', { detail: { reason: 'login' } }));
    return session;
  }
  function clearSession() {
    session = null;
    try { localStorage.removeItem(STORE_KEY); } catch {}
    renderAccount();
    window.dispatchEvent(new CustomEvent('robo-auth-change', { detail: { reason: 'logout' } }));
  }

  async function recordSeasonBadge(badge) {
    if (!session || !session.access_token || !badge || !Number.isInteger(badge.bestScore)) return null;
    if (session.badge && Number.isInteger(session.badge.bestScore) && session.badge.bestScore >= badge.bestScore) return session.badge;
    const data = await authFetch('/user', {
      method: 'PUT', token: session.access_token,
      body: { data: { username: session.username, season1_badge: badge } }
    });
    session.badge = (data && data.user_metadata && data.user_metadata.season1_badge) || badge;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(session)); } catch {}
    renderAccount();
    window.dispatchEvent(new CustomEvent('robo-auth-change', { detail: { reason: 'badge' } }));
    return session.badge;
  }

  async function authFetch(path, { method = 'POST', body, token } = {}) {
    let res;
    try {
      res = await fetch(SUPABASE_URL + '/auth/v1' + path, {
        method,
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': 'Bearer ' + (token || SUPABASE_KEY),
          'Content-Type': 'application/json'
        },
        body: body ? JSON.stringify(body) : undefined
      });
    } catch {
      throw new Error('اتصال به اینترنت برقرار نشد. دوباره تلاش کن. 🤖');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(friendlyError(data, res.status));
      err.code = data.error_code || data.code || '';
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function friendlyError(data, status) {
    const msg = String((data && (data.msg || data.message || data.error_description || data.error)) || '').toLowerCase();
    const code = String((data && (data.error_code || data.code)) || '');
    if (code === 'invalid_credentials' || msg.includes('invalid login credentials'))
      return 'یوزرنیم یا پسورد درست نیست. دوباره بررسی کن.';
    if (code === 'user_already_exists' || msg.includes('already registered') || msg.includes('already exists'))
      return 'این یوزرنیم قبلاً ساخته شده است. وارد شو یا یوزرنیم دیگری انتخاب کن.';
    if (code === 'email_not_confirmed' || msg.includes('email not confirmed'))
      return 'حسابت ساخته شد ولی هنوز فعال نشده است؛ کمی بعد دوباره وارد شو.';
    if (code === 'weak_password' || msg.includes('password should be') || msg.includes('weak'))
      return 'پسورد خیلی ساده یا کوتاه است؛ حداقل ۶ حرف انتخاب کن.';
    if (status === 429 || msg.includes('rate limit') || msg.includes('too many'))
      return 'تلاش‌های زیادی انجام شد. یک دقیقه صبر کن و دوباره تلاش کن.';
    if (msg.includes('signups not allowed') || code === 'signup_disabled')
      return 'ساخت حساب در حال حاضر بسته است.';
    if (msg.includes('invalid email') || msg.includes('unable to validate'))
      return 'این یوزرنیم قابل استفاده نیست؛ حروف انگلیسی و عدد انتخاب کن.';
    return 'مشکلی پیش آمد. دوباره تلاش کن.';
  }

  /* ---------- auth actions ---------- */
  async function signUp(username, password) {
    const data = await authFetch('/signup', {
      body: { email: emailFor(username), password, data: { username } }
    });
    // With e-mail confirmation on, an existing user comes back with no identities.
    if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
      throw new Error('این یوزرنیم قبلاً ساخته شده است. وارد شو یا یوزرنیم دیگری انتخاب کن.');
    if (data && data.access_token) return saveSession(data, username);
    // No session in the signup reply: sign in right away.
    return signIn(username, password);
  }
  async function signIn(username, password) {
    const data = await authFetch('/token?grant_type=password', {
      body: { email: emailFor(username), password }
    });
    return saveSession(data, username);
  }
  async function signOut() {
    const token = session && session.access_token;
    clearSession();
    if (token) { try { await authFetch('/logout', { token }); } catch {} }
  }
  async function restoreSession() {
    if (!session) return;
    renderAccount();
    const soon = Math.floor(Date.now() / 1000) + 120;
    if (session.expires_at && session.expires_at > soon) return;
    if (!session.refresh_token) { clearSession(); return; }
    try {
      const data = await authFetch('/token?grant_type=refresh_token', {
        body: { refresh_token: session.refresh_token }
      });
      saveSession(data, session.username);
    } catch { clearSession(); }
  }

  /* ---------- UI ---------- */
  const css = `
    .robo-auth{display:inline-flex;align-items:center;gap:8px}
    .robo-auth__btn{font:inherit;font-weight:700;font-size:14px;cursor:pointer;border:0;border-radius:999px;
      padding:9px 16px;color:#06281e;background:linear-gradient(135deg,#3dffb0,#25d6c8);
      box-shadow:0 4px 16px rgba(61,255,176,.35);transition:transform .15s,box-shadow .15s;white-space:nowrap}
    .robo-auth__btn:hover{transform:translateY(-1px);box-shadow:0 6px 20px rgba(61,255,176,.5)}
    .robo-auth__user{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:14px;color:#eafff5;
      background:rgba(61,255,176,.14);border:1px solid rgba(61,255,176,.45);border-radius:999px;padding:7px 13px;
      max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr}
    .robo-auth__out{font:inherit;font-weight:700;font-size:13px;cursor:pointer;border-radius:999px;padding:8px 14px;
      color:#ffd9d9;background:rgba(255,107,107,.14);border:1px solid rgba(255,107,107,.5);white-space:nowrap}
    .robo-auth__out:hover{background:rgba(255,107,107,.28)}
    .robo-auth-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-start;justify-content:center;
      padding:18px;overflow-y:auto;-webkit-overflow-scrolling:touch;background:rgba(3,12,20,.72);backdrop-filter:blur(6px)}
    .robo-auth-overlay[hidden]{display:none}
    .robo-auth-card{width:min(400px,100%);margin:auto;flex:none;border-radius:24px;padding:26px 24px 22px;color:#eafff5;position:relative;
      background:linear-gradient(160deg,#0d2b3a,#081a2e 60%,#0a2436);border:1px solid rgba(61,255,176,.35);
      box-shadow:0 24px 60px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.04) inset;font-family:inherit}
    .robo-auth-card h2{margin:0 0 4px;font-size:22px;text-align:center}
    .robo-auth-card p.sub{margin:0 0 18px;text-align:center;color:#a9d8c8;font-size:14px;line-height:1.9}
    .robo-auth-x{position:absolute;top:12px;inset-inline-end:12px;width:34px;height:34px;border-radius:50%;border:0;
      cursor:pointer;font-size:16px;color:#cfeee2;background:rgba(255,255,255,.08)}
    .robo-auth-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:rgba(255,255,255,.07);
      border-radius:999px;padding:5px;margin-bottom:18px}
    .robo-auth-tabs button{font:inherit;font-weight:700;cursor:pointer;border:0;border-radius:999px;padding:9px;
      color:#a9d8c8;background:transparent}
    .robo-auth-tabs button[aria-selected="true"]{color:#06281e;background:linear-gradient(135deg,#3dffb0,#25d6c8)}
    .robo-auth-card label{display:block;font-weight:700;font-size:14px;margin:0 0 6px}
    .robo-auth-card input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;direction:ltr;text-align:left;
      border-radius:14px;border:1.5px solid rgba(61,255,176,.35);background:rgba(0,0,0,.28);color:#fff;
      padding:12px 14px;margin-bottom:6px;outline:none}
    .robo-auth-card input:focus{border-color:#3dffb0;box-shadow:0 0 0 3px rgba(61,255,176,.25)}
    .robo-auth-hint{font-size:12.5px;color:#8fc7b4;margin:0 0 14px;line-height:1.9}
    .robo-auth-err{display:none;border-radius:14px;padding:11px 14px;margin:0 0 14px;font-size:14px;line-height:1.9;
      color:#ffe1e1;background:rgba(255,107,107,.16);border:1px solid rgba(255,107,107,.55)}
    .robo-auth-err.show{display:block}
    .robo-auth-submit{width:100%;font:inherit;font-weight:800;font-size:16px;cursor:pointer;border:0;border-radius:999px;
      padding:13px;color:#06281e;background:linear-gradient(135deg,#3dffb0,#25d6c8);
      box-shadow:0 8px 22px rgba(61,255,176,.35)}
    .robo-auth-submit:disabled{opacity:.6;cursor:wait}
    .robo-auth-switch{margin:14px 0 0;text-align:center;font-size:14px;color:#a9d8c8}
    .robo-auth-switch button{font:inherit;font-weight:800;cursor:pointer;border:0;background:none;color:#3dffb0;padding:0}
    @media (max-width:560px){.robo-auth{gap:4px}.robo-auth__btn{padding:8px 9px;font-size:12px;min-height:40px}.robo-auth__user{max-width:104px;font-size:12px;padding:7px 9px}.robo-auth__out{padding:7px 8px;font-size:12px;min-height:40px}}
  `;

  let accountEl, overlay, form, userInput, passInput, errBox, submitBtn, titleEl, subEl, switchEl, authOpener = null;

  function buildUI() {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    accountEl = document.createElement('span');
    accountEl.className = 'robo-auth';
    accountEl.id = 'robo-auth';
    const meta = document.querySelector('.topbar__meta');
    if (meta) meta.prepend(accountEl);
    else { accountEl.style.cssText = 'position:fixed;top:12px;inset-inline-end:12px;z-index:9998'; document.body.appendChild(accountEl); }

    overlay = document.createElement('div');
    overlay.className = 'robo-auth-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="robo-auth-card" role="dialog" aria-modal="true" aria-labelledby="robo-auth-title">' +
        '<button type="button" class="robo-auth-x" aria-label="بستن">✕</button>' +
        '<h2 id="robo-auth-title">🤖 حساب روبو</h2>' +
        '<p class="sub"></p>' +
        '<div class="robo-auth-tabs" role="tablist">' +
          '<button type="button" role="tab" data-mode="login">ورود</button>' +
          '<button type="button" role="tab" data-mode="signup">ساخت حساب</button>' +
        '</div>' +
        '<form novalidate>' +
          '<label for="robo-auth-username">یوزرنیم</label>' +
          '<input id="robo-auth-username" name="username" autocomplete="username" autocapitalize="none"' +
            ' autocorrect="off" spellcheck="false" placeholder="مثلاً robo_hero" maxlength="24">' +
          '<p class="robo-auth-hint">حروف انگلیسی، عدد، نقطه، خط تیره و زیرخط؛ بین ۳ تا ۲۴ حرف. ایمیل و موبایل لازم نیست! 🎉 نام کاربری و بهترین نشانت در Supabase ذخیره می‌شود تا در ورود بعدی دیده شود.</p>' +
          '<label for="robo-auth-password">پسورد</label>' +
          '<input id="robo-auth-password" name="password" type="password" autocomplete="current-password"' +
            ' placeholder="حداقل ۶ حرف">' +
          '<p class="robo-auth-hint">پسوردت را یادت نگه دار؛ بازیابی با ایمیل نداریم.</p>' +
          '<p class="robo-auth-err" role="alert" aria-live="polite"></p>' +
          '<button type="submit" class="robo-auth-submit"></button>' +
        '</form>' +
        '<p class="robo-auth-switch"></p>' +
      '</div>';
    document.body.appendChild(overlay);

    form = overlay.querySelector('form');
    userInput = overlay.querySelector('#robo-auth-username');
    passInput = overlay.querySelector('#robo-auth-password');
    errBox = overlay.querySelector('.robo-auth-err');
    submitBtn = overlay.querySelector('.robo-auth-submit');
    titleEl = overlay.querySelector('#robo-auth-title');
    subEl = overlay.querySelector('.sub');
    switchEl = overlay.querySelector('.robo-auth-switch');

    overlay.querySelector('.robo-auth-x').addEventListener('click', closeModal);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !overlay.hidden) closeModal(); });
    overlay.querySelectorAll('.robo-auth-tabs button').forEach(b =>
      b.addEventListener('click', () => setMode(b.dataset.mode)));
    form.addEventListener('submit', onSubmit);
    renderAccount();
    setMode('login');
  }

  function renderAccount() {
    if (!accountEl) return;
    accountEl.innerHTML = '';
    if (session && session.username) {
      const chip = document.createElement('span');
      chip.className = 'robo-auth__user';
      chip.title = session.username + (session.badge && session.badge.name ? ' • ' + session.badge.name : '');
      chip.textContent = '🤖 ' + session.username + (session.badge && session.badge.emoji ? ' ' + session.badge.emoji : '');
      const out = document.createElement('button');
      out.type = 'button';
      out.className = 'robo-auth__out';
      out.textContent = 'خروج';
      out.addEventListener('click', () => signOut());
      accountEl.append(chip, out);
    } else {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'robo-auth__btn';
      btn.textContent = '👤 ورود / ساخت حساب';
      btn.addEventListener('click', () => openModal('login', btn));
      accountEl.appendChild(btn);
    }
  }

  function setMode(next) {
    mode = next;
    overlay.querySelectorAll('.robo-auth-tabs button').forEach(b =>
      b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
    const signup = mode === 'signup';
    titleEl.textContent = signup ? '🚀 ساخت حساب روبو' : '🤖 ورود به حساب روبو';
    subEl.textContent = signup
      ? 'فقط یک یوزرنیم و پسورد انتخاب کن؛ همین!'
      : 'یوزرنیم و پسوردت را وارد کن تا ماجراجویی ادامه پیدا کند.';
    submitBtn.textContent = signup ? 'ساخت حساب ✨' : 'ورود 🚀';
    passInput.autocomplete = signup ? 'new-password' : 'current-password';
    switchEl.innerHTML = '';
    switchEl.append(signup ? 'قبلاً حساب ساخته‌ای؟ ' : 'هنوز حساب نداری؟ ');
    const link = document.createElement('button');
    link.type = 'button';
    link.textContent = signup ? 'وارد شو' : 'حساب بساز';
    link.addEventListener('click', () => setMode(signup ? 'login' : 'signup'));
    switchEl.appendChild(link);
    showError('');
  }

  function focusQuietly(el) {
    if (!el || typeof el.focus !== 'function') return;
    try { el.focus({ preventScroll: true }); } catch { try { el.focus(); } catch {} }
  }
  function openModal(next, trigger) {
    authOpener = trigger || document.activeElement;
    setMode(next || 'login');
    overlay.hidden = false;
    setTimeout(() => focusQuietly(userInput), 30);
  }
  function closeModal() {
    if (overlay.hidden) return;
    const target = authOpener && document.contains(authOpener) ? authOpener : accountEl && accountEl.querySelector('button');
    overlay.hidden = true;
    passInput.value = '';
    showError('');
    authOpener = null;
    focusQuietly(target);
  }
  function showError(text) { errBox.textContent = text; errBox.classList.toggle('show', !!text); }

  async function onSubmit(e) {
    e.preventDefault();
    if (busy) return;
    const username = normalizeUsername(userInput.value);
    const password = passInput.value;
    if (!usernameOk(username))
      return showError('یوزرنیم باید ۳ تا ۲۴ حرف باشد و فقط حروف انگلیسی، عدد، نقطه، خط تیره یا زیرخط داشته باشد.');
    if (!password || password.length < 6)
      return showError('پسورد باید حداقل ۶ حرف باشد.');
    userInput.value = username;
    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = mode === 'signup' ? 'در حال ساخت حساب…' : 'در حال ورود…';
    showError('');
    try {
      if (mode === 'signup') await signUp(username, password);
      else await signIn(username, password);
      closeModal();
    } catch (err) {
      showError(err && err.message ? err.message : 'مشکلی پیش آمد. دوباره تلاش کن.');
    } finally {
      busy = false;
      submitBtn.disabled = false;
      submitBtn.textContent = mode === 'signup' ? 'ساخت حساب ✨' : 'ورود 🚀';
    }
  }

  window.RoboAuth = {
    get username() { return session ? session.username : null; },
    get session() { return session; },
    get badge() { return session ? session.badge : null; },
    recordSeasonBadge,
    signOut
  };

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', () => { buildUI(); restoreSession(); });
  else { buildUI(); restoreSession(); }
})();
