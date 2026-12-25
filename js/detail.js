// ---------- up next ----------
const queued = () => all.filter(p => p.queue).sort((a, b) => a.queue - b.queue);

// ---------- topper matchmaker + stamping pairs ----------
function bestBases(top, n = 6) {
  const [th, ts, tl] = hsl(pcol(top));
  return all
    .filter(p => p.id !== top.id && !isTopper(p) && !fins(p).includes('base'))
    .map(p => {
      const [h, s, l] = hsl(pcol(p)),
        f = fins(p);
      let sc = (1 - l) * 1.4; // flakes and glitter show best over deeper shades
      if (s > 0.15 && ts > 0.15) {
        const d = hueD(h, th);
        sc += d < 50 ? 0.8 - d / 70 : d > 140 ? 0.6 : 0;
      }
      if (tl > 0.6 && l > 0.6) sc -= 1;
      if (f.includes('creme') || f.includes('jelly')) sc += 0.3;
      if (f.includes('holo') || f.includes('glitter')) sc -= 0.3;
      return [sc, p];
    })
    .sort((a, b) => b[0] - a[0])
    .slice(0, n)
    .map(a => a[1]);
}
function bestToppers(base, n = 6) {
  const [bh, , bl] = hsl(pcol(base));
  return all
    .filter(p => p.id !== base.id && isTopper(p))
    .map(p => {
      const [h, s, l] = hsl(pcol(p));
      let sc = Math.abs(l - bl) * 1.5;
      if (s > 0.15) sc += hueD(h, bh) < 50 ? 0.6 : hueD(h, bh) > 140 ? 0.5 : 0;
      return [sc, p];
    })
    .sort((a, b) => b[0] - a[0])
    .slice(0, n)
    .map(a => a[1]);
}
function stampBases(st, n = 6) {
  const [, , sl] = hsl(pcol(st));
  return all
    .filter(p => p.id !== st.id && !isStamp(p) && !isTopper(p))
    .map(p => {
      const [, , l] = hsl(pcol(p)),
        f = fins(p);
      let sc = Math.abs(l - sl) * 2;
      if (f.includes('creme')) sc += 0.4;
      if (f.includes('glitter') || f.includes('flake')) sc -= 0.5;
      return [sc, p];
    })
    .sort((a, b) => b[0] - a[0])
    .slice(0, n)
    .map(a => a[1]);
}
const sugRow = (title, sub, list, tag = 'sb') =>
  list.length
    ? `<div class="pg xtra"><div class="pgh"><div><b>${esc(title)}</b><small>${esc(sub)}</small></div></div><div class="sugs">${list.map((x, i) => `<button class="sug" data-id="${esc(x.id)}"><div class="th">${art(x, tag + i, 1)}</div><b>${esc(x.name)}</b><span>${esc(x.brand)}</span></button>`).join('')}</div></div>`
    : '';
