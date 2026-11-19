import assert from 'node:assert/strict';import ts from 'typescript';import {readFileSync} from 'node:fs';
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const jsx=uri("export const jsx=(type,props)=>({type,props});export const jsxs=jsx;");
let source=ts.transpileModule(readFileSync('app/components/WalletBalance.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.replaceAll('"react/jsx-runtime"',JSON.stringify(jsx)).replace(/import \{[^}]+\} from 'react';/,"const useEffect=fn=>globalThis.walletHooks.effect(fn),useState=v=>globalThis.walletHooks.state(v);").replace("import { useAccount } from './AccountProvider';","const useAccount=()=>({ready:true,connected:true,revision:1});").replace(/import \{[^}]+\} from '\.\/Currency';/,"const CurrencyAmount='currency';");
const {default:Balance}=await import(uri(source)),saved={fetch:globalThis.fetch,window:globalThis.window,document:globalThis.document,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval};
const values=[],events=new Map(),cleanups=[];let cursor=0,ran=false,calls=0,amount=0;
try{
 globalThis.walletHooks={state(v){const i=cursor++;if(!(i in values))values[i]=v;return[values[i],v=>values[i]=v];},effect(fn){if(!ran){ran=true;cleanups.push(fn());}}};
 globalThis.window={addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:k=>events.delete(k)};globalThis.document={hidden:false,addEventListener(){},removeEventListener(){}};globalThis.setInterval=()=>1;globalThis.clearInterval=()=>{};
 globalThis.fetch=async()=>{calls++;return Response.json({room:amount,daily:2});};
 const render=()=>{cursor=0;return Balance();};render();await new Promise(setImmediate);assert.equal(calls,1);
 amount=20;await events.get('kikalmo-wallet-updated')();const tree=render();assert.equal(tree.props.children[0].props.amount,20,'Gift and purchase events refresh the visible wallet immediately');
 amount=23;await events.get('wallet-change')();assert.equal(render().props.children[0].props.amount,23,'Room winnings retain their refresh event');
 let release;globalThis.fetch=async()=>{calls++;if(!release)return new Promise(resolve=>{release=()=>resolve(Response.json({room:30,daily:2}));});return Response.json({room:40,daily:2});};const active=events.get('wallet-change')();await events.get('kikalmo-wallet-updated')();release();await active;await new Promise(setImmediate);assert.equal(render().props.children[0].props.amount,40,'A gift received during another wallet read queues a fresh read instead of losing the update');
 cleanups.forEach(fn=>fn());assert.equal(events.size,0);console.log('Passed wallet: immediate gift/purchase and room-credit refresh, no stale header balance, cleanup.');
}finally{Object.assign(globalThis,saved);delete globalThis.walletHooks;}
