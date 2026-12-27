const VER='v17.56'; // major.iteration: the second number goes up every release and never resets; a major release raises the first one too
const SRC={
 hose:['HVAC School, Which Hose Do I Use? (1/4" hoses are for charging, not evacuation; evacuation hoses should be large and short, about 3 feet; use core removal tools, not core depressors); ACCA, Hey Ed, What\'s the Deal With Big Hoses? (doubling the hose diameter cuts evacuation time many times over)','https://hvacrschool.com/which-hose-do-i-use/'],
 labp:['Lab practice: start the pump with the gas ballast open before you open the system to it, so any nitrogen left from the pressure test or sweep goes out through a running pump',''],
 lab:['Lab standard: below 300 microns, valved off, hold at or under 300 for 10 minutes; stall 700 to 1,000 means double evacuation, a later stall above 300 means triple; nitrogen break 10 to 15 psig for 5 minutes and then swept down to about 5 psig, or a flow-through sweep at 5 to 10 psig for at least 30 seconds',''],
  fpt:['Fieldpiece, Three Tips for Your Next System Evacuation (triple evacuation: break with nitrogen for 5 minutes, flow nitrogen through the system)','https://www.fieldpiece.com/news-articles/three-tips-for-your-next-system-evacuation/'],
  hvsw:['HVAC School, Sweeping With Nitrogen (a sweep flows nitrogen through the system and out; low pressure, about 30 seconds)','https://hvacrschool.com/sweeping-with-nitrogen/'],
 tec:['Tecumseh Hermetic Compressor Service Handbook, pp. 7, 83 and 85 (vacuum pump not compressor, both sides, micron gauge, triple evacuation: 1,500 microns, break to 2 psig, hold 5 minutes)','https://tecumseh.com/userfiles/documents/marketing-brochures/tecumseh-service-handbook_na_en.pdf'],
 chem:['HVAC School / Chemours, Vacuum: Moisture vs. System Leak (leak keeps rising, moisture levels off; nitrogen at the core tool side port, 1 to 3 psig; never open a system in a vacuum to the room)','https://hvacrschool.com/vacuum-moisture-vs-system-leak/'],
 fp:['Fieldpiece VP67/VP87/VPX7 operator\'s manual (fresh oil between MIN and MAX; gas ballast closed for a deep vacuum)','https://resources.fieldpiece.com/wp-content/uploads/2025/10/Opman-VP67-VP87-VPX7-v14.pdf'],
 fpq:['Fieldpiece VP87 product page (open the gas ballast for the first pull on a wet system, close it at about 3,000 microns)','https://www.fieldpiece.com/product/vp87-8cfm-vacuum-pump/'],
 yj:['Yellow Jacket vacuum pump systems catalog (measure vacuum at the system, not at the pump; isolate the gauge from the pump, hoses and manifold)','https://yellowjacket.com/wp-content/uploads/2020/02/VACUUM-PUMP-SYSTEMS-pg-39-48.pdf'],
 yjm:['Yellow Jacket SuperEvac evacuation manifolds (quarter-turn full-flow valve, two 3/8" vacuum hose ports)','https://sidharvey.com/documents/93860_Broc.pdf'],
 app:['Appion MGAVCT MegaFlow core removal tool (vacuum rated, side port for a vacuum gauge, ball valve for blank-off testing, magnetic base)','https://assets.testequity.com/te1/Documents/pdf/appion/Appion_MGAVCT_Brochure_0624.pdf'],
 omni:['Yellow Jacket OMNI digital vacuum gauge 69020 (5 to 25,000 microns)','https://yellowjacket.com/product/digital-vacuum-gauge/'],
 jb:['JB Industries DV-6E Eliminator operating manual (two-stage, 6 CFM, tested to 25 microns)','https://www.itm.com/pdfs/cache/www.itm.com/dv-6e/manual/dv-6e-manual.pdf'],
 reg:['Uniweld RHP800 nitrogen regulator (brass body, T-handle, two gauges, 1/4" flare outlet), the pattern the bench regulator is drawn from','https://www.testequity.com/product/10184874-RHP800'],
 hil:['hilmor vacuum pump oil change instructions (drain right after evacuation while the pump is warm; refill between MIN and MAX)','https://trutechtools.com/content/brands/hilmor/documents/hilmor-oil-change-instructions.pdf'],
 hvs1:['HVAC School, Don\'t install your micron gauge at the pump (the pump\'s 1/4" port is for checking how deep the pump itself pulls)','https://hvacrschool.com/dont-install-micron-gauge-pump'],
 hvs2:['HVAC School, Testing the leak rate on your micron gauge itself (test every part of the vacuum rig; small volumes make small leaks show fast)','https://hvacrschool.com/testing-the-leak-rate-on-your-micron-gauge-itself'],
 hvs3:['HVAC School, How to clean a micron gauge (isopropyl alcohol in the port, shake, drain, repeat)','https://hvacrschool.com/how-to-clean-a-micron-gauge'],
 welch:['Welch 8890 manual, section 6.2 Oil Change (change it warm; drain, tip to get the rest; fill to the mark; do not overfill; recheck when warm)','https://www.manualslib.com/manual/688967/Welch-8890.html?page=17']
};
// LAB SETTING (instructor): where a tight, dry trainer levels off after valve-off, in microns, picked at random in this range for each job.
// The pump pulls a dry trainer to roughly 60 to 70 percent of that number, so the normal rise after a leveled-off valve-off is about
// 50 to 110 microns on the VP87 and 40 to 90 on the JB. Confirmed by the instructor 2026-12-19 (a dry trainer that rises about 100 microns after valve-off and then holds steady is realistic). Keep the top under about 290 so a tight, dry trainer still passes.
// LAB SETTING (instructor): a pull that stalls again within this fraction of the stall before the break (0.9 = within 10 percent) is treated as "suspect a leak: valve off and watch the hold" instead of another break. Confirmed by the instructor 2026-12-19.
// LAB SETTING (instructor): true offers students the fourth hold call, "Can't tell yet: break once and compare the stalls", on a hold that started above 300 or failed. false hides it. Kept on by the instructor 2026-12-19.
// LAB SETTING (instructor): how long the hold (decay test) runs, in minutes. The student text says 10 in words, so change it there too. Set to 10 by the instructor 2026-12-22 (was 5).
const LAB={holdMin:10,dryLevelsOff:[140,285],stuckRatio:.9,unsureCall:true};
const ATMU=760000,TS=1,TARGET=300,HOLD=300,HOLDS=LAB.holdMin*60,PUMPOK=50,K={kc:3e-5,h:.9,lc:.03,h2:12,p2a:LAB.dryLevelsOff[0],p2b:LAB.dryLevelsOff[1],nk:1,nl:1.3,mf:1e6};
const $=id=>document.getElementById(id);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=(a,b)=>a+Math.random()*(b-a),r1=x=>Math.round(x*10)/10,r2=x=>Math.round(x*100)/100;
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const psatW=T=>{const c=(T-32)/1.8;const hpa=c>=0?6.112*Math.exp(17.62*c/(243.12+c)):6.112*Math.exp(22.46*c/(272.62+c));return hpa*750.06};
const psig=p=>(p-ATMU)/ATMU*14.7,fromPsig=g=>(g/14.7+1)*ATMU;

