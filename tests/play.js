// Runs the tests that play the game in a browser, two at a time (more than that and a slow computer misses taps), and prints only what failed.   node tests/play.js [name ...]
const{spawn}=require('child_process'),path=require('path');
const ALL={board:['tests/lbtest-pages.js'],progress:['tests/progress-test.js'],intro:['tests/intro-test.js'],level1:['tests/level1-test.js'],'intro-data':['tools/make_intro_data.js','--check']};
const names=process.argv.slice(2),unknown=names.filter(n=>!ALL[n]);if(unknown.length){console.error('No test called '+unknown.join(', ')+'. Tests: '+Object.keys(ALL).join(', '));process.exit(1)}
const queue=names.length?names:Object.keys(ALL);
const run=n=>new Promise(next=>{let out='';const t=Date.now(),c=spawn(process.execPath,ALL[n],{cwd:path.resolve(__dirname,'..')});c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>out+=d);
 c.on('close',code=>{const s=Math.round((Date.now()-t)/1000);console.log(`${code?'FAIL':'ok  '} ${n} (${s} s)`);if(code){process.exitCode=1;const f=out.split('\n').filter(l=>/FAIL/.test(l));console.log((f.length?f:out.trim().split('\n').slice(-20)).map(l=>'     '+l).join('\n'))}next()})});
const worker=async()=>{while(queue.length)await run(queue.shift())};worker();worker();
