#!/usr/bin/env node
/* Build js/intro-data.js, the X-Ray intro's bench picture and readings, from the game itself.

     node tools/make_intro_data.js            writes js/intro-data.js
     node tools/make_intro_data.js --check    changes nothing, and fails if js/intro-data.js is out of date

   Rerun it when the setup A trainer, the VP87, the core tools or the vacuum model change, so the intro still matches the game.
   The picture is setup A with the VP87 hooked up, light colors. The readings are the game's model at 70°F with 3/8" hoses:
   one 7-minute pull on a wet system, which levels off, and three 10-minute holds. The dry hold is that same system. The wet one still holds
   enough water to level off above 1,000 microns (HWET), where the published guides put moisture. The leak is a third system. Needs Playwright. The leaderboard address is blanked, so nothing is sent. */
const{chromium}=require('playwright'),fs=require('fs'),path=require('path'),{offline}=require('../tests/safe.js');const ROOT=path.resolve(__dirname,'..'),OUT=ROOT+'/js/intro-data.js',WATER=.6,PULL=420,HWET=.23;
(async()=>{const b=await chromium.launch(),errs=[];
const page=async()=>{const c=await b.newContext({viewport:{width:1400,height:950},colorScheme:'light'});await offline(c);
 await c.addInitScript(()=>{try{localStorage.setItem('evb_welcome','1')}catch(e){}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+ROOT+'/index.html');return p};
/* ---------- the picture ---------- */
const art=async()=>{const p=await page();return p.evaluate(()=>{document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);newJob({id:1,ps:'A',pump:'vp',jt:'tour',md:'guided'});G.started=true;G.paused=true;G.mode='checkoff';G.names=false;G.pm.on=false;G.guided=false;draw();
 /* parts the intro draws itself, because they move */
 const sc=$('scene');sc.querySelectorAll('[data-a=tv] g,[data-a=power],[data-a=ballast],[data-a=reg],[data-a=tag]').forEach(e=>e.remove());sc.querySelectorAll('[fill=transparent]').forEach(e=>e.remove());
 return{scene:sc.innerHTML,sh:$('sh').innerHTML,defs:document.querySelector('#bench defs').innerHTML}})};
/* ---------- the readings: m = water in the system, lk = leak, holdM = water put back when the hold starts, maxS = seconds of pulling ---------- */
const job=async(m,lk,holdM,maxS)=>{const p=await page();return p.evaluate(([m,lk,holdM,maxS])=>{newJob({id:null,ps:'A',pump:'vp',jt:'tour',md:'guided'});G.jt='full';G.tour=null;setVh('38');Object.assign(G,{m:m*1e6,lk,peq2:200,wv:0,p0:0,cond:'dry'});G.pm.oil=0;auto=false;speed=1;G.paused=false;G.started=true;dirty();
 act('power');for(let i=0;i<5;i++)tick(.2);G.port.H.tv=G.port.L.tv=true;dirty();
 const pull=[],hold=[];let t=0;const rec=a=>a.push([+t.toFixed(1),Math.round(P('SL')),Math.round(P('SH')),+(G.m/1e6).toFixed(4),+(G.wv/G.N.SL.n).toFixed(3),Math.round(G.gDisp),+G.pm.ballast]);rec(pull);
 while(t<maxS){const dt=t<60?.5:2;tick(dt,true);t+=dt;if(G.pm.ballast&&G.gDisp<3000)G.pm.ballast=false,dirty();if(t<60||t%10===0)rec(pull)}
 if(holdM!=null)G.m=holdM*1e6;G.port.H.tv=G.port.L.tv=false;dirty();t=0;rec(hold);while(t<600){tick(2,true);t+=2;if(t%20===0)rec(hold)}
 return{pull,hold,psat:Math.round(psatW(70))}},[m,lk,holdM,maxS])};
const[A,wetPull,wet,leak]=await Promise.all([art(),job(WATER,0,null,PULL),job(0,0,HWET,PULL),job(0,300,null,PULL)]);await b.close();
if(errs.length)throw new Error(errs.join('; '));
/* ---------- plain hex colors, because the X-Ray version is made by recoloring them, and no classes or labels ---------- */
let s=A.scene+A.sh;const defs=A.defs+[...s.matchAll(/<defs>(.*?)<\/defs>/gs)].map(m=>m[1]).join('');const V={bench:'#f6f4ef',card:'#ffffff',ink:'#1c2023',mute:'#59616a',blue:'#0076b6',blue2:'#005a8c',bad:'#b3261e',ok:'#1f7a3d',panel:'#eceeef'};
s=s.replace(/<defs>.*?<\/defs>/gs,'').replace(/var\(--(\w+)\)/g,(_,k)=>{if(!V[k])throw new Error('no plain color for --'+k);return V[k]})
 .replace(/rgb\((\d+), ?(\d+), ?(\d+)\)/g,(_,...c)=>'#'+c.slice(0,3).map(v=>(+v).toString(16).padStart(2,'0')).join('')).replace(/ (?:class|role|tabindex|aria-label|data-\w+)="[^"]*"/g,'');
const H=r=>r.hold.map(a=>a.slice(0,6)),out={defs,art:s,psat:wetPull.psat,m0:WATER,pull:wetPull.pull.filter((_,i)=>i>=121||i%2===0),hold:{dry:H(wetPull),wet:H(wet),leak:H(leak)}};
const js=`/* Made by tools/make_intro_data.js. Don't edit it by hand. The bench is the game's own drawing: port setup A, VP87, hooked up.
   Readings are the game's own model at 70°F. Each row: [seconds, low side microns, high side microns, water left, water vapor share, micron gauge, gas ballast open]. */
const EVD=${JSON.stringify(out)};\n`;
const was=fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8'):'';if(process.argv.includes('--check')){if(was!==js)throw new Error('FAIL js/intro-data.js no longer matches the game. Run node tools/make_intro_data.js');return console.log('ok   js/intro-data.js matches the game')}fs.writeFileSync(OUT,js);console.log(was===js?'js/intro-data.js: no change':'js/intro-data.js written, '+Math.round(js.length/1024)+' KB')})().catch(e=>{console.error(e);process.exit(1)});
