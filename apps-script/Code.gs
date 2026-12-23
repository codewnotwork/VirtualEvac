// Limits this script to the one Sheet it is attached to, so Google asks only for that file.
/** @OnlyCurrentDoc */

/**
 * Evacuation Bench: class leaderboard, Checkoff record and usage log, as a small web service (game v35 and later;
 * the Checkoffs tab, Missed items and Class weak spots need game v37; saved progress needs game v50).
 *
 * The game itself is hosted on GitHub Pages. This script only saves runs and serves the board.
 * The game sends every request here as a POST with a plain-text JSON body: {"fn": "...", "args": [...]}.
 *
 * Paste this file into Extensions > Apps Script in the "Evacuation Bench Leaderboard" Google Sheet
 * (no Game HTML file is needed any more). Then run setup() once from the editor, set INSTRUCTOR_CODE
 * in Script Properties, and deploy as a web app (Execute as: Me; Who has access: Anyone).
 * Copy the web app URL (it ends in /exec) into LB_URL near the top of the game's index.html.
 * When you change this script later, use Deploy > Manage deployments > Edit > New version,
 * so the URL stays the same.
 *
 * Tabs the script keeps up:
 *   Runs     one row for every finished Practice or Guided level run (Levels 2 to 10)
 *   Log      one row for every usage event: opened the game, started a level, checklist
 *            steps reached, left the tab, came back, quit a job, finished, joined
 *   Checkoffs  one row for every finished Checkoff (Level 11). Instructor only: never on the board.
 *   Classes  the class codes students can join (leave it empty to accept any code)
 *   Archive  runs moved out by "Reset this section"
 *   Checkoff archive  Checkoffs moved out by "Reset this section"
 *   Progress  one row per student: their levels. If a phone loses them, type yes under Let back in
 *   Progress archive  saved progress moved out by "Reset this section"
 *
 * To hide a name by hand, type yes in the Hidden column of their Runs rows.
 */

// ===================== Settings you can change =====================

// Par time in minutes for each level. A run loses 1 point for each full minute over par,
// up to MAX_TIME_PENALTY. Level 2 (hook-up drill) is timed in real minutes; the rest use
// the game's job time. Levels 7 and 10 depend on what the trainer turned out to be.
var PAR_MIN = {
  2: 3,
  3: 20,
  4: 23,
  5: 35,
  6: 50,
  7: { leak: 20, double: 35 },
  8: 25,
  9: 20,
  10: { dry: 25, leak: 25, double: 40, triple: 55 }
};
var CRIT_CAP = 70;          // a critical error caps the run at this score
var GUIDED_CAP = 90;        // a Guided run tops out here
var HELP_COST = 2;          // points off for each hint or Undo
var MAX_TIME_PENALTY = 10;  // most points a slow run can lose

// =================================================================

var LEVEL_NAMES = {
  2: 'Hook-up drill', 3: 'Dry pull and hold', 4: 'Oil and gas ballast', 5: 'Double evacuation',
  6: 'Triple evacuation', 7: 'Moisture or leak?', 8: 'Test your tools', 9: 'Find the fault', 10: 'Full job'
};
var BOARD_LEVELS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

var HEAD = {
  Runs: ['Posted', 'Class', 'Name', 'Name key', 'Level', 'Level name', 'Mode', 'Trainer', 'Score', 'Accuracy %',
    'Right', 'Graded', 'Critical error', 'Hints', 'Undos', 'Time (s)', 'Time', 'Par (s)', 'Time penalty',
    'Device', 'Session', 'Version', 'Hidden', 'Missed items'],
  Checkoffs: ['Posted', 'Class', 'Name', 'Name key', 'Score', 'Accuracy %', 'Right', 'Graded', 'Passed', 'Critical error',
    'Missed items', 'Pump', 'Setup', 'Trainer', 'Tool fault', 'Fault found', 'Time (s)', 'Time', 'Device', 'Session', 'Version'],
  Log: ['Time', 'Class', 'Name', 'Device', 'Session', 'Event', 'Level', 'Mode', 'Job time (s)', 'Detail', 'Version'],
  Classes: ['Class code', 'Added', 'Last reset', 'Note'],
  Archive: null, // the first 23 Runs columns, then "Archived", then "Missed items" (added in v37, so older Archive tabs line up)
  'Checkoff archive': null,
  Progress: ['ID', 'Class', 'Name', 'Let back in', 'Levels passed', 'Stars', 'First saved', 'Last saved', 'Key', 'Progress data', 'Version', 'Device'],
  'Progress archive': null
};
HEAD.Archive = HEAD.Runs.slice(0, 23).concat(['Archived', 'Missed items']);
HEAD['Checkoff archive'] = HEAD.Checkoffs.concat(['Archived']);
HEAD['Progress archive'] = HEAD.Progress.concat(['Archived']);
var R = {}; HEAD.Runs.forEach(function (h, i) { R[h] = i; });

// ---------------- web app ----------------

