import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const jsx=uri("export const jsx=(type,props)=>({type,props});export const jsxs=jsx;export const Fragment='fragment';");
let source=ts.transpileModule(readFileSync('app/components/MobileRoomPlayers.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText
 .replaceAll('"react/jsx-runtime"',JSON.stringify(jsx))
 .replace(/import \{[^}]+\} from 'react';/,"const useRef=v=>globalThis.rosterHooks.ref(v),useState=v=>globalThis.rosterHooks.state(v);")
 .replace(/import \{[^}]+\} from 'lucide-react';/,"const ChevronDown='chevron',Trophy='trophy',X='close-icon';")
 .replace("import ProfilePeek from './ProfilePeek';","const ProfilePeek='profile-link';")
 .replace("import Avatar from './Avatar';","const Avatar='avatar';");
const {default:Players,playerStatus}=await import(uri(source));
const previous={document:globalThis.document,HTMLInputElement:globalThis.HTMLInputElement};
const values=[];let cursor=0,tree,modalOpen=false,nativeOpens=0;
const flatten=n=>Array.isArray(n)?n.flatMap(flatten):n&&typeof n==='object'?[n,...flatten(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):n&&typeof n==='object'?text(n.props?.children):String(n??'');
const nodes=()=>flatten(tree),dialog=()=>nodes().find(n=>n.type==='dialog'),trigger=()=>nodes().find(n=>n.props?.className==='mobile-room-player-trigger');
const player=(id,name,score,solved=false,solveRank)=>({id,name,score,solved,solveRank});
let props={phase:'guess',players:[player('alice','Alice',900,true,1),player('me','Emmanuel',550),player('bob','Bob',200)]};
try{
 globalThis.rosterHooks={ref(value){const i=cursor++;return values[i]??=({current:value});},state(value){const i=cursor++;if(!(i in values))values[i]=value;return[values[i],next=>values[i]=next];}};
 globalThis.HTMLInputElement=class {id='answer';isConnected=true;value='mousse au choc';focus(){globalThis.document.activeElement=this;}};
 const input=new globalThis.HTMLInputElement();globalThis.document={activeElement:input};
 const render=()=>{cursor=0;tree=Players(props);};render();
 const nativeDialog={get open(){return modalOpen;},showModal(){modalOpen=true;nativeOpens++;},close(){modalOpen=false;dialog().props.onClose({target:this,currentTarget:this});}};
 values[0].current=nativeDialog;
 assert.match(text(tree),/3 joueurs/);assert.match(text(tree),/Alice, Emmanuel \(vous\)/);assert.match(text(tree),/550 pts/);assert.match(text(tree),/n° 2/);
 assert.equal(trigger().props['aria-haspopup'],'dialog');assert.equal(trigger().props['aria-expanded'],false);
 assert.equal(dialog().props.children,false,'Closed roster does not render a second full avatar list');
 trigger().props.onPointerDown();trigger().props.onClick();render();
 assert.equal(modalOpen,true);assert.equal(nativeOpens,1);assert.equal(trigger().props['aria-expanded'],true);
 assert.match(text(dialog()),/Joueurs du salon/);assert.match(text(dialog()),/Alice/);assert.match(text(dialog()),/Bob/);assert.match(text(dialog()),/Premier à trouver !/);assert.match(text(dialog()),/Cherche la réponse/);
 assert.equal(nodes().filter(n=>n.type==='ol')[0].props.children[0].length,3);
 // Closing a profile rendered through a portal must not clear the roster or resume typing.
 const profileLink={};globalThis.document.activeElement=profileLink;
 dialog().props.onClose({target:{open:false},currentTarget:nativeDialog});render();
 assert.equal(trigger().props['aria-expanded'],true);
 assert.match(text(dialog()),/Joueurs du salon/);
 assert.equal(globalThis.document.activeElement,profileLink);
 // A queued close event after a fast reopen is stale.
 dialog().props.onClose({target:nativeDialog,currentTarget:nativeDialog});render();
 assert.equal(trigger().props['aria-expanded'],true);
 // Polling while the sheet is open reflects arrivals, departures and updated scores.
 props={phase:'reveal',players:[player('alice','Alice',900,true,1),player('charlie','Un pseudo très long sans troncature',600,true,2),player('me','Emmanuel',550)]};render();
 assert.doesNotMatch(text(dialog()),/Bob/);assert.match(text(dialog()),/Un pseudo très long sans troncature/);assert.match(text(dialog()),/A trouvé !/);assert.match(text(dialog()),/N’a pas trouvé/);assert.match(text(tree),/n° 3/);
 nodes().find(n=>n.props?.['aria-label']==='Fermer la liste des joueurs').props.onClick();render();
 assert.equal(modalOpen,false);assert.equal(trigger().props['aria-expanded'],false);assert.equal(globalThis.document.activeElement,input);assert.equal(input.value,'mousse au choc','Opening and closing never clears the answer draft');
 // Native Escape / cancel closes use the same focus-restoration path.
 trigger().props.onPointerDown();trigger().props.onClick();render();nativeDialog.close();render();assert.equal(trigger().props['aria-expanded'],false);
 props={phase:'countdown',players:[player('me','Emmanuel',0)]};render();assert.match(text(tree),/1 joueur/);assert.doesNotMatch(text(tree),/1 joueurs/);assert.equal(trigger().props['aria-label'],'Voir le joueur du salon');
 props={phase:'empty',players:[]};render();assert.equal(trigger().props.disabled,true);assert.match(text(tree),/Connexion au salon/);
 assert.equal(playerStatus(player('a','A',0),'countdown'),'Prêt à jouer');assert.equal(playerStatus(player('a','A',0),'podium','a'),'Vainqueur de la partie');
 assert.equal(playerStatus(player('a','A',0,true,2),'guess'),'A trouvé !');
 console.log('Passed mobile room presence: named compact preview, accessible native dialog, full live roster, arrivals/departures, scores/ranks, solved statuses, solo/empty states, close/Escape and preserved answer draft/focus.');
}finally{globalThis.document=previous.document;globalThis.HTMLInputElement=previous.HTMLInputElement;delete globalThis.rosterHooks;}
