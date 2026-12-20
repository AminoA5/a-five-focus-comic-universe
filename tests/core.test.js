const assert = require('assert');
const C = require('/home/user/study-planner/app.js');
const { D, Timer, CONFIG } = C;
let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log('  ok  ' + name); } catch (e) { console.log('  FAIL ' + name + '\n       ' + e.message); process.exitCode = 1; } }

console.log('Dates');
test('format in English', () => {
  assert.strictEqual(D.format('2026-12-26'), 'Sat 26 Dec 2026');
  assert.strictEqual(D.format('2027-01-02'), 'Sat 2 Jan 2027');
  assert.strictEqual(D.format('2026-12-20', { long: true, year: false }), 'Sunday 20 Dec');
});
test('weekdays of all exam dates match the spec', () => {
  const sat = ['2026-12-26', '2027-01-02', '2027-01-09', '2027-01-16'];
  sat.forEach(d => assert.strictEqual(D.weekday(d), 6, d));
  ['2026-12-27', '2027-01-03', '2027-01-10', '2027-01-17'].forEach(d => assert.strictEqual(D.weekday(d), 0, d));
  ['2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18'].forEach(d => assert.strictEqual(D.weekday(d), 1, d));
  assert.strictEqual(D.weekday('2026-12-20'), 0);
});
test('days left from Sun 20 Dec 2026', () => {
  assert.deepStrictEqual(CONFIG.modules.map(m => D.daysLeft('2026-12-20', m.exams.theory)), [6, 13, 20, 27]);
});
test('add/diff across year end and month lengths', () => {
  assert.strictEqual(D.add('2026-12-31', 1), '2027-01-01');
  assert.strictEqual(D.diff('2026-12-20', '2027-01-18'), 29);
  assert.strictEqual(D.range('2026-12-20', '2027-01-18').length, 30);
  assert.strictEqual(D.add('2027-02-28', 1), '2027-03-01');
  assert.strictEqual(D.add('2028-02-28', 1), '2028-02-29');
});
test('localToday uses local calendar date', () => {
  assert.strictEqual(D.localToday(new Date(2026, 11, 20, 23, 59)), '2026-12-20');
  assert.strictEqual(D.localToday(new Date(2027, 0, 1, 0, 1)), '2027-01-01');
});
test('isISO rejects junk', () => {
  assert.ok(D.isISO('2026-12-20')); assert.ok(!D.isISO('20-12-2026')); assert.ok(!D.isISO(null)); assert.ok(!D.isISO('2026-1-2'));
});

console.log('Lecture data');
test('104 lectures, unique ids, required fields', () => {
  assert.strictEqual(C.LECTURES.length, 104);
  assert.strictEqual(new Set(C.LECTURES.map(l => l.id)).size, 104);
  C.LECTURES.forEach(l => ['id', 'module', 'subject', 'code', 'title', 'n'].forEach(k => assert.ok(k in l, l.id + ' ' + k)));
});
test('subjects match the screenshots (done / total)', () => {
  const s = C.createState('2026-12-20'), st = C.subjectStats(s), r = {};
  C.SUBJECTS.forEach(sj => r[sj.code] = st[sj.key].done + '/' + st[sj.key].total);
  assert.deepStrictEqual(r, { SI: '0/21', CH: '0/39', ME: '0/15', MN: '0/7', MO: '0/6', WH: '0/16' });
  assert.strictEqual(C.progress(s).done, 0);
});
test('lectures with a takeaway keep a key term and an important point; the rest are empty', () => {
  C.LECTURES.filter(l => l.takeaway).forEach(l => { assert.ok(/\[\[.+?\]\]/.test(l.takeaway), l.id); assert.ok(/!!.+?!!/.test(l.takeaway), l.id); });
  assert.strictEqual(C.LECTURES.filter(l => l.takeaway).length, 71);
  assert.strictEqual(C.LECTURES.filter(l => !l.takeaway).length, 33);
});
test('lectures sort by subject then number', () => {
  const order = C.SUBJECTS.map(s => s.key);
  for (let i = 1; i < C.LECTURES.length; i++) {
    const a = C.LECTURES[i - 1], b = C.LECTURES[i];
    assert.ok(order.indexOf(a.subject) < order.indexOf(b.subject) || (a.subject === b.subject && a.n < b.n), a.id + ' ' + b.id);
  }
});
test('markup is escaped then highlighted', () => {
  assert.strictEqual(C.renderMarkup('<b>[[x]] !!y!!'), '&lt;b&gt;<mark class="kt">x</mark> <mark class="imp">y</mark>');
});

