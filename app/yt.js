/* Wrapper injected by TizenBrew into YouTube TV when YouTube is started from the clock screen.
   1. Loads the original TizenTube user script (npm @foxreis/tizentube) unchanged.
   2. Yellow key -> clock overlay on top of YouTube, video paused; OK / yellow / Back -> overlay off, video resumes.
   3. After the TV wakes up (timers frozen / page hidden > AWAY_MS) -> the same overlay.
   VER must equal the git tag this file is served from (see WRAP_VER in index.html). */
(function () {
  'use strict';
  if (window.__dashWrapper) return;
  var VER = '1.3.3';
  if (!/(^|\.)youtube\.com$/.test(location.hostname) || window.top !== window) return;
  window.__dashWrapper = true;

  var CDN = 'https://cdn.jsdelivr.net/gh/sergiokapone/tizen-dashboard@' + VER + '/app/';
  var AWAY_MS = 2 * 60 * 1000;

  function load(url) {
    try {
      var x = new XMLHttpRequest();
      x.open('GET', url, false);
      x.send();
      if (x.status === 200) { (0, eval)(x.responseText); return true; }
      console.error('[dash] ' + url + ': HTTP ' + x.status);
    } catch (e) { console.error('[dash] ' + url, e); }
    return false;
  }

  // Google settings handed over by the clock page: #dashGas=... (stripped before YouTube sees it), or window.name
  try {
    var m = /[#&]dashGas=([^&]*)/.exec(location.hash);
    if (m) {
      localStorage.setItem('dash.gas', decodeURIComponent(m[1]));
      history.replaceState(null, '', location.href.split('#')[0]);
    } else {
      var cfg = JSON.parse(window.name || '{}');
      if (cfg && typeof cfg.dashGas === 'string' && cfg.dashGas) localStorage.setItem('dash.gas', cfg.dashGas);
    }
  } catch (e) {}

  /* ---------- overlay ---------- */
  var dash = null, wasPlaying = false;
  function video() { return document.querySelector('video'); }
  function overlayOn() { return dash && dash.isVisible(); }
  function loadDash() {
    return !!window.Dash || load('https://raw.githubusercontent.com/sergiokapone/tizen-dashboard/main/app/dash.js?t=' +
        Math.floor(Date.now() / 300000)) || load(CDN + 'dash.js');
  }
  // what the video does while the clock is shown: 'pause' (default) or 'play' (clock see-through, video keeps going)
  function mode() { try { return localStorage.getItem('dash.ytMode') === 'play' ? 'play' : 'pause'; } catch (e) { return 'pause'; } }
  function play(v) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  function hint() {
    var K = '<span class="k" style="background:', E = '"></span>';
    return '<b>OK</b>, ' + K + '#e0c341' + E + ' или <b>Назад</b> &mdash; к YouTube &nbsp;&middot;&nbsp; ' +
      K + '#2f7fd8' + E + ' &mdash; видео: <b>' + (mode() === 'play' ? 'играет' : 'пауза') + '</b>';
  }
  function showClock() {
    if (!loadDash()) return;
    if (!document.body) return;
    if (!dash) dash = Dash.mount(document.body, { hint: hint() });
    if (overlayOn()) return;
    var v = video();
    wasPlaying = !!(v && !v.paused && !v.ended);
    if (v && wasPlaying && mode() === 'pause') v.pause();
    if (dash.setTransparent) dash.setTransparent(mode() === 'play');
    if (dash.setHint) dash.setHint(hint());
    dash.show();
  }
  function toggleMode() {
    var m = mode() === 'play' ? 'pause' : 'play';
    try { localStorage.setItem('dash.ytMode', m); } catch (e) {}
    var v = video();
    if (v) { if (m === 'pause' && !v.paused) { wasPlaying = true; v.pause(); } else if (m === 'play' && wasPlaying) play(v); }
    if (dash.setTransparent) dash.setTransparent(m === 'play');
    if (dash.setHint) dash.setHint(hint());
    dash.toast(m === 'play' ? 'Видео играет под часами' : 'Видео на паузе, пока открыты часы', 2500);
  }
  function hideClock() {
    if (!overlayOn()) return;
    dash.hide();
    var v = video();
    if (v && wasPlaying && v.paused) play(v);
    wasPlaying = false;
  }

  /* ---------- keys: registered BEFORE TizenTube, on window/capture ---------- */
  try { tizen.tvinputdevice.registerKey('ColorF2Yellow'); tizen.tvinputdevice.registerKey('ColorF3Blue'); } catch (e) {}
  function stop(e) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); }
  function onKey(e) {
    var k = e.keyCode || e.which;
    var yellow = k === 405 || e.key === 'ColorF2Yellow' || e.keyIdentifier === 'ColorF2Yellow';
    if (overlayOn()) {
      stop(e); // YouTube must not react while the clock is shown
      if (e.type !== 'keydown') return;
      if (k === 406) toggleMode();                                  // blue: pause <-> play under the clock
      else if (yellow || k === 13 || k === 10009 || k === 27) hideClock();
      return;
    }
    if (yellow) { stop(e); if (e.type === 'keydown') showClock(); }
  }
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);

  /* ---------- original TizenTube ---------- */
  load('https://cdn.jsdelivr.net/npm/@foxreis/tizentube/dist/userScript.js');

  /* ---------- air raid alert bar on top of YouTube ---------- */
  (function alerts() {
    if (!document.body) return setTimeout(alerts, 1000);
    if (loadDash() && Dash.alertBar) Dash.alertBar();
    if (window.Dash && Dash.powerWatch) Dash.powerWatch(); // warning 15 min before a planned power outage
  })();

  /* ---------- hint ---------- */
  (function hint() {
    if (!document.body) return setTimeout(hint, 500);
    var d = document.createElement('div');
    d.textContent = 'Жёлтая кнопка — часы';
    d.style.cssText = 'position:fixed;right:3vw;bottom:4vh;z-index:2147483001;background:rgba(20,26,40,.9);color:#e0c341;' +
      'font:2vw Arial,sans-serif;padding:1vw 2vw;border-radius:1vw;pointer-events:none';
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 6000);
  })();

  /* ---------- stuck video watchdog ----------
     On this TV (Tizen 5) a video sometimes "plays" but stays on the first frame: not paused, data loaded,
     currentTime stuck near 0. A page reload usually helps; do it once, at most every 10 min. */
  (function watchdog() {
    var since = 0, src = '';
    function toast(t) {
      var d = document.createElement('div');
      d.textContent = t;
      d.style.cssText = 'position:fixed;left:50%;top:6vh;transform:translateX(-50%);z-index:2147483001;' +
        'background:rgba(20,26,40,.92);color:#e8ecf4;font:2vw Arial,sans-serif;padding:1vw 2vw;border-radius:1vw;pointer-events:none';
      document.body.appendChild(d);
    }
    setInterval(function () {
      var v = video();
      if (!v || overlayOn() || v.paused || v.ended || v.readyState < 3 || v.currentTime > 0.5) { since = 0; return; }
      var s = v.currentSrc || v.src || '';
      if (s !== src) { src = s; since = 0; }
      if (!since) { since = Date.now(); return; }
      if (Date.now() - since < 12000) return;
      since = 0;
      var last = 0;
      try { last = +sessionStorage.getItem('dash.stuckReload') || 0; } catch (e) {}
      if (Date.now() - last < 10 * 60 * 1000) return;
      try { sessionStorage.setItem('dash.stuckReload', String(Date.now())); } catch (e) {}
      console.warn('[dash] video stuck at ' + v.currentTime + ', reloading');
      toast('Видео не пошло — перезапускаю YouTube…');
      setTimeout(function () { location.reload(); }, 1500);
    }, 2000);
  })();

  /* ---------- clock after the TV was off ---------- */
  var hiddenAt = 0, lastTick = Date.now();
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) showClock();
  });
  setInterval(function () { // timers are frozen while the TV sleeps - a big gap means it woke up
    var now = Date.now();
    if (now - lastTick > AWAY_MS) showClock();
    lastTick = now;
  }, 5000);
})();
