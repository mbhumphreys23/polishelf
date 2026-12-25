// add from a brand's shop. Catalogs are files saved with this page (catalog/*.json, photos in img/c-*.webp);
// shades a shop stops selling stay in its file, marked a:0, so they never drop off this list.
let CAT = null,
  catCache = {},
  pk = { key: null, chip: 'all', q: '', set: null },
  pkStack = ['pkBrands'];
const inShop = (d, p) => (p.cat && d.byId[p.cat]) || d.items.find(i => !i.s && nk(i.n) === nk(p.name)) || null;
// a polish's shop entry {k: brand key, x: item} from the lists loaded so far; undefined while its list is still loading
function shopNow(p) {
  if (!CAT) return undefined;
  const b = CAT.find(x => nk(x.brand) === nk(p.brand));
  if (!b) return null;
  const d = catCache[b.key];
  if (!d) return undefined;
  const x = inShop(d, p);
  return x ? { k: b.key, x } : null;
}
async function shopItem(p) {
  if (!p) return null;
  const b = (await loadIndex()).find(x => nk(x.brand) === nk(p.brand));
  if (!b) return null;
  try {
    const x = inShop(await loadCat(b.key), p);
    return x ? { k: b.key, x } : null;
  } catch (e) {
    console.log('shop item', e);
    return null;
  }
}
async function buyFor(p) {
  if (p?.url) return p.url;
  return (await shopItem(p))?.x.url || null;
}
const showBuy = (el, p, still) => {
  el.hidden = true;
  buyFor(p).then(u => {
    if (u && still()) {
      el.href = u;
      el.hidden = false;
    }
  });
};
// shop lists: each file is fetched once, also when several screens ask at the same moment; a failed one is tried again next time
let idxP = null;
const catP = {};
const getJSON = async u => {
  const r = await fetch(u);
  if (!r.ok) throw new Error('the shop list did not load (' + r.status + ')');
  return r.json();
};
const loadIndex = () =>
  CAT
    ? Promise.resolve(CAT)
    : (idxP ??= getJSON('catalog/index.json')
        .then(j => (CAT = j.brands))
        .catch(e => {
          console.log('catalog index', e);
          return [];
        })
        .finally(() => (idxP = null)));
const loadCat = k =>
  catCache[k]
    ? Promise.resolve(catCache[k])
    : (catP[k] ??= getJSON('catalog/' + k + '.json')
        .then(d => {
          d.key = k;
          d.byId = Object.fromEntries(d.items.map(x => [x.id, x]));
          return (catCache[k] = d);
        })
        .finally(() => delete catP[k]));
// a catalog entry as a polish, ready for the form or the shelf
// a set's collection name; curated bundles (best sellers, mystery, starter kits) aren't a collection
const setColl = x => (/best ?sell|mystery|random|essential|starter|sampler|advent|favou?rite|top \d/i.test(x.n) ? null : x.cn || tc(x.n));
// shop specs read from the description: color families (x.fm) and finishes (x.f); the photo color is the fallback
const shopFams = x => (x.fm || []).filter(k => FAML[k]);
// Holo Taco's toppers are the ones named Taco or Unicorn Skin, but its descriptions don't always say topper
const TOPNAME = /\btaco\b|unicorn skin|^unicorn no\. ?1$|^twilight shimmer$/i;
const shopFins = x => {
  const f = x.f || [];
  return TOPNAME.test(x.n) && !f.includes('topper') && !f.includes('base') ? [...f.slice(0, 3), 'topper'] : f.slice(0, 4);
};
const asPolish = (x, brand) => {
  const c = okHex(x.c || '#ff2e88');
  return {
    name: tc(x.n),
    url: x.url || null,
    brand,
    color: c,
    finishes: x.f?.length ? shopFins(x) : ['creme'],
    families: shopFams(x).length ? shopFams(x) : [famOf(c)],
    img: okImg(x.img) ? x.img : null,
    img2: okImg(x.img2) ? x.img2 : null,
    coll: (x.co || []).join(', ') || null,
    cat: x.id,
  };
};
const cpic = (x, brand, uid) => art(asPolish(x, brand), uid);
const SKK = 'swatchbook-skin',
  skin = () => {
    try {
      return localStorage.getItem(SKK) || '';
    } catch (e) {
      return '';
    }
  };
// the whole-hand photo with light (l) or dark (d) skin, when the shop has one that differs from the usual pick
const tpic = (x, t) =>
  x.ht && typeof x.ht === 'object' && okImg(x.ht[t])
    ? `<img src="${x.ht[t]}" alt="${esc(tc(x.n))} on a hand" loading="lazy" decoding="async">`
    : null;
