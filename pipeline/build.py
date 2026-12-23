"""Build Polishelf brand catalogs from raw/*.json.
Merges with out/catalog/<key>.json from the last run so nothing ever drops off:
items no longer listed are kept and marked a=0 (no longer sold).
Run fetch.py first, then this, then imgs.py."""
import json, re, html, os, datetime, unicodedata
from specs import FINW as SPECFIN, NOISE, TAGCOL, base_phrase, colors, sentences, spec

TODAY = datetime.date.today().isoformat()
OUT = 'out/catalog'
os.makedirs(OUT, exist_ok=True)
BRANDS = {'ilnp': 'ILNP', 'cirque': 'Cirque Colors', 'holotaco': 'Holo Taco',
          'mooncat': 'Mooncat', 'maniology': 'Maniology', 'atomic': 'Atomic Polish', 'cracked': 'Cracked Polish'}
SETWORD = re.compile(r"\b(sets?|bundle|collection|duo|trio|kit|pack|\d+-piece|vol\.? ?\d)\b", re.I)
FINW = [('holo', r'holo'), ('magnetic', r'magnet|cat ?eye'), ('matte', r'\bmatte'), ('topper', r'topper'),
        ('jelly', r'jell'), ('crelly', r'crelly'), ('creme', r'cr[eè]me|cream\b'), ('shimmer', r'shimmer'),
        ('glitter', r'glitter'), ('flake', r'flak'), ('multichrome', r'multichrome|duochrome|chrome shift'),
        ('metallic', r'metallic|foil'), ('reflective', r'reflective'), ('thermal', r'thermal|color.chang'),
        ('glow', r'glow.in.the.dark')]


# Cracked Polish: old group sets that lack its Collection tag, and care items that aren't polish
CRACKED_SETS = {'rainbow-pride-bundle', 'something-to-ponder', 'tangled-in-pink-duo', 'watermelon-halves', 'cheers-to-cozy-season',
                'gore-and-more-duo', 'euphoric', 'the-hoard', 'the-coven-bundle', 'mix-it-monday', 'euphoric-refresh', 'beauteafully-polished-box', 'walk-that-walk'}
CRACKED_SKIP = re.compile(r'refill|cuticle oil|kindness with', re.I)
CRACKED_FIN = {'Holographic': 'holo', 'Holo Shimmer': 'holo', 'Magnetic': 'magnetic', 'Matte': 'matte', 'Topper': 'topper', 'Jelly': 'jelly',
               'Crelly': 'crelly', 'Cream': 'creme', 'Shimmer': 'shimmer', 'Pearl': 'shimmer', 'Glitter': 'glitter', 'Micro-glitter': 'glitter',
               'Flake': 'flake', 'Multichrome': 'multichrome', 'Iridescent': 'multichrome', 'Metallic': 'metallic'}
CRACKED_COL = {'berry': 'pink', 'peach': 'orange', 'copper': 'orange', 'rose': 'pink', 'mauve': 'purple', 'plum': 'purple', 'neutral': 'neutral', 'taupe': 'neutral'}
CPAGES = os.path.join(os.environ.get('REPO') or '..', 'pipeline/state/cracked-pages.json')


