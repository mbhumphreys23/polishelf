// ---------- mani diary ----------
// A mani is saved with the polishes: { mani: true, date, polishes: [ids], photos: ['idb:…'], notes }.
// Each polish's own `worn` dates stay the one place uses are counted. Saving a mani adds its date to every polish in it, and
// taking a polish out, or deleting the mani, takes the date away again. A date logged with "Used it today" and no mani saved
// for that day still shows in the diary, ready for photos and notes.
const dyDate = s => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const dyLong = s =>
  dyDate(s).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: s.startsWith(String(new Date().getFullYear())) ? undefined : 'numeric',
  });
// every mani, newest first. key: its id, or the date for a day that only has uses logged
function manis() {
  const days = {};
  DOCS.filter(d => d.mani && /^\d{4}-\d\d-\d\d$/.test(d.date))
    .sort((a, b) => (b.added || 0) - (a.added || 0))
    .forEach(d => {
      const ids = d.polishes || [];
      (days[d.date] ??= []).push({
        key: d.id,
        id: d.id,
        date: d.date,
        ps: ids.filter(i => byId[i]),
        gone: ids.filter(i => !byId[i]), // deleted since; kept in case the polish comes back
        photos: d.photos || [],
        notes: d.notes || '',
      });
    });
  const loose = {};
  all.forEach(p => worn(p).forEach(d => days[d]?.some(m => m.ps.includes(p.id)) || (loose[d] ??= []).push(p.id)));
  Object.entries(loose).forEach(([d, ps]) => {
    if (days[d]) days[d][0].ps.push(...ps);
    else days[d] = [{ key: d, id: null, date: d, ps, gone: [], photos: [], notes: '' }];
  });
  return Object.keys(days)
    .sort()
    .reverse()
    .flatMap(d => days[d]);
}
const dyColor = m => (m.ps.length ? pcol(byId[m.ps[0]]) : '#b9a3f5');
const dyTitle = m => m.ps.map(i => byId[i].name).join(' + ') || 'Mani';
const dyImg = (k, alt) => (psrc(k) ? `<img src="${esc(psrc(k))}" alt="${esc(alt)}" decoding="async">` : '');
const dyPicBtn = (m, k, i) =>
  psrc(k)
    ? `<button data-dypic="${esc(k)}" data-dymani="${esc(m.key)}" aria-label="Open photo ${i + 1} from ${esc(fmtD(m.date))}">${dyImg(k, `Mani from ${fmtD(m.date)}`)}</button>`
    : '';
function dyPic(b) {
  const m = manis().find(x => x.key === b.dataset.dymani);
  if (!m) return;
  const ks = m.photos.filter(k => psrc(k));
  lbxShow(
    'mani|' + m.key,
    ks.map(k => dyImg(k, 'Mani')),
    `${esc(dyTitle(m))}<small>${esc(dyLong(m.date))}</small>`,
    b,
    Math.max(0, ks.indexOf(b.dataset.dypic)),
  );
}
// on a polish's page: your own photos of manis with it
function dyStrip(p) {
  const h = manis()
    .filter(m => m.photos.length && m.ps.includes(p.id))
    .flatMap(m => m.photos.map((k, i) => dyPicBtn(m, k, i)))
    .slice(0, 24)
    .join('');
  return h ? `<div class="wpics" role="group" aria-label="Your manis with this polish">${h}</div>` : '';
}