const SETUP={A:{H:'Liquid line',L:'Suction line',sv:false},B:{H:'Discharge line',L:'Suction line',sv:false},C:{H:'King valve',L:'Suction svc valve',sv:true}};
const HOSES={V1:{c:'#2b3135',n:'Vacuum hose 1',sz:'3/8',short:'Vac 1'},V2:{c:'#2b3135',n:'Vacuum hose 2',sz:'3/8',short:'Vac 2'},N:{c:'#e0b000',n:'Refrigerant hose',sz:'1/4',short:'Ref hose',bv:true}};
const hasBv=k=>!!HOSES[k].bv;
const PORTS={gaugeBench:'Micron gauge on the bench',sysH:'High side core tool',sysL:'Low side core tool',sideH:'High side core tool side port',sideL:'Low side core tool side port',pA:'Pump 3/8" port (left)',pB:'Pump 3/8" port (right)',p14:'Pump 1/4" port',m1:'Evacuation manifold, left hose port',m2:'Evacuation manifold, right hose port',reg:'Nitrogen regulator outlet'};
const FAULTS={gasket:'The gasket in a vacuum hose end is torn, so air leaks in at the core tool.',sensor:'The micron gauge sensor is contaminated, so it reads high and slow.',oil:'The pump oil is contaminated, so the pump can\'t pull a deep vacuum.',ballast:'The gas ballast is open, so the pump can\'t go deep.',coreGauge:'A core is still in the port under the micron gauge, so the gauge reads the hoses and pump, not the system.',hoseLeak:'A flare fitting at the pump end of a vacuum hose is loose and leaking air in.',bv:'One core tool ball valve is closed, so only one side of the system is being pulled.',gaugePump:'The micron gauge is on the pump, so it reads the pump, not the system.'};
const JOBKEY='evb_job';let JOBINIT=false,JOBT=0;
function jobSave(force){if(!G||!JOBINIT)return;if(!G.started||G.done||G.jt==='tour'||G.jt==='hook')return;const now=Date.now();if(!force&&now-JOBT<1500)return;JOBT=now;
 try{localStorage.setItem(JOBKEY,JSON.stringify({v:VER,at:now,g:G},(k,v)=>typeof v==='number'&&!isFinite(v)?(v>0?'__inf':'__ninf'):v))}catch(e){}}
