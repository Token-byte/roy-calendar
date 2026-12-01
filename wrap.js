'use strict';
/* Wrapped: week / month / year, plus places, people, and the manual yearbook. */
let wrapSpan = 'year';
let wrapPulled = false;
let storyModel = null;

function readYearbook(){ return Yearbook.normalize(LS.get('yearbook', Yearbook.empty())); }
function writeYearbook(data){
  const y = Yearbook.normalize(data);
  y.updatedAt = Date.now();
  LS.set('yearbook', y);
  if (typeof scheduleYearbookPush === 'function') scheduleYearbookPush();
  return y;
}
function evStartKey(ev){
  if (!ev || ev.deleted || ev.royKind === 'yearbook' || !visibleCal(ev.calId)) return null;
  if (ev.allDay) return /^\d{4}-\d\d-\d\d$/.test(ev.start) ? ev.start : null;
  const d = new Date(ev.start);
  return isNaN(d.getTime()) ? null : keyOf(d);
}
function hoursOf(ev){
  if (ev.allDay) return 0;
  const h = (evEndMs(ev) - evStartMs(ev)) / 3600000;
  if (!isFinite(h) || h <= 0) return 1;
  return Math.min(12, h);
}
function rangeFor(span){
  const today = todayKey();
  if (span === 'week'){
    const d = parseKey(today);
    const start = addDays(today, -d.getDay());
    return { from: start, to: addDays(start, 7), label: 'השבוע שלך על הלוח', eye: 'WRAPPED' };
  }
  if (span === 'month'){
    const from = firstOfMonth(today);
    return { from, to: addMonths(from, 1), label: 'החודש שלך על הלוח', eye: 'WRAPPED' };
  }
  const y = typeof displayedYear === 'function' ? displayedYear() : parseKey(today).getFullYear();
  return { from: y + '-01-01', to: (y + 1) + '-01-01', label: 'השנה שלך על הלוח', eye: 'WRAPPED ' + y };
}
function monthsFor(range){
  const out = [];
  let k = range.from.slice(0, 8) + '01';
  const today = todayKey();
  while (k < range.to && k <= today){
    out.push(k.slice(0, 7));
    k = addMonths(k, 1);
  }
  return out;
}
function hebCount(n, one, many){
  if (Number(n) === 1) return one;
  return n + ' ' + many;
}
function monthName(key){
  const n = Number(String(key).slice(5, 7));
  return HE_MONTHS[n - 1] || key;
}
function collectWrap(span){
  const range = rangeFor(span);
  const events = Object.values(S.events).filter(ev => {
    if (!ev || ev.royKind === 'yearbook' || onHolidayCalendar(ev)) return false;
    const k = evStartKey(ev);
    return k && k >= range.from && k < range.to;
  });
  const byCat = new Map();
  const days = new Set();
  const weekday = [0,0,0,0,0,0,0];
  let sport = 0, climb = 0, run = 0, workHours = 0;
  const sportDates = [], sportTitles = [], interviews = [];
  for (const ev of events){
    const cat = catOfEvent(ev);
    const id = cat ? cat.id : 'other';
    const name = cat ? cat.name : 'אחר';
    const rec = byCat.get(id) || { id, name, n: 0, hours: 0 };
    rec.n++;
    rec.hours += hoursOf(ev);
    byCat.set(id, rec);
    const k = evStartKey(ev);
    days.add(k);
    weekday[parseKey(k).getDay()]++;
    if (id === 'sport'){
      sport++;
      sportDates.push(k);
      sportTitles.push(ev.title || '');
      if (/טיפוס|climb/i.test(ev.title || '')) climb++;
      if (/ריצ|run/i.test(ev.title || '')) run++;
    }
    if (id === 'work') workHours += hoursOf(ev);
    if (WrapExtra.isInterview(ev.title)) interviews.push(ev.title);
  }
  let streak = 0, cur = 0;
  for (let k = range.from; k < range.to; k = addDays(k, 1)){
    if (days.has(k)){ cur++; if (cur > streak) streak = cur; }
    else cur = 0;
  }
  let busiest = 0;
  weekday.forEach((n, i) => { if (n > weekday[busiest]) busiest = i; });
  const cats = [...byCat.values()].sort((a, b) => b.n - a.n);
  const total = events.length;
  const top = cats[0];
  const yb = readYearbook();
  const found = [];
  for (const ev of events){
    if (ev.location) found.push(...Places.findPlaces(ev.location));
    const cat = catOfEvent(ev);
    if (cat && cat.id === 'travel') found.push(...Places.findPlaces(ev.title));
  }
  for (const p of yb.places){
    found.push({
      key: p.city || p.name || p.country,
      city: p.city || p.name || '',
      country: p.country || '',
      code: p.code || '',
      lat: p.lat == null ? null : Number(p.lat),
      lon: p.lon == null ? null : Number(p.lon),
      flag: p.flag || Places.flag(p.code)
    });
  }
  const where = Places.summarize(Places.dedupePlaces(found));
  const people = WrapExtra.topPeople(
    events.filter(ev => !WrapExtra.isInterview(ev.title)).map(ev => ev.title || ''),
    yb.hiddenNames
  );
  const months = WrapExtra.monthStats(events.map(evStartKey), monthsFor(range));
  return {
    range, total, sport, climb, run, workHours: Math.round(workHours),
    streak, busiest: total ? HE_DAYS[busiest] : '',
    busiestN: total ? weekday[busiest] : 0,
    avg: total && days.size ? Math.max(1, Math.round(total / days.size)) : 0,
    cats, top, topPct: total && top ? Math.round(top.n / total * 100) : 0,
    where, people, interviews, months,
    sportWeeks: WrapExtra.weekStreak(sportDates),
    workout: WrapExtra.topWorkout(sportTitles),
    yearbook: yb,
    events
  };
}
function renderWrap(){
  const host = $('wrapView');
  if (!host) return;
  const s = collectWrap(wrapSpan);
  const tog = ['week','month','year'].map(id => {
    const label = { week:'שבוע', month:'חודש', year:'שנה' }[id];
    return `<button type="button" data-span="${id}" class="${wrapSpan === id ? 'on' : ''}">${label}</button>`;
  }).join('');
  let body;
  const ybEmpty = !s.yearbook.books.length && !s.yearbook.movies.length && !s.yearbook.shows.length && !s.where.cities.length;
  if (!s.total && ybEmpty){
    body = `<div class="w-empty">אין פתקים ב${wrapSpan === 'week' ? 'שבוע' : wrapSpan === 'month' ? 'חודש' : 'שנה'} הזו. אירוע חדש נכנס לסיכום מיד.</div>`;
  } else {
    const subs = [s.climb ? s.climb + ' טיפוס' : '', s.run ? s.run + ' ריצה' : ''].filter(Boolean).join(' · ');
    const bar = s.cats.slice(0, 3).map(c => {
      const color = 'var(--n-' + (c.id || 'other') + ')';
      return `<i style="width:${Math.max(4, Math.round(c.n / s.total * 100))}%;background:${color}"></i>`;
    }).join('');
    const topLabel = s.top ? esc(s.top.name) + ' ' + s.topPct + '%' : '';
    const line = s.sport
      ? `היו ${s.sport} אימונים. <mark>${topLabel}</mark>`
      : `הודבקו ${s.total} פתקים. <mark>${topLabel}</mark>`;
    body = `
      <div class="w-hero"><div class="w-big">${s.total}</div><div class="w-lbl">פתקים הודבקו על הלוח</div></div>
      <div class="w-grid">
        <div class="w-note"><i class="tape"></i><div class="w-num">${s.workHours}</div><div class="w-t">שעות של עבודה ופגישות</div></div>
        <div class="w-note"><i class="tape"></i><div class="w-num">${s.sport}</div><div class="w-t">אימונים</div><div class="w-s">${subs || 'ספורט'}</div></div>
        <div class="w-note"><i class="tape"></i><div class="w-num">${s.streak}</div><div class="w-t">ימים ברצף עם פתק</div><div class="w-s">הרצף הכי ארוך</div></div>
        <div class="w-note"><i class="tape"></i><div class="w-num he">${s.busiest}</div><div class="w-t">היום הכי עמוס</div><div class="w-s">${s.busiestN} פתקים</div></div>
      </div>
      ${placesBlock(s)}
      ${monthsBlock(s)}
      ${peopleBlock(s)}
      ${interviewBlock(s)}
      ${sportBlock(s)}
      ${manualBlock(s)}
      <div class="w-cat"><div class="row1"><span>קטגוריה מובילה</span><b>${s.top ? esc(s.top.name) : ''} ${s.topPct}%</b></div><div class="w-bar">${bar}</div></div>
      <div class="w-quote">${line}</div>`;
  }
  host.innerHTML = `
    <div class="w-top"><button type="button" class="w-back" id="wBack">הלוח</button><div class="w-tog">${tog}</div></div>
    <div class="w-eye">${esc(s.range.eye)}</div>
    <h1 class="w-h">${esc(s.range.label)}</h1>
    ${body}
    <div class="w-foot"><button type="button" class="w-text" id="wYear">השנה שלי</button><button type="button" class="w-share" id="wShare">שתף</button></div>`;
  host.querySelectorAll('[data-span]').forEach(b => b.onclick = () => { wrapSpan = b.dataset.span; renderWrap(); });
  host.querySelectorAll('[data-hide]').forEach(b => b.onclick = () => hidePerson(b.dataset.hide));
  $('wBack').onclick = () => setView('year');
  $('wYear').onclick = openYearbook;
  $('wShare').onclick = () => shareWrap(s);
  maybeAskWord();
  maybeGeocode(s.events);
  if (!wrapPulled && S.connected && tokenValid()){
    wrapPulled = true;
    syncYearbook().then(() => { if (S.view === 'wrap') renderWrap(); });
  }
}
function flagSpan(flag){
  return flag ? `<span class="w-flag">${flag}</span>` : '';
}
function placesBlock(s){
  const w = s.where;
  const flags = w.countries.map(c => flagSpan(c.flag)).join('');
  const cities = w.cities.slice(0, 8).map(c => esc(c.city)).join(' · ');
  const far = w.far ? `${flagSpan(w.far.flag)} ${esc(w.far.place)} · ${w.far.km.toLocaleString('he')} ק״מ` : 'עוד אין נקודה רחוקה';
  return `<div class="w-block w-where">
    <div class="w-k">איפה היית</div>
    <div class="w-sub">${hebCount(w.countries.length, 'מדינה אחת', 'מדינות')} · ${hebCount(w.cities.length, 'עיר אחת', 'ערים')}</div>
    <div class="w-flags">${flags || 'אפשר להוסיף מקום ידנית'}</div>
    <div class="w-sub">${cities}</div>
    <div class="w-sub">הכי רחוק מהוד השרון: ${far}</div>
  </div>`;
}
function monthsBlock(s){
  if (!s.months.busy) return '';
  return `<div class="w-block"><div class="w-k">חודשים</div>
    <div class="w-sub">עמוס: ${esc(monthName(s.months.busy.key))} · ${s.months.busy.n}</div>
    <div class="w-sub">שקט: ${esc(monthName(s.months.quiet.key))} · ${s.months.quiet.n}</div>
  </div>`;
}
function peopleBlock(s){
  if (!s.people.length) return `<div class="w-block"><div class="w-k">אנשים</div><div class="w-sub">אין שמות בפתקים. לחיצה על שם מסתירה אותו.</div></div>`;
  const chips = s.people.map(p => `<button type="button" class="w-person" data-hide="${esc(p.name)}">${esc(p.name)} ${p.n}</button>`).join('');
  return `<div class="w-block"><div class="w-k">מי שמופיע הכי הרבה</div><div class="w-people">${chips}</div></div>`;
}
function interviewBlock(s){
  const list = s.interviews.slice(0, 6).map(t => `<div>${esc(t)}</div>`).join('');
  return `<div class="w-block"><div class="w-k">${hebCount(s.interviews.length, 'ראיון אחד', 'ראיונות')}</div>${list}</div>`;
}
function sportBlock(s){
  const top = s.workout ? `${esc(s.workout.name)} · ${s.workout.n}` : 'אין סוג בולט';
  return `<div class="w-block"><div class="w-k">ספורט</div>
    <div class="w-sub">${hebCount(s.sportWeeks, 'שבוע אחד ברצף עם אימון', 'שבועות ברצף עם אימון')}</div>
    <div class="w-sub">הכי הרבה: ${top}</div>
  </div>`;
}
function manualBlock(s){
  const y = s.yearbook;
  const favBook = y.books.find(b => b.favorite);
  const favMovie = y.movies.find(m => m.favorite);
  const best = y.shows.find(sh => sh.best);
  const bits = [];
  if (y.books.length) bits.push(`${y.books.length} ספרים${favBook ? ' · ' + esc(favBook.title) : ''}`);
  if (y.movies.length) bits.push(`${y.movies.length} סרטים וסדרות${favMovie ? ' · ' + esc(favMovie.title) : ''}`);
  if (y.shows.length) bits.push(`${y.shows.length} הופעות${best ? ' · ' + esc(best.name) : ''}`);
  if (y.word) bits.push('המילה: ' + esc(y.word));
  if (y.goal) bits.push('היעד: ' + esc(y.goal));
  if (!bits.length) return `<div class="w-block"><div class="w-k">השנה שלי</div><div class="w-sub">ספרים, סרטים והופעות נשמרים בגוגל.</div></div>`;
  return `<div class="w-block"><div class="w-k">השנה שלי</div>${bits.map(t => `<div class="w-sub">${t}</div>`).join('')}</div>`;
}
function hidePerson(name){
  const y = readYearbook();
  if (!y.hiddenNames.some(n => n.toLowerCase() === name.toLowerCase())) y.hiddenNames.push(name);
  writeYearbook(y);
  toast('השם הוסתר');
  renderWrap();
}
function maybeAskWord(){
  if (wrapSpan !== 'year') return;
  const y = readYearbook();
  if (y.word && y.goal) return;
  if (LS.get('wordAsked', '') === todayKey()) return;
  LS.set('wordAsked', todayKey());
  openWordSheet(null);
}
function openWordSheet(after){
  const y = readYearbook();
  $('wordYear').value = y.word || '';
  $('wordGoal').value = y.goal || '';
  $('wordBackdrop').classList.remove('hidden');
  $('wordBackdrop').dataset.after = after ? 'share' : '';
  setTimeout(() => $('wordYear').focus(), 200);
}
function closeWordSheet(){ $('wordBackdrop').classList.add('hidden'); }
function shareWrap(s){
  const y = readYearbook();
  if (wrapSpan === 'year' && (!y.word || !y.goal)){ openWordSheet(true); storyModel = s; return; }
  showStory(s);
}
let storyCanvases = [];
let storyPage = 0;
let storyPointer = null;
function storyFacts(s){
  const y = s.yearbook || readYearbook();
  const events = s.events || [];
  const dayKeys = events.map(evStartKey).filter(Boolean);
  return WrapExtra.shareFacts({
    eye: s.range && s.range.eye,
    label: s.range && s.range.label,
    where: s.where,
    events: events,
    yearbook: y,
    top: s.top,
    topPct: s.topPct,
    total: s.total,
    workHours: s.workHours,
    streak: s.streak,
    sport: s.sport,
    climb: s.climb,
    run: s.run,
    sportWeeks: s.sportWeeks,
    busiest: s.busiest,
    busiestN: s.busiestN,
    busyMonth: s.months && s.months.busy ? { name: monthName(s.months.busy.key), n: s.months.busy.n } : null,
    peak: WrapExtra.peakDay(events, evStartKey, hoursOf),
    days: new Set(dayKeys).size,
    avg: s.avg
  });
}
async function showStory(s){
  storyModel = s;
  storyPage = 0;
  $('storyBack').classList.remove('hidden');
  try { await renderStoryCanvases(s); }
  catch (e) { toast('לא הצלחתי לצייר את הכרטיס'); }
}
function closeStory(){ $('storyBack').classList.add('hidden'); }
async function ensureStoryFonts(){
  if (!(document.fonts && document.fonts.load)) return;
  const loads = (typeof StoryCard !== 'undefined' ? StoryCard.requiredFontLoads() : [
    '400 40px "Anton"', '400 128px "Anton"', '400 76px "Varela Round"', '700 96px Rubik'
  ]).map(spec => document.fonts.load(spec).catch(() => []));
  await Promise.all(loads);
  await document.fonts.ready;
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}
function showStoryPage(index){
  if (!storyCanvases.length) return;
  storyPage = Math.max(0, Math.min(storyCanvases.length - 1, index));
  const card = $('storyCard');
  const canvas = storyCanvases[storyPage];
  if (canvas.parentNode !== card){
    card.innerHTML = '';
    card.appendChild(canvas);
  }
  const hint = $('storyHint');
  if (hint) hint.textContent = storyPage === 0 ? 'החליקו לעמוד הבא' : 'החליקו לעמוד הקודם';
}
async function renderStoryCanvases(s){
  await ensureStoryFonts();
  const story = StoryCard.buildStory(storyFacts(s));
  storyCanvases = story.pages.map((page, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = StoryCard.WIDTH;
    canvas.height = StoryCard.HEIGHT;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', StoryCard.caption({ pages: [page] }));
    StoryCard.paint(canvas.getContext('2d'), page);
    canvas.dataset.page = String(i + 1);
    return canvas;
  });
  showStoryPage(storyPage);
  return storyCanvases;
}
function downloadStoryBlob(blob, name){
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
async function shareStoryImage(){
  const y = readYearbook();
  const s = storyModel || collectWrap('year');
  const text = (y.word ? y.word + '. ' : '') + (y.goal || s.range.label);
  try {
    const canvases = await renderStoryCanvases(s);
    const blobs = [];
    for (const canvas of canvases){
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      if (blob) blobs.push(blob);
    }
    if (blobs.length < 2){ toast('הכרטיס מוכן לצילום מסך'); return; }
    const files = blobs.map((blob, i) => new File([blob], 'wrapped-' + (i + 1) + '.png', { type: 'image/png' }));
    if (navigator.canShare && navigator.canShare({ files: files })) await navigator.share({ files: files, title: 'הסיכום', text: text });
    else {
      files.forEach((file, i) => downloadStoryBlob(blobs[i], file.name));
      toast('שתי התמונות ירדו למכשיר');
    }
  } catch(e){ if (e && e.name !== 'AbortError') toast('הכרטיס מוכן לצילום מסך'); }
}
function stepStory(delta){
  showStoryPage(storyPage + delta);
}
function onStoryPointerDown(e){
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  storyPointer = { x: e.clientX, y: e.clientY, id: e.pointerId };
}
function onStoryPointerUp(e){
  if (!storyPointer || (e.pointerId != null && e.pointerId !== storyPointer.id)) return;
  const dx = e.clientX - storyPointer.x;
  const dy = e.clientY - storyPointer.y;
  storyPointer = null;
  if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) stepStory(dx < 0 ? 1 : -1);
  else if (Math.abs(dx) < 14 && Math.abs(dy) < 14){
    const rect = $('storyCard').getBoundingClientRect();
    stepStory(e.clientX > rect.left + rect.width / 2 ? 1 : -1);
  }
}
function geoCache(){ return LS.get('geoCache', {}); }
async function maybeGeocode(events){
  const cache = geoCache();
  const pending = [];
  for (const ev of events || []){
    if (ev.location && !Places.findPlaces(ev.location).length) pending.push(ev.location);
  }
  for (const p of readYearbook().places) if (p && p.manual && p.lat == null && (p.name || p.city)) pending.push(p.name || p.city);
  const name = pending.map(t => Places.clean(t)).find(t => t && !cache[t]);
  if (!name) return;
  cache[name] = { miss: true };
  LS.set('geoCache', cache);
  try {
    const hit = await Places.nominatim(name);
    cache[name] = hit || { miss: true };
    LS.set('geoCache', cache);
    if (hit && hit.lat != null){
      const y = readYearbook();
      y.places.push(Object.assign({ manual: false, name: name }, hit));
      writeYearbook(y);
      if (S.view === 'wrap') renderWrap();
    }
  } catch(e){}
}
function openYearbook(){
  const y = readYearbook();
  const suggest = Yearbook.SUGGESTED_BOOKS.filter(b => !y.books.some(x => x.title === b.title));
  const placeRows = y.places.map((p, i) => `<div class="yb-row"><span>${p.flag || ''} ${esc(p.city || p.name || '')}${p.country ? ' · ' + esc(p.country) : ''}</span><button type="button" data-del-place="${i}">הסרה</button></div>`).join('');
  const bookRows = y.books.map((b, i) => `<div class="yb-row"><span>${esc(b.title)}${b.author ? ' · ' + esc(b.author) : ''}${b.audio ? ' · אודיו' : ''}</span><button type="button" data-fav-book="${i}">${b.favorite ? '★' : '☆'}</button><button type="button" data-del-book="${i}">הסרה</button></div>`).join('');
  const movieRows = y.movies.map((m, i) => `<div class="yb-row"><span>${esc(m.title)}</span><button type="button" data-fav-movie="${i}">${m.favorite ? '★' : '☆'}</button><button type="button" data-del-movie="${i}">הסרה</button></div>`).join('');
  const showRows = y.shows.map((sh, i) => `<div class="yb-row"><span>${esc(sh.name)}</span><button type="button" data-best-show="${i}">${sh.best ? 'הכי טוב' : 'סמן'}</button><button type="button" data-del-show="${i}">הסרה</button></div>`).join('');
  const hidden = y.hiddenNames.map((n, i) => `<button type="button" data-restore="${i}">${esc(n)}</button>`).join(' ');
  $('yearSheet').innerHTML = `
    <div class="sheet-head"><button type="button" class="link" id="yearClose">סגירה</button><strong>השנה שלי</strong><span></span></div>
    <p class="small">נשמר בטלפון ובגוגל, באירוע מוסתר. לא למחוק את „יומן שנה”.</p>
    <div class="w-k">מקומות</div>
    <div class="yb-add"><input id="yearPlace" class="input" placeholder="מיאמי, בנגקוק, אסיה"><button type="button" id="yearPlaceAdd">הוספה</button></div>
    <div id="yearPlaces">${placeRows}</div>
    <div class="w-k">ספרים</div>
    <div class="yb-suggest">${suggest.map((b, i) => `<button type="button" data-suggest="${i}">${esc(b.title)}</button>`).join('')}</div>
    <div id="yearBooks">${bookRows}</div>
    <div class="yb-add"><input id="yearBook" class="input" placeholder="שם הספר"><label class="chk"><input type="checkbox" id="yearAudio">אודיו</label><button type="button" id="yearBookAdd">הוספה</button></div>
    <div class="w-k">סרטים וסדרות</div>
    <div id="yearMovies">${movieRows}</div>
    <div class="yb-add"><input id="yearMovie" class="input" placeholder="שם"><button type="button" id="yearMovieAdd">הוספה</button></div>
    <div class="w-k">הופעות</div>
    <div id="yearShows">${showRows}</div>
    <div class="yb-add"><input id="yearShow" class="input" placeholder="שם ההופעה"><button type="button" id="yearShowAdd">הוספה</button></div>
    ${hidden ? `<div class="w-k">שמות מוסתרים</div><div class="yb-suggest">${hidden}</div>` : ''}`;
  $('yearBackdrop').classList.remove('hidden');
  $('yearClose').onclick = () => $('yearBackdrop').classList.add('hidden');
  $('yearPlaceAdd').onclick = addManualPlace;
  $('yearBookAdd').onclick = () => addBook($('yearBook').value, $('yearAudio').checked, '');
  $('yearMovieAdd').onclick = () => addMovie($('yearMovie').value);
  $('yearShowAdd').onclick = () => addShow($('yearShow').value);
  $('yearSheet').querySelectorAll('[data-suggest]').forEach(b => b.onclick = () => {
    const book = suggest[Number(b.dataset.suggest)];
    addBook(book.title, book.audio, book.author);
  });
  $('yearSheet').querySelectorAll('[data-del-place]').forEach(b => b.onclick = () => { const y = readYearbook(); y.places.splice(Number(b.dataset.delPlace), 1); writeYearbook(y); openYearbook(); });
  $('yearSheet').querySelectorAll('[data-del-book]').forEach(b => b.onclick = () => { const y = readYearbook(); y.books.splice(Number(b.dataset.delBook), 1); writeYearbook(y); openYearbook(); });
  $('yearSheet').querySelectorAll('[data-del-movie]').forEach(b => b.onclick = () => { const y = readYearbook(); y.movies.splice(Number(b.dataset.delMovie), 1); writeYearbook(y); openYearbook(); });
  $('yearSheet').querySelectorAll('[data-del-show]').forEach(b => b.onclick = () => { const y = readYearbook(); y.shows.splice(Number(b.dataset.delShow), 1); writeYearbook(y); openYearbook(); });
  $('yearSheet').querySelectorAll('[data-fav-book]').forEach(b => b.onclick = () => { const y = readYearbook(); const i = Number(b.dataset.favBook); y.books[i].favorite = !y.books[i].favorite; writeYearbook(y); openYearbook(); });
  $('yearSheet').querySelectorAll('[data-fav-movie]').forEach(b => b.onclick = () => { const y = readYearbook(); const i = Number(b.dataset.favMovie); y.movies[i].favorite = !y.movies[i].favorite; writeYearbook(y); openYearbook(); });
  $('yearSheet').querySelectorAll('[data-best-show]').forEach(b => b.onclick = () => {
    const y = readYearbook();
    const i = Number(b.dataset.bestShow);
    y.shows.forEach((sh, n) => { sh.best = n === i ? !sh.best : false; });
    writeYearbook(y);
    openYearbook();
  });
  $('yearSheet').querySelectorAll('[data-restore]').forEach(b => b.onclick = () => { const y = readYearbook(); y.hiddenNames.splice(Number(b.dataset.restore), 1); writeYearbook(y); openYearbook(); });
}
function addManualPlace(){
  const text = $('yearPlace').value.trim();
  if (!text) return;
  const hit = Places.lookupPlace(text);
  const y = readYearbook();
  if (hit) y.places.push(Object.assign({ manual: true, name: text }, hit));
  else y.places.push({ manual: true, name: text, city: text, country: '', code: '', lat: null, lon: null, flag: '' });
  writeYearbook(y);
  if (!hit) toast('נשמר. אם יש שם מוכר הוא יתווסף למפה');
  openYearbook();
}
function addBook(title, audio, author){
  title = String(title || '').trim();
  if (!title) return;
  const y = readYearbook();
  if (!y.books.some(b => b.title === title)) y.books.push({ title, author: author || '', audio: !!audio, favorite: false });
  writeYearbook(y);
  openYearbook();
}
function addMovie(title){
  title = String(title || '').trim();
  if (!title) return;
  const y = readYearbook();
  if (!y.movies.some(m => m.title === title)) y.movies.push({ title, favorite: false });
  writeYearbook(y);
  openYearbook();
}
function addShow(name){
  name = String(name || '').trim();
  if (!name) return;
  const y = readYearbook();
  if (!y.shows.some(s => s.name === name)) y.shows.push({ name, best: false });
  writeYearbook(y);
  openYearbook();
}
function initWrap(){
  const b = $('yWrapBtn');
  if (b) b.onclick = () => setView('wrap');
  const wordForm = $('wordSheet');
  if (wordForm) wordForm.onsubmit = (e) => {
    e.preventDefault();
    const y = readYearbook();
    y.word = $('wordYear').value.trim();
    y.goal = $('wordGoal').value.trim();
    writeYearbook(y);
    const again = $('wordBackdrop').dataset.after === 'share';
    closeWordSheet();
    if (again && storyModel) showStory(storyModel);
    else if (S.view === 'wrap') renderWrap();
  };
  if ($('wordSkip')) $('wordSkip').onclick = () => {
    const again = $('wordBackdrop').dataset.after === 'share';
    closeWordSheet();
    if (again && storyModel) showStory(storyModel);
  };
  if ($('wordBackdrop')) $('wordBackdrop').addEventListener('click', e => { if (e.target.id === 'wordBackdrop') closeWordSheet(); });
  if ($('yearBackdrop')) $('yearBackdrop').addEventListener('click', e => { if (e.target.id === 'yearBackdrop') $('yearBackdrop').classList.add('hidden'); });
  if ($('storyClose')) $('storyClose').onclick = closeStory;
  if ($('storyShare')) $('storyShare').onclick = shareStoryImage;
  if ($('storyBack')) $('storyBack').addEventListener('click', e => { if (e.target.id === 'storyBack') closeStory(); });
  const card = $('storyCard');
  if (card){
    card.addEventListener('pointerdown', onStoryPointerDown);
    card.addEventListener('pointerup', onStoryPointerUp);
    card.addEventListener('pointercancel', () => { storyPointer = null; });
  }
}
