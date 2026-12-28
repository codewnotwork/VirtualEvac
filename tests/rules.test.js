// The repo's written rules, as checks. No browser and no packages: it takes about a second.   node --test tests/rules.test.js
const test=require('node:test'),assert=require('assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),{execFileSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8').replace(/\r\n/g,'\n'),list=(d,re)=>fs.readdirSync(path.join(ROOT,d)).filter(f=>re.test(f)).map(f=>d+'/'+f);
const html=read('index.html'),gs=read('apps-script/Code.gs'),board=read('js/leaderboard.js'),tags=re=>[...html.matchAll(re)].map(m=>m[1]);
const scripts=tags(/<script src="(js\/[^"]+)"/g),game=scripts.map(read).join('\n');
/** The value a file gives a name, worked out from its text. */
const value=(src,name,open='{',close='}')=>{const m=new RegExp(`\\b(?:var|let|const) ${name} ?= ?(\\${open}[\\s\\S]*?\\${close});`).exec(src);assert.ok(m,`${name} not found`);return JSON.parse(JSON.stringify(vm.runInNewContext('('+m[1]+')')))};
const version=s=>(/const VER='([^']*)'/.exec(s)||[])[1];

test('the version is the same in js/setup.js, the page title and the page heading',()=>{const v=version(read('js/setup.js'));
 assert.match(v||'',/^v\d+\.\d+$/,"VER in js/setup.js must look like 'v17.58'. The v makes the Google Sheet keep it as text.");assert.ok(v.length<=8,'the Sheet keeps only 8 characters of the version');
 assert.ok((/<title>([^<]*)/.exec(html)||[])[1].endsWith(' '+v),`<title> in index.html should end with ${v}`);assert.ok(html.includes(`<small>${v}</small></h1>`),`the <h1> in index.html should show ${v}`)});

test('a new version raises the second number, and the first by one at most',t=>{let old;try{old=version(execFileSync('git',['show','origin/main:js/setup.js'],{cwd:ROOT,encoding:'utf8',stdio:['ignore','pipe','ignore']}))}catch(e){return t.skip('origin/main is not here to compare with')}
 const[a,b]=old.slice(1).split('.').map(Number),[c,d]=version(read('js/setup.js')).slice(1).split('.').map(Number);
 assert.ok((c===a&&d===b)||(d>b&&(c===a||c===a+1)),`main is ${old}. The second number goes up with every release and never starts over; a major release raises both by one or more.`)});

test('the page loads every game file once, setup.js first and leaderboard.js last',()=>{
 assert.deepEqual([...scripts].sort(),list('js',/\.js$/).sort(),'the <script> tags in index.html should match the files in js/');assert.deepEqual(tags(/<link rel="stylesheet" href="(css\/[^"]+)"/g).sort(),list('css',/\.css$/).sort(),'the stylesheets in index.html should match the files in css/');
 assert.equal(scripts[0],'js/setup.js');assert.equal(scripts.at(-1),'js/leaderboard.js','leaderboard.js starts the game, so it loads last')});

test('par times, board levels and level names match between the game and Code.gs',()=>{
 assert.deepEqual(value(board,'PAR_MIN'),value(gs,'PAR_MIN'),'PAR_MIN is in js/leaderboard.js and apps-script/Code.gs. Change both.');assert.deepEqual(value(board,'LBLV','[',']'),value(gs,'BOARD_LEVELS','[',']'),'LBLV in js/leaderboard.js and BOARD_LEVELS in Code.gs should match');
 const names=Object.fromEntries([...read('js/panels.js').matchAll(/^ \{id:(\d+),t:'([^']*)'/gm)].map(m=>[m[1],m[2]])),sheet=value(gs,'LEVEL_NAMES');for(const n in sheet)assert.equal(names[n],sheet[n],`Level ${n}'s name in LEVELS (js/panels.js) and LEVEL_NAMES (Code.gs)`)});

test('the game only makes calls that Code.gs answers, and Code.gs answers only those',()=>{const used=[...new Set([...game.matchAll(/\blbCall\('(\w+)'/g)].map(m=>m[1]))].sort(),api=[...(/var API = \{([\s\S]*?)\n\};/.exec(gs)||[])[1].matchAll(/^ {2}(\w+):/gm)].map(m=>m[1]).sort();
 assert.deepEqual(used,api,'lbCall(...) names in js/ (first) and the API list in Code.gs (second)')});

test('the progress merge is word for word the same in the game and Code.gs',()=>{const block=(s,f)=>{const m=/^function pgObj\([\s\S]*?^function pgMerge\([\s\S]*?^\}/m.exec(s);assert.ok(m,'merge block not found in '+f);return m[0]};
 assert.equal(block(read('js/progress.js'),'js/progress.js'),block(gs,'Code.gs'))});

test("every phrase that opens Guided mode's mistake card is in a warning the game gives",()=>{const m=/const SERIOUS=(\[.*?\]);/.exec(read('js/panels.js'));assert.ok(m,'SERIOUS not found in js/panels.js');
 const rest=game.replace(m[0],'');for(const s of vm.runInNewContext(m[1]))assert.ok(rest.includes(s.replace(/'/g,"\\'"))||rest.includes(s),`"${s}" is in SERIOUS (js/panels.js), but no warning says it any more. Change it to match the new wording.`)});

test('js/art.js is exactly what tools/import_kit_art.py wrote',()=>{const m=/^ \* seal: (\w+)\n/m.exec(read('js/art.js'));assert.ok(m,'js/art.js has no seal line. Rebuild it with tools/import_kit_art.py.');
 assert.equal(crypto.createHash('sha256').update(read('js/art.js').replace(m[0],'')).digest('hex').slice(0,16),m[1],'js/art.js was changed by hand. Change the shared kit and run tools/import_kit_art.py instead.')});

test('no test or tool can reach the live class Sheet',()=>{const live=/const LB_URL='([^']*)'/.exec(board)[1];
 for(const f of[...list('tests',/\.js$/),...list('tools',/\.js$/)]){const s=read(f);if(/chromium|webkit|firefox/.test(s)&&f!=='tests/rules.test.js')assert.match(s,/require\('[./\w]*safe\.js'\)/,`${f} opens a browser, so it has to load js/leaderboard.js through tests/safe.js`);if(live)assert.ok(!s.includes(live),`${f} has the live Sheet address in it`)}});
