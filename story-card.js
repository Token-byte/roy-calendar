'use strict';
/* One 9:16 Wrapped poster. The preview and the PNG are this same canvas. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StoryCard = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const FONT_FILES = [
    'fonts/anton-400.woff2',
    'fonts/varela-round-hebrew-400.woff2',
    'fonts/varela-round-latin-400.woff2'
  ];
  const WIDTH = 1080;
  const HEIGHT = 1920;
  const INK = '#14234F';
  const ANTON = 'Anton, Impact, sans-serif';
  const VARELA = '"Varela Round", "Arial Hebrew", Arial, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

  function requiredFontLoads(){
    return [
      '400 42px "Anton"',
      '400 268px "Anton"',
      '400 160px "Anton"',
      '400 32px "Varela Round"',
      '400 40px "Varela Round"',
      '400 72px "Varela Round"'
    ];
  }

  function formatKm(n){
    return Math.round(Number(n) || 0).toLocaleString('en-US');
  }
  function placesOf(far, cityNames){
    if (far && far.place && Number(far.km) > 0){
      return { flag: far.flag || '', place: String(far.place), km: formatKm(far.km) };
    }
    const names = (cityNames || []).filter(Boolean).slice(0, 4);
    if (!names.length) return null;
    return { cities: names.join(' · ') };
  }
  function flagMetrics(n){
    if (!n) return { rows: 0, per: 0, size: 0, blockH: 0 };
    const rows = n > 18 ? 4 : n > 12 ? 3 : n > 6 ? 2 : 1;
    const per = Math.ceil(n / rows);
    const size = per >= 7 ? 70 : per >= 6 ? 92 : 108;
    return { rows: rows, per: per, size: size, blockH: rows * (size + 16) };
  }
  function sessionPhrase(n){
    if (n === 1) return 'אימון אחד';
    return n + ' אימונים';
  }
  function hourWord(n){
    return n === 1 ? 'שעה' : 'שעות';
  }

  function activityTile(act){
    const gym = act.kind === 'gym';
    const hours = act.hours;
    return {
      kind: gym ? 'gym' : 'sport',
      kicker: gym ? 'חדר כושר' : (act.name || 'ספורט'),
      value: hours ? String(hours) : String(act.sessions),
      valueFont: 'anton',
      sub: hours ? hourWord(hours) + ' · ' + sessionPhrase(act.sessions) : (act.sessions === 1 ? 'אימון' : 'אימונים')
    };
  }
  function tileList(input, heroKind){
    const out = [];
    const act = input.activity;
    if (act && act.sessions > 0 && heroKind !== 'activity') out.push(activityTile(act));
    if (input.category && input.category.name && heroKind !== 'category'){
      out.push({
        kind: 'category',
        catId: input.category.id || '',
        kicker: 'מה עשיתי',
        value: String(input.category.name),
        valueFont: 'varela',
        sub: input.category.pct ? input.category.pct + '%' : ''
      });
    }
    if (input.person && input.person.name){
      const n = Number(input.person.n) || 0;
      out.push({
        kind: 'person',
        kicker: 'הכי הרבה זמן עם',
        value: String(input.person.name),
        valueFont: 'varela',
        sub: n === 1 ? 'פעם אחת' : (n ? n + ' פעמים' : '')
      });
    }
    if (input.books && input.books.n > 0){
      out.push({
        kind: 'books',
        kicker: 'ספרים',
        value: String(input.books.n),
        valueFont: 'anton',
        sub: input.books.title || (input.books.n === 1 ? 'ספר' : 'ספרים')
      });
    }
    if (Number(input.workHours) >= 1 && heroKind !== 'work'){
      const h = Math.round(Number(input.workHours));
      out.push({
        kind: 'work',
        kicker: 'עבודה',
        value: String(h),
        valueFont: 'anton',
        sub: hourWord(h)
      });
    }
    if (Number(input.streak) >= 3){
      out.push({
        kind: 'streak',
        kicker: 'רצף',
        value: String(input.streak),
        valueFont: 'anton',
        sub: 'ימים עם פתק'
      });
    }
    if (Number(input.notes) > 0 && heroKind !== 'notes'){
      out.push({
        kind: 'notes',
        kicker: 'על הלוח',
        value: String(input.notes),
        valueFont: 'anton',
        sub: 'פתקים'
      });
    }
    if (input.word){
      out.push({
        kind: 'word',
        kicker: 'המילה של השנה',
        value: String(input.word),
        valueFont: 'varela',
        sub: input.goal || ''
      });
    } else if (input.goal){
      out.push({
        kind: 'word',
        kicker: 'יעד',
        value: String(input.goal),
        valueFont: 'varela',
        sub: ''
      });
    }
    return out.slice(0, 4);
  }
  function paintColor(tile, used){
    const catColors = {
      travel: '#7EE0E8', family: '#7DDBA3', work: '#A9C7FF', study: '#C9B0FF',
      culture: '#FFB4E0', admin: '#F0B45A', sport: '#FF8B84', other: '#FFE978'
    };
    const map = {
      gym: '#FF8B84', sport: '#FF8B84', person: '#FFE978', books: '#C9B0FF',
      work: '#A9C7FF', streak: '#FFFFFF', notes: '#E7EEFF', word: '#FFF4CC'
    };
    let color = tile.kind === 'category' ? (catColors[tile.catId] || '#7EE0E8') : (map[tile.kind] || '#FFFFFF');
    const alts = ['#FFFFFF', '#FFE978', '#7EE0E8', '#C9B0FF', '#A9C7FF', '#FFB4E0', '#7DDBA3', '#F0B45A', '#FF8B84'];
    if (used.has(color)) color = alts.find(c => !used.has(c)) || color;
    used.add(color);
    return color;
  }
  function countryHero(input){
    const n = input.countries.length;
    const flags = input.countries.map(c => c && c.flag).filter(Boolean);
    const cities = Number(input.cityCount) || 0;
    let sub = '';
    if (cities === 1) sub = 'עיר אחת';
    else if (cities > 1) sub = cities + ' ערים';
    return {
      kind: 'countries',
      eye: input.eye || 'WRAPPED',
      num: n,
      label: n === 1 ? 'מדינה' : 'מדינות',
      sub: sub,
      flags: flags,
      places: placesOf(input.far, input.cityNames)
    };
  }
  function activityHero(input){
    const act = input.activity;
    const hours = act.hours;
    return {
      kind: 'activity',
      eye: input.eye || 'WRAPPED',
      num: hours || act.sessions,
      label: hours ? hourWord(hours) : (act.kind === 'gym' ? 'אימונים בחדר כושר' : 'אימונים'),
      sub: hours ? (act.kind === 'gym' ? 'חדר כושר · ' + sessionPhrase(act.sessions) : (act.name || '')) : '',
      flags: [],
      places: null
    };
  }
  function notesHero(input){
    return {
      kind: 'notes',
      eye: input.eye || 'WRAPPED',
      num: Number(input.notes) || 0,
      label: 'פתקים',
      sub: '',
      flags: [],
      places: null
    };
  }
  function buildPoster(input){
    input = input || {};
    input.countries = input.countries || [];
    const hero = input.countries.length ? countryHero(input)
      : (input.activity && input.activity.sessions) ? activityHero(input)
      : notesHero(input);
    let tiles = tileList(input, hero.kind);
    if (!tiles.length){
      tiles.push({
        kind: 'word',
        kicker: hero.eye || 'WRAPPED',
        value: hero.places && hero.places.place ? hero.places.place : hero.label,
        valueFont: 'varela',
        sub: hero.sub || (hero.places && hero.places.km ? hero.places.km + ' ק״מ' : '')
      });
    }
    const used = new Set();
    tiles = tiles.map(tile => {
      const bg = paintColor(tile, used);
      return {
        kind: tile.kind,
        catId: tile.catId || '',
        kicker: tile.kicker || '',
        value: tile.value || '',
        valueFont: tile.valueFont || 'varela',
        sub: tile.sub || '',
        bg: bg,
        ink: INK
      };
    });
    return { eye: hero.eye, hero: hero, tiles: tiles };
  }
  function caption(poster){
    const h = poster.hero;
    const bits = [String(h.num) + ' ' + h.label];
    if (h.sub) bits.push(h.sub);
    if (h.places && h.places.place) bits.push(h.places.place + ' ' + h.places.km + ' ק״מ');
    else if (h.places && h.places.cities) bits.push(h.places.cities);
    poster.tiles.forEach(t => bits.push([t.kicker, t.value, t.sub].filter(Boolean).join(' ')));
    return bits.join(' · ');
  }

  function tileFrames(n, x, y, w, h, gap){
    if (n <= 0 || h <= 8) return [];
    if (n === 1) return [{ x: x, y: y, w: w, h: h }];
    if (n === 2){
      const hh = (h - gap) / 2;
      return [
        { x: x, y: y, w: w, h: hh },
        { x: x, y: y + hh + gap, w: w, h: hh }
      ];
    }
    if (n === 3){
      const topH = Math.round((h - gap) * 0.5);
      const botH = h - gap - topH;
      const ww = (w - gap) / 2;
      return [
        { x: x, y: y, w: w, h: topH },
        { x: x + ww + gap, y: y + topH + gap, w: ww, h: botH },
        { x: x, y: y + topH + gap, w: ww, h: botH }
      ];
    }
    const hh = (h - gap) / 2;
    const ww = (w - gap) / 2;
    const row2 = y + hh + gap;
    return [
      { x: x + ww + gap, y: y, w: ww, h: hh },
      { x: x, y: y, w: ww, h: hh },
      { x: x + ww + gap, y: row2, w: ww, h: hh },
      { x: x, y: row2, w: ww, h: hh }
    ];
  }
  function layout(poster, W, H){
    W = W || WIDTH;
    H = H || HEIGHT;
    const hero = poster.hero;
    const fm = flagMetrics((hero.flags || []).length);
    const eyeY = 148;
    const numBaseline = 456;
    const labelY = 568;
    let y = labelY;
    const subY = hero.sub ? 646 : 0;
    if (hero.sub) y = subY;
    let flagsTop = 0;
    if (fm.rows){
      flagsTop = y + 44;
      y = flagsTop + fm.blockH;
    }
    let pillY = 0;
    const pillH = hero.places ? 76 : 0;
    if (hero.places){
      pillY = y + 26;
      y = pillY + pillH;
    }
    const tilesTop = y + 34;
    const gap = 14;
    const frames = tileFrames((poster.tiles || []).length, 0, tilesTop, W, H - tilesTop, gap);
    const contentBottom = frames.length ? frames[frames.length - 1].y + frames[frames.length - 1].h : tilesTop;
    return {
      W: W, H: H, eyeY: eyeY, numBaseline: numBaseline, labelY: labelY, subY: subY,
      flagsTop: flagsTop, flag: fm, pillY: pillY, pillH: pillH, tilesTop: tilesTop,
      tiles: frames.map((frame, i) => Object.assign({ tile: poster.tiles[i] }, frame)),
      contentBottom: contentBottom
    };
  }

  function roundRect(ctx, x, y, w, h, r){
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function fitSize(ctx, text, maxWidth, family, maxSize, minSize){
    let size = Math.floor(maxSize);
    const min = Math.floor(minSize);
    while (size > min){
      ctx.font = '400 ' + size + 'px ' + family;
      if (ctx.measureText(text).width <= maxWidth) return size;
      size -= 2;
    }
    return min;
  }
  function ellipsize(ctx, text, maxWidth, family, size){
    ctx.font = '400 ' + size + 'px ' + family;
    if (ctx.measureText(text).width <= maxWidth) return text;
    let s = String(text);
    while (s.length > 1 && ctx.measureText(s + '…').width > maxWidth) s = s.slice(0, -1);
    return s + '…';
  }
  function paintBackground(ctx, W, H){
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2A56DC');
    g.addColorStop(0.38, '#1C41B4');
    g.addColorStop(1, '#101A48');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    ctx.beginPath();
    ctx.arc(180, 390, 300, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(126,224,232,0.16)';
    ctx.beginPath();
    ctx.arc(W - 40, 150, 180, 0, Math.PI * 2);
    ctx.fill();
  }
  function drawFlags(ctx, flags, box, fm){
    if (!flags.length) return;
    const per = fm.per;
    const rows = fm.rows;
    const gapX = 16;
    let size = fm.size;
    ctx.font = size + 'px ' + EMOJI;
    let fw = Math.max(ctx.measureText(flags[0]).width || 0, size * 1.05);
    while (size > 44 && per * fw + (per - 1) * gapX > box.w){
      size -= 4;
      ctx.font = size + 'px ' + EMOJI;
      fw = Math.max(ctx.measureText(flags[0]).width || 0, size * 1.05);
    }
    const rowH = size + 8;
    const gridH = rows * rowH + (rows - 1) * 8;
    let y = box.y + Math.max(0, (box.h - gridH) / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'ltr';
    ctx.font = size + 'px ' + EMOJI;
    for (let r = 0; r < rows; r++){
      const slice = flags.slice(r * per, r * per + per);
      const rowW = slice.length * fw + (slice.length - 1) * gapX;
      let x = box.x + (box.w + rowW) / 2 - fw / 2;
      const cy = y + rowH / 2;
      for (let i = 0; i < slice.length; i++){
        ctx.fillText(slice[i], x, cy);
        x -= fw + gapX;
      }
      y += rowH + 8;
    }
  }
  function drawPlaces(ctx, places, cx, y, maxW){
    if (!places) return;
    const size = 34;
    const h = 76;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    if (places.cities){
      ctx.font = '400 ' + size + 'px ' + VARELA;
      const shown = ellipsize(ctx, places.cities, maxW - 64, VARELA, size);
      const tw = ctx.measureText(shown).width;
      const w = Math.min(maxW, tw + 56);
      roundRect(ctx, cx - w / 2, y, w, h, h / 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.font = '400 ' + size + 'px ' + VARELA;
      ctx.fillText(shown, cx, y + h / 2 + 1);
      return;
    }
    const parts = [];
    if (places.flag) parts.push({ text: places.flag, font: EMOJI });
    parts.push({ text: places.place, font: VARELA });
    parts.push({ text: '·', font: VARELA });
    parts.push({ text: places.km, font: VARELA });
    parts.push({ text: 'ק״מ', font: VARELA });
    const gap = 12;
    const widths = parts.map(p => {
      ctx.font = '400 ' + size + 'px ' + p.font;
      return ctx.measureText(p.text).width;
    });
    const total = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
    const w = Math.min(maxW, total + 56);
    roundRect(ctx, cx - w / 2, y, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'right';
    ctx.direction = 'ltr';
    let cursor = cx + Math.min(total, maxW - 56) / 2;
    parts.forEach((p, i) => {
      ctx.font = '400 ' + size + 'px ' + p.font;
      ctx.fillText(p.text, cursor, y + h / 2 + 1);
      cursor -= widths[i] + gap;
    });
  }
  function drawHero(ctx, hero, L){
    const cx = L.W / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.direction = 'ltr';
    ctx.fillStyle = '#D6E4FF';
    ctx.font = '400 42px ' + ANTON;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
    ctx.fillText(hero.eye || 'WRAPPED', cx, L.eyeY);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.fillStyle = '#7EE0E8';
    roundRect(ctx, cx - 42, L.eyeY + 22, 84, 8, 4);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '400 268px ' + ANTON;
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.fillText(String(hero.num), cx, L.numBaseline);

    ctx.font = '400 72px ' + VARELA;
    ctx.direction = 'rtl';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(hero.label || '', cx, L.labelY);
    if (hero.sub && L.subY){
      ctx.font = '400 40px ' + VARELA;
      ctx.fillStyle = '#D6E4FF';
      ctx.fillText(hero.sub, cx, L.subY);
    }
    if (hero.flags && hero.flags.length && L.flagsTop){
      drawFlags(ctx, hero.flags, {
        x: 48, y: L.flagsTop, w: L.W - 96, h: L.flag.blockH
      }, L.flag);
    }
    if (hero.places && L.pillY) drawPlaces(ctx, hero.places, cx, L.pillY, L.W - 80);
  }
  function drawTile(ctx, frame){
    const t = frame.tile;
    if (!t) return;
    ctx.fillStyle = t.bg;
    roundRect(ctx, frame.x, frame.y, frame.w, frame.h, frame.w > 700 ? 0 : 0);
    ctx.fill();
    const pad = 48;
    const inner = Math.max(40, frame.w - pad * 2);
    const family = t.valueFont === 'anton' ? ANTON : VARELA;
    const maxValue = t.valueFont === 'anton'
      ? Math.min(frame.w > 700 ? 200 : 156, frame.h * 0.4)
      : Math.min(frame.w > 700 ? 112 : 84, frame.h * 0.28);
    const valueSize = fitSize(ctx, t.value, inner, family, maxValue, 36);
    const kickerSize = 32;
    const subSize = 34;
    const lines = [{ text: t.kicker, size: kickerSize, font: VARELA, color: 'rgba(20,35,79,0.62)', dir: 'rtl' }];
    lines.push({ text: t.value, size: valueSize, font: family, color: t.ink || INK, dir: t.valueFont === 'anton' ? 'ltr' : 'rtl' });
    if (t.sub){
      const sub = ellipsize(ctx, t.sub, inner, VARELA, subSize);
      lines.push({ text: sub, size: subSize, font: VARELA, color: 'rgba(20,35,79,0.78)', dir: 'rtl' });
    }
    const gap = 18;
    const block = lines.reduce((sum, ln) => sum + ln.size, 0) + gap * (lines.length - 1);
    let cy = frame.y + (frame.h - block) / 2;
    const cx = frame.x + frame.w / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach(ln => {
      cy += ln.size / 2;
      ctx.font = '400 ' + ln.size + 'px ' + ln.font;
      ctx.fillStyle = ln.color;
      ctx.direction = ln.dir;
      ctx.fillText(ln.text, cx, cy);
      cy += ln.size / 2 + gap;
    });
  }
  function paint(ctx, poster, W, H){
    W = W || WIDTH;
    H = H || HEIGHT;
    const L = layout(poster, W, H);
    paintBackground(ctx, W, H);
    drawHero(ctx, poster.hero, L);
    L.tiles.forEach(frame => drawTile(ctx, frame));
    return L;
  }

  return {
    FONT_FILES: FONT_FILES,
    requiredFontLoads: requiredFontLoads,
    WIDTH: WIDTH,
    HEIGHT: HEIGHT,
    buildPoster: buildPoster,
    layout: layout,
    paint: paint,
    caption: caption
  };
});
