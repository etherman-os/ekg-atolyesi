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

import {buildAtlas} from '../public/assets/app/anatomy.js';
import {stopsFor} from '../public/assets/app/study.js';
test('the procedural heart generates complete, finite anatomy independently of the reference GLB',()=>{
 const parts=new Set();
 buildAtlas((id,g)=>{
  parts.add(id);
  assert.ok(g.index.count>0);
  for(const attr of ['normal','color','position'])assert.ok(g.attributes[attr].array.every(Number.isFinite),id);
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count),id);
  assert.ok(g.boundingSphere.radius<2,id);
 });
 assert.equal(parts.size,14);
});
test('guided beats follow synthetic events in every language',()=>{
 for(const [id,r] of Object.entries(rhythms))for(const lang of ['tr','en','es']){
  const list=stopsFor(id,r,lang);
  assert.equal(list.filter(s=>s.ask).length,1);
  for(const [i,s] of list.entries()){
   assert.ok(s.text.length>10);
   assert.ok(s.time>(list[i-1]?.time??0)&&s.time<6);
  }
 }
 const m=rhythms.mobitz, stops=stopsFor('mobitz',m,'tr');
 assert.equal(heartState(m,1.91).phase,'a');
 const held=heartState(m,stops[4].time);
 assert.ok(held.blocked && held.ventricular===0 && held.ventricularPath===-1);
 assert.equal(heartState(m,stops[5].time).phase,'r');
});
