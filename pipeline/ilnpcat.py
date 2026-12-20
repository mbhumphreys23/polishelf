"""ILNP: the bottle shot stays the main photo (imgs.py). Second photo (img2) is a close-up of the painted nail
(ILNP's studio macro when there is one, else the hand holding the bottle), and the third (x) is a whole hand with
light skin; `hd` is the same hand shot with dark skin (Settings > Hand photos). Newer launches have no plain hand
shot (only ones with big text on them), so their third photo is the 4-photo swatch collage, shown whole.
Matt asked for this in Dec 2026; the picks (by image file name) live in state/ilnp-picks.json and were checked
by eye. Shades without picks keep what extras.py chose. Run after mooncat.py, before addurl.py."""
import json,os,io,re,urllib.request,concurrent.futures as cf
from PIL import Image
from sq import padsq
REPO=os.environ.get('REPO') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PK=json.load(open(os.path.join(REPO,'pipeline/state/ilnp-picks.json')))
raw={p['slug']:p for p in json.load(open('raw/ilnp.json'))}
fn=lambda u:u.split('?')[0].rsplit('/',1)[-1]
def mid(im):
  """a 768px (or 600px) copy from the srcset instead of the 2000px original"""
  for w in ('768w','1024w','600w'):
    m=re.search(r'(\S+) '+w,im.get('srcset') or '')
    if m:return m.group(1)
  return im['src']
def get(u,path,size):
  r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 Polishelf-catalog'}),timeout=60).read()
  im=Image.open(io.BytesIO(r)).convert('RGB')
  padsq(im).resize((size,size),Image.LANCZOS).save(path,'WEBP',quality=80,method=6)
def put(it,key,u,path,size):
  """download u to out/path unless it is already there from the same source"""
  if it.get(key)!=u or not os.path.exists('out/'+path):get(u,'out/'+path,size);it[key]=u
cat=json.load(open('out/catalog/ilnp.json'))
def job(it):
  if it.get('s') or not it.get('img'):return
  pk=PK.get(it['id']);p=raw.get(it.get('u'))
  if not pk or not p or not p['images']:return
  by={fn(i['src']):mid(i) for i in p['images']};g=lambda k:by.get(pk.get(k)) if pk.get(k) else None
  n,h,d=g('nail'),g('hand'),g('hd');base=it['img'][:-5]
  it.pop('x',None)
  if n:put(it,'hsrc',n,base+'-h.webp',480);it['img2']=base+'-h.webp'
  else:it.pop('img2',None);it.pop('hsrc',None)
  if h:put(it,'wsrc',h,base+'-w.webp',480);it['x']=[base+'-w.webp']
  else:it.pop('wsrc',None);it['x']=[]
  if h and d:put(it,'dsrc',d,base+'-td.webp',480);it['ht']={'d':base+'-td.webp'}
  else:it.pop('dsrc',None);it.pop('ht',None)
with cf.ThreadPoolExecutor(12) as ex:
  for f in [ex.submit(job,it) for it in cat['items']]:
    try:f.result()
    except Exception as e:print('err',e)
json.dump(cat,open('out/catalog/ilnp.json','w'),ensure_ascii=False,separators=(',',':'))
print('ilnp:',sum(1 for i in cat['items'] if i.get('img2')),'close-ups,',sum(1 for i in cat['items'] if i.get('x')),'hand photos,',sum(1 for i in cat['items'] if i.get('ht')),'dark-skin hands')
