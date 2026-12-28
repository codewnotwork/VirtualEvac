// Reads all the game's files as one program and reports names that don't exist or are declared twice, constants that get reassigned, and calls with
// too many arguments (in plain JavaScript a missing one can't be told from an optional one). Other type complaints are left out: the code isn't written with types, so most of them would be noise.
const{spawnSync}=require('child_process'),path=require('path');
const CODES={2304:'no such name',2552:'no such name',2300:'declared twice',2451:'declared twice',2393:'declared twice',2588:'constant reassigned',2554:'too many arguments'};
const KNOWN=[/^js\/intro-kit\.js.*TS2554: Expected 0 arguments, but got 1/]; // the shared kit passes setSnd() a value it ignores here
const r=spawnSync('tsc',['-p','.','--pretty','false'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',shell:process.platform==='win32'});
if(r.error||!/^(js|types)\/|^$/.test(r.stdout)){console.error('The type check could not run. '+(r.error||r.stdout+r.stderr));process.exit(1)}
const lines=r.stdout.split('\n').filter(l=>/error TS\d+/.test(l)),syntax=lines.filter(l=>/error TS1\d{3}:/.test(l)),bad=lines.filter(l=>CODES[/TS(\d+)/.exec(l)[1]]&&!KNOWN.some(k=>k.test(l))).concat(syntax);
bad.forEach(l=>console.error(l));console.log(bad.length?`${bad.length} problem${bad.length>1?'s':''} with names or arguments`:'ok   names and arguments');process.exitCode=bad.length?1:0;