console.log('Hero stages');
test('stage thresholds', () => {
  [[0, 1], [19.9, 1], [20, 2], [39.9, 2], [40, 3], [60, 4], [80, 5], [100, 5]].forEach(([p, n]) => assert.strictEqual(C.stageFor(p).n, n, String(p)));
});
test('progress reports how many lectures reach the next stage', () => {
  const s = C.createState('2026-12-20');
  C.LECTURES.slice(0, 33).forEach(l => s.lectureDone[l.id] = true); // 33 done
  const p = C.progress(s);
  assert.strictEqual(p.stage.n, 2); assert.strictEqual(p.toNext, 9); // 40% of 104 = 41.6 → 42 lectures, 33 done
  C.LECTURES.filter(l => !s.lectureDone[l.id]).slice(0, 9).forEach(l => s.lectureDone[l.id] = true);
  assert.strictEqual(C.progress(s).stage.n, 3);
});

console.log('Smart Suggestions');
test('five suggestions, none done, no module takes every slot', () => {
  const s = C.createState('2026-12-20'), r = C.suggest(s, '2026-12-20', { limit: 5 });
  assert.strictEqual(r.length, 5);
  r.forEach(x => assert.ok(!s.lectureDone[x.lecture.id]));
  assert.ok(new Set(r.map(x => x.lecture.module)).size >= 3, r.map(x => x.lecture.module).join());
  r.forEach(x => assert.ok(x.reasons.length === 3 && x.reasons.every(q => q.text)));
});
test('weights change the result: urgency-only favours the nearest exam, workload-only the biggest backlog', () => {
  const s = C.createState('2026-12-20'), z = { urgency: 0, importance: 0, workload: 0, subject: 0, balance: 0 };
  const u = C.suggest(s, '2026-12-20', { weights: Object.assign({}, z, { urgency: 100 }), limit: 1 })[0];
  assert.strictEqual(u.lecture.module, 'surg');
  const w = C.suggest(s, '2026-12-20', { weights: Object.assign({}, z, { workload: 100 }), limit: 1 })[0];
  assert.strictEqual(w.lecture.module, 'child');
});
test('subject priority lifts that subject', () => {
  const s = C.createState('2026-12-20'), imp = {};
  C.SUBJECTS.forEach(x => imp[x.key] = 1); imp['med:Onc'] = 5;
  const r = C.suggest(s, '2026-12-20', { weights: { urgency: 0, importance: 0, workload: 0, subject: 100, balance: 0 }, importance: imp, limit: 1 })[0];
  assert.strictEqual(r.subject, 'med:Onc');
});
test('all-zero weights fall back to equal weights and never crash', () => {
  const s = C.createState('2026-12-20');
  assert.strictEqual(C.suggest(s, '2026-12-20', { weights: { urgency: 0, importance: 0, workload: 0, subject: 0, balance: 0 } }).length, 5);
});
test('a finished subject drops out; with everything done the list is empty', () => {
  const s = C.createState('2026-12-20');
  C.LECTURES.filter(l => l.module === 'surg').forEach(l => s.lectureDone[l.id] = true);
  assert.ok(C.suggest(s, '2026-12-20', { limit: 20 }).every(x => x.lecture.module !== 'surg'));
  C.LECTURES.forEach(l => s.lectureDone[l.id] = true);
  assert.deepStrictEqual(C.suggest(s, '2026-12-20'), []);
});
test('after an exam has passed its lectures lose urgency', () => {
  const s = C.createState('2026-12-20'), r = C.suggest(s, '2026-12-30', { limit: 40 });
  r.filter(x => x.lecture.module === 'surg').forEach(x => assert.strictEqual(x.parts.urgency, 0));
});

