/* ================= actions ================= */
// v17.59: the hose moves of a nitrogen purge. Both vacuum hoses come off and go back on with one button each, and so does the move to the other core tool.
const toolsShut=()=>['H','L'].every(s=>!G.port[s].tv);
const nEnd=()=>{const h=G.hoses.N;return[h.a,h.b].find(x=>x&&x!=='reg')||null}; // where the refrigerant hose is on the system
const purgeSide=()=>gaugeAtSys()?G.gauge.slice(-1):G.gs||'L'; // the side the micron gauge is on, or was on before it came off for the purge
const parkShaft=s=>{const p=G.port[s];if(p.tool&&shOf(s)==='tool'){p.sh='park';p.shCore=false;return true}return false};
function takeOff(x){const h=G.hoses[x];['a','b'].forEach(e=>{const p=h[e];if(p&&(e==='b'||h.bv||!hasBv(x))){const fn=fit(p);if(fn&&P(fn)<25000&&reach(fn).has('SL')&&!G.f.msg.unhoseSys){G.f.msg.unhoseSys=true;log('That hose was still open to the system in a vacuum. Air rushed in when it came off. Close the core tool ball valve before you take a hose off.','w')}}});
 if(x!=='N'&&h.a&&h.b)h.was={a:h.a,b:h.b};
 ['a','b'].forEach(e=>{if(h[e]&&h[e].startsWith('side'))G.port[h[e].slice(4)].sideOpen=true});
 ['a','b'].forEach(e=>roomU(h[e]));
 HC(x).forEach(c=>G.N[c].n=ATMU*G.N[c].V);h.a=h.b=null;h.bv=false;h.purged=false;h.airIn=false;h.pt=0;h.air=1;if(x==='N')G.purge=null;if(G.pending&&G.pending.k===x)G.pending=null;dirty()}
// the end of a closed core tool goes to room pressure when its hose comes off
function roomU(p){if(p&&/^sys/.test(p)){const s=p.slice(3),pp=G.port[s];if(pp.tool&&!pp.tv)G.N['U_'+s].n=ATMU*G.N['U_'+s].V}}
// the system end of the refrigerant hose comes off with its ball valve closed. It stays on the regulator and stays full of nitrogen.
function nOff(){const h=G.hoses.N,p=nEnd();if(!p)return;h.bv=false;if(p.startsWith('side'))G.port[p.slice(4)].sideOpen=true;roomU(p);if(h.a===p)h.a=null;else h.b=null;dirty()}
// each vacuum hose goes back where it was, or to the first free pump port
function vacOn(){const pp=pumpPorts().filter(x=>x!=='p14');['V1','V2'].forEach(k=>{const h=G.hoses[k];if((h.a||h.b)&&!(h.a&&h.b))takeOff(k)});
 ['H','L'].forEach(s=>{const id='sys'+s,fr=['V1','V2'].filter(k=>!G.hoses[k].a);if(hoseAt(id)||!fr.length)return;const was=k=>{const w=G.hoses[k].was;return w&&(w.a===id||w.b===id)?w:null},k=fr.find(was)||fr[0],w=was(k),h=G.hoses[k],p0=w&&(w.a===id?w.b:w.a),p=pp.includes(p0)&&!hoseAt(p0)?p0:pp.find(x=>!hoseAt(x));if(!p)return;parkShaft(s);h.a=id;h.b=p;h.bv=true;dirty()})}