const xpics = x => (x.x || []).map(s => `<img src="${s}" alt="" loading="lazy" decoding="async">`);
const cpic2 = x => (okImg(x.img2) ? `<img src="${x.img2}" alt="${esc(tc(x.n))} on painted nails">` : null);
// every shade for the open brand, with the bottle you own (if any); owned shades the shop never listed are kept too
function pkItems() {
  const d = catCache[pk.key];
  if (!d) return [];
  const own = all.filter(p => p.brand === d.brand),
    byCat = {},
    byName = {};
  own.forEach(p => {
    if (p.cat) byCat[p.cat] = p;
    byName[nk(p.name)] ??= p;
  });
  const used = new Set();
  const items = d.items.map(x => {
    const o = x.s ? null : byCat[x.id] || byName[nk(x.n)] || null;
    if (o) used.add(o.id);
    return { ...x, own: o };
  });
  own
    .filter(p => !used.has(p.id))
    .forEach(p => items.push({ id: 'own-' + p.id, n: p.name, a: 1, f: fins(p), co: p.coll ? [p.coll] : [], c: p.color, own: p, mine: 1 }));
  const byI = Object.fromEntries(items.map(i => [i.id, i]));
  items.forEach(x => {
    if (x.s) {
      x.mem = (x.m || []).map(id => byI[id]).filter(Boolean);
      x.left = x.mem.filter(m => !m.own).length;
    }
  });
  return items;
}
function pkGo(id) {
  const nxt = $(id),
    prev = $(pkStack[pkStack.length - 1]);
  pkStack.push(id);
  hPush();
  if (id === 'pkShade') shNavSet();
  nxt.getAnimations().forEach(a => a.cancel());
  nxt.hidden = false;
  nxt.inert = false;
  nxt.scrollTop = 0;
  nxt.style.transformOrigin = '50% 0';
  if (prev) {
    origin(prev);
    prev.getAnimations().forEach(a => a.cancel());
    prev.animate(BACK, { duration: reduce ? 1 : DUR, easing: EASE, fill: 'forwards' });
    prev.inert = true;
  }
  nxt.animate(FROM_ABOVE, { duration: reduce ? 1 : DUR, easing: EASE }).onfinish = () => nxt.querySelector('.pkBack')?.focus({ preventScroll: true });
}
function pkPop() {
  if (pkStack.length < 2) {
    closePicker();
    return;
  }
  const top = $(pkStack.pop()),
    pid = pkStack[pkStack.length - 1],
    prev = $(pid);
  hPopped();
  if (pid === 'pkList' && PKBACK) {
    pk = PKBACK;
    PKBACK = null;
    $('pkSetBack').textContent = $('pkShadeBack').textContent = '← ' + $('pkBrand').textContent;
  }
  if (PKOLD.delete(pid)) PKDRAW[pid]();
  origin(top);
  top.getAnimations().forEach(a => a.cancel());
  const an = top.animate(UP_AWAY, { duration: reduce ? 1 : DUR * 0.9, easing: EASE, fill: 'forwards' });
  an.onfinish = () => {
    top.hidden = true;
    an.cancel();
  };
  prev.inert = false;
  origin(prev);
  prev.getAnimations().forEach(a => a.cancel());
  const bk = prev.animate([...BACK].reverse(), { duration: reduce ? 1 : DUR, easing: EASE });
  bk.onfinish = () => (prev.querySelector('.pkBack') || $('pkClose')).focus({ preventScroll: true });
}
async function openPicker(start = 'pkBrands') {
  locEnd(); // choosing bottles for a place stops here
  menuOpen(false);
  lastFocus = document.activeElement;
  const P = $('picker');
  hPush();
  ['pkBrands', 'pkList', 'pkSet', 'pkShade', 'pkNew', 'pkWish'].forEach(i => {
    $(i)
      .getAnimations()
      .forEach(a => a.cancel());
    $(i).hidden = true;
  });
  const b = $(start);
  b.hidden = false;
  b.inert = false;
  b.scrollTop = 0;
  pkStack = [start];
  if (start === 'pkShade') shNavSet();
  P.getAnimations().forEach(a => a.cancel());
  delete P.dataset.closing;
  P.hidden = false;
  if (start === 'pkBrands') {
    $('pkAllQ').value = '';
    drawAll();
    drawBrands();
  }
  appBack();
  tabSync();
  document.body.style.overflow = 'hidden';
  P.animate(FROM_ABOVE, { duration: reduce ? 1 : DUR, easing: EASE }).onfinish = () =>
    $(start).querySelector('.pktop button')?.focus({ preventScroll: true });
  if (start === 'pkNew') {
    drawNew();
    return;
  }
  if (start === 'pkWish') {
    drawWish();
    return;
  }
  await loadIndex();
  drawBrands();
}
function closePicker() {
  const P = $('picker');
  if (P.hidden || P.dataset.closing) return;
  P.dataset.closing = '1';
  hPopped();
  document.body.style.overflow = '';
  if (DIRTY) render();
  appFront();
  const an = P.animate(UP_AWAY, { duration: reduce ? 1 : DUR * 0.9, easing: EASE, fill: 'forwards' });
  an.onfinish = () => {
    P.hidden = true;
    an.cancel();
    delete P.dataset.closing;
    tabSync();
    lastFocus?.focus?.({ preventScroll: true });
  };
}
function drawBrands() {
  const L = CAT || [],
    names = L.map(c => c.brand),
    extra = brandOrder.filter(b => !names.includes(b));
  const mine = b => {
    const n = all.filter(p => p.brand === b).length;
    return n ? ` <em>${n} on your shelf</em>` : '';
  };
  // brands A to Z, the ones added by hand mixed in; "Another brand" stays last
  const rows = [
    ...L.map(c => [
      c.brand,
      `<button class="bbtn" data-k="${esc(c.key)}"><b>${esc(c.brand)}</b><small>${num(c.shades)} colors${c.sets ? ` and ${num(c.sets)} sets` : ''}.${mine(c.brand)}</small><span class="dots" aria-hidden="true">${(c.dots || []).map(d => `<i style="background:${okHex(d)}"></i>`).join('')}</span></button>`,
    ]),
    ...extra.map(b => [b, `<button class="bbtn" data-b="${esc(b)}"><b>${esc(b)}</b><small>Add a color by hand.${mine(b)}</small></button>`]),
  ].sort((a, b) => a[0].localeCompare(b[0]));
  setHTML(
    $('pkBrandList'),
    (CAT
      ? ''
      : idxP
        ? '<p class="lead">Loading brands…</p>'
        : '<p class="lead">Couldn’t load the shop lists. Check your connection. <button data-again>Try again</button></p>') +
      rows.map(r => r[1]).join('') +
      `<button class="bbtn other" data-plates="1"><b>Stamping plates</b><small>Pick the ones you own from Maniology’s list, or add one by hand.</small><span class="dots" aria-hidden="true">+</span></button><button class="bbtn other" data-other="1"><b>Another brand</b><small>Type in the details yourself.</small><span class="dots" aria-hidden="true">+</span></button>`,
  );
}
$('pkBrandList').onclick = e => {
  if (e.target.closest('[data-again]')) {
    loadIndex().then(drawBrands);
    drawBrands();
    return;
  }
  const b = e.target.closest('.bbtn');
  if (!b) return;
  if (b.dataset.plates) return goPlates();
  if (b.dataset.other) {
    openForm(null);
    $('fBrand').value = '';
    preview();
    return;
  }
  if (b.dataset.b) {
    openForm(null, null, { brand: b.dataset.b, color: '#ff2e88' });
    return;
  }
  openBrand(b.dataset.k);
};
async function openBrand(k) {
  const c = (CAT || []).find(x => x.key === k);
  if (!c) return;
  pk = { key: k, chip: 'all', q: '', set: null };
  PKBACK = null;
  $('pkQ').value = '';
  $('pkBrand').textContent = c.brand;
  $('pkSetBack').textContent = '← ' + c.brand;
  $('pkLead').textContent = 'Loading the shop list…';
  $('pkGrid').innerHTML = '';
  $('pkChips').innerHTML = '';
  $('pkSortF').hidden = true;
  $('pkEmpty').hidden = true;
  pkGo('pkList');
  try {
    await loadCat(k);
    if (pk.key === k) drawList();
  } catch (e) {
    $('pkLead').textContent = 'Could not load this brand: ' + (e?.message || e);
  }
}
// what to call a shade that can't be bought: sold out while the shop still lists it, no longer sold once it leaves the shop's list
const goneTxt = (x, d) => (x.last && d?.updated && x.last < d.updated ? 'No longer sold' : 'Sold out');
const CHIPS = [
  ['all', 'All colors'],
  ['new', 'Colors not on my shelf'],
  ['sets', 'Collections and sets'],
  ['gone', 'Sold out'],
];
function drawList() {
  const d = catCache[pk.key];
  if (!d) return;
  const items = pkItems(),
    singles = items.filter(x => !x.s),
    sets = items.filter(x => x.s);
  const test = { all: x => !x.s, new: x => !x.s && !x.own, sets: x => x.s, gone: x => !x.a };
  const cnt = Object.fromEntries(CHIPS.map(([k]) => [k, items.filter(test[k]).length]));
  if (!cnt[pk.chip]) pk.chip = 'all';
  const sold = singles.filter(x => x.a && !x.mine).length,
    owned = singles.filter(x => x.own).length;
  $('pkLead').textContent =
    `${num(sold)} colors for sale now${sets.length ? ` and ${num(sets.length)} collections and sets` : ''}. You have ${num(owned)}. Sold out colors stay on this list.`;
  setHTML(
    $('pkChips'),
    CHIPS.filter(([k]) => cnt[k])
      .map(([k, l]) => `<button aria-pressed="${pk.chip === k}" data-c="${k}">${l}<b>${num(cnt[k])}</b></button>`)
      .join(''),
  );
  // sold out shades are all alike in stock, so that list has nothing to sort
  $('pkSortF').hidden = pk.chip === 'gone';
  $('pkSort').value = S.psort === 'stock' ? 'stock' : 'az';
  const stock = S.psort === 'stock' && pk.chip !== 'gone';
  const hit = finder(pk.q);
  const rank = x => (x.mine ? 2 : x.a ? 0 : 1);
  const l = items
    .filter(
      x =>
        test[pk.chip](x) &&
        (!hit || hit([x.n, ...(x.co || []), x.cn || '', ...(x.f || []).map(f => FINL[f] || f), ...shopFams(x).map(f => FAML[f][1])].join(' '))),
    )
    .sort((a, b) => (stock && rank(a) - rank(b)) || a.n.localeCompare(b.n));
  const RANKS = ['In stock', 'Sold out', 'On your shelf, not in the shop’s list'],
    head = i =>
      stock && (!i || rank(l[i]) !== rank(l[i - 1]))
        ? `<h2 class="pkgh">${RANKS[rank(l[i])]}<small>${num(l.filter(x => rank(x) === rank(l[i])).length)}</small></h2>`
        : '';
  setHTML(
    $('pkGrid'),
    l
      .map((x, i) => {
        const p = x.own || asPolish(x, d.brand),
          pic = x.own ? art(x.own, 'k' + i, 1) : cpic(x, d.brand, 'k' + i);
        const bd = x.s
          ? `<span class="bdg set">${x.left ? `Set of ${x.mem.length}` : 'All on your shelf'}</span>`
          : x.own
            ? `<span class="bdg">On your shelf${(x.own.qty || 1) > 1 ? ' ×' + (x.own.qty | 0) : ''}</span>`
            : '';
        const sub = x.s
          ? `${x.mem.length} colors${x.left && x.left < x.mem.length ? `, ${x.left} new to you` : ''}`
          : x.co?.length
            ? x.co.join(', ')
            : (x.f || [])
                .map(f => FINL[f] || f)
                .slice(0, 2)
                .join(', ');
        return `${head(i)}<button class="card" data-i="${esc(x.id)}" style="--sw:${pcol(p)}" aria-label="${esc(tc(x.n))}${x.s ? ', set' : ''}${x.own ? ', on your shelf' : ''}"><div class="th">${pic}${bd}${x.a ? '' : `<span class="bdg gone">${goneTxt(x, d)}</span>`}</div><div><div class="cn"><i style="background:${pcol(p)}"></i><span>${esc(x.own ? x.own.name : tc(x.n))}</span></div><div class="cb">${esc(sub)}</div></div></button>`;
      })
      .join(''),
  );
  $('pkEmpty').hidden = !!l.length;
  $('pkEmpty').textContent = pk.q ? 'No colors match that. Try another word, or add it by hand from Another brand.' : 'Nothing here yet.';
}
$('pkChips').onclick = e => {
  const b = e.target.closest('button');
  if (b) {
    pk.chip = b.dataset.c;
    drawList();
    $('pkList').scrollTop = 0;
  }
};
// the order is kept for every brand's shop list, and for the next visit
$('pkSort').onchange = e => {
  S.psort = e.target.value;
  keep();
  drawList();
  $('pkList').scrollTop = 0;
};
// open a shade or set from anywhere in Add (search across brands, a scanned barcode)
let PKBACK = null; // the brand list underneath, put back when the shade closes
function pkOpen(k, id) {
  const d = catCache[k],
    x = d.byId[id],
    under = pkStack[pkStack.length - 1];
  PKBACK = under === 'pkList' ? pk : null;
  pk = { key: k, chip: 'all', q: '', set: null };
  if (x.s) {
    pk.set = id;
    $('pkSetBack').textContent = '← Back';
    drawSet();
    pkGo('pkSet');
  } else {
    pk.shade = id;
    $('pkShadeBack').textContent = '← Back';
    drawShade();
    pkGo('pkShade');
  }
}
// search every brand's shades at once
const ALLMAX = 60;
let allT,
  allTurn = 0;
