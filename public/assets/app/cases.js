import { translations as translation } from './i18n.js';
import { lessons } from './content.js';
import { rhythms } from './signal.js';

function region(I, II, chestLeads) {
  return { I, II, III:II-I, aVR:-(I+II)/2, aVL:I-II/2, aVF:II-I/2, ...chestLeads };
}
export const territories = {
  none: {},
  anterior: region(.48, 0, { V1:.62, V2:1.12, V3:1, V4:.77, V5:.22 }),
  inferior: region(-.30, .90, {}),
  lateral: region(1, .20, { V5:.86, V6:.92 }),
};

const caseText = (name,history,clue,explain,scenario,labs) => ({name,history,clue,explain,scenario,labs});
export const cases = {
  acs: caseText(
    translation('Göğüs ağrısı · ST elevasyonu','Chest pain · ST elevation'),
    translation('59 yaşında sentetik hasta. 35 dakika önce başlayan baskı tarzı göğüs ağrısı ve terleme ile geliyor.','A synthetic 59-year-old patient presents with pressure-like chest pain and sweating that started 35 minutes ago.'),
    translation('V2–V4’te ST elevasyonu, inferior derivasyonlarda karşılık değişiklikleri.','ST elevation in V2–V4 with reciprocal inferior changes.'),
    translation('İskemik EKG değişikliği ilk troponin sonucu gelmeden görülebilir. Akut koroner oklüzyon düşündüren bir EKG acil uzman değerlendirmesi gerektirir. İlk troponin düzeyinin düşük olması bunu dışlamaz.','Ischemic ECG findings can appear before the first troponin result. An ECG suggesting acute coronary occlusion warrants emergency expert evaluation. A low initial troponin does not exclude it.'),
    {base:'sinus',rate:86,territory:'anterior',elevation:.29,tScale:1.15,primaryLead:'V3'},
    [{at:0,label:'EKG',tr:'İlk kayıt',en:'Initial tracing'},{at:20,label:'hs-cTnI',value:'8 ng/L',tr:'İlk örneğin sonucu',en:'Initial sample result'},{at:75,label:'hs-cTnI',value:'91 ng/L',tr:'Seri örneğin sonucu',en:'Serial sample result'}],
  ),
  potassium: caseText(
    translation('Kas güçsüzlüğü · Hiperkalemi','Weakness · Hyperkalemia'),
    translation('68 yaşında sentetik hasta. Böbrek fonksiyon kaybı öyküsüyle birlikte yeni kas güçsüzlüğü bildiriyor.','A synthetic 68-year-old patient with impaired kidney function reports new muscle weakness.'),
    translation('Özellikle prekordiyal derivasyonlarda sivri T dalgaları.','Peaked T waves, especially in the precordial leads.'),
    translation('EKG değişikliklerinin şiddeti potasyum düzeyini güvenilir biçimde ölçmez. Bu örneği V2–V4’teki T dalgası ile laboratuvar sonucunu bir arada okumak için kullan.','ECG changes do not reliably quantify potassium levels. Compare the T-wave pattern in V2–V4 with the laboratory result in this example.'),
    {base:'sinus',rate:62,territory:'none',elevation:0,tScale:2.12,primaryLead:'V3'},
    [{at:0,label:'EKG',tr:'İlk kayıt',en:'Initial tracing'},{at:16,label:'K⁺',value:'6.6 mmol/L',tr:'Potasyum',en:'Potassium'},{at:22,label:'Cr',value:'2.8 mg/dL',tr:'Kreatinin',en:'Creatinine'}],
  ),
  palpitations: caseText(
    translation('Çarpıntı · Atriyal fibrilasyon','Palpitations · Atrial fibrillation'),
    translation('46 yaşında sentetik hasta. Sabah başlayan çarpıntı sırasında nabız aralıkları değişken.','A synthetic 46-year-old patient presents with palpitations and variable pulse intervals since this morning.'),
    translation('DII’de seçilebilir P yok, R–R aralıkları düzensiz.','Lead II shows no discernible P waves and irregular R–R intervals.'),
    translation('Bu vakada ritim EKG ile tanınır. Elektrolitler eşlik eden nedenleri araştırma bağlamında sunulur.','The ECG identifies the rhythm in this case. Electrolytes are included to illustrate evaluation for accompanying factors.'),
    {base:'af',rate:109,territory:'none',elevation:0,tScale:1,primaryLead:'II'},
    [{at:0,label:'EKG',tr:'İlk kayıt',en:'Initial tracing'},{at:15,label:'K⁺',value:'4.1 mmol/L',tr:'Potasyum',en:'Potassium'},{at:15,label:'Mg²⁺',value:'1.9 mg/dL',tr:'Magnezyum',en:'Magnesium'}],
  ),
};
export function createCase(name, fields, details = {}) {
  const rhythmId = Object.hasOwn(rhythms,fields.base) ? fields.base : 'sinus';
  const base = rhythms[rhythmId];
  const rate = Number(fields.rate);
  const multiplier = base.rate / rate;
  const stretch = list => list.map(event => ({...event,t:event.t * multiplier}));
  const region = territories[fields.territory] ?? {};
  const st = Object.fromEntries(Object.entries(region).map(([id,v]) => [id,v * Number(fields.elevation)]));
  return {
    name, base:rhythmId, primaryLead:fields.primaryLead ?? 'II', source:'https://litfl.com/' + lessons[rhythmId].source + '/', territory:Number(fields.elevation) ? fields.territory : null,
    ...details,
    rhythm: {
      ...base, modelKey:rhythmId, rate, period:base.period * multiplier,
      atrial:stretch(base.atrial), ventricular:stretch(base.ventricular),
      morphology:{ st,tScale:Number(fields.tScale) },
      tDelay: (base.tDelay ?? .245) * Math.min(1, Math.max(.65,multiplier)),
      pr: Math.abs(rate - base.rate) < .5 ? base.pr : base.pr.split(' → ').map(part => part === '—' ? part : String(Math.round((Number(part)-10)*multiplier+10))).join(' → '),
    },
  };
}
