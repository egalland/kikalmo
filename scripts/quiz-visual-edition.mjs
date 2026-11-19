// Original, textless illustrations are shipped with the game. Each asset name is
// independent of its solution, including the two older illustrations.
import { createHash } from 'node:crypto'
const visualPath = key => '/quiz/visuals/' + createHash('sha256').update('k-2026/' + key).digest('hex').slice(0, 14) + '.webp'
const wiki = page => 'https://fr.wikipedia.org/wiki/' + encodeURIComponent(page.replaceAll(' ', '_'))

// Answer | source article | visible details for screen readers | three comparable
// distractors (empty for a written answer) | accepted alternative spellings.
// Years use the original cinema release, and series use the work's French title.
const films = [
  ['Les Dents de la mer','Les Dents de la mer','Un requin remonte vers une nageuse près de la surface.',[],['Jaws','Dents de la mer']],
  ['E.T., l’extra-terrestre','E.T., l’extra-terrestre','Un enfant à vélo se découpe sur un disque de pleine lune.',[],['ET','E.T.','ET l’extraterrestre','E.T. the Extra-Terrestrial']],
  ['Inception','Inception','Une rue de Paris se replie au-dessus d’un homme en costume.',['Matrix','Dark City','Doctor Strange']],
  ['1993','Jurassic Park (film)','Un dinosaure apparaît sous la pluie devant un véhicule de safari vert et jaune.',['1991','1995','1997'],[], 'Steven Spielberg a réalisé Jurassic Park, sorti en 1993.'],
  ['Retour vers le futur','Retour vers le futur','Une voiture aux portes papillon laisse deux traces de feu près d’une horloge.',[],['Back to the Future']],
  ['1980','Shining (film)','Un enfant en tricycle parcourt le couloir d’un hôtel sur une moquette à motifs orange.',['1977','1982','1984'],[], 'Shining, de Stanley Kubrick, est sorti en 1980.'],
  ['Interstellar','Interstellar','En combinaison spatiale, un explorateur fait face à une vague démesurée.',['Gravity','Seul sur Mars','Ad Astra']],
  ['Le Voyage de Chihiro','Le Voyage de Chihiro','Une fillette et une créature au masque blanc se tiennent devant un grand établissement de bains.',['Le Château ambulant','Princesse Mononoké','Le Royaume des chats'],['Spirited Away']],
  ['The Truman Show','The Truman Show','Un homme monte un escalier incrusté dans un ciel peint et découvre une porte.',[],['Truman Show']],
]
const people = [
  ['Indiana Jones','Indiana Jones','Un archéologue en veste de cuir porte un feutre brun et un fouet enroulé.',[],['Indy','Henry Jones Junior','Dr Jones']],
  ['Leia Organa','Leia Organa','Une femme en tunique blanche et aux cheveux en deux chignons se tient dans un vaisseau.',[],['Leia','Princesse Leia','Leïa','Princesse Leïa']],
  ['Gandalf','Gandalf','Un vieux mage barbu au chapeau gris et pointu tient un bâton noueux.',[],['Gandalf le Gris','Mithrandir']],
  ['Mercredi Addams','Mercredi Addams','Une jeune fille au teint pâle, aux longues tresses noires et au col blanc.',['Lydia Deetz','Sabrina Spellman','Raven'],['Wednesday Addams','Mercredi','Wednesday']],
  ['Hermione Granger','Hermione Granger','Une élève aux cheveux châtains et à l’écharpe rayée brandit sa baguette près d’un livre ouvert.',[],['Hermione']],
  ['Lara Croft','Lara Croft','Une exploratrice en débardeur turquoise, tresse brune et holsters traverse des ruines.',[],['Lara']],
  ['Edward aux mains d’argent','Edward aux mains d’argent','Un jeune homme pâle porte des ciseaux articulés à la place des doigts.',[],['Edward','Edward Scissorhands']],
  ['Tintin','Tintin','Un reporter à la houppe rousse accompagné d’un petit terrier blanc.',[],[]],
  ['The Legend of Zelda','The Legend of Zelda','Un aventurier à la tunique verte et aux oreilles pointues porte un bouclier bleu et une épée.', ['Fire Emblem','Secret of Mana','Dragon Quest'],['Zelda']],
]
const shows = [
  ['Stranger Things','Stranger Things','Une guirlande multicolore traverse le salon, près d’une fissure rouge qui luit dans le mur.',['Dark','Locke & Key','Fringe']],
  ['Doctor Who','Doctor Who','Une vieille cabine de police bleue se dresse dans un paysage lunaire.',[],['Dr Who','Docteur Who']],
  ['Breaking Bad','Breaking Bad','Un camping-car stationne dans le désert du Nouveau-Mexique avec une combinaison jaune et un flacon.',['Ozark','Narcos','Better Call Saul']],
  ['Friends','Friends','Un canapé orange se trouve dehors, devant une fontaine éclairée et des parapluies de couleur.',[],[]],
  ['Game of Thrones','Game of Thrones','Un trône hérissé d’épées occupe une salle de château.',['The Witcher','Vikings','The Last Kingdom'],['Le Trône de fer']],
  ['Sherlock','Sherlock (série télévisée)','Un violon, un fauteuil de cuir et un visage jaune peint sur le papier peint du salon.',['Luther','Elementary','Broadchurch']],
  ['La Chronique des Bridgerton','La Chronique des Bridgerton','Dans un bal de la Régence, une main gantée tient un feuillet mondain sous des glycines.',['Downton Abbey','Belgravia','The Gilded Age'],['Bridgerton','Les Bridgerton']],
  ['Peaky Blinders','Peaky Blinders','Une casquette de tweed occupe le premier plan devant une voiture ancienne dans un quartier industriel.',['Boardwalk Empire','Ripper Street','Babylon Berlin']],
  ['Mad Men','Mad Men','Un bureau de Madison Avenue au milieu du XXe siècle, cravate étroite, fumée et carafe de whisky.',['The Hour','The Newsroom','Halt and Catch Fire']],
]
const animals = [
  ['Axolotl','Axolotl','Un amphibien rose porte trois paires de branchies plumeuses sur les côtés de sa tête.',['Triton alpestre','Necture tacheté','Salamandre tachetée']],
  ['Okapi','Okapi','Un grand mammifère brun possède des pattes arrière rayées de blanc.',[],['Okapia johnstoni']],
  ['Macareux moine','Macareux moine','Un oiseau marin noir et blanc possède un bec triangulaire orange et des pattes palmées.',['Petit Pingouin','Guillemot de Troïl','Manchot de Magellan'],['Macareux']],
  ['Panda roux','Petit panda','Un mammifère roux à la queue annelée grimpe sur une branche.',[],['Petit panda','Panda rouge']],
  ['Capybara','Grand cabiaï','Un gros rongeur brun au museau carré est assis près d’une berge.',['Ragondin','Castor','Mara'],['Cabiaï','Grand cabiaï','Carpincho']],
  ['Pangolin','Pholidota','Un mammifère bas sur pattes, couvert de grandes écailles imbriquées, marche dans les feuilles.',[],[]],
  ['Lézard à collerette','Chlamydosaurus kingii','Un reptile déploie une large membrane circulaire tout autour de son cou.',['Dragon barbu','Basilic vert','Iguane marin'],['Dragon à collerette','Chlamydosaurus kingii']],
  ['Bec-en-sabot du Nil','Bec-en-sabot du Nil','Un grand oiseau gris au bord de l’eau possède un bec large en forme de chaussure.',['Marabout d’Afrique','Héron goliath','Jabiru d’Afrique'],['Bec en sabot','Bec en sabot du Nil']],
  ['Huppe fasciée','Huppe fasciée','Un oiseau au bec fin et arqué porte une crête orange et des ailes barrées de noir et de blanc.',['Guêpier d’Europe','Rollier d’Europe','Pic épeiche'],['Huppe']],
]
const places = [
  ['Pétra','Pétra','Une façade à colonnes sculptée dans une falaise de grès rose, au bout d’un canyon.',['Persépolis','Palmyre','Baalbek'],['Petra']],
  ['Inde','Taj Mahal','Un mausolée blanc à dôme central et quatre minarets se reflète dans un bassin rectiligne.',['Pakistan','Bangladesh','Iran']],
  ['Île de Pâques','Île de Pâques','Plusieurs grandes statues de pierre au visage allongé sont alignées face à une prairie.',[],['Rapa Nui','Ile de Paques','Paques']],
  ['Cambodge','Angkor Vat','Des tours khmères en forme de lotus se reflètent dans l’eau d’une douve.',['Thaïlande','Myanmar','Laos']],
  ['Machu Picchu','Machu Picchu','Des terrasses et des maisons en pierre se déploient au pied d’un pic andin.',[],['Machu Pichu']],
  ['Moscou','Cathédrale Saint-Basile-le-Bienheureux de Moscou','Des clochers à bulbes multicolores surmontent un édifice en briques rouges.',['Saint-Pétersbourg','Kazan','Kyiv']],
  ['Sydney','Opéra de Sydney','Un bâtiment aux grandes coques blanches en forme de voiles domine un port.',[],['Sydney Australie']],
  ['Le Mont-Saint-Michel','Mont Saint-Michel','Une abbaye couronne un îlot fortifié entouré d’une baie à marée basse.',[],['Mont Saint Michel']],
  ['Istanbul','Sainte-Sophie (Constantinople)','Une grande coupole centrale et de plus petites demi-coupoles sont entourées de quatre minarets.',['Le Caire','Damas','Edirne'],['Constantinople']],
]

