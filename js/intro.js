/* ================= the X-Ray intro: seven stops =================
   Opens by itself the first time the game is opened on a device, and from the button on the Levels screen after that.
   The engine is js/intro-kit.js and the readings are js/intro-data.js. */
/* true while the intro covers the page. The job behind it waits: see loop() and sounds() */
const introOn=()=>document.body.classList.contains('ride');
let INTRO=null;const INTROQ=[];
/* run f now, or once the intro closes */
const afterIntro=f=>{introOn()?INTROQ.push(f):f()};
function introClosed(){lbSet('evb_intro','1');sounds();INTROQ.splice(0).forEach(f=>f())}
/* built the first time it is needed, so a student who has seen it doesn't pay for it when the game loads */
function introOpen(o){if(!INTRO){INTRO=IK.makeIntro(INTROSCENE());$('rkey').innerHTML=INTROKEY}INTRO.open(o);sounds()}
/* first visit: the last button starts Level 1. Skip on the first screen leaves the usual welcome window */
function introFirst(){if($('welcome').hidden||lbGet('evb_intro'))return;introOpen({next:{t:'Start Level 1',go(){wdone();startLevel(1)}}})}
$('lvintro').onclick=()=>introOpen();

let INTROKEY='';
function INTROSCENE(){const{clamp,T,xP,xAt,lerp,ph,ez,es,mixB,AR,tag,column,sst,mEven,mLine,mPts,VW}=IK;
/* ---------- how air and moisture look ----------
   Bryan's pick, 2026-12-25: "air should be wavy grey, water should be misty blue dots". Drawn on one canvas (#rgas) over the pipes, as a pure function
   of the clocks, so Back, Pause and hold() work. The water is a pale, soft-edged sky blue, so it stays apart from the solid blue of the low side pipes. */
const AIRC='#c3cace',WETC='#86d3ff',POOL='#4fb4f2';
const h1=i=>{const v=Math.sin(i*12.9898+4.1)*43758.5453;return v-Math.floor(v)},wrap=(v,m)=>((v%m)+m)%m;
/* a misty dot: a bright middle that fades into a soft edge. Made once */
const MIST=(()=>{const n=document.createElement('canvas');n.width=n.height=64;const g=n.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);[[0,'#e6f7ff'],[.2,WETC],[.42,WETC+'b0'],[.7,WETC+'38'],[1,WETC+'00']].forEach(([k,c])=>q.addColorStop(k,c));g.fillStyle=q;g.fillRect(0,0,64,64);return n})();
/* a wisp of air: a grey wave through the given points, with a softer, wider one under it */
function wisp(x,pts,w,a){x.lineCap=x.lineJoin='round';x.strokeStyle=AIRC;x.beginPath();pts.forEach((p,i)=>{if(!i)return x.moveTo(p[0],p[1]);const q=pts[i-1];x.quadraticCurveTo(q[0],q[1],(p[0]+q[0])/2,(p[1]+q[1])/2)});x.globalAlpha=a*.22;x.lineWidth=w*2.7;x.stroke();x.globalAlpha=a*.95;x.lineWidth=w;x.stroke()}
/* one bit of air (wet = 0) or water vapor (wet = 1) at X, Y. A wisp of air lies along the angle dir and ripples with the clock c */
function bit(x,wet,X,Y,r,a,dir=0,c=0){if(a<.03)return;a=Math.min(1,a);if(wet){const R=r*2.1;x.globalAlpha=a;x.drawImage(MIST,X-R,Y-R,2*R,2*R);return}
 const C=Math.cos(dir),S=Math.sin(dir),p=[];for(let i=-6;i<=6;i++){const u=i*r*.62,v=r*.85*Math.sin(i*.95-c*3+X*.3)*(1-Math.abs(i)/9);p.push([X+C*u-S*v,Y+S*u+C*v])}wisp(x,p,r*.55,a)}
/* gas moving along a pipe toward the pump. den(s) = [air, water] from 0 to 1 at s units along the pipe; w = the hollow's width; go = how far the gas has moved */
function gasRun(x,P,w,den,go,c,z,id){const E=mEven(P),n=E.length-1,at=s=>{const u=clamp(s/P.L,0,1)*n,i=Math.min(n-1,Math.floor(u)),k=u-i,a=E[i],b=E[i+1];return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2],a[3]]};
 /* air: two lanes of wisps in a pipe, three in a hose */
 const lanes=w>8?3:2,len=w>8?22:15,gap=len*1.22,lw=Math.max(w>8?1.05:.78,1.15/z),amp=w/lanes/2-lw*.55;
 for(let l=0;l<lanes;l++){const mid=((l+.5)/lanes-.5)*w*.94;for(let i=0,N=Math.max(1,Math.round(P.L/gap));i<N;i++){const j=i+l*311+id*131,s0=wrap((i+.35*h1(j))*P.L/N+go*(.92+.05*l),P.L),a=clamp((den(s0)[0]-h1(j+3)*.97)/.06,0,1)*clamp(s0/6,0,1)*clamp((P.L-s0)/6,0,1);if(a<.03)continue;
   const p=[];for(let k=0;k<=12;k++){const s=s0-len/2+len*k/12;if(s<0||s>P.L)continue;const q=at(s),o=mid+amp*Math.sin(s*(w>8?.62:.85)-c*3.2+j);p.push([q[0]+q[2]*o,q[1]+q[3]*o])}if(p.length>2)wisp(x,p,lw,a)}}
 const r=Math.max(1.15,1.75/z)*(w>8?1.3:1),reach=Math.max(0,w/2-r*.9),step=8.5*(w>8?.62:1);
 for(let i=0,N=Math.floor(P.L/step);i<N;i++){const j=i+977+id*131,s=wrap((i+.7*h1(j))*step+go*(.86+.28*h1(j+7)),P.L),a=clamp((den(s)[1]-h1(j+3)*.97)/.06,0,1)*clamp(s/5,0,1)*clamp((P.L-s)/5,0,1);if(a<.03)continue;const p=at(s),k=((h1(j+5)*2-1)*.8+.2*Math.sin(c*1.7+j))*reach;bit(x,1,p[0]+p[2]*k,p[1]+p[3]*k,r,a)}}
