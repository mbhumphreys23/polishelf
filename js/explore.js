// the Explore and Settings screens all draw into the same box
const scrHTML = (h, force) => setHTML($('scr'), h, force);
// ----- explore screens -----
const SCRT = {
  binders: 'Brand binders',
  diary: 'Mani diary',
  map: 'Color map',
  lab: 'Layering lab',
  designs: 'Designs',
  value: 'Collection value',
  audit: 'Color audit',
  alerts: 'Shop alerts',
  settings: 'Settings',
  themes: 'Themes',
  help: 'Help',
  about: 'About',
  explore: 'Explore',
};
const SUBOF = { themes: 'settings', help: 'settings', about: 'settings' };
let SCR = null,
  SCRUP = null;
// going back always lands where you left off: each screen remembers how far down you were
const POS = {},
  here = () => (SCR ? 's:' + SCR : COLL ? 'c' : 'h');
const savePos = () => {
  POS[here()] = scrollY;
};
function backTo() {
  const y = POS[here()] || 0,
    go = () => scrollTo({ top: y, behavior: 'instant' });
  go();
  requestAnimationFrame(go);
  setTimeout(() => {
    if (Math.abs(scrollY - y) > 2) go();
  }, 250);
}
let COLLFROM = null; // a screen that opened the collection (brand binders): back returns to it
function showScr(k) {
  if (k === 'tryon') {
    tryOn();
    return;
  } // opens over the app, so back returns right here
  if (k === SCR) {
    drawScr();
    return;
  }
  const was = SCR,
    up = !!(was && k && k !== was && ((was === 'explore' && k !== 'explore') || SUBOF[k] === was)),
    down = !!(k && SCRUP === k && was && was !== k),
    back = down || (!k && !!was);
  savePos();
  if (k) COLLFROM = null;
  SCR = k;
  document.body.classList.toggle('scr', !!k);
  if (k && !was) hPush();
  else if (up) {
    SCRUP = was;
    hPush();
  } else if (down) {
    SCRUP = null;
    hPopped();
  }
  if (!k && was) {
    hPopped();
    if (SCRUP) {
      SCRUP = null;
      hPopped();
    }
  }
  render();
  if (back) backTo();
  else scrollTo({ top: 0, behavior: 'instant' });
  if (k && !reduce) $('scr').animate(FROM_ABOVE, { duration: DUR, easing: EASE });
}
function drawScr() {
  if (!SCR) return;
  ({
    binders: drawBinders,
    diary: drawDiary,
    map: drawMap,
    lab: drawLab,
    designs: drawDesigns,
    value: drawValue,
    audit: drawAudit,
    alerts: drawAlerts,
    settings: drawSettings,
    themes: drawThemes,
    help: drawHelp,
    about: drawAbout,
    explore: drawExplore,
  })[SCR]();
}
function drawBinders() {
  const sold = {};
  (CAT || []).forEach(c => (sold[c.brand] = c.shades));
  if (!CAT) loadIndex().then(() => SCR === 'binders' && drawBinders());
  scrHTML(
    `<p class="lead">Each brand's binder shows what you own next to everything the shop sells. Tap one to see your shades.</p>` +
      brandOrder
        .map(b => {
          const a = all.filter(p => p.brand === b),
            cuts = a.filter(hasPic).slice(0, 4),
            n = sold[b],
            pct = n ? Math.min(100, Math.round((a.length / n) * 100)) : null;
          const peek = cuts.length
            ? cuts
                .map((p, i) => `<span class="pk" style="left:${i * 12}px;bottom:${i * 4}px;z-index:${4 - i}">${art(p, 'bp' + i, 1)}</span>`)
                .join('')
            : a
                .slice(0, 4)
                .map((p, i) => `<i style="left:${i * 20}px;background:${pcol(p)};z-index:${4 - i}"></i>`)
                .join('');
          return `<button class="bnd" data-b="${esc(b)}"><span class="peek" aria-hidden="true">${peek}</span><span class="d"><b>${esc(b)}</b>${n ? `<span class="prog"><i style="width:${Math.max(pct, 3)}%"></i></span><small><strong>${a.length}</strong> of ${num(n)} shades, ${pct}%</small>` : `<small><strong>${a.length}</strong> shade${a.length > 1 ? 's' : ''}. This brand has no shop list yet.</small>`}</span>${CHEV}</button>`;
        })
        .join(''),
  );
}
let DM = null;
function drawDiary() {
  const t = new Date();
  DM ??= [t.getFullYear(), t.getMonth()];
  const [Y, M] = DM,
    td = today();
  const marks = {};
  all.forEach(p =>
    worn(p).forEach(d => {
      (marks[d] ??= []).push(p);
    }),
  );
  const days = Object.keys(marks).sort();
  const ws = all.filter(p => worn(p).length).sort((a, b) => lastWorn(b).localeCompare(lastWorn(a)));
  const on = ws[0] && daysSince(lastWorn(ws[0])) <= 10 ? ws[0] : null;
  let h = '';
  if (on) {
    const c = pcol(on),
      n = daysSince(lastWorn(on));
    h += `<button class="dhero${lt(c) ? ' lt' : ''}${hasPic(on) ? ' ph' : ''}" data-id="${esc(on.id)}" style="background:linear-gradient(135deg,${c},${mix(c, '#ffffff', 0.35)})"><span class="t"><span class="k">${n === 0 ? 'Painted today' : n === 1 ? 'Painted yesterday' : 'Painted ' + n + ' days ago'}</span><h3>${esc(on.name)}</h3></span>${art(on, 'dn')}</button>`;
  } else h += `<p class="lead">Open a polish and tap “Used it today”. Each mani shows up on this calendar in its own color.</p>`;
  const pad = n => String(n).padStart(2, '0'),
    key = d => `${Y}-${pad(M + 1)}-${pad(d)}`;
  const first = new Date(Y, M, 1).getDay(),
    dim = new Date(Y, M + 1, 0).getDate();
  // a mani runs from the day it was marked until the next one, up to a week
  const who = d => {
    const k = key(d);
    if (k > td) return null;
    let best = null;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i] <= k) {
        best = days[i];
        break;
      }
    }
    if (!best) return null;
    const gap = daysSince(best) - daysSince(k);
    return gap <= 6 ? { p: marks[best][0], start: best === k } : null;
  };
  const mon = new Date(Y, M, 1).toLocaleDateString(undefined, { month: 'long', year: Y === t.getFullYear() ? undefined : 'numeric' });
  const inMonth = days.filter(d => d.startsWith(`${Y}-${pad(M + 1)}`));
  h += `<div class="mnav"><h3>${esc(mon)}</h3><div><button data-m="-1" aria-label="Previous month">‹</button><button data-m="1" aria-label="Next month"${Y === t.getFullYear() && M === t.getMonth() ? ' disabled' : ''}>›</button></div></div>`;
  h +=
    '<div class="cal">' +
    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<div class="dw" aria-hidden="true">${x}</div>`).join('') +
    '<div></div>'.repeat(first);
  for (let d = 1; d <= dim; d++) {
    const w = who(d),
      k = key(d),
      col = (first + d - 1) % 7;
    let band = '',
      st = '';
    if (w) {
      const c = pcol(w.p),
        prev = d > 1 ? who(d - 1) : null,
        next = d < dim ? who(d + 1) : null,
        s = w.start || !prev || prev.p !== w.p || col === 0,
        e = !next || next.start || next.p !== w.p || col === 6 || k === td;
      band = `<i class="band${s ? ' s' : ''}${e ? ' e' : ''}${w.start ? '' : ' soft'}" style="background:${c}"></i>`;
      st = w.start || !lt(c) ? `color:${lt(c) ? 'var(--ink)' : '#fff'}` : '';
    }
    h += `<div class="d${k === td ? ' today' : ''}${k > td ? ' fut' : ''}" style="${st}">${band}<span>${d}</span></div>`;
  }
  h += '</div>';
  h +=
    `<div class="mlist"><div class="rh" style="padding:0 0 4px"><h3>${inMonth.length ? `${inMonth.length} mani${inMonth.length > 1 ? 's' : ''} this month` : 'No manis marked this month'}</h3></div>` +
    [...inMonth]
      .reverse()
      .flatMap(d =>
        marks[d].map(
          (p, i) =>
            `<button class="mrow" data-id="${esc(p.id)}"><span class="sw${hasPic(p) ? ' ph' : ''}">${art(p, 'dl' + d + i, 1)}</span><span><b>${esc(p.name)}</b><small>${esc(p.brand)}, ${esc(fmtD(d))}</small></span></button>`,
        ),
      )
      .join('') +
    '</div>';
  scrHTML(h);
}
const HUES = [
  ['reds', 0],
  ['oranges', 30],
  ['yellows', 60],
  ['limes', 90],
  ['greens', 120],
  ['emeralds', 150],
  ['teals', 180],
  ['sky blues', 210],
  ['blues', 240],
  ['purples', 270],
  ['magentas', 300],
  ['pinks', 330],
];
let MAPA = null,
  MAPL = null; // start angle (hue) of the selected 30° slice
const hueName = a => HUES[Math.floor(((((a + 15) % 360) + 360) % 360) / 30) % 12][0];
function mapChrom() {
  return all.map(p => [p, hsl(pcol(p))]).filter(([, c]) => c[1] >= 0.14 && c[2] >= 0.12 && c[2] <= 0.92);
}
const inSlice = (H, a) => (((H - a) % 360) + 360) % 360 < 30;
function slicePath(a) {
  const cx = 500,
    R = 495,
    r0 = 235,
    a1 = ((a - 90) * Math.PI) / 180,
    a2 = ((a + 30 - 90) * Math.PI) / 180,
    P = (x, r) => `${cx + Math.cos(x) * r} ${cx + Math.sin(x) * r}`;
  return `M${P(a1, r0)} L${P(a1, R)} A${R} ${R} 0 0 1 ${P(a2, R)} L${P(a2, r0)} A${r0} ${r0} 0 0 0 ${P(a1, r0)}Z`;
}
function mapSlice() {
  const chrom = mapChrom(),
    n = chrom.filter(([, c]) => inSlice(c[0], MAPA)).length,
    am = ((MAPA + 15 - 90) * Math.PI) / 180,
    gl = $('scr').querySelector('.gl'),
    name = hueName(MAPA),
    gap = MAPA === MAPL;
  $('scr').querySelector('.gap path').setAttribute('d', slicePath(MAPA));
  gl.style.left = (500 + Math.cos(am) * 430) / 10 + '%';
  gl.style.top = (500 + Math.sin(am) * 430) / 10 + '%';
  gl.textContent = `${n} ${name}`;
  $('fillH').textContent = gap ? 'Fill the gap' : 'Ideas for your ' + name;
  $('fillLead').textContent = gap
    ? `You own the fewest ${name}, just ${n}. These are in stock now.`
    : `You own ${n} ${name}. These are in stock now.`;
  $('scr')
    .querySelectorAll('[data-h]')
    .forEach(b => b.setAttribute('aria-pressed', HUES[+b.dataset.h][1] === MAPA));
}
function drawMap() {
  const chrom = mapChrom();
  const bins = HUES.map(([, h]) => chrom.filter(([, c]) => inSlice(c[0], h)).length);
  MAPL = HUES[bins.indexOf(Math.min(...bins))][1];
  if (MAPA === null) MAPA = MAPL;
  const cx = 500,
    occ = {};
  let dots = '';
  [...chrom]
    .sort((a, b) => a[1][0] - b[1][0])
    .forEach(([p, [H, , L]]) => {
      const a = ((H - 90) * Math.PI) / 180;
      let r = 250 + L * 235;
      const k = Math.round(H / 7) + '_' + Math.round(r / 38);
      occ[k] = (occ[k] || 0) + 1;
      r = Math.min(r + (occ[k] - 1) * 36, 480);
      dots += `<button class="dot" data-id="${esc(p.id)}" title="${esc(p.name)}" aria-label="${esc(p.name)}, ${esc(p.brand)}" style="left:${(cx + Math.cos(a) * r) / 10}%;top:${(cx + Math.sin(a) * r) / 10}%;background:${pcol(p)}"></button>`;
    });
  if (
    scrHTML(`<p class="lead">Every colorful polish on a color wheel, lighter toward the edge. Drag around the wheel to move the box, or tap a dot to open that polish.</p><div class="wheel" id="wheel"><svg class="gap" viewBox="0 0 1000 1000" aria-hidden="true"><path d="${slicePath(MAPA)}" fill="color-mix(in srgb,var(--acc) 9%,transparent)" stroke="var(--acc)" stroke-width="4" stroke-dasharray="14 12"/></svg>${dots}<div class="ctr"><b>${chrom.length}</b>colorful shades, plus ${all.length - chrom.length} darks and neutrals</div><span class="gl"></span></div>
  <div class="fill"><h3 id="fillH"></h3><p id="fillLead"></p><div class="picks" id="picks"><p class="lead" style="grid-column:1/-1;margin:0">Checking the shops…</p></div>
  <div class="hues" role="group" aria-label="Show ideas for another color">${HUES.map(([n, h], i) => `<button aria-pressed="false" data-h="${i}"><i style="background:${hslHex(h + 15, 0.7, 0.5)}"></i>${n} <small>${bins[i]}</small></button>`).join('')}</div></div>`)
  )
    wheelDrag();
  mapSlice();
  fillPicks(MAPA);
}
// drag anywhere on the wheel to swing the box round to that color; a tap without moving still opens a dot
function wheelDrag() {
  const w = $('wheel');
  let drag = null;
  const ang = e => {
    const r = w.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    return { d: Math.hypot(x, y) / (r.width / 2), a: ((((Math.atan2(y, x) * 180) / Math.PI + 90) % 360) + 360) % 360 };
  };
  w.addEventListener('pointerdown', e => {
    if (e.button) return;
    drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
  });
  w.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      try {
        w.setPointerCapture(e.pointerId);
      } catch {}
      w.classList.add('dragging');
    }
    const { a } = ang(e);
    const na = Math.round((a - 15) / 5) * 5;
    const v = ((na % 360) + 360) % 360;
    if (v !== MAPA) {
      MAPA = v;
      mapSlice();
    }
  });
  const end = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const m = drag.moved;
    drag = null;
    w.classList.remove('dragging');
    if (m) {
      w.dataset.dragged = '1';
      setTimeout(() => delete w.dataset.dragged, 50);
      fillPicks(MAPA);
    }
  };
  w.addEventListener('pointerup', end);
  w.addEventListener('pointercancel', end);
  w.addEventListener(
    'click',
    e => {
      if (w.dataset.dragged) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
}
async function fillPicks(h0) {
  const want = h0,
    cats = await allCats(),
    c = [];
  for (const d of cats) {
    const own = all.filter(p => p.brand === d.brand),
      ids = new Set(own.map(p => p.cat)),
      nms = new Set(own.map(p => nk(p.name)));
    d.items.forEach(x => {
      if (x.s || !x.a || !x.c || /collection|set|bundle|duo|trio|kit|mystery|pack/i.test(x.n)) return;
      if (ids.has(x.id) || nms.has(nk(x.n))) return;
      const [H, Sa, L] = hsl(x.c);
      if ((H + 360 - h0) % 360 < 30 && Sa > 0.35 && L > 0.2 && L < 0.72) c.push({ k: d.key, brand: d.brand, x });
    });
  }
  if (SCR !== 'map' || MAPA !== want) return;
  const r = seed(today() + h0),
    l = c
      .map(a => [r(), a])
      .sort((a, b) => a[0] - b[0])
      .map(a => a[1])
      .slice(0, 3);
  setHTML(
    $('picks'),
    l.length
      ? l
          .map(({ k, brand, x }, i) => {
            const t = shopTile(k, brand, x, 'mp' + i);
            return `<button data-k="${esc(k)}" data-i="${esc(x.id)}"><div class="th">${t.h}</div><b>${esc(tc(x.n))}</b><small>${esc(brand)}</small></button>`;
          })
          .join('')
      : `<p class="lead" style="grid-column:1/-1;margin:0">${cats.length ? 'Nothing in stock in that color right now.' : 'Couldn’t reach the shop lists. Check your connection.'}</p>`,
  );
}
// ---------- shop alerts ----------
let ALERTS = null,
  alertsBusy = false,
  alertsOld = false;
async function loadAlerts() {
  if (alertsBusy) return;
  alertsBusy = true;
  const cats = await allCats(),
    recent = ymd(Date.now() - 30 * 864e5),
    out = [];
  alertsOld = false;
  WISH.forEach(w => {
    const d = cats.find(c => c.key === w.bk || nk(c.brand) === nk(w.brand)),
      x = d && (d.byId[w.cat] || d.items.find(i => nk(i.n) === nk(w.name)));
    if (!x) return;
    if (x.a && x.cp) out.push({ g: 'wish', k: d.key, brand: d.brand, x, why: `On sale, ${money(x.pr)} (was ${money(x.cp)})`, t: 'sale' });
    else if (x.a && x.back && x.back >= recent)
      out.push({ g: 'wish', k: d.key, brand: d.brand, x, why: `Back in stock since ${fmtD(x.back)}`, t: 'back' });
    if (x.a && x.rt) out.push({ g: 'wish', k: d.key, brand: d.brand, x, why: 'Retiring, last chance to buy', t: 'rt' });
    if (!x.a && x.off && x.off >= recent) out.push({ g: 'wish', k: d.key, brand: d.brand, x, why: `Sold out ${fmtD(x.off)}`, t: 'off' });
  });
  all
    .filter(p => p.fav || p.queue)
    .forEach(p => {
      const x = matchShop(p, cats);
      if (x && x.a && x.rt) {
        const d = cats.find(c => nk(c.brand) === nk(p.brand));
        out.push({ g: 'own', k: d.key, brand: d.brand, x, p, why: 'Retiring. Want a backup bottle?', t: 'rt' });
      }
    });
  ALERTS = out;
  alertsBusy = false;
  if (SCR === 'alerts') drawAlerts();
  else if (!COLL && !SCR) drawHome();
}
function drawAlerts() {
  if (alertsOld) loadAlerts();
  if (!ALERTS) {
    scrHTML('<p class="lead">Checking the shop lists…</p>');
    loadAlerts();
    return;
  }
  const row = (a, i) => {
    const t = a.p ? { h: art(a.p, 'al' + i, 1) } : shopTile(a.k, a.brand, a.x, 'al' + i);
    return `<button class="arow" data-k="${esc(a.k)}" data-i="${esc(a.x.id)}"><span class="ath">${t.h}</span><span class="ad"><b>${esc(a.p ? a.p.name : tc(a.x.n))}</b><small>${esc(a.brand)}${a.x.pr ? ', ' + money(a.x.pr) : ''}</small><span class="badge ${a.t}">${esc(a.why)}</span></span>${CHEV}</button>`;
  };
  const w = ALERTS.filter(a => a.g === 'wish'),
    o = ALERTS.filter(a => a.g === 'own');
  scrHTML(
    `<p class="lead">Sales, restocks and retirements for shades on your wishlist, checked every night with the shop lists. Favorites and Up next polishes that are retiring show up too.</p>` +
      `<div class="alist"><h3>Your wishlist</h3>${w.length ? w.map(row).join('') : `<p class="empty">${WISH.length ? 'Nothing new for your wishlist this week.' : 'Your wishlist is empty. Tap ♡ Wishlist on a shop shade to watch it here.'}</p>`}</div>` +
      (o.length ? `<div class="alist"><h3>From your shelf</h3>${o.map((a, i) => row(a, i + 100)).join('')}</div>` : ''),
  );
}

// ---------- collection value ----------
async function drawValue() {
  if (!$('scr').querySelector('.vtot')) scrHTML('<p class="lead">Adding up shop prices…</p>');
  const cats = await allCats();
  if (SCR !== 'value') return;
  if (!cats.length) {
    scrHTML('<p class="lead">Couldn’t reach the shop lists. Check your connection and open this again.</p>');
    return;
  }
  const by = {};
  let tot = 0,
    n = 0,
    miss = [];
  all.forEach(p => {
    const x = matchShop(p, cats),
      q = p.qty || 1;
    if (x && (x.cp || x.pr)) {
      const v = (x.cp || x.pr) * q;
      tot += v;
      n += q;
      (by[p.brand] ??= { v: 0, n: 0 }).v += v;
      by[p.brand].n += q;
    } else miss.push(p);
  });
  const rows = Object.entries(by).sort((a, b) => b[1].v - a[1].v),
    mx = rows[0]?.[1].v || 1;
  scrHTML(`<div class="vtot"><span class="big">${money(Math.round(tot))}</span><p>Retail value of ${num(n)} bottle${n !== 1 ? 's' : ''} at today's full shop prices. Average ${money(n ? tot / n : 0)} a bottle.</p></div>
  <div class="vlist">${rows.map(([b, v]) => `<div class="vrow"><span class="vb"><b>${esc(b)}</b><small>${v.n} bottle${v.n > 1 ? 's' : ''}, ${money(v.v / v.n)} each</small></span><span class="vbar"><i style="width:${Math.max(3, (v.v / mx) * 100)}%"></i></span><span class="vv">${money(Math.round(v.v))}</span></div>`).join('')}</div>
  ${
    miss.length
      ? `<p class="lead" style="margin-top:16px">${miss.length} polish${miss.length > 1 ? "es aren't" : " isn't"} in a shop list, so ${miss.length > 1 ? "they're" : "it's"} left out: ${miss
          .slice(0, 8)
          .map(p => esc(p.name))
          .join(', ')}${miss.length > 8 ? ' and more' : ''}.</p>`
      : ''
  }`);
}

// ---------- color audit ----------
let AUD = null,
  audBusy = false;
const lab = ([r, g, b]) => {
  const f = v => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const R = f(r),
    G = f(g),
    B = f(b);
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047,
    y = R * 0.2126 + G * 0.7152 + B * 0.0722,
    z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const k = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  x = k(x);
  y = k(y);
  z = k(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const dE = (a, b) => {
  const A = lab(rgb(a)),
    B = lab(rgb(b));
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
};
// the polish color in a photo: the biggest group of colorful pixels in the middle, leaving out the background and skin
function photoColor(src) {
  return new Promise(ok => {
    if (!src) return ok(null);
    const im = new Image();
    im.onload = () => {
      try {
        const N = 64,
          c = document.createElement('canvas');
        c.width = c.height = N;
        const x = c.getContext('2d');
        const s = Math.min(im.width, im.height);
        x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, N, N);
        const d = x.getImageData(0, 0, N, N).data,
          at = (i, j) => {
            const k = (j * N + i) * 4;
            return [d[k], d[k + 1], d[k + 2]];
          };
        const cs = [at(1, 1), at(N - 2, 1), at(1, N - 2), at(N - 2, N - 2)],
          bg = [0, 1, 2].map(k => cs.reduce((a, c) => a + c[k], 0) / 4),
          bins = {};
        for (let j = Math.floor(N * 0.5); j < Math.floor(N * 0.9); j++)
          for (let i = Math.floor(N * 0.36); i < Math.floor(N * 0.64); i++) {
            const [r, g, b] = at(i, j);
            if (Math.hypot(r - bg[0], g - bg[1], b - bg[2]) < 40) continue;
            const mx = Math.max(r, g, b),
              mn = Math.min(r, g, b);
            if (r > g && g >= b - 10 && r - b > 15 && mx > 40 && (mx - mn) / mx > 0.15 && (mx - mn) / mx < 0.62 && r - g > (g - b) * 0.5) continue;
            const l = (mx + mn) / 510,
              sa = mx === mn ? 0 : (mx - mn) / 255 / (1 - Math.abs(2 * l - 1) || 1),
              w = 0.3 + sa * (1 - Math.abs(2 * l - 1)),
              key = (r >> 5) + '-' + (g >> 5) + '-' + (b >> 5),
              B = bins[key] || (bins[key] = [0, 0, 0, 0]);
            B[0] += w;
            B[1] += r * w;
            B[2] += g * w;
            B[3] += b * w;
          }
        const best = Object.values(bins).sort((a, b) => b[0] - a[0])[0];
        if (!best || best[0] < 8) return ok(null);
        ok(
          '#' +
            [1, 2, 3]
              .map(k =>
                Math.round(best[k] / best[0])
                  .toString(16)
                  .padStart(2, '0'),
              )
              .join(''),
        );
      } catch {
        ok(null);
      }
    };
    im.onerror = () => ok(null);
    im.src = src;
  });
}
async function runAudit() {
  if (audBusy) return;
  audBusy = true;
  AUD = { done: 0, list: [], total: 0 };
  const ps = all.filter(hasPic);
  AUD.total = ps.length;
  for (const p of ps) {
    const pc = await photoColor(psrc(p.photo) || p.img);
    AUD.done++;
    if (pc) {
      const e = dE(okHex(p.color), pc),
        f0 = famOf(pc);
      if (e > 28 && !fams(p).includes(f0) && p.auditOk !== p.color) AUD.list.push({ p, pc, e });
    }
    if (AUD.done % 20 === 0 && SCR === 'audit') drawAudit();
  }
  AUD.list.sort((a, b) => b.e - a.e);
  audBusy = false;
  if (SCR === 'audit') drawAudit();
}
function drawAudit() {
  if (!AUD) {
    runAudit();
  }
  const L = AUD.list.filter(a => byId[a.p.id] && byId[a.p.id].color === a.p.color && byId[a.p.id].auditOk !== a.p.color);
  scrHTML(
    `<p class="lead">${audBusy ? `Checking photos, ${AUD.done} of ${AUD.total}…` : `Checked ${AUD.total} photos against each polish's saved color. ${L.length ? `${L.length} look different from their photo.` : 'Every saved color matches its photo.'}`} Polishes without a photo aren't checked.</p>` +
      L.map(
        ({ p, pc }) =>
          `<div class="aud"><button class="aud-b ph" data-id="${esc(p.id)}" aria-label="Open ${esc(p.name)}">${art(p, 'au' + p.id, 1)}</button><div class="aud-d"><b>${esc(p.name)}</b><small>${esc(p.brand)}</small><div class="sw2"><span><i style="background:${okHex(p.color)}"></i>Saved: ${esc(FAML[fams(p)[0]]?.[1] || '')}</span><span><i style="background:${pc}"></i>Photo: ${esc(FAML[famOf(pc)][1])}</span></div><div class="aud-a"><button class="pri" data-fix="${esc(p.id)}" data-c="${pc}">Use photo color</button><button data-ok="${esc(p.id)}">Keep saved color</button></div></div></div>`,
      ).join(''),
  );
}

