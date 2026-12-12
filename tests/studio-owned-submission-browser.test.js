'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const endpoint=process.env.FAMILY_TEST_STUDIO_URL,executable=process.env.FAMILY_TEST_CHROMIUM;
const uid='11111111-1111-4111-8111-111111111111',id='22222222-2222-4222-8222-222222222222',rev='33333333-3333-4333-8333-333333333333';
const jwt=[Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url'),Buffer.from(JSON.stringify({sub:uid,role:'authenticated',aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'signature'].join('.');
test('create a draft Studio from the game form and preserve the game; submission uses the profile name',{skip:!endpoint||!executable,timeout:45000},async()=>{
 const origin=new URL(endpoint);assert.equal(origin.hostname,'127.0.0.1');assert.equal(origin.protocol,'http:');assert.equal(origin.pathname,'/');
 const {chromium}=require('playwright-core'),browser=await chromium.launch({executablePath:executable,headless:true,args:['--no-sandbox']});let context,profile=null,submission=null;
 try{context=await browser.newContext({viewport:{width:390,height:844}});await context.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
 await context.route('https://project.invalid/**',r=>{const req=r.request(),u=new URL(req.url()),headers={'content-type':'application/json','access-control-allow-origin':'*'},user={id:uid,aud:'authenticated',role:'authenticated',email:'fictional@example.invalid',app_metadata:{provider:'email'},user_metadata:{},created_at:'2026-01-01T00:00:00Z'};
 if(u.pathname==='/auth/v1/token')return r.fulfill({status:200,headers,json:{access_token:jwt,token_type:'bearer',expires_in:3600,refresh_token:'fake',user}});
 if(u.pathname==='/rest/v1/rpc/game9k_is_admin')return r.fulfill({status:200,headers,json:false});
 if(u.pathname==='/rest/v1/game9k_studio_profiles')return r.fulfill({status:200,headers,json:profile?[profile]:[]});
 if(u.pathname==='/rest/v1/rpc/game9k_save_studio_profile'){const body=req.postDataJSON();profile={id,user_id:uid,name:body.p_name,description:body.p_description,website:body.p_website||null,status:'draft',revision:rev,reason:null,updated_at:'2026-01-01T00:00:00Z'};return r.fulfill({status:200,headers,json:id})}
 if(u.pathname==='/rest/v1/game9k_submissions'&&req.method()==='POST'){submission=req.postDataJSON();return r.fulfill({status:201,headers,body:''})}
 if(u.pathname.startsWith('/rest/v1/'))return r.fulfill({status:200,headers,json:[]});return r.fulfill({status:404,headers,json:{}});
 });
 const page=await context.newPage();page.setDefaultTimeout(10000);await page.addInitScript(()=>localStorage.setItem('playcombo-language','vi'));await page.goto(origin.origin+'/studio/');await page.locator('details.auth-email summary').click();await page.getByLabel('Email',{exact:true}).fill('fictional@example.invalid');await page.getByLabel('Mật khẩu',{exact:true}).fill('fictional');await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
 const game=page.locator('form.studio-form'),panel=page.locator('#studio-profile');await game.locator('[name=titolo]').fill('Game in progress');await game.locator('[name=url]').fill('https://example.invalid/game');await game.locator('[name=img]').fill('https://example.invalid/image');await game.locator('textarea').fill('Description');
 await game.getByText('Hãy tạo hồ sơ Studio để gửi game.').waitFor();assert.equal(await game.locator('button[type=submit],button:not([type])').first().isDisabled(),true);await game.getByRole('link',{name:'+ Tạo hồ sơ Studio'}).click();await panel.getByLabel('Tên studio').fill('Example Studio');await panel.getByRole('button',{name:'Tạo hồ sơ',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('form.studio-form input[name=studio_name]')?.value==='Example Studio');assert.equal(await game.locator('[name=studio_name]').getAttribute('readonly'),'');assert.equal(await game.locator('[name=titolo]').inputValue(),'Game in progress');await game.getByRole('button',{name:'Gửi chờ duyệt'}).click();await page.getByText('Đã gửi hồ sơ chờ admin duyệt.').waitFor();assert.equal(submission.studio_name,'Example Studio');assert.equal(submission.titolo,'Game in progress');assert.equal(submission.studio_user_id,uid);
 }finally{await context?.close();await browser.close()}
});
