// Varnish Vault: try polishes on a photo of your own hand.
// Loaded the first time it is opened. index.html passes in the few helpers it needs, so nothing here reaches into the rest of the app.
// A hand is saved with the collection as {hand:true, name, photo:'idb:…', w, h, nails:[…], added}.
// h.c = [x,y,w,h,W,H] is the part of the stored photo to use (W x H is the whole photo); w, h and the nails count from that part. h.out holds nails left outside it.
// A nail is {x,y (middle, in photo pixels), r (turn), w, l, p (10 outline points in a -.5….5 box, tip at the top), k (how round each point is), s (shape), b (polish id), t (topper id)}.
window.initTryOn=A=>{
const{$,esc,IDB,PH,toast,seed,fins,art,pcol,fams,FAM,isTopper,bestToppers,polishTones,polishFlecks,rgba,lookOf,nailPix,pixReady,realCard,sheerCard,cutCard,loadImg,shrink,hPush,hPopped}=A;
const TAU=Math.PI*2,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- shapes ----------
// outline points clockwise from the middle of the tip: [x, y, roundness]
const SH={
  round:['Round',[0,-.5,1],[.33,-.405,1],[.485,-.16,1]],
  oval:['Oval',[0,-.5,1],[.27,-.41,1],[.45,-.15,1]],
  squoval:['Squoval',[0,-.5,1],[.405,-.465,.75],[.495,-.26,1]],
  square:['Square',[0,-.5,1],[.47,-.495,.08],[.5,-.2,1]],
  almond:['Almond',[0,-.5,.8],[.19,-.4,1],[.42,-.1,1]],
  coffin:['Coffin',[0,-.5,1],[.25,-.5,.08],[.41,-.12,1]],
  stiletto:['Stiletto',[0,-.5,.12],[.15,-.34,1],[.38,-.06,1]]};
const BASE=[[.49,.13,1],[.34,.41,1],[0,.5,1]];
const shapePts=s=>{const[,a,b,c]=SH[s],[d,e,f]=BASE,m=([x,y,k])=>[-x,y,k];return[a,b,c,d,e,f,m(e),m(d),m(c),m(b)]};
const TIPS=[0,1,2,8,9];  // a new shape only changes the tip half, so a fitted cuticle stays fitted
function setShape(n,s){const q=shapePts(s);TIPS.forEach(i=>{n.p[i]=[q[i][0],q[i][1]];n.k[i]=q[i][2]});n.s=s}
const newNail=(o,s)=>{const q=shapePts(s);return{...o,p:q.map(a=>[a[0],a[1]]),k:q.map(a=>a[2]),s,b:null,t:null}};
// points -> smooth closed outline, as cubic pieces in nail space (pixels from the middle, before turning)
function curve(p,k,w,l){const P=p.map(([u,v])=>[u*w,v*l]),N=P.length,T=P.map((q,i)=>{const a=P[(i+N-1)%N],b=P[(i+1)%N],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/d,(b[1]-a[1])/d]});
  return P.map((q,i)=>{const j=(i+1)%N,b=P[j],d=Math.hypot(b[0]-q[0],b[1]-q[1])*.36;return[q,[q[0]+T[i][0]*d*k[i],q[1]+T[i][1]*d*k[i]],[b[0]-T[j][0]*d*k[j],b[1]-T[j][1]*d*k[j]],b]})}
const toPhoto=(n,x,y)=>{const c=Math.cos(n.r),s=Math.sin(n.r);return[n.x+x*c-y*s,n.y+x*s+y*c]};
const toNail=(n,x,y)=>{const c=Math.cos(n.r),s=Math.sin(n.r),dx=x-n.x,dy=y-n.y;return[dx*c+dy*s,-dx*s+dy*c]};
function trace(x,segs,f){segs.forEach(([a,b,c,d],i)=>{if(!i)x.moveTo(...f(a));x.bezierCurveTo(...f(b),...f(c),...f(d))});x.closePath()}
const nailPath=n=>{const P=new Path2D();trace(P,curve(n.p,n.k,n.w,n.l),q=>toPhoto(n,q[0],q[1]));return P};
function extents(segs){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const[p,q,r,s]of segs)for(let t=0;t<1;t+=.125){const m=1-t,f=i=>m*m*m*p[i]+3*m*m*t*q[i]+3*m*t*t*r[i]+t*t*t*s[i],x=f(0),y=f(1);a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}return[a,b,c,d]}
const shapeIcon=s=>{const q=shapePts(s),long={almond:1,coffin:1,stiletto:1}[s],f=a=>a.map(v=>+v.toFixed(1));let d='';curve(q.map(a=>[a[0],a[1]]),q.map(a=>a[2]),19,long?33:26).forEach(([a,b,c,e],i)=>{if(!i)d+='M'+f(a);d+='C'+[f(b),f(c),f(e)].join(' ')});return`<svg viewBox="-13 -18 26 36" aria-hidden="true"><path d="${d}Z"/></svg>`};

// ---------- page ----------
const box=document.createElement('div');box.id='tryon';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','tyT');
const ico=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
box.innerHTML=`<div class="ty-tt"><button id="tyBack">← Back</button><h2 id="tyT"></h2><button id="tyHands">Hands</button><button id="tyDone" class="pri">Done</button></div>
<div class="ty-tl" id="tyList"></div>
<div class="ty-tw" id="tyEd"><div class="ty-ts"><canvas id="tyC" tabindex="0" role="img"></canvas>
  <div class="ty-tf"><button id="tyUndo" aria-label="Undo">${ico('<path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12" transform="translate(0 -3)"/>')}</button><button id="tyFull" aria-label="Show the whole photo">${ico('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button><button id="tyCut" aria-label="Crop the photo">${ico('<path d="M7 2v15h15M2 7h15v15"/>')}</button><button id="tyBare" aria-label="Hold to see your bare nails">${ico('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>')}</button><button id="tySave" aria-label="Save this picture">${ico('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>')}</button></div>
  <button class="ty-src" id="tySrc" hidden>${ico('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>')}<span></span></button>
  <div class="ty-tcap" id="tyCap" aria-live="polite"></div></div>
  <div class="ty-tp fit" id="tyFit"><p class="ty-th0" id="tyHint"></p><div class="ty-tr" id="tyNails"></div><div class="ty-tr ty-shp" id="tyShp"></div><div class="ty-tr" id="tyTools"></div></div>
  <div class="ty-tp paint" id="tyPaint"><div class="ty-tr" id="tyWho"></div><div class="ty-tr ty-fam" id="tyFam"></div><div class="ty-tr ty-q" id="tyQR" hidden><input type="search" id="tyQ" enterkeyhint="search" placeholder="Search your polishes" aria-label="Search your polishes"><button id="tyQX" aria-label="Close search">×</button></div><div class="ty-tg" id="tyG"></div></div></div>
<div class="ty-pk" id="tyPick" hidden><p class="ty-th0" id="tyPkH"></p><div class="ty-pkb" id="tyPkB" tabindex="0" role="application" aria-label="Photo. Arrow keys move the circle."><img id="tyPkI" alt=""><span class="cpDot" id="tyPkD" hidden></span></div>
  <div class="ty-tr ty-pkt" id="tyPkT"></div><label class="cpSize">Circle size<input type="range" id="tyPkZ" min="1.5" max="20" step=".25" value="5" disabled></label>
  <div class="ty-pkf"><canvas id="tyPkN" width="120" height="156" aria-hidden="true"></canvas><button id="tyPkR">Usual paint</button><button class="pri" id="tyPkU" disabled>Use as paint</button></div></div>
<div class="ty-pk" id="tyCrop" hidden><p class="ty-th0">Drag the corners or edges to choose the part of the photo to keep. Drag inside to move it.</p><div class="ty-pkb" id="tyCrB" tabindex="0" role="application" aria-label="Photo. Arrow keys move the frame, Shift and arrow keys resize it."><img id="tyCrI" alt=""><div class="ty-crf" id="tyCrF"><i></i><i></i><i></i><i></i></div></div>
  <div class="ty-pkf"><button id="tyCrR">Whole photo</button><button class="pri" id="tyCrU"></button></div></div>
<input type="file" id="tyFile" accept="image/*" hidden><input type="file" id="tyCam" accept="image/*" capture="environment" hidden>`;
document.body.append(box);
const cv=$('tyC'),cx=cv.getContext('2d');

// ---------- state ----------
let stack=[],hand=null,im=null,comp=null,sel=0,picked=new Set(),layer='b',adding=false,edge=false,q='',fam='all',undo=[],view={s:1,x:0,y:0},bare=false,pend=null,back=null,loadN=0;
const top=()=>stack[stack.length-1],nails=()=>hand?.nails||[],P=id=>A.byId()[id]||null;
const hands=()=>A.docs().filter(d=>d.hand).map(d=>d.id===hand?.id?{...d,c:hand.c}:d).sort((a,b)=>(b.used||b.added||0)-(a.used||a.added||0));
let saveT=0;
function save(now){clearTimeout(saveT);saveT=0;if(!hand)return;const go=()=>{saveT=0;const{id,...d}=hand;return A.db().doc('polishes/'+id).set(JSON.parse(JSON.stringify(d))).catch(e=>toast('Could not save your hand: '+(e?.message||e)))};if(now)go();else saveT=setTimeout(go,500)}
const flush=()=>{if(saveT)save(true)};
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush()});
const snap=()=>JSON.stringify(nails());
function keepUndo(s=snap()){if(undo[undo.length-1]!==s)undo.push(s);if(undo.length>60)undo.shift();$('tyUndo').disabled=!undo.length}

