import hashlib
"""Download catalog photos, make square 320px webps in out/img/, and record img + colour in the catalogs."""
import json, os, io, re, sys, urllib.request, colorsys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from sq import padsq

os.makedirs('out/img', exist_ok=True)


def fetch(u):
    if 'cdn.shopify.com' in u:
        u += ('&' if '?' in u else '?') + 'width=560'
    r = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 Polishelf-catalog'})
    return urllib.request.urlopen(r, timeout=60).read()


def colour(im):
    N = 64
    s = im.resize((N, N)).load()
    corners = [s[1, 1], s[N - 2, 1], s[1, N - 2], s[N - 2, N - 2]]
    bg = [sum(c[i] for c in corners) / 4 for i in range(3)]
    bins = {}
    for j in range(int(N * .3), int(N * .95)):
        for i in range(int(N * .2), int(N * .8)):
            r, g, b = s[i, j]
            if ((r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2) ** .5 < 40:
                continue
            h, l, sa = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            w = .3 + sa * (1 - abs(2 * l - 1))
            k = (r >> 5, g >> 5, b >> 5)
            B = bins.setdefault(k, [0, 0, 0, 0])
            B[0] += w; B[1] += r * w; B[2] += g * w; B[3] += b * w
    if not bins:
        return None
    n, r, g, b = max(bins.values(), key=lambda B: B[0])
    return '#%02x%02x%02x' % (round(r / n), round(g / n), round(b / n))


def job(args):
    key, it = args
    name = 'c-' + key[:2] + hashlib.sha1(it['id'].encode()).hexdigest()[:7]
    path = f'out/img/{name}.webp'
    try:
        if not os.path.exists(path):
            im = Image.open(io.BytesIO(fetch(it['src']))).convert('RGB')
            # keep the whole photo: pad it to a square instead of cutting the cap or base off
            im = padsq(im).resize((320, 320), Image.LANCZOS)
            im.save(path, 'WEBP', quality=78, method=6)
        else:
            im = Image.open(path).convert('RGB')
        return it['id'], f'img/{name}.webp', colour(im)
    except Exception as e:
        print('fail', key, it['id'], e, file=sys.stderr)
        return it['id'], None, None


def main():
    for f in sorted(x for x in os.listdir("out/catalog") if x != "index.json"):
        key = f[:-5]
        cat = json.load(open(f'out/catalog/{f}'))
        todo = [(key, it) for it in cat['items'] if not it.get('img') and it.get('src')]
        with ThreadPoolExecutor(12) as ex:
            res = {i: (p, c) for i, p, c in ex.map(job, todo)}
        for it in cat['items']:
            if it['id'] in res and res[it['id']][0]:
                it['img'], it['c'] = res[it['id']]
        json.dump(cat, open(f'out/catalog/{f}', 'w'), ensure_ascii=False, separators=(',', ':'))
        print(key, len(todo), 'new photos', sum(1 for v in res.values() if v[0]))


if __name__ == '__main__':
    main()
