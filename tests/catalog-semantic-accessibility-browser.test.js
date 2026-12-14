'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const endpoint=process.env.GAMEHUB_DEMO_TEST_URL,executable=process.env.FAMILY_TEST_CHROMIUM;
const locales=Object.keys(require('../data/translations.json'));
const enabled=Boolean(endpoint&&executable);
async function browserSession(){
 const url=new URL(endpoint);assert.equal(url.protocol,'http:');assert.equal(url.hostname,'127.0.0.1');assert.equal(url.pathname,'/');
 const {chromium}=require('playwright-core');
 const browser=await chromium.launch({executablePath:executable,headless:true,args:['--no-sandbox']});
 return {browser,origin:url.origin};
}
async function localPage(browser,origin,width=360,height=640){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
 await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const page=await context.newPage();return {context,page};
}

test('catalog shelves expose named groups without adding duplicate region landmarks in twelve locales',{skip:!enabled,timeout:60000},async()=>{
 const {browser,origin}=await browserSession();
 try{const {context,page}=await localPage(browser,origin);await page.goto(origin);await page.waitForLoadState('networkidle');
  for(const lang of locales){await page.locator('header select').selectOption(lang);await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
   const shelves=await page.locator('.category-scroll').evaluateAll(els=>els.map(el=>({role:el.getAttribute('role'),label:el.getAttribute('aria-label'),tabIndex:el.tabIndex})));
   assert.ok(shelves.length>0);assert.ok(shelves.every(s=>s.role==='group'&&s.label?.trim()&&s.tabIndex===0),lang);
   assert.equal(await page.locator('.category-scroll[role=region]').count(),0);
  }
  await context.close();
 }finally{await browser.close()}
});

test('game description is reachable by keyboard and long desktop text can be scrolled without pointer input',{skip:!enabled,timeout:60000},async()=>{
 const {browser,origin}=await browserSession();
 try{const {context,page}=await localPage(browser,origin,1024,600);await page.goto(origin);await page.waitForLoadState('networkidle');await page.locator('.game-card').first().click();
  const dialog=page.getByRole('dialog');await dialog.locator('.progressive-status').waitFor({state:'detached'});
  await page.keyboard.press('Tab');const description=dialog.locator('.game-description');assert.equal(await description.evaluate(el=>document.activeElement===el),true);
  // Synthetic long content tests the existing scroll geometry, not a claim
  // that this text is a real catalog entry or a production translation.
  await description.evaluate(el=>{el.textContent=Array(100).fill('A long fictional description for keyboard scrolling.').join(' ')});
  const scrollable=await description.evaluate(el=>el.scrollHeight>el.clientHeight);assert.equal(scrollable,true);
  await page.keyboard.press('End');await page.waitForFunction(()=>document.querySelector('.game-description').scrollTop>0);
  assert.equal(await description.evaluate(el=>document.activeElement===el),true);
  await page.keyboard.press('Tab');assert.equal(await dialog.locator('.play').evaluate(el=>document.activeElement===el),true);
  await page.keyboard.press('Tab');assert.equal(await dialog.locator('.close').evaluate(el=>document.activeElement===el),true);
  await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});await context.close();
 }finally{await browser.close()}
});

test('profile preview mode buttons are a named group, not an incomplete tablist',{skip:!enabled,timeout:60000},async()=>{
 const {browser,origin}=await browserSession();
 try{const {context,page}=await localPage(browser,origin);await page.goto(origin+'/gamehub-profile-demo/');await page.waitForLoadState('networkidle');
  const group=page.locator('.hub-tabs');assert.equal(await group.getAttribute('role'),'group');assert.ok((await group.getAttribute('aria-label')).trim());
  assert.equal(await group.getByRole('button',{pressed:true}).count(),1);await group.getByRole('button').nth(1).click();assert.equal(await group.getByRole('button',{pressed:true}).count(),1);
  assert.equal(await group.getByRole('tab').count(),0);await context.close();
 }finally{await browser.close()}
});

test('fictional review star graphics retain their numeric accessible names on all preview surfaces',{skip:!enabled,timeout:60000},async()=>{
 const {browser,origin}=await browserSession();
 try{const {context,page}=await localPage(browser,origin);await page.goto(origin+'/gamehub-profile-demo/');await page.waitForLoadState('networkidle');
  await page.locator('.hub-controls button').click();const form=page.locator('section.hub-form');
  await form.locator('input').fill('Cute Tiles Mahjong');await form.locator('select').nth(0).selectOption({label:'Cute Tiles Mahjong'});await form.locator('select').nth(2).selectOption('4');await form.locator('button[type=submit]').click();
  assert.equal(await page.locator('.hub-card').getByRole('img',{name:'4 / 5',exact:true}).count(),1);
  await page.locator('.hub-tabs button').last().click();assert.equal(await page.locator('.hub-reviews').getByRole('img',{name:'4 / 5',exact:true}).count(),1);
  await page.locator('.hub-top-actions button').first().click();assert.equal(await page.locator('.hub-visitor-reviews').getByRole('img',{name:'4 / 5',exact:true}).count(),1);
  await page.locator('.hub-preview-top>button').click();await page.locator('.hub-top-actions button').nth(1).click();await page.locator('.hub-game-picker input').fill('Cute Tiles Mahjong');await page.locator('.hub-game-picker select').selectOption({label:'Cute Tiles Mahjong'});
  assert.equal(await page.locator('.hub-game-summary').getByRole('img',{name:'4 / 5',exact:true}).count(),1);await context.close();
 }finally{await browser.close()}
});