const FAST=()=>!!((window.__T&&window.__T.fast)||(G&&G.prefill));
function act(a,x){act0(a,x);if(G&&G.readDone&&!G.done)finish();jobSave(true)}
function act0(a,x){
 if(!G||G.done||G.payoff)return;if(a==='tag'){const fst=!G.tagRead;G.tagRead=true;if(fst)log(G.story+(G.p0>0?` It is at about ${G.p0} psig now.`:''),'g');render();tagShow();return}if($('tagcard'))$('tagcard').hidden=true;if(G.mode!=='checkoff'&&!G.paused&&!['seltool','flip','sw','call','hose','tp','grab','purgestop'].includes(a)){try{const c=structuredClone(G);c.log=G.log.slice();SNAP.push(c);if(SNAP.length>12)SNAP.shift()}catch(e){}}if(G.paused){log('The job is paused. Tap Resume to keep working.','w');return}if(G.jt==='hook'&&!G.rt0)G.rt0=performance.now();if(!G.started){G.started=true;lbStart()}G.slowUntil=Math.max(G.slowUntil===Infinity?0:(G.slowUntil||0),performance.now()+1500);const m=G.pm;
 switch(a){
 case 'tool':{const p=G.port[x];if(hoseAt('sys'+x)||(G.gauge==='side'+x)||hoseAt('side'+x)){log('Take the hose and gauge off the core tool before you take it off.','w');break}
  if(p.anim)break;if(p.tool&&!sv()&&!p.core&&P('S'+x)<25000)log('You took the core tool off with the core out, and the system is in a vacuum. Air rushed in.','w');
  p.tool=!p.tool;if(!p.tool)p.tv=false;p.sh=p.tool?'tool':undefined;p.shCore=false;G.N['F_'+x]=node(.6);G.N['U_'+x]=node(.5);
  log(p.tool?`Core tool on the ${SETUP[G.ps][x].toLowerCase()} port. Ball valve closed.`:'Core tool removed.');break}
 case 'core':{const p=G.port[x];if(!p.tool||p.anim)break;if(sv()){log('This service valve gauge port has no core to pull. The core tool works here as a valve with a side port.','w');break}
  if(hoseAt('sys'+x)){log('The hose is on the core tool where the shaft goes, so the core can\'t be reached. Take the hose off first.','w');break}
  if(!p.core){log('That core is already out. To put it back, grab the shaft from the top of the compressor.','w');break}
  if(shOf(x)!=='tool'){log('The shaft is off this core tool. Grab it from the top of the compressor and put it back on first.','w');break}
  p.sh='tool';if(FAST()){coreOutDone(x);p.sh='park'}else{p.anim={kind:'out',t0:performance.now()};log('Pulling the core: valve open, shaft in, unthread, pull back, valve closed.')}break}
 case 'grab':{const p=G.port[x];if(p.anim||shOf(x)!=='park')break;if(G.pending&&G.pending.placed){log('Finish placing the hose first.','w');break}G.pending=null;G.tool=G.tool==='shaft:'+x?null:'shaft:'+x;break}
 case 'shaftin':{const p=G.port[x];if(!p.tool||p.anim||shOf(x)!=='park')break;
  if(hoseAt('sys'+x)){log('The hose is on the core tool where the shaft goes. Take the hose off first.','w');break}
  p.shCore=shCoreOf(x);p.sh='park';G.tool=null;if(FAST()){if(p.shCore){p.core=true;p.shCore=false}p.sh='tool';p.tv=false}else{p.anim={kind:'in',t0:performance.now()};log(p.shCore?'Putting the core back: shaft on, valve open, thread the core in, pull back, valve closed.':'Shaft going back on the core tool.')}break}
 case 'tv':{const p=G.port[x];if(!p.tool)break;if(G.tool==='shaft:'+x){act('shaftin',x);return}if(p.anim)break;p.tv=!p.tv;
  p.tvT=p.tv&&m.on&&P('F_'+x)>ATMU*1.03&&reach('U_'+x).has('PI')?G.t:null;log(`${SETUP[G.ps][x]} core tool ball valve ${p.tvT!=null?'opening slowly. Listen to the pump load up':p.tv?'opened':'closed'}.`);break}
 case 'svin':case 'svout':{const p=G.port[x],w=p.t;p.t=Math.max(0,Math.min(6,p.t+(a==='svin'?1:-1)));if(p.t===w){log(p.t===0?'Already backseated. The stem won\'t turn out farther.':'Already frontseated. The stem won\'t turn in farther.','w');break}
  log(`${SETUP[G.ps][x]}: ${svTxt(p.t)}.${p.t===6?' Frontseated closes off part of the system.':p.t===0?' The gauge port is closed off from the system.':''}`,p.t===6?'w':'');break}
 case 'bv':{const h=G.hoses[x];if(!hasBv(x)||(!h.a&&!h.b))break;h.bv=!h.bv;log(`${HOSES[x].n} ball valve ${h.bv?'opened':'closed'}.`);break}
 case 'mv':m.v1=!m.v1;log(`Evacuation manifold valve ${m.v1?'opened':'closed'}.`);break;
 case 'power':if(G.oilAnim&&G.pump==='jb'&&!m.on){log('Wait for the oil change to finish before you start the pump.','w');break}m.on=!m.on;mark(m.on?'Pump on':'Pump off','p');if(m.on){m.wasOn=true;m.offChecked=false}else{dirty();checkOff()}log(m.on?'Pump started.':'Pump off.');break;
 case 'ballast':m.ballast=!m.ballast;if(!m.ballast)mark('Ballast shut','b');log(`Gas ballast ${m.ballast?'opened':'closed'}.`);break;
 case 'oil':{if(G.pump==='jb'&&m.on){log('Turn this pump off before you drain the oil. Isolate it from the system first.','w');break}
  if(G.oilAnim)break;G.f.oilChanges=(G.f.oilChanges||0)+1;if(G.f.pulls.length===0)G.f.oilBefore=true;
  if(FAST()){finishOil(m.oil);break}
  G.oilAnim={t0:performance.now(),pump:G.pump,old:m.oil,step:-1};log(G.pump==='vp'?'Oil change: watch the steps. This pump can keep running.':'Oil change: watch the steps.','g');break}
 case 'purge':{const h=G.hoses.N,onReg=h.a==='reg'||h.b==='reg';if(G.purge)break;
  if(!onReg){log('Put one end of the refrigerant hose on the nitrogen regulator first.','w');break}
  if(!G.n2.cyl||G.n2.set<=0){log('Open the nitrogen cylinder and set the regulator to a few psig first. The purge uses nitrogen to push the air out of the hose.','w');break}
  if(h.purged){log(h.airIn?'Too late to purge: the air in the hose already went into the system.':'The hose is already purged.');break}
  if(FAST()){h.air=0;donePurge();return}
  if(h.air==null)h.air=1;G.purge={t0:performance.now(),held:0};if(!G.f.purgeMsg){G.f.purgeMsg=true;log('Purging the refrigerant hose: the far fitting is cracked loose, and nitrogen is pushing the air out ahead of it. Let go to snug it back up.')}break}
 case 'purgestop':{if(G.purge)endPurge();return}
 case 'cyl':G.n2.cyl=!G.n2.cyl;log(`Nitrogen cylinder valve ${G.n2.cyl?'opened':'closed'}.`);break;
 case 'reg':{const d=+x,s0=G.n2.set;G.n2.set=Math.max(0,Math.min(30,d>0?(s0<5?s0+1:s0+5):(s0<=5?s0-1:s0-5)));break}
 case 'sw':if(x==='go'){G.sw.run=!G.sw.run}else{G.sw.run=false;G.sw.t=0}break;
 case 'seltool':if(G.pending&&G.pending.placed){log('Finish placing the hose first.','w');break}G.pending=null;G.tool=G.tool===x?null:x;break;
 case 'tp':{const [w,s2]=x.split(':');if(w==='coretool')act('tool',s2);else if(w==='shaft')act('shaftin',s2);return}
 case 'gauge':{const pt0=x;if(G.gauge===pt0){if(pt0.startsWith('side'))G.gs=pt0.slice(4);G.gauge=null;G.tool=null;offSide(pt0,'Micron gauge');break}
  if(G.gauge){log('The micron gauge is already on '+PORTS[G.gauge].toLowerCase()+'. Take it off first.','w');break}
  if(hoseAt(pt0)){log('That port has a hose on it.','w');break}
  if(pt0.startsWith('side')&&!G.port[pt0.slice(4)].tool){log('Put a core tool on first. The side port is on the core tool.','w');break}
  G.gauge=pt0;if(pt0.startsWith('side'))G.port[pt0.slice(4)].sideOpen=false;G.gDisp=P(fit(pt0));G.tool=null;log(`Micron gauge on the ${PORTS[pt0].toLowerCase()}.`);break}
 case 'cap':{const p=G.port[x];p.sideOpen=false;log(`Cap back on the ${SETUP[G.ps][x].toLowerCase()} core tool side port.`);break}
 case 'vh':{if(['V1','V2'].some(k=>G.hoses[k].a||G.hoses[k].b)){log('Take the vacuum hoses off before you swap them.','w');break}setVh(x);$('vhdlg').hidden=true;log(x==='38'?'You grabbed the two 3/8" vacuum hoses: short, black, vacuum-rated.':'You grabbed a red and a blue 1/4" refrigerant hose from the gauge set.');break}
 case 'hose':{if((x==='V1'||x==='V2')&&needVh()){openVh();return}G.tool=null;if(G.pending&&G.pending.k===x){if(G.pending.placed)break;G.pending=null;break}
  if(G.pending&&G.pending.placed){log('Finish placing the other hose first.','w');break}G.pending={k:x,first:'a',placed:false};log(hasBv(x)?`${HOSES[x].n}: tap a port for one end. The ball-valve end goes on the system side, the plain end on the regulator.`:`${HOSES[x].n}: tap the port for one end.`);break}
 case 'flip':if(G.pending&&!G.pending.placed){G.pending.first=G.pending.first==='a'?'b':'a';log(`Now placing the ${G.pending.first==='a'?'ball-valve':'plain'} end first.`)}break;
 case 'unhose':takeOff(x);log(`${HOSES[x].n} taken off.`);break;
 case 'vacoff':{const on=['V1','V2'].filter(k=>G.hoses[k].a||G.hoses[k].b);if(!on.length)break;if(!toolsShut()){log('Close both core tool ball valves before you take the vacuum hoses off.','w');break}
  on.forEach(takeOff);const mv=G.pump==='jb'&&m.v1;if(mv){m.v1=false;G.mvBack=true}log((mv?'Evacuation manifold valve closed. ':'')+(on.length>1?'Both vacuum hoses are off.':'The vacuum hose is off.'));break}
 case 'vacon':{if(!toolsShut()){log('Close both core tool ball valves before you put the vacuum hoses back on.','w');break}if(['H','L'].some(s=>G.port[s].anim)){log('Wait for the core tool shaft.','w');break}
  const n0=nEnd();if(n0&&/^sys/.test(n0))nOff();else if(n0)G.hoses.N.bv=false;vacOn();const mv=G.pump==='jb'&&G.mvBack&&!m.v1;if(mv)m.v1=true;G.mvBack=false;
  log((n0?/^sys/.test(n0)?'Refrigerant hose off the core tool, with its ball valve closed. ':'Refrigerant hose ball valve closed. ':'')+'Both vacuum hoses are back on.'+(mv?' Evacuation manifold valve open.':''));break}
 case 'nmove':{const n0=nEnd();if(!n0)break;const to=n0.slice(-1)==='H'?'L':'H';if(!toolsShut()){log('Close both core tool ball valves before you move the refrigerant hose.','w');break}if(hoseAt('sys'+to)){log('Take the vacuum hoses off first.','w');break}
  const bv=G.hoses.N.bv;nOff();parkShaft(to);G.hoses.N.a='sys'+to;G.hoses.N.bv=bv;log(`Refrigerant hose moved to the ${SETUP[G.ps][to].toLowerCase()} core tool. Its ball valve was closed for the move, so the hose stayed full of nitrogen.`);break}
 case 'port':{const Pn=G.pending;if(!Pn)break;if(hoseAt(x)||G.gauge===x){log('That port already has something on it.','w');break}
  if(hasBv(Pn.k)&&!Pn.placed)Pn.first=x==='reg'?'b':'a';
  const ok=HOSES[Pn.k].sz==='3/8'?['sysH','sysL','pA','pB','m1','m2'].includes(x):['sysH','sysL','sideH','sideL','reg'].includes(x);
  if(!ok){log(HOSES[Pn.k].sz==='3/8'?'A vacuum hose goes from a core tool to the pump.':'The 1/4" refrigerant hose goes from the nitrogen regulator to a core tool or its side port.','w');break}
  if(x.startsWith('side')&&!G.port[x.slice(4)].tool){log('Put a core tool on first. The side port is on the core tool.','w');break}
  const h=G.hoses[Pn.k];
  if(x==='sysH'||x==='sysL'){const s3=x.slice(3),pp=G.port[s3];if(pp.anim){log('Wait for the core tool shaft.','w');break}if(parkShaft(s3)){log('Core tool shaft unscrewed and parked on the compressor by its magnet, to make room for the hose.')}}
  if(x.startsWith('side'))G.port[x.slice(4)].sideOpen=false;
  if(!Pn.placed&&hasBv(Pn.k)&&h[Pn.first==='a'?'b':'a']){h[Pn.first]=x;G.pending=null;log(`${HOSES[Pn.k].n} on the ${PORTS[x].toLowerCase()}.`)}
  else if(!Pn.placed){h[Pn.first]=x;Pn.placed=true;log(hasBv(Pn.k)?`${PORTS[x]}: ${Pn.first==='a'?'ball-valve':'plain'} end on. Tap the port for the other end.`:`${PORTS[x]}: one end on. Tap the port for the other end.`)}
  else{const e2=Pn.first==='a'?'b':'a';if(h[Pn.first]===x)break;h[e2]=x;G.pending=null;if(!hasBv(Pn.k))h.bv=true;log(hasBv(Pn.k)?`${HOSES[Pn.k].n}: ball valve at ${PORTS[h.a]}, plain end at ${PORTS[h.b]}.`:`${HOSES[Pn.k].n}: ${PORTS[h.a]} to ${PORTS[h.b]}.`)}break}
 case 'call':{if(G.sa==='hold'&&G.readDone)break;G.f.calls.push({k:x,t:G.t,hold:G.f.holds.length?G.f.holds[G.f.holds.length-1]:null});if(G.sa==='hold'){G.readDone=true;log(`You called it: ${{done:'tight and dry',wet:'still wet',leak:'leak',unsure:'can\'t tell yet'}[x]}. The drill is over: your read is graded below.`,'g');break}
  log(x==='unsure'?'You called it: can\'t tell yet. Break with nitrogen and pull again, then compare where it stalls: lower means moisture, about the same means a leak.':x==='done'?'You called it: tight and dry. Finish the job when you\'re ready.':x==='wet'?'You called it: still wet. Break with nitrogen and pull again.':'You called it: a leak. Stop here. The next step is a nitrogen pressure test to find it. Finish the job.',x==='leak'&&G.sa!=='hold'?'w':'g');if(G.sa==='hold')G.readDone=true;break}
 }
 dirty();render()}
