"""Make the files the page serves: catalog/<key>.json (no img paths; each item gets p = its photo pack)
and catalog/<key>-<p>.json photo packs {id: data URI}, 80 photos a pack, in list order.
The artifact can hold only 512 files, so photos travel in packs."""
import base64, io, json, os, shutil
from PIL import Image
SRC, OUT, N = 'out/catalog', 'out/pub/catalog', 80
shutil.rmtree('out/pub', ignore_errors=True); os.makedirs(OUT)
for f in sorted(os.listdir(SRC)):
    d = json.load(open(f'{SRC}/{f}'))
    if f == 'index.json':
        json.dump(d, open(f'{OUT}/{f}', 'w'), separators=(',', ':')); continue
    key = f[:-5]; packs = []; tot = 0
    for it in d['items']:
        img = it.pop('img', None); img2 = it.pop('img2', None); it.pop('src', None); it.pop('u', None); it.pop('bsrc', None); it.pop('hsrc', None); it.pop('wsrc', None); it.pop('lsrc', None); it.pop('dsrc', None)
        if not img or not os.path.exists('out/' + img): continue
        if not packs or len(packs[-1]) >= N: packs.append({})
        im = Image.open('out/' + img).convert('RGB').resize((256, 256), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'WEBP', quality=74, method=6)
        packs[-1][it['id']] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
        it['p'] = len(packs) - 1
        if img2 and os.path.exists('out/' + img2):  # second photo (Holo Taco: in hand)
            im = Image.open('out/' + img2).convert('RGB').resize((256, 256), Image.LANCZOS)
            b = io.BytesIO(); im.save(b, 'WEBP', quality=74, method=6)
            packs[-1][it['id'] + '~h'] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
            it['h'] = 1
    xpk = []  # extra shop photos: catalog/<key>-x<n>.json, 100 a pack, ids <id>~1, <id>~2
    for it in d['items']:
        xs = [q for q in it.pop('x', None) or [] if os.path.exists('out/' + q)]
        ht = {t: q for t, q in (it.pop('ht', None) or {}).items() if os.path.exists('out/' + q)}  # other-complexion hand photos: ids <id>~l, <id>~d
        if not (xs or ht) or 'p' not in it: continue
        if not xpk or len(xpk[-1]) + len(xs) + len(ht) > 100: xpk.append({})
        for j, q in [(str(j + 1), q) for j, q in enumerate(xs)] + list(ht.items()):
            im = Image.open('out/' + q).convert('RGB').resize((360, 360), Image.LANCZOS)
            b = io.BytesIO(); im.save(b, 'WEBP', quality=70, method=6)
            xpk[-1][f"{it['id']}~{j}"] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
        it['xp'] = len(xpk) - 1; it['xn'] = len(xs)
        if ht: it['ht'] = ''.join(sorted(ht))
    for i, p in enumerate(xpk):
        s = json.dumps(p, separators=(',', ':')); tot += len(s)
        open(f'{OUT}/{key}-x{i}.json', 'w').write(s)
    for i, p in enumerate(packs):
        s = json.dumps(p, separators=(',', ':')); tot += len(s)
        open(f'{OUT}/{key}-{i}.json', 'w').write(s)
    json.dump(d, open(f'{OUT}/{f}', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(key, len(packs), 'packs', round(tot / 1e6, 1), 'MB')
