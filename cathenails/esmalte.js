import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('c3d');
const hero = document.getElementById('hero');
const splash = document.getElementById('splash');
const stages = [0, 1, 2, 3].map(i => document.getElementById('s' + i));
const dica = document.getElementById('dica');
const sws = [...document.querySelectorAll('.sw')];

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) {
  document.body.classList.add('nogl');
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.72;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

// luzes
scene.add(new THREE.HemisphereLight(0xffffff, 0xf3dcd9, 0.6));
const sol = new THREE.DirectionalLight(0xffffff, 1.6);
sol.position.set(3, 7, 5);
sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024);
sol.shadow.camera.left = -5; sol.shadow.camera.right = 5;
sol.shadow.camera.top = 5; sol.shadow.camera.bottom = -5;
sol.shadow.radius = 6;
scene.add(sol);

const chao = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.14 }));
chao.rotation.x = -Math.PI / 2;
chao.receiveShadow = true;
scene.add(chao);

// cores
const PALETA = ['#9b1b3a', '#d9a89a', '#e48aa0', '#5a1024'].map(c => new THREE.Color(c));
const corAtual = PALETA[0].clone();

// frasco
const frasco = new THREE.Group();
scene.add(frasco);

const perfilVidro = [[0, 0], [0.62, 0], [0.72, 0.05], [0.76, 0.2], [0.76, 1.05], [0.69, 1.25], [0.46, 1.38], [0.27, 1.42], [0.27, 1.55], [0, 1.55]]
  .map(([x, y]) => new THREE.Vector2(x, y));
const vidroMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.28,
  clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false
});
const vidro = new THREE.Mesh(new THREE.LatheGeometry(perfilVidro, 64), vidroMat);
vidro.castShadow = true;
vidro.renderOrder = 2;
frasco.add(vidro);

const perfilLiq = [[0, 0.06], [0.64, 0.06], [0.69, 0.2], [0.69, 1.0], [0.6, 1.14], [0, 1.14]]
  .map(([x, y]) => new THREE.Vector2(x, y));
const esmalteMat = new THREE.MeshPhysicalMaterial({ color: corAtual, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
const liquido = new THREE.Mesh(new THREE.LatheGeometry(perfilLiq, 64), esmalteMat);
liquido.castShadow = true;
frasco.add(liquido);

// tampa + pincel (pivô no topo do gargalo)
const tampa = new THREE.Group();
tampa.position.y = 1.55;
frasco.add(tampa);
const pretoMat = new THREE.MeshPhysicalMaterial({ color: 0x141012, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04 });
const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 1.0, 48), pretoMat);
cap.position.y = 0.5;
cap.castShadow = true;
tampa.add(cap);
const topo = new THREE.Mesh(new THREE.SphereGeometry(0.29, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), pretoMat);
topo.scale.y = 0.18;
topo.position.y = 1.0;
tampa.add(topo);
const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.25, 16), pretoMat);
haste.position.y = -0.625;
tampa.add(haste);
const cerdas = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 24), esmalteMat);
cerdas.rotation.x = Math.PI;
cerdas.scale.z = 0.45;
cerdas.position.y = -1.39;
tampa.add(cerdas);
const ponta = new THREE.Object3D();
ponta.position.y = -1.58;
tampa.add(ponta);

// gota e poça
const gota = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), esmalteMat);
gota.castShadow = true;
scene.add(gota);
const poca = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), esmalteMat);
poca.rotation.x = -Math.PI / 2;
poca.position.y = 0.002;
scene.add(poca);

// layout
let mobile = false, cfg;
function layout() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  mobile = w / h < 1;
  cfg = mobile
    ? { x: -0.3, dist: 12, cy: 3.0, subida: 1.6, incl: 0.6 }
    : { x: 1.6, dist: 8.4, cy: 2.25, subida: 1.65, incl: 0.9 };
  camera.position.set(0, cfg.cy + 0.9, cfg.dist);
  camera.lookAt(0, cfg.cy, 0);
  camera.updateProjectionMatrix();
}
addEventListener('resize', layout);
layout();