// The calls the game is allowed to make. Anything else is refused.
var API = {
  joinClass: function (a) { return joinClass(a[0], a[1], a[2]); },
  postRun: function (a) { return postRun(a[0]); },
  postCheckoff: function (a) { return postCheckoff(a[0]); },
  logEvents: function (a) { return logEvents(a[0]); },
  getBoard: function (a) { return getBoard(a[0]); },
  adminInfo: function (a) { return adminInfo(a[0]); },
  adminHide: function (a) { return adminHide(a[0], a[1], a[2], a[3]); },
  adminRestore: function (a) { return adminRestore(a[0], a[1], a[2]); },
  adminHidden: function (a) { return adminHidden(a[0], a[1]); },
  adminReset: function (a) { return adminReset(a[0], a[1]); },
  adminAddClass: function (a) { return adminAddClass(a[0], a[1]); },
  adminUsage: function (a) { return adminUsage(a[0], a[1]); },
  adminWeak: function (a) { return adminWeak(a[0], a[1]); },
  progressInfo: function () { return progressInfo(); },
  saveProgress: function (a) { return saveProgress(a[0]); }
};

/** The game calls this. Body: {"fn": "getBoard", "args": ["HVA111"]}. Reply: {"result": ...} or {"error": "..."}. */
function doPost(e) {
  var out;
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var f = Object.prototype.hasOwnProperty.call(API, req.fn) ? API[req.fn] : null;
    out = f ? { result: f(Array.isArray(req.args) ? req.args : []) } : { error: 'Unknown call.' };
  } catch (err) {
    out = { error: String((err && err.message) || err) };
  }
  return json_(out);
}

