/* Clock / calendar / weather / Google photos + events screen.
   Used by app/index.html (stand-alone page) and by app/yt.js (overlay on top of YouTube).
   ES5 only (Tizen 5 = Chromium 63).

   var d = Dash.mount(rootElement, { hint: 'html' });
   d.show(); d.hide(); d.setGas(url); d.toast(text);                                     */
(function () {
  'use strict';
  if (window.Dash) return;

  var LAT = 50.45, LON = 30.52, CITY = 'Киев';
  var PHOTO_MS = 60 * 1000, INFO_MS = 15 * 60 * 1000, WEATHER_MS = 15 * 60 * 1000;

  var MONTHS_GEN = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  var MONTHS = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  var WD = ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
  var WD_SHORT = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];

  var CSS = [
    '.dsh{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;overflow:hidden;color:#e8ecf4;',
    ' font-family:"SamsungOneUI","Samsung Sans",Roboto,"Segoe UI",Arial,sans-serif;font-size:16px;line-height:1.25;',
    ' background:radial-gradient(ellipse at 20% 0%,#14213d 0%,#070a12 55%,#04050a 100%)}',
    '.dsh *{box-sizing:content-box}',
    '.dsh-bg{position:absolute;left:0;top:0;right:0;bottom:0;background-size:cover;background-position:center;opacity:0;transition:opacity 2s}',
    '.dsh-bg.on{opacity:1}',
    '.dsh-shade{position:absolute;left:0;top:0;right:0;bottom:0;display:none;',
    ' background:linear-gradient(90deg,rgba(4,6,12,.82) 0%,rgba(4,6,12,.45) 50%,rgba(4,6,12,.7) 100%),linear-gradient(0deg,rgba(4,6,12,.85) 0%,rgba(4,6,12,0) 45%)}',
    '.dsh.photo .dsh-shade{display:block}',
    '.dsh.tr{background:rgba(4,6,12,.45)}',
    '.dsh.tr .dsh-bg{display:none}',
    '.dsh.tr .dsh-shade{display:block}',
    '.dsh.tr .dsh-box{background:rgba(10,14,24,.7)}',
    '.dsh-root{position:absolute;left:4vw;right:4vw;top:5vh;bottom:5vh}',
    '.dsh-left{position:absolute;left:0;top:0;width:56%;bottom:0}',
    '.dsh-right{position:absolute;right:0;top:0;width:36%}',
    '.dsh-time{font-size:15vw;font-weight:200;line-height:1;letter-spacing:-.02em;white-space:nowrap;text-shadow:0 .3vw 1.5vw rgba(0,0,0,.5)}',
    '.dsh-time .sec{font-size:4vw;color:#9aa6bf;font-weight:300;letter-spacing:0;margin-left:.6vw}',
    '.dsh-date{font-size:2.6vw;color:#d5dced;margin-top:1.2vh;text-shadow:0 .2vw 1vw rgba(0,0,0,.6)}',
    '.dsh-date .wd{color:#f5c46b}',
    '.dsh-now{margin-top:5vh;height:9vw;position:relative}',
    '.dsh-now svg{width:9vw;height:9vw;position:absolute;left:0;top:0}',
    '.dsh-now .t{position:absolute;left:10.5vw;top:0;font-size:6.5vw;font-weight:300;line-height:1}',
    '.dsh-now .d{position:absolute;left:10.5vw;top:6.6vw;font-size:1.6vw;color:#d5dced;white-space:nowrap}',
    '.dsh-meta{font-size:1.4vw;color:#9aa6bf;margin-top:2vh}',
    '.dsh-meta span{margin-right:2.2vw;white-space:nowrap}',
    '.dsh-fxrow{font-size:1.4vw;margin-top:1.2vh;white-space:nowrap}',
    '.dsh-fx{color:#d5dced}',
    '.dsh-fx span{margin-right:2.2vw}',
    '.dsh-fx b{font-weight:400;color:#9aa6bf;margin-right:.5vw}',
    '.dsh-fx i{font-style:normal;font-size:1.15vw;margin-left:.5vw}',
    '.dsh-fx .up{color:#e48a8a}.dsh-fx .dn{color:#7fc77f}.dsh-fx .src{color:#6b7489;font-size:1.15vw}',
    '.dsh-box{background:rgba(10,14,24,.55);border:1px solid rgba(255,255,255,.08);border-radius:1.2vw;padding:1.3vw 1.6vw}',
    '.dsh-cal h2{margin:0 0 .8vw 0;font-weight:400;font-size:1.8vw;color:#e8ecf4}',
    '.dsh-cal table{width:100%;border-collapse:collapse;table-layout:fixed}',
    '.dsh-cal th{font-weight:400;font-size:1.1vw;color:#8995ad;padding-bottom:.4vw}',
    '.dsh-cal td{text-align:center;font-size:1.4vw;height:2.7vw;color:#d5dced;padding:0}',
    '.dsh-cal td.we,.dsh-cal th.we{color:#e48a8a}',
    '.dsh-cal td.other{color:#3e475c}',
    '.dsh-cal td.today span{display:inline-block;width:2.5vw;height:2.5vw;line-height:2.5vw;border-radius:50%;background:#f5c46b;color:#10131b;font-weight:600}',
    '.dsh-cal td.ev span{border-bottom:.25vw solid #6fa8dc}',
    '.dsh-ev{margin-top:1.2vw;display:none}',
    '.dsh-ev.on{display:block}',
    '.dsh-ev h3{margin:0 0 .6vw 0;font-weight:400;font-size:1.3vw;color:#8995ad}',
    '.dsh-ev .e{font-size:1.3vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:.25vw 0}',
    '.dsh-ev .e i{display:inline-block;width:.7vw;height:.7vw;border-radius:50%;margin-right:.7vw;vertical-align:.1vw}',
    '.dsh-ev .e b{font-weight:400;color:#f5c46b;display:inline-block;min-width:8.5vw}',
    '.dsh-ev .none{font-size:1.2vw;color:#5b6479}',
    '.dsh-fc{position:absolute;left:0;right:0;bottom:4vh}',
    '.dsh-fc .day{float:left;width:16.66%;text-align:center}',
    '.dsh-fc .n{font-size:1.4vw;color:#9aa6bf}',
    '.dsh-fc .day.today .n{color:#f5c46b}',
    '.dsh-fc svg{width:4.2vw;height:4.2vw;margin:.6vw 0}',
    '.dsh-fc .mx{font-size:1.8vw}',
    '.dsh-fc .mn{font-size:1.5vw;color:#8995ad;margin-left:.5vw}',
    '.dsh-fc .p{font-size:1.15vw;color:#6fa8dc;height:1.5vw}',
    '.dsh-hint{position:absolute;right:0;bottom:-2vh;font-size:1.05vw;color:#6b7489}',
    '.dsh-hint b{color:#9aa6bf;font-weight:400}',
    '.dsh-hint .k{display:inline-block;width:.9vw;height:.9vw;border-radius:.2vw;vertical-align:-.1vw}',
    '.dsh-status{position:absolute;left:0;bottom:-2vh;font-size:1.05vw;color:#5b6479}',
    '.dsh-al{color:#7fc77f}',
    '.dsh-al.city{color:#ff5a5a;font-weight:600}',
    '.dsh-al.obl{color:#f0a04b;font-weight:600}',
    '.dsh-albar{position:fixed;left:0;right:0;top:0;z-index:2147483500;display:none;text-align:center;color:#fff;',
    ' font:600 2.2vw/1 "SamsungOneUI",Roboto,Arial,sans-serif;padding:1.1vw 0;letter-spacing:.05em;',
    ' background:#c62828;box-shadow:0 .3vw 1.5vw rgba(0,0,0,.5);animation:dshpulse 2s ease-in-out infinite}',
    '.dsh-albar.obl{background:#d9822b}',
    '@keyframes dshpulse{0%,100%{opacity:1}50%{opacity:.75}}',
    '.dsh-pw{position:absolute;left:0;right:0;bottom:0;height:3.3vw;white-space:nowrap;display:none}',
    '.dsh.pw .dsh-pw{display:block}',
    '.dsh.pw .dsh-fc{bottom:6vh}',
    '.dsh.pw .dsh-fc svg{width:3.6vw;height:3.6vw;margin:.3vw 0}',
    '.dsh-pw .tx{position:absolute;left:0;top:.35vw;width:53%;overflow:hidden;text-overflow:ellipsis;font-size:1.3vw;color:#d5dced}',
    '.dsh-pw .tx b{font-weight:400;color:#9aa6bf;margin-right:.6vw}',
    '.dsh-pw .tx .on{color:#7fc77f}.dsh-pw .tx .off{color:#ff7a7a;font-weight:600}.dsh-pw .tx .may{color:#f0b450}',
    '.dsh-pw .tx i{font-style:normal;color:#6b7489;font-size:1.05vw;margin-left:.6vw}',
    '.dsh-pw .bar{position:absolute;left:55%;right:0;top:.5vw;height:1.2vw;border-radius:.3vw;overflow:hidden;background:#2a3142}',
    '.dsh-pw .c{float:left;width:2.0833%;height:100%}',
    '.dsh-pw .c.h{box-shadow:inset 1px 0 0 rgba(4,6,12,.55)}',
    '.dsh-pw .c.on{background:#3d8a55}.dsh-pw .c.off{background:#c94848}.dsh-pw .c.may{background:#b8862f}.dsh-pw .c.u{background:#2a3142}',
    '.dsh-pw .lbs{position:absolute;left:55%;right:0;top:1.95vw;height:1.2vw}',
    '.dsh-pw .lb{position:absolute;top:0;font-size:.95vw;color:#7a849b;transform:translateX(-50%)}',
    '.dsh-pw .lb.now{color:#e8ecf4;transform:none}',
    '.dsh-toast{position:absolute;left:50%;top:45%;transform:translateX(-50%);background:rgba(20,26,40,.95);',
    ' padding:1.2vw 2.4vw;border-radius:1vw;font-size:1.8vw;display:none;max-width:70vw;text-align:center}'
  ].join('');

  var WMO = {
    0: ['Ясно', 'clear'], 1: ['Преимущественно ясно', 'clear'], 2: ['Переменная облачность', 'partly'], 3: ['Пасмурно', 'cloud'],
    45: ['Туман', 'fog'], 48: ['Изморозь, туман', 'fog'],
    51: ['Слабая морось', 'rain'], 53: ['Морось', 'rain'], 55: ['Сильная морось', 'rain'],
    56: ['Ледяная морось', 'sleet'], 57: ['Ледяная морось', 'sleet'],
    61: ['Небольшой дождь', 'rain'], 63: ['Дождь', 'rain'], 65: ['Сильный дождь', 'rain'],
    66: ['Ледяной дождь', 'sleet'], 67: ['Ледяной дождь', 'sleet'],
    71: ['Небольшой снег', 'snow'], 73: ['Снег', 'snow'], 75: ['Сильный снег', 'snow'], 77: ['Снежная крупа', 'snow'],
    80: ['Ливень', 'rain'], 81: ['Ливень', 'rain'], 82: ['Сильный ливень', 'rain'],
    85: ['Снегопад', 'snow'], 86: ['Сильный снегопад', 'snow'],
    95: ['Гроза', 'storm'], 96: ['Гроза с градом', 'storm'], 99: ['Гроза с градом', 'storm']
  };
  function wmo(code) { return WMO[code] || ['—', 'cloud']; }

  var SUN = '<circle cx="32" cy="32" r="11" fill="#f5c46b"/><g stroke="#f5c46b" stroke-width="3.5" stroke-linecap="round">' +
    '<line x1="32" y1="6" x2="32" y2="13"/><line x1="32" y1="51" x2="32" y2="58"/><line x1="6" y1="32" x2="13" y2="32"/><line x1="51" y1="32" x2="58" y2="32"/>' +
    '<line x1="13.6" y1="13.6" x2="18.5" y2="18.5"/><line x1="45.5" y1="45.5" x2="50.4" y2="50.4"/><line x1="13.6" y1="50.4" x2="18.5" y2="45.5"/><line x1="45.5" y1="18.5" x2="50.4" y2="13.6"/></g>';
  var MOON = '<path d="M40 10a22 22 0 1 0 14 34A18 18 0 0 1 40 10z" fill="#c9d2e3"/>';
  function cloudPath(dx, dy, fill) {
    return '<path transform="translate(' + dx + ',' + dy + ')" d="M18 46h28a10 10 0 0 0 0-20 14 14 0 0 0-27-3A11 11 0 0 0 18 46z" fill="' + fill + '"/>';
  }
  function icon(kind, isDay) {
    var s = '<svg viewBox="0 0 64 64">';
    var light = '<g transform="translate(-6,-8) scale(0.8)">' + (isDay === false ? MOON : SUN) + '</g>';
    if (kind === 'clear') s += isDay === false ? MOON : SUN;
    else if (kind === 'partly') s += light + cloudPath(4, 2, '#aab4c8');
    else if (kind === 'cloud') s += cloudPath(0, -2, '#8995ad');
    else if (kind === 'fog') s += cloudPath(0, -8, '#7d8aa5') + '<g stroke="#7d8aa5" stroke-width="3" stroke-linecap="round"><line x1="12" y1="46" x2="52" y2="46"/><line x1="16" y1="53" x2="48" y2="53"/></g>';
    else {
      s += cloudPath(0, -8, kind === 'storm' ? '#6b7489' : '#8995ad');
      if (kind === 'rain' || kind === 'sleet') s += '<g stroke="#6fa8dc" stroke-width="3" stroke-linecap="round"><line x1="22" y1="44" x2="19" y2="52"/><line x1="32" y1="44" x2="29" y2="52"/><line x1="42" y1="44" x2="39" y2="52"/></g>';
      if (kind === 'snow' || kind === 'sleet') s += '<g fill="#e8ecf4"><circle cx="24" cy="56" r="2.6"/><circle cx="34" cy="51" r="2.6"/><circle cx="44" cy="57" r="2.6"/></g>';
      if (kind === 'storm') s += '<path d="M34 40l-8 12h6l-4 10 12-14h-6l4-8z" fill="#f5c46b"/>';
    }
    return s + '</svg>';
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function deg(t) { var v = Math.round(t); return (v > 0 ? '+' : (v < 0 ? '−' : '')) + Math.abs(v) + '°'; }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ls(k, v) {
    try { if (arguments.length > 1) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } else return localStorage.getItem(k); } catch (e) {}
    return null;
  }
  function getJSON(url, cb, timeout) {
    var x = new XMLHttpRequest();
    x.open('GET', url, true);
    x.timeout = timeout || 30000;
    x.onload = function () {
      if (x.status !== 200) return cb(new Error('HTTP ' + x.status));
      var j; try { j = JSON.parse(x.responseText); } catch (e) { return cb(e); }
      cb(null, j, x.responseText);
    };
    x.onerror = function () { cb(new Error('network')); };
    x.ontimeout = function () { cb(new Error('timeout')); };
    x.send();
  }

  /* ----- air raid alerts (Kyiv), via the Apps Script ?a=alerts proxy ----- */
  // One poller per page; listeners get {state:'city'|'oblast'|'none', since, end}.
  var AL = { timer: null, listeners: [], last: null };
  function hm(t) { var d = new Date(t); return d.getHours() + ':' + pad(d.getMinutes()); }
  function alertPoll() {
    var gas = ls('dash.gas');
    if (!gas) return;
    getJSON(gas + (gas.indexOf('?') < 0 ? '?' : '&') + 'a=alerts', function (err, j) {
      if (err || !j || j.error) return;
      var state = j.city && j.city.alertnow ? 'city' : (j.oblast && j.oblast.alertnow ? 'oblast' : 'none');
      var prev = ls('dash.alert.state') || 'none', now = Date.now();
      if (state !== 'none' && prev === 'none') ls('dash.alert.since', String(now));
      if (state === 'none' && prev !== 'none') ls('dash.alert.end', String(now));
      ls('dash.alert.state', state);
      AL.last = { state: state, since: +(ls('dash.alert.since') || 0), end: +(ls('dash.alert.end') || 0) };
      AL.listeners.forEach(function (fn) { try { fn(AL.last); } catch (e) {} });
    }, 30000);
  }
  function onAlerts(fn) {
    AL.listeners.push(fn);
    if (AL.last) fn(AL.last);
    if (!AL.timer) { AL.timer = setInterval(alertPoll, 30000); alertPoll(); }
  }
  function alertText(a) {
    return (a.state === 'city' ? 'Тревога в Киеве' : 'Тревога в Киевской области') +
      (a.since ? ' с ' + hm(a.since) : '');
  }
  // Kept as a no-op: older yt.js wrappers call it; the user does not want alerts on top of YouTube.
  function alertBar() { return null; }

  /* ----- power outage schedule (DTEK Kyiv region), public JSON mirror of dtek-krem.com.ua -----
     fact.data[<local midnight, unix s>][GPVx.y][hour 1..24] = yes | no | first | second | maybe | mfirst | msecond
     (first/second = no power in the first/second half of the hour); preset = DTEK weekly "possible" schedule. */
  var PW_URL = 'https://raw.githubusercontent.com/uapowerguardkit/outage-data-ua/main/data/kyiv-region.json';
  var PW_HALF = { yes: ['on', 'on'], no: ['off', 'off'], first: ['off', 'on'], second: ['on', 'off'],
    maybe: ['may', 'may'], mfirst: ['may', 'on'], msecond: ['on', 'may'] };
  function pwQueue() { return ls('dash.queue') || '5.1'; }
  function pwDay(j, group, day) { // {s: 48 half-hour states of the local day `day` (Date at 00:00), fact: bool} or null
    var h = null, fact = false, data = j.fact && j.fact.data, k;
    if (data) for (k in data) if (data.hasOwnProperty(k)) {
      var d = new Date(+k * 1000);
      if (d.getFullYear() === day.getFullYear() && d.getMonth() === day.getMonth() && d.getDate() === day.getDate() && data[k][group]) { h = data[k][group]; fact = true; }
    }
    if (!h) { var p = j.preset && j.preset.data && j.preset.data[group]; h = p && p[String(day.getDay() || 7)]; }
    if (!h) return null;
    var out = [];
    for (var i = 1; i <= 24; i++) { var v = PW_HALF[h[String(i)]] || ['u', 'u']; out.push(v[0], v[1]); }
    return { s: out, fact: fact };
  }
  function pwSlots(j, group, now) { // the next 48 half-hours from the current one: [{s, t}]
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    var a = pwDay(j, group, today), b = pwDay(j, group, tomorrow);
    if (!a) return null;
    var all = a.s.concat(b ? b.s : []), i0 = now.getHours() * 2 + (now.getMinutes() >= 30 ? 1 : 0), out = [];
    for (var i = i0; i < i0 + 48; i++) out.push({ s: all[i] || 'u', t: new Date(today.getTime() + i * 1800000) });
    return out;
  }
  // planned (fact) outages of a day as [{a: start Date, b: end Date}]
  function pwOutages(j, group, day) {
    var d = pwDay(j, group, day), out = [], i = 0;
    if (!d || !d.fact) return null;
    while (i < 48) {
      if (d.s[i] !== 'off') { i++; continue; }
      var k = i; while (k < 48 && d.s[k] === 'off') k++;
      out.push({ a: new Date(day.getTime() + i * 1800000), b: new Date(day.getTime() + k * 1800000) });
      i = k;
    }
    return out;
  }
  function pwHm(t, day) { // 24:00 for the end of `day`
    return (day && t.getDate() !== day.getDate() && t.getHours() === 0 && t.getMinutes() === 0) ? '24:00' : t.getHours() + ':' + pad(t.getMinutes());
  }
  function pwList(list, day) { return list.map(function (o) { return pwHm(o.a, day) + '–' + pwHm(o.b, day); }).join(', '); }
  function pwHours(list) {
    var m = 0; list.forEach(function (o) { m += (o.b - o.a) / 60000; });
    return Math.floor(m / 60) + ' ч' + (m % 60 ? ' ' + (m % 60) + ' мин' : '');
  }
  function pwSummary(j, group, now) { // [cssClass, text] - only planned outages, like the DTEK Telegram bots
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    var t = pwOutages(j, group, today), m = pwOutages(j, group, tomorrow);
    if (!t) return ['', 'на сегодня графика нет'];
    var cur = null, rest = [];
    t.forEach(function (o) { if (o.a <= now && now < o.b) cur = o; else if (o.a > now) rest.push(o); });
    if (cur) {
      var end = cur.b;
      if (pwHm(end, today) === '24:00' && m && m.length && m[0].a.getTime() === end.getTime()) end = m[0].b; // over midnight
      return ['off', 'Света нет до ' + pwHm(end, today) + (rest.length ? ' · далее ' + pwList(rest, today) : '')];
    }
    if (rest.length) return ['off', 'Сегодня без света: ' + pwList(t, today) + ' · ' + pwHours(t)];
    if (m && m.length) return ['off', 'Завтра без света: ' + pwList(m, tomorrow) + ' · ' + pwHours(m)];
    return ['on', 'Отключений по графику нет'];
  }
  function pwNext(j, group, now) { // the next planned outage that has not started yet, {a, b} or null
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), r = null;
    [today, new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)].forEach(function (day) {
      (pwOutages(j, group, day) || []).forEach(function (o) { if (!r && o.a > now) r = o; });
    });
    return r;
  }

  /* warning PW_WARN_MIN minutes before a planned outage: orange bar on top (clock page and over YouTube) */
  var PW_WARN_MIN = 15, PW = { data: null, bar: null };
  function pwLoad(cb) {
    getJSON(PW_URL + '?t=' + Math.floor(Date.now() / 300000), function (err, j, raw) {
      if (!err && j && (j.fact || j.preset)) { PW.data = j; ls('dash.power', raw); }
      if (cb) cb();
    });
  }
  function pwCheck() {
    if (!PW.data || !document.body) return;
    var now = new Date(), o = pwNext(PW.data, 'GPV' + pwQueue(), now);
    if (!o) return;
    var min = Math.ceil((o.a - now) / 60000);
    if (min > PW_WARN_MIN || ls('dash.pwWarned') === String(o.a.getTime())) return;
    ls('dash.pwWarned', String(o.a.getTime()));
    ensureCss();
    if (!PW.bar) { PW.bar = document.createElement('div'); PW.bar.className = 'dsh-albar obl'; document.body.appendChild(PW.bar); }
    var day = new Date(o.a.getFullYear(), o.a.getMonth(), o.a.getDate());
    PW.bar.textContent = 'Через ' + min + ' мин отключение света · ' + pwHm(o.a, day) + '–' + pwHm(o.b, day);
    PW.bar.style.display = 'block';
    clearTimeout(PW.hide);
    PW.hide = setTimeout(function () { PW.bar.style.display = 'none'; }, 2 * 60 * 1000);
  }
  function powerWatch() {
    if (PW.on) return; PW.on = true;
    try { var c = ls('dash.power'); if (c) PW.data = JSON.parse(c); } catch (e) {}
    pwLoad(pwCheck);
    setInterval(function () { pwLoad(); }, 10 * 60 * 1000);
    setInterval(pwCheck, 30 * 1000);
  }

  function ensureCss() {
    if (document.getElementById('dsh-css')) return;
    var st = document.createElement('style'); st.id = 'dsh-css'; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }
  function mount(host, opts) {
    opts = opts || {};
    ensureCss();
    var root = document.createElement('div');
    root.className = 'dsh';
    root.innerHTML =
      '<div class="dsh-bg"></div><div class="dsh-bg"></div><div class="dsh-shade"></div>' +
      '<div class="dsh-root"><div class="dsh-left"><div class="dsh-time">--:--</div><div class="dsh-date"></div>' +
      '<div class="dsh-now"></div><div class="dsh-meta"></div><div class="dsh-fxrow"><span class="dsh-fx"></span><span class="dsh-al"></span></div></div>' +
      '<div class="dsh-right"><div class="dsh-box"><div class="dsh-cal"></div>' +
      '<div class="dsh-ev"><h3>Ближайшие события</h3><div class="list"></div></div></div></div>' +
      '<div class="dsh-fc"></div><div class="dsh-pw"></div><div class="dsh-status"></div><div class="dsh-hint">' + (opts.hint || '') + '</div></div>' +
      '<div class="dsh-toast"></div>';
    host.appendChild(root);
    function q(c) { return root.querySelector(c); }
    var bgs = root.querySelectorAll('.dsh-bg'), bgIdx = 0;

    var st = { weather: null, info: null, lastDay: -1, gas: ls('dash.gas') || '', photoIdx: -1, timers: [], visible: false };

    /* ----- clock & calendar ----- */
    function tick() {
      var d = new Date();
      q('.dsh-time').innerHTML = d.getHours() + ':' + pad(d.getMinutes()) + '<span class="sec">' + pad(d.getSeconds()) + '</span>';
      if (d.getDate() !== st.lastDay) {
        st.lastDay = d.getDate();
        q('.dsh-date').innerHTML = '<span class="wd">' + WD[d.getDay()] + '</span>, ' + d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] + ' ' + d.getFullYear();
        renderCal(); renderWeather(); renderEvents();
      }
    }
    function eventDays() {
      var map = {};
      if (st.info && st.info.events) st.info.events.forEach(function (e) {
        map[e.all ? e.s : isoDate(new Date(e.s))] = 1;
      });
      return map;
    }
    function renderCal() {
      var today = new Date(), y = today.getFullYear(), m = today.getMonth(), evd = eventDays();
      var shift = (new Date(y, m, 1).getDay() + 6) % 7;
      var h = '<h2>' + MONTHS[m] + ' ' + y + '</h2><table><tr>';
      var heads = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
      for (var i = 0; i < 7; i++) h += '<th' + (i >= 5 ? ' class="we"' : '') + '>' + heads[i] + '</th>';
      h += '</tr>';
      var rows = Math.ceil((shift + new Date(y, m + 1, 0).getDate()) / 7);
      for (var r = 0; r < rows; r++) {
        h += '<tr>';
        for (var c = 0; c < 7; c++) {
          var cd = new Date(y, m, 1 - shift + r * 7 + c), cls = [];
          if (c >= 5) cls.push('we');
          if (cd.getMonth() !== m) cls.push('other');
          if (cd.getMonth() === m && cd.getDate() === today.getDate()) cls.push('today');
          if (evd[isoDate(cd)]) cls.push('ev');
          h += '<td class="' + cls.join(' ') + '"><span>' + cd.getDate() + '</span></td>';
        }
        h += '</tr>';
      }
      q('.dsh-cal').innerHTML = h + '</table>';
    }

    /* ----- weather ----- */
    function renderWeather() {
      var w = st.weather; if (!w || !w.current) return;
      var c = w.current, info = wmo(c.weather_code);
      q('.dsh-now').innerHTML = icon(info[1], c.is_day === 1) + '<div class="t">' + deg(c.temperature_2m) + '</div>' +
        '<div class="d">' + info[0] + ' &middot; ' + CITY + '</div>';
      q('.dsh-meta').innerHTML = '<span>Ощущается ' + deg(c.apparent_temperature) + '</span>' +
        '<span>Ветер ' + Math.round(c.wind_speed_10m / 3.6) + ' м/с</span>' +
        '<span>Влажность ' + c.relative_humidity_2m + '%</span>' +
        (w.daily.sunrise ? '<span>Восход ' + w.daily.sunrise[0].slice(11) + ' &middot; закат ' + w.daily.sunset[0].slice(11) + '</span>' : '');
      var d = w.daily, h = '', todayStr = isoDate(new Date()), n = 0;
      for (var i = 0; i < d.time.length && n < 6; i++) {
        if (d.time[i] < todayStr) continue;
        n++;
        var p = d.time[i].split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]), isToday = d.time[i] === todayStr;
        var pr = d.precipitation_probability_max ? d.precipitation_probability_max[i] : null;
        h += '<div class="day' + (isToday ? ' today' : '') + '"><div class="n">' + (isToday ? 'Сегодня' : WD_SHORT[dt.getDay()] + ', ' + dt.getDate()) + '</div>' +
          icon(wmo(d.weather_code[i])[1], true) +
          '<div><span class="mx">' + deg(d.temperature_2m_max[i]) + '</span><span class="mn">' + deg(d.temperature_2m_min[i]) + '</span></div>' +
          '<div class="p">' + (pr != null && pr >= 20 ? 'осадки ' + pr + '%' : '') + '</div></div>';
      }
      q('.dsh-fc').innerHTML = h;
    }
    function loadWeather() {
      getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON +
        '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset' +
        '&timezone=Europe%2FKyiv&forecast_days=7', function (err, w, raw) {
          if (err || !w.current) { status('Погода: нет связи'); return; }
          st.weather = w; ls('dash.weather', raw); renderWeather();
          var t = new Date(); status('Обновлено в ' + t.getHours() + ':' + pad(t.getMinutes()));
        });
    }
    function status(s) { q('.dsh-status').textContent = s; }

    /* ----- NBU exchange rates ----- */
    var FX = ['USD', 'EUR'], NBU = 'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json';
    function fmt(v, digits) { return v.toFixed(digits).replace('.', ','); }
    function renderRates() {
      var r = st.rates; if (!r) return;
      var h = '';
      FX.forEach(function (cc) {
        if (!r.now[cc]) return;
        var d = r.prev && r.prev[cc] ? r.now[cc] - r.prev[cc] : 0, ch = '';
        if (Math.abs(d) >= 0.005) ch = '<i class="' + (d > 0 ? 'up' : 'dn') + '">' + (d > 0 ? '▲' : '▼') + fmt(Math.abs(d), 2) + '</i>';
        h += '<span><b>' + cc + '</b>' + fmt(r.now[cc], 2) + ch + '</span>';
      });
      q('.dsh-fx').innerHTML = h + '<span class="src">курс НБУ на ' + esc(r.date.slice(0, 5)) + ', к вчера</span>';
    }
    function pick(list) {
      var o = {}; (list || []).forEach(function (x) { if (FX.indexOf(x.cc) >= 0) o[x.cc] = x.rate; }); return o;
    }
    function ymd(d) { return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
    function loadRates() {
      // plain NBU request returns the rate already set for the next business day - ask for today explicitly
      var t = new Date(), prev = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1);
      getJSON(NBU + '&date=' + ymd(t), function (err, list) {
        if (err || !list || !list.length) {
          var m = 'Курс НБУ: ' + (err ? err.message : 'пустой ответ');
          status(m); if (!st.rates) toast(m, 8000); return;
        }
        var date = list[0].exchangedate;                                  // dd.mm.yyyy
        var now = pick(list);
        getJSON(NBU + '&date=' + ymd(prev), function (e2, list2) {
          st.rates = { date: date, now: now, prev: e2 ? null : pick(list2) };
          ls('dash.rates', JSON.stringify(st.rates));
          renderRates();
        });
      });
    }

    /* ----- Google: events + photos (Apps Script web app) ----- */
    function renderEvents() {
      var box = q('.dsh-ev'), list = q('.dsh-ev .list');
      if (!st.gas || !st.info) { box.className = 'dsh-ev'; return; }
      box.className = 'dsh-ev on';
      var ev = st.info.events || [], now = new Date(), today = isoDate(now);
      var tomorrow = isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
      if (!ev.length) { list.innerHTML = '<div class="none">Событий на неделю нет</div>'; return; }
      var h = '';
      ev.slice(0, 6).forEach(function (e) {
        var d = e.all ? (function () { var p = e.s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); })() : new Date(e.s);
        var ds = isoDate(d);
        var day = ds === today ? 'Сегодня' : ds === tomorrow ? 'Завтра' : WD_SHORT[d.getDay()] + ', ' + d.getDate();
        var time = e.all ? '' : ' ' + d.getHours() + ':' + pad(d.getMinutes());
        h += '<div class="e"><i style="background:' + esc(e.c || '#6fa8dc') + '"></i><b>' + day + time + '</b>' + esc(e.t) + '</div>';
      });
      list.innerHTML = h;
    }
    var firstInfo = true;
    function loadInfo() {
      if (!st.gas) { if (firstInfo) toast('Google не настроен (зелёная кнопка)', 4000); firstInfo = false; return; }
      getJSON(st.gas + (st.gas.indexOf('?') < 0 ? '?' : '&') + 'a=info', function (err, j, raw) {
        if (err || j.error) {
          var m = 'Google: ' + (err ? err.message : j.error);
          status(m); if (firstInfo) toast(m, 8000); firstInfo = false; return;
        }
        if (firstInfo) toast('Google: ' + (j.photos || []).length + ' фото, ' + (j.events || []).length + ' событий', 5000);
        firstInfo = false;
        st.info = j; ls('dash.info', raw);
        renderEvents(); renderCal();
        if (st.visible && !st.hasPhoto) nextPhoto();
      }, 60000);
    }
    // 'tr' = see-through mode over a playing video: dimmed, no photo background
    function setClass() { root.className = 'dsh' + (st.tr ? ' tr' : (st.hasPhoto ? ' photo' : '')) + (st.pwOn ? ' pw' : ''); }

    /* ----- power outages ----- */
    function renderPower() {
      var now = new Date(), sl = PW.data && pwSlots(PW.data, 'GPV' + pwQueue(), now);
      st.pwOn = !!sl; setClass();
      if (!sl) return;
      var sum = pwSummary(PW.data, 'GPV' + pwQueue(), now), h = '', lb = '<span class="lb now" style="left:0">сейчас</span>';
      sl.forEach(function (x, i) {
        var full = x.t.getMinutes() === 0;
        h += '<div class="c ' + x.s + (full ? ' h' : '') + '"></div>';
        if (full && x.t.getHours() % 3 === 0 && i > 5 && i < 46) lb += '<span class="lb" style="left:' + (i / 48 * 100).toFixed(3) + '%">' + x.t.getHours() + '</span>';
      });
      var age = Date.now() - Date.parse(PW.data.lastUpdated || '');
      q('.dsh-pw').innerHTML = '<div class="tx"><b>Очередь ' + esc(pwQueue()) + '</b><span class="' + sum[0] + '">' + esc(sum[1]) + '</span>' +
        (age > 6 * 3600 * 1000 ? '<i>данные от ' + hm(Date.parse(PW.data.lastUpdated)) + '</i>' : '') + '</div>' +
        '<div class="bar">' + h + '</div><div class="lbs">' + lb + '</div>';
    }
    function loadPower() { pwLoad(renderPower); }
    function nextPhoto() {
      var ids = st.info && st.info.photos;
      if (!st.gas || !ids || !ids.length || !st.visible || st.tr) return;
      var i = ids.length === 1 ? 0 : Math.floor(Math.random() * ids.length);
      if (i === st.photoIdx && ids.length > 1) i = (i + 1) % ids.length;
      st.photoIdx = i;
      getJSON(st.gas + (st.gas.indexOf('?') < 0 ? '?' : '&') + 'a=photo&id=' + encodeURIComponent(ids[i]), function (err, j) {
        if (err || !j.data) { status('Фото: ' + (err ? err.message : (j.error || 'нет данных'))); return; }
        var url = 'data:' + (j.mime || 'image/jpeg') + ';base64,' + j.data;
        var img = new Image();
        img.onload = function () {
          var next = bgs[1 - bgIdx], cur = bgs[bgIdx];
          next.style.backgroundImage = 'url("' + url + '")';
          next.className = 'dsh-bg on'; cur.className = 'dsh-bg';
          bgIdx = 1 - bgIdx;
          st.hasPhoto = true; setClass();
          setTimeout(function () { if (!/on/.test(cur.className)) cur.style.backgroundImage = 'none'; }, 2500);
        };
        img.src = url;
      }, 90000);
    }

    /* ----- lifecycle ----- */
    function every(fn, ms) { st.timers.push(setInterval(fn, ms)); }
    function show() {
      if (st.visible) return;
      st.visible = true; root.style.display = 'block'; st.lastDay = -1; tick();
      every(tick, 1000);
      every(loadWeather, WEATHER_MS);
      every(loadInfo, INFO_MS);
      every(nextPhoto, PHOTO_MS);
      every(loadRates, 60 * 60 * 1000);
      renderRates(); loadRates();
      every(loadPower, 10 * 60 * 1000);
      every(renderPower, 60 * 1000);
      renderPower(); loadPower();
      if (!st.alertsOn) {
        st.alertsOn = true;
        onAlerts(function (a) { // only the status in the rates line, no banner
          var el = q('.dsh-al');
          el.className = 'dsh-al' + (a.state === 'city' ? ' city' : a.state === 'oblast' ? ' obl' : '');
          el.textContent = a.state !== 'none' ? alertText(a) :
            'Тревоги нет' + (a.end && Date.now() - a.end < 12 * 3600 * 1000 ? ' · отбой в ' + hm(a.end) : '');
        });
      }
      every(function () { // folder was empty: look for new photos more often
        if (st.gas && st.info && !(st.info.photos && st.info.photos.length)) loadInfo();
      }, 2 * 60 * 1000);
      loadWeather(); loadInfo();
    }
    function hide() {
      st.visible = false; root.style.display = 'none';
      while (st.timers.length) clearInterval(st.timers.pop());
    }
    function toast(msg, ms) {
      var t = q('.dsh-toast'); t.textContent = msg; t.style.display = msg ? 'block' : 'none';
      if (ms) setTimeout(function () { t.style.display = 'none'; }, ms);
    }

    try { var w0 = ls('dash.weather'); if (w0) st.weather = JSON.parse(w0); } catch (e) {}
    try { var r0 = ls('dash.rates'); if (r0) st.rates = JSON.parse(r0); } catch (e) {}
    powerWatch();
    try { var i0 = ls('dash.info'); if (i0 && st.gas) st.info = JSON.parse(i0); } catch (e) {}
    root.style.display = 'none';

    return {
      el: root, show: show, hide: hide, toast: toast,
      isVisible: function () { return st.visible; },
      setTransparent: function (on) { st.tr = !!on; setClass(); if (!on && st.visible && !st.hasPhoto) nextPhoto(); },
      setHint: function (html) { q('.dsh-hint').innerHTML = html; },
      getGas: function () { return st.gas; },
      setGas: function (url) {
        st.gas = (url || '').replace(/\s+/g, '');
        ls('dash.gas', st.gas || null);
        st.info = null; ls('dash.info', null);
        renderEvents(); if (st.visible) loadInfo();
      }
    };
  }

  window.Dash = { mount: mount, alertBar: alertBar, onAlerts: onAlerts, powerWatch: powerWatch };
})();
