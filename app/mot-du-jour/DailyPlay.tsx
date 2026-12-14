'use client';

import {useRouter} from 'next/navigation';
import {useAccount} from '../components/AccountProvider';
import DailyWord from '../components/DailyWord';
import useGameViewport from '../hooks/useGameViewport';

export default function DailyPlay(){
  const router=useRouter();
  const {profile}=useAccount();
  useGameViewport('');
  return <DailyWord profile={profile} onProfile={()=>router.push('/profil')}/>;
}
