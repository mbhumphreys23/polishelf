"""Cracked Polish keeps a shade's description, colors, finishes and collection on its product page only, not in
products.json. This reads the page of every polish not seen before and remembers the facts in
state/cracked-pages.json ({handle: {d: text, c: [colors], f: [finishes], co: collection}}), so a nightly run opens
only the new pages. Run after fetch.py, before build.py. REPO env var = repo root."""
import concurrent.futures as cf, html, json, os, re, time, urllib.request
REPO = os.environ.get('REPO') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATE = os.path.join(REPO, 'pipeline/state/cracked-pages.json')
SEP = '\x1f'


def lines(h):
    h = re.sub(r'<(script|style|svg)\b.*?</\1>', ' ', h, flags=re.S)
    h = re.sub(r'</?(?:b|i|em|strong|a|span|u)\b[^>]*>', '', h)  # inline tags don't end a line
    return [x for x in (re.sub(r'\s+', ' ', html.unescape(s)).strip() for s in re.sub(r'<[^>]+>', SEP, h).split(SEP)) if x]


def read(page):
    main = re.search(r'<main.*?</main>', page, re.S)
    ls = lines(main.group(0) if main else page)
    start = next((i for i, x in enumerate(ls) if x.startswith('Add to wishlist')), None)
    end = next((i for i, x in enumerate(ls) if x == 'View full details'), None)
    if start is None or end is None or end < start:
        return None
    ls = ls[start + 1:end]
    cut = lambda k: next((i for i, x in enumerate(ls) if re.fullmatch(k + r'\s*:?', x, re.I)), None)
    marks = {k: cut(rx) for k, rx in (('c', 'Colors?'), ('f', 'Finish(?:es)?'), ('i', 'Ingredients'), ('s', 'Size'))}
    stops = sorted([i for i in marks.values() if i is not None] + [len(ls)])
    part = lambda k: [] if marks[k] is None else ls[marks[k] + 1:next(s for s in stops if s > marks[k])]
    co = re.search(r'product-primary-collection__title">(.*?)</h2>', page, re.S)
    return dict(d=' '.join(ls[:stops[0]])[:1500], c=part('c'), f=part('f'),
                co=re.sub(r'\s+', ' ', html.unescape(co.group(1))).strip() if co else '')


def job(h):
    for wait in (0, 3, 10):
        time.sleep(wait)
        try:
            r = urllib.request.Request(f'https://crackedpolish.com/products/{h}', headers={'User-Agent': 'Mozilla/5.0 Polishelf-catalog'})
            return h, read(urllib.request.urlopen(r, timeout=60).read().decode('utf-8', 'replace'))
        except Exception as e:
            err = e
    print('page failed', h, err)
    return h, None


if __name__ == '__main__':
    seen = json.load(open(STATE)) if os.path.exists(STATE) else {}
    todo = [p['handle'] for p in json.load(open('raw/cracked.json')) if p['product_type'] in ('Nail Polish', '') and p['handle'] not in seen]
    with cf.ThreadPoolExecutor(8) as ex:
        for h, r in ex.map(job, todo):
            if r:
                seen[h] = r
    json.dump(seen, open(STATE, 'w'), ensure_ascii=False, indent=0, sort_keys=True)
    print('cracked pages:', len(todo), 'opened,', len(seen), 'known')
