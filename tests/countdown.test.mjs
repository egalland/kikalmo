import ts from 'typescript';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const js=ts.transpileModule(readFileSync('lib/countdown.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {synchronizeCountdown:sync,countdownRemaining:left,countdownFraction:fraction}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const snap={game:'game',round:1,phase:'guess',deadline:125000,serverNow:100000};
let clock=sync(null,snap,2000);assert.equal(left(clock,2000),25000);assert.equal(fraction(clock,2000),1);assert.equal(left(clock,7000),20000);
// A slower network response must not refill the current bar.
clock=sync(clock,{...snap,serverNow:100800},3000);assert.equal(left(clock,3000),24000);
clock=sync(clock,{...snap,serverNow:102000},4100);assert.equal(left(clock,4100),22900);
clock=sync(clock,{...snap,serverNow:104000},5000);assert.equal(left(clock,5000),21000);
assert.equal(left(clock,99000),0);assert.equal(fraction(clock,99000),0);
// Early reveal and next round each have their own full-duration scale.
clock=sync(clock,{...snap,phase:'reveal',serverNow:105000,deadline:110000},8000);assert.equal(left(clock,8000),5000);assert.equal(fraction(clock,8000),1);
clock=sync(clock,{...snap,round:2,serverNow:110000,deadline:135000},13000);assert.equal(left(clock,13000),25000);
// A late arrival gets the remaining time, not another 25 seconds.
clock=sync(null,{...snap,serverNow:121000},7000);assert.equal(left(clock,7000),4000);assert.ok(fraction(clock,7000)<.21);
assert.equal(left(clock,25000),0); // resumed background tab
assert.equal(left(sync(null,{...snap,deadline:Infinity},0),0),0);
assert.equal(left(sync(null,{...snap,serverNow:99000},0),0),25000);
const podium=sync(null,{...snap,phase:'podium',deadline:160000},0);assert.equal(left(podium,0),60000);assert.equal(fraction(podium,30000),.5);
const realDate=Date.now;Date.now=()=>9999999999999;assert.equal(left(clock,8000),3000);Date.now=realDate;
console.log('Passed: smooth monotonic countdown, delayed sync, no refill, early reveal, phase reset, late arrival, hidden tab, wall-clock jumps, 25-second clamping.');

const launch=sync(null,{game:'launch',round:0,phase:'countdown',serverNow:100000,deadline:110000},0);assert.equal(left(launch,0),10000);assert.equal(fraction(launch,0),1);assert.equal(left(launch,5000),5000);

for (const duration of [15000,20000,25000,30000,35000]) {
 const question={...snap,roundDurationMs:duration,deadline:snap.serverNow+duration};
 const clock=sync(null,question,0);
 assert.equal(left(clock,0),duration);assert.equal(fraction(clock,duration/2),.5);
 assert.equal(left(clock,duration),0);
 assert.equal(left(sync(null,{...question,serverNow:question.deadline-2000},0),0),2000);
 assert.equal(fraction(sync(null,{...question,phase:'reveal',deadline:snap.serverNow+5000},0),0),1);
}
console.log('Passed all shared quiz clocks, late arrival, midpoint scoring scale and early reveal duration.');