/** Opening the web app address in a browser shows this, so you can check the deployment works. */
function doGet() {
  var ready = false;
  try { ready = !!ss_(); } catch (e) {}
  return json_({ ok: true, service: 'Evacuation Bench leaderboard', script: 'v50', savesProgress: true, sheet: ready ? 'connected' : 'not connected: run setup()',
    passcode: PropertiesService.getScriptProperties().getProperty('INSTRUCTOR_CODE') ? 'set' : 'not set' });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** Run this once from the editor. It builds the tabs and asks for permission to use the sheet. */
function setup() {
  var ss = ss_();
  Object.keys(HEAD).forEach(function (n) { sheet_(n); });
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  var code = PropertiesService.getScriptProperties().getProperty('INSTRUCTOR_CODE');
  Logger.log('Tabs ready: Runs, Checkoffs, Log, Classes, Archive, Checkoff archive, Progress, Progress archive.' + (code ? '' : ' Next: add INSTRUCTOR_CODE in Project Settings > Script Properties.'));
  return 'ok';
}

// ---------------- student calls ----------------

/**
 * Checks a name and class code. Returns the cleaned values.
 * Game v50 and later sends opt = {save: 1, ...}: then the name also gets a row on the Progress tab, and the reply has that row's key
 * and saved levels. A name can be used once per class, so a name someone else has is refused.
 */
function joinClass(name, code, opt) {
  var n = cleanName_(name), c = cleanCode_(code);
  if (!n) return { ok: false, msg: 'Type a name to show on the board.' };
  if (!c) return { ok: false, msg: 'Type the class code your instructor gave you.' };
  var codes = classCodes_();
  if (codes.length && codes.indexOf(c) < 0) return { ok: false, msg: 'That class code isn\'t on the list. Check it with your instructor.' };
  var out = { ok: true, name: n, code: c };
  return opt && opt.save ? openProgress_(out, opt) : out;
}

/** Saves one finished level run and returns the official score and where it ranks. */
function postRun(r) {
  r = r || {};
  var name = cleanName_(r.name), code = cleanCode_(r.cls), level = Math.round(Number(r.level));
  if (!name || !code) return { ok: false, msg: 'Join the class board first.' };
  if (BOARD_LEVELS.indexOf(level) < 0) return { ok: false, msg: 'Only Levels 2 to 10 post to the board.' };
  if (/checkoff/i.test(String(r.mode))) return { ok: false, msg: 'Checkoff runs don\'t post to the board.' };
  var codes = classCodes_();
  if (codes.length && codes.indexOf(code) < 0) return { ok: false, msg: 'That class code isn\'t on the list.' };
  var run = {
    level: level, cond: String(r.cond || '').slice(0, 12),
    right: clampInt_(r.right, 0, 99), graded: clampInt_(r.graded, 1, 99),
    hints: clampInt_(r.hints, 0, 999), undos: clampInt_(r.undos, 0, 999),
    guided: !!r.guided, crit: String(r.crit || '').slice(0, 200),
    sec: clampInt_(r.sec, 1, 360000)
  };
  if (run.right > run.graded) run.right = run.graded;
  var s = score_(run), key = nameKey_(name);
  var row = [new Date(), code, name, key, level, LEVEL_NAMES[level], run.guided ? 'Guided' : 'Practice', cleanText_(r.trainer, 80),
    s.score, s.acc, run.right, run.graded, run.crit ? cleanText_(run.crit, 200) : '', run.hints, run.undos, run.sec, clock_(run.sec),
    s.par, s.pen, cleanText_(r.dev, 16), cleanText_(r.sid, 16), cleanText_(r.ver, 8), '', cleanText_(r.missed, 1000)];
  withLock_(function () { sheet_('Runs').appendRow(row); });
  CacheService.getScriptCache().remove('board:' + code);
  var b = board_(code), list = b.levels[level] || [], rank = 0, best = null;
  for (var i = 0; i < list.length; i++) if (list[i].key === key) { rank = i + 1; best = list[i]; break; }
  return { ok: true, score: s.score, acc: s.acc, pen: s.pen, par: s.par, rank: rank, of: list.length,
    best: best ? best.score : s.score, newBest: !!best && best.score === s.score && best.sec === run.sec, level: level };
}

/** Saves one finished Checkoff (Level 11) to the Checkoffs tab. Instructor only: it never shows on the board. Every attempt is kept. */
function postCheckoff(r) {
  r = r || {};
  var name = cleanName_(r.name), code = cleanCode_(r.cls);
  if (!name || !code) return { ok: false, msg: 'Join the class board first.' };
  var codes = classCodes_();
  if (codes.length && codes.indexOf(code) < 0) return { ok: false, msg: 'That class code isn\'t on the list.' };
  var right = clampInt_(r.right, 0, 99), graded = clampInt_(r.graded, 1, 99), sec = clampInt_(r.sec, 1, 360000);
  if (right > graded) right = graded;
  var acc = Math.round(100 * right / graded), crit = cleanText_(r.crit, 200), score = crit ? Math.min(acc, CRIT_CAP) : acc;
  var row = [new Date(), code, name, nameKey_(name), score, acc, right, graded, r.passed ? 'Yes' : 'No', crit,
    cleanText_(r.missed, 1000), cleanText_(r.pump, 12), cleanText_(r.setup, 4), cleanText_(r.trainer, 40),
    cleanText_(r.toolFault, 60), cleanText_(r.faultFound, 12), sec, clock_(sec), cleanText_(r.dev, 16), cleanText_(r.sid, 16), cleanText_(r.ver, 8)];
  withLock_(function () { sheet_('Checkoffs').appendRow(row); });
  return { ok: true, score: score };
}

/** Saves a batch of usage events from one device. */
function logEvents(list) {
  if (!list || !list.length) return { ok: true, n: 0 };
  list = list.slice(0, 100);
  var rows = list.map(function (e) {
    e = e || {};
    var t = Number(e.t), when = isFinite(t) && Math.abs(t - Date.now()) < 7 * 864e5 ? new Date(t) : new Date();
    return [when, cleanCode_(e.cls) || '', cleanName_(e.name) || '', cleanText_(e.dev, 16), cleanText_(e.sid, 16),
      cleanText_(e.ev, 12), e.level ? clampInt_(e.level, 0, 99) : '', cleanText_(e.mode, 10), clampInt_(e.job, 0, 999999),
      cleanText_(e.detail, 400), cleanText_(e.ver, 8)];
  });
  withLock_(function () {
    var sh = sheet_('Log');
    room_(sh, rows.length);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  });
  return { ok: true, n: rows.length };
}

/** The board for one class: each student's best run on each level, plus the Overall board. */
function getBoard(code) {
  code = cleanCode_(code);
  if (!code) return { ok: false, msg: 'No class code.' };
  var cache = CacheService.getScriptCache(), hit = cache.get('board:' + code);
  if (hit) return JSON.parse(hit);
  var b = board_(code);
  try { cache.put('board:' + code, JSON.stringify(b), 15); } catch (e) {}
  return b;
}

// ---------------- instructor calls (passcode) ----------------

function adminInfo(pass) {
  var bad = checkPass_(pass); if (bad) return bad;
  var runs = rows_('Runs'), byCode = {};
  runs.forEach(function (r) {
    var c = String(r[R['Class']]); if (!c) return;
    var o = byCode[c] || (byCode[c] = { code: c, runs: 0, players: {} });
    o.runs++; o.players[r[R['Name key']]] = 1;
  });
  var cls = rows_('Classes').map(function (r) { return cleanCode_(r[0]); }).filter(String);
  cls.forEach(function (c) { if (!byCode[c]) byCode[c] = { code: c, runs: 0, players: {} }; });
  var list = Object.keys(byCode).sort().map(function (c) {
    return { code: c, runs: byCode[c].runs, players: Object.keys(byCode[c].players).length, listed: cls.indexOf(c) >= 0 };
  });
  return { ok: true, url: ss_().getUrl(), classes: list, open: cls.length === 0 };
}

/** Hides a student's entries for one level (level 0 = every level). The rows stay, marked hidden. */
function adminHide(pass, code, level, key) {
  var bad = checkPass_(pass); if (bad) return bad;
  code = cleanCode_(code); level = Number(level) || 0; key = String(key || '');
  var n = 0;
  withLock_(function () {
    var sh = sheet_('Runs'), v = sh.getDataRange().getValues();
    for (var i = 1; i < v.length; i++) {
      if (String(v[i][R['Class']]) === code && String(v[i][R['Name key']]) === key && (!level || Number(v[i][R['Level']]) === level) && !hidden_(v[i])) {
        sh.getRange(i + 1, R['Hidden'] + 1).setValue('yes'); n++;
      }
    }
  });
  CacheService.getScriptCache().remove('board:' + code);
  return { ok: true, n: n };
}

/** Shows every hidden entry for one student again. */
function adminRestore(pass, code, key) {
  var bad = checkPass_(pass); if (bad) return bad;
  code = cleanCode_(code); key = String(key || '');
  var n = 0;
  withLock_(function () {
    var sh = sheet_('Runs'), v = sh.getDataRange().getValues();
    for (var i = 1; i < v.length; i++) {
      if (String(v[i][R['Class']]) === code && String(v[i][R['Name key']]) === key && hidden_(v[i])) {
        sh.getRange(i + 1, R['Hidden'] + 1).setValue(''); n++;
      }
    }
  });
  CacheService.getScriptCache().remove('board:' + code);
  return { ok: true, n: n };
}

/** Names with hidden entries in one class. */
function adminHidden(pass, code) {
  var bad = checkPass_(pass); if (bad) return bad;
  code = cleanCode_(code);
  var o = {};
  rows_('Runs').forEach(function (r) {
    if (String(r[R['Class']]) === code && hidden_(r)) {
      var k = String(r[R['Name key']]), e = o[k] || (o[k] = { key: k, name: r[R['Name']], levels: [] });
      if (e.levels.indexOf(Number(r[R['Level']])) < 0) e.levels.push(Number(r[R['Level']]));
    }
  });
  return { ok: true, list: Object.keys(o).map(function (k) { o[k].levels.sort(function (a, b) { return a - b; }); return o[k]; }) };
}

/** Moves a section's runs to the Archive tab, for a new semester. Nothing is erased. */
function adminReset(pass, code) {
  var bad = checkPass_(pass); if (bad) return bad;
  code = cleanCode_(code); if (!code) return { ok: false, msg: 'No class code.' };
  var moved = 0;
  withLock_(function () {
    var sh = sheet_('Runs'), v = sh.getDataRange().getValues(), keep = [], arch = [], now = new Date();
    for (var i = 1; i < v.length; i++) {
      if (String(v[i][R['Class']]) === code) arch.push(v[i].slice(0, 23).concat([now, v[i][23] == null ? '' : v[i][23]])); else keep.push(v[i]);
    }
    moveCheckoffs_(code, now);
    moveProgress_(code, now);
    moved = arch.length;
    if (!moved) return;
    var a = sheet_('Archive');
    room_(a, arch.length);
    a.getRange(a.getLastRow() + 1, 1, arch.length, arch[0].length).setValues(arch);
    if (v.length > 1) sh.getRange(2, 1, v.length - 1, v[0].length).clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, keep[0].length).setValues(keep);
    var c = sheet_('Classes'), cv = c.getDataRange().getValues();
    for (var j = 1; j < cv.length; j++) if (cleanCode_(cv[j][0]) === code) c.getRange(j + 1, 3).setValue(now);
  });
  PropertiesService.getScriptProperties().setProperty('RESET_' + code, String(Date.now()));
  CacheService.getScriptCache().remove('board:' + code);
  return { ok: true, moved: moved };
}

