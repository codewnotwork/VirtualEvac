// Plays the X-Ray intro with real taps: the first visit into Level 1, Skip into the welcome window, a replay from the Levels screen, and a job left waiting behind it.
//   node tests/intro-test.js [size ...]      sizes like 390x663; a few phones and a computer by default. Needs Playwright.
// The leaderboard address is blanked and every web request is blocked, so nothing is sent.
const {chromium}=require(process.env.PW||'playwright'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const SIZES=process.argv.slice(2);if(!SIZES.length)SIZES.push('375x553','360x732','667x331','640x300','1440x860');
(async()=>{const b=await chromium.launch();
await Promise.all(SIZES.map(async z=>{const[W,H]=z.split('x').map(Number),phone=Math.min(W,H)<600,as=(c,m)=>{console.log(z,c?'ok  ':'FAIL',m);if(!c)process.exitCode=1};
 const c=await b.newContext({viewport:{width:W,height:H},hasTouch:phone,isMobile:phone});let net=0;await c.route(/^https?:/,r=>{if(!/fonts\.g/.test(r.request().url()))net++;r.abort()});
 await c.route(/js\/leaderboard\.js$/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(ROOT+'/js/leaderboard.js','utf8').replace(/const LB_URL='[^']*';/,"const LB_URL='';")}));
 const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));const tap=s=>phone?p.tap(s):p.click(s),on=()=>p.isVisible('#ride'),H1=()=>p.textContent('#rh'),url='file://'+ROOT+'/index.html',wait=ms=>p.waitForTimeout(ms);
 const fits=()=>p.evaluate(()=>[...document.querySelectorAll('#ride button,#rh,#rp')].filter(e=>e.getClientRects().length).every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1}));
 // first visit
 await p.goto(url);await wait(300);as(await on()&&!await p.isVisible('#welcome'),'first visit opens on the intro');
 const T=[],bad=[];for(let i=1;i<=7;i++){await tap('#rnext');T.push(await H1());await wait(i===5?2500:500);if(!await fits())bad.push(i);if(i===3){await tap('#rback');as(await H1()===T[1],'Back');await tap('#rnext')}}
 for(const k of['wet','leak','dry']){await tap(`#rctl [data-k=${k}]`);await wait(500);as(await p.getAttribute(`#rctl [data-k=${k}]`,'aria-pressed')==='true','hold: '+k);if(!await fits())bad.push(k)}
 as(new Set(T).size===7,'seven stops');as(!bad.length,'words and buttons all on screen'+(bad.length?', except '+bad:''));
 await tap('#rnext');as(await p.isVisible('#rend')&&await p.textContent('#rdone')==='Start Level 1','end screen offers Level 1');
 await tap('#rdone');await wait(300);as(!await on()&&!await p.isVisible('#welcome')&&await p.evaluate(()=>G.jt==='tour'),'Level 1 starts');
 // a job behind the intro waits
 await p.evaluate(()=>{$('jt').value='full';$('sa').value='below';$('md').value='practice';newJob();G.tagRead=true;G.started=true;G.paused=false;lvOpen()});await tap('#lvintro');await wait(200);
 const t0=await p.evaluate(()=>G.t);await wait(1200);as(await on()&&await p.evaluate(()=>G.t)===t0,'the job behind it waits');as(await p.textContent('#rskip')==='Close','replay from Levels');
 await tap('#rnext');await tap('#rskip');as(await p.textContent('#rdone')==='Back to the game','its last button goes back');await tap('#rdone');await wait(700);as(!await on()&&await p.isVisible('#levels')&&await p.evaluate(()=>G.t)>t0,'back on Levels, job running again');
 // second visit
 await p.reload();await wait(300);as(!await on()&&await p.isVisible('#levels'),'second visit opens on Levels');
 // a first visit that skips
 await p.evaluate(()=>localStorage.clear());await p.reload();await wait(300);await tap('#rskip');await wait(100);as(!await on()&&await p.isVisible('#welcome'),'Skip leaves the welcome window');
 await p.reload();await wait(300);as(!await on()&&await p.isVisible('#welcome'),'and it does not open by itself again');
 as(!errs.length&&!net,'no errors, no requests '+errs.join('; '));await c.close()}));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
