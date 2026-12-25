// menu
const SORTS = [
  ['color', 'Color'],
  ['az', 'Name'],
  ['brand', 'Brand'],
  ['new', 'Newest first'],
  ['worn', 'Most worn'],
];
const fixedSort = () => S.view === 'recent' || S.view === 'used' || S.view === 'queue';
const MGRP = [
  ['browse', 'Browse'],
  ['sort', 'Sort by'],
  ['shop', 'Shop'],
];
const EXPLORE = [
  ['tryon', 'Try it on'],
  ['binders', 'Brand binders'],
  ['plates', 'Stamping plates'],
  ['diary', 'Mani diary'],
  ['stats', 'Stats'],
  ['map', 'Color map'],
  ['lab', 'Layering lab'],
  ['designs', 'Designs'],
  ['value', 'Collection value'],
  ['audit', 'Color audit'],
  ['awards', 'Achievements'],
];
let MSUB = null;
const ARR = '<svg viewBox="0 0 9 14" aria-hidden="true"><path d="M2 2l5 5-5 5"/></svg>';
function drawMenu() {
  const vl = (VIEWS.find(v => v[0] === S.view) || VIEWS[0])[1],
    sl = fixedSort() ? '' : SORTS.find(x => x[0] === S.sort)[1];
  if (!MSUB) {
    $('menu').innerHTML =
      `<button role="menuitem" data-v="home">Home</button>` +
      MGRP.map(
        ([k, l]) =>
          `<button role="menuitem" class="grp" data-g="${k}" aria-haspopup="menu">${l}<span>${k === 'browse' && COLL ? esc(vl) : k === 'sort' ? esc(sl) : k === 'explore' && SCR && SCR !== 'settings' ? esc(SCRT[SCR]) : ''}${ARR}</span></button>`,
      ).join('') +
      '<hr><button role="menuitem" data-v="settings">Settings</button>';
    return;
  }
  const back = `<button role="menuitem" class="mback" data-back="1"><svg viewBox="0 0 9 14" aria-hidden="true"><path d="M7 2L2 7l5 5"/></svg>${MGRP.find(g => g[0] === MSUB)[1]}</button><hr>`;
  if (MSUB === 'browse')
    $('menu').innerHTML =
      back +
      VIEWS.filter(v => VGRP[0][1].includes(v[0]) || ['favorites', 'used'].includes(v[0]))
        .map(
          ([k, l]) =>
            `<button role="menuitemradio" aria-checked="${COLL && !SCR && S.view === k}" data-v="${k}">${l}<small>${k === 'favorites' ? all.filter(p => p.fav).length : k === 'nophoto' ? all.filter(p => !hasPic(p)).length : k === 'all' ? all.length : ''}</small></button>`,
        )
        .join('') +
      `<button role="menuitemradio" aria-checked="${SCR === 'plates'}" data-x="plates">Stamping plates<small>${PLATES.length || ''}</small></button>`;
  if (MSUB === 'sort')
    $('menu').innerHTML =
      back +
      SORTS.map(
        ([k, l]) =>
          `<button role="menuitemradio" aria-checked="${S.sort === k && !fixedSort()}" data-s="${k}"${fixedSort() ? ' disabled' : ''}>${l}</button>`,
      ).join('') +
      (fixedSort() ? '<h6>This list keeps its own order.</h6>' : '');
  if (MSUB === 'explore')
    $('menu').innerHTML =
      back + EXPLORE.map(([k, l]) => `<button role="menuitemradio" aria-checked="${SCR === k}" data-x="${k}">${l}</button>`).join('');
  if (MSUB === 'shop')
    $('menu').innerHTML =
      back +
      `<button role="menuitem" data-v="newp">Shop updates<small>New, sales, restocks</small></button><button role="menuitem" data-v="wish">Wishlist<small>${WISH.length || ''}</small></button><button role="menuitemradio" aria-checked="${SCR === 'alerts'}" data-x="alerts">Shop alerts<small>${ALERTS?.length || ''}</small></button><button role="menuitem" class="add" data-v="add">+ Add a polish</button>`;
}
document.documentElement.dataset.input = 'pointer';
addEventListener(
  'pointerdown',
  () => {
    document.documentElement.dataset.input = 'pointer';
  },
  true,
);
addEventListener(
  'keydown',
  e => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) document.documentElement.dataset.input = 'key';
  },
  true,
);
// phone back button: every screen that opens adds a history step, so back closes one layer at a time,
// ending on the shelf; back on the shelf leaves the app. Off inside an embedded frame.
const HIST = (() => {
  try {
    return window.top === window;
  } catch {
    return false;
  }
})();
let hDepth = 0,
  hSkip = 0,
  hPend = 0,
  hFromPop = false;
