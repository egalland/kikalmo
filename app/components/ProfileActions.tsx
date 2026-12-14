'use client';
import {useContext} from 'react';
import useFriends,{FriendsContext,type FriendsController} from '../hooks/useFriends';
import {useAccount} from './AccountProvider';
import {FriendAction} from './RoomFriendButton';
import ReportControl from './ReportControl';

type Props={slug:string;name:string};
function Actions({slug,name,controller}:Props&{controller:FriendsController}){
 const player={id:slug,name};
 return <div className="profile-actions">
  <FriendAction room="" player={player} controller={controller}/>
  <ReportControl room="" player={player}/>
  {controller.error&&<span role="alert">{controller.error}</span>}
 </div>;
}
function StandaloneActions(props:Props){
 const {profile}=useAccount();
 const controller=useFriends(profile);
 return <Actions {...props} controller={controller}/>;
}
// Peeks stay in sync with the roster, including when rendered through a portal.
export default function ProfileActions(props:Props){
 const shared=useContext(FriendsContext);
 return shared?<Actions {...props} controller={shared}/>:<StandaloneActions {...props}/>;
}
