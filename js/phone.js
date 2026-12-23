/* ================= phone layout (v38) =================
   On a phone the page never scrolls. The bench fills the screen and the controls sit beside it (landscape) or above and
   below it (portrait). The menu bar, the graph and job panel and the debrief open over the bench and close again.
   Phone landscape: shorter than 561 px, or a folding phone opened flat (up to 680 px tall and 1000 px wide, touch only).
   Phone portrait: narrower than 761 px. Tablets and computers keep the normal page. */
const PH={mode:null,home:new Map()};
function phoneMode(){const w=innerWidth,h=innerHeight;return w>h?(h<=560||(h<=680&&w<=1000&&matchMedia('(pointer:coarse)').matches)?'land':''):(w<=760?'port':'')}
// put a node into the side column, leaving a marker so it can go back where it came from
function phTake(id,into){const n=$(id);if(!n||n.parentNode===into)return;if(!PH.home.has(id)){const m=document.createComment('ph:'+id);n.parentNode.insertBefore(m,n);PH.home.set(id,m)}into.appendChild(n)}
function phGive(id){const n=$(id),m=PH.home.get(id);if(n&&m&&m.parentNode)m.parentNode.insertBefore(n,m)}
function phoneApply(){const m=phoneMode();if(m===PH.mode)return;PH.mode=m;const B=document.body;
 B.classList.toggle('phone',!!m);B.classList.toggle('phl',m==='land');B.classList.toggle('php',m==='port');
 B.classList.remove('menuopen','sheet','timeopen');
 const side=$('side');side.hidden=!m;
 if(m){['dock','coach','strip','tray'].forEach(id=>phTake(id,$('sdmid')));phTake('stage',document.querySelector('.panel'))}
 else{['dock','coach','strip','tray','stage'].forEach(phGive);phActsBack()}
 TALL=m==='port';if(typeof G!=='undefined'&&G){render();dock()}phSize()}
// Time, Undo and Pause: in the tray on a computer, in their own slot on a phone. Called right after the tray is drawn.
function phoneTray(){const s=$('phacts');if(!s)return;s.innerHTML='';if(!PH.mode)return;const g=$('tray').querySelector('.tg-acts');if(g)[...g.children].forEach(c=>s.appendChild(c));
 // portrait: Time sits with the tools at the bottom; Undo and Pause go in the top bar
 const tb=$('timeb'),ti=$('tray').querySelector('.tiles');if(PH.mode==='port'&&tb&&ti)ti.appendChild(tb)}
// v38.1: when Auto speed holds at real time for a decision point, the Time button turns into Keep going (on a computer that
// button sits in the tray; on a phone it was hidden inside the Time pop-up, so the job just crawled at 1x with no cue)
function phKeep(on){const b=$('timeb');if(!b)return;on=!!(on&&PH.mode);if(b._k===on)return;b._k=on;b.classList.toggle('g',!on);b.classList.toggle('keep',on);
 b.textContent=on?'▶▶ Keep going':'⏱ Time';b.setAttribute('aria-label',on?'Keep going: run fast again':'Time: skip ahead, speed')}
function phActsBack(){const s=$('phacts');if(s)s.innerHTML=''}
// the bench takes whatever the bars leave (portrait), measured live
function phSize(){if(!PH.mode)return;const r=document.documentElement.style,top=$('sdtop'),mid=$('sdmid');
 r.setProperty('--phtop',(PH.mode==='port'?top.offsetHeight:0)+'px');r.setProperty('--phbot',(PH.mode==='port'?mid.offsetHeight:0)+'px')}
function phClose(){document.body.classList.remove('menuopen','sheet','timeopen')}
function phFull(){const d=document,el=d.documentElement;try{if(d.fullscreenElement||d.webkitFullscreenElement)(d.exitFullscreen||d.webkitExitFullscreen).call(d);else{const f=el.requestFullscreen||el.webkitRequestFullscreen;if(f){const p=f.call(el,{navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{})}}}catch(e){}}
function phSheet(){const B=document.body;if(typeof G!=='undefined'&&G&&G.done&&!$('res').hidden&&B.classList.contains('reshide')){B.classList.remove('reshide');return}
 const on=!B.classList.contains('sheet');phClose();B.classList.toggle('sheet',on)}
(function(){
 $('phmenu').onclick=()=>{const on=!document.body.classList.contains('menuopen');phClose();document.body.classList.toggle('menuopen',on)};
 $('phgraph').onclick=phSheet;$('phfs').onclick=phFull;$('phx').onclick=phClose;$('phscrim').onclick=phClose;$('phresx').onclick=()=>document.body.classList.add('reshide');
 // a button in the menu opens its dialog, so the menu closes behind it
 document.querySelector('header').addEventListener('click',e=>{if(e.target.closest('button')&&PH.mode){const keep=e.target.id==='snd';if(!keep)phClose()}});
 // Finish and Leave in the graph and job panel close the panel, so their "Are you sure?" card and the debrief aren't left under it
 document.addEventListener('click',e=>{if(PH.mode&&e.target.closest('#finside,#leave,#finc,[data-call="wet"],[data-call="unsure"]'))phClose()}); // v16.48: after Still wet or Can't tell yet the next step is on the bench
 document.addEventListener('click',e=>{const tb=e.target.closest('#timeb');if(tb&&tb._k){G.slowUntil=0;phClose();live();return}if(tb){const on=!document.body.classList.contains('timeopen');phClose();document.body.classList.toggle('timeopen',on)}
  else if(document.body.classList.contains('timeopen')&&e.target.closest('.tg-time [data-skip],.tg-time #rate'))phClose()});
 // a new debrief always shows
 new MutationObserver(()=>{if(!$('res').hidden){document.body.classList.remove('reshide');phClose()}}).observe($('res'),{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(()=>{const s=$('sum'),p=$('phsum');if(p&&s)p.textContent=s.textContent}).observe($('sum'),{childList:true,characterData:true,subtree:true});
 if(window.ResizeObserver){const ro=new ResizeObserver(phSize);ro.observe($("sdtop"));ro.observe($("sdmid"))}
 // iPhones have no full screen for web pages, so the button would do nothing there
 {const d=document,el=d.documentElement;if(!(d.fullscreenEnabled||d.webkitFullscreenEnabled)||!(el.requestFullscreen||el.webkitRequestFullscreen)){$('phfs').hidden=true;d.body.classList.add('nofs')}}
 // an iPhone can leave the page pushed up after its keyboard closes, which puts every tap off target
 document.addEventListener('focusout',()=>setTimeout(()=>{const a=document.activeElement;if(PH.mode&&!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))scrollTo(0,0)},80));
 addEventListener('resize',phoneApply);addEventListener('orientationchange',()=>[150,600].forEach(ms=>setTimeout(phoneApply,ms)));
 phoneApply()})();
