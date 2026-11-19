import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import sharp from 'sharp';
import {cosmeticsURI} from './economy-modules.mjs';
const {logoSeason,anonymousActive,ANONYMOUS_MASK_ID,MASK_IDS}=await import(cosmeticsURI);
for(const [time,expected] of [
 ['2026-11-04T23:59:59.999+01:00','halloween'],
 ['2026-11-05T00:00:00+01:00','anonymous'],
 ['2026-11-05T23:59:59.999+01:00','anonymous'],
 ['2026-11-06T00:00:00+01:00','halloween'],
 ['2026-11-08T00:00:00+01:00','normal'],
 ['2026-11-15T00:00:00+01:00','christmas'],
 ['2027-01-07T00:00:00+01:00','normal'],
 ['2027-11-05T12:00:00+01:00','anonymous'],
 ['2028-11-05T00:00:00+01:00','anonymous'],
 ['2028-11-06T00:00:00+01:00','normal'],
])assert.equal(logoSeason(Date.parse(time)),expected,time);
for(const year of [2026,2027,2028,2030]){
 const start=Date.parse(`${year}-11-05T00:00:00+01:00`),end=Date.parse(`${year}-11-06T00:00:00+01:00`);
 assert.equal(anonymousActive(start-1),false);assert.equal(anonymousActive(start),true);assert.equal(anonymousActive(end-1),true);assert.equal(anonymousActive(end),false);
}
assert.equal(anonymousActive(NaN),false);
const source=ts.transpileModule(readFileSync('lib/profile.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022}}).outputText;
const {equipItem,removeItem,cleanAvatar,parseProfile,DEFAULT_AVATAR,shopSlot}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const original={...DEFAULT_AVATAR,headwear:11,adornment:15,costume:25,accessory:1};
const dressed=equipItem(original,ANONYMOUS_MASK_ID);
assert.equal(shopSlot(ANONYMOUS_MASK_ID),'facewear');
assert.equal(dressed.facewear,ANONYMOUS_MASK_ID);
assert.equal(dressed.headwear,11);assert.equal(dressed.adornment,15);assert.equal(dressed.costume,25);
assert.equal(cleanAvatar({...DEFAULT_AVATAR,facewear:25}).facewear,undefined);
assert.deepEqual(removeItem(dressed,'facewear'),original);
assert.deepEqual(parseProfile(JSON.stringify({version:1,name:'Masque',avatar:dressed})).avatar,dressed);
console.log('Passed event logo priority, all Paris date transitions, yearly recurrence, independent mask slot and saved-profile restoration.');

for(const id of MASK_IDS){
 const equipped=equipItem(original,id);
 assert.equal(equipped.facewear,id);assert.equal(equipped.headwear,11);assert.equal(equipped.costume,25);assert.equal(equipped.adornment,15);
 assert.deepEqual(parseProfile(JSON.stringify({version:1,name:'Masque',avatar:equipped})).avatar,equipped);
 assert.equal(equipItem(equipped,94).facewear,94,'A new mask replaces the old mask in one independent slot');
}

// Publish the explicitly approved revisions, preserving their provenance.
const approval=JSON.parse(readFileSync('docs/november-5-masks-prompts.json','utf8'));
for(const asset of approval.assets){
 assert.equal(createHash('sha256').update(readFileSync(asset.asset)).digest('hex'),asset.sha256,'Approved pixels changed: '+asset.key);
 const meta=await sharp(asset.asset).metadata();assert.ok(meta.hasAlpha,'Preserve transparent approved assets: '+asset.key);
}
assert.match(approval.assets.find(a=>a.key==='fsociety').asset,/fsociety-v2/);
assert.match(approval.assets.find(a=>a.key==='darkarmy').asset,/darkarmy-v2/);
assert.match(approval.assets.find(a=>a.key==='logo').asset,/kikalmo-anonymous-v2/);

// The fifth uses the approved normal-logo variant, then restores the seasonal logo.
const christmasSource=ts.transpileModule(readFileSync('app/components/ChristmasLogo.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText
 .replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime')))
 .replace("'react'",JSON.stringify(import.meta.resolve('react')));
const christmasURI='data:text/javascript;base64,'+Buffer.from(christmasSource).toString('base64');
let logoSource=ts.transpileModule(readFileSync('app/components/AnimatedLogo.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText
 .replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime')))
 .replace("'react'",JSON.stringify(import.meta.resolve('react')))
 .replace("'../../lib/cosmetics'",JSON.stringify(cosmeticsURI))
 .replace("'./ChristmasLogo'",JSON.stringify(christmasURI));
const {default:Logo}=await import('data:text/javascript;base64,'+Buffer.from(logoSource).toString('base64'));
const realNow=Date.now;
try{
 Date.now=()=>Date.parse('2026-11-05T12:00:00+01:00');let html=renderToStaticMarkup(createElement(Logo));assert.match(html,/kikalmo-anonymous-v2\.webp/);assert.doesNotMatch(html,/kikalmo-halloween/);
 Date.now=()=>Date.parse('2026-11-06T00:00:00+01:00');html=renderToStaticMarkup(createElement(Logo));assert.match(html,/kikalmo-halloween\.webp/);assert.doesNotMatch(html,/anonymous-v2/);
 Date.now=()=>Date.parse('2026-11-15T00:00:00+01:00');html=renderToStaticMarkup(createElement(Logo));assert.match(html,/Kikalmo · Noël/);assert.match(html,/kikalmo-christmas-v2\.webp/);assert.doesNotMatch(html,/kikalmo-halloween\.webp/);
 Date.now=()=>Date.parse('2027-01-07T00:00:00+01:00');html=renderToStaticMarkup(createElement(Logo));assert.match(html,/kikalmo-stitched\.webp/);assert.doesNotMatch(html,/kikalmo-christmas-v2\.webp/);
}finally{Date.now=realNow;}
console.log('Passed approved asset provenance, alpha preservation, normal-logo event variant and seasonal logo restoration.');
