"""Mooncat: the bottle shot is the main photo. Second photo (img2) is a close-up of one painted nail, and the
third (x) is a whole hand; when a shade has no close-up, the hand photo is img2. Matt asked for this in Dec 2026;
the picks (by image file name) live in state/mooncat-picks.json (hl/hd = the whole-hand photo with light
or dark skin, when it differs from the default hand pick), with the colour `c` read from the nail
close-up (skin left out) or else the bottle, and checked by eye. Shades without picks keep what imgs.py chose.
Run after xdedupe.py, before addurl.py. REPO env var = repo root (to read the picks)."""
import json,os,io,urllib.request,concurrent.futures as cf
from PIL import Image
REPO=os.environ.get('REPO') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PK=json.load(open(os.path.join(REPO,'pipeline/state/mooncat-picks.json')))
raw={p['handle']:p for p in json.load(open('raw/mooncat.json'))}
fn=lambda u:u.split('/')[-1].split('?')[0]
def get(u,path,size):
  u=u+('&' if '?' in u else '?')+'width=640'
  r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read()
  im=Image.open(io.BytesIO(r));im.seek(0);im=im.convert('RGBA');bg=Image.new('RGBA',im.size,(255,255,255,255));bg.alpha_composite(im);im=bg.convert('RGB')
  w,h=im.size;s=min(w,h);im=im.crop(((w-s)//2,(h-s)//2,(w-s)//2+s,(h-s)//2+s)).resize((size,size),Image.LANCZOS)
  im.save(path,'WEBP',quality=80,method=6)
def put(it,key,u,path,size):
  """download u to out/path unless it is already there from the same source"""
  if it.get(key)!=u or not os.path.exists('out/'+path):get(u,'out/'+path,size);it[key]=u
cat=json.load(open('out/catalog/mooncat.json'))
def job(it):
  if it.get('s') or not it.get('img'):return
  pk=PK.get(it['id']);p=raw.get(it.get('u'))
  if not pk or not p or not p['images']:return
  by={fn(i['src']):i['src'] for i in p['images']};g=lambda k:by.get(pk.get(k)) if pk.get(k) else None
  b,n,h=g('bottle'),g('nail'),g('hand');base=it['img'][:-5]
  if b:put(it,'bsrc',b,base+'.webp',320)
  if pk.get('c'):it['c']=pk['c']
  it.pop('x',None);two=n or h;three=h if n else None
  if two:put(it,'hsrc',two,base+'-h.webp',480);it['img2']=base+'-h.webp'
  else:it.pop('img2',None);it.pop('hsrc',None)
  if three:put(it,'wsrc',three,base+'-w.webp',480);it['x']=[base+'-w.webp']
  else:it.pop('wsrc',None)
  # the whole-hand photo in the other complexions (Settings > Hand photos): ht = {'l': path, 'd': path}
  ht={}
  if h:
    for t in 'ld':
      u=g('h'+t)
      if u:put(it,t+'src',u,f'{base}-t{t}.webp',480);ht[t]=f'{base}-t{t}.webp'
      else:it.pop(t+'src',None)
  if ht:it['ht']=ht
  else:it.pop('ht',None)
with cf.ThreadPoolExecutor(12) as ex:
  for f in [ex.submit(job,it) for it in cat['items']]:
    try:f.result()
    except Exception as e:print('err',e)
json.dump(cat,open('out/catalog/mooncat.json','w'),ensure_ascii=False,separators=(',',':'))
print('mooncat:',sum(1 for i in cat['items'] if i.get('bsrc')),'bottle photos,',sum(1 for i in cat['items'] if i.get('img2')),'second,',sum(1 for i in cat['items'] if i.get('x')),'third')
