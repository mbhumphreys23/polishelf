// ---------- where each bottle is kept at home ----------
// loc = the place ("Drawer 2"), spot = where in it ("back row", optional). Places are only names on the polishes:
// one shows up when the first bottle goes in and is gone when the last one leaves.
const NOLOC = 'l:'; // the chip for polishes without a place; every other chip is 'l:' + the place
const locKey = p => 'l:' + (p.loc || '');
const locName = k => k.slice(2) || 'No location yet';
const locText = p => (p.loc ? p.loc + (p.spot ? ', ' + p.spot : '') : '');
const byPlace = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
const places = () => [...new Set(all.map(p => p.loc).filter(Boolean))].sort(byPlace);
const tidy = s => s.trim().replace(/\s+/g, ' ');
const PIN =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
// on a polish's page
const locHTML = p =>
  `<button class="locb" id="aLoc">${PIN}<span>${p.loc ? `<b>${esc(p.loc)}</b>${p.spot ? `<small>${esc(p.spot)}</small>` : ''}` : '<b>Where is it kept?</b><small>Save its drawer, rack or shelf</small>'}</span><em>${p.loc ? 'Change' : 'Add'}</em></button>`;
$('info').addEventListener('click', e => {
  if (e.target.closest('#aLoc') && byId[cur]) locOpen([cur]);
});

// save several at once: one write, one redraw, one Undo. ch(p) gives the new { loc, spot } of a polish
function locSave(ids, ch, msg) {
  const was = {},
    docs = { ...LocalDB.all() };
  ids.forEach(id => {
    const p = docs[id];
    if (!p) return;
    was[id] = { loc: p.loc ?? null, spot: p.spot ?? null };
    docs[id] = { ...p, ...ch(p) };
  });
  LocalDB.replace(docs);
  toast(msg, () => {
    const now = { ...LocalDB.all() };
    Object.entries(was).forEach(([id, w]) => now[id] && (now[id] = { ...now[id], ...w }));
    LocalDB.replace(now);
  });
}

