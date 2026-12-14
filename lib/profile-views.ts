import type {StatsMode} from './stats';

export type ProfileView='ecussons'|'vestiaire'|'parties'|'statistiques';
export const activityMode=(mode:unknown):StatsMode=>mode==='words'||mode==='quiz'?mode:'all';
export function profileView(view:unknown,personal:boolean):ProfileView{
 if(view==='parties'||view==='statistiques'||(view==='vestiaire'&&personal))return view;
 return 'ecussons';
}
export function profileLink(view:ProfileView,mode:StatsMode='all',identity=''){
 const query=new URLSearchParams(identity);
 if(view!=='ecussons')query.set('vue',view);
 if((view==='parties'||view==='statistiques')&&mode!=='all')query.set('mode',mode);
 return '/profil'+(query.size?'?'+query.toString():'');
}