// ---------- painting ----------
const LAY=new Map();
const lin=(x,x0,y0,x1,y1,st)=>{const g=x.createLinearGradient(x0,y0,x1,y1);st.forEach(([o,c])=>g.addColorStop(o,c));return g};
const rad=(x,cx,cy,R,st)=>{const g=x.createRadialGradient(cx,cy,0,cx,cy,R);st.forEach(([o,c])=>g.addColorStop(o,c));return g};
const SPEC=['#ff5a5a','#ffb03b','#fff04a','#5cf08a','#46d5ff','#6f7bff','#d766ff'];
// ---------- paint taken from a photo ----------
// p.paint = {s: which photo, x, y: middle of the circle, r: its size, n: half a nail's width in that photo}; x and y are shares of the photo's
// width and height, r and n of its short side. Copies of the circle
// cover the nail. No streaks, outlines or added sparkle go on top (Matt's rule), only the slight curve in rounded().
const TILES=new Map(),TW=450,TH=750,UN=3;  // a sheet of paint, 150 x 250 card units
const shot=new Map();
const photoOf=s=>{if(!shot.has(s)){const u=A.psrc(s);if(!u)return Promise.reject(new Error('no photo'));if(shot.size>5)shot.delete(shot.keys().next().value);const i=new Image();i.src=u;shot.set(s,i.decode().then(()=>i,e=>{shot.delete(s);throw e}))}return shot.get(s)};
function makePaint(i,q){const m=Math.min(i.naturalWidth,i.naturalHeight),R=Math.max(2,q.r*m),N=clamp(Math.round(R*2),8,220),sz=N+N%2,c=document.createElement('canvas');c.width=c.height=sz;
  const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(i,q.x*i.naturalWidth-R,q.y*i.naturalHeight-R,R*2,R*2,0,0,sz,sz);
  const D=x.getImageData(0,0,sz,sz),d=D.data,h=sz/2,inside=[],v=[];
  for(let y=0;y<sz;y++)for(let a=0;a<sz;a++)if((a+.5-h)**2+(y+.5-h)**2<=h*h&&d[(y*sz+a)*4+3]>127){const o=(y*sz+a)*4;inside.push(o);v.push([1,(a+.5-h)/h,(y+.5-h)/h])}
  if(inside.length<12)return null;
  // the light across the circle (one side brighter than the other) would show as patches: take out the slope, keep the detail
  const mean=[0,1,2].map(k=>inside.reduce((s,o)=>s+d[o+k],0)/inside.length);let sx=0,sy=0;for(const a of v){sx+=a[1]*a[1];sy+=a[2]*a[2]}
  [0,1,2].forEach(k=>{let gx=0,gy=0;inside.forEach((o,j)=>{const e=d[o+k]-mean[k];gx+=e*v[j][1];gy+=e*v[j][2]});gx/=sx;gy/=sy;inside.forEach((o,j)=>{d[o+k]=d[o+k]-gx*v[j][1]-gy*v[j][2]})});
  const med=l=>l.sort((a,b)=>a-b)[l.length>>1],mid=[0,1,2].map(k=>med(inside.map(o=>d[o+k])));
  // when most of the circle is one plain color (a creme), what differs is glare and photo grain, not paint: calm it down
  const dev=med(inside.map(o=>Math.hypot(d[o]-mid[0],d[o+1]-mid[1],d[o+2]-mid[2])));if(dev<12)for(const o of inside)for(let k=0;k<3;k++)d[o+k]=mid[k]+(d[o+k]-mid[k])*(dev/12)**2;
  // round stamp with a soft rim
  for(let y=0;y<sz;y++)for(let a=0;a<sz;a++)d[(y*sz+a)*4+3]=clamp((1-Math.hypot(a+.5-h,y+.5-h)/h)/.22,0,1)*255;
  x.putImageData(D,0,0);
  // lay copies over the sheet until it is covered, each turned its own way so no pattern shows, at the size they have on a real nail
  const S=document.createElement('canvas');S.width=TW;S.height=TH;const y=S.getContext('2d',{willReadFrequently:true}),r=seed(JSON.stringify(q)),dia=clamp(q.r/(q.n||q.r)*100,16,90)*UN,gap=dia*.5;y.fillStyle=`rgb(${mean.map(Math.round)})`;y.fillRect(0,0,TW,TH);y.imageSmoothingQuality='high';
  const spots=[];for(let j=-1;j*gap*.86<TH+gap;j++)for(let a=-1;a*gap<TW+gap;a++)spots.push([a*gap+(j&1)*gap/2+(r()-.5)*gap*.4,j*gap*.86+(r()-.5)*gap*.4,r()]);spots.sort((a,b)=>a[2]-b[2]);
  for(const[a,b]of spots){y.setTransform(1,0,0,1,a,b);y.rotate(r()*TAU);if(r()<.5)y.scale(-1,1);y.drawImage(c,-dia/2,-dia/2,dia,dia)}y.setTransform(1,0,0,1,0,0);
  return{S,mid}}
// a topper goes over another color, so only the bits that stand out from its own background are kept
function sparkOnly(t){if(t.top)return t.top;const c=document.createElement('canvas');c.width=TW;c.height=TH;const x=c.getContext('2d');x.drawImage(t.S,0,0);const D=x.getImageData(0,0,TW,TH),d=D.data,lu=(a,b,c)=>a*.3+b*.59+c*.11,l0=lu(...t.mid);
  for(let i=0;i<d.length;i+=4)d[i+3]=l0<140&&lu(d[i],d[i+1],d[i+2])<l0?0:clamp((Math.hypot(d[i]-t.mid[0],d[i+1]-t.mid[1],d[i+2]-t.mid[2])-14)/50,.06,1)*255;x.putImageData(D,0,0);return t.top=c}
// the paint for a polish, or null while its photo loads (or when that photo is gone: then it is painted the usual way)
function realPaint(p){const q=p?.paint;if(!q)return null;const k=JSON.stringify(q),t=TILES.get(k);if(t)return t.S?t:null;if(t===undefined){TILES.set(k,0);photoOf(q.s).then(i=>{TILES.set(k,makePaint(i,q)||{});if(TILES.size>24)TILES.delete(TILES.keys().next().value);if(top()==='paint'&&hand){compose();paint()}},()=>{TILES.set(k,{});setTimeout(()=>TILES.delete(k),15000)})}return null}
function photoCoat(x,t,r,H,over){const k=Math.max(1,(H+8)*UN/TH),w=TW/UN*k,h=TH/UN*k;x.imageSmoothingQuality='high';x.drawImage(over?sparkOnly(t):t.S,-r()*(w-100),-r()*(h-H),w,h)}
// a real nail bends down at both sides: there the paint is seen at an angle, so it looks squeezed and catches less light. Done with the sums for a
// lit curved surface instead of drawn shadows, and the light comes from the same side of the photo for every nail, however it is turned.
// draw(x) paints the flat card (100 x H); half(v) is half the nail's width at that height; turn is how far the nail is turned in the photo.
const BEND={side:.8,long:.3,shade:.8,glow:.09};
function rounded(draw,H,px,half,turn){const W=Math.max(24,Math.round(100*px)),h=Math.max(24,Math.round(H*px)),mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=h;return c},a=mk(),b=mk(),x=a.getContext('2d'),y=b.getContext('2d',{willReadFrequently:true});
  x.scale(W/100,h/H);draw(x);const B=BEND.side,m=Math.asin(B),src=i=>(Math.asin(clamp(i/W*2-1,-1,1)*B)/m+1)/2*W;
  for(let i=0;i<W;i++){const p=src(i);y.drawImage(a,p,0,Math.max(.01,src(i+1)-p),h,i,0,1,h)}
  const D=y.getImageData(0,0,W,h),d=D.data,c=Math.cos(turn),n=Math.sin(turn),l=[-.3,-.34,.89],lx=l[0]*c+l[1]*n,ly=-l[0]*n+l[1]*c,q=Math.hypot(lx,ly,l[2]+1),hx=lx/q,hy=ly/q,hz=(l[2]+1)/q,r=seed('nail'+W);
  for(let j=0;j<h;j++){const v=(j+.5)/h*2-1,w=half((j+.5)/h);for(let i=0;i<W;i++){const o=(j*W+i)*4;if(!d[o+3])continue;
    const nx=clamp(((i+.5)/W*2-1)/w,-1,1)*B,ny=v*BEND.long,nz=Math.sqrt(Math.max(.05,1-nx*nx-ny*ny)),lit=1+((nx*lx+ny*ly+nz*l[2])/l[2]-1)*BEND.shade,sh=Math.pow(Math.max(0,nx*hx+ny*hy+nz*hz),14)*BEND.glow,g=r()-.5;
    for(let k=0;k<3;k++){const e=d[o+k]*Math.min(1.12,lit);d[o+k]=e+(255-e)*sh+g}}}
  y.putImageData(D,0,0);return b}
// half the width of an outline at a height (0 tip, 1 cuticle), as a share of its widest part; the ends keep most of it, because a tip is cut, not bent
function halfWidth(segs,[u0,u1,v0,v1]){const N=40,R=new Float32Array(N+1);for(const[p,q,r,s]of segs)for(let t=0;t<1;t+=.02){const m=1-t,f=i=>m*m*m*p[i]+3*m*m*t*q[i]+3*m*t*t*r[i]+t*t*t*s[i],j=Math.round((f(1)-v0)/(v1-v0)*N);if(j>=0&&j<=N)R[j]=Math.max(R[j],Math.abs(f(0)-(u0+u1)/2)/((u1-u0)/2))}
  for(let j=1;j<=N;j++)if(!R[j])R[j]=R[j-1];return v=>{const z=clamp(v,0,1)*N,j=Math.min(N-1,z|0);return Math.max(.8,lerp(R[j],R[j+1],z-j))}}
// the painted nail from the polish's own swatch photo (realnail.js), bent to this nail's outline. null while a photo is loading or when there is none.
// The slice of the photo differs a little from nail to nail, so five nails don't carry the same flakes in the same places.
const fromPhoto=(b,t)=>{const l=[b,t].filter(Boolean);return!l.some(p=>p.paint)&&l.some(nailPix)&&l.filter(nailPix).map(pixReady).every(Boolean)};
function photoNail(b,t,segs,[u0,u1,v0,v1],px,i){const W=Math.max(24,Math.round((u1-u0)*px)),H=Math.max(24,Math.round((v1-v0)*px)),L=new Float32Array(H).fill(1e9),R=new Float32Array(H).fill(-1e9);
  for(const[p,q,r,s]of segs)for(let k=0;k<=400;k++){const z=k/400,m=1-z,f=a=>m*m*m*p[a]+3*m*m*z*q[a]+3*m*z*z*r[a]+z*z*z*s[a],j=clamp(Math.floor((f(1)-v0)*px),0,H-1),x=(f(0)-u0)*px;if(x<L[j])L[j]=x;if(x>R[j])R[j]=x}
  for(let j=1;j<H;j++)if(R[j]<0){L[j]=L[j-1];R[j]=R[j-1]}
  const r=seed('slice'+i),long=H/W/1.56,w=Math.min(.9,.98/long),h=w*long,least=W*.62;  // a short nail shows less of the length, so flakes keep their shape
 
  // the ends of a nail are cut off, not squeezed to a point
  return cutCard(b?realCard(b,t):sheerCard(t),W,H,0,H,j=>{let a=L[j],z=R[j];if(z<0)return null;const g=(least-(z-a))/2;if(g>0){a-=g;z+=g}return[a,z]},[r()*(1-w),w,r()*(1-h),h])}
