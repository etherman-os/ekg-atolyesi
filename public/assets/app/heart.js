import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const v = coordinates => new T.Vector3(...coordinates);
const curve = points => new T.CatmullRomCurve3(points.map(v));
const sa = [-.69, .67, .48], av = [-.26, .04, .30], his = [-.16, -.17, .32];
const conduction = {
  atria: curve([sa, [-.57,.44,.55], [-.41,.30,.51], [-.29,.18,.39], av]),
  leftAtria: curve([sa, [-.51,.62,.35], [-.17,.48,.09], [.12,.25,-.12], [.35,.13,-.18]]),
  his: curve([av, [-.24,-.04,.32], his, [-.05,-.36,.33]]),
  right: curve([his, [-.16,-.42,.47], [-.07,-.77,.58], [.15,-1.04,.62], [-.35,-.69,.68], [-.68,-.46,.53]]),
  left: curve([his, [.07,-.52,.33], [.27,-.90,.49], [.47,-1.22,.51], [.73,-.97,.22], [.85,-.50,.04]]),
  ectopic: curve([[.72,-1,.57], [.53,-.84,.64], [.24,-.68,.70], [-.09,-.46,.60], [-.52,-.32,.51]]),
  flutter: new T.CatmullRomCurve3([sa, [-.78,.34,.64], [-.75,-.16,.65], [-.55,-.48,.61], [-.35,-.23,.46], av, [-.39,.41,.42]].map(v), true),
};
const ventricular = new Set(['ventricular-wall', 'right-ventricle', 'left-ventricle', 'left-coronary', 'right-coronary']);
const cavities = new Set(['right-ventricle', 'left-ventricle']);
const palettes = {
  'right-atrium':'#a15768', 'left-atrium':'#b86770', 'ventricular-wall':'#a94e55',
  'right-ventricle':'#bd7d84', 'left-ventricle':'#d08b7b', 'ascending-aorta':'#a95952', 'aortic-arch':'#b3625a',
  'pulmonary-trunk':'#827c9a', 'superior-vena-cava':'#696f8a', 'left-coronary':'#d69762', 'right-coronary':'#cc895e',
};

