"""Delete downloaded photos in catalog/img that no catalog uses and git doesn't track yet. Usage: cleanup.py <repo>"""
import json, os, subprocess, sys
repo = sys.argv[1]; used = set()
for f in os.listdir(repo + '/catalog'):
    if f.endswith('.json') and f not in ('index.json', 'barcodes.json', 'plates.json'):
        for it in json.load(open(f'{repo}/catalog/{f}'))['items']:
            for k in ('img', 'img2'):
                if it.get(k): used.add(os.path.basename(it[k]))
            used.update(os.path.basename(q) for q in it.get('x', []) + list((it.get('ht') or {}).values()))
new = subprocess.run(['git', '-C', repo, 'ls-files', '--others', '--exclude-standard', 'catalog/img'], capture_output=True, text=True).stdout.split()
n = 0
for p in new:
    if os.path.basename(p) not in used: os.remove(os.path.join(repo, p)); n += 1
print('removed', n, 'unused new photos')