const categories = [
  ['pellicule','cinema',films], ['portraits','characters',people], ['scenes','series',shows],
  ['fauna','animals',animals], ['voyage','world',places],
]

const oldSlots = {
  'pellicule/0':'emoji-titanic', 'pellicule/1':'emoji-lion', 'portraits/4':'emoji-potter',
  'portraits/8':'emoji-mario', 'scenes/0':'emoji-stranger',
}

function promptFor(collection, n, answer) {
  if (collection === 'pellicule') return /^\d{4}$/.test(answer)
    ? 'En quelle année ce film est-il sorti au cinéma ?'
    : 'Quel film évoque cette affiche sans titre ?'
  if (collection === 'portraits') return n === 8 ? 'À quelle saga de jeux vidéo appartient ce héros ?' : 'Quel est le nom de ce personnage ?'
  if (collection === 'scenes') return 'Quelle série évoque ce décor ?'
  if (collection === 'fauna') return 'Quel animal reconnais-tu ?'
  if ([1,3].includes(n)) return 'Dans quel pays se trouve ce monument ?'
  if ([5,6,8].includes(n)) return 'Dans quelle ville se trouve ce monument ?'
  return 'Quel site reconnais-tu ?'
}

function visualRecord(original, puzzle) {
  const quiz = { id: original.quiz.id, category: original.quiz.category, ...puzzle }
  return { theme: original.theme, answer: quiz.answer, wiki: '', hint: '', aliases: quiz.aliases ?? [], quiz }
}

