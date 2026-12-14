import {intervals, phaseStrip, readingHint, phrase} from './reading.js';
import {stopsFor} from './study.js';
import { languagePath, translate } from './i18n.js';
import { Chart } from './chart.js';
import { Monitor } from './audio.js';
import { anatomy, labels, leadInfo, lessons, phases } from './content.js';
import { icon } from './icons.js';
import { prepareSignal, heartState, leadOrder, leads, phaseTime, repeatEvents, rhythms } from './signal.js';
import { installModules } from './modules.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const lang = document.documentElement.lang;
const t = key => labels[key][lang];
const local = (tr, en) => translate(lang,tr,en);
const audio = new Monitor();
const query = new URLSearchParams(location.search);
const startRhythm = Object.hasOwn(rhythms, query.get('ritim')) ? query.get('ritim') : 'sinus';
const startLead = leads.includes(query.get('lead')) ? query.get('lead') : 'II';
const charts = new Map();
const atlasCharts = new Map();
let atlasPreview;
const single = new Chart($('#single-chart'), startLead);
const reference = new Chart($('#reference-chart'), startLead);
const practice = new Chart($('.quiz-chart'));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const viewNames = ['simulator','ogren','derivasyonlar','pratik','vakalar','editor','kaynaklar'];
const pageLength = 6;
// Rhythms are plotted from their actual synthetic strips, including dropped beats.
for(const button of document.querySelectorAll('[data-rhythm]')){
  const rhythm=rhythms[button.dataset.rhythm];
  if (!rhythm) continue;
  const sample=prepareSignal(rhythm,0,3.6);
  const trace=Array.from({length:540},(_,i)=> (i?'L':'M')+(i/3).toFixed(1)+' '+(14-9*sample(i/150,'II')).toFixed(2)).join('');
  const icon=button.querySelector('svg');
  if(!icon)continue;
  icon.setAttribute('viewBox','0 0 180 26');
  icon.setAttribute('preserveAspectRatio','none');
  icon.innerHTML='<path d="'+trace+'" fill="none" stroke="currentColor" stroke-width="1.15" vector-effect="non-scaling-stroke"/>';
}
let rhythmId = startRhythm, lead = startLead, view = 'simulator', modelMode = 'electrical';
let model, activeStructure = '', modelLead = null, custom = null;
let playing = !motion.matches, speed = 1, time = rhythms[startRhythm].atrial[0]?.t ?? rhythms[startRhythm].ventricular[0]?.t ?? .2, page = 0, lastFrame = 0, lastPhase = '';
let referenceId = Object.hasOwn(rhythms, query.get('ref')) ? query.get('ref') : 'sinus';
let stripMode = query.has('ref') && Object.hasOwn(rhythms,query.get('ref')) ? 'compare' : 'single';
let measure = false, marks = [], visualTime = '';

// The live strip, 3D anatomy and audio share simulation time in seconds.
const scenario = () => custom?.rhythm ?? rhythms[rhythmId];
const currentLesson = () => lessons[rhythmId];
const currentState = () => heartState(scenario(), time);
function btnState(name, active) { $(name).setAttribute('aria-pressed', String(active)); }
function createSmallChart(id, container, map, pick, cursor) {
  const button = document.createElement('button');
  button.className = 'chart';
  button.type = 'button';
  button.dataset.lead = id;
  button.setAttribute('aria-label', t('lead') + ' ' + id);
  button.innerHTML = `<canvas aria-hidden="true"></canvas><span class="chart-lead mono">${id}</span>${cursor ? '<div class="chart-cursor" aria-hidden="true"><i></i></div>' : ''}`;
  button.addEventListener('click', () => pick(id));
  container.append(button);
  map.set(id, new Chart(button, id, true));
}
for (const id of leadOrder) {
  createSmallChart(id, $('#multi-chart'), charts, id => { setLead(id); setStripMode('single'); }, true);
  createSmallChart(id, $('#atlas-mini'), atlasCharts, id => { setLead(id); updateAtlas(); }, false);
}

