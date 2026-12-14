import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const runtime=uri("export const jsx=(type,props)=>({type,props});export const jsxs=jsx;export const Fragment='fragment';");
let source=ts.transpileModule(readFileSync('app/components/PrivacyControls.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
source=source.replace("import { GUEST_OUTFITS_PREFIX, guestOutfits } from '../../lib/favorite-outfits';","const GUEST_OUTFITS_PREFIX='kikalmo-guest-outfits-',guestOutfits=(store,key)=>JSON.parse(store.getItem(key)||'[]');").replaceAll('"react/jsx-runtime"',JSON.stringify(runtime)).replace(/import \{[^}]+\} from 'react';/,"const createContext=()=>({Provider:'provider'}),useContext=()=>globalThis.privacyContextValue,useEffect=(...a)=>globalThis.privacyHooks.effect(...a),useRef=(...a)=>globalThis.privacyHooks.ref(...a),useState=(...a)=>globalThis.privacyHooks.state(...a);");
source=source.replace("'../../lib/publication'", JSON.stringify(uri(ts.transpileModule(readFileSync('lib/publication.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022}}).outputText)));
const {default:Controls}=await import(uri(source));
const flatten=n=>Array.isArray(n)?n.flatMap(flatten):n&&typeof n==='object'?[n,...flatten(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):n&&typeof n==='object'?text(n.props?.children):String(n??'');
const originalFetch=globalThis.fetch;
function fixture(){
 const values=[],deps=[],effects=[];let cursor=0,tree,dialog=null,resolveGet,postOK=true;
 const initial=new Promise(r=>resolveGet=r);
 globalThis.fetch=async(path,opts)=>path==='/api/privacy'&&opts?.method==='POST'?Response.json({}, {status:postOK?200:503}):initial;
 const hooks={state(initial){const i=cursor++;if(!(i in values))values[i]=initial;return [values[i],v=>{values[i]=typeof v==='function'?v(values[i]):v;}];},ref(initial){const i=cursor++;if(!(i in values))values[i]={current:initial};return values[i];},effect(fn,next){const i=cursor++;if(!deps[i]||next.some((v,k)=>!Object.is(v,deps[i][k]))){deps[i]=next;effects.push(fn);}}};
 function render(){globalThis.privacyHooks=hooks;cursor=0;tree=Controls();globalThis.privacyContextValue=tree.props.value;const d=flatten(tree).find(n=>n.type==='dialog');if(d){dialog??={open:false,showModal(){this.open=true;}};d.props.ref.current=dialog;}else{for(const v of values)if(v&&v.current===dialog)v.current=null;dialog=null;}for(const effect of effects.splice(0))effect();return flatten(tree);}
 const find=(predicate)=>flatten(tree).find(predicate),button=label=>flatten(tree).findLast(n=>n.type==='button'&&text(n)===label);
 return {render,button,find,get dialog(){return dialog;},resolve:async(choice)=>{resolveGet(Response.json({choice}));for(let i=0;i<8;i++)await Promise.resolve();},failSave(){postOK=false;}};
}
try{
 let f=fixture();assert.equal(f.render().some(n=>n.type==='dialog'),false,'Closed settings must not render a dialog during hydration');await f.resolve(null);assert.ok(f.render().some(n=>n.props.className==='privacy-card'));
 const footers=f.render().filter(n=>n.type==='footer');
 assert.equal(footers.length,1);
 const items=flatten(footers[0]);
 assert.ok(items.some(n=>n.props.className==='privacy-card'));
 assert.equal(items.filter(n=>n.type==='button'&&text(n)==='Confidentialité et cookies').length,1);
 assert.ok(items.some(n=>n.props.href==='/confidentialite'));
 assert.ok(items.some(n=>n.props.href==='/mentions-legales'));
 assert.ok(items.some(n=>n.props.href==='mailto:contact@kikalmo.fr'&&text(n)==='Contact'));
 assert.ok(items.some(n=>n.props.href==='/regles-du-jeu'));
 assert.ok(items.every(n=>n.props.href!=='/admin'));
 assert.doesNotMatch(readFileSync('app/GameHome.tsx','utf8'),/href="\/admin"|className="site-footer"|<PrivacyCard/);
 assert.ok(readFileSync('app/admin/page.tsx','utf8').includes('/api/admin/auth'));
 f.button('Confidentialité et cookies').props.onClick();f.render();assert.equal(f.dialog.open,true);const onClose=f.find(n=>n.type==='dialog').props.onClose;
 onClose();f.render();assert.equal(f.dialog.open,true,'A queued close event must not dismiss a currently open dialog');
 f.render();assert.equal(f.dialog.open,true,'Unrelated rerenders must keep settings open');
 f.failSave();await f.button('Accepter les statistiques').props.onClick();f.render();assert.equal(f.dialog.open,true,'A failed save must keep the choice visible');assert.ok(f.find(n=>n.props.role==='alert'));
 f=fixture();f.render();f.button('Confidentialité et cookies').props.onClick();f.render();await f.button('Refuser / retirer mon accord').props.onClick();f.render();assert.equal(f.dialog,null);await f.resolve(null);assert.ok(!f.render().some(n=>n.props.className==='privacy-card'),'A late initial response must not overwrite an explicit saved choice');
 f=fixture();f.render();await f.resolve(null);f.render();f.button('Confidentialité et cookies').props.onClick();f.render();f.button('×').props.onClick();assert.ok(f.render().some(n=>n.props.className==='privacy-card'),'Closing settings without choosing must restore the consent card');
 f=fixture();f.render();await f.resolve(null);f.render();assert.ok(f.button('Accepter les statistiques'));await f.button('Continuer sans statistiques').props.onClick();assert.ok(!f.render().some(n=>n.props.className==='privacy-card'));assert.ok(f.button('Confidentialité et cookies'),'Preferences remain accessible after declining');
 f=fixture();f.render();await f.resolve(null);f.render();f.failSave();
 await f.button('Continuer sans statistiques').props.onClick();
 const retryFooter=f.render().find(n=>n.type==='footer');
 assert.ok(flatten(retryFooter).some(n=>n.props.role==='alert'));
 assert.ok(f.button('Confidentialité et cookies'));
 assert.ok(f.button('Continuer sans statistiques'));
 console.log('Passed privacy UI: hydration, stable open dialog, stale native close, rerenders, failed save, late response, explicit close.');
}finally{globalThis.fetch=originalFetch;delete globalThis.privacyHooks;delete globalThis.privacyContextValue;}
