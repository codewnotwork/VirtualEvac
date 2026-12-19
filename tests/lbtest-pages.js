// v35 / GitHub Pages: serves the game over http (like Pages), with LB_URL pointed at a fake Apps Script /exec address.
// Requests go out as real fetch() POSTs; the test answers them the way Apps Script does (302 to script.googleusercontent.com, then JSON with CORS),
// running apps-script/Code.gs doPost in a VM. Default game folder: .. (index.html plus css/ and js/; LB_URL lives in js/leaderboard.js)
const {chromium}=require(process.env.PW||'playwright');
const GAS=require('./gas.js')(__dirname+'/../apps-script/Code.gs');const {call,sheets,props}=GAS;
const path=require('path'),fs=require('fs');const ROOT=path.resolve(process.argv[2]||__dirname+'/..');const OUT=process.env.LBOUT||'/tmp/lb';require('fs').mkdirSync(OUT,{recursive:true});const as=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function bot(p,limit=200){const t0=Date.now();while(Date.now()-t0<limit*1000){if(await p.isVisible('#tagok').catch(()=>false)){await p.click('#tagok');await sleep(250)}
 if(await p.isVisible('#vhdlg').catch(()=>false)){await p.click('[data-vh="38"]');await sleep(250);continue}
 const st=await p.evaluate(()=>{const G=__T.G;const c=document.getElementById('coach');return{txt:c&&!c.hidden?c.innerText:'',done:G.done,skip:!document.getElementById('skip').hidden,pass:!!G.f.holdOk,hold:(G.f.holds.at(-1)||{}).dur||0}});
 if(st.done){await sleep(700);if(await p.isVisible('#rpdlg').catch(()=>false)){console.log('     (v37 "Replay without the coach" card showed; closing it)');await p.click('#rpno')}return true}if(st.skip){if(await p.$('#fyes'))await p.click('#fyes');else if(await p.$('#mgo'))await p.click('#mgo');continue}
 if(/Make your call/.test(st.txt)){if(st.pass&&await p.$('[data-call=done]'))await p.click('[data-call=done]');await sleep(400);continue}
 const sel=await p.evaluate(()=>{const els=[...document.querySelectorAll('.coach')].filter(e=>e.id!=='coach'&&e.getBoundingClientRect().width>0);if(!els.length)return null;let e=els.find(x=>x.closest('#menu'))||els.find(x=>x.dataset&&x.dataset.x==='1')||els[0];e.scrollIntoView({block:'nearest'});const r=(e.querySelector('.hl')||e).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,id:e.id}});
 if(sel){await p.mouse.click(sel.x,sel.y,sel.id==='purge'?{delay:9000}:{});await sleep(350)}else{if(await p.$('#rate:not([disabled])'))await p.click('#rate');await sleep(700)}}return false}