function moveCheckoffs_(code, now) {
  var sh = sheet_('Checkoffs'), v = sh.getDataRange().getValues(), keep = [], arch = [];
  for (var i = 1; i < v.length; i++) { if (String(v[i][1]) === code) arch.push(v[i].concat([now])); else keep.push(v[i]); }
  if (!arch.length) return;
  var a = sheet_('Checkoff archive');
  room_(a, arch.length);
  a.getRange(a.getLastRow() + 1, 1, arch.length, arch[0].length).setValues(arch);
  sh.getRange(2, 1, v.length - 1, v[0].length).clearContent();
  if (keep.length) sh.getRange(2, 1, keep.length, keep[0].length).setValues(keep);
}

/**
 * The items a class misses most, from every practice run (Runs) and Checkoff (Checkoffs) in the section,
 * hidden rows included. For each item: how many students missed it at least once, out of the students who played.
 */
function adminWeak(pass, code) {
  var bad = checkPass_(pass); if (bad) return bad;
  code = cleanCode_(code); if (!code) return { ok: false, msg: 'No class code.' };
  var items = {}, players = {}, runs = 0, withMissed = 0;
  function add(r, nameCol, keyCol, missedCol, src) {
    if (String(r[1]) !== code) return;
    var key = String(r[keyCol]); players[key] = 1; runs++;
    var m = String(r[missedCol] || ''); if (!m) return; withMissed++;
    m.split('; ').forEach(function (h) {
      h = h.trim(); if (!h) return;
      var o = items[h] || (items[h] = { item: h, students: {}, runs: 0, checkoffs: 0 });
      o.students[key] = 1; o.runs++; if (src === 'c') o.checkoffs++;
    });
  }
  rows_('Runs').forEach(function (r) { add(r, R['Name'], R['Name key'], R['Missed items'], 'r'); });
  rows_('Checkoffs').forEach(function (r) { add(r, 2, 3, 10, 'c'); });
  var n = Object.keys(players).length;
  var list = Object.keys(items).map(function (k) { var o = items[k], s = Object.keys(o.students).length;
    return { item: o.item, students: s, pct: n ? Math.round(100 * s / n) : 0, runs: o.runs, checkoffs: o.checkoffs }; })
    .sort(function (a, b) { return b.students - a.students || b.runs - a.runs; }).slice(0, 20);
  return { ok: true, players: n, runs: runs, list: list };
}

