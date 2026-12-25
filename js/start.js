// ---------- keep the open screen across a refresh ----------
const NAVK = 'swatchbook-nav';
let navDone = false;
function navSave() {
  if (!navDone) return;
  try {
    const P = $('picker'),
      pick = !P.hidden && !P.dataset.closing,
      d = $('detail'),
      det = !d.hidden && !d.dataset.closing;
    const top = pick ? $(pkStack[pkStack.length - 1]) : null;
    sessionStorage.setItem(
      NAVK,
      JSON.stringify({
        coll: COLL,
        scr: SCR,
        up: SCRUP,
        y: scrollY,
        det: det ? cur : null,
        dy: det ? d.scrollTop : 0,
        pk: pick
          ? {
              stack: [...pkStack],
              key: pk.key,
              set: pk.set,
              shade: pk.shade,
              wb: WB,
              back: $('pkShadeBack').textContent.replace(/^← /, ''),
              y: top ? top.scrollTop : 0,
            }
          : null,
        t: Date.now(),
      }),
    );
  } catch {}
}
addEventListener('pagehide', navSave);
addEventListener('beforeunload', navSave);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') navSave();
});
async function navRestore() {
  if (navDone) return;
  navDone = true;
  let n;
  try {
    n = JSON.parse(sessionStorage.getItem(NAVK) || 'null');
  } catch {}
  if (!n || Date.now() - (n.t || 0) > 864e5) return;
  try {
    if (n.coll) showColl(true);
    if (n.up && n.scr !== n.up) showScr(n.up);
    if (n.scr) showScr(n.scr);
    requestAnimationFrame(() => scrollTo({ top: n.y || 0, behavior: 'instant' }));
    if (n.det && byId[n.det]) {
      openDetail(n.det);
      requestAnimationFrame(() => {
        $('detail').scrollTop = n.dy || 0;
      });
    }
    const p = n.pk;
    if (!p || !p.stack?.length) return;
    const S0 = p.stack[0];
    WB = p.wb || '';
    if (S0 === 'pkShade') {
      if (p.key && p.shade) openShade(p.key, p.shade, p.back || 'Back');
      return;
    }
    await openPicker(S0);
    if (p.stack.length < 2)
      return setTimeout(() => {
        $(S0).scrollTop = p.y || 0;
      }, 50);
    if (p.stack[1] === 'pkList' && p.key) {
      await loadIndex();
      await openBrand(p.key);
    }
    const last = p.stack[p.stack.length - 1];
    if (last === 'pkSet' && p.set) {
      pk.set = p.set;
      drawSet();
      pkGo('pkSet');
    } else if (last === 'pkShade' && p.shade) {
      await loadCat(p.key);
      pk.shade = p.shade;
      $('pkShadeBack').textContent = '← ' + (p.back || 'Back');
      drawShade();
      pkGo('pkShade');
    }
    setTimeout(() => {
      $(last).scrollTop = p.y || 0;
    }, 120);
  } catch (e) {
    console.warn('nav restore', e);
  }
}

$('scr').addEventListener(
  'click',
  e => {
    const x = e.target.closest('.xtile');
    if (x) {
      e.stopImmediatePropagation();
      showScr(x.dataset.x);
    }
  },
  true,
);

