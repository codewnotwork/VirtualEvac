// v50: saved progress. Runs Code.gs against the fake Sheet and the real game in a browser, never the live LB_URL.
// node tests/progress-test.js [game folder] ; SHOTS=<dir> also saves screenshots. OLD=<path to an older Code.gs> checks the game against it.
const {chromium}=require(process.env.PW||'playwright');const fs=require('fs'),path=require('path'),http=require('http');
const ROOT=path.resolve(process.argv[2]||__dirname+'/..'),CODE=ROOT+'/apps-script/Code.gs';
const as=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fresh=f=>{const g=require('./gas.js')(f||CODE),l=console.log;console.log=()=>{};g.call('setup',[]);console.log=l;g.props.INSTRUCTOR_CODE='lab123';g.call('adminAddClass',['lab123','BENCH-01']);return g};
const lv=(...s)=>({lv:Object.fromEntries(s.map((x,i)=>[i+1,{s:x,t:900-i,r:10,n:12}]))});
const join=(g,n,o={},c='BENCH-01')=>g.call('joinClass',[n,c,Object.assign({save:1,dev:'d'+Math.random()},o)]);
const save=(g,j,p,pb={})=>g.call('saveProgress',[{id:j.id,key:j.key,p,pb,ver:'v16.50',dev:'d1'}]);

