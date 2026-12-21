"""Add each shade's shop page as `url` (run after build.py, before pack.py)."""
import json,os
base={'cirque':'https://www.cirquecolors.com','holotaco':'https://holotaco.com','mooncat':'https://mooncat.com','maniology':'https://maniology.com','atomic':'https://atomicpolish.com','cracked':'https://crackedpolish.com'}
for f in os.listdir('out/catalog'):
    if f=='index.json':continue
    k=f[:-5];p='out/catalog/'+f;d=json.load(open(p));n=0
    for it in d['items']:
        u=it.get('u')
        if not u: continue
        it['url']=f'https://www.ilnp.com/{u}/' if k=='ilnp' else f'{base[k]}/products/{u}';n+=1
    json.dump(d,open(p,'w'),ensure_ascii=False);print(k,n,len(d['items']))
