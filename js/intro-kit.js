/* ================= the X-Ray intro's engine =================
   From the shared intro kit in the hvac-bench-art repo (intro-kit/starter/intro.js, shared/helpers.js and shared/mix.js, Charging v9.49).
   It is wrapped in one function because the kit's helpers share names with the game's ($, esc, T, ez, lerp, click) but don't all work the same way.
   Evacuation's additions to the kit: a canvas a scene can paint on (S.paint, #rgas and its key #rkey), stops with choices (#rctl),
   room for the buttons and the key on a phone (small, low), and at(t) for checks.
   js/intro.js holds the scene: the stops, the captions and the pictures. */
const IK=(()=>{
/* ---------- sound: the game's own switch and audio, plus the intro's click ---------- */
let SNDM='on';const audio=()=>wake(),setSnd=()=>document.getElementById('snd').click();
function click(){if(!AC||!sound)return;try{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=1800;g.gain.value=.05;g.gain.setTargetAtTime(0,AC.currentTime,.015);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+.08)}catch(e){}}
/* ---------- small helpers ---------- */
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
/* one SVG label */
const T=(x,y,t,s=13,w=600,an='middle',c='#1C2023')=>`<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" text-anchor="${an}" fill="${c}" font-family="Barlow,system-ui,sans-serif">${esc(t)}</text>`;
/* a path you can walk: xP([[x,y],...]) measures it, xAt(path, 0 to 1) is a point on it, xCut(path, from, to) is a piece of it */
function xP(pts){const c=[0];for(let i=1;i<pts.length;i++)c.push(c[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,c,L:c[c.length-1]}}
function xAt(P,f){const s=clamp(f,0,1)*P.L;let i=1;while(i<P.c.length-1&&P.c[i]<s)i++;const a=P.pts[i-1],b=P.pts[i],t=(s-P.c[i-1])/((P.c[i]-P.c[i-1])||1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function xCut(P,f0,f1){if(f1-f0<1e-4)return null;const o=[xAt(P,f0)];for(let i=0;i<P.pts.length;i++){const s=P.c[i]/P.L;if(s>f0&&s<f1)o.push(P.pts[i])}o.push(xAt(P,f1));return o}
const xpl=pts=>pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
/* put a layer's markup on the page only when it changed */
function layerSet(el,s){if(!el||el._s===s)return false;el._s=s;el.innerHTML=mPhase(s);return true}
/* ================= the refrigerant's look: shared by the X-Ray and the cycle intro (v9.48) =================
   A pipe's contents change gradually from vapor to liquid (condenser) or liquid to vapor (evaporator). Vapor is a dark hollow
   tube with white specks, liquid is solid, and in between the liquid lies in the bottom of the pipe and its level rises or falls.
   Color means temperature (Bryan, 2026-12-23), and the high side stays red like the gauges: deep red discharge, one medium red
   while condensing, lighter red once subcooled. Blue while boiling, pale blue once superheated. The color holds still through a
   change of state; liquid and vapor are told apart by fill. */
const MIXK={hi:{v:'#980a17',m:'#dc2b25',l:'#ff6852',s:.6},lo:{v:'#c9f1ff',m:'#1f6fd1',l:'#1f6fd1',s:.72},core:'#0d1620'};
const hexMix=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
const sst=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)};
/* @n@ = where a running animation of n tenths of a second is right now, so a redraw doesn't make it jump */
const mPhase=s=>{const t=performance.now()/1000;return s.replace(/@(\d+)@/g,(_,n)=>(-(t%(n/10))).toFixed(3))};
const mDash={6:['mb6',5],10:['mb10',8],15:['mb15',12]};
const mPts=p=>p.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ');
/* moving specks: P = points as text, p = how far apart, len = dash length (0 gives round dots) */
const mRun=(P,w,c,p,len,o)=>w<.12||o<.02?'':`<polyline points="${P}" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke="${c}" stroke-width="${w.toFixed(2)}" stroke-dasharray="${len.toFixed(1)} ${(p-len).toFixed(1)}" opacity="${o.toFixed(2)}" class="${mDash[p][0]}" style="animation-delay:@${mDash[p][1]}@s"/>`;
const mLine=(P,w,c,o,cap)=>w<.12||o<.02?'':`<polyline points="${P}" fill="none" stroke-linejoin="round" stroke-linecap="${cap||'round'}" stroke="${c}" stroke-width="${w.toFixed(2)}" opacity="${o.toFixed(2)}"/>`;
const VW=2.8;/* both walls together, the same on every pipe so the discharge line runs into the coil without a step */
/* the dark hollow of a vapor tube, tinted with its own color so its temperature shows. It fades in by mixing its color, so pieces can overlap at the joints without a seam */
const mHol=(c,v)=>hexMix(c,hexMix(MIXK.core,c,.27),v),mCore=(P,w,c,v)=>v<.02?'':mLine(P,w,mHol(c,v),1);
/* a pipe as evenly spaced points with a smoothed sideways direction: [x, y, nx, ny] */
function mEven(P){if(P._e)return P._e;const n=Math.max(2,Math.round(P.L/2)),a=[];for(let i=0;i<=n;i++)a.push(xAt(P,i/n));
 P._e=a.map((p,i)=>{const b=a[Math.max(0,i-2)],c=a[Math.min(n,i+2)],x=c[0]-b[0],y=c[1]-b[1],l=Math.hypot(x,y)||1;return[p[0],p[1],-y/l,x/l]});return P._e}
const mAt=(E,f)=>{const n=E.length-1,u=clamp(f,0,1)*n,i=Math.min(n-1,Math.floor(u)),k=u-i,a=E[i],b=E[i+1];return a.map((v,j)=>v+(b[j]-v)*k)};
/* ---------- a whole pipe for the X-Ray: few pieces, so a phone has little to move ----------
   S = its zones in order: {a, b: from and to (shares of the pipe), x, y: quality at each end (1 = all vapor, 0 = all liquid), c, d: color at each end}.
   Returns layers, back to front: walls, hollow, liquid, its surface, specks. Several pipes can share one set, so no wall crosses a joint. */
const mLay=()=>['','','','',''],mOut=L=>L.join('');
function mPipe(L,P,w,S){S=S.filter(s=>s.b-s.a>1e-4);const E=mEven(P),n=E.length-1,I=w-VW,Q=f=>{const s=S.find(s=>f<=s.b)||S[S.length-1];return clamp(s.x+(s.y-s.x)*clamp((f-s.a)/(s.b-s.a),0,1),0,1)};
 const cut=(a,b)=>{const p=xCut(P,a,b);return p&&p.length>1?mPts(p):''};
 for(const s of S){const len=(s.b-s.a)*P.L,k=s.c===s.d?1:clamp(Math.ceil(len/24),2,14);
  for(let i=0;i<k;i++){const a=s.a+(s.b-s.a)*i/k,b=s.a+(s.b-s.a)*(i+1)/k,c=k>1?hexMix(s.c,s.d,(i+.5)/k):s.c,T=cut(a,b);if(!T)continue;L[0]+=mLine(T,w,c,1);if(s.x===1&&s.y===1)L[1]+=mCore(T,I,c,.92)}
  if(s.x===1&&s.y===1||s.x===0&&s.y===0)continue;
  /* the hollow fades out over the last of the vapor */
  const at=x=>s.y===s.x?s.a:s.a+(s.b-s.a)*clamp((x-s.x)/(s.y-s.x),0,1),B=s.x===s.y?[s.a,s.b]:[...new Set([s.a,...[0,.02,.04,.06,.08,.1,.12].map(at),s.b])].sort((p,q)=>p-q);
  for(let i=1;i<B.length;i++){const T=cut(B[i-1],B[i]);if(T)L[1]+=mCore(T,I,s.c,.92*sst(0,.12,Q((B[i-1]+B[i])/2)))}
  /* the liquid: one shape from end to end. It lies along the bottom, and passes through the middle in the bends */
  const up=[],dn=[],i0=Math.ceil(s.a*n+1e-6),i1=Math.floor(s.b*n-1e-6),F=[s.a];for(let i=i0;i<=i1;i++){const e=E[i],p=E[i-1],q=E[i+1];if(!p||!q||Math.abs(e[2]-p[2])+Math.abs(e[3]-p[3])+Math.abs(e[2]-q[2])+Math.abs(e[3]-q[3])>.002)F.push(i/n)}F.push(s.b);
  let sf=[];const end=()=>{if(sf.length>1)L[3]+=mLine(mPts(sf),.9,'#fff',.95,'butt');sf=[]};
  for(const f of F){const g=mAt(E,f),x=Q(f),h=I*(1-x),e=(I-h)/2*g[3],y=k=>[g[0]+g[2]*k,g[1]+g[3]*k];up.push(y(e-h/2));dn.push(y(e+h/2));
   if(Math.abs(g[3])>.85&&x>.05&&x<.97)sf.push(y(Math.sign(g[3])*(I/2-h)));else end()}
  end();L[2]+=`<polygon points="${mPts(up.concat(dn.reverse()))}" fill="${s.c}"/>`}
 /* specks: bigger where there is more vapor. Pieces start on whole steps, so the motion runs on across the joints */
 const runs=(st,cls,draw)=>{const m=Math.ceil(P.L/st);let r=null;const flush=()=>{if(r&&r.k)draw(r.k,r.a*st/P.L,Math.min(1,r.b*st/P.L));r=null};for(let i=0;i<m;i++){const f=Math.min(1,(i+.5)*st/P.L),k=f>S[S.length-1].b||f<S[0].a?0:cls(Q(f));if(r&&r.k===k)r.b=i+1;else{flush();r={k,a:i,b:i+1}}}flush()};
 const along=(a,b,off)=>{const i0=Math.ceil(a*n+1e-6),i1=Math.floor(b*n-1e-6),F=[a];for(let i=i0;i<=i1;i++){const e=E[i],p=E[i-1],q=E[i+1];if(!p||!q||Math.abs(e[2]-p[2])+Math.abs(e[3]-p[3])+Math.abs(e[2]-q[2])+Math.abs(e[3]-q[3])>.002)F.push(i/n)}F.push(b);
  return mPts(F.map(f=>{const g=mAt(E,f),k=off(g,I*(1-Q(f)));return[g[0]+g[2]*k,g[1]+g[3]*k]}))};
 const big=Math.min(2.6,(w-3)*.6),SK=[0,.14,.24,.34,.44,1];
 runs(10,x=>x<.1?0:x<.19?1:x<.29?2:x<.39?3:x<.5?4:5,(k,a,b)=>L[4]+=mRun(along(a,b,(g,h)=>-h/2*g[3]),k===5?big:big*sst(.04,.55,SK[k]),'#fff',10,0,k===1?.6:1));
 runs(30,x=>x>.9||x<.03?0:x>.6?1:2,(k,a,b)=>L[4]+=mRun(along(a,b,(g,h)=>(I-h)/2*g[3]),k===1?.8:1.3,'#fff',15,0,.35))}

/* ---------- pieces a scene can use ---------- */
const lerp=(a,b,k)=>a+(b-a)*k,
 ph=(t,a,b)=>clamp((t-a)/(b-a),0,1),/* how far t is from a to b, 0 to 1 */
 ez=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,es=k=>k*k*(3-2*k);/* ease: camera moves, and fades */
/* give a pipe its own colors: withC(f => quality, f => color). f runs 0 to 1 along the pipe, quality is 1 for all vapor and 0 for all liquid */
const withC=(q,col)=>Object.assign(q,{col});
const mixB=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
/* a camera that rides a pipe: a box w wide, centered near a point f along P */
const AR=(P,f,w)=>{let x=0,y=0;for(let i=-4;i<=4;i++){const p=xAt(P,f+i*28/P.L);x+=p[0]/9;y+=p[1]/9}return[x-w/2,y-w*.38,x+w/2,y+w*.38]};
/* a dark label with yellow words, centered on x */
const tag=(x,y,t,o=1,fs=32,c='#ffd23f')=>{const w=t.length*fs*.53+18;return`<g opacity="${o.toFixed(2)}"><rect x="${(x-w/2).toFixed(1)}" y="${(y-fs*.88).toFixed(1)}" width="${w.toFixed(1)}" height="${(fs*1.28).toFixed(1)}" rx="${(fs*.24).toFixed(1)}" fill="#1C2023"/>${T(x,y+fs*.12,t,fs,700,'middle',c)}</g>`};
const mCol=(K,x)=>x>.5?hexMix(K.m,K.v,sst(K.s,1,x)):hexMix(K.l,K.m,sst(0,.4,x));
/* a pipe that can grow: from f0 to f1 along P, w wide. K = MIXK.hi (red) or MIXK.lo (blue). q(f) = quality; withC adds the color.
   Liquid lies in the bottom of the pipe and its level changes smoothly along the way. Returns SVG text for all, or lit. */
function mPool(P,f0,f1,w,K,q){if(!(f1-f0>1e-4))return'';const E=mEven(P),n=E.length-1,st=30/P.L,I=w-VW,L=[[],[],[],[],[],[]],M=P._m&&P._m.size<3000?P._m:P._m=new Map;/* finished slices are kept, so a growing pipe only works out its last piece */
 const at=f=>{const u=clamp(f,0,1)*n,i=Math.min(n-1,Math.floor(u)),k=u-i,a=E[i],b=E[i+1];return a.map((v,j)=>v+(b[j]-v)*k)};
 for(let i=Math.floor(f0/st+1e-6);i*st<f1-1e-6;i++){const a=Math.max(f0,i*st),b=Math.min(f1,(i+1)*st),x=clamp(q((i+.5)*st),0,1),c=q.col?q.col((i+.5)*st):mCol(K,x),whole=a===i*st&&b===(i+1)*st,key=whole?i+'|'+w+K.v+x.toFixed(4)+clamp(q(a),0,1).toFixed(3)+c:'',hit=whole&&M.get(key);if(hit){hit.forEach((h,j)=>h&&L[j].push(h));continue}
  const was=L.map(l=>l.length),o=.3/P.L,m=Math.max(2,Math.ceil((b-a)*P.L/2)),up=[],dn=[],mid=[],gas=[];let sf=[];const S=[];
  for(let j=0;j<=m;j++){const f=a-o+(b-a+2*o)*j/m,g=at(f),h=I*(1-clamp(q(f),0,1)),e=(I-h)/2*g[3],y=k=>[g[0]+g[2]*k,g[1]+g[3]*k];up.push(y(e-h/2));dn.push(y(e+h/2));mid.push(y(e));gas.push(y(-h/2*g[3]));
   if(Math.abs(g[3])>.85)sf.push(y(Math.sign(g[3])*(I/2-h)));else{if(sf.length>1)S.push(sf);sf=[]}}
  if(sf.length>1)S.push(sf);const C=mPts(xCut(P,a,b)||gas),liq=c,h=I*(1-x);
  L[0].push(mLine(C,w,c,1));L[1].push(mCore(C,I,c,.92*sst(0,.12,x)));if(h>.05)L[2].push(`<polygon points="${mPts(up.concat(dn.reverse()))}" fill="${liq}"/>`);
  L[3].push(mRun(mPts(gas),Math.min(2.6,(w-3)*.6)*sst(.08,.55,x),'#fff',10,0,sst(.08,.3,x)));
  if(h>.3)S.forEach(z=>L[4].push(mLine(mPts(z),.9,'#fff',.95*sst(0,.1,1-x)*sst(0,.1,x),'butt')));
  L[5].push(mRun(mPts(mid),Math.min(1.3,h*.3),'#fff',15,0,.4*sst(.05,.3,1-x)*sst(0,.1,x)));if(whole)M.set(key,L.map((l,j)=>l.slice(was[j]).join('')))}
 return L.map(a=>a.join('')).join('')}
/* a gauge for the side panel. o: {v: value now, text: its label, color, frac: v => 0 (bottom) to 1 (top), ticks: [[v, label], ...], marks: [[v, 'words', color], ...]}
   For microns, make frac a log scale. */
function column(W,H,o){const big=W>170,x=big?74:54,top=16,bot=H-34,y=v=>bot-clamp(o.frac(v),0,1)*(bot-top),fs=big?15:13,tx=(X,Y,t,s,w,c,a)=>`<text x="${X}" y="${Y.toFixed(1)}" font-size="${s}" font-weight="${w}" fill="${c}" text-anchor="${a||'start'}" font-family="Barlow,system-ui,sans-serif">${esc(t)}</text>`;let s='';
 for(const[v,l]of o.ticks||[])s+=`<path d="M${x-12} ${y(v).toFixed(1)}h5" stroke="#7d8890" stroke-width="1.5"/>`+tx(x-15,y(v)+4,l,big?13:11,500,'#a3abb1','end');
 s+=`<rect x="${x-7}" y="${top-8}" width="14" height="${bot-top+16}" rx="7" fill="#0d1317" stroke="#c3c9cd" stroke-width="1.6"/><circle cx="${x}" cy="${bot+14}" r="13" fill="${o.color}" stroke="#c3c9cd" stroke-width="1.6"/><rect x="${x-4}" y="${y(o.v).toFixed(1)}" width="8" height="${(bot+10-y(o.v)).toFixed(1)}" fill="${o.color}"/>`;
 let show=true;for(const[v,l,c]of o.marks||[]){const Y=y(v);s+=`<path d="M${x-10} ${Y.toFixed(1)}H${W-4}" stroke="${c}" stroke-width="2.4" stroke-dasharray="6 4"/>`+tx(x+13,Y-6,l,fs,600,c);if(Math.abs(y(o.v)-Y)<fs*2)show=false}
 if(show)s+=tx(x+12,clamp(y(o.v),top+4,bot)+6,o.text,fs+4,800,'#fff');return s}
/* the small pipe sample at the top of the side panel. quality 1 = vapor, 0 = liquid, between = a mix */
const sample=(quality,color,K=MIXK.hi)=>`<svg viewBox="0 0 64 16" aria-hidden="true"><g transform="scale(1.45) translate(0 1.4)">${mPool(xP([[3,4],[41,4]]),0,1,6,K,withC(()=>quality,()=>color))}</g></svg>`;

function makeIntro(S){
const el=i=>document.getElementById(i),RM=matchMedia('(prefers-reduced-motion: reduce)').matches,N=S.stops.length,TEASE=N+1;
/* ---------- the picture, plain and through X-Ray film. The film is worked out on every color once, so a phone has no filter to run ---------- */
const film=s=>s.replace(/url\(#(\w+)\)/g,'url(@f_$1)').replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi,(_,h)=>{if(h.length===3)h=[...h].map(c=>c+c).join('');const[r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
 return'#'+[.62-.17*r-.33*g-.06*b,.78-.2*r-.4*g-.08*b,.92-.24*r-.46*g-.09*b].map(v=>Math.round(clamp(v,0,1)*255).toString(16).padStart(2,'0')).join('')}).replace(/url\(@/g,'url(#');
const plain=s=>s.replace(/url\(#(\w+)\)/g,'url(#n_$1)');
const ids=(s,p)=>s.replace(/ id="(\w+)"/g,` id="${p}$1"`),art=S.art(),defs=S.defs||'';
el('rsvg').innerHTML=`<defs>${ids(plain(defs),'n_')}${ids(film(defs),'f_')}<linearGradient id="rsg"><stop offset="0" stop-color="#7fe0ff" stop-opacity="0"/><stop offset="1" stop-color="#7fe0ff" stop-opacity=".75"/></linearGradient><clipPath id="rsc"><rect id="rscr" x="-3000" y="-3000" width="10" height="7000"/></clipPath></defs>
<g id="rnorm">${plain(art)}</g><g id="rx"><g id="rfilm" opacity="0">${film(art)}</g><g id="rin" opacity="0">${S.inside||''}</g></g>`;
el('rsvg2').innerHTML=`<g id="rscan" style="display:none"><rect x="-150" y="-3000" width="150" height="7000" fill="url(#rsg)"/><rect x="-3" y="-3000" width="6" height="7000" fill="#fff"/></g><g id="rtag"></g><g id="rride2" opacity="0"><circle r="7" fill="none" stroke="#1C2023" stroke-width="5"/><circle r="7" fill="none" stroke="#fff" stroke-width="2.6"/></g><g id="rride" opacity="0"><circle class="rring" r="9" fill="none" stroke="#fff" stroke-width="2.5"/><circle r="7" fill="none" stroke="#1C2023" stroke-width="5"/><circle r="7" fill="none" stroke="#fff" stroke-width="2.6"/></g>`;
/* ---------- sizes: remembered until they change, because measuring on every frame makes a phone lay the page out twice ---------- */
let u1=1;const UI=()=>+getComputedStyle(el('ride')).getPropertyValue('--u')||1,stage=el('rstage');
const SZ=new Map,SRO_=new ResizeObserver(L=>{u1=UI();L.forEach(e=>SZ.set(e.target,[e.target.clientWidth,e.target.clientHeight,e.target.offsetWidth,e.target.offsetHeight]))}),size=n=>{let v=SZ.get(n);if(!v){v=[n.clientWidth,n.clientHeight,n.offsetWidth,n.offsetHeight];SZ.set(n,v);SRO_.observe(n)}return v};
const txt=(i,h)=>{const n=el(i);if(n._h!==h){n._h=h;n.innerHTML=h}};
const op=(i,v)=>{const n=el(i),s=clamp(+v||0,0,1).toFixed(3);if(n._o!==s){n._o=s;n.setAttribute('opacity',s);n.style.display=+s?'':'none'}};
let vbNow='',litAt=0,litCur=-1,shown=null,from=null;function look(b,ir,ib,tp){shown=b;const[W,H]=size(stage);if(!W||!H)return;const m=6,w=W-ir,h=H-ib,k=Math.min((w-2*m)/(b[2]-b[0]),(h-tp-2*m)/(b[3]-b[1])),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;const v=[cx-w/2/k,cy-(h+tp)/2/k,W/k,H/k];const vb=v.map(q=>q.toFixed(2)).join(' ');if(vb!==vbNow){vbNow=vb;for(const n of['rsvg','rsvg2'])el(n).setAttribute('viewBox',vb)}/* setting it again, even to the same value, makes a browser redraw everything */return v}
/* ---------- glows: soft round puffs on their own canvas, close enough together to melt into one wavy band. No streaks: they looked like sparks ---------- */
const HG=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);[[0,'255,160,64,.34'],[.3,'255,143,52,.24'],[.65,'255,122,34,.07'],[1,'255,106,26,0']].forEach(([k,v])=>q.addColorStop(k,`rgba(${v})`));g.fillStyle=q;g.fillRect(0,0,64,64);return c})();
const HX=el('rwarm').getContext('2d');let glowOn=false;
const puff=(x,y,r,o)=>{if(o<.006)return;HX.globalAlpha=Math.min(1,o);HX.drawImage(HG,x-r,y-r,2*r,2*r)};
/* a steady band along P that swells and fades in slow waves as it travels. fi and fo: how far it takes to fade in and out */
function band(P,c,o,{v=62,len=150,am=7,R=17,side=0,ph:p0=0,fi=60,fo=70}){const E=mEven(P),en=E.length-1,st=R*.6,off=(c*v)%st;for(let d=off;d<P.L;d+=st){const w=d-c*v,a=o*(.34+.66*(.5+.5*Math.sin(w/len*2*Math.PI+p0)))*sst(0,fi,d)*sst(0,fo,P.L-d);if(a<.01)continue;
  const u=d/P.L*en,i=Math.min(en-1,Math.floor(u)),k=u-i,g=E[i],h=E[i+1],z=side+am*Math.sin(w/26+c*.5+p0*.7);puff(lerp(g[0],h[0],k)+lerp(g[2],h[2],k)*z,lerp(g[1],h[1],k)+lerp(g[3],h[3],k)*z,R*1.06,a*1.06)}}
function glows(c,L,v){L=(L||[]).filter(g=>g[1]>0);if(!L.length||!v){if(glowOn){glowOn=false;HX.setTransform(1,0,0,1,0,0);HX.clearRect(0,0,HX.canvas.width,HX.canvas.height)}return}
 const n=HX.canvas,[W,H]=size(stage),k=clamp(520/W,.35,.6),cw=Math.round(W*k),ch=Math.round(H*k);glowOn=true;if(n.width!==cw||n.height!==ch){n.width=cw;n.height=ch}
 HX.setTransform(1,0,0,1,0,0);HX.clearRect(0,0,cw,ch);const z=cw/v[2];HX.setTransform(z,0,0,z,-v[0]*z,-v[1]*z);for(const[P,o,q]of L)band(P,c,o,q||{})}
const PEL=/<g opacity="([\d.]+)">|<\/g>|<(polyline|polygon|rect)([^>]*)\/>/g,PA=(s,k)=>{const m=s.match(new RegExp(`(?:^| )${k}="([^"]*)"`));return m?m[1]:null};
const PC=new Map;
function shape(tag,a){const key=tag+a;let q=PC.get(key);if(q)return q;q={w:+PA(a,'stroke-width')||1,o:+(PA(a,'opacity')||1),st:PA(a,'stroke'),fill:PA(a,'fill')};
 if(tag==='rect'){q.rect=['x','y','width','height'].map(k=>+PA(a,k))}
 else{const P=PA(a,'points'),da=PA(a,'stroke-dasharray');
  if(da){/* round specks: where each spot along the pipe is, so a speck can be placed at any distance */
   const[l,g]=da.split(' ').map(Number),n=P.split(' ').map(t=>t.split(',').map(Number)),D=[0];for(let i=1;i<n.length;i++)D.push(D[i-1]+Math.hypot(n[i][0]-n[i-1][0],n[i][1]-n[i-1][1]));q.run={per:l+g,n,D,L:D[D.length-1],dur:mDash[Math.floor(l+g)][1]/10}}
  else{q.path=new Path2D('M'+P.replace(/ /g,'L')+(tag==='polygon'?'Z':''));q.cap=PA(a,'stroke-linecap')||'butt'}}
 if(PC.size>6000)PC.clear();PC.set(key,q);return q}
function shapes(str){const still=[],specks=[],top=[];let g=[1];for(const m of str.matchAll(PEL)){if(m[1]!=null)g.push(g[g.length-1]*m[1]);else if(m[0]==='</g>')g.pop();else{const q=shape(m[2],m[3]);(q.run?specks:q.rect?top:still).push([q,q.o*g[g.length-1]])}}return{still:still.concat(top),specks,top}}
/* a canvas sized to the stage, set up so the pipes' own coordinates can be used on it */
function sheet(id,v){const n=el(id),[W,H]=size(stage),k=Math.min(2,window.devicePixelRatio||1),w=Math.round(W*k),h=Math.round(H*k),x=n._x||(n._x=n.getContext('2d'));if(n.width!==w||n.height!==h){n.width=w;n.height=h}
 x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);const z=w/v[2];x.setTransform(z,0,0,z,-v[0]*z,-v[1]*z);x.lineJoin='round';return x}
function inkStill(x,L){for(const[q,o]of L){x.globalAlpha=o;if(q.rect){x.fillStyle=q.fill;x.fillRect(...q.rect);x.strokeStyle=q.st;x.lineWidth=q.w;x.strokeRect(...q.rect)}else{if(q.fill&&q.fill!=='none'){x.fillStyle=q.fill;x.fill(q.path)}if(q.st){x.strokeStyle=q.st;x.lineWidth=q.w;x.lineCap=q.cap;x.stroke(q.path)}}}}
function inkSpecks(x,L,c,al){const B=new Map;for(const[q,o]of L){const a=Math.round(o*al*20)/20;if(a<.05)continue;const k=q.st+a;let b=B.get(k);if(!b)B.set(k,b=[q.st,a,[]]);b[2].push(q)}
 for(const[col,a,Q]of B.values()){x.globalAlpha=a;x.fillStyle=col;x.beginPath();for(const{run:R,w}of Q){const r=w/2;let i=1;for(let s=(c%R.dur)/R.dur*R.per;s<R.L;s+=R.per){while(R.D[i]<s)i++;const k=(s-R.D[i-1])/(R.D[i]-R.D[i-1]||1),A=R.n[i-1],Z=R.n[i],X=A[0]+(Z[0]-A[0])*k,Y=A[1]+(Z[1]-A[1])*k;x.moveTo(X+r,Y);x.arc(X,Y,r,0,6.2832)}}x.fill()}}
let dimS='',litS='',dimQ={still:[],specks:[],top:[]},litQ=dimQ,dimKey='',litKey='',spKey='';
/* clip: while the X-Ray sweeps across, only what it has passed is drawn */
function inkPipes(v,c,dim,lit,clip){if(!v)return;const V=v.map(q=>q.toFixed(2)).join()+size(stage).slice(0,2),still=dim<.5,cut=x=>{if(clip!=null){x.save();x.beginPath();x.rect(-3000,-3000,clip+3000,7000);x.clip()}},end=x=>{if(clip!=null)x.restore()};
 let k=dim>0?[V,dimS.length,dimQ.id,still,clip].join():'';if(k!==dimKey){dimKey=k;const x=sheet('rdimc',v);if(k){cut(x);inkStill(x,dimQ.still);if(still){inkSpecks(x,dimQ.specks,0,1);inkStill(x,dimQ.top)}end(x)}}el('rdimc').style.opacity=dim;
 k=lit>0&&litS?V+litQ.id:'';if(k!==litKey){litKey=k;const x=sheet('rlitc',v);if(k)inkStill(x,litQ.still)}el('rlitc').style.opacity=lit;
 k=[V,c,still?0:dim,dimQ.id,lit,litQ.id,clip].join();if(k!==spKey){spKey=k;const x=sheet('rspk',v);if(!still){cut(x);inkSpecks(x,dimQ.specks,c,dim);inkStill(x,dimQ.top);end(x)}if(lit>0){inkSpecks(x,litQ.specks,c,lit);inkStill(x,litQ.top)}}}
let inkId=0;const setDim=s=>{if(s!==dimS){dimS=s;dimQ=shapes(s);dimQ.id=++inkId}},setLit=s=>{if(s!==litS){litS=s;litQ=shapes(s);litQ.id=++inkId}};
/* ---------- one frame ---------- */
let cur=0,clk=0,cc=0,pc=0,last0=0,on=false,held=false,paused=false,auto=false,zapped=false,first=false,opt={},back=null;
function frame(now){if(!on)return;const dt=held||paused||!el('rend').hidden?0:Math.min(.1,Math.max(0,(now-last0)/1000));last0=now;clk+=dt;cc+=dt;
 const R=cur===0?S.start:cur===TEASE?S.teaser:S.stops[cur-1],t=Math.min(clk,R.len||1),o=R.f(t),done=clk>=(R.len||1);
 /* on a phone the picture stays clear of the buttons at the top, and of the key when it is at the bottom */
 const[sw,sh]=size(stage),small=Math.min(sw,sh)<500,low=small&&cur>0&&(!!o.panel||sh>=sw);el('rkey').classList.toggle('up',small&&!low);
 const ik=o.panel?(o.ins==null?1:o.ins):0,v=look(from&&!held?mixB(from,o.cam,es(ph(clk,0,.9))):o.cam,(o.panel?size(el('rtherm'))[2]:0)*ik,low?36:0,small&&cur?54:54*u1*ik);
 op('rfilm',o.film?1:0);op('rin',o.film?1:0);const sc=o.scan>0&&o.scan<1;let clip=null;el('rnorm').style.display=o.film&&!sc?'none':'';
 if(sc&&v){const x=lerp(v[0]-20,v[0]+v[2]+150,es(o.scan));clip=x;el('rx').setAttribute('clip-path','url(#rsc)');el('rscr').setAttribute('width',(x+3000).toFixed(1));el('rscan').style.display='';el('rscan').setAttribute('transform',`translate(${x.toFixed(1)} 0)`);if(!zapped){zapped=true;zap()}}
 else{if(el('rx').hasAttribute('clip-path'))el('rx').removeAttribute('clip-path');el('rscan').style.display='none'}
 el('rsvg').classList.toggle('run',!!o.run);
 /* the growing pipe is redrawn 30 times a second at most, which leaves room for everything else on a phone */
 if(held||done||cur!==litCur||now-litAt>30){litAt=now;litCur=cur;setDim(o.all||'');setLit(o.lit||'')}
 pc=held?cc:pc+dt*(o.pace==null?1:o.pace);glows(cc,o.glow,v);layerSet(el('rtag'),o.tags||'');
 for(const[i,p]of[['rride',o.at],['rride2',o.at2]]){op(i,p?1:0);if(p)el(i).setAttribute('transform',`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`)}
 inkPipes(v,pc,o.all?clamp(o.dim==null?1:o.dim,0,1):0,o.litx==null?1:o.litx,clip);
 if(S.paint&&v){const x=sheet('rgas',v);el('rkey').classList.toggle('on',!!o.film&&!sc);if(o.gas){x.save();if(clip!=null){x.beginPath();x.rect(-3000,-3000,clip+3000,7000);x.clip()}S.paint({x,v,z:size(stage)[0]/v[2],pc,c:cc,o});x.restore()}}
 const p=o.panel;el('rtherm').classList.toggle('on',!!p);if(p){layerSet(el('rst'),(p.sample||'')+esc(p.title||''));const n=el('rtsvg'),[W,H]=size(n);if(W&&H>=60){const w=W/u1,h=H/u1;n.setAttribute('viewBox',`0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);layerSet(n,p.draw(w,h))}txt('rpl',esc(p.label||''));txt('rpn',esc(p.value||''))}
 if(cur===TEASE){txt('rh',S.teaser.cues.filter(q=>q[0]<=clk).pop()[1]);el('rtxt').classList.remove('w');if(clk>=R.len+.6)first?close():go(0)}else el('rtxt').classList.toggle('w',clk<(R.cap||0));
 el('rnext').classList.toggle('rdy',done&&cur>0&&cur<N&&!auto);if(auto&&cur>0&&cur<=N&&clk>R.len+4.5)cur<N?go(cur+1):end();
 if(!held)requestAnimationFrame(frame)}
/* ---------- sound ---------- */
function tone(f0,f1,d,g,type){if(!AC||!sound)return;try{const n=AC.currentTime,o=AC.createOscillator(),a=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(f1,n+d);a.gain.setValueAtTime(.0001,n);a.gain.exponentialRampToValueAtTime(g,n+d*.35);a.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(a).connect(AC.destination);o.start(n);o.stop(n+d+.05)}catch(e){}}
const zap=()=>{tone(90,720,1.5,.035,'triangle');tone(1400,3200,1.3,.008)};
/* ---------- moving between stops: every stop is a function of its own clock, so Back, Next and Pause only move the clock ---------- */
function pauseSet(p){paused=p;el('ride').classList.toggle('paused',p);const b=el('rpause');b.setAttribute('aria-label',p?'Play':'Pause');b.innerHTML=p?'<svg viewBox="0 0 20 20"><path d="M5 3l12 7-12 7z"/></svg>':'<svg viewBox="0 0 20 20"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>'}
function choices(R,first=true){const n=el('rctl');n.hidden=!R.choices;if(!R.choices)return;if(first){if(R.enter)R.enter();n.innerHTML=R.choices.map(([k,l])=>`<button type="button" data-k="${k}">${l}</button>`).join('')}
 n.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.k===R.choice);b.onclick=()=>{click();pauseSet(false);R.choose(b.dataset.k);from=null;clk=R.from||0;litCur=-1;choices(R,false);if(held)frame(performance.now())}});txt('rp',R.say[R.choice])}
function go(i){el('rend').hidden=true;pauseSet(false);cur=clamp(i,0,TEASE);from=shown;clk=0;zapped=false;if(cur===0)auto=false;const ti=cur===0,te=cur===TEASE,R=ti?S.start:te?{title:S.teaser.cues[0][1],text:''}:S.stops[cur-1];
 txt('rh',R.title);txt('rp',ti&&RM?'Your device has animations turned off, but Start will play them here.':R.text);el('rcap').classList.toggle('tease',te);el('rtxt').classList.toggle('w',!!R.cap);el('rback').hidden=ti||te;el('rauto').hidden=!ti||first;el('rtz').hidden=!ti||first||!S.teaser;
 choices(R);el('rnext').textContent=ti?'Start':te?'Skip':cur===N?'Finish':'Next';el('rskip').hidden=te;el('rskip').textContent=ti&&!opt.next?'Close':'Skip';el('rpause').hidden=ti;
 el('rdots').innerHTML=ti||te?'':S.stops.map((_,k)=>`<i class="${k+1===cur?'c':k<cur?'d':''}"></i>`).join('');el('rdots').setAttribute('aria-label',ti||te?'':`Stop ${cur} of ${N}`)}
function end(){auto=false;if(!first&&S.seenKey&&(LS.get(S.seenKey)||0)<2)LS.set(S.seenKey,2);el('rdone').textContent=opt.next?opt.next.t:'Back to the game';el('rend').hidden=false;el('rend').scrollTop=0;el('rdone').focus({preventScroll:true})}
txt('rendh',S.end);el('rlist').innerHTML=S.stops.map((s,i)=>`<li><b>${i+1}</b><div><strong>${s.title}</strong><span>${s.text}</span><br><button type="button" class="g" data-go="${i+1}">Watch stop ${i+1}</button></div></li>`).join('');
el('rnext').onclick=()=>{audio();if(cur===TEASE)first?close():go(0);else if(!cur&&first&&S.teaser)go(TEASE);else if(cur<N)go(cur+1);else end()};el('rback').onclick=()=>{auto=false;go(cur-1)};el('rskip').onclick=()=>cur?end():close();el('rdone').onclick=()=>{const n=opt.next;close();if(n)n.go()};
el('rauto').onclick=()=>{audio();go(1);auto=true};el('rtz').onclick=()=>{audio();go(TEASE)};el('ragain').onclick=()=>{audio();go(1)};el('rpause').onclick=()=>pauseSet(!paused);el('rlist').onclick=e=>{const b=e.target.closest('[data-go]');if(b){audio();go(+b.dataset.go)}};
let sndWas='on';const snd=()=>{const b=el('rsnd');b.setAttribute('aria-label',sound?'Sound is on':'Sound is off');b.innerHTML=`<svg viewBox="0 0 20 20"><path d="M3 7h4l5-4v14l-5-4H3z"/>${sound?'<path d="M14.5 6.5q3 3.5 0 7" fill="none" stroke="currentColor" stroke-width="2"/>':'<path d="M14 7.5l5 5M19 7.5l-5 5" stroke="currentColor" stroke-width="2"/>'}</svg>`};
el('rsnd').onclick=()=>{if(sound)sndWas=SNDM;setSnd(sound?'off':sndWas);snd();if(sound)audio()};
addEventListener('keydown',e=>{if(!on||e.ctrlKey||e.metaKey||e.altKey)return;e.stopImmediatePropagation();if(!el('rend').hidden){if(e.key==='Escape')close();return}if(e.key==='ArrowRight'){e.preventDefault();el('rnext').click()}else if(e.key==='ArrowLeft'&&cur>0&&cur<TEASE){e.preventDefault();el('rback').click()}else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(cur)pauseSet(!paused)}else if(e.key==='Escape')cur===TEASE?first?close():go(0):cur?end():close()},true);
/* ---------- opening and closing. o: {tease: first visit, play the teaser and leave when it ends; next: {t: label, go: what the last button does}} ----------
   With animations off on the device, the teaser waits for a tap. Pressing Start is the viewer asking for motion, so it always plays. */
function open(o={}){if(on)return;opt=o;first=!!o.tease;back=document.activeElement;on=true;held=false;shown=from=null;vbNow='';el('ride').hidden=false;document.body.classList.add('ride');SZ.clear();u1=UI();snd();if(first&&S.seenKey&&!LS.get(S.seenKey))LS.set(S.seenKey,1);go(first&&S.teaser&&!RM?TEASE:0);el('ride').focus({preventScroll:true});last0=performance.now();requestAnimationFrame(frame)}
function close(){if(!on)return;on=false;el('rsvg').classList.remove('run');el('rend').hidden=true;el('ride').hidden=true;document.body.classList.remove('ride');dispatchEvent(new Event('resize'));if(S.onClose)S.onClose();if(back&&back.isConnected&&back!==document.body)back.focus({preventScroll:true})}
/* hold(stop, seconds) freezes one moment, for screenshots and checks */
return{open,close,go,end,at(t){held=true;clk=t;cc=t+3;litCur=-1;frame(performance.now())},hold(i,t){held=true;go(i);clk=t;cc=t+3;frame(performance.now())},free(){held=false;last0=performance.now();requestAnimationFrame(frame)},get cur(){return cur}}}
return{makeIntro,clamp,esc,T,xP,xAt,xCut,lerp,ph,ez,es,mixB,AR,tag,column,sst,mEven,mLine,mPts,VW}})();
