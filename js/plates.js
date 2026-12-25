// ---------- stamping plates ----------
// Plates you own are saved with the polishes: { plate: true, name, brand, no, cat, photo, notes, added }. `cat` is the plate's id
// in catalog/plates.json (every Maniology plate, made by pipeline/plates.py); plates added by hand have none. Their photos are
// plates/<id>.webp, small ones in plates/t/. The id alone finds the photo, so your plates still show while the list is loading.
let PLATES = [], // the ones you own; filled in js/start.js
  PCAT = null, // the shop list
  pcatP = null,
  pcatBad = false;
const PL = { tab: null, q: '', th: '', at: null, nav: [] }; // at: the open plate, nav: the list it was opened from
const PLSORT = [
  ['az', 'Name'],
  ['no', 'Number'],
  ['new', 'Newest first'],
];
const loadPlates = () =>
  PCAT
    ? Promise.resolve(PCAT)
    : (pcatP ??= getJSON('catalog/plates.json')
        .then(d => {
          d.byId = Object.fromEntries(d.items.map(x => [x.id, x]));
          pcatBad = false;
          return (PCAT = d);
        })
        .catch(e => {
          console.log('plates', e);
          pcatBad = true;
          return null;
        })
        .finally(() => (pcatP = null)));
const plId = cat => 'plate-maniology-' + cat;
const plTheme = t => t[0].toUpperCase() + t.slice(1);
// one plate, whether it comes from the shop list (x), is one you own (p), or both. key: the shop id, else the saved id
const plOf = (x, p) => ({ key: x?.id || p.cat || p.id, x, p, name: p?.name || x.n, no: p?.no || x?.no || '', brand: p?.brand || 'Maniology' });
const plMine = () => PLATES.map(p => plOf(PCAT?.byId[p.cat], p));
const plAll = () => {
  const own = Object.fromEntries(PLATES.filter(p => p.cat).map(p => [p.cat, p]));
  return (PCAT?.items || []).map(x => plOf(x, own[x.id]));
};
function plFind(key) {
  const p = PLATES.find(q => q.cat === key || q.id === key),
    x = PCAT?.byId[key];
  return p || x ? plOf(x, p) : null;
}
const PLBLANK =
  '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="8" y="26" width="84" height="48" rx="7" fill="#00a88f"/><rect x="13" y="31" width="74" height="38" rx="4" fill="#fff"/><path d="M27 41l2.4 6.6 6.6 2.4-6.6 2.4L27 59l-2.4-6.6L18 50l6.6-2.4zM50 58c-8-5-10-9-10-12a5 5 0 0 1 10-1.5a5 5 0 0 1 10 1.5c0 3-2 7-10 12z" fill="#241640"/><circle cx="74" cy="50" r="8" fill="none" stroke="#241640" stroke-width="3.5"/></svg>';
function plArt(l, big) {
  const own = psrc(l.p?.photo),
    cat = l.x?.id || l.p?.cat;
  if (own) return `<img src="${esc(own)}" alt="${esc(l.name)}" decoding="async">`;
  if (!/^[a-z0-9-]+$/.test(cat || '')) return PLBLANK;
  return `<img src="plates/${big ? '' : 't/'}${cat}.webp" alt="${esc(l.name)}, stamping plate and sample nails" loading="lazy" decoding="async">`;
}