(async()=>{
 call('setup',[]);props.INSTRUCTOR_CODE='lab123';call('adminAddClass',['lab123','BENCH-01']);call('adminAddClass',['lab123','BENCH-02']);
 // seed classmates
 const names=['Eli P.','Hannah L.','Luis G.','Isaiah B.','Gabe W.','Kayla D.'];let k=0;
 for(const lv of [2,3,4,5,6,7,8,9,10])for(const n of names){k++;if((k*7)%5===0)continue;call('postRun',[{name:n,cls:'BENCH-01',level:lv,right:8+(k%5),graded:12,sec:lv===2?90+(k*13)%200:900+(k*97)%1800,hints:k%3===0?1:0,undos:0,guided:k%4===0,crit:k%11===0?'air let into the system':'',mode:'Practice',cond:['dry','double','triple','leak'][k%4],dev:'x'+k,sid:'s'+k,ver:'v26',trainer:''}])}
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
 const ctxB=await b.newContext({viewport:{width:1366,height:860}});const p=await ctxB.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
 let calls=[],posts=0,gets=0,pre=0;const pend={};let nid=0;const FAKE='https://script.google.com/macros/s/FAKE/exec';
 await ctxB.route(FAKE,async r=>{const q=r.request();if(q.method()==='OPTIONS'){pre++;return r.fulfill({status:405})}
  if(q.method()==='GET'){return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:GAS.ctx.doGet().getContent()})}
  posts++;const ct=q.headers()['content-type']||'';if(!/^text\/plain/.test(ct))return r.fulfill({status:400,body:'not text/plain: '+ct});
  try{calls.push(JSON.parse(q.postData()).fn)}catch(e){}
  const out=GAS.ctx.doPost({postData:{contents:q.postData(),type:ct}}).getContent();const id=++nid;pend[id]=out;
  r.fulfill({status:302,headers:{location:'http://127.0.0.1:'+PORT+'/macros/echo?user_content_key='+id}})});
 // The page and Apps Script's redirect target are served from a local server (Chrome only lets routing catch the first hop of a redirect).
 const LBJS=fs.readFileSync(ROOT+'/js/leaderboard.js','utf8');if(!/const LB_URL='[^']*';/.test(LBJS))throw new Error('LB_URL line not found in js/leaderboard.js');
 const withUrl=u=>LBJS.replace(/const LB_URL='[^']*';/,"const LB_URL='"+u+"';");
 const TYPES={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};
 const srv=require('http').createServer((q,s)=>{const u=new URL(q.url,'http://x');
  if(u.pathname==='/macros/echo'){gets++;const id=u.searchParams.get('user_content_key'),bd=pend[id];delete pend[id];s.writeHead(200,{'content-type':'application/json; charset=utf-8','access-control-allow-origin':'*'});return s.end(bd||'{"error":"gone"}')}
  // /evacuation-bench/ = the class link (LB_URL -> fake /exec); /offline/ = a copy with LB_URL empty
  const m=/^\/(evacuation-bench|offline)\/(.*)$/.exec(u.pathname);if(!m){s.writeHead(404);return s.end()}
  const rel=m[2]||'index.html';if(rel==='js/leaderboard.js'){s.writeHead(200,{'content-type':TYPES['.js']});return s.end(withUrl(m[1]==='offline'?'':FAKE))}
  const f=path.join(ROOT,rel);if(!f.startsWith(ROOT)||!fs.existsSync(f)){s.writeHead(404);return s.end()}
  s.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});s.end(fs.readFileSync(f))});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const PORT=srv.address().port;
 await p.addInitScript(()=>{try{localStorage.setItem('evb_welcome','1');localStorage.setItem('evb_progress',JSON.stringify({lv:{1:{s:3},2:{s:3},3:{s:3},4:{s:2},5:{s:1}}}))}catch(e){}});
 await p.goto('http://127.0.0.1:'+PORT+'/evacuation-bench/');await sleep(1500);
 as(await p.isVisible('#joindlg'),'join dialog shows on first open from the class link');
 await p.fill('#jnm','Jordan M.');await p.fill('#jcl','bench-99');await p.click('#jgo');await sleep(400);
 as(/isn't on the list/.test(await p.textContent('#jerr')),'wrong class code refused: '+await p.textContent('#jerr'));
 await p.fill('#jcl','bench-01');await p.click('#jgo');await sleep(400);
 as(!(await p.isVisible('#joindlg'))&&(await p.evaluate(()=>localStorage.getItem('evb_class')))==='BENCH-01','joined, class saved');
 if(await p.isVisible('#levels'))await p.click('#lvx');
 // Level 2 hook drill via coach bot
 await p.evaluate(()=>{document.querySelector('#lbb');});await p.evaluate(()=>{const pr=JSON.parse(localStorage.getItem('evb_progress'));pr.guided=true;localStorage.setItem('evb_progress',JSON.stringify(pr))});
 await p.evaluate(()=>{document.getElementById('lvb').click()});await sleep(300);await p.click('#lvgrid [data-lv="2"]');await sleep(300);
 as(await bot(p,120),'bot finished Level 2 hook drill');await sleep(900);
 let line=await p.textContent('#lbline');console.log('   L2 line:',line.replace(/\s+/g,' ').slice(0,260));as(/Posted to BENCH-01/.test(line),'L2 posted');
 // Level 3 full dry job
 const miss2=await p.evaluate(()=>__T.G.res.its.filter(i=>!i.ok).map(i=>i.h+(i.na?' (NA)':'')));console.log('   L2 misses:',miss2);await p.evaluate(()=>{document.getElementById('lvb').click()});await sleep(300);await p.click('#lvgrid [data-lv="3"]');await sleep(300);as(await bot(p,240),'bot finished Level 3');await sleep(900);
 await p.screenshot({path:OUT+'/s_debrief.png'});line=await p.textContent('#lbline');console.log('   L3 line:',line.replace(/\s+/g,' ').slice(0,300));as(/Posted to BENCH-01/.test(line),'L3 posted');
 // Level 5: start then abandon (quit), then start Level 4 and finish immediately (poor run)
 await p.evaluate(()=>{document.getElementById('lvb').click()});await sleep(200);await p.click('#lvgrid [data-lv="5"]');await sleep(300);
 await p.evaluate(()=>{__T.act('power');});await sleep(300);
 await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await sleep(200);
 await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
 await p.evaluate(()=>{document.getElementById('lvb').click()});await sleep(200);await p.click('#lvgrid [data-lv="4"]');await sleep(300);
 await p.evaluate(()=>{__T.act('power');__T.finish()});await sleep(900);
 line=await p.textContent('#lbline');console.log('   L4 line:',line.replace(/\s+/g,' ').slice(0,300));
 as(await p.evaluate(()=>!!document.getElementById('cp')&&document.getElementById('cp').hidden),'v37: Copy score report hidden once the run posted');
 as(/; /.test((sheets.Runs.d.at(-1)||[])[23]||''),'v37: Missed items saved on the run: '+String((sheets.Runs.d.at(-1)||[])[23]).slice(0,120));
 // v37: a Checkoff saves to the private Checkoffs tab, never the board
 await p.evaluate(()=>{document.getElementById('lvb').click()});await sleep(200);await p.click('#lvgrid [data-lv="4"]');await sleep(300);
 const nRuns=sheets.Runs.getLastRow();await p.evaluate(()=>{__T.G.mode='checkoff';__T.act('power');__T.finish()});await sleep(1200);
 line=await p.textContent('#lbline');console.log('   Checkoff line:',line.replace(/\s+/g,' ').slice(0,200));
 as(/Checkoff saved/.test(line)&&sheets.Checkoffs&&sheets.Checkoffs.getLastRow()===2&&sheets.Runs.getLastRow()===nRuns,'v37: Checkoff saved to the Checkoffs tab, not to Runs: '+JSON.stringify((sheets.Checkoffs.d[1]||[]).slice(1,12)));
 as(await p.evaluate(()=>document.getElementById('cp').hidden),'v37: Copy score report hidden after the Checkoff saved');
 await p.evaluate(()=>__T.LB&&0);await p.evaluate(()=>{/* flush now */document.dispatchEvent(new Event('visibilitychange'))});await sleep(700);
 const runs=sheets.Runs.d.slice(1).filter(r=>r[2]==='Jordan M.');as(runs.length===3,'3 runs in the sheet for Jordan: '+runs.map(r=>`L${r[4]} ${r[8]} (${r[10]}/${r[11]}, ${r[16]}, ${r[6]})`).join(' | '));
 const evs=sheets.Log.d.slice(1).map(r=>r[5]);console.log('   events:',evs.join(','));
 for(const e of ['open','join','start','step','finish','quit','left','back'])as(evs.includes(e),'logged '+e);
 const q=sheets.Log.d.slice(1).find(r=>r[5]==='quit');console.log('   quit detail:',q&&q[9]);const lf=sheets.Log.d.slice(1).find(r=>r[5]==='left');console.log('   left detail:',lf&&lf[9]);
 // board
 await p.click('#lbb');await sleep(800);await p.screenshot({path:OUT+'/s_overall.png'});
 await p.click('[data-lbt="3"]');await sleep(300);await p.screenshot({path:OUT+'/s_l3.png'});
 as(await p.isVisible('#lbmine'),'my breakdown card shows on L3');
 // instructor
 await p.click('#lbinst summary');await p.fill('#ipass','wrong');await p.click('#igo');await sleep(600);as(/isn't right/.test(await p.textContent('#ierr')),'wrong passcode refused in UI');
 await p.fill('#ipass','lab123');await p.click('#igo');await sleep(900);
 as(await p.isVisible('[data-hide]'),'hide buttons show for instructor');
 const tgt=await p.evaluate(()=>{const b=document.querySelector('#lbtbl tbody tr:nth-child(2) [data-hide]');const n=b.closest('tr').children[1].textContent;b.click();return n});await sleep(900);
 console.log('   imsg:',await p.textContent('#imsg'));as(/Hid/.test(await p.textContent('#imsg')),'hid '+tgt);
 await sleep(600);const usage=await p.textContent('#iusage');console.log('   usage:',usage.replace(/\s+/g,' ').slice(0,400));as(/Jordan M\./.test(usage),'usage table lists Jordan');
 await p.click('#iweakgo');await sleep(900);const weak=await p.textContent('#iweak');console.log('   weak spots:',weak.replace(/\s+/g,' ').slice(0,300));as(/Students who missed it/.test(weak)&&/On a Checkoff/.test(weak),'v37: Class weak spots table shows');
 await p.selectOption('#iuse','*');await sleep(800);
 await p.evaluate(()=>document.getElementById('lbinst').scrollIntoView());await p.screenshot({path:OUT+'/s_inst.png',fullPage:false});
 await p.evaluate(()=>{const d=document.querySelector('#board>div');d.scrollTop=d.scrollHeight});await sleep(200);await p.screenshot({path:OUT+'/s_inst2.png'});
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>{const d=document.querySelector('#board>div');d.scrollTop=0});await p.click('[data-lbt="3"]');await sleep(300);await p.screenshot({path:OUT+'/s_phone.png'});await p.evaluate(()=>{const d=document.querySelector('#board>div');d.scrollTop=d.scrollHeight});await sleep(200);await p.screenshot({path:OUT+'/s_phone2.png'});await p.setViewportSize({width:1366,height:860});
 // reset needs two taps
 await p.click('#ireset');await sleep(100);as(/Tap again/.test(await p.textContent('#ireset')),'reset asks for a second tap');await p.click('#ireset');await sleep(900);console.log('   reset msg:',await p.textContent('#imsg'));
 as(sheets.Runs.d.slice(1).filter(r=>r[1]==='BENCH-01').length===0&&sheets.Archive.getLastRow()>1,'section reset moved runs to Archive');
 // phone
 const ph=await ctxB.newPage();await ph.setViewportSize({width:390,height:844});
 console.log('errors',errs);
 // offline copy
 const p2=await b.newPage({viewport:{width:1366,height:860}});const e2=[];p2.on('pageerror',e=>e2.push(e.message));await p2.route(/fonts/,r=>r.abort());await p2.addInitScript(()=>{localStorage.setItem('evb_welcome','1');localStorage.setItem('evb_progress',JSON.stringify({lv:{1:{s:3},2:{s:3},3:{s:3}}}))});
 await p2.goto('http://127.0.0.1:'+PORT+'/offline/');await sleep(600);as(!(await p2.isVisible('#joindlg')),'offline: no join prompt');if(await p2.isVisible('#levels'))await p2.click('#lvx');
 await p2.evaluate(()=>{document.getElementById('lvb').click()});await sleep(200);await p2.click('#lvgrid [data-lv="3"]');await sleep(200);await p2.evaluate(()=>{__T.act('power');__T.finish()});await sleep(300);
 const l2=await p2.textContent('#lbline');as(/live only when you open the game from your class link/.test(l2),'offline debrief note: '+l2.replace(/\s+/g,' ').slice(0,160));
 await p2.click('#lbb');await sleep(300);as(/offline here/.test(await p2.textContent('#lbmsg')),'offline board message');await p2.screenshot({path:OUT+'/s_offline.png'});
 console.log('offline errors',e2);
 console.log('   fetch traffic: '+posts+' POSTs, '+gets+' redirected GETs, '+pre+' preflights; calls: '+[...new Set(calls)].join(','));
 as(pre===0,'no CORS preflight (plain-text POST)');as(posts>0&&posts===gets,'every POST followed its redirect');
 as(JSON.parse(GAS.ctx.doPost({postData:{contents:'{"fn":"setup","args":[]}'}}).getContent()).error==='Unknown call.','doPost refuses calls not on its list');
 as(JSON.parse(GAS.ctx.doPost({postData:{contents:'not json'}}).getContent()).error,'doPost answers bad JSON with an error, not a crash');
 console.log('   doGet:',GAS.ctx.doGet().getContent());
 await b.close();srv.close();
 fs.writeFileSync(OUT+'/state.json',JSON.stringify({runs:sheets.Runs.d,arch:sheets.Archive.d.length,log:sheets.Log.d.length}));
})();
