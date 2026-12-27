/* ================= vacuum network ================= */
// node: {V (cubic inches), n (microns x cubic inches)}
const NC=3,HC=k=>Array.from({length:NC},(_,i)=>'H_'+k+i);
function node(V,p=ATMU){return{V,n:p*V}}
function buildNodes(){
 const N={};N.SH=node(60);N.SL=node(140);
 ['P_H','P_L','U_H','U_L'].forEach(k=>N[k]=node(.5));['F_H','F_L'].forEach(k=>N[k]=node(.6));
 N.PI=node(3);N.MB=node(1);N.MT=node(1);N.M1=node(.5);N.M2=node(.5);N.RG=node(.3);
 Object.keys(HOSES).forEach(k=>HC(k).forEach(c=>N[c]=node(k==='N'?.5:1.2)));
 G.N=N}
const P=id=>{if(id==='ATM')return ATMU;const n=G.N[id];return n?n.n/n.V:ATMU};
const hoseAt=p=>Object.keys(G.hoses).find(k=>G.hoses[k].a===p||G.hoses[k].b===p)||null;
const other=(k,p)=>{const h=G.hoses[k];return h.a===p?h.b:h.a};
const pumpPorts=()=>G.pump==='vp'?['pA','pB','p14']:['m1','m2'];
function fit(port){switch(port){
 case 'sysH':case 'sysL':{const s=port.slice(3);return G.port[s].tool?'U_'+s:'P_'+s}
 case 'sideH':return'F_H';case 'sideL':return'F_L';
 case 'pA':case 'pB':case 'p14':return'PI';case 'm1':return'M1';case 'm2':return'M2';case 'reg':return'RG'}}
const shOf=s=>{const p=G.port[s];return p.sh||(p.tool?((hoseAt('sys'+s)||!p.core)?'park':'tool'):'none')};
const shCoreOf=s=>{const p=G.port[s];return p.sh?!!p.shCore:!p.core&&!sv()};
function edges(){
 const E=[],e=(a,b,c,loc)=>E.push({a,b,c,loc});
 e('SH','SL',.08);
 ['H','L'].forEach(s=>{const p=G.port[s],S='S'+s,hose=hoseAt('sys'+s);
  if(sv()){if(p.t>0)e(S,'P_'+s,p.t===6?.5:30)}
  else{if(!p.core)e(S,'P_'+s,30);else if(!p.tool&&hose)e(S,'P_'+s,1.2)}
  if(p.tool){e('P_'+s,'F_'+s,30);if(p.tv)E.push({a:'F_'+s,b:'U_'+s,c:25,slow:p.tvT!=null?p:null});
   if(p.sideOpen&&G.gauge!=='side'+s&&!hoseAt('side'+s)){if(p.sideT==null)p.sideT=G.t;if(G.t-p.sideT<PUFF)e('F_'+s,'ATM',.02,{port:'side'+s,puff:p.sideT});else e('F_'+s,'ATM',SEEP,{port:'side'+s,seep:true})}else p.sideT=null;
   if(!hose&&shOf(s)!=='tool'&&!p.anim)e('U_'+s,'ATM',30,{port:'sys'+s})}
  else if(!hose){const open=sv()?p.t>0:!p.core;if(open)e('P_'+s,'ATM',30,{port:'sys'+s})}});
 if(G.pump==='jb'){if(G.pm.v1)e('PI','MT',25);['1','2'].forEach(i=>{e('MT','M'+i,30);if(!hoseAt('m'+i))e('M'+i,'ATM',30,{port:'m'+i})});if(!G.pm.on)e('PI','ATM',.0015,{pumpback:true})}
 Object.entries(G.hoses).forEach(([k,h])=>{const cs=HC(k),E0={a:cs[0],b:cs[NC-1]},sm=k!=='N'&&G.vh==='14',cc=k==='N'?8:sm?VH14.c:18;
  for(let i=0;i<NC-1;i++)e(cs[i],cs[i+1],cc);
  ['a','b'].forEach(end=>{const port=h[end];if(end==='a'&&hasBv(k)&&!h.bv)return;
   if(port)e(fit(port),E0[end],k==='N'?10:sm?VH14.e:25);else if(h.a||h.b)e(E0[end],'ATM',20,{hose:k,end})})});
 if(G.tf&&!G.tfFixed&&G.tf!=='sensor'){const k=G.tfK||(G.tf==='gasket'?'V1':'V2'),h=G.hoses[k],want=G.tf==='gasket'?(p=>p&&/^sys/.test(p)):(p=>p&&pumpPorts().includes(p)),end=want(h.a)?'a':want(h.b)?'b':null;if(end)e(HC(k)[end==='a'?0:NC-1],'ATM',.25,{hose:k,end,faint:true})}
 if(G.fault==='hoseLeak'&&!G.fixed){const h=G.hoses.V2,end=pumpPorts().includes(h.b)?'b':pumpPorts().includes(h.a)?'a':null;if(end)e(HC('V2')[end==='a'?0:NC-1],'ATM',K.lc,{hose:'V2',end,faint:true})}
 return E}
