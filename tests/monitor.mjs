import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const base=(process.env.EKG_ORIGIN||'http://127.0.0.1:8080').replace(/\/$/,'')+'/';
await mkdir('test-results',{recursive:true});
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({locale:'tr-TR',reducedMotion:'reduce',viewport:{width:1440,height:960}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base,{waitUntil:'networkidle'});
 await p.waitForSelector('#model-canvas[data-ready=true]');
 const results=await p.evaluate(async()=>{
  const root=document.querySelector('script[type=module]').src;
  const {Monitor}=await import(new URL('audio.js',root));
  const {rhythms,repeatEvents}=await import(new URL('signal.js',root));
  const rows=[];
  for(const [name,r] of Object.entries(rhythms))for(const speed of [.25,1,1.5]){
   const rate=24000,seconds=4;
   const ctx=new OfflineAudioContext(1,rate*seconds,rate);
   // OfflineAudioContext is suspended during scheduling. Expose a
   // deterministic running clock while using the actual Web Audio nodes.
   const m=new Monitor();m.context={state:'running',get currentTime(){return clock},
     createOscillator:()=>ctx.createOscillator(),createGain:()=>ctx.createGain()};m.enabled=true;m.timbre=speed===.25?'classic':'soft';
   m.output=ctx.createGain();m.output.gain.value=m.level;m.output.connect(ctx.destination);
   let clock=0;
   for(;clock<seconds;clock+=.025)m.schedule(r,clock*speed,speed);
   const buffer=await ctx.startRendering(),x=buffer.getChannelData(0);
   const starts=[];let last=-rate,peak=0;
   for(let i=0;i<x.length;i++){
    peak=Math.max(peak,Math.abs(x[i]));
    if(Math.abs(x[i])>.002){if(i-last>.04*rate)starts.push(i/rate);last=i}
   }
   const expected=repeatEvents(r,'ventricular',0,seconds*speed).map(b=>b.t/speed).filter(t=>t<seconds-.001);
   const error=Math.max(0,...starts.map((t,i)=>Math.abs(t-expected[i])*1000));
   const crossings=[];
   if(starts[0]!=null)for(let j=Math.ceil(starts[0]*rate);j<(starts[0]+.034)*rate;j++)if(x[j]<0&&x[j+1]>=0)crossings.push(j);
   const hz=crossings.length>2?rate*(crossings.length-1)/(crossings.at(-1)-crossings[0]):null;
   rows.push({name,speed,expected,starts,error,peak,hz});
  }
  return rows;
 });
 await writeFile('test-results/pulse.json',JSON.stringify(results,null,2));
 for(const r of results){
  assert.equal(r.starts.length,r.expected.length,JSON.stringify(r));
  assert.ok(r.error<1.5 && r.peak<.08 && r.peak>.02,JSON.stringify(r));
  assert.ok(Math.abs(r.hz-(r.speed===.25?880:660))<4,JSON.stringify(r));
 }
 console.log('Offline audio',results.length,'runs,',results.reduce((n,r)=>n+r.starts.length,0),'tones, max onset difference (ms)',Math.max(...results.map(r=>r.error)));
 await p.locator('#live-flow').click();
 await p.waitForSelector('.live-chart');
 const read=()=>p.evaluate(()=>[document.querySelector('#single-chart canvas').toDataURL(),document.querySelector('#single-chart .chart-cursor').style.transform]);
 const first=await read();
 await p.waitForTimeout(540);
 const second=await read();
 assert.notEqual(first[0],second[0],'scrolling waveform');
 await p.locator('#sound').click();await p.locator('#timbre').selectOption('classic');
 await p.locator('#level').fill('18');
 assert.equal(await p.locator('#level-now').innerText(),'18%');
 await p.locator('#focus-mode').click();
 await p.locator('[data-model-mode=cavities]').click();
 await p.screenshot({path:'test-results/focus.jpg',quality:90});
 await p.locator('#play').click();
 await p.locator('#timeline').waitFor();
 const a=await read();await p.waitForTimeout(250);const c=await read();assert.deepEqual(c,a);
 await p.locator('#fit-heart').click();
 await p.locator('#single-chart').click({position:{x:130,y:94}});
 await p.keyboard.press('Escape');
 await p.locator('#sound').click();
 assert.ok(await p.locator('#monitor-settings').isHidden());
 await p.locator('#tour-open').click();
 assert.equal(await p.locator('#clock').innerText(),'0.26 s');
 assert.deepEqual(errors,[]);
 console.log('PASS rolling, level, tone, freeze, chambers, focus, return to lesson');
}finally{await b.close()}
