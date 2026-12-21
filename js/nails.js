// ---------- layering lab + combos ----------
let LAB = { base: null, top: null, pick: null, q: '' };
const COMBOS = () => DOCS.filter(d => d.combo).sort((a, b) => (b.added || 0) - (a.added || 0));
function nailSVG(base, top, uid) {
  const bc = base ? pcol(base) : '#e9e2f5';
  let fx = '';
  if (top) {
    const r = seed(top.id + '|' + (base?.id || '')),
      tc_ = pcol(top),
      [th, ts, tl] = hsl(tc_),
      f = fins(top),
      cols = [
        tc_,
        hslHex((th + 30) % 360, Math.max(0.5, ts), Math.min(0.8, tl + 0.15)),
        hslHex((th + 330) % 360, Math.max(0.5, ts), Math.min(0.85, tl + 0.25)),
        '#ffffff',
      ];
    const n = f.includes('flake') ? 26 : f.includes('glitter') ? 70 : 40;
    for (let i = 0; i < n; i++) {
      const x = 22 + r() * 76,
        y = 30 + r() * 118,
        c = cols[Math.floor(r() * cols.length)];
      fx += f.includes('flake')
        ? `<path d="M${x} ${y} l${4 + r() * 7} ${-2 + r() * 4} l${-1 + r() * 3} ${4 + r() * 6} z" fill="${c}" opacity="${0.65 + r() * 0.35}"/>`
        : `<circle cx="${x}" cy="${y}" r="${0.8 + r() * (f.includes('glitter') ? 2 : 1.4)}" fill="${c}" opacity="${0.6 + r() * 0.4}"/>`;
    }
  }
  const hol = (top && fins(top).includes('holo')) || (base && fins(base).includes('holo'));
  return `<svg viewBox="0 0 120 170" aria-hidden="true"><defs><clipPath id="nc${uid}"><path d="M14 64C14 26 34 8 60 8s46 18 46 56v86c0 8-6 14-14 14H28c-8 0-14-6-14-14z"/></clipPath><linearGradient id="ng${uid}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>${hol ? `<linearGradient id="nh${uid}" x1="0" x2="1"><stop offset="0" stop-color="#ff6ad5" stop-opacity=".25"/><stop offset=".33" stop-color="#ffe86a" stop-opacity=".2"/><stop offset=".66" stop-color="#6affd8" stop-opacity=".22"/><stop offset="1" stop-color="#6a8bff" stop-opacity=".25"/></linearGradient>` : ''}</defs><g clip-path="url(#nc${uid})"><rect width="120" height="170" fill="${bc}"/>${fx}${hol ? `<rect width="120" height="170" fill="url(#nh${uid})"/>` : ''}<rect width="120" height="170" fill="url(#ng${uid})"/></g><path d="M14 64C14 26 34 8 60 8s46 18 46 56v86c0 8-6 14-14 14H28c-8 0-14-6-14-14z" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="1.5"/></svg>`;
}
// ---------- realistic nails: color, shading and sparkle read from each polish's own photos ----------
// A "look" is worked out once per photo and kept on the phone: three tones of the polish body (shadow, middle, light)
// and the colors of the bits that sparkle (flakes, glitter, shimmer), with how much of the polish they cover.
const LOOKK = 'swatchbook-looks',
  LOOKV = 3;
let LOOKS = {};
try {
  LOOKS = JSON.parse(localStorage.getItem(LOOKK) || '{}') || {};
} catch {}
let lookSaveT;
const lookSave = () => {
  clearTimeout(lookSaveT);
  lookSaveT = setTimeout(() => {
    try {
      localStorage.setItem(LOOKK, JSON.stringify(LOOKS));
    } catch {}
  }, 400);
};
// the nail close-up shows the polish best, then your own photo, then the bottle shot
const lookSrc = p => {
  for (const k of [okImg(p.img2) ? p.img2 : null, p.photo, okImg(p.img) ? p.img : null]) {
    const u = k && psrc(k);
    if (u) return { k, u };
  }
  return null;
};
const LQ = {},
  lqList = [];