function offSide(pt0,what){const s=pt0.startsWith('side')?pt0.slice(4):null;
 if(!s){log(`${what} taken off.`);return}G.port[s].sideOpen=true;const pv=P('F_'+s);
 const pg=psig(pv);log(pv<25000?`${what} off the side port while the system is in a vacuum. Room air is leaking in: a Schrader core doesn't seal reliably under a vacuum. Tap the port to cap it.`:pg>1?`${what} off the side port. A short puff of nitrogen came out before the Schrader core seated. Tap the port to put the cap back on.`:`${what} off the side port. Tap the port to put the cap back on.`,pv<25000?'w':'')}
/* ---------- oil change (watch only) ---------- */
// Steps follow the Fieldpiece VP87 manual (RunQuick, pump can run) and common practice for a standard drain-plug pump.
const OILSTEPS={vp:[[0,2.5,'Set an empty container under the drain valve.'],[2.5,4,'Open the drain ball valve: turn the handle in line with the drain.'],[4,10,'The old oil drains out, and solids and sludge with it. The pump keeps running and keeps its vacuum.'],[10,11.5,'Close the drain valve: turn the handle across the drain.'],[11.5,13,'Unscrew the fill cap a quarter turn counterclockwise.'],[13,14.5,'Open the vacuum pump oil.'],[14.5,20,'Pour in fresh oil until the level is between MIN and MAX.'],[20,21.5,'Put the fill cap back on.'],[21.5,24,'Clear oil between MIN and MAX. The old oil goes for proper disposal.']],
 jb:[[0,2.5,'The pump is isolated and off. Change the oil while the pump is still warm, so the dirt is still mixed in.'],[2.5,4.5,'Set a container under the drain.'],[4.5,6,'Take off the drain cap.'],[6,12.5,'Let it drain all the way. Tip the pump toward the drain to get the last of it.'],[12.5,14,'Drain cap back on.'],[14,15.5,'Take off the fill cap on top.'],[15.5,21.5,'Pour in fresh vacuum pump oil up to the line on the sight glass. Don\'t overfill.'],[21.5,23,'Fill cap back on.'],[23,26,'Run the pump and check the level again once it is warm.']]};