let DM = null; // the month on screen
function drawDiary() {
  const t = new Date();
  DM ??= [t.getFullYear(), t.getMonth()];
  const [Y, M] = DM,
    td = today(),
    ms = manis(),
    byDay = {};
  ms.forEach(m => (byDay[m.date] ??= []).push(m));
  const days = Object.keys(byDay).sort();
  const on = ms[0] && daysSince(ms[0].date) <= 10 ? ms[0] : null;
  let h = '<div class="dyacts"><button class="pri" data-dynew>+ Add a mani</button><button data-sub="stats">See your stats</button></div>';
  if (on) {
    const c = dyColor(on),
      n = daysSince(on.date),
      ph = on.photos.find(psrc),
      p = byId[on.ps[0]];
    h += `<button class="dhero${lt(c) && !ph ? ' lt' : ''}${ph ? ' own' : p && hasPic(p) ? ' ph' : ''}" ${ph ? `data-dypic="${esc(ph)}" data-dymani="${esc(on.key)}"` : p ? `data-id="${esc(p.id)}"` : `data-dyedit="${esc(on.key)}"`} style="background:linear-gradient(135deg,${c},${mix(c, '#ffffff', 0.35)})">${ph ? dyImg(ph, 'Your latest mani') : p ? art(p, 'dn') : ''}<span class="t"><span class="k">${n === 0 ? 'Painted today' : n === 1 ? 'Painted yesterday' : 'Painted ' + n + ' days ago'}</span><h3>${esc(p ? p.name : 'Your latest mani')}</h3></span></button>`;
  } else h += `<p class="lead">Add a mani with photos, notes and the polishes you used. Each one shows up on this calendar in its own color.</p>`;
  const pad = n => String(n).padStart(2, '0'),
    key = d => `${Y}-${pad(M + 1)}-${pad(d)}`;
  const first = new Date(Y, M, 1).getDay(),
    dim = new Date(Y, M + 1, 0).getDate();
  // a mani runs from the day it was marked until the next one, up to a week
  const who = d => {
    const k = key(d);
    if (k > td) return null;
    const best = days.findLast(x => x <= k);
    return best && daysSince(best) - daysSince(k) <= 6 ? { m: byDay[best][0], start: best === k } : null;
  };
  const mon = new Date(Y, M, 1).toLocaleDateString(undefined, { month: 'long', year: Y === t.getFullYear() ? undefined : 'numeric' });
  const inMonth = ms.filter(m => m.date.startsWith(`${Y}-${pad(M + 1)}`));
  h += `<div class="mnav"><h3>${esc(mon)}</h3><div><button data-dymon="-1" aria-label="Previous month">‹</button><button data-dymon="1" aria-label="Next month"${Y === t.getFullYear() && M === t.getMonth() ? ' disabled' : ''}>›</button></div></div>`;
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
      const c = dyColor(w.m),
        prev = d > 1 ? who(d - 1) : null,
        next = d < dim ? who(d + 1) : null,
        s = w.start || !prev || prev.m !== w.m || col === 0,
        e = !next || next.start || next.m !== w.m || col === 6 || k === td;
      band = `<i class="band${s ? ' s' : ''}${e ? ' e' : ''}${w.start ? '' : ' soft'}" style="background:${c}"></i>`;
      st = w.start || !lt(c) ? `color:${lt(c) ? '#241640' : '#fff'}` : '';
    }
    const cls = `d${k === td ? ' today' : ''}${k > td ? ' fut' : ''}`;
    h +=
      k > td
        ? `<div class="${cls}">${band}<span>${d}</span></div>`
        : `<button class="${cls}" data-dyday="${k}" aria-label="${esc(fmtD(k))}, ${w?.start ? esc(dyTitle(w.m)) + '. Go to it' : 'add a mani'}" style="${st}">${band}<span>${d}</span></button>`;
  }
  h += '</div>';
  h +=
    `<div class="mlist"><div class="rh" style="padding:0 0 4px"><h3>${inMonth.length ? `${inMonth.length} mani${inMonth.length > 1 ? 's' : ''} this month` : 'No manis marked this month'}</h3></div>` +
    inMonth.map(dyCard).join('') +
    '</div>';
  scrHTML(h);
}
function dyCard(m) {
  const pics = m.photos.map((k, i) => dyPicBtn(m, k, i)).filter(Boolean),
    bare = !pics.length && !m.notes;
  return `<article class="mcard" data-dycard="${m.date}">${pics.length ? `<div class="mpics${pics.length > 1 ? ' many' : ''}">${pics.join('')}</div>` : ''}<div class="mch"><h4>${esc(dyLong(m.date))}</h4><button data-dyedit="${esc(m.key)}" aria-label="${bare ? 'Add photos or notes to' : 'Edit'} the mani from ${esc(fmtD(m.date))}">${bare ? 'Add photos or notes' : 'Edit'}</button></div>${m.notes ? `<p class="mnote">${esc(m.notes)}</p>` : ''}${
    m.ps.length
      ? `<div class="mpol">${m.ps
          .map((i, n) => {
            const p = byId[i];
            return `<button data-id="${esc(i)}"><span class="mth">${art(p, 'dc' + m.key + n, 1)}</span><span><b>${esc(p.name)}</b><small>${esc(p.brand)}, used ${times(worn(p).length)}</small></span></button>`;
          })
          .join('')}</div>`
      : ''
  }</article>`;
}
$('scr').addEventListener('click', e => {
  const q = s => e.target.closest(s);
  if (q('[data-dynew]')) {
    const m = manis().find(x => x.date === today());
    // today only has uses logged: this is where their photos and notes go
    dyOpen(m && !m.id ? m : { date: today() });
    return;
  }
  const pic = q('[data-dypic]');
  if (pic) return dyPic(pic);
  const ed = q('[data-dyedit]');
  if (ed) return dyOpen(manis().find(m => m.key === ed.dataset.dyedit));
  const mon = q('[data-dymon]');
  if (mon) {
    const d = new Date(DM[0], DM[1] + +mon.dataset.dymon, 1);
    DM = [d.getFullYear(), d.getMonth()];
    drawDiary();
    return;
  }
  const day = q('[data-dyday]');
  if (!day) return;
  const c = $('scr').querySelector(`[data-dycard="${day.dataset.dyday}"]`);
  if (!c) return dyOpen({ date: day.dataset.dyday });
  c.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  c.classList.add('hit');
  setTimeout(() => c.classList.remove('hit'), 1600);
});