/* gas filling a space: pts = fixed spots [x, y] inside it, which wander a little */
function gasIn(x,pts,da,dw,r,c,id,am=2){pts.forEach((p,i)=>{const j=i+id*131,wet=i%3===2?1:0;if(!wet&&i%3===1)return;const a=clamp(((wet?dw:da)-h1(j+3)*.97)/.06,0,1);if(a)bit(x,wet,p[0]+am*Math.sin(c*.9+j),p[1]+am*Math.cos(c*.75+j*1.7),r,a,(h1(j+6)-.5)*.9,c)})}
/* a bead of liquid water lying at X, Y (Y is the bottom of the pipe) */
function bead(x,X,Y,w,h,a){if(a<.03||w<.3)return;x.globalAlpha=a;x.fillStyle=POOL;x.beginPath();x.ellipse(X,Y,w,h,0,Math.PI,2*Math.PI);x.fill();x.globalAlpha=a*.9;x.strokeStyle='#ffffff';x.lineWidth=Math.max(.25,h*.16);x.beginPath();x.ellipse(X,Y,w*.72,h*.72,0,Math.PI*1.12,Math.PI*1.5);x.stroke()}
INTROKEY=`<span><svg viewBox="0 0 26 22" style="width:26px" aria-hidden="true"><path d="M2 8q3.7-5 7.3 0t7.3 0t7.3 0M2 15q3.7-5 7.3 0t7.3 0t7.3 0" fill="none" stroke="${AIRC}" stroke-width="2" stroke-linecap="round"/></svg>Air</span><span><svg viewBox="0 0 22 22" aria-hidden="true"><defs><radialGradient id="kmist"><stop offset="0" stop-color="#e6f7ff"/><stop offset=".3" stop-color="${WETC}"/><stop offset="1" stop-color="${WETC}" stop-opacity="0"/></radialGradient></defs><circle cx="11" cy="11" r="10" fill="url(#kmist)"/></svg>Moisture</span>`;

/* ---------- the scene: seven stops ----------
   Every number comes from EVD (js/intro-data.js), the game's own model. Two things are pictures, not measurements: how much gas is drawn follows a log scale
   (a true one would look empty in the first few seconds), and the insides of the coils, the compressor and the pump are simplified. */
/* ---------- the pipes, in the bench's own coordinates, in the direction the gas travels to the pump ---------- */
const coil=(x0,x1,y0,n,st,right)=>{const p=[],r=st/2;for(let k=0;k<n;k++){const y=y0+k*st,R=(k%2===0)===right,s=R?1:-1;p.push([R?x0:x1,y],[R?x1:x0,y]);if(k<n-1)for(let j=1;j<6;j++){const a=-Math.PI/2+Math.PI*j/6;p.push([(R?x1:x0)+s*r*Math.cos(a),y+r+r*Math.sin(a)])}}return p};
const hose=(y,X)=>{const a=[367,y],b=[X,419],l=clamp(Math.hypot(a[0]-b[0],a[1]-b[1])*.45,45,130),c1=[a[0]+l,y],c2=[X,b[1]-l],o=[];for(let i=0;i<=30;i++){const t=i/30,u=1-t;o.push([0,1].map(k=>u*u*u*a[k]+3*u*u*t*c1[k]+3*u*t*t*c2[k]+t*t*t*b[k]))}return o};
const EVC=[[150,487],[106,487],[106,506],...coil(112,168,506,5,13,true),[243,558],[250,551]],CDC=[[200,283],[200,230],[100,230],[100,297],...coil(60,124,297,6,10.8,true).slice(1),[46,351],[36,351],[36,369],[222,369],[222,412]];
const SUC=[[250,551],[250,320],[282,320]],LQ=[[222,412],[282,412]],TL=[[282,320],[367,320]],TH=[[282,412],[367,412]],HL=hose(320,574).concat([[574,482]]),HH=hose(412,552).concat([[552,482]]);
const pEV=xP(EVC),pCD=xP(CDC),pS=xP(SUC),pLQ=xP(LQ),pTL=xP(TL),pTH=xP(TH),pHL=xP(HL),pHH=xP(HH),pUP=xP([[158,487],[222,487],[222,412]]),pSH=xP([[232,320],[250,320]]);
/* the whole way out on each side, so one bit of gas can be followed from the coil to the pump */
const LOW=xP(EVC.concat(SUC.slice(1),TL.slice(1),HL.slice(1))),HIGH=xP(CDC.concat(LQ.slice(1),TH.slice(1),HH.slice(1)));
const VL=pEV.L+pS.L+46,VH=pCD.L+pLQ.L+46;/* where each core tool ball valve sits along the way */
const W0=8.4,WH=13,CORE='#0d1620',RED='#b83a36',BLU='#2f6fc0',STL='#9aa9b4',HOS='#6d7a84';
const PIPES=(()=>{const L=[[pCD,RED,W0],[pLQ,RED,W0],[pUP,RED,W0],[pEV,BLU,W0],[pS,BLU,W0],[pSH,BLU,W0],[pHL,HOS,WH],[pHH,HOS,WH],[pTL,STL,W0+2],[pTH,STL,W0+2]];
 return L.map(([P,c,w])=>mLine(mPts(P.pts),w,c,1)).join('')+L.map(([P,c,w])=>mLine(mPts(P.pts),w-VW,CORE,1)).join('')+'<rect x="145" y="481.5" width="13" height="11" stroke-width="1" fill="#c9a85a" stroke="#1C2023"/>'})();
