'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const file=path.join(__dirname,'../docs/design/game9k-design-review.html');
const html=fs.readFileSync(file,'utf8');
const ids=[...html.matchAll(/^screen\('([^']+)'/gm)].map(match=>match[1]);
test('design review is a self-contained, non-networked HTML deliverable with valid script',()=>{
 assert.equal(ids.length,55);assert.equal(new Set(ids).size,55);
 assert.match(html,/<html lang="vi">/);assert.match(html,/connect-src &#39;none&#39;|connect-src 'none'/);
 assert.match(html,/form-action 'none'/);assert.doesNotMatch(html,/<(?:script|link|img|iframe)\b[^>]*(?:src|href)="https?:/);
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>new vm.Script(script));
 assert.doesNotMatch(script,/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/);
});
test('design atlas covers all product areas and preserves explicit scope boundaries',()=>{
 for(const id of ['home','catalog','game','evidence','play','pause','complete','search','scripture-match','results','no-results','plan-edit','plan','reviews','review-edit','highlight-create','highlight','scripture','notebook','source-unavailable','auth','onboarding','profile','privacy','passport','family','family-invite','adult-gate','family-controls','digest','consent','trust','report','studio','studio-profile','studios','submission','submission-status','admin','admin-detail','launchpad','project','funding-terms','roadmap','ai-tools','system-states','suspended','profile-edit','private-profile','plan-share','review-preview','highlight-share','submission-checks','submission-preview','recall'])assert.ok(ids.includes(id),id);
 for(const text of ['13+','tự khai','100 code points','English · Chỉ một ô','Chỉ mình tôi','66/73','Không hứa lợi nhuận','Không tự gửi lại thao tác ghi'])assert.ok(html.includes(text),text);
});
test('offline file renders 55 screens at ten viewport layouts, preserves feedback and navigates simulated flows',{
 skip:!process.env.FAMILY_TEST_CHROMIUM,timeout:90000
},async()=>{
 const {chromium}=require('playwright-core');const browser=await chromium.launch({executablePath:process.env.FAMILY_TEST_CHROMIUM,headless:true,args:['--no-sandbox']});
 try{const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],network=[];
 page.on('pageerror',e=>errors.push(e.message));context.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
 await page.goto(pathToFileURL(file).href);assert.equal(await page.locator('#screenNav a').count(),55);
 for(const [width,height] of [[320,900],[360,900],[390,900],[430,900],[768,900],[1024,900],[1440,900],[320,568],[568,320],[844,390]]){await page.setViewportSize({width,height});for(const id of ids){await page.evaluate(id=>location.hash=id,id);await page.waitForFunction(id=>document.querySelector('#screenNav .active')?.hash==='#'+id,id);
  assert.ok(await page.locator('#singleScreen .app-body h1,#singleScreen .app-body h2').count(),id);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,`${id} at ${width}×${height}`);
  const links=await page.locator('#singleScreen a[href^="#"]').evaluateAll(els=>els.map(el=>el.hash.slice(1)));for(const target of links)assert.ok(target==='overview'||ids.includes(target),`${id} → ${target}`);
 }}
 await page.evaluate(()=>location.hash='home');await page.waitForFunction(()=>current==='home');
 await page.locator('#approval').selectOption('changes');await page.locator('#note').fill('Góp ý <giữ nguyên> & không thực thi HTML.');await page.reload();assert.equal(await page.locator('#note').inputValue(),'Góp ý <giữ nguyên> & không thực thi HTML.');
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('[data-action=export]').first().click()]);const stream=await download.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);const feedback=JSON.parse(Buffer.concat(chunks));assert.equal(feedback.screens.length,55);assert.equal(feedback.screens.find(s=>s.id==='home').status,'changes');
 await page.locator('#allBtn').click();assert.equal(await page.locator('#allScreens .print-screen').count(),55);await page.locator('#allScreens a[href="#search"]').first().click();await page.waitForFunction(()=>current==='search'&&!all);
 await page.locator('#singleScreen form input').fill('hợp tác');await page.locator('#singleScreen form button').click();await page.waitForFunction(()=>current==='results');
 await page.evaluate(()=>location.hash='adult-gate');await page.waitForFunction(()=>current==='adult-gate');await page.locator('#singleScreen input').fill('1234');await page.locator('#singleScreen form button').click();await page.waitForFunction(()=>current==='family-controls');
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 }finally{await browser.close()}
});

