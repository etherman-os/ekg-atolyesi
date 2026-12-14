const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
const [base,name]=process.argv.slice(2);
fs.mkdirSync('test-results',{recursive:true});
(async()=>{const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
for(const [w,h] of [[1440,960],[390,844]]){
const p=await browser.newPage({viewport:{width:w,height:h},locale:'tr-TR',deviceScaleFactor:1,reducedMotion:'reduce'});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(base,{waitUntil:'networkidle'});
await p.waitForSelector('#model-canvas[data-ready=true]',{timeout:18000});
await p.evaluate(()=>document.fonts.ready);
await p.locator('[data-phase=r]').click();
await p.evaluate(()=>{window.scrollTo(0,0);return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))});
assert.equal(await p.locator('#lead-select').inputValue(),'II');
assert.equal(await p.locator('#clock').textContent(),'0.41 s');
assert.deepEqual(errors,[]);
const file='test-results/'+name+'-'+w+'.png';
await p.screenshot({path:file,fullPage:true});
console.log(file,p.url(),await p.title(),fs.statSync(file).size);
await p.close()
}
}finally{await browser.close()}})()