let EC=null;const dirty=()=>{EC=null};
// v12.37: the core tool side port has a Schrader core. Taking something off it gives a short puff, sized to the pressure behind it.
// v15.44: the core holds pressure in, but it isn't reliable under a vacuum, so an uncapped side port keeps leaking room air in (about like a small leak job).
const PUFF=.6,SEEP=.003;
// v15.45: a system above 0 psig is eased open to the running pump over a few seconds. This is how far the ball valve lets gas through, from cracked (0) to open (1).
const EASE=4,easeOpen=p=>p.tvT==null?1:Math.max(0,Math.min(1,(G.t-p.tvT)/EASE));
// a ball valve passes very little until it is well open: the pump note climbs over the first 3 seconds, then the valve swings the rest of the way
const easeFlow=x=>Math.pow(10,x<.75?-4.1+1.6*x:-2.9+11.6*(x-.75));
// v15.45: the room is an end point, not a path: two parts that are both open to the room are not connected to each other
function reach(from,stop,noSeep){const E=EC||(EC=edges()),seen=new Set([from]),q=[from];while(q.length){const x=q.shift();if(x==='ATM'&&from!=='ATM')continue;for(const e of E){if(noSeep&&e.loc&&e.loc.seep)continue;const y=e.a===x?e.b:e.b===x?e.a:null;if(y&&!seen.has(y)&&!(stop||[]).includes(y)){seen.add(y);q.push(y)}}}return seen}
function step(dt,sysSet){
 const N=G.N;if(!EC)EC=edges();const st=G.stat,pSys=P('SL');
 for(const ed of EC){const pa=P(ed.a),pb=P(ed.b),dp=pa-pb;if(Math.abs(dp)<1e-9)continue;
  if(ed.loc&&ed.loc.seep&&ed.b==='ATM'&&dp>0)continue;const src=dp>0?ed.a:ed.b,dst=dp>0?ed.b:ed.a,A=src==='ATM'?null:N[src],B=dst==='ATM'?null:N[dst];
  const Va=A?A.V:1e9,Vb=B?B.V:1e9,Ve=1/(1/Va+1/Vb),ec=ed.loc&&ed.loc.puff!=null?ed.c*Math.max(0,1-(G.t-ed.loc.puff)/PUFF):ed.slow?ed.c*easeFlow(easeOpen(ed.slow)):ed.c,C=(ed.a==='ATM'||ed.b==='ATM')?ec:ec*(1+(pa+pb)/2/1500);
  const n=Math.abs(dp)*Ve*(1-Math.exp(-C*dt/Ve));
  if(A){if(src==='SL'&&A.n>0)G.wv=Math.max(0,G.wv-n*G.wv/A.n);A.n-=n}if(B)B.n+=n;
  if(src==='ATM'){st.inn+=n;if(ed.loc)note(ed.loc,'in',n/dt);if(sysSet&&sysSet.has(dst)&&pSys<25000)G.f.airSys+=n}
  if(dst==='ATM'){st.out+=n;if(ed.loc)note(ed.loc,'out',n/dt)}}
 // pump
 const m=G.pm;
 if(!m.on){const pi=N.PI,ex=ATMU*pi.V;if(pi.n>ex){const d=(pi.n-ex)*(1-Math.exp(-8*dt));st.out+=d;pi.n-=d}}
 if(m.on){const Sp=G.pump==='vp'?230:172.8,pu=m.ballast?850:pumpFloor(m.oil),pi=N.PI,tg=pu*pi.V;
  st.pumpIn=P('PI');if(pi.n>tg)pi.n=tg+(pi.n-tg)*Math.exp(-Sp*dt/pi.V)}
 // moisture in the low side
 // water spread thin (on surfaces, in the oil) has a lower vapor pressure than a pool of free water, so the stall drops as the water comes out (v28)
 const pL=P('SL'),pw=G.wv/N.SL.V;
 if(G.m>0){const peq=psatW(G.Tw)*Math.min(1,G.m/K.mf);let Ev=K.h*Math.min(1,30000/pL)*(peq-pw);if(Ev<0)Ev=0;Ev=Math.min(Ev,G.m/dt);
  G.m-=Ev*dt;N.SL.n+=Ev*dt;G.wv+=Ev*dt;G.Tw+=(-K.kc*Ev+(.0004+.03*pL/(pL+20000))*(70-G.Tw))*dt;
  if(m.on&&st.pumpConn)m.oil=Math.min(1,m.oil+Ev*dt*(m.ballast?.15:1)*8e-8)}
 else G.Tw+=(.0004+.03*pL/(pL+20000))*(70-G.Tw)*dt;
 {const pw2=G.wv/N.SL.V;let E2=K.h2*(G.peq2-pw2);if(E2>0){N.SL.n+=E2*dt;G.wv+=E2*dt}}
 if(G.lk)N.SL.n+=G.lk*Math.max(0,ATMU-pL)/ATMU*dt;
 // nitrogen regulator: feeds its outlet up to the set pressure, never relieves
 if(G.n2.cyl&&G.n2.set>0){const tgt=fromPsig(G.n2.set),r=N.RG;if(P('RG')<tgt){const add=(tgt-P('RG'))*r.V*(1-Math.exp(-40*dt/r.V));r.n+=add;st.n2+=add}
  if(st.n2near){const k=K.nk*Math.log(tgt/(tgt-ATMU))/G.n2T;[[st.n2near,K.nl*k],[st.n2far,k]].forEach(([id,kk])=>{const nd=N[id],p=P(id);if(p<tgt){const add=(tgt-p)*nd.V*(1-Math.exp(-kk*dt));nd.n+=add;st.n2+=add}})}}}