async function reviewSession(run,viewport={width:390,height:844}){
 const {chromium}=require('playwright-core');const browser=await chromium.launch({executablePath:process.env.FAMILY_TEST_CHROMIUM,headless:true,args:['--no-sandbox']});
 try{const context=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await context.newPage();await page.goto(pathToFileURL(file).href);await run(page,context)}finally{await browser.close()}
}
const browserOptions={skip:!process.env.FAMILY_TEST_CHROMIUM,timeout:60000};
test('mobile navigation is modal, wraps keyboard focus and returns focus on cancel',browserOptions,()=>reviewSession(async page=>{
 const opener=page.getByRole('button',{name:'Mở mục lục màn hình'});await opener.click();assert.equal(await page.locator('#navDialog').evaluate(el=>el.open),true);
 assert.equal(await page.locator('#screenSearch').evaluate(el=>document.activeElement===el),true);
 const last=page.locator('#navDialog [data-action=menu]').last();await last.focus();await page.keyboard.press('Tab');assert.equal(await page.locator('#navDialog [data-action=menu]').first().evaluate(el=>document.activeElement===el),true);
 await page.keyboard.press('Shift+Tab');assert.equal(await last.evaluate(el=>document.activeElement===el),true);
 await page.keyboard.press('Escape');assert.equal(await page.locator('#navDialog').evaluate(el=>el.open),false);assert.equal(await opener.evaluate(el=>document.activeElement===el),true);
 await opener.click();await page.locator('#screenSearch').fill('hành trình');assert.ok(await page.locator('#screenNav a').count()>0);await page.locator('#screenNav a[href="#plan"]').click();await page.waitForFunction(()=>current==='plan');assert.equal(await page.locator('#navDialog').evaluate(el=>el.open),false);assert.equal(await page.locator('#singleScreen h1').evaluate(el=>document.activeElement===el),true);
 // Resize while the drawer is open: sidebar returns to desktop, no inert modal.
 await opener.click();await page.setViewportSize({width:1440,height:900});await page.waitForFunction(()=>!document.querySelector('#navDialog').open&&document.querySelector('.shell > #sidebar'));assert.equal(await page.locator('#navDialog').evaluate(el=>el.open),false);assert.equal(await page.locator('.shell > #sidebar').count(),1);
}));

test('review filters, guided flows and three-step submission preserve demo inputs',browserOptions,()=>reviewSession(async page=>{
 await page.locator('#flowSelect').selectOption('studio');await page.waitForFunction(()=>current==='studio');assert.match(await page.locator('#flowPosition').textContent(),/1 \/ 9/);
 await page.evaluate(()=>navigate('submission'));await page.locator('#singleScreen input').nth(0).fill('Một game thử <không HTML>');await page.locator('#singleScreen input').nth(1).fill('0.8-prototype');await page.locator('#singleScreen textarea').fill('Only one English description.');await page.locator('#singleScreen form button[type=submit],#singleScreen form button').first().click();await page.waitForFunction(()=>current==='submission-checks');
 await page.locator('#singleScreen form select').first().selectOption({index:1});await page.locator('#singleScreen form button').click();await page.waitForFunction(()=>current==='submission-preview');assert.equal(await page.locator('[data-preview-title]').textContent(),'Một game thử <không HTML>');assert.equal(await page.locator('[data-preview-build]').textContent(),'0.8-prototype');
 await page.locator('#singleScreen a[href="#submission"]').click();assert.equal(await page.locator('#singleScreen textarea').inputValue(),'Only one English description.');
 await page.locator('#approval').selectOption('approved');await page.getByRole('button',{name:'Mở mục lục màn hình'}).click();await page.locator('#statusFilter').selectOption('approved');assert.equal(await page.locator('#screenNav a').count(),1);assert.match(await page.locator('#reviewProgress').textContent(),/^1\/55/);await page.locator('#screenSearch').fill('không khớp');assert.equal(await page.locator('#screenNav a').count(),0);await page.keyboard.press('Escape');
 await page.evaluate(()=>navigate('review-edit'));await page.locator('#singleScreen textarea').fill('Bài mẫu <script>không chạy</script> & nội dung giữ nguyên.');await page.locator('#singleScreen form button').first().click();await page.waitForFunction(()=>current==='review-preview');assert.equal(await page.locator('[data-preview-review]').textContent(),'Bài mẫu <script>không chạy</script> & nội dung giữ nguyên.');await page.locator('#singleScreen a[href="#review-edit"]').click();assert.equal(await page.locator('#singleScreen textarea').inputValue(),'Bài mẫu <script>không chạy</script> & nội dung giữ nguyên.');
}));

