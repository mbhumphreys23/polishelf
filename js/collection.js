// grouping
function groups() {
  if (!['brands', 'finishes', 'palettes'].includes(S.view)) return [];
  const n = {},
    add = k => (n[k] = (n[k] || 0) + 1);
  all.forEach(p => (S.view === 'brands' ? add(p.brand) : (S.view === 'finishes' ? fins(p) : fams(p)).forEach(add)));
  if (S.view === 'brands') return brandOrder.map(b => ({ k: b, l: b, n: n[b] || 0 }));
  return (S.view === 'finishes' ? FIN : FAM).map(([k, l, c]) => ({ k, l, c: S.view === 'palettes' ? c : null, n: n[k] || 0 })).filter(g => g.n);
}
function inView(p, v) {
  switch (v) {
    case 'favorites':
      return !!p.fav;
    case 'used':
      return worn(p).length > 0;
    case 'unworn':
      return !worn(p).length;
    case 'nophoto':
      return !hasPic(p);
    case 'review':
      return !reviewed(p);
    case 'queue':
      return !!p.queue;
    case 'stamping':
      return isStamp(p);
  }
  return FINV.has(v) ? fins(p).includes(v) : true;
}
function inGroup(p) {
  if (!inView(p, S.view)) return false;
  if (S.group === 'All') return true;
  return S.view === 'brands'
    ? p.brand === S.group
    : S.view === 'finishes'
      ? fins(p).includes(S.group)
      : S.view === 'palettes'
        ? fams(p).includes(S.group)
        : true;
}
const words = p => [p.name, p.brand, p.coll || '', ...fins(p).map(f => FINL[f] || f), ...fams(p).map(f => FAML[f]?.[1] || f)].join(' ');
const colorKey = p => {
  const [H, Sa, L] = hsl(pcol(p));
  return [FAMI[fams(p)[0]] ?? 99, Sa < 0.12 ? L : H, -L];
};
const cmp = (a, b) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
};
function list() {
  const hit = finder(S.q);
  let l = all.filter(p => inGroup(p) && (!hit || hit(words(p))));
  const so = S.view === 'recent' ? 'new' : S.view === 'used' ? 'used' : S.view === 'queue' ? 'queue' : S.sort,
    bi = b => {
      const i = brandOrder.indexOf(b);
      return i < 0 ? 99 : i;
    };
  if (so === 'color') l.sort((a, b) => cmp(colorKey(a), colorKey(b)));
  if (so === 'az') l.sort((a, b) => a.name.localeCompare(b.name));
  if (so === 'brand') l.sort((a, b) => bi(a.brand) - bi(b.brand) || a.name.localeCompare(b.name));
  if (so === 'worn')
    l.sort((a, b) => worn(b).length - worn(a).length || (worn(b)[0] || '').localeCompare(worn(a)[0] || '') || a.name.localeCompare(b.name));
  if (so === 'queue') l.sort((a, b) => (a.queue || 0) - (b.queue || 0));
  if (so === 'used') l.sort((a, b) => (worn(b)[0] || '').localeCompare(worn(a)[0] || ''));
  if (so === 'new') l.sort((a, b) => (b.added || 0) - (a.added || 0) || (b.order ?? 0) - (a.order ?? 0));
  return l;
}
let shown = [];
const num = n => n.toLocaleString();
let DIRTY = false; // something changed while a polish or shop screen covered this one: redraw when it closes
// shown on Home and in the collection while there are no polishes
const noneYet = () =>
  LocalDB.failed()
    ? 'Could not load your collection. Check your connection and open the app again.'
    : 'No polishes yet. Pick a brand, tap your shade, and it lands here.<br><button data-first>Add your first polish</button>';
