import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {checkFit} from './fit.mjs';
const base=(process.env.EKG_ORIGIN??'http://127.0.0.1:8080').replace(/\/$/,'')+'/';
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1470,height:880},deviceScaleFactor:1,locale:'tr-TR',reducedMotion:'reduce'});
 const errors=[];
 p.on('request',r=>{if(/\.glb|heart-poster/.test(r.url()))errors.push(r.url())});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'?ritim=mobitz&study=1',{waitUntil:'networkidle'});
 await p.locator('#model-canvas[data-ready=true]').waitFor();
 await p.locator('#tour').waitFor({state:'visible',timeout:5000});
 console.log('Initial fit',await checkFit(p));
 await p.locator('#tour-next').hover();
 assert.notEqual(await p.locator('#tour-next').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(241, 242, 237)');
 const next=()=>p.locator('#tour-next').click();
 const read=()=>p.locator('#tour-text').innerText();
 for(const [id,count] of Object.entries({mobitz:6,sinus:6,brady:6,tachy:6,af:4,flutter:4,pvc:4,vt:3})){
  if(id!=='mobitz'){await p.locator('[data-rhythm='+id+']').click();await p.locator('#tour-open').click()}
  for(let i=1;i<=count;i++){
   assert.equal(await p.locator('#tour-index').innerText(),i+' / '+count);
   assert.ok((await read()).length>12);
   if(id==='mobitz'&&i===4){
     assert.match(await read(),/Dördüncü P/);
     await p.screenshot({path:'test-results/blocked.jpg',quality:84,scale:'css'});
   }
   if(id==='mobitz'&&i===5){
     assert.match(await p.locator('#phase-current').innerText(),/İletilmeyen P/);
     assert.equal(await p.locator('#clock').innerText(),'2.76 s');
   }
   if(i<count)await next();
  }
  await p.locator('#tour-close').click();
  assert.ok(await p.locator('#timeline').isVisible());
  console.log('guided',id,count);
 }
 await p.setViewportSize({width:390,height:844});
 await p.locator('#mobile-rhythm').selectOption('mobitz');
 await p.locator('#tour-open').click();await next();await next();await next();
 await p.locator('#paper').scrollIntoViewIfNeeded();
 await p.evaluate(()=>window.scrollBy(0,document.querySelector('#paper').getBoundingClientRect().top-12));
 await p.screenshot({path:'test-results/phone-study.jpg',scale:'css',quality:86});
 await p.emulateMedia({reducedMotion:'no-preference'});
 await next();
 await p.getByText(/Uyarı ventriküllere geçmedi/).first().waitFor({timeout:6000});
 await p.locator('#tour-close').click();
 assert.deepEqual(errors,[]);
 console.log('PASS animated reveal and all exercises');
}finally{await b.close()}