/** Adds a class code students can join. */
function adminAddClass(pass, code) {
  var bad = checkPass_(pass); if (bad) return bad;
  code = cleanCode_(code); if (!code) return { ok: false, msg: 'Type a class code: letters, numbers and dashes.' };
  if (classCodes_().indexOf(code) >= 0) return { ok: true, code: code, already: true };
  withLock_(function () { sheet_('Classes').appendRow([code, new Date(), '', '']); });
  return { ok: true, code: code };
}

/**
 * Who has used the game and where they stopped. code = a class code, or * for everyone
 * (including players who never joined a class).
 */
function adminUsage(pass, code) {
  var bad = checkPass_(pass); if (bad) return bad;
  code = code === '*' ? '*' : cleanCode_(code);
  var since = 0;
  if (code !== '*') since = Number(PropertiesService.getScriptProperties().getProperty('RESET_' + code)) || 0;
  var log = rows_('Log'), devName = {}, devCls = {};
  log.forEach(function (r) { if (r[2]) devName[r[3]] = String(r[2]); if (r[1]) devCls[r[3]] = String(r[1]); });
  var g = {};
  log.forEach(function (r) {
    var t = new Date(r[0]).getTime(); if (!isFinite(t) || t < since) return;
    var dev = String(r[3]), cls = String(r[1] || devCls[dev] || '');
    if (code !== '*' && cls !== code) return;
    var nm = String(r[2] || devName[dev] || ''), k = nm ? 'n:' + nameKey_(nm) : 'd:' + dev;
    var o = g[k] || (g[k] = { name: nm, dev: {}, cls: {}, ses: {}, first: t, last: 0, lastJobT: 0, started: {}, finished: {}, lastEv: null, opens: 0 });
    if (nm) o.name = nm;
    o.dev[dev] = 1; if (cls) o.cls[cls] = 1;
    var sid = String(r[4]), s = o.ses[sid] || (o.ses[sid] = { a: t, b: t });
    if (t < s.a) s.a = t; if (t > s.b) s.b = t;
    if (t < o.first) o.first = t;
    var ev = String(r[5]), lv = Number(r[6]) || 0;
    if (ev === 'open') o.opens++;
    if (ev === 'start' && lv) o.started[lv] = 1;
    if (ev === 'finish' && lv) o.finished[lv] = 1;
    if (t >= o.last) o.last = t;
    var jobEv = ['start', 'step', 'quit', 'left', 'finish'].indexOf(ev) >= 0 && (ev !== 'left' || /during/.test(String(r[9])));
    if (jobEv && t >= o.lastJobT) { o.lastJobT = t; o.lastEv = { ev: ev, level: lv, mode: String(r[7]), job: Number(r[8]) || 0, detail: String(r[9]) }; }
  });
  var list = Object.keys(g).map(function (k) {
    var o = g[k], mins = 0;
    Object.keys(o.ses).forEach(function (s) { mins += (o.ses[s].b - o.ses[s].a) / 60000; });
    return { name: o.name, devices: Object.keys(o.dev).length, dev: Object.keys(o.dev)[0], classes: Object.keys(o.cls),
      sessions: Object.keys(o.ses).length, opens: o.opens, minutes: Math.round(mins), first: o.first, last: o.last,
      started: Object.keys(o.started).map(Number).sort(function (a, b) { return a - b; }),
      finished: Object.keys(o.finished).map(Number).sort(function (a, b) { return a - b; }),
      lastEv: o.lastEv };
  }).sort(function (a, b) { return b.last - a.last; });
  return { ok: true, code: code, since: since, list: list, now: Date.now() };
}

// ---------------- saved progress (game v50 and later) ----------------
//
// One row per student on the Progress tab. A student is class code + name (capitals and extra spaces don't matter); there is no password.
// A name can be used once per class. If a student's phone loses its data: type yes in the Let back in column of their row, then have
// them join again with the same name and class code. Their levels come back, and the yes clears itself.
// Key is a random code for the row. A device gets it when the student joins, and can only save with it, so a phone from an
// earlier semester can't add to a new student's row. Every save is merged with the row, so an older or emptier device can't
// wipe better progress. To free up a name, delete the row (the student's own phone adds it back the next time they play on it).

var PROGRESS_MAX = 20000;  // longest save accepted, in characters (a normal one is under 3,000)
var P = {}; HEAD.Progress.forEach(function (h, i) { P[h] = i; });

/** Lets the game ask whether this script can save progress. */
function progressInfo() { return { ok: true }; }