// scroll
const clamp = v => Math.min(1, Math.max(0, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => t * t * (3 - 2 * t);
const janela = (p, a, b, c, d) => Math.min(seg(p, a, b), 1 - seg(p, c, d));
const fixo = new URLSearchParams(location.search).get('p');
function alvo() {
  if (fixo !== null) return +fixo;
  const r = hero.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight));
}
let sp = alvo();
const v = new THREE.Vector3();
const relogio = new THREE.Clock();

function quadro() {
  requestAnimationFrame(quadro);
  const t = relogio.getElapsedTime();
  sp += (alvo() - sp) * (fixo !== null ? 1 : 0.08);
  const p = sp;

  // fecha no fim
  const fecha = ease(seg(p, 0.86, 0.96));
  const sobe = ease(seg(p, 0.2, 0.36)) * (1 - fecha);
  const inclina = ease(seg(p, 0.34, 0.45)) * (1 - ease(seg(p, 0.84, 0.9)));

  frasco.position.x = cfg.x;
  frasco.rotation.y = Math.sin(t * 0.5) * 0.25 * (1 - inclina);
  vidro.rotation.y = liquido.rotation.y = t * 0.3;
  tampa.position.y = 1.55 + sobe * cfg.subida;
  tampa.position.x = inclina * 0.35;
  tampa.rotation.y = -sobe * Math.PI * 4;
  tampa.rotation.z = inclina * cfg.incl;

  // cor
  const k = seg(p, 0.65, 0.85) * (PALETA.length - 1);
  const i = Math.min(PALETA.length - 2, Math.floor(k));
  corAtual.copy(PALETA[i]).lerp(PALETA[i + 1], ease(k - i));
  esmalteMat.color.copy(corAtual);
  const hex = '#' + corAtual.getHexString();
  splash.style.background = hex;
  const ativo = Math.round(k);
  sws.forEach((s, n) => s.classList.toggle('ativo', n === ativo && p > 0.6));

  // gota
  scene.updateMatrixWorld();
  ponta.getWorldPosition(v);
  const cresce = seg(p, 0.4, 0.46);
  const cai = seg(p, 0.46, 0.54);
  if (cresce > 0 && cai < 1) {
    gota.visible = true;
    gota.scale.setScalar(0.3 + cresce * 0.7);
    gota.scale.y *= 1 + cresce * 0.35 * (1 - cai);
    gota.position.set(v.x, THREE.MathUtils.lerp(v.y - 0.06, 0.075, cai * cai), v.z);
  } else gota.visible = false;
  const xChao = cfg.x + 0.35 + 1.58 * Math.sin(cfg.incl);
  poca.position.x = xChao;
  const pocaS = seg(p, 0.53, 0.57) * (1 - seg(p, 0.86, 0.92));
  poca.visible = pocaS > 0.001;
  poca.scale.setScalar(Math.max(0.001, pocaS));

  // mancha que pinta a tela
  const s = ease(seg(p, 0.54, 0.64)) * (1 - ease(seg(p, 0.86, 0.95)));
  v.set(xChao, 0, 0).project(camera);
  const sx = (v.x * 0.5 + 0.5) * innerWidth, sy = (-v.y * 0.5 + 0.5) * innerHeight;
  splash.style.clipPath = `circle(${s * Math.hypot(innerWidth, innerHeight) * 1.05}px at ${sx}px ${sy}px)`;

  // textos
  const op = [
    1 - seg(p, 0.12, 0.18),
    janela(p, 0.21, 0.25, 0.42, 0.46),
    janela(p, 0.58, 0.62, 0.84, 0.87),
    seg(p, 0.9, 0.95)
  ];
  stages.forEach((el, n) => { el.style.opacity = op[n]; el.classList.toggle('on', op[n] > 0.5); });
  dica.style.opacity = 1 - seg(p, 0, 0.04);

  renderer.render(scene, camera);
}
quadro();