let flowing=!motion.matches && !query.has('ref') && !query.has('study') && query.get('mode')!=='paper';
let latestBeat=-Infinity,rrEnd=-Infinity;
function warmStart(){
  const period=scenario().period;
  if(time<pageLength)time+=Math.ceil((pageLength-time)/period)*period;
}
function flowUI(){
  const on=flowing&&playing;
  btnState('#live-flow',flowing);btnState('#fixed-flow',!flowing);
  $('#live-flow').classList.toggle('running',on);
  $('.stream-time').hidden=!on;
  $('.timeline').hidden=on;
  $('#single-chart').classList.toggle('live-chart',on);
  $('#wave-guides').hidden=stripMode==='all'||on;
}
function setFlow(on){
  leaveTour();
  flowing=on;
  if(on){
    if(stripMode!=='single')setStripMode('single');
    setPlaying(true);
  }else{
    page=playing?Math.floor(time/pageLength)*pageLength:page;
    flowUI();redraw();
  }
}
function updateInterval(){
  if(time<latestBeat-1e-5||time>=rrEnd){
    const beats=repeatEvents(scenario(),'ventricular',time-4,time+2);
    const n=beats.findLastIndex(b=>b.t<=time);
    latestBeat=beats[n]?.t??time;rrEnd=beats[n+1]?.t??time+.15;
    intervals(scenario(),time);
    $('#rr-now').textContent=n>0?Math.round((latestBeat-beats[n-1].t)*1000)+' ms':'—';
  }
  $('#rr-now').classList.toggle('beat',playing&&time-latestBeat<.1);
}
function toggleFocus(value){
  const button=$('#focus-mode');
  document.body.classList.toggle('focused',value);
  btnState('#focus-mode',value);
  button.querySelector('span').textContent=value?button.dataset.close:button.dataset.open;
  button.setAttribute('aria-label',button.querySelector('span').textContent);
  if(value)window.scrollTo(0,0);
}
$('#focus-mode').addEventListener('click',()=>toggleFocus(!document.body.classList.contains('focused')));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('focused'))toggleFocus(false);
});
$('#live-flow').addEventListener('click',()=>setFlow(true));
$('#fixed-flow').addEventListener('click',()=>setFlow(false));

