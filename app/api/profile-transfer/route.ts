import {env} from 'cloudflare:workers';
import {transferProfile} from '../../../lib/profile-transfer-server';

export const dynamic = 'force-dynamic';
export function POST(req: Request) {
  return transferProfile(req, env);
}
