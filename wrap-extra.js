'use strict';
/* Pure pieces of the year summary: people, interviews, months, sport weeks. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WrapExtra = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const STOP = new Set(['בערב', 'הערב', 'מחר', 'היום', 'בבוקר', 'בצהריים', 'בלילה', 'שם', 'זה', 'זאת', 'על', 'את', 'שלי', 'שלו', 'שלה', 'tomorrow', 'today', 'tonight', 'the', 'a', 'an', 'at', 'for', 'on', 'in', 'to', 'and', 'my']);
  const GLUE = new Set(['וגם', 'גם', 'ואז', 'אז', 'או', 'אבל', 'ו', 'and', 'עם', 'ואחר', 'אחר', 'אחכ']);
  const NOT_NAME = new Set(['בבית', 'הבית', 'בחוץ', 'בעבודה', 'בגינה', 'בחופשה', 'בטיול', 'בקפה', 'במסעדה', 'בבר', 'בים', 'בבריכה', 'במכון', 'בחדר', 'בפגישה', 'בייעוץ', 'ביעוץ', 'חדר', 'כושר', 'אימון', 'ריצה', 'טיפוס', 'בולדרינג', 'שחייה', 'יוגה', 'עבודה', 'פגישה', 'ראיון', 'ייעוץ', 'יעוץ', 'ספורט', 'שיחה', 'interview', 'gym']);
  const GYM_RE = /חדר[\s-]*כושר|כושר|(?:^|[^\u0590-\u05FF])[בהל]?מכון(?:[\s-]*כושר)?(?:$|[^\u0590-\u05FF])|don\s*gym|\bgym\b/i;
  const WORKOUTS = [
    ['בולדרינג', /בולדרינג|boulder/i],
    ['טיפוס', /טיפוס|climb/i],
    ['ריצה', /ריצ|\brun\b|\brunning\b/i],
    ['שחייה', /שחי|swim/i],
    ['איגרוף', /איגרוף|אגרוף|boxing/i],
    ['חדר כושר', GYM_RE],
    ['אימון', /אימון|workout|training/i]
  ];

  function cleanName(s){
    return String(s || '').replace(/[״׳"'`]/g, '').replace(/\s+/g, ' ').trim();
  }
  function isNameWord(raw){
    const w = String(raw || '').replace(/^[("'`„]+|[)"'`.!?:;,]+$/g, '').replace(/^[.,!?:;]+/g, '');
    if (!w) return false;
    if (/[\d()[\]{}<>]/.test(w)) return false;
    const key = w.toLowerCase();
    if (STOP.has(w) || STOP.has(key) || GLUE.has(w) || GLUE.has(key) || NOT_NAME.has(w) || NOT_NAME.has(key)) return false;
    if (/^(ביום|בשעה|ב-|ל-)/.test(w)) return false;
    if (/^ai$/i.test(w)) return false;
    if (/^[\u0590-\u05FF]{2,12}$/.test(w)) return true;
    if (/^[A-Za-z][A-Za-z'.-]{1,24}$/.test(w)) return true;
    return false;
  }
  function takeName(rest){
    const raw = String(rest || '').trim();
    if (/^לונה\s+בבית(?:\s|$)/.test(raw)) return '';
    const parts = raw.split(/\s+/);
    const out = [];
    for (const raw of parts){
      const w = raw.replace(/^[("'`„]+|[)"'`.!?:;,]+$/g, '').replace(/^[.,!?:;]+/g, '');
      if (!w) continue;
      if (!isNameWord(w)) break;
      out.push(w);
      if (out.length === 2) break;
    }
    const name = cleanName(out.join(' '));
    if (name.length < 2 || /וגם|[()[\]{}]|\d/.test(name)) return '';
    return name;
  }
  function peopleInTitle(title){
    const text = String(title || '');
    const found = [];
    const patterns = [
      /פגישה עם\s+(.+)/,
      /שיחה עם\s+(.+)/,
      /שיחת היכרות עם\s+(.+)/,
      /אצל\s+(.+)/,
      /עם\s+(.+)/,
      /\bwith\s+(.+)/i
    ];
    for (const re of patterns){
      const m = text.match(re);
      if (!m) continue;
      const name = takeName(m[1]);
      if (name) found.push(name);
    }
    return found;
  }
  function topPeople(titles, hidden){
    const skip = new Set((hidden || []).map(n => cleanName(n).toLowerCase()));
    const counts = new Map();
    for (const title of titles){
      const seen = new Set();
      for (const name of peopleInTitle(title)){
        const key = cleanName(name).toLowerCase();
        if (!key || skip.has(key) || seen.has(key)) continue;
        seen.add(key);
        const rec = counts.get(key) || { name: name, n: 0 };
        rec.n++;
        counts.set(key, rec);
      }
    }
    return [...counts.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'he')).slice(0, 5);
  }
  function shareNameOk(name){
    const n = cleanName(name);
    if (!n || /וגם|[()[\]{}]|\d/.test(n) || n === 'לונה בבית' || /^ai$/i.test(n)) return false;
    return n.split(' ').every(isNameWord);
  }
  function isInterview(title){
    return /ראיון|interview|שיחת היכרות/i.test(String(title || ''));
  }
  function workoutType(title){
    const text = String(title || '');
    for (const [name, re] of WORKOUTS) if (re.test(text)) return name;
    return '';
  }
  function pad(n){ return String(n).padStart(2, '0'); }
  function keyOf(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function weekStart(dateKey){
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() - dt.getDay());
    return keyOf(dt);
  }
  function daysBetween(a, b){
    const [ay, am, ad] = a.split('-').map(Number);
    const [by, bm, bd] = b.split('-').map(Number);
    return Math.round((new Date(by, bm - 1, bd) - new Date(ay, am - 1, ad)) / 86400000);
  }
  function weekStreak(dateKeys){
    const weeks = [...new Set(dateKeys.filter(Boolean).map(weekStart))].sort();
    let best = 0, cur = 0, prev = '';
    for (const w of weeks){
      cur = prev && daysBetween(prev, w) === 7 ? cur + 1 : 1;
      if (cur > best) best = cur;
      prev = w;
    }
    return best;
  }
  function topWorkout(titles){
    const counts = new Map();
    for (const title of titles){
      const kind = workoutType(title);
      if (!kind) continue;
      counts.set(kind, (counts.get(kind) || 0) + 1);
    }
    let best = '', n = 0;
    for (const [name, c] of counts) if (c > n){ best = name; n = c; }
    return best ? { name: best, n: n } : null;
  }
  function durationHours(ev){
    if (!ev || ev.allDay) return null;
    const a = Date.parse(ev.start);
    const b = Date.parse(ev.end);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    const h = (b - a) / 3600000;
    if (!(h > 0) || h > 12) return null;
    return h;
  }
  function activityStats(events){
    const list = (events || []).filter(ev => ev && workoutType(ev.title || ''));
    const gym = list.filter(ev => workoutType(ev.title || '') === 'חדר כושר');
    const chosen = gym.length ? gym : list;
    if (!chosen.length) return null;
    const parts = chosen.map(durationHours);
    let hours = null;
    if (parts.every(h => h != null)){
      const rounded = Math.round(parts.reduce((sum, h) => sum + h, 0));
      hours = rounded > 0 ? rounded : null;
    }
    const top = topWorkout(chosen.map(ev => ev.title || ''));
    return {
      kind: gym.length ? 'gym' : 'sport',
      sessions: chosen.length,
      hours: hours,
      name: gym.length ? 'חדר כושר' : (top ? top.name : 'אימון')
    };
  }
  function gymShare(events){
    const list = (events || []).filter(ev => {
      if (!ev || isInterview(ev.title)) return false;
      const kind = workoutType(ev.title || '');
      return kind === 'איגרוף' || kind === 'חדר כושר';
    });
    const parts = list.map(durationHours);
    const known = list.length > 0 && parts.every(h => h != null);
    let hours = null;
    if (known){
      const rounded = Math.round(parts.reduce((sum, h) => sum + h, 0));
      hours = rounded > 0 ? rounded : null;
    }
    const top = topWorkout(list.map(ev => ev.title || ''));
    return {
      sessions: list.length,
      hours: hours,
      type: top ? top.name : '',
      oneHour: known && parts.every(h => Math.abs(h - 1) < 0.051)
    };
  }
  function peakDay(events, dayOf, hoursOf){
    const day = dayOf || (ev => String((ev && (ev.day || ev.start)) || '').slice(0, 10));
    const hours = hoursOf || (() => 0);
    const map = new Map();
    for (const ev of events || []){
      const k = day(ev);
      if (!k || !/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
      const rec = map.get(k) || { n: 0, hours: 0 };
      rec.n += 1;
      const h = Number(hours(ev));
      if (Number.isFinite(h) && h > 0) rec.hours += h;
      map.set(k, rec);
    }
    let best = null;
    let bestKey = '';
    for (const [k, rec] of map){
      const better = !best || rec.n > best.n || (rec.n === best.n && rec.hours > best.hours + 1e-9) || (rec.n === best.n && Math.abs(rec.hours - best.hours) <= 1e-9 && k < bestKey);
      if (better){ best = rec; bestKey = k; }
    }
    if (!best) return null;
    const parts = bestKey.split('-');
    return { label: String(Number(parts[2])) + '.' + String(Number(parts[1])), n: best.n, key: bestKey, hours: best.hours };
  }
  function shareFacts(src){
    src = src || {};
    const y = src.yearbook || {};
    const events = Array.isArray(src.events) ? src.events : [];
    const where = src.where || { countries: [], cities: [], far: null };
    const people = topPeople(
      events.filter(ev => ev && !isInterview(ev.title)).map(ev => ev.title || ''),
      y.hiddenNames || []
    ).filter(p => shareNameOk(p.name));
    const books = (Array.isArray(y.books) ? y.books : []).filter(b => b && b.title);
    const fav = books.find(b => b.favorite);
    const top = src.top && src.top.name ? { id: src.top.id || '', name: String(src.top.name), pct: Number(src.topPct) || 0 } : null;
    const person = people[0] ? { name: people[0].name, n: people[0].n } : null;
    return {
      eye: src.eye || '',
      label: src.label || '',
      countries: where.countries || [],
      cityCount: (where.cities || []).length,
      cityNames: (where.cities || []).map(c => c && (c.city || c.name) || '').filter(Boolean),
      far: where.far || null,
      activity: activityStats(events),
      gym: gymShare(events),
      books: books.length ? { n: books.length, title: fav && fav.title ? String(fav.title) : '' } : null,
      person: person,
      category: top,
      notes: Number(src.total) || 0,
      workHours: Number(src.workHours) || 0,
      streak: Number(src.streak) || 0,
      sport: Number(src.sport) || 0,
      climb: Number(src.climb) || 0,
      run: Number(src.run) || 0,
      sportWeeks: Number(src.sportWeeks) || 0,
      busiest: src.busiest || '',
      busiestN: Number(src.busiestN) || 0,
      busyMonth: src.busyMonth && src.busyMonth.name ? { name: String(src.busyMonth.name), n: Number(src.busyMonth.n) || 0 } : null,
      peak: src.peak && src.peak.label ? { label: String(src.peak.label), n: Number(src.peak.n) || 0 } : null,
      days: Number(src.days) || 0,
      avg: Number(src.avg) || 0,
      word: String(y.word || '').trim(),
      goal: String(y.goal || '').trim()
    };
  }
  function monthStats(eventKeys, months){
    const counts = new Map(months.map(m => [m, 0]));
    for (const k of eventKeys){
      const m = String(k || '').slice(0, 7);
      if (counts.has(m)) counts.set(m, counts.get(m) + 1);
    }
    const rows = [...counts.entries()];
    if (rows.length < 2) return { busy: null, quiet: null };
    let busy = rows[0], quiet = rows[0];
    for (const row of rows){
      if (row[1] > busy[1]) busy = row;
      if (row[1] < quiet[1]) quiet = row;
    }
    return {
      busy: { key: busy[0], n: busy[1] },
      quiet: { key: quiet[0], n: quiet[1] }
    };
  }
  return {
    peopleInTitle, topPeople, isInterview, workoutType, weekStart, weekStreak, topWorkout, monthStats, cleanName,
    durationHours, activityStats, gymShare, peakDay, shareFacts, shareNameOk, isNameWord
  };
});