def cracked_specs(name, page):
    """Description, finishes, color families and coverage from the product page (see crackedpages.py)."""
    name = re.sub(r'\s+(?:PPU|HHC|LBOH|BCA Box)$', '', name)  # sold through a box or group: the text uses the plain name
    d = re.sub(r'^This product has been discontinued\..*?no longer be available\.', '', re.sub(r'(?:on |from )?https?://\S+', '.', page['d']))
    d = re.sub(r'(?:Please note )?(?:this|these) (?:shades?|limited edition)\b[^.!]*?(?:limited edition|pre-order|purchase)[^.!]*?(?:[.!]|$|(?=' + re.escape(name) + r' is ))', ' ', d, flags=re.I)
    d = re.sub(r'(?:Fun Fact|Pro Tip|(?:^|(?<=\s))\*(?=\S)).*?(?=' + re.escape(name) + r' (?:is|are) |Fun Fact|Pro Tip|$)', ' ', d)
    d = re.sub(r'Texture Notice:.*?top coat\.|This polish is magnetic\. Use .*?effect\.|Apply a base layer of .*?nail line\.', ' ', d)
    sf, fm, cv = spec(name, d)
    fin = {CRACKED_FIN[x] for x in page['f'] if x in CRACKED_FIN}
    fin = [k for k, _ in FINW if k in fin][:4]
    shop = []
    for c in page['c']:
        f = CRACKED_COL.get(c.lower()) or TAGCOL.get(c.lower())
        if f and f not in shop:
            shop.append(f)
    if shop:  # the shop's color list, with the colors its sentence names first
        fm = ([f for f in fm if f in shop] or [f for f in fm[:1]]) + [f for f in shop if f not in fm]
    # box and group exclusives tell a story: when the key sentence names no finish or color, use the sentence that does
    story = [x for x in sentences(d) if not NOISE.search(x)]
    fin = fin or sf or next((f for f in ([k for k, rx in SPECFIN if re.search(rx, x, re.I)] for x in story) if f), [])[:4]
    fm = fm or next((f for f in (colors(base_phrase(x)) or colors(x) for x in story) if f), [])
    m = re.search(re.escape(name) + r'\s+(?:is|are)\s+(?:a|an|the|one)?\b.*?[.!]', d, re.I)
    line = m.group(0) if m and colors(m.group(0)) else next((x for x in story if colors(x)), m.group(0) if m else d)
    return re.sub(r'\s+', ' ', line).strip()[:160], fin, fm[:3], cv


def txt(h):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', h or ''))).strip()


def norm(s):
    s = unicodedata.normalize('NFKD', html.unescape(s)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '', s.replace('&', 'and'))


def slug(s):
    s = unicodedata.normalize('NFKD', html.unescape(s)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:60].strip('-')


def finishes(*parts):
    t = ' '.join(parts).lower()
    return [k for k, rx in FINW if re.search(rx, t)][:4]


RETIRE = re.compile(r'last.chance|chopping.?block|retir|discontinu|final.sale|farewell', re.I)
# Cirque Colors leaves its "Retired Colors" tag on shades it brings back or keeps selling, so there the tag
# isn't a last chance to buy: it sets rc (retired color) instead of rt (retiring)
RETIRED_TAG = {'cirque': 'retired colors'}
# re-releases marked by hand (catalog ids), for shops that say so only on the photo
RERELEASE = {'cirque': {'witching-hour'}}


def shop_price(vs):
    """Lowest price among a Shopify product's variants, and its compare-at price when it is on sale."""
    best = None
    for v in vs:
        try:
            p = float(v.get('price') or 0)
        except ValueError:
            continue
        if p <= 0:
            continue
        try:
            c = float(v.get('compare_at_price') or 0)
        except ValueError:
            c = 0
        if best is None or p < best[0]:
            best = (p, c if c > p else None)
    return best or (None, None)


