// ===== v21: rails home, bottom bar, explore screens, settings =====
const CHEV = '<svg class="chev" viewBox="0 0 9 14" aria-hidden="true"><path d="M2 2l5 5-5 5"/></svg>';
const lt = c => lum(c) > 0.45;
const tintBg = p => `color-mix(in srgb,${pcol(p)} 24%,var(--card))`;
const lastWorn = p => worn(p)[0] || '';
const daysSince = s => {
  const [y, m, d] = s.split('-').map(Number),
    t = new Date();
  return Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(y, m - 1, d)) / 864e5);
};
const railItem = (p, sub, uid) =>
  `<button class="ri" data-id="${esc(p.id)}" aria-label="${esc(p.name)}, ${esc(sub)}"><div class="ph full" style="background:${hasPic(p) ? 'var(--well)' : tintBg(p)}">${art(p, uid, 1)}</div><b><i class="cd" style="background:${pcol(p)}"></i>${esc(p.name)}</b><small>${esc(sub)}</small></button>`;
// new shop shades for the home rail, loaded once per visit
let NEWS = null,
  newsBusy = false,
  newsFail = false;
// shop changes worth knowing about, newest first: new shades, back in stock, on sale, retiring, sold out
const UPK = [
  ['new', 'New'],
  ['back', 'Back in stock'],
  ['sale', 'On sale'],
  ['rt', 'Retiring'],
  ['off', 'Sold out'],
];
const UPL = Object.fromEntries(UPK);
function updKinds(x, base, cut) {
  const k = [];
  if (x.s) return k;
  if (x.cr ? x.rel >= cut && x.cr >= new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10) : x.first && x.first > base && x.first >= cut)
    k.push('new');
  if (x.a && x.back && x.back >= cut) k.push('back');
  if (x.a && x.cp) k.push('sale');
  if (x.a && x.rt) k.push('rt');
  if (!x.a && x.off && x.off >= cut) k.push('off');
  return k;
}
const updDate = (x, kinds) => (kinds[0] === 'new' ? (x.cr ? x.rel : x.first) : kinds[0] === 'back' ? x.back : kinds[0] === 'off' ? x.off : '');
const updLine = (x, kinds) => {
  const k = kinds[0];
  return k === 'new'
    ? 'New ' + fmtD(x.cr ? x.rel : x.first)
    : k === 'back'
      ? 'Back ' + fmtD(x.back)
      : k === 'sale'
        ? `On sale ${money(x.pr)}, was ${money(x.cp)}`
        : k === 'rt'
          ? 'Retiring, last chance'
          : 'Sold out ' + fmtD(x.off);
};
let UPD = null; // worked out once per visit
const loadUpdates = () =>
  (UPD ??= (async () => {
    const out = [];
    const cats = await allCats(),
      cut = ymd(Date.now() - NEWDAYS * 864e5);
    if (!cats.length) throw new Error('check your connection');
    for (const d of cats) {
      const base = d.items.reduce((m, x) => (x.first && x.first < m ? x.first : m), '9999');
      d.items.forEach(x => {
        const kinds = updKinds(x, base, cut);
        if (kinds.length) out.push({ k: d.key, brand: d.brand, x, kinds, date: updDate(x, kinds) });
      });
    }
    const pri = { new: 0, back: 1, rt: 2, sale: 3, off: 4 };
    return out.sort((a, b) => pri[a.kinds[0]] - pri[b.kinds[0]] || (b.date || '').localeCompare(a.date || '') || a.x.n.localeCompare(b.x.n));
  })().catch(e => {
    UPD = null;
    throw e;
  }));