// ---------- explore tab: picture tiles ----------
const XART = {
  tryon: {
    bg: '#ffd9cc',
    svg:
      '<path d="M24 80V56L13 46a5.5 5.5 0 0 1 8-7.5l9 7V22a6 6 0 0 1 12 0v-5a6 6 0 0 1 12 0v5a6 6 0 0 1 12 0v9a5.5 5.5 0 0 1 11 0v27c0 9-4 16-9 22z" fill="#c98a6b"/>' +
      [
        [36, 17, 7.5, 11, 0],
        [48, 12, 7.5, 11, 0],
        [60, 17, 7.5, 11, 0],
        [71.5, 26.5, 6.5, 9.5, 0],
        [14.5, 40, 6.5, 9, -45],
      ]
        .map(
          ([x, y, w, h, r], i) =>
            '<rect x="' +
            (x - w / 2) +
            '" y="' +
            y +
            '" width="' +
            w +
            '" height="' +
            h +
            '" rx="' +
            w / 2 +
            '" fill="' +
            ['#dc1f5b', '#b9a3f5', '#241640', '#ffd45c', '#3b6bd6'][i] +
            '" transform="rotate(' +
            r +
            ' ' +
            x +
            ' ' +
            (y + h / 2) +
            ')"/>',
        )
        .join(''),
  },
  binders: {
    bg: '#ffe9a8',
    svg: '<rect x="12" y="66" width="76" height="4" rx="2" fill="#241640" opacity=".22"/><rect x="17" y="18" width="17" height="48" rx="3" fill="#dc1f5b"/><rect x="20" y="26" width="11" height="7" rx="1.5" fill="#fff" opacity=".9"/><circle cx="25.5" cy="56" r="2.6" fill="#fff" opacity=".7"/><rect x="37" y="11" width="18" height="55" rx="3" fill="#b9a3f5"/><rect x="40" y="19" width="12" height="7" rx="1.5" fill="#fff" opacity=".9"/><circle cx="46" cy="56" r="2.6" fill="#fff" opacity=".7"/><rect x="58" y="22" width="16" height="44" rx="3" fill="#241640"/><rect x="61" y="29" width="10" height="7" rx="1.5" fill="#ffd45c"/><circle cx="66" cy="57" r="2.6" fill="#fff" opacity=".5"/><g transform="rotate(16 80 66)"><rect x="76" y="24" width="13" height="42" rx="3" fill="#ff8fb5"/><rect x="78.5" y="31" width="8" height="6" rx="1.5" fill="#fff" opacity=".9"/></g>',
  },
  diary: {
    bg: '#ffd3e2',
    svg:
      '<rect x="17" y="13" width="66" height="56" rx="9" fill="#fff"/><path d="M17 22a9 9 0 0 1 9-9h48a9 9 0 0 1 9 9v6H17z" fill="#dc1f5b"/><rect x="31" y="8" width="5" height="11" rx="2.5" fill="#241640"/><rect x="64" y="8" width="5" height="11" rx="2.5" fill="#241640"/>' +
      [
        [29, 38, '#b9a3f5'],
        [42, 38, '#eee8f8'],
        [55, 38, '#dc1f5b'],
        [68, 38, '#eee8f8'],
        [29, 49, '#eee8f8'],
        [42, 49, '#ffd45c'],
        [55, 49, '#eee8f8'],
        [68, 49, '#5cc6c0'],
        [29, 60, '#ff8fb5'],
        [42, 60, '#eee8f8'],
        [55, 60, '#241640'],
        [68, 60, '#eee8f8'],
      ]
        .map(([x, y, c]) => '<rect x="' + (x - 4.5) + '" y="' + (y - 5.5) + '" width="9" height="11" rx="4.5" fill="' + c + '"/>')
        .join(''),
  },
  map: {
    bg: '#241640',
    svg: '<path d="M43.0 13.9A27 27 0 0 1 57.0 13.9L53.4 27.4A13 13 0 0 0 46.6 27.4z" fill="hsl(0 85% 62%)"/><path d="M57.0 13.9A27 27 0 0 1 69.1 20.9L59.2 30.8A13 13 0 0 0 53.4 27.4z" fill="hsl(30 85% 62%)"/><path d="M69.1 20.9A27 27 0 0 1 76.1 33.0L62.6 36.6A13 13 0 0 0 59.2 30.8z" fill="hsl(60 85% 62%)"/><path d="M76.1 33.0A27 27 0 0 1 76.1 47.0L62.6 43.4A13 13 0 0 0 62.6 36.6z" fill="hsl(90 85% 62%)"/><path d="M76.1 47.0A27 27 0 0 1 69.1 59.1L59.2 49.2A13 13 0 0 0 62.6 43.4z" fill="hsl(120 85% 62%)"/><path d="M69.1 59.1A27 27 0 0 1 57.0 66.1L53.4 52.6A13 13 0 0 0 59.2 49.2z" fill="hsl(150 85% 62%)"/><path d="M57.0 66.1A27 27 0 0 1 43.0 66.1L46.6 52.6A13 13 0 0 0 53.4 52.6z" fill="hsl(180 85% 62%)"/><path d="M43.0 66.1A27 27 0 0 1 30.9 59.1L40.8 49.2A13 13 0 0 0 46.6 52.6z" fill="hsl(210 85% 62%)"/><path d="M30.9 59.1A27 27 0 0 1 23.9 47.0L37.4 43.4A13 13 0 0 0 40.8 49.2z" fill="hsl(240 85% 62%)"/><path d="M23.9 47.0A27 27 0 0 1 23.9 33.0L37.4 36.6A13 13 0 0 0 37.4 43.4z" fill="hsl(270 85% 62%)"/><path d="M23.9 33.0A27 27 0 0 1 30.9 20.9L40.8 30.8A13 13 0 0 0 37.4 36.6z" fill="hsl(300 85% 62%)"/><path d="M30.9 20.9A27 27 0 0 1 43.0 13.9L46.6 27.4A13 13 0 0 0 40.8 30.8z" fill="hsl(330 85% 62%)"/><circle cx="50" cy="40" r="10" fill="#241640"/><rect x="58" y="20" width="18" height="18" rx="4" fill="none" stroke="#fff" stroke-width="3" transform="rotate(12 67 29)"/><circle cx="50" cy="40" r="3" fill="#fff"/>',
  },
  lab: {
    bg: '#e6dcff',
    svg:
      '<defs><linearGradient id="xlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9a3f5"/><stop offset="1" stop-color="#2c3f8f" stop-opacity="0"/></linearGradient></defs><path d="M28 70V35a14 14 0 0 1 28 0v35z" fill="#ff8fb5" transform="rotate(-12 42 70)"/><path d="M42 72V31a15 15 0 0 1 30 0v41z" fill="#2c3f8f"/><path d="M42 72V31a15 15 0 0 1 30 0v41z" fill="url(#xlg)" opacity=".55"/>' +
      [
        [50, 30, '#ffd45c'],
        [62, 38, '#ff8fb5'],
        [53, 50, '#fff'],
        [64, 58, '#ffd45c'],
        [49, 64, '#ff8fb5'],
        [60, 24, '#fff'],
      ]
        .map(([x, y, c], i) => '<path d="M' + x + ' ' + y + 'l5 -2 -2 5z" fill="' + c + '" transform="rotate(' + i * 47 + ' ' + x + ' ' + y + ')"/>')
        .join(''),
  },
  value: {
    bg: '#cdeedd',
    svg: '<path d="M27 16h30l21 21-31 31-20-20z" fill="#fff"/><circle cx="38" cy="27" r="4.5" fill="#cdeedd"/><path d="M38 27C30 18 20 14 14 18" fill="none" stroke="#241640" stroke-width="2.5" stroke-linecap="round"/><text x="54" y="51" text-anchor="middle" font-family="Gabarito,system-ui,sans-serif" font-weight="800" font-size="22" fill="#1f9d6b">$</text><path d="M80 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ffd45c"/><path d="M20 56l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#ffd45c"/>',
  },
  designs: {
    bg: '#dff4ec',
    svg:
      '<rect x="12" y="58" width="76" height="20" rx="10" fill="#fff" opacity=".7"/>' +
      [
        [20, 40, '#dc1f5b', -14],
        [34, 30, '#ffd45c', -5],
        [50, 27, '#3b6bd6', 0],
        [66, 30, '#b9a3f5', 6],
        [80, 40, '#1f9d6b', 13],
      ]
        .map(
          ([x, y, c, r], i) =>
            '<g transform="rotate(' +
            r +
            ' ' +
            x +
            ' ' +
            (y + 14) +
            ')"><rect x="' +
            (x - 6.5) +
            '" y="' +
            y +
            '" width="13" height="' +
            (i === 0 || i === 4 ? 22 : 28) +
            '" rx="6.5" fill="' +
            c +
            '"/><rect x="' +
            (x - 3.5) +
            '" y="' +
            (y + 4) +
            '" width="2.4" height="10" rx="1.2" fill="#fff" opacity=".55"/></g>',
        )
        .join('') +
      '<path d="M80 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#241640"/>',
  },
  audit: {
    bg: '#ffdcc7',
    svg: '<rect x="16" y="14" width="44" height="46" rx="9" fill="#dc1f5b"/><path d="M38 14h13a9 9 0 0 1 9 9v28a9 9 0 0 1-9 9H38z" fill="#3b6bd6"/><circle cx="62" cy="45" r="15" fill="#fff" fill-opacity=".35" stroke="#241640" stroke-width="6"/><path d="M73 56l11 11" stroke="#241640" stroke-width="8" stroke-linecap="round"/>',
  },
};
function drawExplore() {
  XE.on = false;
  XE.drag = null;
  xApply();
  scrHTML(
    '<div class="xhead"><p class="lead" id="xHint">Fun ways to look at your collection. Hold a tile to move it.</p><button id="xDone" class="pri" hidden>Done</button></div><div class="xgrid">' +
      EXPLORE.map(([k, l]) => {
        const a = XART[k] || { bg: 'var(--well)', svg: '' };
        return (
          '<button class="xtile" data-x="' +
          k +
          '"><span class="xart" style="background:' +
          a.bg +
          '"><svg viewBox="0 0 100 100" aria-hidden="true">' +
          a.svg +
          '</svg><b>' +
          esc(l) +
          '</b></span></button>'
        );
      }).join('') +
      '</div>',
    true,
  );
}

