import SiteHeader from './components/site-header';
import ProgressiveStatus from './components/progressive-status';

// Shared route-segment fallback. Ready layouts remain interactive; no timer,
// whole-app spinner gate, fake progress percentage or duplicate data request.
export default function Loading(){
 return <main className="route-loading"><SiteHeader/><section aria-busy="true"><ProgressiveStatus/><div className="route-loading-shapes" aria-hidden="true"><span/><span/><span/></div></section></main>;
}
