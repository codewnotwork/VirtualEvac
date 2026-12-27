/* ================= drawing ================= */
// v38: on a phone held upright the bench is laid out in two rows (trainer and nitrogen cart on top, pump below) so it can fill the screen.
// Each piece of equipment keeps its own drawing; OFF moves it as a whole, and pt() moves the ports with it so hoses follow.
// Row 2 starts just under the trainer, which is taller in some port setups; the JB pump is taller and wider than the VP87.
let TALL=false;const VB_WIDE='0 0 1000 640';
const TALL_SYS={A:625,B:625,C:594},TALL_PUMP={vp:[411,410],jb:[403,335]};
function tallLay(){const k=G.ps+G.pump;if(tallLay.k===k)return tallLay.v;const row=(TALL_SYS[G.ps]||625)+14,[px,py]=TALL_PUMP[G.pump]||TALL_PUMP.jb,
  pumpDy=row-py,rr=Math.max(row,652),gy=rr+172,h=Math.max(633+pumpDy+8,gy+80);
 tallLay.k=k;return tallLay.v={off:{pump:[10-px,pumpDy],n2:[-405,0],gauge:[300-630,gy-566],tag:[-72,rr+6-24],sw:[-284,0]},vb:`0 0 560 ${Math.round(h)}`}}
const off=k=>TALL&&G&&tallLay().off[k]||[0,0];
const mv=(k,svg)=>{const [dx,dy]=off(k);return dx||dy?`<g transform="translate(${dx} ${dy})">${svg}</g>`:svg};
function pt(id){
 if(/^(sys|side)[HL]$/.test(id)){const s=id.slice(-1),x=ap(s),y=portY(s);return id.startsWith('sys')?(G.port[s].tool?[x+72,y]:[x,y]):[x+24,y+(upP(s)?-22:22)]}
 const p={pA:[552,432],pB:[574,432],p14:G.pump==='jb'?[576,446]:[530,432],m1:[526,356],m2:[586,356],reg:[775,180]}[id];if(!p)return p;
 const [dx,dy]=off(id==='reg'?'n2':'pump');return[p[0]+dx,p[1]+dy]}
const DIR={sysH:[1,0],sysL:[1,0],get sideH(){return[0,G&&!upP('H')?1:-1]},get sideL(){return[0,G&&upP('L')?-1:1]},pA:[0,-1],pB:[0,-1],p14:[0,-1],m1:[-1,0],m2:[1,0],reg:[-1,0]};
function bez(p0,c1,c2,p1,t){const u=1-t;return[0,1].map(i=>u*u*u*p0[i]+3*u*u*t*c1[i]+3*u*t*t*c2[i]+t*t*t*p1[i])}
const showNum=()=>G.mode==='practice';
function gauge(cx,cy,r,v,kind,lab,col,light){
 const comp=kind==='comp',mx=kind==='hi'?500:kind==='reg'?60:kind==='cyl'?4000:250;
 const fr=comp?(v<0?Math.max(0,(30+v*2.036)/30)*.2:.2+.8*Math.min(v,mx)/mx):Math.max(0,Math.min(v,mx))/mx;
 const ang=(225-270*fr)*Math.PI/180,nx=cx+Math.cos(ang)*r*.78,ny=cy-Math.sin(ang)*r*.78;
 const tk=(comp?[[0,'30"'],[.2,'0'],[.6,'125'],[1,'250']]:[[0,'0'],[.5,String(mx/2)],[1,String(mx)]]).map(([q,t])=>{const a=(225-270*q)*Math.PI/180;
  return`<line x1="${cx+Math.cos(a)*r*.82}" y1="${cy-Math.sin(a)*r*.82}" x2="${cx+Math.cos(a)*r*.95}" y2="${cy-Math.sin(a)*r*.95}" stroke="#1C2023" stroke-width="2"/>${r>20?`<text x="${cx+Math.cos(a)*r*.6}" y="${cy-Math.sin(a)*r*.6+3}" font-size="${r>30?9:7}" text-anchor="middle" fill="#1C2023" font-family="Barlow">${t}</text>`:''}`}).join('');
 let arc='';for(let q=0;q<=1.001;q+=.05){const a=(225-270*q)*Math.PI/180;arc+=`<line x1="${cx+Math.cos(a)*r*.88}" y1="${cy-Math.sin(a)*r*.88}" x2="${cx+Math.cos(a)*r*.95}" y2="${cy-Math.sin(a)*r*.95}" stroke="#555" stroke-width="1"/>`}
 const vac=comp?(()=>{const a0=225*Math.PI/180,a1=(225-54)*Math.PI/180;return`<path d="M${cx+Math.cos(a0)*r*.95} ${cy-Math.sin(a0)*r*.95} A${r*.95} ${r*.95} 0 0 1 ${cx+Math.cos(a1)*r*.95} ${cy-Math.sin(a1)*r*.95}" stroke="#d0342c" stroke-width="3" fill="none"/>`})():'';
 return`<g><circle cx="${cx}" cy="${cy}" r="${r+4}" fill="${col}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fbfbf8" stroke="#888"/>${vac}${arc}${tk}
 ${r<=20?"":`<text x="${cx}" y="${cy-r*.3}" font-size="${r>30?8:6}" text-anchor="middle" fill="#555" font-family="Barlow">${comp?'psig / in.Hg':'psig'}</text>`}
 <line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="#c22" stroke-width="2" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="3" fill="#222"/>
 ${lab?`<text x="${cx}" y="${cy-r-9}" font-size="11" text-anchor="middle" fill="${light?'#fff':'var(--ink)'}" font-family="Barlow" font-weight="600">${lab}</text>`:''}</g>`}
const hit=(a,x,inner,lab)=>`<g class="hit" role="button" tabindex="0" aria-label="${esc(lab)}" data-a="${a}" data-x="${x??''}">${inner}</g>`;
const T=(x,y,t,s=13,w=600,an='middle',c='var(--ink)')=>`<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" text-anchor="${an}" fill="${c}" font-family="Barlow">${esc(t)}</text>`;
const CU='#b87333';
function pipe(pts,w=6,c=CU){return`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#fff" stroke-opacity="${c===CU?.38:.14}" stroke-width="${Math.max(1,w/4)}" stroke-linejoin="round" stroke-linecap="round"/>`}
function svValve(s,x,y,lab,lx,ly){const Pp=G.port[s],stem=8+(6-Pp.t)*5;
 return`<rect x="${x-18}" y="${y-15}" width="34" height="30" rx="4" fill="#c9a85a" stroke="#6b5a2e" stroke-width="2"/><rect x="${x-6}" y="${y-15-stem}" width="12" height="${stem}" fill="#8a8f93" stroke="#555"/><rect x="${x-9}" y="${y-21-stem}" width="18" height="8" rx="2" fill="#555"/>`
 +`<line x1="${x+16}" y1="${y}" x2="${x+28}" y2="${y}" stroke="#6b5a2e" stroke-width="8"/>`
 +hit('svout',s,`<circle cx="${x-30}" cy="${y-24-stem}" r="15" fill="var(--card)" stroke="var(--blue)" stroke-width="2" class="hl"/>`+T(x-30,y-19-stem,'↺',17,700,'middle','var(--blue)'),`${lab}: turn stem out, counterclockwise`)
 +hit('svin',s,`<circle cx="${x+30}" cy="${y-24-stem}" r="15" fill="var(--card)" stroke="var(--blue)" stroke-width="2" class="hl"/>`+T(x+30,y-19-stem,'↻',17,700,'middle','var(--blue)'),`${lab}: turn stem in, clockwise`)
 +`<text x="${x}" y="${y-46-stem}" font-size="11" font-weight="700" text-anchor="middle" fill="${Pp.t===6?'var(--bad)':Pp.t===0?'var(--ink)':'var(--ok)'}" font-family="Barlow" stroke="var(--bench)" stroke-width="3.5" paint-order="stroke">${Pp.t===0?'Backseated':Pp.t===6?'Frontseated':`${Pp.t} turn${Pp.t>1?'s':''} in`}</text>`}
// Appion-style core tool: black anodized body, aluminum ball valve lever, 1/4" brass side port with a cap, male flare outlet
function coreTool(s){const P0=G.port[s];if(!P0.tool)return'';const x=ap(s),y=portY(s),up=upP(s),el=P0.anim?(performance.now()-P0.anim.t0)/1000:0,
 tv=P0.anim?(P0.anim.kind==='out'?el<3.1:(el>1.2&&el<4.5)):P0.tv,sy=up?-1:1;let g='';
 // swivel nut
 g+=`<rect x="${x}" y="${y-10}" width="13" height="20" rx="2" fill="url(#brass)" stroke="#6b5a2e"/>`+[2,5,8,11].map(i=>`<line x1="${x+i}" y1="${y-9}" x2="${x+i}" y2="${y+9}" stroke="#8a6a22" stroke-width=".8"/>`).join('');
 // lower body with side port
 g+=`<rect x="${x+13}" y="${y-9}" width="22" height="18" rx="3" fill="url(#anod)" stroke="#000"/>`;
 const capOn=G.gauge!=='side'+s&&!hoseAt('side'+s)&&!P0.sideOpen;
 g+=`<rect x="${x+20}" y="${up?y-22:y+9}" width="8" height="13" fill="url(#brass)" stroke="#6b5a2e"/>`+(capOn?`<rect x="${x+18}" y="${up?y-29:y+20}" width="12" height="9" rx="2" fill="url(#alum)" stroke="#59616a"/>`:'');
 // ball valve body and lever (in line with the tool = open)
 g+=`<rect x="${x+35}" y="${y-11}" width="22" height="22" rx="4" fill="url(#anod)" stroke="#000"/><circle cx="${x+46}" cy="${y}" r="4.5" fill="#59616a" stroke="#000"/>`;
 g+=hit('tv',s,`<rect x="${x+30}" y="${y-28}" width="32" height="56" fill="transparent" class="hl" stroke="none"/><g transform="rotate(${tv?90-90*easeOpen(P0):90} ${x+46} ${y})"><rect x="${x+38}" y="${y-4}" width="34" height="8" rx="3.5" fill="url(#alum)" stroke="#4d5458" stroke-width="1.2"/><rect x="${x+60}" y="${y-5}" width="13" height="10" rx="4" fill="#15191c"/></g><circle cx="${x+46}" cy="${y}" r="3" fill="#c4cace" stroke="#333"/>`,`${SETUP[G.ps][s]} core tool ball valve ${tv?'open':'closed'}`);
 // upper body and male flare outlet
 g+=`<rect x="${x+57}" y="${y-9}" width="10" height="18" rx="2" fill="url(#brass)" stroke="#6b5a2e"/>`+[60,63].map(i=>`<line x1="${x+i}" y1="${y-8}" x2="${x+i}" y2="${y+8}" stroke="#8a6a22" stroke-width=".8"/>`).join('')+`<rect x="${x+67}" y="${y-5}" width="6" height="10" fill="url(#brass)" stroke="#6b5a2e"/>`;
 if(showNum()&&!sv())g+=T(x+24,y+(up?24:-14),P0.core?'core IN':'core out',10,700,'middle',P0.core?'var(--bad)':'var(--ok)');
 return g}