test('feedback import validates schema, cancels safely, merges only on explicit confirmation and roundtrips v1',browserOptions,()=>reviewSession(async page=>{
 await page.evaluate(()=>navigate('home'));await page.locator('#note').fill('Giữ góp ý đang có');
 const upload=async payload=>page.locator('#feedbackFile').setInputFiles({name:'review.json',mimeType:'application/json',buffer:Buffer.from(typeof payload==='string'?payload:JSON.stringify(payload))});
 const valid={prototype:'Game9K design review v1',screens:[{id:'home',status:'changes',text:'Nhập lại <an toàn> & không HTML'}]};
 await upload(valid);await page.locator('#reviewDialog').waitFor({state:'visible'});assert.equal(await page.locator('#note').inputValue(),'Giữ góp ý đang có');await page.keyboard.press('Escape');assert.equal(await page.locator('#note').inputValue(),'Giữ góp ý đang có');
 await upload(valid);await page.locator('[data-action=confirm-import]').click();assert.equal(await page.locator('#note').inputValue(),'Nhập lại <an toàn> & không HTML');assert.equal(await page.locator('#approval').inputValue(),'changes');
 const invalid=[{...valid,screens:[...valid.screens,...valid.screens]},{...valid,screens:[{id:'__proto__',status:'approved',text:'bad'}]},{...valid,screens:[{id:'home',status:'publish-production',text:''}]},{...valid,screens:[{id:'home',status:'approved',text:'x'.repeat(4001)}]},{prototype:'other',screens:valid.screens},'{bad JSON'];
 for(const item of invalid){await upload(item);await page.waitForFunction(()=>document.querySelector('#toast').textContent.startsWith('Không nhập:'));assert.equal(await page.locator('#reviewDialog').evaluate(el=>el.open),false);assert.equal(await page.locator('#note').inputValue(),'Nhập lại <an toàn> & không HTML')}
 const rejection=await page.evaluate(()=>{const bad=['x'.repeat(524289),JSON.stringify({prototype:'Game9K design review v2',screens:[]})];return bad.map(x=>{try{parseFeedback(x);return false}catch{return true}})});assert.deepEqual(rejection,[true,true]);
}));

test('broken local storage is tolerated and destructive prototype actions require a dismissible dialog',browserOptions,()=>reviewSession(async(page,context)=>{
 await page.evaluate(()=>localStorage.setItem('game9k-design-review-v1','{broken'));await page.reload();await page.evaluate(()=>navigate('plan'));await page.locator('#singleScreen [data-action=delete]').click();await page.locator('#reviewDialog').waitFor({state:'visible'});await page.locator('#dialogButtons button').last().focus();await page.keyboard.press('Tab');assert.equal(await page.locator('#dialogButtons button').first().evaluate(el=>document.activeElement===el),true);await page.keyboard.press('Escape');assert.equal(await page.locator('#reviewDialog').evaluate(el=>el.open),false);
 await page.evaluate(()=>{Object.defineProperty(Storage.prototype,'setItem',{configurable:true,value(){throw Error('denied')}})});await page.locator('#note').fill('Bản góp ý chưa lưu');assert.match(await page.locator('#saveState').textContent(),/Không thể lưu bền vững/);
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('[data-action=export]').first().click()]);const stream=await download.createReadStream();const chunks=[];for await(const c of stream)chunks.push(c);assert.equal(JSON.parse(Buffer.concat(chunks)).screens.find(s=>s.id==='plan').text,'Bản góp ý chưa lưu');
}));

