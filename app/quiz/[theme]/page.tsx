import {RoomPage,roomMetadata,type RoomProps} from '../../components/RoomPage';

export function generateMetadata(props:RoomProps){
 return roomMetadata(props,true);
}

export default function Page({params}:RoomProps){
 return <RoomPage params={params} quiz={true}/>;
}