/* ---------- the readings ---------- */
const row=(A,s)=>{let i=1;while(i<A.length-1&&A[i][0]<s)i++;const a=A[i-1],b=A[i],k=clamp((s-a[0])/(b[0]-a[0]),0,1),g=j=>a[j]>0&&b[j]>0?Math.exp(lerp(Math.log(a[j]),Math.log(b[j]),k)):lerp(a[j],b[j],k);return{s,pL:g(1),pH:g(2),m:lerp(a[3],b[3],k),w:lerp(a[4],b[4],k),g:g(5),bal:a[6]}};
const pull=s=>row(EVD.pull,s),HOLDS_=EVD.hold,END=EVD.pull[EVD.pull.length-1][0],SAT=EVD.psat,S20=(()=>{let s=0;while(pull(s).g>SAT*1.08)s+=.25;return s})();
/* free water can't stay liquid below about 4,600 microns: it is at 32°F there. So the drawn water is all there until it boils and gone by ICEP. After that only a damp film is left */
const ICEP=4600,SICE=(()=>{let s=S20;while(pull(s).g>ICEP)s+=.25;return s})(),pool=g=>clamp(Math.log(g/ICEP)/Math.log(SAT/ICEP),0,1),damp=g=>clamp(Math.log(g/320)/Math.log(ICEP/320),0,1);
/* how full the picture looks: log scales. Air is full at room pressure; water vapor is full at the pressure where water boils, and a dry system's last trace of it hardly shows */
const dA=p=>clamp(Math.log10(Math.max(p,1)/130)/Math.log10(760000/130),0,1),dW=p=>clamp(Math.log10(Math.max(p,1)/100)/Math.log10(SAT/100),0,1);
const AIR0={pL:760000,pH:760000,m:EVD.m0,w:0,g:760000,bal:1},fmt=v=>v>=1e4?(Math.round(v/1000)*1000).toLocaleString('en-US'):v>=1000?(Math.round(v/10)*10).toLocaleString('en-US'):String(Math.round(v));
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
/* ---------- cameras ---------- */
const WIDE=[0,0,960,640],SYS=[4,150,622,622],CONDV=[14,200,268,390],EVAV=[70,470,262,582],PUMPV=[446,226,776,560],BOILV=[66,430,478,606],TOOLV=[222,176,424,452];
/* on a phone the side panel leaves a narrow picture, so the stops that have one show the trainer without the pump, and the close-up of the water sits over it */
const thin=()=>Math.min(innerWidth,innerHeight)<600,SYSP=()=>thin()?[4,170,376,612]:SYS,BOILP=()=>thin()?[72,312,300,600]:BOILV;
/* a label, with its own place and a bigger size for phones: m = [x, y, size] */
const lab=(x,y,t,o,fs,m)=>thin()?tag(m[0],m[1],t,o,m[2]):tag(x,y,t,o,fs);
/* ---------- parts that move: ball valve levers, pump switch, gas ballast, the micron gauge's screen. o = share open ---------- */
const lever=(y,o)=>`<g transform="rotate(${(90-90*o).toFixed(1)} 328 ${y})"><rect x="320" y="${y-4}" width="34" height="8" rx="3.5" fill="#dfe5e9" stroke="#1c2023" stroke-width="1.2"/><rect x="342" y="${y-5}" width="13" height="10" rx="4" fill="#15191c" stroke="#8a949a" stroke-width=".7"/></g><circle cx="328" cy="${y}" r="3" fill="#c4cace" stroke="#333"/>`;
const parts=(st,v,on,film=true)=>{const g=st.g>25000?'- - - -':String(st.g>=1000?Math.round(st.g/10)*10:Math.round(st.g));
 return lever(320,v)+lever(412,v)+`<rect x="293" y="193" width="36" height="34" rx="2.5" fill="#f4f5f0" stroke="#111" stroke-width="2"/>${T(311,214,g,14.5,700)}${T(311,223,'Microns',5.5,500)}`
 +`<rect x="576" y="473" width="28" height="18" rx="3" fill="${on?'#1f7a3d':'#59616a'}" stroke="#000"/>${T(590,486,on?'ON':'OFF',9,700,'middle','#fff')}`
 +(film?'':`<circle cx="553" cy="481" r="4.5" fill="${st.bal?'#ffd21f':'#3b3b2a'}" stroke="#000"/><circle cx="553" cy="501" r="10" fill="#3b444a" stroke="#000"/><g transform="rotate(${st.bal?90:0} 553 501)"><rect x="550" y="492" width="6" height="18" rx="2.5" fill="#c4cace" stroke="#333"/></g>`)};
