const beat = (t, kind = 'narrow') => ({ t, kind });
const sinus = (rate) => {
  const period = 60 / rate;
  return { period, atrial: [beat(.26, 'sinus')], ventricular: [beat(.41)] };
};
const afIntervals = [.72, .46, .63, .97, .53, .84, .49, .66, .78, .51, .92, .61];
let afTime = 0;
const afBeats = afIntervals.map((interval) => {
  const b = beat(afTime + .31);
  afTime += interval;
  return b;
});

export const rhythms = {
  sinus: { ...sinus(72), rate: 72, pr: '160', qrs: '90', regular: true, phases: 'part' },
  brady: { ...sinus(48), rate: 48, pr: '160', qrs: '90', regular: true, phases: 'part' },
  tachy: { ...sinus(118), rate: 118, pr: '160', qrs: '90', regular: true, phases: 'part', tDelay: .202 },
  af: { period: afTime, atrial: [], ventricular: afBeats, rate: Math.round(720 / afTime), pr: '—', qrs: '90', phases: 'frt', noise: 'af' },
  flutter: { period: .4, atrial: [beat(.07, 'flutter'), beat(.27, 'flutter')], ventricular: [beat(.20)], rate: 150, pr: '—', qrs: '90', regular: true, phases: 'frt', noise: 'flutter', tDelay: .155 },
  pvc: {
    period: 3.2, atrial: [.26, 1.06, 1.86, 2.66].map(t => beat(t, 'sinus')),
    ventricular: [beat(.41), beat(1.21), beat(1.73, 'pvc'), beat(2.81)],
    rate: 75, pr: '160', qrs: '90 / 160', phases: 'paert',
  },
  mobitz: {
    period: 3.04, atrial: [.24, 1, 1.76, 2.52].map((t,index) => ({ ...beat(t,'sinus'), blocked:index === 3 })),
    ventricular: [.39, 1.20, 2.00].map(t => beat(t)),
    rate: 59, pr: '160 → 250', qrs: '90', phases: 'pabrt',
  },
  vt: {
    period: 6.5, atrial: Array.from({ length: 8 }, (_, i) => beat(.145 + i * .8125, 'sinus')),
    ventricular: Array.from({ length: 18 }, (_, i) => beat(.195 + i * (6.5 / 18), 'vt')),
    rate: 166, pr: '—', qrs: '170', regular: true, phases: 'ert', tDelay: .173,
  },
};

const root3 = Math.sqrt(3) / 2;
const limb = {
  I: [1, 0], II: [.5, root3], III: [-.5, root3],
  aVR: [-.75, -root3 / 2], aVL: [.75, -root3 / 2], aVF: [0, root3],
};
const chest = {
  V1: [.08, -.05, .18, .88, -.29, -.8],
  V2: [.12, -.07, .31, 1.03, .14, -.62],
  V3: [.14, -.10, .68, .82, .32, -.31],
  V4: [.15, -.11, 1.14, .44, .43, .42],
  V5: [.14, -.13, 1.31, .19, .39, .91],
  V6: [.13, -.11, 1.09, .11, .30, 1.04],
};
export const leadOrder = ['I', 'aVR', 'V1', 'V4', 'II', 'aVL', 'V2', 'V5', 'III', 'aVF', 'V3', 'V6'];
export const leads = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
const componentVectors = [[.068, .167], [-.11, -.063], [.83, 1.11], [.22, .24], [.30, .35], [-.50, .83]];
const amplitudes = Object.fromEntries(leads.map(lead => [
  lead, chest[lead] ?? componentVectors.map(([x, y]) => limb[lead][0] * x + limb[lead][1] * y),
]));

const gaussian = (x, center, sigma) => Math.exp(-.5 * ((x - center) / sigma) ** 2);
export const repeatEvents = (rhythm, list, start, end) => {
  const points = [];
  for (let cycle = Math.floor(start / rhythm.period); cycle <= Math.floor(end / rhythm.period); cycle++) {
    for (const event of rhythm[list]) {
      const t = cycle * rhythm.period + event.t;
      if (t >= start && t <= end) points.push({ ...event, t });
    }
  }
  return points;
};

export function prepareSignal(rhythm, start, end) {
  const atrial = repeatEvents(rhythm, 'atrial', start - .12, end + .12);
  const ventricular = repeatEvents(rhythm, 'ventricular', start - .42, end + .11);
  return (t, lead) => {
    const [p, q, r, s, recovery, ectopic] = amplitudes[lead];
    const changes = rhythm.morphology;
    const territory = changes?.st?.[lead] ?? 0;
    const peak = changes?.tScale ?? 1;
    let voltage = 0;
    if (rhythm.noise === 'af') {
      voltage += p * (.12 * Math.sin(2 * Math.PI * 6.1 * t) + .10 * Math.sin(2 * Math.PI * 8.3 * t + .4) + .048 * Math.sin(2 * Math.PI * 10.7 * t));
    } else if (rhythm.noise === 'flutter') {
      const phase = ((t - rhythm.atrial[0].t) / (rhythm.period / 2) % 1 + 1) % 1;
      const tooth = phase < .72 ? phase / .72 : (1 - phase) / .28;
      voltage += (chest[lead] ? p * .95 : -p * 1.76) * (tooth - .5);
    } else {
      for (const a of atrial) {
        if (Math.abs(t - a.t) < .11) voltage += p * (rhythm.modelKey === 'vt' || rhythm === rhythms.vt ? .5 : 1) * gaussian(t, a.t, .020);
      }
    }
    for (const v of ventricular) {
      const d = t - v.t;
      if (d < -.11 || d > .42) continue;
      const earlyT = v.kind === 'pvc' ? .213 : rhythm.tDelay ?? .245;
      const jPoint = v.kind === 'narrow' ? .042 : .086;
      // Blend the plateau out as the T wave develops, retaining a measurable
      // displacement through the early ST segment.
      const ramp = Math.min(1, Math.max(0,(d-jPoint+.012)/.018));
      const decay = Math.min(1,Math.max(0,(earlyT+.032-d)/.075));
      voltage += territory * ramp * decay;
      if (v.kind === 'narrow') {
        const tWidth = peak > 1.2 ? .026 : .041;
        voltage += q * gaussian(d, -.028, .009) + r * gaussian(d, 0, .012)
          - s * gaussian(d, .026, .011) + recovery * peak * gaussian(d, earlyT, tWidth);
      } else if (v.kind === 'pvc') {
        voltage += ectopic * (1.6 * gaussian(d, -.014, .031) - .40 * gaussian(d, .046, .026) - .54 * peak * gaussian(d, .213, .065));
      } else {
        voltage += ectopic * (1.77 * gaussian(d, -.007, .040) - .42 * gaussian(d, .055, .022) - .64 * peak * gaussian(d, earlyT, .035));
      }
    }
    return voltage;
  };
}

