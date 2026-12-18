"""Holo Taco: bottle-only shot as the main photo and the in-hand shot as a second photo (img2)."""
import json,re,os,io,urllib.request,concurrent.futures as cf
from PIL import Image
from sq import padsq
import imgs  # colour()
raw={p['handle']:p for p in json.load(open('raw/holotaco.json'))}
fn=lambda i:i['src'].split('/')[-1].split('?')[0].lower()
def rank(i):
  f=fn(i)
  if f.endswith('.gif'):return 9
  if 'bottle' in f and 'black' in f:return 0
  if 'bottlehero' in f or 'bottle-hero' in f:return 1
  if 'bottle' in f and not re.search('macro|side|corner|drip',f):return 2
  if 'hero' in f:return 3
  if re.search('macro|hand|ugc|swatch|_ben_',f):return 8
  return 5
def pick(p):
  ims=p['images'];b=min(ims,key=lambda i:(rank(i),i['position']))
  h=next((i for i in ims if 'hand' in fn(i)),None) or next((i for i in ims if '_ben_' in fn(i)),None) or next((i for i in ims if i is not b and not fn(i).endswith('.gif')),None)
  return b['src'],h['src'] if h else None
def get(u,path):
  u=u+('&' if '?' in u else '?')+'width=560'
  r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read()
  im=Image.open(io.BytesIO(r)).convert('RGB')
  im=padsq(im).resize((320,320),Image.LANCZOS)
  im.save(path,'WEBP',quality=78,method=6);return im
cat=json.load(open('out/catalog/holotaco.json'))
def job(it):
  p=raw.get(it.get('u'))
  if not p or it.get('s') or not p['images']:return
  b,h=pick(p);base=it['img'][:-5] if it.get('img') else None
  if not base:return
  if it.get('bsrc')!=b:
    im=get(b,'out/'+base+'.webp');it['c']=imgs.colour(im);it['bsrc']=b
  if h and not os.path.exists('out/'+base+'-h.webp'):get(h,'out/'+base+'-h.webp')
  if h:it['img2']=base+'-h.webp'
with cf.ThreadPoolExecutor(8) as ex:
  for f in [ex.submit(job,it) for it in cat['items']]:
    try:f.result()
    except Exception as e:print('err',e)
json.dump(cat,open('out/catalog/holotaco.json','w'),ensure_ascii=False,separators=(',',':'))
print(sum(1 for i in cat['items'] if i.get('img2')),'with hand photos')