const oilT=()=>G.oilAnim?(performance.now()-G.oilAnim.t0)/1000:0;
function oilCaption(){const a=G.oilAnim;if(!a)return null;const t=oilT(),st=OILSTEPS[a.pump];for(let i=0;i<st.length;i++)if(t<st[i][1])return{i,txt:st[i][2]};return null}
function oilAnimStep(){const a=G.oilAnim;if(!a)return;const c=oilCaption();if(!c){finishOil(a.old);return}if(c.i!==a.step){a.step=c.i;log(`Oil change ${c.i+1}/${OILSTEPS[a.pump].length}: ${c.txt}`)}}
// v41: fresh oil after an oil stall gives the same pull a clean start, so the stall is judged again
function oilRestart(){const f=G.f,n=f.pulls.length,pl=f.pulls[n-1],br=f.breaks[f.breaks.length-1];if(!oilStall(pl)||(br&&br.t0>pl.t0))return;pullRestart();f.oilT=G.t}
function finishOil(was){oilRestart();if(G.f.oilC)G.f.oilC='ok';G.pm.oil=0;G.oilAnim=null;log(was>.3?'Oil changed. The old oil was milky. Fresh oil is in, between MIN and MAX.':was>.1?'Oil changed. The old oil was cloudy with moisture. Fresh oil is in, between MIN and MAX.':'Oil changed. The old oil already looked clean, but fresh oil pulls deepest.','g');render()}
// The pour, in seconds. The bottle tips for POUR.on before oil reaches its lip, the oil takes POUR.fall to reach the pump, and the bottle tips back
// for the last POUR.off. The stream and the level in the pump both run off these, so they stay in step with the bottle (v56).
const POUR={on:.9,fall:.16,off:.9};
// oil level (0 empty, 1 normal) and colour during the change
function oilView(){const a=G.oilAnim,m=G.pm;if(!a)return{L:1,c:oilCol(m.oil),jug:0,cap:0,bottle:null,drain:null,valve:0};const t=oilT(),vp=a.pump==='vp',S=OILSTEPS[a.pump];
 const ph=i=>Math.max(0,Math.min(1,(t-S[i][0])/(S[i][1]-S[i][0])));const old=oilCol(a.old),fresh=oilCol(0);
 const dr=vp?2:3,po=vp?6:6,capOff=vp?4:5,capOn=vp?7:7,open=vp?1:2,close=vp?3:4;
 let L=1,c=old;if(t>=S[dr][0])L=1-ph(dr);if(t>=S[dr][1])L=0;const pt=t-S[po][0],pd=S[po][1]-S[po][0];if(t>=S[po][0]){L=Math.max(0,Math.min(1,(pt-POUR.on-POUR.fall)/(pd-POUR.off-POUR.on)));c=fresh}
 const jug=(t<S[0][1]?ph(0):1)*(t>S[S.length-1][0]?1-ph(S.length-1):1),jugFill=t>=S[dr][0]?Math.min(1,ph(dr)):0;
 const valve=t>=S[open][0]&&t<S[close][1]?(t<S[open][1]?ph(open):t>=S[close][0]?1-ph(close):1):0;
 const cap=t>=S[capOff][0]&&t<S[capOn][1]?(t<S[capOff][1]?ph(capOff):t>=S[capOn][0]?1-ph(capOn):1):0;
 // p: seconds into the pour (negative while the bottle is being opened), d: how long the pour step lasts
 const showB=pt>=-1.5&&pt<pd+.4;
 return{L,c,jug,jugFill,old,fresh,cap,bottle:showB?{p:pt,d:pd}:null,drain:t>=S[dr][0]&&t<S[dr][1]?{u:ph(dr),p:t-S[dr][0]}:null,valve}}
