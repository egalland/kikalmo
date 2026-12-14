import {GameHome} from '../GameHome';
import {publicMetadata,QUIZ_TITLE,QUIZ_DESCRIPTION} from '../../lib/seo';

export const metadata=publicMetadata(QUIZ_TITLE,QUIZ_DESCRIPTION,'/quiz','quiz');

export default function Quiz(){
 return <GameHome initialQuiz/>;
}
