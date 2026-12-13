import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = (process.env.EKG_ORIGIN || 'http://127.0.0.1:8080').replace(/\/$/,'')+'/';
const browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const p = await browser.newPage({locale:'tr-TR',reducedMotion:'reduce',viewport:{width:1440,height:940}});
  const errors = [];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.goto(base,{waitUntil:'networkidle'});
  await p.waitForSelector('#model-canvas[data-ready=true]');
  await p.locator('[data-model-mode=anatomy]').click();
  const frame = async t=>{
    await p.locator('#timeline').evaluate((x,t)=>{
      x.value=t; x.dispatchEvent(new Event('input',{bubbles:true}));
    },t);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
    return p.locator('#model-canvas canvas').screenshot();
  };
  const rest = await frame(.1);
  const atria = await frame(.34);
  const systole = await frame(.56);
  assert.ok(!rest.equals(atria),'atrial movement');
  assert.ok(!rest.equals(systole),'ventricular movement');
  assert.ok(rest.equals(await frame(.1)),'same phase must reproduce the same pose');
  await p.locator('[data-model-mode=electrical]').click();
  const signal=await frame(.41);
  assert.ok(!signal.equals(await frame(.45)),'electrical activity');
  for (const code of ['es','en','tr']){
    await p.locator('[data-language='+code+']').click();
    await p.waitForSelector('html[lang='+code+'] #model-canvas[data-ready=true]');
    assert.ok(p.url().startsWith(base),'language navigation escaped the build');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: atria, ventricular movement, rewind, conduction, manual ES/EN/TR and assets.');
} finally { await browser.close() }