async function drawAll() {
  const q = $('pkAllQ').value.trim(),
    turn = ++allTurn,
    say = t => {
      $('pkAllN').hidden = !t;
      $('pkAllN').textContent = t;
    };
  $('pkBrandList').hidden = !!q;
  if (!q) {
    $('pkAll').hidden = true;
    return say('');
  }
  if ($('pkAll').hidden) say('Searching…');
  const cats = await allCats();
  if (turn !== allTurn) return;
  const hit = finder(q),
    l = [];
  for (const d of cats) {
    const own = all.filter(p => p.brand === d.brand),
      byCat = {},
      byName = {};
    own.forEach(p => {
      if (p.cat) byCat[p.cat] = p;
      byName[nk(p.name)] ??= p;
    });
    d.items.forEach(x => {
      if (hit?.([x.n, d.brand, ...(x.co || []), x.cn || ''].join(' '))) l.push({ d, x, own: x.s ? null : byCat[x.id] || byName[nk(x.n)] || null });
    });
  }
  // names that start with the search first, then single shades before sets
  const w = nk(q),
    rank = ({ x }) => (nk(x.n).startsWith(w) ? 0 : nk(x.n).includes(w) ? 1 : 2) + (x.s ? 0.5 : 0);
  l.sort((a, b) => rank(a) - rank(b) || a.x.n.localeCompare(b.x.n));
  setHTML(
    $('pkAll'),
    l
      .slice(0, ALLMAX)
      .map(({ d, x, own }, i) => {
        const p = own || asPolish(x, d.brand);
        return `<button class="card"${x.s ? ' data-s="1"' : ''} data-k="${esc(d.key)}" data-i="${esc(x.id)}" style="--sw:${pcol(p)}"><div class="th">${own ? art(own, 'al' + i, 1) : cpic(x, d.brand, 'al' + i)}${own ? '<span class="bdg own">On your shelf</span>' : x.s ? '<span class="bdg set">Set</span>' : ''}${x.a ? '' : `<span class="bdg gone">${goneTxt(x, d)}</span>`}</div><div><div class="cn"><i style="background:${pcol(p)}"></i><span>${esc(own ? own.name : tc(x.n))}</span></div><div class="cb">${esc(d.brand)}</div></div></button>`;
      })
      .join(''),
  );
  $('pkAll').hidden = !l.length;
  say(
    !cats.length
      ? 'Couldn’t load the shop lists. Check your connection.'
      : !l.length
        ? 'No colors match that. Clear the search and pick “Another brand” to add it by hand.'
        : l.length > ALLMAX
          ? `Showing ${ALLMAX} of ${num(l.length)} matches. Type more to narrow it down.`
          : `${num(l.length)} match${l.length > 1 ? 'es' : ''}`,
  );
}
$('pkAllQ').oninput = () => {
  clearTimeout(allT);
  allT = setTimeout(drawAll, 150);
};
$('pkAll').onclick = e => {
  const c = e.target.closest('.card');
  if (c) pkOpen(c.dataset.k, c.dataset.i);
};
let pkT;
$('pkQ').oninput = e => {
  clearTimeout(pkT);
  pkT = setTimeout(() => {
    pk.q = e.target.value;
    drawList();
  }, 120);
};
$('pkGrid').onclick = e => {
  const c = e.target.closest('.card');
  if (!c) return;
  const d = catCache[pk.key],
    x = pkItems().find(i => i.id === c.dataset.i);
  if (!x) return;
  if (x.s) {
    pk.set = x.id;
    drawSet();
    pkGo('pkSet');
    return;
  }
  pk.shade = x.id;
  $('pkShadeBack').textContent = '← ' + d.brand;
  drawShade();
  pkGo('pkShade');
};
const shadePics = x => {
  const h = cpic2(x),
    xs = xpics(x),
    t = skin(),
    tp = t ? tpic(x, t) : null;
  if (tp && xs.length) xs[0] = tp;
  return [...(h ? [tp && !xs.length ? tp : h] : []), ...xs];
};
// a shade from the shop, laid out like a polish on your shelf, with Purchase and Add to collection
function drawShade() {
  const d = catCache[pk.key],
    x = pkItems().find(i => i.id === pk.shade);
  if (!d || !x) return;
  const p = x.own || asPolish(x, d.brand),
    c = pcol(p),
    own = !!x.own;
  $('pkShade').style.setProperty('--pc', c);
  galSet($('shHero'), pk.key + '|' + x.id, own ? heroPics(x.own, x.mine ? null : { k: pk.key, x }) : [cpic(x, d.brand, 'sx'), ...shadePics(x)]);
  const co = own ? (x.own.coll ? [x.own.coll] : []) : x.co || [];
  setHTML(
    $('shInfo'),
    `<div class="br">${esc(d.brand)}</div><div class="nmrow"><h2 id="shName">${esc(own ? x.own.name : tc(x.n))}</h2><a class="buy" id="shBuy" target="_blank" rel="noopener"${x.url ? ` href="${esc(x.url)}"` : ' hidden'}>Purchase</a></div>${priceTag(x)}
<div class="palrow"><span class="buys"><button class="addc" id="shAdd"${own ? ' disabled' : ''}>${own ? 'On your shelf ✓' : '+ Add to collection'}</button>${
      own
        ? ''
        : (() => {
            const on = WISH.some(w => w.id === wishId(pk.key, x.id));
            return `<button class="wishb" id="shWish" aria-pressed="${on}">${on ? '♥ On wishlist' : '♡ Wishlist'}</button>`;
          })()
    }</span><div class="chip still"><i style="background:${c}"></i><code><b>${esc(
      fams(p)
        .map(f => FAML[f]?.[1] || f)
        .join(' · '),
    )}</b>${esc(okHex(p.color).toUpperCase())}</code></div></div>
<div class="tags">${co.map(n => `<span>From the ${esc(n)} collection</span>`).join('')}${fins(p)
      .map(f => `<span>${esc(FINL[f] || f)}</span>`)
      .join(
        '',
      )}${x.cv ? `<span>${esc(x.cv)}</span>` : ''}${x.a || (x.pr && goneTxt(x, d) === 'Sold out') ? '' : `<span>${goneTxt(x, d)}</span>`}${own && (x.own.qty || 1) > 1 ? `<span>${x.own.qty | 0} bottles</span>` : ''}</div>
${pairsHTML(p, c, 'button')}`,
  );
  if (own && !x.url) showBuy($('shBuy'), x.own, () => pk.shade === x.id);
}

