import {env} from 'cloudflare:workers';
import {handleMailleAvatar} from '../../../lib/maille-sharing';

export const dynamic='force-dynamic';
const handle=(req:Request)=>handleMailleAvatar(env.DB!,req);
export {handle as GET,handle as POST,handle as DELETE,handle as OPTIONS};