function jobClear(){try{localStorage.removeItem(JOBKEY)}catch(e){}}
function jobLoad(){try{const o=JSON.parse(localStorage.getItem(JOBKEY)||'null',(k,v)=>v==='__inf'?Infinity:v==='__ninf'?-Infinity:v);if(!o||!o.g||o.v!==VER||Date.now()-o.at>3*864e5||o.g.done)return null;return o}catch(e){return null}}
let RES0=null;
function jobWhat(g){return g.level?`Level ${g.level}, ${LEVELS[g.level-1].t}`:g.day?'Job of the day':g.sa?SATXT[g.sa]:g.jt==='fault'?'Find the fault':g.jt==='hook'?'Hook-up drill':'Full job'}
function jobResume(){const o=RES0;if(!o)return;RES0=null;closeMenu();G=o.g;if(/^(core|gauge)$/.test(G.tool))G.tool=null;const f=G.f;f.calls.forEach(c=>{if(c.hold)c.hold=f.holds.find(h=>h.t0===c.hold.t0)||c.hold});
 // v42: animation clocks belong to the page that saved them, so an oil change or a core pull starts its steps over here
 {const now=performance.now();if(G.oilAnim)Object.assign(G.oilAnim,{t0:now,step:-1});['H','L'].forEach(s=>{const a=G.port[s].anim;if(a)a.t0=now})}
 SNAP=[];dirty();CTLH='';SHSIG='';G.slowUntil=0;G.paused=false;G.menu=null;G.purge=null;{const N=G.N;G.N=null;setVh(G.vh);G.N=N}$('levels').hidden=true;$('res').hidden=true;
 log(`Picked up where you left off: ${jobWhat(G)}, job time ${clock(G.t)}.`,'g');render();warnsUI();scrollTo({top:0,behavior:'smooth'});jobSave(true)}
let SNAP=[],G,last=performance.now(),speed=1,sound=true,auto=true;

/* ================= scenario ================= */
const ap=s=>SETUP[G.ps].sv?(s==='H'?126:298):282;
// v40: setup A is the shared kit trainer: suction port high (320), liquid line port low on the red liquid line (412)
const portY=s=>s==='L'?(G.ps==='C'?420:320):(G.ps==='A'?412:G.ps==='C'?345:230);
// the upper of the two ports: its core tool's side port points up, the lower one's points down
const upP=s=>portY(s)<portY(s==='H'?'L':'H');
const sv=()=>SETUP[G.ps].sv;
function story(p0,lk){if(lk)return`Before you got here: the system was repaired and pressure tested with dry nitrogen at 150 psig. The tech watched an analog gauge for 10 minutes and saw no drop. The nitrogen was let down`+(p0>0?`, but about ${p0} psig is still in the system.`:' to 0 psig.');if(p0>0)return Math.random()<.4?`Before you got here: the system was repaired, swept with dry nitrogen and pressure tested. The cylinder was shut off with about ${p0} psig of nitrogen still in the system.`:`Before you got here: the system was repaired and pressure tested with dry nitrogen. It held with no drop. The nitrogen was let down, but about ${p0} psig is still in the system.`;
 return 'Before you got here: the system was repaired and pressure tested with dry nitrogen. It held with no drop, and the nitrogen was let down to 0 psig.'}