async function loadNews() {
  if (NEWS || newsBusy) return;
  newsBusy = true;
  newsFail = false;
  try {
    NEWS = await loadUpdates();
  } catch (e) {
    console.log('news', e);
    newsFail = true;
  }
  newsBusy = false;
  if (!COLL && !SCR) drawHome();
}
addEventListener('online', () => {
  if (newsFail) {
    newsFail = false;
    if (!COLL && !SCR) drawHome();
  }
});
const shopTile = (k, brand, x, uid) => {
  const own = all.find(p => p.brand === brand && (p.cat === x.id || nk(p.name) === nk(x.n)));
  return { h: own ? art(own, uid, 1) : cpic(x, brand, uid), own };
};
function openShade(k, id, back) {
  loadCat(k)
    .then(() => {
      pk = { key: k, chip: 'all', q: '', set: null, shade: id };
      $('pkShadeBack').textContent = '← ' + back;
      drawShade();
      openPicker('pkShade');
    })
    .catch(e => toast('Could not open that shade: ' + (e?.message || e)));
}
function drawHome() {
  if (!all.length) {
    setHTML($('home'), `<div class="none">${noneYet()}</div>`);
    return;
  }
  let h = '';
  const ws = all.filter(p => worn(p).length).sort((a, b) => lastWorn(b).localeCompare(lastWorn(a)));
  const on = ws[0] && daysSince(lastWorn(ws[0])) <= 10 ? ws[0] : null;
  let nowH = '';
  if (on) {
    const n = daysSince(lastWorn(on)),
      c = pcol(on);
    nowH = `<button class="now" data-id="${esc(on.id)}" style="--tc:${c}"><span class="sw">${art(on, 'hn')}</span><span class="nt"><span class="k">${n === 0 ? 'On your nails since today' : 'On your nails, day ' + (n + 1)}</span><b>${esc(on.name)}</b><small>${esc(on.brand)}, ${esc((FINL[fins(on)[0]] || fins(on)[0]).toLowerCase())}</small></span><span class="days" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span></button>`;
  }
  h = nowH + todayHTML() + h;
  if (ALERTS === null || alertsOld) loadAlerts();
  if (ALERTS?.length) {
    const n = ALERTS.length;
    h += `<button class="acard" data-scr="alerts"><span class="bell"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/></svg></span><span><b>${n} shop alert${n > 1 ? 's' : ''}</b><small>${esc([...new Set(ALERTS.map(a => a.t))].map(x => ({ sale: 'On sale', back: 'Back in stock', rt: 'Retiring', off: 'Sold out' })[x]).join(', '))}</small></span>${CHEV}</button>`;
  }
  const rail = (id, title, more, items) =>
    `<div class="rh"><h3 id="${id}">${title}</h3>${more || ''}</div><div class="rail" role="list" aria-labelledby="${id}">${items}</div>`;
  const qd = queued();
  if (qd.length)
    h += rail(
      'rQueue',
      'Up next',
      '<button data-go="queue">See all</button>',
      qd
        .slice(0, 14)
        .map((p, i) => railItem(p, 'Added ' + ago(ymd(p.queue)), 'rq' + i))
        .join(''),
    );
  const jb = ws.slice(on ? 1 : 0, 13);
  if (jb.length)
    h += rail('rJump', 'Jump back in', '<button data-go="used">See all</button>', jb.map((p, i) => railItem(p, ago(lastWorn(p)), 'rj' + i)).join(''));
  const favs = all.filter(p => p.fav).sort((a, b) => cmp(rainbow(a), rainbow(b)));
  if (favs.length)
    h += rail(
      'rFav',
      'Favorites',
      '<button data-go="favorites">See all</button>',
      favs
        .slice(0, 20)
        .map((p, i) => railItem(p, p.brand, 'rf' + i))
        .join(''),
    );
  // never worn first, then the longest since last worn; shuffled a little each day so it stays fresh
  const r = seed(today()),
    dust = all
      .map(p => [lastWorn(p) ? daysSince(lastWorn(p)) : 1e5, r(), p])
      .filter(a => a[0] >= 45)
      .sort((a, b) => (b[0] >= 1e5) - (a[0] >= 1e5) || a[1] - b[1])
      .map(a => a[2]);
  h += rail(
    'rDust',
    ws.length ? 'Gathering dust' : 'Never worn yet',
    dust.length && dust.length < all.length
      ? `<button data-go="unworn">${num(dust.length)} waiting</button>`
      : '<button data-go="unworn">See all</button>',
    dust
      .slice(0, 14)
      .map((p, i) => railItem(p, lastWorn(p) ? 'Since ' + fmtD(lastWorn(p)) : 'Never worn', 'rd' + i))
      .join('') || '<p class="empty">You have worn everything lately. Nice.</p>',
  );
  let nh = '';
  if (NEWS)
    nh =
      NEWS.slice(0, 14)
        .map(({ k, brand, x, kinds }, i) => {
          const t = shopTile(k, brand, x, 'rn' + i);
          return `<button class="ri" data-k="${esc(k)}" data-i="${esc(x.id)}" aria-label="${esc(tc(x.n))}, ${esc(brand)}"><div class="ph full" style="background:var(--well)">${t.h}<span class="ukind k-${kinds[0]}">${esc(UPL[kinds[0]])}</span></div><b>${esc(tc(x.n))}</b><small>${t.own ? 'On your shelf' : esc(brand)}</small></button>`;
        })
        .join('') || '<p class="empty">No changes in the shops lately. Shop lists are checked every night.</p>';
  else if (newsFail) nh = '<p class="empty">Couldn’t reach the shop lists. They’ll load when you’re back online.</p>';
  else {
    nh = '<p class="empty">Checking the shops…</p>';
    loadNews();
  }
  h += rail('rNew', 'Shop updates', '<button data-go="newp">See all</button>', nh);
  const hm = $('home');
  if (DRAWN.get(hm) === h) return;
  const keepX = {};
  hm.querySelectorAll('.moods,.rail').forEach(el => {
    if (el.scrollLeft) keepX[el.getAttribute('aria-labelledby') || 'moods'] = el.scrollLeft;
  });
  setHTML(hm, h);
  watchPick();
  hm.querySelectorAll('.moods,.rail').forEach(el => {
    const x = keepX[el.getAttribute('aria-labelledby') || 'moods'];
    if (x) el.scrollLeft = x;
  });
}
// Today's pick: a word in the name is never split. The name shrinks until its longest word fits beside the photo.
function fitPick() {
  const h = $('home').querySelector('.pick h3');
  if (!h || !h.clientWidth) return;
  h.style.fontSize = '';
  const wide = Math.max(...[...h.querySelectorAll('span')].map(s => s.offsetWidth));
  if (wide > h.clientWidth) h.style.fontSize = Math.floor(((parseFloat(getComputedStyle(h).fontSize) * (h.clientWidth - 1)) / wide) * 10) / 10 + 'px';
}
// the words are watched too, because a font that loads late or a new theme changes their width
const pickSize = new ResizeObserver(fitPick);
function watchPick() {
  pickSize.disconnect();
  $('home')
    .querySelectorAll('.pick .pt, .pick h3 span')
    .forEach(el => pickSize.observe(el));
  fitPick();
}
$('home').addEventListener(
  'click',
  e => {
    const mb = e.target.closest('[data-mood]');
    if (mb) {
      e.stopImmediatePropagation();
      const k = mb.dataset.mood;
      MOOD = MOOD === k ? null : k;
      POTDN = 0;
      drawHome();
      const pk = $('home').querySelector('.pick');
      if (pk && !reduce)
        pk.animate(
          [
            { transform: 'translateY(10px) scale(.97)', opacity: 0.4 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 380, easing: EASE },
        );
      $('home').querySelector(`[data-mood="${k}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (e.target.closest('[data-roll]')) {
      e.stopImmediatePropagation();
      POTDN++;
      drawHome();
      const k = $('home').querySelector('.pick');
      if (k && !reduce)
        k.animate(
          [
            { transform: 'rotate(-1.5deg) scale(.96)', opacity: 0.4 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 420, easing: EASE },
        );
      $('home').querySelector('[data-roll]')?.focus({ preventScroll: true });
      return;
    }
    const w = e.target.closest('[data-wear]');
    if (w) {
      e.stopImmediatePropagation();
      const p = byId[w.dataset.wear];
      if (p)
        upd(p.id, { worn: [...new Set([...worn(p), today()])].sort(), ...(p.queue ? { queue: null } : {}) })?.then(() =>
          toast(`Wearing ${p.name} today.`),
        );
      return;
    }
    const q = e.target.closest('[data-q]');
    if (q) {
      e.stopImmediatePropagation();
      const p = byId[q.dataset.q];
      if (p) upd(p.id, { queue: p.queue ? null : Date.now() });
      return;
    }
    const s = e.target.closest('[data-scr]');
    if (s) {
      e.stopImmediatePropagation();
      showScr(s.dataset.scr);
    }
  },
  true,
);
$('home').onclick = e => {
  if (addFirst(e)) return;
  const g = e.target.closest('[data-go]');
  if (g) {
    const v = g.dataset.go;
    if (v === 'newp') {
      openPicker('pkNew');
      return;
    }
    S.view = v;
    S.group = 'All';
    S.q = '';
    keep();
    showColl(true);
    return;
  }
  const b = e.target.closest('[data-id]');
  if (b) {
    openDetail(b.dataset.id);
    return;
  }
  const s = e.target.closest('[data-k]');
  if (s) openShade(s.dataset.k, s.dataset.i, 'Home');
};

// ---------- polish of the day + color challenge ----------
let POTDN = 0,
  MOOD = null; // shuffles and mood chosen this visit
const SPARK = ['holo', 'flake', 'glitter', 'shimmer', 'multichrome', 'magnetic', 'metallic', 'reflective'];
const MOODS = [
  ['sparkly', 'Sparkly', 'A sparkly pick', p => fins(p).some(f => SPARK.includes(f))],
  [
    'bold',
    'Bold',
    'A bold pick',
    p => {
      const [, Sa, L] = hsl(pcol(p));
      return Sa > 0.6 && L > 0.3 && L < 0.62;
    },
  ],
  [
    'soft',
    'Soft',
    'A soft pick',
    p => {
      const [, , L] = hsl(pcol(p));
      return L > 0.68 || fams(p).includes('light');
    },
  ],
  [
    'cozy',
    'Cozy',
    'A cozy pick',
    p => {
      const [H, Sa, L] = hsl(pcol(p));
      return ((H < 45 || H > 340) && L < 0.55 && Sa > 0.15) || fams(p)[0] === 'neutral';
    },
  ],
  [
    'moody',
    'Moody',
    'A moody pick',
    p => {
      const [, , L] = hsl(pcol(p));
      return L < 0.28 || fams(p)[0] === 'dark';
    },
  ],
  [
    'fresh',
    'Fresh',
    'A fresh pick',
    p => {
      const [H, Sa, L] = hsl(pcol(p));
      return H >= 60 && H <= 200 && Sa > 0.3 && L > 0.35;
    },
  ],
  ['unworn', 'Never worn', 'A first-time pick', p => !worn(p).length],
];
function potd() {
  let pool = all.filter(hasPic);
  const m = MOOD && MOODS.find(x => x[0] === MOOD);
  if (m) {
    const f = pool.filter(m[3]);
    if (f.length) pool = f;
  }
  if (!pool.length) return null;
  const r = seed('potd' + today() + (MOOD || '') + (POTDN ? '~' + POTDN : ''));
  return pool[Math.floor(r() * pool.length)];
}
let POTDF = {};
function potdFact(p) {
  const w = worn(p),
    f = fins(p)[0],
    n = all.filter(x => fins(x).includes(f)).length;
  const facts = [
    w.length ? `You've worn it ${w.length} time${w.length > 1 ? 's' : ''}, last ${ago(w[0])}.` : "You haven't worn this one yet.",
    `One of ${n} ${(FINL[f] || f).toLowerCase()} polishes on your shelf.`,
  ];
  if (POTDF[p.id]) facts.unshift(POTDF[p.id]);
  else if (POTDF[p.id] === undefined) {
    POTDF[p.id] = null;
    shopItem(p).then(r => {
      const d = r?.x?.d;
      if (d) {
        const s = d.split(/(?<=[.!?])\s/)[0].trim();
        if (s.length > 12) {
          POTDF[p.id] = `${p.brand} says: “${s.length > 110 ? s.slice(0, 108) + '…' : s}”`;
          if (!COLL && !SCR) drawHome();
        }
      }
    });
  }
  return facts[0];
}
const CHAL = [
  r => {
    const fs = FAM.map(f => f[0]).filter(f => all.filter(p => fams(p).includes(f) && !worn(p).length).length >= 2);
    if (!fs.length) return null;
    const f = fs[Math.floor(r() * fs.length)];
    return {
      t: `Wear a ${FAML[f][1].toLowerCase().replace(/s( &.*)?$/, '')} you've never worn`,
      c: all.filter(p => fams(p).includes(f) && !worn(p).length),
    };
  },
  r => {
    const fs = ['holo', 'magnetic', 'jelly', 'flake', 'multichrome', 'thermal', 'shimmer', 'metallic'].filter(
      f => all.filter(p => fins(p).includes(f)).length >= 3,
    );
    if (!fs.length) return null;
    const f = fs[Math.floor(r() * fs.length)];
    return {
      t: `${FINL[f]} week: wear one you haven't tried lately`,
      c: all.filter(p => fins(p).includes(f)).sort((a, b) => (worn(a)[0] || '').localeCompare(worn(b)[0] || '')),
    };
  },
  r => {
    const b = brandOrder[Math.floor(r() * brandOrder.length)];
    if (!b) return null;
    return { t: `Show ${b} some love`, c: all.filter(p => p.brand === b).sort((a, c) => (worn(a)[0] || '').localeCompare(worn(c)[0] || '')) };
  },
  () => ({ t: 'Go bold: your brightest unworn shade', c: all.filter(p => !worn(p).length).sort((a, b) => hsl(pcol(b))[1] - hsl(pcol(a))[1]) }),
  () => {
    const t = all.filter(isTopper);
    return t.length ? { t: 'Layer it: wear a topper over a dark base', c: t } : null;
  },
];
function challenge() {
  const wk = weekKey(),
    r = seed('chal' + wk);
  let c = null;
  for (let i = 0; i < 8 && !c; i++) c = CHAL[Math.floor(r() * CHAL.length)](r);
  if (!c || !c.c.length) return null;
  const r2 = seed('chalpick' + wk),
    pool = c.c.slice(0, Math.max(6, Math.min(c.c.length, 12))),
    picks = [];
  while (picks.length < 3 && pool.length) picks.push(pool.splice(Math.floor(r2() * pool.length), 1)[0]);
  const done = c.c.find(p => worn(p).some(d => d >= wk));
  return { ...c, picks, done };
}
function todayHTML() {
  const p = potd(),
    ch = challenge();
  if (!p && !ch) return '';
  let h = '';
  if (p) {
    const c = pcol(p),
      light = lt(c),
      hr = new Date().getHours(),
      f = fins(p)[0],
      wt = worn(p).includes(today());
    const md = MOOD && MOODS.find(x => x[0] === MOOD);
    h += `<div class="moods" role="group" aria-label="Pick by mood"><span>In the mood for</span>${MOODS.map(([k, l]) => `<button data-mood="${k}" aria-pressed="${MOOD === k}">${l}</button>`).join('')}</div>`;
    h += `<div class="duo"><div class="pick${light ? ' lt' : ''}" style="--tc:${c};--tc2:${mix(c, light ? '#ffffff' : '#000000', 0.38)}"><div class="pt"><span class="k">${md ? md[2] : hr >= 17 || hr < 5 ? 'Tonight’s pick' : 'Today’s pick'}</span><h3><button data-id="${esc(p.id)}">${p.name
      .trim()
      .split(/\s+/)
      .map(w => `<span>${esc(w)}</span>`)
      .join(' ')}</button></h3><small>${esc(p.brand)}, ${esc((FINL[f] || f).toLowerCase())}</small><p>${esc(potdFact(p))}</p></div>
    <button class="pp" data-id="${esc(p.id)}" aria-label="Open ${esc(p.name)}">${art(p, 'pd')}</button>
    <div class="tb"><button data-wear="${esc(p.id)}"${wt ? ' disabled' : ''}>${wt ? 'Wearing it ✓' : 'Wear it today'}</button><button data-q="${esc(p.id)}">${p.queue ? '✓ Up next' : '+ Up next'}</button><button class="roll" data-roll aria-label="Show me another polish" title="Show me another"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="8.5" cy="8.5" r="1.4"/><circle cx="15.5" cy="15.5" r="1.4"/><circle cx="15.5" cy="8.5" r="1.4"/><circle cx="8.5" cy="15.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/></svg></button></div></div>`;
  }
  if (!p) h += '<div class="duo">';
  if (ch)
    h += `<div class="chal"><div class="ch1"><span class="k">This week’s challenge</span><b>${esc(ch.t)}</b>${ch.done ? `<p class="done">Done with ${esc(ch.done.name)} ✓</p>` : '<p>Wear one of these before Sunday. Tap “Used it today” on it and it counts.</p>'}</div><div class="cp">${ch.picks.map(x => `<button data-id="${esc(x.id)}" aria-label="${esc(x.name)}"><span class="cx">${art(x, 'cp' + x.id, 1)}</span><small>${esc(x.name)}</small></button>`).join('')}</div></div>`;
  h += '</div>' + spectrumHTML();
  return h;
}
// the whole collection as one ribbon of color, plus a few plain facts about it
function spectrumHTML() {
  if (all.length < 6) return '';
  const ord = [...all].sort((a, b) => cmp(rainbow(a), rainbow(b)));
  const cnt = arr => {
    const m = {};
    arr.forEach(k => (m[k] = (m[k] || 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  };
  const fam = cnt(all.map(p => fams(p)[0]))[0],
    fin = cnt(all.flatMap(p => fins(p)).filter(f => !['creme', 'base', 'topper', 'stamping'].includes(f)))[0],
    nw = all.filter(p => !worn(p).length).length;
  const facts = [
    fam && `Mostly ${esc(FAML[fam[0]][1].replace(/ &.*/, '').toLowerCase())}, ${fam[1]} of them.`,
    fin && `${esc(FINL[fin[0]])} is your thing, with ${fin[1]} bottles.`,
    nw
      ? nw === all.length
        ? 'None worn yet, so everything is fair game.'
        : `${nw} still waiting for their first wear.`
      : 'Every one of them has been worn. Impressive.',
  ].filter(Boolean);
  return `<div class="spec"><div class="rh"><h3 id="rSpec">Your vault in color</h3><button data-go="palettes">By color</button></div><button class="rib" data-go="palettes" aria-label="See your polishes by color">${ord.map(p => `<i style="background:${pcol(p)}"></i>`).join('')}</button><p>${facts.join(' ')}</p></div>`;
}