// one coat of a polish on a card 100 wide and H tall (tip at the top). Finer than the Designs painter, because here it sits on a real photo.
// Colors come from the same reading of the polish's own photos: body tones (dark, middle, light) and the sparkle in it.
function coat(x,p,r,H,over){const pt=realPaint(p);if(pt){photoCoat(x,pt,r,H,over);return}
  const L=lookOf(p),f=fins(p),has=k=>f.includes(k),[dk,md,lt]=polishTones(p,L),fl0=polishFlecks(p,L),A_=H/100,fd=L?.d??.15,dens=.45+Math.min(1,fd*2.5);
  // the photo reading averages each color, which dulls sparkle and picks up some shadow: drop the shadows, brighten the rest
  const[mh,,ml]=A.hsl(md),lit=c=>{const[h,s,l]=A.hsl(c);return A.hslHex(h,Math.min(1,s>.08?s*1.2+.06:s),l<.45?l*1.2+.08:Math.min(.93,l+.04))},hd=h=>{const d=Math.abs(h-mh)%360;return d>180?360-d:d};
  let fl=fl0.filter(c=>{const[h,s,l]=A.hsl(c);return l>ml+.02||l>ml-.12&&s>.25&&hd(h)>22}).map(lit);if(!fl.length)fl=[lit(lt)];
  const hx=36+r()*10,hy=H*(.3+r()*.1),tilt=(r()-.5)*8,fill=(c,a=1,m='source-over')=>{x.globalAlpha=a;x.globalCompositeOperation=m;x.fillStyle=c;x.fillRect(-4,-4,108,H+8);x.globalAlpha=1;x.globalCompositeOperation='source-over'};
  // brighter near where the light hits, so sparkle gathers along the middle of the nail
  const near=(a,b,w=30)=>{const d=Math.abs(a-hx-tilt*(b/H-.5))/w;return Math.exp(-d*d)};
  const specks=(n,cols,s0,s1,a0,a1,glow=.6)=>{n=Math.round(n*A_);for(let i=0;i<n;i++){const a=r()*100,b=r()*H,s=s0+r()*r()*(s1-s0);x.globalAlpha=clamp((a0+r()*(a1-a0))*(1-glow+glow*near(a,b)*1.25),0,1);x.fillStyle=cols[r()*cols.length|0];if(s<.55)x.fillRect(a,b,s*1.8,s*1.8);else{x.beginPath();x.arc(a,b,s,0,TAU);x.fill()}}x.globalAlpha=1};
  const shards=(n,cols,s0,s1)=>{n=Math.round(n*A_);for(let i=0;i<n;i++){const a=r()*100,b=r()*H,s=s0+r()*r()*(s1-s0),t=r()*TAU,k=4+(r()*3|0);x.beginPath();for(let v=0;v<k;v++){const q=t+(v+(r()-.5)*.7)/k*TAU,m=s*(.4+r()*.75);x[v?'lineTo':'moveTo'](a+Math.cos(q)*m,b+Math.sin(q)*m*.8)}x.closePath();x.globalAlpha=.3+r()*.65;x.fillStyle=cols[r()*cols.length|0];x.fill();if(r()<.25){x.globalAlpha=.35*r();x.fillStyle='#fff';x.fill()}}x.globalAlpha=1};
  const sheer=has('jelly')||has('crelly');
  if(!over){fill(md);
    if(sheer)fill(rad(x,hx,hy,H*.75,[[0,rgba(lt,.3)],[1,rgba(lt,0)]]));
    fill(lin(x,0,0,100,0,[[0,rgba(dk,.75)],[.2,rgba(dk,.12)],[.38,rgba(dk,0)],[.66,rgba(dk,0)],[.85,rgba(dk,.15)],[1,rgba(dk,.75)]]));
    fill(lin(x,0,H*.7,0,H,[[0,rgba(dk,0)],[1,rgba(dk,sheer?.55:.3)]]));
    if(has('thermal')){const c=fl0[0]||lt;fill(lin(x,0,0,0,H*.6,[[0,rgba(c,.9)],[.35,rgba(c,.6)],[1,rgba(c,0)]]))}
    if(has('multichrome')&&fl.length)fill(lin(x,0,H*.1,100,H*.9,[[0,rgba(fl[1]||lt,.35)],[.25,rgba(fl[0],.05)],[.45,rgba(fl[0],.5)],[.65,rgba(fl[1]||fl[0],.12)],[1,rgba(fl[2]||fl[0],.4)]]));
    if(has('metallic')||has('multichrome')||has('shimmer'))fill(lin(x,hx-34,0,hx+34,0,[[0,rgba(fl[0],0)],[.5,rgba(fl[0],has('metallic')?.55:.25)],[1,rgba(fl[0],0)]]));
    if(has('metallic'))for(let i=0;i<40;i++){const a=r()*100;x.globalAlpha=.03+r()*.09*near(a,0,40);x.fillStyle=r()<.7?lt:dk;x.fillRect(a,-4,.5+r()*1.6,H+8)}
    x.globalAlpha=1}
  else if(sheer||has('shimmer'))fill(md,.14);
  const spark=fl;
  if(has('magnetic')){// the magnet pulls the shimmer into a soft line
    const c=fl[0],a=H*.62,b=H*.36;for(const[w,al]of[[H*.3,.4],[H*.12,.5]]){const nx=(a-b)/Math.hypot(100,a-b),ny=100/Math.hypot(100,a-b),mx=50,my=(a+b)/2;fill(lin(x,mx-nx*w,my-ny*w,mx+nx*w,my+ny*w,[[0,rgba(c,0)],[.5,rgba(c,al)],[1,rgba(c,0)]]),1,over?'source-over':'screen')}
    const n=Math.round(1500*A_);for(let i=0;i<n;i++){const u=r()*100,d=(r()+r()+r()-1.5)*H*.32,v=a+(b-a)*u/100+d;if(v<0||v>H)continue;x.globalAlpha=.25+r()*.6;x.fillStyle=spark[r()*spark.length|0];x.fillRect(u,v,.7,.7)}x.globalAlpha=1}
  if(has('shimmer')||has('metallic')||has('multichrome')||(over&&!has('flake')&&!has('glitter')&&!has('holo')))specks(2400*dens,[...spark,lt,lt],.25,.6,.12,.75,.55);
  if(has('holo')){// a fan of rainbow light around the brightest point, plus fine rainbow dust
    const N=SPEC.length,R=H*.75,m=over?.15:.22;for(let s=-1;s<=1;s+=2)SPEC.forEach((c,i)=>{const cx=hx+s*(6+i*7.5);fill(lin(x,cx-9,0,cx+9,s*tilt,[[0,rgba(c,0)],[.5,rgba(c,m*(1-i/N*.45))],[1,rgba(c,0)]]),1,'screen')});
    fill(rad(x,hx,hy,R*.55,[[0,`rgba(255,255,255,${m})`],[1,'rgba(255,255,255,0)']]),1,'screen');specks(2600,SPEC,.25,.6,.15,.8,.5);specks(500,['#ffffff'],.25,.55,.3,.9,.75)}
  if(has('reflective')){specks(1500,['#ffffff',...spark],.25,.65,.3,1,.5)}
  if(has('glitter')){specks((over?420:300)*dens,spark,.7,1.9,.6,1,.2);specks(120*dens,['#ffffff',lt],.4,1,.5,1,.5)}
  if(has('flake')){shards((over?170:120)*dens,spark,1.2,over?7:5.5)}}
// how the light falls on the nail in the photo: soft shade and shine are kept, the nail's own color is not
function light(n,bx,by,bw,bh){const M=96,k=Math.min(1,M/Math.max(bw,bh)),W=Math.max(4,Math.round(bw*k)),H=Math.max(4,Math.round(bh*k)),c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(im,bx,by,bw,bh,0,0,W,H);const D=x.getImageData(0,0,W,H),d=D.data;
  x.clearRect(0,0,W,H);x.setTransform(k,0,0,k,-bx*k,-by*k);x.fill(nailPath(n));x.setTransform(1,0,0,1,0,0);const m=x.getImageData(0,0,W,H).data;
  const L=new Float32Array(W*H),on=[];for(let i=0;i<W*H;i++){L[i]=d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114;if(m[i*4+3]>127)on.push(L[i])}
  if(on.length<12)return null;on.sort((a,b)=>a-b);const mid=Math.max(20,on[on.length>>1]),R=Math.max(2,Math.round(Math.min(W,H)*.13));
  // blur inside the nail only, so skin and background don't leak in
  const pass=(a,w,step,len,other)=>{const oa=new Float32Array(a.length),ow=new Float32Array(a.length);for(let o=0;o<other;o++){const at=i=>step===1?o*W+i:i*W+o;let sa=0,sw=0;for(let i=-R;i<len;i++){const add=i+R,del=i-R-1;if(add<len){sa+=a[at(add)];sw+=w[at(add)]}if(del>=0){sa-=a[at(del)];sw-=w[at(del)]}if(i>=0){oa[at(i)]=sa;ow[at(i)]=sw}}}return[oa,ow]};
  let a=new Float32Array(W*H),w=new Float32Array(W*H);for(let i=0;i<W*H;i++)if(m[i*4+3]>127){a[i]=Math.min(L[i],mid*1.5);w[i]=1}
  for(let t=0;t<2;t++){[a,w]=pass(a,w,1,W,H);[a,w]=pass(a,w,W,H,W);let mx=0;for(const v of w)mx=Math.max(mx,v);if(mx)for(let i=0;i<a.length;i++){a[i]/=mx;w[i]/=mx}}
  const S=x.createImageData(W,H),G=x.createImageData(W,H);let shine=0;const gl=new Float32Array(W*H);
  for(let i=0;i<W*H;i++){const b=w[i]>1e-4?a[i]/w[i]:mid,r=b/mid,o=i*4;
    if(r<1){S.data[o+3]=Math.min(.5,(1-r)*.85)*255}else{S.data[o]=S.data[o+1]=S.data[o+2]=255;S.data[o+3]=Math.min(.22,(r-1)*.45)*255}
    if(m[o+3]>127){const mx=Math.max(d[o],d[o+1],d[o+2]),sat=(mx-Math.min(d[o],d[o+1],d[o+2]))/(mx||1),v=toNail(n,bx+(i%W+.5)/k,by+((i/W|0)+.5)/k)[1]/n.l,f=clamp((v+.42)/.14,0,1),g=clamp((L[i]-Math.max(190,mid+34))/50,0,1)*clamp((L[i]-b-14)/24,0,1)*clamp((.2-sat)/.1,0,1)*f;gl[i]=g}}
  const box3=(a,f)=>{const q=new Float32Array(a.length);for(let j=0;j<H;j++)for(let i=0;i<W;i++){let v=a[j*W+i];for(let y=-2;y<=2;y++)for(let z=-2;z<=2;z++){const jj=j+y,ii=i+z;if(jj>=0&&ii>=0&&jj<H&&ii<W)v=f(v,a[jj*W+ii])}q[j*W+i]=v}return q};
  const core=box3(box3(gl,Math.min),Math.max);for(let i=0;i<W*H;i++){const g=Math.min(gl[i],core[i]),o=i*4;if(g>.3)shine++;G.data[o]=G.data[o+1]=G.data[o+2]=255;G.data[o+3]=g*210}
  const mk=I=>{const e=document.createElement('canvas');e.width=W;e.height=H;e.getContext('2d').putImageData(I,0,0);return e};
  return{shade:mk(S),shine:mk(G),share:shine/on.length}}