const addFirst = e => !!e.target.closest('[data-first]') && ($('tabbar').querySelector('[data-t="add"]').click(), true);
function render() {
  DIRTY = false;
  if (!$('menu').hidden) drawMenu();
  const gs = groups();
  if (gs.length && S.group !== 'All' && !gs.some(g => g.k === S.group)) {
    const L = [...FAM, ...FIN].find(x => x[0] === S.group);
    gs.push({ k: S.group, l: S.view === 'brands' || !L ? S.group : L[1], c: S.view === 'palettes' && L ? L[2] : null, n: 0 });
  }
  $('gwrap').hidden = !gs.length;
  setHTML(
    $('groups'),
    gs.length
      ? `<button aria-pressed="${S.group === 'All'}" data-g="All">All <b>${all.length}</b></button>` +
          gs
            .map(
              g =>
                `<button aria-pressed="${S.group === g.k}" data-g="${esc(g.k)}">${g.c ? `<i style="background:${g.c}"></i>` : ''}${esc(g.l)} <b>${g.n}</b></button>`,
            )
            .join('')
      : '',
  );
  if ($('q').value.trim() !== S.q.trim()) $('q').value = S.q;
  shown = list();
  if (S.view === 'drawers') shown = drawerSort(shown);
  $('count').textContent = !all.length
    ? ''
    : `${(VIEWS.find(v => v[0] === S.view) || VIEWS[0])[1]}${S.group !== 'All' ? ': ' + ((groups().find(g => g.k === S.group) || {}).l || S.group) : ''}, ${fixedSort() ? (S.view === 'used' ? 'last used first' : 'newest first') : 'sorted by ' + SORTS.find(x => x[0] === S.sort)[1].toLowerCase()}.` +
      (shown.length !== all.length ? ` Showing ${num(shown.length)} of ${num(all.length)}.` : '');
  $('hTitle').textContent = SCR ? SCRT[SCR] : COLL ? 'Collection' : 'My Vault';
  const vc = k =>
    ['all', 'drawers'].includes(k) ? all.length : ['brands', 'palettes', 'finishes'].includes(k) ? '' : all.filter(p => inView(p, k)).length;
  if (COLL && !SCR)
    setHTML(
      $('viewSel'),
      VGRP.map(
        ([g, ks]) =>
          `<optgroup label="${g}">${ks
            .map(k => {
              const n = vc(k);
              return `<option value="${k}"${S.view === k ? ' selected' : ''}>${esc(VIEWS.find(v => v[0] === k)[1])}${n !== '' ? ` (${n})` : ''}</option>`;
            })
            .join('')}</optgroup>`,
      ).join(''),
    );
  // drawers and the date lists keep their own order
  $('sortF').hidden = fixedSort() || S.view === 'drawers';
  if (COLL && !SCR) setHTML($('sortSel'), SORTS.map(([k, l]) => `<option value="${k}"${S.sort === k ? ' selected' : ''}>${l}</option>`).join(''));
  $('homeBack').hidden = !(COLL || SCR);
  if (SCR) drawScr();
  else if (!COLL) drawHome();
  tabSync();
  if (COLL && !SCR) listDraw();
  $('status').hidden = !!shown.length;
  if (!all.length) setHTML($('status'), noneYet());
  if (COLL && !SCR) requestAnimationFrame(arrows);
  if (all.length && !shown.length)
    setHTML(
      $('status'),
      S.view === 'used'
        ? 'Nothing marked as used yet. Open a polish and tap “Used it today”.'
        : S.view === 'favorites'
          ? 'No favorites yet. Open a polish and tap the heart.'
          : S.view === 'unworn'
            ? 'You have worn every polish at least once.'
            : S.view === 'review' && !S.q.trim()
              ? 'All reviewed. Every polish has finishes and colors you’ve checked.'
              : S.view === 'queue'
                ? 'Nothing up next. Open a polish and tap + Up next.'
                : S.q.trim()
                  ? `Nothing in ${wideView() ? 'this view' : 'your collection'} matches “${esc(S.q.trim())}”.<br><button data-clear>${wideView() ? 'Search everything instead' : 'Clear the search'}</button>`
                  : 'Nothing here yet.',
    );
}
const wideView = () => S.group !== 'All' || !['all', 'brands', 'palettes', 'finishes', 'drawers'].includes(S.view);
$('status').onclick = e => {
  if (addFirst(e)) return;
  if (!e.target.closest('[data-clear]')) return;
  if (wideView()) {
    S.view = 'all';
    S.group = 'All';
  } else S.q = '';
  keep();
  render();
  $('q').focus();
};
$('groups').onclick = e => {
  const b = e.target.closest('button');
  if (b) {
    S.group = b.dataset.g;
    keep();
    render();
    scrollTo({ top: 0, behavior: 'instant' });
  }
};
let qt;
$('q').oninput = e => {
  clearTimeout(qt);
  qt = setTimeout(() => {
    S.q = e.target.value;
    keep();
    if (!COLL && S.q.trim()) {
      S.view = 'all';
      S.group = 'All';
      showColl(true);
    } else render();
  }, 120);
};
let COLL = false;
function showColl(on) {
  if (on === COLL) {
    render();
    return;
  }
  if (!on && COLLFROM) {
    const f = COLLFROM;
    COLLFROM = null;
    Object.assign(S, f.s);
    keep();
    POS.c = f.c;
    COLL = f.coll;
    document.body.classList.toggle('coll', COLL);
    $('homeBack').hidden = !COLL;
    SCR = f.scr;
    SCRUP = f.up;
    document.body.classList.add('scr');
    hPopped();
    render();
    backTo();
    if (!reduce) $('scr').animate([...BACK].reverse(), { duration: DUR, easing: EASE });
    return;
  }
  savePos();
  COLL = on;
  document.body.classList.toggle('coll', on);
  $('homeBack').hidden = !on;
  if (on) hPush();
  else {
    hPopped();
    if (S.q) {
      S.q = '';
      keep();
    }
  }
  render();
  if (on) scrollTo({ top: 0, behavior: 'instant' });
  else backTo();
  if (reduce) return;
  if (on) $('coll').animate(FROM_ABOVE, { duration: DUR, easing: EASE });
  else
    ['hello', 'home'].forEach(i => {
      const el = $(i);
      el.style.transformOrigin = '50% 0';
      el.animate([...BACK].reverse(), { duration: DUR, easing: EASE });
    });
}
$('homeBack').onclick = () => (SCR ? showScr(SCRUP && SCR !== SCRUP ? SCRUP : null) : showColl(false));
const arrows = () => {
  const g = $('groups');
  $('gPrev').disabled = g.scrollLeft < 4;
  $('gNext').disabled = g.scrollLeft + g.clientWidth >= g.scrollWidth - 4;
  const over = g.scrollWidth > g.clientWidth + 4;
  $('gPrev').hidden = $('gNext').hidden = !over;
};
$('groups').addEventListener('scroll', arrows, { passive: true });
addEventListener('resize', arrows);
$('gPrev').onclick = () => $('groups').scrollBy({ left: -$('groups').clientWidth * 0.7 });
$('gNext').onclick = () => $('groups').scrollBy({ left: $('groups').clientWidth * 0.7 });
let topOn = false;
const topTick = () => {
  const o = scrollY > 700;
  if (o !== topOn) $('topBtn').classList.toggle('on', (topOn = o));
};
addEventListener('scroll', topTick, { passive: true });
$('topBtn').onclick = () => {
  scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  $('viewBtn').focus({ preventScroll: true });
};
$('viewSel').onchange = e => {
  S.view = e.target.value;
  S.group = 'All';
  keep();
  render();
  scrollTo({ top: 0, behavior: 'instant' });
};
// a new order keeps the brand, finish or palette that is picked
$('sortSel').onchange = e => {
  S.sort = e.target.value;
  keep();
  render();
  scrollTo({ top: 0, behavior: 'instant' });
};

