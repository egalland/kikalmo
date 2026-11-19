export type Currency='room'|'daily';
export const CURRENCY_LABELS={room:'Pièces de laine',daily:'Étoiles de laine'};
export const HALLOWEEN={id:'halloween-2026',name:'Les mailles d’Halloween',startsAt:Date.parse('2026-10-23T00:00:00+02:00'),endsAt:Date.parse('2026-11-08T00:00:00+01:00'),endLabel:'7 novembre inclus · heure de Paris'} as const;
export const CHRISTMAS={id:'christmas-2026',name:'Noël',startsAt:Date.parse('2026-11-15T00:00:00+01:00'),endsAt:Date.parse('2027-01-07T00:00:00+01:00'),endLabel:'6 janvier inclus · heure de Paris'} as const;
export const ANONYMOUS={id:'anonymous-5-novembre',name:'5 novembre',endLabel:'Chaque 5 novembre uniquement · jusqu’à minuit, heure de Paris'} as const;
export const ANONYMOUS_MASK_ID=94;
export const MASK_IDS=[94,95,96] as const;
const parisEventDate=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',month:'2-digit',day:'2-digit'});
export function anonymousActive(now=Date.now()){return Number.isFinite(now)&&parisEventDate.format(new Date(now))==='05/11';}
export const CHRISTMAS_IDS=Array.from({length:30},(_,i)=>50+i);
export const SEASONAL_IDS=[39,40,41,42,43,44,45,46,47,48,49] as const;
export function isSeasonal(id:number){return id===ANONYMOUS_MASK_ID||(SEASONAL_IDS as readonly number[]).includes(id)||CHRISTMAS_IDS.includes(id);}
export function itemSeason(id:number){return id===ANONYMOUS_MASK_ID?ANONYMOUS:CHRISTMAS_IDS.includes(id)?CHRISTMAS:(SEASONAL_IDS as readonly number[]).includes(id)?HALLOWEEN:undefined;}
export function availableItem(id:number,now=Date.now()){if(id===ANONYMOUS_MASK_ID)return anonymousActive(now);const season=itemSeason(id);return !season||'endsAt' in season&&now<season.endsAt&&now>=season.startsAt;}
export function christmasActive(now=Date.now()){return now>=CHRISTMAS.startsAt&&now<CHRISTMAS.endsAt;}
export function logoSeason(now=Date.now()){
 if(anonymousActive(now))return 'anonymous';
 if(christmasActive(now))return 'christmas';
 if(now>=HALLOWEEN.startsAt&&now<HALLOWEEN.endsAt)return 'halloween';
 return 'normal';
}
export function eventRemaining(now=Date.now()){return Math.max(0,Math.ceil((HALLOWEEN.endsAt-now)/86400000));}
export const COSMETICS=[
 {id:1,name:'Béret framboise',kind:'beret',color:'#c74969',currency:'room',price:8},
 {id:2,name:'Béret océan',kind:'beret',color:'#247c95',currency:'room',price:10},
 {id:3,name:'Bonnet pistache',kind:'beanie',color:'#91b85c',currency:'room',price:10},
 {id:4,name:'Bonnet myrtille',kind:'beanie',color:'#7957a8',currency:'room',price:12},
 {id:5,name:'Haut-de-forme',kind:'top',color:'#39405b',currency:'room',price:16},
 {id:6,name:'Chapeau caramel',kind:'top',color:'#b07647',currency:'room',price:16},
 {id:7,name:'Petit pirate',kind:'pirate',color:'#354049',currency:'room',price:20},
 {id:8,name:'Pirate rubis',kind:'pirate',color:'#9a3b50',currency:'room',price:24},
 {id:9,name:'Antenne cosmique',kind:'antenna',color:'#60b9c3',currency:'room',price:20},
 {id:10,name:'Antenne acidulée',kind:'antenna',color:'#b7cc5b',currency:'room',price:24},
 {id:11,name:'Casque studio',kind:'headphones',color:'#df7e4f',currency:'room',price:28},
 {id:12,name:'Casque nocturne',kind:'headphones',color:'#717ac5',currency:'room',price:32},
 {id:13,name:'Étoile de feutre',kind:'star',color:'#f2b84b',currency:'room',price:28},
 {id:14,name:'Cœur cousu',kind:'heart',color:'#dc6089',currency:'room',price:32},
 {id:15,name:'Nœud papillon',kind:'bow',color:'#c04d65',currency:'room',price:36},
 {id:16,name:'Nœud céladon',kind:'bow',color:'#53a59b',currency:'room',price:40},
 {id:17,name:'Couronne solaire',kind:'crown',color:'#e7ad35',currency:'daily',price:3},
 {id:18,name:'Couronne lunaire',kind:'crown',color:'#a5b4d8',currency:'daily',price:5},
 {id:19,name:'Halo des idées',kind:'halo',color:'#efd264',currency:'daily',price:5},
 {id:20,name:'Halo boréal',kind:'halo',color:'#81d7c6',currency:'daily',price:8},
 {id:21,name:'Mage des mots',kind:'wizard',color:'#7a64b0',currency:'daily',price:8},
 {id:22,name:'Mage des étoiles',kind:'wizard',color:'#3b829c',currency:'daily',price:12},
 {id:23,name:'Constellation',kind:'sparkles',color:'#e5be64',currency:'daily',price:15},
 {id:24,name:'Aurore de feutre',kind:'sparkles',color:'#b790da',currency:'daily',price:20},
 {id:25,name:'Cosmonaute rétro',kind:'costume',asset:'space',color:'#ed8950',currency:'room',price:60},
 {id:26,name:'Scaphandrier des abysses',kind:'costume',asset:'diver',color:'#b56f49',currency:'room',price:100},
 {id:27,name:'Dragon de mousse',kind:'costume',asset:'dragon',color:'#829951',currency:'room',price:160},
 {id:28,name:'Robot de laine',kind:'costume',asset:'robot',color:'#a297ca',currency:'room',price:240},
 {id:29,name:'Chevalier comète',kind:'costume',asset:'knight',color:'#56618f',currency:'daily',price:15},
 {id:30,name:'Axolotl des rêves',kind:'costume',asset:'axolotl',color:'#e9a8bd',currency:'daily',price:25},
 {id:31,name:'Gardien champignon',kind:'costume',asset:'mushroom',color:'#b94c4c',currency:'daily',price:35},
 {id:32,name:'Pilote des tempêtes',kind:'costume',asset:'pilot',color:'#d7ac48',currency:'daily',price:45},
 {id:33,name:'Afro chocolat',kind:'premiumHair',asset:'afro',color:'#684a36',currency:'room',price:60},
 {id:34,name:'Tresses violettes',kind:'premiumHair',asset:'braids',color:'#9660bb',currency:'room',price:75},
 {id:35,name:'Afro argenté',kind:'premiumHair',asset:'afro',color:'#d2d0dd',currency:'daily',price:12},
 {id:36,name:'Regards lagon',kind:'premiumEyes',color:'#278ca2',currency:'room',price:45},
 {id:37,name:'Regards améthyste',kind:'premiumEyes',color:'#9660bb',currency:'daily',price:10},
 {id:38,name:'Regards émeraude',kind:'premiumEyes',color:'#368e65',currency:'room',price:65},
 {id:39,name:'Citrouille des veillées',kind:'costume',asset:'pumpkin',color:'#cd7137',currency:'room',price:60},
 {id:40,name:'Fantôme en cachemire',kind:'costume',asset:'ghost',color:'#eee6d1',currency:'room',price:80},
 {id:41,name:'Chauve-souris de minuit',kind:'costume',asset:'bat',color:'#54415f',currency:'daily',price:8},
 {id:42,name:'Sorcière cannelle',kind:'witch',color:'#53405f',currency:'room',price:18},
 {id:43,name:'Nœud chauve-souris',kind:'batbow',color:'#654d78',currency:'room',price:12},
 {id:44,name:'Citrouille cousue',kind:'pumpkinpin',color:'#d87838',currency:'room',price:8},
 {id:45,name:'Sorcière des brumes',kind:'witch',color:'#5f927d',currency:'daily',price:3},
 {id:46,name:'Citrouille enchantée',kind:'pumpkinpin',color:'#a47cbd',currency:'daily',price:1},
 {id:47,name:'Luciole d’automne',kind:'sparkles',color:'#e9ad54',currency:'daily',price:2},
 {id:48,name:'Maille citrouille',kind:'fabric',color:'#dc8c45',currency:'room',price:20},
 {id:49,name:'Maille nuit étoilée',kind:'fabric',color:'#75628f',currency:'daily',price:2},
 {id:50,name:"Père Noël en cachemire",kind:'costume',asset:'santabust',color:'#b73b40',currency:'room',price:70},
 {id:51,name:"Lutin de l’atelier",kind:'costume',asset:'elfbust',color:'#376d50',currency:'room',price:60},
 {id:52,name:"Renne des forêts",kind:'costume',asset:'reindeerbust',color:'#a16c47',currency:'room',price:65},
 {id:53,name:"Bonhomme de neige",kind:'costume',asset:'snowmanbust',color:'#eee9dc',currency:'room',price:60},
 {id:54,name:"Biscuit de pain d’épices",kind:'costume',asset:'gingerbreadbust',color:'#ae783e',currency:'room',price:55},
 {id:55,name:"Sapin des veillées",kind:'costume',asset:'firbust',color:'#34684d',currency:'daily',price:8},
 {id:56,name:"Pingouin des banquises",kind:'costume',asset:'penguinbust',color:'#344957',currency:'room',price:75},
 {id:57,name:"Casse-noisette royal",kind:'costume',asset:'nutcrackerbust',color:'#a33c45',currency:'daily',price:10},
 {id:58,name:"Bonnet du Père Noël",kind:'santahat',color:'#b73b40',currency:'room',price:12},
 {id:59,name:"Bonnet de Mère Noël",kind:'santahat',color:'#86475c',currency:'room',price:12},
 {id:60,name:"Chapeau du petit lutin",kind:'elfhat',color:'#376d50',currency:'room',price:15},
 {id:61,name:"Bois de renne",kind:'antlers',color:'#a16c47',currency:'room',price:18},
 {id:62,name:"Bonnet chocolat chaud",kind:'beanie',color:'#9c5a3e',currency:'room',price:10},
 {id:63,name:"Bonnet de givre",kind:'beanie',color:'#91bfcf',currency:'room',price:10},
 {id:64,name:"Couronne des réveillons",kind:'crown',color:'#e7ad35',currency:'daily',price:3},
 {id:65,name:"Haut-de-forme enneigé",kind:'top',color:'#344957',currency:'room',price:16},
 {id:66,name:"Flocon de feutre",kind:'snowflake',color:'#a7d4df',currency:'room',price:8},
 {id:67,name:"Sucre d’orge cousu",kind:'candycane',color:'#b73b40',currency:'room',price:8},
 {id:68,name:"Petit cadeau de laine",kind:'gift',color:'#caa14a',currency:'room',price:8},
 {id:69,name:"Nœud du réveillon",kind:'bow',color:'#376d50',currency:'room',price:10},
 {id:70,name:"Cœur au coin du feu",kind:'heart',color:'#b73b40',currency:'room',price:8},
 {id:71,name:"Étoile du sapin",kind:'star',color:'#e7ad35',currency:'daily',price:1},
 {id:72,name:"Poussière de neige",kind:'snowfall',color:'#b6e3e8',currency:'daily',price:2},
 {id:73,name:"Lumières de Noël",kind:'sparkles',color:'#e7ad35',currency:'daily',price:2},
 {id:74,name:"Maille jacquard rouge",kind:'fabric',color:'#a63e45',currency:'room',price:15},
 {id:75,name:"Maille sapin",kind:'fabric',color:'#376d50',currency:'room',price:15},
 {id:76,name:"Maille sucre d’orge",kind:'fabric',color:'#cb6569',currency:'room',price:15},
 {id:77,name:"Maille nuit polaire",kind:'fabric',color:'#375774',currency:'daily',price:2},
 {id:78,name:"Maille pain d’épices",kind:'fabric',color:'#ab754a',currency:'room',price:15},
 {id:79,name:"Maille neige dorée",kind:'fabric',color:'#b49a60',currency:'daily',price:2},

 {id:80,name:'Visage mochi',kind:'premiumFace',color:'#edb87e',currency:'room',price:160},
 {id:81,name:'Visage longiligne',kind:'premiumFace',color:'#b7c6d8',currency:'room',price:220},
 {id:82,name:'Visage poire généreuse',kind:'premiumFace',color:'#a7bc79',currency:'room',price:280},
 {id:83,name:'Visage carré sculpté',kind:'premiumFace',color:'#d0a5c0',currency:'daily',price:35},
 {id:90,name:'Phénix solaire',kind:'costume',asset:'phoenix',color:'#e39738',currency:'room',price:900},
 {id:91,name:'Dragon astral',kind:'costume',asset:'astral',color:'#8074d9',currency:'daily',price:90},
 {id:93,name:'Rune, renard mage malicieux',kind:'costume',asset:'foxmage',color:'#2daeb9',currency:'room',price:0},
 {id:92,name:'Souverain des aurores',kind:'costume',asset:'aurora',color:'#6ccab7',currency:'daily',price:120},
 {id:94,name:'Masque Anonymous en laine',kind:'anonymous',color:'#f3e7cc',currency:'room',price:10},
 {id:95,name:'Masque Fsociety en laine',kind:'fsociety',color:'#f3e7cc',currency:'room',price:500},
 {id:96,name:'Masque Dark Army en laine',kind:'darkarmy',color:'#bb2d31',currency:'room',price:500},
 {id:97,name:'Émir des dunes',kind:'costume',asset:'desertemir',color:'#b38b3f',currency:'room',price:300},
 {id:98,name:'Officier des sables',kind:'costume',asset:'desertofficer',color:'#ad8c61',currency:'room',price:180},
 {id:99,name:'Nomade du désert',kind:'costume',asset:'desertnomad',color:'#c4a16e',currency:'room',price:120},
] as const;
export type Wallet={room:number;daily:number;owned:number[];serverNow?:number;catalogue?:CatalogueSettings;accountConnected?:boolean};