const ez=t=>t<0?0:t>1?1:t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*ez(t);
function parkPos(s){const i=s==='H'?0:1;return G.ps==='C'?[[352,604],[352,622]][i]:[[152,263],[169,253]][i]}
const parkRot=()=>G.ps==='C'?0:90;
// Appion-style shaft: polished rod, black knurled handle with a magnetic base
function shaftSvg(kx,ky,core,spin){let g=`<rect x="${kx-70}" y="${ky-2.5}" width="72" height="5" fill="url(#alum)" stroke="#59616a" stroke-width=".7"/>`;
 if(core)g+=`<rect x="${kx-85}" y="${ky-2.6}" width="15" height="5.2" rx="1.5" fill="#e0b84f" stroke="#6b5a2e" stroke-width=".8"/><rect x="${kx-80}" y="${ky-4.2}" width="4.5" height="8.4" rx="1" fill="#c62f25"/><rect x="${kx-88}" y="${ky-1}" width="4" height="2" fill="#8a8f93"/>`;
 g+=`<rect x="${kx}" y="${ky-4}" width="4" height="8" fill="url(#brass)" stroke="#6b5a2e" stroke-width=".7"/><rect x="${kx+4}" y="${ky-9}" width="22" height="18" rx="2.5" fill="url(#brass)" stroke="#6b5a2e" stroke-width="1.1"/>`;
 for(let i=0;i<6;i++){const yy=ky-9+((i*3+spin*18)%18+18)%18;g+=`<line x1="${kx+6}" y1="${yy}" x2="${kx+24}" y2="${yy}" stroke="#8a6a22" stroke-width=".9"/>`}
 g+=`<rect x="${kx+26}" y="${ky-10}" width="7" height="20" rx="1.5" fill="url(#alum)" stroke="#59616a" stroke-width=".8"/><line x1="${kx+28.5}" y1="${ky-9}" x2="${kx+28.5}" y2="${ky+9}" stroke="#7f878d" stroke-width=".8"/><line x1="${kx+31}" y1="${ky-9}" x2="${kx+31}" y2="${ky+9}" stroke="#7f878d" stroke-width=".8"/>`;return g}
let SHSIG='';
function drawShafts(now,force){const el=$('sh');if(!el||!G)return;let g='',sig='',live=false;
 ['H','L'].forEach(s=>{const p=G.port[s],st=shOf(s),y=portY(s),[px,py]=parkPos(s),RX=ap(s)+90,PX=ap(s)+58,a=p.anim;if(!p.tool&&st==='none')return;
  if(a){live=true;const t=(now-a.t0)/1000;let kx=RX,ky=y,core=false,spin=0,rot=0;
   if(a.kind==='out'){if(t<.8)kx=lerp(RX,PX,t/.8);else if(t<2.2){kx=PX+Math.min(8,(t-.8)*6);spin=-(t-.8)*2.2}else if(t<3){kx=lerp(PX+8,RX,(t-2.2)/.8);core=true}else if(t<3.4){core=true}else{const u=(t-3.4)/1.2;kx=lerp(RX,px,u);ky=lerp(y,py,u)-Math.sin(Math.PI*ez(u))*34;rot=parkRot()*ez(u);core=true}}
   else{core=!!p.shCore&&t<3.7;if(t<1.2){kx=lerp(px,RX,t/1.2);ky=lerp(py,y,t/1.2)-Math.sin(Math.PI*ez(t/1.2))*34;rot=parkRot()*(1-ez(t/1.2))}else if(t<1.5){}else if(t<2.3)kx=lerp(RX,PX+8,(t-1.5)/.8);else if(t<3.7){kx=PX+8-Math.min(8,(t-2.3)*6);spin=(t-2.3)*2.2}else kx=lerp(PX,RX,(t-3.7)/.8)}
   g+=`<g pointer-events="none" transform="rotate(${rot.toFixed(1)} ${kx.toFixed(1)} ${ky.toFixed(1)})">${shaftSvg(kx,ky,core,spin)}</g>`}
  else if(st==='tool'){g+=`<g pointer-events="none">${shaftSvg(RX,y,false,0)}</g>`;sig+=s+'t'}
  else if(st==='park'){const inHand=G.tool==='shaft:'+s;g+=hit('grab',s,`<g transform="rotate(${parkRot()} ${px} ${py})"><rect x="${px-98}" y="${py-14}" width="126" height="28" rx="8" fill="var(--blue)" opacity="${inHand?.35:0}" class="hl"/>${shaftSvg(px,py,shCoreOf(s),0)}</g>`,'Core tool shaft on the compressor'+(shCoreOf(s)?', holding a core':'')+'. Tap to pick it up.');sig+=s+'p'+(shCoreOf(s)?1:0)+(inHand?1:0)}});
 sig+=G.ps;if(live||force||sig!==SHSIG){el.innerHTML=g;SHSIG=live?'':sig}}
function tagArt(){const x=352,y=24,w=250,h=158,P0=G.p0>0,rd=G.tagRead;
 const t=(tx,ty,str,sz,wt,c,an='middle')=>`<text x="${tx}" y="${ty}" font-size="${sz}" font-weight="${wt}" text-anchor="${an}" fill="${c}" font-family="Barlow">${str}</text>`;
 // v37: once read, the tag hangs small off the trainer's top corner, out of the way. Tap it to open the full tag again.
 if(rd){const a=30,b=16,ww=132,hh=78;return hit('tag','',`<path d="M${a+16} ${b+hh} Q${a+6} ${b+hh+30} 26 152" fill="none" stroke="#6b5a32" stroke-width="2"/><rect x="${a}" y="${b}" width="${ww}" height="${hh}" rx="7" fill="#fffbea" stroke="#7a6326" stroke-width="2" class="hl"/><rect x="${a}" y="${b}" width="${ww}" height="24" rx="7" fill="#2b3035"/><rect x="${a}" y="${b+18}" width="${ww}" height="6" fill="#2b3035"/><circle cx="${a+13}" cy="${b+12}" r="4.5" fill="#fffbea" stroke="#7a6326" stroke-width="1.5"/>`
  +t(a+ww/2+6,b+18,'JOB TAG',15,800,'#ffffff')+t(a+ww/2,b+46,P0?`N₂ in it: ${G.p0} psig`:'Let down to 0 psig',15,800,P0?'#b3261e':'#1d1f21')+t(a+ww/2,b+68,'Tap to open',13,600,'#1f6fd1'),'Job tag (read). Tap to open it again.')}
 return hit('tag','',`<path d="M332 64 Q342 70 ${x+18} ${y+20}" fill="none" stroke="#6b5a32" stroke-width="2"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#fffbea" stroke="#7a6326" stroke-width="2.5"/><rect x="${x}" y="${y}" width="${w}" height="34" rx="8" fill="#2b3035"/><rect x="${x}" y="${y+26}" width="${w}" height="8" fill="#2b3035"/><circle cx="${x+18}" cy="${y+17}" r="6" fill="#fffbea" stroke="#7a6326" stroke-width="2"/>`
 +t(x+w/2+8,y+25,'JOB TAG',21,800,'#ffffff')
 +t(x+16,y+62,'Pressure tested: OK',19,600,'#1d1f21','start')
 +t(x+16,y+94,P0?`N₂ still in it: ${G.p0} psig`:'Let down to 0 psig',P0?22:20,800,P0?'#b3261e':'#1d1f21','start')
 +`<rect x="${x+14}" y="${y+112}" width="${w-28}" height="32" rx="16" fill="${rd?'#e7eef7':'#1f6fd1'}" stroke="#1f6fd1" stroke-width="2"/>`
 +t(x+w/2,y+134,rd?'Read it again':'Tap to read the tag',17,700,rd?'#1f6fd1':'#ffffff'),'Job tag: what was done to the system before you got here. Tap to read it.')}
function tagShow(){const c=$('tagcard');if(!G||!c)return;const P0=G.p0>0;
 c.innerHTML=`<div class="tagh">JOB TAG</div><p class="tagl">Before you got here:</p><p class="tagb">${esc((t=>t.charAt(0).toUpperCase()+t.slice(1))(G.story.replace(/^Before you got here: /,'')))}</p><p class="tagn ${P0?'pos':''}">${P0?`Now: about ${G.p0} psig of nitrogen is still in the system.`:'Now: 0 psig. No nitrogen pressure is left in the system.'}</p>${G.mode!=='checkoff'&&P0?`<p class="tagp">Plan: open the gas ballast and start the pump first. Then open the core tool ball valves, so the nitrogen goes out through the running pump and no air gets in.</p>`:''}<div class="row"><button id="tagok">Got it</button></div>`;
 c.hidden=false;$('tagok').onclick=()=>{c.hidden=true};$('tagok').focus()}
