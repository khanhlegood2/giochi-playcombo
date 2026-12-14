'use client';
import dynamic from 'next/dynamic';
import ProgressiveStatus from './progressive-status';
// The static route header/hero arrives first. Keep the browser/session-heavy
// workspace in its own chunk. Its existing auth/write/navigation guards remain
// inside the unchanged implementation; never substitute this fallback for auth.
const StudioClient=dynamic(()=>import('./studio-client'),{ssr:false,loading:()=> <section className="progressive-workspace" aria-busy="true"><ProgressiveStatus/></section>});
export default function ProgressiveStudioClient(props){return <StudioClient {...props}/>}