console.log('Timer');
const S = { focusMin: 25, breakMin: 5 };
test('start / pause / resume keep the remaining time', () => {
  let t = Timer.initial(S);
  assert.strictEqual(t.remainingMs, 25 * 60000);
  t = Timer.start(t, 1000);
  assert.strictEqual(Timer.remaining(t, 1000 + 60000), 24 * 60000);
  t = Timer.pause(t, 1000 + 60000);
  assert.strictEqual(t.status, 'paused'); assert.strictEqual(t.remainingMs, 24 * 60000);
  assert.strictEqual(Timer.remaining(t, 999999999), 24 * 60000, 'paused time does not move');
  t = Timer.start(t, 500000);
  assert.strictEqual(t.endsAt, 500000 + 24 * 60000);
});
test('focus end starts the break at the exact end time; break end waits for focus', () => {
  let t = Timer.start(Timer.initial(S), 0);
  let r = Timer.tick(t, S, 25 * 60000 + 10);
  assert.deepStrictEqual(r.events.map(e => e.type), ['focus-end']);
  assert.strictEqual(r.state.phase, 'break'); assert.strictEqual(r.state.status, 'running');
  assert.strictEqual(r.state.endsAt, 30 * 60000);
  r = Timer.tick(r.state, S, 30 * 60000);
  assert.deepStrictEqual(r.events.map(e => e.type), ['break-end']);
  assert.strictEqual(r.state.phase, 'focus'); assert.strictEqual(r.state.status, 'idle');
});
test('a long absence reports both events once', () => {
  const r = Timer.tick(Timer.start(Timer.initial(S), 0), S, 10 * 3600000);
  assert.deepStrictEqual(r.events.map(e => e.type), ['focus-end', 'break-end']);
  assert.strictEqual(r.state.status, 'idle');
});
test('no event before the end', () => {
  const r = Timer.tick(Timer.start(Timer.initial(S), 0), S, 25 * 60000 - 1);
  assert.strictEqual(r.events.length, 0);
});
test('skip to break, skip break, reset', () => {
  let t = Timer.skip(Timer.initial(S), S, 100);
  assert.strictEqual(t.phase, 'break'); assert.strictEqual(t.status, 'running'); assert.strictEqual(t.endsAt, 100 + 5 * 60000);
  t = Timer.skip(t, S, 200);
  assert.strictEqual(t.phase, 'focus'); assert.strictEqual(t.status, 'idle');
  t = Timer.reset(Timer.start(t, 0), S);
  assert.strictEqual(t.status, 'idle'); assert.strictEqual(t.remainingMs, 25 * 60000);
});
test('custom lengths apply when idle, not mid-session', () => {
  const S2 = { focusMin: 42, breakMin: 7 };
  assert.strictEqual(Timer.applySettings(Timer.initial(S), S2).remainingMs, 42 * 60000);
  const running = Timer.start(Timer.initial(S), 0);
  assert.strictEqual(Timer.applySettings(running, S2), running);
  assert.strictEqual(C.clampMinutes('0'), null); assert.strictEqual(C.clampMinutes('500', 240), 240); assert.strictEqual(C.clampMinutes('17.4'), 17);
});
test('format', () => {
  assert.strictEqual(Timer.format(25 * 60000), '25:00');
  assert.strictEqual(Timer.format(61000), '01:01');
  assert.strictEqual(Timer.format(1), '00:01');
  assert.strictEqual(Timer.format(0), '00:00');
  assert.strictEqual(Timer.format(90 * 60000), '1:30:00');
});