function script(){
 const cut=s=>s.slice(s.indexOf('function pgObj'),s.indexOf('/* END PROGRESS MERGE */')),B=cut(fs.readFileSync(ROOT+'/js/progress.js','utf8'));
 as(B.length>1000&&B===cut(fs.readFileSync(CODE,'utf8')),'the merge is the same in the game and the script');
 const M=new Function(B+';return pgMerge')(),J=JSON.stringify;
 // random saves: order never matters for levels, nothing is ever lost, and merging twice changes nothing
 let bad=0;const R=n=>Math.floor(Math.random()*n),rnd=()=>{const l={};for(let i=1;i<=11;i++)if(R(2))l[i]={s:R(4),t:R(3000),r:R(13),n:12};return{p:{at:R(1e9),lv:l,gm:R(2)?{jb:1}:{},seen:{dry:R(99)},reads:{t:{flat:{r:1,n:R(9)}},cur:R(4),best:R(9)},day:{last:`2026-1-${1+R(28)}`,streak:R(9)},miss:[R(9)]},pb:{a:1+R(200)}}};
 for(let k=0;k<20000;k++){const a=rnd(),b=rnd(),m=M(a,b),n=M(b,a);if(J(m.p.lv)!==J(n.p.lv)||J(M(m,a).p.lv)!==J(m.p.lv)||J(M(m,m))!==J(M(m,null)))bad++;
  for(let i=1;i<=11;i++){const x=a.p.lv[i],y=b.p.lv[i],z=m.p.lv[i];if((x||y)&&z.s!==Math.max(x?x.s:0,y?y.s:0))bad++;if(x&&y&&z.r/z.n<Math.max(x.r/x.n,y.r/y.n)-1e-9)bad++}if(m.pb.a!==Math.min(a.pb.a,b.pb.a))bad++}
 as(!bad,'20,000 random merges: no stars, times or scores lost'+(bad?' ('+bad+' bad)':''));
 as(J(M(null,{p:lv(3)}).p.lv)===J(lv(3).lv)&&J(M({p:{lv:'x',reads:5,day:7},pb:[]},'junk').p.lv)==='{}','junk or missing saves are harmless');
 as(M({p:JSON.parse('{"__proto__":{"x":1},"lv":{"1":{"s":999999}}}')},null).p.lv[1].s===3,'silly numbers are clamped');
 const g=fresh();let a=join(g,'Turbo Ted');
 as(a.ok&&a.key&&!a.taken,'new name: joined with a key and no question');
 as(!('key' in g.call('joinClass',['Someone','BENCH-01']))&&g.sheets.Progress.getLastRow()===2,'an older game joining gets no row');
 as(join(g,'X',{},'NOPE').ok===false,'wrong class code refused');
 as(save(g,a,lv(3,2,1),{x:80}).ok,'save works');
 const row=g.sheets.Progress.d[1];as(row[4]==='1, 2, 3'&&row[5]===6,'Progress tab row: '+J(row.slice(0,6)));
 let b=join(g,'  tuRBo   ted ');as(b.taken&&!b.ok&&!b.key&&!b.p&&/taken/.test(b.msg),'same name in other capitals and spacing: refused, nothing given: '+b.msg);
 const letIn=n=>{g.sheets.Progress.d.find(r=>r[2]===n&&r[1]==='BENCH-01')[3]='Yes'};letIn('Turbo Ted');save(g,a,lv(3,2,2));as(g.sheets.Progress.d[1][3]==='Yes','a save in between keeps the instructor\'s yes');
 b=join(g,'turbo ted');as(b.key===a.key&&b.p.lv[3].s===2&&b.pb.x===80,'"yes" under Let back in: the levels come back');as(g.sheets.Progress.d[1][3]===''&&join(g,'Turbo Ted').taken,'the yes works once');
 const back=n=>{letIn(n);return join(g,n)};
 as(join(g,'Turbo Ted',{own:a.key}).key===a.key,'a device that is already this student gets in');
 save(g,b,{lv:{}});as(back('Turbo Ted').p.lv[3].s===2,'an empty save wipes nothing');
 save(g,b,lv(1,3,0,2));as(J(Object.values(back('Turbo Ted').p.lv).map(x=>x.s))==='[3,3,2,2]','two devices: best of both');
 as(save(g,{id:a.id,key:'guess'},lv(3)).gone&&save(g,{id:'BENCH-01|nobody',key:''},lv(3)).gone,'no key, no save');
 as(save(g,a,{lv:{},junk:'x'.repeat(30000)}).ok===false,'oversized save refused');
 a=join(g,'Lost',{dev:'q'});as(join(g,'Lost',{dev:'q'}).key===a.key,'joining again after a lost reply gets in');
 for(const n of['0111','9-1','=SUM(1)','May 5'])as(join(g,n).key&&join(g,n).taken&&g.sheets.Progress.d.at(-1)[2]===n.replace(/^=/,''),'odd name kept as text: '+n);
 g.call('adminAddClass',['lab123','0111']);as(join(g,'Zed',{},'0111').key&&join(g,'Zed',{},'0111').taken,'number-like class code works');
 as(join(g,'Turbo Ted',{},'0111').key,'same name in another class is a different student');
 for(let i=0;i<1200;i++)join(g,'S'+i);as(g.sheets.Progress.getLastRow()>1200&&join(g,'S1199').taken,'more than 1,000 rows');
 for(let i=0;i<13;i++)g.call('logEvents',[Array(100).fill({t:Date.now(),ev:'step'})]);as(g.sheets.Log.getLastRow()===1301,'the Log tab grows past 1,000 rows');
 const k0=back('Turbo Ted');g.call('adminReset',['lab123','BENCH-01']);
 as(!g.sheets.Progress.d.some(r=>r[1]==='BENCH-01')&&g.sheets['Progress archive'].getLastRow()>1200&&g.sheets.Progress.d.some(r=>r[1]==='0111'),'section reset archives that class only');
 as(save(g,k0,lv(3)).gone,'an old key can\'t save after a reset');const nw=join(g,'Turbo Ted');as(nw.key&&nw.key!==k0.key&&!nw.p.lv[1]&&save(g,k0,lv(3)).gone,'the name is free again, and the old phone can\'t add to the new student');
}

