import { readFileSync } from 'node:fs';
import { relationSets } from './quiz-relations.mjs';

const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
const clues = read('lib/question-clues.json');
const sourceUrls = read('lib/question-clue-sources.json');
const accessible = new Set(read('data/accessible-selection.json').indexes);
const norm = text => text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]/g, '');
const words = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[a-z0-9]{3,}/g) || [];
const upper = s => s.charAt(0).toLocaleUpperCase('fr') + s.slice(1);
const wiki = title => 'https://fr.wikipedia.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'));
const seed = text => [...text].reduce((value, ch) => Math.imul(value ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
function permutation(list, key) {
  const out = [...list];
  let state = seed(key);
  for (let i = out.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const shortTitles = {
  cinema:'De quel film s’agit-il ?', people:'Qui est-ce ?', world:'Quel est ce lieu ?', animals:'Quel est cet animal ?',
  videogames:'Quel est ce jeu ?', series:'Quelle est cette série ?', food:'Quelle est cette spécialité ?',
  music:'Qui ou quoi correspond à cet indice ?', characters:'Qui est ce personnage ?', expressions:'Quelle expression convient ?',
  objects:'De quoi s’agit-il ?', myths:'De qui ou de quoi s’agit-il ?', science:'À quoi correspond cet indice ?',
};
const countries = [
  ['France','français'],['Italie','italien'],['Espagne','espagnol'],['Portugal','portugais'],['Belgique','belge'],
  ['Allemagne','allemand'],['Autriche','autrichien'],['Royaume-Uni','britannique'],['Irlande','irlandais'],['Pays-Bas','néerlandais'],
  ['Suisse','suisse'],['Norvège','norvégien'],['Suède','suédois'],['Finlande','finlandais'],['Pologne','polonais'],
  ['Danemark','danois'],['Roumanie','roumain'],['Grèce','grec'],['Russie','russe'],['Canada','canadien'],
  ['États-Unis','américain'],['Mexique','mexicain'],['Japon','japonais'],['Brésil','brésilien'],['Inde','indien'],
  ['Australie','australien'],['Chine','chinois'],['Corée du Sud','sud-coréen'],['Argentine','argentin'],
];
const countryAlternatives = countries.map(([country]) => country);
const nationalities = Object.fromEntries(countryAlternatives.map((country,index)=>[country,[
  'Française','Italienne','Espagnole','Portugaise','Belge','Allemande','Autrichienne','Britannique','Irlandaise','Néerlandaise','Suisse','Norvégienne','Suédoise','Finlandaise','Polonaise','Danoise','Roumaine','Grecque','Russe','Canadienne','Américaine','Mexicaine','Japonaise','Brésilienne','Indienne','Australienne','Chinoise','Sud-coréenne','Argentine',
][index]]));
const compositeNationality = /(?:franco|anglo|américano|britannico|canado|austro|italo|belgo|germano|hispano|nippo|russo|afro|sino|indo|australo|suédo)-/iu;
function soleCountry(desc) {
  if (compositeNationality.test(desc)) return null;
  const found = countries.filter(([,adjective]) => new RegExp('(?<![\\p{L}-])' + adjective + '(?:ne|que|que?s|e|es|s)?(?![\\p{L}-])', 'iu').test(desc));
  return found.length === 1 ? found[0][0] : null;
}

const traditions = [
  ['grecque',/mythologie grecque|(?:dieu|héros|titan|géant) grec\b|déesse grecque/iu],['romaine',/mythologie romaine|(?:dieu|héros) romain\b|déesse romaine/iu],
  ['égyptienne',/mythologie égyptienne|(?:dieu|héros) égyptien\b|déesse égyptienne/iu],['nordique',/mythologie nordique|(?:dieu|déesse) nordique/iu],
  ['aztèque',/mythologie aztèque|(?:dieu|déesse) aztèque|chez les Aztèques/iu],['japonaise',/mythologie japonaise|folklore japonais|légende japonaise/iu],
  ['hindoue',/mythologie hindoue|(?:dieu|déesse|divinité) hindou/iu],['celtique',/mythologie celtique|(?:dieu|déesse) celte/iu],
  ['chinoise',/mythologie chinoise|folklore chinois/iu],['mésopotamienne',/mythologie mésopotamienne|mythologie babylonienne/iu],
];
const universes = [
  ['Marvel',/Marvel (?:Comics|de la maison)|univers Marvel/i],['DC Comics',/DC Comics|univers DC\b/i],
  ['Star Wars',/Star Wars|guerre des étoiles/i],['Star Trek',/Star Trek/i],['Harry Potter',/Harry Potter|Poudlard/iu],
  ['Dragon Ball',/Dragon Ball/i],['Naruto',/\bNaruto\b/i],['One Piece',/One Piece/i],['Les Simpson',/Les Simpson/i],
  ['Doctor Who',/Doctor Who/i],['Pokémon',/Pokémon/iu],['Le Seigneur des anneaux',/Seigneur des anneaux|Terre du Milieu/iu],
  ['Disney',/Walt Disney|univers Disney/i],['Astérix',/Astérix/iu],['Tintin',/Aventures de Tintin/i],['Sailor Moon',/Sailor Moon/i],
];
const animalGroups = [
  ['Mammifères',/mammif[èe]r|race (?:canine|de chien)|race de chat|cétacé|artiodactyl|ruminant|rongeur|carnivore de la famille|marsupial|primates?|félidés?/iu],
  ['Oiseaux',/oiseau|passereau|rapace|échassier|palmipède/iu],['Reptiles',/reptile|lézard|serpent|tortue|iguane|gecko|saurien/iu],
  ['Amphibiens',/amphibien|batracien|salamandre|grenouille|urodèle|anoure/iu],['Poissons',/poisson|requin|actinoptérygien/iu],
  ['Mollusques',/mollusque|gastéropode|céphalopode|bivalve/iu],['Insectes',/insecte|coléoptère|lépidoptère|hyménoptère|diptère|orthoptère/iu],
  ['Arachnides',/arachnide|araignée|scorpion/iu],['Crustacés',/crustacé|décapode/iu],['Échinodermes',/échinoderme/iu],
];
const landmarks = [
  ['Île',/^(?:une |petite |grande )?île\b/iu],['Volcan',/^(?:un |ancien |strato)?volcan/iu],['Archipel',/^(?:un )?archipel/iu],
  ['Lac',/^(?:un |grand |petit )?lac\b/iu],['Chaîne de montagnes',/^(?:une )?(?:chaîne de montagnes|chaîne montagneuse)/iu],
  ['Fleuve',/^(?:un )?fleuve/iu],['Glacier',/^(?:un )?glacier/iu],['Désert',/^(?:un )?désert/iu],
  ['Palais',/^(?:un |ancien )?palais\b/iu],['Forteresse',/^(?:une |ancienne )?forteresse/iu],['Cathédrale',/^(?:une )?cathédrale/iu],
];
const games = [
  ['Jeu de stratégie',/jeu (?:vidéo )?de stratégie/iu],['Jeu de course',/jeu (?:vidéo )?de course/iu],
  ['Jeu de plates-formes',/jeu (?:vidéo )?de plate[s-]*formes/iu],['Jeu de combat',/jeu (?:vidéo )?de combat/iu],
  ['Jeu de tir à la première personne',/jeu (?:vidéo )?de tir à la première personne/iu],['Jeu de rôle',/jeu (?:vidéo )?de rôle/iu],
  ['Jeu de rythme',/jeu (?:vidéo )?de rythme/iu],['Jeu de réflexion',/jeu (?:vidéo )?de réflexion/iu],
];
const domainTags = [
  ['actor',/acteur|actrice|comédien|cinéma/i],['music',/chanteu|chanteur|chanteuse|musicien|compositeur|compositrice|musical/i],
  ['group',/groupe|formation musicale|duo|trio/i],['director',/réalisat|cinéaste/i],['writer',/écrivain|poète|romancier|écrivaine|littéra/i],
  ['sport',/footbal|athlét|basket|tennis|champion|joueu[rs]|olympi/i],['scholar',/scientifique|mathémati|physici|astrono|biologi|chimiste/i],
  ['cheese',/fromage|pâte pressée|croûte lavée/iu],['bread',/pain |farine|levain|boulanger/iu],['dessert',/gâteau|pâtisser|dessert|sucré|biscuit/iu],
  ['superhero',/comics|super.héros|super.héroïne/iu],['fiction',/roman|littérature|conte/iu],['cartoon',/animé|animation|animée|dessin animé/iu],
  ['instrument',/instrument|mesur|capteur|pression/iu],['kitchen',/cuisine|cuisson|culinaire|aliment/iu],['building',/édifice|monument|château|palais/iu],
  ['city',/ville|commune|capitale/iu],['dance',/rappeur|rappeuse|hip-hop|rap français/iu],['rock',/rock|metal|punk/iu],['pop',/\bpop\b/iu],
  ...animalGroups,...landmarks,...games,...traditions,...universes,
];
const stop = new Set(words('cette ces une des les avec dans pour par est son ses sur sous comme cette celui fait dont qui aux une autre entre mais film vidéo jeux personnage espèce française français américain américaine série type genre premier première deux années plusieurs'));
function descriptorTags(text) { return domainTags.filter(([,r])=>r.test(text)).map(([s])=>s); }
function compact(text, max = 147) {
  const plain = text.replace(/\s+/g, ' ').replace(/\s*\([^()]{1,50}\)\s*/gu,' ').replace(/\s+([,.;])/g,'$1').trim();
  if (plain.length <= max) return plain;
  // Keep complete clauses only. The full sentence stays in the correction.
  const clauses = plain.match(/^(.{24,140}?)(?:[.;] |, (?:qui |dont |où |avec |mais |notamment |ainsi |et (?:qui |dont )))/iu);
  return clauses && clauses[1].length <= max ? clauses[1].replace(/[,:;]$/,'') + '.' : null;
}
function titleCase(label) {
  return label.replace(/^(?:une |un |de la |du |des )/i,'').trim();
}
function yearOf(desc) {
  return Number(desc.match(/\bsorti(?:e|s|es)?\s+(?:initialement\s+)?(?:en\s+|le\s+\d+(?:er)?\s+\p{L}+\s+)?((?:18|19|20)\d{2})\b/iu)?.[1]) || null;
}
function directorOf(desc) {
  const m = desc.match(/(?:réalis[ée]+\s+par\s+|(?:film|comédie|drame|thriller|documentaire) (?:[^,.;]{0,40} )?(?:de |d['’]))([\p{Lu}][\p{L}.’'-]+(?:\s+(?:(?:de |van |von |da |del |De |Le |des )?[\p{Lu}][\p{L}’'.-]+)){1,3})(?=\s*(?:[,.;(]|$|et (?:sorti|écrit|produit)))/u);
  const single = desc.match(/réalis[ée]+ par ([\p{Lu}][\p{L}]+(?:[-’'][\p{L}]+)+)\b(?=,| et sorti|\.)/u);
  const name = m?.[1] || single?.[1];
  return name && !/(?:Studio|Productions|Pictures|Animation|Comics)/.test(name) ? name.replace(/\.+$/,'') : null;
}
const dates = (year, key) => {
  const variants = [[1,3,6],[-7,-4,-2],[-6,-2,3],[-5,3,7],[-3,2,6],[-7,-3,4],[-4,2,5],[2,5,8],[-8,-5,-1]];
  const usable=variants.filter(offsets=>offsets.every(offset=>year+offset>=1888&&year+offset<=2026));
  const offsets=usable[seed(key)%usable.length]||[-3,-2,-1];
  return [year,...offsets.map(n=>year+n)].map(String);
};
const select = (table, description) => {
  const hits = table.filter(([,rx])=>rx.test(description));
  return hits.length===1 ? hits[0][0] : null;
};
const onlyCountryText=/^(?:groupe|trio|duo|chanteur|chanteuse|auteur|auteure|autrice|actrice|acteur|écrivain|compositeur|musicien|rappeur|rappeuse|artiste|peintre|dessinateur|footballeur|historien|sculpt|poète|journaliste|philosophe|réalisateur|mathématicien|physicien|architecte|romancier|producteur|botaniste|série|sitcom|film|documentaire|spécialité|fromage|pâtisserie|pain|plat|saucisse|dessert)/iu;
const leads = {
  people:'Quelle nationalité est associée à % ?',
  music:'À quel pays est associé « % » sur la scène musicale ?',
  food:'À quelle cuisine appartient « % » ?',
  cinema:'De quel pays vient le film « % » ?', series:'De quel pays vient la série « % » ?',
};
function attributes(f) {
  const {name,description:d,category:c} = f, values=[];
  function add(key, prompt, answer, choices, group = key) {
    if (!answer || !choices || norm(name).includes(norm(answer)) || prompt.length>128) return;
    values.push({key, group, prompt, answer, choices, fact:f});
  }
  const uniqueYear = yearOf(d), director = directorOf(d);
  const datedTitle = /\((?:film|jeu_vid%C3%A9o|jeu_vidéo)(?:,_|%2C_)(?:18|19|20)\d{2}\)/iu.test(decodeURI(f.source));
  if (['cinema','videogames'].includes(c) && (!datedTitle||director) && uniqueYear && !/\b(?:ressorti|remake de|suite du film|réédition|version originale de)\b/iu.test(d)) {
    const subject = c==='cinema'?'le film':'le jeu';
    add('release', 'En quelle année est sorti '+subject+' « '+name+' »'+(director && c==='cinema'?(/^[aeiouyhàéèêîô]/iu.test(director)?' d’':' de ')+director:'')+' ?',String(uniqueYear),dates(uniqueYear,f.key));
  }
  if (c==='cinema' && director) add('director','Qui a réalisé « '+name+' »'+(uniqueYear?' ('+uniqueYear+')':'')+' ?',director,[]);
  const country=soleCountry(d);
  if (leads[c] && country && onlyCountryText.test(d) && !/\b(?:en |aux |aux États-|de parents |installé|d’origi|d'origi|naturalis)/iu.test(d.slice(0,d.toLowerCase().indexOf(country.toLowerCase()))) && !/étrangère|libre adaptation|joue dans|film de guerre|adaptation de|co.?production/iu.test(d)) {
    // Only use an adjective in the description's opening subject clause.
    if (soleCountry(d.split(/[;.]/)[0])===country) add('country',leads[c].replace('%',name),country,countryAlternatives);
  }
  if (c==='myths') add('tradition','Dans quelle tradition mythologique rencontre-t-on « '+name+' » ?',select(traditions,d),traditions.map(x=>x[0]));
  if (c==='characters') add('universe','À quel univers de fiction appartient « '+name+' » ?',select(universes,d),universes.map(x=>x[0]));
  if (c==='animals') add('taxon','À quel groupe appartient « '+name+' » ?',select(animalGroups,d),animalGroups.map(x=>x[0]));
  if(c==='world'){
    const adjacent=/entre (?:la |l['’])?(France|Espagne|Italie|Suisse|Allemagne) et (?:la |l['’])?(France|Espagne|Italie|Suisse|Allemagne)/iu.exec(d);
    if(adjacent && /montagne|massif|sommet|col\b|chaîne|frontière/iu.test(d)){
      const pair=[adjacent[1],adjacent[2]].sort((a,b)=>a.localeCompare(b,'fr')).join(' et ');
      const choices=['Espagne et France','France et Italie','France et Suisse','Italie et Suisse','Allemagne et Suisse','Allemagne et France','Autriche et Italie'];
      add('border','Quels pays se partagent « '+name+' » ?',pair,choices);
    }
    const mentioned=countryAlternatives.filter(country=>new RegExp('(?<![\\p{L}-])'+country+'(?![\\p{L}-])','iu').test(d));
    if(mentioned.length===1 && !/frontière|chaîne|massif|fleuve|rivière|océan|archipel|péninsule|principalement|notamment|entre |près de la |en direction de|hors de|prend sa source|affluent|traverse|passe par|bordé|importé|inspiré/iu.test(d)){
      const nation=mentioned[0], nounPat=new RegExp("(?:situ[ée]+ (?:au |en |dans le |aux )|(?:, | )en |(?:, | )au |(?:, | )aux |(?:vil+e|commune|île|montagne|région|province|territoire|préfecture|forteresse|capitale) (?:du |de |d[’']))"+nation+'(?:[,. ]|$)','iu');
      if(nounPat.test(d))add('location','Dans quel pays se trouve « '+name+' » ?',nation,countryAlternatives);
    }
  }
  if (c==='world') add('feature','Que désigne le nom « '+name+' » en géographie ?',select(landmarks,d),landmarks.map(x=>x[0]));
  if (c==='videogames') add('genre','À quel genre appartient « '+name+' » ?',select(games,d),games.map(x=>x[0]));
  return values;
}
const weak = /^(?:c['’]est (?:pour|la|le|un|une|l['’])|il s['’]agit |comme (?:son|le|l['’])|la mise à jour|comme l['’]indique|encensé|cette liste|utilis[ée]+ comme|ce dernier|cette dernière|on la trouve|cette série |la reproduction étant|la cartouche dispose|le terme |de ce fait|par la suite|type d['’]instrument de mesure|de même|ils? (?:est|sont|fait)|elles? (?:est|sont|fait)|cette espèce est |qui (?:est|fait)|en effet|auparavant)/iu;
const languageClue = /^(?:variante|synonyme|traduction|ancienne orthographe|pluriel|féminin|masculin|prononciation|conjugaison) (?:de|du|d['’])/iu;
const contextless = /^(?:on (?:y )?compte|pour demain,|d’après les auteurs|cet article|les auteurs estiment|les différentes espèces|sa particularité|son aire de répartition|autrefois classé|cependant|pourtant|en revanche|néanmoins|alors que|ensuite|à la suite|il en |il s'y |ils en |celui-ci|celle-ci|cette espèce|ce personnage|les romans présentent|la série de livres|la franchise|la cartouche|le culte de cette|très reconnaissable à son aspect)|(?:\bav\.|\bapr\.|\bJ\.-|,$|\bet compositeur de$)/iu;
const dubiousName = /^(?:sorcier|magicien|roi|médecin|mineuse|tarentule|lézard|libra|karma|nanna|oscar|mimique|requin|reine|prince|seigneur|robot|démon|héros|héros de la série)$/iu;
const repeatedType = /(?:néréide|fille de Nérée|massif (?:de montagnes |montagneux |montagneux français )?(?:des |dans les |situé dans les )?Alpes|massif des Pyrénées|(?:sommet|montagne) des Alpes|dans les Hautes-Pyrénées|(?:jeu vidéo (?:de type |de )?)?action-RPG (?:situé )?dans un univers|appartenant à la famille des|super.vilain créé par|personnage de (?:fiction|bande dessinée) (?:créé|apparaissant)|c'est une (?:espèce|variété|sous-espèce) de|poissons? (?:de|appartenant à) la famille|groupe (?:féminin |japonais )?(?:de J-pop|d.idoles)|série (?:télévisée |télévisée d’animation |d.animation )?(?:américaine|japonaise|française|britannique)\.?$)/iu;
const taxonomicFamily = /(?:de |à )la famille des ([\p{L}-]+)/iu;
function genericBiography(f) {
  if(!['music','people'].includes(f.category) || f.description.length>120) return false;
  const d=f.description.replace(/[,.()]/g,' ');
  const occupational=/acteur|actrice|scénariste|réalisat|chanteu|chanteu[rs]e|musicien|producteur|rappeur|compositeur|compositrice|interprète|philosophe|journaliste|historien|footballeur|artiste|crivain|poète|peintre|dessinateur|romancier|idole japonaise|botaniste/i;
  return occupational.test(d)&&!!soleCountry(d)&&!/[«“"]|\d{4}|\b(?:pour|connue?|créateur|fondateur|membre|né |née |surnommé|auteur de|groupe |chef de|spécialiste de)\b/iu.test(d);
}
function safeStem(f) {
  const placeClass=/massif|montagne|sommet|chaîne|colline|vallée|plateau|archipel|parc national|île |îlot/iu;
  // Many nearby peaks, valleys and islands share a country or range. A
  // location alone cannot identify one of them; use a reverse fact instead.
  const sharedLocation=f.category==='world'&&placeClass.test(f.description)&&f.description.length<100&&!/\b\d{3,4}\b|plus haut|point culminant|capitale|unique|seul /iu.test(f.description);
  const notAnObject=f.category==='objects'&&/^(?:Créateur de modèles|Profession|Personne (?:chargée|qui)|Genre musical|Port de vêtements|Période de temps|Pratique consistant)/iu.test(f.description);
  const nonSpecificFamily=f.category==='animals'&&/^(?:famille|sous-famille) (?:de|d['’])/iu.test(f.description);
  return !sharedLocation && !notAnObject && !nonSpecificFamily && !genericBiography(f) && !/peuplée? de [\d ]+ habitants|compte [\d ]+ habitants/iu.test(f.description) && f.name.length<=48 && !contextless.test(f.description)&&!weak.test(f.description)&&!languageClue.test(f.description)&&!repeatedType.test(f.description)&&!dubiousName.test(f.name);
}
const scientificPerson = /mathématic|physicien|chimiste|biologiste|botaniste|géologue|naturaliste|astronome|astronaute|anthropologue|paléontologue|informatique|radioactivité|ingénieur|médecin|relativité générale/iu;
const scientificObject = /\b(?:mesure|mesurer|mesurant|électronique|optique|capteur|laboratoire|électromagnétique|météorologie|magnétique|densité|rayonnement|tension|spectre|température|puissance|courant|lentille|pression)\b/iu;
const scientificPlace = /volcan|massif|glacier|sommet|fleuve|rivière|chaîne de montagnes|archipel|montagne|lac\b|océan|désert|péninsule|forêt|golfe\b|mer bordière/iu;
function fitsScience(f) {
  return f.category==='animals'||(f.category==='world'&&scientificPlace.test(f.description)&&!/^(?:pays|État |commune |ville |capitale |bourg |municipalité )/iu.test(f.description))||(f.category==='objects'&&scientificObject.test(f.description))||(f.category==='people'&&scientificPerson.test(f.description));
}
function specific(f) {
  return f.description.length>=36 && safeStem(f) &&
    !/^(?:(?:groupe |groupe de |espèce |genre |série |film |personnage |race |dieu |déesse |divinité |nom )[^.;]{0,67})[.]?$/iu.test(f.description);
}
function buildFacts(bank) {
  const byKey=new Map(), byCategory=new Map(), byName=new Map();
  bank.forEach((entry,index)=>{
    if(entry.quiz)return;
    const name=entry.answer, category=entry.theme, key=category+':'+norm(name);
    const description=(clues[key]||entry.hint||'').replace(/\s+/g,' ').trim().replace(/^Mort(e?) le (.+?), est (?:une? )?(.+?)\.?$/u,(_,feminine,date,profession)=>upper(profession)+'. Décès le '+date+'.');
    const source=sourceUrls[key] || (entry.wiki && wiki(entry.wiki));
    if(!description || !source)return;
    const f={name,category,key,description,source,aliases:entry.aliases||[],familiar:accessible.has(index)};
    f.nameKey=norm(name);
    f.descriptionKey=norm(description);
    f.aliasKeys=f.aliases.map(norm);
    f.hash=seed(key);
    f.isSpecific=specific(f);
    f.tags=new Set(descriptorTags(description));
    f.tokens=new Set(words(description).filter(w=>!stop.has(w)));
    f.titleTokens=new Set(words(name));
    f.year=yearOf(description);
    f.props=(dubiousName.test(name)||contextless.test(description)||weak.test(description))?[]:attributes(f);
    byKey.set(key,f);
    if(!byName.has(norm(name)))byName.set(norm(name),f);
    if(!byCategory.has(category))byCategory.set(category,[]);
    byCategory.get(category).push(f);
  });
  return {byKey,byCategory,byName};
}
function common(a,b) {let n=0;for(const t of a)if(b.has(t))n++;return n;}
function plausible(f, pool) {
  const forbidden=new Set([f.nameKey,...f.aliasKeys]);
  const scored=[];
  for(const g of pool) {
    if(g===f || (f.category==='objects'&&!g.isSpecific&&/grandcouturier|pretaporter|travestissementfetichiste|vacances|cantate/.test(g.nameKey)) || g.name.length>48 || forbidden.has(g.nameKey) || g.aliasKeys.some(a=>forbidden.has(a)))continue;
    const sharedWords=common(f.tokens,g.tokens), sharedTags=common(f.tags,g.tags);
    // Similar vocabulary helps comprehension. Near-identical definitions can
    // both be correct and may never share a board.
    if(f.descriptionKey===g.descriptionKey || sharedWords>=Math.min(f.tokens.size,g.tokens.size)*.72)continue;
    const famA=f.description.match(taxonomicFamily)?.[1],famB=g.description.match(taxonomicFamily)?.[1];
    if(famA&&famB&&norm(famA)===norm(famB))continue;
    // If the target is identified by its only known universe, another
    // member of that universe also fits unless a second real clue is present.
    if(!f.isSpecific && f.props.some(p=>g.props.some(other=>p.key===other.key&&p.answer===other.answer)))continue;
    const genericallyDescribed = !f.isSpecific;
    if(genericallyDescribed && sharedTags===f.tags.size && f.tags.size && !f.props.some(prop=>g.props.some(other=>other.key===prop.key&&other.answer!==prop.answer)))continue;
    const conflictingFacet=f.props.some(p=>g.props.some(o=>o.key===p.key&&o.answer!==p.answer));
    const sharedTitle=common(f.titleTokens,g.titleTokens);
    const closeness=f.year&&g.year ? Math.max(0,5-Math.abs(f.year-g.year)/6) : 0;
    const score=sharedTags*2+Math.min(sharedWords,4)+closeness+(conflictingFacet?3:0)+(f.familiar===g.familiar?1.4:0)+(g.familiar?.8:0)+
      (f.category==='expressions'?Math.min(sharedTitle,2)*2:0)+(((Math.imul(f.hash^g.hash,16777619)>>>0)%999)/750);
    scored.push([g,score]);
  }
  scored.sort((a,b)=>b[1]-a[1]);
  const choices=[f.name];
  for(const [g] of scored) {
    if(choices.some(label=>norm(label)===norm(g.name)))continue;
    choices.push(g.name);
    if(choices.length===4)return choices;
  }
  return null;
}
const attributeBoard = {
 release:'Relie chaque titre à son année de sortie.', location:'Relie le lieu à son pays.', director:'Relie le film à son cinéaste.',
 country:'Relie chaque nom à son pays.', tradition:'Relie la figure à sa mythologie.',
 universe:'Relie le personnage à son univers.', taxon:'Relie l’animal à son groupe.',
 feature:'Relie le lieu à sa catégorie.', genre:'Relie le jeu à son genre.',
};
function makeBoards(category, pool, refs, bank) {
  const boards=[];
  for(const [prompt,lines,reverse] of relationSets[category]||[]) {
    const cards=lines.split('\n').map(line=>{
      const [left,right]=line.split('|'), leftRef=refs.byName.get(norm(left));
      const page=leftRef?.category===category ? leftRef.source : wiki(left);
      return {left:reverse?right:left,right:reverse?left:right,source:page};
    });
    boards.push({prompt,cards});
  }
  for(const [key,prompt] of Object.entries(attributeBoard)) {
    const cards=pool.flatMap(f=>f.props.filter(p=>p.key===key&&p.answer.length<=25&&f.name.length<=27&&!/\b(?:remake|adaptation)\b/iu.test(f.description)).map(p=>({left:f.name,right:p.answer,source:f.source})));
    if(cards.length>=18&&new Set(cards.map(c=>c.right)).size>=6)boards.push({prompt,cards});
  }
  const cards=pool.flatMap(f=>{
    if(f.name.length>27 || f.description.length>52 || !specific(f) || f.props.length || norm(f.description).includes(norm(f.name)))return [];
    const right=upper(titleCase(f.description.replace(/\.$/,'').replace(/^(?:C’est |Il s’agit d’une |Il s’agit d’un )/i,'')));
    return right.length<=36 ? [{left:f.name,right,source:f.source}] : [];
  });
  if(cards.length>=12)boards.push({prompt:'Relie chaque nom à sa définition.',cards});
  // Reuse the strongest compact definitions of the previous edition.
  const oldCards = new Map();
  for (const {quiz} of bank) {
    if(quiz?.category!==category||quiz.type!=='match'||!quiz.family?.startsWith('association:'))continue;
    quiz.pairs.forEach(([left,right],i)=>{
      if(left.length>32||right.length>42||weak.test(right)||contextless.test(right)||repeatedType.test(right)||/^(?:espèce|genre |race |personnage de fiction|type de|divinité de|série télévisée|série d.animation)/iu.test(right))return;
      if(!quiz.sources[i]||category==='science'&&!pool.some(f=>norm(f.name)===norm(left)))return;
      oldCards.set(left+'|'+right,{left,right,source:quiz.sources[i]});
    });
  }
  if(oldCards.size>=10)boards.push({prompt:'Relie le nom à l’indice.',cards:[...oldCards.values()]});
  return boards;
}
function drawBoard(board, id, use) {
  const cards=permutation(board.cards,id).sort((a,b)=>(use.get(a.left+'|'+a.right)||0)-(use.get(b.left+'|'+b.right)||0));
  const picked=[], labels=new Set(), values=new Set();
  for(const card of cards){
    if(labels.has(norm(card.left))||values.has(norm(card.right)))continue;
    if(/indice|définition/.test(board.prompt)) {
      const terms=new Set(words(card.right).filter(w=>!stop.has(w)));
      if(picked.some(other=>{
        const existing=new Set(words(other.right).filter(w=>!stop.has(w)));
        return common(terms,existing)>=Math.min(terms.size,existing.size)*.5;
      }))continue;
    }
    // Do not put a country, studio or year on the board as its own clue.
    if(norm(card.right).length>2&&norm(card.left).includes(norm(card.right)))continue;
    picked.push(card);labels.add(norm(card.left));values.add(norm(card.right));
    if(picked.length===5)break;
  }
  if(picked.length!==5)return null;
  return picked;
}
const countryNeighbors=[
  ['France','Belgique','Allemagne','Italie','Espagne','Suisse','Pays-Bas','Autriche'],
  ['Portugal','Espagne','Italie','France','Grèce'],['Grèce','Italie','Roumanie','Autriche','Pologne'],
  ['Royaume-Uni','Irlande','États-Unis','Canada','Australie'],['Norvège','Danemark','Suède','Finlande','Pays-Bas'],
  ['Pologne','Roumanie','Russie','Allemagne','Autriche'],['Argentine','Brésil','Mexique','Portugal','Espagne'],
  ['Corée du Sud','Chine','Japon','Inde','Australie'],['États-Unis','Canada','Australie','Royaume-Uni','Irlande'],
];
function neighboringCountries(answer,key) {
  const local=[...new Set(countryNeighbors.filter(group=>group.includes(answer)).flat())].filter(n=>n!==answer);
  return [...permutation(local,key),...permutation(countryAlternatives.filter(n=>!local.includes(n)&&n!==answer),key)];
}
function makeAttribute(p, directors) {
  let alternatives=p.choices;
  if(p.key==='director')alternatives=directors;
  if(p.key==='release')return {type:'qcm',prompt:p.prompt,answer:p.answer,options:permutation(p.choices,p.fact.key),explain:p.fact.description,sources:[p.fact.source]};
  const ranked=['country','location'].includes(p.key)?neighboringCountries(p.answer,p.fact.key):permutation(alternatives,p.fact.key);
  const distract=ranked.filter(n=>norm(n)!==norm(p.answer)&&!p.fact.description.toLocaleLowerCase('fr').includes(n.toLocaleLowerCase('fr'))).slice(0,3);
  if(distract.length!==3)return null;
  const football=p.key==='country'&&p.fact.category==='people'&&/footballeu[rs]e? international/iu.test(p.fact.description);
  const nationality=p.key==='country'&&p.fact.category==='people'&&!football;
  const prompt=football?'Pour quelle sélection nationale a joué '+p.fact.name+' ?':p.prompt;
  const display=country=>nationality?nationalities[country]:country;
  return {type:'qcm',prompt,answer:display(p.answer),options:permutation([p.answer,...distract].map(display),p.fact.key+':options'),explain:p.fact.name+' — '+p.fact.description,sources:[p.fact.source]};
}
const baseWord = (q, next) => {
  const updated = {id:q.id, family:q.family, category:q.category, ...next, reviewRevision:2};
  return updated;
};

export function refineCatalogue(bank) {
  const refs=buildFacts(bank), usedPrompts=new Set(),usedBoards=new Set();
  // Keep editorial additions from other editions and preserve the word bank.
  const result=bank.map(entry=>entry);
  const reviewed=bank.filter(e=>e.quiz?.reviewRevision===2);
  if(reviewed.length)for(const {quiz:q} of reviewed)usedPrompts.add(q.category+'|'+norm(q.prompt)+'|'+norm(q.answer));
  const science=[...refs.byKey.values()].filter(fitsScience);
  for(const category of Object.keys(shortTitles)){
    const pool=category==='science'?science:refs.byCategory.get(category);
    const directors=[...new Set(pool.flatMap(f=>f.props.filter(p=>p.key==='director').map(p=>p.answer)))];
    const boards=makeBoards(category,pool,refs,bank), cardUse=new Map();
    // Distribute board draws over the actually available number of different
    // facts rather than repeating a dozen well-known examples on every board.
    const remainingUses=new Map(),boardUses=new Map();
    for(const b of boards)remainingUses.set(b,Math.min(300,b.cards.length));
    const reserve=pool.flatMap(f=>f.props).map(p=>({p,priority:(p.fact.familiar?3:0)+(p.key==='director'?1:0)}));
    const extras=permutation(reserve,'reserve:'+category).sort((a,b)=>b.priority-a.priority);
    let extraIndex=0;
    const signature = q => category+'|'+norm(q.prompt)+'|'+norm(q.answer);
    const takeExtra = () => {
      while(extraIndex<extras.length){
        const candidate=makeAttribute(extras[extraIndex++].p,directors);
        if(candidate&&!usedPrompts.has(signature(candidate)))return candidate;
      }
      return null;
    };
    const definitionPool=permutation(pool.filter(f=>specific(f)&&compact(f.description)&&!norm(f.description).includes(norm(f.name))),'definition:'+category).sort((a,b)=>Number(b.familiar)-Number(a.familiar));
    let defIndex=0;
    const extraDefinition=()=>{
      while(defIndex<definitionPool.length){
        const f=definitionPool[defIndex++];
        const q={type:'qcm',prompt:shortTitles[category]+'\n'+compact(f.description),answer:f.name,options:plausible(f,refs.byCategory.get(f.category)),explain:f.name+' — '+f.description,sources:[f.source]};
        if(q.options&&!usedPrompts.has(signature(q)))return q;
      }
    };
    const reversePool=permutation(pool.filter(f=>specific(f)&&compact(f.description,55)&&!norm(f.description).includes(norm(f.name))),'reverse:'+category);
    let revIndex=0;
    function reverseQuestion() {
      while(revIndex<reversePool.length){
        const f=reversePool[revIndex++], correct=compact(f.description,55);
        const others=permutation(reversePool.filter(g=>g!==f&&g.category===f.category&&common(f.tokens,g.tokens)<Math.min(2,g.tokens.size/2)),f.key);
        const choices=[...new Set(others.map(g=>compact(g.description,55)))].filter(s=>s!==correct);
        if(choices.length<3)continue;
        const q={type:'qcm',prompt:'Quel indice correspond à « '+f.name+' » ?',answer:correct,options:permutation([correct,...choices.slice(0,3)],f.key),explain:f.name+' — '+f.description,sources:[f.source]};
        if(!usedPrompts.has(signature(q)))return q;
      }
    }
    for(let index=0;index<bank.length;index++){
      const entry=bank[index],q=entry.quiz;
      if(!q||q.category!==category||q.reviewRevision===2)continue;
      let next;
      if(q.type==='match'){
        const legacy=boards.find(b=>b.prompt===q.prompt)||boards[0];
        const ordered=[...boards].sort((a,b)=>(boardUses.get(a)||0)/remainingUses.get(a)-(boardUses.get(b)||0)/remainingUses.get(b));
        const board=q.id.startsWith('bank1000-')?ordered[0]:legacy;
        let cards;
        for(let attempt=0;attempt<150;attempt++){
          cards=drawBoard(board,q.id+'/'+attempt,cardUse);
          if(!cards)break;
          const key=category+cards.map(c=>c.left+'='+c.right).sort().join('|');
          if(!usedBoards.has(key)){usedBoards.add(key);break;}
          cards=null;
        }
        if(!cards)throw Error('No distinct five-pair board for '+q.id);
        for(const c of cards){const key=c.left+'|'+c.right;cardUse.set(key,(cardUse.get(key)||0)+1);}
        boardUses.set(board,1+(boardUses.get(board)||0));
        const pairs=cards.map(c=>[c.left,c.right]), solution=pairs.map(p=>p.join(' → ')).join(' · ');
        next={type:'match',prompt:board.prompt,pairs,answer:solution,explain:solution,sources:[...new Set(cards.map(c=>c.source))]};
      } else if(q.family?.startsWith('fact:')&&['qcm','write'].includes(q.type)){
        const f=refs.byKey.get(q.family.slice(5));
        if(!f)continue;
        const discard=category==='science'&&!fitsScience(f);
        const text=compact(f.description);
        const ambiguous=!specific(f), awkward=!safeStem(f) || !text || weak.test(f.description)||languageClue.test(f.description)||/\b(?:ci-dessus|comme indiqué|pour cette raison|comme son nom|dans cet article|ce dernier|susmentionn|\d+e siècle\s+et$)/iu.test(f.description);
        // A title, nearby years and its director form a solvable question
        // even when the scraped description only said "film sorti en …".
        const sorted=[...f.props].sort((a,b)=>{
          const favorDirector=seed(q.id)%2===0;
          const rank=p=>p.key==='release'?(favorDirector?4:6):p.key==='director'?(favorDirector?6:4):2;
          return rank(b)-rank(a);
        });
        if(!discard && sorted.length && (ambiguous||awkward||seed(q.id)%3===0||q.type==='write'&&!f.familiar)){
          for(const p of sorted){
            const candidate=makeAttribute(p,directors);
            if(candidate&&!usedPrompts.has(signature(candidate))){next=candidate;break;}
          }
        }
        if(!next&&(discard||awkward||ambiguous&&!f.familiar))next=takeExtra()||extraDefinition()||reverseQuestion();
        if(!next && discard)throw Error('No scientific replacement for '+q.id);
        // A short, clear editorial clue can be asked directly. Obscure
        // subjects get four comparable names, so players can reason it out.
        if(!next){
          const prompt=shortTitles[category]+'\n'+(text||f.description);
          const write=q.type==='write'&&f.familiar&&!awkward;
          const options=write?null:plausible(f,refs.byCategory.get(f.category));
          next={type:write?'write':'qcm',prompt,answer:f.name,...(write?{aliases:f.aliases}:{options:options||q.options}),explain:f.name+' — '+f.description,sources:[f.source]};
          if(!write && !next.options)next=takeExtra()||extraDefinition();
          if(next&&usedPrompts.has(signature(next)))next=takeExtra()||extraDefinition();
        }
        if(!next)next=reverseQuestion();
        if(!next)throw Error('No playable question for '+q.id);

      }
      if(!next)continue;
      usedPrompts.add(signature(next));
      const quiz=baseWord(q,next);
      result[index]={...entry,answer:quiz.answer,aliases:quiz.aliases||[],quiz};
    }
  }
  return result;
}
