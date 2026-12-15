'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {createDesignReviewServer,parsePort}=require('../scripts/serve-design-review');
const htmlPath=path.join(__dirname,'../docs/design/game9k-design-review.html');
async function session(run,options){const server=createDesignReviewServer(options);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));try{const request=(route='/',method='GET',headers={})=>new Promise((resolve,reject)=>{const req=http.request({hostname:'127.0.0.1',port:server.address().port,path:route,method,headers},res=>{const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}))});req.on('error',reject);req.end()});await run(request)}finally{await new Promise(resolve=>server.close(resolve))}}

test('review server serves the exact standalone artifact and attachment without changing content',()=>session(async request=>{
 const expected=fs.readFileSync(htmlPath);for(const route of ['/','/index.html','/game9k-design-review.html','/?review=1','/download']){const r=await request(route);assert.equal(r.status,200,route);assert.deepEqual(r.body,expected);assert.match(r.headers['content-type'],/^text\/html/);assert.equal(Number(r.headers['content-length']),expected.length);assert.equal(r.headers['cache-control'],'no-store, max-age=0');assert.equal(r.headers['x-content-type-options'],'nosniff');assert.equal(r.headers['referrer-policy'],'no-referrer');assert.match(r.headers['content-security-policy'],/connect-src 'none'/);assert.equal(r.headers['content-security-policy'],expected.toString('utf8').match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1]);assert.equal(r.headers['x-frame-options'],undefined);assert.doesNotMatch(r.headers['content-security-policy'],/frame-ancestors/);if(route==='/download')assert.equal(r.headers['content-disposition'],'attachment; filename="game9k-design-review.html"')}
}));
test('GET and HEAD work through arbitrary preview hostnames; HEAD has no body',()=>session(async request=>{
 for(const route of ['/','/download','/healthz','/does-not-exist']){const get=await request(route,'GET',{Host:'3026-design-preview.e2b.app'}),head=await request(route,'HEAD',{Host:'3026-design-preview.e2b.app'});assert.equal(head.status,get.status);assert.equal(head.body.length,0);assert.equal(head.headers['content-length'],get.headers['content-length']);assert.equal(head.headers['content-type'],get.headers['content-type'])}
}));
test('health reports only artifact identity, screen count, version and content hash',()=>session(async request=>{
 const r=await request('/healthz');assert.equal(r.status,200);const info=JSON.parse(r.body);assert.deepEqual(Object.keys(info).sort(),['artifact','designVersion','screens','sha256','status']);assert.equal(info.artifact,'game9k-design-review');assert.equal(info.screens,55);assert.equal(info.status,'ok');assert.equal(info.sha256,crypto.createHash('sha256').update(fs.readFileSync(htmlPath)).digest('hex'));assert.equal(info.designVersion,'4');assert.equal(r.headers['x-robots-tag'],'noindex, nofollow, noarchive');
}));
test('unknown paths, repository traversal and unsupported methods never expose files or accept writes',()=>session(async request=>{
 for(const route of ['/docs/design/README.md','/README.md','/.git/config','/../../package.json','/%2e%2e/%2e%2e/package.json','/scripts/serve-design-review.js','/env','/download/']){const r=await request(route);assert.equal(r.status,404,route);assert.equal(r.body.toString(),'Design preview route not found.\n')}
 for(const method of ['POST','PUT','PATCH','DELETE','OPTIONS','TRACE']){const r=await request('/',method);assert.equal(r.status,405,method);assert.equal(r.headers.allow,'GET, HEAD');assert.doesNotMatch(r.body.toString(),/Supabase|process\.env|node:fs/)}
 const absolute=await request('http://example.com/');assert.equal(absolute.status,400);
}));
test('missing artifact fails closed with a generic response and no local path',()=>session(async request=>{
 for(const route of ['/','/download','/healthz']){const r=await request(route);assert.equal(r.status,503);assert.equal(r.body.toString(),'Design preview is temporarily unavailable.\n');assert.doesNotMatch(r.body.toString(),/private-missing|ENOENT|\/home\/|\.html/)}
},{htmlPath:path.join(__dirname,'private-missing-artifact.html')}));
test('review port validation rejects malformed, empty and out-of-range values',()=>{
 assert.equal(parsePort(),3026);assert.equal(parsePort('3102'),3102);for(const value of ['','0','-1','65536','abc','3026;echo x','3026.5',' Infinity ',Number.MAX_SAFE_INTEGER])assert.throws(()=>parsePort(value));
});