function note(loc,kind,rate){const key=loc.port?'p:'+loc.port:'h:'+loc.hose+loc.end+(loc.faint?'f':'')+(loc.pumpback?'pb':'');const L=G.leaks[key]||(G.leaks[key]={loc,out:0,inn:0});
 if(kind==='out')L.out=Math.max(L.out,rate);else L.inn=Math.max(L.inn,rate)}

// the deepest the pump can pull with its oil in this shape (gas ballast closed), microns
function pumpFloor(oil){return(G.pump==='vp'?15:25)+900*Math.pow(oil,1.2)}
// v41: milky oil, not the system, is what held this pull up
function oilStall(p){return!!(p&&p.stall&&p.stallOil>.3&&pumpFloor(p.stallOil)>=.5*p.stall)}

// v42: what on the student's side can hold a pull up: gas ballast closed, each side open to its hose, tool problem fixed
function rigOK(){const open=s=>{const p=G.port[s];return!!hoseAt('sys'+s)&&(!p.tool||p.tv)&&(sv()?p.t>0&&p.t<6:!p.core)};return{ballast:!G.pm.ballast,H:open('H'),L:open('L'),tf:!G.tf||!!G.tfFixed}}
// v42: the ballast was open or a side was shut when this pull stalled, so the stall says nothing about moisture yet
const ballastStall=p=>!!(p&&p.stall&&p.rig&&!p.rig.ballast),sideStall=p=>!!(p&&p.stall&&p.rig&&(!p.rig.H||!p.rig.L));
// the thing that held a pull up is fixed: judge the same pull again from here
function pullRestart(){const f=G.f,n=f.pulls.length,pl=f.pulls[n-1];if(!pl)return;pl.stall=null;pl.samples=[];pl.dur=0;if(G.asked)delete G.asked['q'+n];if(G.evs)delete G.evs['st'+n]}

