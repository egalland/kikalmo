import {readFile, writeFile} from 'node:fs/promises';
import ts from 'typescript';

// The standalone page needs the same appearance parser as the game without
// mounting the account provider, which creates a guest on the first visit.
export async function writeMailleProfileModule() {
  const source=await readFile(new URL('../lib/profile.ts',import.meta.url),'utf8');
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}});
  const target=new URL('../public/maille-profile.js',import.meta.url);
  const previous=await readFile(target,'utf8').catch(()=>null);
  if(outputText!==previous)await writeFile(target,outputText);
}
