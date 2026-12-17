import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const canvas = document.getElementById('c3d');
const hero = document.getElementById('hero');
const stages = [0, 1, 2, 3].map(i => document.getElementById('s' + i));
const dica = document.getElementById('dica');
const sws = [...document.querySelectorAll('.sw')];

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  document.body.classList.add('nogl');
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

// fundo desenhado (creme + mancha de esmalte), visível através do vidro
const fundoCv = document.createElement('canvas');
const fctx = fundoCv.getContext('2d');
const fundoTex = new THREE.CanvasTexture(fundoCv);
fundoTex.colorSpace = THREE.SRGBColorSpace;
scene.background = fundoTex;

// luz de estúdio (HDRI real; RoomEnvironment enquanto carrega)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
new RGBELoader().load('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_08_1k.hdr', hdr => {
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = hdr;
});

scene.add(new THREE.HemisphereLight(0xffffff, 0xf3dcd9, 0.35));
const sol = new THREE.DirectionalLight(0xffffff, 1.3);
sol.position.set(3, 8, 5);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
sol.shadow.radius = 8;
sol.shadow.bias = -0.0005;
scene.add(sol);
const recorte = new THREE.DirectionalLight(0xfff0f0, 1.2);
recorte.position.set(-4, 4, -5);
scene.add(recorte);

const chao = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.18 }));
chao.rotation.x = -Math.PI / 2;
chao.receiveShadow = true;
scene.add(chao);

const PALETA = ['#9b1b3a', '#d9a89a', '#e48aa0', '#5a1024'].map(c => new THREE.Color(c));
const corAtual = PALETA[0].clone();

// ===== frasco =====
const frasco = new THREE.Group();
scene.add(frasco);

const vidroMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0.02,
  transmission: 1, thickness: 0.9, ior: 1.52,
  clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.4, specularIntensity: 1
});
const vidro = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.45, 1.05, 6, 0.26), vidroMat);
vidro.position.y = 0.725;
vidro.castShadow = true;
frasco.add(vidro);

const esmalteMat = new THREE.MeshPhysicalMaterial({
  color: corAtual, roughness: 0.18, metalness: 0,
  clearcoat: 1, clearcoatRoughness: 0.04
});
const liquido = new THREE.Mesh(new RoundedBoxGeometry(1.22, 1.0, 0.8, 6, 0.17), esmalteMat);
liquido.position.y = 0.74;
frasco.add(liquido);

const gargalo = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.2, 48), vidroMat);
gargalo.position.y = 1.52;
frasco.add(gargalo);

// letreiro impresso no vidro
const lc = document.createElement('canvas');
lc.width = 512; lc.height = 256;
const lx = lc.getContext('2d');
const letreiroTex = new THREE.CanvasTexture(lc);
letreiroTex.colorSpace = THREE.SRGBColorSpace;
function pintaLetreiro() {
  lx.clearRect(0, 0, 512, 256);
  lx.fillStyle = '#ffffff';
  lx.textAlign = 'center';
  lx.font = '600 92px "Playfair Display", Georgia, serif';
  lx.fillText('CATHE', 256, 120);
  lx.font = '500 30px Inter, Arial, sans-serif';
  lx.fillText('N A I L S   D E S I G N', 256, 180);
  letreiroTex.needsUpdate = true;
}
pintaLetreiro();
if (document.fonts) document.fonts.ready.then(pintaLetreiro);
const letreiro = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.475),
  new THREE.MeshPhysicalMaterial({ map: letreiroTex, transparent: true, roughness: 0.3, clearcoat: 1, depthWrite: false }));
letreiro.position.set(0, 0.72, 0.527);
frasco.add(letreiro);

// tampa com frisos + pincel
const tampa = new THREE.Group();
tampa.position.y = 1.62;
frasco.add(tampa);
const capGeo = new THREE.CylinderGeometry(0.3, 0.31, 1.05, 192, 1);
const pos = capGeo.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
  if (r > 0.2) {
    const k = 1 + 0.02 * Math.max(0, Math.sin(Math.atan2(z, x) * 48));
    pos.setX(i, x * k); pos.setZ(i, z * k);
  }
}
capGeo.computeVertexNormals();
const pretoMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0a0b, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 });
const cap = new THREE.Mesh(capGeo, pretoMat);
cap.position.y = 0.525;
cap.castShadow = true;
tampa.add(cap);
const topo = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.3, 0.02, 64), pretoMat);
topo.position.y = 1.06;
tampa.add(topo);
const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 1.3, 24),
  new THREE.MeshPhysicalMaterial({ color: 0xf2eeee, roughness: 0.3, clearcoat: 1 }));
