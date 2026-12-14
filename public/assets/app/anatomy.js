// EKG Atölyesi | procedural teaching model, anterior view faces +Z.
// All coordinates, profiles, vessel centerlines and surfaces are authored here.
// No patient data, imported mesh, traced vertices or textures.
import * as T from '../../vendor/three/build/three.module.min.js';
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const {sin,cos,PI,pow,exp}=Math;
const tau=PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
function profile(rows,t){
 const u=clamp(t)*(rows.length-1),i=Math.min(rows.length-2,Math.floor(u)),f=u-i;
 const at=j=>rows[Math.max(0,Math.min(rows.length-1,j))];
 return at(i).map((b,k)=>{
  const a=at(i-1)[k],c=at(i+1)[k],d=at(i+2)[k];
  return b+f*.5*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
 });
}
// Sweep through oblique short-axis sections, narrow into a left-facing apex.
// Columns are x,y,z, half-width, depth and the tilt of the section.
const sections=[
 [-.10,.36,-.08,.008,.009,.00],[-.11,.29,-.075,.42,.31,.035],
 [-.08,.145,-.035,.76,.54,.10],[-.018,-.04,.002,.935,.699,.17],
 [.015,-.265,.048,1.022,.788,.175],[.06,-.537,.095,1.017,.77,.138],
 [.136,-.805,.12,.923,.677,.098],[.255,-1.045,.166,.768,.55,.066],
 [.39,-1.247,.212,.56,.418,.044],[.515,-1.412,.247,.32,.26,.025],
 [.59,-1.494,.28,.17,.136,.012],[.637,-1.523,.287,.003,.003,.00]
];
const lad=t=>.395-.59*t+.046*sin(10*t)+.16*sin(5*t);
const dip=(x,w)=>exp(-2*(1-cos(x))/(w*w));
function wall(t,a,offset=0){
 const [x,y,z,rx,rz,tilt]=profile(sections,t);
 const f=sin(a),g=cos(a);
 const groove=.102*dip(a-lad(t),.125)+.048*dip(a-3.35,.17);
 const margin=.049*exp(-pow((t-.295)*23,2));
 const uneven=.016*cos(a*3+3*t)+.013*sin(5*a-2*t)+.006*sin(9*a+8*t);
 const r=1-groove-margin+uneven;
 return vec(x+(rx*r+offset)*f,y+tilt*f+.06*g*sin(PI*t),z+(rz*r+offset)*g);
}
export function buildAtlas(emit){
 const buckets=new Map();
 function grid(id,cols,rows,point,shade=()=>1){
  if(!buckets.has(id))buckets.set(id,{p:[],indices:[],colors:[]});
  const {p,indices,colors}=buckets.get(id),start=p.length/3;
  for(let j=0;j<=rows;j++){
   const t=j/rows;
   for(let i=0;i<cols;i++){
    const a=tau*i/cols,pos=point(t,a),s=shade(t,a,pos);
    p.push(pos.x,pos.y,pos.z);
    colors.push(s,s,s);
    if(j===0)continue;
    const m=start+(j-1)*cols+i,n=start+(j-1)*cols+(i+1)%cols;
    indices.push(m,m+cols,n,n,m+cols,n+cols);
   }
  }
 }
 grid('ventricular-wall',164,104,wall,(t,a)=>.98-.24*dip(a-lad(t),.13)-.36*exp(-pow((t-.27)*12,2))+.044*sin(a*7-t*4));
 function organ(id,rows,ruffle=0){
  grid(id,56,40,(t,a)=>{
   const [x,y,z,rx,rz,tilt]=profile(rows,t);
   const r=1+.047*cos(3*a+4*t)+ruffle*(.055*sin(6*a+4*t)+.052*sin(16*t-3*a)+.026*cos(11*a-5*t));
   return vec(x+rx*sin(a)*r,y+tilt*sin(a)+.02*cos(a)*sin(PI*t),z+rz*cos(a)*r);
  },(t,a)=>.87+.094*sin(3*a+4*t)+ruffle*.11*sin(17*t-3*a));
 }
 organ('right-atrium',[
  [-.668,.79,.015,.003,.003,0],[-.662,.71,.007,.204,.225,-.014],
  [-.688,.51,.025,.335,.403,-.01],[-.76,.254,.037,.402,.504,.028],
  [-.787,.06,.02,.428,.535,.082],[-.81,-.178,.015,.366,.44,.124],
  [-.835,-.346,.022,.255,.32,.108],[-.82,-.42,.04,.002,.002,0]
 ],.29);
 organ('left-atrium',[
  [.115,.706,-.4,.003,.003,0],[.133,.597,-.425,.42,.28,.015],
  [.146,.41,-.42,.613,.405,.011],[.217,.155,-.36,.634,.489,.039],
  [.26,-.012,-.35,.504,.375,.09],[.22,-.135,-.36,.01,.01,0]
 ],.35);
 // Pectinate edges of the two atrial appendages.
 organ('right-atrium',[
  [-.55,.669,.252,.003,.003,0],[-.535,.592,.315,.24,.164,.05],
  [-.455,.444,.36,.311,.225,.084],[-.396,.326,.384,.269,.189,.083],
  [-.412,.228,.43,.127,.119,.039],[-.45,.171,.435,.003,.002,0]
 ],1);
 organ('left-atrium',[
  [.71,.625,.018,.004,.004,0],[.669,.542,.109,.171,.203,-.03],
  [.644,.425,.19,.275,.284,-.057],[.75,.314,.245,.251,.253,-.072],
  [.81,.222,.287,.182,.144,-.069],[.825,.135,.29,.002,.002,0]
 ],1);
 organ('left-ventricle',[
  [.215,.199,-.09,.002,.002,0],[.223,.012,-.072,.292,.324,.042],
  [.326,-.421,.033,.417,.453,.05],[.424,-.831,.114,.359,.341,.052],
  [.519,-1.157,.193,.191,.192,.025],[.602,-1.37,.237,.002,.002,0]
 ]);
 organ('right-ventricle',[
  [.084,.37,.283,.002,.002,0],[-.062,.163,.291,.201,.197,.07],
  [-.29,-.184,.31,.454,.302,.104],[-.307,-.465,.353,.501,.321,.114],
  [-.211,-.78,.391,.377,.218,.089],[.015,-1.036,.387,.198,.151,.057],
  [.241,-1.174,.358,.002,.002,0]
 ]);
 // A changing-radius sweep with a rolled cut rim and shaded lumen.
 function vessel(id,points,r0,r1=r0,open=true,segments=34,sides=28){
  const path=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:vec(...p)));
  const frame=path.computeFrenetFrames(segments,false);
  const cap=open?5:0;
  const rings=[];
  for(let i=0;i<=segments+cap;i++){
   const t=Math.min(i/segments,1),k=Math.min(i,segments);
   const rim=i>segments?[1.02,.99,.837,.764,.75][i-segments-1]:1;
   const width=mix(r0,r1,t)*rim*(1+.022*sin(10*t));
   const center=path.getPointAt(t);
   if(i>segments)center.addScaledVector(frame.tangents[k],r1*[.059,.098,.094,.014,-1.49][i-segments-1]);
   rings.push([center,frame.normals[k].clone().multiplyScalar(width),frame.binormals[k].clone().multiplyScalar(width*.96)]);
  }
  grid(id,sides,segments+cap,(t,a)=>{
   const [c,n,b]=rings[Math.round(t*(segments+cap))];
   return c.clone().addScaledVector(n,cos(a)).addScaledVector(b,sin(a));
  },(t,a)=>{
   const j=Math.round(t*(segments+cap))-segments;
   return j>0?[1.06,1.29,1.17,.27,.015][j-1]:.93+.04*cos(2*a)+.035*sin(t*18);
  });
 }
 const asc='ascending-aorta',arch='aortic-arch',pa='pulmonary-trunk';
 vessel(asc,[[-.027,.04,-.06],[-.116,.321,.013],[-.169,.624,.041],[-.15,.884,.015]],.235,.202,false);
 vessel(arch,[[-.155,.823,.018],[-.132,.991,.018],[.014,1.14,-.017],[.231,1.146,-.144],[.395,.997,-.339],[.429,.61,-.59],[.425,.225,-.703],[.39,-.315,-.66]],.209,.153,true,58,40);
 vessel(arch,[[-.084,1.061,.005],[-.166,1.302,.034],[-.298,1.509,.088]],.109,.088);
 vessel(arch,[[.087,1.128,-.059],[.077,1.328,-.062],[.084,1.558,-.013]],.077,.059);
 vessel(arch,[[.256,1.116,-.164],[.349,1.294,-.17],[.538,1.435,-.117]],.087,.066);
 vessel('superior-vena-cava',[[-.67,.311,-.083],[-.682,.679,-.031],[-.706,.94,-.033],[-.735,1.231,.004]],.195,.15);
 vessel('caval-return',[[-.721,.016,-.203],[-.743,-.298,-.347],[-.824,-.715,-.445]],.159,.136);
 vessel(pa,[[-.136,-.168,.34],[-.012,.196,.401],[.149,.503,.355],[.319,.774,.15],[.371,.808,-.017]],.223,.182,false);
 vessel(pa,[[.242,.677,.202],[.44,.806,.057],[.713,.867,-.063],[.979,.822,-.146]],.154,.112);
 vessel(pa,[[.33,.789,.042],[.112,.815,-.181],[-.275,.826,-.277],[-.67,.796,-.317],[-1.028,.704,-.284]],.145,.101);
 for(const side of [-1,1]){
  for(const y of [.242,.502]){
   vessel('pulmonary-return',[[.085+.257*side,y-.084,-.534],[.087+.569*side,y,-.506],[.076+.932*side,y+.062,-.447]],.11,.087,true,20,20);
  }
 }
 // Route coronary branches on the same continuous surface as the muscle.
 // The same wall coordinates drive them through systole.
 function branch(id,t0,t1,angle,r0,r1,offset=0){
  const count=Math.max(10,Math.ceil(Math.abs(t1-t0)*66));
  const pts=Array.from({length:count+1},(_,i)=>{
   const f=i/count,t=mix(t0,t1,f);
   return wall(t,angle(t,f),offset+.003+.003*sin(f*17));
  });
  vessel(id,pts,r0,r1,false,count*2,10);
 }
 const left='left-coronary',right='right-coronary';
 vessel(left,[[.051,.32,.07],[.284,.265,.319],[.326,.174,.495],wall(.22,lad(.22))],.049,.034,false);
 vessel(right,[[-.293,.316,.123],[-.377,.26,.316],[-.422,.186,.515],wall(.245,-.633)],.04,.034,false);
 branch(left,.218,.961,lad,.036,.005,.007);
 branch('venous-network',.285,.916,t=>lad(t)+.075,.024,.005,.006);
 for(const side of [-1,1]){
  for(let i=0;i<6;i++){
   const start=.29+i*.087+(side===1?.041:0);
   const range=.145+.045*sin(6*i+side);
   const arc=(t,f)=>lad(t)+side*((.61+.19*cos(3*i))*pow(f,1.18)+.03*sin(f*8+2*i)*f);
   branch(left,start,start+range,arc,.0175-i*.00145,.002,.008);
   const base=start+range*.48;
   if(i<5){
     const split=start+range*.7;
     branch(left,split,split+.068,(t,f)=>arc(split,.7)+side*(.15*f+.013*sin(8*f)),.006,.001,.005);
   }
   branch(left,base,base+.078,(t,f)=>arc(base,.48)+side*f*.094+.01*sin(f*7),.008,.0018,.007);
  }
 }
 for(const side of [-1,1]){
  const id=side===1?left:right;
  const edge=(t,f)=>side===1?lad(.22)+2.79*f:-.633-2.56*f;
  const root=side===1?.219:.245;
  const belt=Array.from({length:65},(_,i)=>{
   const f=i/64;return wall(mix(root,.351,f)+.018*sin(2*PI*f),edge(0,f),.011);
  });
  vessel(id,belt,.034,.012,false,94,12);
  for(let i=1;i<6;i++){
   const u=i/6.3;
   const start=mix(root,.351,u)+.018*sin(tau*u);
   const curve=(t,f)=>edge(t,u)-side*(f*(.37+.16*cos(i*2))+.036*sin((7+i)*f));
   branch(id,start,start+.225+.185*(i%2),curve,.017,.003,.006);
   if(i%2===1){
     const join=start+.23, theta=curve(join,.23/.41);
     branch(id,join,join+.116,(t,f)=>theta-side*(.21*f+.019*sin(8*f)),.0075,.0015,.004);
     branch('venous-network',start,start+.29,(t,f)=>curve(t,f*.77)+side*(.044+.018*sin(7*f)),.009,.002,.006);
   }
   branch(id,start+.127,start+.21,(t,f)=>curve(t,.127/(.225+.185*(i%2)))+side*f*.23,.009,.001,.006);
  }
 }
 branch(right,.338,.91,(t,f)=>3.22+.175*sin(f*3.4),.027,.004,.008);
 for(const [id,{p,indices,colors}] of buckets){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  emit(id,g);
 }
}
