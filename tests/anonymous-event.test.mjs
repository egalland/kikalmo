import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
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
