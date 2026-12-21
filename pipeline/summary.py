"""What changed in this refresh: new shades and shades that sold out. Usage: summary.py <old catalog dir> <new catalog dir>"""
import json, os, sys
o, n = sys.argv[1:3]; lines = []
for f in sorted(os.listdir(n)):
    if f == 'index.json': continue
    N = json.load(open(f'{n}/{f}')); O = json.load(open(f'{o}/{f}')) if os.path.exists(f'{o}/{f}') else {'items': []}
    old = {i['id']: i for i in O['items']}
    add = [i['n'] for i in N['items'] if i['id'] not in old]
    gone = [i['n'] for i in N['items'] if i['id'] in old and old[i['id']].get('a') and not i.get('a')]
    back = [i['n'] for i in N['items'] if i['id'] in old and not old[i['id']].get('a') and i.get('a')]
    if add or gone or back:
        lines.append(f"{N['brand']}: " + '; '.join(x for x in [f"{len(add)} new ({', '.join(add[:12])}{'…' if len(add) > 12 else ''})" if add else '',
            f"{len(gone)} sold out ({', '.join(gone[:12])}{'…' if len(gone) > 12 else ''})" if gone else '',
            f"{len(back)} back in stock" if back else ''] if x))
print('\n'.join(lines) or 'No changes in the shop lists.')
