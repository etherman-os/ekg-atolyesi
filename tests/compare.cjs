require('node:fs').mkdirSync('test-results',{recursive:true});
const pw=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
const p=await b.newPage({viewport:{width:1440,height:960},locale:'tr-TR',reducedMotion:'reduce'}),errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])});
await p.goto(process.argv[2],{waitUntil:'networkidle'});
await p.screenshot({path:'test-results/duo.jpg',quality:89});
for(const width of [1440,390,320]){
 await p.setViewportSize({width,height:900});
 await p.locator(width===1440?'#wide':'#phone').click();
 for(const mode of ['pair','split']){
  await p.locator('[data-view='+mode+']').click();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.waitForFunction(()=>[...document.images].every(i=>i.naturalWidth>0&&i.complete));
  if(mode==='split'){
   await p.locator('#slide').fill('34');
   assert.equal(await p.locator('.overlay').evaluate(e=>e.style.getPropertyValue('--left')),'34%');
  }
 }
}
await p.setViewportSize({width:1440,height:960});
await p.locator('#wide').click();
await p.locator('[data-view=live]').click();
for(const f of await p.locator('iframe').all()){
 const sub=f.contentFrame();
 await sub.locator('#model-canvas[data-ready=true]').waitFor({timeout:30000});
 console.log('Loaded',await f.getAttribute('title'),await sub.locator('#rhythm-name').innerText());
}
await p.screenshot({path:'test-results/liveduo.jpg',quality:85});
await p.locator('#rhythm').selectOption('mobitz');
for(const f of await p.locator('iframe').all()){
 const sub=f.contentFrame();
 await sub.locator('#rhythm-name').filter({hasText:/Mobitz/}).waitFor();
 assert.equal(await sub.locator('#lead-select').inputValue(),'II');
}
await p.locator('[data-view=pair]').click();
assert.equal(p.frames().length,1);assert.deepEqual(errors,[]);
console.log('PASS comparison checks');
}finally{await b.close()}})()