const MLOOK = ['Cat eye', 'Line', 'Galaxy', 'Velvet', 'Half moon', 'Other'];
// extra sections on a polish's page: up next, topper bases, stamping bases + notes, magnet notes
function detailExtras(p) {
  let h = '';
  if (isTopper(p)) h += sugRow('Best bases for this topper', 'Deeper shades in a matching or opposite color show it off', bestBases(p), 'tb');
  if (isStamp(p)) {
    const s = p.stamp || {};
    h +=
      sugRow('Stamp it over', 'Bases with strong contrast, so the design stands out', stampBases(p), 'stb') +
      `<div class="notes" data-k="stamp"><h4>Stamping notes</h4><label>Plates that worked<input data-f="plate" value="${esc(s.plate || '')}" placeholder="e.g. Maniology m412, Clear Jelly Stamper"></label><label>Notes<textarea data-f="note" rows="2" placeholder="e.g. Needs a quick scrape, works best over creme">${esc(s.note || '')}</textarea></label></div>`;
  }
  if (fins(p).includes('magnetic')) {
    const m = p.mag || {};
    h += `<div class="notes" data-k="mag"><h4>Magnet notes</h4><p>Save what gave you the look you liked.</p><label>Look<select data-f="look"><option value="">Pick a look</option>${MLOOK.map(o => `<option${m.look === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label><label>Magnet<input data-f="magnet" value="${esc(m.magnet || '')}" placeholder="e.g. Double-ended cat eye magnet"></label><label>How<textarea data-f="how" rows="2" placeholder="e.g. Hold 5 seconds at a 45° angle, then cure">${esc(m.how || '')}</textarea></label></div>`;
  }
  return h;
}
let NOTED = null;
$('info').addEventListener('change', e => {
  const f = e.target.closest('.notes [data-f]');
  if (!f) return;
  NOTED = cur; // saving a note must not redraw the box you are moving to
  const box = f.closest('.notes'),
    p = byId[cur];
  if (!p) return;
  const o = { ...(p[box.dataset.k] || {}) };
  box.querySelectorAll('[data-f]').forEach(i => (o[i.dataset.f] = i.value.trim()));
  upd(p.id, { [box.dataset.k]: o })?.then(() => toast('Saved.'));
});
$('info').addEventListener('click', e => {
  const q = e.target.closest('#aQueue');
  if (!q) return;
  const p = byId[cur];
  if (!p) return;
  upd(p.id, { queue: p.queue ? null : Date.now() })?.then(() => toast(p.queue ? 'Taken off Up next.' : 'Added to Up next.'));
});

// pairing
function pairs(p) {
  const [h, s, l] = hsl(pcol(p)),
    pool = all.filter(x => x.id !== p.id),
    used = new Set([p.id]);
  const pick = (fn, n = 3) => {
    const r = pool
      .filter(x => !used.has(x.id))
      .map(x => [fn(x), x])
      .filter(a => a[0] < 1e8)
      .sort((a, b) => a[0] - b[0])
      .slice(0, n)
      .map(a => a[1]);
    r.forEach(x => used.add(x.id));
    return r;
  };
  const hd = (a, b) => {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  };
  const near = (t, lt) => x => {
    const [H, Sa, L] = hsl(pcol(x));
    return Sa < 0.18 || L < 0.1 ? 1e9 : hd(H, t) / 25 + Math.abs(L - lt) * 2 + (1 - Sa);
  };
  const toppers = pick(x => {
    const f = fins(x);
    return f.includes('topper') || (f.includes('flake') && f.includes('jelly'))
      ? hd(hsl(pcol(x))[0], h) / 90 + (f.includes('topper') ? 0 : 0.6)
      : 1e9;
  }, 3);
  if (s < 0.18 || l < 0.12 || l > 0.9) {
    const g = [
      {
        t: 'Pop of color',
        d: 'A bright accent lifts a neutral',
        it: pick(x => {
          const [H, Sa, L] = hsl(pcol(x));
          return Sa < 0.35 ? 1e9 : (1 - Sa) * 3 + Math.abs(L - 0.5);
        }, 3),
      },
      {
        t: 'Tonal',
        d: 'Same quiet mood, a step lighter or darker',
        it: pick(x => {
          const [, Sa, L] = hsl(pcol(x));
          return Sa > 0.25 ? 1e9 : Math.abs(Math.abs(L - l) - 0.2) * 4;
        }, 3),
      },
    ];
    if (toppers.length) g.push({ t: 'Layer a topper', d: 'Flakes or sparkle over the top', it: toppers });
    return g.filter(x => x.it.length);
  }
  const g = [
    { t: 'Complementary', d: 'Opposite on the color wheel, for contrast', it: pick(near((h + 180) % 360, l)) },
    {
      t: 'Analogous',
      d: 'Next-door shades for a gradient or skittle',
      it: pick(x => Math.min(near((h + 30) % 360, l)(x), near((h + 330) % 360, l)(x))),
    },
    {
      t: 'Triadic',
      d: 'Three evenly spaced hues, bold and balanced',
      it: pick(x => Math.min(near((h + 120) % 360, l)(x), near((h + 240) % 360, l)(x))),
    },
    {
      t: 'Neutral partner',
      d: 'Grounds it for an accent-nail look',
      it: pick(x => {
        const [, Sa, L] = hsl(pcol(x));
        return Sa > 0.22 ? 1e9 : Math.abs(L - (l > 0.5 ? 0.2 : 0.8)) * 3;
      }, 3),
    },
  ];
  if (toppers.length) g.push({ t: 'Layer a topper', d: 'Flakes or sparkle over the top', it: toppers });
  return g.filter(x => x.it.length);
}
const mani = (c, a) => {
  const nails = [c, c, a[0] || c, c, a[1] || a[0] || c],
    xs = [4, 26, 48, 70, 92],
    hs = [38, 46, 50, 46, 36];
  return `<svg class="mani" width="118" height="56" viewBox="0 0 118 56" aria-hidden="true">${nails.map((col, i) => `<rect x="${xs[i]}" y="${56 - hs[i]}" width="20" height="${hs[i]}" rx="10" fill="${okHex(col)}" stroke="rgba(0,0,0,.18)"/><rect x="${xs[i] + 5}" y="${60 - hs[i]}" width="4" height="${hs[i] * 0.45}" rx="2" fill="#fff" opacity=".35"/>`).join('')}</svg>`;
};

// detail
let cur = null,
  heroBusy = null,
  heroMsg = '';
let toastTm;
// the button says Undo unless it does something else (label)
const toast = (t, undo, label) => {
  $('toastT').textContent = t;
  $('toastU').hidden = !undo;
  $('toastU').textContent = label || 'Undo';
  $('toastU').onclick = async () => {
    hideToast();
    try {
      await undo();
    } catch (e) {
      console.log(e);
    }
  };
  $('toast').classList.add('on');
  clearTimeout(toastTm);
  toastTm = setTimeout(hideToast, undo ? 12000 : 5000);
};
const hideToast = () => $('toast').classList.remove('on');
$('toastX').onclick = hideToast;
const loadImg = f =>
  new Promise((ok, no) => {
    const u = URL.createObjectURL(f),
      i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = u;
  });
const shrink = (img, max) =>
  new Promise(ok => {
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)),
      c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => ok(b), 'image/jpeg', 0.85);
  });
// local fallback: dominant colour that differs from the background (sampled at the corners)
function localColor(img) {
  const N = 64,
    c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, N, N);
  const d = x.getImageData(0, 0, N, N).data,
    px = (i, j) => {
      const k = (j * N + i) * 4;
      return [d[k], d[k + 1], d[k + 2]];
    };
  const bg = [px(1, 1), px(N - 2, 1), px(1, N - 2), px(N - 2, N - 2)].reduce((a, b) => a.map((v, i) => v + b[i] / 4), [0, 0, 0]);
  const bins = {};
  for (let j = Math.floor(N * 0.15); j < N * 0.95; j++)
    for (let i = Math.floor(N * 0.15); i < N * 0.85; i++) {
      const [r, g, b] = px(i, j);
      if (Math.hypot(r - bg[0], g - bg[1], b - bg[2]) < 40) continue;
      const h = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''),
        [, Sa, L] = hsl(h),
        w = 0.3 + Sa * (1 - Math.abs(2 * L - 1)),
        key = [r, g, b].map(v => v >> 5).join();
      bins[key] ||= bins[key] = { n: 0, r: 0, g: 0, b: 0 };
      const B = bins[key];
      B.n += w;
      B.r += r * w;
      B.g += g * w;
      B.b += b * w;
    }
  const best = Object.values(bins).sort((a, b) => b.n - a.n)[0];
  if (!best) return null;
  return (
    '#' +
    [best.r, best.g, best.b]
      .map(v =>
        Math.round(v / best.n)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
async function newPhoto(file) {
  const p = byId[cur];
  if (!p || !file) return;
  const id = p.id,
    before = {
      photo: p.photo ?? null,
      color: p.color,
      own: p.own ?? null,
      okC: p.okC ?? null,
      families: p.families ?? null,
      finishes: p.finishes ?? null,
      finish: p.finish ?? null,
    };
  const busy = m => {
    heroBusy = id;
    heroMsg = m;
    if (cur === id) {
      $('hero').classList.add('busy');
      const c = $('hero').querySelector('.hcap');
      if (c) c.textContent = m;
    }
  };
  try {
    busy('Saving photo…');
    const img = await loadImg(file);
    const up = await assets.upload(file);
    busy('Reading the color…');
    const color = localColor(img),
      ch = { photo: up.id };
    const mine = revC(p); // colors you reviewed stay as you set them
    if (color && !mine) {
      ch.color = color;
      ch.own = null;
      ch.families = [famOf(color)];
      ch.okC = false; // read by the app, so it waits for a review
    }
    heroBusy = null;
    await db.doc('polishes/' + id).update(ch);
    toast(
      mine
        ? 'New photo saved. Kept the colors you reviewed.'
        : color
          ? 'New photo saved. Updated the color and palette from it.'
          : 'New photo saved.',
      () => db.doc('polishes/' + id).update(before),
    );
  } catch (e) {
    heroBusy = null;
    if (cur === id && byId[id]) fillDetail(byId[id]);
    toast('Could not update the photo: ' + (e?.message || e));
  }
}
// two photos (bottle, then in hand): either arrow just flips to the other one
const pic2 = p => (psrc(p.photo) ? null : okImg(p.img2) ? `<img src="${p.img2}" alt="${esc(p.name)} on painted nails">` : null);
// photo gallery: photos side by side, swipe or tap the arrows; the dots show which one is up
const gallery = sl =>
  `<div class="hstrip">${sl.map(x => `<div class="hp">${x}</div>`).join('')}</div><button class="hsw l" aria-label="Previous photo"${sl.length < 2 ? ' hidden' : ''}>‹</button><button class="hsw r" aria-label="Next photo"${sl.length < 2 ? ' hidden' : ''}>›</button><span class="hdots" aria-hidden="true"${sl.length < 2 ? ' hidden' : ''}>${sl.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</span>`;
const galReal = s => [...s.children].filter(c => !c.classList.contains('cl'));
const galCur = el => {
  const s = el.querySelector('.hstrip');
  if (!s || !s.clientWidth) return 0;
  const n = galReal(s).length,
    i = Math.round(s.scrollLeft / s.clientWidth);
  return s.querySelector('.hp.cl') ? (((i - 1) % n) + n) % n : i;
};
function galLoop(el, cur = 0) {
  const s = el.querySelector('.hstrip');
  if (!s) return;
  s.querySelectorAll('.hp.cl').forEach(c => c.remove());
  const r = [...s.children];
  if (r.length > 1) {
    const a = r[r.length - 1].cloneNode(true),
      b = r[0].cloneNode(true);
    [a, b].forEach(c => {
      c.classList.add('cl');
      c.setAttribute('aria-hidden', 'true');
    });
    s.prepend(a);
    s.append(b);
  }
  const off = r.length > 1 ? cur + 1 : cur;
  let t = 0;
  const go = () => {
    if (!s.clientWidth) {
      if (++t < 60) requestAnimationFrame(go);
      return;
    }
    s.scrollLeft = off * s.clientWidth;
    galDots(el);
  };
  go();
}
function galFix(s) {
  const w = s.clientWidth;
  if (!w || !s.querySelector('.hp.cl')) return;
  const n = s.children.length,
    i = Math.round(s.scrollLeft / w);
  if (Math.abs(s.scrollLeft - i * w) > 2) return;
  if (i <= 0) s.scrollLeft = (n - 2) * w;
  else if (i >= n - 1) s.scrollLeft = w;
}
// a finger lands while the photos are still gliding past either end: go to the same spot at the other end first,
// so quick swipes never run out of photos
function galWrap(s) {
  const w = s.clientWidth;
  if (!w || !s.querySelector('.hp.cl')) return;
  const n = s.children.length - 2;
  if (s.scrollLeft > n * w + 2) s.scrollLeft -= n * w;
  else if (s.scrollLeft < w - 2) s.scrollLeft += n * w;
}
function galAdd(el, ex) {
  const s = el.querySelector('.hstrip');
  if (!s || !ex.length) return;
  const cur = galCur(el);
  s.querySelectorAll('.hp.cl').forEach(c => c.remove());
  s.insertAdjacentHTML('beforeend', ex.map(x => `<div class="hp">${x}</div>`).join(''));
  el.querySelector('.hdots').insertAdjacentHTML('beforeend', ex.map(() => '<i></i>').join(''));
  el.querySelectorAll('.hsw,.hdots').forEach(q => (q.hidden = false));
  galLoop(el, cur);
}
// show these photos. The same ones again: leave the gallery alone, so it stays on the photo you were looking at.
function galSet(el, id, sl, extra = '') {
  const was = el._sl;
  if (was && el._id === id && was.length <= sl.length && was.every((x, i) => x === sl[i])) {
    if (sl.length > was.length) galAdd(el, sl.slice(was.length));
  } else {
    el.innerHTML = gallery(sl) + extra;
    galLoop(el);
  }
  el._sl = sl;
  el._id = id;
  lbxSync(el);
}
function galStep(el, d) {
  const s = el.querySelector('.hstrip');
  if (!s || !s.clientWidth) return;
  galWrap(s);
  const i = Math.round(s.scrollLeft / s.clientWidth);
  s.scrollTo({ left: (i + d) * s.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
}
const galDots = el => {
  const s = el.querySelector('.hstrip'),
    dd = el.querySelector('.hdots');
  if (!s || !dd) return;
  const i = galCur(el);
  [...dd.children].forEach((q, j) => q.classList.toggle('on', j === i));
};
['hero', 'shHero', 'lbxI'].forEach(id => {
  const el = $(id),
    fix = e => {
      const s = e.target.closest?.('.hstrip');
      if (s) galFix(s);
    };
  el.addEventListener(
    'scroll',
    e => {
      galDots(el);
      const s = e.target.closest?.('.hstrip');
      if (s) {
        clearTimeout(s._ft);
        s._ft = setTimeout(() => galFix(s), 140);
      }
    },
    { capture: true, passive: true },
  );
  el.addEventListener('scrollend', fix, { capture: true, passive: true });
  el.addEventListener(
    'touchstart',
    e => {
      const s = e.touches.length === 1 && e.target.closest?.('.hstrip');
      if (s) galWrap(s);
    },
    { passive: true },
  );
});
['hero', 'shHero', 'lbxI'].forEach(id =>
  $(id).addEventListener('click', e => {
    const a = e.target.closest('.hsw');
    if (a) {
      e.stopPropagation();
      galStep($(id), a.classList.contains('l') ? -1 : 1);
    } else if (id !== 'lbxI' && e.target.closest('.hp')) lbxHero($(id));
  }),
);
['hero', 'shHero'].forEach(id =>
  $(id).addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target === $(id)) lbxHero($(id));
  }),
);

$('heroFile').onchange = e => newPhoto(e.target.files[0]);
// finishes and colors the app filled in wait here until you say they're right or change them
const reviewHTML = p => {
  const f = revF(p),
    c = revC(p);
  if (f && c) return '<p class="rvok">✓ Finishes and colors reviewed</p>';
  const row = (k, l, ok) =>
    `<div><b>${l}</b>${ok ? '<span>✓ Reviewed</span>' : `<button data-rvc="${k}" aria-label="Change ${l.toLowerCase()}">Change</button><button class="ok" data-rv="${k}" aria-label="${l} look right">Looks right</button>`}</div>`;
  return `<div class="rv" role="group" aria-label="Review the details"><p>Filled in for you. Do these look right?</p>${row('okF', 'Finishes', f)}${row('okC', 'Colors', c)}</div>`;
};
const pairsHTML = (p, c, tag) => {
  const gs = pairs(p);
  return gs.length
    ? `<div class="pairs"><h3>Pairs well with</h3><p>From your own collection, chosen by color.</p>${gs.map(g => `<div class="pg"><div class="pgh"><div><b>${esc(g.t)}</b><small>${esc(g.d)}</small></div>${mani(c, g.it.map(pcol))}</div><div class="sugs">${g.it.map((x, i) => `<${tag} class="sug" data-id="${esc(x.id)}"><div class="th">${art(x, 's' + tag[0] + g.t.length + i, 1)}</div><b>${esc(x.name)}</b><span>${esc(x.brand)}</span></${tag}>`).join('')}</div></div>`).join('')}</div>`
    : '';
};
// the photos of a polish: its own first, then the shop's extra ones (r = its shop entry, once the lists are loaded)
function heroPics(p, r) {
  const two = pic2(p),
    sl = two ? [art(p, 'h'), two] : [art(p, 'h')];
  if (!r) return sl;
  const xs = xpics(r.x),
    t = skin(),
    tp = t ? tpic(r.x, t) : null;
  if (tp) {
    if (xs.length) xs[0] = tp;
    else if (sl[1] && !p.photo && !p.shop2) sl[1] = tp;
  }
  return [...sl, ...xs];
}
function fillDetail(p) {
  const r = shopNow(p);
  if (r === undefined)
    shopItem(p).then(() => {
      if (cur === p.id && shopNow(p) !== undefined) fillDetail(byId[p.id] || p);
    });
  cur = p.id;
  const c = pcol(p),
    buy = p.url || r?.x.url;
  $('detail').style.setProperty('--pc', c);
  galSet($('hero'), p.id, heroPics(p, r), '<span class="hcap"></span>');
  $('hero').classList.toggle('busy', heroBusy === p.id);
  $('hero').querySelector('.hcap').textContent = heroBusy === p.id ? heroMsg : '';
  setHTML(
    $('info'),
    `<div class="br">${esc(p.brand)}</div><div class="nmrow"><h2 id="dName">${esc(p.name)}</h2><a class="buy" id="aBuy" target="_blank" rel="noopener"${buy ? ` href="${esc(buy)}"` : ' hidden'}>Purchase</a></div>
<div class="palrow"><button class="chip" id="aPal" aria-label="Change color palette"><i style="background:${c}"></i><code><b>${esc(
      fams(p)
        .map(f => FAML[f]?.[1] || f)
        .join(' · '),
    )}</b>${esc(okHex(p.color).toUpperCase())}<small>Change palette</small></code></button><button class="chk" id="aCheck"${hasPic(p) ? '' : ' hidden'}>Check color</button></div>
<div class="tags">${p.coll ? `<span>From the ${esc(p.coll)} collection</span>` : ''}${fins(p)
      .map(f => `<span>${esc(FINL[f] || f)}</span>`)
      .join(
        '',
      )}${(p.qty || 1) > 1 ? `<span>${p.qty | 0} bottles</span>` : ''}${r?.x.cv && !r.x.s ? `<span class="cv">${esc(r.x.cv)}</span>` : ''}</div>
${locHTML(p)}
${reviewHTML(p)}
<div class="acts"><button id="aFav" class="${p.fav ? 'on' : ''}" aria-pressed="${!!p.fav}">${p.fav ? '♥ Favorite' : '♡ Favorite'}</button><button id="aQueue" class="${p.queue ? 'on' : ''}" aria-pressed="${!!p.queue}">${p.queue ? '✓ Up next' : '+ Up next'}</button>${fins(p).includes('base') ? '' : '<button id="aTry">Try it on</button>'}<button id="aEdit">Edit</button><button id="aPhoto">Change photo</button></div>
${!hasPic(p) ? `<a class="find" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(p.brand + ' ' + p.name + ' nail polish')}" target="_blank" rel="noopener">Find a photo on the brand's site ↗</a>` : ''}
${(() => {
  const w = worn(p);
  return `<div class="worn"><div class="wtop"><span class="wct"><b>${num(w.length)}</b>${w.length === 1 ? 'use' : 'uses'}</span><div><h4>${w.length ? `Last used ${esc(ago(w[0]))}` : 'Not used yet'}</h4><p>${w.length ? `Most recently ${esc(fmtD(w[0]))}.` : 'Mark it when you wear it to keep count.'}</p></div></div><div class="wrow"><button class="pri" id="aWorn"${w.includes(today()) ? ' disabled' : ''}>${w.includes(today()) ? 'Used today ✓' : 'Used it today'}</button><input type="date" id="wDate" max="${today()}" aria-label="Pick another date"><button id="aWornD">Add date</button></div>${dyStrip(p)}<button class="wmani" id="aMani">+ Add mani photos and notes</button>${
    w.length
      ? `<div class="dates">${w
          .slice(0, 12)
          .map(
            d =>
              `<span><button class="dl" data-mdate="${d}" aria-label="Open the mani from ${esc(fmtD(d))}">${esc(fmtD(d))}</button><button data-d="${d}" aria-label="Remove ${esc(fmtD(d))}">×</button></span>`,
          )
          .join('')}${w.length > 12 ? `<span style="padding-right:12px">+${w.length - 12} more</span>` : ''}</div>`
      : ''
  }</div>`;
})()}
${detailExtras(p)}${pairsHTML(p, c, 'button')}`,
  );
}
$('info').addEventListener('click', e => {
  const s = e.target.closest('.sug');
  if (s) {
    swap(s.dataset.id);
    return;
  }
  const p = byId[cur];
  if (!p) return;
  if (e.target.closest('#aEdit')) openForm(p);
  if (e.target.closest('#aPal')) openForm(p);
  const rv = e.target.closest('[data-rv]');
  if (rv) {
    const k = rv.dataset.rv;
    upd(p.id, { [k]: true })?.then(() => toast(k === 'okF' ? 'Finishes reviewed.' : 'Colors reviewed.', () => upd(p.id, { [k]: false })));
  }
  const rc = e.target.closest('[data-rvc]');
  if (rc) {
    openForm(p);
    const at = $(rc.dataset.rvc === 'okF' ? 'fins' : 'famBox');
    // openForm scrolls to the top on the next frame, so go to the right part after that
    requestAnimationFrame(() => requestAnimationFrame(() => at.scrollIntoView({ block: 'center' })));
  }
  if (e.target.closest('#aCheck')) cpOpen(p);
  if (e.target.closest('#aTry')) tryOn(p.id);
  const setW = w => {
    const nw = [...new Set(w)].sort();
    return upd(p.id, { worn: nw, ...(p.queue && nw.includes(today()) ? { queue: null } : {}) });
  };
  if (e.target.closest('#aWorn')) setW([...worn(p), today()])?.then(() => dyWore(p.id));
  if (e.target.closest('#aMani')) {
    const v = $('wDate').value;
    dyOpen(dyFor(/^\d{4}-\d\d-\d\d$/.test(v) && v <= today() ? v : today(), p.id));
  }
  const md = e.target.closest('[data-mdate]');
  if (md) dyOpen(dyFor(md.dataset.mdate, p.id));
  const mp = e.target.closest('[data-dypic]');
  if (mp) dyPic(mp);
  if (e.target.closest('#aWornD')) {
    const v = $('wDate').value;
    if (/^\d{4}-\d\d-\d\d$/.test(v) && v <= today()) setW([...worn(p), v]);
  }
  const rm = e.target.closest('.dates button[data-d]');
  if (rm) dyDrop(p.id, rm.dataset.d);
  if (e.target.closest('#aPhoto')) {
    $('heroFile').value = '';
    $('heroFile').click();
  }
  if (e.target.closest('#aFav')) upd(p.id, { fav: !p.fav });
});
// moving between polishes: next fades in from above while the current one sinks back; previous plays it in reverse
function swap(id, dir = 1, off = null) {
  const p = byId[id];
  if (!p) return;
  const d = $('detail'),
    w = d.querySelector('.dwrap');
  if (off != null) {
    sideSwap(d, dir, off, () => fillDetail(p));
    return;
  }
  if (reduce) {
    fillDetail(p);
    d.scrollTo({ top: 0 });
    return;
  }
  w.getAnimations().forEach(a => a.cancel());
  w.style.transformOrigin = `50% ${d.scrollTop + innerHeight * 0.45}px`;
  const out = dir < 0 ? { opacity: 0, transform: 'translateY(-56px) scale(1.04)' } : { opacity: 0, transform: 'scale(.92)' };
  w.animate([{ opacity: 1, transform: 'none' }, out], { duration: 220, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).onfinish = () => {
    fillDetail(p);
    d.scrollTo({ top: 0 });
    w.style.transformOrigin = '50% 0';
    w.getAnimations().forEach(a => a.cancel());
    w.animate(
      [
        out.transform.startsWith('scale') ? { opacity: 0, transform: 'translateY(-56px) scale(1.04)' } : { opacity: 0, transform: 'scale(.92)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 440, easing: EASE },
    );
  };
}
function step(d) {
  const l = detList(),
    i = l.indexOf(cur);
  if (i < 0) return;
  swap(l[(i + d + l.length) % l.length], d);
}
// a swipe slides the old one off to the side and the new one in from the other
let sideBusy = false;
function sideSwap(box, dir, off, fill) {
  const w = box.querySelector('.dwrap');
  w.getAnimations().forEach(a => a.cancel());
  if (reduce) {
    fill();
    box.scrollTo({ top: 0 });
    return;
  }
  sideBusy = true;
  w.animate(
    [
      { opacity: 1, transform: `translateX(${off}px)` },
      { opacity: 0, transform: `translateX(${-dir * 60}%)` },
    ],
    { duration: 170, easing: 'cubic-bezier(.4,0,.8,.4)', fill: 'forwards' },
  ).onfinish = () => {
    sideBusy = false;
    fill();
    box.scrollTo({ top: 0 });
    w.getAnimations().forEach(a => a.cancel());
    w.animate(
      [
        { opacity: 0, transform: `translateX(${dir * 60}%)` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 380, easing: EASE },
    );
  };
}
// next and previous follow the list the polish was opened from: the Collection as it is sorted and filtered, a row on Home,
// the shades in a shop list, the wishlist. The list is read when the polish opens, so adding or un-favoriting doesn't shuffle it.
let TAPPED = null,
  DETNAV = [],
  SHNAV = [];
document.addEventListener(
  'click',
  e => {
    TAPPED = e.target;
  },
  true,
);
function rowOf(sel, key, want) {
  // the smallest block around the tapped item that holds more than one
  const at = TAPPED?.closest?.(sel);
  if (!at || key(at) !== want) return [];
  for (let b = at.parentElement; b && !['home', 'app', 'picker', 'detail'].includes(b.id); b = b.parentElement) {
    const l = [...new Set([...b.querySelectorAll(sel)].map(key))];
    if (l.length > 1) return l;
  }
  return [];
}
function detNavSet(id) {
  const c = shown.map(p => p.id);
  DETNAV = COLL && !SCR && $('picker').hidden && c.includes(id) ? c : rowOf('[data-id]', e => e.dataset.id, id);
}
function detList() {
  for (const l of [DETNAV.filter(i => byId[i]), shown.map(p => p.id)]) if (l.includes(cur)) return l;
  return all.map(p => p.id);
}
const shKey = (k, i) => k + '|' + i;
function shNavSet() {
  const under = pkStack[pkStack.length - 2],
    me = shKey(pk.key, pk.shade);
  if (under === 'pkList' && PKBACK && PKBACK.key !== pk.key)
    SHNAV = []; // a scanned shade of another brand
  else if (under === 'pkList') {
    const sets = new Set(
      pkItems()
        .filter(x => x.s)
        .map(x => x.id),
    );
    SHNAV = [...$('pkGrid').querySelectorAll('.card')].filter(c => !sets.has(c.dataset.i)).map(c => shKey(pk.key, c.dataset.i));
  } else if (under === 'pkWish' || under === 'pkNew' || (under === 'pkBrands' && !$('pkAll').hidden))
    SHNAV = [...$(under).querySelectorAll('.card[data-k][data-i]')]
      .filter(c => c.dataset.k && c.dataset.i && !c.dataset.s)
      .map(c => shKey(c.dataset.k, c.dataset.i));
  else SHNAV = rowOf('[data-k][data-i]', e => shKey(e.dataset.k, e.dataset.i), me);
  SHNAV = [...new Set(SHNAV)];
  if (!SHNAV.includes(me)) SHNAV = [];
}
function shStep(d, off) {
  const n = SHNAV[SHNAV.indexOf(shKey(pk.key, pk.shade)) + d];
  if (!n) return;
  const j = n.indexOf('|'),
    k = n.slice(0, j),
    id = n.slice(j + 1);
  loadCat(k)
    .then(() =>
      sideSwap($('pkShade'), d, off, () => {
        pk.key = k;
        pk.shade = id;
        drawShade();
      }),
    )
    .catch(e => {
      $('lbxI')
        .getAnimations()
        .forEach(a => a.cancel());
      toast('Could not open that shade: ' + (e?.message || e));
    });
}
$('dPrev').onclick = () => step(-1);
$('dNext').onclick = () => step(1);
const EASE = 'cubic-bezier(.22,.8,.24,1)',
  DUR = 480;
const BACK = [
  { opacity: 1, transform: 'none' },
  { opacity: 0.25, transform: 'scale(.92)' },
];
const FROM_ABOVE = [
  { opacity: 0, transform: 'translateY(-56px) scale(1.04)' },
  { opacity: 1, transform: 'none' },
];
const UP_AWAY = [...FROM_ABOVE].reverse();
let appAnim = null,
  lastFocus = null;
const origin = el => {
  el.style.transformOrigin = `50% ${(el === $('app') ? scrollY : el.scrollTop) + innerHeight * 0.45}px`;
};
// the shelf sinks back behind a screen opening on top of it
function appBack() {
  const a = $('app');
  origin(a);
  appAnim?.cancel();
  appAnim = a.animate(BACK, { duration: reduce ? 1 : DUR, easing: EASE, fill: 'forwards' });
  a.inert = true;
}
// and comes forward again when that screen leaves
function appFront() {
  const a = $('app');
  a.inert = false;
  origin(a);
  const an = a.animate([...BACK].reverse(), { duration: reduce ? 1 : DUR, easing: EASE, fill: 'forwards' });
  appAnim?.cancel();
  appAnim = an;
  an.onfinish = () => {
    if (appAnim === an) {
      an.cancel();
      appAnim = null;
    }
  };
}
function openDetail(id) {
  const p = byId[id];
  if (!p) return;
  lastFocus = document.activeElement;
  menuOpen(false);
  hPush();
  detNavSet(id);
  fillDetail(p);
  const d = $('detail');
  d.getAnimations().forEach(a => a.cancel());
  delete d.dataset.closing;
  d.hidden = false;
  d.scrollTop = 0;
  d.style.transformOrigin = '50% 0';
  appBack();
  document.body.style.overflow = 'hidden';
  d.animate(FROM_ABOVE, { duration: reduce ? 1 : DUR, easing: EASE }).onfinish = () => $('dBack').focus({ preventScroll: true });
  requestAnimationFrame(() => d.classList.add('ready'));
}
function closeDetail() {
  const d = $('detail');
  if (d.hidden || d.dataset.closing) return;
  d.dataset.closing = '1';
  hPopped();
  if (DIRTY || COLL) render(); // stay in the view, color and search you were in, even if this polish no longer fits it
  document.body.style.overflow = $('detail').classList.contains('overpk') && !$('picker').hidden ? 'hidden' : '';
  const target = !COLL ? null : $('grid').querySelector(`.lr[data-id="${CSS.escape(cur)}"]`);
  if (target) {
    const r = target.getBoundingClientRect();
    if (r.top < 90 || r.bottom > innerHeight - 90) scrollTo({ top: scrollY + r.top - (innerHeight - r.height) / 2, behavior: 'instant' });
    target.classList.add('hit');
    setTimeout(() => target.classList.remove('hit'), 1800);
  }
  appFront();
  d.style.transformOrigin = '50% ' + (d.scrollTop + innerHeight * 0.45) + 'px';
  const an = d.animate(UP_AWAY, { duration: reduce ? 1 : DUR * 0.9, easing: EASE, fill: 'forwards' });
  an.onfinish = () => {
    d.hidden = true;
    if (d.classList.contains('overpk') && $('dBack').dataset.t) $('dBack').innerHTML = $('dBack').dataset.t;
    d.classList.remove('overpk');
    an.cancel();
    d.classList.remove('ready');
    delete d.dataset.closing;
    (target || lastFocus)?.focus?.({ preventScroll: true });
  };
}
$('dBack').onclick = closeDetail;
{
  let was = false;
  $('detail').addEventListener(
    'scroll',
    () => {
      const o = $('detail').scrollTop > 30;
      if (o !== was) $('detail').classList.toggle('scrolled', (was = o));
    },
    { passive: true },
  );
}
addEventListener('keydown', e => {
  if (lbxOn()) {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d && galReal($('lbxI').firstElementChild).length > 1) galStep($('lbxI'), d);
    return;
  }
  if ($('dlg').open || $('detail').hidden || !$('cpick').hidden || e.target.closest?.('input,textarea,select')) return;
  if (e.key === 'ArrowRight') step(1);
  if (e.key === 'ArrowLeft') step(-1);
});