export const ULTIMATE_IDS:number[]=[90,91,92,93];
export const COSMETIC_DETAILS:Record<number,{title:string;description:string;effect?:string}>={
 97:{title:'Les étoffes du désert',description:'Keffieh ivoire, cape noire aux broderies dorées, cordons tressés et ornements en feutrine. Une tenue de prestige aux couleurs des dunes.'},
 98:{title:'Les étoffes du désert',description:'Casquette et uniforme kaki en laine, boutons dorés, bandoulière brune et petite sacoche cousue.'},
 99:{title:'Les étoffes du désert',description:'Étoffes sable patinées, écharpe tissée, carte roulée et gourde en feutrine pour les grandes traversées.'},
 94:{title:'Édition du 5 novembre',description:'Masque intégral Guy Fawkes en laine ivoire, sourcils noirs, moustache cousue et joues roses. À acheter chaque 5 novembre ; à garder et porter toute l’année.'},
 95:{title:'Mr. Robot · Fsociety',description:'Masque intégral Fsociety en laine, sourcils froncés, grosse moustache blanche et menton sans barbe. Disponible toute l’année.'},
 96:{title:'Mr. Robot · Dark Army',description:'Masque intégral Dark Army en laine rouge sombre et noire, regard furieux, oreilles marquées, cornes et dents ivoire. Disponible toute l’année.'},
 80:{title:'Forme de collection',description:'Joues très rondes et silhouette douce, plus large et plus courte.'},
 81:{title:'Forme de collection',description:'Profil étiré, joues fines et grand front. Une silhouette élancée.'},
 82:{title:'Forme de collection',description:'Joues généreuses et menton en poire, avec une base plus ample.'},
 83:{title:'Forme de collection',description:'Mâchoire large, visage compact et angles arrondis bien marqués.'},
 93:{title:'Personnel · Renard mage',description:'Capuche de renard roux, chapeau turquoise, broderies dorées et petit grimoire en laine.',effect:'Léger balancement de la cape, runes lumineuses sur le chapeau et les broderies, et gemmes scintillantes.'},
 90:{title:'Ultime · Feu solaire',description:'Plumes de laine écarlates, fil d’or, ailes sculptées et cœur d’ambre.',effect:'Reflets dorés sur les plumes et broderies, éclats sur les ornements et mouvement de respiration. La brillance s’intensifie à la victoire.'},
 91:{title:'Ultime · Ciel vivant',description:'Écailles indigo, cornes dorées, cristaux violets et broderies d’argent.',effect:'Reflets violets sur les écailles, cristaux scintillants et léger balancement de la tenue. La brillance s’intensifie à la victoire.'},
 92:{title:'Ultime · Aurore royale',description:'Couronne de cristal, manteau en laine bleu nuit et gemmes boréales.',effect:'Reflets nacrés sur le manteau, éclats menthe sur les broderies et mouvement souple du drapé. La brillance s’intensifie à la victoire.'},
};

export type ItemSettings={price:number;currency:Currency;mode:'shop'|'coupon';message:string};
export type CatalogueSettings=Record<number,ItemSettings>;
export function catalogue(wallet?:{catalogue?:CatalogueSettings}|null){return COSMETICS.map(item=>({...item,price:wallet?.catalogue?.[item.id]?.price??item.price,currency:wallet?.catalogue?.[item.id]?.currency??item.currency,mode:item.id===93?'coupon' as const:wallet?.catalogue?.[item.id]?.mode??'shop' as ItemSettings['mode'],message:wallet?.catalogue?.[item.id]?.message??(item.id===93?'Création personnelle réservée à son propriétaire. Aucun code public.':'')}));}
