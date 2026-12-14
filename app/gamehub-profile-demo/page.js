import fs from 'node:fs';
import path from 'node:path';
import {extractGames} from '../../scripts/catalog-maintenance';
import {buildGamehubDemoCatalog} from '../../lib/gamehub-demo-catalog';
import ProfileDemo from './profile-demo';
// This public preview is not an account page. noindex is advisory, not access control.
export const metadata={title:'GameHub profile demo – Game9K',robots:{index:false,follow:false,nocache:true}};
// Static preview only. Build from the checked-in local catalogs, never IGDB.
// This is not an authoritative registry or a durable game identity.
export default function Page(){
 // Keep filesystem paths statically scoped. Joining a dynamic relative file
 // to the project root made Turbopack trace the entire checkout for this page.
 const root=process.cwd();
 const homepage=extractGames(fs.readFileSync(path.join(root,'index.html'),'utf8'));
 if(!homepage.length)throw Error('No games found in index.html');
 const names=fs.readdirSync(path.join(root,'src')).filter(name=>name.endsWith('.html')).sort();
 const categories=names.flatMap(name=>{
  const rows=extractGames(fs.readFileSync(path.join(root,'src',name),'utf8'));
  if(!rows.length)throw Error(`No games found in src/${name}`);
  return rows;
 });
 const games=buildGamehubDemoCatalog([...homepage,...categories]).map(({titolo,url})=>({titolo,url}));
 return <ProfileDemo games={games}/>;
}