// one-time photo updates for shelf polishes (Dec 2026: Maniology hand photos). Never touches your own photos.
const PHOTOFIX = {
  'cirque-colors-acai-jelly': 'img/cirque-colors-acai-jelly-h.webp',
  'cirque-colors-amour-propre': 'img/cirque-colors-amour-propre-h.webp',
  'cirque-colors-anchors-away': 'img/cirque-colors-anchors-away-h.webp',
  'cirque-colors-belladonna': 'img/cirque-colors-belladonna-h.webp',
  'cirque-colors-berry-jelly': 'img/cirque-colors-berry-jelly-h.webp',
  'cirque-colors-bisou-bisou': 'img/cirque-colors-bisou-bisou-h.webp',
  'cirque-colors-blushing-queens': 'img/cirque-colors-blushing-queens-h.webp',
  'cirque-colors-fairy-floss': 'img/cirque-colors-fairy-floss-h.webp',
  'cirque-colors-foxglove': 'img/cirque-colors-foxglove-h.webp',
  'cirque-colors-hemlock': 'img/cirque-colors-hemlock-h.webp',
  'cirque-colors-hudson': 'img/cirque-colors-hudson-h.webp',
  'cirque-colors-jade-jelly': 'img/cirque-colors-jade-jelly-h.webp',
  'cirque-colors-la-rougeanne': 'img/cirque-colors-la-rougeanne-h.webp',
  'cirque-colors-maypole': 'img/cirque-colors-maypole-h.webp',
  'cirque-colors-mermaid-grotto': 'img/cirque-colors-mermaid-grotto-h.webp',
  'cirque-colors-mood-ring': 'img/cirque-colors-mood-ring-h.webp',
  'cirque-colors-nightshade': 'img/cirque-colors-nightshade-h.webp',
  'cirque-colors-palm-springs': 'img/cirque-colors-palm-springs-h.webp',
  'cirque-colors-pink-lemonade': 'img/cirque-colors-pink-lemonade-h.webp',
  'cirque-colors-robin': 'img/cirque-colors-robin-h.webp',
  'cirque-colors-shaka': 'img/cirque-colors-shaka-h.webp',
  'cirque-colors-sour-punch': 'img/cirque-colors-sour-punch-h.webp',
  'cirque-colors-succulent-garden': 'img/cirque-colors-succulent-garden-h.webp',
  'cirque-colors-tequila-sunrise': 'img/cirque-colors-tequila-sunrise-h.webp',
  'mooncat-access-denied': 'img/mooncat-access-denied-h.webp',
  'mooncat-banished-prince': 'img/mooncat-banished-prince-h.webp',
  'mooncat-breath-of-wind': 'img/mooncat-breath-of-wind-h.webp',
  'mooncat-cosmic-cowboy': 'img/mooncat-cosmic-cowboy-h.webp',
  'mooncat-curiosity-s-trap': 'img/mooncat-curiosity-s-trap-h.webp',
  'mooncat-dark-horse': 'img/mooncat-dark-horse-h.webp',
  'mooncat-deadly-nightshade': 'img/mooncat-deadly-nightshade-h.webp',
  'mooncat-death-s-trumpet': 'img/mooncat-death-s-trumpet-h.webp',
  'mooncat-dragon-scales': 'img/mooncat-dragon-scales-h.webp',
  'mooncat-fleur-sauvage': 'img/mooncat-fleur-sauvage-h.webp',
  'mooncat-flight-of-the-moncharchs': 'img/mooncat-flight-of-the-moncharchs-h.webp',
  'mooncat-freshly-bitten': 'img/mooncat-freshly-bitten-h.webp',
  'mooncat-highway-glow': 'img/mooncat-highway-glow-h.webp',
  'mooncat-house-of-hades': 'img/mooncat-house-of-hades-h.webp',
  'mooncat-jasmine-dragon': 'img/mooncat-jasmine-dragon-h.webp',
  'mooncat-kafkaesque': 'img/mooncat-kafkaesque-h.webp',
  'mooncat-koi-whiskers': 'img/mooncat-koi-whiskers-h.webp',
  'mooncat-la-petite-mort': 'img/mooncat-la-petite-mort-h.webp',
  'mooncat-manchineel-tree': 'img/mooncat-manchineel-tree-h.webp',
  'mooncat-melonberry': 'img/mooncat-melonberry-h.webp',
  'mooncat-my-cabbages': 'img/mooncat-my-cabbages-h.webp',
  'mooncat-neverland': 'img/mooncat-neverland-h.webp',
  'mooncat-plankton': 'img/mooncat-plankton-h.webp',
  'mooncat-raven': 'img/mooncat-raven-h.webp',
  'mooncat-spaceoddity': 'img/mooncat-spaceoddity-h.webp',
  'mooncat-spirit-water': 'img/mooncat-spirit-water-h.webp',
  'mooncat-tales-of-ba-sing-se': 'img/mooncat-tales-of-ba-sing-se-h.webp',
  'mooncat-the-avatar-state': 'img/mooncat-the-avatar-state-h.webp',
  'mooncat-the-doppelganger': 'img/mooncat-the-doppelganger-h.webp',
  'mooncat-velociraptor': 'img/mooncat-velociraptor-h.webp',
  'mooncat-weeping-willow': 'img/mooncat-weeping-willow-h.webp',
  'maniology-apple-crisp': 'img/maniology-apple-crisp-h.webp',
  'maniology-chrysanthemum': 'img/maniology-chrysanthemum-h.webp',
  'maniology-haunted': 'img/maniology-haunted-h.webp',
  'maniology-phantom': 'img/maniology-phantom-h.webp',
  'maniology-zero-gravity': 'img/maniology-zero-gravity-h.webp',
  'ilnp-amber': 'img/ilnp-amber-h.webp',
  'ilnp-black-orchid': 'img/ilnp-black-orchid-h.webp',
  'ilnp-canvas': 'img/ilnp-canvas-h.webp',
  'ilnp-caterpillar': 'img/ilnp-caterpillar-h.webp',
  'ilnp-cherry': 'img/ilnp-cherry-h.webp',
  'ilnp-dahlia': 'img/ilnp-dahlia-h.webp',
  'ilnp-dark-roast': 'img/ilnp-dark-roast-h.webp',
  'ilnp-drizzle': 'img/ilnp-drizzle-h.webp',
  'ilnp-headliner': 'img/ilnp-headliner-h.webp',
  'ilnp-lemon-cake': 'img/ilnp-lemon-cake-h.webp',
  'ilnp-lured': 'img/ilnp-lured-h.webp',
  'ilnp-mad-house': 'img/ilnp-mad-house-h.webp',
  'ilnp-nightshade': 'img/ilnp-nightshade-h.webp',
  'ilnp-olive-grove': 'img/ilnp-olive-grove-h.webp',
  'ilnp-playlist': 'img/ilnp-playlist-h.webp',
  'ilnp-poison': 'img/ilnp-poison-h.webp',
  'ilnp-raincoat': 'img/ilnp-raincoat-h.webp',
  'ilnp-snowkissed': 'img/ilnp-snowkissed-h.webp',
  'ilnp-until-midnight': 'img/ilnp-until-midnight-h.webp',
};
let fixDone = false;
// specs from the shop description (Matt, Dec 21): finishes + color families for every polish the shops list.
// The first time, every matched polish takes them (old values kept in specOld). After that a polish only follows
// the shop when you haven't reviewed or changed its finishes or palettes yourself since (spec = what was last applied).
let specDone = false;
const SPECK = 'varnish-vault-specs-1';
async function fixSpecs() {
  if (specDone) return;
  specDone = true;
  const cats = await allCats();
  if (!cats.length) {
    specDone = false;
    return;
  }
  const first = !localStorage.getItem(SPECK);
  const docs = { ...LocalDB.all() },
    same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  let n = 0;
  for (const [id, p0] of Object.entries(docs)) {
    const p = p0 && { ...p0 };
    if (!p || !p.name || p.combo || p.design || p.hand || p.mani || p.plate) continue;
    const x = matchShop(p, cats);
    if (!x || x.s) continue;
    const want = {};
    if (x.f?.length) want.finishes = shopFins(x);
    if (shopFams(x).length) want.families = shopFams(x);
    if (!Object.keys(want).length) continue;
    const sig = JSON.stringify(want);
    if (p.spec === sig) continue;
    if (p.spec) {
      let last = {};
      try {
        last = JSON.parse(p.spec);
      } catch {}
      if ((last.finishes && !revF(p) && !same(p.finishes, last.finishes)) || (last.families && !revC(p) && !same(p.families, last.families)))
        continue;
    } else if (first) p.specOld = { finishes: p.finishes ?? null, families: p.families ?? null };
    else {
      docs[id] = { ...p, spec: sig };
      n++;
      continue;
    } // added since the first sync: keep what you picked, follow later shop changes only if it matches
    // what you reviewed stays yours, and is marked so it still counts after spec moves on
    if (revF(p)) {
      delete want.finishes;
      p.okF = true;
    }
    if (revC(p)) {
      delete want.families;
      p.okC = true;
    }
    Object.assign(p, want, { spec: sig });
    if (want.finishes && !p.wish) p.finish = want.finishes[0];
    docs[id] = p;
    n++;
  }
  if (n) LocalDB.replace(docs);
  if (first) localStorage.setItem(SPECK, '1');
}
// once: colors changed by hand before `own` existed (Check color, the edit form) are the ones that differ from the starting list
let ownDone = false;
const OWNK = 'varnish-vault-own-1';
async function fixOwn() {
  if (ownDone || localStorage.getItem(OWNK)) return;
  ownDone = true;
  const r = await fetch('polishes.json', { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  const first = Object.fromEntries((await r.json()).map(p => [p.id, okHex(p.color).toLowerCase()])),
    docs = { ...LocalDB.all() };
  let n = 0;
  for (const [id, p] of Object.entries(docs))
    if (p && first[id] && !p.own && !p.photo && okHex(p.color).toLowerCase() !== first[id]) {
      docs[id] = { ...p, own: true };
      n++;
    }
  if (n) LocalDB.replace(docs);
  localStorage.setItem(OWNK, '1');
}
function fixPhotos() {
  if (fixDone) return;
  fixDone = true;
  Object.entries(PHOTOFIX).forEach(([id, v]) => {
    const p = byId[id];
    if (p && !p.photo && !p.shop2 && p.img2 !== v)
      db.doc('polishes/' + id)
        .update({ img2: v })
        .catch(e => console.log('photo fix', e));
  });
}

// ---------- start ----------
$('restoreFile').onchange = e => {
  const f = e.target.files[0];
  if (f) restore(f);
};
photosReady.then(() =>
  LocalDB.collection().onSnapshot(snap => {
    const docs = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => p && p.name);
    DOCS = docs;
    // brands A to Z, then names A to Z: the Wishlist and the gift list both keep this order
    WISH = docs.filter(p => p.wish).sort((a, b) => (a.brand || '').localeCompare(b.brand || '') || a.name.localeCompare(b.name));
    all = docs.filter(p => !p.wish && !p.combo && !p.design && !p.hand && !p.mani && !p.plate);
    PLATES = docs.filter(p => p.plate);
    byId = Object.fromEntries(all.map(p => [p.id, p]));
    brandOrder = [...new Set([...all].sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9)).map(p => p.brand))];
    alertsOld = true;
    awCheck();
    // a polish or shop screen on top hides everything under it, so that part waits until it closes
    if (!$('detail').hidden || !$('picker').hidden) DIRTY = true;
    else render();
    if (all.length || WISH.length || PLATES.length) navRestore();
    if (all.length) {
      fixPhotos();
      fixOwn().catch(e => console.log('own fix', e));
      fixSpecs().catch(e => console.log('spec fix', e));
    }
    if (!LocalDB.failed() && !impFirst()) tourFirst();
    if (cur && !$('detail').hidden) {
      if (!byId[cur]) closeDetail();
      else if (NOTED !== cur) fillDetail(byId[cur]);
    }
    NOTED = null;
    if (!$('picker').hidden) pkRefresh();
    if (plOn()) drawPlate();
  }),
);
if (LocalDB.failed()) addEventListener('online', () => location.reload(), { once: true });
// ask the phone not to clear the collection when it runs low on space
navigator.storage?.persist?.().catch(() => {});

