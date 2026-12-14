import {GameHome} from '../page';
import {publicMetadata} from '../../lib/seo';
export const metadata=publicMetadata('QUIZKALMO — Quiz de culture générale en ligne','Rejoignez un salon QUIZKALMO en français. Jouez seul ou entre amis sur dix questions avec des images, des extraits musicaux et des associations.', '/quiz','quiz');
export default function Quiz(){return <GameHome initialQuiz/>;}