/* ================= skipping time ================= */
// The job runs in real time. The tray has permanent buttons to skip 5, 10 or 15 minutes, and a button that runs the job at 5 times real speed.
function skip(sec){if(!G||G.done)return;if(G.paused){log('The job is paused. Tap Resume first.','w');return}G.started=true;const g0=G.gauge?G.gDisp:null;for(let i=0;i<sec;i++){tick(1,true);if(G.done)break}
 const fm=v=>v>25000?'over range':`${Math.round(v).toLocaleString()} microns`;
 log(`Skipped ${sec/60} minutes.`+(g0!==null&&G.gauge?` The micron gauge went from ${fm(g0)} to ${fm(G.gDisp)}.`:''));dirty();render()}

/* ================= main tick ================= */
function tick(dtReal,skipping){
 if(!G||G.done)return;const dt=dtReal*TS*(skipping?1:rate());G.leaks={};G.stat={inn:0,out:0,n2:0,pumpIn:0,pumpConn:false};
 if(!EC)EC=edges();const sysSet=reach('SL');G.stat.pumpConn=G.pm.on&&sysSet.has('PI');
 {const f=G.f,pS0=Math.max(P('SL'),P('SH'));if(sysSet.has('PI')&&G.jt!=='fault'&&G.jt!=='tour'){if(!f.firstOpen){f.firstOpen={on:G.pm.on,p:pS0};if(!G.pm.on&&pS0<=ATMU*1.03)log('You opened the system to the pump before the pump was running. Start the pump first, then open the ball valves, so nothing can flow back into the system through a stopped pump.','w')}
  const vk=f.pulls.length+'/'+f.breaks.length;if(!G.pm.on&&pS0>ATMU*1.03&&f.ventK!==vk){f.ventK=vk;f.vented=(f.vented||0)+1;log('The system still had nitrogen pressure, and you opened it to a pump that isn\'t running. The nitrogen vents out through the stopped pump, and once it is down to 0 psig, room air can work back in the same way. Start the pump first, with the gas ballast open, then open the ball valves.','w')}}
  if(G.jt==='hook'&&G.stat.pumpConn&&!G.hookT){const allOpen=['H','L'].every(s=>G.port[s].tv)&&(G.pump!=='jb'||G.pm.v1);if(!G.hookC)G.hookC=performance.now();if(allOpen||performance.now()-G.hookC>8000){G.hookT=1;G.hookEnd=performance.now();G.hookBal=G.pm.ballast;if(allOpen&&!FAST())payStart();else setTimeout(finishHook,30)}}
  if(G.payoff)payStep(dtReal)
  {const hs=['H','L'].filter(s=>hoseAt('sys'+s)),nO=hs.filter(s=>G.port[s].tv).length;if(f.prevOpen===0&&nO>0&&nO<hs.length)f.opening=true;if(nO===hs.length||nO===0)f.opening=false;f.prevOpen=nO}}
 if(G.n2.cyl&&G.n2.set>0&&sysSet.has('RG')){const h=G.hoses.N,p=h.a==='reg'?h.b:h.a,sd=p&&/[HL]$/.test(p)?p.slice(-1):'H';G.stat.n2near='S'+sd;G.stat.n2far='S'+(sd==='H'?'L':'H')}
 const sub=Math.max(1,Math.ceil(dt/.005)),h=dt/sub;G.stat.dt=dt;for(let i=0;i<sub;i++)step(h,sysSet);if(EC&&EC.some(e=>e.loc&&e.loc.puff!=null&&G.t-e.loc.puff>=PUFF))dirty();['H','L'].forEach(s=>{const p=G.port[s];if(p.tvT!=null&&easeOpen(p)>=1){p.tvT=null;dirty()}});
 G.t+=dt;if(G.sw.run)G.sw.t+=dt;
 const gn=gaugeNode();if(gn){const bad=G.tf==='sensor'&&!G.tfFixed,tr=bad?P(gn)*1.25+420:P(gn);G.gDisp+=(tr-G.gDisp)*Math.min(1,dt/(bad?6:1.5))}
 if(G.t>=(G.nextS||0)){(G.hist||(G.hist=[])).push([G.t,G.gauge?G.gDisp:null,gaugeAtSys()]);G.nextS=G.t+5}
 watch(dt,sysSet);leakMsgs()}
