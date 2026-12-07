import {env} from 'cloudflare:workers';
import type {Metadata} from 'next';
import {giftContents} from '../../lib/gifts';
import {isGiftReference} from '../../lib/gift-links';
import {COSMETICS} from '../../lib/cosmetics';
import {publicMetadata} from '../../lib/seo';
import GiftPage from './GiftPage';

type Props={searchParams:Promise<{carte?:string|string[]}>};
export const dynamic='force-dynamic';

export async function generateMetadata({searchParams}:Props):Promise<Metadata>{
 const {carte}=await searchParams;
 const id=isGiftReference(carte)?carte:undefined;
 const reward=id&&env.DB?await giftContents(env.DB,{id}).catch(()=>null):null;
 const description=reward?[
  reward.room?reward.room.toLocaleString('fr-FR')+' pièces de laine':'',
  reward.daily?reward.daily.toLocaleString('fr-FR')+' étoiles de laine':'',
  ...reward.skins.slice(0,3).map(id=>COSMETICS.find(item=>item.id===id)?.name),
  reward.skins.length>3?'+'+(reward.skins.length-3)+' cosmétiques':'',
 ].filter(Boolean).join(' · '):'Ouvrez votre carte cadeau et confirmez son utilisation pour recevoir vos récompenses dans Kikalmo.';
 return {
  ...publicMetadata('Une carte cadeau Kikalmo',description,id?'/cadeau?carte='+id:'/cadeau','gift'),
  robots:{index:false,follow:true},
 };
}

export default async function Page({searchParams}:Props){
 const {carte}=await searchParams;
 return <GiftPage cardId={isGiftReference(carte)?carte:undefined}/>;
}
