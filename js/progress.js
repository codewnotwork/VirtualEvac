/* ================= v50: progress saved to the class Sheet =================
   Phones can erase a site's saved data (iPhones do it after 7 days of Safari use without a visit), and an iPhone Home Screen
   icon keeps its own copy. So once a student joins the class, their levels are also kept on the Sheet's Progress tab.
   No password and no extra step: the name and class code are the student, and a name can be used once per class.
   The device that took the name gets a key for its row and saves with it. The progress code (Levels > Move my progress) carries
   the key to a second device. For a wiped phone, the instructor types yes under "Let back in" on the student's row, and the
   student joins again with the same name.
   Every save MERGES with what the Sheet has, on both ends, so an older or emptier device can never wipe progress.
   The game works the same without it: no class, no connection or an older Code.gs all just mean "saved in this browser".
   What is stored here: evb_pgid (whose save this is), evb_pgkey (that row's key, from the script), evb_pgnm, evb_pgsig. */

/* PROGRESS MERGE: this block is the same, word for word, in apps-script/Code.gs. Change both (tests/progress-test.js checks). */
function pgObj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
function pgNum(v, hi) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(hi, v)) : 0; }
function pgLevel(x) { x = pgObj(x); return { s: Math.round(pgNum(x.s, 3)), t: pgNum(x.t, 1e6), r: pgNum(x.r, 999), n: pgNum(x.n, 999) }; }
/** Joins two saves, {p: progress, pb: best drill times}. Order doesn't matter: the best of each level wins, the rest comes from the newer one. */
function pgMerge(a, b) {
  a = pgObj(a); b = pgObj(b);
  var N = pgObj(a.p), O = pgObj(b.p), out = {}, k, i;
  if (pgNum(O.at, 1e15) > pgNum(N.at, 1e15)) { var sw = N; N = O; O = sw; }
  [O, N].forEach(function (s) { Object.keys(s).forEach(function (k) { if (k !== '__proto__' && s[k] != null) out[k] = s[k]; }); });
  // levels: most stars, fastest passing time, best share of items right
  var ln = pgObj(N.lv), lo = pgObj(O.lv), lv = {};
  for (i = 1; i <= 40; i++) {
    if (!ln[i] && !lo[i]) continue;
    if (!ln[i] || !lo[i]) { lv[i] = pgLevel(ln[i] || lo[i]); continue; }
    var x = pgLevel(ln[i]), y = pgLevel(lo[i]), q = (y.n ? y.r / y.n : -1) > (x.n ? x.r / x.n : -1) ? y : x;
    lv[i] = { s: Math.max(x.s, y.s), t: x.s && y.s ? (x.t && y.t ? Math.min(x.t, y.t) : x.t || y.t) : y.s ? y.t : x.t, r: q.r, n: q.n };
  }
  out.lv = lv;
  // gear met: either save; trainer types last seen: the later date
  var g = {}, sn = {};
  [O, N].forEach(function (s) {
    var m = pgObj(s.gm), e = pgObj(s.seen);
    for (k in m) if (m[k] && k !== '__proto__') g[k] = 1;
    for (k in e) if (k !== '__proto__') sn[k] = Math.max(sn[k] || 0, pgNum(e[k], 1e15));
  });
  if (N.gm || O.gm) out.gm = g;
  if (N.seen || O.seen) out.seen = sn;
  // hold reads are running counts, so take the longer record, not the sum
  if (N.reads && O.reads) {
    var tot = function (r) { var t = pgObj(r.t), c = 0; for (var j in t) c += pgNum(pgObj(t[j]).n, 1e6); return c; };
    var rd = tot(O.reads) > tot(N.reads) ? O.reads : N.reads, best = Math.max(pgNum(N.reads.best, 1e6), pgNum(O.reads.best, 1e6));
    out.reads = { t: rd.t, cur: rd.cur, best: best };
  }
  // streak: the later day; the longer streak if it's the same day
  if (N.day && O.day) {
    var dn = function (d) { var m = String(pgObj(d).last || '').split('-'); return pgNum(m[0], 9999) * 10000 + pgNum(m[1], 12) * 100 + pgNum(m[2], 31); };
    var a1 = dn(N.day), b1 = dn(O.day);
    out.day = b1 > a1 || (b1 === a1 && pgNum(O.day.streak, 1e5) > pgNum(N.day.streak, 1e5)) ? O.day : N.day;
  }
  if (N.lvn || O.lvn) out.lvn = Math.max(pgNum(N.lvn, 1e6), pgNum(O.lvn, 1e6));
  if (N.at || O.at) out.at = pgNum(N.at, 1e15);
  var pb = {};
  [pgObj(a.pb), pgObj(b.pb)].forEach(function (s) { for (var j in s) { var v = pgNum(s[j], 1e6); if (v && j !== '__proto__') pb[j] = pb[j] ? Math.min(pb[j], v) : v; } });
  return { p: out, pb: pb };
}
/* END PROGRESS MERGE */