let expo=1;  // a dim photo gets a dimmer polish; read from the brightest parts, so skin tone doesn't matter
function readExpo(){const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');x.drawImage(im,0,0,48,48);const d=x.getImageData(0,0,48,48).data,l=[];for(let i=0;i<d.length;i+=4)l.push(Math.max(d[i],d[i+1],d[i+2]));l.sort((a,b)=>a-b);expo=clamp(l[Math.floor(l.length*.97)]/225,.62,1)}
function nailLayer(n,i){const b=P(n.b),t=P(n.t);if(!b&&!t)return null;
  const stamp=p=>p?p.id+pcol(p)+fins(p)+(p.paint?JSON.stringify(p.paint)+!!realPaint(p):nailPix(p)&&pixReady(p)?2:lookOf(p)?1:0):'',key=[n.x,n.y,n.r,n.w,n.l,n.p,n.k,stamp(b),stamp(t)].join('|'),old=LAY.get(i);if(old?.key===key)return old;
  const segs=curve(n.p,n.k,n.w,n.l),[u0,u1,v0,v1]=extents(segs),cs=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(a=>toPhoto(n,...a)),xs=cs.map(a=>a[0]),ys=cs.map(a=>a[1]);
  const bx=Math.floor(Math.min(...xs))-3,by=Math.floor(Math.min(...ys))-3,bw=Math.ceil(Math.max(...xs))+3-bx,bh=Math.ceil(Math.max(...ys))+3-by;
  const mk=()=>{const c=document.createElement('canvas');c.width=bw;c.height=bh;return c},c=mk(),x=c.getContext('2d');
  const S=(u1-u0)/100,H=(v1-v0)/S;x.save();x.translate(n.x-bx,n.y-by);x.rotate(n.r);x.translate(u0,v0);x.scale(S,S);
  const real=fromPhoto(b,t),raw=real||!!realPaint(b||t),path=nailPath(n),flat=x=>{if(b)coat(x,b,seed(b.id+i),H);if(t)coat(x,t,seed(t.id+i+'t'),H,!!b||!realPaint(t))};
  // paint picked from a photo only gets the curve of a nail; the usual paint gets the shade, shine and edge below
  if(real){x.imageSmoothingQuality='high';x.drawImage(photoNail(b,t,segs,[u0,u1,v0,v1],clamp(300/(u1-u0),1,1.5),i),0,0,100,H)}
  else if(raw){x.imageSmoothingQuality='high';x.drawImage(rounded(flat,H,Math.min(4,S*1.25),halfWidth(segs,[u0,u1,v0,v1]),n.r),0,0,100,H)}else flat(x);x.restore();
  x.globalAlpha=1;x.imageSmoothingQuality='high';if(real&&expo<1){x.globalCompositeOperation='source-atop';x.fillStyle=`rgba(0,0,0,${1-expo})`;x.fillRect(0,0,bw,bh)}
  if(!raw){x.globalCompositeOperation='source-atop';
  if(expo<1){x.fillStyle=`rgba(0,0,0,${1-expo})`;x.fillRect(0,0,bw,bh)}
  const li=light(n,bx,by,bw,bh),matte=b&&fins(b).includes('matte')&&!t;
  if(li)x.drawImage(li.shade,0,0,bw,bh);
  if(!matte){x.globalCompositeOperation=b?'source-atop':'source-over';if(li)x.drawImage(li.shine,0,0,bw,bh);
    // a soft streak of shine, lighter when the photo already has its own
    const g0=li&&li.share>.015?.16:.34;x.save();x.translate(n.x-bx,n.y-by);x.rotate(n.r);x.translate(u0,v0);x.scale((u1-u0)/86,(v1-v0)/157);
    for(const[o,a]of[[6,.35],[3.5,.35],[1.5,.4]]){x.fillStyle=`rgba(255,255,255,${g0*a})`;x.beginPath();x.moveTo(17-o,44);x.bezierCurveTo(13-o,66,13-o,92,17-o,112);x.quadraticCurveTo(19,118,21+o,111);x.bezierCurveTo(18+o,92,18+o,66,23+o,46);x.quadraticCurveTo(20,38,17-o,44);x.fill()}x.restore()}
  x.globalCompositeOperation='source-atop';x.save();x.translate(-bx,-by);x.lineWidth=Math.max(1.5,n.w*.05);x.strokeStyle='rgba(20,5,15,.2)';x.stroke(path);x.restore()}
  const m=mk(),y=m.getContext('2d');if('filter'in y)y.filter=`blur(${clamp(n.w*.007,.4,1.4)}px)`;y.translate(-bx,-by);y.fill(path);
  x.globalCompositeOperation='destination-in';x.drawImage(m,0,0);
  const o={key,c,bx,by,path,full:!!b&&(real||!raw),w:n.w};LAY.set(i,o);return o}
function compose(){if(!im||!hand)return;comp??=document.createElement('canvas');if(comp.width!==hand.w||comp.height!==hand.h){comp.width=hand.w;comp.height=hand.h}
  const x=comp.getContext('2d');x.drawImage(im,0,0,hand.w,hand.h);
  nails().forEach((n,i)=>{const o=nailLayer(n,i);if(!o)return;
    if(o.full){x.save();x.shadowColor='rgba(45,15,20,.42)';x.shadowBlur=o.w*.07;x.shadowOffsetY=o.w*.015;x.fillStyle='rgba(60,25,30,.9)';x.fill(o.path);x.restore();x.save();x.clip(o.path);x.drawImage(im,0,0,hand.w,hand.h);x.restore()}
    x.drawImage(o.c,o.bx,o.by)})}

// ---------- the photo on screen ----------
let raf=0;const paint=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})};
const size=()=>[cv.clientWidth,cv.clientHeight];
const scr=(x,y,v=view)=>[x*v.s+v.x,y*v.s+v.y],unscr=(x,y,v=view)=>[(x-v.x)/v.s,(y-v.y)/v.s];
function whole(){const[W,H]=size(),s=Math.min((top()==='fit'?W-60:W)/hand.w,H/hand.h),w=hand.w*s,m=(W-w)/2;return{s,x:Math.min(m,Math.max(0,W-60-w)),  // leaves room for the buttons on the right
    y:(H-hand.h*s)/2}}
function hold(v){const[W,H]=size(),f=whole().s;v.s=clamp(v.s,f*.9,Math.max(f*14,6));const m=60;v.x=clamp(v.x,m-hand.w*v.s,W-m);v.y=clamp(v.y,m-hand.h*v.s,H-m);return v}
let anim=0;function glide(to){cancelAnimationFrame(anim);const a={...view},t0=performance.now(),D=reduce?1:320;const f=t=>{const k=clamp((t-t0)/D,0,1),e=1-Math.pow(1-k,3);view={s:lerp(a.s,to.s,e),x:lerp(a.x,to.x,e),y:lerp(a.y,to.y,e)};paint();if(k<1)anim=requestAnimationFrame(f)};anim=requestAnimationFrame(f)}
let near=false;  // zoomed in on one nail, or looking at the whole photo
const wide=()=>{near=false;glide(whole())};
function zoomTo(n){near=true;const[W,H]=size(),s=Math.min(H*.5/n.l,W*.42/n.w,Math.max(whole().s*9,4));glide(hold({s,x:W/2-n.x*s,y:H/2-n.y*s}))}
const HOFF=24,KOFF=38;
// one grip for each edge, just outside the nail so a finger doesn't cover the edge it moves, and a round knob further out that turns the whole nail
const SIDES=[['tip',0,-1],['cut',0,1],['right',1,0],['left',-1,0]];
function grips(n){const o=HOFF/view.s,out=(x,y,d)=>toPhoto(n,x*(n.w/2+d),y*(n.l/2+d));
  return[...(edge?n.p.map(([u,v],i)=>({k:'p'+i,a:toPhoto(n,u*n.w,v*n.l)})):SIDES.map(([k,x,y])=>({k,a:out(x,y,o),d:n.r+(x?Math.PI/2:0)}))),knob(n,out)]}
// the knob goes past the tip, or past another edge when that spot is off the screen or under the round buttons; it keeps its side while it is dragged
function knob(n,out){const o=(HOFF+KOFF)/view.s,[W,H]=size(),free=([,x,y])=>{const[a,b]=scr(...out(x,y,o));return a>18&&b>18&&a<W-18&&b<H-18&&!(a>W-72&&b<222)};
  const q=G?.k==='turn'?G.side:SIDES.find(free)||SIDES[0];return{k:'turn',side:q,a:out(q[1],q[2],o),from:out(q[1],q[2],0)}}