function donePurge(){const h=G.hoses.N;G.purge=null;h.purged=true;G.f.purgedOk=true;log('Hose purged and tightened. It is full of nitrogen, so no room air goes into the system with it.','g');dirty();render()}
// v37: a 60" hose purges in about 3 s at 2 psig, 2 s at 5 psig and about 1 s at 15 psig (3 time constants)
const purgeTau=()=>.6*Math.sqrt(5/Math.max(.5,G.n2.set))*(G.hoseLen||60)/60;
function purgeStep(dt){const h=G.hoses.N,pg=G.purge;if(!pg)return;if(!G.n2.cyl||G.n2.set<=0||!(h.a==='reg'||h.b==='reg')){endPurge();return}pg.held+=dt;h.air=(h.air==null?1:h.air)*Math.exp(-dt/purgeTau());G.f.purgeT=(G.f.purgeT||0)+dt;
 if(G.f.purgeT>20&&!G.f.msg.longPurge&&G.mode!=='checkoff'){G.f.msg.longPurge=true;log('The hose was full of nitrogen a while ago. A few seconds of good flow is all a purge needs; past that you are just spending nitrogen.')}}
function endPurge(){const h=G.hoses.N,pg=G.purge;G.purge=null;if(!pg)return;const s=r1(pg.held);
 if(h.air<.05){donePurge();return}
 if(G.mode==='checkoff')log(`Fitting snugged up after ${s} s.`);else log(`You let go after ${s} s. About ${Math.round(h.air*100)}% of the air is still in the hose. Hold it longer: at ${G.n2.set} psig a ${G.hoseLen}" hose needs about ${r1(3*purgeTau())} s.`,'w');dirty();render()}
