'use strict';
const assert = require('assert');
const fs = require('fs');
const { FONT_FILES, requiredFontLoads } = require('./story-card.js');

const sw = fs.readFileSync(__dirname + '/sw.js', 'utf8');
const css = fs.readFileSync(__dirname + '/styles.css', 'utf8');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');

assert.ok(sw.includes("const CACHE = 'roy-cal-v2.6.1'"));
assert.ok(!sw.includes('roy-cal-v2.5.0'));
assert.ok(sw.includes('fonts/rubik-400.woff2'));
assert.ok(sw.includes('fonts/rubik-500.woff2'));
assert.ok(sw.includes('fonts/rubik-700.woff2'));
FONT_FILES.forEach(file => {
  assert.ok(fs.existsSync(__dirname + '/' + file), file);
  assert.ok(sw.includes(file), file);
});
requiredFontLoads().forEach(spec => {
  assert.ok(spec.includes('Anton') || spec.includes('Varela Round') || spec.includes('Rubik'), spec);
});
assert.ok(css.includes("font-family:'Anton'"));
assert.ok(css.includes("font-family:'Varela Round'"));
assert.ok(css.includes('fonts/anton-400.woff2'));
assert.ok(css.includes('fonts/varela-round-hebrew-400.woff2'));
assert.ok(css.includes('fonts/varela-round-latin-400.woff2'));
assert.ok(css.includes("font-family:'Rubik'"));
assert.ok(css.includes('fonts/rubik-700.woff2'));
assert.ok(!html.includes('fonts.googleapis.com'));
assert.ok(html.includes('story-card.js'));
assert.ok(html.includes('reminders.js'));
console.log('story-card font shell passed');

const { buildStory, caption } = require('./story-card.js');
const { shareFacts, peakDay, gymShare, topPeople } = require('./wrap-extra.js');

function flags(codes){
  return codes.map(code => ({
    code: code,
    flag: code,
    name: code
  }));
}
const countries = flags(['TH', 'VN', 'JP', 'HK', 'CA', 'IL', 'US', 'IT', 'AZ', 'CN', 'LK', 'DE']);
const roy = {
  eye: 'WRAPPED 2026',
  label: 'השנה שלך על הלוח',
  countries: countries,
  cityCount: 22,
  cityNames: ['בנגקוק', 'קו סמוי', 'האנוי', 'טוקיו', 'מיאמי'],
  far: { place: 'מיאמי', flag: '🇺🇸', km: 10594 },
  gym: { sessions: 8, hours: 8, type: 'איגרוף', oneHour: true },
  books: null,
  person: { name: 'פולי', n: 2 },
  category: { id: 'travel', name: 'טיולים', pct: 26 },
  notes: 135,
  workHours: 63,
  streak: 7,
  sport: 18,
  climb: 1,
  run: 5,
  sportWeeks: 5,
  busiest: 'חמישי',
  busiestN: 25,
  busyMonth: { name: 'אוקטובר', n: 62 },
  peak: { label: '8.10', n: 5 },
  days: 73,
  avg: 2
};
const story = buildStory(roy);
assert.strictEqual(story.pages.length, 2);
const page1 = story.pages[0];
const page2 = story.pages[1];
assert.strictEqual(page1.id, 'dash');
assert.strictEqual(page1.total, 135);
assert.strictEqual(page1.dot, 0);
assert.deepStrictEqual(page1.notes.map(n => n.kind), ['work', 'sport', 'streak', 'busiest']);
assert.strictEqual(page1.notes[0].value, '63');
assert.strictEqual(page1.notes[1].value, '18');
assert.ok(page1.notes[1].detail.includes('1 טיפוס'));
assert.ok(page1.notes[1].detail.includes('5 ריצה'));
assert.strictEqual(page1.notes[3].value, 'חמישי');
assert.strictEqual(page1.places.title, 'איפה היית');
assert.ok(page1.places.farLine.includes('מיאמי'));
assert.ok(page1.places.farLine.includes('10,594') || page1.places.farLine.replace(/\D/g, '').includes('10594'));
assert.strictEqual(page1.places.flags.length, 12);
assert.strictEqual(page2.id, 'more');
assert.strictEqual(page2.dot, 1);
assert.strictEqual(page2.title, 'עוד מהשנה שלך');
assert.strictEqual(page2.notes.length, 8);
assert.deepStrictEqual(page2.notes.map(n => n.value), ['פולי', '8', '5', 'אוקטובר', 'טיולים', '73', 'X', '8.10']);
assert.strictEqual(page2.notes[1].detail, '8 אימוני איגרוף של שעה');
assert.strictEqual(page2.notes[1].label, 'שעות במכון');
assert.strictEqual(page2.notes[5].detail, '2 פתקים ביום בממוצע');
assert.strictEqual(page2.notes[7].detail, '5 פתקים');
assert.ok(page2.notes.every((n, i) => n.angle !== 0));
const dumped = JSON.stringify(story) + caption(story);
assert.ok(!dumped.includes('ראיון'));
assert.ok(!dumped.includes('וגם'));
assert.ok(!dumped.includes('נשמרים'));
assert.ok(!dumped.includes('ליאם וגם'));
assert.ok(!dumped.includes('לונה בבית'));
story.pages.forEach(page => {
  [page.eye, page.title, page.subtitle, page.heroLabel].concat((page.notes || []).flatMap(n => [n.value, n.label, n.detail])).forEach(text => {
    if (text) assert.ok(!/[-־–—]/.test(String(text)), text);
  });
  if (page.places) [page.places.title, page.places.head, page.places.cities, page.places.farLine].forEach(text => {
    if (text) assert.ok(!/[-־–—]/.test(text), text);
  });
});