function scene(x,v,loupe){const fit=top()==='fit';x.save();x.translate(v.x,v.y);x.scale(v.s,v.s);x.imageSmoothingQuality='high';x.drawImage(fit||bare||!comp?im:comp,0,0,hand.w,hand.h);
  if(fit)nails().forEach((n,i)=>{const on=i===sel&&!adding,p=nailPath(n);if(on){x.fillStyle='rgba(255,60,140,.16)';x.fill(p)}x.lineWidth=(on?4:3)/v.s;x.strokeStyle='rgba(20,8,30,.55)';x.stroke(p);x.lineWidth=(on?2.2:1.6)/v.s;x.strokeStyle=on?'#ff4f9a':'#fff';x.stroke(p)});
  else if(!bare&&picked.size&&!loupe)picked.forEach(i=>{const n=nails()[i];if(!n)return;const p=nailPath(n);x.setLineDash([6/v.s,5/v.s]);x.lineWidth=3.5/v.s;x.strokeStyle='rgba(20,8,30,.5)';x.stroke(p);x.lineWidth=2/v.s;x.strokeStyle='#fff';x.stroke(p);x.setLineDash([])});
  x.restore();if(!fit)return;
  const n=nails()[sel];if(!n||adding)return;const L=grips(n),kn=L[L.length-1],f=scr(...kn.from,v),t=scr(...kn.a,v);
  for(const[w,c]of[[4,'rgba(20,8,30,.5)'],[2,'#fff']]){x.lineWidth=w;x.strokeStyle=c;x.beginPath();x.moveTo(...f);x.lineTo(...t);x.stroke()}
  for(const g of L){const[a,b]=scr(...g.a,v),turn=g.k==='turn',r=turn?14:edge?(loupe?5:8):12;x.beginPath();x.arc(a,b,r,0,TAU);x.fillStyle=turn?(G?.k==='turn'?'#dc1f5b':'#241640'):'#fff';x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=5;x.fill();x.shadowBlur=0;x.lineWidth=turn?2:2.5;x.strokeStyle=turn?'#fff':G?.k===g.k?'#dc1f5b':'#ff4f9a';x.stroke();
    x.lineWidth=2;x.save();x.translate(a,b);
    if(turn){x.beginPath();x.arc(0,0,6,-.5,4.2);x.moveTo(1.6,-4.6);x.lineTo(6.2,-3);x.lineTo(7,-7.6);x.stroke()}
    else if(!edge){x.rotate(g.d);x.beginPath();x.moveTo(-3,-2.5);x.lineTo(0,-6);x.lineTo(3,-2.5);x.moveTo(-3,2.5);x.lineTo(0,6);x.lineTo(3,2.5);x.strokeStyle='#241640';x.stroke()}
    x.restore()}}
function draw(){if(box.hidden||!im||!hand||!cv.clientWidth)return;const[W,H]=size(),k=Math.min(3,Math.max(1,devicePixelRatio||1)),w=Math.round(W*k),h=Math.round(H*k);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  cx.setTransform(k,0,0,k,0,0);cx.clearRect(0,0,W,H);scene(cx,view);
  // while a finger is down, a magnifier shows what is under it
  if(G?.touch&&G.moved&&G.at&&G.k!=='pan'){const R=58,near=G.sx<R*2+40&&G.sy<R*2+50,X=near?W-R-66:R+10,Y=R+10,z=view.s*1.8,v={s:z,x:X-G.at[0]*z,y:Y-G.at[1]*z};
    cx.save();cx.beginPath();cx.arc(X,Y,R,0,TAU);cx.fillStyle='#fff';cx.shadowColor='rgba(0,0,0,.35)';cx.shadowBlur=14;cx.fill();cx.shadowBlur=0;cx.clip();scene(cx,v,true);cx.restore();cx.beginPath();cx.arc(X,Y,R,0,TAU);cx.lineWidth=3;cx.strokeStyle='#fff';cx.stroke();
    cx.beginPath();cx.moveTo(X-6,Y);cx.lineTo(X+6,Y);cx.moveTo(X,Y-6);cx.lineTo(X,Y+6);cx.lineWidth=1.2;cx.strokeStyle='#dc1f5b';cx.stroke()}}
new ResizeObserver(()=>{if(box.hidden||!im||!hand||!cv.clientWidth)return;cancelAnimationFrame(anim);if(top()==='fit'&&near&&nails()[sel]&&!adding&&!G)zoomTo(nails()[sel]);else view=whole();paint()}).observe(cv);

// ---------- fingers ----------
let G=null,pinch=null;const pts=new Map();
const at=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const hitNail=(x,y,pad=8)=>{let best=-1,bd=1e9;nails().forEach((n,i)=>{const[a,b]=toNail(n,x,y),p=pad/view.s;if(Math.abs(a)<=n.w/2+p&&Math.abs(b)<=n.l/2+p){const d=Math.hypot(a/n.w,b/n.l);if(d<bd){bd=d;best=i}}});return best};
function cancelG(){if(G?.before!=null&&G.moved&&G.k!=='pan')hand.nails=JSON.parse(G.before);G=null}
cv.addEventListener('pointerdown',e=>{if(!im||e.button>0)return;cancelAnimationFrame(anim);try{cv.setPointerCapture(e.pointerId)}catch{}const s=at(e);pts.set(e.pointerId,s);
  if(pts.size===2){cancelG();const[a,b]=[...pts.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,m:unscr((a[0]+b[0])/2,(a[1]+b[1])/2),s:view.s};paint();return}
  if(pts.size>2)return;const p=unscr(...s);G={id:e.pointerId,k:'pan',s0:s,sx:s[0],sy:s[1],p0:p,v0:{...view},touch:e.pointerType!=='mouse',moved:false,before:snap(),at:null};
  if(top()!=='fit')return;
  const n=nails()[sel];if(n&&!adding){if(!edge&&hitNail(...p,0)===sel){G.k='move';G.n0={...n};return}
    let bd=edge?26:32,hit=null;for(const g of grips(n)){const a=scr(...g.a),d=Math.hypot(a[0]-s[0],a[1]-s[1]);if(d<bd){bd=d;hit=g}}
    if(hit){G.k=hit.k;G.side=hit.side;G.off=[hit.a[0]-p[0],hit.a[1]-p[1]];G.n0=JSON.parse(JSON.stringify(n));return}
    if(hitNail(...p)===sel){G.k='move';G.n0={...n}}}});
cv.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const s=at(e);pts.set(e.pointerId,s);
  if(pinch&&pts.size>=2){const[a,b]=[...pts.values()],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,z=whole().s,ns=clamp(pinch.s*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d,z*.9,Math.max(z*14,6));view=hold({s:ns,x:mx-pinch.m[0]*ns,y:my-pinch.m[1]*ns});paint();return}
  if(!G||G.id!==e.pointerId)return;if(!G.moved&&Math.hypot(s[0]-G.s0[0],s[1]-G.s0[1])<5)return;G.moved=true;G.sx=s[0];G.sy=s[1];const p=unscr(...s);
  if(G.k==='pan'){view=hold({s:view.s,x:G.v0.x+s[0]-G.s0[0],y:G.v0.y+s[1]-G.s0[1]});paint();return}
  const n=nails()[sel];if(!n)return;
  if(G.k==='move'){n.x=clamp(G.n0.x+p[0]-G.p0[0],0,hand.w);n.y=clamp(G.n0.y+p[1]-G.p0[1],0,hand.h);G.at=toPhoto(n,0,-n.l/2)}
  else grip(n,G.n0,G.k,[p[0]+G.off[0],p[1]+G.off[1]]);
  paint()});
const MIN=8;
function grip(n,o,k,g){const h=HOFF/view.s;
  // an edge follows the finger while the edge across from it stays put
  if(k==='tip'||k==='cut'){const s=k==='cut'?1:-1;n.l=clamp(toNail(o,...g)[1]*s-h+o.l/2,MIN,hand.h);[n.x,n.y]=toPhoto(o,0,s*(n.l-o.l)/2);G.at=toPhoto(n,0,s*n.l/2)}
  else if(k==='left'||k==='right'){const s=k==='right'?1:-1;n.w=clamp(toNail(o,...g)[0]*s-h+o.w/2,MIN,hand.w);[n.x,n.y]=toPhoto(o,s*(n.w-o.w)/2,0);G.at=toPhoto(n,s*n.w/2,0)}
  else if(k==='turn'){const[,x,y]=G.side,a=Math.atan2(g[1]-o.y,g[0]-o.x)-Math.atan2(y,x);n.r=Math.atan2(Math.sin(a),Math.cos(a));G.at=toPhoto(n,0,-n.l/2)}
  else{const i=+k.slice(1),[a,b]=toNail(o,...g);n.p[i]=[clamp(a/o.w,-.9,.9),clamp(b/o.l,-.9,.9)];G.at=toPhoto(n,n.p[i][0]*n.w,n.p[i][1]*n.l)}}
function endPtr(e,lost){if(!pts.delete(e.pointerId))return;if(pinch){if(pts.size<2){pinch=null;G=null}return}
  const g=G;if(!g||g.id!==e.pointerId)return;G=null;
  if(lost){if(g.moved&&g.k!=='pan')hand.nails=JSON.parse(g.before);paint();return}
  const fit=top()==='fit';
  if(!g.moved){const i=hitNail(...g.p0,fit?6:14);
    if(fit){if(i>=0){if(g.k==='pan'||g.k==='move'||i!==sel){adding=false;sel=i;drawFit();zoomTo(nails()[i])}}else if(!missed(g)){addNail(g.p0,g.before);return}}
    else if(i>=0){picked.has(i)?picked.delete(i):picked.add(i);drawWho();markGrid()}
    else if(picked.size){picked.clear();drawWho();markGrid()}
    paint();return}
  if(g.k!=='pan'){keepUndo(g.before);save()}paint()}
cv.addEventListener('pointerup',e=>endPtr(e));cv.addEventListener('pointercancel',e=>endPtr(e,true));
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{if(!im)return;e.preventDefault();const[a,b]=at(e),p=unscr(a,b),z=whole().s,s=clamp(view.s*Math.exp(-e.deltaY*.0015),z*.9,Math.max(z*14,6));view=hold({s,x:a-p[0]*s,y:b-p[1]*s});paint()},{passive:false});
// a tap right beside the nail being fitted was probably meant for a grip, so it doesn't place another nail. Seen small, the next nail can be that close.
function missed(g){const n=nails()[sel];if(!n||adding)return false;const small=n.w*view.s<70;
  if(grips(n).some(q=>{const a=scr(...q.a);return Math.hypot(a[0]-g.s0[0],a[1]-g.s0[1])<(small?15:34)}))return true;
  const[a,b]=toNail(n,...g.p0),p=(small?10:HOFF+24)/view.s;return Math.abs(a)<n.w/2+p&&Math.abs(b)<n.l/2+p}
