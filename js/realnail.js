// ---------- real nails: the painted nail in a polish's own swatch photo, straightened onto a card ----------
// Used by the layering lab and Try it on. A card is CW x CH pixels: the tip at the top, the cuticle at the bottom,
// and the two sides of the nail along the left and right edges. Every nail shape is cut from that same card.
const { nailPix, pixOf, PIXQ, paintReal, labNailH, realCard, cutCard, sheerCard, pixReady } = (() => {
  const CW = 300,
    CH = 468;
  const LIN = Float32Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2)),
    ENC = Uint8ClampedArray.from({ length: 4097 }, (_, i) => Math.round(255 * Math.pow(i / 4096, 1 / 2.2)));
  const enc = v => ENC[v <= 0 ? 0 : v >= 1 ? 4096 : (v * 4096) | 0],
    cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
    ease = (a, b, v) => {
      const t = cl((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
  // half the width of a nail (share of its widest part) from the tip (v 0) to the cuticle (v 1).
  // tip: how far down the rounding of the tip reaches, b: how wide the tip is
  function nailHalf(v, tip, b) {
    if (v <= 0 || v >= 1) return 0;
    let w = b + (1 - b) * Math.sin((Math.min(1, v / 0.68) * Math.PI) / 2);
    if (v > 0.62) w *= Math.sqrt(1 - Math.pow((v - 0.62) / 0.38, 2.5));
    if (v < tip) w *= Math.sqrt(1 - Math.pow(1 - v / tip, 2.2));
    return w;
  }

  // ---- reading photos ----
  const PIXS = new Map(), // photo of a polish as a card, newest last
    PIXQ = {}, // being loaded
    PIXNO = new Map(); // could not be loaded: when to try again
  // a polish added from a shop list has its own id, but shares the photo of the listed one
  let pixBySrc = null;
  function nailPix(p) {
    if (!p) return null;
    const own = Object.hasOwn(NAILPIX, p.id) ? NAILPIX[p.id] : null;
    if (own) return own;
    pixBySrc ??= Object.fromEntries(Object.values(NAILPIX).map(a => [a[0], a]));
    return pixBySrc[p.img2] || pixBySrc[p.img] || null;
  }
  function straighten(im, [, tx, ty, ax, ay, wide, tip, b, bend]) {
    const W = im.naturalWidth,
      H = im.naturalHeight,
      k = Math.max(W, H) / 1000,
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, W, H).data,
      out = new Uint8ClampedArray(CW * CH * 3),
      dx = (ax - tx) * k,
      dy = (ay - ty) * k,
      len = Math.hypot(dx, dy) || 1,
      nx = -dy / len,
      ny = dx / len,
      // stay just inside the outline, so no skin comes along; skip the narrowest part of a pointed tip
      v0 = 0.025 + tip * 0.22;
    for (let j = 0; j < CH; j++) {
      const v = v0 + (0.972 - v0) * ((j + 0.5) / CH),
        half = (nailHalf(v, tip, b) * wide * k * 0.88) / 2,
        mid = bend * wide * k * 4 * v * (1 - v),
        cx = tx * k + dx * v + nx * mid,
        cy = ty * k + dy * v + ny * mid;
      for (let i = 0; i < CW; i++) {
        // from the finger's side the tip points up, so left stays left
        const u = -(((i + 0.5) / CW) * 2 - 1) * half,
          px = cl(cx + nx * u - 0.5, 0, W - 1.001),
          py = cl(cy + ny * u - 0.5, 0, H - 1.001),
          x0 = px | 0,
          y0 = py | 0,
          fx = px - x0,
          fy = py - y0,
          a = (y0 * W + x0) * 4,
          o = (j * CW + i) * 3;
        for (let q = 0; q < 3; q++)
          out[o + q] = (d[a + q] * (1 - fx) + d[a + 4 + q] * fx) * (1 - fy) + (d[a + W * 4 + q] * (1 - fx) + d[a + W * 4 + 4 + q] * fx) * fy;
      }
    }
    return out;
  }
  // the card of a polish's photo, or null while it loads or when there is none (nailRedraw is called once it is here)
  function pixOf(p) {
    const e = nailPix(p);
    if (!e) return null;
    const key = e[0],
      got = PIXS.get(key);
    if (got) {
      PIXS.delete(key);
      PIXS.set(key, got);
      return got;
    }
    if (!PIXQ[p.id] && Date.now() >= (PIXNO.get(key) || 0)) {
      const im = new Image(),
        done = card => {
          delete PIXQ[p.id];
          if (card) {
            PIXS.set(key, { d: card });
            if (PIXS.size > 16) PIXS.delete(PIXS.keys().next().value);
          } else PIXNO.set(key, Date.now() + 20000);
          nailRedraw(p.id);
        };
      PIXQ[p.id] = 1;
      im.onload = () => {
        let card = null;
        try {
          card = straighten(im, e);
        } catch {}
        done(card);
      };
      im.onerror = () => done(null);
      im.decoding = 'async';
      im.src = key;
    }
    return null;
  }

  // ---- lifting a topper off the color it wears in its photo ----
  // what is under the topper there, as linear light; the others are measured from the photo
  const UNDER = {
    'holo-taco-unicorn-no-1': [0.12, 0.012, 0.24],
    'holo-taco-black-flake-taco': [0.62, 0.58, 0.55],
  };
  // smallest (or largest) value within r pixels, one direction at a time
  function spread(a, r, big) {
    const t = new Float32Array(a.length),
      o = new Float32Array(a.length),
      f = big ? Math.max : Math.min,
      run = (src, dst, n, step, lines, jump) => {
        // van Herk: any radius for the price of three passes
        const w = 2 * r + 1,
          L = new Float32Array(n + 2 * r),
          g = new Float32Array(n + 2 * r),
          h = new Float32Array(n + 2 * r);
        for (let l = 0; l < lines; l++) {
          for (let i = 0; i < L.length; i++) L[i] = src[l * jump + cl(i - r, 0, n - 1) * step];
          for (let i = 0; i < L.length; i++) g[i] = i % w ? f(g[i - 1], L[i]) : L[i];
          for (let i = L.length - 1; i >= 0; i--) h[i] = i === L.length - 1 || i % w === w - 1 ? L[i] : f(h[i + 1], L[i]);
          for (let i = 0; i < n; i++) dst[l * jump + i * step] = f(h[i], g[i + 2 * r]);
        }
      };
    run(a, t, CW, 1, CH, CW);
    run(t, o, CH, CW, CW, 1);
    return o;
  }
  // per pixel: how much of the color under it a topper hides (a), the light it adds (z, already weighted), and how much
  // it darkens (m). A tinted see-through topper also colors what it covers (tint).
  function liftTopper(s, p) {
    if (s.top) return s.top;
    const N = CW * CH,
      d = s.d,
      z = new Float32Array(N * 3),
      a = new Float32Array(N),
      m = new Float32Array(N).fill(1),
      lum = i => d[i * 3] * 0.3 + d[i * 3 + 1] * 0.59 + d[i * 3 + 2] * 0.11;
    let U = UNDER[p.id];
    if (!U) {
      const mid = [];
      for (let i = 0; i < N; i += 13) mid.push(i);
      mid.sort((x, y) => lum(x) - lum(y));
      // over black the plain color is near the dark end; otherwise it is the middle one
      const at = lum(mid[(mid.length * 0.25) | 0]) < 45 ? 0.12 : 0.45,
        part = mid.slice((mid.length * (at - 0.05)) | 0, (mid.length * (at + 0.05)) | 0);
      U = [0, 1, 2].map(q => part.reduce((t, i) => t + LIN[d[i * 3 + q]], 0) / part.length);
    }
    const f = fins(p),
      dark = Math.max(...U) < 0.06,
      clear = dark || !!UNDER[p.id] || !((f.includes('jelly') && !f.includes('holo')) || f.includes('crelly'));
    if (/black flake/i.test(p.name)) {
      // black flakes on white: nothing but darkness
      for (let i = 0; i < N; i++) {
        let t = 0;
        for (let q = 0; q < 3; q++) t += LIN[d[i * 3 + q]] / U[q] / 3;
        m[i] = 1 - ease(0.3, 0.85, 1 - t) * 0.97;
      }
      return (s.top = { z, a, m, tint: null, U });
    }
    const far = new Float32Array(N);
    for (let i = 0; i < N; i++)
      for (let q = 0; q < 3; q++) {
        const c = LIN[d[i * 3 + q]] - U[q],
          e = c > 0 ? c : dark ? 0 : -c * 0.6;
        if (e > far[i]) far[i] = e;
      }
    // wide soft light is a reflection on the glossy nail, not flakes: it only brightens
    const open = spread(spread(far, 7, false), 7, true),
      peak = spread(far, 2, true),
      tops = [];
    for (let i = 0; i < N; i += 7) if (peak[i] - open[i] > 0.05) tops.push(peak[i] - open[i]);
    tops.sort((x, y) => x - y);
    // how bright a flake is that hides everything under it. Dimmer ones are thin or turned away and let the color
    // through, and a flake's edge hides only its share: that is what keeps dark rims off light colors
    const full = cl(tops.length ? tops[(tops.length * 0.7) | 0] : 0.3, 0.12, 0.45);
    for (let i = 0; i < N; i++) {
      const wide = Math.min(open[i], far[i]),
        bit = far[i] - wide,
        o = i * 3,
        hide = cl(bit / Math.max(full, (peak[i] - wide) * 0.8)) * ease(0.004, 0.03, bit);
      let top = 1e-4,
        lo = 1,
        hi = 0;
      for (let q = 0; q < 3; q++) {
        const e = Math.max(0, LIN[d[o + q]] - U[q]);
        top = Math.max(top, LIN[d[o + q]]);
        lo = Math.min(lo, e);
        hi = Math.max(hi, e);
      }
      const soft = hi > 0 ? cl(wide / Math.max(far[i], 1e-4)) : 0,
        // colored glow (magnetic, shimmer) covers a little; white shine does not
        veil = cl(wide * 1.5) * (hi > 0.004 ? 1 - lo / hi : 0) * 0.7;
      a[i] = dark || UNDER[p.id] ? 1 - (1 - hide) * (1 - veil) : hide;
      for (let q = 0; q < 3; q++) {
        const c = LIN[d[o + q]],
          e = Math.max(0, c - U[q]);
        // over black the photo is the flake's own light; on a color only its solid part is the flake's
        z[o + q] = dark || UNDER[p.id] ? e : c * hide + ((lo * c) / top) * soft * (1 - hide);
      }
    }
    return (s.top = { z, a, m, tint: clear ? null : U.map(v => v / Math.max(...U)), U });
  }

  // ---- a drawn card, for a polish without a usable photo ----
  // where on the nail a surface must lean to mirror the lamp, the same spot as in most swatch photos
  const LX = 0.26,
    LY = 0.12;
  let GEO = null;
  function cardGeo() {
    if (GEO) return GEO;
    const nx = new Float32Array(CW * CH),
      ny = new Float32Array(CH);
    for (let j = 0; j < CH; j++) {
      const v = (j + 0.5) / CH;
      ny[j] = (v - 0.35) * 0.42 + ease(0.86, 1, v) * 0.35 - ease(0.05, 0, v) * 0.3;
      const half = Math.max(0.6, nailHalf(v, 0.05, 0.8));
      for (let i = 0; i < CW; i++) nx[j * CW + i] = (((i + 0.5) / CW) * 2 - 1) * half * 0.86;
    }
    return (GEO = { nx, ny });
  }
  const lit = (x, y, w, h) => Math.exp(-((x - LX) ** 2) / (w * w) - (y - LY) ** 2 / (h * h));
  const linHex = h => rgb(h).map(v => LIN[Math.round(cl(v, 0, 255))]);
  const vivid = (c, k) => {
    const m = Math.max(...c, 0.02);
    return c.map(v => v * Math.max(1, k / m));
  };
  const rainbow = h => {
    const f = n => {
      const k = (((n + h * 6) % 6) + 6) % 6;
      return cl(Math.min(k, 4 - k)) ** 2;
    };
    return [f(5), f(3), f(1)];
  };
  function drawCard(B, p, over) {
    const { nx, ny } = cardGeo(),
      r = seed(p.id + (over ? 't' : 'b')),
      f = fins(p),
      has = k => f.includes(k),
      L = lookOf(p),
      [dk, md, lt] = polishTones(p, L).map(linHex),
      fl = polishFlecks(p, L).map(linHex),
      flaky = has('flake') || /flake|flakie/i.test(p.name || ''),
      sheer = has('jelly') || has('crelly'),
      bell = () => (r() + r() + r() + r() - 2) * 1.2;
    if (!over)
      for (let i = 0; i < CW * CH; i++) {
        const x = nx[i],
          y = ny[(i / CW) | 0],
          z = Math.sqrt(Math.max(0.03, 1 - x * x - y * y)),
          l = cl(0.3 + 0.62 * z + 0.63 * (x * LX + y * LY), 0, 1.15),
          t = ease(0.35, 0.8, l),
          deep = sheer ? cl((1 - z) * 0.55) : 0;
        for (let q = 0; q < 3; q++) {
          const c = (dk[q] + (md[q] - dk[q]) * t) * (0.72 + 0.32 * l);
          B[i * 3 + q] = c + (dk[q] - c) * deep;
        }
      }
    else if (sheer || has('glow')) {
      const k = sheer ? 0.3 : 0.12;
      for (let i = 0; i < CW * CH; i++) for (let q = 0; q < 3; q++) B[i * 3 + q] += (md[q] - B[i * 3 + q]) * k;
    }
    const glitter = has('glitter') || has('reflective'),
      shim =
        !(over && has('glow')) &&
        (glitter || has('shimmer') || has('magnetic') || has('multichrome') || has('holo') || (has('metallic') && !flaky) || (over && !flaky));
    if (shim) {
      const glow = (over ? fl : [lt, lt, ...fl]).map(c => vivid(c, 0.45)),
        rough = has('metallic') || has('holo') ? 0.2 : 0.3,
        amt = has('metallic') ? 0.95 : has('magnetic') ? 0.8 : flaky ? 0.3 : 0.6;
      // every grain leans its own way and lights up when it mirrors the lamp, so shimmer gathers along the highlight
      for (let j = 0; j < CH; j += 1)
        for (let i = 0; i < CW; i += 1) {
          const o = j * CW + i,
            x = nx[o],
            y = ny[j],
            g = r(),
            h = r();
          let s = lit(x + bell() * rough, y + bell() * rough, 0.2, 0.52) * 0.75 + lit(x, y, 0.33, 0.5) * 0.5;
          if (has('magnetic')) {
            const e = (i / CW - 0.5) * 1.1 + (j / CH - 0.52) * 2.1;
            s = s * 0.35 + Math.exp((-e * e) / 0.09) * (0.35 + 0.9 * g) + Math.exp((-e * e) / 0.5) * 0.25 * g;
          }
          const c = glow[(g * glow.length) | 0],
            k = s * amt * (0.55 + 0.9 * h),
            hide = cl(k * (over ? 0.85 : 0.6), 0, 0.95);
          for (let q = 0; q < 3; q++) B[o * 3 + q] = B[o * 3 + q] * (1 - hide) + c[q] * k * 1.1;
          if (has('holo') && !flaky) {
            const e = x - LX + (y - LY) * 0.12,
              w = rainbow(Math.abs(e) * 2.1 + 0.02 + (g - 0.5) * 0.22),
              b = Math.exp((-e * e) / 0.5) * ease(0.04, 0.2, Math.abs(e)) * (0.1 + 0.9 * h * h) * (over ? 0.35 : 0.5);
            for (let q = 0; q < 3; q++) B[o * 3 + q] += w[q] * b * (0.35 + md[q] * 0.9);
          }
        }
    }
    if (flaky || glitter) {
      const c = document.createElement('canvas');
      c.width = CW;
      c.height = CH;
      const x = c.getContext('2d', { willReadFrequently: true }),
        cols = fl.length ? fl : [lt],
        n = flaky ? (over ? 800 : 620) : over ? 1300 : 1000;
      for (let i = 0; i < n; i++) {
        const px = CW * (0.5 + Math.sin((r() * 2 - 1) * 1.35) / 1.952),
          py = r() * CH,
          o = Math.min(CH - 1, py | 0) * CW + cl(px | 0, 0, CW - 1),
          z = r(),
          s = flaky ? (z < 0.7 ? 1 + r() * 1.7 : z < 0.95 ? 2.4 + r() * 3.6 : 6 + r() * 6) : 0.7 + r() * 1.5,
          flat = Math.sqrt(Math.max(0.12, 1 - nx[o] ** 2)),
          k = flaky ? 3 + ((r() * 3) | 0) : 6,
          a = r() * 6.283,
          thin = 0.55 + r() * 0.45,
          g = lit(nx[o] + bell() * 0.3, ny[(o / CW) | 0] + bell() * 0.3, 0.42, 0.7),
          depth = r() * (sheer ? 0.6 : 0.3);
        let col = vivid(cols[(r() * cols.length) | 0], 0.26).map(v => v * (0.42 + 1.4 * g));
        if (!over) col = col.map((v, q) => v + (md[q] - v) * depth);
        x.fillStyle = `rgba(${col.map(enc)},${0.8 + 0.2 * r()})`;
        x.beginPath();
        for (let w = 0; w < k; w++) {
          const t = a + ((w + (flaky ? (r() - 0.5) * 0.55 : 0)) / k) * 6.283,
            R = s * (flaky ? 0.65 + r() * 0.5 : 1);
          x.lineTo(px + Math.cos(t) * R * flat, py + Math.sin(t) * R * (flaky ? thin : 1));
        }
        x.closePath();
        x.fill();
      }
      const d = x.getImageData(0, 0, CW, CH).data;
      for (let i = 0; i < CW * CH; i++) {
        const a = d[i * 4 + 3] / 255;
        if (a) for (let q = 0; q < 3; q++) B[i * 3 + q] = B[i * 3 + q] * (1 - a) + LIN[d[i * 4 + q]] * a;
      }
    }
  }
  // the lamp mirrored in the clear coat of a drawn nail: a long window with crisp sides, brightest near the cuticle
  function glossCard(B) {
    const { nx, ny } = cardGeo();
    for (let i = 0; i < CW * CH; i++) {
      const x = nx[i],
        y = ny[(i / CW) | 0],
        v = ((i / CW) | 0) / CH,
        c = LX + 0.02 + (v - 0.6) * 0.05,
        w = 0.075 + 0.05 * ease(0.1, 0.75, v),
        win =
          ease(c - w - 0.012, c - w + 0.012, x) *
          (1 - ease(c + w - 0.012, c + w + 0.012, x)) *
          ease(0.12, 0.2, v - (x - c) * 0.25) *
          (1 - ease(0.8, 0.84, v + (x - c) * 0.3)),
        g = win * (0.14 + 0.18 * ease(0.2, 0.85, v)) + Math.pow(1 - Math.sqrt(Math.max(0.03, 1 - x * x - y * y)), 3) * 0.08;
      for (let q = 0; q < 3; q++) B[i * 3 + q] = B[i * 3 + q] * (1 - win * 0.2) + g;
    }
  }

  // ---- the finished card: a base, a topper, or a topper over a base ----
  const CARDS = new Map();
  const cardPart = p => (p ? `${p.id}${nailPix(p) ? (PIXS.has(nailPix(p)[0]) ? '+' : '-') : lookOf(p) ? '=' : '~'}${pcol(p)}${fins(p)}` : '');
  const cardKey = (b, t) => cardPart(b) + '|' + cardPart(t);
  function realCard(b, t) {
    const pb = pixOf(b),
      // a glow topper is photographed in the dark, which says nothing about how it looks over a color
      pt = t && b && fins(t).includes('glow') ? null : pixOf(t),
      key = cardKey(b, t),
      old = CARDS.get(key);
    if (old) return old;
    const N = CW * CH * 3,
      B = new Float32Array(N);
    if (pb) for (let i = 0; i < N; i++) B[i] = LIN[pb.d[i]];
    else if (b) {
      drawCard(B, b, false);
      if (!fins(b).includes('matte')) glossCard(B);
    } else if (!pt) {
      // no base picked: a bare, pale nail
      B.fill(0.8);
      if (!t) glossCard(B);
    }
    if (t && pt && !b) for (let i = 0; i < N; i++) B[i] = LIN[pt.d[i]];
    else if (t && pt) {
      const { z, a, m, U, tint } = liftTopper(pt, t);
      for (let i = 0; i < CW * CH; i++)
        for (let q = 0; q < 3; q++) {
          const o = i * 3 + q;
          let c = B[o] * m[i];
          // a tinted topper filters the color under it, and lifts a dark one slightly
          if (tint) c = c * 0.86 * (0.35 + 0.65 * tint[q]) + U[q] * 0.14;
          B[o] = c * (1 - a[i]) + z[o];
        }
    } else if (t) drawCard(B, t, true);
    const card = new Uint8ClampedArray(N);
    for (let i = 0; i < N; i++) card[i] = enc(B[i]);
    CARDS.set(key, card);
    if (CARDS.size > 14) CARDS.delete(CARDS.keys().next().value);
    return card;
  }
  // a topper with nothing under it, as a see-through card (4 values a pixel), for a bare nail in a hand photo
  function sheerCard(t) {
    const pt = pixOf(t);
    if (!pt) return null;
    const { z, a, m, U, tint } = liftTopper(pt, t),
      out = new Uint8ClampedArray(CW * CH * 4);
    for (let i = 0; i < CW * CH; i++) {
      const o = i * 3,
        col = [0, 1, 2].map(q => z[o + q] + (tint ? U[q] * 0.3 * (1 - a[i]) : 0)),
        al = cl(Math.max(a[i], tint ? 0.3 : 0, 1 - m[i], ...col), 0.001);
      for (let q = 0; q < 3; q++) out[i * 4 + q] = enc(col[q] / al);
      out[i * 4 + 3] = al * 255;
    }
    return out;
  }
  // true once a polish's photo card can be used; asks for the photo if it is not here yet
  const pixReady = p => !!pixOf(p);
  // cut a nail out of a card. edges(j) gives the left and right side of the nail in row j, or null outside it.
  // Returns a canvas of w x h pixels; its outline is left a little generous, the caller trims it.
  // The last argument picks a part of the card (left, width, top, height; 1 = all of it), so neighbouring nails don't look stamped.
  function cutCard(card, w, h, top, bottom, edges, [u0, uw, v0, vh] = [0, 1, 0, 1]) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d'),
      D = x.createImageData(w, h),
      st = card.length / (CW * CH),
      d = D.data;
    for (let j = Math.max(0, Math.floor(top)); j < Math.min(h, bottom + 1); j++) {
      const e = edges(j);
      if (!e) continue;
      const v = cl((j + 0.5 - top) / (bottom - top)),
        py = cl((v0 + v * vh) * CH - 0.5, 0, CH - 1.001),
        y0 = py | 0,
        fy = py - y0;
      for (let i = Math.max(0, Math.floor(e[0]) - 2); i < Math.min(w, e[1] + 3); i++) {
        const u = cl((i + 0.5 - e[0]) / (e[1] - e[0])),
          px = cl((u0 + u * uw) * CW - 0.5, 0, CW - 1.001),
          x0 = px | 0,
          fx = px - x0,
          a = (y0 * CW + x0) * st,
          // the sides and the cuticle bend away from the light a little
          s = (1 - 0.2 * ease(0.78, 1, Math.abs(u * 2 - 1))) * (1 - 0.14 * ease(0.95, 1, v)),
          o = (j * w + i) * 4;
        for (let q = 0; q < 3; q++)
          d[o + q] =
            s *
            ((card[a + q] * (1 - fx) + card[a + st + q] * fx) * (1 - fy) + (card[a + CW * st + q] * (1 - fx) + card[a + CW * st + st + q] * fx) * fy);
        d[o + 3] = st === 4 ? card[a + 3] : 255;
      }
    }
    x.putImageData(D, 0, 0);
    return c;
  }
  // the lab's nail, w x h pixels
  const labNailH = w => Math.round(w * 1.56);
  function paintReal(x, sp, w, h) {
    // cut it large, then shrink, so fine flakes stay clean on the small combo nails
    const W = Math.max(w, 260),
      H = Math.round((W * h) / w),
      t = H * 0.012,
      b = H * 0.985,
      half = v => nailHalf(v, 0.05, 0.8) * W * 0.485,
      c = cutCard(realCard(sp.b, sp.t), W, H, t, b, j => {
        const r = half(cl((j + 0.5 - t) / (b - t), 0.002, 0.998));
        return [W / 2 - r, W / 2 + r];
      }),
      y = c.getContext('2d'),
      P = new Path2D(),
      n = 120;
    for (let i = 0; i <= n * 2; i++) {
      const side = i <= n ? 1 : -1,
        v = (1 - Math.cos(((i <= n ? i : n * 2 - i) / n) * Math.PI)) / 2;
      P.lineTo(W / 2 + side * half(v), t + (b - t) * v);
    }
    P.closePath();
    y.globalCompositeOperation = 'destination-in';
    y.fill(P);
    y.globalCompositeOperation = 'source-atop';
    y.lineWidth = W * 0.008;
    y.strokeStyle = 'rgba(36,22,64,.16)';
    y.stroke(P);
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, w, h);
  }
  return { nailPix, pixOf, PIXQ, paintReal, labNailH, realCard, cutCard, sheerCard, pixReady };
})();