/** The rest of joinClass: finds or adds the student's row. */
function openProgress_(out, opt) {
  var id = out.code + '|' + nameKey_(out.name), dev = cleanText_(opt.dev, 16), row = progRow_(id), added = false;
  if (!row) withLock_(function () {
    row = progRow_(id); // look again: someone may have taken the name a moment ago
    if (row) return;
    var v = progVals_(id, out.code, out.name, new Date(), { p: {}, pb: {} }, opt.ver, dev);
    v[P['Key']] = Utilities.getUuid();
    progWrite_(sheet_('Progress'), 0, v);
    row = { v: v }; added = true;
  });
  // whose name is it? The device that holds the row's key, one the instructor lets back in, or the device that
  // added the name a moment ago and never got the reply. Anyone else has to pick a different name.
  var key = String(row.v[P['Key']]), letIn = yes_(row.v[P['Let back in']]);
  var again = dev && !row.v[P['Levels passed']] && dev === String(row.v[P['Device']]);
  if (!added && !letIn && !again && String(opt.own || '') !== key) return { ok: false, taken: true, msg: out.name + ' is taken in ' + out.code + '. Pick a different name.' };
  if (letIn) withLock_(function () { var r = progRow_(id); if (r) sheet_('Progress').getRange(r.n, P['Let back in'] + 1).setValue(''); });
  var d = progData_(row.v);
  out.id = id; out.key = key; out.p = d.p; out.pb = d.pb;
  return out;
}

/** Merges one device's progress into the student's row and returns the result. gone: the row was deleted or the section was reset. */
function saveProgress(r) {
  r = r || {};
  var id = String(r.id || '').slice(0, 60), mine = { p: pgObj(r.p), pb: pgObj(r.pb) };
  if (JSON.stringify(mine).length > PROGRESS_MAX) return { ok: false, msg: 'That save is too big.' };
  var no = { ok: false, gone: true, msg: 'Join your class again to save your progress.' };
  var row = progRow_(id);
  if (!progOwns_(row, r.key)) return no;
  var was = progData_(row.v), now = pgMerge(was, mine);
  if (JSON.stringify(now) === JSON.stringify(was)) return { ok: true, p: was.p, pb: was.pb }; // nothing new: no lock, no write
  var out = no;
  withLock_(function () {
    var row = progRow_(id); // read again inside the lock, in case another device just saved
    if (!progOwns_(row, r.key)) return;
    var m = pgMerge(progData_(row.v), mine), v = progVals_(id, row.v[P['Class']], row.v[P['Name']], row.v[P['First saved']], m, r.ver, cleanText_(r.dev, 16));
    if (v[P['Progress data']].length > PROGRESS_MAX) { out = { ok: false, msg: 'That save is too big.' }; return; }
    v[P['Key']] = row.v[P['Key']]; v[P['Let back in']] = row.v[P['Let back in']];
    progWrite_(sheet_('Progress'), row.n, v);
    out = { ok: true, p: m.p, pb: m.pb };
  });
  return out;
}

function moveProgress_(code, now) {
  var sh = sheet_('Progress'), v = sh.getDataRange().getValues(), keep = [], arch = [];
  for (var i = 1; i < v.length; i++) (String(v[i][P['Class']]) === code ? arch : keep).push(v[i]);
  if (!arch.length) return;
  var a = sheet_('Progress archive');
  arch.forEach(function (r) { progWrite_(a, 0, r.concat([now])); });
  sh.getRange(2, 1, v.length - 1, v[0].length).clearContent();
  if (keep.length) sh.getRange(2, 1, keep.length, keep[0].length).setValues(keep);
}

