'use strict';
const assert = require('assert');
const fs = require('fs');
const { FONT_FILES, requiredFontLoads } = require('./story-card.js');

const sw = fs.readFileSync(__dirname + '/sw.js', 'utf8');
const css = fs.readFileSync(__dirname + '/styles.css', 'utf8');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');

assert.ok(sw.includes("const CACHE = 'roy-cal-v2.5.0'"));
assert.ok(!sw.includes('roy-cal-v2.4.1'));
FONT_FILES.forEach(file => {
  assert.ok(fs.existsSync(__dirname + '/' + file), file);
  assert.ok(sw.includes(file), file);
});
requiredFontLoads().forEach(spec => {
  assert.ok(spec.includes('Anton') || spec.includes('Varela Round'), spec);
});
assert.ok(css.includes("font-family:'Anton'"));
assert.ok(css.includes("font-family:'Varela Round'"));
assert.ok(css.includes('fonts/anton-400.woff2'));
assert.ok(css.includes('fonts/varela-round-hebrew-400.woff2'));
assert.ok(css.includes('fonts/varela-round-latin-400.woff2'));
assert.ok(!html.includes('fonts.googleapis.com'));
assert.ok(html.includes('story-card.js'));
assert.ok(html.includes('reminders.js'));
console.log('story-card font shell passed');

const { buildPoster, layout, caption } = require('./story-card.js');
const { shareFacts } = require('./wrap-extra.js');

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
  countries: countries,
  cityCount: 22,
  cityNames: ['בנגקוק', 'קו סמוי', 'האנוי', 'טוקיו', 'מיאמי'],
  far: { place: 'מיאמי', flag: '🇺🇸', km: 10594 },
  activity: { kind: 'gym', sessions: 8, hours: 14, name: 'חדר כושר' },
  books: null,
  person: { name: 'פולי', n: 2 },
  category: { id: 'travel', name: 'טיולים', pct: 26 },
  notes: 135,
  workHours: 63,
  streak: 6,
  word: '',
  goal: ''
};
const poster = buildPoster(roy);
assert.strictEqual(poster.hero.kind, 'countries');
assert.strictEqual(poster.hero.num, 12);
assert.strictEqual(poster.hero.label, 'מדינות');
assert.ok(poster.hero.sub.indexOf('22') !== -1);
assert.strictEqual(poster.hero.places.place, 'מיאמי');
assert.strictEqual(poster.hero.places.km.replace(/\D/g, ''), '10594');
assert.strictEqual(poster.hero.flags.length, 12);
assert.notStrictEqual(String(poster.hero.num), String(roy.notes));
assert.deepStrictEqual(poster.tiles.map(t => t.kind), ['gym', 'category', 'person', 'work']);
assert.strictEqual(poster.tiles[0].value, '14');
assert.ok(poster.tiles[0].sub.indexOf('8') !== -1);
assert.ok(poster.tiles[0].sub.indexOf('שעות') !== -1);
assert.strictEqual(poster.tiles[1].value, 'טיולים');
assert.strictEqual(poster.tiles[2].value, 'פולי');
assert.ok(!poster.tiles.some(t => t.kind === 'books'));
const dumped = JSON.stringify(poster) + caption(poster);
assert.ok(!dumped.includes('ראיון'));
assert.ok(!dumped.includes('וגם'));
assert.ok(!dumped.includes('נשמרים'));
assert.ok(!dumped.includes('ליאם וגם'));
const box = layout(poster);
assert.ok(box.contentBottom >= 1850, 'poster fills the 9:16 canvas');
assert.ok(box.tiles.every(t => t.y >= box.tilesTop - 1));
assert.ok(box.tiles.every((t, i) => box.tiles.every((u, j) => i === j || t.x + t.w <= u.x + 0.5 || u.x + u.w <= t.x + 0.5 || t.y + t.h <= u.y + 0.5 || u.y + u.h <= t.y + 0.5)));
const tileArea = box.tiles.reduce((sum, t) => sum + t.w * t.h, 0);
assert.ok(tileArea > 1080 * 1920 * 0.35);

const noHours = buildPoster(Object.assign({}, roy, { activity: { kind: 'gym', sessions: 8, hours: null, name: 'חדר כושר' } }));
assert.strictEqual(noHours.tiles[0].value, '8');
assert.ok(noHours.tiles[0].sub.indexOf('שעות') === -1);
assert.strictEqual(noHours.tiles[0].kicker, 'חדר כושר');

const withBooks = buildPoster(Object.assign({}, roy, { books: { n: 3, title: 'Atomic Habits' }, person: null }));
assert.ok(withBooks.tiles.some(t => t.kind === 'books' && t.value === '3' && t.sub === 'Atomic Habits'));
assert.ok(!withBooks.tiles.some(t => t.kind === 'person'));

const sparse = buildPoster({
  eye: 'WRAPPED 2026',
  countries: countries.slice(0, 2),
  cityCount: 2,
  cityNames: ['בנגקוק'],
  far: null,
  activity: null,
  books: null,
  person: null,
  category: null,
  notes: 4,
  workHours: 0,
  streak: 1,
  word: '',
  goal: ''
});
assert.strictEqual(sparse.hero.kind, 'countries');
assert.ok(sparse.tiles.length >= 1);
assert.ok(layout(sparse).contentBottom >= 1850);
assert.ok(!JSON.stringify(sparse).includes('נשמרים'));

const facts = shareFacts({
  eye: 'WRAPPED 2026',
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
    { title: 'עם פולי', allDay: true, start: '2026-04-02', end: '2026-04-03' },
    { title: 'עם פולי בערב', allDay: true, start: '2026-04-03', end: '2026-04-04' },
    { title: 'חדר כושר', allDay: false, start: '2026-05-01T08:00:00+03:00', end: '2026-05-01T09:30:00+03:00' },
    { title: 'מכון כושר', allDay: true, start: '2026-05-02', end: '2026-05-03' }
  ],
  yearbook: { hiddenNames: ['לונה'], books: [], word: '', goal: '' },
  top: { id: 'travel', name: 'טיולים' },
  topPct: 26,
  total: 135,
  workHours: 63,
  streak: 6
});
assert.strictEqual(facts.person.name, 'פולי');
assert.strictEqual(facts.books, null);
assert.strictEqual(facts.activity.kind, 'gym');
assert.strictEqual(facts.activity.sessions, 2);
assert.strictEqual(facts.activity.hours, null);
const fromFacts = buildPoster(facts);
const factDump = JSON.stringify(fromFacts);
assert.ok(!factDump.includes('ראיון'));
assert.ok(!factDump.includes('וגם'));
assert.ok(!factDump.includes('לונה'));
assert.ok(!factDump.includes('ייעוץ'));
assert.ok(factDump.includes('פולי'));
console.log('story poster cases passed');