const PG={on:null,busy:false,again:false,t:null,fail:0,note:'',mem:{},ask:null};
function pgGet(k){return lbGet(k)||PG.mem[k]||''}
function pgSet(k,v){PG.mem[k]=v;try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k)}catch(e){}}
const pgNow=()=>({p:prog(),pb:pbAll()});
function pgPut(o){saveProg(o.p,1);try{localStorage.setItem('evb_pb',JSON.stringify(o.pb))}catch(e){}}
const pgPassed=p=>Object.values(pgObj(pgObj(p).lv)).filter(x=>x&&x.s>0).length;
/* the part worth saving, with keys in a fixed order: the menu-open count and the time stamp alone don't cause a save */
function pgSig(o){const so=v=>Array.isArray(v)?v.map(so):v&&typeof v==='object'?Object.keys(v).sort().reduce((r,k)=>(r[k]=so(v[k]),r),{}):v,p=Object.assign({},o.p);delete p.at;delete p.lvn;return JSON.stringify(so({p,pb:o.pb}))}
const pgDirty=()=>pgSig(pgNow())!==pgGet('evb_pgsig');
/* saveProg() calls this after every real change. A few seconds' wait puts one level's changes in one save. */
function pgTouch(){if(!pgGet('evb_pgkey')||PG.on===false)return;PG.note='';if(!PG.fail){clearTimeout(PG.t);PG.t=setTimeout(pgSync,4000)}pgLine()}
/* one round trip: send ours, get back the merged save, keep the best of both here too */
function pgSync(force){const tok=pgGet('evb_pgkey'),id=pgGet('evb_pgid');clearTimeout(PG.t);if(!tok||!lbOnline()||PG.on===false)return;if(PG.busy){PG.again=true;return}
 if(!force&&!pgDirty()){pgLine();return}
 const sent=pgNow(),s0=pgSig(sent);PG.busy=true;pgLine();
 const end=()=>{PG.busy=false;const same=pgGet('evb_pgkey')===tok;if(PG.again||!same){PG.again=false;if(same)pgTouch();else pgSync()}pgLine();return same};
 lbCall('saveProgress',[{id,key:tok,p:sent.p,pb:sent.pb,dev:LB.dev,ver:VER}],x=>{if(pgGet('evb_pgkey')!==tok){end();return}
  if(x&&x.ok){PG.fail=0;PG.on=true;pgTake(x,s0)}
  else if(x&&x.gone){PG.on=true;pgSet('evb_pgkey','')}
  else{end();pgRetry();return}
  end()},
  e=>{if(!end())return;if(/Unknown call/.test(e&&e.message||'')){PG.on=false;pgLine();return}pgRetry()})}