function coreOutDone(s){const p=G.port[s];p.core=false;p.tv=false;p.shCore=true;dirty();log('Core pulled back through the ball valve, and the valve is closed. The shaft comes off with the core on its tip.')}
function animStep(now){if(!G)return false;let any=false;['H','L'].forEach(s=>{const p=G.port[s],a=p.anim;if(!a)return;any=true;const el=(now-a.t0)/1000;
  if(a.kind==='out'){if(el>=3&&!a.d1){a.d1=true;coreOutDone(s);render()}if(el>=4.6){p.sh='park';p.anim=null;render()}}
  else{if(el>=3.7&&!a.d1){a.d1=true;if(p.shCore){p.core=true;p.shCore=false;dirty();log('Core threaded back into the port.','g')}}
   if(el>=4.8){p.sh='tool';p.tv=false;p.anim=null;dirty();render()}}});return any}
const svTxt=t=>t===0?'backseated':t===6?'frontseated':`${t} turn${t>1?'s':''} in`;
/* ================= valves tab (Guided and Practice) ================= */
let CTLH='';
function ctlHTML(){const r=[],sec=t=>r.push(`<div class="vsec">${t}</div>`),row=(lab,st,a,x,on)=>r.push(`<button class="vrow ${on?'on':''}" data-va="${a}" data-vx="${x??''}" aria-label="${esc(lab)}: ${st}. Tap to change."><span>${esc(lab)}</span><b>${st}</b></button>`),
  btn=(a,x,l,al)=>`<button class="g" data-va="${a}" data-vx="${x}" aria-label="${al}">${l}</button>`,two=(lab,st,b)=>r.push(`<div class="vrow two"><span>${esc(lab)}</span><b>${st}</b><span class="vb">${b}</span></div>`),note=(lab,st)=>r.push(`<div class="vrow off"><span>${esc(lab)}</span><b>${st}</b></div>`);
 sec('System');
 ['H','L'].forEach(s=>{const p=G.port[s],nm=SETUP[G.ps][s];if(sv())two(`${nm} stem`,svTxt(p.t),btn('svin',s,'In',`${nm} stem: turn in`)+btn('svout',s,'Out',`${nm} stem: turn out`));
  if(p.tool)row(`${nm} core tool ball valve`,p.tv?'open':'closed','tv',s,p.tv);else note(`${nm} core tool`,'not on')});
 sec('Hoses');{const h=G.hoses.N;if(h.a||h.b)row('Refrigerant hose ball valve',h.bv?'open':'closed','bv','N',h.bv);else note('Refrigerant hose','not hooked up')}
 sec(G.pump==='vp'?'Vacuum pump (VP87)':'Vacuum pump (JB DV-6)');row('Power',G.pm.on?'on':'off','power','',G.pm.on);row('Gas ballast',G.pm.ballast?'open':'closed','ballast','',G.pm.ballast);
 if(G.pump==='jb')row('Evacuation manifold valve',G.pm.v1?'open':'closed','mv','1',G.pm.v1);
 sec('Nitrogen');row('Cylinder valve',G.n2.cyl?'open':'closed','cyl','',G.n2.cyl);two('Regulator',`${G.n2.set} psig`,btn('reg','-1','−','Regulator: lower')+btn('reg','1','+','Regulator: higher'));
 return r.join('')}