function sysArt(){
 const yH=portY('H'),yL=portY('L');let g=KIT_DEFS;
 g+=T(170,138,G.name,15,700)+T(170,154,'R-404A',12,400,'middle','var(--mute)');
 g+=G.tagRead?tagArt():mv('tag',tagArt());
 const RD='#d0342c',OR='#e08a1e',BL='#1f6fd1',BBG='var(--panel)';
 const wl=(x,y,t,sz=11)=>`<text x="${x}" y="${y}" font-size="${sz}" font-weight="700" fill="#fff" text-anchor="middle" font-family="Barlow">${t}</text>`;
 const hl=(x,y,t,an='middle')=>`<text x="${x}" y="${y}" font-size="12" font-weight="700" fill="var(--ink)" text-anchor="${an}" font-family="Barlow" stroke="${BBG}" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round">${t}</text>`;
 const fl=(pts,c,w=6)=>`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${BBG}" stroke-width="${w+6}" stroke-linejoin="round"/><polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
 // v40: setups A and B are drawn from the shared kit trainers (js/art.js, built from hvac-bench-art). The kit's setup C trainer is this game's own drawing, below.
 if(KIT_TRAINER[G.ps])g+=KIT_TRAINER[G.ps];
 else{
  g+=[0,1,2,3,4,5].map(i=>`<path d="M40 ${182+i*15} a7 7 0 0 0 0 10" fill="none" stroke="${CU}" stroke-width="4"/>`).join('');
  g+=`<rect x="40" y="172" width="140" height="98" fill="#aab1b6"/>`;for(let x=46;x<176;x+=3)g+=`<line x1="${x}" y1="174" x2="${x}" y2="268" stroke="#dfe3e6" stroke-width="1.4"/>`;
  g+=`<rect x="38" y="170" width="7" height="102" fill="#9299a0" stroke="#646b71"/><rect x="175" y="170" width="7" height="102" fill="#9299a0" stroke="#646b71"/>`;
  g+=`<circle cx="110" cy="221" r="43" fill="#1c2023" fill-opacity=".18" stroke="#2b3136" stroke-width="5"/>`+[0,72,144,216,288].map(a=>`<path d="M110 221 q-13 -17 -5 -36 q15 6 13 28z" fill="#3b444a" stroke="#1c2023" stroke-width="1" transform="rotate(${a} 110 221)"/>`).join('')+`<circle cx="110" cy="221" r="11" fill="#59616a" stroke="#1c2023" stroke-width="2"/><circle cx="110" cy="221" r="3" fill="#c4cace"/>`;
  [[110,178],[110,264],[67,221],[153,221]].forEach(([x,y])=>g+=`<line x1="110" y1="221" x2="${x}" y2="${y}" stroke="#2b3136" stroke-width="2"/>`);
  g+=`<rect x="128" y="478" width="120" height="8" rx="2" fill="#3b444a"/>`+[136,240].map(x=>`<rect x="${x-6}" y="470" width="12" height="9" rx="2" fill="#15191c"/><circle cx="${x}" cy="482" r="2.5" fill="#aab1b6"/>`).join('');
  g+=`<path d="M140 474 V408 C140 362 236 362 236 408 V474 Q236 480 228 480 H148 Q140 480 140 474Z" fill="url(#dome)" stroke="#000" stroke-width="1.5"/><path d="M140 432 H236" stroke="#3b444a" stroke-width="3"/><path d="M152 396 C160 378 176 372 188 372" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>`;
  g+=`<rect x="126" y="400" width="20" height="30" rx="3" fill="#2b3136" stroke="#000"/><circle cx="136" cy="408" r="2" fill="#8d959b"/><path d="M126 424 q-14 6 -10 30" fill="none" stroke="#15191c" stroke-width="3"/>`;
  g+=`<rect x="168" y="444" width="42" height="20" rx="2" fill="#c4cace" stroke="#59616a"/><line x1="172" y1="450" x2="206" y2="450" stroke="#59616a"/><line x1="172" y1="455" x2="198" y2="455" stroke="#59616a"/><line x1="172" y1="460" x2="202" y2="460" stroke="#59616a"/>`;
  g+=`<path d="M228 392 v-18 h9" fill="none" stroke="${CU}" stroke-width="3"/><circle cx="238" cy="374" r="2.5" fill="#8a5a2b"/>`;
  g+=fl([[214,384],[214,186],[182,186]],RD,5);
  g+=fl([[34,268],[34,420],[82,420]],OR)+`<rect x="90" y="536" width="160" height="58" rx="6" fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="7 5"/>`+hl(170,570,'Evaporator')+hl(224,230,'Condenser','start')+hl(188,504,'Compressor');
  g+=`<rect x="76" y="474" width="44" height="8" rx="2" fill="#3b444a"/><path d="M80 378 Q80 360 98 360 Q116 360 116 378 V462 Q116 478 98 478 Q80 478 80 462Z" fill="#6b747a" stroke="#3b444a" stroke-width="1.5"/><path d="M87 374 V462" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/><path d="M80 382 H116 M80 458 H116" stroke="#3b444a"/><text transform="translate(102 420) rotate(-90)" font-size="11" font-weight="700" fill="#fff" text-anchor="middle" font-family="Barlow">Receiver</text>`;
  g+=fl([[80,yH],[56,yH],[56,565],[90,565]],OR);
  g+=svValve('H',98,yH,'King valve',60,yH+40)+T(76,yH-12,'King valve',10,700,'end');
  g+=`<rect x="236" y="${yL-9}" width="18" height="18" fill="#c9a85a" stroke="#6b5a2e"/>`+fl([[270,yL+14],[270,565],[250,565]],BL,8);
  g+=svValve('L',270,yL,'Suction service valve',232,yL+40);
 }
 // v53: the kit's Schrader port and brass cap. A cap that comes off sits on the top deck until its port is free again.
 if(!sv())['H','L'].forEach((s,i)=>{const y=portY(s),off=G.port[s].tool||hoseAt('sys'+s);
  g+=`<g transform="translate(259 ${y}) scale(.25) translate(0 -32)">${KIT_PORT}</g><g transform="${off?`translate(${272+i*26} 379) scale(.36)`:`translate(275 ${y}) rotate(90) scale(.26)`} translate(-32 -57)">${KIT_CAP}</g>`});
 return g}
function oilCol(o){const a=[[201,150,60],[226,214,188]],q=Math.max(0,Math.min(1,(o-.12)/.1)),k=Math.min(1,o*.8+.45*q),c=a[0].map((v,i)=>Math.round(v+(a[1][i]-v)*k));return`rgb(${c.join(',')})`}
// where oil goes in and out of each pump: jug (jx, jy), drain (dx, dy), fill hole (fx, fy)
const OILAT={vp:{jx:400,jy:556,dx:436,dy:508,fx:459,fy:441},jb:{jx:634,jy:556,dx:632,dy:552,fx:607,fy:475,cap:'url(#brass)'}};
// which side the oil bottle is held on: -1 left, 1 right. The JB has its manifold on the left; on an upright phone the VP87 sits against the left edge.
const oilSide=()=>G.pump==='vp'&&!TALL?-1:1;
// a quart of JB Black Gold (DVO-12), drawn from the product photo: black container, the neck over the side nearer the pump (sd), one long sloping
// shoulder, black ribbed cap, white and gray label. The real label's one-line name is stacked here so it reads on a phone.
// The middle of its lip is at 0,0 and the container hangs below it, so it can turn about its lip.
const OILQT=sd=>`<g transform="scale(${-sd} 1)"><path d="M-6.2 8 V12 Q-6.4 15 -8 18 Q-9.8 22 -9.8 27 V87 Q-9.8 93 -4 93 H30 Q35.6 93 35.6 87 V31 Q35.6 25.5 31 23.6 L10 14.6 Q6.6 13 6.4 9 V8Z" fill="#1b1d1f" stroke="#59616a" stroke-width="1.2" stroke-linejoin="round"/><path d="M12 17.8 L30 25.6" stroke="#fff" stroke-opacity=".34" stroke-width="1.7" stroke-linecap="round"/><path d="M-7.6 27V86" stroke="#fff" stroke-opacity=".2" stroke-width="1.4" stroke-linecap="round"/><circle cx="1" cy="20.5" r="5" fill="none" stroke="#59616a" stroke-width=".7"/><rect x="-5.2" y="0" width="10.4" height="8" rx="1" fill="#22272a" stroke="#59616a"/><path d="M-5.2 2.6H5.2M-5.2 5H5.2" stroke="#6b757b" stroke-width=".9"/><rect x="-6.8" y="7" width="13.6" height="2.6" rx="1" fill="#22272a" stroke="#59616a" stroke-width=".8"/></g>
<g transform="translate(${-sd*13} 0)"><rect x="-19.5" y="33" width="39" height="54" fill="#f7f8f8"/><path d="M-10.5 33H19.5V39.5H-6.5Z" fill="#0b0d0e"/><path d="M-6.5 39.5H19.5V42H-5Z" fill="#c9ced2"/><rect x="-19.5" y="80" width="39" height="7" fill="#666d72"/><ellipse cx="-13.4" cy="38.6" rx="5" ry="3.3" fill="#22386e" stroke="#8d959b" stroke-width=".8"/><path d="M-17.6 40.2 Q-13.4 43.4 -9.2 40.2Z" fill="#c0392b"/><g text-anchor="middle" font-family="'Barlow Condensed',Barlow" font-weight="700"><text x="-13.4" y="40.3" font-size="5" fill="#fff">JB</text><text x="6.5" y="38.2" font-size="5.2" fill="#fff">DVO-12</text><text y="54" font-size="14" textLength="35" lengthAdjust="spacingAndGlyphs" fill="#454b50">BLACK</text><text y="66.5" font-size="14" textLength="33" lengthAdjust="spacingAndGlyphs" fill="#454b50">GOLD</text><text y="74.6" font-size="6.4" textLength="35" lengthAdjust="spacingAndGlyphs" fill="#0b0d0e">VACUUM PUMP OIL</text><text y="85.4" font-size="5.4" fill="#fff">1 QUART</text></g></g>`;
const OILQTCAP='<rect x="-7" y="-3" width="14" height="10.5" rx="1.6" fill="#22272a" stroke="#6b757b"/><path d="M-4.6 -1.4V6M-2.3 -1.4V6M0 -1.4V6M2.3 -1.4V6M4.6 -1.4V6" stroke="#6b757b" stroke-width=".8"/>';
// v56: the bottle and the running oil have their own layer, redrawn every frame. The bench is redrawn only 10 times a second, which restarted the flow each time.
function drawOil(){const el=$('oil');if(!el)return;if(!G||!G.oilAnim){if(el.firstChild)el.textContent='';return}
 const ov=oilView(),o=OILAT[G.oilAnim.pump],sd=oilSide(),f1=v=>v.toFixed(1),B=ov.bottle,D=ov.drain;let g='';
 // running oil: a solid stream with brighter streaks moving down it
 const run=(d,c,w,s)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(w)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="${f1(w*.35)}" stroke-linecap="round" stroke-dasharray="7 11" stroke-dashoffset="${VAPR.matches?0:f1(-s*70%18)}"/>`;
 if(D){const jc=o.jx+17,y1=o.jy+44-40*ov.jugFill,k=Math.min(1,D.p/.25),ye=o.dy+(y1-o.dy)*k;g+=run(`M${o.dx} ${o.dy} Q${jc} ${o.dy} ${jc} ${f1(Math.max(o.dy+2,ye))}`,ov.old,D.u>.8?1.4+3*(1-D.u)/.2:4.4,D.p)}
 if(B){const p=B.p,e=B.d-POUR.off,HOLD=100,END=128;let a,m;
  // a = tilt, m = 0 beside the pump, 1 with the lip over the fill hole. It keeps tipping as it empties.
  if(p<0){a=0;m=0}else if(p<POUR.on){a=HOLD*ez(p/POUR.on);m=ez(Math.min(1,p/POUR.on*1.25))}else if(p<e){a=HOLD+(END-HOLD)*(p-POUR.on)/(e-POUR.on);m=1}else{const q=Math.min(1,(p-e)/(POUR.off-.1));a=END*(1-ez(q));m=1-ez(Math.max(0,q*1.25-.25))}
  const lx=o.fx+sd*(46-41*m),ly=o.fy-(G.pump==='vp'?66:70)+(G.pump==='vp'?42:46)*m,op=Math.min(1,(p+1.5)/.3,(B.d+.4-p)/.3);
  // the stream leaves the low side of the lip and drops into the fill hole
  if(p>=POUR.on&&p<e+POUR.fall){const r=a*Math.PI/180,x0=lx-sd*5*Math.cos(r),yl=ly+5*Math.sin(r),y2=o.fy-1,h=Math.min(1,(p-POUR.on)/POUR.fall),t0=p>e?(p-e)/POUR.fall:0,x2=o.fx,Y=q=>yl+(y2-yl)*q;
   g+=run(`M${f1(t0?x2:x0)} ${f1(Y(t0))} Q${f1(x2)} ${f1(Y(t0+(h-t0)*.3))} ${f1(x2)} ${f1(Y(h))}`,ov.fresh,3.8,p)}
  const cu=Math.max(0,Math.min(1,(p+1.1)/.9));
  g+=`<g opacity="${f1(op*10)/10}" transform="translate(${f1(lx)} ${f1(ly)}) rotate(${f1(-sd*a)})">${OILQT(sd)}${cu<1?`<g opacity="${f1(Math.min(1,(1-cu)*3))}" transform="translate(${f1(sd*10*cu*cu)} ${f1(-16*cu)}) rotate(${f1(sd*50*cu*cu)})">${OILQTCAP}</g>`:''}</g>`}
 const [dx,dy]=off('pump');el.innerHTML=`<g transform="translate(${dx} ${dy})">${g}</g>`}
