import {plate} from './plates.js';
import {phrase, paperLesson} from './reading.js';
import { translate } from './i18n.js';
import { Chart } from './chart.js';
import { cases, createCase } from './cases.js';
import { leadInfo, lessons } from './content.js';
import { icon } from './icons.js';
import { leadOrder, leads, rhythms } from './signal.js';

const lang = document.documentElement.lang;
const text = (tr,en) => translate(lang,tr,en);
const $ = (selector,root=document) => root.querySelector(selector);
const $$ = (selector,root=document) => [...root.querySelectorAll(selector)];
const electrodes = [
  ['RA','Sağ kol','Right arm','Frontal düzlem için sağ kol elektrodu.','Right arm electrode for the frontal plane.'],
  ['LA','Sol kol','Left arm','Frontal düzlem için sol kol elektrodu.','Left arm electrode for the frontal plane.'],
  ['RL','Sağ bacak','Right leg','Referans / ortak-mod gürültü kontrolü. Bu elektrot ayrı bir EKG derivasyonu oluşturmaz.','Reference / common-mode noise control. This electrode does not produce a separate ECG lead.'],
  ['LL','Sol bacak','Left leg','İnferior derivasyonlar için sol bacak elektrodu.','Left leg electrode for the inferior leads.'],
  ['V1','Sternumun sağı','Right sternal border'],
  ['V2','Sternumun solu','Left sternal border'],
  ['V3','V2 ve V4 arası','Between V2 and V4'],
  ['V4','Sol midklaviküler','Left midclavicular'],
  ['V5','Sol anterior aksiller','Left anterior axillary'],
  ['V6','Sol midaksiller','Left midaxillary'],
];
const rateLimits = {
  sinus:[60,100], brady:[38,59], tachy:[101,155], af:[58,160], flutter:[135,165],
  pvc:[60,100], mobitz:[43,66], vt:[130,190],
};
function intro(kicker,title,description) {
  return `<div class="hero"><div><h1>${title}</h1><p>${description}</p></div></div>`;
}
function escape(v) { const span = document.createElement('span'); span.textContent = v; return span.innerHTML.replaceAll('"','&quot;'); }

