"""Catalog files for the GitHub phone app: photos as plain files under catalog/img/ (fetched one at a time)."""
import json, os, shutil, sys
SITE = sys.argv[1] if len(sys.argv) > 1 else '/home/user/gp/site'
os.makedirs(f'{SITE}/catalog/img', exist_ok=True)
for f in sorted(os.listdir('out/catalog')):
    d = json.load(open(f'out/catalog/{f}'))
    if f == 'index.json':
        json.dump(d, open(f'{SITE}/catalog/{f}', 'w'), separators=(',', ':')); continue
    n = 0
    for it in d['items']:
        for k in ('src', 'bsrc', 'hsrc', 'wsrc', 'lsrc', 'dsrc', 'nsrc1', 'nsrc2', 'u'): it.pop(k, None)
        def put(q):
            global n
            dst = f'{SITE}/catalog/img/' + os.path.basename(q)
            if not os.path.exists(dst): shutil.copyfile('out/' + q, dst); n += 1
            return 'catalog/img/' + os.path.basename(q)
        for k in ('img', 'img2'):
            if it.get(k) and os.path.exists('out/' + it[k]): it[k] = put(it[k])
            else: it.pop(k, None)
        xs = [put(q) for q in it.pop('x', None) or [] if os.path.exists('out/' + q)]
        if xs: it['x'] = xs
        ht = {t: put(q) for t, q in (it.pop('ht', None) or {}).items() if os.path.exists('out/' + q)}
        if ht: it['ht'] = ht
    json.dump(d, open(f'{SITE}/catalog/{f}', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f, 'copied', n)