function oilExtras(o,ov){let g='';const jc=o.jx+17,fx=o.fx,fy=o.fy,lift=Math.max(0,ov.cap*2-1);
 if(ov.jug>0)g+=`<g opacity="${ov.jug}"><path d="M${o.jx} ${o.jy} h34 l-3 44 h-28z" fill="#e8eaeb" fill-opacity=".85" stroke="#59616a"/><rect x="${o.jx+3}" y="${o.jy+44-40*ov.jugFill}" width="28" height="${40*ov.jugFill}" fill="${ov.old}" opacity=".9"/><text x="${jc}" y="${o.jy+56}" font-size="7" text-anchor="middle" fill="var(--mute)" font-family="Barlow">used oil</text></g>`;
 // the open fill hole shows while the cap is off
 if(ov.cap>0)g+=`<rect x="${fx-6}" y="${fy-2}" width="12" height="9" rx="1.5" fill="#3b444a" stroke="#15191c"/><ellipse cx="${fx}" cy="${fy-2}" rx="6" ry="2" fill="#0b0d0e" stroke="#7f878d" stroke-width=".8"/>`;
 // fill cap: lifts, turns and moves aside, away from the oil going in
 g+=`<g transform="translate(${(-14*oilSide()*lift).toFixed(1)} ${((G.pump==='vp'?-8:-28)*Math.min(1,ov.cap*2)).toFixed(1)}) rotate(${-90*ov.cap} ${fx} ${fy})"><rect x="${fx-8}" y="${fy-5}" width="16" height="10" rx="3" fill="${o.cap||'#15191c'}" stroke="${o.cap?'#6b5a2e':'#000'}"/><line x1="${fx-5}" y1="${fy-5}" x2="${fx-5}" y2="${fy+5}" stroke="${o.cap?'#8a6a22':'#3b444a'}"/><line x1="${fx+5}" y1="${fy-5}" x2="${fx+5}" y2="${fy+5}" stroke="${o.cap?'#8a6a22':'#3b444a'}"/></g>`;
 return g}
const PAD=(x,y,r=24)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="transparent" stroke="none"/>`;
const plab=(x,y,t,an='middle')=>showNum()?`<text x="${x}" y="${y}" font-size="8" font-weight="600" text-anchor="${an}" fill="var(--mute)" font-family="Barlow">${t}</text>`:'';
function pumpArt(){const m=G.pm;let g='';const ov=oilView(),oc=ov.c;
 if(G.pump==='vp'){
  // VP87 look: yellow body, black end and handle, black fill cap, four brass ports in a row on top,
  // front panel with a backlit oil window, quarter-turn gas ballast with its light, two spare oil bottles below
  g+=`<rect x="442" y="568" width="168" height="10" rx="4" fill="#15191c"/>`;
  g+=`<path d="M482 448 V424 Q482 410 496 410 H506 Q520 410 520 424 V448" fill="none" stroke="#15191c" stroke-width="9" stroke-linecap="round"/>`;
  g+=`<rect x="466" y="446" width="142" height="122" rx="7" fill="#f2c230" stroke="#8a6d00" stroke-width="1.5"/><rect x="444" y="446" width="30" height="122" rx="7" fill="#1c2023" stroke="#000"/>`;
  for(let i=0;i<6;i++)g+=`<rect x="450" y="${522+i*7}" width="18" height="3" rx="1.5" fill="#4a5257"/>`;
  g+=`<rect x="466" y="446" width="142" height="9" rx="3" fill="#1c2023"/>`;
  [[530,'1/4','p14'],[552,'3/8','pA'],[574,'3/8','pB'],[596,'1/2',null]].forEach(([x,lb,id])=>{const used=id&&(hoseAt(id)||G.gauge===id);g+=`<rect x="${x-6}" y="432" width="12" height="15" fill="url(#brass)" stroke="#6b5a2e"/>`+(used?'':`<rect x="${x-8}" y="424" width="16" height="10" rx="3" fill="#15191c"/>`)+T(x,464,lb,7,700,'middle','#1C2023')});
  // front panel
  g+=`<rect x="478" y="470" width="92" height="52" rx="5" fill="#1c2023" stroke="#000"/>`;
  g+=`<rect x="484" y="476" width="36" height="40" rx="3" fill="#0f1418"/><rect x="484" y="${516-22*ov.L}" width="36" height="${22*ov.L}" rx="2" fill="${oc}"/><rect x="484" y="476" width="36" height="40" rx="3" fill="url(#led)" opacity=".6"/><line x1="482" y1="486" x2="522" y2="486" stroke="#fff" stroke-width="1"/><line x1="482" y1="507" x2="522" y2="507" stroke="#fff" stroke-width="1"/><text x="524" y="488" font-size="5" fill="#fff" font-family="Barlow">MAX</text><text x="524" y="509" font-size="5" fill="#fff" font-family="Barlow">MIN</text>`;
  g+=hit('oil','',`<rect x="480" y="472" width="44" height="48" rx="4" fill="transparent" class="hl" stroke="none"/>`,'Oil window. Tap to look at the oil or change it.');
  // gas ballast: quarter-turn knob and its light (yellow when open)
  g+=hit('ballast','',`<rect x="536" y="472" width="34" height="50" fill="transparent"/>${m.ballast?'<circle cx="553" cy="481" r="9" fill="#ffd21f" opacity=".35"/>':''}<circle cx="553" cy="481" r="4.5" fill="${m.ballast?'#ffd21f':'#3b3b2a'}" stroke="#000"/><circle cx="553" cy="501" r="10" fill="#3b444a" stroke="#000" class="hl"/><g transform="rotate(${m.ballast?90:0} 553 501)"><rect x="550" y="492" width="6" height="18" rx="2.5" fill="#c4cace" stroke="#333"/></g>`,`Gas ballast ${m.ballast?'open, light on':'closed, light off'}`);
  g+=`<text x="553" y="519" font-size="5" font-weight="700" fill="#c3c9cd" text-anchor="middle" font-family="Barlow">GAS BALLAST</text>`;
  g+=hit('power','',`<rect x="572" y="466" width="36" height="32" fill="transparent"/><rect x="576" y="473" width="28" height="18" rx="3" fill="${m.on?'#1f7a3d':'#59616a'}" stroke="#000" class="hl"/><text x="590" y="486" font-size="9" font-weight="700" fill="#fff" text-anchor="middle" font-family="Barlow">${m.on?'ON':'OFF'}</text>`,'Pump power');
  g+=T(590,512,'VP87',9,700,'middle','#1C2023');
  [0,1].forEach(i=>{const x=482+i*62;g+=`<rect x="${x}" y="530" width="54" height="30" rx="6" fill="#f4f5f2" stroke="#8a6d00"/><rect x="${x+7}" y="539" width="28" height="12" rx="2" fill="#f2c230" opacity=".75"/><rect x="${x+43}" y="540" width="11" height="10" rx="2" fill="#e2e4e0" stroke="#8d959b"/>`});
  // drain ball valve on the left end. The drain runs sideways, so the handle in line with it (horizontal) is open and across it (vertical) is closed (v37: was backwards)
  g+=`<rect x="436" y="500" width="12" height="9" fill="url(#brass)" stroke="#6b5a2e"/><g transform="rotate(${-90*(1-ov.valve)} 441 504.5)"><rect x="430" y="502" width="20" height="5" rx="2.5" fill="#c0392b"/></g>`;
  g+=oilExtras(OILAT.vp,ov);
  g+=plab(430,496,'drain','end')+plab(459,428,'fill cap');
  g+=T(526,600,'Vacuum pump (VP87)',13,700);
 }else{
  // JB DV-6 look, side on: a long black motor with a silver end bell, cooling ribs and a capacitor cover on top;
  // a polished oil reservoir bolted to the pump end, with a round oil sight glass; brass intake, gas ballast knob and exhaust/fill cap on top;
  // a chrome carry handle with a foam grip over the motor; cast base on rubber feet
  g+=`<rect x="430" y="558" width="190" height="12" rx="3" fill="#15191c"/>`+[442,518,598].map(x=>`<rect x="${x}" y="569" width="20" height="10" rx="3" fill="#0b0d0e"/>`).join('');
  g+=`<path d="M540 484 V446 Q540 424 518 424 H468" fill="none" stroke="#7f878d" stroke-width="8" stroke-linecap="round"/><path d="M538 482 V446 Q538 426 518 426 H476" fill="none" stroke="#f1f3f4" stroke-width="2.5" stroke-linecap="round"/><path d="M514 424 H470" stroke="#15191c" stroke-width="14" stroke-linecap="round"/><path d="M462 418 q-9 3 -6 14 q5 8 11 1" fill="none" stroke="#c0392b" stroke-width="3.5" stroke-linecap="round"/>`;
  g+=`<path d="M454 490 Q454 466 472 466 H500 Q518 466 518 490Z" fill="#15191c" stroke="#000"/>`;
  g+=`<rect x="438" y="486" width="92" height="72" rx="15" fill="#23292d" stroke="#000" stroke-width="1.5"/>`;
  for(let i=0;i<7;i++)g+=`<line x1="452" y1="${494+i*9.4}" x2="526" y2="${494+i*9.4}" stroke="#454d52" stroke-width="1.6"/>`;
  g+=`<path d="M450 487 Q432 487 432 505 V539 Q432 557 450 557Z" fill="url(#alum)" stroke="#59616a"/>`+[503,513,523,533].map(y=>`<rect x="435.5" y="${y}" width="9" height="4.5" rx="2" fill="#3b444a"/>`).join('')+`<circle cx="441" cy="494" r="1.8" fill="#59616a"/><circle cx="441" cy="550" r="1.8" fill="#59616a"/>`;
  g+=`<rect x="462" y="507" width="54" height="30" rx="3" fill="#dfe3e6" stroke="#8d959b"/>`+T(489,527,'DV-6',11,700,'middle','#1C2023');
  g+=`<rect x="527" y="494" width="12" height="58" rx="2" fill="#8d959b" stroke="#59616a"/><line x1="533" y1="496" x2="533" y2="550" stroke="#aab1b6"/>`;
  g+=`<rect x="537" y="480" width="82" height="80" rx="9" fill="url(#alum)" stroke="#59616a" stroke-width="2"/><rect x="543" y="486" width="70" height="68" rx="6" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.5"/><path d="M549 548 L566 492 M559 550 L576 494" stroke="#fff" stroke-opacity=".4" stroke-width="5" stroke-linecap="round"/>`+[[547,490],[609,490],[547,550],[609,550]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.8" fill="#7f878d" stroke="#3b444a" stroke-width=".8"/>`).join('');
  // intake: one vertical port with a 1/4" side port
  g+=`<rect x="550" y="438" width="12" height="44" fill="url(#brass)" stroke="#6b5a2e"/><rect x="562" y="442" width="9" height="7" fill="url(#brass)" stroke="#6b5a2e"/><rect x="570" y="440" width="6" height="11" rx="1.5" fill="url(#brass)" stroke="#6b5a2e"/>`;
  // oil sight glass
  g+=`<clipPath id="jbsg"><circle cx="590" cy="527" r="11"/></clipPath><circle cx="590" cy="527" r="15.5" fill="#7f878d" stroke="#3b444a"/><circle cx="590" cy="527" r="11" fill="#2a2f33"/><rect x="577" y="${538-15*ov.L}" width="26" height="${15*ov.L}" fill="${oc}" clip-path="url(#jbsg)"/><line x1="579" y1="523" x2="601" y2="523" stroke="#fff" stroke-width=".8"/>`+T(590,507,'OIL LEVEL',5.5,700,'middle','#3b444a');
  g+=`<rect x="617" y="545" width="7" height="9" fill="url(#brass)" stroke="#6b5a2e"/><g transform="translate(${ov.valve*10} ${ov.valve*6})"><rect x="623" y="543" width="8" height="13" rx="2" fill="url(#brass)" stroke="#6b5a2e"/></g>`+oilExtras(OILAT.jb,ov);
  g+=hit('oil','',PAD(590,527,20)+`<circle cx="590" cy="527" r="16" fill="transparent" class="hl" stroke="none"/>`,'Oil sight glass. Tap to look at the oil or change it.');
  // gas ballast knob: pointer across the pump = closed, in line = open
  g+=hit('ballast','',PAD(586,468,16)+`<rect x="581" y="472" width="10" height="9" fill="url(#brass)" stroke="#6b5a2e"/><g transform="translate(0 ${m.ballast?-4:0})">${m.ballast?'<rect x="583" y="470" width="6" height="7" fill="#8d959b" stroke="#59616a" stroke-width=".7"/>':''}<rect x="574" y="462" width="24" height="10" rx="3.5" fill="#15191c" stroke="#000" class="hl"/><path d="M578 463V471M582 463V471M586 463V471M590 463V471M594 463V471" stroke="#4d565c" stroke-width="1.2"/><rect x="580" y="457.5" width="12" height="5" rx="2" fill="#23292d" stroke="#000" stroke-width=".8"/></g>`,`Gas ballast ${m.ballast?'open':'closed'}`);
  g+=plab(594,452,`gas ballast: ${m.ballast?'open':'closed'}`,'start')+plab(636,546,'drain','start')+plab(622,478,'fill cap','start');
  g+=hit('power','',`<rect x="456" y="460" width="60" height="30" fill="transparent"/><rect x="472" y="471" width="28" height="15" rx="3" fill="${m.on?'#1f7a3d':'#59616a'}" stroke="#000" class="hl"/><text x="486" y="482.5" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle" font-family="Barlow">${m.on?'ON':'OFF'}</text>`,'Pump power');
  // evacuation manifold with one valve, drawn from the product photo: knurled coupler, upright brass column,
  // one blue quarter-turn valve, a tee head with a hose port on each side, capped top
  g+=`<rect x="546" y="424" width="20" height="16" rx="2" fill="url(#brass)" stroke="#6b5a2e"/>`+[550,554,558,562].map(x=>`<line x1="${x}" y1="425" x2="${x}" y2="439" stroke="#8a6a22" stroke-width=".8"/>`).join('');
  g+=`<rect x="549" y="350" width="14" height="76" rx="2" fill="url(#brass)" stroke="#6b5a2e" stroke-width="1.2"/><rect x="530" y="350" width="52" height="12" rx="2" fill="url(#brass)" stroke="#6b5a2e" stroke-width="1.2"/><rect x="526" y="352" width="6" height="8" fill="url(#brass)" stroke="#6b5a2e"/><rect x="580" y="352" width="6" height="8" fill="url(#brass)" stroke="#6b5a2e"/><rect x="551" y="340" width="10" height="11" rx="2" fill="url(#brass)" stroke="#6b5a2e"/><rect x="549.5" y="335" width="13" height="6" rx="2" fill="url(#brass)" stroke="#6b5a2e"/>`;
  {const o=m.v1,y=398;g+=hit('mv','1',PAD(556,y,19)+`<circle cx="556" cy="${y}" r="6.5" fill="#c9a24a" stroke="#6b5a2e" class="hl"/><g transform="rotate(${o?-90:0} 556 ${y})"><rect x="553" y="${y-4}" width="32" height="8" rx="3.5" fill="#1f5fa8" stroke="#0d2f57"/></g><circle cx="556" cy="${y}" r="2.2" fill="#c4cace" stroke="#333" stroke-width=".6"/>`,`Evacuation manifold valve ${o?'open':'closed'}`)+plab(o?568:592,y+3,o?'open':'closed','start')}
  g+=T(526,600,'Vacuum pump (JB DV-6) + manifold',12,700);
 }
 return g}