function updateAddress() {
  const next = new URL(location.href);
  if (rhythmId === 'sinus' || custom) next.searchParams.delete('ritim');
  else next.searchParams.set('ritim', rhythmId);
  if (lead === 'II') next.searchParams.delete('lead');
  else next.searchParams.set('lead', lead);
  if (stripMode === 'compare') next.searchParams.set('ref',referenceId);
  else next.searchParams.delete('ref');
  history.replaceState(null, '', next);
  for (const link of $$('[data-language]')) {
    const code = link.dataset.language;
    const destination = new URL(languagePath(code),location.origin);
    destination.search = next.search;
    destination.searchParams.set('lang',code);
    destination.hash = location.hash;
    link.href = destination;
  }
}
const menu=$('#menu');
function closeMenu(){menu.setAttribute('aria-expanded','false')}
menu.onclick=()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true'));
$('.topnav').addEventListener('click',closeMenu);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){closeMenu();menu.focus()}
});
function updateView() {
  closeMenu();
  const hash = location.hash.slice(1);
  view = viewNames.includes(hash) ? hash : 'simulator';
  $$('.view').forEach(panel => { panel.hidden = panel.id !== view; });
  $('#library').hidden = view !== 'simulator';
  $$('.topnav a').forEach(link => {
    if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (view === 'derivasyonlar') updateAtlas();
  const current=$('.topnav [aria-current]');
  if(current) document.title=current.textContent.trim()+' · '+$('.wordmark').textContent.trim();
  if(current&&innerWidth>760) $('.topnav').scrollLeft=Math.max(0,current.offsetLeft-80);
  if (view === 'pratik' && !quizReady) updateQuiz();
  if (view !== 'simulator') { toggleFocus(false); leaveTour(); setPlaying(false); }
  else { loadModel(); redraw(); }
  updateAddress();
}
window.addEventListener('hashchange', () => { updateView(); window.scrollTo(0, 0); });

function setPlaying(play) {
  audio.reset();
  lastFrame = performance.now();
  playing = play;
  if (play && measure) setMeasure(false);
  if(flowing && (play || single.el.classList.contains('live-chart'))){
    if(play){
      warmStart();
      if(single.guides){single.guides=reference.guides=false;btnState('#wave-guides',false);single.paint()}
    }
    page=Math.max(0,time-pageLength);
    redraw();
  }
  flowUI();
  $('#play').innerHTML = `${icon(play ? 'pause' : 'play',16)} <span>${t(play ? 'pause' : 'play')}</span>`;
  $('#play').setAttribute('aria-label', t(play ? 'pause' : 'play'));
  if(play)scheduleAudio();
}
function setLead(id) {
  if (!leads.includes(id)) return;
  lead = id;phaseStrip(scenario(),lead);
  if (modelLead) { modelLead = id; model?.setLead(id); }
  $('#lead-select').value = id;
  redraw();
  updateAddress();
}
function setStripMode(mode) {
  if(mode!=='single' && flowing){
    flowing=false;page=Math.floor(time/pageLength)*pageLength;
  }
  stripMode = mode;
  flowUI();
  for (const [id, value] of [['#single-lead','single'],['#compare-strips','compare'],['#all-leads','all']]) {
    btnState(id, mode === value);
  }
  $('#primary-caption').hidden = mode !== 'compare';
  $('#comparison').hidden = mode !== 'compare';
  $('#single-chart').hidden = mode === 'all';
  $('#multi-chart').hidden = mode !== 'all';
  if (mode === 'all' && measure) setMeasure(false);
  redraw();
  updateAddress();
}
function redraw() {
  const signal = scenario();
  visualTime='';
  single.set(signal, lead, page, pageLength);
  if (stripMode === 'compare') {
    if (rhythmId === referenceId && !custom) referenceId = rhythmId === 'sinus' ? 'brady' : 'sinus';
    const select = $('#reference-select');
    select.value = referenceId;
    for (const option of select.options) option.disabled = !custom && option.value === rhythmId;
    $('#primary-name').textContent = custom?.name || currentLesson().name[lang];
    reference.set(rhythms[referenceId],lead,page,pageLength);
  }
  if (stripMode === 'all') {
    for (const [id, chart] of charts) {
      chart.set(signal,id,page,pageLength);
      chart.el.setAttribute('aria-pressed', String(lead === id));
    }
  }
  $('#timeline').min = page;
  $('#timeline').max = page + pageLength;
  $('#window-end').textContent = (page + pageLength).toFixed(1) + ' s';
  drawMoment();
}
function useRhythm(id, user = true) {
  if (!(id in rhythms)) return;
  audio.reset();
  lastFrame = performance.now();
  custom = null;
  rhythmId = id;
  if (user) time = rhythms[id].atrial[0]?.t ?? rhythms[id].ventricular[0]?.t ?? .2;
  if(flowing && playing)warmStart();
  page = flowing?Math.max(0,time-pageLength):0;
  marks = [];
  setModelLead(null);
  model?.setTerritory(null);
  updateLesson();
  redraw();
  updateAddress();
}

function updateLesson() {
  leaveTour();
  latestBeat=rrEnd=-Infinity;
  tourOpen.hidden=!!custom;
  const info = currentLesson(), r = scenario();
  $('#rhythm-name').textContent = custom?.name || info.name[lang];
  $('#rhythm-intro').textContent = custom?.intro ?? info.intro[lang];
  $('#finding').textContent = custom?.finding ?? info.finding[lang];
  $('#guide-note p').textContent = custom?.model ?? info.model[lang];
  $('#guide-code').textContent = custom ? local('VAKA','CASE') : rhythmId === 'pvc' && lang !== 'tr' ? 'PVC' : info.tag;
  $('#lesson-source').href = custom?.source ?? 'https://litfl.com/' + info.source + '/';
  $('#rate-number').textContent = r.rate;
  $('#metric-pr').innerHTML = r.pr + (r.pr === '—' ? '' : ' <small>ms</small>');
  $('#metric-qrs').innerHTML = r.qrs + ' <small>ms</small>';
  $('#metric-rr').textContent = t(r.regular ? 'regular' : 'irregular');
  $('#mobile-rhythm').value = rhythmId;
  $('#mobile-rhythm').setAttribute('aria-label',phrase('Ritmi değiştir','Change rhythm','Cambiar ritmo'));
  $('.rhythm-chooser').classList.toggle('custom',!!custom);
  $$('.rhythm-link').forEach(button => { button.setAttribute('aria-pressed', String(!custom && button.dataset.rhythm === rhythmId)); });
  const buttons = $('#phase-buttons');
  buttons.replaceChildren();
  for (const phase of r.phases) {
    // A VT example contains only wide ventricular events. Avoid a duplicate
    // narrow QRS stop that cannot be activated by the simulation clock.
    if(phase==='r' && !r.ventricular.some(v=>v.kind==='narrow'))continue;
    const button = document.createElement('button');
    button.className = 'outline';
    button.dataset.phase = phase;
    button.textContent = phases[phase][0][lang];
    button.addEventListener('click', () => { flowing=false;setPlaying(false);page=-1; seek(phaseTime(scenario(),phase)); });
    buttons.append(button);
  }
  phaseStrip(r,lead);
  lastPhase = '';
}
function drawMoment() {
  const state = currentState();
  updateInterval();
  if(flowing&&playing)single.roll(time);
  else single.mark(time);
  single.measurement(marks);
  if (stripMode === 'compare') reference.measurement(marks);
  if (stripMode === 'compare') reference.mark(time);
  if (stripMode === 'all') for (const chart of charts.values()) chart.mark(time);
  const formatted = time.toFixed(2) + ' s';
  if (!(flowing&&playing) && visualTime !== formatted) {
    $('#clock').textContent = formatted;
    $('#timeline').value = time;
    visualTime = formatted;
  }
  if (lastPhase !== state.phase) {
    const [name, text] = phases[state.phase];
    $('#phase-current').textContent = name[lang];
    $('#phase-description').textContent = text[lang];
    $$('#phase-buttons button').forEach(button => { button.setAttribute('aria-pressed', String(button.dataset.phase === state.phase)); });
    lastPhase = state.phase;
  }
  model?.draw(state,time);
}
function seek(seconds) {
  audio.reset();
  lastFrame = performance.now();
  advance(seconds);
}
function advance(seconds) {
  time = Math.max(0, seconds);
  if(flowing&&playing){
    page=time-pageLength;
    drawMoment();
    return;
  }
  if(!playing && page>=0){
    if(time>=page-1e-6 && time<=page+pageLength+1e-6){drawMoment();return}
    if(time>page+pageLength && flowing){page=time-pageLength;redraw();return}
  }
  const next = Math.floor(time / pageLength) * pageLength;
  if (next !== page) { page = next; redraw(); }
  else drawMoment();
}
function setMeasure(value) {
  measure = value;
  btnState('#measure', value);
  if (value) { if (stripMode === 'all') setStripMode('single'); setPlaying(false); }
  marks = [];
  $('#measurement-status').textContent = value ? t('tap') : '';
  single.measurement(marks);
  if (stripMode === 'compare') reference.measurement(marks);
}
function recordPoint(seconds) {
  if (marks.length >= 2) marks = [];
  marks.push(seconds);
  if (marks.length === 1) $('#measurement-status').textContent = t('tapSecond');
  else {
    const delta = Math.abs(marks[1] - marks[0]);
    const rounded = Math.round(delta * 1000);
    const dv = Math.abs(single.sample(marks[0],lead)-single.sample(marks[1],lead));
    $('#measurement-status').textContent = `Δt ${rounded} ms · |ΔV| ${dv.toLocaleString(lang,{maximumFractionDigits:2,minimumFractionDigits:2})} mV · ${(delta / .04).toLocaleString(lang,{maximumFractionDigits:1})} ${local('küçük kare','small squares')}`;
  }
  single.measurement(marks);
  if (stripMode === 'compare') reference.measurement(marks);
}
for (const chart of [single,reference]) {
  chart.el.addEventListener('click', e => {
    const seconds = chart.seconds(e.clientX);
    setPlaying(false);
    seek(seconds);
    if (measure) recordPoint(seconds);
  });
  chart.el.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setPlaying(false);
      seek(time + (e.key === 'ArrowLeft' ? -.04 : .04));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!measure) setMeasure(true);
      recordPoint(time);
    }
  });
}
$('#wave-guides').addEventListener('click', () => {
  if (stripMode === 'all') setStripMode('single');
  const enabled = !single.guides;
  btnState('#wave-guides',enabled);
  for (const chart of [single,reference]) { chart.guides = enabled; chart.paint(); }
});
$('#timeline').addEventListener('input', e => { setPlaying(false); seek(Number(e.target.value)); });
$('#measure').setAttribute('aria-label', t('measure'));
$('#measure').addEventListener('click', () => setMeasure(!measure));
$('#play').addEventListener('click', () => setPlaying(!playing));
$('#reset').addEventListener('click', () => {
  if (measure) setMeasure(false);
  time=0;if(flowing&&playing)warmStart();
  page=-1;seek(time);
});
$('#step').addEventListener('click', () => { setPlaying(false); seek(time + .04); });
function changeSpeed(value) {
  audio.reset();
  lastFrame = performance.now();
  speed = value;
  scheduleAudio();
  $('#speed').value = String(value).replace(/^0\./,'.');
  $('#slow-heart')?.setAttribute('aria-pressed',String(speed === .25));
}
$('#speed').addEventListener('change', e => changeSpeed(Number(e.target.value)));
$('#lead-select').addEventListener('change', e => setLead(e.target.value));
$('#single-lead').addEventListener('click', () => setStripMode('single'));
$('#compare-strips').addEventListener('click', () => setStripMode('compare'));
$('#reference-select').addEventListener('change', event => {
  referenceId = event.target.value;
  redraw();
  updateAddress();
});
$('#all-leads').addEventListener('click', () => setStripMode('all'));
$('#sound').setAttribute('aria-label', t('sound'));
let waitingForAudio = false;
$('#sound').addEventListener('click', async () => {
  if (waitingForAudio) return;
  const enabling=!audio.enabled;
  waitingForAudio = true;
  try { if (audio.enabled) audio.disable(); else await audio.enable(); }
  catch { audio.disable(); }
  waitingForAudio = false;
  $('#audio-error').hidden=!enabling||!!audio.enabled;
  $('#monitor-settings').hidden=!audio.enabled;
  if(audio.enabled)scheduleAudio();
  btnState('#sound', Boolean(audio.enabled));
  $('#sound').innerHTML = `${icon(audio.enabled ? 'volume' : 'mute',16)} <span>${t('sound')}</span>`;
});
$('#level').addEventListener('input',e=>{
  $('#level-now').textContent=e.target.value+'%';
  audio.volume(Number(e.target.value)/100);
});
$('#timbre').addEventListener('change',e=>{audio.timbre=e.target.value;audio.reset();scheduleAudio()});
$$('.rhythm-link').forEach(button => button.addEventListener('click', () => {
  useRhythm(button.dataset.rhythm);window.scrollTo(0,0);$('#mobile-rhythm').focus({preventScroll:true});
}));
$('#mobile-rhythm').addEventListener('change', event => useRhythm(event.target.value));
$$('[data-model-mode]').forEach(button => button.addEventListener('click', () => {
  modelMode = button.dataset.modelMode;
  if (modelMode === 'electrical') activeStructure = '';
  model?.setMode(modelMode,activeStructure); updateModelFoot();
}));
function updateFacing(back) {
  $('#view-name').textContent = t(back ? 'back' : 'front');
  const label = t(back ? 'front' : 'back');
  $('#front-back').setAttribute('aria-label', label);
  $('#front-back').title = label;
}
$('#front-back').addEventListener('click', () => updateFacing(model?.flip()));
$('#fit-heart').addEventListener('click', () => { model?.reset(); updateFacing(false); });
$('#zoom-in').addEventListener('click', () => model?.zoom(.87));
$('#zoom-out').addEventListener('click', () => model?.zoom(1.15));
function selectStructure(id) {
  if (!Object.hasOwn(anatomy,id) && id !== '') return;
  activeStructure = id;
  modelMode = 'anatomy';
  model?.setMode(modelMode,activeStructure);
  updateModelFoot();
  $('#structure-select').value = id;
}
function setModelLead(value) {
  modelLead = value;
  model?.setLead(value);
  updateModelFoot();
}
function updateModelFoot() {
  const foot = $('#model-foot');
  $$('[data-model-mode]').forEach(b => b.setAttribute('aria-pressed',String(modelMode === b.dataset.modelMode)));
  if (modelMode === 'cavities') {
    const note=choose('Boşlukların şekil değişimini izle. Hacimler şematiktir.','Follow the change in cavity shape. Volumes are illustrative.','Observa cómo cambia la forma de las cavidades. Los volúmenes son esquemáticos.');
    foot.innerHTML=`<span class="legend"><span><i style="--dot:#335683"></i>${anatomy['right-ventricle'][0][lang]}</span><span><i style="--dot:#ad303b"></i>${anatomy['left-ventricle'][0][lang]}</span></span><p>${note}</p>`;
  } else if (modelMode === 'anatomy') {
    foot.innerHTML = `<label><span class="sr-only">${t('picking')}</span><select id="structure-select"><option value="">${t('picking')}</option>${Object.entries(anatomy).map(([id,[name]]) => `<option value="${id}" ${id === activeStructure ? 'selected' : ''}>${name[lang]}</option>`).join('')}</select></label>${activeStructure ? `<p>${anatomy[activeStructure][1][lang]}</p>` : ''}`;
    $('#structure-select').addEventListener('change', e => {
      const selected = e.target.value;
      selectStructure(selected);
      $('#structure-select').focus({preventScroll:true});
    });
  } else {
    foot.innerHTML = `<span class="legend"><span><i style="--dot:#c87924"></i>${local('Atriyal aktivasyon','Atrial activation')}</span><span><i style="--dot:#087d82"></i>${local('Ventriküler aktivasyon','Ventricular activation')}</span></span>${modelLead ? `<button type="button" class="outline" id="hide-vector">${modelLead} · ${local('Yönü gizle','Hide direction')}</button>` : ''}`;
    const slow = document.createElement('button');
    slow.type = 'button'; slow.id = 'slow-heart'; slow.className = 'outline';
    slow.textContent = local('Ağır çekim · ¼×','Slow motion · ¼×');
    slow.setAttribute('aria-pressed',String(speed === .25));
    slow.addEventListener('click',()=>{ changeSpeed(speed === .25 ? 1 : .25); setPlaying(true); });
    foot.append(slow);
    $('#hide-vector')?.addEventListener('click',() => setModelLead(null));
  }
}
function annotate(points,w,h,front) {
  const holder = $('#model-callouts');
  if (!front || modelMode !== 'electrical' || !$('#model-canvas').dataset.ready) {
    if (holder.firstChild) holder.replaceChildren();
    return;
  }
  const parts = [
    ['sa', local('SA düğümü','SA node'), 0, -.09],
    ['av', local('AV düğümü','AV node'), 1, .10],
    ['wall', local('His–Purkinje','His–Purkinje'), 1, .09],
  ];
  const territory = custom?.territory;
  const groups = { anterior:local('Anterior bölge','Anterior region'), inferior:local('İnferior bölge','Inferior region'), lateral:local('Lateral bölge','Lateral region') };
  if (groups[territory]) parts.splice(2,1,['region',groups[territory],1,.09]);
  const markup = parts.filter(([id]) => (rhythmId !== 'af' && rhythmId !== 'flutter') || id !== 'sa').map(([id,label,right,offset]) => {
    const [x,y] = points[id];
    if (x < 4 || x > w - 4 || y < 7 || y > h - 7) return '';
    const end = right ? w - (w < 400 ? 10 : 16) : (w < 400 ? 10 : 16);
    const oy = Math.max(25, Math.min(h-34, y + offset * h));
    const k = x + (right ? 17 : -17);
    return `<path d="M ${x} ${y} L ${k} ${oy} H ${end}"/><circle cx="${x}" cy="${y}" r="3"/><text x="${end}" y="${oy-5}" text-anchor="${right?'end':'start'}">${label}</text>`;
  }).join('');
  const next = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${markup}</svg>`;
  if (holder.dataset.draw !== next || !holder.firstChild) { holder.innerHTML = next; holder.dataset.draw = next; }
}
function modelFailure() {
  $('#model-status').textContent = t('noWebGL');
  $('#model-status').hidden = false;
  $('#model-fallback').hidden = false;
  $('#model-callouts').replaceChildren();
  $$('.model-viewtools button').forEach(b => { b.disabled = true; });
}
// Direct case and lesson links do not need the 3D assets until simulation.
let modelRequested = false;
function loadModel() {
  if (modelRequested) return;
  modelRequested = true;
  import('./heart.js').then(({createHeart}) => {
    model = createHeart($('#model-canvas'), {
      annotate, select:selectStructure, failed:modelFailure,
      ready() {
        $('#model-status').hidden = true;
        $('#model-fallback').hidden = true;
        $$('.model-viewtools button').forEach(b => { b.disabled = false; });
      },
    });
    model.setMode(modelMode,activeStructure);
    model.setLead(modelLead);
    model.setTerritory(custom?.territory);
  }).catch(modelFailure);
}

function vectorDiagram(plane, selected) {
  const frontal = { I:0, II:60, III:120, aVR:210, aVL:330, aVF:90 };
  const transverse = { V1:125, V2:103, V3:78, V4:55, V5:26, V6:3 };
  const angles = plane === 'frontal' ? frontal : transverse;
  const opp = plane === 'frontal' ? local('Sağ','Right') : local('Ön','Anterior');
  const lines = Object.entries(angles).map(([id,deg]) => {
    const a = deg * Math.PI / 180;
    const x = 150 + 76 * Math.cos(a), y = 105 + 66 * Math.sin(a);
    const lx = 150 + 95 * Math.cos(a), ly = 108 + 81 * Math.sin(a);
    const isSelected = id === selected;
    return `<path d="M150 105 L${x} ${y}" stroke="${isSelected?'#852c37':'#ac9697'}" stroke-width="${isSelected?2.4:1}" ${isSelected?'marker-end="url(#tip-arrow)"':''}/><text x="${lx}" y="${ly}" text-anchor="middle" fill="${isSelected?'#852c37':'#514a4c'}">${id}</text>`;
  }).join('');
  return `<svg viewBox="0 0 300 221" role="img" aria-label="${t(plane)} · ${selected}"><defs><marker id="tip-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#852c37"/></marker></defs><path d="M34 105H266 M150 17V193" stroke="#e6dedc"/><ellipse cx="150" cy="105" rx="85" ry="75" fill="none" stroke="#d7c9c6" stroke-dasharray="3 4"/><text x="25" y="212" fill="#676162">${opp}</text>${lines}<circle cx="150" cy="105" r="3" fill="#852c37"/></svg>`;
}
function updateAtlas() {
  $('#atlas-rhythm').value=rhythmId;
  $('#atlas-rhythm').onchange=e=>{useRhythm(e.target.value);updateAtlas()};
  const wrap = $('#atlas-buttons');
  wrap.replaceChildren();
  for (const plane of ['frontal','horizontal']) {
    const group = document.createElement('div');
    group.className = 'lead-group';
    group.innerHTML = `<span class="mono">${t(plane)}</span><div></div>`;
    for (const id of leads.filter(id => leadInfo[id][0] === plane)) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'outline';
      b.textContent = id;
      b.setAttribute('aria-pressed',String(id === lead));
      b.addEventListener('click', () => { setLead(id); updateAtlas(); $$('.lead-group button').find(el => el.textContent === id)?.focus({preventScroll:true}); });
      group.lastElementChild.append(b);
    }
    wrap.append(group);
  }
  const [plane, angle, place, tip] = leadInfo[lead];
  $('#atlas-detail').innerHTML = `<div class="panel-head"><h2>${t('lead')} ${lead}</h2><span class="mono">${t(plane)}</span></div><dl class="atlas-detail-body"><div><dt>${t('view')}</dt><dd>${angle[lang]}</dd></div><div><dt>${t('where')}</dt><dd>${place[lang]}</dd></div><div><dt>${t('tip')}</dt><dd>${tip[lang]}</dd></div></dl><button type="button" class="outline atlas-vector-button" id="show-vector">${t('atlasModel')} ${icon('arrow',15)}</button>`;
  const example=document.createElement('div');
  example.className='chart lead-example';
  example.innerHTML='<canvas aria-hidden="true"></canvas><span class="chart-lead mono"></span>';
  $('#atlas-detail .panel-head').after(example);
  atlasPreview?.sizeObserver.disconnect();
  atlasPreview=new Chart(example,lead);atlasPreview.set(scenario(),lead,0,2.5);
  $('#plane-name').textContent = t(plane);
  $('#vector').innerHTML = vectorDiagram(plane,lead);
  $('#show-vector').addEventListener('click', () => {
    setModelLead(lead); model?.reset(); updateFacing(false);
    location.hash = 'simulator';
  });
  for (const [id, chart] of atlasCharts) {
    chart.set(scenario(), id, 0, 2.5); chart.el.setAttribute('aria-pressed',String(lead === id));
  }
}

const results=[];
const quizItems = Object.keys(rhythms);
let quizSet = [], quizIndex = 0, quizScore = 0, quizReady = false, quizAnswer = null, quizDone = false;
const shuffled = items => {
  const next = [...items];
  for (let i=next.length-1; i>0; i--) { const j=Math.floor(Math.random()*(i+1)); [next[i],next[j]]=[next[j],next[i]]; }
  return next;
};
function updateQuiz() {
  if (!quizSet.length) quizSet = shuffled(quizItems);
  quizReady = true;
  quizAnswer = quizSet[quizIndex];
  $('#quiz-track').replaceChildren();
  quizSet.forEach((id,i)=>{
    const step=document.createElement('span');
    step.className=results[i]??(i===quizIndex?'active':'');
    step.textContent=results[i]==='right'?'✓':results[i]==='missed'?'×':String(i+1);
    $('#quiz-track').append(step);
  });
  $('.quiz-aids').hidden=quizDone;
  $('#clue').hidden=true;
  $('#quiz-hint').setAttribute('aria-expanded','false');
  $('#quiz-hint').onclick=()=>{
    $('#clue').textContent=readingHint(quizAnswer);
    $('#clue').hidden=!$('#clue').hidden;
    $('#quiz-hint').setAttribute('aria-expanded',String(!$('#clue').hidden));
  };
  const feedback = $('#quiz-feedback');
  feedback.replaceChildren();
  $('#quiz-paper').hidden = quizDone;
  $('#quiz-count').textContent = quizDone ? `${quizScore}/${quizSet.length}` : `${quizIndex + 1} / ${quizSet.length}`;
  $('#quiz-title').textContent = t(quizDone ? 'done' : 'question');
  $('#quiz-options').replaceChildren();
  $('#quiz-review').hidden = true;
  $('#quiz-next').hidden = !quizDone;
  $('#quiz-next').innerHTML = `${t(quizDone ? 'restartQuiz' : 'next')} ${icon('arrow',15)}`;
  if (quizDone) {
    feedback.textContent = t('result') + ' ' + quizScore + ' / ' + quizSet.length;
    const corrections=document.createElement('div');corrections.className='corrections';
    quizSet.forEach((id,i)=>{
      if(results[i]!=='missed')return;
      const link=document.createElement('button');
      link.textContent=lessons[id].name[lang]+' · '+phrase('Adım adım izle','Review beat','Repasar el latido')+' ↗';
      link.onclick=()=>{useRhythm(id);location.hash='simulator';beginTour()};
      corrections.append(link);
    });
    feedback.append(corrections);return;
  }
  practice.set(rhythms[quizAnswer],'II');
  const options = shuffled([quizAnswer,...shuffled(quizItems.filter(id=>id!==quizAnswer)).slice(0,3)]);
  for (const id of options) {
    const option = document.createElement('button');
    option.type = 'button'; option.className = 'outline'; option.dataset.answer = id;
    option.textContent = lessons[id].name[lang];
    option.addEventListener('click', () => {
      if (id === quizAnswer) quizScore++;
      results[quizIndex]=id===quizAnswer?'right':'missed';
      const step=$('#quiz-track').children[quizIndex];step.className=results[quizIndex];step.textContent=id===quizAnswer?'✓':'×';
      $('.quiz-aids').hidden=true;
      $$('#quiz-options button').forEach(b => {
        b.disabled = true;
        if (b.dataset.answer === quizAnswer) b.classList.add('correct');
      });
      if (id !== quizAnswer) option.classList.add('wrong');
      feedback.textContent = (id === quizAnswer ? t('good') : t('tryAgain') + ' · ' + lessons[quizAnswer].name[lang] + '.') + ' ' + lessons[quizAnswer].finding[lang];
      $('#quiz-review').hidden = false;
      $('#quiz-next').hidden = false;
    });
    $('#quiz-options').append(option);
  }
}
$('#quiz-review').addEventListener('click', () => { useRhythm(quizAnswer); location.hash = 'simulator'; });
$('#quiz-next').addEventListener('click', () => {
  if (quizDone) { results.length=0;quizSet = []; quizIndex = 0; quizScore = 0; quizDone = false; }
  else { quizIndex++; quizDone = quizIndex >= quizSet.length; }
  updateQuiz();
});

document.addEventListener('visibilitychange', () => { audio.reset(); lastFrame = performance.now(); });

function scheduleAudio() {
  if (!audio.enabled || !playing || document.hidden || view !== 'simulator') return;
  const current = time + Math.max(0,performance.now() - lastFrame) / 1000 * speed;
  audio.schedule(scenario(),current,speed);
}
setInterval(scheduleAudio,25);

// Reveal the strip up to each observation. Move the model on the same clock.
const tour = $('#tour'), tourOpen = $('#tour-open'), tourText = $('#tour-text');
const tourNext = $('#tour-next'), tourPrev = $('#tour-prev');
const choose = (tr,en,es)=>({tr,en,es})[lang];
let steps=[], stop=0, flight=null;
function leaveTour() {
  flight=null;
  steps=[];
  tour.hidden=true;
  tourOpen.setAttribute('aria-expanded','false');
  $('#single-chart').classList.remove('partial');
}
function showStop(i,animate=true){
  stop=i;
  const item=steps[i];
  // Leave the quiet interval after a dropped impulse visible.
  $('#single-chart').style.setProperty('--reveal',rhythmId==='mobitz'&&i===4?'7%':'2px');
  tourPrev.disabled=i===0;
  tourNext.textContent=item.ask?choose('Göster','Reveal','Revelar'):i===steps.length-1?choose('Başa dön','Restart','Reiniciar'):choose('Sonraki →','Next →','Siguiente →');
  $('#tour-index').textContent=(i+1)+' / '+steps.length;
  const duration=Math.min(1650,Math.max(450,Math.abs(item.time-time)*3200));
  if(motion.matches||!animate||item.time<=time){
    flight=null; seek(item.time);tourText.textContent=item.text;
  }else{
    flight={from:time,to:item.time,start:performance.now(),duration};
    tourText.textContent=choose('İmleci ve kalbi birlikte izle.','Watch the cursor and heart together.','Sigue el cursor y el corazón a la vez.');
  }
}
function beginTour(){
  if(custom)return;
  flowing=false;page=0;setPlaying(false);
  setStripMode('single');
  setMeasure(false);
  if(single.guides)$('#wave-guides').click();
  $('[data-model-mode=electrical]').click();
  $('#fit-heart').click();
  setModelLead(null);
  steps=stopsFor(rhythmId,scenario(),lang);
  tour.hidden=false;
  tourOpen.setAttribute('aria-expanded','true');
  $('#single-chart').classList.add('partial');
  showStop(0,false);
}
tourOpen.addEventListener('click',()=>{
 if(steps.length)return leaveTour();
 beginTour();
 $('#paper').scrollIntoView({block:'start'});tourNext.focus({preventScroll:true});
});
tourPrev.addEventListener('click',()=>showStop(Math.max(0,stop-1),false));
tourNext.addEventListener('click',()=>{
  if(flight){showStop(stop,false);return}
  showStop((stop+1)%steps.length);
});
$('#tour-close').addEventListener('click',()=>{leaveTour();tourOpen.focus({preventScroll:true})});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&steps.length)$('#tour-close').click();
});
document.addEventListener('click',e=>{
  if(steps.length&&e.target.closest('.transport,.paper-meta,#single-chart,.ecg-modes button,.phase-buttons,[data-model-mode],#slow-heart,.topnav'))leaveTour();
},true);
$('#timeline').addEventListener('input',leaveTour);
$('#single-chart').addEventListener('keydown',leaveTour);


function tick(now) {
  const delta = Math.max(0,(now - (lastFrame || now)) / 1000);
  lastFrame = Math.max(lastFrame,now);
  if (view === 'simulator') {
    if (flight && !document.hidden) {
      const f=Math.min(1,Math.max(0,(now-flight.start)/flight.duration));
      advance(flight.from+(flight.to-flight.from)*f);
      if(f===1){flight=null;tourText.textContent=steps[stop].text}
    } else if (playing && !document.hidden) {
      const next = time + delta * speed;
      advance(next);
    } else model?.draw(currentState(),time);
  }
  requestAnimationFrame(tick);
}
installModules({
  openCase(synthetic) {
    flowing=false;
    rhythmId = synthetic.base;
    custom = synthetic;
    model?.setTerritory(synthetic.territory);
    lead = synthetic.primaryLead;
    $('#lead-select').value = lead;
    setModelLead(null);
    time = synthetic.rhythm.ventricular[0]?.t ?? .25;
    page = 0;
    setMeasure(false);
    setPlaying(false);
    updateLesson();
    redraw();
    location.hash = 'simulator';
    updateAddress();
  },
  showLead(id) { setLead(id); location.hash = 'derivasyonlar'; updateAtlas(); },
});
updateLesson();
updateModelFoot();
setPlaying(playing);
setLead(lead);
setStripMode(stripMode);
updateView();
if(query.get('focus')==='1'&&view==='simulator')toggleFocus(true);
if(view==='simulator'&&query.get('study')==='1'){
  beginTour();
  const direct=new URL(location.href);
  direct.searchParams.delete('study');history.replaceState(null,'',direct);updateAddress();
}
requestAnimationFrame(tick);
