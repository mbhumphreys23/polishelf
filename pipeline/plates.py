"""Maniology's stamping plates: catalog/plates.json and plates/<number>.webp, with small copies in plates/t/.
Usage: plates.py <repo> <Maniology's products.json, all pages in one list>. Run by refresh.sh after fetch.py.
A plate the shop stops listing stays in the file (a: 0), with its photo, so plates you own never lose theirs."""
import datetime, io, json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

REPO, RAW = sys.argv[1], sys.argv[2]
FILE = f'{REPO}/catalog/plates.json'
BIG, SMALL = 1000, 400  # the shop's first photo has five sample nails above the plate; every design is readable at 1000
TODAY = datetime.date.today().isoformat()
# the shop's theme tags, with its typos and near doubles put together
THEMES = {'bows and ribbo': 'bows and ribbons', 'bota': 'botanical', 'botanicals': 'botanical', 'flower': 'flowers', 'celestial': 'cosmic', 'other': '', 'others': ''}
UA = {'User-Agent': 'Mozilla/5.0 Polishelf-catalog'}
os.makedirs(f'{REPO}/plates/t', exist_ok=True)


def name(t):
    t = re.sub(r'[\ufeff\u200b]', '', t)
    t = re.sub(r'\s*-?\s*(French Tip Manicure )?Nail (Stamping )?Plate\s*$', '', t, flags=re.I)
    t = re.sub(r'\s*\([A-Za-z]+[- ]?[A-Za-z]*\d+\w*\)', '', t)
    return re.sub(r'\s+', ' ', t).strip(' -')


def photo(x, src):
    big, small = f"{REPO}/plates/{x['id']}.webp", f"{REPO}/plates/t/{x['id']}.webp"
    if os.path.exists(big) and os.path.exists(small) and x.get('src') == src:
        return
    u = src + ('&' if '?' in src else '?') + f'width={BIG}'
    for turn in range(3):
        try:
            im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()))
            break
        except Exception as e:
            if turn == 2:
                return print('no photo', x['no'], e)
            time.sleep(2)
    im = im.convert('RGBA')
    flat = Image.new('RGB', im.size, 'white')
    flat.paste(im, mask=im.getchannel('A'))
    for size, q, to in ((BIG, 62, big), (SMALL, 70, small)):
        c = flat.copy()
        c.thumbnail((size, size), Image.LANCZOS)
        c.save(to, 'WEBP', quality=q, method=6)
    x['src'] = src


old = {x['id']: x for x in json.load(open(FILE))['items']} if os.path.exists(FILE) else {}
now, jobs = {}, []
for p in json.load(open(RAW)):
    v = p['variants'][0]
    m = re.fullmatch(r'np-((?:m|mxm|xl|bm-?(?:xl)?)\d+[a-z]*)', (v.get('sku') or '').strip().lower())
    if not m or not p['images'] or m[1] in now:
        continue
    num = re.search(r'\((\w+[- ]?\w*\d+\w*)\)', p['title'])
    x = {**old.get(m[1], {}), 'id': m[1], 'no': (num[1] if num else m[1]).upper(), 'n': name(p['title']),
         'th': sorted({THEMES.get(g, g) for g in (t[6:].strip().lower() for t in p['tags'] if t.startswith('theme:'))} - {''}),
         'pr': float(v['price']), 'a': int(any(w['available'] for w in p['variants'])),
         'url': 'https://maniology.com/products/' + p['handle'], 'rel': (p.get('published_at') or '')[:10], 'last': TODAY}
    now[m[1]] = x
    jobs.append((x, p['images'][0]['src']))
if len(now) < 0.7 * sum(x['a'] for x in old.values()):
    sys.exit(f'only {len(now)} plates in the shop list, keeping the old file')
with ThreadPoolExecutor(8) as T:
    list(T.map(lambda j: photo(*j), jobs))
items = [x for x in {**{k: {**x, 'a': 0} for k, x in old.items()}, **now}.values() if x.get('src')]
items.sort(key=lambda x: x['id'])
json.dump({'updated': TODAY, 'brand': 'Maniology', 'items': items}, open(FILE, 'w'), ensure_ascii=False, separators=(',', ':'))
print('plates:', len(items), 'in all,', len(set(now) - set(old)), 'new')