function regGauge(cx,cy,r,v,mx,unit){const fr=Math.max(0,Math.min(v,mx))/mx,A=q=>(225-270*q)*Math.PI/180,a=A(fr);let t='';
 const n=mx===30?30:20;for(let i=0;i<=n;i++){const q=i/n,big=mx===30?i%5===0:i%5===0,aa=A(q);t+=`<line x1="${cx+Math.cos(aa)*r*(big?.74:.84)}" y1="${cy-Math.sin(aa)*r*(big?.74:.84)}" x2="${cx+Math.cos(aa)*r*.95}" y2="${cy-Math.sin(aa)*r*.95}" stroke="#1C2023" stroke-width="${big?1.6:.7}"/>`}
 (mx===30?[[0,'0'],[1/3,'10'],[2/3,'20'],[1,'30']]:[[0,'0'],[.5,'2'],[1,'4']]).forEach(([q,s])=>{const aa=A(q);t+=`<text x="${cx+Math.cos(aa)*r*.52}" y="${cy-Math.sin(aa)*r*.52+2.5}" font-size="7" font-weight="700" text-anchor="middle" fill="#1C2023" font-family="Barlow">${s}</text>`});
 return`<circle cx="${cx}" cy="${cy}" r="${r+3.5}" fill="#15191c"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fbfbf8" stroke="#888"/>${t}<text x="${cx}" y="${cy+r*.62}" font-size="5.5" text-anchor="middle" fill="#555" font-family="Barlow">${unit}</text><line x1="${cx}" y1="${cy}" x2="${cx+Math.cos(a)*r*.8}" y2="${cy-Math.sin(a)*r*.8}" stroke="#c22" stroke-width="1.8" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="2.5" fill="#222"/>`}
function n2Art(){const n=G.n2;let g='';
 // cart: two rails behind the cylinder, handle on top, toe plate, axle and two wheels
 g+=`<path d="M904 120 Q918 120 918 136 V580" fill="none" stroke="#c0392b" stroke-width="7" stroke-linecap="round"/><path d="M832 136 V580" stroke="#a93226" stroke-width="6"/><path d="M904 120 H880" stroke="#c0392b" stroke-width="7" stroke-linecap="round"/><rect x="872" y="114" width="20" height="12" rx="5" fill="#15191c"/>`;
 g+=`<rect x="822" y="570" width="104" height="10" rx="2" fill="#7f878d" stroke="#3b444a"/><line x1="836" y1="300" x2="916" y2="300" stroke="#a93226" stroke-width="4"/><line x1="836" y1="470" x2="916" y2="470" stroke="#a93226" stroke-width="4"/>`;
 g+=[810,934].map(x=>`<circle cx="${x}" cy="592" r="22" fill="#1c2023" stroke="#000" stroke-width="2"/><circle cx="${x}" cy="592" r="9" fill="#8d959b" stroke="#3b444a"/>`).join('')+`<line x1="810" y1="592" x2="934" y2="592" stroke="#3b444a" stroke-width="5"/>`;
 g+=`<rect x="836" y="196" width="64" height="372" rx="30" fill="#4a5257" stroke="#22272a" stroke-width="2"/><rect x="842" y="200" width="10" height="360" rx="5" fill="#fff" opacity=".12"/><rect x="850" y="300" width="36" height="60" rx="3" fill="#e9ecee"/>`+T(868,322,'NITROGEN',8,700,'middle','#1C2023')+T(868,336,'dry, compressed',6,500,'middle','#1C2023');
 const chain=y=>{let c='';for(let x=832;x<=914;x+=9)c+=`<rect x="${x}" y="${y-3.5}" width="11" height="7" rx="3.5" fill="none" stroke="#c4cace" stroke-width="2.2"/>`;return c+`<path d="M918 ${y} q10 8 2 22" fill="none" stroke="#c4cace" stroke-width="2.2" stroke-dasharray="6 3"/><rect x="912" y="${y-5}" width="8" height="10" rx="2" fill="#59616a"/>`};
 g+=chain(262)+chain(420);
 // cylinder valve: brass body, handwheel on top, outlet to the left
 g+=`<rect x="858" y="164" width="20" height="34" rx="3" fill="url(#brass)" stroke="#6b5a2e"/><rect x="865" y="154" width="6" height="12" fill="#8d959b" stroke="#59616a"/>`;
 g+=hit('cyl','',PAD(868,150,20)+`<ellipse cx="868" cy="150" rx="17" ry="7" fill="${n.cyl?'#1f7a3d':'#3b444a'}" stroke="#111" stroke-width="1.5" class="hl"/><ellipse cx="868" cy="148.5" rx="11" ry="3.5" fill="none" stroke="#fff" stroke-opacity=".35"/>`,`Nitrogen cylinder valve ${n.cyl?'open':'closed'}`)+plab(881,137,n.cyl?'open':'closed');
 // brass-body regulator: inlet nut and nipple from the cylinder valve, two gauges with rubber boots,
 // T-handle on the front, 1/4" flare outlet on the left, relief on the bottom
 g+=`<rect x="820" y="176" width="40" height="8" fill="url(#brass)" stroke="#6b5a2e"/><rect x="838" y="170" width="17" height="20" rx="2" fill="url(#brass)" stroke="#6b5a2e"/><line x1="843.5" y1="171" x2="843.5" y2="189" stroke="#8a6a22"/><line x1="849.5" y1="171" x2="849.5" y2="189" stroke="#8a6a22"/>`;
 g+=`<line x1="800" y1="170" x2="789" y2="152" stroke="#b8923a" stroke-width="7"/><line x1="812" y1="170" x2="824" y2="152" stroke="#b8923a" stroke-width="7"/>`;
 g+=`<rect x="775" y="176" width="18" height="8" fill="url(#brass)" stroke="#6b5a2e"/><rect x="803" y="194" width="6" height="9" fill="url(#brass)" stroke="#6b5a2e"/><circle cx="806" cy="180" r="17" fill="url(#brass)" stroke="#6b5a2e" stroke-width="1.5"/><circle cx="806" cy="180" r="10" fill="#dcc070" stroke="#6b5a2e"/>`;
 g+=regGauge(783,133,19,Math.max(0,psig(P('RG'))),30,'psig')+regGauge(829,133,19,n.cyl?2100:0,4000,'x1000 psi');
 g+=`<g transform="rotate(${-30+n.set*6} 806 180)"><rect x="776" y="176.5" width="60" height="7" rx="3.5" fill="url(#brass)" stroke="#6b5a2e"/></g><circle cx="806" cy="180" r="4" fill="#8a6a22" stroke="#6b5a2e"/>`;
 g+=hit('reg','-1',PAD(776,220,19)+`<circle cx="776" cy="220" r="13" fill="var(--card)" stroke="var(--blue)" stroke-width="2" class="hl"/>`+T(776,225.5,'−',17,700,'middle','var(--blue)'),'Regulator: turn the T-handle out, lower pressure')+hit('reg','1',PAD(836,220,19)+`<circle cx="836" cy="220" r="13" fill="var(--card)" stroke="var(--blue)" stroke-width="2" class="hl"/>`+T(836,225.5,'+',17,700,'middle','var(--blue)'),'Regulator: turn the T-handle in, higher pressure');
 if(showNum())g+=`<text x="806" y="219" font-size="12" font-weight="700" text-anchor="middle" fill="var(--ink)" font-family="Barlow" stroke="var(--bench)" stroke-width="3" paint-order="stroke">${r1(Math.max(0,psig(P('RG'))))} psig</text><text x="806" y="231" font-size="8" text-anchor="middle" fill="var(--mute)" font-family="Barlow" stroke="var(--bench)" stroke-width="3" paint-order="stroke">delivery</text>`;
 g+=T(868,630,'Nitrogen on a cart',12,700);
 return g}
