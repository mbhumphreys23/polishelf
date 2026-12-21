"""Cracked Polish: the bottle shot is the main photo; img2 and up to two more (x) show the polish painted on nails
(Matt's rules: every shade on nails, no faces, photos never cropped). Picks made by eye live in
state/cracked-picks.json ({handle: {bottle, nails: [file names], c}}). They skip toes, mixed-shade manicures, nail
art, collages and loose swatches. `fm` and `f` in a pick set color families and finishes the shop page doesn't give. A shade without a pick, such as a new release, uses the shop's first photo (always
the bottle on new releases) and the next three. The color is read from the bottle, unless the pick has one (`c`).
Run after cirquecat.py, before addurl.py. REPO env var = repo root."""
import colorsys, concurrent.futures as cf, io, json, os, urllib.request
from PIL import Image
from sq import padsq

REPO = os.environ.get('REPO') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PF = os.path.join(REPO, 'pipeline/state/cracked-picks.json')
PK = json.load(open(PF)) if os.path.exists(PF) else {}
fn = lambda u: u.split('?')[0].rsplit('/', 1)[-1]


def load(u):
    r = urllib.request.Request(u.split('?')[0] + '?width=900', headers={'User-Agent': 'Mozilla/5.0 Polishelf-catalog'})
    for left in (2, 1, 0):  # a dropped download gets two more tries
        try:
            data = urllib.request.urlopen(r, timeout=60).read()
            break
        except Exception:
            if not left:
                raise
    im = Image.open(io.BytesIO(data)).convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return bg.convert('RGB')


def put(it, key, u, path, size):
    """download u to out/path unless it is already there from the same source"""
    if it.get(key) == u and os.path.exists('out/' + path):
        return None
    im = load(u)
    padsq(im).resize((size, size), Image.LANCZOS).save('out/' + path, 'WEBP', quality=80, method=6)
    it[key] = u
    return im


def bottle_color(im):
    """The polish through the glass, left and right of center, without the black lettering and the glare."""
    w, h = im.size
    if not 1.4 < h / w < 1.6:  # not the brand's own bottle shot
        return None
    px = list(im.crop((int(w * .34), int(h * .60), int(w * .64), int(h * .78))).resize((60, 54)).getdata())
    px.sort(key=sum)
    px = px[int(len(px) * .55):int(len(px) * .92)]
    return '#%02x%02x%02x' % tuple(round(sum(p[i] for p in px) / len(px)) for i in range(3))


def job(it, raw):
    p = raw.get(it.get('u'))
    if it.get('s') or not it.get('img') or not p or not p['images']:
        return
    pk = PK.get(it['u'], {})
    by = {fn(i['src']): i['src'] for i in p['images']}
    us = [i['src'] for i in p['images']]
    main = by.get(pk.get('bottle')) or us[0]
    nails = [by[f] for f in pk.get('nails', []) if f in by] if pk else []
    if not nails and 'nails' not in pk:
        nails = [u for u in us[1:4] if u != main]
    base = it['img'][:-5]
    im = put(it, 'bsrc', main, base + '.webp', 320)
    if im:
        it['c'] = bottle_color(im) or it.get('c')
    if pk.get('c'):
        it['c'] = pk['c']
    for k in ('fm', 'f'):
        if pk.get(k):
            it[k] = pk[k]
    paths = []
    for k, u in enumerate(nails[:3]):
        path = base + ('-h.webp' if k == 0 else f'-n{k}.webp')
        put(it, 'hsrc' if k == 0 else f'nsrc{k}', u, path, 480)
        paths.append(path)
    if paths:
        it['img2'] = paths[0]
    else:
        it.pop('img2', None)
        it.pop('hsrc', None)
    it['x'] = paths[1:]
    for k in range(max(1, len(paths)), 3):
        it.pop(f'nsrc{k}', None)


if __name__ == '__main__':
    raw = {p['handle']: p for p in json.load(open('raw/cracked.json'))}
    cat = json.load(open('out/catalog/cracked.json'))
    with cf.ThreadPoolExecutor(12) as ex:
        for f in [ex.submit(job, it, raw) for it in cat['items']]:
            try:
                f.result()
            except Exception as e:
                print('err', e)
    json.dump(cat, open('out/catalog/cracked.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('cracked:', sum(1 for i in cat['items'] if i.get('img2')), 'nail photos,', sum(len(i.get('x') or []) for i in cat['items']), 'more')