// ----- the sheet: pick a place or name a new one, for one polish or many; ren = the place being renamed -----
let LOC = null;
const locOn = () => !!$('loc')?.open;
function locOpen(ids, ren = null) {
  if (locOn() || !ids.length) return;
  LOC = { ids, ren };
  let el = $('loc');
  if (!el) {
    el = document.createElement('dialog');
    el.id = 'loc';
    el.setAttribute('aria-labelledby', 'locT');
    document.body.append(el);
    locBind(el);
  }
  const ps = ids.map(i => byId[i]).filter(Boolean),
    one = ps.length === 1 && !ren ? ps[0] : null,
    has = ps.some(p => p.loc),
    pl = ren ? [] : places();
  el.innerHTML = `<form><h2 id="locT">${ren ? 'Rename location' : one ? 'Where is it kept?' : `Where are these ${ps.length} kept?`}</h2>
${one ? `<p class="locfor">${esc(one.name)}, ${esc(one.brand)}</p>` : ''}
${pl.length ? `<div class="locps" role="group" aria-label="Your locations">${pl.map(x => `<button type="button" data-place="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
<label>${ren ? 'Name' : pl.length ? 'Or name a new one' : 'Location'}<input id="locN" maxlength="40" autocomplete="off" placeholder="For example, Drawer 2 or Purple rack" value="${esc(ren || one?.loc || '')}"></label>
${ren ? '' : `<label>Exact spot (optional)<input id="locS" maxlength="60" autocomplete="off" placeholder="For example, back row" value="${esc(one?.spot || '')}"></label>`}
<p id="locE" role="alert" hidden></p>
<div class="locfoot">${has && !ren ? '<button type="button" id="locClr">Remove</button>' : ''}<span></span><button type="button" id="locX">Cancel</button><button class="pri" id="locOk">Save</button></div></form>`;
  locChips();
  el.showModal();
  el.scrollTop = 0;
  $('locT').tabIndex = -1;
  $('locT').focus({ preventScroll: true });
  hPush();
  if (!reduce) el.animate(FROM_ABOVE, { duration: 380, easing: EASE });
}
function locClose() {
  if (!locOn()) return;
  LOC = null;
  $('loc').close();
  hPopped();
}
const locChips = () =>
  $('loc')
    .querySelectorAll('[data-place]')
    .forEach(b => b.setAttribute('aria-pressed', b.dataset.place.toLowerCase() === tidy($('locN').value).toLowerCase()));
function locBind(el) {
  el.addEventListener('cancel', e => {
    e.preventDefault();
    locClose();
  });
  el.addEventListener('input', locChips);
  el.addEventListener('click', e => {
    if (e.target === el) return locClose();
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.place) {
      $('locN').value = b.dataset.place;
      $('locE').hidden = true;
      locChips();
    }
    if (b.id === 'locX') locClose();
    if (b.id === 'locClr') locDone('', '');
  });
  el.addEventListener('submit', e => {
    e.preventDefault();
    let n = tidy($('locN').value);
    if (!n) {
      $('locE').textContent = LOC.ren || !places().length ? 'Give it a name first.' : 'Tap a location or name a new one.';
      $('locE').hidden = false;
      return $('locN').focus();
    }
    // "drawer 2" goes in the Drawer 2 you already have
    n = places().find(x => x !== LOC.ren && x.toLowerCase() === n.toLowerCase()) || n;
    locDone(n, tidy($('locS')?.value || ''));
  });
}
function locDone(n, s) {
  const { ids, ren } = LOC,
    many = ids.length > 1,
    who = many ? `${ids.length} polishes` : byId[ids[0]]?.name;
  try {
    if (ren) {
      locSave(ids, () => ({ loc: n }), `${ren} is now ${n}.`);
      if (S.group === 'l:' + ren) S.group = 'l:' + n;
      keep();
    } else
      locSave(
        ids,
        // many at once with no spot typed: the ones already in this place keep their own spot
        p => ({ loc: n || null, spot: n ? s || (many && p.loc === n ? p.spot : null) || null : null }),
        n ? `${who} ${many ? 'are' : 'is'} in ${n}.` : `Location removed from ${who}.`,
      );
  } catch (e) {
    $('locE').textContent = 'Could not save: ' + (e?.message || e);
    $('locE').hidden = false;
    return;
  }
  if (LOCP) LOCP = new Set();
  locClose();
}

// ----- put polishes away: tick bottles in the collection, then give them all a place -----
let LOCP = null; // the ticked ids, null when not choosing
function locPick() {
  if (LOCP) return;
  LOCP = new Set();
  hPush();
  render();
}
function locEnd() {
  if (!LOCP) return;
  LOCP = null;
  hPopped();
  locDraw();
  listDraw();
}
function locTap(id) {
  LOCP.has(id) ? LOCP.delete(id) : LOCP.add(id);
  locDraw();
}
// the strip above the list, the bar at the bottom and the ticks; called by every redraw of the collection
function locDraw() {
  const here = COLL && !SCR;
  if (LOCP && !here) {
    LOCP = null;
    hPopped();
  }
  document.body.classList.toggle('picking', !!LOCP);
  const bar = $('locBar'),
    at = S.view === 'places' && S.group !== 'All' && S.group !== NOLOC ? locName(S.group) : null,
    rest = LOCP ? shown.filter(p => !LOCP.has(p.id)).length : 0;
  bar.hidden = !here || !all.length || !(LOCP || S.view === 'places');
  setHTML(
    bar,
    LOCP
      ? `<p>Tap the bottles that are kept together. Search or change “View by” to find them.</p><button data-loc="all"${shown.length ? '' : ' disabled'}>${rest || !shown.length ? `Select all ${num(shown.length)}` : 'Unselect all'}</button>`
      : `${places().length ? '' : '<p>Save which drawer, rack or shelf each bottle lives in, so you can always find it.</p>'}<button class="pri" data-loc="pick">Set locations</button>${at ? '<button data-loc="ren">Rename</button>' : ''}`,
  );
  let b = $('locPick');
  if (!b) {
    b = document.createElement('div');
    b.id = 'locPick';
    b.setAttribute('role', 'region');
    b.setAttribute('aria-label', 'Set locations');
    document.body.append(b);
    b.onclick = locBtn;
  }
  b.hidden = !LOCP;
  if (LOCP)
    setHTML(
      b,
      `<button data-loc="end">Done</button><b aria-live="polite">${num(LOCP.size)} selected</b><button class="pri" data-loc="set"${LOCP.size ? '' : ' disabled'}>Choose location</button>`,
    );
  $('grid')
    .querySelectorAll('.lr')
    .forEach(r => {
      const on = !!LOCP?.has(r.dataset.id),
        n = r.querySelector('.ln');
      r.classList.toggle('sel', on);
      LOCP ? n.setAttribute('aria-pressed', on) : n.removeAttribute('aria-pressed');
    });
}
function locBtn(e) {
  const k = e.target.closest('[data-loc]')?.dataset.loc;
  if (k === 'pick') locPick();
  if (k === 'end') locEnd();
  if (k === 'set') locOpen([...LOCP].filter(i => byId[i]));
  if (k === 'all') {
    const every = shown.every(p => LOCP.has(p.id));
    shown.forEach(p => (every ? LOCP.delete(p.id) : LOCP.add(p.id)));
    locDraw();
  }
  if (k === 'ren') {
    const n = locName(S.group);
    locOpen(
      all.filter(p => p.loc === n).map(p => p.id),
      n,
    );
  }
}
$('locBar').onclick = locBtn;