function micronArt(){const v=G.gDisp,on=!!G.gauge;const txt=!on?'':v>25000?'- - - -':v>=10000?String(Math.round(v/100)*100):v>=1000?String(Math.round(v/10)*10):String(Math.max(5,Math.round(v)));
 const unit=(x,y0,s)=>{const Y=d=>y0+s*d,R=(d,h)=>s>0?y0+d:y0-d-h,cx=x+5,bz='fill="url(#brass)" stroke="#6b5a2e"';let g='';
  g+=`<path d="M${x} ${Y(9)} L${x} ${Y(15)} L${cx} ${Y(22)} L${cx} ${Y(27)}" fill="none" stroke="#8a6a22" stroke-width="8.5" stroke-linejoin="round"/><path d="M${x} ${Y(9)} L${x} ${Y(15)} L${cx} ${Y(22)} L${cx} ${Y(27)}" fill="none" stroke="#d9b658" stroke-width="6" stroke-linejoin="round"/>`;
  g+=`<rect x="${x-9}" y="${R(0,11)}" width="18" height="11" rx="2" ${bz}/>`+[-5,-1.5,2,5.5].map(d=>`<line x1="${x+d}" y1="${R(0,11)+1}" x2="${x+d}" y2="${R(0,11)+10}" stroke="#8a6a22" stroke-width=".8"/>`).join('');
  g+=`<rect x="${cx-6}" y="${R(26,6)}" width="12" height="6" rx="1" ${bz}/><rect x="${cx-10}" y="${R(31,11)}" width="20" height="11" rx="2" ${bz}/>`;
  g+=`<path d="M${cx-9} ${Y(41)} L${cx+9} ${Y(41)} Q${cx+22} ${Y(44)} ${cx+22} ${Y(58)} L${cx+22} ${Y(119)} Q${cx+22} ${Y(127)} ${cx+14} ${Y(127)} L${cx-14} ${Y(127)} Q${cx-22} ${Y(127)} ${cx-22} ${Y(119)} L${cx-22} ${Y(58)} Q${cx-22} ${Y(44)} ${cx-9} ${Y(41)}Z" fill="#1f5fa8" stroke="#0d2f57" stroke-width="1.5"/>`;
  [[-11,61],[11,61],[-11,115],[11,115]].forEach(([dx,d])=>g+=`<circle cx="${cx+dx}" cy="${Y(d)}" r="5.5" fill="#f0a94a" stroke="#9a6a1f"/>`);
  const dt=R(71,34);g+=`<rect x="${cx-18}" y="${dt}" width="36" height="34" rx="2.5" fill="#f4f5f0" stroke="#111" stroke-width="2"/><text x="${cx}" y="${dt+21}" font-size="14.5" font-weight="700" text-anchor="middle" fill="#1c2023" font-family="Barlow Condensed">${txt}</text><text x="${cx}" y="${dt+30}" font-size="5.5" text-anchor="middle" fill="#1c2023" font-family="Barlow">${on?'Microns':''}</text>`;
  return g};
 if(!G.gauge)return mv('gauge',hit('ungaugeSpot','',`<g transform="rotate(-90 700 600)">${unit(700,664,-1)}</g>`,'Micron gauge on the bench')+T(700,635,'Micron gauge',11,600));
 const [x,y]=pt(G.gauge),down=DIR[G.gauge][1]>0;
 if(G.gauge==='p14'&&G.pump==='jb')return hit('gauge',G.gauge,`<g transform="rotate(32 ${x} ${y}) translate(${x} ${y}) scale(.62) translate(${-x} ${-y})">${unit(x,y,-1)}</g>`,'Micron gauge. Tap to take it off.');
 return hit('gauge',G.gauge,unit(x,y,down?1:-1),'Micron gauge. Tap to take it off.')}
function stopwatch(){const s=G.sw;return`<rect x="664" y="24" width="112" height="46" rx="8" fill="#1C2023"/><text x="720" y="54" font-size="22" font-weight="700" fill="#7CFC9a" text-anchor="middle" font-family="Barlow Condensed">${clock(s.t)}</text>`+T(720,86,'Timer',11,600)+hit('sw','go',`<rect x="782" y="26" width="44" height="20" rx="4" fill="${s.run?'#b3261e':'#1f7a3d'}" class="hl"/><text x="804" y="40" font-size="10" font-weight="700" fill="#fff" text-anchor="middle" font-family="Barlow">${s.run?'STOP':'START'}</text>`,'Timer start or stop')+hit('sw','reset',`<rect x="782" y="48" width="44" height="20" rx="4" fill="#3b444a" class="hl"/><text x="804" y="62" font-size="10" font-weight="700" fill="#fff" text-anchor="middle" font-family="Barlow">RESET</text>`,'Timer reset')}
// hoses are drawn before the pump so they pass behind its handle and manifold
function hosesArt(){let g='';
 const nutSvg=(p,d,len,wd)=>`<g transform="translate(${p[0]} ${p[1]}) rotate(${Math.atan2(d[1],d[0])*180/Math.PI})"><rect x="0" y="${-wd/2}" width="${len}" height="${wd}" rx="2" fill="url(#brass)" stroke="#6b5a2e"/><line x1="${len*.35}" y1="${-wd/2+1}" x2="${len*.35}" y2="${wd/2-1}" stroke="#8a6a22"/><line x1="${len*.7}" y1="${-wd/2+1}" x2="${len*.7}" y2="${wd/2-1}" stroke="#8a6a22"/></g>`;
 Object.entries(G.hoses).forEach(([k,h])=>{if(!h.a&&!h.b)return;const isN=k==='N',w=isN||G.vh==='14'?9:14,ei=e=>h[e]?{p:pt(h[e]),d:DIR[h[e]],on:true}:null;
  let A=ei('a'),B=ei('b');const anc=A||B,dang={p:[anc.p[0]+anc.d[0]*70+34,anc.p[1]+anc.d[1]*70+84],d:[0,-1],on:false};
  if(!A)A=dang;if(!B)B=dang;if(!A.on||!B.on)G.dang=Object.assign(G.dang||{},{[k]:dang.p});
  const LA=hasBv(k)?46:13,LB=13,a1=[A.p[0]+A.d[0]*LA,A.p[1]+A.d[1]*LA],b1=[B.p[0]+B.d[0]*LB,B.p[1]+B.d[1]*LB];
  const cl=Math.max(45,Math.min(130,Math.hypot(a1[0]-b1[0],a1[1]-b1[1])*.45)),c1=[a1[0]+A.d[0]*cl,a1[1]+A.d[1]*cl],c2=[b1[0]+B.d[0]*cl,b1[1]+B.d[1]*cl],d=`M${a1} C${c1} ${c2} ${b1}`;
  g+=`<path d="${d}" fill="none" stroke="#0b0d0e" stroke-width="${w+2}" stroke-linecap="butt" opacity=".35"/><path d="${d}" fill="none" stroke="${HOSES[k].c}" stroke-width="${w}" stroke-linecap="butt"/>`+(isN?'':`<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="4" transform="translate(-1.5 -2)"/>`);
  if(G.flowing&&G.flowing[k])g+=`<path d="${d}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 16" class="flow" opacity=".7"/>`;
  g+=nutSvg(B.p,B.d,LB,w+3);
  if(hasBv(k)){const b=[A.p[0]+A.d[0]*24,A.p[1]+A.d[1]*24],ang=Math.atan2(A.d[1],A.d[0])*180/Math.PI;
   g+=hit('bv',k,PAD(b[0],b[1],21)+`<g transform="translate(${b[0]} ${b[1]}) rotate(${ang})"><rect x="-24" y="-8" width="9" height="16" rx="2" fill="#a88332" stroke="#5e4716"/><rect x="-15" y="-9" width="22" height="18" rx="4" fill="#d4ae52" stroke="#6b5a2e" stroke-width="1.5" class="hl"/><rect x="7" y="-6" width="15" height="12" rx="2" fill="#9aa1a6" stroke="#5f666b"/><circle cx="-4" cy="0" r="3" fill="#6b5a2e"/>
   <g transform="rotate(${h.bv?0:-90} -4 0)"><rect x="-8" y="-4" width="34" height="8" rx="4" fill="#c4cace" stroke="#4d5458" stroke-width="1.5"/></g></g>`,`${HOSES[k].n} ball valve ${h.bv?'open':'closed'}`)}
  else g+=nutSvg(A.p,A.d,LA,w+3)});
 return g}