test('concept cards open matching details and browser print prepares every screen without changing the current route',browserOptions,()=>reviewSession(async page=>{
 await page.evaluate(()=>navigate('catalog'));const names=await page.locator('.game-card h3').allTextContents();assert.equal(names.length,4);
 for(let index=0;index<names.length;index++){await page.evaluate(()=>navigate('catalog'));await page.locator('.game-card .art').nth(index).click();await page.waitForFunction(()=>current==='game');assert.equal(await page.locator('#singleScreen h1').textContent(),names[index]);}
 await page.evaluate(()=>navigate('profile-edit'));await page.locator('#singleScreen input').first().fill('Tên mẫu');await page.locator('#singleScreen form button').click();await page.waitForFunction(()=>current==='profile');assert.equal(await page.locator('[data-profile-name]').textContent(),'Tên mẫu');await page.evaluate(()=>navigate('profile-edit'));assert.equal(await page.locator('#singleScreen input').first().inputValue(),'Tên mẫu');await page.locator('#viewportBtn').click();
 // beforeprint also covers browser Ctrl+P, not only our Print button.
 await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));assert.equal(await page.locator('#allScreens .print-screen').count(),55);await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));assert.equal(await page.locator('#singleScreen h1').textContent(),'Bạn muốn được gọi thế nào?');assert.equal(await page.locator('#allScreens .print-screen').count(),0);
}, {width:1440,height:1000}));

test('drafts with the same form name stay isolated per screen and explicit empty values are preserved',browserOptions,()=>reviewSession(async page=>{
 await page.evaluate(()=>navigate('plan-share'));await page.locator('#singleScreen input[type=checkbox]').first().uncheck();await page.locator('#singleScreen input[type=checkbox]').nth(1).check();await page.locator('#singleScreen select').selectOption({index:1});
 await page.evaluate(()=>navigate('highlight-share'));assert.equal(await page.locator('#singleScreen select').inputValue(),'Chỉ mình tôi · Mặc định');assert.equal(await page.locator('#singleScreen input[type=checkbox]').isChecked(),false);await page.locator('#singleScreen select').selectOption({index:1});
 await page.evaluate(()=>navigate('plan-share'));assert.equal(await page.locator('#singleScreen input[type=checkbox]').first().isChecked(),false);assert.equal(await page.locator('#singleScreen input[type=checkbox]').nth(1).isChecked(),true);assert.equal(await page.locator('#singleScreen select').inputValue(),'Nhóm gia đình mẫu · Cần xác nhận');
 await page.evaluate(()=>navigate('review-edit'));await page.locator('#singleScreen textarea').fill('Bản nháp sẽ xóa');await page.locator('#singleScreen textarea').fill('');await page.locator('#singleScreen form button').first().click();assert.match(await page.locator('[data-preview-review]').textContent(),/Chưa nhập nội dung review/);
 await page.evaluate(()=>navigate('profile-edit'));await page.locator('#singleScreen textarea').fill('Bio thử');await page.locator('#singleScreen textarea').fill('');await page.locator('#singleScreen form button').click();assert.equal(await page.locator('[data-profile-bio]').textContent(),'');
 // All-screen rendering restores fields to their own form scope too.
 await page.locator('#allBtn').click();assert.equal(await page.locator('[data-screen=plan-share] input[type=checkbox]').first().isChecked(),false);assert.equal(await page.locator('[data-screen=highlight-share] input[type=checkbox]').first().isChecked(),false);
}));

