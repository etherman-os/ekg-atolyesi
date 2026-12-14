import {prepareSignal,repeatEvents} from './signal.js';
import {phases} from './content.js';
const limit=(v,a,b)=>Math.min(b,Math.max(a,v));
const mono='11px "IBM Plex Mono", monospace';

// One coordinate transform for paper, samples, ruler, pointer and playhead.
// Only the playhead changes per frame. Paint a new sheet on page changes.
export class Chart {
  constructor(el,lead='II',mini=false) {
    Object.assign(this,{el,lead,mini,points:[],start:0,range:6,guides:false});
    this.canvas=el.querySelector('canvas');
    this.cursor=el.querySelector('.chart-cursor');
    this.rule=el.querySelector('.chart-caliper');
    this.sizeObserver=new ResizeObserver(()=>this.paint());
    this.sizeObserver.observe(el);
  }
  set(rhythm,lead,start=0,range=6) {
    if(this.rhythm===rhythm&&this.start===start&&this.range===range&&this.lead===lead)return;
    Object.assign(this,{rhythm,lead,start,range});
    this.sample=prepareSignal(rhythm,start-.05,start+range+.05);
    const title=this.el.querySelector('.chart-lead');
    if(title)title.textContent=lead;
    this.paint();
  }
  paint() {
    const w=this.el.clientWidth,h=this.el.clientHeight;
    if(!this.sample||w<40||h<30)return;
    this.tile=null;
    const pixel=Math.min(2,devicePixelRatio||1);
    this.canvas.width=Math.round(w*pixel);this.canvas.height=Math.round(h*pixel);
    const c=this.canvas.getContext('2d');
    c.setTransform(pixel,0,0,pixel,0,0);
    c.fillStyle='#fffaf4';c.fillRect(0,0,w,h);
    const count=Math.ceil(Math.max(w*2,this.range*500));
    const trace=Float32Array.from({length:count+1},(_,i)=>this.sample(this.start+this.range*i/count,this.lead));
    const top=Math.max(...trace,1),bottom=Math.min(...trace,0);
    const gap=this.mini?4:12;
    const mm=Math.min((w-gap)/(25*this.range+(this.mini?1:8)),(h-16)/((top-bottom)*10));
    const left=(w-mm*(25*this.range-(this.mini?0:7)))/2;
    const zero=limit(.59*h,8+top*10*mm,h-8+bottom*10*mm);
    const y=mv=>zero-10*mm*mv,x=sec=>left+25*mm*(sec-this.start);
    this.scale={x,y,mm};
    if(this.el.id==='single-chart'){
      const axis=document.querySelector('.stream-time');
      axis.style.paddingLeft=left+'px';axis.style.paddingRight=(w-x(this.start+this.range))+'px';
    }
    for(const step of [1,5]){
      if(mm<1.45&&step===1)continue;
      c.beginPath();
      const d=step*mm;
      for(let a=left%d;a<w;a+=d){c.moveTo(a,0);c.lineTo(a,h)}
      for(let b=zero%d;b<h;b+=d){c.moveTo(0,b);c.lineTo(w,b)}
      c.strokeStyle=step===5?'#dfaba4':'#efd2c9';c.lineWidth=step===5?.78:.52;c.stroke();
    }
    c.beginPath();c.lineJoin='round';c.lineCap='round';
    if(!this.mini) {
      // Standard 1 mV calibration pulse, 200 ms wide.
      const a=left-mm*7;
      c.moveTo(a,zero);c.lineTo(a+mm,zero);c.lineTo(a+mm,y(1));c.lineTo(a+6*mm,y(1));c.lineTo(a+6*mm,zero);
    }
    if(!this.mini){
      c.lineTo(left,zero);c.lineWidth=w>520?1.65:1.32;c.strokeStyle='#382622';c.stroke();
      this.blank??=document.createElement('canvas');
      this.blank.width=this.canvas.width;this.blank.height=this.canvas.height;
      this.blank.getContext('2d').drawImage(this.canvas,0,0);
    }
    c.beginPath();
    trace.forEach((mv,i)=>c.lineTo(left+i*25*mm*this.range/count,y(mv)));
    c.lineWidth=this.mini?1.12:w>520?1.65:1.32;c.strokeStyle='#382622';c.stroke();
    if(this.guides)this.labels(c,x,y,w,h);
    this.mark(this.at??this.start);this.measurement(this.points);
  }
  // Only the past six seconds are visible. Cache overlapping trace tiles.
  roll(now){
    if(!this.scale||!this.el.clientWidth||!this.blank)return;
    const w=this.el.clientWidth,h=this.el.clientHeight;
    const step=this.scale.mm*25,start=now-this.range;
    const left=this.scale.x(this.start);
    const px=this.canvas.width/w,py=this.canvas.height/h;
    let tile=this.tile;
    if(!tile||start<tile.base||now>tile.end){
      const base=Math.floor(start)-.1,end=base+this.range+4;
      const sample=prepareSignal(this.rhythm,base,end);
      const paper=document.createElement('canvas');
      paper.width=Math.ceil((end-base)*step*px)+3;paper.height=this.canvas.height;
      const ink=paper.getContext('2d');
      ink.scale(px,py);ink.beginPath();
      const n=Math.ceil((end-base)*Math.max(500,step*px*1.5));
      for(let i=0;i<=n;i++){
        const t=(end-base)*i/n;
        ink.lineTo(t*step,this.scale.y(sample(base+t,this.lead)));
      }
      ink.lineWidth=w>520?1.68:1.4;
      ink.lineCap='round';ink.lineJoin='round';ink.strokeStyle='#302323';ink.stroke();
      tile=this.tile={base,end,sample,paper};
    }
    this.start=start;this.sample=tile.sample;
    const c=this.canvas.getContext('2d');
    c.setTransform(1,0,0,1,0,0);c.drawImage(this.blank,0,0);
    const span=this.range*step*px;
    c.drawImage(tile.paper,(start-tile.base)*step*px,0,span,this.canvas.height,left*px,0,span,this.canvas.height);
    c.setTransform(px,0,0,py,0,0);this.mark(now);
  }
  labels(c,x,y,w,h) {
    const r=this.rhythm;
    const beats=repeatEvents(r,'ventricular',this.start+.13,this.start+this.range-.36);
    if(!beats.length)return;
    const b=beats[Math.min(1,beats.length-1)];
    const atria=repeatEvents(r,'atrial',this.start,this.start+this.range);
    const prior=atria.findLast(a=>a.t<b.t&&b.t-a.t<.42);
    const list=[[b.t,'QRS'],[b.t+(b.kind==='pvc'?.213:r.tDelay??.245),'T']];
    if(prior&&b.kind==='narrow'&&!r.noise)list.unshift([prior.t,'P']);
    if(prior&&r.noise==='flutter')list.unshift([prior.t,'F']);
    const event=atria.find(a=>a.blocked);
    if(event)list.push([event.t,phases.b[0][document.documentElement.lang]]);
    c.font=mono;c.textAlign='center';c.textBaseline='middle';
    list.forEach(([sec,tag],j)=>{
      const px=x(sec),py=y(this.sample(sec,this.lead)),pad=c.measureText(tag).width/2+5;
      const lx=limit(px+(j-1)*12,pad,w-pad),ly=j%2?15:h-15;
      c.strokeStyle='#834236';c.lineWidth=.8;c.beginPath();c.moveTo(px,py);c.lineTo(lx,ly);c.stroke();
      c.fillStyle='#fffaf4';c.fillRect(lx-pad,ly-8,2*pad,16);
      c.fillStyle='#77291f';c.fillText(tag,lx,ly);
    });
  }
  seconds(clientX){
    if(!this.scale)return this.start;
    const distance=clientX-this.el.getBoundingClientRect().left-this.scale.x(this.start);
    return this.start+limit(distance/(25*this.scale.mm),0,this.range);
  }
  mark(time) {
    this.at=time;
    if(!this.cursor||!this.scale)return;
    this.cursor.hidden=time<this.start-1e-7||time>this.start+this.range+1e-7;
    if(this.cursor.hidden)return;
    this.el.style.setProperty('--now',this.scale.x(time)+'px');
    this.cursor.style.transform='translate3d('+this.scale.x(time)+'px,0,0)';
    this.cursor.firstElementChild.style.top=this.scale.y(this.sample(time,this.lead))+'px';
  }
  measurement(points){
    this.points=points;
    if(!this.rule||!this.scale)return;
    const active=points.length&&points.every(t=>t>=this.start&&t<=this.start+this.range);
    this.rule.style.display=active?'block':'none';
    if(!active)return;
    const edges=points.map(this.scale.x);
    this.rule.style.left=Math.min(...edges)+'px';
    this.rule.style.width=Math.max(1,Math.max(...edges)-Math.min(...edges))+'px';
  }
}
