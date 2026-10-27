import {Check,X,Search,TriangleAlert,LoaderCircle,ArrowRight,Send} from 'lucide-react';
export type Feedback={kind:string;title:string;text:string};
const icons={correct:Check,incorrect:X,close:Search,error:TriangleAlert,sending:LoaderCircle,neutral:Send,idle:ArrowRight};
export default function GuessFeedback({feedback,fallback='Écris ta réponse puis valide.'}:{feedback:Feedback|null;fallback?:string}){
 const f=feedback||{kind:'idle',title:'À toi de jouer',text:fallback};
 const Icon=icons[f.kind as keyof typeof icons]||TriangleAlert;
 return <div className="guess-feedback" data-kind={f.kind} role="status" aria-live="polite" aria-atomic="true"><span className="guess-feedback-icon" aria-hidden="true"><Icon size={18} strokeWidth={2.5}/></span><div><strong>{f.title}</strong><span>{f.text}</span></div></div>;
}
