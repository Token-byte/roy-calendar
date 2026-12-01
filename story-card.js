'use strict';
/* Two 9:16 Wrapped story pages. The preview canvases are the exported PNGs. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StoryCard = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const FONT_FILES = [
    'fonts/anton-400.woff2',
    'fonts/varela-round-hebrew-400.woff2',
    'fonts/varela-round-latin-400.woff2',
    'fonts/rubik-400.woff2',
    'fonts/rubik-500.woff2',
    'fonts/rubik-700.woff2'
  ];
  const WIDTH = 1080;
  const HEIGHT = 1920;
  const INK = '#14234F';
  const BG = '#1F3FA8';
  const ANTON = 'Anton, Impact, sans-serif';
  const VARELA = '"Varela Round", "Arial Hebrew", Arial, sans-serif';
  const RUBIK = 'Rubik, "Varela Round", "Arial Hebrew", Arial, sans-serif';
  const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  const PAGE2 = { M: 72, NW: 444, NH: 300, top: 365, gap: 52, pad: 36 };
  const PAGE2_ANGLES = [-2.0, 2.2, 1.6, -2.4, -1.8, 2.0, 2.0, -1.6];

  function requiredFontLoads(){
    return [
      '400 40px "Anton"',
      '400 128px "Anton"',
      '400 210px "Anton"',
      '400 34px "Varela Round"',
      '400 76px "Varela Round"',
      '400 28px Rubik',
      '500 34px Rubik',
      '700 96px Rubik'
    ];
  }
  function formatKm(n){
    return Math.round(Number(n) || 0).toLocaleString('en-US');
  }
  function notesPhrase(n){
    return Number(n) === 1 ? 'פתק אחד' : (Number(n) || 0) + ' פתקים';
  }
  function page2DetailGym(gym){
    if (!gym || !gym.sessions || !gym.type) return '';
    const n = gym.sessions;
    const type = gym.type;
    if (n === 1) return gym.oneHour ? 'אימון ' + type + ' אחד של שעה' : 'אימון ' + type + ' אחד';
    return gym.oneHour ? n + ' אימוני ' + type + ' של שעה' : n + ' אימוני ' + type;
  }
  function page2Notes(input){
    const person = input.person;
    const gym = input.gym || { sessions: 0, hours: null, type: '', oneHour: false };
    const gymValue = gym.hours != null ? String(gym.hours) : '0';
    const colors = ['#F8F8F8', '#F88880', '#F8E878', '#A8C0F8', '#CEBEF6', '#ACE2C6', '#FCC89C', '#F8BED6'];
    const rows = [
      {
        value: person ? person.name : 'X',
        kind: person ? 'he' : 'num',
        label: 'עם מי הייתי הכי הרבה',
        detail: person ? (person.n === 1 ? 'פעם אחת ביומן' : person.n + ' פעמים ביומן') : ''
      },
      {
        value: gymValue,
        kind: 'num',
        label: 'שעות במכון',
        detail: page2DetailGym(gym)
      },
      {
        value: String(Number(input.sportWeeks) || 0),
        kind: 'num',
        label: 'שבועות ברצף עם אימון',
        detail: ''
      },
      {
        value: input.busyMonth && input.busyMonth.name ? input.busyMonth.name : 'X',
        kind: input.busyMonth && input.busyMonth.name ? 'he' : 'num',
        label: 'החודש הכי עמוס',
        detail: input.busyMonth && input.busyMonth.name ? notesPhrase(input.busyMonth.n) : ''
      },
      {
        value: input.category && input.category.name ? input.category.name : 'X',
        kind: input.category && input.category.name ? 'he' : 'num',
        label: 'הקטגוריה המובילה',
        detail: input.category && input.category.name && input.category.pct ? input.category.pct + '% מהפתקים' : ''
      },
      {
        value: String(Number(input.days) || 0),
        kind: 'num',
        label: 'ימים עם פתק',
        detail: Number(input.avg) === 1 ? 'פתק אחד ביום בממוצע' : (Number(input.avg) || 0) + ' פתקים ביום בממוצע'
      },
      {
        value: input.books && input.books.n > 0 ? String(input.books.n) : 'X',
        kind: 'num',
        label: 'ספרים שקראתי',
        detail: ''
      },
      {
        value: input.peak && input.peak.label ? input.peak.label : 'X',
        kind: 'num',
        label: 'השיא של השנה',
        detail: input.peak && input.peak.label ? notesPhrase(input.peak.n) : ''
      }
    ];
    return rows.map((row, i) => ({
      value: row.value,
      kind: row.kind,
      label: row.label,
      detail: row.detail || '',
      bg: colors[i],
      angle: PAGE2_ANGLES[i]
    }));
  }
  function sportSub(input){
    const bits = [];
    if (input.climb) bits.push(input.climb + ' טיפוס');
    if (input.run) bits.push(input.run + ' ריצה');
    return bits.join(' · ') || 'ספורט';
  }
  function page1Notes(input){
    return [
      { kind: 'work', value: String(Math.round(Number(input.workHours) || 0)), valueKind: 'num', label: 'שעות של עבודה ופגישות', detail: '', bg: '#A9C7FF', angle: -2 },
      { kind: 'sport', value: String(Number(input.sport) || 0), valueKind: 'num', label: 'אימונים', detail: sportSub(input), bg: '#FF8B84', angle: 2.2 },
      { kind: 'streak', value: String(Number(input.streak) || 0), valueKind: 'num', label: 'ימים ברצף עם פתק', detail: 'הרצף הכי ארוך', bg: '#FFE978', angle: 1.6 },
      { kind: 'busiest', value: input.busiest || 'X', valueKind: input.busiest ? 'he' : 'num', label: 'היום הכי עמוס', detail: input.busiest ? notesPhrase(input.busiestN) : '', bg: '#FFFFFF', angle: -2.4 }
    ];
  }
  function placesOf(input){
    const countries = input.countries || [];
    const names = (input.cityNames || []).filter(Boolean).slice(0, 8);
    const far = input.far;
    if (!countries.length && !names.length && !(far && far.place)) return null;
    let farLine = '';
    if (far && far.place && Number(far.km) > 0){
      const flag = far.flag ? '\u2066' + far.flag + '\u2069 ' : '';
      farLine = 'הכי רחוק מהוד השרון: ' + flag + far.place + ' · ' + formatKm(far.km) + ' ק״מ';
    }
    const n = countries.length;
    const c = Number(input.cityCount) || names.length;
    const head = (n === 1 ? 'מדינה אחת' : n + ' מדינות') + ' · ' + (c === 1 ? 'עיר אחת' : c + ' ערים');
    return {
      title: 'איפה היית',
      head: head,
      flags: countries.map(item => item && item.flag).filter(Boolean),
      cities: names.join(' · '),
      farLine: farLine
    };
  }
  function buildStory(input){
    input = input || {};
    const eye = input.eye || 'WRAPPED';
    return {
      pages: [
        {
          id: 'dash',
          eye: eye,
          title: input.label || 'השנה שלך על הלוח',
          total: Number(input.notes) || 0,
          heroLabel: 'פתקים הודבקו על הלוח',
          notes: page1Notes(input),
          places: placesOf(input),
          dot: 0
        },
        {
          id: 'more',
          eye: eye,
          title: 'עוד מהשנה שלך',
          subtitle: 'מה עוד היה ביומן השנה',
          notes: page2Notes(input),
          dot: 1
        }
      ]
    };
  }
  function caption(story){
    const pages = story && story.pages ? story.pages : [];
    return pages.map(page => {
      const bits = [page.eye, page.title];
      (page.notes || []).forEach(note => bits.push([note.value, note.label, note.detail].filter(Boolean).join(' ')));
      if (page.places) bits.push(page.places.title, page.places.head, page.places.cities, page.places.farLine);
      return bits.filter(Boolean).join(' · ');
    }).join(' | ');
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
  function drawDots(ctx, active){
    const y = 1840;
    [WIDTH / 2 - 16, WIDTH / 2 + 16].forEach((x, j) => {
      const on = j === active;
      ctx.beginPath();
      ctx.fillStyle = on ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,0.35)';
      ctx.arc(x, y, on ? 9 : 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  function drawTracked(ctx, text, right, y, size, color, spacing){
    ctx.font = '400 ' + size + 'px ' + ANTON;
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.direction = 'ltr';
    const widths = [...text].map(ch => ctx.measureText(ch).width);
    const total = widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, text.length - 1);
    let x = right - total;
    [...text].forEach((ch, i) => {
      ctx.fillText(ch, x, y);
      x += widths[i] + spacing;
    });
  }
  function wrapLines(ctx, text, maxWidth){
    const words = String(text || '').split(' ').filter(Boolean);
    const lines = [];
    let cur = '';
    words.forEach(word => {
      const next = cur ? cur + ' ' + word : word;
      if (ctx.measureText(next).width <= maxWidth) cur = next;
      else {
        if (cur) lines.push(cur);
        cur = word;
      }
    });
    if (cur) lines.push(cur);
    return lines;
  }
  function drawTape(ctx, w){
    ctx.save();
    ctx.rotate(-3 * Math.PI / 180);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    const tw = Math.max(72, Math.round(w * 0.22));
    const th = Math.max(16, Math.round(w * 0.045));
    ctx.fillRect(-tw / 2, -th / 2, tw, th);
    ctx.restore();
  }
  function drawPage1Note(ctx, note, cx, cy, w, h){
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(note.angle * Math.PI / 180);
    ctx.save();
    ctx.shadowColor = 'rgba(8,16,60,0.28)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 12;
    roundRect(ctx, -w / 2, -h / 2, w, h, 8);
    ctx.fillStyle = note.bg;
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(0, -h / 2);
    drawTape(ctx, w);
    ctx.restore();
    const right = w / 2 - 28;
    let y = -h / 2 + 36;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = INK;
    if (note.valueKind === 'num'){
      ctx.direction = 'ltr';
      ctx.font = '400 92px ' + ANTON;
    } else {
      ctx.direction = 'rtl';
      ctx.font = '400 54px ' + VARELA;
    }
    ctx.fillText(note.value, right, y);
    y += note.valueKind === 'num' ? 100 : 68;
    ctx.direction = 'rtl';
    ctx.font = '400 28px ' + VARELA;
    ctx.fillStyle = INK;
    wrapLines(ctx, note.label, w - 56).forEach(line => {
      ctx.fillText(line, right, y);
      y += 34;
    });
    if (note.detail){
      ctx.font = '400 22px ' + VARELA;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillText(note.detail, right, y + 6);
    }
    ctx.restore();
  }
  function layoutFlags(ctx, flags, maxWidth, size){
    const list = (flags || []).filter(Boolean);
    ctx.save();
    ctx.font = size + 'px ' + EMOJI;
    const gap = 14;
    const bearing = Math.ceil(size * 0.2);
    const slots = list.map(flag => {
      const measured = ctx.measureText(flag).width || 0;
      const glyph = Math.max(measured, size);
      return { flag: flag, slot: glyph + bearing * 2 };
    });
    ctx.restore();
    const rows = [];
    let row = [];
    let used = 0;
    slots.forEach(item => {
      const add = row.length ? gap + item.slot : item.slot;
      if (row.length && used + add > maxWidth){
        rows.push(row);
        row = [item];
        used = item.slot;
      } else {
        row.push(item);
        used += add;
      }
    });
    if (row.length) rows.push(row);
    return { rows: rows, rowH: size + bearing + 8, gap: gap, bearing: bearing, size: size };
  }
  function drawFlagRows(ctx, layout, right, y){
    if (!layout.rows.length) return y;
    ctx.save();
    ctx.font = layout.size + 'px ' + EMOJI;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.direction = 'ltr';
    layout.rows.forEach((row, r) => {
      let x = right;
      const cy = y + r * layout.rowH + layout.rowH / 2;
      row.forEach(item => {
        ctx.fillText(item.flag, x - layout.bearing, cy);
        x -= item.slot + layout.gap;
      });
    });
    ctx.restore();
    return y + layout.rows.length * layout.rowH;
  }
  function paintPage1(ctx, page){
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const right = WIDTH - 56;
    drawTracked(ctx, page.eye || 'WRAPPED', right, 88, 36, '#D5E4FF', 4);
    ctx.font = '400 48px ' + VARELA;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.direction = 'rtl';
    ctx.fillText(page.title || '', right, 150);
    ctx.font = '400 200px ' + ANTON;
    ctx.direction = 'ltr';
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(page.total), right, 430);
    ctx.font = '400 28px ' + VARELA;
    ctx.fillStyle = '#E7ECFF';
    ctx.direction = 'rtl';
    ctx.textBaseline = 'top';
    ctx.fillText(page.heroLabel || '', right, 456);
    const nw = 456;
    const nh = 270;
    const gapX = 40;
    const gapY = 36;
    const top = 530;
    const leftX = 48 + nw / 2;
    const rightX = WIDTH - 48 - nw / 2;
    const coords = [
      [rightX, top + nh / 2],
      [leftX, top + nh / 2],
      [rightX, top + nh + gapY + nh / 2],
      [leftX, top + nh + gapY + nh / 2]
    ];
    page.notes.forEach((note, i) => drawPage1Note(ctx, note, coords[i][0], coords[i][1], nw, nh));
    if (page.places) paintPlaces(ctx, page.places);
    drawDots(ctx, page.dot);
  }
  function paintPlaces(ctx, places){
    const x = 48;
    const y = 1188;
    const w = WIDTH - 96;
    const padX = 44;
    const innerRight = x + w - padX;
    const innerW = w - padX * 2;
    const flagSize = 50;
    ctx.font = '400 30px ' + VARELA + ', ' + EMOJI;
    const cityLines = wrapLines(ctx, places.cities, innerW);
    const farLines = places.farLine ? wrapLines(ctx, places.farLine, innerW) : [];
    const flags = layoutFlags(ctx, places.flags, innerW, flagSize);
    const titleH = 36;
    const headH = 46;
    const lineH = 42;
    const flagsH = flags.rows.length ? flags.rows.length * flags.rowH + 8 : 0;
    const farH = farLines.length ? 10 + farLines.length * lineH : 0;
    let h = 28 + titleH + headH + flagsH + cityLines.length * lineH + farH + 28;
    const maxBottom = 1788;
    if (y + h > maxBottom) h = maxBottom - y;
    ctx.save();
    roundRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.clip();
    let ty = y + 26;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.direction = 'rtl';
    ctx.font = '400 26px ' + VARELA;
    ctx.fillStyle = '#D5E4FF';
    ctx.fillText(places.title || 'איפה היית', innerRight, ty);
    ty += titleH;
    ctx.font = '400 32px ' + VARELA;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(places.head || '', innerRight, ty);
    ty += headH;
    if (flags.rows.length){
      ty = drawFlagRows(ctx, flags, innerRight, ty);
      ty += 8;
    }
    ctx.font = '400 30px ' + VARELA + ', ' + EMOJI;
    ctx.fillStyle = '#FFFFFF';
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    cityLines.forEach(line => {
      ctx.fillText(line, innerRight, ty);
      ty += lineH;
    });
    if (farLines.length) ty += 10;
    farLines.forEach(line => {
      ctx.fillText(line, innerRight, ty);
      ty += lineH;
    });
    ctx.restore();
  }
  function inkOffset(metrics, fallback){
    if (metrics && typeof metrics.actualBoundingBoxDescent === 'number' &&
        (metrics.actualBoundingBoxDescent || metrics.actualBoundingBoxAscent)){
      return {
        ascent: metrics.actualBoundingBoxAscent || 0,
        descent: metrics.actualBoundingBoxDescent
      };
    }
    return { ascent: 0, descent: fallback };
  }
  function rubikSize(ctx, maxWidth){
    let size = 96;
    while (size > 48){
      ctx.font = '700 ' + size + 'px ' + RUBIK;
      if (ctx.measureText('אוקטובר').width <= maxWidth) return size;
      size -= 2;
    }
    return size;
  }
  function paintPage2(ctx, page){
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const right = WIDTH - PAGE2.M;
    drawTracked(ctx, page.eye || 'WRAPPED', right, 110, 40, '#D5E4FF', 7);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '400 76px ' + VARELA;
    ctx.fillText(page.title, right, 170);
    ctx.fillStyle = '#D5E4FF';
    ctx.font = '400 34px ' + VARELA;
    ctx.fillText(page.subtitle, right, 272);
    const maxText = PAGE2.NW - PAGE2.pad * 2;
    const heSize = rubikSize(ctx, maxText);
    const subGap = 12;
    page.notes.forEach((note, i) => {
      const row = Math.floor(i / 2);
      const col = i % 2;
      const cx = col === 0 ? WIDTH - PAGE2.M - PAGE2.NW / 2 : PAGE2.M + PAGE2.NW / 2;
      const cy = PAGE2.top + PAGE2.NH / 2 + row * (PAGE2.NH + PAGE2.gap);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(note.angle * Math.PI / 180);
      ctx.save();
      ctx.shadowColor = 'rgba(8,16,60,0.31)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 12;
      roundRect(ctx, -PAGE2.NW / 2, -PAGE2.NH / 2, PAGE2.NW, PAGE2.NH, 10);
      ctx.fillStyle = note.bg;
      ctx.fill();
      ctx.restore();
      const ox = -PAGE2.NW / 2;
      const oy = -PAGE2.NH / 2;
      ctx.save();
      ctx.translate(ox + PAGE2.NW / 2, oy - 18 + 18);
      ctx.rotate(-3 * Math.PI / 180);
      ctx.fillStyle = 'rgba(255,255,255,0.549)';
      ctx.fillRect(-65, -18, 130, 36);
      ctx.restore();
      const R = ox + PAGE2.NW - PAGE2.pad;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillStyle = INK;
      const valueY = note.kind === 'num' ? oy + 36 : oy + 50;
      if (note.kind === 'num'){
        ctx.direction = 'ltr';
        ctx.font = '400 128px ' + ANTON;
      } else {
        ctx.direction = 'rtl';
        ctx.font = '700 ' + heSize + 'px ' + RUBIK;
      }
      const valueBox = inkOffset(ctx.measureText(note.value), note.kind === 'num' ? 110 : Math.round(heSize * 0.82));
      ctx.fillText(note.value, R, valueY);
      ctx.direction = 'rtl';
      ctx.font = '500 34px ' + RUBIK;
      ctx.fillStyle = INK;
      const labelBox = inkOffset(ctx.measureText(note.label), 28);
      const labelY = valueY + valueBox.descent + subGap + labelBox.ascent;
      ctx.fillText(note.label, R, labelY);
      if (note.detail){
        ctx.font = '400 28px ' + RUBIK;
        ctx.fillStyle = 'rgba(0,0,0,0.549)';
        ctx.fillText(note.detail, R, labelY + 48);
      }
      ctx.restore();
    });
    drawDots(ctx, page.dot);
  }
  function paint(ctx, page){
    if (!page) return;
    if (page.id === 'more') paintPage2(ctx, page);
    else paintPage1(ctx, page);
  }

  return {
    FONT_FILES: FONT_FILES,
    requiredFontLoads: requiredFontLoads,
    WIDTH: WIDTH,
    HEIGHT: HEIGHT,
    PAGE2: PAGE2,
    buildStory: buildStory,
    paint: paint,
    caption: caption
  };
});