def shop_items(key):
    out = []
    cpages = json.load(open(CPAGES)) if key == 'cracked' and os.path.exists(CPAGES) else {}
    for p in json.load(open(f'raw/{key}.json')):
        t, ty, tags = html.unescape(p['title']).strip(), p['product_type'], [x.lower() for x in p['tags']]
        if '🎁' in t or 'clone' in p['handle'] or not p['images'] or re.search(r'mystery|random|gift card', t, re.I):
            continue
        body = p.get('body_html') or ''
        avail = any(v.get('available') for v in p['variants'])
        is_set = False
        if key == 'cirque':
            if ty in ('Sets', 'Duo', 'Nail Art Sets') or (ty == '' and SETWORD.search(t)):
                is_set = True
            elif ty in ('', 'Nail Care', 'Nail Art', 'Base Coat') or 'top coat' in t.lower() or 'gift card' in t.lower():
                continue
        elif key == 'holotaco':
            # toppers (Unicorn Skin, Flakie/Scattered/Linear Holo Taco) are typed Top Coat; base coats are kept too
            if ty not in ('Nail Polish', 'Top Coat', 'Base Coat'):
                continue
            is_set = 'bundle:product' in tags or 'product-bundle' in tags or 'bundles-sets' in tags or bool(SETWORD.search(t))
        elif key == 'mooncat':
            if ty.lower() not in ('nail polishes', 'nail polish'):
                continue
            is_set = 'collection-set' in tags or bool(SETWORD.search(t))
        elif key == 'maniology':
            if ty not in ('Stamping polish', 'Nail polish'):
                continue
            is_set = bool(re.search(r'\d-piece|\bset\b|\bduo\b|\btrio\b', t, re.I))
        elif key == 'atomic':
            if ty != 'Nail Polish':
                continue
            is_set = bool(SETWORD.search(t))
        elif key == 'cracked':
            if ty not in ('Nail Polish', '') or CRACKED_SKIP.search(t):
                continue
            is_set = 'collection' in tags or p['handle'] in CRACKED_SETS
            page = cpages.get(p['handle'])
        name, desc, coll = t, txt(body)[:160], []
        if key == 'mooncat' and is_set and re.match(r"^(lacquer set|collector'?s boxed set)$", name, re.I):
            # collab sets are titled just "Lacquer Set"; the collab name is in the handle (death-note-lacquer-set)
            m = re.match(r'^(.+?)-(lacquer-set|collectors-boxed-set)$', p['handle'])
            if m:
                name = m.group(1).replace('-', ' ').title() + ' ' + name
        if key == 'maniology':
            m = re.match(r'^([^:]{3,40}):\s*(.+)$', name)
            if m:
                coll.append(m.group(1).strip())
                name = m.group(2)
            if not is_set:
                m = re.match(r'^(.+?)\s*\(([A-Za-z]\d+)\)\s*-?\s*(.*)$', name)
                if m:
                    name, desc = m.group(1), m.group(3) or desc
        if key == 'cirque':
            m = re.search(r'full\s*<a[^>]*>([^<]+?)</a>', body, re.I)
            if m:
                coll.append(txt(m.group(1)))
        if key == 'atomic':
            m = re.search(r'part of (?:the|our) ([A-Z][\w\' ]+? Collection)', txt(body))
            if m:
                coll.append(m.group(1))
        fin = finishes(name, ty, ' '.join(x for x in tags if x.startswith(('finish:', 'type:')) or x in ('creme', 'shimmer', 'holographic', 'glitter', 'jelly', 'matte', 'neon')), desc if key != 'holotaco' else '')
        # specs read from the full description (finish, color families, coverage); the old guess is the fallback
        sf, fm, cv = spec(name, txt(body), tags + (['finish:' + ty.lower()] if key == 'cirque' else []), title_spec=desc if key == 'maniology' else '')
        fin = sf or fin
        tg = [x for x in tags if x.startswith('collection:')]
        if key == 'cracked' and page:
            desc, fin, fm, cv = cracked_specs(name, page)
            co = re.sub(r'\s+Duo$', '', page['co'])
            if co and co != 'Treatments':
                tg = ['collection:' + co]
                coll.append(co)
        pr, cp = shop_price(p['variants'])
        rc = RETIRED_TAG.get(key) in tags
        out.append(dict(n=name.strip(), d=desc, s=is_set, a=avail, u=p['handle'], co=coll, f=fin,
                        src=p['images'][0]['src'], body=body, pr=pr, cp=cp,
                        rt=bool(RETIRE.search(' '.join(x for x in tags if x != RETIRED_TAG.get(key)) + ' ' + t)), rc=rc,
                        tg=tg,
                        rel=(p.get('published_at') or p.get('created_at') or '')[:10],
                        cr=(p.get('created_at') or '')[:10],
                        cl=key == 'holotaco' and (ty == 'Base Coat' or p['handle'] == 'glossy-taco') or key == 'cracked' and 'treatment' in tags, fm=fm, cv=cv,
                        page=(cpages.get(p['handle']) or {}).get('d', '')))
    return out


def ilnp_items():
    out = []
    for p in json.load(open('raw/ilnp.json')):
        cats = [c['name'] for c in p['categories']]
        if any(c in cats for c in ('Boutique Effect Nail Polish', 'Studio Color Nail Polish')):
            is_set = False
        elif any(c in cats for c in ('Nail Polish Collections', 'Nail Polish Bundles')):
            is_set = True
        else:
            continue
        if not p['images']:
            continue
        attrs = {a['name']: [t['name'] for t in a['terms']] for a in p.get('attributes', [])}
        desc = txt(p.get('short_description'))
        fin = finishes(p['name'], desc, ' '.join(attrs.get('Primary Effect', [])), ' '.join(attrs.get('Opacity', [])))
        sf, fm, cv = spec(html.unescape(p['name']), txt(p.get('description')), extra=desc, attrs=attrs)
        fin = sf or fin
        pz = p.get('prices') or {}
        mu = 10 ** int(pz.get('currency_minor_unit', 2) or 2)
        try:
            pr = int(pz.get('price') or 0) / mu or None
            rg = int(pz.get('regular_price') or 0) / mu
        except ValueError:
            pr, rg = None, 0
        tagtxt = ' '.join(c for c in cats) + ' ' + ' '.join(t_['name'] for t_ in p.get('tags', []))
        out.append(dict(n=html.unescape(p['name']).strip(), d=desc, s=is_set, a=bool(p.get('is_in_stock')),
                        u=p['slug'], co=[], f=fin, src=p['images'][0]['src'], body=p.get('description') or '',
                        pr=pr, cp=rg if pr and rg > pr else None, rt=bool(RETIRE.search(tagtxt)), fm=fm, cv=cv))
    return out