test('late file imports cannot replace a newer choice or open a dialog after navigation',browserOptions,()=>reviewSession(async page=>{
 await page.evaluate(()=>navigate('home'));
 await page.evaluate(()=>{globalThis.resolveOldImport=null;importFile({size:10,text:()=>new Promise(resolve=>{globalThis.resolveOldImport=resolve})})});
 await page.evaluate(async()=>{await importFile({size:10,text:async()=>JSON.stringify({prototype:'Game9K design review v3',screens:[{id:'home',status:'changes',text:'File mới nhất'}]})})});await page.locator('#reviewDialog').waitFor({state:'visible'});
 await page.evaluate(()=>resolveOldImport(JSON.stringify({prototype:'Game9K design review v2',screens:[{id:'home',status:'approved',text:'File cũ đến muộn'}]})));await page.locator('[data-action=confirm-import]').click();assert.equal(await page.locator('#note').inputValue(),'File mới nhất');
 await page.evaluate(()=>{importFile({size:10,text:()=>new Promise(resolve=>{globalThis.resolveAfterRoute=resolve})});navigate('plan')});await page.waitForFunction(()=>current==='plan');await page.evaluate(()=>resolveAfterRoute(JSON.stringify({prototype:'Game9K design review v3',screens:[{id:'plan',status:'approved',text:'Không được tự mở'}]})));assert.equal(await page.locator('#reviewDialog').evaluate(el=>el.open),false);assert.equal(await page.locator('#note').inputValue(),'');
}));

test('a second tab cannot silently overwrite feedback; export and explicit reload keep the decision in the user’s hands',browserOptions,()=>reviewSession(async(page,context)=>{
 await page.evaluate(()=>navigate('home'));await page.locator('#note').fill('Góp ý ban đầu');const other=await context.newPage();await other.goto(pathToFileURL(file).href+'#home');assert.equal(await other.locator('#note').inputValue(),'Góp ý ban đầu');
 await page.locator('#note').fill('Tab A cập nhật');await other.locator('#reviewBackup').waitFor({state:'visible'});assert.match(await other.locator('#reviewBackup').textContent(),/tab khác/);assert.equal(await other.locator('#note').inputValue(),'Góp ý ban đầu');await other.locator('#note').fill('Bản B cần giữ trước khi nạp');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('game9k-design-review-v1')).home.text),'Tab A cập nhật');
 const [download]=await Promise.all([other.waitForEvent('download'),other.locator('#reviewBackup [data-action=export]').click()]);const stream=await download.createReadStream(),chunks=[];for await(const chunk of stream)chunks.push(chunk);assert.equal(JSON.parse(Buffer.concat(chunks)).screens.find(s=>s.id==='home').text,'Bản B cần giữ trước khi nạp');
 await other.locator('[data-action=reload-notes]').click();await other.locator('#reviewDialog').waitFor({state:'visible'});assert.equal(await other.locator('#note').inputValue(),'Bản B cần giữ trước khi nạp');await other.keyboard.press('Escape');assert.equal(await other.locator('#note').inputValue(),'Bản B cần giữ trước khi nạp');await other.locator('[data-action=reload-notes]').click();await other.locator('[data-action=confirm-reload]').click();assert.equal(await other.locator('#note').inputValue(),'Tab A cập nhật');assert.equal(await other.locator('#reviewBackup').isVisible(),false);
 // Exported design summaries never include sample account/form input.
 await other.evaluate(()=>navigate('auth'));await other.locator('#singleScreen input').fill('private-sample@example.invalid');await other.evaluate(()=>navigate('home'));await other.locator('#approval').selectOption('changes');
 const [summary]=await Promise.all([other.waitForEvent('download'),other.locator('[data-action=export-summary]').last().click()]);const txt=await summary.createReadStream(),parts=[];for await(const chunk of txt)parts.push(chunk);const text=Buffer.concat(parts).toString('utf8');assert.match(text,/Tab A cập nhật/);assert.doesNotMatch(text,/private-sample@example.invalid/);
}));

