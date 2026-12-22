/* ================= v26: class leaderboard + usage log =================
   v35: the game is hosted on GitHub Pages and talks to the Apps Script web app over the internet.
   Paste the web app address (it ends in /exec) into LB_URL. Leave it empty and the board says it is
   offline and nothing is sent. The game still works the old way if Apps Script serves it (google.script.run). */
const LB_URL='https://script.google.com/macros/s/AKfycbyYa0PK0GxDCgXgl2mp7VFsdKftCvM-hH7Qh3XCABrxN-umFRDhHLm9KszhqIo9-UuI8w/exec';
const LBLV=[2,3,4,5,6,7,8,9,10];
const LBSHORT={2:'Hook-up drill',3:'Dry pull',4:'Oil and ballast',5:'Double evac',6:'Triple evac',7:'Moisture or leak',8:'Test your tools',9:'Find the fault',10:'Full job'};
/* Keep in step with PAR_MIN in Code.gs. The sheet's numbers are the official ones. */
let PAR_MIN={2:3,3:20,4:23,5:35,6:50,7:{leak:20,double:35},8:25,9:20,10:{dry:25,leak:25,double:40,triple:55}};
let LBRULES={critCap:70,guidedCap:90,helpCost:2,maxPen:10};
function parSec(lv,cond){const p=PAR_MIN[lv];let m=p;if(p&&typeof p==='object'){m=p[cond];if(!m)m=Math.max(...Object.values(p))}return Math.round((m||20)*60)}
function lbScore(r){const acc=r.graded>0?Math.round(100*r.right/r.graded):0,par=parSec(r.level,r.cond),pen=Math.min(LBRULES.maxPen,Math.floor(Math.max(0,r.sec-par)/60));let s=acc-LBRULES.helpCost*(r.hints+r.undos)-pen;if(r.crit)s=Math.min(s,LBRULES.critCap);if(r.guided)s=Math.min(s,LBRULES.guidedCap);return{acc,par,pen,score:Math.max(0,Math.round(s))}}
function lbGet(k){try{return localStorage.getItem(k)||''}catch(e){return''}}
function lbSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
const nkey=s=>String(s||'').replace(/\s+/g,' ').trim().toLowerCase();
const LB={sid:Math.random().toString(36).slice(2,10),dev:(()=>{let d=lbGet('evb_dev');if(!d){d=Math.random().toString(36).slice(2,10);lbSet('evb_dev',d)}return d})(),q:[],busy:false,b:null,tab:0,cls:'',pass:'',info:null,pending:null,joinCb:null,armReset:0,timer:null};
try{LB.pass=sessionStorage.getItem('evb_ipass')||''}catch(e){}
/* Sends one call to the Apps Script web app. A plain-text POST needs no CORS preflight, which Apps Script can't answer. */
function lbFetch(fn,args,ok,bad){const body=JSON.stringify({fn,args});let done=false;const to=setTimeout(()=>{if(!done){done=true;bad({message:'timeout'})}},30000);
 fetch(LB_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body,redirect:'follow'})
 .then(r=>r.json()).then(x=>{if(done)return;done=true;clearTimeout(to);if(x&&'result' in x)ok(x.result);else bad({message:x&&x.error||'error'})})
 .catch(e=>{if(done)return;done=true;clearTimeout(to);bad(e||{message:'no connection'})})}
function lbRun(){return window.__LBRUN||(window.google&&google.script&&google.script.run)||null}
const lbOnline=()=>!!(lbRun()||LB_URL);
function lbCall(fn,args,ok,bad){ok=ok||(()=>{});bad=bad||(()=>{});const r=lbRun();if(!r){if(LB_URL){try{lbFetch(fn,args,ok,bad)}catch(e){bad(e)}}else bad({message:'offline'});return}try{r.withSuccessHandler(x=>ok(x)).withFailureHandler(e=>bad(e||{message:'error'}))[fn](...args)}catch(e){bad(e)}}
const lbCls=()=>lbGet('evb_class');
const lbJoined=()=>!!(getName()&&lbCls());
const lbMode=()=>G?(G.mode==='checkoff'?'Checkoff':G.guided?'Guided':'Practice'):'';
const lbJob=()=>!G?0:G.jt==='hook'?Math.round(G.drill?G.drill.t:G.rt0?(performance.now()-G.rt0)/1000:0):Math.round(G.t||0);
function lbWhat(){if(!G)return'';return G.level?`Level ${G.level} ${LEVELS[G.level-1].t}`:`Own job: ${{full:'full job',hook:'hook-up drill',fault:'find the fault',tour:'bench tour'}[G.jt]||G.jt}`}
function lbWhere(){if(!G)return'';let a='';try{if(G.jt==='tour')a=`found ${G.tour.i} of ${TOUR.length} parts`;else{const cl=checklist(),d=cl.filter(c=>c[1]);a=d.length?`${d.length} of ${cl.length} checklist steps done (last: ${d[d.length-1][0]})`:'no checklist steps done yet'}}catch(e){}
 let nx='';try{if(!G.done)nx=nextStep().t}catch(e){}return a+(nx?`. Next step was: ${nx}`:'')}