const mod = (n, divisor) => ((n % divisor) + divisor) % divisor;
// Illustrative mechanical envelopes. The ECG, measurement cursor and audio
// retain the original event times. Sample the previous event through its
// release even when the next complex has already started electrically.
function activation(age,delay,rise,fall){
 const x=age-delay;
 if(x<=0||x>=rise+fall)return 0;
 const u=x<rise?x/rise:1-(x-rise)/fall;
 return u*u*(3-2*u);
}
function mechanicalState(atria,ventricles,t,flutter,fibrillation){
 let right=0,left=0,ventricle=0;
 if(!fibrillation)for(const event of atria){
   const age=t-event.t;
   const duration=flutter?.069:.122;
   const strength=flutter?.28:1;
   right=Math.max(right,strength*activation(age,.016,flutter?.052:.083,duration));
   left=Math.max(left,strength*activation(age,.038,flutter?.056:.089,duration));
 }
 for(const event of ventricles){
   const wide=event.kind!=='narrow';
   const value=activation(t-event.t,.027,wide?.106:.129,wide?.155:.197);
   ventricle=Math.max(ventricle,value*(wide?.78:1));
 }
 return {atrial:right,leftAtrial:left,ventricular:ventricle};
}

export function heartState(rhythm, t) {
  const atria = repeatEvents(rhythm, 'atrial', t - .55, t + .05);
  const ventricles = repeatEvents(rhythm, 'ventricular', t - .52, t + .095);
  const a = atria.findLast(event => event.t - .037 <= t);
  const v = ventricles.findLast(event => event.t - (event.kind === 'narrow' ? .041 : .083) <= t);
  const at = a ? t - a.t : Infinity;
  const vt = v ? t - v.t : Infinity;
  const ventricularOnset = v?.kind === 'narrow' ? -.041 : -.083;
  const e = v?.kind !== 'narrow';
  const blocked = Boolean(a?.blocked && at > .075 && at < .26);
  const fibrillation = rhythm.noise === 'af';
  const flutter = rhythm.noise === 'flutter';
  let phase = 'd';
  if (fibrillation || flutter) phase = 'f';
  if (at >= -.038 && at < .053 && !flutter) phase = 'p';
  if (at >= .053 && at < .114 && !flutter && rhythm !== rhythms.vt && rhythm.modelKey !== 'vt') phase = 'a';
  // In the Wenckebach lesson the second and third AV intervals
  // progressively lengthen. Keep the AV cue on until the actual QRS.
  if ((rhythm===rhythms.mobitz || rhythm.modelKey==='mobitz') && a && !a.blocked && at>=.053 && at<.24) {
    const next=repeatEvents(rhythm,'ventricular',a.t,a.t+.32)[0];
    if(next && t<next.t-.041) phase='a';
  }
  if (blocked) phase = 'b';
  if (v && vt >= ventricularOnset && vt < (e ? .093 : .049)) phase = e ? 'e' : 'r';
  if (phase !== 'p' && phase !== 'r' && phase !== 'e' && phase !== 'b' && vt >= (rhythm.tDelay ?? .245) - .06 && vt < (rhythm.tDelay ?? .245) + .082) phase = 't';
  return {
    phase, ...mechanicalState(atria,ventricles,t,flutter,fibrillation),
    ectopic: Boolean(v && e), atrialPath: at >= -.037 && at < .064 && !fibrillation ? (at + .037) / .101 : -1,
    av: phase === 'a' || phase === 'b', blocked, fibrillation, flutter,
    ventricularPath: v && vt >= ventricularOnset && vt < ventricularOnset + (e ? .174 : .105) ? (vt - ventricularOnset) / (e ? .174 : .105) : -1,
    flutterProgress: flutter ? mod((t - rhythm.atrial[0].t + .038) / (rhythm.period / 2), 1) : 0,
  };
}

export function phaseTime(rhythm, phase) {
  const { atrial, ventricular } = rhythm;
  const a = atrial[0]?.t ?? .1;
  const v = ventricular[0]?.t ?? .4;
  if (phase === 'p') return a;
  if (phase === 'a') return a + .077;
  if (phase === 'b') return atrial.at(-1).t + .16;
  if (phase === 'e') return (ventricular.find(b => b.kind !== 'narrow')?.t ?? v) - .014;
  if (phase === 't') return v + (rhythm.tDelay ?? .245);
  if (phase === 'f') return .11;
  return v;
}
