const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const okHex = h => (/^#[0-9a-f]{6}$/i.test(h || '') ? h : '#999999');
const okImg = s => /^(img|img\/u|catalog\/img)\/[a-z0-9~_-]+\.webp$/i.test(s || '');
// photos you add on this phone live in the phone's own storage (IndexedDB); everything else loads from the site as you view it
const PH = {};
const psrc = s => (!s ? null : s.startsWith('idb:') ? PH[s] || null : okImg(s) ? s : null);
const IDB = (() => {
  let p;
  const open = () =>
    (p ??= new Promise((ok, no) => {
      const r = indexedDB.open('polishelf', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    }));
  const tx = async (m, f) => {
    const d = await open();
    return new Promise((ok, no) => {
      const t = d.transaction('photos', m),
        r = f(t.objectStore('photos'));
      t.oncomplete = () => ok(r?.result);
      t.onerror = () => no(t.error);
    });
  };
  return {
    put: (k, v) => tx('readwrite', s => s.put(v, k)),
    get: k => tx('readonly', s => s.get(k)),
    del: k => tx('readwrite', s => s.delete(k)),
    keys: () => tx('readonly', s => s.getAllKeys()),
    vals: () => tx('readonly', s => s.getAll()),
  };
})();
// your collection lives on the phone (localStorage); a new phone starts with no polishes.
// Phones from before version 75 started with the list in polishes.json; they get that list back if their copy can't be read
const LocalDB = (() => {
  const K = 'polishelf-polishes';
  let docs = {},
    telling = false,
    failed = false;
  const subs = new Set();
  const snap = () => ({ docs: Object.entries(docs).map(([id, d]) => ({ id, data: () => d })) });
  // several saves in a row (a whole set, for example) redraw the screen once
  const tell = () => {
    if (telling) return;
    telling = true;
    queueMicrotask(() => {
      telling = false;
      const x = snap();
      subs.forEach(f => {
        try {
          f(x);
        } catch (e) {
          console.error(e);
        }
      });
    });
  };
  const write = () => {
    try {
      localStorage.setItem(K, JSON.stringify(docs));
    } catch {
      throw new Error('this phone is out of storage space for the app');
    }
  };
  // change one polish; when it can't be saved, put the old one back so the screen never shows something that isn't stored
  const put = (id, d) => {
    const had = id in docs,
      old = docs[id];
    if (d === undefined) delete docs[id];
    else docs[id] = d;
    try {
      write();
    } catch (e) {
      if (had) docs[id] = old;
      else delete docs[id];
      throw e;
    }
    tell();
  };
  const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  const ready = (async () => {
    const raw = localStorage.getItem(K);
    if (raw) {
      try {
        docs = JSON.parse(raw) || {};
        return;
      } catch {
        try {
          localStorage.setItem(K + '-damaged', raw);
        } catch {}
      }
    } // keep an unreadable copy aside rather than writing over it
    else
      try {
        localStorage.setItem('varnish-vault-tour', 'todo'); // a brand new phone: show the intro tour (js/guide.js)
      } catch {}
    if (!raw || localStorage.getItem('varnish-vault-empty')) {
      try {
        write();
        // remember it, and skip the one-time fixes meant for the starting list (js/start.js)
        ['varnish-vault-empty', 'varnish-vault-specs-1', 'varnish-vault-own-1'].forEach(k => localStorage.setItem(k, '1'));
      } catch (e) {
        console.log('empty start', e);
      }
      return;
    }
    try {
      const r = await fetch('polishes.json', { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      (await r.json()).forEach(({ id, ...d }) => (docs[id] = d));
      write();
    } catch (e) {
      failed = true;
      console.log('seed', e);
    }
  })();
  return {
    ready,
    all: () => docs,
    failed: () => failed,
    replace(n) {
      const old = docs;
      docs = n;
      try {
        write();
      } catch (e) {
        docs = old;
        throw e;
      }
      tell();
    },
    doc(path) {
      const id = path.split('/').pop();
      return {
        async set(d) {
          put(id, clean(d));
        },
        async update(d) {
          if (!docs[id]) throw new Error('that polish is gone');
          put(id, { ...docs[id], ...clean(d) });
        },
        async delete() {
          put(id);
        },
      };
    },
    collection() {
      return {
        onSnapshot(f) {
          subs.add(f);
          ready.then(() => f(snap()));
          return () => subs.delete(f);
        },
      };
    },
  };
})();
const LocalAssets = {
  async upload(file) {
    const b = await shrink(await loadImg(file), 1000);
    const id = 'idb:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await IDB.put(id, b);
    PH[id] = URL.createObjectURL(b);
    return { id };
  },
};
const photosReady = (async () => {
  try {
    const [ks, vs] = await Promise.all([IDB.keys(), IDB.vals()]);
    ks.forEach((k, i) => {
      if (vs[i]) PH[k] = URL.createObjectURL(vs[i]);
    });
  } catch (e) {
    console.log('photos', e);
  }
})();
const db = LocalDB,
  assets = LocalAssets;
const ymd = t => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const asData = b =>
  new Promise(ok => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.readAsDataURL(b);
  });
// a backup holds the collection, your photos and how you set the app up
const BKK = 'varnish-vault-backup-at',
  PREFS = ['swatchbook-theme', 'swatchbook-xorder', 'swatchbook-skin', 'varnish-vault-awards', 'varnish-vault-icon'];
const saveFile = (blob, name) => {
  const a = document.createElement('a'),
    u = URL.createObjectURL(blob);
  a.href = u;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 6e4);
};
async function backup() {
  try {
    const ph = {};
    for (const k of await IDB.keys()) {
      const b = await IDB.get(k);
      if (b instanceof Blob) ph[k] = await asData(b);
    }
    const prefs = {};
    PREFS.forEach(k => {
      const v = localStorage.getItem(k);
      if (v != null) prefs[k] = v;
    });
    saveFile(
      new Blob([JSON.stringify({ app: 'polishelf', v: 1, saved: new Date().toISOString(), polishes: LocalDB.all(), photos: ph, prefs })], {
        type: 'application/json',
      }),
      'varnish-vault-backup-' + today() + '.json',
    );
    localStorage.setItem(BKK, today());
    if (SCR === 'settings') drawSettings();
    toast('Backup saved. Keep the file somewhere safe, like Google Drive.');
  } catch (e) {
    toast('Could not make a backup: ' + (e?.message || e));
  }
}
async function restore(f) {
  try {
    const j = JSON.parse(await f.text().catch(() => ''));
    if (j?.app !== 'polishelf' || !j.polishes || typeof j.polishes !== 'object') throw new Error('that file is not a Varnish Vault backup');
    for (const [k, u] of Object.entries(j.photos || {})) {
      const b = await (await fetch(u)).blob();
      await IDB.put(k, b);
      PH[k] = URL.createObjectURL(b);
    }
    const before = LocalDB.all(),
      old = {};
    LocalDB.replace(j.polishes);
    if (j.prefs)
      PREFS.forEach(k => {
        if (typeof j.prefs[k] === 'string') {
          old[k] = localStorage.getItem(k);
          localStorage.setItem(k, j.prefs[k]);
        }
      });
    themeLoad();
    xApply();
    const n = Object.values(j.polishes).filter(p => p?.name && !p.wish && !p.combo && !p.design && !p.hand && !p.mani && !p.plate).length,
      m = Object.values(j.polishes).filter(p => p?.plate).length;
    toast(`Restored ${n} polishes${m ? ` and ${m} stamping plate${m > 1 ? 's' : ''}` : ''} from the backup.`, () => {
      LocalDB.replace(before);
      Object.entries(old).forEach(([k, v]) => (v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v)));
      themeLoad();
      xApply();
    });
  } catch (e) {
    toast('Could not restore: ' + (e instanceof SyntaxError ? 'that file is not a Varnish Vault backup' : e?.message || e));
  }
}
// remember the answer for the same input: colors and names are worked out thousands of times while drawing lists
const memo = f => {
  const m = new Map();
  return k => {
    let v = m.get(k);
    if (v === undefined) {
      if (m.size > 2e4) m.clear();
      m.set(k, (v = f(k)));
    }
    return v;
  };
};
// put new html on screen only when it changed, and keep the photos that are already loaded so nothing blinks or downloads twice
const DRAWN = new WeakMap();
function setHTML(el, h, force) {
  if (!force && DRAWN.get(el) === h) return false;
  DRAWN.set(el, h);
  const have = new Map();
  el.querySelectorAll('img[src]').forEach(i => {
    const s = i.getAttribute('src');
    if (i.complete && !i.naturalWidth) return;
    have.has(s) ? have.get(s).push(i) : have.set(s, [i]);
  });
  el.innerHTML = h;
  if (have.size)
    el.querySelectorAll('img[src]').forEach(n => {
      const o = have.get(n.getAttribute('src'))?.shift();
      if (!o) return;
      for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name);
      for (const a of n.attributes) if (a.name !== 'src' && o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
      o.getAnimations().forEach(a => a.cancel());
      n.replaceWith(o);
    });
  return true;
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const FIN = [
  ['holo', 'Holographic'],
  ['magnetic', 'Magnetic'],
  ['matte', 'Matte'],
  ['topper', 'Topper'],
  ['jelly', 'Jelly'],
  ['crelly', 'Crelly'],
  ['creme', 'Creme'],
  ['shimmer', 'Shimmer'],
  ['glitter', 'Glitter'],
  ['flake', 'Flakies'],
  ['multichrome', 'Multichrome'],
  ['metallic', 'Metallic'],
  ['reflective', 'Reflective'],
  ['thermal', 'Color changing'],
  ['glow', 'Glow in the dark'],
  ['stamping', 'Stamping'],
  ['base', 'Base & care'],
];
const FINL = Object.fromEntries(FIN);
const FAM = [
  ['red', 'Reds', '#d0213b'],
  ['pink', 'Pinks', '#ff5fa2'],
  ['orange', 'Oranges', '#ff7a1f'],
  ['yellow', 'Yellows & golds', '#f2c12e'],
  ['green', 'Greens', '#3fa34d'],
  ['teal', 'Teals', '#13a89e'],
  ['blue', 'Blues', '#2f62d8'],
  ['purple', 'Purples', '#7b3fc4'],
  ['neutral', 'Neutrals & browns', '#a07856'],
  ['dark', 'Blacks & greys', '#2a2a2e'],
  ['light', 'Whites & clears', '#ece8f0'],
];
const FAMI = Object.fromEntries(FAM.map((f, i) => [f[0], i])),
  FAML = Object.fromEntries(FAM.map(f => [f[0], f]));
const VIEWS = [
  ['all', 'All polishes'],
  ['brands', 'Brand'],
  ['palettes', 'Color'],
  ['finishes', 'Finish'],
  ['drawers', 'Drawers'],
  ['places', 'Location'],
  ['holo', 'Holographic'],
  ['magnetic', 'Magnetic'],
  ['stamping', 'Stamping'],
  ['jelly', 'Jelly'],
  ['flake', 'Flakies'],
  ['multichrome', 'Multichrome'],
  ['thermal', 'Color changing'],
  ['glow', 'Glow in the dark'],
  ['topper', 'Toppers'],
  ['queue', 'Up next'],
  ['favorites', 'Favorites'],
  ['used', 'Recently used'],
  ['recent', 'Recently added'],
  ['unworn', 'Never worn'],
  ['nophoto', 'Needs a photo'],
  ['review', 'Needs review'],
];
const VGRP = [
  ['Organize', ['all', 'brands', 'palettes', 'finishes', 'drawers', 'places']],
  ['Finish', ['holo', 'magnetic', 'stamping', 'jelly', 'flake', 'multichrome', 'thermal', 'glow', 'topper']],
  ['My shelf', ['queue', 'favorites', 'used', 'recent', 'unworn', 'nophoto', 'review']],
];
const FINV = new Set(['holo', 'magnetic', 'jelly', 'flake', 'multichrome', 'thermal', 'glow', 'topper']);
// stamping polish: tagged Stamping, or from Maniology (a stamping brand)
const isStamp = p => fins(p).includes('stamping') || /maniology/i.test(p.brand || '') || /stamp/i.test(p.name || '');

// colour helpers
const rgb = h => {
  h = okHex(h);
  return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
};
const mix = (a, b, t) => {
  const A = rgb(a),
    B = rgb(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
};
const hsl = memo(h => {
  const [r, g, b] = rgb(h).map(v => v / 255),
    mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    l = (mx + mn) / 2,
    d = mx - mn;
  let H = 0,
    S = 0;
  if (d) {
    S = d / (1 - Math.abs(2 * l - 1));
    H = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    H = (H * 60 + 360) % 360;
  }
  return [H, S, l];
});
const hslHex = (H, S, L) => {
  const k = n => (n + H / 30) % 12,
    a = S * Math.min(L, 1 - L),
    f = n => L - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return (
    '#' +
    [f(0), f(8), f(4)]
      .map(x =>
        Math.round(x * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
const lum = h => {
  const [r, g, b] = rgb(h).map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const famOf = h => {
  const [H, S, L] = hsl(h);
  if (L < 0.16) return 'dark';
  if (S < 0.15) return L > 0.7 ? 'light' : L < 0.35 ? 'dark' : 'neutral';
  if (H >= 290 && H < 320 && (S < 0.35 || L < 0.35)) return 'purple'; // eggplant and plum, not pink
  for (const [lim, f] of [
    [12, 'red'],
    [40, 'orange'],
    [65, 'yellow'],
    [150, 'green'],
    [195, 'teal'],
    [250, 'blue'],
    [290, 'purple'],
    [340, 'pink'],
    [361, 'red'],
  ])
    if (H < lim) return f;
};
// compare names without capitals, accents, spaces or punctuation
const nk = memo(s =>
  String(s || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, ''),
);
// search: every word has to be there, in any order; "davids" finds David's and "cateye" finds Cat Eye
const plain = s =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const finder = q => {
  const w = plain(q).split(' ').filter(Boolean);
  if (!w.length) return null;
  return s => {
    const a = plain(s),
      b = a.replace(/ /g, '');
    return w.every(x => a.includes(x) || (x.length > 3 && b.includes(x)));
  };
};
const seed = s => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507)), (h ^= h >>> 13), (h >>> 0) / 4294967296);
};
const fins = p => (Array.isArray(p.finishes) && p.finishes.length ? p.finishes : [p.finish || 'creme']);
const CHROMA = new Set(['red', 'pink', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple']);
const pcolOf = memo(k => {
  const [c, f] = k.split('|'),
    [, Sa, L] = hsl(c);
  if (Sa >= 0.25 || !CHROMA.has(f)) return c;
  const [Hf, Sf] = hsl(FAML[f][2]);
  const l = Math.min(0.7, Math.max(0.25, L));
  return hslHex(Hf, Math.max(0.45, Sf * 0.8), l);
});
// a washed-out color read from a shop photo is shown as a livelier shade of its palette; one you picked yourself (own) is shown as it is
const pcol = p => (p.own ? okHex(p.color) : pcolOf(okHex(p.color) + '|' + fams(p)[0]));
const fams = p => (Array.isArray(p.families) && p.families.length ? p.families : [famOf(p.color)]);
// reviewed: you looked at a polish's finishes (okF) or colors (okC) and confirmed or changed them, so the app leaves them alone.
// Ones never marked either way count as reviewed when they are already yours: a color you picked, or a choice that differs from the shop's (spec)
const specOf = memo(s => {
  try {
    return JSON.parse(s) || {};
  } catch {
    return {};
  }
});
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
const unlike = (p, k, now) => {
  const was = p.spec && specOf(p.spec)[k];
  return !!was && !sameSet(was, now);
};
const revF = p => p.okF ?? unlike(p, 'finishes', fins(p));
const revC = p => p.okC ?? (!!p.own || (!p.photo && unlike(p, 'families', fams(p))));
const reviewed = p => revF(p) && revC(p);
const SMALL = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'nor', 'for', 'of', 'in', 'on', 'at', 'to', 'by', 'with', 'as', 'from', 'into', 'vs']);
const cap = w => w.replace(/^([^A-Za-z0-9]*)([a-z])/, (m, a, b) => a + b.toUpperCase());
const tc = memo(n => {
  const ws = String(n).trim().replace(/\s+/g, ' ').split(' ');
  return ws
    .map((w, i) => {
      if (/^[A-Z0-9]{2,}[^a-z]*$/.test(w) || /[a-z][A-Z]/.test(w)) return w;
      const lw = w.toLowerCase();
      if (i && i < ws.length - 1 && SMALL.has(lw)) return lw;
      return lw.split('-').map(cap).join('-');
    })
    .join(' ');
});
const worn = p =>
  Array.isArray(p.worn)
    ? [...p.worn]
        .filter(d => /^\d{4}-\d\d-\d\d$/.test(d))
        .sort()
        .reverse()
    : [];
// how often a polish was used, in words: once, twice, 3 times
const times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');
const today = () => ymd(Date.now());
const fmtD = s => {
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(y, m - 1, d);
  return t.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: y === new Date().getFullYear() ? undefined : 'numeric' });
};
const ago = s => {
  const [y, m, d] = s.split('-').map(Number),
    t = new Date();
  const n = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(y, m - 1, d)) / 864e5);
  return n <= 0
    ? 'today'
    : n === 1
      ? 'yesterday'
      : n < 14
        ? n + ' days ago'
        : n < 60
          ? Math.round(n / 7) + ' weeks ago'
          : Math.round(n / 30) + ' months ago';
};
const rainbow = p => {
  const [H, Sa, L] = hsl(pcol(p)),
    ch = Sa * (1 - Math.abs(2 * L - 1));
  if (ch < 0.1 || L < 0.1 || L > 0.94) return [1, -L, 0];
  return [0, Math.floor(((H + 12) % 360) / 15), -L];
};

