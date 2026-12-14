export default function QuizWoolArt({id,eager=false}:{id:string;eager?:boolean}){
 return <img src={`/branding/quiz-wool/${id}.webp`} alt="" width={192} height={192} loading={eager?'eager':'lazy'} decoding="async"/>;
}