function draw(){
 const s=$('scene');if(!G)return;let g='';
 {const vb=TALL?tallLay().vb:VB_WIDE,b=$('bench');if(b.getAttribute('viewBox')!==vb)b.setAttribute('viewBox',vb)}
 g+=`<rect x="-200" y="-200" width="1400" height="1240" fill="var(--bench)"/>`+sysArt();
 ['H','L'].forEach(k=>g+=coreTool(k));
 g+=hosesArt()+mv('pump',pumpArt())+mv('n2',n2Art())+mv('sw',stopwatch());drawShafts(performance.now());
 const Pn=G.pending,TL=G.tool;
 const ids=['sysH','sysL','sideH','sideL',...pumpPorts(),...(G.pump==='jb'?['p14']:[]),'reg'];
 ids.forEach(id=>{const [x,y]=pt(id),busy=hoseAt(id)||G.gauge===id;const s2=/^(sys|side)/.test(id)?id.slice(-1):null;
  const tgt=(a,xx,lab)=>hit(a,xx,(G.pump==='vp'&&/^p(A|B|14)$/.test(id)?`<rect x="${x-11}" y="${y-26}" width="22" height="50" fill="transparent"/>`:`<circle cx="${x}" cy="${y}" r="24" fill="transparent"/>`)+`<circle cx="${x}" cy="${y}" r="16" fill="var(--blue)" opacity=".35" class="pulse"/><circle cx="${x}" cy="${y}" r="7" fill="var(--blue)"/>`,lab);
  if(id.startsWith('side')&&!G.port[s2].tool)return;
  if(id.startsWith('side')&&G.port[s2].sideOpen&&!busy&&!Pn){g+=hit('menu',id,`<circle cx="${x}" cy="${y}" r="16" fill="var(--bad)" opacity=".3" class="pulse"/><circle cx="${x}" cy="${y}" r="6" fill="var(--bad)"/>`,`Open side port: tap to cap it or put the gauge on`);return}
  if(Pn&&!busy&&id!=='p14')g+=tgt('port',id,pnm(id));
  else if(TL==='coretool'&&id.startsWith('sys')&&!busy)g+=tgt('tp','coretool:'+s2,`Core tool on or off: ${pnm(id)}`);
  else if(TL==='shaft:'+s2&&id.startsWith('sys')&&G.port[s2].tool&&!G.port[s2].anim)g+=tgt('tp','shaft:'+s2,`Put the shaft back on: ${pnm(id)}`)});
 if(!Pn&&!TL&&G.jt!=='tour'){ids.forEach(id=>{if(G.gauge===id)return;const s2=/^(sys|side)/.test(id)?id.slice(-1):null;if(id.startsWith('side')&&(!G.port[s2].tool||(G.port[s2].sideOpen&&!hoseAt(id))))return;if(id==='sysH'||id==='sysL'){if(sv()&&!G.port[s2].tool&&!hoseAt(id)){}}
   const [x,y]=pt(id);g+=hit('menu',id,/^sys/.test(id)&&G.port[s2].tool&&shOf(s2)==='tool'&&!hoseAt(id)?`<rect x="${x-10}" y="${y-15}" width="64" height="30" rx="5" fill="transparent" class="hl" stroke="none"/>`:G.pump==='vp'&&/^p(A|B|14)$/.test(id)?`<rect x="${x-11}" y="${y-24}" width="22" height="44" fill="transparent" class="hl" stroke="none"/>`:/^sys/.test(id)&&hoseAt(id)==='N'?`<circle cx="${x-8}" cy="${y}" r="11" fill="transparent" class="hl" stroke="none"/>`:`<circle cx="${x}" cy="${y}" r="${id.startsWith('side')?15:id==='p14'&&G.pump==='jb'?14:19}" fill="transparent" class="hl" stroke="none"/>`+(id.startsWith('side')?`<rect class="box" x="${x-7}" y="${y-(DIR[id][1]<0?8:12)}" width="14" height="20" fill="none"/>`:''),`${pnm(id)}: tap for what you can do here`)});
  ['H','L'].forEach(s=>{if(G.port[s].tool){const x=ap(s),y=portY(s);g+=hit('menu','body'+s,`<rect x="${x}" y="${y-10}" width="35" height="20" fill="transparent"/>`,`${SETUP[G.ps][s]} core tool: tap for what you can do here`)}})}
 g+=micronArt();
 if(G.names&&G.jt!=='tour'){const fs=nameFs(),lab=(x,y,t)=>`<text x="${x}" y="${y}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="var(--blue2)" stroke="var(--bench)" stroke-width="${Math.round(fs/3)}" paint-order="stroke" font-family="Barlow" pointer-events="none">${esc(t)}</text>`;
  ['H','L'].forEach(s0=>{const [x,y]=pt('sys'+s0),S=SETUP[G.ps][s0];if(G.port[s0].tool){g+=upP(s0)?lab(x+62,y+4,`${S} core tool`).replace('text-anchor="middle"','text-anchor="start"'):lab(x-24,y+14+fs,`${S} core tool`);const [a,b]=pt('side'+s0);g+=lab(a,b+(upP(s0)?-14:14+fs),'side port')}else g+=lab(x,y+(upP(s0)?-26:24+fs),`${S} port`)});
  {const [x,y]=pt('reg');g+=lab(x+4,y-24,'regulator outlet')}}
 g+=mv('pump',T(500,628,'Lab 70°F',12,600,'middle','var(--mute)'));
 // v37: the bench is redrawn 10 times a second. Keep every pulse in step with one clock, and put the hover outline back on the part under the pointer,
 // so neither restarts (that restart was the rapid flashing)
 document.documentElement.style.setProperty('--ph',-(performance.now()%2600).toFixed(0)+'ms');
 s.innerHTML=g;hovApply();coachHi();drawOil();fx()}
let HOV='';
function hovKey(e){const h=e&&e.closest&&e.closest('.hit');return h?h.dataset.a+'|'+h.dataset.x:''}
function hovApply(){if(!HOV)return;const [a,x]=HOV.split('|'),e=[...$('scene').querySelectorAll('.hit')].find(h=>h.dataset.a===a&&h.dataset.x===x);if(e)e.classList.add('hov')}
addEventListener('DOMContentLoaded',()=>{const s=$('scene');if(!s)return;s.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const k=hovKey(e.target);if(k===HOV)return;s.querySelectorAll('.hit.hov').forEach(h=>h.classList.remove('hov'));HOV=k;hovApply()});s.addEventListener('pointerleave',()=>{HOV='';s.querySelectorAll('.hit.hov').forEach(h=>h.classList.remove('hov'))})});
/* ---------- air inrush effects ---------- */
const FX={};
function fxPoint(loc){if(loc.port){const [x,y]=pt(loc.port);const d=DIR[loc.port]||[0,-1];return{x,y,ang:Math.atan2(d[1],d[0])*180/Math.PI}}
 if(loc.pumpback){const [dx,dy]=off('pump');return{x:556+dx,y:432+dy,ang:-90}}
 const h=G.hoses[loc.hose],p=h&&h[loc.end];if(p){const [x,y]=pt(p);return{x,y,ang:-90}}const d=G.dang&&G.dang[loc.hose];return d?{x:d[0],y:d[1],ang:90}:null}
// v56: exhaust vapor billows out of the exhaust. Each puff leaves the opening small and fast, then slows, swells, rolls and thins as it drifts off.
// A puff keeps the load L (0 to 1) it left with, so the plume builds from the pump up when the load rises and drifts away when it stops.
const BALVAP=.25,VAPN=44,VAPR=matchMedia('(prefers-reduced-motion:reduce)'),VAP={L:0,x:0,y:0,lean:0,on:null,k:'',q:[],due:0,t:0};
function vapSet(L,x,y,lean){const k=[x,y,lean].join();if(VAP.on!==G||(L>0&&VAP.k&&VAP.k!==k))vapClear();VAP.on=G;VAP.L=L;if(L>0){Object.assign(VAP,{x,y,lean,k})}if(VAPR.matches)vapStill()}
function vapClear(){VAP.q=[];VAP.k='';VAP.due=0;const e=$('vapor');if(e)e.textContent=''}
function vapInit(e){const st=(o,c,a)=>`<stop offset="${o}" style="stop-color:${c};stop-opacity:${a}"/>`;
 e.innerHTML=`<defs><radialGradient id="vpB">${st(0,'var(--vap)',.8)+st(.6,'var(--vap)',.66)+st(.85,'var(--vap)',.25)+st(1,'var(--vap)',0)}</radialGradient><radialGradient id="vpH">${st(0,'#fff',.6)+st(.5,'#fff',.32)+st(1,'#fff',0)}</radialGradient></defs>`+'<g class="vp" opacity="0"><circle r="1" fill="url(#vpB)"/><circle cx="-.2" cy="-.26" r=".66" fill="url(#vpH)"/></g>'.repeat(VAPN);VAP.el=[...e.querySelectorAll('.vp')]}
const vapNew=()=>{const L=VAP.L,w=Math.sin(VAP.t*2.3)*.55+Math.sin(VAP.t*5.1+1)*.3;return{a:0,life:rnd(1.8,2.6),L,sx:w+rnd(-.6,.6),h:rnd(.8,1.15),r:rnd(.8,1.2),w:rnd(2,3.6),f:rnd(0,6.3)}};
function vapDraw(p,e){const u=p.a/p.life,L=p.L,H=(32+92*L)*p.h,y=-H*(1-(1-u)*(1-u)),x=p.sx*(5+37*L)*Math.pow(u,.75)+VAP.lean*(8+30*L)*u*u+Math.sin(p.w*p.a+p.f)*(2+6*L)*u,r=3+(8+20*L)*Math.pow(u,.6)*p.r;
 e.setAttribute('transform',`translate(${(VAP.x+x).toFixed(1)} ${(VAP.y+y).toFixed(1)}) scale(${r.toFixed(2)})`);e.setAttribute('opacity',(Math.min(1,u/.04)*Math.pow(1-u,1.1)*(.3+.6*L)).toFixed(3))}
function vapStep(dt){if(G.done||!G.pm.on)VAP.L=0;if(!VAP.q.length&&!VAP.L||VAPR.matches)return;const e=$('vapor');if(!e.firstChild)vapInit(e);VAP.t+=dt;
 VAP.q=VAP.q.filter(p=>{p.a+=dt;if(p.a<p.life)return true;p.e.setAttribute('opacity',0);return false});
 if(VAP.L>0){VAP.due+=dt*19;while(VAP.due>=1){VAP.due--;const u=new Set(VAP.q.map(p=>p.e)),el=VAP.el.find(x=>!u.has(x));if(!el)break;const p=vapNew();p.e=el;p.a=VAP.due/19;VAP.q.push(p)}}
 VAP.q.forEach(p=>vapDraw(p,p.e))}
// reduced motion: the same plume, held still
function vapStill(){const e=$('vapor');if(!VAP.L){if(e.firstChild)vapClear();return}if(!e.firstChild){vapInit(e);VAP.q=VAP.el.map((el,i)=>{VAP.t=i/19;const p=vapNew();p.e=el;p.a=p.life*(i+.5)/VAPN;return p})}VAP.q.forEach(p=>{p.L=VAP.L;vapDraw(p,p.e)})}
function fx(){
 const want=[];const pbOpen=G.N&&reach('PI').has('SL');Object.entries(G.leaks||{}).forEach(([k,L])=>{const p=fxPoint(L.loc);if(!p)return;if(L.loc.pumpback){if(pbOpen&&L.inn>40)want.push({k,...p,kind:'faint'});return}if(L.out>2000)want.push({k,...p,kind:'out',label:'nitrogen venting'});else if(L.inn>(L.loc.faint||L.loc.seep?40:200))want.push({k,...p,kind:L.loc.faint||L.loc.seep?'faint':'in'})});
 // v15.45: exhaust vapor follows the pump's note: heavy while it pulls air, nitrogen or a lot of moisture, thinning to nothing as the gas load drops
 // v15.46: an open gas ballast keeps feeding the pump air, so a light vapor stays until it is closed
 {const L=G.pm.on&&G.N&&!G.done?Math.max(pumpLoad(),G.pm.ballast?BALVAP:0):0;const [dx,dy]=off('pump'),q=G.pump==='vp'?[459,437]:[607,471];vapSet(L,q[0]+dx,q[1]+dy,G.pump==='vp'?(TALL?.5:-1):1)}
 if(G.purge){const h=G.hoses.N,e=h.a==='reg'?'b':'a',p=fxPoint({hose:'N',end:e});if(p){const pp=h[e]?DIR[h[e]]:[0,1];want.push({k:'purge',x:p.x,y:p.y,ang:Math.atan2(pp[1],pp[0])*180/Math.PI+(h[e]?90:0),kind:'out',label:'purging the hose'})}}
 const keys=new Set(want.map(w=>w.k));
 Object.keys(FX).forEach(k=>{if(!keys.has(k)){FX[k].remove();delete FX[k]}});
 want.forEach(w=>{const id=w.kind+Math.round(w.x)+Math.round(w.y)+(w.label||'');if(FX[w.k]&&FX[w.k].dataset.id===id)return;if(FX[w.k])FX[w.k].remove();
  const NS='http://www.w3.org/2000/svg',gg=document.createElementNS(NS,'g');gg.dataset.id=id;let h='';
  const nn=w.kind==='faint'?5:w.kind==='out'?20:14,ar=w.ang*Math.PI/180;
  for(let i=0;i<nn;i++){const a=(w.ang+rnd(-38,38))*Math.PI/180,d=w.kind==='out'?rnd(55,125):rnd(w.kind==='faint'?18:40,w.kind==='faint'?34:90),dx=Math.cos(a)*d,dy=Math.sin(a)*d,del=rnd(0,.75).toFixed(2);
   h+=w.kind==='out'?`<circle class="po" cx="${w.x}" cy="${w.y}" r="${rnd(4,9).toFixed(1)}" fill="#bfe3f5" fill-opacity=".6" stroke="#3f8fb5" stroke-width="1.3" style="--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px;animation-delay:${del}s"/>`
    :`<line class="pi" x1="${w.x}" y1="${w.y}" x2="${(w.x-Math.cos(a)*(w.kind==='faint'?5:10)).toFixed(1)}" y2="${(w.y-Math.sin(a)*(w.kind==='faint'?5:10)).toFixed(1)}" stroke="${w.kind==='faint'?'#8fb7d4':'#4aa3df'}" stroke-width="${w.kind==='faint'?1.4:3}" stroke-linecap="round" style="--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px;animation-delay:${del}s"/>`}
  const lt=(x,y,t,c)=>`<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" font-size="13" font-weight="700" text-anchor="middle" fill="${c}" font-family="Barlow" stroke="var(--bench)" stroke-width="3.5" paint-order="stroke">${t}</text>`;
  if(w.kind==='in')h+=lt(w.x,w.y-46,'air rushing in!','#1f6fd1');
  if(w.kind==='out')h+=lt(Math.max(60,Math.min(TALL?500:940,w.x+Math.cos(ar)*78)),Math.max(20,Math.min(TALL?(+tallLay().vb.split(' ')[3]-15):625,w.y+Math.sin(ar)*78+4)),w.label,'#1f6f93');
  gg.innerHTML=h;$('fx').appendChild(gg);FX[w.k]=gg})}