function pgRetry(){PG.fail++;clearTimeout(PG.t);PG.t=setTimeout(()=>pgSync(true),Math.min(300000,10000*2**PG.fail)*(.8+Math.random()*.4));pgLine()}
/* s0 = our save when it was sent. Anything finished while waiting is merged in and sent next. */
function pgTake(x,s0){const now=pgNow(),s1=pgSig(now),m=pgMerge(now,x);pgPut(m);pgSet('evb_pgsig',s1===s0?pgSig(m):pgSig({p:pgObj(x.p),pb:pgObj(x.pb)}));
 if(s1!==s0)PG.again=true;if(pgSig(m)!==s1&&!$('levels').hidden)lvOpen()}
/* the one line in Levels that says where progress is kept */
function pgLine(){const e=$('lvsave');if(!e)return;const tok=pgGet('evb_pgkey');let t='Your progress is saved in this browser.',b='';
 if(lbOnline()&&PG.on!==false){if(tok)t=PG.fail?'Not saved to your class yet: no answer from the class Sheet. Your levels are safe in this browser, and it will keep trying.':PG.busy||pgDirty()?'Saving to your class…':`Saved to your class as ${pgGet('evb_pgnm')}.`;
  else if(PG.on){t='Saved in this browser only.';b=lbJoined()?'Save it to my class':'Join my class to save it there too'}}
 const h=esc((PG.note?PG.note+' ':'')+t)+(b?` <button class="g sm" id="pgon">${b}</button>`:'');if(e._h===h)return;e._h=h;e.innerHTML=h;if(b)$('pgon').onclick=()=>lbJoin()}

/* ---------- joining ---------- */
const pgPerson=id=>String(id||'').split('|').slice(1).join('|');
const pgPrev=()=>pgGet('evb_pgid')||(lbJoined()?lbCls()+'|'+nkey(getName()):'');
/* the name the board and the saves use: the one checked when they joined, whatever is typed on a score report later */
const lbName=()=>pgGet('evb_pgkey')&&pgGet('evb_pgnm')||getName();
/* a second step in the join window: b = [[label, what it does], ...] */
function pgStep(t,p,b){$('jpt').textContent=t;$('jpp').innerHTML=p;$('jpb').innerHTML=b.map(([l],i)=>`<button${i?' class="g"':''}>${l}</button>`).join('');[...$('jpb').children].forEach((e,i)=>e.onclick=b[i][1]);
 $('jperr').textContent='';$('jform').hidden=true;$('jpin').hidden=false;setTimeout(()=>$('jpb').children[0].focus(),30)}
function pgForm(msg){$('jpin').hidden=true;$('jform').hidden=false;$('jerr').textContent=msg||'';$('jnm').focus()}
/* Join was tapped. A new name on a device that holds someone's levels: is it the same person? Then the script checks the name. */
function pgJoin(n,c){const prev=pgPrev();if(PG.on&&prev&&pgPerson(prev)!==nkey(n)&&pgPassed(prog())){
  pgStep('Who is playing?',`This device has levels saved under another name. Is <b>${esc(n)}</b> the same person?`,[['Same person, new name',()=>pgCheck(n,c,true)],['Different student',()=>pgCheck(n,c,false)]]);return}
 pgCheck(n,c,true)}
function pgCheck(n,c,mine){const er=$('jform').hidden?$('jperr'):$('jerr'),bs=[$('jgo'),...$('jpb').children],lock=v=>bs.forEach(b=>b.disabled=v);lock(true);er.textContent='Checking…';
 lbCall('joinClass',[n,c,{save:1,own:pgKeyOf(c.toUpperCase().replace(/[^A-Z0-9-]/g,'')+'|'+nkey(n)),dev:LB.dev,ver:VER}],x=>{lock(false);if($('joindlg').hidden)return;
  if(!x||!x.ok){pgForm(x&&x.msg||'That didn\'t work. Try again.');return}
  if(x.key)pgEnter(x,mine);lbJoinDone(x);if(x.key)pgWelcome()},
  ()=>{lock(false);er.textContent='No connection to the board. Check your internet and try again.'})}
