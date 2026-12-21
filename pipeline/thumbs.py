"""Small copies of the collection's own photos, for lists and tiles. Usage: thumbs.py <repo>
img/<name>.webp -> img/t/<name>.webp, img/u/<name>.webp -> img/t/u-<name>.webp (see thumbOf in js/core.js).
Only makes what is missing or whose photo changed (state/thumbs.json), and drops copies whose photo is gone."""
import hashlib, json, os, sys
from PIL import Image
repo = sys.argv[1]; src = os.path.join(repo, 'img'); out = os.path.join(src, 't'); SIZE = 360
os.makedirs(out, exist_ok=True)
state = os.path.join(repo, 'pipeline', 'state', 'thumbs.json')
seen = json.load(open(state)) if os.path.exists(state) else {}; now = {}
want = {f: os.path.join(src, f) for f in os.listdir(src) if f.endswith('.webp')}
own = os.path.join(src, 'u')
if os.path.isdir(own):
    want.update({'u-' + f: os.path.join(own, f) for f in os.listdir(own) if f.endswith('.webp')})
made = 0
for name, path in want.items():
    to = os.path.join(out, name)
    now[name] = hashlib.md5(open(path, 'rb').read()).hexdigest()[:12]
    if os.path.exists(to) and seen.get(name) == now[name]: continue
    im = Image.open(path); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
    im.thumbnail((SIZE, SIZE), Image.LANCZOS); im.save(to, 'WEBP', quality=80, method=6); made += 1
gone = [f for f in os.listdir(out) if f not in want]
for f in gone: os.remove(os.path.join(out, f))
json.dump(now, open(state, 'w'), indent=0, sort_keys=True)
print('thumbs:', made, 'made,', len(gone), 'removed')
