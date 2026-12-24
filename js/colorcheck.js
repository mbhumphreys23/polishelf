// ---- v32: color check on the polish screen: tap the photo where the polish shows its true color ----
let CP = { p: null, c: null, cv: null, ctx: null, iw: 0, ih: 0 };
function cpOpen(p) {
  const s = $('hero').querySelector('.hstrip'),
    sl = s ? galReal(s)[galCur($('hero'))] : null,
    im = sl?.querySelector('img') || $('hero').querySelector('img');
  if (!im || !im.src) {
    toast('This polish has no photo to check.');
    return;
  }
  CP = { p, c: null, cv: null, ctx: null, sm: null, man: 0, at: null, iw: 0, ih: 0 };
  $('cpWas').style.background = pcol(p);
  $('cpNew').style.background = 'transparent';
  $('cpNew').style.boxShadow = '0 0 0 2px var(--card),0 0 0 3px var(--line) inset';
  $('cpHex').textContent = 'Tap the photo';
  $('cpNow').textContent = 'Now ' + okHex(p.color).toUpperCase();
  $('cpUse').disabled = true;
  $('cpDot').hidden = true;
  $('cpSize').disabled = true;
  const ci = $('cpImg');
  ci.alt = p.name;
  ci.onload = () => {
    try {
      const M = 900,
        k = Math.min(1, M / Math.max(ci.naturalWidth, ci.naturalHeight)),
        c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(ci.naturalWidth * k));
      c.height = Math.max(1, Math.round(ci.naturalHeight * k));
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(ci, 0, 0, c.width, c.height);
      x.getImageData(0, 0, 1, 1);
      const q = Math.min(1, 200 / Math.max(c.width, c.height)),
        f = document.createElement('canvas');
      f.width = Math.max(1, Math.round(c.width * q));
      f.height = Math.max(1, Math.round(c.height * q));
      const fx = f.getContext('2d', { willReadFrequently: true });
      fx.imageSmoothingQuality = 'high';
      fx.drawImage(c, 0, 0, f.width, f.height);
      CP.sm = fx.getImageData(0, 0, f.width, f.height);
      CP.cv = c;
      CP.ctx = x;
      CP.iw = ci.naturalWidth;
      CP.ih = ci.naturalHeight;
    } catch {
      CP.ctx = null;
      toast("This photo can't be read for color.");
    }
  };
  ci.src = im.currentSrc || im.src;
  $('cpick').hidden = false;
  hPush();
  setTimeout(() => $('cpX').focus({ preventScroll: true }), 50);
}
function cpClose(fromPop) {
  if ($('cpick').hidden) return;
  $('cpick').hidden = true;
  $('cpImg').removeAttribute('src');
  if (!fromPop) hPopped();
  $('aCheck')?.focus({ preventScroll: true });
}
// Average color inside the circle, leaving out the brightest and darkest tenth (glare, deep shadow, stray sparkle).
function cpMean(C, px, py, r) {
  const x0 = Math.max(0, px - r),
    y0 = Math.max(0, py - r),
    W = Math.min(C.width - x0, px + r + 1 - x0),
    H = Math.min(C.height - y0, py + r + 1 - y0),
    d = CP.ctx.getImageData(x0, y0, W, H).data,
    B = new Float64Array(256 * 4);
  let N = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if ((x + x0 - px) ** 2 + (y + y0 - py) ** 2 > r * r) continue;
      const i = (y * W + x) * 4;
      if (d[i + 3] < 128) continue;
      const l = ((d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8) * 4;
      B[l] += d[i];
      B[l + 1] += d[i + 1];
      B[l + 2] += d[i + 2];
      B[l + 3]++;
      N++;
    }
  if (!N) return null;
  const lo = N * 0.1,
    hi = N * 0.9,
    S = [0, 0, 0];
  let seen = 0,
    t = 0;
  for (let l = 0; l < 1024; l += 4) {
    const n = B[l + 3];
    if (!n) continue;
    const k = Math.max(0, Math.min(seen + n, hi) - Math.max(seen, lo)) / n;
    seen += n;
    t += n * k;
    for (let j = 0; j < 3; j++) S[j] += B[l + j] * k;
  }
  return (
    '#' +
    S.map(v =>
      Math.round(v / t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
}
// Biggest circle around the tapped point that stays on the nail, as a share of the photo's short side.
// Grows until a run of neighboring directions leaves the colors seen so far. Tries stricter to looser color
// matching and keeps the biggest circle that didn't spill over the whole photo.
function cpFit(d, W, H, cx, cy) {
  const A = 40,
    m = Math.min(W, H),
    lo = Math.max(2, Math.round(m * 0.025)),
    hi = Math.round(m * 0.24),
    L = Math.max(4, Math.round(m * 0.035)),
    F = new Float32Array(W * H * 3);
  for (let i = 0, j = 0; j < F.length; i += 4, j += 3) {
    const r = d[i],
      g = d[i + 1],
      b = d[i + 2];
    F[j] = ((r + g + b) / 3) * 0.55;
    F[j + 1] = (r - g) * 0.8;
    F[j + 2] = ((r + g) / 2 - b) * 0.6;
  }
  const at = (x, y) => {
    x = Math.round(x);
    y = Math.round(y);
    return x < 0 || y < 0 || x >= W || y >= H ? -1 : (y * W + x) * 3;
  };
  const grow = T => {
    const P = [],
      near = i => {
        if (i < 0) return false;
        const a = F[i],
          b = F[i + 1],
          c = F[i + 2];
        for (const p of P) if ((F[p] - a) ** 2 + (F[p + 1] - b) ** 2 + (F[p + 2] - c) ** 2 < T * T) return true;
        return false;
      };
    for (let y = -lo; y <= lo; y++)
      for (let x = -lo; x <= lo; x++)
        if (x * x + y * y <= lo * lo) {
          const i = at(cx + x, cy + y);
          if (i >= 0) P.push(i);
        }
    let r = lo;
    for (; r < hi; r++) {
      const E = [],
        keep = [];
      for (let a = 0; a < A; a++) {
        const u = Math.cos((a / A) * 2 * Math.PI),
          v = Math.sin((a / A) * 2 * Math.PI),
          i = at(cx + u * (r + 1), cy + v * (r + 1)),
          on = near(i);
        let n = on ? 0 : 1;
        for (let q = 2; q <= L; q++) if (!near(at(cx + u * (r + q), cy + v * (r + q)))) n++;
        E.push(!on && n >= L * 0.8);
        if (i >= 0 && !on && n < L * 0.5) keep.push(i);
      }
      let run = 0,
        arc = 0;
      for (let a = 0; a < A * 2; a++) {
        run = E[a % A] ? run + 1 : 0;
        arc = Math.max(arc, run);
      }
      if (arc >= Math.max(3, Math.min(A * 0.3, (m * 0.05 * A) / (2 * Math.PI * r)))) break;
      P.push(...keep);
    }
    return r;
  };
  let best = 0;
  for (const T of [8, 10, 12, 14, 16, 18]) {
    const r = grow(T);
    if (best && (r >= m * 0.2 || (r > m * 0.16 && r > best * 2.5))) break;
    best = Math.max(best, r);
  }
  return Math.max(0.038, (best / m) * 0.92);
}
function cpAt(cx, cy) {
  if (!CP.ctx) return;
  const b = $('cpBox').getBoundingClientRect(),
    k = Math.min(b.width / CP.iw, b.height / CP.ih),
    w = CP.iw * k,
    h = CP.ih * k,
    ox = (b.width - w) / 2,
    oy = (b.height - h) / 2;
  let x = cx - b.left,
    y = cy - b.top;
  x = Math.max(ox, Math.min(ox + w - 1, x));
  y = Math.max(oy, Math.min(oy + h - 1, y));
  const u = (x - ox) / w,
    v = (y - oy) / h,
    C = CP.cv,
    sm = CP.sm,
    px = Math.round(u * (C.width - 1)),
    py = Math.round(v * (C.height - 1)),
    f = CP.man || cpFit(sm.data, sm.width, sm.height, u * (sm.width - 1), v * (sm.height - 1)),
    r = Math.max(2, Math.round(Math.min(C.width, C.height) * f));
  const c = cpMean(C, px, py, r);
  if (!c) return;
  CP.c = c;
  CP.at = [cx, cy];
  const dot = $('cpDot');
  dot.hidden = false;
  dot.style.left = x + 'px';
  dot.style.top = y + 'px';
  dot.style.width = dot.style.height = 2 * f * Math.min(w, h) + 'px';
  const z = $('cpSize');
  z.disabled = false;
  if (!CP.man) z.value = f * 100;
  $('cpNew').style.background = c;
  $('cpNew').style.boxShadow = '';
  $('cpHex').textContent = c.toUpperCase();
  $('cpNow').textContent = (FAML[famOf(c)]?.[1] || famOf(c)) + ', now ' + okHex(CP.p.color).toUpperCase();
  $('cpUse').disabled = false;
}
(() => {
  const bx = $('cpBox');
  let on = null;
  bx.addEventListener('pointerdown', e => {
    on = e.pointerId;
    try {
      bx.setPointerCapture(e.pointerId);
    } catch {}
    cpAt(e.clientX, e.clientY);
  });
  bx.addEventListener('pointermove', e => {
    if (on === e.pointerId) cpAt(e.clientX, e.clientY);
  });
  const end = e => {
    if (on === e.pointerId) on = null;
  };
  bx.addEventListener('pointerup', end);
  bx.addEventListener('pointercancel', end);
  $('cpSize').oninput = e => {
    CP.man = e.target.value / 100;
    if (CP.at) cpAt(...CP.at);
  };
  $('cpX').onclick = () => cpClose();
  $('cpUse').onclick = async () => {
    const p = CP.p,
      c = CP.c;
    if (!p || !c) return;
    cpClose();
    const was = { color: p.color, families: p.families ?? null, own: p.own ?? null, okC: p.okC ?? null };
    await upd(p.id, { color: c, families: [famOf(c)], own: true, okC: true });
    toast('Color updated.', () => upd(p.id, was));
  };
})();