function renderCtl(force){const el=$('ctl'),vt=$('vtab');if(!el||!G)return;const hide=G.mode==='checkoff'||G.jt==='tour';if(vt.hidden!==hide){vt.hidden=hide;if(hide&&vt.getAttribute('aria-selected')==='true')document.querySelector('[data-tab="job"]').click()}if(hide)return;const h=ctlHTML();if(force||h!==CTLH){el.innerHTML=h;CTLH=h}}

/* ================= fault job ================= */
function setupFault(){
 const pp=pumpPorts();['H','L'].forEach(s=>Object.assign(G.port[s],sv()?{t:2,tool:true,tv:true,sh:'park',shCore:false}:{tool:true,core:false,tv:true,sh:'park',shCore:true}));
 Object.assign(G.hoses.V1,{a:'sysH',b:G.pump==='vp'?'pA':'m1',bv:true});Object.assign(G.hoses.V2,{a:'sysL',b:G.pump==='vp'?'pB':'m2',bv:true});
 G.pm.v1=G.pm.v2=true;G.gauge='sideL';G.pm.oil=0;G.oil0=0;
 G.fault=G.forceFault||pick(G.pump==='vp'?Object.keys(FAULTS):Object.keys(FAULTS).filter(k=>k!=='gaugePump'));
 if(G.fault==='coreGauge'&&sv())G.fault='bv';
 if(G.fault==='oil'){G.pm.oil=rnd(.75,.9);G.oil0=G.pm.oil}
 if(G.fault==='ballast')G.pm.ballast=true;
 if(G.fault==='coreGauge'){G.port.L.core=true;G.port.L.shCore=false}
 if(G.fault==='bv')G.port.H.tv=false;
 if(G.fault==='gaugePump')G.gauge='p14';
 G.faultTf=G.fault==='gasket'||G.fault==='sensor'?G.fault:null;
 dirty()}
function fixFault(){G.fixed=true;G.fixedT=G.t;{const pl=G.f.pulls[G.f.pulls.length-1];if(pl){pl.stall=null;pl.samples=[];pl.dur=0}}const f=G.fault;if(f==='gasket'||f==='sensor'){G.tfFixed=true;dirty()}if(f==='oil')G.pm.oil=0;if(f==='ballast')G.pm.ballast=false;if(f==='coreGauge')G.port.L.core=false;if(f==='bv')G.port.H.tv=true;if(f==='gaugePump')G.gauge='sideL';log('Fixed. Now finish the evacuation.','g');dirty()}

