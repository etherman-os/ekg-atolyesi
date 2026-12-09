import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {rhythms,leads,prepareSignal,heartState,phaseTime,repeatEvents} from '../public/assets/app/signal.js';
test('eight rhythms, twelve leads, finite signals and animation states',()=>{
 assert.equal(Object.keys(rhythms).length,8); assert.equal(leads.length,12);
 for(const [name,r] of Object.entries(rhythms)){
  const signal=prepareSignal(r,-1,12);
  for(let t=-1;t<=12;t+=.013){
   for(const lead of leads)assert.ok(Number.isFinite(signal(t,lead)),name+' '+lead);
   const state=heartState(r,t);
   assert.ok(Number.isFinite(state.atrial)&&Number.isFinite(state.ventricular),name);
  }
  assert.ok(repeatEvents(r,'ventricular',0,60).length>0);
 }
});
test('Mobitz blocked atrial phase and ventricular count',()=>{
 const r=rhythms.mobitz; assert.equal(r.atrial.length,4);assert.equal(r.ventricular.length,3);
 assert.equal(heartState(r,phaseTime(r,'b')).blocked,true);
});
test('model checksum matches source manifest',async()=>{
 const m=JSON.parse(await readFile(new URL('../public/models/manifest.json',import.meta.url),'utf8'));
 const data=await readFile(new URL('../public/models/heart.glb',import.meta.url));
 assert.equal(createHash('sha256').update(data).digest('hex'),m.runtime.sha256);
});