test('mobile admin cards, player choices and reviewer jump remain reachable in short landscape and large text',browserOptions,()=>reviewSession(async page=>{
 for(const viewport of [{width:320,height:568},{width:568,height:320},{width:844,height:390}]){await page.setViewportSize(viewport);await page.evaluate(()=>navigate('play'));const stage=page.locator('.game-stage');for(const link of await page.locator('.game-overlay .btn').all()){const bounds=await stage.boundingBox();const box=await link.boundingBox();assert.ok(box.y>=bounds.y&&box.y+box.height<=bounds.y+bounds.height+1,JSON.stringify(viewport));await link.focus();assert.equal(await link.evaluate(el=>document.activeElement===el),true)}
 await page.evaluate(()=>navigate('admin'));if(viewport.width<=760){assert.equal(await page.locator('.admin-table').isVisible(),false);assert.equal(await page.locator('.admin-mobile article').count(),2);for(const link of await page.locator('.admin-mobile a').all()){const box=await link.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=viewport.width)}}}
 await page.setViewportSize({width:390,height:844});await page.locator('[data-action=jump-notes]').click();assert.equal(await page.locator('#approval').evaluate(el=>document.activeElement===el),true);assert.equal(await page.locator('#note').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16),true);
 // 200% root text is a resilience check, not a browser zoom/AT certification.
 await page.addStyleTag({content:'html { font-size:200% }'});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
}));

test('all six review journeys finish at the map instead of looping and fixed player text has measurable contrast',browserOptions,()=>reviewSession(async page=>{
 const flows=await page.evaluate(()=>Object.fromEntries(Object.entries(flowSets).map(([id,f])=>[id,f.ids])));
 for(const [id,steps]of Object.entries(flows)){await page.locator('#flowSelect').selectOption(id);await page.waitForFunction(step=>current===step,steps[0]);assert.equal(await page.locator('#screenMeta a').first().textContent(),'← Bản đồ');for(let i=1;i<steps.length;i++){await page.locator('#screenMeta a').last().click();await page.waitForFunction(step=>current===step,steps[i])}assert.equal(await page.locator('#screenMeta a').last().textContent(),'Xong luồng ✓');await page.locator('#screenMeta a').last().click();await page.waitForFunction(()=>current==='overview');assert.equal(await page.locator('#flowSelect').inputValue(),'')}
 await page.evaluate(()=>navigate('play'));const pairs=await page.locator('.game-overlay h2,.game-overlay p').evaluateAll(els=>els.map(el=>({color:getComputedStyle(el).color,bg:getComputedStyle(el.closest('.game-overlay>div')).backgroundColor})));function luminance(color){const rgb=color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]}for(const pair of pairs){const a=luminance(pair.color),b=luminance(pair.bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);assert.ok(ratio>=4.5,JSON.stringify({pair,ratio}))}
}));

async function hostedReviewSession(run){
 const {createDesignReviewServer}=require('../scripts/serve-design-review');const server=createDesignReviewServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=`http://127.0.0.1:${server.address().port}`;
 try{const {chromium}=require('playwright-core'),browser=await chromium.launch({executablePath:process.env.FAMILY_TEST_CHROMIUM,headless:true,args:['--no-sandbox']});try{const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),page=await context.newPage();await run(page,context,origin)}finally{await browser.close()}}finally{await new Promise(resolve=>server.close(resolve))}
}