function lbEv(ev,detail,now){if(!lbOnline())return;LB.q.push({t:Date.now(),sid:LB.sid,dev:LB.dev,name:getName(),cls:lbCls(),ev,level:G&&G.level||'',mode:G&&ev!=='open'&&ev!=='join'&&ev!=='board'?lbMode():'',job:G&&ev!=='open'?lbJob():0,detail:String(detail||'').slice(0,400),ver:VER});if(LB.q.length>300)LB.q.splice(0,LB.q.length-300);if(now)lbFlush()}
function lbFlush(){if(LB.busy||!LB.q.length||!lbOnline())return;const b=LB.q.splice(0,100);LB.busy=true;lbCall('logEvents',[b],()=>{LB.busy=false;if(LB.q.length)lbFlush()},()=>{LB.busy=false;LB.q=b.concat(LB.q).slice(-300)})}
setInterval(lbFlush,20000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){lbEv('left',G&&G.started&&!G.done?`Left the game during ${lbWhat()}: ${lbWhere()}`:'Left the game (no job in progress)',true)}else lbEv('back','',false)});
/* called by act() on the first move of a job */
function lbStart(){lbEv('start',`${lbWhat()} · ${lbMode()} · ${G.pump==='vp'?'VP87':'JB DV-6'}, port setup ${G.ps}${G.sa?`, started at: ${SATXT[G.sa]}`:''}`,true)}
/* called by newJob() before it replaces a job */
function lbQuit(){if(G&&G.started&&!G.done)lbEv('quit',`Left ${lbWhat()} unfinished after ${clock(lbJob())}: ${lbWhere()}`,true)}
/* called by stepSound() when a checklist step turns done */
function lbStep(t){lbEv('step',t)}
/* the run's numbers for the board */
function lbRunData(){const its=G.res.its,f=G.f,crit=[];
 if(f.airSys/ATMU>=.05||f.msg.airBreak)crit.push('air let into the system');if(f.msg.sysIn)crit.push('a system in a vacuum opened to the room');if(f.vented)crit.push('nitrogen vented through a stopped pump');
 return{level:G.level,cond:G.jt==='full'?G.cond:'',right:its.filter(i=>i.ok&&!i.na).length,graded:its.length,hints:G.hints||0,undos:G.undos||0,guided:!!G.guided,crit:crit.join('; '),sec:Math.max(1,G.jt==='hook'?(G.drill?G.drill.t:1):Math.round(G.t)),mode:lbMode(),
  trainer:G.jt==='full'?{dry:'dry and tight',double:'wet',triple:'very wet',leak:'leaking'}[G.cond]:G.jt==='fault'?'fault: '+G.fault:G.jt==='hook'?'hook-up':'',name:getName(),cls:lbCls(),dev:LB.dev,sid:LB.sid,ver:VER,
  missed:its.filter(i=>!i.ok&&!i.na).map(i=>i.h).join('; ')}}