export function visualEdition(bank) {
  const result = bank.slice()
  const byId = new Map(bank.flatMap((entry, index) => entry.quiz ? [[entry.quiz.id, index]] : []))
  const slots = new Map()
  const used = new Set()
  for (const [index, {quiz:q}] of bank.entries()) {
    if (!q?.id.startsWith('bank1000-') || !['qcm','write'].includes(q.type) || q.image || q.src || q.tune) continue
    if (!slots.has(q.category)) slots.set(q.category, [])
    slots.get(q.category).push(index)
  }

  for (const [collection, category, rows] of categories) {
    rows.forEach(([answer, page, imageAlt, distractors, aliases = [], details], n) => {
      const key = collection + '/' + n
      const image = visualPath(key)
      const theme = key === 'portraits/8' ? 'videogames' : category
      const family = 'visual:' + key
      const available = slots.get(theme) ?? []
      const idx = byId.get(oldSlots[key]) ?? bank.findIndex(x => x.quiz?.family === family)
      const index = idx >= 0 ? idx : available.find(i => !used.has(i) && bank[i].answer === answer) ?? available.find(i => !used.has(i))
      if (index === undefined || used.has(index)) throw Error('Cannot allocate visual question ' + key)
      used.add(index)
      const options = distractors.length ? [...distractors] : undefined
      if (options) options.splice(parseInt(image.split('/').pop().slice(0,2),16) % 4, 0, answer)
      result[index] = visualRecord(bank[index], {
        type: options ? 'qcm' : 'write', family, prompt: promptFor(collection,n,answer), answer, aliases,
        ...(options ? { options } : {}), image, imageAlt,
        explain: details ?? (answer + ' — ' + imageAlt),
        sources: [wiki(page)],
      })
    })
  }

  // Two former emoji cards with a theme unrelated to the visual plates.
  for (const [id, prompt, answer, aliases, explain, page] of [
    ['emoji-expression','Quelle expression évoque un félin pour décrire une voix enrouée ?', 'Avoir un chat dans la gorge',['Un chat dans la gorge','Chat dans la gorge'],'Quand on a un chat dans la gorge, on doit parfois se racler la gorge pour parler.','wikt:avoir un chat dans la gorge'],
    ['emoji-queen','Quel groupe réunissait Freddie Mercury, Brian May, Roger Taylor et John Deacon ?', 'Queen',[], 'Ces quatre musiciens forment le groupe britannique Queen au début des années 1970.','Queen'],
  ]) {
    const i = byId.get(id)
    if (i !== undefined) result[i] = visualRecord(bank[i], {type:'write',family:'revised:'+id, prompt, answer, aliases, explain,
      sources:[page.startsWith('wikt:') ? 'https://fr.wiktionary.org/wiki/avoir_un_chat_dans_la_gorge' : wiki(page)]})
  }

  for (const [id, art, imageAlt] of [
    ['image-yarn','yarn','Des brins torsadés et enroulés forment un volume rond.'],
    ['image-star','star','Cinq pointes en feutre rayonnent autour d’un centre.'],
  ]) {
    const i = byId.get(id)
    if (i === undefined) continue
    const {src, ...q} = bank[i].quiz
    result[i] = { ...bank[i], quiz:{...q, type:'write', image:visualPath('original/'+art), imageAlt} }
  }
  return result
}