// ---------- changing manis ----------
// each of these works on a copy of everything saved, so a mani and its polishes' dates are stored together or not at all
const dyWear = (docs, date, ids) =>
  ids.forEach(i => {
    const p = docs[i];
    if (p) docs[i] = { ...p, worn: [...new Set([...worn(p), date])].sort(), ...(p.queue && date === today() ? { queue: null } : {}) };
  });
const dyUnwear = (docs, date, ids) =>
  ids.forEach(i => {
    const p = docs[i];
    // still used that day in another mani
    if (!p || Object.values(docs).some(m => m?.mani && m.date === date && m.polishes?.includes(i))) return;
    docs[i] = {
      ...p,
      worn: worn(p)
        .filter(d => d !== date)
        .sort(),
    };
  });
// the × beside a date on a polish's page: the polish leaves that day's mani too
function dyDrop(id, date) {
  const docs = { ...LocalDB.all() };
  Object.entries(docs).forEach(([k, m]) => {
    if (m?.mani && m.date === date && m.polishes?.includes(id)) docs[k] = { ...m, polishes: m.polishes.filter(i => i !== id) };
  });
  dyUnwear(docs, date, [id]);
  try {
    LocalDB.replace(docs);
  } catch (e) {
    toast('Could not save: ' + (e?.message || e));
  }
}
// after "Used it today"
function dyWore(id) {
  const p = LocalDB.all()[id];
  if (p) toast(`${p.name}: used ${times(worn(p).length)}.`, () => dyOpen(dyFor(today(), id)), 'Add photos');
}
// the mani of that day to open for a polish: the one it is in, else that day's, else a new one
function dyFor(date, id) {
  const l = manis().filter(m => m.date === date),
    m = l.find(x => x.ps.includes(id)) || l[0];
  return m ? { ...m, ps: [...new Set([...m.ps, id])] } : { date, ps: [id] };
}