/* v37: the copy report is only a backup now. Once a run (or Checkoff) is saved to the sheet, hide it. */
function cpHide(){['cp','who','cpm','cpt'].forEach(id=>{const e=$(id);if(!e)return;const l=e.closest('label');(l||e).hidden=true})}
/* v37: every finished Checkoff is saved to the private Checkoffs tab (never the board) */
function lbCheckoff(r){const el=$('lbline');if(!r)return;r.name=getName();r.cls=lbCls();
 r.passed=!r.crit&&r.right===r.graded;r.pump=G.pump==='vp'?'VP87':'JB DV-6';r.setup=sv()?'SV':'Core';r.toolFault=G.tf?TF[G.tf].replace(/,.*$/,''):'';r.faultFound=G.tf?(G.tfFixed&&G.tfFixedPre?'Yes':G.tfFixed?'Late':'No'):'';
 if(el)el.innerHTML='<div class="small lbl" id="lbps">Saving your Checkoff for your instructor…</div>';
 const done=x=>{const m=$('lbps');if(!m)return;if(!x||!x.ok){m.innerHTML=`Checkoff not saved: ${esc(x&&x.msg||'the sheet did not answer')}. <button class="g" id="lbretry">Try again</button> Or use Copy score report below.`;$('lbretry').onclick=()=>lbCheckoff(r);return}
  m.textContent=`Checkoff saved for your instructor (${r.cls}). Checkoffs never show on the class board.`;cpHide()};
 lbCall('postCheckoff',[r],done,e=>done({ok:false,msg:e&&e.message||'no connection'}))}
function lbBreak(r,s){const p=[`Accuracy ${s.acc} (${r.right} of ${r.graded} items)`];if(r.hints+r.undos)p.push(`hints and Undos −${LBRULES.helpCost*(r.hints+r.undos)}`);p.push(`${r.level===2?'drill':'job'} time ${clock(r.sec)} vs par ${clock(s.par)}${s.pen?` −${s.pen}`:''}`);if(r.crit)p.push(`capped at ${LBRULES.critCap}: ${r.crit}`);if(r.guided)p.push(`Guided tops out at ${LBRULES.guidedCap}`);return p.join(' · ')}
/* runs after every debrief */
function lbAfter(){const el=$('lbline');if(!G||!G.res||G.lbDone)return;G.lbDone=true;
 const its=G.res.its,ok=its.filter(i=>i.ok&&!i.na).length;
 if(G.jt==='tour'){lbEv('finish',`Finished ${lbWhat()}`,true);return}
 const elig=G.level>=2&&G.level<=10&&G.mode!=='checkoff',r=lbRunData(),s=lbScore(r);
 lbEv('finish',`Finished ${lbWhat()} · ${lbMode()}: ${ok} of ${its.length} right${elig?`, board score ${s.score}`:''}, ${clock(r.sec)}`,true);
 if(!el)return;
 if(G.mode==='checkoff'){if(!lbOnline()){el.innerHTML='';return}
  if(!lbJoined()){LB.pending=r;el.innerHTML='<div class="lbl small">Checkoffs never post to the class board, but your instructor can see them in the sheet once you join your class. <div class="row" style="margin-top:6px"><button id="lbjp">Join my class and save this Checkoff</button></div></div>';$('lbjp').onclick=()=>lbJoin(()=>{lbCheckoff(LB.pending);LB.pending=null});return}
  lbCheckoff(r);return}
 const head=`<b>Board score ${s.score}</b> <span class="small">out of 100</span><div class="small">${esc(lbBreak(r,s))}</div>`;
 if(!elig){el.innerHTML=`<div class="lbl">${head}<div class="small">Only Levels 2 to 10 post to the class board. Tap Levels to play one.</div></div>`;return}
 if(!lbOnline()){el.innerHTML=`<div class="lbl">${head}<div class="small">The class board is live only when you open the game from your class link.</div></div>`;return}
 if(!lbJoined()){LB.pending=r;el.innerHTML=`<div class="lbl">${head}<div class="row" style="margin-top:6px"><button id="lbjp">Join the class board and post this</button></div></div>`;$('lbjp').onclick=()=>lbJoin(()=>{lbPost(LB.pending);LB.pending=null});return}
 lbPost(r)}
function lbPost(r){const el=$('lbline');if(!r)return;r.name=getName();r.cls=lbCls();const s=lbScore(r),head=`<b>Board score ${s.score}</b> <span class="small">out of 100</span><div class="small">${esc(lbBreak(r,s))}</div>`;
 if(el)el.innerHTML=`<div class="lbl">${head}<div class="small" id="lbps">Posting to the ${esc(r.cls)} board…</div></div>`;
 const done=x=>{const m=$('lbps');if(!m)return;if(!x||!x.ok){m.innerHTML=`Not posted: ${esc(x&&x.msg||'the board did not answer')}. <button class="g" id="lbretry">Try again</button>`;$('lbretry').onclick=()=>lbPost(r);return}
  cpHide();m.innerHTML=`Posted to ${esc(r.cls)}${x.score!==s.score?` (official score ${x.score})`:''}: you're <b>#${x.rank} of ${x.of}</b> on Level ${x.level}${x.best>x.score?`. Your best here is still ${x.best}`:x.newBest&&x.of>0?'. That\'s your best here':''}. <button class="g" id="lbsee">See the board</button>`;$('lbsee').onclick=()=>lbOpen(r.level)};
 lbCall('postRun',[r],done,e=>done({ok:false,msg:e&&e.message||'no connection'}))}