function pressurize(){if(!(G.p0>0))return;const Pp=ATMU*(14.696+G.p0)/14.696;['SH','SL'].forEach(k=>G.N[k].n=Pp*G.N[k].V);G.gDisp=Pp}
function newJob(LV){LV=LV||null;lbQuit();if($('rpdlg'))$('rpdlg').hidden=true;if(JOBINIT){RES0=null;jobClear()}
 const ps=LV&&LV.ps||$('ps').value;let pump=LV&&LV.pump||$('pp').value;if(pump==='rnd')pump=pick(['vp','jb']);
 const jt=LV&&LV.jt||$('jt').value,mv=LV&&LV.md||$('md').value,mode=mv==='checkoff'?'checkoff':'practice',guided=mv==='guided';SNAP=[];
 const sa=(LV?LV.sa:$('sa').value)||'beg',SA=jt==='full'&&mv!=='checkoff'&&sa!=='beg'?sa:null;
 let cond='dry';if(jt==='full'){const r=Math.random();cond=r<.3?'dry':r<.6?'double':r<.85?'triple':'leak'}if(LV&&LV.cond)cond=LV.cond.startsWith('pick:')?pick(LV.cond.slice(5).split(',')):LV.cond;
 if(SA&&!(LV&&LV.same))cond=window.__T&&window.__T.forceCond?window.__T.forceCond:SA==='stall'?pick(['double','triple','leak']):SA==='below'?'dry':pick(['dry','leak','double','triple']);
 G={names:guided,sa:SA,toolCheck:SA?false:LV?!!LV.toolCheck:$('tc').value==='on',ps,pump,jt,mode,guided,cond,level:LV?LV.id:null,tour:jt==='tour'?{i:0,miss:0}:null,warns:[],hints:0,undos:0,name:'Refrigeration trainer',t:0,log:[],
  m:cond==='double'?rnd(1.4,1.7)*2e6:cond==='triple'?rnd(2.0,2.2)*2e6:cond==='leak'?rnd(0,.05)*2e6:0,
  peq2:rnd(K.p2a,K.p2b),n2T:rnd(2.05,5.6),lk:cond==='leak'?rnd(900,2600):0,Tw:70,wv:0,
  port:{H:{tool:false,core:!SETUP[ps].sv,tv:false,t:0},L:{tool:false,core:!SETUP[ps].sv,tv:false,t:0}},
  hoses:Object.fromEntries(Object.keys(HOSES).map(k=>[k,{a:null,b:null,bv:false}])),pending:null,tool:null,
  gauge:null,gDisp:ATMU,pm:{on:false,ballast:false,oil:LV&&LV.oil!=null?LV.oil:Math.random()<.25&&jt==='full'?rnd(.6,.85):0,v1:false,v2:false},
  n2:{cyl:false,set:0},sw:{run:false,t:0},
  f:{pulls:[],breaks:[],holds:[],calls:[],minSys:ATMU,airSys:0,msg:{},offOpen:false,suck:false,ruleMiss:[],ballastFirst:null,ballastCloseAt:null,coresOutAtPull:null,bothSides:null,oilDirtyPull:false,overP:false},
  fault:null,diag:null,diag1:null,done:false,leaks:{},bursts:[],stat:{},sk:{ctx:null,t:0,shown:false,dismissed:false}};
 G.vhPick=(jt==='full'||jt==='hook')&&!SA;setVh(G.vhPick?null:'38');
 if(SA)G.pm.oil=0;G.oil0=G.pm.oil;G.hoseLen=pick([36,60,72]);G.hoses.N.air=1;buildNodes();
 G.p0=jt==='fault'||jt==='tour'||SA?0:jt==='hook'&&!(LV&&LV.p0!=null)?Math.round(rnd(2,5)*2)/2:LV&&LV.p0!=null?(LV.p0==='pos'?Math.round(rnd(2,5)*2)/2:LV.p0):Math.random()<.5?Math.round(rnd(2,5)*2)/2:0;G.story=story(G.p0,G.lk>0);if($('skip'))$('skip').hidden=true;
 if(jt==='tour')setupTour();
 if(jt==='fault'){G.forceFault=LV&&LV.fault;setupFault()}
 if(LV&&LV.same){G.tf=LV.tfSame||null;Object.assign(G,LV.same.g);G.pm.oil=LV.same.oil;G.oil0=LV.same.oil}
 {const tf=LV&&LV.tf?LV.tf:(G.toolCheck?'maybe':null);G.tf=G.faultTf?G.faultTf:LV&&LV.same?LV.tfSame:tf==='pick'?pick(Object.keys(TF)):tf==='maybe'?(Math.random()<.25?pick(Object.keys(TF)):null):null;G.tfFixed=false;G.tfK=LV&&LV.same&&LV.tfKSame?LV.tfKSame:pick(['V1','V2'])}
 pressurize();
 G.init={sa:SA,tf:G.tf,tfK:G.tfK,cond,ps,pump,jt,md:mv,level:LV?LV.id:null,fault:G.fault,g:{m:G.m,peq2:G.peq2,n2T:G.n2T,lk:G.lk,p0:G.p0,story:G.story},oil:G.pm.oil};
 log(jt==='fault'?'A classmate set up this evacuation and something is wrong. Start the pump, watch the micron gauge, prove the problem with a test and name the fault. Then fix it and finish the job: below 300, valve off, a 10-minute hold and your call.':`New job. ${G.story} Read the job tag, check the pump, hook up, and evacuate it.`,'g');
 if(jt==='tour'){G.log=[];log('The rig is hooked up and the system is at 0 psig.')}
 $('res').hidden=true;payUI();render();warnsUI();if(SA)setupStart(SA)}
