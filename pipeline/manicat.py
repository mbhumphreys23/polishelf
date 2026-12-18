"""Maniology: the white-background shot (bottle on the left, three swatch circles on the right) is the main
photo, and a hand with painted nails that is not holding the bottle is the second photo (img2).
Matt picked these by eye in Dec 2026; the picks live in state/maniology-picks.json (by image file name).
Shades without a pick use the shop's first photo and get no hand photo. Extra shop photos are dropped.
Run after xdedupe.py, before addurl.py. REPO env var = repo root (to read the picks)."""
import json,os,io,sys,urllib.request,concurrent.futures as cf
from PIL import Image
import imgs
REPO=os.environ.get('REPO') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PK=json.load(open(os.path.join(REPO,'pipeline/state/maniology-picks.json')))
raw={p['handle']:p for p in json.load(open('raw/maniology.json'))}
fn=lambda u:u.split('/')[-1].split('?')[0]
def get(u,path,size=320):
  u=u+('&' if '?' in u else '?')+'width=640'
  r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read()
  im=Image.open(io.BytesIO(r)).convert('RGBA');bg=Image.new('RGBA',im.size,(255,255,255,255));bg.alpha_composite(im);im=bg.convert('RGB')
  w,h=im.size;s=min(w,h);im=im.crop(((w-s)//2,(h-s)//2,(w-s)//2+s,(h-s)//2+s)).resize((size,size),Image.LANCZOS)
  im.save(path,'WEBP',quality=80,method=6);return im
def swatch(im):
  """colour of the top swatch circle (right half), else the usual pick"""
  s=im.resize((100,100)).crop((70,12,86,28));px=sorted(s.getdata(),key=sum);r,g,b=px[len(px)//2]
  return '#%02x%02x%02x'%(r,g,b) if min(r,g,b)<225 else imgs.colour(im)
cat=json.load(open('out/catalog/maniology.json'))
def job(it):
  if it.get('s') or not it.get('img'):return
  p=raw.get(it.get('u'))
  if not p or not p['images']:return
  by={fn(i['src']):i['src'] for i in p['images']};pk=PK.get(it['id'],{})
  m=by.get(pk.get('main')) or p['images'][0]['src'];h=by.get(pk.get('hand')) if pk.get('hand') else None
  base=it['img'][:-5]
  if it.get('bsrc')!=m or not os.path.exists('out/'+base+'.webp'):
    im=get(m,'out/'+base+'.webp');it['c']=swatch(im) or it.get('c');it['bsrc']=m
  it.pop('x',None)
  if h:
    if it.get('hsrc')!=h or not os.path.exists('out/'+base+'-h.webp'):get(h,'out/'+base+'-h.webp');it['hsrc']=h
    it['img2']=base+'-h.webp'
  else:it.pop('img2',None);it.pop('hsrc',None)
with cf.ThreadPoolExecutor(12) as ex:
  for f in [ex.submit(job,it) for it in cat['items']]:
    try:f.result()
    except Exception as e:print('err',e)
json.dump(cat,open('out/catalog/maniology.json','w'),ensure_ascii=False,separators=(',',':'))
print('maniology:',sum(1 for i in cat['items'] if i.get('img2')),'with hand photos')
