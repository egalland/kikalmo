import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const uri=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const compile=file=>ts.transpileModule(readFileSync(file,'utf8'),{
 compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}
}).outputText;
const views=uri(compile('lib/profile-views.ts'));
const {profileView,profileLink,activityMode}=await import(views);

test('Les liens conservent le joueur consulté et le vestiaire reste personnel',()=>{
 const identity='?salon=general&joueur=demo';
 assert.equal(profileLink('ecussons','all',identity),'/profil'+identity);
 assert.equal(profileLink('parties','quiz',identity),'/profil'+identity+'&vue=parties&mode=quiz');
 assert.equal(profileView('vestiaire',false),'ecussons');
 assert.equal(profileView('vestiaire',true),'vestiaire');
 assert.equal(profileLink('vestiaire','quiz'),'/profil?vue=vestiaire');
 assert.equal(profileView(['vestiaire'],true),'ecussons');
 assert.equal(activityMode(['quiz','words']),'all');
});

const legacyPage=async route=>{
 const source=compile('app/'+route+'/page.tsx')
  .replace("'../../lib/profile-views'",JSON.stringify(views))
  .replace("'next/navigation'",JSON.stringify(uri('export function redirect(url){ throw new Error(url); }')));
 const {default:page}=await import(uri(source));
 return async (params,expected)=>assert.rejects(page({searchParams:Promise.resolve(params)}),{message:expected});
};

test('Les anciennes pages redirigent vers le bon onglet du profil et conservent le jeu',async()=>{
 const history=await legacyPage('historique');
 const stats=await legacyPage('statistiques');
 await history({},'/profil?vue=parties');
 await history({mode:'quiz'},'/profil?vue=parties&mode=quiz');
 await stats({vue:'parties',mode:'words'},'/profil?vue=parties&mode=words');
 await stats({mode:'quiz'},'/profil?vue=statistiques&mode=quiz');
 await stats({vue:'inconnu',mode:'inconnu'},'/profil?vue=statistiques');
});
