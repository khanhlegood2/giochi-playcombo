'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const file=path.join(__dirname,'../docs/design/game9k-design-review.html');
const html=fs.readFileSync(file,'utf8');
const ids=[...html.matchAll(/^screen\('([^']+)'/gm)].map(match=>match[1]);
test('design review is a self-contained, non-networked HTML deliverable with valid script',()=>{
 assert.equal(ids.length,47);assert.equal(new Set(ids).size,47);
 assert.match(html,/<html lang="vi">/);assert.match(html,/connect-src &#39;none&#39;|connect-src 'none'/);
 assert.match(html,/form-action 'none'/);assert.doesNotMatch(html,/<(?:script|link|img|iframe)\b[^>]*(?:src|href)="https?:/);
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>new vm.Script(script));
 assert.doesNotMatch(script,/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/);
});
test('design atlas covers all product areas and preserves explicit scope boundaries',()=>{
 for(const id of ['home','catalog','game','evidence','play','pause','complete','search','scripture-match','results','no-results','plan-edit','plan','reviews','review-edit','highlight-create','highlight','scripture','notebook','source-unavailable','auth','onboarding','profile','privacy','passport','family','family-invite','adult-gate','family-controls','digest','consent','trust','report','studio','studio-profile','studios','submission','submission-status','admin','admin-detail','launchpad','project','funding-terms','roadmap','ai-tools','system-states','suspended'])assert.ok(ids.includes(id),id);
 for(const text of ['13+','tự khai','100 code points','English · Chỉ một ô','Chỉ mình tôi','66/73','Không hứa lợi nhuận','Không tự gửi lại thao tác ghi'])assert.ok(html.includes(text),text);
});
test('offline file renders 47 screens at four widths, preserves feedback and navigates simulated flows',{
 skip:!process.env.FAMILY_TEST_CHROMIUM,timeout:90000
},async()=>{
 const {chromium}=require('playwright-core');const browser=await chromium.launch({executablePath:process.env.FAMILY_TEST_CHROMIUM,headless:true,args:['--no-sandbox']});
 try{const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],network=[];
 page.on('pageerror',e=>errors.push(e.message));context.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
 await page.goto(pathToFileURL(file).href);assert.equal(await page.locator('#screenNav a').count(),47);
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});for(const id of ids){await page.evaluate(id=>location.hash=id,id);await page.waitForFunction(id=>document.querySelector('#screenNav .active')?.hash==='#'+id,id);
  assert.ok(await page.locator('#singleScreen .app-body h1,#singleScreen .app-body h2').count(),id);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,`${id} at ${width}`);
  const links=await page.locator('#singleScreen a[href^="#"]').evaluateAll(els=>els.map(el=>el.hash.slice(1)));for(const target of links)assert.ok(target==='overview'||ids.includes(target),`${id} → ${target}`);
 }}
 await page.evaluate(()=>location.hash='home');await page.waitForFunction(()=>current==='home');
 await page.locator('#approval').selectOption('changes');await page.locator('#note').fill('Góp ý <giữ nguyên> & không thực thi HTML.');await page.reload();assert.equal(await page.locator('#note').inputValue(),'Góp ý <giữ nguyên> & không thực thi HTML.');
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('[data-action=export]').first().click()]);const stream=await download.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);const feedback=JSON.parse(Buffer.concat(chunks));assert.equal(feedback.screens.length,47);assert.equal(feedback.screens.find(s=>s.id==='home').status,'changes');
 await page.locator('#allBtn').click();assert.equal(await page.locator('#allScreens .print-screen').count(),47);await page.locator('#allScreens a[href="#search"]').first().click();await page.waitForFunction(()=>current==='search'&&!all);
 await page.locator('#singleScreen form input').fill('hợp tác');await page.locator('#singleScreen form button').click();await page.waitForFunction(()=>current==='results');
 await page.evaluate(()=>location.hash='adult-gate');await page.waitForFunction(()=>current==='adult-gate');await page.locator('#singleScreen input').fill('1234');await page.locator('#singleScreen form button').click();await page.waitForFunction(()=>current==='family-controls');
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 }finally{await browser.close()}
});