const gaugeNode=()=>G.gauge?fit(G.gauge):null;
const gaugeAtSys=()=>G.gauge==='sideH'||G.gauge==='sideL';
function watch(dt,sysSet){
 const f=G.f,pS=Math.max(P('SL'),P('SH')),gn=gaugeNode(),conn=G.pm.on&&sysSet.has('PI');
 f.minSys=Math.min(f.minSys,pS);
 // pulls
 let pl=f.pulls[f.pulls.length-1];
 if(conn){if(!pl||pl.closed){if(!pl||pl.afterBreak||f.breaks.length>(pl.nb||0)){pl={t0:G.t,last:G.t,samples:[],stall:null,min:pS,nb:f.breaks.length,ballast0:G.pm.ballast,start:pS};f.pulls.push(pl);
     if(f.pulls.length===1){f.ballastFirst=G.pm.ballast;f.coresOutAtPull=sv()?['H','L'].every(s=>G.port[s].t>0&&G.port[s].t<6):['H','L'].every(s=>!G.port[s].core);f.bothSides=['SH','SL'].every(x=>reach(x).has('PI'))&&['H','L'].every(s=>hoseAt('sys'+s)&&pumpPorts().includes(other(hoseAt('sys'+s),'sys'+s)))}}
   else{pl.closed=false;pl.samples=[];pl.ts=0}} // v42: the rise while it was valved off is not part of the pull, so it can't look like a stall
  if(pl.stall&&pl.rig){const now=rigOK();if(Object.keys(now).some(k=>now[k]&&!pl.rig[k]))pullRestart()}
  pl.dur=(pl.dur||0)+dt;pl.min=Math.min(pl.min,pS);pl.ts=(pl.ts||0)+dt;if(pl.ts>=10){pl.ts=0;pl.samples.push(pS);if(pl.samples.length>13)pl.samples.shift()}
  if(!pl.stall&&pl.dur>=180&&pl.samples.length>=13&&pS>TARGET&&pS<25000){const old=pl.samples[0];if(pS>.75*old){pl.stall=Math.round(gaugeAtSys()?G.gDisp:pS);pl.stallOil=G.pm.ballast?0:G.pm.oil;pl.rig=rigOK()}}
  if(f.ballastCloseAt===null&&!G.pm.ballast&&f.ballastWasOpen)f.ballastCloseAt=pS;if(G.pm.ballast)f.ballastWasOpen=true;
  if(G.pm.oil>.3&&pS<1500)f.oilDirtyPull=true}
 // v16.48: time on the pump counts only while the pump is open to the system, so a long pump or rig test isn't held against the gauge
 if(G.pm.on){if(gaugeAtSys())f.gSysT=(f.gSysT||0)+dt;else if(conn&&G.gauge==='p14')f.gPumpT=(f.gPumpT||0)+dt}
 // v41: a pull ends when the system is shut off from the pump, whether or not the pump keeps running (it does since v37)
 if(!conn&&pl)pl.closed=true;
 // nitrogen breaks: the system goes above 25,000 microns with nitrogen
 const n2in=sysSet.has('RG')&&G.n2.cyl;let br=f.breaks[f.breaks.length-1];
 if(pS>25000&&f.minSys<25000&&n2in&&(!br||br.done)){const prev=f.pulls[f.pulls.length-1];br={t0:G.t,peak:0,held:0,stall:prev?prev.stall:null,pullDur:prev?prev.dur:0,pumpOn:conn};f.breaks.push(br);mark('N2 in','n');if(conn&&!f.msg.n2pump){f.msg.n2pump=true;log('Nitrogen is going straight into the running pump. Close the core tool ball valves first, so the nitrogen goes into the system only.','w')}}
 // v16.48: oil that is cloudy during a break has to be changed. f.oilC: seen (cloudy in the break), skip (pulled again without a change), ok (changed)
 if(br&&!br.done&&G.pm.oil>OILWET&&!G.oilAnim){if(!conn)f.oilC=f.oilC==='skip'?'skip':'seen';else if(f.oilC==='seen')f.oilC='skip'}
 if(br&&!br.done){if(conn&&br.conn===false)br.openP=psig(pS);br.conn=conn;br.peak=Math.max(br.peak,psig(pS));if(psig(pS)>=.5)br.held+=dt;if(br.peak>20&&!f.overP){f.overP=true;log(`The trainer is at ${Math.round(psig(pS))} psig of nitrogen. A vacuum break only needs 10 to 15 psig.`,'w')}
  // v42: nitrogen let in with the pump still open to the system: the pull after it is a new pull, judged on its own stall
  if(pS<25000){br.done=true;if(pl&&!pl.closed&&(pl.nb||0)<f.breaks.length)pl.closed=true}}
 if(br&&!br.done&&!br.atm&&Math.min(P('SL'),P('SH'))>=ATMU){br.atm=true;log('Both sides of the system are up to 0 psig now.','g')}
 // v17.59: a purge flows in one core tool and out the other. br.sw keeps the seconds for each side the nitrogen went in, because both ways are needed
 if(br&&!br.done&&n2in&&G.stat.n2near){const s=G.stat.n2near.slice(-1),o=s==='H'?'L':'H',nm=x=>SETUP[G.ps][x].toLowerCase();if(Object.values(G.leaks).some(L=>L.loc.port==='sys'+o&&L.out>2000)){if(gaugeAtSys())br.gaugeT=(br.gaugeT||0)+dt;const okS=G.n2.set>=5&&G.n2.set<=10,sw=br.sw||(br.sw={H:0,L:0});
  if(okS){br.sweepT=(br.sweepT||0)+dt;const was=sw[s];sw[s]+=dt;if(was<2&&sw[s]>=2)log(`Nitrogen is flowing in the ${nm(s)} and out the ${nm(o)}. Keep it flowing for at least ${SWEEP} seconds.`,'g');if(sw[s]>=SWEEP)ev('sw'+s+f.breaks.length,`Purged from the ${nm(s)} side for ${SWEEP} seconds.`)}
  else if(!br.swWarn){br.swWarn=true;log(`The regulator is at ${G.n2.set} psig. Purge at 5 to 10 psig.`,'w')}}}
 {const hn=G.hoses.N;if((hn.a||hn.b)&&!hn.purged){
   if(G.n2.cyl&&Object.values(G.leaks).some(L=>L.loc.hose==='N'&&L.out>2000)){hn.pt=(hn.pt||0)+dt;hn.air=(hn.air==null?1:hn.air)*Math.exp(-dt/purgeTau());if(hn.air<.05){hn.purged=true;f.purgedOk=true;log('Hose purged: nitrogen has pushed the air out of it.','g')}}
   else if(reach(HC('N')[1]).has('SL')&&(P('SL')<ATMU*.98||n2in)){hn.airIn=true;hn.purged=true;f.airSys+=1.5*ATMU*(hn.air==null?1:hn.air);f.msg.hoseAir=true;log('The refrigerant hose was full of room air, and that air just went into the system. Purge the hose with nitrogen before you open it to the system.','w')}}}
 br=f.breaks[f.breaks.length-1];if(pS>25000&&!n2in&&f.minSys<25000&&!(br&&!br.done)&&!f.msg.airBreak&&!f.msg.sysIn){f.msg.airBreak=true;log('The system went back up to atmosphere without nitrogen: air got in. Never open a system in a vacuum to the room. Break a vacuum with dry nitrogen only.','w')}
 // hold (valved off, gauge reading the system)
 const iso=!conn&&!reach('SL',null,true).has('ATM')&&gn&&gaugeAtSys()&&reach(gn).has('SL');let hd=f.holds[f.holds.length-1];
 if(iso&&pS<25000){if(!hd||hd.done){hd={t0:G.t,start:G.gDisp,max:G.gDisp,samples:[],atTools:atTools(),pass:false,done:false,dur:0,ts:0};f.holds.push(hd);mark('Valved off','h');G.sw.hold=G.t}
  hd.dur+=dt;hd.max=Math.max(hd.max,G.gDisp);hd.ts+=dt;if(hd.ts>=15){hd.ts=0;hd.samples.push(Math.round(G.gDisp))}
  if(!hd.pass&&!hd.failed&&hd.max>HOLD&&hd.start<=HOLD){hd.failed=true}
  if(!hd.pass&&hd.dur>=HOLDS&&hd.start<=HOLD&&!hd.failed){hd.pass=true;f.holdOk=true;hd.endGauge=G.gDisp}}
 else if(hd&&!hd.done){hd.done=true;hd.end=G.gDisp;G.sw.hold=null}
 // pump test: gauge on the pump's 1/4" port, pump running, nothing open to it. Rig test: same gauge, both vacuum hoses on closed core tools.
 {const atP=G.gauge==='p14'&&G.pm.on&&!sysSet.has('PI'),hs=['V1','V2'].filter(k=>{const h=G.hoses[k];return pumpPorts().includes(h.a)||pumpPorts().includes(h.b)}),rig=hs.length===2&&['V1','V2'].every(k=>{const h=G.hoses[k];return/^sys/.test(h.a)||/^sys/.test(h.b)})&&['H','L'].every(s=>G.port[s].tool&&!G.port[s].tv);
  const kind=!atP?null:hs.length===0?'pump':rig?'rig':null;if(kind!==f.tk){f.tk=kind;f.tkT=0}if(kind){f.tkT+=dt;if(f.tkT>=45){const v=Math.round(G.gDisp),pre=f.pulls.length===0;
   if(kind==='pump'){if(!f.pumpTest||f.pumpTest.v!==v){const was=f.pumpTest;f.pumpTest={v,pre,ok:v<PUMPOK,bal:G.pm.ballast,oil:G.pm.oil};if(!was||was.ok!==f.pumpTest.ok)log(`Pump test: ${v.toLocaleString()} microns at the pump with nothing connected. `+(v<PUMPOK?'The pump and its oil are healthy.':'Too high for a bare pump. Check the oil and the gas ballast. If those are fine, suspect the gauge sensor.'),v<PUMPOK?'g':'w')}}
   else{const ref=f.pumpTest?f.pumpTest.v:60;const ok=v<ref+120;if(!f.rigTest||f.rigTest.ok!==ok){f.rigTest={v,pre,ok};if(ok&&G.warns){G.warns=G.warns.filter(w=>!/^Rig test:/.test(w));warnsUI()}log(`Rig test: ${v.toLocaleString()} microns with both hoses on. `+(ok?'Close to the pump test, so the hoses and fittings are tight.':`Much higher than the pump alone${f.pumpTest?` (${f.pumpTest.v.toLocaleString()})`:''}. Something in the hoses or fittings is leaking. Check each hose gasket and flare nut.`),ok?'g':'w')}else f.rigTest.v=v}}}}
 // auto-speed events: slow to real time and say why (Practice)
 const np=f.pulls.length,nb=f.breaks.length,nh=f.holds.length,brk=f.breaks[nb-1];
 if(conn&&G.pm.ballast&&pS<3500&&pS>800)ev('bal'+np,'The gauge reads about 3,000 microns. Time to close the gas ballast.');
 if(pl&&pl.stall&&conn&&gaugeAtSys())ev('st'+np,`The pull has stalled at about ${pl.stall.toLocaleString()} microns. The graph has gone flat. Decide your next step.`);
 if(conn&&gaugeAtSys()&&G.gDisp<TARGET)ev('lo'+np,'The system is below 300 microns.',false);
 if(conn&&gaugeAtSys()&&G.gDisp<TARGET&&pl&&pl.samples.length>=13&&pS>.85*pl.samples[0])ev('lv'+np,'Below 300 and the graph has leveled off. Time to valve off.');
 if(hd&&!hd.done){ev('h0'+nh,'Valved off. The 10-minute hold has started. Watch the graph.',false);if(hd.dur>=60)ev('h1'+nh,'One minute into the hold. Is the reading leveling off or still climbing?',false);if(hd.pass)ev('hp'+nh,'10 minutes at or under 300 microns. Make your call.');if(hd.failed)ev('hf'+nh,'The reading went above 300 during the hold.',false);if(!hd.pass&&hd.dur>=HOLDS)ev('hd'+nh,hd.start>HOLD?'10 minutes are up. It started above 300, so it can\'t pass. Make your call.':'10 minutes are up. It went above 300, so the hold didn\'t pass. Make your call.')}
 if(brk&&!brk.done){if(brk.peak>=10)ev('b1'+nb,'The system is up to 10 psig with nitrogen.',false);if(brk.held>=300)ev('b5'+nb,'The nitrogen has sat for 5 minutes.')}
 }