const VH14={c:2.5,e:8};
function needVh(){return!!(G&&G.vhPick&&!G.vh&&!G.done)}
function setVh(v){G.vh=v;const sm=v==='14';Object.assign(HOSES.V1,{c:sm?'#c62828':'#2b3135',n:sm?'Red 1/4" hose':'Vacuum hose 1',short:sm?'Red 1/4"':'Vac 1'});Object.assign(HOSES.V2,{c:sm?'#1f5fd1':'#2b3135',n:sm?'Blue 1/4" hose':'Vacuum hose 2',short:sm?'Blue 1/4"':'Vac 2'});
 if(G.N)['V1','V2'].forEach(k=>HC(k).forEach(c=>{G.N[c]=node(sm?.57:1.2)}));dirty()}
// v37: one Hoses picker. Vacuum hoses (pick the size once; each pick hands you the next free one) and the refrigerant hose for nitrogen.
// at = the port whose menu asked for a vacuum hose: the size picked goes straight on there
function openVh(at){if(!G||G.done)return;const d=$('vhdlg'),g=d.querySelector('.vhgrid'),on=k=>!!(G.hoses[k].a||G.hoses[k].b),held=k=>!!(G.pending&&G.pending.k===k),vOn=['V1','V2'].filter(on),free=['V1','V2'].find(k=>!on(k)&&!held(k));
 const sizes=!G.vhPick?['38']:G.vh&&(vOn.length||['V1','V2'].some(held))?[G.vh]:['38','14'];
 const art={'38':'<path d="M8 28 C50 4 110 4 152 28" fill="none" stroke="#2b3135" stroke-width="12"/><path d="M8 34 C50 10 110 10 152 34" fill="none" stroke="#2b3135" stroke-width="12" opacity=".7"/>','14':'<path d="M4 30 C40 2 120 2 156 30" fill="none" stroke="#c62828" stroke-width="6"/><path d="M4 36 C40 8 120 8 156 36" fill="none" stroke="#1f5fd1" stroke-width="6"/>',N:'<path d="M6 32 C46 4 114 4 154 32" fill="none" stroke="#e3b81f" stroke-width="7"/><rect x="140" y="24" width="12" height="10" rx="2" fill="#c9a23f" stroke="#6b5a2e"/>'};
 const card=(attr,k,b,sp,dis)=>`<button class="vhc" ${attr} ${dis?'disabled':''}><svg viewBox="0 0 160 40" aria-hidden="true">${art[k]}</svg><b>${b}</b><span>${sp}</span></button>`;
 const left=2-vOn.length-['V1','V2'].filter(held).length;
 g.innerHTML=sizes.map(v=>card(`data-vh="${v}"`,v,v==='38'?'3/8" vacuum hose':'1/4" refrigerant hose (red or blue)',(v==='38'?'3 ft, black, vacuum-rated. No core depressors. From the evacuation kit.':'5 ft, from your manifold gauge set. Core depressors on one end.')+` ${left>0?`${left} of 2 left.`:'Both are out.'}`,!free)).join('')
  +(at?'':card('data-hp="N"','N','Refrigerant hose (yellow, ball valve)',on('N')?'Already on.':'For nitrogen: the plain end on the regulator, the ball-valve end on a core tool side port.',on('N')||held('N')));
 $('vhnote').textContent=at?'Pick the vacuum hose size.':G.vhPick&&!G.vh?'Pick the vacuum hose size first. After that, each tap on Hoses hands you the next hose; tap the ports for its ends.':'Pick a hose to pick it up, then tap the ports for its ends.';
 g.querySelectorAll('[data-vh]').forEach(b=>b.onclick=()=>{wake();const v=b.dataset.vh;if(G.vhPick&&G.vh!==v){act('vh',v);d.hidden=true;const k=at&&vacFor(at);if(k){act('hose',k);act('port',at)}render();return}if(G.vh===v){const k=['V1','V2'].find(k=>!on(k)&&!held(k));if(k)act('hose',k)}d.hidden=true;render()});
 g.querySelectorAll('[data-hp]').forEach(b=>b.onclick=()=>{wake();act('hose','N');d.hidden=true;render()});
 d.hidden=false;render()}