if (HIST && history.state?.pl) history.replaceState(null, '');
// the app puts every screen back where it was itself; the browser doing it too undid "start at the top" after a sort in the menu
if (HIST) history.scrollRestoration = 'manual';
function hPush() {
  if (!HIST) return;
  hDepth++;
  history.pushState({ pl: hDepth }, '');
}
function hPopped() {
  if (!HIST) return;
  if (hFromPop) {
    hFromPop = false;
    return;
  }
  if (hDepth < 1) return;
  hDepth--;
  if (++hPend === 1)
    queueMicrotask(() => {
      const n = hPend;
      hPend = 0;
      hSkip++;
      history.go(-n);
    });
}
addEventListener('popstate', () => {
  if (!HIST) return;
  if (hSkip) {
    hSkip--;
    return;
  }
  hDepth = Math.max(0, hDepth - 1);
  hFromPop = true;
  closeTop(true) || (SCR ? showScr(SCRUP && SCR !== SCRUP ? SCRUP : null) : COLL && showColl(false));
  hFromPop = false;
});
// close whatever is on top; false when no layer is open. Used by the phone's back button and the Escape key.
function closeTop(pop) {
  const g = $('dlg'),
    d = $('detail'),
    P = $('picker');
  if (wonOn()) wonClose();
  else if (impOn()) impClose();
  else if (dyOn()) dyClose();
  else if (pfOn()) pfClose();
  else if (locOn()) locClose();
  else if (tourOn()) tourClose(true);
  else if (TRY?.on()) {
    if (!pop) return false;
    TRY.pop();
  } // it looks after the Escape key itself
  else if (!$('lbx').hidden) lbxClose(pop);
  else if (!$('cpick').hidden) cpClose(pop);
  else if (scanOn()) scanClose(pop);
  else if (g.open) {
    if (!g.dataset.closing) closeDlg();
  } else if (!$('menu').hidden) menuOpen(false);
  else if (plOn()) plClose();
  else if (!d.hidden && !d.dataset.closing && d.classList.contains('overpk')) closeDetail();
  else if (!P.hidden && !P.dataset.closing) pkPop();
  else if (!d.hidden && !d.dataset.closing) closeDetail();
  else if (LOCP) locEnd();
  else return false;
  return true;
}
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !e.defaultPrevented && !$('dlg').open && closeTop()) e.preventDefault();
});
const menuOpen = o => {
  const was = !$('menu').hidden;
  if (o !== was) {
    MSUB = null;
    drawMenu();
  }
  if (o && !was) hPush();
  if (!o && was) hPopped();
  $('menu').hidden = !o;
  $('viewBtn').setAttribute('aria-expanded', o);
  if (o) $('menu').querySelector('[aria-checked=true],button')?.focus();
};
$('viewBtn').onclick = () => menuOpen($('menu').hidden);
$('menu').onclick = e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.g || b.dataset.back) {
    e.stopPropagation();
    const from = MSUB;
    MSUB = b.dataset.g || null;
    drawMenu();
    const m = $('menu');
    (MSUB
      ? m.querySelector('[aria-checked=true]:not(:disabled)') || m.querySelectorAll('button')[1]
      : m.querySelector(`[data-g="${from}"]`)
    )?.focus();
    return;
  }
  menuOpen(false);
  const v = b.dataset.v;
  if (v === 'home') {
    goHome();
    return;
  }
  if (v === 'settings') {
    showScr('settings');
    return;
  }
  if (b.dataset.x) {
    showScr(b.dataset.x);
    return;
  }
  if (v === 'add') {
    openPicker();
    return;
  }
  if (v === 'newp') {
    openPicker('pkNew');
    return;
  }
  if (v === 'wish') {
    openPicker('pkWish');
    return;
  }
  if (b.dataset.s) S.sort = b.dataset.s;
  else S.view = v;
  // sorting the list on screen keeps the brand, finish or palette that is picked
  if (!b.dataset.s || !COLL || SCR) S.group = 'All';
  keep();
  if (SCR) {
    SCR = null;
    document.body.classList.remove('scr');
    if (!COLL) {
      COLL = true;
      document.body.classList.add('coll');
    }
    render();
  } else if (COLL) render();
  else showColl(true);
  // a new order or view always starts at the top of the list
  scrollTo({ top: 0, behavior: 'instant' });
  $('viewBtn').focus();
};
$('menu').addEventListener('keydown', e => {
  const bs = [...$('menu').querySelectorAll('button')],
    i = bs.indexOf(document.activeElement);
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    bs[(i + 1) % bs.length].focus();
  }
  if (e.key === 'ArrowUp') {
    e.preventDefault();
    bs[(i - 1 + bs.length) % bs.length].focus();
  }
  if (e.key === 'Escape') {
    e.preventDefault();
    menuOpen(false);
    $('viewBtn').focus();
  }
});
document.addEventListener('click', e => {
  if (!e.target.closest('.vw')) menuOpen(false);
});