async function addShade(m, brand, coll, i = 0) {
  const p = asPolish(m, brand);
  const now = Date.now() + i,
    order = Math.max(0, ...all.map(q => q.order || 0)) + 1 + i,
    id =
      (p.brand + '-' + p.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
      '-' +
      now.toString(36);
  await db.doc('polishes/' + id).set({
    name: p.name,
    brand: p.brand,
    color: p.color,
    finishes: p.finishes,
    finish: p.finishes[0],
    families: p.families,
    worn: [],
    qty: 1,
    photo: null,
    img: p.img,
    img2: p.img2,
    coll: coll || p.coll,
    cat: p.cat,
    fav: false,
    order,
    added: now,
  });
  return id;
}
$('shInfo').addEventListener('click', async e => {
  const sg = e.target.closest('.sug[data-id]');
  if (sg) {
    $('detail').classList.add('overpk');
    openDetail(sg.dataset.id);
    const db0 = $('dBack');
    db0.dataset.t ??= db0.innerHTML;
    db0.innerHTML = db0.dataset.t.replace('Back', esc($('shName')?.textContent || 'Back'));
    return;
  }
  const wb = e.target.closest('#shWish');
  if (wb) {
    const d = catCache[pk.key],
      x = d?.byId[pk.shade];
    if (!x) return;
    const id = wishId(pk.key, x.id),
      on = WISH.some(w => w.id === id);
    try {
      if (on) {
        await db.doc('polishes/' + id).delete();
        toast(`Took ${tc(x.n)} off your wishlist.`);
      } else {
        const p = asPolish(x, d.brand);
        await db.doc('polishes/' + id).set({
          wish: true,
          name: p.name,
          brand: p.brand,
          bk: pk.key,
          cat: x.id,
          color: p.color,
          finishes: p.finishes,
          families: p.families,
          url: x.url || null,
          added: Date.now(),
        });
        toast(`Added ${tc(x.n)} to your wishlist.`);
      }
    } catch (err) {
      toast('Could not update the wishlist: ' + (err?.message || err));
    }
    return;
  }
  const b = e.target.closest('#shAdd');
  if (!b || b.disabled) return;
  const d = catCache[pk.key],
    x = d.byId[pk.shade];
  if (!x) return;
  b.disabled = true;
  b.textContent = 'Adding…';
  try {
    const id = await addShade(x, d.brand);
    const wid = wishId(pk.key, x.id);
    if (WISH.some(w => w.id === wid))
      db.doc('polishes/' + wid)
        .delete()
        .catch(() => {});
    b.textContent = '';
    drawShade();
    toast(`Added ${tc(x.n)} to your shelf.`, () => db.doc('polishes/' + id).delete());
  } catch (err) {
    toast('Could not add it: ' + (err?.message || err));
    b.disabled = false;
    b.textContent = '+ Add to collection';
  }
});
function drawSet() {
  const d = catCache[pk.key],
    x = pkItems().find(i => i.id === pk.set);
  if (!x) return;
  setHTML($('setHero'), x.img ? cpic(x, d.brand, 'sh') : '');
  setHTML(
    $('setInfo'),
    `<div class="br">${esc(d.brand)}</div><h2 id="setName">${esc(tc(x.n))}</h2>${x.a ? '' : `<p class="sd">${goneTxt(x, d)} as a set.</p>`}${x.d ? `<p class="sd">${esc(x.d)}${x.d.length >= 140 ? '…' : ''}</p>` : ''}<p class="sn">${setColl(x) ? `Each color is added on its own and noted as part of the ${esc(setColl(x))} collection.` : 'Each color is added on its own.'}</p>
<div class="mem">${x.mem
      .map(
        (m, i) =>
          `<label class="${m.own ? 'is-own' : ''}"><span class="mt">${m.own ? art(m.own, 'm' + i, 1) : cpic(m, d.brand, 'm' + i)}</span><span class="mn"><b>${esc(m.own ? m.own.name : tc(m.n))}</b><small>${
            m.own
              ? 'Already on your shelf'
              : (m.f || [])
                  .map(f => FINL[f] || f)
                  .slice(0, 3)
                  .join(', ') + (m.a ? '' : '. ' + goneTxt(m, d))
          }</small></span><input type="checkbox" value="${esc(m.id)}" ${m.own ? 'disabled' : 'checked'} aria-label="Add ${esc(tc(m.n))}"></label>`,
      )
      .join('')}</div>
<button class="pri" id="setAdd"></button>`,
    true,
  );
  updSet();
}
function updSet() {
  const b = $('setAdd');
  if (!b) return;
  const n = $('setInfo').querySelectorAll('.mem input:checked').length;
  b.disabled = !n;
  b.textContent = n
    ? `Add ${n} polish${n > 1 ? 'es' : ''} to my shelf`
    : $('setInfo').querySelector('.mem input:not(:disabled)')
      ? 'Pick at least one color'
      : 'All of these are on your shelf';
}
$('setInfo').addEventListener('change', updSet);
$('setInfo').addEventListener('click', async e => {
  const b = e.target.closest('#setAdd');
  if (!b || b.disabled) return;
  const d = catCache[pk.key],
    x = d.byId[pk.set],
    ids = [...$('setInfo').querySelectorAll('.mem input:checked')].map(i => i.value);
  b.disabled = true;
  b.textContent = 'Adding…';
  const coll = setColl(x);
  try {
    const made = (await Promise.all(ids.map((id, i) => (d.byId[id] ? addShade(d.byId[id], d.brand, coll, i) : null)))).filter(Boolean);
    toast(`Added ${ids.length} polish${ids.length > 1 ? 'es' : ''} from ${coll || tc(x.n)} to your shelf.`, () =>
      Promise.all(made.map(id => db.doc('polishes/' + id).delete())),
    );
    pkPop();
  } catch (err) {
    toast('Could not add them: ' + (err?.message || err));
    updSet();
  }
});
const PKDRAW = {
  pkBrands: () => {
    drawBrands();
    if ($('pkAllQ').value.trim()) drawAll();
  },
  pkList: () => drawList(),
  pkSet: () => {
    if (!$('setAdd')?.textContent.startsWith('Adding')) drawSet();
  },
  pkNew: () => drawNew(),
  pkWish: () => drawWish(),
  pkShade: () => {
    if ($('shAdd')?.textContent !== 'Adding…') drawShade();
  },
};
let PKOLD = new Set();
function pkRefresh() {
  PKOLD = new Set(pkStack.slice(0, -1));
  PKDRAW[pkStack[pkStack.length - 1]]?.();
}
$('pkClose').onclick = closePicker;
$('giftBtn').onclick = () => giftList();
$('pkNewClose').onclick = closePicker;
$('pkWishClose').onclick = closePicker;
// wishlist: shop shades you want, kept with the collection as {wish:true} entries (never shown on the shelf)
let WB = ''; // the brand picked on the wishlist, '' = all brands
async function drawWish() {
  const turn = (drawWish.n = (drawWish.n || 0) + 1),
    by = {};
  const bc = {};
  WISH.forEach(w => (bc[w.brand] = (bc[w.brand] || 0) + 1));
  const brands = Object.keys(bc);
  if (!bc[WB]) WB = ''; // the last wish of that brand is gone
  const only = WB;
  WISH.filter(w => !only || w.brand === only).forEach(w => (by[w.bk || ''] ??= []).push(w));
  let h = '';
  for (const [k, ws] of Object.entries(by)) {
    let d = null;
    try {
      d = k ? await loadCat(k) : null;
    } catch {}
    h += `<h2>${esc(ws[0].brand)}<small>${ws.length}</small></h2><div class="newgrid">${ws
      .map((w, i) => {
        const x = d?.byId[w.cat],
          o = all.find(p => p.cat === w.cat && p.brand === w.brand);
        return `<button class="card" data-k="${esc(k)}" data-i="${esc(w.cat || '')}" style="--sw:${okHex(w.color)}"><div class="th">${x ? cpic(x, d.brand, 'ws' + k + i) : art(w, 'ws' + k + i)}${o ? '<span class="bdg">On your shelf</span>' : ''}</div><div><div class="cn"><i style="background:${okHex(w.color)}"></i><span>${esc(w.name)}</span></div><div class="cb">${x && !x.a ? goneTxt(x, d) : 'Wished ' + esc(fmtD(ymd(w.added || Date.now())))}</div></div></button>`;
      })
      .join('')}</div>`;
  }
  if (turn !== drawWish.n) return; // a newer redraw is on its way
  setHTML($('wishList'), h);
  setHTML(
    $('wishBrand'),
    [['', `All brands (${WISH.length})`], ...brands.map(b => [b, `${b} (${bc[b]})`])]
      .map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`)
      .join(''),
  );
  $('wishBrand').value = only;
  $('wishBrandF').hidden = brands.length < 2;
  $('giftBtn').hidden = !WISH.length;
  $('wishLead').textContent = WISH.length
    ? `${WISH.length} shade${WISH.length > 1 ? 's' : ''} you'd like to own. Tap one to buy it or add it to your shelf.`
    : 'Nothing here yet. Open a shade under + Add polish or Shop updates and tap ♡ Wishlist.';
}
$('wishBrand').onchange = async e => {
  WB = e.target.value;
  await drawWish();
  $('pkWish').scrollTop = 0;
};
$('wishList').onclick = async e => {
  const c = e.target.closest('.card');
  if (!c || !c.dataset.k) return;
  try {
    await loadCat(c.dataset.k);
  } catch {
    return;
  }
  pk = { key: c.dataset.k, chip: 'all', q: '', set: null, shade: c.dataset.i };
  $('pkShadeBack').textContent = '← Wishlist';
  drawShade();
  pkGo('pkShade');
};
const wishId = (k, id) =>
  'wish-' +
  k +
  '-' +
  String(id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
// shades the shops added recently (each shade keeps the date it first showed up in a weekly check)
const NEWDAYS = 60;
let UPC = 'all',
  UPB = 'all';
async function drawNew() {
  try {
    const L0 = await loadUpdates();
    // brand picker: counts follow the kind chosen; brands A to Z
    const kindOk = u => UPC === 'all' || u.kinds.includes(UPC),
      bc = {};
    L0.filter(kindOk).forEach(u => (bc[u.brand] = (bc[u.brand] || 0) + 1));
    const brands = Object.keys(bc).sort((a, b) => a.localeCompare(b));
    if (UPB !== 'all' && !bc[UPB]) UPB = 'all';
    setHTML(
      $('newBrands'),
      brands.length > 1
        ? [['all', 'All brands', L0.filter(kindOk).length], ...brands.map(b => [b, b, bc[b]])]
            .map(([k, l, n]) => `<button aria-pressed="${UPB === k}" data-b="${esc(k)}">${esc(l)}<b>${num(n)}</b></button>`)
            .join('')
        : '',
    );
    const L = L0.filter(u => UPB === 'all' || u.brand === UPB),
      cnt = { all: L.length };
    L.forEach(u => u.kinds.forEach(k => (cnt[k] = (cnt[k] || 0) + 1)));
    if (UPC !== 'all' && !cnt[UPC]) UPC = 'all';
    setHTML(
      $('newChips'),
      [['all', 'Everything'], ...UPK]
        .filter(([k]) => cnt[k])
        .map(([k, l]) => `<button aria-pressed="${UPC === k}" data-c="${k}">${l}<b>${num(cnt[k])}</b></button>`)
        .join(''),
    );
    const sh = L.filter(kindOk),
      by = {};
    sh.forEach(u => (by[u.brand] ??= []).push(u));
    let h = '';
    for (const [brand, l] of Object.entries(by).sort((a, b) => a[0].localeCompare(b[0]))) {
      const k = l[0].k,
        own = all.filter(p => p.brand === brand),
        mine = x => own.find(p => p.cat === x.id || nk(p.name) === nk(x.n));
      h += `<h2>${esc(brand)}<small>${l.length}</small></h2><div class="newgrid">${l
        .map(({ x, kinds }, i) => {
          const ks = UPC === 'all' ? kinds : [UPC, ...kinds.filter(z => z !== UPC)];
          const o = mine(x),
            p = o || asPolish(x, brand);
          return `<button class="card" data-k="${esc(k)}" data-i="${esc(x.id)}" style="--sw:${pcol(p)}" aria-label="${esc(tc(x.n))}, ${esc(UPL[ks[0]])}${o ? ', on your shelf' : ''}"><div class="th">${o ? art(o, 'nw' + k + i, 1) : cpic(x, brand, 'nw' + k + i)}<span class="ukind k-${ks[0]}">${esc(UPL[ks[0]])}</span>${o ? '<span class="bdg own">On your shelf</span>' : ''}</div><div><div class="cn"><i style="background:${pcol(p)}"></i><span>${esc(tc(x.n))}</span></div><div class="cb">${esc(updLine(x, ks))}</div></div></button>`;
        })
        .join('')}</div>`;
    }
    setHTML($('newList'), h);
    $('newLead').textContent = L.length
      ? `What changed in your brands' shops: new shades and restocks from the last ${NEWDAYS} days, plus sales and retiring shades now. The shop lists are checked every night.`
      : 'No changes in the shops lately. The shop lists are checked every night, and new shades, sales and restocks show up here.';
  } catch (e) {
    $('newLead').textContent = 'Could not check the shop lists: ' + (e?.message || e);
  }
}
$('newChips').onclick = e => {
  const b = e.target.closest('[data-c]');
  if (!b) return;
  UPC = b.dataset.c;
  drawNew();
  $('pkNew').scrollTop = 0;
};
$('newBrands').onclick = e => {
  const b = e.target.closest('[data-b]');
  if (!b) return;
  UPB = b.dataset.b;
  drawNew();
  $('pkNew').scrollTop = 0;
};
$('newList').onclick = e => {
  const c = e.target.closest('.card');
  if (!c) return;
  const d = catCache[c.dataset.k];
  if (!d) return;
  pk = { key: c.dataset.k, chip: 'all', q: '', set: null, shade: c.dataset.i };
  $('pkShadeBack').textContent = '← Shop updates';
  drawShade();
  pkGo('pkShade');
};
// back to top inside a brand's shop list
const pkTopTick = () => $('pkTop').classList.toggle('on', pkStack[pkStack.length - 1] === 'pkList' && $('pkList').scrollTop > 700);
$('pkList').addEventListener('scroll', pkTopTick, { passive: true });
$('picker').addEventListener('click', () => setTimeout(pkTopTick, 60));
$('pkTop').onclick = () => {
  $('pkList').scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  $('pkQ').focus({ preventScroll: true });
};
$('picker').addEventListener('click', e => {
  if (e.target.closest('.pkBack')) pkPop();
});

// ---------- gift list ----------
async function giftList() {
  if (!WISH.length) {
    toast('Your wishlist is empty.');
    return;
  }
  const cats = await allCats();
  const lines = WISH.map(w => {
    const d = cats.find(c => c.key === w.bk || nk(c.brand) === nk(w.brand)),
      x = d && (d.byId[w.cat] || d.items.find(i => nk(i.n) === nk(w.name)));
    return `• ${w.name} by ${w.brand}${x?.pr ? `, ${money(x.pr)}` : ''}${x?.url || w.url ? `\n  ${x?.url || w.url}` : ''}`;
  });
  const text = `Nail polish I'd love:\n\n${lines.join('\n')}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: 'My nail polish wishlist', text });
      return;
    }
  } catch (e) {
    if (e?.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Gift list copied. Paste it into a text or email.');
    return;
  } catch {}
  saveFile(new Blob([text], { type: 'text/plain' }), 'wishlist.txt');
  toast('Gift list saved as a text file.');
}