const SATXT={stall:'First pull stalled: decide what\'s next',below:'Below 300: decide when to valve off, then prove it',hold:'Valved off and holding: read the hold'};
function setupStart(sa){const a=act,f=G.f,pp=pumpPorts();G.prefill=true;G.tagRead=true;
 a('tool','H');a('tool','L');if(sv()){['H','L'].forEach(s=>{a('svin',s);a('svin',s)})}else{a('core','H');a('core','L')}
 a('gauge','sideL');a('hose','V1');a('port','sysH');a('port',pp[0]);a('hose','V2');a('port','sysL');a('port',pp[1]);if(G.pump==='jb'&&!G.pm.v1)a('mv','1');
 a('ballast');a('power');a('tv','H');a('tv','L');
 for(let n=0;n<5000;n++){tick(1,true);if(G.pm.ballast&&G.gDisp<3000)a('ballast');const pl=f.pulls[f.pulls.length-1];
  if(sa==='stall'&&pl&&pl.stall)break;if(sa==='below'&&f.minSys<260)break;if(sa==='hold'&&(G.cond==='dry'?f.minSys<260:pl&&pl.stall))break}
 // v33: a dry trainer keeps pulling until the graph levels off (under 3 microns a minute), the way the coach teaches, before the game valves it off
 if(sa==='hold'&&G.cond==='dry'){let prev=G.gDisp;for(let n=0;n<1800;n++){tick(1,true);if(n%60===59){if(prev-G.gDisp<3)break;prev=G.gDisp}}}
 if(sa==='hold'){a('tv','H');a('tv','L');a('power');for(let i=0;i<40;i++)tick(1,true)}
 G.prefill=false;SNAP=[];G.saT=G.t;f.prePull=f.pulls.reduce((s,p)=>s+(p.dur||0),0);G.pm.wasOn=G.pm.on;G.pm.offChecked=false;G.started=true;G.slowUntil=performance.now()+2500;
 const pl=f.pulls[f.pulls.length-1],rd=Math.round(G.gDisp).toLocaleString();G.log=[];
 log(`Start at: ${SATXT[sa]}. The game hooked up, ${sv()?'cracked the service valves off the backseat':'pulled the cores'}${G.pump==='jb'?', opened the manifold valve':''}, opened the gas ballast, started the pump and opened the core tool ball valves for you, and closed the ballast near 3,000 microns. `+(sa==='stall'?`The first pull has stalled at about ${(pl&&pl.stall||Math.round(G.gDisp)).toLocaleString()} microns. What does the lab rule say to do next?`:sa==='below'?`The system is at ${rd} microns and still dropping. Let it pull until the graph levels off, then valve off at the core tools (leave the pump running) and prove it holds.`:`It was valved off at the core tools at about ${Math.round(f.holds.length?f.holds[f.holds.length-1].start:G.gDisp).toLocaleString()} microns. Watch the full 10-minute hold, then make your call. Only your read is graded.`)+' Only what you do from here is scored.','g');
 dirty();render()}