// a tap puts a ready-made oval there, as big and as turned as the last nail placed
function addNail([x,y],before){if(x<0||y<0||x>hand.w||y>hand.h)return;const L=nails(),pv=L[L.length-1],l=pv?pv.l:Math.min(hand.c?.[4]||hand.w,hand.c?.[5]||hand.h)*.13;
  const n=newNail({x,y,r:pv?pv.r:0,l,w:pv?pv.w:l*.82},pv?.s||'oval');if(pv){n.b=pv.b;n.t=pv.t}else if(pend&&P(pend))n[isTopper(P(pend))?'t':'b']=pend;
  keepUndo(before);L.push(n);sel=L.length-1;adding=edge=false;save();drawFit();paint()}

// ---------- screens ----------
function show(){const t=top();box.hidden=!t;if(!t)return;const ed=t==='paint'||t==='fit',pk=t==='pick',cr=t==='crop';
  $('tyPick').hidden=!pk;$('tyCrop').hidden=!cr;$('tyList').hidden=ed||pk||cr;$('tyEd').hidden=!ed;$('tyFit').hidden=t!=='fit';$('tyPaint').hidden=t!=='paint';$('tyHands').hidden=t!=='paint';$('tyDone').hidden=t!=='fit';$('tyBack').hidden=t==='fit';
  $('tyT').textContent=t==='fit'?'Fit your nails':t==='list'?'Your hands':pk?'Pick the paint':cr?'Crop your photo':'Try it on';$('tyBare').hidden=$('tySave').hidden=t!=='paint';$('tyCut').hidden=t!=='fit';
  cv.setAttribute('aria-label',t==='fit'?'Your hand photo with nail templates. Arrow keys move the selected nail.':'Your hand photo with polish on the nails');
  if(pk){$('tyDone').hidden=$('tyHands').hidden=true;return}
  if(cr){crDraw();return}
  if(!ed){drawList();return}
  $('tyUndo').disabled=!undo.length;if(t==='fit'){comp&&0;drawFit()}else{compose();drawPaint()}paint()}
const push=s=>{stack.push(s);hPush();show()};
// leave the current step; the phone's back button lands here too
function pop(){if(!stack.length)return;const was=stack.pop();hPopped();G=null;pinch=null;pts.clear();
  if(!stack.length){flush();clearTimeout(saveT);box.hidden=true;document.body.style.overflow=back?.ov||'';$('app').inert=false;hand=im=full=comp=null;pend=null;LAY.clear();back?.el?.focus?.({preventScroll:true});back=null;return}
  if(was==='fit'){adding=false;pend=null;view=whole()}const gy=was==='pick'?PK.gy:0;if(was==='pick'){PK.n++;PK.p=null}show();if(gy)$('tyG').scrollTop=gy;if(was==='fit')wide()}
// a phone or tablet opens its own camera app for the second file box; a computer would only show the file window again, so it gets one button
const CAMERA=matchMedia('(any-pointer: coarse)').matches&&/Android|iPhone|iPad|iPod|Mobile|Macintosh/.test(navigator.userAgent);
const addBtns=(cam,pick,pri)=>`<div class="ty-add">${CAMERA?`<button class="big${pri?' pri':''}" data-cam>${cam}</button><button class="big" data-new>${pick}</button>`:`<button class="big${pri?' pri':''}" data-new>${pick}</button>`}</div>`;
// a cropped hand shows only its own part of the photo
const thumb=h=>{if(!h.c)return`<img src="${PH[h.photo]}" alt="">`;const[x,y,w,l,W,H]=h.c,k=92/Math.max(w,l);return`<span class="ty-th" style="width:${w*k}px;height:${l*k}px"><img src="${PH[h.photo]}" alt="" style="width:${W*k}px;height:${H*k}px;left:${-x*k}px;top:${-y*k}px"></span>`};
function drawList(){const hs=hands(),none=!hs.length;$('tyT').textContent=none?'Try it on':'Your hands';
  $('tyList').innerHTML=none?`<p>Add a photo of your hand, fit a template to each nail, and see any polish you own on your own nails.</p><ul><li>Lay your hand flat with your fingers a little apart.</li><li>Use bright, even light, like a window.</li><li>Bare nails or one plain color work best.</li></ul>${addBtns('Take a photo of my hand','Choose a photo',true)}<p style="margin-top:14px">Your photo stays on this phone. It is only copied if you save a backup file.</p>`
  :hs.map(h=>`<div class="ty-hc" data-h="${esc(h.id)}"><button class="go" data-go aria-label="Use ${esc(h.name)}">${PH[h.photo]?thumb(h):''}</button><div class="ty-hd"><input value="${esc(h.name)}" maxlength="40" aria-label="Name of this hand photo"><div class="ty-hb"><button data-go class="pri">Use</button><button data-crop>Crop</button><button data-del>Delete</button></div></div></div>`).join('')+addBtns('Take another photo','Choose another photo')}
$('tyList').addEventListener('click',async e=>{const nb=e.target.closest('[data-new],[data-cam]');if(nb){const f=$('cam'in nb.dataset?'tyCam':'tyFile');f.value='';f.click();return}
  const c=e.target.closest('[data-h]');if(!c)return;const h=hands().find(x=>x.id===c.dataset.h);if(!h)return;
  if(e.target.closest('[data-go]')){if(hand?.id!==h.id)await use(h);if(!hand)return;stack=stack.length>1?stack:['list'];if(stack.length>1)pop();else{stack=['paint'];show()}return}
  if(e.target.closest('[data-crop]')){if(hand?.id!==h.id&&!await use(h))return;if(top()==='list')openCrop();return}
  const d=e.target.closest('[data-del]');if(d){if(!d.dataset.sure){d.dataset.sure=1;d.textContent='Tap again to delete';setTimeout(()=>{if(d.isConnected){delete d.dataset.sure;d.textContent='Delete'}},4000);return}
    if(hand?.id===h.id){clearTimeout(saveT);saveT=0}
    try{await A.db().doc('polishes/'+h.id).delete();await IDB.del(h.photo);URL.revokeObjectURL(PH[h.photo]);delete PH[h.photo]}catch(err){toast('Could not delete it: '+(err?.message||err));return}
    toast(`Deleted ${h.name}.`);if(hand?.id===h.id){hand=im=comp=null;const nx=hands()[0];if(nx)await use(nx)}
    if(!hand&&stack.length>1){stack=['list'];hPopped()}drawList()}});
$('tyList').addEventListener('change',e=>{const c=e.target.closest('[data-h]');if(!c||e.target.tagName!=='INPUT')return;const v=e.target.value.trim(),h=hands().find(x=>x.id===c.dataset.h);if(!h)return;if(!v){e.target.value=h.name;return}if(hand?.id===h.id)hand.name=v;A.db().doc('polishes/'+h.id).update({name:v})});
$('tyFile').onchange=$('tyCam').onchange=async e=>{const f=e.target.files[0];if(!f)return;const btns=$('tyList').querySelectorAll('[data-new],[data-cam]');btns.forEach(b=>b.disabled=true);
  try{const src=await loadImg(f),blob=await shrink(src,1800);URL.revokeObjectURL(src.src);if(!blob)throw new Error('no picture');const id='idb:hand'+Date.now().toString(36);await IDB.put(id,blob);PH[id]=URL.createObjectURL(blob);
    const k=Math.min(1,1800/Math.max(src.naturalWidth,src.naturalHeight)),n=hands().length;flush();
    const h={id:'hand-'+Date.now().toString(36),hand:true,name:n?'My hand '+(n+1):'My hand',photo:id,w:Math.round(src.naturalWidth*k),h:Math.round(src.naturalHeight*k),nails:[],added:Date.now()};
    if(!await use(h))return;save(true);
    if(stack.length>1){stack.pop();hPopped()}else stack=['paint'];openCrop(true)}
  catch(err){console.log('hand photo',err);toast('That photo could not be opened. Try a JPG or PNG.')}finally{btns.forEach(b=>b.disabled=false)}};
// what the rest of this file calls the photo: the whole one, or just the cropped part
let full=null;
function cropIm(i){full=i;const c=hand.c;if(!c){im=i;return}im=document.createElement('canvas');im.width=c[2];im.height=c[3];const k=i.naturalWidth/c[4];im.getContext('2d').drawImage(i,c[0]*k,c[1]*k,c[2]*k,c[3]*k,0,0,c[2],c[3])}
async function use(h){flush();const my=++loadN,u=PH[h.photo];const i=new Image();
  try{if(!u)throw 0;i.src=u;await i.decode()}catch{if(my===loadN)toast(`The photo for ${h.name} is missing from this phone. Delete it and add it again.`);return false}
  if(my!==loadN)return false;hand=JSON.parse(JSON.stringify(h));cropIm(i);hand.used=Date.now();hand.nails??=[];LAY.clear();comp=null;undo=[];picked.clear();sel=0;adding=false;edge=false;readExpo();view=whole();return true}
function startFit(swap){if(swap)stack.pop();adding=!nails().length;edge=false;sel=0;near=false;if(swap){stack.push('fit');show()}else push('fit');view=whole();if(!adding)zoomTo(nails()[0]);paint()}

