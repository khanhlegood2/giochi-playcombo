import {notFound} from 'next/navigation';
import RecommendationDemo from './recommendation-demo';
export const dynamic='force-dynamic';
export const metadata={title:'Gợi ý mẫu · Game9K'};
export default function Page(){
 if(process.env.NODE_ENV!=='development'||process.env.VERCEL_ENV==='production'||process.env.FAMILY_PROGRESS_DEMO!=='1')notFound();
 return <RecommendationDemo />;
}
