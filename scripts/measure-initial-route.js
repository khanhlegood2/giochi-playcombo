'use strict';
// Local production-build inspection, NOT Lighthouse/CWV or transfer timing.
const fs=require('node:fs'),path=require('node:path');
async function measure(url){
 const u=new URL(url);if(u.protocol!=='http:'||!['127.0.0.1','localhost'].includes(u.hostname)||u.username||u.password)throw Error('Use a local HTTP preview URL');
 const response=await fetch(u,{redirect:'error'});if(!response.ok)throw Error('Route unavailable');const html=await response.text();
 const scripts=[...new Set([...html.matchAll(/<script src="([^"]+\.js)"/g)].map(m=>m[1]))];
 const files=scripts.map(src=>{const script=new URL(src,u);if(script.origin!==u.origin||!script.pathname.startsWith('/_next/static/'))throw Error('Unexpected script');const file=path.resolve('.next',script.pathname.slice('/_next/'.length));if(!file.startsWith(path.resolve('.next')+path.sep))throw Error('Unexpected script path');return {path:script.pathname,bytes:fs.statSync(file).size}});
 return {route:u.pathname,htmlBytes:Buffer.byteLength(html),renderedGameCards:(html.match(/class="game-card"/g)||[]).length,referencedScriptBytes:files.reduce((n,f)=>n+f.bytes,0),scripts:files,limits:'Uncompressed local HTML and unique external script file bytes; excludes RSC navigation, images, CSS, async chunks, network/CPU timings and browser cache effects.'};
}
if(require.main===module)measure(process.argv[2]||'http://127.0.0.1:3015/').then(x=>console.log(JSON.stringify(x,null,2))).catch(()=>{console.error('Local production measurement failed; confirm the matching build and server.');process.exitCode=1});
module.exports={measure};