// ---------- the list ----------
// the frame is drawn once, so the search box keeps its cursor while the list under it changes
const PLFRAME = `<p class="lead" id="plLead"></p><div class="pkchips" id="plTabs" role="group" aria-label="Show"></div>
<div class="pkhead"><input class="pkq" id="plQ" type="search" placeholder="Search by name, number or theme" aria-label="Search stamping plates by name, number or theme"></div>
<div class="plbar"><div class="vf"><label for="plTh">Theme</label><span class="vsel"><select id="plTh"></select><svg viewBox="0 0 14 9" aria-hidden="true"><path d="M2 2l5 5 5-5"/></svg></span></div><div class="vf"><label for="plSo">Sort by</label><span class="vsel"><select id="plSo"></select><svg viewBox="0 0 14 9" aria-hidden="true"><path d="M2 2l5 5 5-5"/></svg></span></div></div>
<p id="plN" role="status"></p><div class="newgrid" id="plG"></div><p class="plnew"><button data-plnew>+ Add a plate by hand</button></p>`;
function plList() {
  const hit = finder(PL.q),
    so = S.plsort || 'az',
    num = (a, b) => a.no.localeCompare(b.no, 'en', { numeric: true }),
    az = (a, b) => a.name.localeCompare(b.name) || num(a, b),
    when = l => (PL.tab === 'mine' ? l.p.added || 0 : Date.parse(l.x.rel) || 0);
  return (PL.tab === 'mine' ? plMine() : plAll())
    .filter(l => (!PL.th || l.x?.th.includes(PL.th)) && (!hit || hit([l.name, l.no, l.brand, ...(l.x?.th || []), l.p?.notes || ''].join(' '))))
    .sort(so === 'no' ? (a, b) => !a.no - !b.no || num(a, b) || az(a, b) : so === 'new' ? (a, b) => when(b) - when(a) || az(a, b) : az);
}
function drawPlates() {
  PL.tab ??= PLATES.length ? 'mine' : 'all';
  if (!PCAT && !pcatBad) loadPlates().then(() => (SCR === 'plates' && drawPlates(), plOn() && drawPlate()));
  scrHTML(PLFRAME);
  const mine = PL.tab === 'mine',
    n = PLATES.length,
    from = mine ? plMine() : plAll(),
    ths = {};
  from.forEach(l => l.x?.th.forEach(t => (ths[t] = (ths[t] || 0) + 1)));
  if (PCAT && !ths[PL.th]) PL.th = '';
  $('plLead').textContent = mine
    ? `You have ${num(n)} stamping plate${n === 1 ? '' : 's'}. Tap one to see its designs up close.`
    : 'Tap + on every plate you own. The number printed on the plate, like M740, finds it fastest.';
  setHTML(
    $('plTabs'),
    [
      ['mine', 'My plates', n],
      ['all', 'All Maniology plates', PCAT?.items.length || ''],
    ]
      .map(([k, l, c]) => `<button aria-pressed="${PL.tab === k}" data-pltab="${k}">${l}<b>${c === '' ? '' : num(c)}</b></button>`)
      .join(''),
  );
  if ($('plQ').value !== PL.q) $('plQ').value = PL.q;
  setHTML(
    $('plTh'),
    `<option value="">All themes</option>` +
      Object.keys(ths)
        .sort()
        .map(t => `<option value="${esc(t)}">${esc(plTheme(t))} (${ths[t]})</option>`)
        .join(''),
  );
  $('plTh').value = PL.th;
  setHTML($('plSo'), PLSORT.map(([k, l]) => `<option value="${k}">${l}</option>`).join(''));
  $('plSo').value = S.plsort || 'az';
  const l = plList();
  $('plN').textContent = l.length
    ? PL.q || PL.th
      ? `${num(l.length)} plate${l.length === 1 ? '' : 's'}`
      : ''
    : !mine && !PCAT
      ? pcatBad
        ? 'Couldn’t load the plate list. Check your connection and open this again.'
        : 'Loading the plate list…'
      : from.length
        ? 'No plate matches that. Try its number or another word.'
        : 'None yet. Open “All Maniology plates” and tap + on the ones you own, or add one by hand.';
  setHTML(
    $('plG'),
    l
      .map(({ key, x, p, name, no, brand }, i) => {
        const sub = [no, p && nk(brand) !== 'maniology' ? brand : ''].filter(Boolean).join(', ');
        return `<div class="plc"><button class="card" data-pl="${esc(key)}"><div class="th">${plArt(l[i])}${!mine && x && !x.a ? `<span class="bdg gone">${goneTxt(x, PCAT)}</span>` : ''}</div><div><div class="cn"><span>${esc(name)}</span></div><div class="cb">${esc(sub)}</div></div></button>${
          mine
            ? ''
            : `<button class="plq" data-plq="${esc(key)}" aria-pressed="${!!p}" aria-label="${p ? 'You own' : 'Add'} ${esc(name)}">${p ? '✓' : '+'}</button>`
        }</div>`;
      })
      .join(''),
  );
}
const plTop = () => scrollTo({ top: 0, behavior: 'instant' });
let plT;
$('scr').addEventListener('input', e => {
  if (e.target.id !== 'plQ') return;
  clearTimeout(plT);
  plT = setTimeout(() => {
    if (!$('plQ')) return;
    PL.q = $('plQ').value;
    drawPlates();
  }, 120);
});
$('scr').addEventListener('change', e => {
  if (e.target.id === 'plTh') PL.th = e.target.value;
  else if (e.target.id === 'plSo') {
    S.plsort = e.target.value;
    keep();
  } else return;
  drawPlates();
  plTop();
});
$('scr').addEventListener('click', e => {
  const q = s => e.target.closest(s),
    tab = q('[data-pltab]'),
    add = q('[data-plq]'),
    card = q('[data-pl]');
  if (tab) {
    PL.tab = tab.dataset.pltab;
    drawPlates();
    plTop();
  } else if (add) {
    const l = plFind(add.dataset.plq);
    l?.p ? plRemove(l) : plAdd(l);
  } else if (card) plOpen(card.dataset.pl);
  // not found: what was typed goes into the form
  else if (q('[data-plnew]')) pfOpen(null, PL.q.trim() && !plList().length ? PL.q.trim() : '');
});
// from Add and the ≡ menu
function goPlates() {
  $('tabbar').querySelector('[data-t="explore"]').click();
  PL.tab = 'all';
  showScr('plates');
}

