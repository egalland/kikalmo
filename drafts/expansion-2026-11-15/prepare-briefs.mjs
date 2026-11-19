import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const families=[
 ['firmament','Les voyageurs du firmament',[
  ['firmamentknight','Chevalier du firmament','ivory quilted mantle, sand robe, bronze breast clasp, a short luminous turquoise textile energy baton at the belt'],
  ['eclipselord','Seigneur de l’éclipse','black pleated cape, angular charcoal padded armor, broad severe helmet with a LARGE OPEN FACE WINDOW, ruby seams'],
  ['moonscavenger','Ferrailleur des lunes','ochre patched hood, bulky layered scarf, mismatched goggles resting ABOVE the opening, salvaged metal-textured wool tools']
 ],['orbitaldiadem','Diadème orbital','headwear','silver padded orbital circlet with a suspended tiny blue planet above the forehead'],['pocketdrone','Drone de poche','companion','one adorable round cream-and-turquoise hovering robot orb with two textile antennae and a tiny blue lens']],
 ['epice','Les dunes d’épice',[
  ['spiceoracle','Oracle de l’épice','dark indigo layered desert veil enclosing the OPEN FACE WINDOW, bronze ceremonial chains, deep blue embroidery, mystical copper shoulders'],
  ['sandnavigator','Navigateur des sables','sage and charcoal survival garment, textile breathing tubes along collar only, ribbed hood, copper goggles ABOVE the opening'],
  ['desertsentinel','Sentinelle du désert','sculptural terracotta still-suit styled padded armor, sand cape, broad technical hood, turquoise gemstone clasps']
 ],['crossingveil','Voile des traversées','headwear','an ivory and indigo wrapped turban with a flowing SHORT back veil and bronze forehead clasp, no fabric across the face'],['spicecompass','Boussole d’épice','brooch','one round antique copper compass brooch, blue embroidered dial, an amber bead and braided cord']],
 ['marees','Les corsaires des marées',[
  ['reefcaptain','Capitaine des récifs','teal velvet pirate coat, weathered tricorne, braided rope epaulettes, coral clasps, pearls and shells'],
  ['ghostcorsair','Corsaire fantôme','pale seafoam pirate coat, spectral blue tricorn and gauze cape, silver chains, frayed felt edges, gentle eerie glow'],
  ['tideoracle','Oracle des marées','deep navy maritime hood, white sea-spray curls enclosing the opening, shell crown, sea glass and anemone embroidery']
 ],['tidetricorne','Tricorne des marées','headwear','one teal wool pirate tricorne with coral-red band, a small shell and braided rope trim'],['reefparrot','Perroquet des récifs','companion','one tiny turquoise and coral-red parrot made of layered felt feathers, three-quarter front view with a folded wing and visible little feet']],
 ['rouages','Les maîtres des rouages',[
  ['cloudclockmaker','Horloger des nuages','cream high collar, copper waistcoat, little clock faces, tall felt stovepipe hat, teal scarf, brass embroidery'],
  ['gearbaron','Baron des rouages','burgundy brocade tailcoat, broad bronze gear shoulder pieces, top hat with copper goggle rims, watch chains'],
  ['zephyrpilot','Pilote du zéphyr','tan aviator cap, pale turquoise flight scarf, brown shearling jacket, compass badges and brass buckles']
 ],['clockmakergoggles','Lunettes d’horloger','headwear','a pair of copper and amber steampunk goggles mounted on a brown forehead headband, two round glass lenses, no face or head'],['mechanicalheart','Cœur mécanique','brooch','one little bronze mechanical heart brooch with interlocking gears and a tiny luminous turquoise center']],
 ['nil','Les gardiens du Nil',[
  ['nileoracle','Oracle du Nil','ivory pleated linen robe, long lapis and gold striped headdress enclosing a LARGE OPEN FACE WINDOW, turquoise bead collar'],
  ['tombguardian','Gardien des tombeaux','charcoal linen armor, tall jackal-eared headdress with a LARGE OPEN FACE WINDOW rather than an animal muzzle, gold piping, turquoise scarab'],
  ['sunsov','Souverain du soleil','gold and coral ceremonial collar, cream drape, broad sun-disk crown, lapis gems and fine embroidered feather patterns']
 ],['solarheaddress','Coiffe solaire','headwear','one lapis and gold pharaonic crown with an upright small gold sun disk and soft ivory draped sides ending above the eyes'],['amberscarab','Scarabée d’ambre','brooch','one amber and lapis scarab beetle brooch, spread gold embroidered wings, jewel-like textile body']],
 ['runes','Les serments du Nord',[
  ['ravenpilgrim','Pèlerin des corbeaux','slate wool traveling cloak, charcoal feather mantle, weathered wide-brim felt hat, raven brooch and leather straps'],
  ['runekeeper','Gardienne des runes','deep forest-green wool gown, silver rune embroidery, long pale braided hair surrounding a LARGE OPEN FACE WINDOW, antler-shaped circlet'],
  ['icejarl','Jarl des glaces','steel-blue padded armor, white faux-fur mantle, ice crystal crown, thick auburn braids around a LARGE OPEN FACE WINDOW']
 ],['runiccrown','Couronne runique','headwear','one dark iron-textured felt circlet, silver stitched abstract runes, small ice-blue crystals and braided brown band'],['messengerraven','Corbeau messager','companion','one small black wool raven with layered charcoal feathers, bright bead eyes, a folded parchment tied to one foot, poised wings']],
 ['lanternes','Les esprits des lanternes',[
  ['lanternspirit','Esprit des lanternes','cream and vermilion layered festival kimono, a round red lantern hood enclosing a LARGE OPEN FACE WINDOW, tiny tassels and gold cloud embroidery'],
  ['mistfox','Renard des brumes','pale silver fox-eared hood, five soft fluffy tails framing the shoulders, indigo shrine robe, red braided cords'],
  ['petalssamurai','Samouraï des pétales','rose and midnight-blue layered textile samurai armor, ornamental kabuto helmet with a LARGE OPEN FACE WINDOW, embroidered cherry blossoms']
 ],['raisedkitsune','Masque kitsune relevé','headwear','one small ivory and vermilion kitsune fox festival mask tilted up on a narrow dark forehead band, intended to rest ABOVE a character face; no human face'],['spiritlantern','Lanterne des esprits','companion','one floating round vermilion and ivory paper-style felt lantern with bronze fittings, tiny tassel and warm amber inner glow, no letters']],
 ['reseau','Les fantômes du réseau',[
  ['networkmessenger','Messager du réseau','long teal cyber coat, orange data cables along collar, asymmetric undercut wool hair surrounding a LARGE OPEN FACE WINDOW, messenger bag with cyan circuit stitching'],
  ['neonhunter','Chasseur de néons','black armored biker vest, magenta illuminated seams, cropped silver hair around the OPEN FACE WINDOW, turquoise shoulder modules'],
  ['digitalghost','Fantôme numérique','translucent-effect pale mint hooded coat made of layered fine felt, dark graphite underlayers, violet circuit embroidery, a clean LARGE OPEN FACE WINDOW']
 ],['networkvisor','Visière du réseau','headwear','one slim black cyber headband with a curved TRANSPARENT cyan visor, magenta edge circuit detail and two small temple modules, no face or eyes'],['hologrammodule','Module holographique','brooch','one small graphite rectangular chest brooch with a cyan translucent-looking floating diamond, magenta stitched circuitry']],
 ['monstres','Les nuits du cinéma',[
  ['velvetcount','Comte de velours','deep burgundy velvet cape with extremely tall black collar around the OPEN FACE WINDOW, ivory ruffled shirt, ruby brooch and swept black hair'],
  ['labcreature','Créature du laboratoire','patched sage wool head-hood enclosing a LARGE OPEN FACE WINDOW, bronze temple bolts, thick brown coat, pale stitched seams, charming not gruesome'],
  ['moonwolf','Loup de pleine lune','smoky gray shaggy wolf-eared hood around a LARGE OPEN FACE WINDOW, silver fur ruff, patched blue tweed vest, moon pendant']
 ],['funeraltophat','Haut-de-forme funèbre','headwear','one small elegant charcoal wool top hat with burgundy velvet band, tiny silver bat brooch and a short veil at the back'],['familiarbat','Chauve-souris familière','companion','one little plum and charcoal felt bat hovering with open scalloped wings, round body, kind bead eyes, no background']],
 ['profondeurs','Les contes des profondeurs',[
  ['coralmonarch','Monarque des coraux','teal velvet sea-royal mantle, branching pink and ivory coral crown, pearl strands, blue embroidered shells and sea glass'],
  ['celestialjellyfish','Méduse céleste','translucent-effect layered lavender and pale turquoise jellyfish hood around a LARGE OPEN FACE WINDOW, soft scalloped bell, flowing textile tentacle strands around the shoulders'],
  ['wreckguardian','Gardien des épaves','verdigris patched antique diving-helmet frame with a LARGE OPEN FACE WINDOW, dark teal sailor coat, barnacles, rope and copper porthole accents']
 ],['coraldiadem','Diadème de corail','headwear','one delicate coral-pink and ivory felt diadem with branching coral, small pearls and teal sea-glass beads'],['pocketjellyfish','Méduse de poche','companion','one tiny lavender and turquoise felt jellyfish with a round bell, soft luminous inner embroidery and six flowing wool tentacles']],
 ['songes','Le pavillon des songes',[
  ['hotelconcierge','Concierge du grand hôtel','dusty purple tailored hotel uniform with pillbox cap, coral lapels, gold buttons, tiny key chain and symmetrical embroidered piping'],
  ['redpavilionhost','Hôte du pavillon rouge','black velvet dinner jacket, red curtain-like shoulder drapes, cream shirt and a small black-and-white chevron waistcoat, slick hair around the OPEN FACE WINDOW'],
  ['dreamtraveller','Voyageur des rêves','midnight-blue layered travel coat, floating-looking cloud collar, asymmetrical lavender felt hat, tiny moon and key charms']
 ],['hotelcap','Calot du grand hôtel','headwear','one dusty purple pillbox bellhop hat with burgundy braided trim, gold button, absolutely no text'],['redpavilionbrooch','Broche pavillon rouge','brooch','one tiny red velvet theater-curtain brooch with gold tassels and a black-and-white chevron center']],
 ['foraine','La fête foraine de minuit',[
  ['ringmaster','Monsieur Loyal','scarlet and gold ringmaster tailcoat, broad black top hat, braid epaulettes, cream cravat and elaborate gold buttons'],
  ['nocturnalpuppeteer','Marionnettiste nocturne','deep plum velvet coat, silver puppet-string embroidery, small stitched wooden marionette at the chest, long pointed cap'],
  ['lunarharlequin','Arlequin lunaire','ivory and indigo harlequin diamond costume, soft three-point jester hood framing a LARGE OPEN FACE WINDOW, tiny silver bells, moon brooch']
 ],['harlequincrown','Couronne de l’Arlequin','headwear','one soft three-point indigo and ivory jester crown with gold-edged diamond patches and tiny silver bells'],['dreamcards','Cartes des songes','companion','one small fan of three floating thick felt playing cards, ivory with simple moon, star and key appliques, purple backing, no numbers or text']],
 ['chrome2077','Les ruelles de chrome',[
  ['streetronin','Rônin du bitume','Cyberpunk 2077 inspired original urban ronin, short black technical jacket, red illuminated collar, layered graphite hood around a LARGE OPEN FACE WINDOW, chrome textile shoulder armor and utility straps, no logos'],
  ['chromemercenary','Mercenaire chromé','Cyberpunk 2077 inspired original mercenary, bold yellow bomber jacket with high turquoise luminous collar, graphite chest armor, asymmetric magenta cybernetic wool hair around a LARGE OPEN FACE WINDOW, no logos'],
  ['frequencyidol','Idole des fréquences','Cyberpunk 2077 inspired original rocker-netrunner, metallic silver and purple cropped jacket, electric pink oversized shoulder pads, cable jewelry, cyan and magenta asymmetrical hair around a LARGE OPEN FACE WINDOW, no logos']
 ],['mercenaryoptics','Optiques de mercenaire','headwear','Cyberpunk 2077 inspired original separate graphite cyber headband, a slim TRANSPARENT ruby visor, chrome textile temple implants and yellow microcable accents, no face, no logos'],['alleydrone','Drone des ruelles','companion','one Cyberpunk 2077 inspired small hovering angular reconnaissance drone, black and yellow felt armor, three tiny magenta lenses, cyan stitched circuits, no lettering or logos']],
 ['indicible','Au-delà du voile',[
  ['unspeakablearchivist','Archiviste de l’indicible','Lovecraft cosmic-horror scholar, dark brown tweed coat, bottle-green scarf, wide worn hat and hair around a LARGE OPEN FACE WINDOW, several antique books, brass key, subtle violet stitched glyphs, no text'],
  ['deepadept','Adepte des profondeurs','Lovecraft cosmic-horror ceremonial hood, deep teal and plum textile robe, soft octopus tentacles framing but NEVER crossing a LARGE OPEN FACE WINDOW, bronze shell symbols, emerald embroidery, eerie yet charming, no gore'],
  ['beyondwatcher','Veilleur d’outre-monde','Lovecraft cosmic-horror original guardian, violet-black mantle, branching spiral crown, midnight scales made of felt, turquoise eldritch gems and many small decorative bead-eye motifs on the shoulder armor ONLY, LARGE EMPTY FACE WINDOW, no gore']
 ],['unspeakablecrown','Couronne de l’indicible','headwear','one Lovecraft inspired dark bronze and deep violet crown with spiral tentacle branches and three emerald gems, plush textile material, mysterious not gruesome'],['whisperinggrimoire','Grimoire murmureur','companion','one floating closed antique dark green felt grimoire with bronze corners, turquoise spiral shell emblem, one small soft tentacle bookmark, no readable writing, no gore']]
];
const items=[];let id=120;
for(let f=0;f<families.length;f++){
 const [family,title,costumes,head,adornment]=families[f];
 for(const [key,name,visual] of costumes)items.push({id:id++,key,name,type:'costume',family,title,visual,price:220+f%4*40});
 for(const [a,key,name,placement,visual] of [[0,...head],[1,...adornment]])items.push({id:200+f*2+a,key,name,type:'accessory',family,title,placement,visual,price:placement==='headwear'?90:120});
}
items.push(
 {id:162,key:'eternalclockmaker',name:'L’Horloger éternel',type:'costume',family:'ultimes',title:'Les ultimes vivants',price:1200,ultimate:true,visual:'extraordinary intricate grand mechanical wizard, ivory and turquoise brocade, a tall copper clockwork hat, opening clock cabinet on the chest with visible bronze gears and a tiny bird nest, articulated gear shoulder pieces, LARGE EMPTY FACE WINDOW',effect:'La porte de l’horloge s’ouvre, ses rouages tournent et un petit oiseau apparaît à la victoire.'},
 {id:163,key:'abyssmonarch',name:'Le Monarque des abysses',type:'costume',family:'ultimes',title:'Les ultimes vivants',price:1400,ultimate:true,visual:'extraordinary regal deep-sea monarch, tall crown of bioluminescent turquoise coral, midnight-blue velvet mantle, purple octopus tentacles curling around the shoulders and sides without crossing a LARGE EMPTY FACE WINDOW, luminous pearl embroidery',effect:'Les tentacules ondulent et une vague bioluminescente se déploie à la victoire.'},
 {id:164,key:'dreamharlequin',name:'L’Arlequin des songes',type:'costume',family:'ultimes',title:'Les ultimes vivants',price:1500,ultimate:true,visual:'extraordinary dreamlike harlequin, large ivory and plum jester crown, gold bells, elaborate diamond-patterned velvet mantle, three small decorative theatrical masks hanging from the shoulders and a broad ruffled collar, LARGE EMPTY FACE WINDOW',effect:'Les masques de théâtre pivotent selon l’expression et les cartes s’envolent à la victoire.'}
);
const baseCostume='Use case: stylized-concept. Production asset for Kikalmo, a charming premium 3D needle-felted wool avatar costume. ONE SINGLE COSTUME only, completely isolated on TRUE TRANSPARENT background. Straight frontal orthographic view, head and shoulders bust ending at the waist, no feet. Tactile dense wool fibers, stitched seams, tiny refined ornaments, warm soft studio light, sophisticated toy craftsmanship. The costume is an EMPTY wearable shell: a LARGE CLOSED OVAL FACE APERTURE centered at approximately 50% canvas width and 39% canvas height, at least 34% canvas width and 30% canvas height, transparent alpha THROUGH the opening. Hair or hood forms a continuous closed border around this aperture. NO skin, NO face, NO eyes, NO nose, NO mouth inside the aperture, NO black fill or fabric fill. Keep the hole truly empty and transparent for a live animated avatar face. Keep all costume silhouette inside the canvas with at least 5% transparent margin. No pedestal, no floor, no drop shadow outside the object, no scene, no text, no labels, no watermark. Large square composition, approximately 1024x1024.';
const baseAccessory='Use case: stylized-concept. Production SEPARATE ACCESSORY asset for Kikalmo. ONE SINGLE isolated item on TRUE TRANSPARENT background. Premium 3D needle-felted wool and stitched textile craftsmanship, highly refined tiny ornament details, tactile dense wool fibers, soft warm studio lighting. Straight frontal view suitable for overlay on a toy avatar. No character, no human, no head, no mannequin, no face or hands, no body, no bust, no background, no floor, no pedestal, no drop shadow outside the object, no letters, no words, no logo, no watermark. Entire item visible with 6% transparent margin, centered in a square canvas. For headwear keep its lower head-contact band clear and near-horizontal. Any lenses must be genuinely transparent, not painted eyes.';
for(const item of items)item.prompt=(item.type==='costume'?baseCostume:baseAccessory)+' Subject: '+item.visual+'.';
mkdirSync(root+'assets/costumes',{recursive:true});mkdirSync(root+'assets/accessories',{recursive:true});mkdirSync(root+'metadata',{recursive:true});
writeFileSync(root+'briefs.json',JSON.stringify({version:1,status:'awaiting-visual-approval',families:families.map(([key,title])=>({key,title})),items:items.sort((a,b)=>a.id-b.id)},null,2)+'\n');
console.log(JSON.stringify({costumes:items.filter(x=>x.type==='costume').length,accessories:items.filter(x=>x.type==='accessory').length,root}));