/* join: name + class code, checked by the sheet */
function lbJoin(cb){LB.joinCb=cb||null;$('jnm').value=getName();$('jcl').value=lbCls();$('jerr').textContent='';$('joindlg').hidden=false;setTimeout(()=>($('jnm').value?$('jcl'):$('jnm')).focus(),30)}
function lbJoinGo(){const n=$('jnm').value.trim(),c=$('jcl').value.trim();if(!n){$('jerr').textContent='Type the name you want on the board.';$('jnm').focus();return}if(!c){$('jerr').textContent='Type the class code your instructor gave you.';$('jcl').focus();return}
 $('jgo').disabled=true;$('jerr').textContent='Checking…';lbCall('joinClass',[n,c],x=>{$('jgo').disabled=false;if(!x||!x.ok){$('jerr').textContent=x&&x.msg||'That didn\'t work. Try again.';return}
  const was=getName();setName(x.name);$('nm').value=x.name;lbSet('evb_class',x.code);lbSet('evb_joinskip','');$('jerr').textContent='';$('joindlg').hidden=true;lbEv('join',was&&nkey(was)!==nkey(x.name)?`Changed name from ${was} to ${x.name}, class ${x.code}`:`Joined ${x.code} as ${x.name}`,true);lbWho();const cb=LB.joinCb;LB.joinCb=null;if(cb)cb()},
  e=>{$('jgo').disabled=false;$('jerr').textContent='No connection to the board. Check your internet and try again.'})}
function lbWho(){const w=$('lbwho');if(w)w.textContent=lbJoined()?`Playing as ${getName()} · ${lbCls()}`:'Not joined yet'}
/* ---------- the board ---------- */
function lbOpen(tab){$('board').hidden=false;LB.tab=tab!=null?tab:LB.tab;if(!LB.cls)LB.cls=lbCls();lbWho();lbEv('board','',false);lbInstUI();lbLoad();clearInterval(LB.timer);LB.timer=setInterval(()=>{if($('board').hidden){clearInterval(LB.timer);return}lbLoad(true)},30000)}
function lbLoad(quiet){const m=$('lbmsg');$('lbj2').hidden=!lbOnline();
 if(!lbOnline()){LB.b=null;m.innerHTML='<b>The class board is offline here.</b> It works when you open the game from the class link your instructor gave you. Your scores in this copy aren\'t posted anywhere.';lbDraw();return}
 const cls=LB.cls||lbCls();if(!cls){LB.b=null;m.innerHTML='Join your class to see the board. <button id="lbj1">Join</button>';$('lbj1').onclick=()=>lbJoin(()=>{LB.cls=lbCls();lbLoad()});lbDraw();return}
 if(!quiet)m.textContent='Loading the board…';
 lbCall('getBoard',[cls],b=>{if(!b||!b.ok){m.textContent=b&&b.msg||'The board did not load.';return}LB.b=b;if(b.par)PAR_MIN=Object.assign(PAR_MIN,b.par);if(b.rules)LBRULES=Object.assign(LBRULES,b.rules);m.textContent=`Class ${b.code} · updated ${new Date(b.updated).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`;lbDraw()},e=>{m.textContent='No connection to the board. Check your internet, then tap Refresh.'})}