let lqOn = 0;
function lookOf(p) {
  if (!p) return null;
  const s = lookSrc(p);
  if (!s) return null;
  const L = LOOKS[p.id];
  if (L && L.v === LOOKV && L.s === s.k && L.c === p.color) return L;
  if (!LQ[p.id]) {
    LQ[p.id] = 1;
    lqList.push([p, s]);
    lqPump();
  }
  return null;
}
function lqPump() {
  while (lqOn < 3 && lqList.length) {
    const [p, s] = lqList.shift();
    lqOn++;
    const im = new Image();
    const done = L => {
      lqOn--;
      delete LQ[p.id];
      if (L) {
        LOOKS[p.id] = { v: LOOKV, s: s.k, c: p.color, ...L };
        lookSave();
      }
      nailRedraw(p.id);
      lqPump();
    };
    im.onload = () => {
      let L = null;
      try {
        L = readLook(im, p);
      } catch {}
      done(L || { n: 1 });
    };
    im.onerror = () => done(null);
    im.decoding = 'async';
    im.src = s.u;
  }
}
const skinLike = ([r, g, b]) => {
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b);
  return r > g && g >= b - 10 && r - b > 15 && mx > 40 && (mx - mn) / mx > 0.15 && (mx - mn) / mx < 0.62 && r - g > (g - b) * 0.5;
};
const toHex = ([r, g, b]) =>
  '#' +
  [r, g, b]
    .map(v =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
function readLook(im, p) {
  const M = 120,
    k = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight)),
    W = Math.max(8, Math.round(im.naturalWidth * k)),
    H = Math.max(8, Math.round(im.naturalHeight * k));
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data,
    N = W * H,
    px = i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
  // background = the middle value of the border pixels
  const bd = [];
  for (let i = 0; i < W; i++) bd.push(i, (H - 1) * W + i);
  for (let j = 0; j < H; j++) bd.push(j * W, j * W + W - 1);
  const bg = [0, 1, 2].map(ch => {
    const v = bd.map(i => d[i * 4 + ch]).sort((a, b) => a - b);
    return v[v.length >> 1];
  });
  const keepSkin = skinLike(rgb(p.color)),
    cand = new Uint8Array(N),
    LB = new Float32Array(N * 3);
  for (let j = Math.floor(H * 0.04); j < Math.ceil(H * 0.96); j++)
    for (let i = Math.floor(W * 0.04); i < Math.ceil(W * 0.96); i++) {
      const q = j * W + i,
        v = px(q);
      if (Math.hypot(v[0] - bg[0], v[1] - bg[1], v[2] - bg[2]) < 36) continue;
      if (!keepSkin && skinLike(v)) continue;
      cand[q] = 1;
      const l = lab(v);
      LB[q * 3] = l[0];
      LB[q * 3 + 1] = l[1];
      LB[q * 3 + 2] = l[2];
    }
  const dA = (q, A) => Math.hypot(LB[q * 3] - A[0], LB[q * 3 + 1] - A[1], LB[q * 3 + 2] - A[2]),
    chroma = q => Math.hypot(LB[q * 3 + 1], LB[q * 3 + 2]);
  const bins = (qs, wf) => {
    const B = {};
    let tot = 0;
    for (const q of qs) {
      const v = px(q),
        w = wf ? wf(q) : 1,
        key = (v[0] >> 5) + '-' + (v[1] >> 5) + '-' + (v[2] >> 5),
        b = B[key] || (B[key] = [0, 0, 0, 0]);
      b[0] += w;
      b[1] += v[0] * w;
      b[2] += v[1] * w;
      b[3] += v[2] * w;
      tot += w;
    }
    const out = [];
    for (const b of Object.values(B).sort((a, b) => b[0] - a[0])) {
      if (b[0] < tot * 0.04 || out.length >= 6) break;
      const h = toHex([b[1] / b[0], b[2] / b[0], b[3] / b[0]]);
      if (out.some(o => dE(o[0], h) < 12)) continue;
      out.push([h, +(b[0] / tot).toFixed(3)]);
    }
    return out;
  };
  const all_ = [];
  for (let q = 0; q < N; q++) if (cand[q]) all_.push(q);
  if (all_.length < 30) return { n: 1 };
  if (isTopper(p)) {
    // a topper: the flakes and sparkle are what count, not the dark base under it in the photo
    const pool = all_.filter(q => chroma(q) > 18 && LB[q * 3] > 14);
    const f = pool.length >= 20 ? bins(pool, q => Math.min(3, chroma(q) / 25)) : [];
    return { f: [[okHex(p.color), 1], ...f.filter(a => dE(a[0], p.color) > 14)].slice(0, 6), d: Math.min(1, (pool.length + 8) / all_.length) };
  }
  let A = lab(rgb(p.color)),
    body = all_.filter(q => dA(q, A) < 24);
  if (body.length < 25) {
    const top = bins(all_)[0];
    if (!top) return { n: 1 };
    A = lab(rgb(top[0]));
    body = all_.filter(q => dA(q, A) < 24);
    if (body.length < 25) return { n: 1 };
  }
  const isB = new Uint8Array(N);
  for (const q of body) isB[q] = 1;
  const byL = [...body].sort((a, b) => LB[a * 3] - LB[b * 3]),
    avg = qs => {
      const s = [0, 0, 0];
      for (const q of qs) {
        const v = px(q);
        s[0] += v[0];
        s[1] += v[1];
        s[2] += v[2];
      }
      return toHex(s.map(v => v / qs.length));
    };
  const n15 = Math.max(3, Math.floor(byL.length * 0.15)),
    t = [avg(byL.slice(0, n15)), avg(body), avg(byL.slice(-n15))],
    M_ = lab(rgb(t[1]));
  // sparkle: colors that stand out from the polish and sit inside it (so a label or a ring on the hand doesn't count)
  const fl = [];
  for (const q of all_) {
    if (isB[q]) continue;
    if (!(chroma(q) > 22 || LB[q * 3] > 72)) continue;
    if (dA(q, M_) < 26) continue;
    const i = q % W,
      j = (q - i) / W;
    let nb = 0;
    for (let dj = -2; dj <= 2; dj++)
      for (let di = -2; di <= 2; di++) {
        const ii = i + di,
          jj = j + dj;
        if (ii >= 0 && jj >= 0 && ii < W && jj < H && isB[jj * W + ii]) nb++;
      }
    if (nb >= 3) fl.push(q);
  }
  return { t, f: fl.length >= 6 ? bins(fl) : [], d: +Math.min(1, fl.length / (fl.length + body.length)).toFixed(3) };
}

