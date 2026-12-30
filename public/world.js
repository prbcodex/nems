import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.querySelector('#world');
const loading = document.querySelector('#loading-screen');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x09102d);
scene.fog = new THREE.FogExp2(0x09102d, 0.009);
const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight(0xb8d4ff, 0x18203a, 1.9));
const moonLight = new THREE.DirectionalLight(0xd8e7ff, 2.2);
moonLight.position.set(-18, 30, 12);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
scene.add(moonLight);
const warmLight = new THREE.PointLight(0xffb8b0, 90, 55, 2);
warmLight.position.set(0, 8, -2);
scene.add(warmLight);
const pinkLight = new THREE.PointLight(0xff6fc3, 65, 35, 2);
pinkLight.position.set(14, 5, -8);
scene.add(pinkLight);
const blueLight = new THREE.PointLight(0x74c8ff, 75, 38, 2);
blueLight.position.set(-16, 5, -8);
scene.add(blueLight);

const mat = (color, roughness = 0.72, metalness = 0.04, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const mats = {
  sand: mat(0x263f55), grass: mat(0x214d4a), grass2: mat(0x356a5c),
  wood: mat(0x8a5d62), woodLight: mat(0xc68b83), roof: mat(0x58416e),
  gold: mat(0xf1cf9b, 0.28, 0.65), dark: mat(0x141a37),
  pink: mat(0xe98fbe, 0.32, 0.22), blue: mat(0x69c7e5, 0.3, 0.25),
  leaf: mat(0x2f786c), leaf2: mat(0x478c78), trunk: mat(0x75536a),
  white: mat(0xffe9df, 0.5), neonPink: new THREE.MeshStandardMaterial({ color: 0xf66dcc, emissive: 0xeb45bd, emissiveIntensity: 2.4, roughness: .3 }),
  neonBlue: new THREE.MeshStandardMaterial({ color: 0x6deaff, emissive: 0x48bff4, emissiveIntensity: 2.2, roughness: .28 }),
  neonGold: new THREE.MeshStandardMaterial({ color: 0xffd98e, emissive: 0xfabf6a, emissiveIntensity: 1.8, roughness: .3 })
};
const animated = [];
const sparkles = [];
const photoMeshes = [];
let ferrisWheel;
let fireworkPoints;
let danceTiles = [];
let photoTexture;
let moving = false;
let started = false;
let soundOn = false;
let audioContext = null;

function box(parent, x, y, z, sx, sy, sz, material, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function sphere(parent, x, y, z, radius, material, sx = 1, sy = 1, sz = 1) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 14), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, x, y, z, rt, rb, h, material, sides = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, sides), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function line(parent, points, material, radius = 0.035) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, points.length * 5), radius, 6, false), material);
  parent.add(mesh);
  return mesh;
}
function labelSprite(text, color = '#fff0df', size = 80) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = `italic 500 ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,190,220,.8)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = color;
  ctx.fillText(text, 512, 128);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(9, 2.25, 1);
  return sprite;
}
function canvasTexture(title, subtitle, background = '#32254d') {
  const c = document.createElement('canvas'); c.width = 900; c.height = 560;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 900, 560);
  g.addColorStop(0, background); g.addColorStop(1, '#0d1f40');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 900, 560);
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 900, y = Math.random() * 560;
    ctx.fillStyle = `rgba(255,225,230,${Math.random() * .8})`;
    ctx.beginPath(); ctx.arc(x, y, Math.random() * 2.2 + .4, 0, Math.PI * 2); ctx.fill();
  }
  const glow = ctx.createRadialGradient(450, 220, 15, 450, 220, 300);
  glow.addColorStop(0, 'rgba(255,196,216,.34)'); glow.addColorStop(1, 'rgba(255,196,216,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 900, 560);
  ctx.textAlign = 'center'; ctx.shadowColor = '#ffb9d9'; ctx.shadowBlur = 24;
  ctx.fillStyle = '#fff1e7'; ctx.font = 'italic 58px Georgia'; ctx.fillText(title, 450, 285);
  ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,240,230,.72)'; ctx.font = '24px Georgia'; ctx.fillText(subtitle, 450, 340);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// The moonlit sea.
const waterGeo = new THREE.PlaneGeometry(220, 220, 90, 90);
waterGeo.rotateX(-Math.PI / 2);
const water = new THREE.Mesh(waterGeo, new THREE.MeshPhongMaterial({ color: 0x102c50, shininess: 95, specular: 0x75b5d5, transparent: true, opacity: .97 }));
water.position.y = -1.05;
water.receiveShadow = true;
scene.add(water);
const waterBase = waterGeo.attributes.position.array.slice();

// Star field and little floating lights.
const starPositions = [];
for (let i = 0; i < 1450; i++) {
  starPositions.push((Math.random() - .5) * 220, 7 + Math.random() * 72, (Math.random() - .5) * 220);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffe9db, size: .28, transparent: true, opacity: .9, sizeAttenuation: true }));
scene.add(stars);
const sparkleGeo = new THREE.BufferGeometry();
const sparkleData = [];
for (let i = 0; i < 260; i++) {
  sparkleData.push({ x: (Math.random() - .5) * 70, y: Math.random() * 8 + .1, z: -45 + Math.random() * 66, speed: .2 + Math.random() * .6, phase: Math.random() * 6.28 });
}
sparkleGeo.setAttribute('position', new THREE.Float32BufferAttribute(sparkleData.flatMap(p => [p.x, p.y, p.z]), 3));
const sparkleCloud = new THREE.Points(sparkleGeo, new THREE.PointsMaterial({ color: 0xffd9c9, size: .18, transparent: true, opacity: .8 }));
scene.add(sparkleCloud);

// Floating islands.
function island(x, z, radius, topMaterial = mats.grass) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * .92, radius * 1.08, 1.25, 64), mats.sand);
  base.position.set(x, -.52, z); base.receiveShadow = true; base.castShadow = true; scene.add(base);
  const top = new THREE.Mesh(new THREE.CircleGeometry(radius * .97, 64), topMaterial);
  top.rotation.x = -Math.PI / 2; top.position.set(x, .12, z); top.receiveShadow = true; scene.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * .98, .09, 8, 80), mats.neonBlue);
  rim.rotation.x = Math.PI / 2; rim.position.set(x, -.32, z); scene.add(rim);
  return { x, z, radius };
}
const islandHome = island(0, 0, 9.2, mats.grass);
const islandGallery = island(-17, -10, 7.2, mats.grass2);
const islandDance = island(16, -10, 7.7, mats.grass);
const islandFerris = island(0, -24, 8.4, mats.grass2);
const islandFinale = island(0, -43, 8.2, mats.grass);

function bridge(x1, z1, x2, z2, width = 2.4) {
  const group = new THREE.Group(); scene.add(group);
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), angle = Math.atan2(dx, dz);
  group.position.set((x1 + x2) / 2, .08, (z1 + z2) / 2);
  group.rotation.y = angle;
  const count = Math.ceil(len / .9);
  for (let i = 0; i < count; i++) {
    const z = -len / 2 + (i + .5) * (len / count);
    const plank = box(group, 0, 0, z, width, .22, len / count - .08, i % 2 ? mats.wood : mats.woodLight);
    plank.position.y = .04;
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i <= count; i += 3) {
      const z = -len / 2 + i * (len / count);
      cylinder(group, side * (width / 2 + .06), .55, z, .07, .09, 1.05, mats.gold, 8);
    }
    line(group, [[side * (width / 2 + .06), .8, -len / 2], [side * (width / 2 + .06), .8, len / 2]], mats.gold, .045);
  }
  for (let i = 0; i <= count; i += 3) {
    const z = -len / 2 + i * (len / count);
    const orb = sphere(group, 0, .68, z, .09, mats.neonGold);
    animated.push({ mesh: orb, kind: 'glow', phase: i * .6 });
  }
  return group;
}
bridge(1, 1, -17, -10, 2.5);
bridge(1, 1, 16, -10, 2.5);
bridge(0, -2, 0, -24, 2.4);
bridge(0, -27, 0, -43, 2.4);

// Nature, lanterns, and the small home.
function tree(x, z, scale = 1, variant = 0) {
  const group = new THREE.Group(); group.position.set(x, .12, z); group.scale.setScalar(scale); scene.add(group);
  cylinder(group, 0, 1.1, 0, .22, .32, 2.2, mats.trunk, 9);
  const colors = variant ? [mats.leaf2, mats.leaf] : [mats.leaf, mats.leaf2];
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05 - i * .12, 1.7, 9), colors[i % 2]);
    cone.position.y = 2.2 + i * .68; cone.castShadow = true; group.add(cone);
  }
  return group;
}
function lantern(x, z, color = 0xffcfa0) {
  const group = new THREE.Group(); group.position.set(x, .12, z); scene.add(group);
  cylinder(group, 0, .95, 0, .045, .065, 1.9, mats.wood, 8);
  sphere(group, 0, 1.95, 0, .22, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.1, roughness: .25 }));
  const light = new THREE.PointLight(color, 3.2, 5, 2); light.position.y = 1.95; group.add(light);
  animated.push({ mesh: group.children[1], kind: 'lantern', phase: Math.random() * 4 });
}
for (const p of [[-6,-4,1.1],[6,-5,.9],[-5,5,.8],[5,5,1.05],[-18,-12,.8],[-13,-7,.65],[12,-12,.8],[20,-8,.9],[-4,-25,.8],[5,-25,.9],[-4,-44,.9],[4,-44,.85]]) tree(...p);
for (const p of [[-3,-2],[3,-3],[-4,3],[4,3],[-18,-8],[-16,-14],[-12,-10],[12,-8],[18,-14],[20,-7],[-4,-23],[4,-22],[0,-38],[-5,-44],[5,-44]]) lantern(...p);

const house = new THREE.Group(); house.position.set(0, .12, -2.5); scene.add(house);
box(house, 0, 1.25, 0, 4.1, 2.5, 3.5, mats.wood);
const roof = new THREE.Mesh(new THREE.ConeGeometry(3.25, 2.3, 4), mats.roof);
roof.rotation.y = Math.PI / 4; roof.position.y = 3.55; roof.castShadow = true; house.add(roof);
box(house, 0, .8, -1.79, 1, 1.6, .12, mats.dark);
box(house, -1.35, 1.65, -1.81, .72, .8, .1, mats.neonGold);
box(house, 1.35, 1.65, -1.81, .72, .8, .1, mats.neonGold);
const houseGlow = new THREE.PointLight(0xffb76d, 12, 12, 2); houseGlow.position.set(0, 2, -4); scene.add(houseGlow);
const homeSign = labelSprite('Moonlit Island', '#fff1e4', 76); homeSign.position.set(0, 5.8, -5); scene.add(homeSign);

// Memories gallery, with picture frames and a real uploaded-photo surface.
const gallery = new THREE.Group(); gallery.position.set(-17, .15, -10); scene.add(gallery);
box(gallery, 0, .12, 0, 8.5, .24, 5.7, mats.wood);
const galleryRoof = new THREE.Mesh(new THREE.BoxGeometry(9, .18, 6.1), mats.roof); galleryRoof.position.y = 3.6; gallery.add(galleryRoof);
for (const x of [-4.1, 4.1]) {
  for (const z of [-2.55, 2.55]) cylinder(gallery, x, 1.8, z, .13, .16, 3.5, mats.gold, 10);
}
const galleryLabel = labelSprite('Our Memories', '#ffe3ee', 78); galleryLabel.position.set(-17, 5.8, -10); scene.add(galleryLabel);
function createFrame(parent, x, y, z, texture, scale = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale); parent.add(g);
  box(g, 0, 0, -.1, 2.35, 1.68, .2, mats.gold);
  box(g, 0, 0, .015, 2.12, 1.46, .04, mats.dark, false);
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.34), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  photo.position.z = .05; g.add(photo); photoMeshes.push(photo);
  return photo;
}
const customTexture = canvasTexture('Your photo', 'upload a favourite memory', '#4a315d');
photoTexture = customTexture;
const mainPhoto = createFrame(gallery, 0, 2.25, -2.85, customTexture, 1.12);
createFrame(gallery, -2.55, 2.05, -2.82, canvasTexture('A beautiful day', 'little moments, forever', '#2e5366'), .72);
createFrame(gallery, 2.55, 2.05, -2.82, canvasTexture('Just us', 'the best kind of magic', '#65415c'), .72);
const bouquet = new THREE.Group(); bouquet.position.set(-3.4, .25, -.8); gallery.add(bouquet);
for (let i = 0; i < 7; i++) {
  const a = i * Math.PI * 2 / 7;
  const flower = sphere(bouquet, Math.cos(a) * .3, 1.1 + Math.sin(a) * .25, Math.sin(a) * .3, .17, mats.pink);
  flower.scale.set(1, .75, 1);
}
cylinder(bouquet, 0, .65, 0, .22, .3, 1.25, mats.grass2);

// Neon dance island.
const dance = new THREE.Group(); dance.position.set(16, .15, -10); scene.add(dance);
box(dance, 0, .25, 0, 6.5, .42, 5.3, mats.dark);
const tileColors = [mats.neonPink, mats.neonBlue, mats.neonGold];
for (let x = -2; x <= 2; x++) for (let z = -1; z <= 1; z++) {
  const tile = box(dance, x * 1.22, .51, z * 1.22, 1.06, .08, 1.06, tileColors[(x + z + 9) % 3], false);
  danceTiles.push(tile);
}
for (const z of [-2.35, 2.35]) {
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.05, .09, 10, 72, Math.PI), mats.neonPink);
  arch.position.set(0, 2.6, z); arch.rotation.z = Math.PI; dance.add(arch);
}
for (const x of [-2.5, 2.5]) {
  cylinder(dance, x, 2.2, -2.2, .09, .12, 4.2, mats.neonBlue, 10);
  const orb = sphere(dance, x, 4.35, -2.2, .18, mats.neonGold);
  animated.push({ mesh: orb, kind: 'glow', phase: x });
}
const danceSign = labelSprite('Dance under the stars', '#ffe2f4', 66); danceSign.position.set(16, 6.1, -13.2); scene.add(danceSign);

// Ferris wheel on the sea.
const ferris = new THREE.Group(); ferris.position.set(0, .18, -24); scene.add(ferris);
box(ferris, 0, .18, 1, 5.5, .36, 2.8, mats.wood);
const wheelBaseY = 5.2;
cylinder(ferris, -2.25, 2.35, .9, .16, .2, 4.7, mats.woodLight, 10);
cylinder(ferris, 2.25, 2.35, .9, .16, .2, 4.7, mats.woodLight, 10);
const wheel = new THREE.Group(); wheel.position.set(0, wheelBaseY, .85); ferris.add(wheel); ferrisWheel = wheel;
const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(4.0, .085, 10, 80), mats.neonPink); wheel.add(wheelRing);
const innerRing = new THREE.Mesh(new THREE.TorusGeometry(3.65, .035, 8, 80), mats.neonBlue); wheel.add(innerRing);
cylinder(wheel, 0, 0, 0, .24, .24, .65, mats.gold, 14).rotation.x = Math.PI / 2;
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI * 2 / 12;
  line(wheel, [[0, 0, 0], [Math.cos(a) * 3.95, Math.sin(a) * 3.95, 0]], mats.gold, .028);
  const pod = new THREE.Group(); pod.position.set(Math.cos(a) * 3.95, Math.sin(a) * 3.95, 0); wheel.add(pod);
  const podBox = box(pod, 0, -.38, 0, .68, .6, .55, i % 3 === 0 ? mats.neonBlue : i % 3 === 1 ? mats.neonPink : mats.neonGold);
  line(pod, [[-.36,-.07,0],[.36,-.07,0]], mats.gold, .025);
}
const ferrisLabel = labelSprite('A wish for every turn', '#e9f7ff', 72); ferrisLabel.position.set(0, 11.2, -24); scene.add(ferrisLabel);

// The final island and its New Year reveal.
const finale = new THREE.Group(); finale.position.set(0, .2, -43); scene.add(finale);
const finalTree = tree(0, -43, 1.55, 1);
const finalHalo = new THREE.Mesh(new THREE.TorusGeometry(3.6, .055, 8, 80), mats.neonGold);
finalHalo.rotation.x = Math.PI / 2; finalHalo.position.set(0, .55, -43); scene.add(finalHalo);
for (let i = 0; i < 26; i++) {
  const a = i * Math.PI * 2 / 26;
  const light = sphere(scene, Math.cos(a) * 5, .25, -43 + Math.sin(a) * 5, .09, i % 2 ? mats.neonPink : mats.neonGold);
  animated.push({ mesh: light, kind: 'orbit', phase: a, center: [0, .25, -43], radius: 5 });
}
const happy = labelSprite('HAPPY NEW YEAR', '#fff0d6', 94); happy.position.set(0, 8.2, -43); happy.scale.set(12, 3, 1); scene.add(happy);
const finalSub = labelSprite('Make a wish. Keep the magic.', '#f3c6df', 60); finalSub.position.set(0, 6.45, -43); finalSub.scale.set(9, 1.7, 1); scene.add(finalSub);

// Rings mark places that can be selected directly in the 3D world.
const destinationPoints = {
  island: { x: 0, z: 3, title: 'Moonlit Island', subtitle: 'Follow the lights across the water' },
  gallery: { x: -17, z: -7, title: 'Our Memories', subtitle: 'A little gallery for the moments that matter' },
  dance: { x: 16, z: -7, title: 'Dance under the stars', subtitle: 'Find your rhythm in the neon glow' },
  ferris: { x: 0, z: -20, title: 'Ferris Wheel Pier', subtitle: 'A wish for every turn' },
  finale: { x: 0, z: -39, title: 'A New Beginning', subtitle: 'Make a wish. Keep the magic.' }
};
const hotspotMeshes = [];
for (const [key, p] of Object.entries(destinationPoints)) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, .07, 8, 48), key === 'finale' ? mats.neonGold : mats.neonBlue);
  ring.rotation.x = Math.PI / 2; ring.position.set(p.x, .22, p.z); ring.userData.destination = key; scene.add(ring);
  const core = sphere(scene, p.x, .22, p.z, .22, mats.neonPink);
  core.userData.destination = key; hotspotMeshes.push(ring, core);
  animated.push({ mesh: ring, kind: 'pulse', phase: Math.random() * 6 });
}

// A little explorer in a soft pink jacket.
const player = new THREE.Group(); player.position.set(0, .16, 4.8); scene.add(player);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(.72, 24), new THREE.MeshBasicMaterial({ color: 0x07101e, transparent: true, opacity: .44 }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = .015; player.add(shadow);
const body = new THREE.Group(); player.add(body);
const torso = sphere(body, 0, 1.15, 0, .55, mats.pink, .72, 1.05, .64);
const head = sphere(body, 0, 2.12, -.02, .48, mat(0xf1c5a9, .8), 1, 1.02, .94);
const hair = sphere(body, 0, 2.38, .02, .5, mat(0x3d2b43), 1.08, .55, 1.02);
hair.position.z = .08;
sphere(body, -.16, 2.12, -.455, .045, mat(0x241e35));
sphere(body, .16, 2.12, -.455, .045, mat(0x241e35));
cylinder(body, -.47, 1.22, 0, .16, .2, .78, mats.pink, 9).rotation.z = -.28;
cylinder(body, .47, 1.22, 0, .16, .2, .78, mats.pink, 9).rotation.z = .28;
const legL = cylinder(body, -.2, .42, 0, .15, .17, .64, mat(0x333855), 9);
const legR = cylinder(body, .2, .42, 0, .15, .17, .64, mat(0x333855), 9);
sphere(body, -.2, .13, -.07, .22, mat(0xe8d2da), 1.25, .55, 1.5);
sphere(body, .2, .13, -.07, .22, mat(0xe8d2da), 1.25, .55, 1.5);

// Tiny distant lights on the island paths.
for (let i = 0; i < 70; i++) {
  const x = (Math.random() - .5) * 46;
  const z = -47 + Math.random() * 57;
  const dot = sphere(scene, x, .2 + Math.random() * .4, z, .035 + Math.random() * .04, i % 3 ? mats.neonGold : mats.neonPink);
  animated.push({ mesh: dot, kind: 'glow', phase: Math.random() * 6 });
}

// Camera and movement state.
let yaw = 0;
let pitch = .42;
let distance = 12.5;
const keys = new Set();
const moveButtons = new Set();
const target = new THREE.Vector3(player.position.x, 1.5, player.position.z);
const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const pointerMap = new Map();
let downPoint = null;
let travelTarget = null;
let lastMoveTime = 0;

function updateCamera(dt) {
  if (travelTarget) {
    const t = travelTarget;
    player.position.x = THREE.MathUtils.damp(player.position.x, t.x, 2.5, dt);
    player.position.z = THREE.MathUtils.damp(player.position.z, t.z, 2.5, dt);
    if (Math.hypot(player.position.x - t.x, player.position.z - t.z) < .16) travelTarget = null;
  } else {
    let f = 0, s = 0;
    if (keys.has('w') || keys.has('arrowup') || moveButtons.has('forward')) f += 1;
    if (keys.has('s') || keys.has('arrowdown') || moveButtons.has('back')) f -= 1;
    if (keys.has('a') || keys.has('arrowleft') || moveButtons.has('left')) s -= 1;
    if (keys.has('d') || keys.has('arrowright') || moveButtons.has('right')) s += 1;
    const length = Math.hypot(f, s) || 1;
    f /= length; s /= length;
    if (f || s) {
      const speed = 5.5 * dt;
      const forwardX = -Math.sin(yaw), forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
      player.position.x += (forwardX * f + rightX * s) * speed;
      player.position.z += (forwardZ * f + rightZ * s) * speed;
      player.rotation.y = Math.atan2(forwardX * f + rightX * s, -(forwardZ * f + rightZ * s));
      moving = true; lastMoveTime = clock.elapsedTime;
    } else moving = false;
  }
  const focus = new THREE.Vector3(player.position.x, 1.45, player.position.z);
  const horizontal = Math.cos(pitch) * distance;
  camera.position.set(
    player.position.x + Math.sin(yaw) * horizontal,
    player.position.y + 1.45 + Math.sin(pitch) * distance,
    player.position.z + Math.cos(yaw) * horizontal
  );
  camera.lookAt(focus);
  if (moving) {
    const swing = Math.sin(clock.elapsedTime * 11) * .22;
    legL.rotation.x = swing; legR.rotation.x = -swing;
    body.position.y = Math.abs(Math.sin(clock.elapsedTime * 11)) * .045;
  } else {
    legL.rotation.x *= .8; legR.rotation.x *= .8;
    body.position.y = Math.sin(clock.elapsedTime * 1.7) * .025;
  }
}
function setCaption(key) {
  const p = destinationPoints[key];
  if (!p) return;
  document.querySelector('#caption-title').textContent = p.title;
  document.querySelector('#caption-subtitle').textContent = p.subtitle;
  document.querySelectorAll('.destination').forEach(b => b.classList.toggle('active', b.dataset.destination === key));
}
function travelTo(key) {
  const p = destinationPoints[key]; if (!p) return;
  travelTarget = { x: p.x, z: p.z };
  setCaption(key);
  if (key === 'finale') triggerFireworks();
  if (!started) startExperience();
}
function startExperience() {
  started = true;
  document.querySelector('#hero-copy').classList.add('hidden');
  document.querySelector('#movement-hint').textContent = 'Drag to look · WASD / arrows to move · Tap a glowing ring to travel';
}
document.querySelector('#explore-btn').addEventListener('click', () => { startExperience(); travelTo('island'); });
document.querySelectorAll('.destination').forEach(b => b.addEventListener('click', () => travelTo(b.dataset.destination)));
document.querySelector('#reset-btn').addEventListener('click', () => {
  yaw = 0; pitch = .42; distance = 12.5; travelTo('island');
});
document.querySelector('#help-btn').addEventListener('click', () => { document.querySelector('#help-panel').hidden = false; });
document.querySelector('#close-help').addEventListener('click', () => { document.querySelector('#help-panel').hidden = true; });
document.querySelector('#fullscreen-btn').addEventListener('click', async () => {
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); else await document.exitFullscreen(); } catch {}
});
document.querySelector('#photo-btn').addEventListener('click', () => document.querySelector('#photo-input').click());
document.querySelector('#photo-input').addEventListener('change', e => {
  const file = e.target.files?.[0]; if (!file) return;
  if (!file.type.startsWith('image/')) return;
  const url = URL.createObjectURL(file);
  new THREE.TextureLoader().load(url, texture => {
    texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (photoTexture && photoTexture !== customTexture) photoTexture.dispose();
    photoTexture = texture;
    mainPhoto.material.map = texture; mainPhoto.material.needsUpdate = true;
    mainPhoto.material.color.set(0xffffff);
    document.querySelector('#photo-toast').classList.add('show');
    setTimeout(() => document.querySelector('#photo-toast').classList.remove('show'), 2800);
    URL.revokeObjectURL(url);
    travelTo('gallery');
  });
  e.target.value = '';
});
document.querySelector('#sound-btn').addEventListener('click', () => {
  soundOn = !soundOn;
  document.querySelector('#sound-btn').style.color = soundOn ? '#f6d49a' : '';
  if (soundOn) {
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = 'sine'; osc.frequency.value = 174.61; gain.gain.value = .012;
      osc.connect(gain); gain.connect(audioContext.destination); osc.start();
      const osc2 = audioContext.createOscillator(), gain2 = audioContext.createGain();
      osc2.type = 'sine'; osc2.frequency.value = 261.63; gain2.gain.value = .006;
      osc2.connect(gain2); gain2.connect(audioContext.destination); osc2.start();
      window.__ambientNodes = [osc, gain, osc2, gain2];
    } catch {}
  } else if (window.__ambientNodes) {
    window.__ambientNodes.forEach(n => { try { n.stop?.(); n.disconnect?.(); } catch {} });
    window.__ambientNodes = null;
  }
});

// Touch movement pad.
document.querySelectorAll('[data-move]').forEach(button => {
  const start = e => { e.preventDefault(); moveButtons.add(button.dataset.move); button.setPointerCapture?.(e.pointerId); };
  const stop = e => { e.preventDefault(); moveButtons.delete(button.dataset.move); };
  button.addEventListener('pointerdown', start);
  ['pointerup','pointercancel','lostpointercapture'].forEach(name => button.addEventListener(name, stop));
});

// Pointer drag: one finger / mouse rotates; two fingers zoom.
canvas.addEventListener('pointerdown', e => {
  pointerMap.set(e.pointerId, { x: e.clientX, y: e.clientY });
  downPoint = { x: e.clientX, y: e.clientY, moved: false };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  const prev = pointerMap.get(e.pointerId);
  if (!prev) return;
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
  pointerMap.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (downPoint && (Math.abs(e.clientX - downPoint.x) + Math.abs(e.clientY - downPoint.y) > 6)) downPoint.moved = true;
  if (pointerMap.size >= 2) {
    const pts = [...pointerMap.values()];
    const current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (canvas.__pinchDistance) distance = THREE.MathUtils.clamp(distance + (canvas.__pinchDistance - current) * .025, 7, 24);
    canvas.__pinchDistance = current;
  } else {
    yaw -= dx * .006;
    pitch = THREE.MathUtils.clamp(pitch + dy * .004, .12, 1.12);
  }
});
function pickDestination(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  pointer.x = ((clientX - r.left) / r.width) * 2 - 1;
  pointer.y = -((clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(hotspotMeshes, false);
  if (hits.length) travelTo(hits[0].object.userData.destination);
}
canvas.addEventListener('pointerup', e => {
  if (downPoint && !downPoint.moved && pointerMap.size === 1) pickDestination(e.clientX, e.clientY);
  pointerMap.delete(e.pointerId); canvas.__pinchDistance = null;
  downPoint = null;
});
canvas.addEventListener('pointercancel', e => { pointerMap.delete(e.pointerId); downPoint = null; canvas.__pinchDistance = null; });
canvas.addEventListener('wheel', e => { distance = THREE.MathUtils.clamp(distance + e.deltaY * .008, 7, 24); }, { passive: true });
window.addEventListener('keydown', e => {
  if (['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) return;
  const key = e.key.toLowerCase();
  if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)) { keys.add(key); startExperience(); e.preventDefault(); }
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => { keys.clear(); moveButtons.clear(); });

// Fireworks over the finale island.
const fireworkPositions = new Float32Array(180 * 3);
const fireworkColors = new Float32Array(180 * 3);
const fireworkVelocity = [];
for (let i = 0; i < 180; i++) {
  fireworkPositions[i * 3 + 1] = -100;
  const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI;
  const speed = 2 + Math.random() * 5;
  fireworkVelocity.push(new THREE.Vector3(Math.sin(b) * Math.cos(a) * speed, Math.cos(b) * speed, Math.sin(b) * Math.sin(a) * speed));
  const color = new THREE.Color().setHSL(.78 + Math.random() * .18, .78, .68);
  fireworkColors.set([color.r, color.g, color.b], i * 3);
}
const fireGeo = new THREE.BufferGeometry();
fireGeo.setAttribute('position', new THREE.BufferAttribute(fireworkPositions, 3));
fireGeo.setAttribute('color', new THREE.BufferAttribute(fireworkColors, 3));
fireworkPoints = new THREE.Points(fireGeo, new THREE.PointsMaterial({ size: .19, vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
scene.add(fireworkPoints);
let fireworksUntil = 0;
function triggerFireworks() {
  fireworksUntil = clock.elapsedTime + 5.5;
  for (let i = 0; i < 180; i++) {
    fireworkPositions[i * 3] = (Math.random() - .5) * 3;
    fireworkPositions[i * 3 + 1] = 8 + Math.random() * 4;
    fireworkPositions[i * 3 + 2] = -43 + (Math.random() - .5) * 2;
    const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI, speed = 2 + Math.random() * 5;
    fireworkVelocity[i].set(Math.sin(b) * Math.cos(a) * speed, Math.cos(b) * speed, Math.sin(b) * Math.sin(a) * speed);
  }
  fireGeo.attributes.position.needsUpdate = true;
}

// Animation loop.
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04);
  const t = clock.elapsedTime;
  const pos = waterGeo.attributes.position.array;
  for (let i = 0; i < pos.length; i += 3) {
    const x = waterBase[i], y = waterBase[i + 1];
    pos[i + 2] = Math.sin(x * .09 + t * .8) * .085 + Math.cos(y * .11 - t * .7) * .065;
  }
  waterGeo.attributes.position.needsUpdate = true;
  waterGeo.computeVertexNormals();
  stars.material.opacity = .7 + Math.sin(t * .7) * .15;
  sparkleData.forEach((p, i) => {
    sparkleGeo.attributes.position.array[i * 3 + 1] = p.y + Math.sin(t * p.speed + p.phase) * .28;
  });
  sparkleGeo.attributes.position.needsUpdate = true;
  if (ferrisWheel) ferrisWheel.rotation.z = Math.sin(t * .35) * .08 + t * .14;
  danceTiles.forEach((tile, i) => { tile.material.emissiveIntensity = 1.1 + Math.sin(t * 3.2 + i) * .8; });
  animated.forEach(a => {
    if (a.kind === 'glow' || a.kind === 'lantern') a.mesh.scale.setScalar(.9 + (Math.sin(t * 2 + a.phase) + 1) * .12);
    if (a.kind === 'pulse') { const s = 1 + (Math.sin(t * 2 + a.phase) + 1) * .12; a.mesh.scale.set(s, s, s); }
    if (a.kind === 'orbit') {
      a.mesh.position.x = a.center[0] + Math.cos(t * .35 + a.phase) * a.radius;
      a.mesh.position.z = a.center[2] + Math.sin(t * .35 + a.phase) * a.radius;
    }
  });
  if (t < fireworksUntil) {
    fireworkPoints.material.opacity = Math.min(1, (fireworksUntil - t) / .8);
    for (let i = 0; i < 180; i++) {
      fireworkPositions[i * 3] += fireworkVelocity[i].x * dt;
      fireworkPositions[i * 3 + 1] += fireworkVelocity[i].y * dt;
      fireworkPositions[i * 3 + 2] += fireworkVelocity[i].z * dt;
      fireworkVelocity[i].y -= 2.3 * dt;
    }
    fireGeo.attributes.position.needsUpdate = true;
  } else fireworkPoints.material.opacity = 0;
  updateCamera(dt);
  renderer.render(scene, camera);
}
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
});
setCaption('island');
updateCamera(0);
animate();
setTimeout(() => loading.classList.add('done'), 900);