def members(it, singles):
    """Names of single polishes listed in a set's description (list items, links, bold), in order."""
    body = it['body']
    cand = re.findall(r'<(?:li|a|strong|b)[^>]*>(.*?)</(?:li|a|strong|b)>', body, re.S | re.I)
    seen, ids = set(), []
    for c in cand:
        k = norm(txt(c))
        if k in singles and k not in seen:
            seen.add(k)
            ids.append(singles[k])
    if len(ids) < 2:  # fall back to any name mentioned in plain text, longest names first
        t = ' ' + norm(txt(body)) + ' '
        for k in sorted(singles, key=len, reverse=True):
            if len(k) > 3 and k in t and k not in seen:
                seen.add(k)
                ids.append(singles[k])
                t = t.replace(k, ' ')
    return ids


def cracked_members(it, items):
    """The set's collection, else the shades its page names (whole names, as written)."""
    care = re.search(r'necessities|prime shine', it['n'], re.I)
    pool = [x for x in items if not x['s'] and bool(care) == bool(x['cl'])]
    tg = it['tg'][:1] or ['collection:' + it['n']]
    ms = [x['id'] for x in pool if tg[0] in x['tg']]
    if len(ms) >= 2:
        return ms
    t, hit = it['page'], []
    for x in sorted(pool, key=lambda x: -len(x['n'])):
        m = re.search(r'(?<![\w])' + re.escape(x['n']) + r'(?![\w])', t, re.I if len(x['n']) > 9 else 0)
        if m:
            hit.append((m.start(), x['id']))
            t = t[:m.start()] + ' ' * len(m.group(0)) + t[m.end():]
    return [i for _, i in sorted(hit)]