/* ---------- a round close-up: its place on the bench, and the lines that lead to it ---------- */
const lens=(L,o)=>{const[x,y,R,cx,cy,r]=L,dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx),b=Math.acos((r-R)/d),p=[1,-1].map(m=>{const c=Math.cos(a+m*b),s=Math.sin(a+m*b);return`M${(cx+r*c).toFixed(1)} ${(cy+r*s).toFixed(1)}L${(x+R*c).toFixed(1)} ${(y+R*s).toFixed(1)}`}).join('');
 return`<g opacity="${o.toFixed(2)}"><path d="${p}" stroke="#fff" stroke-width="1.6"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="#1C2023" stroke-width="7"/><circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="#fff" stroke-width="2.6"/></g>`};
const PL=[680,350,84,563,490,24],BLW=[394,520,74,140,558,17],BLT=[200,392,74,140,558,17],BLP=()=>thin()?BLT:BLW;
/* ---------- the pump close-up: a rotary vane pump. The rotor sits off center and touches the housing at the top. Two vanes slide in and out of it,
   stay against the housing, and carry the gas around from the inlet to the exhaust. The gas is squeezed against a flap valve at the exhaust, which lets out one puff
   for each vane. FLAP(u) = how far it is open, u = share of the way from one vane to the next. f = angle from the touching point, clockwise ---------- */
const FLAP=u=>es(clamp((u-.2)/.12,0,1))*(1-es(clamp((u-.8)/.14,0,1))),RS=45,RR=35,RO=RS-RR,F0=.62,PI2=2*Math.PI;
const tip=f=>{const u=RO*Math.cos(f);return-u+Math.sqrt(u*u-RO*RO+RS*RS)},vanePt=(f,r)=>[Math.sin(f)*r,-RO-Math.cos(f)*r],VOL=(()=>{const a=[0];for(let i=1;i<=200;i++){const t=tip((i-.5)/200*PI2);a.push(a[i-1]+t*t-RR*RR)}return(lo,hi)=>{const q=f=>{const u=clamp(f/PI2,0,1)*200,i=Math.min(199,Math.floor(u));return a[i]+(a[i+1]-a[i])*(u-i)};return Math.max(0,q(hi)-q(lo))}})(),VMAX=VOL(Math.PI/2,Math.PI*1.5);
/* where a share u of the space between two angles falls, by volume, so the gas spreads evenly */
const byVol=(lo,hi,u)=>{const V=VOL(lo,hi)*u;let a=lo,b=hi;for(let i=0;i<12;i++){const m=(a+b)/2;VOL(lo,m)<V?a=m:b=m}return(a+b)/2};
function vanePump(x,c,o,da,dw){const[X,Y,R]=PL,Z=R/60,th=c*2.1;x.save();x.globalAlpha=1;x.translate(X,Y);x.scale(Z,Z);x.beginPath();x.arc(0,0,60,0,PI2);x.clip();
 const disc=(r,f,cx=0,cy=0)=>{x.fillStyle=f;x.beginPath();x.arc(cx,cy,r,0,PI2);x.fill()};x.globalAlpha=o;disc(60,'#6d7c88');
 for(const s of[1,-1]){const a=vanePt(s*F0,tip(F0)-3),b=vanePt(s*F0,80);x.strokeStyle='#1C2023';x.lineWidth=13;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();x.strokeStyle=CORE;x.lineWidth=11;x.stroke()}
 disc(RS+1.2,'#1C2023');disc(RS,CORE);
 /* gas in the two channels */
 const beat=wrap((th+F0)/Math.PI,1);
 for(const s of[1,-1])for(let i=0;i<(s>0?13:18);i++){const u=s>0?wrap(h1(i+40)+c*.42*(1+.2*h1(i)),1):(beat-.24-.3*h1(i+5))/.4;if(u<0||u>1)continue;const r=s>0?lerp(66,43,u):lerp(38,58,u),q=vanePt(s*F0+(h1(i*3+s)-.5)*.13,r),wet=i%4===3?1:0;if((wet?dw:da)>h1(i+61))bit(x,wet,q[0],q[1],2.1,o*Math.min(1,u*6,(1-u)*6+(s>0?0:1)),s*F0-Math.PI/2,c)}
 /* the flap valve, hinged on one side of the exhaust channel */
 {const h=vanePt(-F0,42),d=FLAP(beat)*1.05,a=F0*-1,A=[Math.cos(a),Math.sin(a)],N=[Math.sin(a),-Math.cos(a)],H=[h[0]-A[0]*5.3,h[1]-A[1]*5.3],E=[H[0]+10.6*(A[0]*Math.cos(d)+N[0]*Math.sin(d)),H[1]+10.6*(A[1]*Math.cos(d)+N[1]*Math.sin(d))];x.globalAlpha=o;x.lineCap='round';for(const[k,w]of[['#1C2023',4],['#e3e9ec',2.3]]){x.strokeStyle=k;x.lineWidth=w;x.beginPath();x.moveTo(...H);x.lineTo(...E);x.stroke()}x.fillStyle='#e3e9ec';x.beginPath();x.arc(H[0],H[1],1.9,0,PI2);x.fill()}
 /* gas in the pockets: k counts the vanes that have gone by */
 x.save();x.beginPath();x.arc(0,0,RS,0,PI2);x.clip();
 for(let k=Math.floor(th/Math.PI)-3;k<=Math.floor(th/Math.PI);k++){const lead=th-k*Math.PI;if(lead<=0||lead>=3*Math.PI)continue;const lo=Math.max(0,lead-Math.PI),hi=Math.min(PI2,lead),v=VOL(lo,hi)/VMAX,full=lead>Math.PI*1.5?Math.min(1,v*1.7):Math.min(1,v);
  for(let i=0;i<34;i++){const j=i+wrap(k,17)*53,wet=i%4===3?1:0;if((wet?dw:da)<=h1(j+61))continue;const f=byVol(lo,hi,h1(j)),t=tip(f),g=t-RR;if(g<3.4)continue;const r=RR+2+(g-4)*h1(j+11),q=vanePt(f,r);bit(x,wet,q[0],q[1],2.1,o*clamp((full-h1(j+23))/.12,0,1),f,c)}}
 x.globalAlpha=o;disc(RR,'#c3ccd2',0,-RO);x.restore();x.globalAlpha=o;for(const m of[0,1]){const f=th+m*Math.PI,a=vanePt(f,13),b=vanePt(f,tip(f)-.6);x.lineCap='butt';x.strokeStyle='#1C2023';x.lineWidth=6.4;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();x.strokeStyle='#f2c230';x.lineWidth=4.2;x.beginPath();x.moveTo(...vanePt(f,14));x.lineTo(...b);x.stroke()}
 disc(6,'#1C2023',0,-RO);disc(3.6,'#8d99a2',0,-RO);x.restore()}
