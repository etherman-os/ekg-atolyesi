import * as T from 'three';
import {buildAtlas} from './anatomy.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

// The atlas geometry is generated locally from authored profiles.
// Regional shortening and conduction are schematic educational motion.
const v=(...p)=>new T.Vector3(...p);
const ink={
 'ventricular-wall':0xba5149,'left-atrium':0xc96956,'right-atrium':0xb86061,
 'left-ventricle':0xd4785a,'right-ventricle':0x845570,
 'ascending-aorta':0xce5044,'aortic-arch':0xce5044,
 'pulmonary-trunk':0x637ca5,'superior-vena-cava':0x50709b,
 'left-coronary':0xf6ab68,'right-coronary':0xf2a668,
 'caval-return':0x5d79a4,'pulmonary-return':0xbf5754,'venous-network':0x597ca0
};
const inside=id=>id?.endsWith('-ventricle');
const targets={anterior:v(.43,-.61,1.1),inferior:v(.2,-1.24,.59),lateral:v(.98,-.66,.35)};
const SA=[-.796,.64,.219],AV=[-.24,.061,.372],H=[-.135,-.157,.536];
const paths=[
 ['a',0,1,SA,[-.62,.42,.63],[-.42,.24,.57],AV],
 ['a',.14,1,SA,[-.18,.52,.23],[.16,.33,-.06],[.37,.04,-.24]],
 ['v',0,.32,AV,H,[0,-.43,.48]],
 ['v',.31,1,[0,-.43,.48],[.10,-.88,.64],[-.03,-1.01,.78],[-.48,-.77,.78],[-.65,-.46,.52]],
 ['v',.31,1,[0,-.43,.48],[.26,-.95,.48],[.64,-1.19,.52],[.87,-.83,.31],[.82,-.39,.21]],
 ['v',.62,.97,[-.03,-1.01,.78],[-.19,-.89,.75],[-.29,-.66,.79]],
 ['v',.68,1,[.64,-1.19,.52],[.57,-.87,.61],[.62,-.68,.66]],
 ['v',.72,1,[.64,-1.19,.52],[.77,-.91,.56],[.91,-.78,.45]],
 ['e',0,1,[.83,-.98,.52],[.46,-1.05,.69],[.02,-.66,.76],[-.58,-.32,.42]],
 ['f',0,1,SA,[-.85,.28,.74],[-.67,-.19,.74],[-.33,-.16,.55],AV,[-.32,.43,.48],SA]
];
const vertex = `
uniform float beat;
uniform float atria;
uniform float leftAtrial;
uniform float leftSide;
uniform float extra;
uniform float tissue;
uniform float afNoise;
uniform float clockSeconds;
varying vec3 atlasPoint;
vec3 pulse(vec3 p) {
 float base=smoothstep(-1.43,.27,p.y);
 float wall=1.-smoothstep(.02,.63,p.y);
 if(tissue<.5) return p;
 if(tissue<1.5){
   // Use a chamber-specific centre, including where the left atrium crosses
   // the midline. Keep the caval and pulmonary attachments nearly stationary.
   vec3 centre=mix(vec3(-.58,.085,-.075),vec3(.145,.18,-.365),leftSide);
   vec3 delta=p-centre;
   float freeWall=smoothstep(-.34,.18,p.y)*(1.-smoothstep(.48,.79,p.y));
   float tip=smoothstep(.16,.55,p.z);
   float contraction=mix(atria,leftAtrial,leftSide)*freeWall;
   float localWave=sin(dot(p,vec3(11.,21.,12.))+clockSeconds*38.33)
                 +.64*sin(dot(p,vec3(-19.,9.,18.))-clockSeconds*52.15);
   p+=.006*afNoise*localWave*freeWall*delta;
   p-=contraction*delta*vec3(.122,.145,.103);
   p.y-=contraction*tip*.019;
   // Move the atrioventricular junction with the ventricular base.
   float ring=1.-smoothstep(-.06,.56,p.y);
   p.y-=beat*.087*ring;
   p.xz+=beat*delta.xz*(.032*freeWall-.052*ring);
   return p;
 }
 if(tissue>2.5) {
   p.y-=beat*.047*(1.-smoothstep(.1,.89,p.y));
   p.xz*=(1.+beat*.017);
   return p;
 }
 float q=wall*beat*(1.-extra*.16*p.x)*(.94+.12*cos(p.y*3.14+p.x));
 vec2 axis=vec2(.50-.54*base,.37);
 vec2 d=p.xz-axis;
 // Torsion varies continuously from apex to base.
 float twist=(.17-.248*base)*q;
 mat2 r=mat2(cos(twist),sin(twist),-sin(twist),cos(twist));
 p.xz=axis+(r*d)*(1.-q*vec2(.135,.105));
 p.y+=q*(.092-.212*base);
 return p;
}
`;
const fragment=`
uniform float auricleFront;
uniform float ventricularFront;
uniform float extra;
uniform float tissue;
uniform float afNoise;
uniform float clockSeconds;
uniform float guided;
uniform float activeMuscle;
varying vec3 atlasPoint;
float hash3(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec3 a=vec3(1.,0.,0.);
 return mix(mix(mix(hash3(i),hash3(i+a),f.x),mix(hash3(i+a.yxz),hash3(i+a+a.yxz),f.x),f.y),
 mix(mix(hash3(i+a.yzx),hash3(i+a+a.yzx),f.x),mix(hash3(i+a.yxz+a.yzx),hash3(i+1.),f.x),f.y),f.z);
}
`;
function tissue(id,u){
 const muscle=id.endsWith('atrium')?1:inside(id)||id.includes('coronary')||id==='venous-network'||id.endsWith('wall')?2:3;
 const mat=new T.MeshStandardMaterial({vertexColors:true,color:ink[id]??0xb05149,roughness:id.includes('coronary')?.36:.49,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u,{tissue:{value:muscle},leftSide:{value:Number(id==='left-atrium')},
    activeMuscle:{value:Number(id.endsWith('atrium')||id==='ventricular-wall')}});
  s.vertexShader=vertex+s.vertexShader
   .replace('#include <beginnormal_vertex>',`
    vec3 n=normalize(normal);
    vec3 b=normalize(cross(n,abs(n.x)<.8?vec3(1,0,0):vec3(0,1,0)));
    vec3 p0=pulse(position);
    vec3 objectNormal=normalize(cross(pulse(position+.002*b)-p0,pulse(position+.002*cross(n,b))-p0));`)
   .replace('#include <begin_vertex>','atlasPoint=position; vec3 transformed=p0;');
  s.fragmentShader=fragment+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 p=atlasPoint;
   float grain=noise3(p*19.);
   float wide=noise3(p*4.4);
   float helix=.3*p.x+.12*p.z+.09*p.x*p.y+.055*sin(6.*p.x+2.4*p.z);
   float fibre=noise3(vec3(p.x*17.,(p.y+helix+.062*wide)*132.,p.z*21.));
   diffuseColor.rgb*=.60+.34*wide+.18*grain+.26*fibre;
   if(activeMuscle>.5){
     float fold=exp(-15.*length(vec2(p.x+.13,p.y-.15)));
     float contact=1.-smoothstep(.16,.51,length(p-vec3(.24,.33,.46)));
     diffuseColor.rgb*=1.-.18*fold-.25*contact;
     diffuseColor.rgb+=vec3(.06,.021,.012)*smoothstep(.54,.81,grain)*smoothstep(-.9,.6,p.y);
   }
   // A teaching cue on muscle, not a field solution or a map of voltage.
   if(guided>.5 && activeMuscle>.5){
     bool upper=tissue<1.5;
     float progress=upper?auricleFront:ventricularFront;
     float arrival=upper ? distance(p,vec3(-.796,.64,.219))*.475 :
       mix(.22+.43*(p.y+1.45)+.16*abs(p.x-.3),distance(p,vec3(.83,-.98,.52))*.48,extra);
     float feather=smoothstep(0.,.085,progress)*(1.-smoothstep(.84,1.,progress));
     float band=feather*exp(-55.*pow(abs(progress-arrival),2.));
     if(upper&&afNoise>.5)band=.30*smoothstep(.55,.83,noise3(p*5.+clockSeconds*3.));
     vec3 highlight=upper?vec3(1.,.50,.04):vec3(.025,.78,.70);
     diffuseColor.rgb=mix(diffuseColor.rgb,highlight,.68*band);
   }
   diffuseColor.rgb+=vec3(.058,.032,.019)*smoothstep(.54,.95,wide*.6+grain*.4);
  `);
 };
 return mat;
}
function direction(id){
 const degrees={I:0,II:60,III:120,aVR:-150,aVL:-30,aVF:90}[id];
 if(degrees!=null){const a=degrees*Math.PI/180;return v(Math.cos(a),-Math.sin(a),.12).normalize()}
 const a=({V1:-40,V2:-13,V3:8,V4:27,V5:51,V6:72}[id]||0)*Math.PI/180;
 return v(Math.sin(a),-.04,Math.cos(a)).normalize();
}
function marker(r,color){
 const obj=new T.Mesh(new T.SphereGeometry(r,16,10),new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));
 obj.renderOrder=12;return obj;
}
function pathway([kind,start,end,...coordinates]){
 const curve=new T.CatmullRomCurve3(coordinates.map(p=>v(...p)));
 const gold=kind==='a'||kind==='f';
 const group=new T.Group();
 const track=new T.Mesh(new T.TubeGeometry(curve,48,start>=.6?.004:.008,6,false),new T.MeshBasicMaterial({color:gold?0xffdb90:0xb4f9ff,transparent:true,opacity:.49,depthTest:false,depthWrite:false}));
 track.renderOrder=8;group.add(track);
 const trail=Array.from({length:10},(_,i)=>{
  const bead=marker((.047-i*.0038)*(start>=.6?.58:1),i===0?0xffffff:gold?0xffc34e:0x59e3e8);
  bead.material.opacity=1-i*.084;group.add(bead);return bead;
 });
 function update(s){
  const pos=kind==='a'?s.atrialPath:kind==='f'?s.flutterProgress:s.ventricularPath;
  group.visible=kind==='a'?!s.flutter&&!s.fibrillation:kind==='f'?s.flutter:kind==='e'?s.ectopic:!s.ectopic;
  if(!group.visible)return;
  trail.forEach((m,i)=>{
    const x=(pos-start-i*.015)/(end-start);
    m.visible=x>=0&&x<=1;
    if(m.visible){
      const decay=T.MathUtils.smoothstep(x,0,.10)*(1-T.MathUtils.smoothstep(x,.79,1));
      m.material.opacity=(1-i*.084)*decay;
      curve.getPointAt(x,m.position);
    }
  });
 }
 return {group,update}
}

export function createHeart(dom,{annotate,select,ready,failed}) {
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 const canvas=renderer.domElement;dom.append(canvas);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,50);
 camera.position.set(.92,.48,7);
 const orbit=new OrbitControls(camera,canvas);
 orbit.enablePan=false;orbit.enableDamping=true;orbit.dampingFactor=.17;
 orbit.enableZoom=false;orbit.rotateSpeed=.72;orbit.saveState();canvas.style.touchAction='pan-y';
 scene.add(new T.HemisphereLight(0xfff3e8,0xc59d9e,1.76));
 for(const [col,power,coords] of [[0xfff6ed,2.65,[-3,5,4]],[0xffdac1,2.1,[2,3,-3]],[0xc5deff,1.1,[4,-.9,3]]]){
  const key=new T.DirectionalLight(col,power);key.position.set(...coords);scene.add(key);
 }
 const tissueParts=[],electric=new T.Group(),tracks=paths.map(pathway);
 const nodes=[marker(.049,0xffc44c),marker(.046,0x5ce2df)];
 nodes[0].position.set(...SA);nodes[1].position.set(...AV);
 const stop=new T.Mesh(new T.RingGeometry(.092,.118,32),new T.MeshBasicMaterial({color:0xffc457,depthTest:false,transparent:true,side:T.DoubleSide}));
 stop.position.set(...AV);stop.renderOrder=17;stop.visible=false;
 electric.add(stop,...tracks.map(x=>x.group),...nodes);
 const axis=new T.ArrowHelper(v(1,0,0),v(0,-.02,0),1.74,0x004f59,.19,.14);
 axis.children.forEach(c=>{c.renderOrder=15;c.material.depthTest=false;c.material.transparent=true});
 const region=marker(.085,0xffed99);region.visible=false;axis.visible=false;
 scene.add(electric,axis,region);
 const u={auricleFront:{value:-1},ventricularFront:{value:-1},guided:{value:0},clockSeconds:{value:0},afNoise:{value:0},beat:{value:0},atria:{value:0},leftAtrial:{value:0},extra:{value:0}};
 let mode='electrical',chosen='',dirty=true,previousPhase,previous=NaN,w=0,h=0,back=false,down;
 const invalidate=()=>{dirty=true};
 const resize=()=>{
   w=dom.clientWidth;h=dom.clientHeight;
   if(!w||!h)return;
   const radius=Math.max(1.94,1.74*h/w);
   camera.top=radius;camera.bottom=-radius;camera.right=radius*w/h;camera.left=-camera.right;
   camera.updateProjectionMatrix();renderer.setSize(w,h,false);invalidate();
 };
 new ResizeObserver(resize).observe(dom);resize();orbit.addEventListener('change',invalidate);
 function display(){
   electric.visible=mode==='electrical';
   const chamber=mode==='cavities';
   const focus=mode==='anatomy'?chosen:'';
   tissueParts.forEach(m=>{
     m.visible=inside(m.name)?focus===m.name:!(inside(focus)&&(m.name==='ventricular-wall'||m.name==='venous-network'||m.name.includes('coronary')));
     m.material.color.set(ink[m.name]??0xaa5953);
     const boundary=chamber&&!inside(m.name);
     if(chamber){
       m.visible=!m.name.includes('coronary')&&m.name!=='venous-network';
       if(inside(m.name))m.material.color.set(m.name==='left-ventricle'?0xd74546:0x446ba6);
       else m.material.color.lerp(new T.Color(0xa79f95),.55);
     }
     if(m.material.transparent!==boundary)m.material.needsUpdate=true;
     m.material.transparent=boundary;
     m.material.opacity=boundary?(m.name==='ventricular-wall'?.095:.32):1;
     m.material.depthWrite=!boundary;
     m.material.side=boundary?T.FrontSide:T.DoubleSide;
     if(focus&&m.name!==focus)m.material.color.lerp(new T.Color(0xbab0a6),.71);
     m.material.emissive.set(m.name===focus?0x4e130b:0x000000);
   });invalidate();
 }
 buildAtlas((id,geometry)=>{
   const mesh=new T.Mesh(geometry,tissue(id,u));
   mesh.name=id;mesh.frustumCulled=false;
   tissueParts.push(mesh);scene.add(mesh);
 });
 display();resize();dom.dataset.ready='true';ready();
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.hidden=true;failed()});
 canvas.addEventListener('webglcontextrestored',()=>{canvas.hidden=false;invalidate();ready()});
 const zoom=f=>{camera.zoom=T.MathUtils.clamp(camera.zoom/f,.68,2.5);camera.updateProjectionMatrix();invalidate()};
 dom.addEventListener('pointerdown',e=>{down=e});
 dom.addEventListener('pointerup',e=>{
   if(mode!=='anatomy'||!down||Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>5)return;
   const r=dom.getBoundingClientRect(),ray=new T.Raycaster();
   ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
   const hit=ray.intersectObjects(tissueParts.filter(x=>x.visible),false)[0];
   if(hit)select(hit.object.name);
 });
 dom.addEventListener('keydown',e=>{
   if(['+','=','-'].includes(e.key))zoom(e.key==='-'?1.14:.88);
   else if(e.key.startsWith('Arrow')){
    const polar=new T.Spherical().setFromVector3(camera.position);
    polar.theta+=({ArrowLeft:-.17,ArrowRight:.17}[e.key]||0);
    polar.phi+=({ArrowDown:.14,ArrowUp:-.14}[e.key]||0);polar.makeSafe();
    camera.position.setFromSpherical(polar);orbit.update();invalidate();
   } else return;
   e.preventDefault();
 });
 const projected=p=>{
   const q=p.clone().project(camera);
   return [(1+q.x)*w/2,(1-q.y)*h/2]
 };
 return {
  draw(s,time){
    if(!w||!h||!tissueParts.length||canvas.hidden)return;
    orbit.update();
    if(!dirty&&previous===time&&previousPhase===s.phase&&u.extra.value===Number(s.ectopic)&&u.afNoise.value===Number(s.fibrillation)&&u.leftAtrial.value===s.leftAtrial&&u.beat.value===s.ventricular)return;
    previous=time;previousPhase=s.phase;
    u.clockSeconds.value=time;u.afNoise.value=Number(s.fibrillation);
    u.beat.value=s.ventricular;u.atria.value=s.atrial;u.leftAtrial.value=s.leftAtrial;u.extra.value=Number(s.ectopic);
    u.guided.value=Number(electric.visible);
    u.auricleFront.value=s.flutter?-1:s.atrialPath;
    u.ventricularFront.value=s.ventricularPath;
    if(electric.visible){
      nodes[0].visible=!s.fibrillation&&!s.flutter;nodes[1].scale.setScalar(s.blocked?1.75:s.av?1.35:1);
      nodes[1].material.color.set(s.blocked?0xffb848:0x5ce2df);
      stop.visible=s.blocked;stop.quaternion.copy(camera.quaternion);
      tracks.forEach(x=>x.update(s));
    }
    renderer.render(scene,camera);
    if(dirty){
      annotate({sa:projected(nodes[0].position),av:projected(nodes[1].position),
       wall:projected(v(.64,-1.19,.52)),region:projected(region.position)},w,h,camera.position.z>4.8);
      dirty=false;
    }
  },
  setMode(m,id){mode=m;chosen=id;display()},
  setLead(id){axis.visible=!!id;if(id)axis.setDirection(direction(id));invalidate()},
  setTerritory(id){region.visible=!!targets[id];if(region.visible)region.position.copy(targets[id]);invalidate()},
  zoom,
  flip(){back=!back;camera.position.set(back?-.92:.92,.48,back?-7:7);orbit.update();invalidate();return back},
  reset(){back=false;orbit.reset();resize()}
 }
}