function progRow_(id) {
  var sh = sheet_('Progress'), last = sh.getLastRow(); if (!id || last < 2) return null;
  var ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return { n: i + 2, v: sh.getRange(i + 2, 1, 1, HEAD.Progress.length).getValues()[0] };
  return null;
}
function progOwns_(row, key) { return !!row && !!row.v[P['Key']] && String(row.v[P['Key']]) === String(key || ''); }
function progData_(v) {
  var d = null; try { d = JSON.parse(v[P['Progress data']]); } catch (e) {}
  return pgMerge(d, null);
}
function progVals_(id, code, name, first, m, ver, dev) {
  var lv = pgObj(m.p.lv), ks = Object.keys(lv).filter(function (k) { return lv[k].s > 0; });
  return [id, String(code), String(name), '', ks.join(', '), ks.reduce(function (a, k) { return a + lv[k].s; }, 0), first, new Date(), '', JSON.stringify(m), cleanText_(ver, 8), dev];
}
/** Writes one row (n = 0 adds one). Text columns are set to plain text first, so Sheets can't turn a name or code into a date or number. */
function progWrite_(sh, n, v) {
  if (!n) room_(sh, 1);
  var g = sh.getRange(n || sh.getLastRow() + 1, 1, 1, v.length), D = 'm/d/yyyy h:mm';
  g.setNumberFormats([['@', '@', '@', '@', '@', '0', D, D, '@', '@', '@', '@', D].slice(0, v.length)]);
  g.setValues([v]);
}
/* PROGRESS MERGE: this block is the same, word for word, in js/progress.js. Change both (tests/progress-test.js checks). */
function pgObj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
function pgNum(v, hi) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(hi, v)) : 0; }
function pgLevel(x) { x = pgObj(x); return { s: Math.round(pgNum(x.s, 3)), t: pgNum(x.t, 1e6), r: pgNum(x.r, 999), n: pgNum(x.n, 999) }; }
/** Joins two saves, {p: progress, pb: best drill times}. Order doesn't matter: the best of each level wins, the rest comes from the newer one. */
function pgMerge(a, b) {
  a = pgObj(a); b = pgObj(b);
  var N = pgObj(a.p), O = pgObj(b.p), out = {}, k, i;
  if (pgNum(O.at, 1e15) > pgNum(N.at, 1e15)) { var sw = N; N = O; O = sw; }
  [O, N].forEach(function (s) { Object.keys(s).forEach(function (k) { if (k !== '__proto__' && s[k] != null) out[k] = s[k]; }); });
  // levels: most stars, fastest passing time, best share of items right
  var ln = pgObj(N.lv), lo = pgObj(O.lv), lv = {};
  for (i = 1; i <= 40; i++) {
    if (!ln[i] && !lo[i]) continue;
    if (!ln[i] || !lo[i]) { lv[i] = pgLevel(ln[i] || lo[i]); continue; }
    var x = pgLevel(ln[i]), y = pgLevel(lo[i]), q = (y.n ? y.r / y.n : -1) > (x.n ? x.r / x.n : -1) ? y : x;
    lv[i] = { s: Math.max(x.s, y.s), t: x.s && y.s ? (x.t && y.t ? Math.min(x.t, y.t) : x.t || y.t) : y.s ? y.t : x.t, r: q.r, n: q.n };
  }
  out.lv = lv;
  // gear met: either save; trainer types last seen: the later date
  var g = {}, sn = {};
  [O, N].forEach(function (s) {
    var m = pgObj(s.gm), e = pgObj(s.seen);
    for (k in m) if (m[k] && k !== '__proto__') g[k] = 1;
    for (k in e) if (k !== '__proto__') sn[k] = Math.max(sn[k] || 0, pgNum(e[k], 1e15));
  });
  if (N.gm || O.gm) out.gm = g;
  if (N.seen || O.seen) out.seen = sn;
  // hold reads are running counts, so take the longer record, not the sum
  if (N.reads && O.reads) {
    var tot = function (r) { var t = pgObj(r.t), c = 0; for (var j in t) c += pgNum(pgObj(t[j]).n, 1e6); return c; };
    var rd = tot(O.reads) > tot(N.reads) ? O.reads : N.reads, best = Math.max(pgNum(N.reads.best, 1e6), pgNum(O.reads.best, 1e6));
    out.reads = { t: rd.t, cur: rd.cur, best: best };
  }
  // streak: the later day; the longer streak if it's the same day
  if (N.day && O.day) {
    var dn = function (d) { var m = String(pgObj(d).last || '').split('-'); return pgNum(m[0], 9999) * 10000 + pgNum(m[1], 12) * 100 + pgNum(m[2], 31); };
    var a1 = dn(N.day), b1 = dn(O.day);
    out.day = b1 > a1 || (b1 === a1 && pgNum(O.day.streak, 1e5) > pgNum(N.day.streak, 1e5)) ? O.day : N.day;
  }
  if (N.lvn || O.lvn) out.lvn = Math.max(pgNum(N.lvn, 1e6), pgNum(O.lvn, 1e6));
  if (N.at || O.at) out.at = pgNum(N.at, 1e15);
  var pb = {};
  [pgObj(a.pb), pgObj(b.pb)].forEach(function (s) { for (var j in s) { var v = pgNum(s[j], 1e6); if (v && j !== '__proto__') pb[j] = pb[j] ? Math.min(pb[j], v) : v; } });
  return { p: out, pb: pb };
}
/* END PROGRESS MERGE */

// ---------------- helpers ----------------

function score_(r) {
  var acc = r.graded > 0 ? Math.round(100 * r.right / r.graded) : 0;
  var par = parSec_(r.level, r.cond), pen = Math.min(MAX_TIME_PENALTY, Math.floor(Math.max(0, r.sec - par) / 60));
  var s = acc - HELP_COST * (r.hints + r.undos) - pen;
  if (r.crit) s = Math.min(s, CRIT_CAP);
  if (r.guided) s = Math.min(s, GUIDED_CAP);
  return { acc: acc, par: par, pen: pen, score: Math.max(0, Math.round(s)) };
}

function parSec_(level, cond) {
  var p = PAR_MIN[level], m;
  if (p && typeof p === 'object') {
    m = p[cond];
    if (!m) { m = 0; for (var k in p) m = Math.max(m, p[k]); }
  } else m = p;
  return Math.round((m || 20) * 60);
}

