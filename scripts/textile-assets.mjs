import {mkdir,readFile,writeFile} from 'node:fs/promises';
import sharp from 'sharp';

// Serve 3x CSS resolution for the lobby. Keep the master WebPs for the
// calendar and badge collection, where the same artwork appears larger.
export async function writeTextileAssets(){
 const root=new URL('../public/',import.meta.url);
 const dir=new URL('textile-small/',root);
 await mkdir(dir,{recursive:true});
 const variants=[
  ['seasonal/advent-knit-lining.webp','maille.webp',570],
  ['branding/textile/badges-mot-du-jour-long.webp','mot-du-jour.webp',648],
 ];
 for(const [source,filename,width] of variants){
  const target=new URL(filename,dir);
  const bytes=await sharp(await readFile(new URL(source,root)))
   .resize({width,withoutEnlargement:true}).webp({quality:84,effort:5}).toBuffer();
  const previous=await readFile(target).catch(()=>null);
  if(!previous?.equals(bytes))await writeFile(target,bytes);
 }
}