/* ---------- the boiling close-up: a piece of the evaporator's tubing. The water in the bottom boils away as the pressure falls from SAT to ICEP, then a damp film breaks up and dries ---------- */
function boilTube(x,c,go,o,st){const[X,Y,R]=BLP(),Z=R/60,B=clamp((SAT-st.g)/3000,0,1),K=pool(st.g),D=damp(st.g),bub=B*clamp(K/.12,0,1),lvl=17*K,top=29-lvl;x.save();x.globalAlpha=o;x.translate(X,Y);x.scale(Z,Z);x.beginPath();x.arc(0,0,60,0,PI2);x.clip();x.fillStyle='#131d27';x.fillRect(-62,-62,124,124);x.fillStyle='#b87333';x.fillRect(-62,-38,124,76);x.fillStyle='#e0a56c';x.fillRect(-62,-38,124,1.6);x.fillStyle=CORE;x.fillRect(-62,-31,124,62);
 const a=dA(st.pL*(1-st.w)),w=Math.max(.16,dW(st.pL*st.w))*lerp(.4,1,B);
 for(let i=0;i<54;i++){const u=wrap(h1(i)*140+go*(.8+.4*h1(i+4)),140)-70,y=-27+(top+22)*h1(i+8)+1.5*Math.sin(c*1.3+i);if(i%2===0)bit(x,0,u,y,3.1,o*clamp((a-h1(i+3)*.97)/.06,0,1),(h1(i+6)-.5)*.35,c)}
 /* vapor leaves the surface and drifts off toward the pump */
 for(let i=0;i<34;i++){const u=wrap(h1(i+90)+c*(.16+.1*h1(i+91)),1),x0=h1(i+92)*150-85,y=lerp(top-1,-26+16*h1(i+93),Math.pow(u,.7));bit(x,1,x0+u*u*62,y,3.2,o*Math.min(1,u*7,(1-u)*4)*clamp((w*1.15-h1(i+94)*.97)/.06,0,1))}
 const wave=q=>31-2.4*clamp(.8*Math.sin(q/9+1)+.5*Math.sin(q/4.3)+4.4*D-2,0,1)-lvl+(.5*Math.min(1,lvl)+1.3*bub)*Math.sin(q/7+c*3)*Math.sin(q/17-c*2);if(D>0){x.globalAlpha=o;x.fillStyle=POOL;x.beginPath();x.moveTo(-62,31);for(let q=-62;q<=62;q+=2)x.lineTo(q,wave(q));x.lineTo(62,31);x.fill();x.globalAlpha=o*clamp(lvl/3,0,1);x.strokeStyle='#fff';x.lineWidth=1.4;x.beginPath();for(let q=-62;q<=62;q+=2)x.lineTo(q,wave(q));x.stroke()}x.strokeStyle='#fff';
 x.lineWidth=.9;for(let i=0;i<26;i++){const u=wrap(h1(i+50)+c*(.5+.4*h1(i+51)),1),q=h1(i+52)*116-58,y=lerp(30,wave(q)+1,u),r=lerp(.8,3,u)*Math.min(1,lvl/9);if(h1(i+53)<bub&&y-r>wave(q)-1.5){x.globalAlpha=o*.95;x.fillStyle=CORE+'66';x.beginPath();x.arc(q,y,r,0,PI2);x.fill();x.stroke()}}
 x.restore()}