/* each name used on this device keeps its levels and key here, so going back to it isn't "taken" */
function pgSlot(id){try{return JSON.parse(lbGet('evb_pg@'+id)||'null')}catch(e){return null}}
function pgStash(){const id=pgPrev(),now=pgNow();if(id)lbSet('evb_pg@'+id,JSON.stringify({p:now.p,pb:now.pb,key:pgGet('evb_pgkey')}))}
const pgKeyOf=id=>pgGet('evb_pgid')===id&&pgGet('evb_pgkey')||pgObj(pgSlot(id)).key||'';
/* the script knows this student now: remember the row's key and bring in what was saved */
function pgEnter(x,mine){const prev=pgPrev();if(prev&&prev!==x.id){if(mine)pgStash();else pgSwitch(x.id)}PG.on=true;PG.fail=0;PG.had=pgPassed(prog());PG.got=pgPassed(x.p);
 pgSet('evb_pgid',x.id);pgSet('evb_pgkey',x.key);pgSet('evb_pgnm',x.name);pgPut(pgMerge(pgNow(),x));pgSet('evb_pgsig',pgSig({p:pgObj(x.p),pb:pgObj(x.pb)}));setTimeout(pgSync,0)}
function pgWelcome(){if(PG.got>PG.had){PG.note=`Welcome back: ${PG.got} level${PG.got===1?'':'s'} passed so far.`;if(!$('board').hidden||G&&G.started)log(PG.note,'g');else{wdone();lvOpen()}}else if(!$('levels').hidden)lvOpen();pgLine()}

/* a different student on this device: put the last one's levels aside under their own name, and bring back this one's if they were here before */
function pgSwitch(id){const now=pgNow(),tok=pgGet('evb_pgkey');if(tok&&pgDirty())lbCall('saveProgress',[{id:pgGet('evb_pgid'),key:tok,dev:LB.dev,p:now.p,pb:now.pb,ver:VER}]);
 pgStash();const o=pgSlot(id);
 pgPut(pgMerge(o,null));['evb_pgkey','evb_pgid','evb_pgsig','evb_pgnm'].forEach(k=>pgSet(k,''));PG.note='';if(!(G&&G.started&&!G.done)){RES0=null;jobClear()}if(!$('levels').hidden)lvOpen()}

/* the progress code also carries who the student is, so a second device joins as the same student */
const pgCard=()=>pgGet('evb_pgkey')?{id:pgGet('evb_pgid'),k:pgGet('evb_pgkey'),nm:pgGet('evb_pgnm')}:undefined;
function pgAdopt(w){w=pgObj(w);if(!w.id||!w.k)return;const prev=pgPrev();if(prev&&prev!==w.id)pgSwitch(w.id);pgSet('evb_pgid',String(w.id));pgSet('evb_pgkey',String(w.k));pgSet('evb_pgnm',String(w.nm||''));pgSet('evb_pgsig','');lbSet('evb_class',String(w.id).split('|')[0]);PG.on=null;PG.fail=0;lbWho()}

document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pgSync()});
addEventListener('online',()=>{if(PG.fail)pgSync(true)});
/* at the end of start-up: catch up with the Sheet. Joined before the script could save progress: start saving now, unless the name
   is taken (then the line in Levels has a button). Not joined: ask whether the script can save progress at all. */
function pgStart(){pgLine();if(!lbOnline())return;const wait=Math.random()*2000;if(pgGet('evb_pgkey')){setTimeout(()=>pgSync(true),wait);return}
 if(lbJoined()){setTimeout(()=>{if(!$('joindlg').hidden||pgGet('evb_pgkey'))return;const n=getName(),c=lbCls();lbCall('joinClass',[n,c,{save:1,dev:LB.dev,ver:VER}],x=>{if(!x||pgGet('evb_pgkey')||n!==getName()||c!==lbCls())return;PG.on=!!(x.key||x.taken);if(x.key){pgEnter(x,true);if(!$('levels').hidden)lvOpen()}pgLine()})},wait);return}
 lbCall('progressInfo',[],()=>{PG.on=true;pgLine()},e=>{if(/Unknown call/.test(e&&e.message||'')){PG.on=false;pgLine()}})}