// ---------- adding and removing ----------
const plDoc = id => db.doc('polishes/' + id);
const plNew = x => ({ plate: true, name: x.n, brand: 'Maniology', no: x.no, cat: x.id, photo: null, notes: '', added: Date.now() });
async function plAdd(l) {
  if (!l?.x || l.p) return;
  try {
    await plDoc(plId(l.x.id)).set(plNew(l.x));
    toast(`Added ${l.name} to your plates.`, () => plDoc(plId(l.x.id)).delete());
  } catch (e) {
    toast('Could not add it: ' + (e?.message || e));
  }
}
async function plRemove(l) {
  const { id, ...d } = l.p;
  let back = false;
  try {
    await plDoc(id).delete();
  } catch (e) {
    return toast('Could not remove it: ' + (e?.message || e));
  }
  if (!l.x) plClose(); // added by hand: nothing left to show
  toast(`Took ${l.name} off your plates.`, async () => {
    back = true;
    await plDoc(id).set(d);
  });
  // its photo goes once Undo is no longer on offer
  if (d.photo) setTimeout(() => back || PLATES.some(p => p.photo === d.photo) || dyForget(d.photo), 15000);
}

// ---------- one plate ----------
const plOn = () => !!$('plate') && !$('plate').hidden && !$('plate').dataset.closing;
function plOpen(key) {
  if (!plFind(key)) return;
  let el = $('plate');
  if (!el) {
    el = document.createElement('section');
    el.id = 'plate';
    el.className = 'pks';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'plName');
    el.innerHTML =
      '<div class="pktop pltop"><button id="plBack">← Back</button><div><button data-plstep="-1" aria-label="Previous plate">‹</button><button data-plstep="1" aria-label="Next plate">›</button></div></div><div class="dwrap"><div id="plHero"></div><div class="info" id="plInfo"></div></div>';
    $('detail').before(el);
    el.addEventListener('click', plTap);
  }
  lastFocus = document.activeElement;
  PL.at = key;
  PL.nav = plList().map(l => l.key);
  menuOpen(false);
  hPush();
  drawPlate();
  el.getAnimations().forEach(a => a.cancel());
  delete el.dataset.closing;
  el.hidden = false;
  el.scrollTop = 0;
  appBack();
  document.body.style.overflow = 'hidden';
  el.animate(FROM_ABOVE, { duration: reduce ? 1 : DUR, easing: EASE }).onfinish = () => $('plBack').focus({ preventScroll: true });
}
function plClose() {
  if (!plOn()) return;
  const el = $('plate');
  el.dataset.closing = '1';
  hPopped();
  document.body.style.overflow = '';
  appFront();
  const an = el.animate(UP_AWAY, { duration: reduce ? 1 : DUR * 0.9, easing: EASE, fill: 'forwards' });
  an.onfinish = () => {
    el.hidden = true;
    an.cancel();
    delete el.dataset.closing;
    lastFocus?.focus?.({ preventScroll: true });
  };
}
function drawPlate() {
  const l = plFind(PL.at);
  if (!l) return;
  const { x, p, name, no, brand } = l;
  setHTML($('plHero'), plArt(l, 1).startsWith('<img') ? `<button data-plbig aria-label="Open the photo full size">${plArt(l, 1)}</button>` : PLBLANK);
  setHTML(
    $('plInfo'),
    `<div class="br">${esc([brand, no].filter(Boolean).join(', '))}</div><div class="nmrow"><h2 id="plName">${esc(name)}</h2>${x ? `<a class="buy" target="_blank" rel="noopener" href="${esc(x.url)}">Purchase</a>` : ''}</div>${x ? priceTag(x) : ''}
<div class="palrow"><span class="buys">${
      p
        ? '<button class="addc" disabled>On your shelf ✓</button><button data-pledit>Edit</button><button data-plrm>Remove</button>'
        : '<button class="addc" data-pladd>+ Add to my plates</button>'
    }</span></div>${x?.th.length || (x && !x.a) ? `<div class="tags">${x.th.map(t => `<span>${esc(plTheme(t))}</span>`).join('')}${x.a ? '' : `<span>${goneTxt(x, PCAT)}</span>`}</div>` : ''}${
      p
        ? `<div class="plnote"><b>My notes</b>${p.notes ? `<p>${esc(p.notes)}</p>` : '<p class="none">Tap Edit to note which designs you like or which polishes stamped well.</p>'}</div>`
        : ''
    }`,
  );
  const i = PL.nav.indexOf(PL.at);
  $('plate')
    .querySelectorAll('[data-plstep]')
    .forEach(b => (b.disabled = !PL.nav[i + +b.dataset.plstep]));
}
const plHas = d => {
  const i = PL.nav.indexOf(PL.at);
  return i >= 0 && !!PL.nav[i + d];
};
function plStep(d, off = 0) {
  if (!plHas(d)) return;
  PL.at = PL.nav[PL.nav.indexOf(PL.at) + d];
  drawPlate();
  $('plate').scrollTop = 0;
  if (!reduce)
    $('plate')
      .querySelector('.dwrap')
      .animate(
        [
          { opacity: 0, transform: `translateX(${off ? d * 60 : d * 30}%)` },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 320, easing: EASE },
      );
}
function plTap(e) {
  const b = e.target.closest('button'),
    l = plFind(PL.at);
  if (!b || !l) return;
  if (b.id === 'plBack') plClose();
  else if (b.dataset.plstep) plStep(+b.dataset.plstep);
  else if ('plbig' in b.dataset)
    lbxShow('plate|' + l.key, [plArt(l, 1)], `${esc(l.name)}<small>${esc([l.brand, l.no].filter(Boolean).join(', '))}</small>`, b);
  else if ('pladd' in b.dataset) plAdd(l);
  else if ('pledit' in b.dataset) pfOpen(l.p);
  else if ('plrm' in b.dataset) plRemove(l);
}