console.log('Persistence');
function memStore() { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, _m: m }; }
console.log('State, backup and import');
test('fresh state starts with no ticks; storage round-trip keeps ticks and weights', () => {
  const mem = {}, st = { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
  let s = C.createState('2026-12-20');
  s.lectureDone['surg-L30'] = true; s.suggest.weights.urgency = 80; s.suggest.importance['med:Onc'] = 5; s.focusLabel = 'SI L30';
  C.saveState(st, s);
  const s2 = C.loadState(st, '2026-12-20');
  assert.ok(s2.lectureDone['surg-L30']); assert.strictEqual(Object.keys(s2.lectureDone).length, 1);
  assert.strictEqual(s2.suggest.weights.urgency, 80); assert.strictEqual(s2.suggest.importance['med:Onc'], 5); assert.strictEqual(s2.focusLabel, 'SI L30');
});
test('an old planner backup still imports; unticking sticks afterwards', () => {
  const old = { v: 1, tasks: [], lectureDone: { 'surg-L13': true, 'nope-L1': true }, timerSettings: { focusMin: 30, breakMin: 5 } };
  const s = C.parseImport(JSON.stringify(old), '2026-12-20');
  assert.ok(s.lectureDone['surg-L13']); assert.ok(!s.lectureDone['nope-L1']); assert.strictEqual(Object.keys(s.lectureDone).length, 1);
  assert.strictEqual(s.timerSettings.focusMin, 30);
  delete s.lectureDone['surg-L19'];
  const again = C.normalizeState(JSON.parse(JSON.stringify(s)), '2026-12-20');
  assert.ok(!again.lectureDone['surg-L19']);
});
test('v2 seed ticks are cleared once; manual ticks stay', () => {
  const s = C.normalizeState({ v: 1, seedV: 2, lectureDone: { 'surg-L19': true, 'surg-L30': true } }, '2026-12-20');
  assert.ok(!s.lectureDone['surg-L19']); assert.ok(s.lectureDone['surg-L30']);
});
test('export → import round-trip', () => {
  const s = C.createState('2026-12-20'); s.lectureDone['child-L16'] = true; s.myRounds = { surg: { MCQ: 1 } };
  const back = C.parseImport(JSON.stringify(C.buildExport(s)), '2026-12-20');
  assert.deepStrictEqual(back.lectureDone, s.lectureDone); assert.deepStrictEqual(back.myRounds, s.myRounds);
  assert.strictEqual(C.buildExport(s).lectures.length, 104);
});
test('import rejects bad files', () => {
  assert.throws(() => C.parseImport('nope', '2026-12-20'), /JSON/);
  assert.throws(() => C.parseImport('{"v":99}', '2026-12-20'), /version/);
});
test('screenshot rows: match by subject + number, never invent', () => {
  const a = C.resolveImportRow({ subject: 'SI', code: 'L19', title: 'Surgical anatomy of lip & lip cancer', done: true });
  assert.strictEqual(a.lecture.id, 'surg-L19'); assert.strictEqual(a.how, 'code'); assert.ok(!a.titleMismatch);
  assert.strictEqual(C.resolveImportRow({ subject: 'ME', code: '8', title: null, done: true }).lecture.id, 'med-endo-L8');
  assert.strictEqual(C.resolveImportRow({ subject: 'SI', code: 'L99', title: 'Made up', done: true }).lecture, null);
  assert.strictEqual(C.resolveImportRow({ subject: null, code: null, title: 'Melanoma', done: true }).lecture.id, 'surg-L34');
  assert.strictEqual(C.resolveImportRow({ subject: null, code: 'L12', title: null, done: true }).lecture, null);
  assert.ok(C.resolveImportRow({ subject: 'SI', code: 'L19', title: 'Melanoma', done: true }).titleMismatch);
});
test('applyImport changes only what differs and ignores duplicates and unknown ids', () => {
  const s = C.createState('2026-12-20');
  const n = C.applyImport(s, [{ id: 'surg-L30', done: true }, { id: 'surg-L30', done: true }, { id: 'surg-L19', done: false }, { id: 'surg-L20', done: true }, { id: 'x', done: true }]);
  assert.strictEqual(n, 2); assert.ok(s.lectureDone['surg-L30']); assert.ok(!s.lectureDone['surg-L19']);
});

console.log('\n' + passed + ' passed' + (process.exitCode ? ' — with failures' : ''));
