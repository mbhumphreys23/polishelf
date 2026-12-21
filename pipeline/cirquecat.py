"""Cirque Colors: the bottle shot stays the main photo (imgs.py). The second photo (img2) and up to two more (x)
are photos of the polish painted on nails, picked by eye from the shop page (Matt asked, Dec 21 2026): no faces,
no group or bottle-only shots, no color charts, and no shots of the shade layered over a different polish when a
plain one exists. Picks (image file names, in order) live in state/cirque-picks.json. Shades without picks
keep what extras.py chose. Run after ilnpcat.py, before addurl.py."""
import json,os,io,urllib.request,concurrent.futures as cf
from PIL import Image
from sq import padsq
REPO=os.environ.get('REPO') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PK=json.load(open(os.path.join(REPO,'pipeline/state/cirque-picks.json')))
raw={(p.get('handle') or p.get('slug')):p for p in json.load(open('raw/cirque.json'))}
fn=lambda u:u.split('?')[0].rsplit('/',1)[-1]
def get(u,path,size):
  r=urllib.request.urlopen(urllib.request.Request(u.split('?')[0]+'?width=900',headers={'User-Agent':'Mozilla/5.0 Polishelf-catalog'}),timeout=60).read()
  im=Image.open(io.BytesIO(r)).convert('RGB')
  padsq(im).resize((size,size),Image.LANCZOS).save(path,'WEBP',quality=80,method=6)
def put(it,key,u,path,size):
  """download u to out/path unless it is already there from the same source"""
  if it.get(key)!=u or not os.path.exists('out/'+path):get(u,'out/'+path,size);it[key]=u
cat=json.load(open('out/catalog/cirque.json'))
def job(it):
  if it.get('s') or not it.get('img'):return
  pk=PK.get(it.get('u'));p=raw.get(it.get('u'))
  if not pk or not p or not p.get('images'):return
  by={fn(i['src']):i['src'] for i in p['images']};us=[by[f] for f in pk['nails'] if f in by]
  if not us:return
  base=it['img'][:-5]
  put(it,'hsrc',us[0],base+'-h.webp',480);it['img2']=base+'-h.webp'
  xs=[]
  for k,u in enumerate(us[1:3],1):put(it,f'nsrc{k}',u,f'{base}-n{k}.webp',480);xs.append(f'{base}-n{k}.webp')
  for k in range(len(xs)+1,3):it.pop(f'nsrc{k}',None)
  it['x']=xs
with cf.ThreadPoolExecutor(12) as ex:
  for f in [ex.submit(job,it) for it in cat['items']]:
    try:f.result()
    except Exception as e:print('err',e)
json.dump(cat,open('out/catalog/cirque.json','w'),ensure_ascii=False,separators=(',',':'))
print('cirque:',sum(1 for i in cat['items'] if i.get('img2')),'nail photos,',sum(len(i.get('x') or []) for i in cat['items']),'more')