(async()=>{script();
 let G=fresh(),mode='ok',delay=0,calls=[];const srv=http.createServer((q,s)=>{const u=new URL(q.url,'http://x');
  if(u.pathname==='/exec'){let b='';q.on('data',d=>b+=d).on('end',()=>setTimeout(()=>{const r=JSON.parse(b);calls.push(r.fn);if(mode==='down'){s.writeHead(500);return s.end('<html>Service unavailable')}const o=G.ctx.doPost({postData:{contents:b}}).getContent();
   if(mode==='lost'&&r.fn==='joinClass'){mode='ok';s.writeHead(500);return s.end('oops')}s.writeHead(200,{'content-type':'application/json'});s.end(o)},delay));return}
  const f=path.join(ROOT,u.pathname==='/'?'index.html':u.pathname);if(!f.startsWith(ROOT)||!fs.existsSync(f)){s.writeHead(404);return s.end()}
  let d=fs.readFileSync(f);if(f.endsWith('leaderboard.js')){d=String(d).replace(/const LB_URL='[^']*';/,"const LB_URL='/exec';");if(/script\.google\.com/.test(d))throw new Error('live LB_URL')}
  s.writeHead(200,{'content-type':{'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml'}[path.extname(f)]||'application/octet-stream'});s.end(d)});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const br=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{}),errs=[];
 const dev=async(vp={width:390,height:664})=>{const c=await br.newContext({viewport:vp,hasTouch:vp.width<900,isMobile:vp.width<900,deviceScaleFactor:2});await c.route(/^https:/,r=>r.abort());return c};
 const open=async c=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(URL0);await sleep(700);if(await p.isVisible('#ride'))await p.click('#rskip');return p};
 const shot=async(p,n)=>{if(process.env.SHOTS){fs.mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
 const vis=(p,s)=>p.isVisible(s),txt=async(p,s)=>(await p.textContent(s)).replace(/\s+/g,' ').trim();
 const type=async(p,n,c='bench-01')=>{await sleep(100);/* the window moves the focus as it opens */await p.fill('#jnm',n);await p.fill('#jcl',c);await p.click('#jgo');await sleep(400+delay)};
 const stars=p=>p.evaluate(()=>Object.values(prog().lv||{}).map(x=>x.s).join(''));
 const win=(p,n,s=3)=>p.evaluate(([n,s])=>{const q=prog();q.lv=q.lv||{};q.lv[n]={s,t:800,r:12,n:12};saveProg(q)},[n,s]);
 const levels=async p=>{await p.evaluate(()=>{wdone();lvOpen()});await sleep(150)};
 const sheet=n=>{const r=G.sheets.Progress.d.find(r=>r[2].toLowerCase()===n);return r&&r[4]};

 // 1. a new student: nothing extra to do
 let c1=await dev(),p=await open(c1);as(await vis(p,'#jnm'),'join window on first open');await shot(p,'join');await type(p,'Turbo Ted');
 as(!(await vis(p,'#joindlg'))&&await vis(p,'#welcome'),'new name: one step, then the normal welcome');
 await win(p,1);await win(p,2,2);await sleep(5200);as(sheet('turbo ted')==='1, 2','levels reach the Sheet by themselves: '+sheet('turbo ted'));
 await levels(p);as(/Saved to your class as Turbo Ted\./.test(await txt(p,'#lvsave')),'Levels says: '+await txt(p,'#lvsave'));await shot(p,'levels');
 // 2. leaving right after a level still saves
 await win(p,3,1);await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await sleep(400);as(sheet('turbo ted')==='1, 2, 3','leaving the page right after a level saves at once');
 await p.close();
 // 3. the phone wipes the data
 await c1.close();c1=await dev();p=await open(c1);await type(p,'turbo ted');as(await vis(p,'#jnm')&&/taken in BENCH-01\. Pick a different name/.test(await txt(p,'#jerr')),'wiped phone (or someone else): '+await txt(p,'#jerr'));await shot(p,'taken');
 G.sheets.Progress.d.find(r=>r[2]==='Turbo Ted')[3]='yes';await p.click('#jgo');await sleep(700);as(await stars(p)==='321'&&await vis(p,'#levels')&&!(await vis(p,'#welcome')),'instructor typed yes: same name gets in, levels are back, Levels opens');as(/Welcome back: 3 levels/.test(await txt(p,'#lvsave')),await txt(p,'#lvsave'));
 as(await p.evaluate(()=>!!document.querySelector('#lvgrid [data-lv="4"]')),'Level 4 is open again');await shot(p,'restored');
 // 4. someone else with the same name
 const c2=await dev(),q=await open(c2);await type(q,'TURBO TED');as(await vis(q,'#jnm')&&await stars(q)==='','someone else with the name: refused');
 await type(q,'Turbo Tina');as(!(await vis(q,'#joindlg'))&&await stars(q)==='','a different name gets in, with no one else\'s levels');
 // 5. two devices at once, and an older device
 const c3=await dev({width:1366,height:768}),w=await open(c3);await levels(p);const code=await p.evaluate(()=>{$('pcget').click();return $('pctxt').value});await w.click('#jx');await levels(w);await w.evaluate(c=>{$('pctxt').closest('details').open=true;$('pctxt').value=c},code);await w.click('#pcload');await w.click('#pcload');await sleep(700);
 as(await stars(w)==='321'&&/Saved to your class as turbo ted/i.test(await txt(w,'#lvsave'))&&await w.evaluate(()=>lbJoined()&&lbCls())==='BENCH-01','progress code on a second device: same student, class and levels');await win(w,4);await win(p,1,1);await win(p,5,2);await sleep(5200);
 as(sheet('turbo ted')==='1, 2, 3, 4, 5','phone and computer both count: '+sheet('turbo ted'));await p.reload();await sleep(3200);as(await stars(p)==='32132','the phone catches up on its next visit: '+await stars(p));
 // 6. no connection, then back
 mode='down';await win(w,6);await sleep(5000);await levels(w);as(/Not saved to your class yet/.test(await txt(w,'#lvsave')),'offline: '+await txt(w,'#lvsave'));await shot(w,'offline');mode='ok';await w.evaluate(()=>dispatchEvent(new Event('online')));await sleep(800);as(sheet('turbo ted')==='1, 2, 3, 4, 5, 6'&&/Saved to your class/.test(await txt(w,'#lvsave')),'it catches up when the connection is back');
 // 7. a level finished while a save is on its way
 delay=1500;await win(w,7);await w.evaluate(()=>pgSync());await sleep(300);await win(w,8);await sleep(8500);delay=0;as(/7, 8$/.test(sheet('turbo ted'))&&(await stars(w)).length===8,'a level finished during a save isn\'t lost');
 // 8. shared lab computer
 await w.evaluate(()=>{$('levels').hidden=true;lbOpen();lbJoin()});await type(w,'Newt');await sleep(500);as(!(await vis(w,'#joindlg')),'different name on a device with levels: no question');
 as(await stars(w)===''&&sheet('newt')==='','different student starts clean');await win(w,1);await sleep(4800);as(sheet('newt')==='1'&&/7, 8$/.test(sheet('turbo ted')),'each student\'s saves stay apart');
 await w.evaluate(()=>lbJoin());await type(w,'Turbo Ted');await sleep(700);as(!(await vis(w,'#joindlg'))&&(await stars(w)).length===8,'first student comes back to their own levels, not "taken"');
 await w.evaluate(()=>lbJoin());await type(w,'newt');await sleep(700);as(await stars(w)==='3'&&sheet('newt')==='1','and the second one to theirs');
 G.call('adminAddClass',['lab123','BENCH-02']);await w.evaluate(()=>lbJoin());await type(w,'Newt','bench-02');await sleep(900);as(await stars(w)==='3'&&G.sheets.Progress.d.some(r=>r[0]==='BENCH-02|newt'&&r[4]==='1'),'same name, new class: the levels come along');
 // 9. the board name is the joined name, whatever is typed for a score report
 as(await w.evaluate(()=>{setName('Turbo Tina');const n=lbName();setName('Newt');return n})==='Newt','typing a taken name on a score report doesn\'t post under it');
 // 10. lost reply while joining
 const c4=await dev(),z=await open(c4);mode='lost';await type(z,'Lucky');as(/No connection/.test(await txt(z,'#jerr')),'reply lost while joining: '+await txt(z,'#jerr'));await z.click('#jgo');await sleep(500);as(!(await vis(z,'#joindlg')),'trying again gets in');
 // 11. joined before progress saving existed
 const c5=await dev();await c5.addInitScript(()=>{if(!localStorage.evb_name){localStorage.evb_name='Early Bird';localStorage.evb_class='BENCH-01';localStorage.evb_welcome='1';localStorage.evb_progress=JSON.stringify({lv:{1:{s:3,t:1,r:5,n:5}}})}});const e=await open(c5);await sleep(3000);as(sheet('early bird')==='1'&&!(await vis(e,'#joindlg')),'already joined: saving starts by itself');
 // 12. Checkoff: passed = no critical error and the right final call
 const co=(miss,f={},extra=[])=>e.evaluate(([miss,f,extra])=>{const G0=G;const g=G.res,m=G.mode,F=Object.assign({},G.f),L=G.level;G.mode='checkoff';G.level=11;Object.assign(G.f,{airSys:0,vented:false,msg:{}},f);const its=['Called the leak','Read the decay test right'].slice(miss==='leak'||extra.includes('leak')?0:1,miss==='leak'||extra.includes('leak')?1:2).map(h=>I(h,miss!=='call'&&miss!=='leak','',[])).concat([I('Both sides evacuated',miss!=='outcome','',[]),I('Gas ballast',miss!=='best','',[],'Best practice')]);const r=coPass(its);G.res=g;G.mode=m;G.level=L;Object.assign(G.f,F);return r},[miss,f,extra]);
 as(await co('')===true&&await co('best')===true&&await co('outcome')===true&&await co('',{},['leak'])===true,'Checkoff passes with the right call, misses or not');
 as(await co('call')===false&&await co('leak')===false&&await co('',{vented:true})===false&&await co('',{airSys:1e9})===false&&await co('',{msg:{sysIn:1}})===false,'Checkoff fails on a wrong call or any critical error');
 as(await e.evaluate(()=>{wdone();$('levels').hidden=true;startLevel(11);G.started=true;G.f.calls.push({k:'wet',t:1,hold:{samples:[],start:400,max:500,dur:60}});finish();return G.lres.pass===false&&/no critical error and the right final call/.test($('res').textContent)}),'a Checkoff with the wrong call is not passed, and says what passing takes');await sleep(700);
 {const r=G.sheets.Checkoffs.d.at(-1);as(r[8]==='No'&&r[10].length>10,'Checkoffs tab: '+r[8]+', missed: '+r[10].slice(0,80))}
 // 13. an older script in the Sheet
 if(process.env.OLD){G=fresh(process.env.OLD);const c6=await dev(),o=await open(c6);await type(o,'Old Script');as(!(await vis(o,'#joindlg')),'older Code.gs: joining works as before');await win(o,1);await sleep(4800);await levels(o);as(await txt(o,'#lvsave')==='Your progress is saved in this browser.'&&!G.sheets.Progress,'older Code.gs: '+await txt(o,'#lvsave'));calls=[];await sleep(5000);as(!calls.includes('saveProgress'),'older Code.gs: no pointless save calls');
  const c7=await dev(),r=await open(c7);await r.click('#jx');await levels(r);as(await txt(r,'#lvsave')==='Your progress is saved in this browser.','older Code.gs, not joined: no promise of class saving')}
 as(!errs.length,'no script errors '+errs.join('; '));await br.close();srv.close()})().catch(e=>{console.log('FAIL crash',e.stack);process.exit(1)});