function installBasics(api) {
  const target = $('#ogren');
  target.innerHTML = intro(text('EKG temelleri','ECG foundations'),text('EKG nasıl çekilir?','How is an ECG recorded?'),
    text('EKG, kalbin elektriksel aktivitesini vücut yüzeyinden kaydeder. Şemada elektrotları seçerek derivasyonlarla ilişkilerini incele.','An ECG records the heart’s electrical activity at the body surface. Select electrodes on the diagram to see how they relate to the leads.')) + `
   <div class="placement-grid">
    <article class="panel"><div class="panel-head"><h2>${text('Elektrot yerleşimi','Electrode placement')}</h2><span class="mono" id="placement-count">0 / 10</span></div>
     <div class="segment views">
      <button data-plate="chest" aria-pressed="true">${phrase('Göğüs','Chest','Tórax')}</button>
      <button data-plate="limbs" aria-pressed="false">${phrase('Kollar ve bacaklar','Arms and legs','Brazos y piernas')}</button>
     </div>
     ${['chest','limbs'].map((kind,i)=>`<div class="torso" data-diagram="${kind}" ${i?'hidden':''}>
       <div class="torso-direction mono"><span>${text('Hastanın sağı','Patient right')}</span><span>${text('Hastanın solu','Patient left')}</span></div>
       ${plate(!i,text('Hastanın sağı ekranın solundadır','Patient’s right is on the left of the screen'))}
     </div>`).join('')}
     <p class="section-note">${phrase('Önden görünüm. V6, göğsün sol yanındaki orta aksiller hat üzerindedir.','Front schematic. V6 sits on the side of the chest on the left midaxillary line.','Vista frontal esquemática. V6 se sitúa en el costado, en la línea axilar media izquierda.')}</p>
    </article>
    <article class="panel placement-text">
     <div class="panel-head"><h2>${text('10 elektrot, 12 derivasyon','10 electrodes, 12 leads')}</h2><button type="button" class="square" id="electrode-reset" aria-label="${text('Elektrotları kaldır','Remove all electrodes')}">${icon('reset',16)}</button></div>
     <div class="placement-body"><p>${text('Dört ekstremite ve altı göğüs elektrodu kullanılır. Bu elektrotlardan alınan sinyallerle 12 derivasyon elde edilir.','Four limb electrodes and six chest electrodes are used. Different combinations of electrical references create 12 views.')}</p>
      <div class="placement-buttons">${electrodes.map(([id])=>`<button type="button" class="outline" data-electrode="${id}" aria-pressed="false">${id}</button>`).join('')}</div>
      <div id="electrode-detail" class="electrode-detail" role="status"></div>
      <a id="electrode-link" class="outline" href="#derivasyonlar" hidden>${text('Atlası aç','Open atlas')} ${icon('arrow',15)}</a>
     </div>
    </article>
   </div>
   <div class="basics-notes">
    <section><h2>${text('Kayıt öncesi','Before acquisition')}</h2><p>${text('Hastaya işlemi anlat ve rahat bir pozisyonda dinlenmesini sağla. Cildi hazırla, kablo ve elektrot etiketlerini doğrula. Göğüs elektrotlarının yerini kaburgalar arasındaki boşlukları sayarak belirle. Elektrotların yeri değişirse EKG kaydı da değişebilir.','Explain the recording and allow the person to rest comfortably. Prepare the skin and verify cable and electrode labels. Locate chest landmarks by counting the interspaces. Changing the placement can change the tracing.')}</p></section>
    <section><h2>${text('EKG kâğıdı','Reading the strip')}</h2><p>${text('Standart hızda bir küçük kare 40 ms, bir büyük kare 200 ms’dir. 10 mm/mV kazançta dikey 10 mm, 1 mV’a karşılık gelir. Önce hız ve düzeni, sonra P–QRS ilişkisini incele.','At standard paper speed, a small square represents 40 ms and a large square 200 ms. At 10 mm/mV, 10 vertical millimetres represent 1 mV. Start with rate and regularity, then inspect the P-to-QRS relationship.')}</p></section>
    <section><h2>${text('Elektrik ve kasılma','Electricity and contraction')}</h2><p>${text('P atriyal depolarizasyonu, QRS ventriküler depolarizasyonu, T ventriküler repolarizasyonu gösterir. Kalbin kasılmaları elektriksel uyarıyı izler. Zaman çubuğuyla EKG ve 3B kalp modelini birlikte inceleyebilirsin.','P represents atrial depolarization, QRS ventricular depolarization and T ventricular repolarization. Contraction follows electrical activation. Use the timeline to inspect the ECG and 3D model together.')}</p></section>
   </div>
   <a class="section-jump" href="#derivasyonlar">${text('12 derivasyon atlasına geç','Go to the 12-lead atlas')} ${icon('arrow')}</a>`;
  paperLesson();
  let selected = null;
  const placed = new Set();
  function switchPlate(name){
    $$('[data-diagram]').forEach(el=>el.hidden=el.dataset.diagram!==name);
    $$('[data-plate]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.plate===name)));
  }
  $$('[data-plate]').forEach(el=>el.onclick=()=>switchPlate(el.dataset.plate));
  function show() {
    $('#placement-count').textContent = placed.size + ' / 10';
    $$('[data-electrode]',target).forEach(b => {
      b.setAttribute('aria-pressed', String(placed.has(b.dataset.electrode)));
      b.classList.toggle('current',b.dataset.electrode === selected);
    });
    const electrode = electrodes.find(e=>e[0]===selected);
    const detail = $('#electrode-detail'), link = $('#electrode-link');
    link.hidden = !selected || selected === 'RL';
    if (!electrode) {
      detail.textContent = text('Şemada veya listede bir elektrot seç.','Select an electrode on the diagram or from the list.');
      return;
    }
    const [id] = electrode;
    const [trTitle,enTitle] = electrode.slice(1,3);
    detail.innerHTML = `<strong>${id} · ${text(trTitle,enTitle)}</strong><p>${id.startsWith('V') ? leadInfo[id][2][lang] : text(electrode[3],electrode[4])}</p>`;
  }
  $$('[data-electrode]',target).forEach(b=>b.addEventListener('click',()=>{
    selected=b.dataset.electrode; placed.add(selected); switchPlate(selected.startsWith('V')?'chest':'limbs');show();
  }));
  $('#electrode-reset').addEventListener('click',()=>{ placed.clear(); selected=null;switchPlate('chest');show(); });
  $('#electrode-link').addEventListener('click',e=>{
    e.preventDefault();
    if (selected) api.showLead(selected.startsWith('V') ? selected : selected==='LA' ? 'I' : 'II');
  });
  show();
}

function installCases(api) {
  const target = $('#vakalar');
  const regionNames = {
    none:text('Bölgesel ST değişikliği yok','No regional ST change'), anterior:text('Anterior','Anterior'),
    inferior:text('İnferior','Inferior'), lateral:text('Lateral','Lateral'),
  };
  const presentations = {
    acs:text('Göğüste baskı','Chest pressure'), potassium:text('Kas güçsüzlüğü','Muscle weakness'), palpitations:text('Çarpıntı','Palpitations'),
  };
  const observations = {
    acs:{ bp:'148/88', rr:20, spo2:96, source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10691881/' },
    potassium:{ bp:'106/68', rr:18, spo2:97, source:'https://litfl.com/hyperkalaemia-ecg-library/' },
    palpitations:{ bp:'124/78', rr:17, spo2:98, source:'https://litfl.com/atrial-fibrillation-ecg-library/' },
  };
  const activeCase = () => cases[selector.value];
  target.innerHTML = intro(text('Acil vaka simülasyonu','Emergency department simulation'),
    text('EKG ve tahlil zaman çizelgesi','ECG and lab timeline'),
    text('Bir başvuru seç. Önce EKG’yi değerlendir, sonra vaka ilerledikçe açılan sentetik sonuçları şeritle karşılaştır.','Choose a presentation. Read the initial ECG, then compare it with synthetic results as they arrive in the case.')) + `
    <div class="cases-grid">
     <section class="panel">
      <div class="panel-head"><h2>${text('Başvuru','Presentation')}</h2><label class="sr-only" for="case-select">${text('Vaka','Case')}</label><select class="select-plain" id="case-select">${Object.entries(cases).map(([id,c])=>`<option value="${id}">${presentations[id]}</option>`).join('')}</select></div>
      <div class="case-history"><h3 id="case-title"></h3><p id="case-history"></p><dl class="case-vitals" id="case-vitals"></dl></div>
      <label class="strip-caption" for="case-lead"><span>${text('İncelenen derivasyon','Lead under review')}</span><select id="case-lead" class="select-plain">${leads.map(id=>`<option>${id}</option>`).join('')}</select></label>
      <div class="paper"><div id="case-preview" class="chart"><canvas aria-hidden="true"></canvas><span class="chart-lead mono"></span></div></div>
      <details id="case-full"><summary>${text('12 derivasyonlu kaydı incele','Inspect the 12-lead recording')}</summary><div id="case-matrix" class="multi-chart"></div></details>
      <div class="case-actions"><button type="button" id="case-open" class="solid">${text('Simülatörde aç','Open in simulator')} ${icon('arrow',15)}</button><button type="button" id="case-reveal" class="outline" aria-expanded="false">${text('Bulguları aç','Reveal findings')}</button></div>
      <div class="case-history" id="case-explain" hidden></div>
     </section>
     <section class="panel">
      <div class="panel-head"><h2>${text('Sonuçlar','Results')}</h2><output class="mono" id="case-clock">0 min</output></div>
      <div class="case-time"><label class="sr-only" for="case-time">${text('Vaka zamanı','Case time')}</label><input id="case-time" type="range" value="0" min="0" max="90" step="1"><button class="outline" id="next-lab">${text('Sonraki sonuç','Next result')}</button></div>
      <ul id="case-results" class="case-results"></ul>
      <p class="case-calibration">${text('Dakikalar bu simülasyona aittir. Gerçek örnekleme aralıkları ve eşik değerler kullanılan test ve klinik protokole göre değişir.','Times are specific to this simulation. Real sampling intervals and thresholds depend on the assay and clinical pathway.')}</p>
     </section>
    </div>
    <section class="panel studio">
     <div class="panel-head"><h2>${text('Kendi patolojini oluştur','Build a pathology scenario')}</h2></div>
     <p>${text('Ritim, hız ve dalga biçimini değiştir. Sentetik örneği önizle, kendi adınla kaydet veya simülatörde aç.','Change the rhythm, rate and waveform. Preview the synthetic example, save it under your own name or open it on the 3D heart.')}</p>
     <p class="section-note">${lang==='es'?'Usa solo datos ficticios. No introduzcas información de pacientes. Los casos se guardan en este navegador.':text('Yalnızca kurgusal veriler kullan. Gerçek hasta bilgisi girme. Vakalar bu tarayıcıda saklanır.','Use fictional data only. Do not enter patient information. Cases are stored in this browser.')}</p><form id="studio-form" class="studio-fields">
      <label>${text('Vaka adı','Case name')}<input name="caseName" type="text" maxlength="70" placeholder="${text('Ör. İnferior ST örneği','e.g. Inferior ST example')}"></label>
      <label>${text('Temel ritim','Base rhythm')}<select name="base">${Object.entries(lessons).map(([id,l])=>`<option value="${id}">${l.name[lang]}</option>`).join('')}</select></label>
      <label>${text('Ventrikül hızı','Ventricular rate')} <output id="studio-rate"></output><input type="range" name="rate" min="60" max="100" value="72"></label>
      <label>${text('ST dağılımı','ST territory')}<select name="territory">${Object.entries(regionNames).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label>
      <label>${text('ST düzeyi','ST level')} <output id="studio-st"></output><input type="range" name="elevation" min="-.3" max=".45" step=".01" value="0"></label>
      <label>${text('T dalgası ölçeği','T-wave scale')} <output id="studio-t"></output><input type="range" name="tScale" min=".5" max="2.5" step=".05" value="1"></label>
      <label>${text('Önizleme derivasyonu','Preview lead')}<select name="primaryLead">${leads.map(id=>`<option ${id==='II'?'selected':''}>${id}</option>`).join('')}</select></label>
      <label>${text('Tahlil notu (isteğe bağlı)','Lab note (optional)')}<input name="lab" type="text" maxlength="120" placeholder="${text('Ör. K⁺ 6,1 mmol/L','e.g. K⁺ 6.1 mmol/L')}"></label>
     </form>
     <div class="paper"><div id="studio-preview" class="chart"><canvas aria-hidden="true"></canvas><span class="chart-lead mono"></span></div></div>
     <div class="case-actions"><button type="button" class="solid" id="studio-open">${text('Simülatörde aç','Open in simulator')} ${icon('arrow',15)}</button><button type="button" class="outline" id="studio-save">${text('Vakayı kaydet','Save case')}</button><output id="studio-status" class="mono" aria-live="polite"></output></div>
     <div id="studio-saved" class="studio-saved"></div>
    </section>
    <p class="section-note"><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10691881/" target="_blank" rel="noopener">ACC · ${text('Acilde akut göğüs ağrısı değerlendirmesi','Acute chest pain evaluation in the ED')} ${icon('external',13)}</a> · <a href="https://litfl.com/hyperkalaemia-ecg-library/" target="_blank" rel="noopener">LITFL · ${text('Hiperkalemi','Hyperkalemia')} ${icon('external',13)}</a></p>`;
  const studio=$('.studio'),editor=$('#editor');
  editor.innerHTML=intro('',phrase('Vaka editörü','Case editor','Editor de casos'),phrase('Ritmi, hızı ve dalga biçimini ayarlayarak EKG kaydını incele.','Choose a rhythm. Watch the trace as you adjust rate or waveform.','Elige un ritmo y observa el trazado al cambiar la frecuencia o la forma de onda.'));
  editor.append(studio);
  const editLink=document.createElement('a');
  editLink.href='#editor';editLink.className='section-jump';editLink.textContent=phrase('Kendi vakanı oluştur','Create a case','Crear un caso')+' ↗';
  target.append(editLink);
  studio.querySelector('h2').textContent=phrase('Kayıt ayarları','Recording settings','Ajustes del registro');
  studio.querySelector('p').remove();
  const preview=document.createElement('div');preview.className='editor-preview';
  const caption=document.createElement('h2');caption.textContent=phrase('Önizleme','Preview','Vista previa');
  preview.append(caption,studio.querySelector('.paper'),studio.querySelector('.case-actions'),studio.querySelector('.studio-saved'));
  studio.append(preview);
  const resetButton=document.createElement('button');resetButton.type='button';resetButton.id='reset-studio';
  resetButton.textContent=phrase('Sıfırla','Reset','Restablecer');
  resetButton.onclick=()=>{form.reset();setRate(true);updateStudio();$('#studio-status').textContent=''};
  studio.querySelector('.panel-head').append(resetButton);
  const selector = $('#case-select'), slider = $('#case-time');
  $('#case-results').setAttribute('aria-live','polite');
  $('#vakalar .hero h1').textContent=phrase('Acil vakalar','Emergency cases','Casos de urgencias');
  $('#vakalar .hero p').textContent=phrase('Kurgusal bir vaka seç. Önce EKG’yi yorumla, sonra tahlil sonuçlarını sırayla aç.','Choose a fictional case. Read the strip first, then review each result as it arrives.','Elige un caso ficticio. Lee la tira y revisa tu interpretación a medida que lleguen los resultados.');
  const caseChart = new Chart($('#case-preview'));
  const studioChart = new Chart($('#studio-preview'));
  const caseLead = $('#case-lead');
  caseLead.value = activeCase().scenario.primaryLead;
  caseLead.addEventListener('change',populateCase);
  const caseSignals = Object.fromEntries(Object.entries(cases).map(([id,c])=>[id,createCase(c.name[lang],c.scenario).rhythm]));
  const matrix = leadOrder.map(id=>{
    const button=document.createElement('button');
    button.type='button'; button.className='chart';
    button.setAttribute('aria-label',text('Derivasyon ','Lead ')+id);
    button.innerHTML='<canvas aria-hidden="true"></canvas><span class="chart-lead mono"></span>';
    $('#case-matrix').append(button);
    button.addEventListener('click',()=>{caseLead.value=id; populateCase();});
    return new Chart(button,id,true);
  });
  $('#case-full').addEventListener('toggle',populateCase);
  function populateCase() {
    const c = activeCase();
    $('#case-title').textContent = phrase('Öykü','History','Historia');
    $('#case-history').textContent = c.history[lang];
    $('#case-explain').innerHTML = `<h3>${c.name[lang]}</h3><strong>${c.clue[lang]}</strong><p>${c.explain[lang]}</p>`;
    const signal=caseSignals[selector.value], vitals=observations[selector.value];
    $('#case-vitals').innerHTML = [[text('Kan basıncı','Blood pressure'),vitals.bp+' mmHg'],[text('Solunum','Respirations'),vitals.rr+text(' /dk',' /min')],['SpO₂',vitals.spo2+'%']].map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
    caseChart.set(signal,caseLead.value);
    if ($('#case-full').open) for (const chart of matrix) {
      chart.set(signal,chart.lead,0,2.5);
      chart.el.setAttribute('aria-pressed',String(chart.lead===caseLead.value));
    }
    const minute = Number(slider.value);
    $('#case-clock').textContent = minute + (lang==='tr' ? ' dk' : ' min');
    $('#case-results').innerHTML = c.labs.map(lab => `<li><span class="mono">${lab.at} ${lang==='tr'?'dk':'min'}</span><strong>${lab.label}</strong><span>${minute >= lab.at ? lab.value || text(lab.tr,lab.en) : text('Bekleniyor','Pending')}</span></li>`).join('');
    [...$('#case-results').children].forEach((row,i)=>row.classList.toggle('arrived',minute>=c.labs[i].at));
    $('#next-lab').disabled = !c.labs.some(lab=>lab.at>minute);
  }
  function showExplanation(value) {
    $('#case-explain').hidden = !value;
    $('#case-reveal').setAttribute('aria-expanded',String(value));
    $('#case-reveal').textContent = value ? text('Bulguları gizle','Hide findings') : text('Bulguları aç','Reveal findings');
  }
  selector.addEventListener('change',()=>{ slider.value=0; caseLead.value=activeCase().scenario.primaryLead; showExplanation(false); populateCase(); });
  slider.addEventListener('input',populateCase);
  $('#next-lab').addEventListener('click',()=>{
    const next=activeCase().labs.find(x=>x.at>Number(slider.value));
    if (next) { slider.value=next.at; populateCase(); }
  });
  $('#case-reveal').addEventListener('click',()=>showExplanation($('#case-explain').hidden));
  $('#case-open').addEventListener('click',()=>{
    const c=activeCase();
    api.openCase(createCase(c.name[lang],c.scenario,{source:observations[selector.value].source,primaryLead:caseLead.value,intro:c.history[lang],finding:c.clue[lang],model:c.explain[lang]}));
  });

  const form = $('#studio-form'), fields = form.elements;
  let saved = [];
  try {
    const previous = JSON.parse(localStorage.getItem('ekg-cases-v1') ?? '[]');
    if (Array.isArray(previous)) saved = previous.filter(item=>item&&typeof item.caseName==='string'&&Object.hasOwn(rhythms,item.base));
  } catch {}
  const values = () => ({ ...Object.fromEntries(new FormData(form)), elevation:fields.elevation.value });
  function updateStudio() {
    const data=values(), entry=createCase(data.caseName,data);
    $('#studio-rate').textContent = data.rate + (lang==='tr'?' /dk':' bpm');
    $('#studio-st').textContent = data.elevation + ' mV';
    $('#studio-t').textContent = data.tScale + '×';
    fields.elevation.disabled = data.territory === 'none';
    studioChart.set(entry.rhythm,entry.primaryLead);
  }
  function setRate(reset) {
    const [min,max] = rateLimits[fields.base.value];
    fields.rate.min=min; fields.rate.max=max;
    if (reset) fields.rate.value=rhythms[fields.base.value].rate;
  }
  function saveRows(message='') {
    $('#studio-status').textContent=message;
    $('#studio-saved').innerHTML=saved.map((entry,index)=>`<button class="outline" type="button" data-saved="${index}">${escape(entry.caseName)} ${icon('arrow',14)}</button>`).join('');
    $$('[data-saved]').forEach(button=>button.addEventListener('click',()=>{
      const entry=saved[Number(button.dataset.saved)];
      fields.base.value=entry.base; setRate(false);
      for (const [key,value] of Object.entries(entry)) if (fields[key]) fields[key].value=value;
      updateStudio();
    }));
  }
  function buildStudio() {
    const data=values();
    return createCase(data.caseName.trim() || text('Özel vaka','Custom case'),data,{
      intro:text('Bu şerit vaka editöründeki parametrelerden üretildi.','This strip was generated using the scenario editor settings.'),
      finding: regionNames[data.territory] + ' · T ' + data.tScale + '×',
      model:data.lab.trim() || text('Seçtiğin ritim elektriksel iletimi ve 3B kasılma zamanlamasını belirler.','The selected rhythm drives electrical conduction and the timing of 3D contraction.'),
    });
  }
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('input',e=>{
    if (e.target===fields.base) setRate(true);
    updateStudio();
  });
  $('#studio-open').addEventListener('click',()=>api.openCase(buildStudio()));
  $('#studio-save').addEventListener('click',()=>{
    const data=values();
    data.caseName=data.caseName.trim() || text('Özel vaka','Custom case');
    if (data.elevation === undefined) data.elevation=fields.elevation.value;
    saved=[data,...saved.filter(entry=>entry.caseName!==data.caseName)].slice(0,12);
    try {
      localStorage.setItem('ekg-cases-v1',JSON.stringify(saved));
      saveRows(text('Vaka kaydedildi.','Case saved.'));
    } catch { saveRows(text('Vaka bu oturumda hazır.','Case is available for this session.')); }
  });
  populateCase(); updateStudio(); saveRows();
}

export function installModules(api) {
  installBasics(api);
  installCases(api);
}