const weights = `
  float ekgVWeight = 1.0 - smoothstep(-1.45, 0.26, position.y);
  float ekgVC = ekgV * mix(0.45, 1.0, ekgVWeight);
  if (ekgE > 0.5) ekgVC *= mix(0.53, 1.0, smoothstep(-0.55,0.75,position.x));
  float ekgAngle = mix(-0.055, 0.16, ekgVWeight) * ekgVC;
  mat2 ekgRotate = mat2(cos(ekgAngle), sin(ekgAngle), -sin(ekgAngle), cos(ekgAngle));
`;
function deform(mesh, target) {
  const material = mesh.material;
  material.onBeforeCompile = shader => {
    shader.uniforms.ekgV = target.v;
    shader.uniforms.ekgA = target.a;
    shader.uniforms.ekgE = target.e;
    shader.vertexShader = 'uniform float ekgV; uniform float ekgA; uniform float ekgE;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + weights + 'objectNormal.xz = ekgRotate * objectNormal.xz;');
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.xz = ekgRotate * transformed.xz;
      transformed.xz *= 1.0 - 0.12 * ekgVC;
      transformed.y += mix(-0.13, 0.095, ekgVWeight) * ekgVC;
      transformed.x *= 1.0 - 0.065 * ekgA;
      transformed.z *= 1.0 - 0.076 * ekgA;
      transformed.y -= 0.038 * ekgA;
    `);
  };
  material.customProgramCacheKey = () => 'heart-contraction';
}

function line(path, color) {
  return new T.Mesh(new T.TubeGeometry(path, 48, .010, 5, false),
    new T.MeshBasicMaterial({ color, transparent:true, opacity:.37, depthTest:false, depthWrite:false }));
}

function dot(color, size = .05) {
  const marker = new T.Mesh(new T.SphereGeometry(size, 12, 8), new T.MeshBasicMaterial({
    color, transparent:true, depthTest:false, depthWrite:false, toneMapped:false,
  }));
  marker.renderOrder = 7;
  return marker;
}

function direction(lead) {
  const degrees = { I:0, II:60, III:120, aVR:-150, aVL:-30, aVF:90 }[lead];
  if (degrees !== undefined) {
    const angle = degrees * Math.PI / 180;
    return new T.Vector3(Math.cos(angle), -Math.sin(angle), .12).normalize();
  }
  const angle = ({ V1:-40, V2:-13, V3:8, V4:27, V5:51, V6:72 }[lead] ?? 0) * Math.PI / 180;
  return new T.Vector3(Math.sin(angle), -.04, Math.cos(angle)).normalize();
}

export function createHeart(dom, { annotate, select, ready, failed }) {
  const renderer = new T.WebGLRenderer({ alpha:true, antialias:true, powerPreference:'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  renderer.setClearColor(0xffffff, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  dom.append(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, .05, 32);
  const controls = new OrbitControls(camera, renderer.domElement);
  renderer.domElement.style.touchAction = 'pan-y';
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.enableDamping = true;
  controls.dampingFactor = .16;
  controls.rotateSpeed = .72;
  scene.add(new T.HemisphereLight('#fff7ef', '#a48a99', 2.05));
  for (const [color, intensity, position] of [['#ffe3d4',2.6,[-3,4,5]], ['#f7ebff',1.7,[4,1,-2]], ['#fff4ed',.68,[2,-2,4]]]) {
    const lamp = new T.DirectionalLight(color, intensity);
    lamp.position.copy(v(position));
    scene.add(lamp);
  }

  const meshes = new Map();
  const uV = { value:0 }, uA = { value:0 }, uE = { value:0 }, zero = { value:0 };
  const overlay = new T.Group();
  const lines = Object.fromEntries(Object.entries(conduction).map(([id, path]) => [
    id, line(path, id === 'atria' || id === 'leftAtria' || id === 'flutter' ? '#dc972e' : '#933f69'),
  ]));
  Object.values(lines).forEach(model => { model.renderOrder = 5; overlay.add(model); });
  const nodeA = dot('#d58628', .052), nodeAV = dot('#a34954', .047);
  nodeA.position.copy(v(sa));
  nodeAV.position.copy(v(av));
  overlay.add(nodeA, nodeAV);
  const particles = Array.from({ length:6 }, (_, i) => dot(i < 3 ? '#ffbf58' : '#fa7bb0', i < 2 ? .051 : .041));
  overlay.add(...particles);
  // Retain a short spatial trail on the two ventricular branches so their
  // activation direction stays legible between adjacent animation frames.
  const tails = Array.from({length:6},(_,i)=>dot('#f6adc4',.032-.004*(i%3)));
  overlay.add(...tails);
  scene.add(overlay);

  const leadArrow = new T.ArrowHelper(new T.Vector3(1,0,0), new T.Vector3(0,-.05,0), 1.65, 0x812c44, .20, .15);
  leadArrow.visible = false;
  for (const mesh of leadArrow.children) {
    mesh.renderOrder = 8;
    mesh.material.depthTest = false;
    mesh.material.transparent = true;
    mesh.material.opacity = .88;
  }
  scene.add(leadArrow);
  const regionTargets = { anterior:[.43,-.61,1.10], inferior:[.20,-1.24,.59], lateral:[.98,-.66,.35] };
  const lesion = new T.Group();
  const lesionRing = new T.Mesh(new T.RingGeometry(.09,.114,32), new T.MeshBasicMaterial({
    color:'#812c44', side:T.DoubleSide, transparent:true, opacity:.9, depthTest:false, depthWrite:false, toneMapped:false,
  }));
  lesionRing.renderOrder = 10;
  lesion.add(lesionRing,dot('#812c44',.043));
  lesion.visible = false;
  scene.add(lesion);
  const labelTargets = { sa:v(sa), av:v(av), wall:v([.59,-.89,.54]), region:v([0,0,0]) };
  let width = 0, height = 0, selected = '', mode = 'electrical', back = false, lead = null, dirty = true;
  camera.position.set(1.09,.51,6.32);
  controls.target.set(0,-.04,.03);
  controls.update();
  controls.saveState();
  controls.addEventListener('change', () => { dirty = true; });

  function updateVisibility() {
    for (const [id, mesh] of meshes) {
      mesh.visible = selected && cavities.has(selected) && id === 'ventricular-wall' ? false : (!cavities.has(id) || selected === id);
      mesh.material.color.set(palettes[id] ?? '#aa555a');
      if (mode === 'anatomy' && selected && id !== selected) mesh.material.color.lerp(new T.Color('#9a8583'), .66);
      mesh.material.emissive.set('#e8735b');
      mesh.material.emissiveIntensity = selected === id ? .23 : 0;
    }
    overlay.visible = mode === 'electrical';
    leadArrow.visible = Boolean(lead);
    if (lead) leadArrow.setDirection(direction(lead));
    dirty = true;
  }

  new GLTFLoader().load('/models/heart.glb', gltf => {
    gltf.scene.traverse(mesh => {
      if (!mesh.isMesh) return;
      const id = mesh.userData.structureId || mesh.name;
      mesh.material = mesh.material.clone();
      mesh.material.roughness = .69;
      const atrium = id.endsWith('atrium');
      if (atrium || ventricular.has(id)) deform(mesh, { a:atrium ? uA : zero, v:ventricular.has(id) ? uV : zero, e:uE });
      meshes.set(id, mesh);
    });
    scene.add(gltf.scene);
    dom.dataset.ready = 'true';
    updateVisibility();
    ready();
  }, undefined, failed);
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer.domElement.hidden = true;
    failed();
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    renderer.domElement.hidden = false;
    dirty = true;
    ready();
  });
  new ResizeObserver(([entry]) => {
    const w = Math.floor(entry.contentRect.width), h = Math.floor(entry.contentRect.height);
    if (!w || !h) return;
    width = w; height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  }).observe(dom);

  let start;
  dom.addEventListener('pointerdown', event => { start = [event.clientX, event.clientY]; });
  dom.addEventListener('pointerup', event => {
    if (!start || mode !== 'anatomy' || Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 6) return;
    const box = dom.getBoundingClientRect(), ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((event.clientX - box.left) / box.width * 2 - 1, -(event.clientY - box.top) / box.height * 2 + 1), camera);
    const match = ray.intersectObjects([...meshes.values()].filter(mesh => mesh.visible), false)[0];
    if (match) select(match.object.userData.structureId || match.object.name);
  });
  const zoom = factor => {
    const delta = camera.position.clone().sub(controls.target);
    delta.setLength(T.MathUtils.clamp(delta.length() * factor, 3.7, 9.5));
    camera.position.copy(controls.target).add(delta);
    controls.update();
    dirty = true;
  };
  dom.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const sphere = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const rotations = { ArrowLeft:[-.16,0], ArrowRight:[.16,0], ArrowUp:[0,-.13], ArrowDown:[0,.13] };
    if (rotations[event.key]) {
      const [theta, phi] = rotations[event.key];
      sphere.theta += theta; sphere.phi += phi;
      sphere.makeSafe();
      camera.position.setFromSpherical(sphere).add(controls.target);
      controls.update();
      dirty = true;
    } else if (event.key === '+' || event.key === '=') zoom(.88);
    else if (event.key === '-') zoom(1.14);
    else return;
    event.preventDefault();
  });

  function animate(state, time) {
    uA.value = state.atrial; uV.value = state.ventricular; uE.value = state.ectopic ? 1 : 0;
    const move = (i, path, progress, opacity = 1) => {
      if (progress < 0 || progress > 1) return;
      const marker = particles[i];
      marker.visible = true;
      marker.position.copy(path.getPoint(progress));
      marker.material.opacity = opacity;
    };
    for (const marker of particles) marker.visible = false;
    lines.flutter.visible = state.flutter;
    lines.atria.visible = !state.flutter && !state.fibrillation;
    lines.leftAtria.visible = lines.atria.visible;
    lines.ectopic.visible = state.ectopic;
    nodeA.visible = !state.flutter && !state.fibrillation;
    nodeA.material.opacity = state.atrialPath >= 0 ? 1 : .65;
    nodeAV.material.opacity = state.av ? 1 : .57;
    nodeAV.scale.setScalar(state.blocked ? 1.47 : state.av ? 1.28 : 1);
    if (state.fibrillation) {
      particles.slice(0,3).forEach((particle, i) => {
        const angle = time * (11 + i * 2.9) + i * 2.2;
        particle.visible = true;
        particle.position.set(-.4 + Math.cos(angle) * .44, .25 + Math.sin(angle) * .33, .55 + .11 * Math.sin(angle * 1.6));
        particle.material.opacity = .44 + .25 * Math.sin(angle * 1.7);
      });
    } else if (state.flutter) {
      move(0, conduction.flutter, state.flutterProgress);
      move(1, conduction.flutter, state.flutterProgress - .13, .45);
    } else {
      move(0, conduction.atria, state.atrialPath);
      move(1, conduction.leftAtria, (state.atrialPath - .11) * 1.07, .82);
    }
    const p = state.ventricularPath;
    if (state.ectopic) {
      move(3, conduction.ectopic, p);
      move(4, conduction.ectopic, p - .17, .47);
    } else if (p >= 0) {
      move(3, conduction.his, p * 3.1);
      move(4, conduction.right, (p - .29) * 1.42);
      move(5, conduction.left, (p - .31) * 1.46);
    }
    tails.forEach((particle,i) => {
      const lag = .07 * (1 + i % 3);
      const branch = i < 3 ? conduction.right : conduction.left;
      const fraction = state.ectopic ? p - lag : (p - .31) * 1.42 - lag;
      particle.visible = p >= 0 && fraction >= 0 && fraction <= 1 && (!state.ectopic || i < 3);
      if (particle.visible) {
        particle.position.copy((state.ectopic ? conduction.ectopic : branch).getPoint(fraction));
        particle.material.opacity = .8 - .18 * (i%3);
      }
    });
    lines.his.material.opacity = p >= 0 && !state.ectopic ? .72 : .21;
    lines.left.material.opacity = lines.right.material.opacity = p >= 0 && !state.ectopic ? .60 : .23;
    lines.ectopic.material.opacity = p >= 0 ? .59 : .20;
  }

  let previousTime = NaN;
  return {
    draw(state, time) {
      if (!width || !height || renderer.domElement.hidden) return;
      controls.update();
      if (previousTime === time && !dirty) return;
      if (previousTime !== time) { animate(state, time); previousTime = time; }
      camera.updateMatrixWorld();
      lesion.quaternion.copy(camera.quaternion);
      renderer.render(scene, camera);
      const projected = Object.fromEntries(Object.entries(labelTargets).map(([id, position]) => {
        const p = position.clone().project(camera);
        return [id, [(p.x + 1) * width / 2, (1 - p.y) * height / 2]];
      }));
      annotate(projected, width, height, camera.position.z > 2.2 && Math.abs(camera.position.x) < 4.4);
      dirty = false;
    },
    setMode(newMode, current) { mode = newMode; selected = current; updateVisibility(); },
    setLead(value) { lead = value; updateVisibility(); },
    setTerritory(id) {
      lesion.visible = Boolean(regionTargets[id]);
      if (lesion.visible) {
        lesion.position.copy(v(regionTargets[id]));
        labelTargets.region.copy(lesion.position);
      }
      dirty = true;
    },
    zoom,
    flip() {
      back = !back;
      camera.position.set(back ? -.82 : 1.09, .51, back ? -6.3 : 6.32);
      controls.update();
      dirty = true;
      return back;
    },
    reset() { back = false; controls.reset(); dirty = true; },
  };
}