// ---------- crop ----------
// The stored photo is never cut, so the crop can be changed or undone at any time. Nails keep their place on the hand; ones outside wait in hand.out.
const CR={c:null,fresh:false,g:null};
function openCrop(fresh){const W=hand.c?.[4]||hand.w,H=hand.c?.[5]||hand.h;Object.assign(CR,{c:hand.c?hand.c.slice(0,4):[0,0,W,H],W,H,fresh:!!fresh,g:null});$('tyCrI').src=full.src;$('tyCrU').textContent=fresh?'Next':'Save crop';push('crop')}
const crBox=()=>{const b=$('tyCrB').getBoundingClientRect(),m=14,k=Math.min((b.width-m*2)/CR.W,(b.height-m*2)/CR.H);return{k,x:(b.width-CR.W*k)/2,y:(b.height-CR.H*k)/2,l:b.left,t:b.top}};
function crDraw(){if(top()!=='crop')return;const b=crBox(),[x,y,w,h]=CR.c,put=(e,x,y,w,h)=>Object.assign(e.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});put($('tyCrI'),b.x,b.y,CR.W*b.k,CR.H*b.k);put($('tyCrF'),b.x+x*b.k,b.y+y*b.k,w*b.k,h*b.k);$('tyCrR').disabled=w>=CR.W&&h>=CR.H}
// mx, my: which side moves (-1 left/top, 1 right/bottom, 0 neither); both 0 moves the whole frame
function crMove([x,y,w,h],mx,my,dx,dy){const m=Math.min(CR.W,CR.H)*.15;let a=x,b=y,c=x+w,d=y+h;
  if(!mx&&!my){a=clamp(x+dx,0,CR.W-w);b=clamp(y+dy,0,CR.H-h);c=a+w;d=b+h}
  if(mx<0)a=clamp(x+dx,0,c-m);if(mx>0)c=clamp(c+dx,a+m,CR.W);if(my<0)b=clamp(y+dy,0,d-m);if(my>0)d=clamp(d+dy,b+m,CR.H);CR.c=[a,b,c-a,d-b];crDraw()}
{const b=$('tyCrB');
  b.addEventListener('pointerdown',e=>{if(CR.g||e.button>0||!CR.c)return;const q=crBox(),[x,y,w,h]=CR.c,px=e.clientX-q.l,py=e.clientY-q.t,X0=q.x+x*q.k,Y0=q.y+y*q.k,X1=X0+w*q.k,Y1=Y0+h*q.k;
    if(px<X0-34||px>X1+34||py<Y0-34||py>Y1+34)return;
    // the grab area reaches further outside the frame than inside, so a small frame can still be moved
    const side=(p,a,z)=>{const r=Math.min(30,(z-a)/4);return p<a+r?-1:p>z-r?1:0};try{b.setPointerCapture(e.pointerId)}catch{}
    CR.g={id:e.pointerId,c:[...CR.c],x:e.clientX,y:e.clientY,k:q.k,mx:side(px,X0,X1),my:side(py,Y0,Y1)}});
  b.addEventListener('pointermove',e=>{const g=CR.g;if(g?.id===e.pointerId)crMove(g.c,g.mx,g.my,(e.clientX-g.x)/g.k,(e.clientY-g.y)/g.k)});
  const end=e=>{if(CR.g?.id===e.pointerId)CR.g=null};b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);new ResizeObserver(crDraw).observe(b)}
$('tyCrR').onclick=()=>{CR.c=[0,0,CR.W,CR.H];crDraw()};
$('tyCrU').onclick=()=>{if(top()!=='crop')return;const o=hand.c||[0,0],[x,y,w,h]=CR.c.map(Math.round),all=w>=CR.W&&h>=CR.H;
  if(x!==o[0]||y!==o[1]||w!==hand.w||h!==hand.h){const L=[...nails(),...(hand.out||[])].map(n=>({...n,x:n.x+o[0]-x,y:n.y+o[1]-y})),inside=n=>n.x>=0&&n.y>=0&&n.x<=w&&n.y<=h;
    hand.nails=L.filter(inside);hand.out=L.filter(n=>!inside(n));if(!hand.out.length)delete hand.out;hand.w=w;hand.h=h;if(all)delete hand.c;else hand.c=[x,y,w,h,CR.W,CR.H];
    cropIm(full);LAY.clear();comp=null;undo=[];picked.clear();sel=0;readExpo();save(true)}
  if(CR.fresh){startFit(true);return}
  near=false;adding=!nails().length;edge=false;const was=stack[stack.length-2];pop();view=whole();if(was==='list')drawList();paint()};
$('tyCut').onclick=()=>openCrop();

// ---------- fit panel ----------
function drawFit(){const L=nails(),n=L[sel];
  $('tyHint').textContent=!L.length?'Tap the middle of each nail to put an oval on it. Use two fingers to zoom.':adding||!n?`${L.length} placed. Tap the middle of the next nail.`:edge?'Drag any dot until the outline sits on the edge of your nail. The round arrow turns it.':'Pull an arrow to move that edge. The round arrow turns the nail. Tap another nail to add it.';
  $('tyCap').hidden=true;
  $('tyNails').innerHTML=L.map((_,i)=>`<button data-n="${i}" aria-pressed="${!adding&&i===sel}" aria-label="Nail ${i+1}">${i+1}</button>`).join('')+`<button data-add aria-pressed="${adding}">+ Add nail</button>`;
  // with no nail picked the rows stay, dimmed, so the photo doesn't jump between taps
  const off=adding||!n?' disabled':'';
  const sx=$('tyShp').scrollLeft;$('tyShp').innerHTML=Object.keys(SH).map(k=>`<button data-s="${k}" aria-pressed="${!off&&n.s===k}"${off}>${shapeIcon(k)}${SH[k][0]}</button>`).join('');$('tyShp').scrollLeft=sx;
  $('tyTools').innerHTML=`<button data-e aria-pressed="${edge}"${off}>Shape the edge</button>${L.length>1&&!off?'<button data-all>Same shape on all</button>':''}<button data-del${off}>Remove nail</button>`}
$('tyFit').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const L=nails(),n=L[sel],d=b.dataset;
  if(d.n!=null){adding=false;sel=+d.n;drawFit();zoomTo(L[sel])}
  else if('add'in d){adding=!adding;edge=false;if(adding)wide();else if(n)zoomTo(n);drawFit()}
  else if(d.s){keepUndo();setShape(n,d.s);save();drawFit()}
  else if('e'in d){edge=!edge;drawFit()}
  else if('all'in d){keepUndo();L.forEach(m=>{if(m!==n){m.p=n.p.map(a=>[...a]);m.k=[...n.k];m.s=n.s}});save();wide()}
  else if('del'in d){keepUndo();L.splice(sel,1);LAY.clear();sel=Math.max(0,Math.min(sel,L.length-1));adding=!L.length;save();drawFit();if(L[sel])zoomTo(L[sel]);else wide()}
  paint()});

// ---------- paint panel ----------
const targets=()=>picked.size?[...picked].filter(i=>nails()[i]):nails().map((_,i)=>i);
function drawWho(){const n=nails().length,k=picked.size;$('tyWho').innerHTML=!n?'<button data-fit class="pri">Place your nails</button>':`<button data-all aria-pressed="true"${k?` aria-label="${k} picked. Go back to painting all nails">${k} nail${k>1?'s':''} ×`:'>All nails'}</button><button data-l="b" aria-pressed="${layer==='b'}">Color</button><button data-l="t" aria-pressed="${layer==='t'}">Topper</button><button data-fit>Fit nails</button><button data-clear>Clear all</button>`;caption()}
function caption(){const L=nails(),names=[...new Set(targets().flatMap(i=>[P(L[i].b)?.name,P(L[i].t)?.name]).filter(Boolean))];const c=$('tyCap'),x=$('tyWho').querySelector('[data-clear]');c.hidden=false;if(x)x.disabled=!L.some(n=>n.b||n.t);
  c.textContent=!L.length?'No nails placed yet':names.length?names.slice(0,4).join(', ')+(names.length>4?` and ${names.length-4} more`:''):'Pick a polish below. Tap a nail to paint only that one.';
  const s=srcFor();$('tySrc').hidden=!s||top()!=='paint';if(s)$('tySrc').lastElementChild.textContent=(s.paint?'Change paint spot':'Pick paint from photo')}
// the polish whose paint can be picked: the one just used, else the first one on the nails being painted
let last=null;
const srcFor=()=>{const L=nails(),T=targets().map(i=>L[i]),ids=T.map(n=>n[layer]).filter(Boolean),any=T.flatMap(n=>[n.b,n.t]).filter(Boolean);const id=ids.includes(last)?last:ids.find(P)||any.find(P);return id?P(id):null};
function choices(){const on=new Set(nails().map(n=>n[layer]).filter(Boolean)),s=q.trim().toLowerCase();let L=A.all().filter(p=>layer==='t'?isTopper(p):!isTopper(p)&&!fins(p).includes('base'));
  if(fam!=='all')L=L.filter(p=>fams(p).includes(fam));if(s)L=L.filter(p=>(p.name+' '+p.brand+' '+fins(p).join(' ')).toLowerCase().includes(s));
  L.sort((a,b)=>a.name.localeCompare(b.name));const base=layer==='t'&&!s&&fam==='all'&&P(nails()[targets()[0]]?.b),best=base?bestToppers(base,6):[],first=[...L.filter(p=>on.has(p.id)),...best.filter(p=>!on.has(p.id))];
  return[...first,...L.filter(p=>!first.includes(p))]}
function drawGrid(){const L=choices();$('tyG').innerHTML=`<button data-p="" aria-label="${layer==='t'?'No topper':'Bare nail'}"><span class="ty-pi">×</span><small>${layer==='t'?'No topper':'Bare'}</small></button>`+(L.map((p,i)=>`<button data-p="${esc(p.id)}" aria-label="${esc(p.name+', '+p.brand)}"><span class="ty-pi">${art(p,'ty'+i)}</span><small>${esc(p.name)}</small></button>`).join('')||`<p>${q||fam!=='all'?'No matches.':layer==='t'?'You have no toppers yet.':'No polishes yet.'}</p>`);$('tyG').scrollTop=0;markGrid()}
function markGrid(){const L=nails(),on=new Set(targets().map(i=>L[i][layer]||''));$('tyG').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',L.length>0&&on.has(b.dataset.p)))}
function drawFam(){const has=new Set(A.all().flatMap(fams));$('tyFam').innerHTML=`<button data-find aria-label="Search your polishes">${ico('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>')}</button>`+FAM.filter(f=>has.has(f[0])).map(([k,l,c])=>`<button data-f="${k}" style="background:${c}" aria-pressed="${fam===k}" aria-label="${esc(l)}" title="${esc(l)}"></button>`).join('')}
function drawPaint(){drawWho();drawFam();drawGrid()}
// the search button opens into a search bar in place of the color dots
function search(on){const was=q;q='';$('tyQ').value='';$('tyQR').hidden=!on;$('tyFam').hidden=on;if(on){if(fam!=='all'){fam='all';drawFam();drawGrid()}$('tyQ').focus()}else if(was)drawGrid()}
// takes the polish off every nail; the nails stay where they are
function clearAll(){keepUndo();nails().forEach(n=>{n.b=n.t=null});last=null;compose();save();markGrid();caption();paint()}
function apply(id,quiet){const T=targets();if(!nails().length){if(!quiet)toast('Place your nails first.');return}keepUndo();last=id||null;T.forEach(i=>nails()[i][layer]=id||null);compose();save();markGrid();caption();paint()}
$('tyPaint').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('fit'in d){startFit();return}
  if('clear'in d){clearAll();return}
  if('find'in d){search(true);return}
  if(b.id==='tyQX'){search(false);return}
  if('all'in d){picked.clear();drawWho();markGrid();paint();return}
  if(d.l){layer=d.l;fam='all';search(false);drawPaint();return}
  if(d.f){const x=$('tyFam').scrollLeft;fam=fam===d.f?'all':d.f;drawFam();$('tyFam').scrollLeft=x;drawGrid();return}
  if('p'in d)apply(d.p)});