function lbTabs(){return`<button class="lbt" data-lbt="0" aria-selected="${LB.tab===0}">Overall</button>`+LBLV.map(l=>`<button class="lbt" data-lbt="${l}" aria-selected="${LB.tab===l}">L${l} ${esc(LBSHORT[l])}</button>`).join('')}
function lbDraw(){$('lbtabs').innerHTML=lbTabs();const b=LB.b,me=nkey(getName()),inst=!!LB.info,mine=LB.cls===lbCls();
 const sub=$('lbsub'),pod=$('lbpod'),tb=$('lbtbl'),my=$('lbmine');
 if(!b){sub.textContent='';pod.innerHTML='';tb.innerHTML='';my.hidden=true;return}
 const tag=(e)=>(mine&&e.key===me?'<span class="lbtag you">You</span>':'')+(e.mode==='Guided'?'<span class="lbtag">Guided</span>':'')+(e.crit?`<span class="lbtag cap" title="${esc(e.crit)}">Capped</span>`:'');
 const bar=(v,max)=>`<span class="lbbar"><i style="width:${Math.max(2,Math.round(100*v/max))}%"></i></span>`;
 const dt=ms=>ms?new Date(ms).toLocaleDateString([],{month:'short',day:'numeric'}):'';
 const x=k=>inst?`<td><button class="lbx" data-hide="${esc(k)}" aria-label="Hide this entry">✕</button></td>`:'';
 if(LB.tab===0){const L=b.overall||[];sub.textContent=`Each student's best score on every level added up (out of ${LBLV.length*100}), then total time. Levels 2 to 10 count; the bench tour and Checkoff don't.`;
  pod.innerHTML=lbPod(L.slice(0,3).map(e=>[e.name,`${e.total} / ${LBLV.length*100} · ${clock(e.sec)}`]));
  tb.innerHTML=L.length?`<table class="lbtab"><thead><tr><th>Rank</th><th>Name</th><th>Total</th><th class="nar">Total time</th><th>Levels</th>${inst?'<th></th>':''}</tr></thead><tbody>${L.map((e,i)=>`<tr class="${mine&&e.key===me?'me':''}"><td class="rk">${i+1}</td><td>${esc(e.name)}${tag(e)}</td><td class="sc"><b>${e.total}</b>${bar(e.total,LBLV.length*100)}</td><td class="nar">${clock(e.sec)}</td><td>${e.n} of ${LBLV.length}</td>${x(e.key)}</tr>`).join('')}</tbody></table>`:'<p>No runs posted yet. Finish any level from 2 to 10 to get on the board.</p>';
  const mm=mine&&L.findIndex(e=>e.key===me);
  if(mine&&me&&mm>=0){my.hidden=false;my.innerHTML=`<h3>${esc(getName())}: #${mm+1} overall</h3><div class="lbkv">${LBLV.map(l=>{const e=(b.levels[l]||[]).find(e=>e.key===me);return`<span>L${l} ${esc(LBSHORT[l])}</span><b>${e?e.score:'–'}</b>`}).join('')}<span class="tot">Total</span><b class="tot">${L[mm].total} / ${LBLV.length*100}</b></div>`}else my.hidden=true}
 else{const lv=LB.tab,L=b.levels[lv]||[],p=PAR_MIN[lv],pt=typeof p==='object'?Object.entries(p).map(([k,v])=>`${k} ${v}:00`).join(', '):`${p}:00`;
  sub.textContent=`Level ${lv}: ${LEVELS[lv-1].t}. Par ${pt} ${lv===2?'real time':'job time'}. Best run per student.`;
  pod.innerHTML=lbPod(L.slice(0,3).map(e=>[e.name,`${e.score} · ${clock(e.sec)}`]));
  tb.innerHTML=L.length?`<table class="lbtab"><thead><tr><th>Rank</th><th>Name</th><th>Score</th><th>Time</th><th class="nar">Date</th>${inst?'<th></th>':''}</tr></thead><tbody>${L.map((e,i)=>`<tr class="${mine&&e.key===me?'me':''}"><td class="rk">${i+1}</td><td>${esc(e.name)}${tag(e)}</td><td class="sc"><b>${e.score}</b>${bar(e.score,100)}</td><td>${clock(e.sec)}</td><td class="nar">${dt(e.date)}</td>${x(e.key)}</tr>`).join('')}</tbody></table>`:`<p>No one has posted Level ${lv} yet.</p>`;
  const i=mine?L.findIndex(e=>e.key===me):-1;
  if(i>=0){const e=L[i];my.hidden=false;my.innerHTML=`<h3>${esc(e.name)}: #${i+1} on L${lv}</h3><div class="lbkv"><span>Accuracy: ${e.right} of ${e.graded} items</span><b>${e.acc}</b>${e.hints+e.undos?`<span>Hints and Undos: ${e.hints+e.undos} × −${LBRULES.helpCost}</span><b>−${LBRULES.helpCost*(e.hints+e.undos)}</b>`:''}<span>Time ${clock(e.sec)} vs par ${clock(e.par)}</span><b>${e.pen?'−'+e.pen:'0'}</b>${e.crit?`<span>Critical error: ${esc(e.crit)}</span><b>max ${LBRULES.critCap}</b>`:''}${e.mode==='Guided'?`<span>Guided run</span><b>max ${LBRULES.guidedCap}</b>`:''}<span class="tot">Score</span><b class="tot">${e.score}</b></div>`}else my.hidden=true}
 $('lbtabs').querySelectorAll('[data-lbt]').forEach(t=>t.onclick=()=>{LB.tab=+t.dataset.lbt;lbDraw()});
 tb.querySelectorAll('[data-hide]').forEach(t=>t.onclick=()=>lbHide(t.dataset.hide))}
