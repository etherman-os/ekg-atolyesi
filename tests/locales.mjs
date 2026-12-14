import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const axe=require.resolve('axe-core/axe.min.js');
const base=process.env.EKG_ORIGIN??'http://127.0.0.1:8080';
const server=process.env.EKG_ORIGIN?null:spawn(process.execPath,['scripts/serve.mjs'],{stdio:'ignore'});
if(server)await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('reports',{recursive:true});
try{
 for(const [locale,code,path] of [['tr-TR','tr','/'],['en-US','en','/en/'],['es-MX','en','/en/'],['es-ES','es','/es/'],['fr-FR','en','/en/']]){
  const p=await b.newPage({locale,reducedMotion:'reduce',viewport:{width:1440,height:900}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+(code==='es'?'/es/':'/')+'?ritim=mobitz&lead=V4&ref=sinus#simulator',{waitUntil:'networkidle'});
  await p.waitForSelector('#model-canvas[data-ready=true]',{timeout:15000});
  assert.equal(new URL(p.url()).pathname,path);assert.equal(await p.locator('html').getAttribute('lang'),code);
  assert.equal(await p.locator('#lead-select').inputValue(),'V4');assert.ok(await p.locator('#comparison').isVisible());
  if(locale==='fr-FR'||locale==='es-MX'){await p.close();continue;}
  const copy=[],findings=[];
  for(const view of ['simulator','ogren','derivasyonlar','pratik','vakalar','editor','kaynaklar']){
   await p.evaluate(v=>location.hash=v,view);await p.locator('#'+view).waitFor({state:'visible'});
   copy.push(await p.locator('#'+view).innerText());
   if(view==='simulator')for(const r of ['sinus','brady','tachy','af','flutter','pvc','mobitz','vt']){
    await p.locator('[data-rhythm='+r+']').click();
    copy.push(await p.locator('#rhythm-intro').innerText(),await p.locator('#finding').innerText(),await p.locator('#guide-note').innerText());
   }
   await p.setViewportSize({width:1440,height:900});await p.addScriptTag({path:axe});
   const result=await p.evaluate(async()=>{const r=await axe.run();return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary})).slice(0,8),count:v.nodes.length}));});
   if(result.length)findings.push({view,result});
   for(const width of [320,390,768,1024,1440]){
    await p.setViewportSize({width,height:900});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),code+' '+view+' '+width);
   }
  }
  if(code==='es'){
   await p.locator('[data-view=vakalar]').click();await p.locator('#case-reveal').click();
   assert.match(await p.locator('#case-explain').textContent(),/Elevación del ST/);
   await p.locator('[data-language=tr]').click();await p.waitForURL(u=>u.pathname==='/'&&!u.searchParams.has('lang'));
   await p.goto(base+'/',{waitUntil:'networkidle'});assert.equal(await p.locator('html').getAttribute('lang'),'tr');
  }
  await writeFile('reports/'+code+'.txt',copy.join('\n\n'));
  await writeFile('reports/'+code+'-axe.json',JSON.stringify(findings,null,2));
  console.log(code,'PASS seven views, eight rhythm texts, five widths; axe findings:',JSON.stringify(findings.map(x=>({view:x.view,results:x.result.map(y=>[y.id,y.count])}))));
  assert.deepEqual(errors,[]);assert.deepEqual(findings,[],code+' accessibility');await p.close();
 }
}finally{await b.close();if(server)server.kill();}