function board_(code) {
  var best = {}, names = {};
  rows_('Runs').forEach(function (r) {
    if (String(r[R['Class']]) !== code || hidden_(r)) return;
    var lv = Number(r[R['Level']]); if (BOARD_LEVELS.indexOf(lv) < 0) return;
    var key = String(r[R['Name key']]), k = key + '|' + lv, e = {
      key: key, name: String(r[R['Name']]), level: lv, score: Number(r[R['Score']]) || 0, sec: Number(r[R['Time (s)']]) || 0,
      date: new Date(r[R['Posted']]).getTime() || 0, mode: String(r[R['Mode']]), crit: String(r[R['Critical error']] || ''),
      acc: Number(r[R['Accuracy %']]) || 0, right: Number(r[R['Right']]) || 0, graded: Number(r[R['Graded']]) || 0,
      hints: Number(r[R['Hints']]) || 0, undos: Number(r[R['Undos']]) || 0, pen: Number(r[R['Time penalty']]) || 0,
      par: Number(r[R['Par (s)']]) || 0, trainer: String(r[R['Trainer']] || '')
    };
    if (!names[key] || e.date >= names[key].date) names[key] = { name: e.name, date: e.date };
    var o = best[k];
    if (!o || e.score > o.score || (e.score === o.score && e.sec < o.sec)) best[k] = e;
  });
  var levels = {}, tot = {};
  BOARD_LEVELS.forEach(function (lv) { levels[lv] = []; });
  Object.keys(best).forEach(function (k) {
    var e = best[k]; e.name = names[e.key].name; levels[e.level].push(e);
    var t = tot[e.key] || (tot[e.key] = { key: e.key, name: e.name, total: 0, sec: 0, n: 0, last: 0 });
    t.total += e.score; t.sec += e.sec; t.n++; if (e.date > t.last) t.last = e.date;
  });
  var cmp = function (a, b) { return b.score - a.score || a.sec - b.sec || a.date - b.date; };
  BOARD_LEVELS.forEach(function (lv) { levels[lv].sort(cmp); });
  var overall = Object.keys(tot).map(function (k) { return tot[k]; })
    .sort(function (a, b) { return b.total - a.total || a.sec - b.sec; });
  var par = {}; BOARD_LEVELS.forEach(function (lv) { par[lv] = PAR_MIN[lv]; });
  return { ok: true, code: code, levels: levels, overall: overall, par: par, updated: Date.now(),
    rules: { critCap: CRIT_CAP, guidedCap: GUIDED_CAP, helpCost: HELP_COST, maxPen: MAX_TIME_PENALTY } };
}

function ss_() {
  var ss = null;
  try { ss = SpreadsheetApp.getActive(); } catch (e) {}
  if (!ss) {
    var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
    if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) {} }
  }
  if (!ss) throw new Error('This script must be attached to the leaderboard sheet (Extensions > Apps Script from the sheet).');
  return ss;
}

function sheet_(name) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(HEAD[name]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD[name].length).setFontWeight('bold');
  } else if (sh.getLastColumn() < HEAD[name].length) {
    // a tab made by an older version: add the new column names at the end (nothing else moves)
    var have = sh.getLastColumn();
    sh.getRange(1, have + 1, 1, HEAD[name].length - have).setValues([HEAD[name].slice(have)]).setFontWeight('bold');
  }
  return sh;
}

/** Makes sure n more rows fit below the data. A new tab has only 1,000 rows. */
function room_(sh, n) {
  var short = sh.getLastRow() + n - sh.getMaxRows();
  if (short > 0) sh.insertRowsAfter(sh.getMaxRows(), short + 500);
}

function rows_(name) {
  var sh = sheet_(name), v = sh.getDataRange().getValues();
  return v.slice(1);
}

function classCodes_() {
  return rows_('Classes').map(function (r) { return cleanCode_(r[0]); }).filter(String);
}

function checkPass_(pass) {
  var code = PropertiesService.getScriptProperties().getProperty('INSTRUCTOR_CODE');
  if (!code) return { ok: false, msg: 'No instructor passcode is set yet. Add INSTRUCTOR_CODE in Project Settings > Script Properties.' };
  if (String(pass || '') !== String(code)) { Utilities.sleep(800); return { ok: false, msg: 'That passcode isn\'t right.' }; }
  return null;
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var out = fn();
    SpreadsheetApp.flush(); // write it out before the next call gets the lock, so two students can't take the same name
    return out;
  } finally { lock.releaseLock(); }
}

function cleanText_(s, max) {
  s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max || 100);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // never let a cell turn into a formula
  return s;
}
function cleanName_(s) {
  s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
  if (/^[=+\-@']/.test(s)) s = s.replace(/^[=+\-@']+/, '').trim();
  return s;
}
function yes_(v) { return /^\s*(yes|y|true|x)\s*$/i.test(String(v || '')); }
function hidden_(row) { return yes_(row[R['Hidden']]); }
function cleanCode_(s) { return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20); }
function nameKey_(s) { return cleanName_(s).toLowerCase(); }
function clampInt_(v, lo, hi) { v = Math.round(Number(v)); if (!isFinite(v)) v = lo; return Math.max(lo, Math.min(hi, v)); }
function clock_(s) { s = Math.round(s); var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