function drawerSort(l) {
  const prim = p => fams(p)[0] || famOf(p.color);
  return [...l].sort((a, b) => (FAMI[prim(a)] ?? 99) - (FAMI[prim(b)] ?? 99) || hsl(pcol(b))[2] - hsl(pcol(a))[2]);
}
const FAMC = Object.fromEntries(FAM.map(f => [f[0], f[2]]));
// ---- v34: index list. Groups follow the sort: letters (Name), brands (Brand), palettes (Color, Drawers); none for date sorts ----
function ixMode() {
  const so = S.view === 'recent' ? 'new' : S.view === 'used' ? 'used' : S.view === 'queue' ? 'queue' : S.sort;
  return S.view === 'drawers' || so === 'color' ? 'fam' : so === 'az' ? 'az' : so === 'brand' ? 'brand' : null;
}
function ixKey(p, m) {
  if (m === 'az') {
    const c = (p.name || '#').normalize('NFKD')[0].toUpperCase();
    return /[A-Z]/.test(c) ? c : '#';
  }
  if (m === 'brand') return p.brand;
  return fams(p)[0] || famOf(p.color);
}
function listDraw() {
  const g = $('grid');
  const bar = document.querySelector('.bar');
  if (bar) g.style.setProperty('--barH', bar.offsetHeight + 'px');
  const m = ixMode();
  let h = '',
    last = null,
    keys = [];
  const cnt = {};
  if (m)
    shown.forEach(p => {
      const k = ixKey(p, m);
      cnt[k] = (cnt[k] || 0) + 1;
    });
  shown.forEach((p, i) => {
    if (m) {
      const k = ixKey(p, m);
      if (k !== last) {
        last = k;
        keys.push(k);
        const fl = m === 'fam' ? (FAML[k]?.[1] || k).replace(/ &.*/, '') : k;
        h += `<div class="gh" id="ixg-${i}" data-k="${esc(k)}">${m === 'fam' ? `<i style="background:${FAMC[k] || pcol(p)}"></i>` : ''}${esc(fl)}<small>${cnt[k]}</small></div>`;
      }
    }
    const c = pcol(p),
      f = FINL[fins(p)[0]] || fins(p)[0] || '',
      n = worn(p).length,
      sub = S.view === 'used' && n ? `Used ${times(n)}, last ${fmtD(worn(p)[0])}` : f + (n ? ` · Used ${times(n)}` : '');
    h += `<div class="lr" data-id="${esc(p.id)}"><button class="lt" type="button" aria-label="See the photo of ${esc(p.name)}">${art(p, 'ix' + i, 1)}</button><div class="lx"><button class="ln" type="button">${esc(p.name)}${(p.qty || 1) > 1 ? ` <em>×${p.qty | 0}</em>` : ''}</button><div class="lb">${p.fav ? '<span class="fv" aria-label="Favorite">♥</span> ' : ''}${esc(p.brand)}${sub ? ' · ' + esc(sub) : ''}</div></div><span class="ls" style="background:${c}" aria-hidden="true"></span></div>`;
  });
  setHTML(g, h);
  // the side rail: jump to a letter or a color
  let r = $('ixRail');
  if (!r) {
    r = document.createElement('nav');
    r.id = 'ixRail';
    r.setAttribute('aria-label', 'Jump to');
    document.body.appendChild(r);
    ixRailBind(r);
  }
  const show = (m === 'az' || m === 'fam') && keys.length > 3;
  r.hidden = !show;
  if (show)
    r.innerHTML =
      m === 'az'
        ? [...'#ABCDEFGHIJKLMNOPQRSTUVWXYZ']
            .filter(c => c !== '#' || keys.includes('#'))
            .map(c => `<b data-k="${c}"${keys.includes(c) ? '' : ' style="opacity:.3"'}>${c}</b>`)
            .join('')
        : keys
            .map(k => `<i data-k="${esc(k)}" title="${esc((FAML[k]?.[1] || k).replace(/ &.*/, ''))}" style="background:${FAMC[k] || '#999'}"></i>`)
            .join('');
}
function ixJump(k) {
  const g = $('grid'),
    hs = [...g.querySelectorAll('.gh')];
  let t = hs.find(x => x.dataset.k === k);
  if (!t && /^[A-Z#]$/.test(k)) t = hs.find(x => x.dataset.k >= k) || hs[hs.length - 1];
  if (!t) return;
  const bh = parseFloat(g.style.getPropertyValue('--barH')) || 64,
    row = t.nextElementSibling;
  if (!row) return;
  scrollTo({ top: Math.max(0, scrollY + row.getBoundingClientRect().top - bh - t.offsetHeight), behavior: 'instant' });
}
function ixRailBind(r) {
  let on = false;
  let was = null;
  const at = e => {
    const el = document.elementFromPoint(r.getBoundingClientRect().left + r.offsetWidth / 2, e.clientY);
    const k = el?.closest?.('[data-k]')?.dataset.k;
    if (k && k !== was) {
      was = k;
      ixJump(k);
    }
  };
  r.addEventListener('pointerdown', e => {
    on = true;
    r.classList.add('on');
    try {
      r.setPointerCapture(e.pointerId);
    } catch {}
    at(e);
  });
  r.addEventListener('pointermove', e => {
    if (on) at(e);
  });
  const end = () => {
    on = false;
    was = null;
    r.classList.remove('on');
  };
  r.addEventListener('pointerup', end);
  r.addEventListener('pointercancel', end);
}
$('grid').addEventListener(
  'click',
  e => {
    const row = e.target.closest('.lr');
    if (!row) return;
    e.stopPropagation();
    if (e.target.closest('.lt')) {
      lbxOpen(row.dataset.id, e.target.closest('.lt'));
      return;
    }
    openDetail(row.dataset.id, row.querySelector('.lt'));
  },
  true,
);
// tap a photo: just that polish's main photo, big
let lbxFrom = null;
function lbxOpen(id, from) {
  const p = byId[id];
  if (p) lbxShow(art(p, 'lbx').replace(' loading="lazy"', ''), `${esc(p.name)}<small>${esc(p.brand)}</small>`, from);
}
function lbxShow(pic, caption, from) {
  lbxFrom = from;
  $('lbxI').innerHTML = pic;
  $('lbxC').innerHTML = caption;
  $('lbx').hidden = false;
  hPush();
  setTimeout(() => $('lbxX').focus({ preventScroll: true }), 40);
}
function lbxClose(fromPop) {
  if ($('lbx').hidden) return;
  $('lbx').hidden = true;
  $('lbxI').innerHTML = '';
  if (!fromPop) hPopped();
  lbxFrom?.focus?.({ preventScroll: true });
}
$('lbx').addEventListener('click', () => lbxClose());
