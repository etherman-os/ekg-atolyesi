const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
let english=!/^tr(?:-|$)/i.test(navigator.language),phone=innerWidth<760,view='pair';
function lang(){
 document.documentElement.lang=english?'en':'tr';
 document.title=english?'Sol 6.2 and Astra 6.3 · ECG Workshop':'Sol 6.2 ve Astra 6.3 · EKG Atölyesi';
 for(const el of all('[data-en]')){
   el.dataset.tr??=el.textContent;el.textContent=english?el.dataset.en:el.dataset.tr;
 }
 for(const el of all('[data-label]')){
   el.dataset.trLabel??=el.getAttribute('aria-label');
   el.setAttribute('aria-label',english?el.dataset.label:el.dataset.trLabel);
 }
 $('#lang').textContent=english?'Türkçe':'English';
}
function scale(){
 for(const frame of all('iframe')){
  const wrap=frame.parentElement;
  const w=phone?390:1440,h=phone?844:1120;
  const ratio=wrap.clientWidth/w;
  frame.width=w;frame.height=h;
  frame.style.transform='scale('+ratio+')';
  wrap.style.height=(Math.ceil(h*ratio)+2+(innerWidth<=760?36:0))+'px';
 }
}
function live(){
 $('#frames').replaceChildren();
 if(view!=='live')return;
 for(const [path,name] of [['sol/','Sol 6.2'],['../','Astra 6.3']]){
  const wrap=document.createElement('div'),frame=document.createElement('iframe');
  frame.title=name;
  const url=new URL(path,location.href);
  url.searchParams.set('ritim',$('#rhythm').value);
  url.searchParams.set('lead','II');
  // Use the dedicated language URL without writing the user's preference.
  if(english)url.pathname+='en/';
  frame.src=url;wrap.append(frame);$('#frames').append(wrap);
 }
 scale();
}
function render(){
 const w=phone?390:1440;
 document.body.classList.toggle('phone',phone);
 document.body.classList.toggle('split',view==='split');
 $('#phone').setAttribute('aria-pressed',String(phone));
 $('#wide').setAttribute('aria-pressed',String(!phone));
 for(const b of all('[data-view]')){
   const active=b.dataset.view===view;
   b.setAttribute('aria-pressed',String(active));$('#'+b.dataset.view).hidden=!active;
 }
 for(const img of all('img')){
   const src=(img.alt==='Sol 6.2'?'sol-6.2-':'astra-6.3-')+w+'.png';
   img.src=src;
   if(img.parentElement.tagName==='A')img.parentElement.href=src;
 }
 $('#size').textContent=phone?'390 × 844':'1440 × 960';
 $('#oldfile').href='sol-6.2-'+w+'.png';$('#newfile').href='astra-6.3-'+w+'.png';
 live();
}
for(const b of all('[data-view]'))b.onclick=()=>{view=b.dataset.view;render()};
$('#phone').onclick=()=>{phone=true;render()};
$('#wide').onclick=()=>{phone=false;render()};
$('#lang').onclick=()=>{english=!english;lang();live()};
$('#rhythm').onchange=live;
$('#slide').oninput=e=>$('.overlay').style.setProperty('--left',e.target.value+'%');
window.addEventListener('resize',scale);
lang();render();