// left open overnight: today's pick, the diary and the shop lists move on to the new day
let DAY = today();
function newDay() {
  if (DAY === today()) return;
  DAY = today();
  POTDN = 0;
  NEWS = UPD = null;
  alertsOld = true;
  if (!plOn()) PCAT = null;
  if ($('picker').hidden) {
    CAT = null;
    catCache = {};
  }
  if ($('detail').hidden && $('picker').hidden) render();
  else DIRTY = true;
}

// ---------- app updates ----------
// The app opens from the copy on the phone and checks for a new version meanwhile. A new one takes over right away if you
// haven't touched anything yet, else when you leave the app; never while something is being filled in.
let newer = false,
  touched = false;
const midway = () =>
  wonOn() ||
  tourOn() ||
  impOn() ||
  dyOn() ||
  pfOn() ||
  locOn() ||
  LOCP ||
  TRY?.on() ||
  $('dlg').open ||
  !$('cpick').hidden ||
  scanOn() ||
  DZ.ed ||
  LAB.pick ||
  SCR === 'help' ||
  ($('toast').classList.contains('on') && !$('toastU').hidden) ||
  /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) ||
  !!document.querySelector('[data-busy]');
function update() {
  if (newer && (!touched || document.hidden) && !midway()) {
    navSave();
    location.reload();
  }
}
['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => (touched = true), true));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) update();
  else {
    newDay();
    navigator.serviceWorker
      ?.getRegistration()
      .then(r => r?.update())
      .catch(() => {});
  }
});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data?.version && e.data.version !== APPV) {
      newer = true;
      update();
    }
  });
  addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(e => console.log('sw', e)));
}