/* ---------- fixed spots ---------- */
const DOME=(()=>{const a=[];for(let i=0;a.length<54;i++){const X=148+80*h1(i*3+1),Y=284+82*h1(i*3+2);if(Y>276+Math.pow(Math.abs(X-188)/44,3)*34)a.push([X,Y])}return a})();
/* water lies in the bottom of the evaporator's tubing and in the bottom of the compressor. [x, y, half width, height, when it is gone (share of the water left)]. Small, because a real job holds only drops */
const BEADS=[...[506,519,532,545,558].flatMap((y,k)=>[0,1,2].map(i=>[118+i*19+9*h1(k*7+i),y+(W0-VW)/2,2.1+1.5*h1(k+i*5),1.6+.6*h1(k*3+i),.75*h1(k*11+i*3)])),[178,372,6,2.6,.1],[202,372,4,2,.35],[232,558+(W0-VW)/2,3,1.8,.2]];
/* what is left in a system that was not pulled long enough: damp spots, no pools */
const DAMP=[[126,532],[158,545],[134,558],[180,558],[212,558]].map(([x,y])=>[x,y+(W0-VW)/2,4.2,1.1]).concat([[186,372,6,1.3]]);
/* ---------- everything the canvas draws. o.gas = {st: readings, v: valves open 0 to 1, hose: pressure in the hoses, pump: close-up strength, boil: close-up strength, damp: damp spots, leak, ice} ---------- */
function paint({x,v,z,pc,c,o}){const q=o.gas;if(!q)return;const{st}=q,go=pc*46,wv=Math.max(st.pL>1e5?.3:0,dW(st.pL*st.w)),aL=dA(st.pL*(1-st.w)),aH=dA(st.pH*(1-.8*st.w)),hs=q.hose==null?null:dA(q.hose),m=pool(st.g);
 const den=(cut,a,w)=>s=>s<cut||hs==null?[a,w]:[hs,hs*.3];
 gasRun(x,LOW,W0-VW,den(VL,aL,wv),go,c,z,1);gasRun(x,HIGH,W0-VW,den(VH,aH,wv*.35),go,c,z,2);gasRun(x,pUP,W0-VW,()=>[aH,wv*.5],go,c,z,3);gasRun(x,pSH,W0-VW,()=>[aL,wv],go,c,z,4);
 gasIn(x,DOME,aL,wv,Math.max(1.5,1.7/z),c,5);
 for(const b of BEADS){const k=clamp((m-b[4])/.25,0,1);bead(x,b[0],b[1],b[2]*Math.sqrt(k),b[3]*Math.sqrt(k),k>0?.95:0)}
 if(q.damp>0)for(const b of DAMP)bead(x,...b,.95*q.damp);
 /* a closed ball valve: a plug across the core tool */
 const cl=1-(q.v==null?1:q.v);if(cl>.02)for(const y of[320,412]){x.globalAlpha=cl;x.fillStyle='#e8edf0';x.strokeStyle='#1C2023';x.lineWidth=.8;x.beginPath();x.rect(326,y-4,4,8);x.fill();x.stroke()}
 if(q.leak>0)for(let i=0;i<16;i++){const u=wrap(h1(i+70)+c*.42,1),f=(h1(i+71)-.5)*1.5,R=lerp(34,0,u);bit(x,0,254+Math.cos(f)*R,440+Math.sin(f)*R*Math.min(1,R/10),Math.max(1.4,1.8/z),q.leak*Math.min(1,u*5),f,c)}
 if(q.ice>0){x.strokeStyle='#fff';x.lineCap='round';for(let i=0;i<13;i++){const X=143-13*h1(i+31)-(i%3),Y=487+(h1(i+32)-.5)*5,r=(1+1.3*h1(i+33))*es(clamp(q.ice*2-h1(i+34),0,1));if(r<.1)continue;x.globalAlpha=.95;x.lineWidth=.42;x.beginPath();for(let k=0;k<3;k++){const a=k*Math.PI/3+i;x.moveTo(X-Math.cos(a)*r,Y-Math.sin(a)*r);x.lineTo(X+Math.cos(a)*r,Y+Math.sin(a)*r)}x.stroke()}}
 if(q.pump>0)vanePump(x,c,q.pump,1,1);if(q.boil>0)boilTube(x,c,go*.5,q.boil,st)}