function lbPod(top){if(!top.length)return'';const o=[top[1],top[0],top[2]],rk=[2,1,3];return`<div class="pod">${o.map((e,i)=>e?`<div class="pc p${rk[i]}"><b>${esc(e[0])}</b><span class="small">${esc(e[1])}</span><div class="blk">${rk[i]}</div></div>`:'<div class="pc"></div>').join('')}</div>`}
/* ---------- instructor tools ---------- */
function imsg(t){LB.imsg=t;const m=$('imsg');if(m)m.textContent=t}
function lbInstUI(){const box=$('lbinb');if(!box)return;
 if(!lbOnline()){box.innerHTML='<p class="small">Instructor tools work only in the game opened from the class link.</p>';return}
 if(!LB.info){box.innerHTML=`<p class="small" style="margin:0">Type the instructor passcode you set in the script (INSTRUCTOR_CODE). Students never see these tools.</p><div class="row"><input id="ipass" type="password" autocomplete="off" placeholder="Passcode" aria-label="Instructor passcode"><button id="igo">Unlock</button></div><p id="ierr" class="small" style="margin:0;color:var(--bad)" aria-live="polite"></p>`;
  $('igo').onclick=()=>lbUnlock($('ipass').value);$('ipass').onkeydown=e=>{if(e.key==='Enter')$('igo').click()};return}
 const I=LB.info,cls=LB.cls||lbCls()||(I.classes[0]&&I.classes[0].code)||'';
 box.innerHTML=`<div class="row" style="align-items:end"><label class="small">Class to show<select id="icls">${I.classes.map(c=>`<option value="${esc(c.code)}" ${c.code===cls?'selected':''}>${esc(c.code)} · ${c.players} student${c.players===1?'':'s'}${c.listed?'':' (not on the list)'}</option>`).join('')}${I.classes.length?'':'<option value="">No classes yet</option>'}</select></label>
  <a class="lbbtn g" href="${esc(I.url)}" target="_blank" rel="noopener">Open the sheet</a><button class="g" id="ilock">Lock</button></div>
  <p class="small" style="margin:4px 0">${I.open?'The Classes tab is empty, so any class code is accepted. Add codes below to limit it.':'Only codes on the Classes tab can join.'} Tap ✕ on the board to hide an entry (on Overall, it hides that student on every level). The rows stay in the sheet, marked hidden.</p>
  <div class="row"><input id="iadd" type="text" placeholder="New class code, like BENCH-02" aria-label="New class code" style="flex:1;min-width:180px"><button class="g" id="iaddgo">Add code</button><button class="lbred" id="ireset">${LB.armReset?'Tap again to reset '+esc(cls):'Reset this section'}</button></div>
  <p id="imsg" class="small" style="margin:0" aria-live="polite">${esc(LB.imsg||'')}</p>
  <div id="ihid"></div>
  <h3 style="margin:14px 0 4px">Who has played</h3><div class="row" style="align-items:end"><label class="small">Show<select id="iuse"><option value="${esc(cls)}">${esc(cls||'this class')}</option><option value="*">Everyone, including players who never joined a class</option></select></label><button class="g" id="iusego">Refresh</button></div><div id="iusage" class="small">Loading…</div>
  <h3 style="margin:14px 0 4px">Class weak spots</h3><p class="small" style="margin:0 0 4px">The items students in ${esc(cls||'this class')} miss most, from every practice run and Checkoff since the last reset.</p><div class="row"><button class="g" id="iweakgo">Show weak spots</button></div><div id="iweak" class="small"></div>`;
 $('icls').onchange=()=>{LB.cls=$('icls').value;LB.armReset=0;lbLoad();lbInstUI()};
 $('ilock').onclick=()=>{LB.info=null;LB.pass='';try{sessionStorage.removeItem('evb_ipass')}catch(e){}lbInstUI();lbDraw()};
 $('iaddgo').onclick=()=>{const c=$('iadd').value;lbCall('adminAddClass',[LB.pass,c],x=>{if(!x.ok){imsg(x.msg);return}imsg(x.already?`${x.code} is already on the list.`:`Added ${x.code}. Students can join with it now.`);lbUnlock(LB.pass,true)},()=>imsg('No connection.'))};
 $('ireset').onclick=()=>{if(!cls)return;if(!LB.armReset){LB.armReset=1;$('ireset').textContent='Tap again to reset '+cls;setTimeout(()=>{if(LB.armReset){LB.armReset=0;const b=$('ireset');if(b)b.textContent='Reset this section'}},6000);return}
  LB.armReset=0;lbCall('adminReset',[LB.pass,cls],x=>{imsg(x.ok?`Moved ${x.moved} run${x.moved===1?'':'s'} from ${cls} to the Archive tab (Checkoffs go to the Checkoff archive tab). Nothing was erased. The usage list for ${cls} starts over from now.`:x.msg);lbLoad();lbUnlock(LB.pass,true)},()=>imsg('No connection.'))};
 $('iusego').onclick=lbUsage;$('iuse').onchange=lbUsage;$('iweakgo').onclick=lbWeak;lbUsage();lbHidden()}