function ev(k,msg,stay=true){const E=G.evs||(G.evs={});if(E[k])return;E[k]=true;if(!auto||G.mode==='checkoff')return;G.slowUntil=stay?Infinity:performance.now()+6000;if(G.mode==='practice'&&msg){log(msg,'g');ting()}}
// Auto speed: fast while the student is only waiting on the pump, the nitrogen or the hold; real time for anything that needs a decision.
// v16.49: real time while a menu is open: on a small phone a tap near two parts asks which one, and the pull ran on past the ballast point meanwhile
function rate(){if(!G)return 1;if(G.payoff)return['H','L'].some(s=>G.port[s].tvT!=null)?1:18;if(G.jt==='tour')return G.tour.i>=4&&!tourReady()?PAYRATE:1;if(!auto)return speed;const now=performance.now();if(G.menu||G.pending||G.tool||G.oilAnim||G.purge||['H','L'].some(s=>G.port[s].anim||G.port[s].tvT!=null))return 1;if(now<(G.slowUntil||0))return 1;
 const f=G.f,br=f.breaks[f.breaks.length-1],hd=f.holds[f.holds.length-1],wait=G.stat.pumpConn||(br&&!br.done&&!G.n2.cyl)||(br&&!br.done&&br.peak>=1)||(hd&&!hd.done)||G.sw.run;return wait?(G.mode==='checkoff'?10:20):1}