/* ---------- sound ---------- */
let AC=null,SN={};
// v37 sounds, from the sound picker Bryan approved (pump set A, no deep-vacuum hiss; nitrogen leak and fill).
// Pump: about 57 vane pulses a second plus motor hum. L = gas load (1 = pulling atmosphere, 0 = deep vacuum), b = gas ballast open.
// An open ballast keeps the loaded chug and burble the whole time; the note only changes once the ballast is closed and the gas load is gone.
const PUMPA={wave:'sawtooth',chugF:260,chugQ:1.4,chug:1,burb:1,burbF:420,intake:.8,motor:1};
function nzBuf(a){const n=a.sampleRate*3,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return b}
function shp(a,fn){const w=a.createWaveShaper(),n=1024,c=new Float32Array(n);for(let i=0;i<n;i++)c[i]=fn(i/(n-1)*2-1);w.curve=c;return w}
function pumpVoice(a,s,dest,nb){const ns=()=>{const x=a.createBufferSource();x.buffer=nb;x.loop=true;x.start();return x};
 const F=57.5,M=a.createGain();M.gain.value=0;M.connect(dest);
 const osc=a.createOscillator();osc.type=s.wave;osc.frequency.value=F;const lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=400;const mg=a.createGain();mg.gain.value=.05;osc.connect(lp).connect(mg).connect(M);osc.start();
 const hum=a.createOscillator();hum.frequency.value=120;const hg=a.createGain();hg.gain.value=.012*s.motor;hum.connect(hg).connect(M);hum.start();
 const po=a.createOscillator();po.type='sawtooth';po.frequency.value=F;po.start();const pulse=shp(a,x=>Math.pow(Math.max(0,(x-.35)/.65),2));po.connect(pulse);
 const cb=a.createBiquadFilter();cb.type='bandpass';cb.frequency.value=s.chugF;cb.Q.value=s.chugQ;const cg=a.createGain();cg.gain.value=0;ns().connect(cb).connect(cg).connect(M);const cd=a.createGain();cd.gain.value=0;pulse.connect(cd).connect(cg.gain);
 const bb=a.createBiquadFilter();bb.type='bandpass';bb.frequency.value=s.burbF;bb.Q.value=3;const bg=a.createGain();bg.gain.value=0;ns().connect(bb).connect(bg).connect(M);
 const sl=a.createBiquadFilter();sl.type='lowpass';sl.frequency.value=7;const sk=a.createGain();sk.gain.value=30;const ab=shp(a,x=>Math.min(1,Math.abs(x)));const ba=a.createGain();ba.gain.value=0;ns().connect(sl).connect(sk).connect(ab).connect(ba).connect(bg.gain);
 const il=a.createBiquadFilter();il.type='lowpass';il.frequency.value=800;const ig=a.createGain();ig.gain.value=0;ns().connect(il).connect(ig).connect(M);
 const T=(p,v,tc)=>p.setTargetAtTime(v,a.currentTime,tc);
 return{set(on,L,b,tc=.35){const X=Math.max(L,b*.8),D=1-X,f=F*(1-.035*X)*(1+.02*D);T(M.gain,on?4:0,.15);if(!on)return;
  T(osc.frequency,f,tc);T(po.frequency,f,tc);T(lp.frequency,260+900*X,tc);T(mg.gain,(.035+.035*X)*s.motor,tc);
  T(cd.gain,s.chug*(.05+.95*X)*.9,tc);T(ba.gain,s.burb*X*X*.55,tc);T(ig.gain,b*s.intake*.05,tc)}}}
// Nitrogen: a leak to the room is bright and gets louder and sharper with the pressure behind it.
// Nitrogen filling a sealed system is the same sound an octave lower with the top end cut off, and fades as the pressures even out.
function n2Voice(a,dest,nb,fill){const x=a.createBufferSource();x.buffer=nb;x.loop=true;x.start();const M=a.createGain();M.gain.value=0;const o=fill?.5:1;
 const hp=a.createBiquadFilter();hp.type='highpass';hp.frequency.value=1200*o;const bp=a.createBiquadFilter();bp.type='bandpass';bp.Q.value=.6;let t=x.connect(hp).connect(bp);const lps=[];
 if(fill)for(let i=0;i<2;i++){const lp=a.createBiquadFilter();lp.type='lowpass';lp.Q.value=.5;t=t.connect(lp);lps.push(lp)}
 t.connect(M).connect(dest);
 return{set(psig,amt){const p=Math.max(0,Math.min(60,psig)),now=a.currentTime;bp.frequency.setTargetAtTime((2600+90*p)*o,now,.1);lps.forEach(l=>l.frequency.setTargetAtTime(1100+8*p,now,.1));
  M.gain.setTargetAtTime(amt>0?(.06+.5*Math.sqrt(p/50))*(fill?1.5:1)*Math.min(1,amt):0,now,fill?.25:.05)}}}
function audio(){if(AC||!sound)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();const nb=nzBuf(AC);
 const CP=AC.createDynamicsCompressor();CP.threshold.value=-12;CP.ratio.value=8;const OUT=AC.createGain();OUT.gain.value=.7;OUT.connect(CP).connect(AC.destination);SN.out=OUT;
 SN.pump=pumpVoice(AC,PUMPA,OUT,nb);SN.leak=n2Voice(AC,OUT,nb,false);SN.fill=n2Voice(AC,OUT,nb,true);
 // room air rushing into a system under vacuum
 const src=AC.createBufferSource();src.buffer=nb;src.loop=true;src.start();const wf=AC.createBiquadFilter();wf.type='bandpass';wf.frequency.value=2600;wf.Q.value=.7;const wg=AC.createGain();wg.gain.value=0;src.connect(wf).connect(wg).connect(OUT);SN.whoosh=wg}catch(e){AC=null}}
// What the sound engine hears from the model, every 0.1 s
function soundState(){const L=Object.values(G&&G.leaks||{}),st=G.stat||{},dt=Math.max(1e-3,st.dt||.1);let esc=0,escP=0;
 // gas escaping to the room: the pressure behind each open edge to the room
 let pfOut=0,pfIn=0;
 if(EC)for(const e of EC){const n=e.a==='ATM'?e.b:e.b==='ATM'?e.a:null;if(!n||n==='PI')continue;const p=P(n);if(p>ATMU*1.003)escP=Math.max(escP,psig(p));
  // the side port's Schrader core: a short puff out (or a short pull in under vacuum) before it seats
  if(e.loc&&e.loc.puff!=null){const k=Math.max(0,1-(G.t-e.loc.puff)/PUFF);if(p>ATMU*1.003)pfOut=Math.max(pfOut,3000*k);else if(p<ATMU*.97)pfIn=Math.max(pfIn,1.5e4*k)}}
 let out=L.reduce((s,l)=>s+(l.loc.pumpback?0:l.out),0),inn=L.reduce((s,l)=>s+(l.loc.pumpback?0:l.inn),0)+pfIn;esc=Math.max(out,pfOut);
 if(G.purge){escP=Math.max(escP,G.n2.set);esc=Math.max(esc,3000)}
 const fillRate=Math.max(0,(st.n2||0)/dt-out);return{escP,esc,inn,fillRate}}
// how hard the pump is working on gas, 0 (deep vacuum) to 1 (pulling atmosphere). The pump's note and its exhaust vapor both follow it.
const pumpLoad=()=>Math.max(0,Math.min(1,(Math.log10(Math.max(1,P('PI')))-Math.log10(1500))/(Math.log10(20000)-Math.log10(1500))));
function sounds(){if(!AC||!SN.pump)return;const on=sound&&G&&!G.done&&!introOn(),pon=on&&G.pm.on,t=AC.currentTime;
 SN.pump.set(pon,G&&G.N?.85*pumpLoad():0,G&&G.pm.ballast?1:0);
 const s=on?soundState():{escP:0,esc:0,inn:0,fillRate:0};
 SN.leak.set(s.escP,s.esc>0?Math.min(1,s.esc/3000):0);
 SN.fill.set(G&&G.n2?G.n2.set:0,s.fillRate>0?Math.min(1,Math.log10(1+s.fillRate/2000)/2):0);
 SN.whoosh.gain.setTargetAtTime(on?Math.min(.45,s.inn/4e4):0,t,.05)}
function ting(){if(!AC||!sound||!SN.out)return;const t=AC.currentTime+.01;if(!SN.rw){SN.rw=AC.createGain();SN.rw.gain.value=.7;SN.rw.connect(AC.destination)}
 [60,62,64,67,69,72].forEach((n,i)=>{const s=t+i*.04,o=AC.createOscillator(),lp=AC.createBiquadFilter(),g=AC.createGain();o.type='triangle';o.frequency.value=440*Math.pow(2,(n+12-69)/12);lp.type='lowpass';lp.frequency.value=2600;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.2,s+.003);g.gain.exponentialRampToValueAtTime(.0001,s+.5);o.connect(lp).connect(g).connect(SN.rw);o.start(s);o.stop(s+.55)})}
function stepSound(){if(!G||G.done||G.jt==='fault')return;const CL=checklist(),cl=CL.map(c=>!!c[1]);if(!G.ck){G.ck=cl;return}let hit2=false;cl.forEach((ok,i)=>{if(ok&&!G.ck[i]&&cl.slice(0,i).every(Boolean))hit2=true;if(ok&&!G.ck[i]&&G.started)lbStep(CL[i][0])});G.ck=cl;if(hit2&&G.mode==='practice')ting()}

