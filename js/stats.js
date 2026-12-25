// ---------- stats ----------
let STY = '', // the year on screen; empty is all time
  STG = 'brand', // what the "used" bars are split by
  STMORE = false,
  STC = null; // the shop lists, for collection names and prices
const STBY = [
  ['brand', 'Brand'],
  ['coll', 'Collection'],
  ['color', 'Color'],
  ['finish', 'Finish'],
];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
// the biggest entry of { key: count }, or null
const topOf = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || null;
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const polishes = n => `${num(n)} polish${n === 1 ? '' : 'es'}`;

function stGroups(uses) {
  const g = {};
  let none = 0;
  all.forEach(p => {
    const ks =
      STG === 'brand'
        ? [p.brand]
        : STG === 'color'
          ? fams(p)
          : STG === 'finish'
            ? fins(p)
            : [p.coll || (STC && matchShop(p, STC)?.co?.[0])].filter(Boolean).map(c => p.brand + '|' + c);
    if (!ks.length) none++;
    ks.forEach(k => {
      const x = (g[k] ??= { n: 0, u: 0 });
      x.n++;
      if (uses(p)) x.u++;
    });
  });
  const name = k => (STG === 'color' ? FAML[k]?.[1] || k : STG === 'finish' ? FINL[k] || k : STG === 'coll' ? k.slice(k.indexOf('|') + 1) : k);
  return {
    none,
    rows: Object.entries(g)
      .map(([k, x]) => ({
        k,
        l: name(k),
        s: STG === 'coll' ? k.slice(0, k.indexOf('|')) : '',
        c: STG === 'color' ? FAML[k]?.[2] : null,
        ...x,
      }))
      .sort((a, b) => (STG === 'color' ? FAMI[a.k] - FAMI[b.k] : b.n - a.n || a.l.localeCompare(b.l))),
  };
}
// a bottle filled as far as the share of the collection used
const stBottle = f => {
  const y = 122 - 66 * f;
  return `<svg class="stb" viewBox="0 0 84 130" aria-hidden="true"><defs><clipPath id="stk"><rect x="8" y="54" width="68" height="70" rx="16"/></clipPath></defs><rect x="27" y="4" width="30" height="46" rx="7" fill="var(--pop)"/><rect x="33" y="10" width="4" height="34" rx="2" fill="#fff" opacity=".5"/><rect x="8" y="54" width="68" height="70" rx="16" fill="currentColor" opacity=".14"/>${f ? `<g clip-path="url(#stk)"><path d="M0 ${y}q21 -7 42 0t42 0V130H0z" fill="var(--acc)"/></g>` : ''}<rect x="8" y="54" width="68" height="70" rx="16" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="3"/><rect x="17" y="66" width="5" height="40" rx="2.5" fill="#fff" opacity=".45"/></svg>`;
};
function drawStats() {
  if (!STC)
    allCats().then(c => {
      STC = c;
      if (SCR === 'stats' && c.length) drawStats();
    });
  if (!all.length) {
    scrHTML('<p class="lead">Add some polishes and log a mani, and your stats show up here.</p>');
    return;
  }
  const every = manis(),
    years = [...new Set(every.map(m => m.date.slice(0, 4)))];
  if (STY && !years.includes(STY)) STY = '';
  const inY = d => d.startsWith(STY),
    ms = every.filter(m => inY(m.date)), // newest first
    uses = memoUses(inY),
    used = all.filter(uses),
    left = all.length - used.length,
    when = STY ? ` in ${STY}` : '';
  let h =
    years.length > 1
      ? `<div class="stc" role="group" aria-label="Time">${['', ...years].map(y => `<button data-sty="${y}" aria-pressed="${y === STY}">${y || 'All time'}</button>`).join('')}</div>`
      : '';
  h += `<div class="sthero">${stBottle(used.length / all.length)}<div><span class="big">${num(used.length)} <small>of ${num(all.length)}</small></span><p>polishes used${when}, ${used.length && !pct(used.length, all.length) ? 'under 1' : pct(used.length, all.length)}% of your collection.${left ? ` ${num(left)} still waiting for a turn.` : ' Every single one has had a turn!'}</p></div></div>`;
  if (!ms.length)
    h += `<div class="stnone"><p>Log your first mani and the fun numbers start here.</p><button class="pri" data-dynew>+ Add a mani</button></div>`;
  else h += stTiles(ms, uses);
  h += stUsed(uses);
  if (ms.length) h += stTop(used, uses) + stMonths(ms) + stFacts(ms, used, uses);
  scrHTML(h);
}
const memoUses = inY => {
  const m = new Map(all.map(p => [p.id, worn(p).filter(inY).length]));
  return p => m.get(p.id) || 0;
};
const stTile = (n, l) => `<div class="stt"><b>${n}</b><span>${l}</span></div>`;
function stTiles(ms, uses) {
  const days = [...new Set(ms.map(m => m.date))].sort(),
    total = all.reduce((a, p) => a + uses(p), 0),
    span = days.length > 1 ? (daysSince(days[0]) - daysSince(days.at(-1))) / (days.length - 1) : 0,
    pics = ms.reduce((a, m) => a + m.photos.filter(psrc).length, 0),
    month = today().slice(0, 7);
  const t = [
    stTile(num(ms.length), ms.length === 1 ? 'mani logged' : 'manis logged'),
    stTile(num(total), total === 1 ? 'polish use counted' : 'polish uses counted'),
  ];
  if (!STY || today().startsWith(STY)) t.push(stTile(num(ms.filter(m => m.date.startsWith(month)).length), 'this month'));
  if (span) t.push(stTile(span < 10 ? +span.toFixed(1) : Math.round(span), span === 1 ? 'day between manis' : 'days between manis'));
  if (pics) t.push(stTile(num(pics), pics === 1 ? 'mani photo' : 'mani photos'));
  return `<div class="sts">${t.join('')}</div>`;
}
function stUsed(uses) {
  const { rows, none } = stGroups(uses),
    // a collection you own one shade of is only ever 0 or 1
    l = STG === 'coll' ? rows.filter(r => r.n > 1) : rows,
    show = STMORE ? l : l.slice(0, 11),
    one = rows.length - l.length;
  return `<section class="stbox"><h3>How much you’ve used</h3><div class="stc" role="group" aria-label="Split by">${STBY.map(([k, n]) => `<button data-stg="${k}" aria-pressed="${k === STG}">${n}</button>`).join('')}</div>${
    show.length
      ? show
          .map(
            r =>
              `<div class="stu"><span class="stl">${r.c ? `<i style="background:${r.c}"></i>` : ''}<b>${esc(r.l)}</b>${r.s ? `<small>${esc(r.s)}</small>` : ''}</span><span class="stn"><b>${num(r.u)}</b> of ${num(r.n)}</span><span class="stm" aria-hidden="true"><i style="width:${r.u ? Math.max(2, (r.u / r.n) * 100) : 0}%"></i></span></div>`,
          )
          .join('')
      : `<p class="stp">${STC ? 'No collections with two or more of your polishes yet.' : 'Looking up collection names…'}</p>`
  }${l.length > show.length ? `<button data-stmore>Show all ${l.length}</button>` : ''}${
    STG === 'coll' && STC && (none || one)
      ? `<p class="stp">Left out: ${[one && `${one} collection${one > 1 ? 's' : ''} you own one shade of`, none && `${polishes(none)} with no collection name`].filter(Boolean).join(', and ')}.</p>`
      : STG === 'color' || STG === 'finish'
        ? `<p class="stp">A polish with two ${STG === 'color' ? 'colors' : 'finishes'} counts in both.</p>`
        : ''
  }</section>`;
}
function stTop(used, uses) {
  const l = [...used].sort((a, b) => uses(b) - uses(a) || lastWorn(b).localeCompare(lastWorn(a))).slice(0, 5);
  if (!l.length) return '';
  return `<section class="stbox"><h3>Most worn</h3>${l
    .map(
      (p, i) =>
        `<button class="strow" data-id="${esc(p.id)}"><span class="stk">${i + 1}</span><span class="mth">${art(p, 'st' + i, 1)}</span><span class="std"><b>${esc(p.name)}</b><small>${esc(p.brand)}</small></span><span class="stn"><b>${uses(p)}</b> ${uses(p) === 1 ? 'use' : 'uses'}</span></button>`,
    )
    .join('')}</section>`;
}
function stMonths(ms) {
  const now = new Date(),
    pad = n => String(n).padStart(2, '0'),
    l = Array.from({ length: 12 }, (_, i) => {
      const d = STY ? new Date(+STY, i, 1) : new Date(now.getFullYear(), now.getMonth() - 11 + i, 1),
        k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
      return { d, n: ms.filter(m => m.date.startsWith(k)).length, fut: d > now };
    }),
    mx = Math.max(1, ...l.map(x => x.n));
  if (!l.some(x => x.n)) return '';
  return `<section class="stbox"><h3>Manis by month</h3><p class="stp">${STY || 'The last 12 months'}</p><div class="stch" role="list">${l
    .map(
      ({ d, n, fut }) =>
        `<div role="listitem" aria-label="${esc(d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))}: ${n}"><b>${n || ''}</b><span${fut ? ' class="fut"' : ''}><i style="height:${(n / mx) * 100}%"></i></span><small>${esc(d.toLocaleDateString(undefined, { month: 'narrow' }))}</small></div>`,
    )
    .join('')}</div></section>`;
}
function stFacts(ms, used, uses) {
  const f = [],
    add = (k, v, d, id) => f.push({ k, v, d, id }),
    fam = {},
    fin = {},
    br = {},
    dow = {},
    pair = {};
  used.forEach(p => {
    const n = uses(p);
    br[p.brand] = (br[p.brand] || 0) + n;
    if (fins(p).includes('base')) return; // base coats don't say much about taste
    fam[fams(p)[0]] = (fam[fams(p)[0]] || 0) + n;
    fins(p).forEach(k => (fin[k] = (fin[k] || 0) + n));
  });
  ms.forEach(m => {
    const w = DOW[dyDate(m.date).getDay()];
    dow[w] = (dow[w] || 0) + 1;
    const ps = [...m.ps].sort();
    ps.forEach((a, i) =>
      ps.slice(i + 1).forEach(b => {
        const k = a + '|' + b;
        pair[k] = (pair[k] || 0) + 1;
      }),
    );
  });
  const c = topOf(fam),
    n = topOf(fin),
    b = topOf(br),
    w = topOf(dow),
    pr = topOf(pair);
  if (c) add('Signature color', FAML[c[0]]?.[1] || c[0], `Worn ${times(c[1])}`);
  if (n) add('Signature finish', FINL[n[0]] || n[0], `Worn ${times(n[1])}`);
  if (b) add('Go-to brand', b[0], `Worn ${times(b[1])}`);
  if (ms.length > 2) add('Favorite mani day', w[0], `${w[1]} of your ${ms.length} manis`);
  if (pr?.[1] > 1) {
    const [x, y] = pr[0].split('|').map(i => byId[i]);
    add('Best duo', `${x.name} + ${y.name}`, `Together ${times(pr[1])}`);
  }
  // full shop price shared out over every use
  const cost = used
    .map(p => {
      const x = STC && matchShop(p, STC),
        v = x && (x.cp || x.pr);
      return v ? { p, v: v / worn(p).length } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.v - b.v)[0];
  if (cost && worn(cost.p).length > 1) add('Best value', cost.p.name, `${money(cost.v)} a use so far`, cost.p.id);
  // the longest a polish sat between two uses
  let gap = null;
  all.forEach(p => {
    const l = worn(p);
    for (let i = 0; i + 1 < l.length; i++) {
      const g = daysSince(l[i + 1]) - daysSince(l[i]);
      if (l[i].startsWith(STY) && g > 30 && (!gap || g > gap.g)) gap = { p, g };
    }
  });
  if (gap) add('Best comeback', gap.p.name, `Back after ${num(gap.g)} days`, gap.p.id);
  // how soon everything has had a turn, going by how often something new gets used
  const firsts = all
      .map(p => worn(p).at(-1))
      .filter(Boolean)
      .sort(),
    left = all.length - firsts.length,
    span = firsts.length ? daysSince(firsts[0]) : 0;
  if (!STY && left && firsts.length > 2 && span >= 14) {
    const yrs = (left * span) / firsts.length / 365.25,
      by = new Date(Date.now() + yrs * 365.25 * 864e5);
    add(
      'At this pace',
      yrs > 60 ? 'You’re set for life' : by.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
      yrs > 60 ? `${num(left)} still to try` : 'when every polish has had a turn',
    );
  }
  const have = new Set(used.flatMap(fams)),
    own = FAM.filter(x => all.some(p => fams(p).includes(x[0]))),
    got = own.filter(x => have.has(x[0])),
    miss = own.filter(x => !have.has(x[0]));
  return `<section class="stbox"><h3>Rainbow check</h3><div class="stdots" aria-hidden="true">${own.map(x => `<i class="${have.has(x[0]) ? 'on' : ''}" style="--c:${x[2]}"></i>`).join('')}</div><p class="stp">${miss.length ? `${got.length} of ${own.length} color families worn${STY ? ` in ${STY}` : ''}. Still to go: ${esc(miss.map(x => x[1].toLowerCase()).join(', '))}.` : 'You’ve worn every color family you own!'}</p></section><section class="stfacts" aria-label="Fun facts">${f
    .map(x => {
      const t = x.id ? 'button' : 'div';
      return `<${t} class="stf"${x.id ? ` data-id="${esc(x.id)}"` : ''}><small>${x.k}</small><b>${esc(x.v)}</b><span>${esc(x.d)}</span></${t}>`;
    })
    .join('')}</section>`;
}
$('scr').addEventListener('click', e => {
  const y = e.target.closest('[data-sty]'),
    g = e.target.closest('[data-stg]');
  if (y) STY = y.dataset.sty;
  else if (g) {
    STG = g.dataset.stg;
    STMORE = false;
  } else if (e.target.closest('[data-stmore]')) STMORE = true;
  else return;
  drawStats();
  $('scr')
    .querySelector(y ? `[data-sty="${STY}"]` : `[data-stg="${STG}"]`)
    ?.focus({ preventScroll: true });
});
