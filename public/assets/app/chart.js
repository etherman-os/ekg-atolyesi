import { phases } from './content.js';
import { prepareSignal, repeatEvents } from './signal.js';

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
export class Chart {
  constructor(el, lead = 'II', mini = false) {
    this.el = el;
    this.canvas = el.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.cursor = el.querySelector('.chart-cursor');
    this.caliper = el.querySelector('.chart-caliper');
    this.label = el.querySelector('.chart-lead');
    this.mini = mini;
    this.lead = lead;
    this.start = 0;
    this.range = 6;
    this.points = [];
    new ResizeObserver(() => this.paint()).observe(el);
  }
  set(rhythm, lead, start = 0, range = 6) {
    if (this.rhythm === rhythm && this.lead === lead && this.start === start && this.range === range) return;
    Object.assign(this, { rhythm, lead, start, range, sample: prepareSignal(rhythm, start - .04, start + range + .04) });
    if (this.label) this.label.textContent = lead;
    this.paint();
  }
  paint() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (w < 50 || !h || !this.sample) return;
    const scale = Math.min(devicePixelRatio, 2);
    this.canvas.width = w * scale; this.canvas.height = h * scale;
    const c = this.ctx;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    const gutter = this.mini ? 6 : w < 550 ? 26 : 44;
    const pxsec = (w - gutter - 7) / this.range;
    const grid = pxsec * .04;
    const gain = grid * 10;
    const samples = Math.max(500, w * 2);
    const voltages = Array.from({ length:samples + 1 }, (_, i) => this.sample(this.start + i / samples * this.range,this.lead));
    const lo = Math.min(h - 8, Math.max(...voltages) * gain + 8);
    const hi = Math.max(8, h + Math.min(...voltages) * gain - 8);
    const baseline = lo <= hi ? clamp(h * .57,lo,hi) : (lo + hi) / 2;
    Object.assign(this, { geometry: { gutter, pxsec, gain, baseline, w, h } });

    const gridLines = (color, multiple) => {
      const space = grid * multiple;
      c.strokeStyle = color;
      c.lineWidth = 1;
      c.beginPath();
      const xStart = gutter - Math.ceil(gutter / space) * space;
      const yStart = baseline - Math.ceil(baseline / space) * space;
      for (let x = xStart; x <= w; x += space) {
        const i = Math.floor(x) + .5;
        c.moveTo(i, 0); c.lineTo(i, h);
      }
      for (let y = yStart; y <= h; y += space) {
        const i = Math.floor(y) + .5;
        c.moveTo(0, i); c.lineTo(w, i);
      }
      c.stroke();
    };
    if (grid > 2) gridLines('#efdbd8', 1);
    gridLines('#e4bdb8', 5);
    c.strokeStyle = '#6f2834';
    c.lineWidth = this.mini ? 1.18 : 1.75;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.beginPath();
    if (!this.mini) {
      const x = gutter - Math.max(11, grid * 7);
      const plateauEnd = Math.min(gutter - 3, x + grid * 6);
      c.moveTo(x - 2, baseline);
      c.lineTo(x, baseline);
      c.lineTo(x, baseline - gain);
      c.lineTo(plateauEnd, baseline - gain);
      c.lineTo(plateauEnd, baseline);
      c.lineTo(gutter - 1, baseline);
    }
    for (let i = 0; i <= samples; i++) {
      const elapsed = i / samples * this.range;
      const y = baseline - gain * voltages[i];
      const x = gutter + pxsec * elapsed;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    if (!this.mini) {
      c.fillStyle = '#775458';
      c.font = '10px "IBM Plex Mono", monospace';
      c.textBaseline = 'bottom';
      for (let i = 1; i <= this.range; i++) {
        const x = gutter + pxsec * i;
        c.fillText(i + ' s', Math.min(w - 22, x + 3), h - 3);
      }
    }
    if (this.guides) this.drawGuides();
    this.mark(this.previousTime ?? this.start);
    this.measurement(this.points);
  }
  drawGuides() {
    const { gutter, pxsec, gain, baseline, h } = this.geometry;
    const start = this.start + .14, end = this.start + this.range - .15;
    const atria = repeatEvents(this.rhythm,'atrial',start,end);
    const beat = repeatEvents(this.rhythm,'ventricular',start+.12,end-.36)[0];
    if (!beat) return;
    const tags = [[beat.t,'QRS'],[beat.t+(beat.kind === 'pvc' ? .213 : this.rhythm.tDelay ?? .245),'T']];
    const p = atria.findLast(a=>a.t<beat.t && a.t>beat.t-.42);
    if (p && !this.rhythm.noise && beat.kind==='narrow') tags.unshift([p.t,'P']);
    if (this.rhythm.noise==='flutter' && p) tags.unshift([p.t,'F']);
    const blocked = atria.find(a=>a.blocked);
    if (blocked) tags.push([blocked.t,phases.b[0][document.documentElement.lang]]);
    const c=this.ctx;
    c.font='11px monospace'; c.textAlign='center';
    tags.forEach(([t,label],i)=>{
      const x=gutter+(t-this.start)*pxsec;
      const y=baseline-gain*this.sample(t,this.lead);
      const labelY=i%2===0 ? h-22 : 17;
      const labelX=clamp(x, c.measureText(label).width/2+3, this.geometry.w-c.measureText(label).width/2-3);
      c.beginPath(); c.strokeStyle='#8c6e70'; c.lineWidth=.8;
      c.moveTo(x,y); c.lineTo(labelX,labelY+(labelY<y ? 6 : -6)); c.stroke();
      c.fillStyle='#fffaf6'; const width=c.measureText(label).width+5;
      c.fillRect(labelX-width/2,labelY-7,width,14);
      c.fillStyle='#652832'; c.textBaseline='middle'; c.fillText(label,labelX,labelY);
    });
    c.textAlign='left';
  }
  seconds(clientX) {
    if (!this.geometry) return this.start;
    const { gutter, pxsec } = this.geometry;
    return this.start + clamp((clientX - this.el.getBoundingClientRect().left - gutter) / pxsec, 0, this.range);
  }
  mark(time) {
    this.previousTime = time;
    if (!this.cursor || !this.geometry) return;
    const { gutter, pxsec, baseline, gain, h } = this.geometry;
    const elapsed = time - this.start;
    this.cursor.hidden = elapsed < 0 || elapsed > this.range;
    if (this.cursor.hidden) return;
    this.cursor.style.left = gutter + pxsec * elapsed + 'px';
    this.cursor.firstElementChild.style.top = clamp(baseline - gain * this.sample(time, this.lead), 4, h - 4) + 'px';
  }
  measurement(points) {
    this.points = points;
    if (!this.geometry || !this.caliper) return;
    const { gutter, pxsec } = this.geometry;
    const inView = points.length > 0 && points.every(t => t >= this.start && t <= this.start + this.range);
    this.caliper.style.display = inView ? 'block' : 'none';
    if (!inView) return;
    this.caliper.style.left = gutter + pxsec * (Math.min(...points) - this.start) + 'px';
    this.caliper.style.width = Math.max(1, pxsec * (Math.max(...points) - Math.min(...points))) + 'px';
  }
}