function lbWeak(){const box=$('iweak'),c=LB.cls;if(!box)return;if(!c){box.textContent='Pick a class first.';return}box.textContent='Loading…';
 lbCall('adminWeak',[LB.pass,c],x=>{if(!x||!x.ok){box.textContent=x&&x.msg||'That didn\'t work.';return}if(!x.list.length){box.textContent=x.runs?`No missed items in ${c} yet (${x.runs} run${x.runs===1?'':'s'}).`:`No runs from ${c} yet. Missed items are saved from game v12.37 on.`;return}
  box.innerHTML=`<p style="margin:2px 0 6px">${x.players} student${x.players===1?'':'s'}, ${x.runs} run${x.runs===1?'':'s'} (practice and Checkoff). Missed items are saved from game v12.37 on.</p><table class="lbtab"><thead><tr><th>Item</th><th>Students who missed it</th><th class="nar">Times missed</th><th class="nar">On a Checkoff</th></tr></thead><tbody>${x.list.map(w=>`<tr><td>${esc(w.item)}</td><td>${w.students} of ${x.players} (${w.pct}%)</td><td class="nar">${w.runs}</td><td class="nar">${w.checkoffs}</td></tr>`).join('')}</tbody></table>`},()=>box.textContent='No connection.')}
function lbUnlock(p,keep){if(!p){const e=$('ierr');if(e)e.textContent='Type the passcode.';return}const e=$('ierr');if(e)e.textContent='Checking…';
 lbCall('adminInfo',[p],x=>{if(!x||!x.ok){LB.info=null;if($('ierr'))$('ierr').textContent=x&&x.msg||'That didn\'t work.';return}LB.pass=p;try{sessionStorage.setItem('evb_ipass',p)}catch(e){}LB.info=x;if(!LB.cls)LB.cls=lbCls()||(x.classes[0]&&x.classes[0].code)||'';lbInstUI();if(!keep)lbLoad();else lbDraw()},()=>{if($('ierr'))$('ierr').textContent='No connection to the sheet.'})}
function lbHide(key){const lv=LB.tab,cls=LB.cls,e=(lv?(LB.b.levels[lv]||[]):LB.b.overall).find(e=>e.key===key);
 lbCall('adminHide',[LB.pass,cls,lv,key],x=>{imsg(x.ok?`Hid ${e?e.name:'that'}'s entr${lv?'y on Level '+lv:'ies on every level'}. The rows stay in the sheet, marked hidden.`:x.msg);lbLoad(true);lbHidden()},()=>{})}
