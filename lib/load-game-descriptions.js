// On-demand public static data only. Keep these imports OUT of the initial
// catalog bundle. Module loading is cached by the runtime; no auth data/cache.
export async function loadGameDescriptions(lang){
 if(lang==='vi')return {vi:(await import('../data/descriptions-vi.json')).default,multilingual:{},en:{}};
 if(lang==='en')return {vi:{},multilingual:{},en:(await import('../data/descriptions-en.json')).default};
 const [multilingual,en]=await Promise.all([import('../data/descriptions-multilingual.json'),import('../data/descriptions-en.json')]);
 return {vi:{},multilingual:multilingual.default,en:en.default};
}
