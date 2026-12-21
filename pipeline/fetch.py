import json,urllib.request,sys,time
def get(u):
    r=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 Polishelf-catalog'})
    return json.load(urllib.request.urlopen(r,timeout=60))
shops={'cirque':'https://www.cirquecolors.com','holotaco':'https://holotaco.com','mooncat':'https://mooncat.com','maniology':'https://maniology.com','atomic':'https://atomicpolish.com','cracked':'https://crackedpolish.com'}
for k,b in shops.items():
    allp=[];p=1
    while True:
        d=get(f'{b}/products.json?limit=250&page={p}')['products']
        if not d:break
        allp+=d;p+=1;time.sleep(.5)
    json.dump(allp,open(f'raw/{k}.json','w'));print(k,len(allp))
allp=[];p=1
while True:
    d=get(f'https://www.ilnp.com/wp-json/wc/store/v1/products?per_page=100&page={p}')
    if not d:break
    allp+=d;p+=1;time.sleep(.5)
json.dump(allp,open('raw/ilnp.json','w'));print('ilnp',len(allp))