haste.position.y = -0.65;
tampa.add(haste);
// cerdas: leque achatado de fibras molhadas
const cerdas = new THREE.Group();
cerdas.position.y = -1.3;
tampa.add(cerdas);
const fibraGeo = new THREE.CylinderGeometry(0.012, 0.006, 0.3, 6);
fibraGeo.translate(0, -0.15, 0);
for (let i = 0; i < 26; i++) {
  const f = new THREE.Mesh(fibraGeo, esmalteMat);
  const u = i / 25 - 0.5;
  f.position.set(u * 0.13, 0, (Math.random() - 0.5) * 0.04);
  f.rotation.z = u * 0.35;
  cerdas.add(f);
}
const banho = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 16), esmalteMat);
banho.scale.set(1, 2.1, 0.45);
banho.position.y = -0.14;
cerdas.add(banho);
const ponta = new THREE.Object3D();
ponta.position.y = -1.6;
tampa.add(ponta);

// gota e poça
const gota = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 20), esmalteMat);
gota.castShadow = true;
scene.add(gota);
const poca = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), esmalteMat);
poca.rotation.x = -Math.PI / 2;
scene.add(poca);

// ===== layout =====
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
let cfg;
function layout() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  cfg = w / h < 1
    ? { x: -0.3, dist: 12, cy: 3.0, subida: 1.65, incl: 0.6 }
    : { x: 1.6, dist: 8.4, cy: 2.25, subida: 1.7, incl: 0.9 };
  camera.position.set(0, cfg.cy + 0.9, cfg.dist);
  camera.lookAt(0, cfg.cy, 0);
  camera.updateProjectionMatrix();
  fundoCv.width = Math.round(w * 0.75);
  fundoCv.height = Math.round(h * 0.75);
}
addEventListener('resize', layout);
layout();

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

  const fecha = ease(seg(p, 0.86, 0.96));
  const sobe = ease(seg(p, 0.2, 0.36)) * (1 - fecha);
  const inclina = ease(seg(p, 0.34, 0.45)) * (1 - ease(seg(p, 0.84, 0.9)));

  frasco.position.x = cfg.x;
  frasco.rotation.y = -0.3 + Math.sin(t * 0.45) * 0.2 * (1 - inclina);
  tampa.position.y = 1.62 + sobe * cfg.subida;
  tampa.position.x = inclina * 0.35;
  tampa.rotation.y = -sobe * Math.PI * 4;
  tampa.rotation.z = inclina * cfg.incl;

  const k = seg(p, 0.65, 0.85) * (PALETA.length - 1);
  const i = Math.min(PALETA.length - 2, Math.floor(k));
  corAtual.copy(PALETA[i]).lerp(PALETA[i + 1], ease(k - i));
  esmalteMat.color.copy(corAtual);
  const ativo = Math.round(k);
  sws.forEach((s, n) => s.classList.toggle('ativo', n === ativo && p > 0.6));

  scene.updateMatrixWorld();
  ponta.getWorldPosition(v);
  const cresce = seg(p, 0.4, 0.46);
  const cai = seg(p, 0.46, 0.54);
  if (cresce > 0 && cai < 1) {
    gota.visible = true;
    gota.scale.set(1, 1.3 + cresce * 0.3, 1).multiplyScalar(0.35 + cresce * 0.65);
    gota.position.set(v.x, THREE.MathUtils.lerp(v.y, 0.1, cai * cai), v.z);
  } else gota.visible = false;
  const xChao = v.x, zChao = v.z;
  poca.position.set(xChao, 0.003, zChao);
  const pocaS = seg(p, 0.53, 0.57) * (1 - seg(p, 0.58, 0.62));
  poca.visible = pocaS > 0.001;
  poca.scale.setScalar(Math.max(0.001, pocaS));

  // fundo + mancha que pinta a tela
  const s = ease(seg(p, 0.54, 0.64)) * (1 - ease(seg(p, 0.86, 0.95)));
  v.set(xChao, 0, zChao).project(camera);
  const W = fundoCv.width, H = fundoCv.height;
  fctx.fillStyle = '#fbf5f2';
  fctx.fillRect(0, 0, W, H);
  if (s > 0) {
    fctx.fillStyle = '#' + corAtual.getHexString();
    fctx.beginPath();
    fctx.arc((v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H, s * Math.hypot(W, H) * 1.05, 0, Math.PI * 2);
    fctx.fill();
  }
  fundoTex.needsUpdate = true;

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