// ---------- the add / edit sheet ----------
let PF = null; // the open form: { p: the saved plate or null, photo: saved id or { f: file, u: preview } }
const pfOn = () => !!$('plf')?.open;
const pfVals = () => ({
  ...(PF.p?.cat ? {} : { name: $('pfName').value.trim(), no: $('pfNo').value.trim(), brand: $('pfBrand').value.trim() }),
  notes: $('pfNotes').value.trim(),
});
const pfState = () => JSON.stringify([pfVals(), PF.photo?.u || PF.photo]);
function pfOpen(p, typed, draft) {
  if (pfOn()) return;
  let el = $('plf');
  if (!el) {
    el = document.createElement('dialog');
    el.id = 'plf';
    el.setAttribute('aria-labelledby', 'pfT');
    document.body.append(el);
    pfBind(el);
  }
  PF = draft?.PF || { p: p || null, photo: p?.photo || null };
  const num = /^[a-z-]{0,6}\s?\d+[a-z]?$/i.test(typed || ''),
    v = draft?.v || {
      name: p?.name || (num ? '' : typed) || '',
      no: p?.no || (num ? typed : '') || '',
      brand: p?.brand || '',
      notes: p?.notes || '',
    };
  el.innerHTML = `<form novalidate><h2 id="pfT" tabindex="-1">${p?.cat ? esc(p.name) : p ? 'Edit plate' : 'Add a plate'}</h2>
<div id="pfPh"></div><input type="file" id="pfFile" accept="image/*" hidden>
${
  p?.cat
    ? ''
    : `<label class="dyl">Name<input id="pfName" autocomplete="off" value="${esc(v.name)}"></label>
<label class="dyl">Number on the plate (optional)<input id="pfNo" autocomplete="off" autocapitalize="characters" value="${esc(v.no)}"></label>
<label class="dyl">Brand (optional)<input id="pfBrand" list="pfBrands" autocomplete="off" value="${esc(v.brand)}"></label><datalist id="pfBrands">${[
        ...new Set(['Maniology', ...PLATES.map(q => q.brand)]),
      ]
        .filter(Boolean)
        .map(b => `<option value="${esc(b)}">`)
        .join('')}</datalist>`
}
<label class="dyl">Notes<textarea id="pfNotes" rows="4" placeholder="Favorite designs, polishes that stamped well">${esc(v.notes)}</textarea></label>
<p class="dyerr" id="pfE" role="alert" hidden></p>
<div class="dyfoot"><span></span><button type="button" id="pfX">Cancel</button><button class="pri" id="pfS">Save</button></div></form>`;
  pfPhoto();
  PF.first ??= pfState();
  el.showModal();
  el.scrollTop = 0;
  $('pfT').focus({ preventScroll: true });
  hPush();
  if (!reduce) el.animate(FROM_ABOVE, { duration: 380, easing: EASE });
}
function pfPhoto() {
  const u = PF.photo?.u || psrc(PF.photo);
  setHTML(
    $('pfPh'),
    u
      ? `<img src="${esc(u)}" alt="Your photo of the plate"><div><button type="button" data-pf="pick">Change photo</button><button type="button" data-pf="none">Remove photo</button></div>`
      : '<button type="button" data-pf="pick">Add my own photo</button>',
    true,
  );
}
const pfErr = t => {
  $('pfE').hidden = !t;
  $('pfE').textContent = t || '';
  if (t) $('pfE').scrollIntoView({ block: 'nearest' });
};
function pfClose(saved) {
  if (!pfOn() || (PF.busy && !saved)) return;
  const d = { PF, v: pfVals() },
    changed = pfState() !== PF.first;
  PF = null;
  $('plf').close();
  hPopped();
  if (!saved && changed) toast('Plate not saved.', () => pfOpen(d.PF.p, '', d), 'Go back');
}
function pfBind(el) {
  el.addEventListener('cancel', e => {
    e.preventDefault();
    pfClose();
  });
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || PF?.busy) return;
    if (b.id === 'pfX') pfClose();
    else if (b.dataset.pf === 'pick') $('pfFile').click();
    else if (b.dataset.pf === 'none') {
      PF.photo = null;
      pfPhoto();
    }
  });
  el.addEventListener('change', async e => {
    if (e.target.id !== 'pfFile' || !e.target.files[0]) return;
    const d = PF,
      f = e.target.files[0];
    e.target.value = '';
    try {
      d.photo = { f, u: (await loadImg(f)).src };
      if (PF !== d) return;
      pfPhoto();
      pfErr('');
    } catch {
      if (PF === d) pfErr('That photo could not be opened. Try a JPG or PNG.');
    }
  });
  el.addEventListener('submit', e => {
    e.preventDefault();
    pfSave();
  });
}
async function pfSave() {
  const d = PF;
  if (!d || d.busy) return;
  const v = pfVals(),
    was = d.p;
  if (!was?.cat && !v.name && !v.no) return pfErr('Type the plate’s name or its number.');
  d.busy = true;
  $('pfS').disabled = true;
  pfErr('');
  try {
    // a Maniology number typed by hand: use that plate, with its photo and shop link
    const x =
      !was && v.no && (!v.brand || nk(v.brand) === 'maniology') && (await loadPlates())?.items.find(i => nk(i.no) === nk(v.no) || i.id === nk(v.no));
    if (x && PLATES.some(p => p.cat === x.id)) throw new Error(`${x.no}, ${x.n}, is already in your plates.`);
    const photo = d.photo?.f ? (await assets.upload(d.photo.f)).id : d.photo;
    d.photo = photo;
    const { id, ...old } = was || { id: x ? plId(x.id) : 'plate-' + Date.now().toString(36) };
    const doc = x ? { ...plNew(x), notes: v.notes, photo } : { plate: true, cat: null, added: Date.now(), ...old, ...v, photo };
    doc.name ||= doc.no;
    await plDoc(id).set(doc);
    if (was?.photo && was.photo !== photo) dyForget(was.photo);
    if (PF === d) pfClose(true);
    if (!was) {
      PL.tab = 'mine';
      PL.q = PL.th = '';
      if (SCR === 'plates') drawPlates();
    }
    toast(was ? 'Plate saved.' : `Added ${doc.name} to your plates.`);
  } catch (e) {
    d.busy = false;
    if (PF !== d) return toast('Could not save: ' + (e?.message || e));
    $('pfS').disabled = false;
    pfErr(e?.message || String(e));
  }
}