/* ---------- the side panel ---------- */
const GR='#8fd3ff',colP=(st,title,marks)=>({title,label:'Micron gauge',value:st.g>25000?'Over range':fmt(st.g)+' microns',draw:(w,h)=>column(w,h,{v:st.g,text:fmt(st.g),color:GR,frac:v=>Math.log10(v/80)/Math.log10(760000/80),ticks:[[760000,w>170?'760,000':'760k'],[1e5,w>170?'100,000':'100k'],[1e4,w>170?'10,000':'10k'],[1000,w>170?'1,000':'1k'],[100,'100']],marks})});
const HOLDC={dry:'#7be39a',wet:'#ffd23f',leak:'#ff8a7a'},HOLDN={dry:'Dry and tight',wet:'Moisture',leak:'Leak'};let SEEN={};
/* the hold on a straight scale, the way the game's own hold graph shows it */
function holdPanel(k,min){const now=row(HOLDS_[k],min*60).g;return{title:'10-minute hold',label:`After ${Math.floor(min)} min`,value:fmt(now)+' microns',draw:(w,h)=>{const big=w>200,fs=big?14:11.5,L=big?46:40,R=w-12,t=16,b=h-34,X=m=>L+(R-L)*m/10,Y=v=>b-(b-t)*clamp(v/1400,0,1),tx=(x,y,s,c,a)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${fs}" font-weight="600" fill="${c}" text-anchor="${a||'start'}">${s}</text>`;let s='';
  for(const v of[0,500,1000])s+=`<path d="M${L} ${Y(v).toFixed(1)}H${R}" stroke="#3a444c"/>`+tx(L-6,Y(v)+4,v.toLocaleString('en-US'),'#a3abb1','end');for(const m of[0,5,10])s+=tx(X(m),b+18,m+(m===10?' min':''),'#a3abb1',m===10?'end':'middle');
  s+=`<path d="M${L} ${Y(300).toFixed(1)}H${R}" stroke="#c3c9cd" stroke-width="2" stroke-dasharray="6 4"/>`+tx(R,Y(300)+16,'300','#c3c9cd','end');
  const line=(j,M,o)=>{const p=[];for(let i=0;i<=60;i++){const m=M*i/60;p.push(X(m).toFixed(1)+','+Y(row(HOLDS_[j],m*60).g).toFixed(1))}return`<polyline points="${p.join(' ')}" fill="none" stroke="${HOLDC[j]}" stroke-width="${o<1?2:3.4}" opacity="${o}" stroke-linejoin="round"/>`};
  for(const j in SEEN)if(j!==k)s+=line(j,10,.4);return s+line(k,Math.max(.02,min),1)+`<circle cx="${X(min).toFixed(1)}" cy="${Y(now).toFixed(1)}" r="5" fill="${HOLDC[k]}" stroke="#1C2023" stroke-width="1.5"/>`}}}