// ----- bottom bar -----
function tabSync() {
  const P = $('picker'),
    pick = !P.hidden && !P.dataset.closing;
  const t = pick
    ? pkStack[0] === 'pkWish'
      ? 'wish'
      : 'add'
    : SCR === 'explore' || SCRUP === 'explore' || EXPLORE.some(x => x[0] === SCR)
      ? 'explore'
      : COLL && !SCR
        ? 'coll'
        : !SCR
          ? 'home'
          : null;
  $('tabbar')
    .querySelectorAll('button')
    .forEach(b => {
      if (b.dataset.t === t) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
}
function goHome() {
  if ($('dlg').open) return;
  if (!$('picker').hidden) closePicker();
  if (!$('detail').hidden) closeDetail();
  menuOpen(false);
  COLLFROM = null;
  if (SCR) {
    savePos();
    if (COLL) {
      COLL = false;
      document.body.classList.remove('coll');
      $('homeBack').hidden = true;
      hPopped();
      if (S.q) {
        S.q = '';
        keep();
      }
    }
    SCR = null;
    document.body.classList.remove('scr');
    hPopped();
    if (SCRUP) {
      SCRUP = null;
      hPopped();
    }
  }
  if (COLL) showColl(false);
  else render();
  scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}
$('tabbar').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const t = b.dataset.t;
  plClose();
  if (t === 'home') {
    goHome();
    return;
  }
  if (t === 'explore') {
    if (!$('picker').hidden) closePicker();
    if (!$('detail').hidden) closeDetail();
    menuOpen(false);
    if (SCR === 'explore') {
      scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (SCR && SCRUP === 'explore') {
      showScr('explore');
      return;
    }
    if (SCR) {
      savePos();
      SCR = null;
      document.body.classList.remove('scr');
      hPopped();
    }
    showScr('explore');
    return;
  }
  if (t === 'add' || t === 'wish') {
    if (!$('detail').hidden) closeDetail();
    const P = $('picker');
    if (!P.hidden && !P.dataset.closing) {
      if (pkStack[0] === (t === 'wish' ? 'pkWish' : 'pkBrands')) return;
      closePicker();
      setTimeout(() => openPicker(t === 'wish' ? 'pkWish' : 'pkBrands'), DUR);
    } else openPicker(t === 'wish' ? 'pkWish' : 'pkBrands');
    setTimeout(tabSync, 30);
    return;
  }
  if (t === 'coll') {
    const P = $('picker'),
      over = (!P.hidden && !P.dataset.closing) || (!$('detail').hidden && !$('detail').dataset.closing);
    if (!P.hidden) closePicker();
    if (!$('detail').hidden) closeDetail();
    if (COLL && !SCR && !over) {
      S.group = 'All';
      S.q = '';
      keep();
      render();
      scrollTo({ top: 0, behavior: 'instant' });
      return;
    } // already here: start fresh
    COLLFROM = null;
    if (SCR) {
      savePos();
      SCR = null;
      document.body.classList.remove('scr');
      hPopped();
      if (SCRUP) {
        SCRUP = null;
        hPopped();
      }
    }
    if (COLL) {
      render();
      if (!over) backTo();
    } else {
      const y = POS.c;
      showColl(true);
      POS.c = y;
      backTo();
    }
  }
};
// swipe left or right: on a main page to its neighbor in the bottom bar (Home and Wishlist are the ends), on a polish to the
// next one in the list it was opened from. Never where a sideways drag already does something (photo rows, carousel, color map, search).
const TABS = ['home', 'coll', 'add', 'explore', 'wish'];
const pickOpen = () => !$('picker').hidden && !$('picker').dataset.closing;
// what a swipe would move right now: what to drag, whether there is something on that side, and how to go there
function swipeCtx() {
  if (!lbxOn()) return pageCtx();
  const c = lbxSrc && pageCtx(); // a photo opened big: the same swipe as on the page it came from
  return c && { ...c, els: [$('lbxI')], go: (d, off) => lbxStep(c, d, off) };
}
function pageCtx() {
  if ($('dlg').open || !$('cpick').hidden || scanOn() || !$('menu').hidden || XE.on || sideBusy || LOCP) return null;
  if (plOn()) return pfOn() ? null : { k: 'l' + PL.at, els: [$('plate').querySelector('.dwrap')], has: plHas, go: plStep };
  if (!$('detail').hidden) {
    if ($('detail').dataset.closing) return null;
    const l = detList(),
      i = l.indexOf(cur);
    return { k: 'd' + cur, els: [$('detail').querySelector('.dwrap')], has: d => i >= 0 && !!l[i + d], go: (d, off) => swap(l[i + d], d, off) };
  }
  const top = pkStack[pkStack.length - 1];
  if (pickOpen() && top === 'pkShade') {
    const i = SHNAV.indexOf(shKey(pk.key, pk.shade));
    return { k: 's' + pk.key + pk.shade, els: [$('pkShade').querySelector('.dwrap')], has: d => i >= 0 && !!SHNAV[i + d], go: shStep };
  }
  const i = pickOpen()
    ? pkStack.length > 1
      ? -1
      : top === 'pkWish'
        ? 4
        : top === 'pkBrands'
          ? 2
          : -1
    : SCR
      ? SCR === 'explore'
        ? 3
        : -1
      : COLL
        ? 1
        : 0;
  return i < 0
    ? null
    : {
        k: 't' + i,
        els: pickOpen() ? [$(top)] : ['hello', 'home', 'scr', 'coll'].map($),
        has: d => !!TABS[i + d],
        go: (d, off) => swipeGo(i, d, off),
      };
}
function swipeOk(t) {
  if (!t.closest('#app,#picker,#detail,#plate,#lbx') || t.closest('input,select,textarea')) return false;
  if (t.closest('#hero,#shHero,#lbxI')?.querySelectorAll('.hp').length > 1) return false; // a polish with several photos: this flips the photos
  for (let el = t; el && el !== document.body; el = el.parentElement) {
    const c = getComputedStyle(el);
    if (c.touchAction === 'none' || c.touchAction === 'pan-y') return false;
    if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(c.overflowX)) return false;
  }
  return true;
}
function swipeGo(from, d, off = 0) {
  const to = TABS[from + d];
  if (!to) return;
  const wasPick = pickOpen(),
    key = { home: 'h', coll: 'c', explore: 's:explore' }[to],
    pane = { add: 'pkBrands', wish: 'pkWish' }[to];
  if (wasPick) POS['p:' + pkStack[0]] = $(pkStack[0]).scrollTop;
  const y = key ? (here() === key ? scrollY : POS[key] || 0) : POS['p:' + pane] || 0;
  $('tabbar').querySelector(`[data-t="${to}"]`).click();
  if (key) {
    POS[key] = y;
    backTo();
  } else $(pane).scrollTop = y;
  tabSync();
  // same transitions as the bottom bar, turned sideways
  const side = (x, o) => ({ transform: `translateX(${x}%)`, opacity: o }),
    still = { transform: 'none', opacity: 1 },
    left = { transform: `translateX(${off}px)`, opacity: 1 };
  const turn = (el, k) => el.getAnimations().forEach(a => a.effect?.setKeyframes?.(k));
  if (pane) {
    turn($('picker'), [side(d * 60, 0), still]);
    turn($('app'), [left, side(-d * 30, 0.25)]);
  } else {
    if (wasPick) {
      turn($('picker'), [left, side(-d * 60, 0)]);
      turn($('app'), [side(d * 30, 0.25), still]);
    }
    ['hello', 'home', 'scr', 'coll'].forEach(i =>
      wasPick
        ? $(i)
            .getAnimations()
            .forEach(a => a.cancel())
        : turn($(i), [side(d * 60, 0), still]),
    );
  }
}
{
  let sw = null;
  const drop = ease => {
    const s = sw;
    sw = null;
    if (!s?.on) return;
    s.els.forEach(el => {
      const t = el.style.translate;
      el.style.translate = '';
      if (ease && !reduce && t) el.animate([{ translate: t }, { translate: '0px' }], { duration: 260, easing: EASE });
    });
  };
  document.addEventListener(
    'touchstart',
    e => {
      if (e.touches.length > 1) {
        drop(true);
        return;
      }
      const t = e.touches[0],
        c = swipeCtx();
      sw = null;
      // the very edge of the screen belongs to the phone's own back gesture
      if (!c || t.clientX < 24 || t.clientX > innerWidth - 24 || (window.visualViewport?.scale || 1) > 1.02 || !swipeOk(e.target)) return;
      sw = { c, x: t.clientX, y: t.clientY, dx: 0, on: false, els: c.els, off: 0, h: [[e.timeStamp, t.clientX]] };
    },
    { passive: true },
  );
  document.addEventListener(
    'touchmove',
    e => {
      if (!sw) return;
      const t = e.touches[0],
        dx = t.clientX - sw.x,
        dy = t.clientY - sw.y;
      if (!sw.on) {
        if (Math.hypot(dx, dy) < 8) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.3 || !e.cancelable || XE.drag || XE.on) {
          sw = null;
          return;
        }
        sw.on = true;
      }
      if (e.cancelable) e.preventDefault();
      sw.dx = dx;
      sw.h.push([e.timeStamp, t.clientX]);
      if (sw.h.length > 5) sw.h.shift();
      const end = !sw.c.has(dx < 0 ? 1 : -1); // nothing past the ends: the page only gives a little
      sw.off = reduce ? 0 : dx * (end ? 0.08 : 0.45);
      if (!reduce) sw.els.forEach(el => (el.style.translate = sw.off + 'px'));
    },
    { passive: false },
  );
  document.addEventListener(
    'touchend',
    e => {
      if (!sw) return;
      if (!sw.on) {
        sw = null;
        return;
      }
      const { c, dx, h, off } = sw,
        d = dx < 0 ? 1 : -1,
        v = (h[h.length - 1][1] - h[0][1]) / Math.max(16, h[h.length - 1][0] - h[0][0]);
      const go =
        c.has(d) &&
        swipeCtx()?.k === c.k &&
        v * dx >= 0 &&
        (Math.abs(dx) > Math.min(110, innerWidth * 0.25) || (Math.abs(dx) > 30 && Math.abs(v) > 0.35));
      drop(!go);
      if (go) c.go(d, off);
    },
    { passive: true },
  );
  document.addEventListener('touchcancel', () => drop(true), { passive: true });
}
// swipe down from the top of the Wishlist to refresh it. The phone's own swipe down only works on pages that scroll the
// window (Home, Collection, Explore); the Wishlist scrolls inside its own pane, so it does the same thing here.
{
  const PULL = 64; // how far the circle has to come down
  let pt = null,
    going = false;
  const el = $('ptr');
  const show = (y, ease) => {
    el.style.transition = ease ? '' : 'none';
    el.style.translate = `0 ${y}px`;
    el.style.opacity = Math.min(1, y / 40);
    el.style.setProperty('--turn', y * 3 + 'deg');
    el.classList.toggle('ready', y >= PULL);
  };
  const hide = () => {
    pt = null;
    if (!going) show(0, true);
  };
  document.addEventListener(
    'touchstart',
    e => {
      if (pt?.on) hide();
      pt = null;
      if (going || e.touches.length > 1 || !e.target.closest('#pkWish')) return;
      if ($('pkWish').scrollTop > 0 || swipeCtx()?.k !== 't4' || (window.visualViewport?.scale || 1) > 1.02) return;
      pt = { x: e.touches[0].clientX, y: e.touches[0].clientY, on: false, d: 0 };
    },
    { passive: true },
  );
  document.addEventListener(
    'touchmove',
    e => {
      if (!pt) return;
      const dx = e.touches[0].clientX - pt.x,
        dy = e.touches[0].clientY - pt.y;
      if (!pt.on) {
        if (Math.hypot(dx, dy) < 8) return;
        // sideways goes to the page swipe above, up is a normal scroll
        if (dy <= 0 || Math.abs(dx) >= dy * 1.3 || !e.cancelable) {
          pt = null;
          return;
        }
        pt.on = true;
        el.hidden = false;
      }
      if (e.cancelable) e.preventDefault();
      pt.d = Math.max(0, Math.min(96, dy * 0.5));
      show(pt.d);
    },
    { passive: false },
  );
  document.addEventListener(
    'touchend',
    () => {
      if (!pt?.on) {
        pt = null;
        return;
      }
      if (pt.d < PULL) return hide();
      pt = null;
      going = true;
      show(PULL, true);
      el.classList.add('spin');
      navSave(); // the refreshed page opens on the Wishlist again, with the same brand picked
      setTimeout(() => location.reload(), 350);
    },
    { passive: true },
  );
  document.addEventListener('touchcancel', hide, { passive: true });
}
