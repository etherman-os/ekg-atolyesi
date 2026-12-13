import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

// Atlas plate. BodyParts3D supplies the static reference surfaces only.
// Regional shortening and conduction are schematic educational motion.
const v=(...p)=>new T.Vector3(...p);
const ink={
 'ventricular-wall':0xb94439,'left-atrium':0xc05b4c,'right-atrium':0x994153,
 'left-ventricle':0xd4785a,'right-ventricle':0x845570,
 'ascending-aorta':0xd2644e,'aortic-arch':0xd2644e,
 'pulmonary-trunk':0x646b92,'superior-vena-cava':0x4d637f,
 'left-coronary':0xffb275,'right-coronary':0xf5a36a
};
const inside=id=>id?.endsWith('-ventricle');
const targets={anterior:v(.43,-.61,1.1),inferior:v(.2,-1.24,.59),lateral:v(.98,-.66,.35)};
const SA=[-.71,.62,.50],AV=[-.22,.035,.32],H=[-.15,-.19,.37];
const paths=[
 ['a',0,1,SA,[-.62,.42,.63],[-.42,.24,.57],AV],
 ['a',.14,1,SA,[-.18,.52,.23],[.16,.33,-.06],[.37,.04,-.24]],
 ['v',0,.32,AV,H,[0,-.43,.48]],
 ['v',.31,1,[0,-.43,.48],[.10,-.88,.64],[-.03,-1.01,.78],[-.48,-.77,.78],[-.65,-.46,.52]],
 ['v',.31,1,[0,-.43,.48],[.26,-.95,.48],[.64,-1.19,.52],[.87,-.83,.31],[.82,-.39,.21]],
 ['e',0,1,[.83,-.98,.52],[.46,-1.05,.69],[.02,-.66,.76],[-.58,-.32,.42]],
 ['f',0,1,SA,[-.85,.28,.74],[-.67,-.19,.74],[-.33,-.16,.55],AV,[-.32,.43,.48],SA]
];
const vertex = `
uniform float beat;
uniform float atria;
uniform float extra;
uniform float tissue;
uniform float afNoise;
uniform float clockSeconds;
varying vec3 atlasPoint;
vec3 pulse(vec3 p) {
 float base=smoothstep(-1.43,.27,p.y);
 float wall=1.-smoothstep(.02,.63,p.y);
 float a=atria*smoothstep(-1.,.17,p.y)*(1.-smoothstep(.52,.85,p.y));
 if(tissue<.5) return p;
 if(tissue<1.5){
   vec3 centre=vec3(sign(p.x)*.47,.07,.13);
   float localWave=sin(dot(p,vec3(11.,21.,12.))+clockSeconds*38.33)
                 +.64*sin(dot(p,vec3(-19.,9.,18.))-clockSeconds*52.15);
   p+=(.011*afNoise*localWave)*(p-centre);
   p-=a*(p-centre)*vec3(.108,.082,.102);
   p.y-=beat*.056*(1.-smoothstep(.1,.7,p.y));
   return p;
 }
 if(tissue>2.5) {
   p.y-=beat*.047*(1.-smoothstep(.1,.89,p.y));
   p.xz*=(1.+beat*.017);
   return p;
 }
 float q=wall*beat*(1.-extra*.16*p.x);
 vec2 axis=vec2(.50-.54*base,.37);
 vec2 d=p.xz-axis;
 float twist=(.148-.211*base)*q;
 mat2 r=mat2(cos(twist),sin(twist),-sin(twist),cos(twist));
 p.xz=axis+(r*d)*(1.-q*vec2(.135,.105));
 p.y+=q*(.071-.185*base);
 return p;
}
`;
const fragment=`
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
 const muscle=id.endsWith('atrium')?1:inside(id)||id.includes('coronary')||id.endsWith('wall')?2:3;
 const mat=new T.MeshStandardMaterial({color:ink[id]??0xb05149,roughness:id.includes('coronary')?.34:.49,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u,{tissue:{value:muscle}});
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
   float fibre=noise3(vec3(p.x*18.,(p.y+.40*p.x+.16*p.z+.075*wide)*146.,p.z*24.));
   diffuseColor.rgb*=.76+.29*wide+.14*grain+.105*fibre;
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
 const track=new T.Mesh(new T.TubeGeometry(curve,48,.008,6,false),new T.MeshBasicMaterial({color:gold?0xffdb90:0xb4f9ff,transparent:true,opacity:.49,depthTest:false,depthWrite:false}));
 track.renderOrder=8;group.add(track);
 const trail=Array.from({length:10},(_,i)=>{
  const bead=marker(.047-i*.0038,i===0?0xffffff:gold?0xffc34e:0x59e3e8);
  bead.material.opacity=1-i*.084;group.add(bead);return bead;
 });
 function update(s){
  const pos=kind==='a'?s.atrialPath:kind==='f'?s.flutterProgress:s.ventricularPath;
  group.visible=kind==='a'?!s.flutter&&!s.fibrillation:kind==='f'?s.flutter:kind==='e'?s.ectopic:!s.ectopic;
  if(!group.visible)return;
  trail.forEach((m,i)=>{
    const x=(pos-start-i*.015)/(end-start);
    m.visible=x>=0&&x<=1;
    if(m.visible)curve.getPointAt(x,m.position);
  });
 }
 return {group,update}
}

// Reconstruct a new triangular surface from each BodyParts3D reference part.
// One centroid per face, edge flips across paired faces (sqrt(3) subdivision).
// Preserve original silhouettes at boundaries, seams and non-manifold edges.
function surface(source) {
 const pos=source.getAttribute('position'),ids=source.index?.array;
 if(!ids){const mesh=source.clone();mesh.computeVertexNormals();return mesh;}
 const n=pos.count;
 const out=new Float32Array(3*n+ids.length);
 const triangles=[],edges=new Map(),fixed=new Uint8Array(n),degree=new Uint16Array(n);
 const sums=new Float32Array(n*3);
 for(let i=0;i<n;i++)out.set([pos.getX(i),pos.getY(i),pos.getZ(i)],3*i);
 function side(a,b,c) {
   const key=Math.min(a,b)*n+Math.max(a,b);
   let pair=edges.get(key);
   if(!pair){
     pair=[];edges.set(key,pair);
     degree[a]++;degree[b]++;
     for(let k=0;k<3;k++){
       sums[3*a+k]+=out[3*b+k];sums[3*b+k]+=out[3*a+k];
     }
   }
   pair.push(a,b,c);
 }
 for(let i=0;i<ids.length;i+=3){
   const a=ids[i],b=ids[i+1],c=ids[i+2],center=n+i/3;
   for(let k=0;k<3;k++)
     out[center*3+k]=(out[3*a+k]+out[3*b+k]+out[3*c+k])/3;
   side(a,b,center);side(b,c,center);side(c,a,center);
 }
 for(const e of edges.values()){
   const [a,b,c,d,f,g]=e;
   if(e.length===6&&a===f&&b===d)triangles.push(a,g,c,b,c,g);
   else{fixed[a]=fixed[b]=1;triangles.push(...e)}
 }
 for(let i=0;i<n;i++){
   if(fixed[i]||degree[i]<3)continue;
   const strength=(4-2*Math.cos(2*Math.PI/degree[i]))/9;
   for(let k=3*i;k<3*i+3;k++)out[k]+=strength*(sums[k]/degree[i]-out[k]);
 }
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.BufferAttribute(out,3));
 mesh.setIndex(triangles);mesh.computeVertexNormals();mesh.computeBoundingSphere();
 return mesh;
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
 scene.add(new T.HemisphereLight(0xffeee1,0x78556a,1.51));
 for(const [col,power,coords] of [[0xfff6ed,2.65,[-3,5,4]],[0xffdac1,2.1,[2,3,-3]],[0xc5deff,1.1,[4,-.9,3]]]){
  const key=new T.DirectionalLight(col,power);key.position.set(...coords);scene.add(key);
 }
 const tissueParts=[],electric=new T.Group(),tracks=paths.map(pathway);
 const nodes=[marker(.049,0xffc44c),marker(.046,0x5ce2df)];
 nodes[0].position.set(...SA);nodes[1].position.set(...AV);
 electric.add(...tracks.map(x=>x.group),...nodes);
 const axis=new T.ArrowHelper(v(1,0,0),v(0,-.02,0),1.74,0x004f59,.19,.14);
 axis.children.forEach(c=>{c.renderOrder=15;c.material.depthTest=false;c.material.transparent=true});
 const region=marker(.085,0xffed99);region.visible=false;axis.visible=false;
 scene.add(electric,axis,region);
 const u={clockSeconds:{value:0},afNoise:{value:0},beat:{value:0},atria:{value:0},extra:{value:0}};
 let mode='electrical',chosen='',dirty=true,previousPhase,previous=NaN,w=0,h=0,back=false,down;
 const invalidate=()=>{dirty=true};
 const resize=()=>{
   w=dom.clientWidth;h=dom.clientHeight;
   if(!w||!h)return;
   const radius=Math.max(1.72,1.48*h/w);
   camera.top=radius;camera.bottom=-radius;camera.right=radius*w/h;camera.left=-camera.right;
   camera.updateProjectionMatrix();renderer.setSize(w,h,false);invalidate();
 };
 new ResizeObserver(resize).observe(dom);resize();orbit.addEventListener('change',invalidate);
 function display(){
   electric.visible=mode==='electrical';
   const focus=electric.visible?'':chosen;
   tissueParts.forEach(m=>{
     m.visible=inside(m.name)?focus===m.name:!(inside(focus)&&m.name==='ventricular-wall');
     m.material.color.set(ink[m.name]??0xaa5953);
     if(focus&&m.name!==focus)m.material.color.lerp(new T.Color(0xbab0a6),.71);
     m.material.emissive.set(m.name===focus?0x4e130b:0x000000);
   });invalidate();
 }
 new GLTFLoader().load('/models/heart.glb',asset=>{
   asset.scene.traverse(x=>{
     if(!x.isMesh)return;
     const id=x.userData.structureId||x.name;
     const mesh=new T.Mesh(surface(x.geometry),tissue(id,u));
     mesh.name=id;mesh.frustumCulled=false;
     tissueParts.push(mesh);scene.add(mesh);
   });
   display();resize();dom.dataset.ready='true';ready();
 },undefined,failed);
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
    if(!dirty&&previous===time&&previousPhase===s.phase&&u.extra.value===Number(s.ectopic)&&u.afNoise.value===Number(s.fibrillation))return;
    previous=time;previousPhase=s.phase;
    u.clockSeconds.value=time;u.afNoise.value=Number(s.fibrillation);
    u.beat.value=s.ventricular;u.atria.value=s.atrial;u.extra.value=Number(s.ectopic);
    if(electric.visible){
      nodes[0].visible=!s.fibrillation&&!s.flutter;nodes[1].scale.setScalar(s.blocked?1.75:s.av?1.35:1);
      nodes[1].material.color.set(s.blocked?0xffb848:0x5ce2df);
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
