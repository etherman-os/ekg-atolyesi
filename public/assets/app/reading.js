import {prepareSignal, phaseTime, repeatEvents, heartState} from './signal.js';

const lang=document.documentElement.lang;
export const phrase=(tr,en,es)=>({tr,en,es})[lang];
const el=id=>document.getElementById(id);

// Render from the same beat and lead as the strip. Highlight the interval
// selected by the phase clock, even for a nonconducted atrial event.
export function phaseStrip(r, lead) {
 for (const button of el('phase-buttons').children){
  const phase=button.dataset.phase;
  const mid=phaseTime(r,phase);
  const start=mid-.30,span=.64;
  const sample=prepareSignal(r,start-.05,start+span+.05);
  let path='',active='',pen=false;
  const trace=Array.from({length:241},(_,i)=>sample(start+span*i/240,lead));
  const gain=30/Math.max(...trace.map(Math.abs),1);
  for(let i=0;i<=240;i++){
   const x=i/2, y=34-gain*trace[i];
   const hit=heartState(r,start+span*i/240).phase===phase;
   const xy=x+' '+y.toFixed(2);
   path+=(i?'L':'M')+xy;
   if(hit)active+=(pen?'L':'M')+xy;
   pen=hit;
  }
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 120 54');
  s.setAttribute('aria-hidden','true');
  s.innerHTML='<path d="'+path+'" fill="none" stroke="#909994" stroke-width="1.35"/><path d="'+active+'" fill="none" stroke="currentColor" stroke-width="2.8"/>';
  button.querySelector('svg')?.remove();button.prepend(s);
 }
}

export function intervals(signal,at){
 const v=repeatEvents(signal,'ventricular',at-14,at).filter(e=>e.t<=at).slice(-7);
 const data=v.slice(1).map((event,i)=>Math.round((event.t-v[i].t)*1000));
 const max=Math.max(1000,...data);
 const graph=el('rr-history');
 graph.replaceChildren();
 for(const n of data){
   const span=document.createElement('span');span.style.setProperty('--height',Math.round(n*44/max)+'px');
   span.textContent=n;graph.append(span)
 }
}

export function readingHint(id){
 if(['sinus','brady','tachy'].includes(id))return phrase('Sayfada altı saniye var. QRS sayısını onla çarpıp yaklaşık hızı bul.','Count QRS complexes over six seconds and multiply by ten to estimate rate.','Cuenta los QRS de seis segundos y multiplica por diez para estimar la frecuencia.');
 if(id==='mobitz')return phrase('P dalgalarını tek tek izle. Her birini QRS izliyor mu?','Follow each P wave. Does a QRS follow every one?','Sigue cada onda P. ¿Todas van seguidas de un QRS?');
 if(id==='pvc'||id==='vt')return phrase('Geniş kompleks bir kez mi geliyor, art arda mı?','Is a wide complex isolated or part of a run?','¿Hay un complejo ancho aislado o varios consecutivos?');
 return phrase('Önce iki R tepesi arasındaki süreleri karşılaştır. Sonra aradaki çizgiye bak.','Compare R–R intervals first, then inspect the trace between them.','Compara los intervalos R–R y observa el trazado entre ellos.');
}

export function paperLesson(){
 const box=document.createElement('section');box.className='paper-lesson';
 box.innerHTML='<h2>'+phrase('Kâğıtta zamanı ölç','Measure time on paper','Mide el tiempo en el papel')+'</h2><div><output for="squares"></output><input min="1" max="25" value="5" type="range" id="squares" aria-label="'+phrase('Küçük kare sayısı','Small squares','Cuadritos')+'"></div><svg viewBox="0 0 500 100" aria-hidden="true"><defs><pattern id="sq" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 20V0H20" fill="none" stroke="#dc9689"/></pattern></defs><rect width="500" height="100" fill="url(#sq)"/><path stroke="#c68577" d="M100 0v100m100 0V0m100 0v100m100 0V0"/><rect id="chosen-range" height="100" fill="#16766b" fill-opacity=".14"/><path id="distance" stroke="#16574e" stroke-width="2"/></svg>';
 document.querySelector('.basics-notes').before(box);
 function update(){
  const count=+el('squares').value;
  box.querySelector('output').textContent=count+phrase(' küçük kare',' small square'+(count===1?'':'s'),count===1?' cuadrito':' cuadritos')+' = '+count*40+' ms';
  el('chosen-range').setAttribute('width',20*count);
  el('distance').setAttribute('d','M1 26V74M1 50H'+(count*20-1)+'m0 -24v48');
 }
 el('squares').oninput=update;update();
}
