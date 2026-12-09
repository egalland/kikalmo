import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import ts from 'typescript';

// Inspect JSX, including inactive branches such as the seasonal dialogs and the quick profile.
const files=readdirSync('app',{recursive:true}).filter(file=>file.endsWith('.tsx')&&!file.startsWith('admin/'));
const elements=[];
for(const file of files){
 const source=ts.createSourceFile(file,readFileSync('app/'+file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 function visit(node){
  if(ts.isJsxSelfClosingElement(node)||ts.isJsxElement(node)){
   const opening=node.openingElement??node;
   const props=Object.fromEntries(opening.attributes.properties.filter(ts.isJsxAttribute).map(a=>[a.name.text,a.initializer?.text??a.initializer?.expression?.getText()]));
   elements.push({file,tag:opening.tagName.getText(),props,node});
  }
  ts.forEachChild(node,visit);
 }
 visit(source);
}

test('Les écrans publics utilisent le même en-tête, indépendant de la largeur du contenu',()=>{
 for(const route of ['page','avent/page','boutique/page','cadeau/GiftPage','compte/page','confidentialite/page','mentions-legales/page','notifications/page','profil/page','regles-du-jeu/page','statistiques/page']){
  const content=elements.filter(el=>el.file===route+'.tsx');
  const headers=content.filter(el=>el.tag==='SiteHeader');
  assert.equal(headers.length,1,route);
  const main=content.find(el=>el.tag==='main'&&el.props.className?.includes('page-frame'));
  assert.ok(main,route);
  assert.ok(headers[0].node.end<=main.node.pos,route+' — le menu ne doit pas dépendre de la colonne de lecture');
 }
});

test('Les croix ont un nom accessible et le style commun, sans soumettre les formulaires de saisie',()=>{
 const buttons=elements.filter(el=>el.tag==='button');
 const closes=buttons.filter(({node,props})=>props.className==='ui-close'||/^Fermer\b/.test(props['aria-label'])||
  node.children?.some(child=>ts.isJsxText(child)&&child.text.trim()==='×'||ts.isJsxSelfClosingElement(child)&&child.tagName.getText()==='X'));
 assert.ok(closes.length);
 for(const {file,node,props} of closes){
  assert.equal(props.className,'ui-close',file);
  assert.ok(props['aria-label']?.trim(),file);
  const icon=elements.find(el=>el.tag==='X'&&el.node.parent===node);
  assert.equal(icon?.props['aria-hidden'],'true',file);
  assert.equal(icon?.props.size,'20',file);
  const nativeDialog=elements.some(el=>el.tag==='form'&&el.node===node.parent&&el.props.method==='dialog');
  assert.equal(props.type,nativeDialog?'submit':'button',file);
 }
});