// ---------- pick the paint from a photo ----------
const PK={p:null,n:0,gy:0,s:null,im:null,sm:null,q:null,man:0,off:null,raf:0};
$('tySrc').onclick=async()=>{const p=srcFor();if(!p)return;const my=++PK.n;$('toast').classList.remove('on');$('tySrc').disabled=true;let l=[];try{l=await A.pics(p)}catch(e){console.log('photos',e)}$('tySrc').disabled=false;
  if(my!==PK.n||top()!=='paint')return;if(!l.length){toast('This polish has no photo to pick from.');return}
  Object.assign(PK,{p,gy:$('tyG').scrollTop,man:0,q:null});$('tyPkR').hidden=!p.paint;$('tyPkT').hidden=l.length<2;
  $('tyPkT').innerHTML=l.map((s,i)=>`<button data-s="${esc(s)}" aria-label="Photo ${i+1}"><img src="${esc(A.psrc(s))}" alt=""></button>`).join('');push('pick');
  pkPhoto(p.paint&&l.includes(p.paint.s)?p.paint.s:l.includes(p.img2)&&!p.photo?p.img2:l[0],p.paint)};
function pkPhoto(s,q){Object.assign(PK,{s,im:null,sm:null,q:null,man:0});$('tyPkT').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===s));$('tyPkI').src=A.psrc(s);$('tyPkI').alt=PK.p.name;pkDraw();const my=PK.n;
  photoOf(s).then(i=>{if(my!==PK.n||PK.s!==s)return;const k=Math.min(1,200/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));
    const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);PK.sm=x.getImageData(0,0,c.width,c.height);PK.im=i;if(q&&q.s===s){PK.q={...q};PK.man=q.r}pkDraw()},()=>{if(my===PK.n&&PK.s===s)toast('That photo could not be opened. Check your internet connection.')})}
// where the photo sits inside its box
const pkBox=()=>{const b=$('tyPkB').getBoundingClientRect(),W=PK.im.naturalWidth,H=PK.im.naturalHeight,k=Math.min(b.width/W,b.height/H);return{l:b.left+(b.width-W*k)/2,t:b.top+(b.height-H*k)/2,w:W*k,h:H*k,ox:(b.width-W*k)/2,oy:(b.height-H*k)/2}};
function pkPut(u,v,fresh){const s=PK.sm;u=clamp(u,0,1);v=clamp(v,0,1);
  // the nail around the tap sets how big the sparkle is on your own nail; the circle starts at about half of it
  const n=fresh||!PK.q?A.fit(s.data,s.width,s.height,u*(s.width-1),v*(s.height-1)):PK.q.n,r=PK.man||(fresh||!PK.q?clamp(n*.5,.02,.1):PK.q.r);PK.q={s:PK.s,x:+u.toFixed(4),y:+v.toFixed(4),r:+r.toFixed(4),n:+n.toFixed(4)};pkSoon()}
const pkSoon=()=>{if(!PK.raf)PK.raf=requestAnimationFrame(()=>{PK.raf=0;pkDraw()})};
function pkDraw(){if(top()!=='pick'||!PK.p)return;const q=PK.im&&PK.q,d=$('tyPkD'),c=$('tyPkN'),x=c.getContext('2d');$('tyPkH').textContent=q?'Drag the circle to a spot you like. The nail below shows the paint.':'Tap the polish in the photo. What is inside the circle becomes the paint.';
  d.hidden=!q;$('tyPkZ').disabled=!q;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,120,156);const t=q?makePaint(PK.im,q):null;$('tyPkU').disabled=!t;c.style.opacity=t?1:.25;
  const n={x:60,y:78,r:0,...newNail({w:96,l:144},'round')},path=nailPath(n);
  if(q){const b=pkBox(),D=2*q.r*Math.min(b.w,b.h);d.style.left=b.ox+q.x*b.w+'px';d.style.top=b.oy+q.y*b.h+'px';d.style.width=d.style.height=Math.max(12,D)+'px';$('tyPkZ').value=q.r*100}
  x.save();x.clip(path);if(t){x.translate(12,6);x.scale(.96,.96);const g=curve(n.p,n.k,n.w,n.l);x.drawImage(rounded(y=>photoCoat(y,t,seed(PK.p.id),150,false),150,2,halfWidth(g,extents(g)),0),0,0,100,150)}else{x.fillStyle='#999';x.fillRect(0,0,120,156)}x.restore()}
{const b=$('tyPkB');let on=null,at0=null;
  const uv=e=>{const a=pkBox();return[(e.clientX-a.l)/a.w,(e.clientY-a.t)/a.h,a]};
  b.addEventListener('pointerdown',e=>{if(!PK.im||on!=null||e.button>0)return;on=e.pointerId;try{b.setPointerCapture(on)}catch{}const[u,v,a]=uv(e),q=PK.q;
    // grabbing the circle moves it without jumping under the finger; a tap elsewhere puts it there
    const near=q&&Math.hypot((u-q.x)*a.w,(v-q.y)*a.h)<Math.max(30,q.r*Math.min(a.w,a.h)+14);at0=near?[q.x-u,q.y-v]:[0,0];if(!near)pkPut(u,v,true)});
  b.addEventListener('pointermove',e=>{if(on!==e.pointerId||!PK.im)return;const[u,v]=uv(e);pkPut(u+at0[0],v+at0[1])});
  const end=e=>{if(on===e.pointerId)on=null};b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);new ResizeObserver(()=>{if(top()==='pick')pkDraw()}).observe(b)}
$('tyPkT').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.s!==PK.s)pkPhoto(b.dataset.s)};
$('tyPkZ').oninput=e=>{if(!PK.q)return;PK.man=e.target.value/100;PK.q.r=PK.man;pkSoon()};
async function setPaint(p,q){const was=p.paint||null,put=v=>A.db().doc('polishes/'+p.id).update({paint:v});try{await put(q)}catch(e){toast('Could not save: '+(e?.message||e));return}
  if(q)try{TILES.set(JSON.stringify(q),makePaint(await photoOf(q.s),q)||{})}catch{}
  const re=()=>{if(top()==='paint'){compose();caption();paint()}};if(top()==='pick')pop();re();
  toast(q?'New paint saved.':'Usual paint is back.',async()=>{await put(was);setTimeout(re,0)})}
$('tyPkU').onclick=()=>{if(PK.p&&PK.q)setPaint(PK.p,PK.q)};$('tyPkR').onclick=()=>{if(PK.p)setPaint(PK.p,null)};
$('tyQ').oninput=()=>{q=$('tyQ').value;drawGrid()};
$('tyQ').onkeydown=e=>{if(e.key==='Enter')$('tyQ').blur();else if(e.key==='Escape'){e.stopPropagation();e.preventDefault();search(false);$('tyFam').querySelector('[data-find]')?.focus()}};
$('tyUndo').onclick=()=>{if(!undo.length)return;hand.nails=JSON.parse(undo.pop());LAY.clear();sel=Math.min(sel,Math.max(0,nails().length-1));picked=new Set([...picked].filter(i=>nails()[i]));if(!nails().length&&top()==='fit')adding=true;save();$('tyUndo').disabled=!undo.length;if(top()==='fit')drawFit();else{compose();drawWho();markGrid()}paint()};
$('tyFull').onclick=()=>wide();
{const b=$('tyBare'),set=v=>{if(bare!==v){bare=v;paint()}};b.addEventListener('pointerdown',e=>{try{b.setPointerCapture(e.pointerId)}catch{}set(true)});['pointerup','pointercancel','blur'].forEach(k=>b.addEventListener(k,()=>set(false)));b.addEventListener('contextmenu',e=>e.preventDefault());
  b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();set(true)}});b.addEventListener('keyup',()=>set(false))}
$('tySave').onclick=()=>{if(!nails().length||!comp)return;comp.toBlob(async b=>{if(!b){toast('Could not save the picture.');return}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='varnish-vault-try-on-'+new Date().toISOString().slice(0,10)+'.jpg';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);toast('Picture saved to your downloads.')},'image/jpeg',.93)};
$('tyBack').onclick=()=>pop();$('tyDone').onclick=()=>pop();$('tyHands').onclick=()=>{flush();push('list')};
addEventListener('keydown',e=>{if(box.hidden)return;if(e.key==='Escape'&&e.target!==$('tyQ')){e.preventDefault();e.stopImmediatePropagation();pop();return}
  const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!m)return;e.stopImmediatePropagation();if(top()==='crop'){if(document.activeElement===$('tyCrB')){e.preventDefault();const k=Math.min(CR.W,CR.H)*.02;crMove(CR.c,e.shiftKey?Math.abs(m[0]):0,e.shiftKey?Math.abs(m[1]):0,m[0]*k,m[1]*k)}return}if(top()==='pick'){if(document.activeElement===$('tyPkB')&&PK.im){e.preventDefault();const k=e.shiftKey?.03:.005,o=PK.q||{x:.5,y:.5};pkPut(o.x+m[0]*k,o.y+m[1]*k)}return}const n=nails()[sel];
  if(top()==='fit'&&document.activeElement===cv&&n){e.preventDefault();if(!e.repeat)keepUndo();const k=(e.shiftKey?8:1.5)/view.s;n.x=clamp(n.x+m[0]*k,0,hand.w);n.y=clamp(n.y+m[1]*k,0,hand.h);save();paint()}},true);

return{on:()=>stack.length>0,pop,
  // a polish photo was just read, so its real colors are known now
  look(id){if(top()==='paint'&&nails().some(n=>n.b===id||n.t===id)){compose();paint()}},
  async open(id){if(stack.length)return;back={el:document.activeElement,ov:document.body.style.overflow};fam='all';search(false);layer=id&&P(id)&&isTopper(P(id))?'t':'b';pend=id||null;
    const h=hands()[0];stack=['list'];hPush();document.body.style.overflow='hidden';$('app').inert=true;box.hidden=false;
    if(h&&await use(h)&&stack.length===1){stack=['paint'];$('tyEd').hidden=false;show();view=whole();if(id){if(nails().length){pend=null;apply(id,true);drawGrid()}else startFit()}paint()}
    else if(stack.length)show();
    setTimeout(()=>$('tyBack').focus({preventScroll:true}),50)}};
};
