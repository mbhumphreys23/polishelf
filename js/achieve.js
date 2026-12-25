// ---------- secret achievements ----------
// Each one is earned from the mani diary: only manis with a photo count, so nothing goes off by a stray tap.
// What you find is kept in localStorage and goes along in backups (PREFS in js/core.js).
const AWK = 'varnish-vault-awards',
  ICK = 'varnish-vault-icon';
const awGet = () => {
  try {
    return { got: {}, ...JSON.parse(localStorage.getItem(AWK) || '{}') };
  } catch {
    return { got: {} };
  }
};
const awSet = a => {
  try {
    localStorage.setItem(AWK, JSON.stringify(a));
    return true;
  } catch {
    return false; // storage is full: say nothing now, it is found again next time
  }
};
const awHas = k => !!awGet().got[k];

// ----- the app's own bottle, and the ones you can unlock -----
const BOTTLES = {
  classic: {
    n: 'Classic',
    body: ['#290e33', '#4a1a5c', '#896a95', '#4a1a5c', '#290e33'],
    cap: ['#826b39', '#ead5a7', '#d9b25f', '#826b39', '#a38647'],
  },
  prism: {
    n: 'Prism',
    body: ['#8e1f3f', '#d9772b', '#d8c04a', '#2f9e74', '#2b62b8', '#5b2f97'],
    cap: ['#6d6f78', '#f2f3f7', '#c3c6d0', '#6d6f78', '#8f929c'],
  },
  confetti: {
    n: 'Confetti',
    body: ['#0b0d18', '#1a1e35', '#4c5475', '#1a1e35', '#0b0d18'],
    cap: ['#826b39', '#ead5a7', '#d9b25f', '#826b39', '#a38647'],
    bits: true,
  },
  duo: {
    n: 'Two-tone',
    body: ['#0c4650', '#14808a', '#6db9bd', '#14808a', '#0c4650'],
    half: ['#8a2d16', '#e0633a', '#f3a582', '#e0633a', '#8a2d16'],
    cap: ['#1a1a1d', '#6c6c74', '#3a3a40', '#1a1a1d', '#29292d'],
  },
};
const bottleSVG = (k, uid) => {
  const b = BOTTLES[k] || BOTTLES.classic,
    body = 'M76 92H124Q138 92 138 106V158Q138 172 124 172H76Q62 172 62 158V106Q62 92 76 92z',
    grad = (id, c, at) =>
      `<linearGradient id="${id}${uid}" x1="0" x2="1">${c.map((x, i) => `<stop offset="${at ? at[i] : i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient>`,
    five = [0, 0.3, 0.55, 0.8, 1];
  let bits = '';
  if (b.bits) {
    const r = seed('confetti');
    for (let i = 0; i < 46; i++) {
      const x = 64 + r() * 72,
        y = 95 + r() * 74,
        z = 3 + r() * 4;
      bits += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${z.toFixed(1)} ${(z * 0.3).toFixed(1)} ${(-z * 0.5).toFixed(1)} ${(z * 0.8).toFixed(1)}z" fill="${['#f2c14e', '#e4572e', '#4fc3c7', '#9fd356', '#b79cf0', '#f7f3e8'][i % 6]}" transform="rotate(${(r() * 180) | 0} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }
  }
  return `<defs>${grad('p', b.body, b.body.length === 5 ? five : null)}${grad('c', b.cap.slice(0, 4), [0, 0.35, 0.6, 1])}${b.half ? grad('h', b.half, five) : ''}<clipPath id="k${uid}"><path d="${body}"/></clipPath></defs><path d="M88 28H112Q116 28 116 32V88Q116 92 112 92H88Q84 92 84 88V32Q84 28 88 28z" fill="url(#c${uid})"/>${[88, 92, 96, 100, 104, 108, 112].map(x => `<path d="M${x} 31V89" stroke="#000" stroke-opacity=".2" stroke-width=".9"/>`).join('')}<path d="${body}" fill="url(#p${uid})"/><g clip-path="url(#k${uid})">${b.half ? `<path d="M62 92H138L62 172z" fill="url(#h${uid})"/>` : ''}${bits}<rect x="62" y="160" width="76" height="12" fill="#fff" fill-opacity=".28"/><rect x="62" y="160" width="76" height="1.2" fill="#fff" fill-opacity=".5"/><rect x="62" y="92" width="76" height="14.4" fill="#fff" fill-opacity=".12"/></g><path d="M72.6 109.6V150.4" stroke="#fff" stroke-opacity=".6" stroke-width="4.6" stroke-linecap="round"/><path d="M128.9 112v11.2" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/><path d="${body}" fill="none" stroke="${b.body[0]}" stroke-opacity=".5" stroke-width="1"/><rect x="78" y="86" width="44" height="8" rx="3" fill="${b.cap[4]}"/>`;
};
const bottleIcon = (k, uid) => `<svg viewBox="56 24 88 152" aria-hidden="true">${bottleSVG(k, uid)}</svg>`;
const iconNow = () => {
  let k = null;
  try {
    k = localStorage.getItem(ICK);
  } catch {}
  return AWARDS.some(a => a.icon === k && awHas(a.k)) ? k : 'classic';
};
// the bottle at the top of the app changes at once. Android can also pick up the Home Screen icon from the manifest (index.html
// points at the same one on the next open); an iPhone keeps the icon it was installed with
function iconApply() {
  const k = iconNow(),
    l = document.querySelector('link[rel=manifest]'),
    want = 'manifest-' + k + '.webmanifest';
  document.querySelector('.bar .logo').innerHTML = bottleSVG(k, 'vv');
  document.querySelector('link[rel=icon]').href =
    'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="56 24 88 152">${bottleSVG(k, 'f')}</svg>`);
  const has = l.getAttribute('href');
  if (k !== 'classic') l.href = want;
  else if (/^manifest-(prism|confetti|duo)\./.test(has)) l.href = 'manifest.webmanifest';
}
function iconSet(k) {
  try {
    k === 'classic' ? localStorage.removeItem(ICK) : localStorage.setItem(ICK, k);
  } catch {}
  iconApply();
  toast(
    IOSWEB
      ? 'Your new bottle is at the top of the app. iPhones don’t let an app change its Home Screen icon.'
      : 'Your new bottle is at the top of the app. The Home Screen icon can take a day or two, and your phone may ask first.',
  );
}

// ----- what counts -----
// every mani with a photo, oldest first: {d: 'yyyy-mm-dd', ps: [polishes]}
const awManis = () =>
  manis()
    .filter(m => m.photos.length && m.ps.length)
    .map(m => ({ d: m.date, ps: m.ps.map(i => byId[i]) }))
    .reverse();
const noTop = m => m.ps.filter(p => !isTopper(p) && !fins(p).includes('base'));
const seasonOf = d => Math.floor((+d.slice(5, 7) % 12) / 3);
// manis on different days that all share a color family
const oneColor = l => {
  const r = l.map(noTop);
  return new Set(l.map(m => m.d)).size === l.length && r.every(x => x.length) && FAM.some(([f]) => r.every(x => x.every(p => fams(p).includes(f))));
};
const COUPON_AT = 25; // manis for the free polish
// prog: [how far, out of], for the bar on the tile; one without a test of its own is found when the bar is full
const AWARDS = [
  {
    k: 'spectrum',
    n: 'Full Spectrum',
    hint: 'Why pick a favorite color when there’s a whole rainbow?',
    d: 'You’ve worn every color family.',
    icon: 'prism',
    prog: M => {
      const f = new Set(M.flatMap(m => m.ps.flatMap(fams)));
      return [FAM.filter(x => f.has(x[0])).length, FAM.length];
    },
  },
  {
    k: 'manis',
    n: 'Polish Pro',
    hint: 'Just keep painting. This one is counting.',
    d: `You’ve logged ${COUPON_AT} manis.`,
    coupon: true,
    prog: M => [new Set(M.map(m => m.d)).size, COUPON_AT], // one a day at most
  },
  {
    k: 'seasons',
    n: 'Four Seasons',
    hint: 'Snow, blossoms, sunshine, falling leaves. Paint through them all.',
    d: 'You’ve logged a mani in winter, spring, summer and fall.',
    theme: 'seasons',
    prog: M => [new Set(M.map(m => seasonOf(m.d))).size, 4],
  },
  {
    k: 'dead',
    n: 'Back from the Dead',
    hint: 'Someone at the back of the drawer misses you.',
    d: 'You wore a polish that had been sitting unused for over a year.',
    theme: 'graveyard',
    test: M =>
      M.some(m =>
        m.ps.some(p => {
          const before = worn(p).find(d => d < m.d); // newest first, so this is the wear just before
          return !!before && daysSince(before) - daysSince(m.d) >= 365;
        }),
      ),
  },
  {
    k: 'scientist',
    n: 'Mad Scientist',
    hint: 'What happens in the lab shouldn’t stay in the lab.',
    d: 'You wore a combo you made in the layering lab.',
    theme: 'laboratory',
    test: M => COMBOS().some(c => M.some(m => ymd(c.added || 0) <= m.d && [c.base, c.top].every(i => m.ps.some(p => p.id === i)))),
  },
  {
    k: 'ten',
    n: 'Ten for Ten',
    hint: 'Can’t choose just one? Then don’t.',
    d: 'You wore a different polish on every nail.',
    icon: 'confetti',
    prog: M => [Math.max(0, ...M.map(m => new Set(m.ps.map(p => p.id)).size)), 10],
  },
  {
    k: 'mono',
    n: 'Monochrome Month',
    hint: 'Find a color you love and stay loyal for a while.',
    d: 'You wore four manis in a row from one color family.',
    theme: 'lacquer',
    test: M => M.some((_, i) => i + 4 <= M.length && oneColor(M.slice(i, i + 4))),
    prog: M => [[4, 3, 2, 1].find(n => n <= M.length && oneColor(M.slice(-n))) || 0, 4], // the run you are on now
  },
  {
    k: 'opposites',
    n: 'Opposites Attract',
    hint: 'Two colors that should clash, but can’t stay apart.',
    d: 'You paired two colors from opposite sides of the color wheel.',
    icon: 'duo',
    test: M =>
      M.some(m => {
        const l = noTop(m);
        if (l.length !== 2) return false; // just the pair: a rainbow mani always holds some opposites
        const [a, b] = l.map(p => hsl(pcol(p)));
        return a[1] > 0.3 && b[1] > 0.3 && hueD(a[0], b[0]) >= 150;
      }),
  },
];

// ----- finding one -----
const awDone = (x, M) => {
  if (x.test) return x.test(M);
  const [n, of] = x.prog(M);
  return n >= of;
};
let awTm = 0,
  awQueue = [];
// waits a little after each change, so a mani that is undone right away doesn't count
function awCheck() {
  clearTimeout(awTm);
  awTm = setTimeout(() => {
    const a = awGet(),
      left = AWARDS.filter(x => !a.got[x.k]);
    if (!left.length) return;
    const M = awManis(),
      now = M.length
        ? left.filter(x => {
            try {
              return awDone(x, M);
            } catch (e) {
              console.log('achievement', x.k, e);
              return false;
            }
          })
        : [];
    if (!now.length) return;
    now.forEach(x => (a.got[x.k] = today()));
    if (now.some(x => x.coupon)) a.tell = 1;
    if (!awSet(a)) return;
    awQueue.push(...now.map(x => x.k));
    couponTell();
    awShow();
    if (SCR === 'awards') drawAwards();
  }, 5000);
}
const wonOn = () => !!$('won')?.open;
// pops up only when nothing else is open or being filled in
function awShow() {
  if (!awQueue.length || wonOn()) return;
  if (midway() || document.hidden || document.querySelector('dialog[open]') || !$('lbx').hidden) {
    setTimeout(awShow, 3000);
    return;
  }
  const k = awQueue.shift(),
    a = AWARDS.find(x => x.k === k);
  let el = $('won');
  if (!el) {
    el = document.createElement('dialog');
    el.id = 'won';
    el.setAttribute('aria-labelledby', 'wonT');
    el.addEventListener('cancel', e => {
      e.preventDefault();
      wonClose();
    });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-won]');
      if (!b) return;
      const x = AWARDS.find(y => y.k === el.dataset.k),
        go = b.dataset.won === 'go';
      wonClose();
      if (go) x.coupon ? setTimeout(() => goAwards(), 60) : awUse(x);
    });
    document.body.append(el);
  }
  el.dataset.k = a.k;
  const r = seed(a.k),
    cs = ['#dc1f5b', '#b9a3f5', '#ffd45c', '#5cc6c0', '#3b6bd6', '#ff8fb5'];
  el.innerHTML = `<div class="wonC" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="left:${(r() * 100).toFixed(0)}%;background:${cs[i % 6]};animation-delay:${(r() * 0.7).toFixed(2)}s;rotate:${(r() * 180).toFixed(0)}deg"></i>`).join('')}</div><p class="wonK">Secret achievement found</p>${awArt(a, 'w')}<h2 id="wonT">${a.n}</h2><p>${a.d} ${REWARD(a)}</p><div class="tbtns"><button data-won="no">Later</button><button class="pri" data-won="go">${USE(a)}</button></div>`;
  el.showModal();
  hPush();
  navigator.vibrate?.([20, 60, 20]);
}
function wonClose() {
  if (!wonOn()) return;
  $('won').close();
  hPopped();
  if (awQueue.length) setTimeout(awShow, 700);
}
const goAwards = () => {
  if (!$('detail').hidden) closeDetail();
  if (!$('picker').hidden) closePicker();
  if (SCR !== 'awards') showScr('awards');
};
const thOf = a => THEMES.find(t => t[0] === a.theme);
const REWARD = a =>
  a.coupon
    ? 'Your prize: one free polish, any one you like. Matt will get a note about it.'
    : a.theme
      ? `You unlocked a new theme, ${thOf(a)[1]}.`
      : `You unlocked a new app icon, the ${BOTTLES[a.icon].n} bottle.`;
const USE = a => (a.coupon ? 'See my coupon' : a.theme ? 'Use theme' : 'Use icon');
function awUse(a) {
  if (a.icon) iconSet(a.icon);
  if (a.theme) {
    TH = { ...TH, id: a.theme, c: null };
    saveTheme();
    toast('New theme on. You can change it any time in Settings, under Themes.');
  }
  if (SCR === 'awards') drawAwards();
  if (SCR === 'themes') drawThemes();
}

// ----- the coupon: earning it and cashing it in each send Matt a note, through the same form as Help -----
let couponBusy = false;
async function couponTell() {
  const a = awGet();
  if (couponBusy || !a.got.manis || (!a.tell && !a.want)) return;
  couponBusy = true;
  try {
    if (a.tell) {
      await noteSend(
        'idea',
        'Free polish coupon earned!',
        `The secret achievement “Polish Pro” was found, for logging ${COUPON_AT} manis. It comes with a coupon for one free polish.`,
      );
      awSet({ ...awGet(), tell: 0 });
    }
    if (a.want) {
      await noteSend('idea', 'Free polish coupon: ' + a.want, 'The free polish coupon was cashed in for: ' + a.want);
      awSet({ ...awGet(), want: '' });
    }
  } catch {
    // no connection: it stays marked and goes out later
  }
  couponBusy = false;
  if (SCR === 'awards') drawAwards();
}
addEventListener('online', couponTell);
function couponHTML(a) {
  if (a.chose)
    return `<div class="coup used"><small>Good for</small><b>One free polish</b><p>Cashed in for <strong>${esc(a.chose)}</strong> on ${esc(fmtD(a.on))}. ${a.want ? 'Matt will hear about it as soon as you’re online.' : 'Matt has been told.'}</p></div>`;
  return `<form class="coup" id="coup"><small>Good for</small><b>One free polish</b><p>Any one you like. ${a.tell ? '' : 'Matt knows you earned it. '}Pick now, or save it for later.</p><label for="coupIn">Which polish?</label><input id="coupIn" list="coupL" maxlength="80" autocomplete="off" placeholder="Name and brand"><datalist id="coupL">${WISH.map(w => `<option value="${esc(w.name + ', ' + w.brand)}">`).join('')}</datalist><button class="pri">Cash it in</button></form>`;
}

// ----- the screen -----
const awArt = (a, uid) => {
  if (a.icon) return `<span class="awA">${bottleIcon(a.icon, uid + a.k)}</span>`;
  if (a.coupon)
    return '<span class="awA awTk"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M10 30h80v13a7 7 0 0 0 0 14v13H10V57a7 7 0 0 0 0-14z" fill="#d9b25f"/><path d="M64 34v32" stroke="#4a1a5c" stroke-width="2.5" stroke-dasharray="4 4"/><path d="M37 38l3.8 7.8 8.6 1.2-6.2 6 1.5 8.6-7.7-4.1-7.7 4.1 1.5-8.6-6.2-6 8.6-1.2z" fill="#4a1a5c"/></svg></span>';
  const f = thOf(a)[4];
  return `<span class="awA" style="${funBg(f).replace(/"/g, '&quot;')}"><i style="background:${f.c.card};color:${f.c.ink};font-family:'${f.fh}',var(--fh)">Aa</i></span>`;
};
const barHTML = (x, M) => {
  if (!x.prog) return '';
  const [n, of] = x.prog(M),
    v = Math.min(n, of);
  return `<span class="awB"><span class="awBt"><i style="width:${(v / of) * 100}%"></i></span><small>${v} of ${of}</small></span>`;
};
const awHints = new Set(); // hints turned over, until the app closes
function drawAwards() {
  const a = awGet(),
    got = AWARDS.filter(x => a.got[x.k]).sort((x, y) => !!y.coupon - !!x.coupon || a.got[y.k].localeCompare(a.got[x.k])),
    n = AWARDS.length,
    M = awManis(),
    on = x => (x.theme ? TH.id === x.theme && !TH.c : x.icon ? iconNow() === x.icon : false);
  if (got.some(x => x.theme)) fontLink('thfSec', fontsURL(FUN.filter(f => f.sec && awHas(f.sec))));
  scrHTML(
    `<p class="lead">${
      got.length === n
        ? `You found all ${n} secret achievements. Take a bow.`
        : `${n} achievements to find, and each one unlocks something. Tap one for a hint. They all love a mani diary photo.`
    }</p><div class="awP" role="img" aria-label="${got.length} of ${n} found">${AWARDS.map((_, i) => `<i${i < got.length ? ' class="on"' : ''}></i>`).join('')}<b>${got.length} of ${n}</b></div><div class="awG">${got
      .map(
        x =>
          `<div class="aw${x.coupon ? ' wide' : ''}">${awArt(x, 's')}<b>${x.n}</b><small>${x.d}</small><small>${esc(fmtD(a.got[x.k]))}</small>${x.coupon ? couponHTML(a) : `<button data-awu="${x.k}"${on(x) ? ' disabled' : ''}>${on(x) ? 'In use' : USE(x)}</button>`}</div>`,
      )
      .join('')}${AWARDS.filter(x => !a.got[x.k])
      .map(
        x =>
          `<button class="aw no" data-hint="${x.k}" aria-expanded="${awHints.has(x.k)}"><span class="awA" aria-hidden="true">?</span><b>${x.n}</b>${awHints.has(x.k) ? `<small>${x.hint}</small>` : ''}${barHTML(x, M)}</button>`,
      )
      .join('')}</div>`,
  );
}
$('scr').addEventListener('click', e => {
  const b = SCR === 'awards' && e.target.closest('[data-awu]');
  if (b) awUse(AWARDS.find(x => x.k === b.dataset.awu));
  const h = SCR === 'awards' && e.target.closest('[data-hint]');
  if (h) {
    const k = h.dataset.hint;
    awHints.delete(k) || awHints.add(k);
    drawAwards();
    $('scr').querySelector(`[data-hint="${k}"]`)?.focus({ preventScroll: true });
  }
  const i = SCR === 'themes' && e.target.closest('[data-icon]');
  if (i) {
    iconSet(i.dataset.icon);
    drawThemes();
  }
});
$('scr').addEventListener('submit', e => {
  if (e.target.id !== 'coup') return;
  e.preventDefault();
  const v = $('coupIn').value.trim();
  if (!v) {
    toast('Type the polish you’d like first.');
    $('coupIn').focus();
    return;
  }
  const was = awGet();
  if (was.chose) return;
  awSet({ ...was, chose: v, on: today(), want: v });
  drawAwards();
  couponTell();
});
// Themes shows the app icons once there is one to choose
const iconsHTML = () => {
  const l = AWARDS.filter(a => a.icon && awHas(a.k)).map(a => a.icon);
  return l.length
    ? `<div class="sec"><h3>App icon</h3><p>${IOSWEB ? 'Changes the bottle at the top of the app. iPhones keep the Home Screen icon as it is.' : 'Changes the bottle at the top of the app. Your Home Screen icon can take a day or two to follow, and your phone may ask first.'}</p><div class="icos">${['classic', ...l].map(k => `<button data-icon="${k}" aria-pressed="${iconNow() === k}">${bottleIcon(k, 'i' + k)}${BOTTLES[k].n}</button>`).join('')}</div></div>`
    : '';
};
iconApply();
setTimeout(couponTell, 4000);
