'use client';
import dynamic from 'next/dynamic';
import ProgressiveStatus from './progressive-status';

// Catch ONLY the import rejection, not rendering/runtime errors of a mounted
// workspace. Remounting a live write flow could discard uncertain-write state.
function WorkspaceUnavailable(){
 return <section className="progressive-workspace progressive-workspace-error"><ProgressiveStatus failed onReload={()=>window.location.reload()}/></section>;
}
const StudioClient=dynamic(
 ()=>import('./studio-client').catch(()=>({default:WorkspaceUnavailable})),
 {ssr:false,loading:()=> <section className="progressive-workspace" aria-busy="true"><ProgressiveStatus/></section>}
);
export default function ProgressiveStudioClient(props){return <StudioClient {...props}/>}