// v16.47: the hook-up drill is timed and graded when it is opened to the running pump, then the student gets to watch it pull down before the score
const PAYRATE=12,PAYMAX=16;
function payStart(){G.payoff={r:0};G.tool=null;G.pending=null;G.paused=false;closeMenu();payUI();setTimeout(()=>{if(G&&G.payoff)render()},0)}
function payStep(dt){const y=G.payoff;y.r+=dt;if(!y.end&&G.pm.ballast&&G.gauge&&G.gDisp<3000){G.pm.ballast=false;dirty();log('Gas ballast closed near 3,000 microns.');setTimeout(()=>{if(G&&!G.done)render()},0)}
 if(!y.end&&gaugeAtSys()&&G.gDisp<295)y.end=y.r+1.5;if(y.r>=Math.min(PAYMAX,y.end||PAYMAX)&&!y.fin){y.fin=1;setTimeout(payEnd,0)}}
function payEnd(){if(G&&G.payoff&&!G.done){G.payoff=null;payUI();finishHook()}}
function payUI(){let b=$('payskip');if(!b){b=document.createElement('button');b.id='payskip';b.className='g';b.textContent='Skip to my score';b.onclick=payEnd;$('bw').appendChild(b)}b.hidden=!(G&&G.payoff)}
function checkOff(){const f=G.f;if(G.pm.wasOn&&!G.pm.offChecked){G.pm.offChecked=true;const open=reach('PI').has('SL');if(open){f.offOpen=true;if(G.pump==='jb'){f.suck=true;log('The pump stopped while it was still open to the system. Air and oil can leak back through a stopped pump. Isolate the pump before you turn it off.','w')}else log('The pump stopped while it was still open to the system. This pump has an anti suck-back design, but the habit is to isolate the pump first.','w')}}}
function atTools(){return['H','L'].every(s=>{const p=G.port[s];return!p.tool||!p.tv||!hoseAt('sys'+s)})&&['H','L'].some(s=>G.port[s].tool)}
const MSG={
 sysIn:'Air is rushing into the system through an open port. It is in a vacuum, so any open fitting pulls room air and moisture in. Close it.',
 pumpIn:'Air is being pulled into an open hose port on the evacuation manifold. Close the manifold valve or put a hose on the port.',
 hoseIn:'Air is being pulled in through a hose end that isn\'t connected. Connect the hose, or close the core tool ball valve and take the hose off.',
 hoseOut:'Nitrogen is blowing out of a hose end that isn\'t connected.'};
function leakMsgs(){Object.values(G.leaks).forEach(L=>{const l=L.loc;if(l.faint||l.pumpback||l.seep)return;let k=null;
 if(L.inn>200){k=l.port?(/^(sys|side)/.test(l.port)?(reach(fit(l.port)).has('SL')?'sysIn':null):(G.pm.on&&reach(fit(l.port)).has('PI')?'pumpIn':null)):'hoseIn'}else if(L.out>2000&&!l.port&&l.hose!=='N')k='hoseOut';
 if(k&&!G.f.msg[k]){G.f.msg[k]=true;log(MSG[k],'w')}})}