const withBooks = buildStory(Object.assign({}, roy, { books: { n: 4, title: 'Atomic Habits' } }));
assert.strictEqual(withBooks.pages[1].notes[6].value, '4');
assert.strictEqual(withBooks.pages[1].notes[6].detail, '');

const noPerson = buildStory(Object.assign({}, roy, { person: null, gym: { sessions: 0, hours: null, type: '', oneHour: false } }));
assert.strictEqual(noPerson.pages[1].notes[0].value, 'X');
assert.strictEqual(noPerson.pages[1].notes[1].value, '0');

const facts = shareFacts({
  eye: 'WRAPPED 2026',
  label: 'השנה שלך על הלוח',
  where: {
    countries: countries,
    cities: [{ city: 'מיאמי' }, { city: 'בנגקוק' }],
    far: { place: 'מיאמי', flag: '🇺🇸', km: 10594 }
  },
  events: [
    { title: 'Zota - Roy Fridman - Interview For a virtual HR Interview', allDay: true, start: '2026-02-01', end: '2026-02-02' },
    { title: 'ראיון עם ליאם וגם משהו ארוך', allDay: true, start: '2026-02-02', end: '2026-02-03' },
    { title: 'עם ליאם וגם יצאתי לרוץ', allDay: true, start: '2026-03-01', end: '2026-03-02' },
    { title: 'פגישה עם מיכל (ייעוץ בוקר)', allDay: true, start: '2026-03-02', end: '2026-03-03' },
    { title: 'עם לונה בבית', allDay: true, start: '2026-04-01', end: '2026-04-02' },
    { title: 'עם AI', allDay: true, start: '2026-04-01', end: '2026-04-02' },
    { title: 'עם פולי', allDay: true, start: '2026-04-02', end: '2026-04-03' },
    { title: 'עם פולי בערב', allDay: true, start: '2026-04-03', end: '2026-04-04' },
    { title: 'איגרוף קלאסי, DON GYM', allDay: false, start: '2026-10-08T16:00:00+03:00', end: '2026-10-08T17:00:00+03:00' }
  ],
  yearbook: { hiddenNames: [], books: [], word: '', goal: '' },
  top: { id: 'travel', name: 'טיולים' },
  topPct: 26,
  total: 135,
  workHours: 63,
  streak: 7,
  sportWeeks: 5,
  busyMonth: { name: 'אוקטובר', n: 62 },
  peak: { label: '8.10', n: 5 },
  days: 73,
  avg: 2,
  busiest: 'חמישי',
  busiestN: 25,
  sport: 18,
  climb: 1,
  run: 5
});
assert.strictEqual(facts.person.name, 'פולי');
assert.strictEqual(facts.books, null);
assert.strictEqual(facts.gym.sessions, 1);
assert.strictEqual(facts.gym.hours, 1);
assert.strictEqual(facts.gym.type, 'איגרוף');
assert.strictEqual(facts.gym.oneHour, true);
const fromFacts = buildStory(facts);
const factDump = JSON.stringify(fromFacts);
assert.ok(!factDump.includes('ראיון'));
assert.ok(!factDump.includes('וגם'));
assert.ok(!factDump.includes('לונה'));
assert.ok(!factDump.includes('ייעוץ'));
assert.ok(!factDump.includes('"AI"') && !factDump.includes('עם AI'));
assert.ok(factDump.includes('פולי'));
assert.deepStrictEqual(topPeople(['עם AI', 'עם לונה בבית', 'עם פולי'], []).map(p => p.name), ['פולי']);
const tied = [];
for (let i = 0; i < 5; i++) tied.push({ day: '2026-10-08', hours: 1.5 }, { day: '2026-11-21', hours: 0.8 });
const peak = peakDay(tied, ev => ev.day, ev => ev.hours);
assert.strictEqual(peak.label, '8.10');
assert.strictEqual(peak.n, 5);
const boxing = [];
for (let i = 0; i < 8; i++){
  boxing.push({ title: 'איגרוף קלאסי, DON GYM', allDay: false, start: '2026-10-08T16:00:00+03:00', end: '2026-10-08T17:00:00+03:00' });
}
const gym = gymShare(boxing);
assert.strictEqual(gym.hours, 8);
assert.strictEqual(gym.sessions, 8);
assert.strictEqual(gym.type, 'איגרוף');
assert.strictEqual(gym.oneHour, true);
console.log('story poster cases passed');
