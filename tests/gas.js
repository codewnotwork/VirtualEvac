// Minimal Apps Script stand-in (v35: adds ContentService for doPost/doGet): runs Code.gs in a VM with fake SpreadsheetApp and friends.
const vm=require('vm'),fs=require('fs'),crypto=require('crypto');
// Real Sheets turns text like 0111 or 9-1 into a number or date unless the cell is plain text ('@'). The Progress tab must survive that.
const coerce=(x,f)=>typeof x!=='string'||f==='@'?x:/^\d+$/.test(x)?Number(x):/^\d{1,2}-\d{1,2}$/.test(x)?new Date(2026,x.split('-')[0]-1,+x.split('-')[1]):x;
module.exports=function(codePath){
 const sheets={},order=[];const props={},cache={};
 class Range{constructor(sh,r,c,nr,nc){Object.assign(this,{sh,r,c,nr,nc})}
  getValues(){const o=[];for(let i=0;i<this.nr;i++){const row=this.sh.d[this.r-1+i]||[];const x=[];for(let j=0;j<this.nc;j++){const v=row[this.c-1+j];x.push(v===undefined||v===null?'':v)}o.push(x)}return o}
  setValues(v){if(v.length!==this.nr||v.some(r=>r.length!==this.nc))throw new Error('setValues size mismatch '+v.length+'x'+(v[0]||[]).length+' vs '+this.nr+'x'+this.nc);v.forEach((row,i)=>{const R=this.sh.d[this.r-1+i]||(this.sh.d[this.r-1+i]=[]);row.forEach((x,j)=>{if(typeof x==='string'&&/^=/.test(x))throw new Error('formula injection: '+x);R[this.c-1+j]=this.sh.name.startsWith('Progress')?coerce(x,(this.sh.f[(this.r+i)+','+(this.c+j)])):x})});return this}
  setNumberFormats(v){v.forEach((row,i)=>row.forEach((f,j)=>{this.sh.f[(this.r+i)+','+(this.c+j)]=f}));return this}
  setValue(x){return this.setValues([[x]])}
  clearContent(){for(let i=0;i<this.nr;i++){const R=this.sh.d[this.r-1+i];if(R)for(let j=0;j<this.nc;j++)R[this.c-1+j]=''}return this}
  setFontWeight(){return this}}
 class Sheet{constructor(n){this.name=n;this.d=[];this.f={};this.max=1000}getMaxRows(){return this.max}insertRowsAfter(r,n){this.max+=n}appendRow(r){this.max=Math.max(this.max,this.d.length+1);r.forEach(x=>{if(typeof x==='string'&&/^=/.test(x))throw new Error('formula injection: '+x)});this.d.push(r.slice());return this}
  trim(){while(this.d.length&&this.d[this.d.length-1].every(x=>x===''||x==null))this.d.pop()}
  getLastRow(){this.trim();return this.d.length}getLastColumn(){let m=0;this.d.forEach(r=>r.forEach((x,j)=>{if(x!==''&&x!=null)m=Math.max(m,j+1)}));return m}getMaxc(){return Math.max(1,...this.d.map(r=>r.length))}
  getDataRange(){this.trim();return new Range(this,1,1,Math.max(1,this.d.length),this.getMaxc())}
  getRange(r,c,nr=1,nc=1){if(r+nr-1>this.max)throw new Error('The coordinates of the range are outside the dimensions of the sheet.');return new Range(this,r,c,nr,nc)}setFrozenRows(){}}
 const ss={getSheetByName:n=>sheets[n]||null,insertSheet:n=>{order.push(n);return sheets[n]=new Sheet(n)},getUrl:()=>'https://docs.google.com/spreadsheets/d/FAKE/edit',getId:()=>'FAKE'};
 const ctx={SpreadsheetApp:{getActive:()=>ss,openById:()=>ss,flush(){}},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>k in props?props[k]:null,setProperty:(k,v)=>{props[k]=String(v)}})},
  CacheService:{getScriptCache:()=>({get:k=>{const e=cache[k];return e&&e.x>Date.now()?e.v:null},put:(k,v,s)=>{cache[k]={v,x:Date.now()+s*1000}},remove:k=>{delete cache[k]}})},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Utilities:{sleep(){},getUuid:()=>crypto.randomUUID()},Logger:{log:(...a)=>console.log('[Logger]',...a)},
  HtmlService:{XFrameOptionsMode:{ALLOWALL:'ALLOWALL'},createHtmlOutputFromFile:f=>{const o={f,setTitle(){return o},addMetaTag(){return o},setXFrameOptionsMode(){return o}};return o}},
  ContentService:{MimeType:{JSON:'application/json'},createTextOutput:t=>{const o={t,mime:null,setMimeType(m){o.mime=m;return o},getContent(){return o.t}};return o}},
  console,Date,Math,JSON,String,Number,Object,Array,isFinite,Error};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(codePath,'utf8'),ctx,{filename:'Code.gs'});
 const legal=(v,p='result')=>{if(v instanceof Date||Object.prototype.toString.call(v)==='[object Date]')throw new Error('Date in '+p+' (google.script.run would fail)');if(typeof v==='function')throw new Error('function in '+p);if(v&&typeof v==='object')for(const k in v)legal(v[k],p+'.'+k)};
 const call=(fn,args)=>{if(/_$/.test(fn)||typeof ctx[fn]!=='function')throw new Error('not callable: '+fn);const a=JSON.parse(JSON.stringify(args));const r=ctx[fn](...a);legal(r);return r===undefined?null:JSON.parse(JSON.stringify(r))};
 return{ctx,sheets,props,cache,call,clear:()=>{for(const k in cache)delete cache[k]}};
};
