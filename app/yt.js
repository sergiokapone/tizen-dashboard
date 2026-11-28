/* Wrapper injected by TizenBrew into YouTube TV when YouTube is started from the dashboard.
   1. Loads the original TizenTube user script (npm @foxreis/tizentube) unchanged.
   2. Yellow key -> back to the clock dashboard.
   3. After the TV wakes up (page hidden longer than AWAY_MS) -> back to the clock dashboard. */
(function () {
  'use strict';
  if (window.__dashWrapper) return;
  var host = location.hostname;
  var DASH = 'http://127.0.0.1:8081/module/' + encodeURIComponent('gh/sergiokapone/tizen-dashboard') + '/app/index.html';
  if (!/(^|\.)youtube\.com$/.test(host) || window.top !== window) return;
  window.__dashWrapper = true;

  // 1. original TizenTube
  try {
    var x = new XMLHttpRequest();
    x.open('GET', 'https://cdn.jsdelivr.net/npm/@foxreis/tizentube/dist/userScript.js', false);
    x.send();
    if (x.status === 200) (0, eval)(x.responseText);
    else console.error('[dash] TizenTube load failed: HTTP ' + x.status);
  } catch (e) { console.error('[dash] TizenTube load failed', e); }

  function toDash() { location.href = DASH; }

  // short hint so it is visible that the wrapper is active
  function hint() {
    if (!document.body) return setTimeout(hint, 500);
    var d = document.createElement('div');
    d.textContent = 'Жёлтая кнопка — часы';
    d.style.cssText = 'position:fixed;right:3vw;bottom:4vh;z-index:99999;background:rgba(20,26,40,.9);color:#e0c341;' +
      'font:2vw Arial,sans-serif;padding:1vw 2vw;border-radius:1vw;pointer-events:none';
    document.body.appendChild(d);
    setTimeout(function () { d.parentNode && d.parentNode.removeChild(d); }, 6000);
  }
  hint();

  // 2. yellow key
  try { tizen.tvinputdevice.registerKey('ColorF2Yellow'); } catch (e) {}
  document.addEventListener('keydown', function (e) {
    if (e.keyCode === 405) { e.preventDefault(); e.stopPropagation(); toDash(); }
  }, true);

  // 3. back to the clock after the TV was off / app was in background for a while
  var AWAY_MS = 2 * 60 * 1000, hiddenAt = 0, lastTick = Date.now();
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) toDash();
  });
  // fallback: timers are frozen while the TV sleeps - a big gap means it woke up
  setInterval(function () {
    var now = Date.now();
    if (now - lastTick > AWAY_MS) toDash();
    lastTick = now;
  }, 5000);
})();
