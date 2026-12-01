'use strict';
const assert = require('assert');
const { topPeople, isInterview, weekStreak, topWorkout, monthStats, workoutType, activityStats } = require('./wrap-extra.js');

const people = topPeople([
  'פגישה עם דני כהן בערב',
  'עם דני כהן',
  'אצל פולי',
  'Climbing with Dana',
  'עם אמא'
], ['פולי']);
assert.strictEqual(people[0].name, 'דני כהן');
assert.strictEqual(people[0].n, 2);
assert.deepStrictEqual(people.map(p => p.name).slice(1).sort(), ['Dana', 'אמא']);
assert.strictEqual(isInterview('ראיון עבודה'), true);
assert.strictEqual(isInterview('שיחת היכרות עם נועה'), true);
assert.strictEqual(isInterview('אימון בוקר'), false);
assert.strictEqual(weekStreak(['2026-01-04', '2026-01-11', '2026-01-25']), 2);
assert.strictEqual(weekStreak(['2026-01-06', '2026-01-07']), 1);
assert.strictEqual(topWorkout(['בולדרינג', 'בולדרינג', 'ריצה']).name, 'בולדרינג');
const months = monthStats(['2026-01-02', '2026-01-03', '2026-02-01'], ['2026-01', '2026-02', '2026-03']);
assert.strictEqual(months.busy.key, '2026-01');
assert.strictEqual(months.quiet.key, '2026-03');
assert.strictEqual(months.quiet.n, 0);

const junk = topPeople([
  'עם ליאם וגם יצאתי לרוץ',
  'פגישה עם מיכל (ייעוץ בוקר)',
  'עם לונה בבית',
  'עם פולי'
], ['פולי']);
assert.deepStrictEqual(junk.map(p => p.name).sort(), ['ליאם', 'מיכל'].sort());
assert.deepStrictEqual(topPeople(['עם לונה בבית', 'עם AI', 'עם פולי']).map(p => p.name), ['פולי']);
assert.ok(junk.every(p => !p.name.includes('וגם') && !p.name.includes('(') && !p.name.includes('בבית')));

assert.strictEqual(workoutType('חדר כושר'), 'חדר כושר');
assert.strictEqual(workoutType('מכון כושר'), 'חדר כושר');
assert.strictEqual(workoutType('אימון כושר'), 'חדר כושר');
assert.strictEqual(workoutType('מכונית למוסך'), '');
assert.strictEqual(workoutType('אימון בוקר'), 'אימון');
assert.strictEqual(workoutType('איגרוף קלאסי, DON GYM'), 'איגרוף');

const timed = activityStats([
  { title: 'חדר כושר', allDay: false, start: '2026-05-01T08:00:00+03:00', end: '2026-05-01T09:30:00+03:00' },
  { title: 'מכון', allDay: false, start: '2026-05-03T18:00:00+03:00', end: '2026-05-03T20:30:00+03:00' }
]);
assert.strictEqual(timed.kind, 'gym');
assert.strictEqual(timed.sessions, 2);
assert.strictEqual(timed.hours, 4);
const mixed = activityStats([
  { title: 'חדר כושר', allDay: false, start: '2026-05-01T08:00:00+03:00', end: '2026-05-01T09:00:00+03:00' },
  { title: 'חדר כושר', allDay: true, start: '2026-05-02', end: '2026-05-03' }
]);
assert.strictEqual(mixed.sessions, 2);
assert.strictEqual(mixed.hours, null);
const overnight = activityStats([
  { title: 'gym', allDay: false, start: '2026-05-01T08:00:00Z', end: '2026-05-02T08:00:00Z' }
]);
assert.strictEqual(overnight.hours, null);
assert.strictEqual(overnight.sessions, 1);
const runs = activityStats([
  { title: 'ריצה', allDay: true, start: '2026-06-01', end: '2026-06-02' },
  { title: 'ריצה', allDay: true, start: '2026-06-03', end: '2026-06-04' }
]);
assert.strictEqual(runs.kind, 'sport');
assert.strictEqual(runs.sessions, 2);
assert.strictEqual(runs.hours, null);
console.log('wrap-extra cases passed');
