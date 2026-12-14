export const THEMES = [
 {id:'general',name:'Le grand mélange',label:'Généraliste',icon:'✳',description:'Tous les univers réunis, une surprise à chaque manche.',color:'#657c62'},
 {id:'cinema',name:'Salle obscure',label:'Cinéma',icon:'◉',description:'Les titres cultes passent au révélateur.',color:'#8a789e'},
 {id:'people',name:'Qui est-ce ?',label:'Personnalités',icon:'☺',description:'Des noms connus, méconnaissables.',color:'#b77f67'},
 {id:'world',name:'Autour du monde',label:'Voyage & lieux',icon:'◎',description:'Des destinations sans les voyelles.',color:'#5d8b8b'},
 {id:'animals',name:'Drôles de bêtes',label:'Animaux',icon:'♧',description:'Le bestiaire perd son latin.',color:'#a48a4c'},
 {id:'videogames',name:'À vos manettes',label:'Jeux vidéo',icon:'🎮',description:'Des consoles d’hier aux aventures d’aujourd’hui.',color:'#8070a6'},
 {id:'series',name:'Encore un épisode',label:'Séries & dessins animés',icon:'📺',description:'Séries cultes, dessins animés et anime.',color:'#b67558'},
 {id:'food',name:'À table !',label:'Cuisine & gourmandises',icon:'🍕',description:'Des plats et des douceurs à retrouver.',color:'#b18543'},
 {id:'music',name:'Sur la bonne piste',label:'Musique',icon:'🎵',description:'Artistes, groupes et noms qui résonnent.',color:'#9a6b83'},
 {id:'characters',name:'Têtes d’affiche',label:'Personnages cultes',icon:'🦸',description:'Les héros et les méchants changent de visage.',color:'#637e9a'},
 {id:'expressions',name:'Façon de parler',label:'Expressions françaises',icon:'💬',description:'Expressions imagées et proverbes à reconstituer.',color:'#9c8756'},
 {id:'objects',name:'Sous votre nez',label:'Objets du quotidien',icon:'🧦',description:'Ils vous entourent. Saurez-vous les reconnaître ?',color:'#6b8b7a'},
 {id:'myths',name:'Il était une légende',label:'Mythes & légendes',icon:'🐉',description:'Divinités, héros et créatures des récits anciens.',color:'#8c7692'},
];

export const QUIZ_THEMES = [{"id":"quiz-general","name":"Le grand mélange","label":"Général","icon":"✳","description":"Tous les thèmes, tous les formats.","color":"#63764e"},{"id":"quiz-general-qcm","name":"Quatre choix. À toi de jouer.","label":"Général · QCM","icon":"▦","description":"Culture générale, uniquement en QCM.","color":"#867293"},{"id":"quiz-general-rebus","name":"Ça se lit à voix haute.","label":"Général · Rébus","icon":"🧩","description":"Des images et des sons à assembler.","color":"#ad7b46"},{"id":"quiz-cinema","name":"Salle obscure","label":"Cinéma","icon":"◉","description":"Dix questions aux formats variés.","color":"#867293"},{"id":"quiz-people","name":"Qui est-ce ?","label":"Personnalités","icon":"☺","description":"Dix questions aux formats variés.","color":"#ab725b"},{"id":"quiz-world","name":"Autour du monde","label":"Voyage & lieux","icon":"◎","description":"Dix questions aux formats variés.","color":"#578181"},{"id":"quiz-animals","name":"Drôles de bêtes","label":"Animaux","icon":"♧","description":"Dix questions aux formats variés.","color":"#9c813e"},{"id":"quiz-videogames","name":"À vos manettes","label":"Jeux vidéo","icon":"🎮","description":"Dix questions aux formats variés.","color":"#7c68a0"},{"id":"quiz-series","name":"Encore un épisode","label":"Séries & dessins animés","icon":"📺","description":"Dix questions aux formats variés.","color":"#ae6f52"},{"id":"quiz-food","name":"À table !","label":"Cuisine & gourmandises","icon":"🍕","description":"Dix questions aux formats variés.","color":"#a87d34"},{"id":"quiz-music","name":"Sur la bonne piste","label":"Musique","icon":"♫","description":"Dix questions aux formats variés.","color":"#986680"},{"id":"quiz-characters","name":"Têtes d’affiche","label":"Personnages cultes","icon":"☆","description":"Dix questions aux formats variés.","color":"#587a98"},{"id":"quiz-expressions","name":"Façon de parler","label":"Expressions françaises","icon":"“ ”","description":"Dix questions aux formats variés.","color":"#947d4a"},{"id":"quiz-objects","name":"Sous votre nez","label":"Objets du quotidien","icon":"✂","description":"Dix questions aux formats variés.","color":"#648472"},{"id":"quiz-myths","name":"Il était une légende","label":"Mythes & légendes","icon":"🐉","description":"Dix questions aux formats variés.","color":"#876b8b"},{"id":"quiz-science","name":"La tête dans les étoiles","label":"Sciences & nature","icon":"⚛","description":"Dix questions aux formats variés.","color":"#547d82"}];
THEMES.push(...QUIZ_THEMES);

export const CHRISTMAS_ROOMS = [
 {id:'noel',name:'Les mots du réveillon',label:'Noël',icon:'🎄',description:'Des mots de fête à reconstituer, toutes catégories confondues.',color:'#a2344b'},
 {id:'quiz-noel',name:'Le grand quiz du réveillon',label:'Noël',icon:'🎄',description:'Films, musique, traditions et gourmandises de fête.',color:'#a2344b'},
];
export const isChristmasRoom=(id:string)=>id==='noel'||id==='quiz-noel';
THEMES.splice(1,0,CHRISTMAS_ROOMS[0]);
THEMES.splice(THEMES.findIndex(room=>room.id==='quiz-general-rebus')+1,0,CHRISTMAS_ROOMS[1]);

// Stable public addresses. Invitations still use the live ?room= ID.
const slugs:Record<string,string>={
 general:'generaliste', 'general-qcm':'qcm', 'general-rebus':'rebus',
 cinema:'cinema', people:'personnalites', world:'voyage-et-lieux', animals:'animaux',
 videogames:'jeux-video', series:'series-et-dessins-animes', food:'cuisine',
 music:'musique', characters:'personnages-cultes', expressions:'expressions-francaises',
 objects:'objets-du-quotidien', myths:'mythes-et-legendes', science:'sciences-et-nature',
};
export function roomPath(id:string) {
 const quiz=id.startsWith('quiz-');
 const slug=slugs[id.replace(/^quiz-/,'')];
 return slug ? (quiz?'/quiz/':'/salons/')+slug : undefined;
}
export const publicRooms=THEMES.filter(t=>!isChristmasRoom(t.id)&&roomPath(t.id));