// ---------- the add / edit sheet ----------
let DY = null; // the open mani: photos are saved ids, or { f: file, u: preview } until it is saved
const dyOn = () => !!$('dy')?.open;
const dyState = d => JSON.stringify([d.date, d.ps, d.notes, d.photos.map(x => x.u || x)]);
function dyOpen(m, draft) {
  if (!m || dyOn()) return;
  DY = draft || {
    id: m.id || null,
    was: m.key ? manis().find(x => x.key === m.key) : null, // as it is saved now
    date: m.date,
    ps: [...(m.ps || [])],
    gone: m.gone || [],
    photos: [...(m.photos || [])],
    notes: m.notes || '',
  };
  if (!draft) DY.first = dyState(DY);
  let el = $('dy');
  if (!el) {
    el = document.createElement('dialog');
    el.id = 'dy';
    el.setAttribute('aria-labelledby', 'dyT');
    document.body.append(el);
    dyBind(el);
  }
  el.innerHTML = `<form><h2 id="dyT">${DY.was ? 'Edit mani' : 'Add a mani'}</h2>
<div class="dyph" id="dyPh"></div>
<label class="dyl">Date<input type="date" id="dyD" required max="${today()}" value="${esc(DY.date)}"></label>
<div class="dyl"><label for="dyQ">Polishes used</label><div id="dyPs"></div><input id="dyQ" type="search" placeholder="Search my polishes" autocomplete="off"><div id="dyR"></div></div>
<label class="dyl">Notes<textarea id="dyN" rows="4" placeholder="Coats, top coat, how long it lasted, what you’d change">${esc(DY.notes)}</textarea></label>
<p id="dyE" role="alert" hidden></p>
<div class="dyfoot">${DY.was ? '<button type="button" id="dyDel">Delete</button>' : ''}<span></span><button type="button" id="dyX">Cancel</button><button class="pri" id="dyS">Save</button></div></form>`;
  dyPhotos();
  dyPols();
  el.showModal();
  el.scrollTop = 0;
  $('dyT').tabIndex = -1;
  $('dyT').focus({ preventScroll: true });
  hPush();
  if (!reduce) el.animate(FROM_ABOVE, { duration: 380, easing: EASE });
}
function dyClose(saved) {
  const el = $('dy'),
    d = DY;
  if (!dyOn()) return;
  if (!saved) dyRead();
  DY = null;
  el.close();
  hPopped();
  // closed by accident with things filled in: one tap brings it back
  if (!saved && !d.busy && dyState(d) !== d.first) toast('Mani not saved.', () => dyOpen(d, d), 'Go back');
}
function dyRead() {
  DY.date = $('dyD').value;
  DY.notes = $('dyN').value;
}
const dyErr = t => {
  $('dyE').hidden = !t;
  $('dyE').textContent = t || '';
  if (t) $('dyE').scrollIntoView({ block: 'nearest' });
};
function dyPhotos() {
  setHTML(
    $('dyPh'),
    DY.photos
      .map((x, i) => {
        const u = x.u || psrc(x);
        return u
          ? `<span><img src="${esc(u)}" alt="Photo ${i + 1}"><button type="button" data-dyrm="${i}" aria-label="Remove photo ${i + 1}">×</button></span>`
          : '';
      })
      .join('') +
      `<button type="button" id="dyAdd"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>Add photos</button>`,
  );
}
function dyPols() {
  setHTML(
    $('dyPs'),
    DY.ps
      .filter(i => byId[i])
      .map(
        (i, n) =>
          `<span class="dychip"><i class="mth">${art(byId[i], 'dyc' + n, 1)}</i>${esc(byId[i].name)}<button type="button" data-dyout="${esc(i)}" aria-label="Remove ${esc(byId[i].name)}">×</button></span>`,
      )
      .join(''),
  );
  dyFind();
}
// matches for the search; before you type, what you're most likely wearing: Up next, then recent ones
function dyFind() {
  const hit = finder($('dyQ').value),
    free = p => !DY.ps.includes(p.id),
    l = hit
      ? all.filter(p => free(p) && hit(words(p))).sort((a, b) => a.name.localeCompare(b.name))
      : [
          ...new Set([
            ...queued(),
            ...all.filter(p => worn(p).length).sort((a, b) => lastWorn(b).localeCompare(lastWorn(a))),
            ...all.filter(p => p.fav),
          ]),
        ].filter(free);
  const show = l.slice(0, hit ? 20 : 4);
  setHTML(
    $('dyR'),
    show.length
      ? show
          .map(
            (p, i) =>
              `<button type="button" data-dyin="${esc(p.id)}"><span class="mth">${art(p, 'dyr' + i, 1)}</span><span><b>${esc(p.name)}</b><small>${esc(p.brand)}</small></span><em aria-hidden="true">+</em></button>`,
          )
          .join('')
      : hit
        ? '<p>No polish in your collection matches that.</p>'
        : '',
  );
}
function dyBind(el) {
  el.addEventListener('cancel', e => {
    e.preventDefault();
    dyClose();
  });
  el.addEventListener('input', e => {
    if (e.target.id === 'dyQ') dyFind();
  });
  el.addEventListener('keydown', e => {
    if (e.target.id !== 'dyQ' || e.key !== 'Enter') return;
    e.preventDefault(); // Enter picks the first match rather than saving
    if (e.target.value.trim()) $('dyR').querySelector('[data-dyin]')?.click();
  });
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || DY?.busy) return;
    if (b.id === 'dyX') dyClose();
    else if (b.id === 'dyDel') dyDelete();
    else if (b.id === 'dyAdd') {
      $('dyFile').value = '';
      $('dyFile').click();
    } else if (b.dataset.dyrm) {
      DY.photos.splice(+b.dataset.dyrm, 1);
      dyPhotos();
    } else if (b.dataset.dyout) {
      DY.ps = DY.ps.filter(i => i !== b.dataset.dyout);
      dyPols();
    } else if (b.dataset.dyin) {
      DY.ps.push(b.dataset.dyin);
      $('dyQ').value = '';
      dyPols();
    }
  });
  el.addEventListener('submit', e => {
    e.preventDefault();
    dySave();
  });
}
$('dyFile').onchange = async e => {
  const d = DY;
  if (!d) return;
  let bad = 0;
  for (const f of [...e.target.files]) {
    try {
      d.photos.push({ f, u: (await loadImg(f)).src });
    } catch {
      bad++;
    }
  }
  if (DY !== d) return;
  dyPhotos();
  dyErr(bad ? `${bad > 1 ? bad + ' photos' : 'That photo'} could not be opened. Try a JPG or PNG.` : '');
};
async function dySave() {
  const d = DY;
  if (!d || d.busy) return;
  dyRead();
  if (!/^\d{4}-\d\d-\d\d$/.test(d.date) || d.date > today()) return dyErr('Pick a date that isn’t in the future.');
  if (!d.photos.length && !d.ps.length && !d.notes.trim()) return dyErr('Add a photo, a polish or a note first.');
  dyErr('');
  d.busy = true;
  $('dyS').disabled = true;
  $('dyS').textContent = 'Saving…';
  try {
    for (let i = 0; i < d.photos.length; i++) if (d.photos[i].f) d.photos[i] = (await assets.upload(d.photos[i].f)).id;
    const docs = { ...LocalDB.all() },
      id = d.id || 'mani-' + Date.now().toString(36),
      old = docs[id];
    delete docs[id];
    if (d.was) dyUnwear(docs, d.was.date, d.was.ps);
    docs[id] = {
      mani: true,
      name: 'Mani',
      date: d.date,
      polishes: [...d.ps, ...d.gone],
      photos: d.photos,
      notes: d.notes.trim(),
      added: old?.added || Date.now(),
    };
    dyWear(docs, d.date, d.ps);
    LocalDB.replace(docs);
    (d.was?.photos || []).filter(k => !d.photos.includes(k)).forEach(dyForget);
    const [y, m] = d.date.split('-').map(Number);
    DM = [y, m - 1]; // the diary shows the month it landed in
    if (DY === d) dyClose(true);
    toast('Mani saved.');
  } catch (e) {
    d.busy = false;
    const t = 'Could not save: ' + (e?.message || e);
    if (DY !== d) return toast(t, () => dyOpen(d, d), 'Go back');
    dyErr(t);
    $('dyS').disabled = false;
    $('dyS').textContent = 'Save';
  }
}
function dyForget(k) {
  if (PH[k]) URL.revokeObjectURL(PH[k]);
  delete PH[k];
  IDB.del(k).catch(e => console.log('photo', e));
}
function dyDelete() {
  const { was } = DY,
    docs = { ...LocalDB.all() },
    old = was.id && docs[was.id];
  if (was.id) delete docs[was.id];
  dyUnwear(docs, was.date, was.ps);
  try {
    LocalDB.replace(docs);
  } catch (e) {
    return dyErr('Could not delete: ' + (e?.message || e));
  }
  dyClose(true);
  let back = false;
  toast(`Deleted the mani from ${fmtD(was.date)}.`, () => {
    const d = { ...LocalDB.all() };
    if (old) d[was.id] = old;
    dyWear(d, was.date, was.ps);
    LocalDB.replace(d);
    back = true;
  });
  // the photos go once Undo is no longer on offer
  setTimeout(() => back || was.photos.forEach(dyForget), 15000);
}
