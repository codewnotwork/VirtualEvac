// Plays Level 1 from a fresh start with real clicks or taps, on a computer and on a phone held both ways, until Level 2 opens.
// A part counts as tappable only if it is on the screen with nothing over it.   node tests/level1-test.js
const{chromium}=require('playwright'),path=require('path'),{offline}=require('./safe.js');const ROOT=path.resolve(__dirname,'..');
(async()=>{const b=await chromium.launch();
await Promise.all([['computer',1280,800,false],['phone upright',390,844,true],['phone sideways',844,390,true]].map(async([nm,width,height,touch])=>{
 const as=(c,m)=>{console.log(c?'ok  ':'FAIL',nm+': '+m);if(!c)process.exitCode=1;return c};
 const c=await b.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await offline(c);
 await p.goto('file://'+ROOT+'/index.html');await p.waitForTimeout(700);
 const spot=sel=>p.evaluate(sel=>{for(const e of sel?document.querySelectorAll(sel):tourEls()){const r=e.getBoundingClientRect();if(!r.width)continue;for(const[fx,fy]of[[.5,.5],[.3,.5],[.7,.5],[.5,.25],[.5,.75]]){const x=r.left+r.width*fx,y=r.top+r.height*fy;if(x<0||y<0||x>=innerWidth||y>=innerHeight)continue;const t=document.elementFromPoint(x,y);if(t&&(sel?t.closest(sel):e.contains(t)))return{x,y}}}return null},sel);
 // the page scrolls smoothly when a level starts, so wait until the part stays put before tapping it
 const hit=async sel=>{let q=await spot(sel);for(let i=0;q&&i<40;i++){await p.waitForTimeout(80);const n=await spot(sel),still=n&&n.x===q.x&&n.y===q.y;q=n;if(still)break}
  if(!q)return false;await(touch?p.touchscreen.tap(q.x,q.y):p.mouse.click(q.x,q.y));await p.waitForTimeout(350);return true};
 for(const s of['#rskip','#wgo','#help button','#levels [data-lv="1"]'])if(await p.evaluate(s=>[...document.querySelectorAll(s)].some(e=>e.getClientRects().length),s))await hit(s);
 if(as(await p.evaluate(()=>G.jt==='tour'),'Level 1 starts')){
  // hit() with no selector taps the part this step asks for (tourEls: a valve that is already open doesn't count).
  // some parts are behind the Graph or Time button on a phone, which is how a student reaches them too
  for(let k=0;k<30;k++){if(await p.evaluate(()=>!G.tour)){as(false,`left Level 1 after step ${k}: `+await p.evaluate(()=>`now in level ${G.level} (${G.jt}), open windows: ${[...document.querySelectorAll('.dlg')].filter(e=>!e.hidden).map(e=>e.id)}, last tap at ${Math.round(TP.x)},${Math.round(TP.y)}`));break}
   const s=await p.evaluate(()=>({i:G.tour.i,done:G.done,t:(TOUR[G.tour.i]||[])[0]}));if(s.done)break;
   for(let w=0;w<120&&!await p.evaluate(()=>tourReady());w++)await p.waitForTimeout(250);
   let ok=await hit();for(const via of['#phgraph','#timeb','#phx'])if(!ok&&await hit(via)){await p.waitForTimeout(400);ok=await hit()}
   if(await p.evaluate(i=>!G.done&&!!G.tour&&G.tour.i===i,s.i)){as(false,`stuck at step ${s.i+1}, "${s.t}"${ok?'':' (nothing to tap)'}`);break}}
  as(await p.evaluate(()=>G.done),'finished');await p.evaluate(()=>$('lvb').click());as(await p.evaluate(()=>{const e=document.querySelector('#levels [data-lv="2"]');return!!e&&!e.disabled}),'Level 2 is open')}
 as(!errs.length,'no script errors '+errs.join('; '));await c.close()}));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
