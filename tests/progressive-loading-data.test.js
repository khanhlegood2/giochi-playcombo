'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {translatedGameDescription,sourceDescriptionLanguage}=require('../lib/game-description');
// Evaluate only this repository's authored import dispatcher with deterministic
// synthetic modules. No VM execution of network content or downloaded scripts.
function loader(imports){const code=fs.readFileSync('lib/load-game-descriptions.js','utf8').replace('export async function','async function').replace(/import\(/g,'load(');const context=vm.createContext({load:imports});return vm.runInContext(code+';loadGameDescriptions',context)}
const game={url:'https://example.test/game',desc:'An English source.'};
const english={[game.url]:{source:game.desc,en:game.desc,sourceLanguage:'en'}};
test('Vietnamese fallback preserves validated English provenance without initial static imports',async()=>{
 const calls=[],load=loader(async name=>{calls.push(name);return {default:name.includes('-en.')?english:{}}});const data=await load('vi');assert.equal(calls.length,2);assert.equal(translatedGameDescription(game,'vi',data.vi,data.multilingual,data.en),null);assert.equal(sourceDescriptionLanguage(game,data.en),'en');assert.equal(sourceDescriptionLanguage({...game,desc:'Changed'},data.en),undefined);
});
test('locale import dispatcher loads only required public datasets, concurrently',async()=>{
 for(const [lang,count] of [['vi',2],['en',1],['fr',2],['ar',2]]){const pending=[],load=loader(name=>new Promise(resolve=>pending.push({name,resolve})));const loading=load(lang);assert.equal(pending.length,count);assert.ok(pending.some(x=>x.name.includes('-en.')));if(lang==='vi')assert.ok(pending.some(x=>x.name.includes('-vi.')));else if(lang!=='en')assert.ok(pending.some(x=>x.name.includes('-multilingual.')));pending.forEach(p=>p.resolve({default:{}}));await loading}
});
test('import failures reject rather than assert a missing translation or cache private data',async()=>{
 let calls=0;const failure=new Error('chunk unavailable'),load=loader(async()=>{calls++;throw failure});await assert.rejects(load('fr'),e=>e===failure);assert.equal(calls,2);await assert.rejects(load('fr'),e=>e===failure);assert.equal(calls,4);
});
