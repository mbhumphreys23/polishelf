"""Barcodes for the scanner: catalog/barcodes.json, {barcode: "<brand key>/<shade id> ..."}.
Only some shops publish real ones (Holo Taco, Mooncat, Maniology). Run after build.py, from the work folder.
A code already in the file is kept when a shop drops the product or can't be reached."""
import json, os, re, time, urllib.request

REPO = os.environ['REPO']
FILE = f'{REPO}/catalog/barcodes.json'
SHOPS = {'cirque': 'www.cirquecolors.com', 'holotaco': 'www.holotaco.com', 'mooncat': 'mooncat.com',
         'maniology': 'maniology.com', 'atomic': 'www.atomicpolish.com', 'cracked': 'crackedpolish.com'}
QUERY = ('query($c:String){products(first:250,after:$c){pageInfo{hasNextPage endCursor}'
         'nodes{handle variants(first:20){nodes{barcode}}}}}')


def gtin(s):
    """The code without leading zeros when it is a real UPC/EAN (right length and check digit), else None."""
    s = re.sub(r'\s', '', s or '')
    if not re.fullmatch(r'\d{12,14}', s):
        return None
    d = [int(x) for x in reversed(s)]
    return s.lstrip('0') if (sum(d[0::2]) + 3 * sum(d[1::2])) % 10 == 0 else None


def products(host):
    c = None
    while True:
        r = urllib.request.Request(f'https://{host}/api/2025-10/graphql.json',
                                   data=json.dumps({'query': QUERY, 'variables': {'c': c}}).encode(),
                                   headers={'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 Polishelf-catalog'})
        p = json.load(urllib.request.urlopen(r, timeout=60))['data']['products']
        yield from p['nodes']
        if not p['pageInfo']['hasNextPage']:
            return
        c = p['pageInfo']['endCursor']
        time.sleep(.5)


codes = json.load(open(FILE)) if os.path.exists(FILE) else {}
for key, host in SHOPS.items():
    ids = {x['u']: x['id'] for x in json.load(open(f'out/catalog/{key}.json'))['items'] if x.get('u')}
    now = {}
    try:
        for p in products(host):
            for v in p['variants']['nodes']:
                g = gtin(v['barcode'])
                if g and p['handle'] in ids:
                    now.setdefault(g, set()).add(f"{key}/{ids[p['handle']]}")
    except Exception as e:  # the scanner can wait a night; the shop lists can't
        print(key, 'barcodes not read:', e)
        continue
    codes.update({g: ' '.join(sorted(s)) for g, s in now.items()})
    print(key, len(now), 'barcodes')
json.dump(codes, open(FILE, 'w'), separators=(',', ':'), sort_keys=True)
