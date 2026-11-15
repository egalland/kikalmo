// Reuse the production aperture measurement on draft assets, without altering the live catalogue.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const briefs=JSON.parse(readFileSync(root+'briefs.json','utf8'));
const assets=briefs.items.filter(x=>x.type==='costume').flatMap(item=>{try{return [JSON.parse(readFileSync(root+'metadata/'+item.id+'.json','utf8'))];}catch{return [];}});
if(!process.argv.includes('--partial')&&assets.length!==45)throw Error('Expected all45 draft costumes before final calibration');
let source=readFileSync('scripts/calibrate-costume-fits.mjs','utf8');
source=source.replace("from 'sharp'",'from '+JSON.stringify(import.meta.resolve('sharp')));
source=source.replace("const assets=JSON.parse(readFileSync('lib/costume-assets.json','utf8'));",'const assets='+JSON.stringify(assets)+';');
source=source.replace("sharp('public'+a.url)",'sharp('+JSON.stringify(root)+'+a.draftPath)');
source=source.replace("writeFileSync('lib/costume-assets.json'",'writeFileSync('+JSON.stringify(root+'costume-fits.json'));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