// ---- painting ----
const rgba = (h, a) => {
  const [r, g, b] = rgb(h);
  return `rgba(${r},${g},${b},${a})`;
};
const NAILP = 'M17 62C17 25 37 7 60 7S103 25 103 62V136C103 155 84 164 60 164S17 155 17 136Z';
const SMILE = 'M17 62C17 25 37 7 60 7S103 25 103 62V66C84 50 36 50 17 66Z';
function polishTones(p, L) {
  if (L?.t) return L.t;
  const c = pcol(p),
    [h, s, l] = hsl(c);
  return [hslHex(h, s, Math.max(0, l * 0.68)), c, hslHex(h, Math.min(1, s * 1.05), Math.min(0.94, l + (1 - l) * 0.28))];
}
function polishFlecks(p, L) {
  if (L?.f?.length) return L.f.map(a => a[0]);
  const [h, s, l] = hsl(pcol(p));
  return [
    hslHex((h + 25) % 360, Math.max(0.5, s), Math.min(0.82, l + 0.2)),
    hslHex((h + 335) % 360, Math.max(0.5, s), Math.min(0.86, l + 0.28)),
    '#ffffff',
  ];
}
const RAINBOW = ['#ff4fa3', '#ffb347', '#fff36b', '#6dffb0', '#4fd2ff', '#8a6bff', '#ff4fa3'];
function dots(x, r, n, cols, rad, a0, a1, box = [17, 7, 86, 157]) {
  for (let i = 0; i < n; i++) {
    x.globalAlpha = a0 + r() * (a1 - a0);
    x.fillStyle = cols[Math.floor(r() * cols.length)];
    const rr = rad[0] + r() * (rad[1] - rad[0]);
    x.beginPath();
    x.arc(box[0] + r() * box[2], box[1] + r() * box[3], rr, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
}
function flakes(x, r, n, cols, sz, a0 = 0.75) {
  for (let i = 0; i < n; i++) {
    const cx = 17 + r() * 86,
      cy = 7 + r() * 157,
      s = sz[0] + r() * (sz[1] - sz[0]),
      a = r() * 7,
      k = 3 + Math.floor(r() * 3);
    x.beginPath();
    for (let v = 0; v < k; v++) {
      const t = a + (v / k) * 6.283 + (r() - 0.5) * 0.9,
        rr = s * (0.45 + r() * 0.6);
      x[v ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * rr, cy + Math.sin(t) * rr * 0.85);
    }
    x.closePath();
    const fc = cols[Math.floor(r() * cols.length)],
      [fh, fs, fl_] = hsl(fc);
    x.globalAlpha = a0 + r() * (1 - a0);
    x.fillStyle = fc;
    x.fill();
    x.globalAlpha = 0.04 + r() * 0.2;
    x.fillStyle = '#fff';
    x.fill();
    x.globalAlpha = 0.55;
    x.lineWidth = 0.7;
    x.strokeStyle = hslHex(fh, fs, Math.min(0.92, fl_ + 0.3));
    x.stroke();
    x.globalAlpha = 1;
  }
}
function hexes(x, r, n, cols, sz) {
  for (let i = 0; i < n; i++) {
    const cx = 17 + r() * 86,
      cy = 7 + r() * 157,
      s = sz[0] + r() * (sz[1] - sz[0]),
      a = r();
    x.beginPath();
    for (let v = 0; v < 6; v++) {
      const t = a + v * 1.047;
      x[v ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * s, cy + Math.sin(t) * s);
    }
    x.closePath();
    x.globalAlpha = 0.85;
    x.fillStyle = cols[Math.floor(r() * cols.length)];
    x.fill();
    x.globalAlpha = 0.55;
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(cx - s * 0.3, cy - s * 0.3, s * 0.35, 0, 7);
    x.fill();
    x.globalAlpha = 1;
  }
}
// one polish covering the whole nail
function paintPolish(x, p, r, under) {
  const L = lookOf(p),
    f = fins(p),
    [dk, md, lt] = polishTones(p, L),
    fl = polishFlecks(p, L),
    fd = L?.d ?? 0.15,
    has = k => f.includes(k);
  const top = isTopper(p);
  if (!top || !under) {
    x.fillStyle = md;
    x.fillRect(0, 0, 120, 170);
  } else if (has('jelly') || has('crelly')) {
    x.globalAlpha = 0.22;
    x.fillStyle = md;
    x.fillRect(0, 0, 120, 170);
    x.globalAlpha = 1;
  }
  if (!top) {
    // curve of the nail: darker at the sides, lit along the middle, a little deeper at the cuticle
    let g = x.createLinearGradient(17, 0, 103, 0);
    g.addColorStop(0, rgba(dk, 0.85));
    g.addColorStop(0.28, rgba(dk, 0));
    g.addColorStop(0.7, rgba(dk, 0));
    g.addColorStop(1, rgba(dk, 0.7));
    x.fillStyle = g;
    x.fillRect(0, 0, 120, 170);
    g = x.createRadialGradient(54, 48, 4, 54, 60, 70);
    g.addColorStop(0, rgba(lt, 0.55));
    g.addColorStop(1, rgba(lt, 0));
    x.fillStyle = g;
    x.fillRect(0, 0, 120, 170);
    g = x.createLinearGradient(0, 120, 0, 166);
    g.addColorStop(0, rgba(dk, 0));
    g.addColorStop(1, rgba(dk, has('jelly') || has('crelly') ? 0.75 : 0.45));
    x.fillStyle = g;
    x.fillRect(0, 0, 120, 170);
    if (has('jelly') || has('crelly')) {
      g = x.createLinearGradient(0, 7, 0, 40);
      g.addColorStop(0, rgba(lt, 0.45));
      g.addColorStop(1, rgba(lt, 0));
      x.fillStyle = g;
      x.fillRect(0, 0, 120, 170);
    }
    if (has('thermal')) {
      const tc = fl.find(c => hsl(c)[2] > hsl(md)[2]) || lt;
      g = x.createLinearGradient(0, 7, 0, 70);
      g.addColorStop(0, rgba(tc, 0.95));
      g.addColorStop(0.6, rgba(tc, 0.5));
      g.addColorStop(1, rgba(tc, 0));
      x.fillStyle = g;
      x.fillRect(0, 0, 120, 170);
    }
    if (has('multichrome') && fl.length) {
      g = x.createLinearGradient(17, 7, 103, 164);
      const cs = [md, ...fl.slice(0, 3)];
      cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1 || 1), rgba(c, i ? 0.55 : 0)));
      x.globalCompositeOperation = 'soft-light';
      x.fillStyle = g;
      x.fillRect(0, 0, 120, 170);
      x.globalCompositeOperation = 'source-over';
      g = x.createLinearGradient(17, 7, 103, 164);
      g.addColorStop(0.25, rgba(fl[0], 0));
      g.addColorStop(0.5, rgba(fl[0], 0.35));
      g.addColorStop(0.75, rgba(fl[1] || fl[0], 0));
      x.fillStyle = g;
      x.fillRect(0, 0, 120, 170);
    }
    if (has('magnetic')) {
      const mc = fl[0] || lt;
      g = x.createLinearGradient(17, 0, 103, 0);
      g.addColorStop(0.25, rgba(mc, 0));
      g.addColorStop(0.5, rgba(mc, 0.7));
      g.addColorStop(0.75, rgba(mc, 0));
      x.globalCompositeOperation = 'screen';
      x.fillStyle = g;
      x.fillRect(0, 0, 120, 170);
      x.globalCompositeOperation = 'source-over';
    }
    if (has('metallic')) {
      for (let i = 0; i < 26; i++) {
        const xx = 17 + r() * 86;
        g = x.createLinearGradient(0, 7, 0, 164);
        g.addColorStop(0, rgba(lt, 0));
        g.addColorStop(0.3 + r() * 0.4, rgba(lt, 0.12 + r() * 0.2));
        g.addColorStop(1, rgba(lt, 0));
        x.fillStyle = g;
        x.fillRect(xx, 0, 1 + r() * 2.5, 170);
      }
    }
  }
  // the sparkle, in the polish's own colors
  const spark = fl.length ? fl : [lt],
    dens = 0.35 + Math.min(1, fd * 3);
  if (has('shimmer') || has('metallic') || has('multichrome') || has('magnetic'))
    dots(x, r, Math.round(700 * dens), [...spark, lt, lt], [0.35, 0.85], 0.3, 0.9);
  if (has('reflective')) dots(x, r, Math.round(160 * dens), ['#ffffff', ...spark], [0.4, 0.95], 0.6, 1);
  if (has('holo')) {
    x.globalCompositeOperation = 'screen';
    const g = x.createRadialGradient(150, 196, 104, 150, 196, 142);
    RAINBOW.forEach((c, i) => g.addColorStop(i / (RAINBOW.length - 1), rgba(c, i === 0 || i === RAINBOW.length - 1 ? 0 : top ? 0.16 : 0.2)));
    x.fillStyle = g;
    x.fillRect(0, 0, 120, 170);
    x.globalCompositeOperation = 'source-over';
    dots(x, r, Math.round(420 * dens), RAINBOW, [0.3, 0.75], 0.3, 0.9);
    dots(x, r, Math.round(220 * dens), [lt, ...spark], [0.3, 0.7], 0.4, 0.9);
  }
  if (has('glitter')) hexes(x, r, Math.round((top ? 60 : 34) * dens), spark, [1.1, 2.4]);
  if (has('flake')) flakes(x, r, Math.round((top ? 34 : 20) * dens + 6), spark, [3, 8.5]);
  if (top && !has('glitter') && !has('flake') && !has('holo')) dots(x, r, Math.round(420 * dens), spark, [0.4, 0.9], 0.4, 0.95);
}
// stamping: a little pattern in the second polish
function stampPat(x, p, r) {
  const c = polishTones(p, lookOf(p))[1],
    k = Math.floor(r() * 4);
  x.fillStyle = c;
  x.strokeStyle = c;
  x.lineWidth = 2.2;
  if (k === 0)
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < 7; i++) {
        x.beginPath();
        x.arc(20 + i * 14 + (j % 2) * 7, 12 + j * 16, 2.6, 0, 7);
        x.fill();
      }
  else if (k === 1)
    for (let i = -6; i < 14; i++) {
      x.beginPath();
      x.moveTo(i * 12, 170);
      x.lineTo(i * 12 + 90, 0);
      x.stroke();
    }
  else if (k === 2)
    for (let n = 0; n < 11; n++) {
      const cx = 20 + r() * 80,
        cy = 15 + r() * 140,
        s = 5 + r() * 5;
      x.beginPath();
      for (let v = 0; v < 10; v++) {
        const t = v * 0.628 - 1.57,
          rr = v % 2 ? s * 0.45 : s;
        x.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr);
      }
      x.closePath();
      x.fill();
    }
  else
    for (let n = 0; n < 14; n++) {
      const cx = 20 + r() * 80,
        cy = 12 + r() * 146,
        s = 4 + r() * 4;
      x.lineWidth = 1.8;
      x.beginPath();
      x.ellipse(cx, cy, s, s * 0.75, r() * 3, 0, 7);
      x.stroke();
      x.beginPath();
      x.arc(cx + r() * 2 - 1, cy, s * 0.3, 0, 7);
      x.fill();
    }
}
// spec: {b base, t topper, tip, g gradient-to, st stamp}, all polishes
function paintNail(x, sp, key) {
  const r = seed(key),
    P = new Path2D(NAILP),
    matte = sp.b && fins(sp.b).includes('matte');
  x.save();
  x.shadowColor = 'rgba(36,22,64,.22)';
  x.shadowBlur = 6;
  x.shadowOffsetY = 2;
  x.fillStyle = sp.b ? polishTones(sp.b, lookOf(sp.b))[1] : '#e9e2f5';
  x.fill(P);
  x.restore();
  x.save();
  x.clip(P);
  if (sp.b) paintPolish(x, sp.b, r);
  else {
    x.fillStyle = '#efe9f7';
    x.fillRect(0, 0, 120, 170);
  }
  const over = (p, tip) => {
    const o = document.createElement('canvas');
    o.width = x.canvas.width;
    o.height = x.canvas.height;
    const y = o.getContext('2d');
    y.setTransform(x.getTransform());
    y.clip(P);
    paintPolish(y, p, seed(key + 'o'));
    y.globalCompositeOperation = 'destination-in';
    if (tip) {
      y.fillStyle = '#000';
      y.fill(new Path2D(SMILE));
    } else {
      const g = y.createLinearGradient(0, 150, 0, 10);
      g.addColorStop(0.15, 'rgba(0,0,0,0)');
      g.addColorStop(0.75, 'rgba(0,0,0,1)');
      y.fillStyle = g;
      y.fillRect(0, 0, 120, 170);
    }
    x.save();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(o, 0, 0);
    x.restore();
  };
  if (sp.g) over(sp.g, false);
  if (sp.tip) over(sp.tip, true);
  if (sp.st) stampPat(x, sp.st, r);
  if (sp.t) paintPolish(x, sp.t, seed(key + 't'), true);
  // a glossy top coat: soft streak down the left, a bright point near the tip, shade along the cuticle
  if (!matte) {
    let g = x.createLinearGradient(26, 0, 40, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(30, 30);
    x.bezierCurveTo(24, 60, 24, 100, 29, 128);
    x.lineTo(36, 126);
    x.bezierCurveTo(32, 98, 32, 62, 38, 34);
    x.closePath();
    x.fill();
    g = x.createRadialGradient(46, 22, 0, 46, 22, 14);
    g.addColorStop(0, 'rgba(255,255,255,.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 120, 170);
  } else {
    x.fillStyle = 'rgba(255,255,255,.08)';
    x.fillRect(0, 0, 120, 170);
  }
  x.restore();
  x.lineWidth = 1.2;
  x.strokeStyle = 'rgba(36,22,64,.18)';
  x.stroke(P);
}
// nails become <img> tags so they fit the html templates. They are painted one at a time after the screen is up,
// once the photos of their polishes have been read, so opening a screen full of hands never freezes the phone.
const NAILC = new Map(),
  NAILS = new Map(),
  NQ = new Map(),
  BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const spKey = sp => ['b', 't', 'tip', 'g', 'st'].map(k => sp[k]?.id || '').join('|');
const spPols = (kind, sp) => (kind === 'hand' ? sp : [sp]).flatMap(n => Object.values(n)).filter(Boolean);
function nailURL(kind, sp, w, h, key) {
  const c = document.createElement('canvas'),
    k = Math.min(2, Math.max(1, devicePixelRatio || 1));
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const x = c.getContext('2d');
  if (kind === 'hand') paintHand(x, sp, w * k, h * k, key);
  else {
    x.scale(c.width / 120, c.height / 170);
    paintNail(x, sp, key);
  }
  return c.toDataURL('image/png');
}
let nqOn = false;
function nailLater(key, wait = 1500) {
  if (!NQ.has(key)) NQ.set(key, performance.now() + wait);
  if (!nqOn) {
    nqOn = true;
    setTimeout(nqPump, 0);
  }
}
function nqPump() {
  const now = performance.now();
  let next = null;
  for (const [key, due] of NQ) {
    const n = NAILS.get(key);
    if (!n || !document.querySelector(`img[data-nk="${CSS.escape(key)}"]`)) {
      NQ.delete(key);
      if (!NAILC.has(key)) NAILS.delete(key);
      continue;
    }
    if (now >= due || !spPols(n[0], n[1]).some(p => LQ[p.id])) {
      next = key;
      break;
    }
  }
  if (next) {
    const [kind, sp, w, h] = NAILS.get(next);
    NQ.delete(next);
    const u = nailURL(kind, sp, w, h, next),
      first = !NAILC.has(next);
    NAILC.set(next, u);
    document.querySelectorAll(`img[data-nk="${CSS.escape(next)}"]`).forEach(e => {
      e.src = u;
      if (first && !reduce) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    });
  }
  if (NQ.size) setTimeout(nqPump, next ? 0 : 120);
  else nqOn = false;
}
function nailTag(kind, sp, w, h, key, cls, alt) {
  const has = NAILC.has(key);
  NAILS.set(key, [kind, sp, w, h]);
  if (!has) {
    spPols(kind, sp).forEach(lookOf);
    nailLater(key);
  }
  return `<img class="${kind === 'hand' ? 'rhand' : 'rnail'} ${cls}" data-nk="${esc(key)}" src="${has ? NAILC.get(key) : BLANK}" width="${w}" height="${h}" alt="${esc(alt)}"${alt ? '' : ' aria-hidden="true"'}>`;
}
const nailImg = (sp, w, cls = '', alt = '') => nailTag('nail', sp, w, Math.round((w * 170) / 120), 'n' + w + '|' + spKey(sp), cls, alt);
// a polish's photo was just read: repaint the nails on screen that wear it
function nailRedraw(id) {
  TRY?.look(id);
  for (const [key, [kind, sp]] of NAILS) {
    if (!spPols(kind, sp).some(p => p.id === id)) continue;
    if (document.querySelector(`img[data-nk="${CSS.escape(key)}"]`)) {
      NQ.delete(key);
      nailLater(key);
    } else {
      NAILC.delete(key);
      NAILS.delete(key);
    }
  }
}
// a hand: five nails, thumb to pinky
const FING = [
  [0.2, 1.12, 46, -16],
  [0.39, 0.96, 12, -6],
  [0.58, 1, 0, 0],
  [0.77, 0.94, 10, 6],
  [0.93, 0.78, 34, 14],
];
function paintHand(x, nails, W, H, key) {
  const u = H / 230;
  nails.forEach((sp, i) => {
    const [cx, sc, dy, rot] = FING[i],
      w = 96 * sc * u;
    x.save();
    x.translate(W * cx, dy * u + 10 * u + (w * 170) / 120 / 2);
    x.rotate((rot * Math.PI) / 180);
    x.translate(-w / 2, (-w * 170) / 120 / 2);
    x.scale(w / 120, w / 120);
    paintNail(x, sp, key + i);
    x.restore();
  });
}
const handImg = (nails, w, cls = '', alt = '') =>
  nailTag('hand', nails, w, Math.round((w * 230) / 560), 'h' + w + '|' + nails.map(spKey).join('/'), cls, alt);

// ---------- try polishes on a photo of your hand: all of it is in js/tryon.js, loaded the first time it opens ----------
let TRY = null,
  tryLoad = null;
function tryOn(id) {
  tryLoad ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'js/tryon.js';
    s.onload = ok;
    s.onerror = () => {
      s.remove();
      no();
    };
    document.head.append(s);
  }).then(() => {
    TRY = initTryOn({
      $,
      esc,
      IDB,
      PH,
      toast,
      seed,
      fins,
      art,
      pcol,
      fams,
      FAM,
      isTopper,
      bestToppers,
      polishTones,
      polishFlecks,
      rgba,
      hsl,
      hslHex,
      lookOf,
      loadImg,
      shrink,
      hPush,
      hPopped,
      db: () => db,
      all: () => all,
      byId: () => byId,
      docs: () => DOCS,
      psrc,
      fit: cpFit,
      // every photo of a polish, as saved names: the ones on its page, then the shop photo behind your own
      pics: async p => {
        await shopItem(p);
        const own = psrc(p.photo),
          l = heroPics(p, shopNow(p) || null).map(h => /<img[^>]* src="([^"]+)"/.exec(h)?.[1]);
        return [...new Set([...l.map(s => (s && s === own ? p.photo : s)), p.img, p.img2])].filter(s => s && psrc(s));
      },
    });
  });
  return tryLoad.then(
    () => TRY.open(id),
    () => {
      tryLoad = null;
      toast('Could not open it. Check your internet connection.');
    },
  );
}
