"""Extra shop photos for each shade (up to 2 more), as square 480px webps in out/img/; records it['x'] = [paths].
Photos used by several products (banners, group shots) are skipped. Run after htcat.py, before addurl.py/pack.py."""
import json, os, io, re, sys, hashlib, urllib.request, collections
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
MAX = 3
def base(u):
    u = u.split('?')[0].rsplit('/', 1)[-1].lower()
    return re.sub(r'(-scaled|-\d+x\d+)(?=\.\w+$)', '', u)
def fetch(u):
    if 'cdn.shopify.com' in u: u += ('&' if '?' in u else '?') + 'width=640'
    r = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 Polishelf-catalog'})
    return urllib.request.urlopen(r, timeout=60).read()
def pics(key, p):
    out = []
    for im in p.get('images') or []:
        u = im.get('src')
        if key == 'ilnp':
            m = re.search(r'(\S+) 600w', im.get('srcset') or '')
            if m: u = m.group(1)
        if u: out.append(u)
    return out
def job(a):
    u, path = a
    if os.path.exists(path): return path
    try:
        im = Image.open(io.BytesIO(fetch(u))).convert('RGB'); w, h = im.size; s = min(w, h)
        top = (h - s) // 2 + (round((h - s) * .08) if h > w else 0)
        im.crop(((w - s) // 2, top, (w - s) // 2 + s, top + s)).resize((480, 480), Image.LANCZOS).save(path, 'WEBP', quality=72, method=6)
        return path
    except Exception as e:
        print('fail', u, e, file=sys.stderr); return None
os.makedirs('out/img', exist_ok=True)
for key in ['atomic', 'cirque', 'holotaco', 'ilnp']:  # maniology, mooncat: manicat.py, mooncat.py pick their photos
    raw = json.load(open(f'raw/{key}.json'))
    by = {(p.get('handle') or p.get('slug')): p for p in raw}
    seen = collections.Counter(b for p in raw for b in {base(u) for u in pics(key, p)})
    f = f'out/catalog/{key}.json'; d = json.load(open(f)); jobs = []; plan = {}
    for it in d['items']:
        if it.get('s') or not it.get('img'): continue
        p = by.get(it.get('u'))
        if not p: continue  # no longer listed: keep the photos it already has
        if 'x' in it and all(os.path.exists('out/' + q) for q in it['x']): continue  # done on an earlier run
        it.pop('x', None)
        used = {base(it.get('src') or ''), base(it.get('bsrc') or '')}
        got = []
        for u in pics(key, p):
            b = base(u)
            if b in used or seen[b] > 2: continue
            used.add(b); got.append(u)
            if len(got) >= MAX: break
        if not got: continue
        h = hashlib.sha1(it['id'].encode()).hexdigest()[:7]
        plan[it['id']] = [f'out/img/c-{key[:2]}{h}-x{i+1}.webp' for i in range(len(got))]
        jobs += list(zip(got, plan[it['id']]))
    with ThreadPoolExecutor(16) as ex: ok = set(filter(None, ex.map(job, jobs)))
    n = 0
    for it in d['items']:
        if it['id'] not in plan: continue
        xs = [q[4:] for q in plan[it['id']] if q in ok]
        if xs: it['x'] = xs; n += 1
    json.dump(d, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(key, n, 'shades with extras,', len(ok), 'photos')