/* ---------- the stops ---------- */
let HK='dry';const M300=[300,'Goal: under 300','#7be39a'],MSAT=()=>[SAT,thin()?'Boils at 70°F':'Water boils at 70°F',WETC];
/* the boiling stop: slow while the water boils, then on to 3:00 */
const s5=t=>t<9?S20*Math.pow(SICE/S20,ph(t,2.6,9)):SICE*Math.pow(180/SICE,ph(t,9,14));
const SCENE={onClose:introClosed,end:'What evacuation does',defs:EVD.defs,
 art:()=>'<rect x="-3000" y="-3000" width="7000" height="7000" fill="#f6f4ef"/>'+EVD.art.replace(/(<text x=")90("[^>]*>Condenser)/,'$166$2'),
 inside:`<path d="M143 374V310C143 266 233 266 233 310V374Z" fill="#18232e" stroke="#9fb2c4" stroke-width="1.8"/><path d="M168 350V312Q168 300 180 300H196Q208 300 208 312V350Z" fill="#2a3947" stroke="#5d7285"/><path d="M174 308H202M174 316H202M174 324H202M174 332H202M174 340H202" stroke="#5d7285" stroke-width="2"/><circle cx="563" cy="490" r="24" fill="#18232e" stroke="#9fb2c4" stroke-width="1.8"/><circle cx="563" cy="486" r="14" fill="#3a4b5a" stroke="#9fb2c4"/>`,
 paint,
 start:{title:'What a vacuum pump really does',text:'See what is inside a system after a repair, and how evacuation gets it out. Seven short stops.',f:()=>({cam:WIDE,film:false,tags:parts(AIR0,0,false,false)})},
 stops:[
  {title:'Air and moisture',text:'The system was open during the repair, which let in air and <b>moisture</b> (water). Evacuation removes both before the system is charged with refrigerant.',len:7,cap:.4,f:t=>{const s=ph(t,1,3.2),k=ez(ph(t,3.4,5.4)),o=es(ph(t,5.2,5.9));return{cam:mixB(WIDE,SYS,k),film:s>0,scan:s,all:s>0?PIPES:'',gas:s>0&&{st:AIR0,v:0},pace:.12,tags:parts(AIR0,0,false,s>.6)+(o?lab(150,216,'Air',o,20,[150,214,28])+lab(326,556,'Moisture',o,20,[344,558,28])+`<path d="M276 550L178 550" stroke="#ffd23f" stroke-width="1.6" opacity="${o.toFixed(2)}"/>`:'')}}},
  {title:'Why they have to go',text:'Air does not condense, so when the system runs, it stays in the condenser and raises head pressure. Moisture can freeze in the metering device, and it helps form acid that damages the compressor.',len:11,cap:.4,f:t=>{const a=es(ph(t,1.6,2.2))*(1-ph(t,5,5.6)),k=ez(ph(t,5.2,7)),b=es(ph(t,8.4,9));return{cam:mixB(mixB(SYS,CONDV,ez(ph(t,0,1.6))),EVAV,k),film:true,all:PIPES,pace:.12,gas:{st:AIR0,v:0,ice:ph(t,6.8,10.4)},tags:parts(AIR0,0,false)+(a?tag(120,219,'Air takes up room here',a,12.5)+`<path d="M52 225L66 291" stroke="#ffd23f" stroke-width="1.2" opacity="${a.toFixed(2)}"/>`:'')+(b?tag(140,478,'Ice can block this opening',b,8.2):'')}}},
  {title:'The vacuum pump',text:'The vacuum pump traps a small amount of gas, squeezes it, and pushes it out the exhaust. Each turn leaves less gas in the system.',len:13,cap:.4,f:t=>{const v=es(ph(t,1.4,2.2)),f=ez(ph(t,2,5.4)),in_=ez(ph(t,5,6.6)),l=es(ph(t,6.2,7.1)),ride=AR(pHL,f,230);return{cam:mixB(mixB(mixB(SYS,ride,0),ride,ez(ph(t,.2,1.9))),PUMPV,in_),film:true,all:PIPES,pace:v,at:t>2&&t<6?xAt(pHL,f):null,gas:{st:AIR0,v,pump:l},tags:parts(AIR0,v,t>.7)+(l?lens(PL,l)+lab(752,254,'Gas in',l,12.5,[738,252,16])+lab(612,254,'Exhaust out',l,12.5,[604,252,16])+lab(680,455,'Slowed down so you can see it',l,11.5,[668,458,14]):'')}}},
  {title:'Pulling a vacuum',text:'As the pump removes air, the pressure in the system falls. A <b>micron</b> is a very small unit of pressure. Room air is about 760,000 microns, and the goal is to get below 300.',len:10,cap:.4,f:t=>{const s=S20*ph(t,1.6,9),st=pull(s);return{cam:mixB(PUMPV,SYSP(),ez(ph(t,0,thin()?3:1.5))),film:true,all:PIPES,pace:1.5,ins:ez(ph(t,0,1.4)),gas:{st,v:1,hose:st.pH,pump:1-ph(t,0,.5)},tags:parts(st,1,true)+(t<.5?lens(PL,1-ph(t,0,.5)):''),panel:colP(st,'Pull time '+mmss(s),[M300])}}},
  {title:'Boiling the moisture',text:'The vacuum pump lowers the pressure, which causes the moisture to <b>boil</b> (evaporate) at room temperature. The pump then removes it as vapor.',len:15,cap:.4,f:t=>{const s=s5(t),st=pull(s),l=es(ph(t,1,1.9));return{cam:mixB(SYSP(),BOILP(),ez(ph(t,0,1.7))),film:true,all:PIPES,pace:1,gas:{st,v:1,hose:st.pH,boil:l},tags:parts(st,1,true)+lens(BLP(),l)+lab(394,612,'Inside the evaporator',l,12,[190,480,13]),panel:colP(st,'Pull time '+mmss(s),[MSAT(),M300])}}},
  {title:'Below 300 microns',text:'Once the reading is below 300 microns and has leveled off, close both core tool ball valves to isolate the system. The micron gauge still reads the system, so it shows whether the vacuum holds.',len:9.5,cap:.4,f:t=>{const s=lerp(180,END,ph(t,1.2,4.6)),st=pull(s),v=1-es(ph(t,6,7)),o=es(ph(t,7.3,7.9));return{cam:mixB(mixB(BOILP(),SYSP(),ez(ph(t,0,1.4))),TOOLV,ez(ph(t,3.4,5.2))),film:true,all:PIPES,pace:v,gas:{st,v,hose:v<1?20:st.pH,boil:1-ph(t,0,.5)},tags:parts(st,v,true)+(t<.5?lens(BLP(),1-ph(t,0,.5)):'')+(o?lab(358,370,'Closed',o,13,[374,373,20])+`<path d="M340 357L331 332M340 377L331 402" stroke="#ffd23f" stroke-width="1.4" opacity="${o.toFixed(2)}"/>`:''),panel:colP(st,'Pull time '+mmss(s),[M300])}}},
  {title:'Reading the hold',text:'With the pump isolated, the way the micron reading rises shows what is still in the system. Watch how each system behaves over 10 minutes.',len:12,cap:.4,from:1.6,
   choices:[['dry','Dry and tight'],['wet','Moisture'],['leak','Leak']],get choice(){return HK},enter(){HK='dry';SEEN={}},choose(k){SEEN[HK]=1;HK=k},
   say:{dry:'The reading rises a little, then levels off below 300 microns. The system is <b>dry and tight</b>, so it is ready to charge.',wet:'The reading rises well past 300 microns, then levels off. <b>Moisture</b> is still inside, which means the system needs more evacuation.',leak:'The reading keeps rising at a steady rate and does not level off. Room air is getting in through a <b>leak</b>, so find it and fix it.'},
   f:t=>{const m=10*ph(t,2,11),st={...row(HOLDS_[HK],m*60),bal:0},k=HK,o=es(ph(t,2.4,3));return{cam:mixB(TOOLV,SYSP(),ez(ph(t,0,1.6))),film:true,all:PIPES,pace:.12,ins:1,gas:{st,v:0,hose:20,leak:k==='leak'?o:0,damp:k==='wet'?1:0},tags:parts(st,0,true)+(k==='leak'?lab(352,476,'Room air leaks in',o,17,[236,478,26]):k==='wet'?lab(388,560,'Moisture still inside',o,17,[222,604,22])+`<path d="${thin()?'M240 580L190 562':'M282 554L180 554'}" stroke="#ffd23f" stroke-width="1.6" opacity="${o.toFixed(2)}"/>`:''),panel:holdPanel(k,m)}}}]};
return SCENE}
