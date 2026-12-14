// On-demand public static data only. Keep these imports OUT of the initial
// catalog bundle. Module loading is cached by the runtime; no auth data/cache.
export async function loadGameDescriptions(lang){
 if(lang==='vi'){
  // English provenance is still needed when a Vietnamese translation is absent.
  const [vi,en]=await Promise.all([import('../data/descriptions-vi.json'),import('../data/descriptions-en.json')]);
  return {vi:vi.default,multilingual:{},en:en.default};
 }
 if(lang==='en')return {vi:{},multilingual:{},en:(await import('../data/descriptions-en.json')).default};
 const [multilingual,en]=await Promise.all([import('../data/descriptions-multilingual.json'),import('../data/descriptions-en.json')]);
 return {vi:{},multilingual:multilingual.default,en:en.default};
}
