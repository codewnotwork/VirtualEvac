// The only way a test or tool may load js/leaderboard.js: with the instructor's live Sheet address taken out.
// tests/rules.test.js fails any test or tool that opens a browser without this file.
const fs=require('fs'),path=require('path');const LINE=/const LB_URL='([^']*)';/;
/** js/leaderboard.js as text, with LB_URL set to a stand-in address ('' = offline). */
function board(url='',root=path.resolve(__dirname,'..')){const src=fs.readFileSync(path.join(root,'js/leaderboard.js'),'utf8'),m=LINE.exec(src);
 if(!m)throw new Error("js/leaderboard.js has no line like const LB_URL='...'; so the live address can't be taken out");
 if(m[1]&&url===m[1])throw new Error('a test asked for the live Sheet address');
 const out=src.replace(LINE,()=>`const LB_URL='${url}';`);if(m[1]&&out.includes(m[1]))throw new Error('the live Sheet address is in js/leaderboard.js more than once');return out}
/** Blocks the web and swaps in the offline board for a page opened from disk. onRequest hears about anything blocked. */
async function offline(context,onRequest=()=>{}){await context.route(/^https?:/,r=>{onRequest(r.request().url());return r.abort()});
 await context.route(/js\/leaderboard\.js$/,r=>r.fulfill({contentType:'text/javascript',body:board()}))}
module.exports={board,offline};