def build(key):
    items = ilnp_items() if key == 'ilnp' else shop_items(key)
    prev = {}
    if os.path.exists(f'{OUT}/{key}.json'):
        prev = {x['id']: x for x in json.load(open(f'{OUT}/{key}.json'))['items']}
    used = set()
    for it in items:
        base = slug(it['n']) or slug(it['u'])
        i = base + ('-set' if it['s'] else '')
        n = 2
        while i in used:
            i = f'{base}-{n}'
            n += 1
        used.add(i)
        it['id'] = i
    singles = {norm(x['n']): x['id'] for x in items if not x['s']}
    for x in prev.values():  # retired singles still count as set members
        if not x.get('s'):
            singles.setdefault(norm(x['n']), x['id'])
    for it in items:
        if it['s']:
            it['m'] = cracked_members(it, items) if key == 'cracked' else members(it, singles)
            if len(it['m']) < 2 and it.get('tg') and key != 'cracked':
                # set text names no shades: use the singles sharing its most specific collection tag
                sg = [x for x in items if not x['s']]
                best = None
                for tg in it['tg']:
                    ms = [x['id'] for x in sg if tg in x.get('tg', ())]
                    if 2 <= len(ms) <= 12 and (best is None or len(ms) < len(best)):
                        best = ms
                if best:
                    it['m'] = best
            m = re.search(r'\b(duo|trio)\b|(\d+)[- ]piece', it['n'], re.I)
            if m:
                cap = {'duo': 2, 'trio': 3}.get((m.group(1) or '').lower()) or int(m.group(2))
                it['m'] = it['m'][:cap]
    items = [x for x in items if not x['s'] or len(x.get('m', [])) >= 2]
    byid = {x['id']: x for x in items}
    # a polish in a "Collection"/"Set" (not bundles of mixed shades) notes that collection
    for it in items:
        if not it['s']:
            continue
        cname = re.sub(r'\s*\b(collection set|set|collection|bundle|duo|trio)\b\s*$', '', it['n'], flags=re.I).strip()
        cname = re.sub(r'^(the|\d+[- ]piece)\s+', '', cname, flags=re.I)
        cname = re.sub(r'\s+(stamping\s+)?polish(es)?$', '', cname, flags=re.I).strip() or it['n']
        cname = re.sub(r"\s+(lacquer|collector'?s boxed)$", '', cname, flags=re.I).strip() or cname
        it['cn'] = cname
        if re.search(r'collection|\bset\b', it['n'], re.I) and not re.search(r'best ?seller|mystery|essentials|starter|sampler|advent', it['n'], re.I):
            for m in it['m']:
                if m in byid and cname not in byid[m]['co']:
                    byid[m]['co'].append(cname)
    res = []
    for it in items:
        old = prev.pop(it['id'], {})
        r = dict(id=it['id'], n=it['n'], d=it['d'][:140], a=1 if it['a'] else 0, u=it['u'],
                 f=it['f'], co=it['co'], src=it['src'], first=old.get('first', TODAY), last=TODAY)
        # price (USD), sale price, retiring / retired color / re-release marks; dates a shade came back in stock or sold out
        if it.get('pr'):
            r['pr'] = round(it['pr'], 2)
        if it.get('cp'):
            r['cp'] = round(it['cp'], 2)
        if it.get('rt'):
            r['rt'] = 1
        if it.get('rc'):
            r['rc'] = 1
        if it['id'] in RERELEASE.get(key, ()):
            r['rr'] = 1
        if it.get('fm') and not it['s']:  # color families named in the description
            r['fm'] = it['fm']
        if it.get('cv') and not it['s']:  # coverage, e.g. "Opaque in 2 coats"
            r['cv'] = it['cv']
        if it.get('cl'):
            r['cl'] = 1
        if it.get('rel'):  # shop's release (published) and created dates: re-listed old shades aren't called new
            r['rel'] = it['rel']
        if it.get('cr'):
            r['cr'] = it['cr']
        if old and not old.get('a') and r['a']:
            r['back'] = TODAY
        elif old.get('back'):
            r['back'] = old['back']
        if old and old.get('a') and not r['a']:
            r['off'] = TODAY
        elif not r['a'] and old.get('off'):
            r['off'] = old['off']
        if it['s']:
            r['s'] = 1
            r['m'] = it['m']
            r['cn'] = it['cn']
        for k in ('c', 'img', 'img2', 'bsrc') + (('hsrc', 'nsrc1', 'nsrc2') if key == 'cracked' else ()):
            if old.get(k) and old.get('src') == it['src']:
                r[k] = old[k]
        res.append(r)
    for old in prev.values():  # no longer listed: keep, mark not for sale
        if old.get('a'):
            old['off'] = TODAY
        old['a'] = 0
        old.pop('cp', None)
        res.append(old)
    # not polish: tools, removers, stickers, gift boxes
    res = [x for x in res if not re.search(r'remover|gift ?(box|card)|sticker|nail file|\bbrush\b', x['n'], re.I)]
    for x in res:
        if not x.get('s') and (x.pop('cl', 0) or re.search(r'base ?coat|top ?coat|ridge fill|smoothing base', x['n'], re.I)):
            x['f'] = ['base']
    res.sort(key=lambda x: (x.get('s', 0), x['n'].lower()))
    json.dump(dict(brand=BRANDS[key], key=key, updated=TODAY, items=res),
              open(f'{OUT}/{key}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(key, 'singles', sum(1 for x in res if not x.get('s')), 'sets', sum(1 for x in res if x.get('s')),
          'not sold', sum(1 for x in res if not x['a']))


if __name__ == '__main__':
    for k in BRANDS:
        build(k)
    idx = []
    for k in BRANDS:
        d = json.load(open(f'{OUT}/{k}.json'))
        it = d['items']
        cs = [x['c'] for x in it if not x.get('s') and x.get('c') and x['a']]
        idx.append(dict(key=k, brand=d['brand'], shades=sum(1 for x in it if not x.get('s')),
                        sets=sum(1 for x in it if x.get('s')), updated=d['updated'],
                        dots=[cs[int(i * len(cs) / 5)] for i in range(5)] if len(cs) >= 5 else cs))
    json.dump(dict(updated=TODAY, brands=idx), open(f'{OUT}/index.json', 'w'), separators=(',', ':'))