// ---------- explore tiles: hold one to rearrange (like app icons) ----------
const XOK = 'swatchbook-xorder';
function xApply() {
  let o = [];
  try {
    o = JSON.parse(localStorage.getItem(XOK) || '[]');
  } catch {}
  if (!Array.isArray(o)) o = [];
  const pos = k => {
      const i = o.indexOf(k);
      return i < 0 ? 999 : i;
    },
    base = EXPLORE.map(x => x[0]);
  EXPLORE.sort((a, b) => pos(a[0]) - pos(b[0]) || base.indexOf(a[0]) - base.indexOf(b[0]));
}
xApply();
const XE = { on: false, timer: 0, drag: null, moved: false };
const xGrid = () => document.querySelector('#scr .xgrid');
function xEdit(on) {
  XE.on = on;
  const g = xGrid();
  if (!g) return;
  g.classList.toggle('xedit', on);
  $('xDone').hidden = !on;
  $('xHint').textContent = on
    ? 'Drag the tiles into any order. Tap Done when you are finished.'
    : 'Fun ways to look at your collection. Hold a tile to move it.';
  if (!on) {
    const ks = [...g.querySelectorAll('.xtile')].map(t => t.dataset.x);
    localStorage.setItem(XOK, JSON.stringify(ks));
    xApply();
  }
}
function xFlip(g, f) {
  const ts = [...g.querySelectorAll('.xtile')],
    mid = t => {
      const r = t.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    },
    m0 = new Map(ts.map(t => [t, mid(t)])),
    slot = t => t.offsetLeft + ',' + t.offsetTop,
    s0 = new Map(ts.map(t => [t, slot(t)]));
  f();
  if (reduce) return;
  ts.forEach(t => {
    if (t === XE.drag?.el || s0.get(t) === slot(t)) return; // a tile whose place didn't change stays put
    t.xslide?.cancel(); // still sliding from the last move: carry on from where it is now
    const a = m0.get(t),
      b = mid(t);
    t.xslide = t.animate([{ translate: `${a[0] - b[0]}px ${a[1] - b[1]}px` }, { translate: '0 0' }], {
      duration: 260,
      easing: 'cubic-bezier(.2,.8,.2,1)',
    });
  });
}
// A tile gives up its place once the dragged tile's middle is this close to the middle of that place (share of a tile's size).
// Places are read from the grid, never from what is on screen: a tile that is still sliding would look hovered again and swap back.
const XNEAR = 0.35;
function xMove(x, y) {
  const d = XE.drag;
  if (!d) return;
  const el = d.el,
    g = xGrid();
  let dx = x - d.x0,
    dy = y - d.y0;
  const left = el.offsetLeft,
    top = el.offsetTop,
    ts = [...g.querySelectorAll('.xtile')],
    over = ts.find(
      t => t !== el && Math.abs(left + dx - t.offsetLeft) < t.offsetWidth * XNEAR && Math.abs(top + dy - t.offsetTop) < t.offsetHeight * XNEAR,
    );
  if (over) {
    const after = ts.indexOf(over) > ts.indexOf(el);
    xFlip(g, () => over[after ? 'after' : 'before'](el));
    // the tile now belongs to its new place; keep it under the finger
    d.x0 += el.offsetLeft - left;
    d.y0 += el.offsetTop - top;
    dx = x - d.x0;
    dy = y - d.y0;
    // moving it in the page lets go of the finger, so take hold again
    try {
      el.setPointerCapture(d.id);
    } catch {}
  }
  el.style.translate = `${dx}px ${dy}px`;
}
function xStart(el, x, y, id) {
  el.xslide?.cancel();
  XE.drag = { el, id, x0: x, y0: y };
  el.classList.add('xdrag');
}
function xEnd() {
  const d = XE.drag;
  if (!d) return;
  XE.drag = null;
  const el = d.el;
  el.classList.remove('xdrag');
  const t = el.style.translate;
  el.style.translate = '';
  if (t && t !== '0px 0px' && !reduce) el.animate([{ translate: t }, { translate: '0 0' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
  const ks = [...xGrid().querySelectorAll('.xtile')].map(t => t.dataset.x);
  localStorage.setItem(XOK, JSON.stringify(ks));
}
const S_ = $('scr');
S_.addEventListener('pointerdown', e => {
  const el = e.target.closest('.xtile');
  if (!el || e.button > 0) return;
  XE.moved = false;
  XE.sx = e.clientX;
  XE.sy = e.clientY;
  if (XE.on) {
    e.preventDefault();
    xStart(el, e.clientX, e.clientY, e.pointerId);
    el.setPointerCapture?.(e.pointerId);
    return;
  }
  clearTimeout(XE.timer);
  XE.timer = setTimeout(() => {
    XE.timer = 0;
    xEdit(true);
    navigator.vibrate?.(15);
    xStart(el, XE.sx, XE.sy, e.pointerId);
    XE.moved = true;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
  }, 480);
});
S_.addEventListener('pointermove', e => {
  if (XE.timer && Math.hypot(e.clientX - XE.sx, e.clientY - XE.sy) > 10) {
    clearTimeout(XE.timer);
    XE.timer = 0;
  }
  if (XE.drag) {
    XE.moved = true;
    xMove(e.clientX, e.clientY);
  }
});
const xUp = () => {
  clearTimeout(XE.timer);
  XE.timer = 0;
  xEnd();
};
S_.addEventListener('pointerup', xUp);
S_.addEventListener('pointercancel', xUp);
// once a tile is picked up, the finger moves the tile instead of scrolling the page
S_.addEventListener(
  'touchmove',
  e => {
    if (XE.drag) e.preventDefault();
  },
  { passive: false },
);
S_.addEventListener('contextmenu', e => {
  if (e.target.closest('.xtile')) e.preventDefault();
});
// in edit mode a tap does not open the screen; the keyboard can move a tile with the arrow keys
S_.addEventListener(
  'click',
  e => {
    if (e.target.closest('#xDone')) {
      xEdit(false);
      return;
    }
    const x = e.target.closest('.xtile');
    if (x && (XE.on || XE.moved)) {
      e.stopImmediatePropagation();
      e.preventDefault();
      XE.moved = false;
    } else if (XE.on && !x && !e.target.closest('.xgrid')) xEdit(false);
  },
  true,
);
S_.addEventListener('keydown', e => {
  const el = e.target.closest?.('.xtile');
  if (!el) return;
  if (!XE.on && (e.key === ' ' || e.key === 'Enter') && e.altKey) {
    e.preventDefault();
    xEdit(true);
    return;
  }
  if (!XE.on) return;
  if (e.key === 'Escape' || e.key === 'Enter') {
    e.preventDefault();
    xEdit(false);
    el.focus();
    return;
  }
  const g = xGrid(),
    ts = [...g.children],
    i = ts.indexOf(el),
    cols = getComputedStyle(g).gridTemplateColumns.split(' ').length;
  const j = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - cols, ArrowDown: i + cols }[e.key];
  if (j == null) return;
  e.preventDefault();
  if (j < 0 || j >= ts.length) return;
  xFlip(g, () => (j > i ? ts[j].after(el) : ts[j].before(el)));
  el.focus();
  localStorage.setItem(XOK, JSON.stringify([...g.children].map(t => t.dataset.x)));
});