const SHAPES = {
  'Holo Taco': { w: 96, h: 150, r: 16, cap: '#141414', cw: 46, ch: 92, cr: 8 },
  Mooncat: { w: 104, h: 120, r: 34, cap: '#e9e2d6', cw: 40, ch: 96, cr: 20 },
  'Cirque Colors': { w: 112, h: 112, r: 12, cap: '#f4f4f4', cw: 44, ch: 80, cr: 6 },
  ILNP: { w: 100, h: 118, r: 10, cap: '#151515', cw: 42, ch: 104, cr: 4 },
  'Atomic Polish': { w: 108, h: 116, r: 48, cap: '#202020', cw: 40, ch: 84, cr: 10 },
  Maniology: { w: 96, h: 124, r: 14, cap: '#2b2b2b', cw: 40, ch: 86, cr: 10 },
  'Cracked Polish': { w: 108, h: 112, r: 8, cap: '#151515', cw: 40, ch: 108, cr: 4 },
};
function bottle(p, uid) {
  const s = SHAPES[p.brand] || { w: 100, h: 128, r: 20, cap: '#1c1c1c', cw: 42, ch: 90, cr: 8 };
  const c = okHex(p.color),
    W = 180,
    H = 290,
    bx = (W - s.w) / 2,
    by = H - 12 - s.h,
    cx = (W - s.cw) / 2,
    cy = by - s.ch + 8,
    id = 'b' + uid,
    r = seed(p.name + p.brand);
  const dark = mix(c, '#000', 0.35),
    lite = mix(c, '#fff', 0.45);
  let fill = `url(#${id}g)`,
    extra = '',
    defs = `<linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="${dark}"/><stop offset=".35" stop-color="${c}"/><stop offset=".75" stop-color="${c}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;
  const clip = `<clipPath id="${id}c"><rect x="${bx}" y="${by}" width="${s.w}" height="${s.h}" rx="${s.r}"/></clipPath>`;
  let op = 1;
  switch (p.finish) {
    case 'jelly':
      op = 0.82;
      break;
    case 'holo':
      defs += `<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5ab4" stop-opacity=".0"/><stop offset=".3" stop-color="#ffe066" stop-opacity=".45"/><stop offset=".45" stop-color="#5affc8" stop-opacity=".5"/><stop offset=".6" stop-color="#5aa8ff" stop-opacity=".45"/><stop offset=".75" stop-color="#d05aff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
      extra += `<rect x="${bx}" y="${by}" width="${s.w}" height="${s.h}" fill="url(#${id}h)"/>`;
      break;
    case 'magnetic':
      defs += `<linearGradient id="${id}m" x1="0" x2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="${mix(c, '#fff', 0.75)}" stop-opacity=".85"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
      extra += `<rect x="${bx}" y="${by}" width="${s.w}" height="${s.h}" fill="url(#${id}m)" transform="rotate(-18 ${W / 2} ${by + s.h / 2})"/>`;
      break;
    case 'metallic':
      defs += `<linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lite}"/><stop offset=".45" stop-color="${c}"/><stop offset=".55" stop-color="${dark}"/><stop offset="1" stop-color="${lite}"/></linearGradient>`;
      fill = `url(#${id}t)`;
      break;
    case 'thermal':
      defs += `<linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, '#fff', 0.6)}"/></linearGradient>`;
      fill = `url(#${id}r)`;
      break;
    case 'glow':
      defs += `<filter id="${id}w" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>`;
      extra = `<rect x="${bx}" y="${by}" width="${s.w}" height="${s.h}" rx="${s.r}" fill="${c}" opacity=".7" filter="url(#${id}w)"/>`;
      break;
  }
  let dots = '';
  if (p.finish === 'flake') {
    for (let i = 0; i < 34; i++) {
      const x = bx + r() * s.w,
        y = by + r() * s.h,
        z = 3 + r() * 7,
        a = r() * 180,
        cols = ['#fff', mix(c, '#fff', 0.6), '#ffd76a', '#8af0ff', '#ff9ae0'];
      dots += `<polygon points="${x},${y} ${x + z},${y + z * 0.3} ${x + z * 0.4},${y + z}" fill="${cols[i % 5]}" opacity=".85" transform="rotate(${a | 0} ${x} ${y})"/>`;
    }
  }
  if (p.finish === 'shimmer' || p.finish === 'holo') {
    for (let i = 0; i < 60; i++) {
      dots += `<circle cx="${(bx + r() * s.w).toFixed(1)}" cy="${(by + r() * s.h).toFixed(1)}" r="${(r() * 1.4 + 0.4).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
    }
  }
  const glowBack = p.finish === 'glow' ? extra : '';
  if (p.finish === 'glow') extra = '';
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(p.name)} bottle"><defs>${defs}${clip}</defs>${glowBack}
<rect x="${cx - 4}" y="${by - 10}" width="${s.cw + 8}" height="14" rx="4" fill="${mix(c, '#fff', 0.7)}" opacity=".6"/>
<rect x="${cx}" y="${cy}" width="${s.cw}" height="${s.ch}" rx="${s.cr}" fill="${s.cap}"/>
<rect x="${cx + 6}" y="${cy + 6}" width="5" height="${s.ch - 16}" rx="2.5" fill="#fff" opacity=".18"/>
<g clip-path="url(#${id}c)"><rect x="${bx}" y="${by}" width="${s.w}" height="${s.h}" fill="${fill}" opacity="${op}"/>${extra}${dots}
<rect x="${bx}" y="${by}" width="${s.w}" height="${s.h * 0.14}" fill="#fff" opacity=".12"/></g>
<rect x="${bx}" y="${by}" width="${s.w}" height="${s.h}" rx="${s.r}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
<rect x="${bx + 10}" y="${by + 12}" width="8" height="${s.h - 28}" rx="4" fill="#fff" opacity=".35"/>
<rect x="${bx + s.w - 16}" y="${by + 18}" width="4" height="${s.h * 0.35}" rx="2" fill="#fff" opacity=".2"/></svg>`;
}

const hasPic = p => !!(psrc(p.photo) || okImg(p.img));
// small copies of the bigger shelf photos (pipeline/thumbs.py), for lists and rows; a missing one falls back to the full photo
const thumbOf = s => (/^img\/(u\/)?[^/]+$/.test(s) ? 'img/t/' + s.slice(4).replace('/', '-') : s);
document.addEventListener(
  'error',
  e => {
    const f = e.target?.dataset?.full;
    if (f) {
      delete e.target.dataset.full;
      e.target.src = f;
    }
  },
  true,
);
const art = (p, uid, small) => {
  const s = psrc(p.photo) || (okImg(p.img) ? p.img : null);
  if (!s) return bottle({ ...p, finish: fins(p)[0] }, uid);
  const t = small ? thumbOf(s) : s;
  return `<img src="${t}"${t !== s ? ` data-full="${s}"` : ''} alt="${esc(p.name)}" loading="lazy" decoding="async">`;
};

// state
let all = [],
  byId = {},
  brandOrder = [],
  WISH = [],
  DOCS = [];
let S = { view: 'brands', group: 'All', sort: 'az', q: '' };
try {
  Object.assign(S, JSON.parse(localStorage.getItem('polish-ui') || '{}'));
} catch {}
try {
  if (!localStorage.getItem('swatchbook-ix')) {
    S.sort = 'az';
    localStorage.setItem('swatchbook-ix', '1');
    localStorage.setItem('polish-ui', JSON.stringify(S));
  }
} catch {}
// a search is for this visit only: opening the app fresh starts without it
if (!sessionStorage.getItem('swatchbook-nav')) S.q = '';
if (!VIEWS.some(v => v[0] === S.view)) S.view = 'all';
const keep = () => {
  try {
    localStorage.setItem('polish-ui', JSON.stringify(S));
  } catch {}
};

// ===== v24: up next, color audit, shop alerts, collection value, gift list, layering lab, topper & stamping pairs, magnet notes, polish of the day, color challenge =====
const money = n =>
  n == null
    ? ''
    : '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, '');
// rt = last chance to buy; rc = the shop calls it retired but still sells it; rr = brought back
const stockTag = (x, rt) =>
  !x.a
    ? ''
    : x.rt
      ? ` <span class="badge rt">${rt}</span>`
      : x.rr
        ? ' <span class="badge">Re-release, in stock now</span>'
        : x.rc
          ? ' <span class="badge">Retired color, in stock now</span>'
          : '';
const priceTag = x =>
  !x || !x.pr
    ? ''
    : x.cp && x.a
      ? `<p class="price"><b>${money(x.pr)}</b> <s>${money(x.cp)}</s> <span class="badge sale">On sale</span>${stockTag(x, 'Retiring')}</p>`
      : `<p class="price"><b>${money(x.pr)}</b>${stockTag(x, 'Retiring, last chance')}${!x.a ? ' <span class="badge off">Sold out</span>' : ''}</p>`;
const isTopper = p => {
  const f = fins(p);
  return (
    f.includes('topper') || (f.includes('flake') && !f.includes('creme') && (f.includes('topper') || (f.includes('jelly') && hsl(pcol(p))[2] > 0.55)))
  );
};
const hueD = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};
const weekKey = () => {
  const d = new Date(),
    t = new Date(d.getFullYear(), d.getMonth(), d.getDate()),
    dow = (t.getDay() + 6) % 7;
  t.setDate(t.getDate() - dow);
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
};
const upd = (id, o) =>
  db
    .doc('polishes/' + id)
    .update(o)
    .catch(e => toast('Could not save: ' + (e?.message || e)));
// every shop list: each file is fetched once and shared by everything that asks for it
const allCats = async () =>
  (
    await Promise.all(
      (await loadIndex()).map(b =>
        loadCat(b.key).catch(e => {
          console.log('shop list', b.key, e);
          return null;
        }),
      ),
    )
  ).filter(Boolean);
function matchShop(p, cats) {
  const d = cats.find(c => nk(c.brand) === nk(p.brand));
  if (!d) return null;
  return (p.cat && d.byId[p.cat]) || d.items.find(i => !i.s && nk(i.n) === nk(p.name)) || null;
}
const keyOf = brand => (CAT || []).find(c => nk(c.brand) === nk(brand))?.key;