test('hosted design shares only the screen URL, supports manual clipboard fallback and never shares feedback/query strings',browserOptions,()=>hostedReviewSession(async(page,context,origin)=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{globalThis.copiedReviewLink=value}}})});
 await page.goto(origin+'/?private-query=not-for-sharing#highlight');await page.locator('#note').fill('Feedback chỉ trên trình duyệt, không có trong link');await page.locator('#screenMeta [data-action=share-link]').click();assert.equal(await page.locator('#shareUrl').inputValue(),origin+'/#highlight');assert.equal(await page.locator('#shareUrl').getAttribute('readonly'),'');await page.locator('[data-action=copy-link]').click();await page.waitForFunction(()=>document.querySelector('#shareStatus').textContent.startsWith('Đã sao chép'));assert.equal(await page.evaluate(()=>copiedReviewLink),origin+'/#highlight');await page.keyboard.press('Escape');
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}}));await page.locator('#screenMeta [data-action=share-link]').click();await page.locator('[data-action=copy-link]').click();await page.waitForFunction(()=>document.querySelector('#shareStatus').textContent.includes('Không thể tự sao chép'));assert.equal(await page.locator('#shareUrl').evaluate(el=>document.activeElement===el&&el.selectionEnd===el.value.length),true);await page.keyboard.press('Escape');
 // Opening another modal clears the old sharing field rather than leaving stale data.
 await page.evaluate(()=>navigate('plan'));await page.locator('#singleScreen [data-action=delete]').click();assert.equal(await page.locator('#shareUrl').count(),0);await page.keyboard.press('Escape');
}));

test('hosted download is byte-for-byte original HTML, not a serialized page containing reviewer or form data',browserOptions,()=>hostedReviewSession(async(page,context,origin)=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));context.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith('blob:'))external.push(r.url())});await page.goto(origin+'/#auth');await page.locator('#singleScreen input').fill('private-download-test@example.invalid');await page.locator('#note').fill('private-review-marker-only-in-storage');
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#reviewNotes [data-action=download-design]').click()]);const stream=await download.createReadStream(),chunks=[];for await(const chunk of stream)chunks.push(chunk);const bytes=Buffer.concat(chunks);assert.deepEqual(bytes,fs.readFileSync(file));assert.doesNotMatch(bytes.toString(),/private-download-test@example.invalid|private-review-marker-only-in-storage/);assert.equal(download.suggestedFilename(),'game9k-design-review.html');assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
}));

test('offline share/download explain the difference without exposing a machine-local file path',browserOptions,()=>reviewSession(async page=>{
 await page.evaluate(()=>navigate('home'));await page.locator('#screenMeta [data-action=share-link]').click();assert.match(await page.locator('#dialogTitle').textContent(),/offline/);assert.equal(await page.locator('#shareUrl').count(),0);assert.doesNotMatch(await page.locator('#reviewDialog').textContent(),/file:\/\/|\/home\/user\/|C:\\/);await page.keyboard.press('Escape');await page.locator('#reviewNotes [data-action=download-design]').click();assert.match(await page.locator('#dialogTitle').textContent(),/tệp HTML/);assert.doesNotMatch(await page.locator('#reviewDialog').textContent(),/file:\/\/|\/home\/user\//);await page.keyboard.press('Escape');
}));

test('UI-only review mode removes reviewer chrome, keeps navigation and returns safely to feedback',browserOptions,()=>reviewSession(async page=>{
 await page.evaluate(()=>navigate('home'));await page.locator('#note').fill('Góp ý còn nguyên khi xem riêng UI');await page.locator('#screenMeta [data-action=presentation]').click();assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('presentation')),true);assert.equal(await page.locator('#screenMeta').isVisible(),false);assert.equal(await page.locator('#reviewNotes').isVisible(),false);assert.equal(await page.locator('#singleScreen .app-header').isVisible(),true);assert.equal(await page.locator('.preview-only').isVisible(),true);
 await page.locator('#singleScreen .app-body a[href="#catalog"]').first().click();await page.waitForFunction(()=>current==='catalog');assert.equal(await page.locator('#presentTitle').textContent(),'Thư viện & thể loại');await page.keyboard.press('Escape');assert.equal(await page.locator('#reviewNotes').isVisible(),true);
 await page.evaluate(()=>navigate('home'));assert.equal(await page.locator('#note').inputValue(),'Góp ý còn nguyên khi xem riêng UI');await page.locator('#screenMeta [data-action=presentation]').click();await page.locator('[data-action=presentation-notes]').click();assert.equal(await page.locator('#approval').evaluate(el=>document.activeElement===el),true);assert.equal(await page.locator('#note').inputValue(),'Góp ý còn nguyên khi xem riêng UI');
}));
