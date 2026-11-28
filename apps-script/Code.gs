/**
 * Backend for the TV dashboard (gh/sergiokapone/tizen-dashboard).
 * Deploy: Deploy -> New deployment -> Web app, Execute as: Me, Who has access: Anyone.
 * The web app URL is entered on the TV only (green key on the clock screen), never committed.
 *
 *   ?a=info        -> { events:[...], photos:[fileId,...] }
 *   ?a=photo&id=X  -> { mime, data(base64) }  (only files inside the Drive folder "TV")
 */
var FOLDER_NAME = 'TV';
var DAYS = 7;
var MAX_EVENTS = 8;
var PHOTO_SIZE = 1920;

function doGet(e) {
  var p = (e && e.parameter) || {};
  var out;
  try {
    out = p.a === 'photo' ? photo_(p.id) : p.a === 'alerts' ? alerts_() : { events: events_(), photos: photos_() };
  } catch (err) {
    out = { error: String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the editor: creates the folder and asks for permissions. */
function setup() {
  var f = folder_();
  Logger.log('Folder: ' + f.getUrl());
  Logger.log('Events: ' + JSON.stringify(events_()).slice(0, 500));
}

function folder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('folderId');
  if (id) {
    try { var f0 = DriveApp.getFolderById(id); if (!f0.isTrashed()) return f0; } catch (e) {}
  }
  var it = DriveApp.getRootFolder().getFoldersByName(FOLDER_NAME);
  var f = it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(FOLDER_NAME);
  props.setProperty('folderId', f.getId());
  return f;
}

function photos_() {
  var ids = [], it = folder_().getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (/^image\//.test(f.getMimeType()) && !f.isTrashed()) ids.push(f.getId());
  }
  return ids;
}

function photo_(id) {
  var file = DriveApp.getFileById(id);
  var folderId = folder_().getId(), ok = false, parents = file.getParents();
  while (parents.hasNext()) if (parents.next().getId() === folderId) ok = true;
  if (!ok) return { error: 'not in folder ' + FOLDER_NAME };

  var auth = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  var blob = null;
  var meta = JSON.parse(UrlFetchApp.fetch(
    'https://www.googleapis.com/drive/v3/files/' + id + '?fields=thumbnailLink', { headers: auth }).getContentText());
  if (meta.thumbnailLink) {
    var r = UrlFetchApp.fetch(meta.thumbnailLink.replace(/=s\d+$/, '=s' + PHOTO_SIZE),
      { headers: auth, muteHttpExceptions: true });
    if (r.getResponseCode() === 200) blob = r.getBlob();
  }
  if (!blob) blob = file.getBlob(); // no thumbnail yet: original file
  return { mime: blob.getContentType() || 'image/jpeg', data: Utilities.base64Encode(blob.getBytes()) };
}

/** Air raid alerts for Kyiv city and Kyiv oblast (public source without key; cached 20 s). */
function alerts_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('alerts');
  if (hit) return JSON.parse(hit);
  var r = UrlFetchApp.fetch('https://ubilling.net.ua/aerialalerts/', { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { error: 'alerts HTTP ' + r.getResponseCode() };
  var d = JSON.parse(r.getContentText()), s = d.states || {};
  var out = { city: s['м. Київ'] || null, oblast: s['Київська область'] || null, at: d.cachedat || '' };
  cache.put('alerts', JSON.stringify(out), 20);
  return out;
}

function events_() {
  var tz = Session.getScriptTimeZone();
  var now = new Date();
  var from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var to = new Date(from.getTime() + DAYS * 864e5);
  var list = [], seen = {};
  CalendarApp.getAllCalendars().forEach(function (cal) {
    if (cal.isHidden()) return;
    cal.getEvents(from, to).forEach(function (ev) {
      try { if (ev.getMyStatus() === CalendarApp.GuestStatus.NO) return; } catch (e) {}
      var all = ev.isAllDayEvent();
      var end = ev.getEndTime();
      if (!all && end.getTime() < now.getTime()) return; // already finished today
      var item = {
        t: ev.getTitle() || '(без названия)',
        all: all,
        s: all ? Utilities.formatDate(ev.getAllDayStartDate(), tz, 'yyyy-MM-dd') : ev.getStartTime().getTime(),
        e: all ? Utilities.formatDate(ev.getAllDayEndDate(), tz, 'yyyy-MM-dd') : end.getTime(),
        c: cal.getColor()
      };
      var key = item.t + '|' + item.s;
      if (seen[key]) return;
      seen[key] = 1;
      item.sort = all ? new Date(item.s + 'T00:00:00').getTime() : item.s;
      list.push(item);
    });
  });
  list.sort(function (a, b) { return a.sort - b.sort; });
  return list.slice(0, MAX_EVENTS).map(function (x) { delete x.sort; return x; });
}
