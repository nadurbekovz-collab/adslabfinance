// Замок: приложение лежит зашифрованным, ключ сервер отдаёт только владельцу после входа. Работает и на старых iPhone (iOS 14+).
(function () {
  if (top !== self) { document.documentElement.hidden = true; return; }
  var c = document.body.dataset, SK = c.session, mem = null, ref = null, $ = function (i) { return document.getElementById(i); };
  function E(code) { var e = new Error(code); e.code = code; return e; }
  function get() { try { return JSON.parse(localStorage.getItem(SK)) || mem; } catch (e) { return mem; } }
  function set(v) { mem = v; try { localStorage.setItem(SK, JSON.stringify(v)); } catch (e) { /* приватный режим */ } }
  function del() { mem = null; try { localStorage.removeItem(SK); } catch (e) { /* приватный режим */ } }
  async function net(u, o) { try { return await fetch(u, o); } catch (e) { throw E('network'); } }
  function post(u, b) { return net(c.supa + u, { method: 'POST', cache: 'no-store', headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); }
  async function js(r) { try { return await r.json(); } catch (e) { return {}; } }
  function keep(d) { var o = get() || {}; set({ email: (d.user && d.user.email) || o.email || '', access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600) }); }
  async function renew(s) {
    var r = await post('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token }), d = await js(r);
    if (r.ok && d.access_token) { keep(d); return d.access_token; }
    var n = get(); if (n && n.access_token && n.access_token !== s.access_token) return n.access_token;
    if (r.status >= 500 || r.status === 429) throw E('network');
    del(); throw E('auth');
  }
  async function token() {
    var s = get(); if (!s || !s.access_token) throw E('auth');
    if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
    if (!ref) ref = renew(s).finally(function () { ref = null; });
    return ref;
  }
  var MSG = { auth: '', forbidden: 'У этой почты нет доступа.', network: 'Нет связи с сервером. Проверь интернет и обнови страницу.', broken: 'Приложение не открылось. Обнови страницу.' };
  function login(code) { $('gwait').hidden = true; $('gform').hidden = false; $('gmsg').textContent = code in MSG ? MSG[code] : MSG.broken; var s = get(); $('gmail').value = (s && s.email) || ''; $('gother').hidden = code !== 'forbidden'; }
  function script(t) { return new Promise(function (ok, no) { var s = document.createElement('script'), u = URL.createObjectURL(new Blob([t], { type: 'text/javascript' })); s.src = u; s.onload = function () { URL.revokeObjectURL(u); ok(); }; s.onerror = function () { no(E('broken')); }; document.body.appendChild(s); }); }
  async function start() {
    var t = await token(), r = await net(c.supa + '/rest/v1/app_keys?select=key&app=eq.' + encodeURIComponent(c.name), { cache: 'no-store', headers: { apikey: c.key, Authorization: 'Bearer ' + t } });
    if (r.status === 401) { del(); throw E('auth'); } if (!r.ok) throw E('network');
    var row = (await r.json())[0]; if (!row || !row.key) throw E('forbidden');
    var f = await net(c.app); if (!f.ok) throw E('network');
    var b = new Uint8Array(await f.arrayBuffer()), raw = new Uint8Array(row.key.match(/../g).map(function (h) { return parseInt(h, 16); })), A;
    try {
      var k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      A = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, b.subarray(12))));
    } catch (e) { throw E('broken'); }
    $('gcss').remove(); $('gate').remove();
    if (A.css) { var st = document.createElement('style'); st.textContent = A.css; document.head.appendChild(st); }
    document.body.insertAdjacentHTML('afterbegin', A.html);
    // Пара логотипов: приложение × AdsLAB
    { const g = document.querySelector('.brand img'); if (g) { const m = g.cloneNode(); m.src = 'fin2-192.png'; m.alt = ''; const x = document.createElement('i'); x.textContent = '×'; x.setAttribute('aria-hidden', 'true'); x.style.cssText = 'font:400 18px/1 system-ui,sans-serif;opacity:.6;font-style:normal;margin:0 -4px'; g.before(m, x); [m, g].forEach((e) => { e.style.cssText = 'width:36px;height:36px;border-radius:10px'; }); const t = document.querySelector('.brand b'); if (t) { t.textContent = 'Финансы'; t.parentElement.style.flexBasis = '100%'; t.parentElement.parentElement.style.flexWrap = 'wrap'; } } }
    for (var i = 0; i < A.js.length; i++) await script(A.js[i]);
    // Настройки и доступ: кнопку видит только владелец. Сбой здесь не мешает приложению.
    if (window.AdsAccess) window.AdsAccess({ url: c.supa, key: c.key, token: token, place: function (b) { var h = $('refresh'); if (h) h.insertAdjacentElement('afterend', b); } }).catch(console.error);
  }
  $('gother').onclick = function () { del(); location.reload(); };
  $('gform').onsubmit = async function (e) {
    e.preventDefault(); var b = $('ggo'); b.disabled = true; $('gmsg').textContent = '';
    try {
      var r = await post('/auth/v1/token?grant_type=password', { email: $('gmail').value.trim(), password: $('gpass').value }), d = await js(r);
      if (!r.ok || !d.access_token) { $('gmsg').textContent = r.status === 429 ? 'Слишком много попыток. Подожди минуту.' : r.status === 400 ? 'Неверная почта или пароль.' : 'Не получилось войти. Попробуй ещё раз.'; return; }
      $('gpass').value = ''; mem = null; keep(d); $('gform').hidden = true; $('gwait').hidden = false; await start();
    } catch (x) { console.error(x); if ($('gate')) login(x.code); } finally { b.disabled = false; }
  };
  (async function () { var s = get(); if (!s || !s.access_token) return login('auth'); try { await start(); } catch (e) { console.error(e); if ($('gate')) login(e.code); } })();
})();