function lbHidden(){const box=$('ihid');if(!box||!LB.cls)return;lbCall('adminHidden',[LB.pass,LB.cls],x=>{if(!x.ok||!x.list.length){box.innerHTML='';return}
 box.innerHTML=`<h3 style="margin:12px 0 4px">Hidden in ${esc(LB.cls)}</h3>`+x.list.map(h=>`<div class="row" style="gap:8px;align-items:center"><span>${esc(h.name)} <span class="small">(Level${h.levels.length>1?'s':''} ${h.levels.join(', ')})</span></span><button class="g" data-rest="${esc(h.key)}">Restore</button></div>`).join('');
 box.querySelectorAll('[data-rest]').forEach(b=>b.onclick=()=>lbCall('adminRestore',[LB.pass,LB.cls,b.dataset.rest],()=>{lbLoad(true);lbHidden()}))},()=>{})}
function lbUsage(){const box=$('iusage'),sel=$('iuse');if(!box)return;const c=sel?sel.value:LB.cls;if(!c){box.textContent='Pick a class first.';return}box.textContent='Loading…';
 const ago=ms=>{const m=Math.round((Date.now()-ms)/60000);return m<1?'just now':m<60?`${m} min ago`:m<1440?`${Math.round(m/60)} h ago`:`${Math.round(m/1440)} d ago`};
 const EVN={open:'Opened the game',start:'Started',step:'Reached a step',left:'Left the tab',back:'Came back',quit:'Quit a job',finish:'Finished',join:'Joined',board:'Looked at the board'};
 lbCall('adminUsage',[LB.pass,c],x=>{if(!x.ok){box.textContent=x.msg;return}if(!x.list.length){box.textContent=c==='*'?'No one has opened the game yet.':`No one in ${c} has opened the game${x.since?' since the last reset':''} yet.`;return}
  box.innerHTML=`<p style="margin:2px 0 6px">${x.list.length} player${x.list.length>1?'s':''}. The Log tab in the sheet has every event.</p><table class="lbtab lbuse"><thead><tr><th>Name</th><th>Last seen</th><th>Visits</th><th class="nar">Time in game</th><th>Levels started / finished</th><th>Last job activity</th></tr></thead><tbody>${x.list.map(u=>{const le=u.lastEv||{};const lv=a=>a.length?a.join(', '):'none';
   return`<tr><td>${u.name?esc(u.name):`<i>Not joined</i> <span class="small">(device ${esc(u.dev)})</span>`}${u.devices>1?` <span class="small">${u.devices} devices</span>`:''}</td><td title="${new Date(u.last).toLocaleString()}">${ago(u.last)}</td><td>${u.sessions}</td><td class="nar">${u.minutes} min</td><td>${lv(u.started)} / ${lv(u.finished)}</td><td>${esc(EVN[le.ev]||le.ev||'')}${le.level?` (L${le.level})`:''}${le.detail?`: ${esc(le.detail)}`:''}</td></tr>`}).join('')}</tbody></table>`},()=>box.textContent='No connection.')}
/* ---------- wiring ---------- */
$('lbb').onclick=()=>lbOpen();$('lbx').onclick=()=>{$('board').hidden=true;clearInterval(LB.timer)};$('lbrf').onclick=()=>lbLoad();$('lbj2').onclick=()=>lbJoin(()=>{LB.cls=lbCls();lbLoad()});
$('jgo').onclick=lbJoinGo;$('jx').onclick=()=>{$('joindlg').hidden=true;LB.joinCb=null;lbSet('evb_joinskip',String(Date.now()))};['jnm','jcl'].forEach(i=>$(i).onkeydown=e=>{if(e.key==='Enter')lbJoinGo()});
if(lbOnline()){lbEv('open',`${innerWidth}×${innerHeight} ${/iPhone|Android.+Mobile/.test(navigator.userAgent)?'phone':/iPad|Android|Tablet/.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent))?'tablet':'computer'}${lbJoined()?'':' (not joined)'}`,true);if(!lbJoined())setTimeout(()=>lbJoin(),400)}
else{const lb=$('lbb');if(lb)lb.title='The class board is live from your class link'}

window.__T={LB,lbScore,parSec,K,get AC(){return AC},get G(){return G},act,finish,tick,P,newJob,checklist,dirty,reach,fast:false};
RES0=jobLoad();newJob();JOBINIT=true;requestAnimationFrame(loop);if(RES0&&!$('levels').hidden)lvOpen();
