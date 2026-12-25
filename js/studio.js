// a search box over a grid of polishes to pick from. Typing only refreshes the grid, so the keyboard and cursor stay put.
const pickBox = (id, ph, q, hits) =>
  `<div class="lpick"><input type="search" id="${id}" placeholder="${ph}" value="${esc(q)}" aria-label="Search"><div class="lhits">${hits}</div></div>`;
function pickHits(L, sug, q, max, attr, lead) {
  const hit = finder(q);
  L = hit ? L.filter(p => hit(words(p))) : sug.length ? [...sug, ...L.filter(p => !sug.includes(p))] : L;
  return `${!hit && sug.length ? `<p class="sub">${lead}</p>` : ''}<div class="lgrid">${
    L.slice(0, max)
      .map(
        (p, i) =>
          `<button ${attr}="${esc(p.id)}" class="ph" aria-label="${esc(p.name)}">${art(p, 'ph' + i, 1)}<small>${esc(p.name)}</small></button>`,
      )
      .join('') || '<p class="sub">No matches.</p>'
  }</div>`;
}
function pickBind(id, hits) {
  const i = $(id);
  if (i) i.oninput = () => setHTML(i.nextElementSibling, hits(i.value));
}
const plainBases = () => all.filter(p => !isTopper(p) && !fins(p).includes('base'));
const labHits = (b, t) => {
  const top = LAB.pick === 'top';
  return pickHits(
    top ? all.filter(isTopper) : plainBases(),
    top && b ? bestToppers(b, 8) : !top && t ? bestBases(t, 8) : [],
    LAB.q,
    60,
    'data-pk2',
    'Best matches first',
  );
};
function drawLab() {
  const b = LAB.base && byId[LAB.base],
    t = LAB.top && byId[LAB.top];
  const slot = (k, p, l) =>
    `<span class="dsw"><button class="slot${LAB.pick === k ? ' on' : ''}" data-slot="${k}">${p ? `<span class="sb ph">${art(p, 'ls' + k, 1)}</span><span><small>${l}</small><b>${esc(p.name)}</b><em>${esc(p.brand)}</em></span>` : `<span class="sb empty">+</span><span><small>${l}</small><b>Pick a polish</b></span>`}</button>${p ? `<button class="cx" data-lclr="${k}" aria-label="Clear ${l.toLowerCase()}, ${esc(p.name)}">×</button>` : ''}</span>`;
  const pick = LAB.pick ? pickBox('labQ', 'Search ' + (LAB.pick === 'top' ? 'toppers' : 'bases'), LAB.q, labHits(b, t)) : '';
  const cs = COMBOS();
  scrHTML(`<p class="lead">Pick a base and a topper to preview them together, then save the ones you love.</p>
  <div class="labw"><div class="lnail">${nailImg({ b, t }, 150, '', b || t ? 'Preview of ' + [b?.name, t?.name].filter(Boolean).join(' with ') : '')}</div><div class="lslots">${slot('base', b, 'Base')}${slot('top', t, 'Topper')}</div></div>${pick}
  ${b && t ? `<div class="lsave"><input id="labName" value="${esc(b.name + ' + ' + t.name)}" aria-label="Combo name"><button class="pri" id="labSave">Save combo</button></div>` : ''}
  <div class="combos"><h3>Your combos</h3>${
    cs.length
      ? `<div class="cgrid">${cs
          .map(c => {
            const B = byId[c.base],
              T = byId[c.top];
            return `<div class="combo"><button data-load="${esc(c.id)}">${nailImg({ b: B, t: T }, 64)}${(() => {
              const pr = [B?.name, T?.name].filter(Boolean).join(' + ');
              return `<b>${esc(c.name)}</b>${pr && pr !== c.name ? `<small>${esc(pr)}</small>` : ''}`;
            })()}</button><button class="cx" data-del="${esc(c.id)}" aria-label="Delete ${esc(c.name)}">×</button></div>`;
          })
          .join('')}</div>`
      : '<p class="sub">No combos yet. Saved combos show up here.</p>'
  }</div>`);
  pickBind('labQ', v => {
    LAB.q = v;
    return labHits(b, t);
  });
}
$('scr').addEventListener(
  'click',
  async e => {
    if (SCR === 'lab') {
      const x = e.target.closest('[data-lclr]');
      if (x) {
        // empties just this slot; the other polish and an open picker stay as they are
        LAB[x.dataset.lclr] = null;
        drawLab();
        $('scr').querySelector(`[data-slot="${x.dataset.lclr}"]`)?.focus({ preventScroll: true });
        return;
      }
      const s = e.target.closest('[data-slot]');
      if (s) {
        LAB.pick = LAB.pick === s.dataset.slot ? null : s.dataset.slot;
        LAB.q = '';
        drawLab();
        return;
      }
      const k = e.target.closest('[data-pk2]');
      if (k) {
        LAB[LAB.pick] = k.dataset.pk2;
        LAB.pick = LAB.base && LAB.top ? null : LAB.pick === 'base' ? 'top' : 'base';
        LAB.q = '';
        drawLab();
        return;
      }
      if (e.target.closest('#labSave')) {
        const id = 'combo-' + Date.now().toString(36);
        await db
          .doc('polishes/' + id)
          .set({ combo: true, name: $('labName').value.trim() || 'My combo', base: LAB.base, top: LAB.top, added: Date.now() })
          .catch(err => toast('Could not save: ' + (err?.message || err)));
        toast('Combo saved.');
        return;
      }
      const l = e.target.closest('[data-load]');
      if (l) {
        const c = DOCS.find(d => d.id === l.dataset.load);
        if (c) {
          LAB = { base: c.base, top: c.top, pick: null, q: '' };
          drawLab();
          scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        }
        return;
      }
      const d = e.target.closest('[data-del]');
      if (d) {
        const c = DOCS.find(x => x.id === d.dataset.del);
        if (!c) return;
        const { id, ...was } = c;
        await db
          .doc('polishes/' + id)
          .delete()
          .catch(() => {});
        toast(`Deleted ${c.name || 'the combo'}.`, () => db.doc('polishes/' + id).set(was));
        return;
      }
    }
    if (SCR === 'audit') {
      const f = e.target.closest('[data-fix]');
      if (f) {
        const c = f.dataset.c;
        await upd(f.dataset.fix, { color: c, families: [famOf(c)], own: true, okC: true });
        toast('Color updated.');
        return;
      }
      const o = e.target.closest('[data-ok]');
      if (o) {
        await upd(o.dataset.ok, { auditOk: byId[o.dataset.ok]?.color || null, okC: true });
        return;
      }
    }
  },
  true,
);
// ---------- designs: color combos, themes and nail art ideas ----------
// saved as docs in the same collection with design:true {name, theme, tech, ps:[polish ids], top, notes, added}
const TECH = [
  ['solid', 'Solid', 'One color on every nail.'],
  ['accent', 'Accent nail', 'One color, with the ring finger in another.'],
  ['skittle', 'Skittle', 'A different color on each nail.'],
  ['ombre', 'Ombre hand', 'Light to dark across the fingers.'],
  ['gradient', 'Gradient', 'Sponged from one color into the next on every nail.'],
  ['french', 'French tip', 'A base with a colored tip.'],
  ['stamp', 'Stamping', 'A pattern stamped over a base.'],
];
const TSLOT = {
  solid: ['Color'],
  accent: ['Main', 'Accent'],
  skittle: ['Color 1', 'Color 2', 'Color 3', 'Color 4', 'Color 5'],
  ombre: ['Color 1', 'Color 2', 'Color 3', 'Color 4', 'Color 5'],
  gradient: ['Bottom', 'Tip'],
  french: ['Base', 'Tip'],
  stamp: ['Base', 'Stamp'],
};
const DESIGNS = () => DOCS.filter(d => d.design).sort((a, b) => (b.added || 0) - (a.added || 0));
function designNails(d) {
  const P = (d.ps || []).map(i => byId[i]).filter(Boolean),
    t = (d.top && byId[d.top]) || null,
    F = [0, 1, 2, 3, 4];
  if (!P.length) return F.map(() => ({ t }));
  const a = P[0],
    b = P[1] || P[0];
  switch (d.tech) {
    case 'accent':
      return F.map(i => ({ b: i === 3 ? b : a, t }));
    case 'skittle':
      return F.map(i => ({ b: P[i % P.length], t }));
    case 'ombre': {
      const S = [...P].sort((x, y) => hsl(okHex(y.color))[2] - hsl(okHex(x.color))[2]);
      return F.map(i => ({ b: S[Math.min(S.length - 1, Math.floor((i * S.length) / 5))], t }));
    }
    case 'gradient':
      return F.map(() => ({ b: a, g: P[1] || null, t }));
    case 'french':
      return F.map(() => ({ b: a, tip: P[1] || null, t }));
    case 'stamp':
      return F.map(() => ({ b: a, st: P[1] || null, t }));
    default:
      return F.map(() => ({ b: a, t }));
  }
}
// theme ideas, built from what's on your shelf
const hIn = (h, a, b) => (a <= b ? h >= a && h <= b : h >= a || h <= b);
const sl = (h, s, l, fx) => p => {
  const [H, Sa, L] = hsl(okHex(p.color));
  if (h && !(Sa > 0.12 && hIn(H, h[0], h[1]))) return 0;
  if (Sa < s[0] || Sa > s[1] || L < l[0] || L > l[1]) return 0;
  let sc = 1;
  if (fx) for (const f of fins(p)) if (fx.includes(f)) sc += 0.6;
  return sc;
};
const DTHEMES = [
  {
    k: 'winter',
    n: 'Winter frost',
    d: 'Icy blues and snowy whites with a little sparkle.',
    m: [12, 1, 2],
    tech: 'skittle',
    s: [
      sl([180, 245], [0, 1], [0.5, 0.95]),
      sl(null, [0, 0.22], [0.68, 1], ['shimmer', 'metallic', 'holo']),
      sl([195, 250], [0.25, 1], [0.15, 0.5]),
      sl([170, 260], [0, 1], [0.3, 0.9], ['holo', 'flake', 'glitter', 'shimmer']),
    ],
  },
  {
    k: 'holiday',
    n: 'Holiday sparkle',
    d: 'Red, green and gold, all dressed up.',
    m: [11, 12],
    tech: 'skittle',
    s: [
      sl([345, 15], [0.45, 1], [0.22, 0.6]),
      sl([95, 165], [0.3, 1], [0.15, 0.5]),
      sl([35, 60], [0.3, 1], [0.35, 0.75], ['metallic', 'shimmer', 'glitter', 'holo']),
    ],
    top: 1,
  },
  {
    k: 'love',
    n: 'Love notes',
    d: 'Reds and pinks with one sweet accent.',
    m: [1, 2],
    tech: 'accent',
    s: [sl([340, 12], [0.45, 1], [0.2, 0.55]), sl([310, 350], [0.3, 1], [0.55, 0.9])],
  },
  {
    k: 'spring',
    n: 'Spring garden',
    d: 'Blossom, mint, lilac and butter.',
    m: [3, 4, 5],
    tech: 'skittle',
    s: [
      sl([320, 15], [0.2, 1], [0.68, 0.95]),
      sl([90, 175], [0.2, 1], [0.6, 0.92]),
      sl([250, 300], [0.15, 1], [0.6, 0.92]),
      sl([45, 70], [0.3, 1], [0.6, 0.92]),
    ],
  },
  {
    k: 'summer',
    n: 'Summer brights',
    d: 'Loud, juicy color on every finger.',
    m: [6, 7, 8],
    tech: 'skittle',
    s: [
      sl([10, 40], [0.6, 1], [0.4, 0.7]),
      sl([315, 345], [0.6, 1], [0.4, 0.7]),
      sl([45, 70], [0.6, 1], [0.45, 0.75]),
      sl([160, 200], [0.5, 1], [0.35, 0.65]),
      sl([80, 150], [0.55, 1], [0.35, 0.65]),
    ],
  },
  {
    k: 'ocean',
    n: 'Ocean day',
    d: 'Shallow water out to the deep sea.',
    m: [5, 6, 7, 8],
    tech: 'ombre',
    s: [
      sl([170, 200], [0.3, 1], [0.55, 0.9]),
      sl([170, 215], [0.3, 1], [0.3, 0.6]),
      sl([200, 245], [0.3, 1], [0.15, 0.45]),
      sl([210, 240], [0.3, 1], [0.05, 0.3]),
    ],
  },
  {
    k: 'fall',
    n: 'Fall harvest',
    d: 'Rust, mustard, wine and olive.',
    m: [9, 10, 11],
    tech: 'skittle',
    s: [
      sl([10, 35], [0.35, 1], [0.2, 0.5]),
      sl([38, 55], [0.4, 1], [0.3, 0.6]),
      sl([330, 10], [0.3, 1], [0.1, 0.35]),
      sl([55, 100], [0.2, 0.8], [0.15, 0.45]),
    ],
  },
  {
    k: 'spooky',
    n: 'Spooky season',
    d: 'Black, pumpkin, potion purple and slime green.',
    m: [10],
    tech: 'skittle',
    s: [
      sl(null, [0, 1], [0, 0.12]),
      sl([15, 38], [0.6, 1], [0.35, 0.65]),
      sl([265, 300], [0.35, 1], [0.15, 0.5]),
      sl([75, 130], [0.5, 1], [0.3, 0.6]),
    ],
  },
  {
    k: 'galaxy',
    n: 'Galaxy night',
    d: 'A deep base under something that sparkles.',
    m: [],
    tech: 'solid',
    s: [sl([220, 300], [0.2, 1], [0.04, 0.3])],
    top: 1,
  },
  {
    k: 'jewel',
    n: 'Jewel box',
    d: 'Emerald, sapphire, amethyst and ruby.',
    m: [],
    tech: 'skittle',
    s: [
      sl([130, 170], [0.35, 1], [0.12, 0.42]),
      sl([210, 240], [0.4, 1], [0.12, 0.45]),
      sl([270, 300], [0.3, 1], [0.12, 0.45]),
      sl([335, 10], [0.45, 1], [0.12, 0.42]),
    ],
  },
  {
    k: 'neutral',
    n: 'Quiet neutrals',
    d: 'Nudes, taupes and soft browns for every day.',
    m: [],
    tech: 'ombre',
    s: [sl([0, 50], [0, 0.45], [0.6, 0.9]), sl([0, 50], [0, 0.45], [0.35, 0.65]), sl([0, 50], [0, 0.5], [0.15, 0.4])],
  },
  {
    k: 'french',
    n: 'Modern French',
    d: 'A soft base with a bright tip.',
    m: [],
    tech: 'french',
    s: [sl(null, [0, 0.6], [0.72, 0.97]), sl(null, [0.45, 1], [0.3, 0.7])],
  },
  { k: 'mono', n: 'Shades of one', d: 'One color family, light to dark.', m: [], gen: 'mono' },
  { k: 'comp', n: 'Opposites attract', d: 'Two colors from across the color wheel.', m: [], gen: 'comp' },
  {
    k: 'stamp',
    n: 'Stamp it',
    d: 'A light base with a dark stamping polish.',
    m: [],
    tech: 'stamp',
    s: [sl(null, [0, 1], [0.6, 0.95]), sl(null, [0, 1], [0, 0.2])],
  },
];
const THN = Object.fromEntries(DTHEMES.map(t => [t.k, t.n]));
function ideaFor(T, n) {
  const r = seed(T.k + '|' + n + '|' + all.length),
    used = new Set(),
    bases = plainBases();
  const pick = f => {
    const c = bases
      .filter(p => !used.has(p.id))
      .map(p => [f(p), p])
      .filter(a => a[0] > 0)
      .sort((a, b) => b[0] - a[0])
      .slice(0, 8);
    if (!c.length) return null;
    const p = c[Math.floor(r() * c.length)][1];
    used.add(p.id);
    return p;
  };
  let ps = [],
    tech = T.tech,
    top = null;
  if (T.gen === 'mono') {
    const fam = {};
    bases.forEach(p => {
      const f = fams(p)[0];
      (fam[f] || (fam[f] = [])).push(p);
    });
    const ok = Object.entries(fam).filter(([f, a]) => a.length >= 3 && CHROMA.has(f));
    if (!ok.length) return null;
    const a = ok[Math.floor(r() * ok.length)][1],
      S = [...a].sort((x, y) => hsl(okHex(y.color))[2] - hsl(okHex(x.color))[2]),
      k = Math.min(5, S.length),
      o = Math.floor(r() * (S.length - k + 1));
    ps = [...new Set([...Array(k)].map((_, i) => S[Math.round((i * (S.length - 1)) / (k - 1))]))];
    if (S.length > k && o) ps = S.slice(o, o + k);
    tech = 'ombre';
  } else if (T.gen === 'comp') {
    const A = bases.filter(p => hsl(okHex(p.color))[1] > 0.4);
    for (let i = 0; i < 30 && !ps.length; i++) {
      const a = A[Math.floor(r() * A.length)];
      if (!a) break;
      const ha = hsl(okHex(a.color))[0],
        B = A.filter(b => hueD(hsl(okHex(b.color))[0], ha) > 150);
      if (B.length) ps = [a, B[Math.floor(r() * B.length)]];
    }
    tech = 'accent';
  } else
    for (const f of T.s) {
      const p = pick(f);
      if (p) ps.push(p);
    }
  if (T.top) {
    const ts = all.filter(isTopper),
      sp = ts.filter(p => fins(p).some(f => ['holo', 'flake', 'glitter'].includes(f)));
    const L = sp.length ? sp : ts;
    if (L.length) top = L[Math.floor(r() * L.length)];
  }
  if (ps.length < (TSLOT[tech].length === 1 ? 1 : 2) || (T.k === 'galaxy' && !top)) return null;
  return { theme: T.k, name: T.n, tech, ps: ps.map(p => p.id), top: top?.id || null };
}
// what goes well with the colors picked so far
function goesWith(sel, tech, n = 8) {
  const S = sel.filter(Boolean);
  if (!S.length) return [];
  const H = S.map(p => hsl(okHex(p.color)));
  return all
    .filter(p => !isTopper(p) && !S.includes(p) && !fins(p).includes('base'))
    .map(p => {
      const [h, s, l] = hsl(okHex(p.color));
      let sc = 0;
      for (const [h2, s2, l2] of H) {
        const d = hueD(h, h2),
          dl = Math.abs(l - l2);
        if (tech === 'ombre' || tech === 'gradient')
          sc += (s > 0.15 && s2 > 0.15 ? (d < 30 ? 1.4 : d < 60 ? 0.6 : 0) : s < 0.15 && s2 < 0.15 ? 1 : 0) + (dl > 0.08 && dl < 0.35 ? 0.6 : 0);
        else if (tech === 'french' || tech === 'stamp') sc += dl * 2 + (d > 120 ? 0.4 : 0);
        else sc += (s > 0.15 && s2 > 0.15 ? (d < 35 ? 0.8 : d > 150 ? 1.1 : d > 100 ? 0.7 : 0.2) : 0.6) + Math.min(0.5, dl);
      }
      return [sc / H.length, p];
    })
    .sort((a, b) => b[0] - a[0])
    .slice(0, n)
    .map(a => a[1]);
}
let DZ = { ed: null, pick: null, q: '', n: {}, f: 'all', more: false };
const dzNames = d => [...(d.ps || []).map(i => byId[i]?.name), d.top && byId[d.top]?.name].filter(Boolean).join(', ');
const dzSub = d => [THN[d.theme], TECH.find(t => t[0] === d.tech)?.[1]].filter(Boolean).join(' · ');
function drawDesigns() {
  if (DZ.ed) return drawDesignEd();
  const ds = DESIGNS(),
    th = [...new Set(ds.map(d => d.theme).filter(Boolean))],
    shown = DZ.f === 'all' ? ds : ds.filter(d => d.theme === DZ.f),
    mo = new Date().getMonth() + 1;
  const ideas = [...DTHEMES]
    .sort((a, b) => (b.m.includes(mo) ? 1 : 0) - (a.m.includes(mo) ? 1 : 0))
    .map(T => [T, ideaFor(T, DZ.n[T.k] || 0)])
    .filter(a => a[1]);
  scrHTML(`<p class="lead">Plan your next mani: color combos, themes and nail art ideas, painted with your own polishes.</p>
  <button class="pri dznew" data-dnew>+ New design</button>
  <section class="dzs"><h3>Your designs</h3>${
    ds.length
      ? `${th.length > 1 ? `<div class="moods dzf">${['all', ...th].map(k => `<button data-dflt="${esc(k)}" aria-pressed="${DZ.f === k}">${esc(k === 'all' ? 'All' : THN[k] || k)}</button>`).join('')}</div>` : ''}
    <div class="dgrid">${shown.map(d => `<button class="dcard" data-dopen="${esc(d.id)}">${handImg(designNails(d), 300, '', '')}<b>${esc(d.name)}</b><small>${esc(dzSub(d))}</small><small class="dnm">${esc(dzNames(d))}</small></button>`).join('')}</div>`
      : '<p class="sub">No designs yet. Start one, or save an idea below.</p>'
  }</section>
  <section class="dzs"><h3>Ideas from your shelf</h3><p class="sub">Made from polishes you own, in-season themes first. Shuffle for a new mix.</p>
    <div class="dgrid">${ideas
      .slice(0, DZ.more ? 99 : 6)
      .map(
        ([T, d]) =>
          `<div class="dcard idea">${handImg(designNails(d), 300, '', `${T.n}: ${dzNames(d)}`)}<b>${esc(T.n)}</b><small>${esc(T.d)}</small><small class="dnm">${esc(dzNames(d))}</small><span class="dbtns"><button data-dshuf="${T.k}">Shuffle</button><button class="pri" data-duse="${T.k}">Use this</button></span></div>`,
      )
      .join(
        '',
      )}</div>${!DZ.more && ideas.length > 6 ? `<button class="dzmore" data-dmore>Show ${ideas.length - 6} more ideas</button>` : ''}</section>`);
}
function drawDesignEd() {
  const ed = DZ.ed,
    labels = TSLOT[ed.tech] || TSLOT.solid,
    P = ed.ps.map(i => byId[i]),
    t = ed.top && byId[ed.top];
  const nSlots = Math.min(labels.length, Math.max(labels.length > 2 ? ed.ps.length + 1 : labels.length, 1));
  const slot = (k, p, l) =>
    `<span class="dsw"><button class="slot${DZ.pick === k ? ' on' : ''}" data-dsl="${k}">${p ? `<span class="sb ph">${art(p, 'ds' + k, 1)}</span><span><small>${esc(l)}</small><b>${esc(p.name)}</b><em>${esc(p.brand)}</em></span>` : `<span class="sb empty">+</span><span><small>${esc(l)}</small><b>${k === 'top' ? 'Add a topper' : 'Pick a polish'}</b>${k === 'top' ? '<em>Optional</em>' : ''}</span>`}</button>${p ? `<button class="cx" data-drm="${k}" aria-label="Remove ${esc(p.name)}">×</button>` : ''}</span>`;
  const top = DZ.pick === 'top',
    others = P.filter((p, i) => p && String(i) !== String(DZ.pick)),
    sug = DZ.pick === null ? [] : top ? (P[0] ? bestToppers(P[0], 8) : []) : goesWith(others, ed.tech);
  const hits = () => pickHits(top ? all.filter(isTopper) : plainBases(), sug, DZ.q, 80, 'data-dpk', 'Goes well with your picks first');
  const pick = DZ.pick === null ? '' : pickBox('dzQ', 'Search ' + (top ? 'toppers' : 'your polishes'), DZ.q, hits());
  const tc = TECH.find(x => x[0] === ed.tech) || TECH[0];
  scrHTML(`<div class="dzed"><div class="dzprev">${handImg(designNails(ed), 560, '', 'Preview of the design')}</div>
  <label class="dzl"><span>Name</span><input id="dzName" value="${esc(ed.name)}" placeholder="Name this design" maxlength="60"></label>
  <div class="dzl"><span>Style</span><div class="moods dzc">${TECH.map(([k, l]) => `<button data-dte="${k}" aria-pressed="${ed.tech === k}">${l}</button>`).join('')}</div><p class="sub">${esc(tc[2])}</p></div>
  <div class="dzl"><span>Colors</span><div class="dslots">${[...Array(nSlots)].map((_, i) => slot(String(i), P[i], labels[i])).join('')}${slot('top', t, 'Topper on every nail')}</div></div>${pick}
  <div class="dzl"><span>Theme</span><div class="moods dzc">${DTHEMES.map(T => `<button data-dth="${T.k}" aria-pressed="${ed.theme === T.k}">${esc(T.n)}</button>`).join('')}</div></div>
  <label class="dzl"><span>Notes</span><textarea id="dzNotes" rows="3" placeholder="Steps, stamping plate, nail art ideas" maxlength="600">${esc(ed.notes || '')}</textarea></label>
  <div class="dzb"><button class="pri" data-dsave>Save design</button><button data-dcancel>Cancel</button>${ed.id ? '<button class="dzdel" data-ddel>Delete</button>' : ''}</div></div>`);
  $('dzName').oninput = e => {
    ed.name = e.target.value;
  };
  $('dzNotes').oninput = e => {
    ed.notes = e.target.value;
  };
  pickBind('dzQ', v => {
    DZ.q = v;
    return hits();
  });
}
const dzTop = () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
function dzOpen(d) {
  DZ.ed = {
    id: d.id || null,
    name: d.name || '',
    theme: d.theme || null,
    tech: d.tech || 'solid',
    ps: [...(d.ps || [])].filter(i => byId[i]),
    top: d.top && byId[d.top] ? d.top : null,
    notes: d.notes || '',
    added: d.added || null,
  };
  DZ.pick = DZ.ed.ps.length ? null : '0';
  DZ.q = '';
  drawDesignEd();
  dzTop();
}
$('scr').addEventListener(
  'click',
  async e => {
    if (SCR !== 'designs') return;
    const T = e.target,
      ed = DZ.ed,
      c = s => T.closest(s);
    let b;
    if (c('[data-dnew]')) {
      dzOpen({});
      return;
    }
    if ((b = c('[data-dopen]'))) {
      const d = DOCS.find(x => x.id === b.dataset.dopen);
      if (d) dzOpen(d);
      return;
    }
    if (c('[data-dmore]')) {
      DZ.more = true;
      drawDesigns();
      return;
    }
    if ((b = c('[data-dflt]'))) {
      DZ.f = b.dataset.dflt;
      drawDesigns();
      return;
    }
    if ((b = c('[data-dshuf]'))) {
      const k = b.dataset.dshuf;
      DZ.n[k] = (DZ.n[k] || 0) + 1;
      drawDesigns();
      const t = $('scr').querySelector(`[data-dshuf="${k}"]`);
      t?.focus({ preventScroll: true });
      const im = t?.closest('.dcard')?.querySelector('img');
      if (im && !reduce)
        im.animate(
          [
            { opacity: 0.3, transform: 'scale(.97)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 320, easing: EASE },
        );
      return;
    }
    if ((b = c('[data-duse]'))) {
      const Th = DTHEMES.find(x => x.k === b.dataset.duse),
        d = Th && ideaFor(Th, DZ.n[Th.k] || 0);
      if (d) {
        dzOpen(d);
        DZ.pick = null;
        drawDesignEd();
      }
      return;
    }
    if (!ed) return;
    if ((b = c('[data-drm]'))) {
      const k = b.dataset.drm;
      if (k === 'top') ed.top = null;
      else ed.ps.splice(+k, 1);
      DZ.pick = null;
      drawDesignEd();
      return;
    }
    if ((b = c('[data-dsl]'))) {
      const k = b.dataset.dsl;
      DZ.pick = DZ.pick === k ? null : k;
      DZ.q = '';
      drawDesignEd();
      return;
    }
    if ((b = c('[data-dpk]'))) {
      const id = b.dataset.dpk,
        k = DZ.pick;
      if (k === 'top') ed.top = id;
      else {
        const i = Math.min(+k, ed.ps.length);
        ed.ps[i] = id;
        ed.ps = ed.ps.filter(Boolean);
      }
      const max = (TSLOT[ed.tech] || []).length;
      DZ.pick = k !== 'top' && ed.ps.length < Math.min(max, TSLOT[ed.tech].length > 2 ? 3 : max) ? String(ed.ps.length) : null;
      DZ.q = '';
      drawDesignEd();
      return;
    }
    if ((b = c('[data-dte]'))) {
      ed.tech = b.dataset.dte;
      ed.ps = ed.ps.slice(0, TSLOT[ed.tech].length);
      DZ.pick = null;
      drawDesignEd();
      return;
    }
    if ((b = c('[data-dth]'))) {
      ed.theme = ed.theme === b.dataset.dth ? null : b.dataset.dth;
      drawDesignEd();
      return;
    }
    if (c('[data-dcancel]')) {
      DZ.ed = null;
      DZ.pick = null;
      drawDesigns();
      dzTop();
      return;
    }
    if (c('[data-dsave]')) {
      if (!ed.ps.length) {
        toast('Pick at least one polish first.');
        DZ.pick = '0';
        drawDesignEd();
        return;
      }
      const id = ed.id || 'design-' + Date.now().toString(36),
        name = ed.name.trim() || (ed.theme ? THN[ed.theme] : ed.ps.map(i => byId[i]?.name).join(' + '));
      await db
        .doc('polishes/' + id)
        .set({
          design: true,
          name,
          theme: ed.theme || null,
          tech: ed.tech,
          ps: ed.ps,
          top: ed.top || null,
          notes: (ed.notes || '').trim(),
          added: ed.added || Date.now(),
        })
        .then(() => {
          toast(ed.id ? 'Design updated.' : 'Design saved.');
          DZ.ed = null;
          DZ.pick = null;
          DZ.f = 'all';
          drawDesigns();
          dzTop();
        })
        .catch(err => toast('Could not save: ' + (err?.message || err)));
      return;
    }
    if (c('[data-ddel]') && db && ed.id) {
      const d = DOCS.find(x => x.id === ed.id);
      if (!d) return;
      const { id, ...keep } = d;
      await db
        .doc('polishes/' + ed.id)
        .delete()
        .catch(() => {});
      DZ.ed = null;
      DZ.pick = null;
      drawDesigns();
      dzTop();
      toast(`Deleted ${d.name}.`, () => db.doc('polishes/' + id).set(keep));
      return;
    }
  },
  true,
);
