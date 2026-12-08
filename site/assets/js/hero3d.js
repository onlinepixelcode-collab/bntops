/* B&T OPS — home hero: a real-time 3D paintball marker. Procedural model, no downloads. Pixel Code.
   Turns with the pointer, drifts with scroll, fires paintballs that splat on the screen. Takes the site accent colour. */
import * as THREE from '../vendor/three.module.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const hero = document.querySelector('[data-hero]');
const html = document.documentElement;
const reduced = html.classList.contains('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches;

function webgl() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }

if (hero && webgl()) { try { init(); } catch (e) { hero.classList.add('no-3d'); } } else if (hero) hero.classList.add('no-3d');

function init() {
  /* ---------- DOM ---------- */
  const stage = document.createElement('div'); stage.className = 'hero__3d'; stage.setAttribute('aria-hidden', 'true');
  const splatCv = document.createElement('canvas'); splatCv.className = 'hero__splats'; splatCv.setAttribute('aria-hidden', 'true');
  hero.insertBefore(stage, hero.querySelector('.hero__shade'));
  hero.appendChild(splatCv);
  const sx = splatCv.getContext('2d');

  /* ---------- renderer / scene ---------- */
  const mobile = () => innerWidth < 861;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile() ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.22;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.4, 16);

  /* ---------- theme ---------- */
  function applyTheme() {
    const light = html.dataset.theme === 'light';
    floor.material.opacity = light ? .22 : .5;
    dust.material.color.set(light ? 0x222222 : 0xffffff); dust.material.opacity = light ? .25 : .35;
    renderer.toneMappingExposure = light ? 1.05 : 1.15; scene.environmentIntensity = light ? .45 : .22;
    // the accent is a stronger orange in light mode: repaint the anodised parts, rim lights and paint
    readAccent(); M.accent.color.copy(accentCol); M.accent.emissive.copy(accentCol); rimA.color.copy(accentCol); under.color.copy(accentCol);
    if (light) M.accent.color.offsetHSL(0, .08, -.04);
  }
  /* ---------- colour ---------- */
  const accentCol = new THREE.Color();
  const paintCol = new THREE.Color();
  const readAccent = () => { accentCol.set(getComputedStyle(html).getPropertyValue('--accent').trim() || '#F28C28'); const hsl = {}; accentCol.getHSL(hsl); paintCol.setHSL(hsl.h, 1, Math.min(.55, hsl.l)); };
  readAccent();

  /* ---------- materials ---------- */
  const M = {
    poly: new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: .55, metalness: .08, clearcoat: .25, clearcoatRoughness: .5 }),
    polyDark: new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: .7, metalness: .05 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x2b2c30, roughness: .3, metalness: .9 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9a9ea6, roughness: .26, metalness: 1 }),
    accent: new THREE.MeshPhysicalMaterial({ color: accentCol, emissive: accentCol, emissiveIntensity: .14, roughness: .3, metalness: .45, clearcoat: .7, clearcoatRoughness: .18 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0e0e0e, roughness: .95, metalness: 0 }),
    shell: new THREE.MeshPhysicalMaterial({ color: 0x2a2a2e, roughness: .12, metalness: 0, transparent: true, opacity: .62, clearcoat: 1, clearcoatRoughness: .05, side: THREE.DoubleSide, depthWrite: false }),
    ball: new THREE.MeshPhysicalMaterial({ color: paintCol, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .05 }),
  };
  // grip stipple: noise bump map
  M.rubber.bumpMap = noiseTex(256, 1); M.rubber.bumpScale = 2.2;
  M.poly.roughnessMap = noiseTex(256, .35);

  /* ---------- geometry helpers ---------- */
  function roundPoly(pts, r) {
    const s = new THREE.Shape(), n = pts.length;
    const P = i => new THREE.Vector2(...pts[(i + n) % n]);
    const corner = i => {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1);
      const rr = Math.min(r, p0.distanceTo(p1) / 2, p2.distanceTo(p1) / 2);
      const a = p1.clone().add(p0.clone().sub(p1).normalize().multiplyScalar(rr));
      const b = p1.clone().add(p2.clone().sub(p1).normalize().multiplyScalar(rr));
      return { a, b, p1 };
    };
    const c0 = corner(0); s.moveTo(c0.b.x, c0.b.y);
    for (let i = 1; i <= n; i++) { const c = corner(i); s.lineTo(c.a.x, c.a.y); s.quadraticCurveTo(c.p1.x, c.p1.y, c.b.x, c.b.y); }
    return s;
  }
  const rrect = (x, y, w, h, r) => roundPoly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r);
  function ext(shape, depth, mat, bevel = .05) {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 14 });
    g.translate(0, 0, -depth / 2);
    const m = new THREE.Mesh(g, mat); return m;
  }
  function cyl(r, len, mat, seg = 40, r2 = r) { const g = new THREE.CylinderGeometry(r2, r, len, seg); g.rotateZ(-Math.PI / 2); return new THREE.Mesh(g, mat); } // along +x
  function ring(r, tube, mat) { const g = new THREE.TorusGeometry(r, tube, 10, 48); g.rotateY(Math.PI / 2); return new THREE.Mesh(g, mat); }
  const at = (m, x, y, z = 0) => { m.position.set(x, y, z); return m; };

  /* ---------- the marker ---------- */
  const gun = new THREE.Group();          // animated
  const model = new THREE.Group();        // the parts, centred
  gun.add(model);

  // receiver
  const body = ext(roundPoly([[-1.6, -.45], [1.45, -.45], [1.8, -.18], [1.8, .32], [1.58, .5], [-1.6, .5]], .1), .56, M.poly, .07);
  model.add(body);
  // milled side panels + vents
  [-1, 1].forEach(sd => {
    const panel = ext(rrect(-1.25, -.22, 1.9, .46, .12), .02, M.polyDark, .015); panel.position.z = sd * .34; model.add(panel);
    for (let i = 0; i < 5; i++) { const v = ext(rrect(.85 + i * .16, -.2, .07, .42, .035), .02, M.metal, .01); v.position.z = sd * .34; model.add(v); }
    const pin = at(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .7, 20).rotateX(Math.PI / 2), M.steel), -1.35, .3); model.add(pin);
    const pin2 = at(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .7, 20).rotateX(Math.PI / 2), M.steel), .62, -.32); model.add(pin2);
  });
  // logo decal both sides
  const decal = textTex('B&T OPS', 'PAINTBALL · BOKSBURG');
  [-1, 1].forEach(sd => { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .375), new THREE.MeshBasicMaterial({ map: decal, transparent: true, opacity: .75, depthWrite: false })); d.position.set(-.3, .02, sd * .368); if (sd < 0) d.rotation.y = Math.PI; model.add(d); });

  // top rail
  model.add(at(new THREE.Mesh(new RoundedBoxGeometry(3.1, .12, .36, 2, .03), M.metal), .05, .58));
  for (let i = 0; i < 15; i++) model.add(at(new THREE.Mesh(new RoundedBoxGeometry(.11, .08, .38, 2, .02), M.metal), -1.35 + i * .2, .67));

  // handguard with slots + barrel
  const hg = roundPoly([[1.7, -.26], [3.9, -.26], [4.05, -.1], [4.05, .32], [3.9, .44], [1.7, .44]], .08);
  [0, 1, 2].forEach(i => hg.holes.push(rrect(2.05 + i * .6, .02, .42, .16, .07)));
  model.add(ext(hg, .5, M.poly, .05));
  // barrel back (thick, grooved), barrel, tip
  model.add(at(cyl(.2, .9, M.metal), 4.45, .1));
  for (let i = 0; i < 6; i++) model.add(at(ring(.205, .018, M.polyDark), 4.08 + i * .12, .1));
  model.add(at(cyl(.15, 3.3, M.metal, 40, .15), 6.5, .1));
  model.add(at(cyl(.17, .5, M.accent), 7.9, .1));
  for (let i = 0; i < 7; i++) model.add(at(ring(.152, .014, M.polyDark), 6.9 + i * .12, .1));
  model.add(at(ring(.17, .025, M.steel), 4.9, .1));
  const muzzle = at(new THREE.Object3D(), 8.2, .1); model.add(muzzle);

  // foregrip
  model.add(ext(roundPoly([[2.85, -.26], [3.45, -.26], [3.4, -1.25], [3.32, -1.35], [2.95, -1.35], [2.9, -1.25]], .06), .36, M.rubber, .05));
  for (let i = 0; i < 4; i++) model.add(at(new THREE.Mesh(new RoundedBoxGeometry(.6, .035, .44, 2, .015), M.polyDark), 3.15, -.5 - i * .2));

  // trigger frame (guard with hole) + trigger blade
  const guard = rrect(-.45, -1.08, 1.2, .7, .18); guard.holes.push(rrect(-.28, -.92, .86, .44, .14));
  model.add(ext(guard, .24, M.poly, .04));
  const blade = new THREE.Shape(); blade.moveTo(.22, -.48); blade.quadraticCurveTo(.38, -.7, .26, -.86); blade.lineTo(.18, -.84); blade.quadraticCurveTo(.27, -.68, .12, -.5); blade.closePath();
  model.add(ext(blade, .1, M.accent, .02));
  // grip
  const grip = ext(roundPoly([[-1.15, -.45], [-.42, -.45], [-.48, -1.0], [-.78, -2.05], [-1.38, -2.05], [-1.42, -1.9]], .14), .5, M.rubber, .08);
  model.add(grip);
  [-1, 1].forEach(sd => { model.add(at(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .02, 16).rotateX(Math.PI / 2), M.accent), -.98, -.85, sd * .34)); model.add(at(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .02, 16).rotateX(Math.PI / 2), M.accent), -1.12, -1.6, sd * .34)); });

  // skeleton stock + butt pad
  const stock = roundPoly([[-1.6, .45], [-1.6, -.45], [-2.2, -.55], [-4.6, -.62], [-4.7, .38], [-3.0, .45]], .12);
  stock.holes.push(roundPoly([[-2.25, .22], [-2.25, -.3], [-2.95, -.34], [-2.95, .24]], .1));
  stock.holes.push(roundPoly([[-3.15, .25], [-3.15, -.36], [-4.25, -.42], [-4.3, .27]], .12));
  model.add(ext(stock, .42, M.poly, .05));
  model.add(ext(roundPoly([[-4.62, .62], [-4.62, -.95], [-4.98, -1.0], [-4.98, .66]], .14), .62, M.rubber, .06));
  for (let i = 0; i < 6; i++) model.add(at(new THREE.Mesh(new RoundedBoxGeometry(.05, .12, .72, 2, .02), M.polyDark), -5.04, .45 - i * .26));

  // air tank (accent anodised) + regulator + gauge
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(.36, 2.0, 10, 40).rotateZ(Math.PI / 2), M.accent);
  model.add(at(tank, -3.2, -1.12));
  model.add(at(cyl(.3, .5, M.steel), -1.85, -1.12));
  for (let i = 0; i < 5; i++) model.add(at(ring(.305, .02, M.metal), -2.03 + i * .09, -1.12));
  model.add(at(cyl(.18, .35, M.metal), -1.47, -1.12));
  const gauge = new THREE.Group();
  gauge.add(new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .1, 32).rotateX(Math.PI / 2), M.steel));
  const face = new THREE.Mesh(new THREE.CircleGeometry(.16, 32), new THREE.MeshBasicMaterial({ map: gaugeTex() })); face.position.z = .052; gauge.add(face);
  model.add(at(gauge, -1.85, -1.12, .33));
  // braided air line, regulator to grip
  const line = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.3, -1.12, 0), new THREE.Vector3(-1.0, -1.25, .12), new THREE.Vector3(-.85, -1.7, .2), new THREE.Vector3(-.95, -2.2, .1), new THREE.Vector3(-1.1, -2.05, 0)]);
  model.add(new THREE.Mesh(new THREE.TubeGeometry(line, 64, .055, 12), M.rubber));

  // feed neck + clamp + hopper with balls
  model.add(at(new THREE.Mesh(new THREE.CylinderGeometry(.22, .24, .5, 32), M.metal), .1, .8));
  model.add(at(new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .12, 32), M.accent), .1, .72));
  const hop = new THREE.Group(); hop.position.set(-.05, 1.0, 0); model.add(hop);
  const prof = [[.22, 0], [.55, .06], [.9, .25], [1.02, .55], [1.0, .9], [.88, 1.2], [.62, 1.42], [.3, 1.53], [0, 1.56]].map(([r, y]) => new THREE.Vector2(r, y));
  const shellG = new THREE.LatheGeometry(prof, 64); shellG.scale(1.55, 1, .88);
  const shell = new THREE.Mesh(shellG, M.shell); shell.renderOrder = 2; hop.add(shell);
  hop.add(at(new THREE.Mesh(new THREE.TorusGeometry(1.0, .035, 10, 96).rotateX(Math.PI / 2).scale(1.55, 1, .88), M.polyDark), 0, .9));
  hop.add(at(new THREE.Mesh(new THREE.TorusGeometry(.22, .05, 10, 40).rotateX(Math.PI / 2), M.polyDark), 0, .03));
  const ballG = new THREE.SphereGeometry(.15, 24, 16), balls = new THREE.InstancedMesh(ballG, M.ball, 70);
  const ballBase = []; const dm = new THREE.Object3D();
  for (let i = 0, n = 0; n < 70 && i < 4000; i++) {
    const p = new THREE.Vector3(THREE.MathUtils.randFloat(-1.35, 1.35), THREE.MathUtils.randFloat(.18, 1.0), THREE.MathUtils.randFloat(-.72, .72));
    const rAt = y => { for (let k = 1; k < prof.length; k++) if (prof[k].y >= y) { const a = prof[k - 1], b = prof[k], t = (y - a.y) / (b.y - a.y); return a.x + (b.x - a.x) * t; } return 0; };
    const rr = rAt(p.y) - .2; if ((p.x / 1.55) ** 2 + (p.z / .88) ** 2 > rr * rr) continue;
    if (ballBase.some(q => q.distanceTo(p) < .29)) continue;
    ballBase.push(p); dm.position.copy(p); dm.updateMatrix(); balls.setMatrixAt(n++, dm.matrix); balls.count = n;
  }
  hop.add(balls);

  // fine details: LED eye, torx screws, barrel porting, velocity adjuster, safety
  const led = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12), new THREE.MeshBasicMaterial({ color: 0x46ff7a })); led.position.set(.95, -.36, .34); model.add(led);
  [[-1.45, .38], [-1.45, -.33], [1.35, .38], [1.6, -.05], [-.7, .38]].forEach(([x, y]) => [-1, 1].forEach(sd => {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .03, 6).rotateX(Math.PI / 2), M.steel); sc.position.set(x, y, sd * .365); model.add(sc);
  }));
  for (let i = 0; i < 18; i++) { const a = i * 2.4, xx = 6.95 + (i % 9) * .1; const h = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .02, 12), new THREE.MeshBasicMaterial({ color: 0x050505 })); h.position.set(xx, .1 + Math.sin(a) * .152, Math.cos(a) * .152); h.lookAt(xx, .1 + Math.sin(a) * 2, Math.cos(a) * 2); h.rotateX(Math.PI / 2); model.add(h); }
  model.add(at(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .3, 24), M.accent), -1.5, -.62));
  [-1, 1].forEach(sd => model.add(at(new THREE.Mesh(new RoundedBoxGeometry(.18, .1, .06, 2, .02), M.metal), .55, -.5, sd * .3)));
  model.traverse(o => { if (o.isMesh) { o.castShadow = o.material !== M.shell && !o.material.map; o.receiveShadow = !o.material.transparent; } });

  // centre the model on its visual middle
  model.position.set(-1.6, .2, 0);
  scene.add(gun);

  /* ---------- lights ---------- */
  const key = new THREE.DirectionalLight(0xffffff, 2.8); key.position.set(-4, 12, 7); scene.add(key); scene.add(key.target);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .5 })); floor.receiveShadow = true; scene.add(floor);
  const fill = new THREE.DirectionalLight(0xffffff, .18); fill.position.set(-8, -2, 6); scene.add(fill);
  const rimA = new THREE.PointLight(accentCol, 280, 30, 1.6); rimA.position.set(7, 3, -5); scene.add(rimA);
  const rimB = new THREE.PointLight(0xffffff, 150, 30, 1.6); rimB.position.set(-7, 4, -4); scene.add(rimB);
  const under = new THREE.PointLight(accentCol, 40, 20, 1.8); under.position.set(2, -5, 3); scene.add(under);

  /* ---------- smoke + dust ---------- */
  const smokeTex = smokeTexture(), glowTex = glowTexture();
  const smoke = [];
  for (let i = 0; i < 0; i++) {
    const m = new THREE.SpriteMaterial({ map: glowTex, color: accentCol, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(m); const sc = THREE.MathUtils.randFloat(9, 15); s.scale.set(sc, sc, 1);
    s.userData = { x: THREE.MathUtils.randFloat(0, 7), y: THREE.MathUtils.randFloat(-2, 2.5), z: THREE.MathUtils.randFloat(-9, -5), sp: THREE.MathUtils.randFloat(.05, .16), ph: Math.random() * 6, op: THREE.MathUtils.randFloat(.07, .14), rot: THREE.MathUtils.randFloat(-.05, .05) };
    smoke.push(s); scene.add(s);
  }
  const dustG = new THREE.BufferGeometry(), dustN = 220, dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = THREE.MathUtils.randFloat(-10, 12); dp[i * 3 + 1] = THREE.MathUtils.randFloat(-5, 6); dp[i * 3 + 2] = THREE.MathUtils.randFloat(-6, 4); }
  dustG.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ color: 0xffffff, size: .03, transparent: true, opacity: .35, depthWrite: false }));
  scene.add(dust);

  /* ---------- layout ---------- */
  const base = { x: 3.1, y: -.1, s: .92, yaw: -.62, pitch: .16, roll: .07 };
  function layout() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const dpr = Math.min(devicePixelRatio || 1, 2); splatCv.width = w * dpr; splatCv.height = h * dpr; sx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const a = w / h;
    if (a < .8) Object.assign(base, { x: .3, y: 2.85, s: .36, yaw: -1.1, pitch: .22, roll: .12 });
    else if (a < 1.3) Object.assign(base, { x: 1.6, y: .85, s: .62, yaw: -1.0, pitch: .2, roll: .1 });
    else Object.assign(base, { x: Math.min(3.6, 1.5 + a * 1.15), y: .15, s: .74, yaw: -1.32, pitch: .24, roll: .12 });
  }
  layout(); addEventListener('resize', layout); applyTheme();

  /* ---------- input ---------- */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const spin = { yaw: 0, vel: .5, auto: .5, drag: null, want: false };
  addEventListener('pointermove', e => {
    ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1;
    const d = spin.drag; if (!d) return;
    const dx = e.clientX - d.x; d.x = e.clientX; d.moved += Math.abs(dx);
    spin.yaw += dx * .011; d.v = dx * .011 / Math.max(.008, (performance.now() - d.t) / 1000); d.t = performance.now();
  }, { passive: true });
  hero.addEventListener('pointerdown', e => {
    if (e.target.closest('a,button,input,select,label')) return;
    spin.drag = { x: e.clientX, t: performance.now(), v: 0, moved: 0 }; hero.classList.add('is-dragging');
  });
  addEventListener('pointerup', () => {
    const d = spin.drag; if (!d) return; spin.drag = null; hero.classList.remove('is-dragging');
    if (d.moved < 6) fire(true); else spin.vel = THREE.MathUtils.clamp(d.v, -9, 9);
  });
  const _dir = new THREE.Vector3(), _mz = new THREE.Vector3(), _toCam = new THREE.Vector3();
  function facing() { muzzle.getWorldPosition(_mz); _dir.set(1, 0, 0).applyQuaternion(gun.quaternion); _toCam.copy(camera.position).sub(_mz).normalize(); return _dir.dot(_toCam); }

  /* ---------- firing ---------- */
  const shots = [], puffs = [], splats = [];
  let kick = 0, nextShot = 0;
  const ballMat = M.ball;
  function fire(user) {
    if (reduced && !user) return;
    kick = 1; nextShot = clock + 5;
    const from = new THREE.Vector3(); muzzle.getWorldPosition(from);
    const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(gun.quaternion).normalize();
    const f = facing();
    let to, ndc, dur, far;
    if (f > .35) {
      // barrel points at you: the ball comes down the barrel line and hits the lens
      const aim = from.clone().addScaledVector(dir, 8).project(camera);
      ndc = new THREE.Vector2(THREE.MathUtils.clamp(aim.x, -.88, .88), THREE.MathUtils.clamp(aim.y, -.85, .85));
      to = new THREE.Vector3(ndc.x, ndc.y, .5).unproject(camera).sub(camera.position).normalize().multiplyScalar(1.4).add(camera.position);
      dur = .42; far = false;
    } else {
      // barrel points away or sideways: the ball flies off that way and pops on the far wall
      to = from.clone().addScaledVector(dir, 16 * base.s + 6);
      const q = to.clone().project(camera); ndc = new THREE.Vector2(q.x, q.y);
      dur = .5; far = !(Math.abs(q.x) > 1.05 || Math.abs(q.y) > 1.05 || q.z > 1);
    }
    const b = new THREE.Mesh(new THREE.SphereGeometry(.15, 24, 16), ballMat); b.position.copy(from); scene.add(b);
    shots.push({ b, from, to, t0: clock, dur, ndc, near: f > .35, far });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xffffff, transparent: true, opacity: .5, depthWrite: false }));
    s.position.copy(from.clone().addScaledVector(dir, .3)); s.scale.set(.4, .4, 1); scene.add(s); puffs.push({ s, t0: clock });
  }
  function splat(nx, ny, sc = 1) {
    const w = hero.clientWidth, h = hero.clientHeight, x = (nx + 1) / 2 * w, y = (1 - ny) / 2 * h;
    const r = Math.min(w, h) * THREE.MathUtils.randFloat(.07, .1) * sc;
    const blob = Array.from({ length: 28 }, (_, i) => r * (.72 + Math.random() * .42) * (i % 7 === 0 ? 1.35 : 1));
    const drops = Array.from({ length: 16 }, () => { const a = Math.random() * 6.28, d = r * THREE.MathUtils.randFloat(1.1, 2.4); return [Math.cos(a) * d, Math.sin(a) * d, r * THREE.MathUtils.randFloat(.04, .14)]; });
    const drips = Array.from({ length: 3 + (Math.random() * 3 | 0) }, () => [THREE.MathUtils.randFloat(-.6, .6) * r, r * THREE.MathUtils.randFloat(.06, .12), r * THREE.MathUtils.randFloat(.8, 2.6)]);
    splats.push({ x, y, r, blob, drops, drips, t0: clock, col: '#' + accentCol.getHexString() });
    if (splats.length > 6) splats.shift();
  }
  function drawSplats() {
    const w = hero.clientWidth, h = hero.clientHeight; sx.clearRect(0, 0, w, h);
    for (let i = splats.length - 1; i >= 0; i--) {
      const s = splats[i], age = clock - s.t0, life = 3.4;
      if (age > life) { splats.splice(i, 1); continue; }
      const grow = Math.min(1, age / .09), fade = age > life - 1 ? 1 - (age - (life - 1)) : 1;
      sx.save(); sx.globalAlpha = .92 * fade; sx.fillStyle = s.col; sx.translate(s.x, s.y); sx.scale(grow, grow);
      const pts = s.blob.map((rr, k) => { const a = k / s.blob.length * 6.283; return [Math.cos(a) * rr, Math.sin(a) * rr]; }), L = pts.length, mid = k => [(pts[k % L][0] + pts[(k + 1) % L][0]) / 2, (pts[k % L][1] + pts[(k + 1) % L][1]) / 2];
      sx.beginPath(); let m0 = mid(0); sx.moveTo(m0[0], m0[1]); for (let k = 1; k <= L; k++) { const c = pts[k % L], m = mid(k); sx.quadraticCurveTo(c[0], c[1], m[0], m[1]); } sx.closePath(); sx.fill();
      s.drops.forEach(([dx, dy, dr]) => { sx.beginPath(); sx.arc(dx, dy, dr, 0, 6.283); sx.fill(); });
      const dg = Math.min(1, Math.max(0, (age - .15) / 1.6));
      s.drips.forEach(([dx, dw, dl]) => { const L = dl * (1 - Math.pow(1 - dg, 3)); sx.beginPath(); sx.roundRect(dx - dw / 2, 0, dw, s.r * .6 + L, dw / 2); sx.fill(); sx.beginPath(); sx.arc(dx, s.r * .6 + L, dw * .75, 0, 6.283); sx.fill(); });
      // gloss
      sx.globalAlpha = .28 * fade; sx.fillStyle = '#fff'; sx.beginPath(); sx.ellipse(-s.r * .3, -s.r * .35, s.r * .32, s.r * .16, -.6, 0, 6.283); sx.fill();
      sx.restore();
    }
  }

  /* ---------- loop ---------- */
  let clock = 0, last = performance.now(), running = true, visible = true;
  const t0 = performance.now();
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  let fake = 0;
  function tick(now) {
    if (!running) return;
    frame(now + fake);
    if (!reduced || (now - t0) < 2200) requestAnimationFrame(tick); else running = false;
  }
  // QA hook: step the animation by hand (used for testing in a paused browser)
  window.__bntHero = { step(ms) { for (let i = 0; i < ms / 16; i++) { fake += 16; frame(performance.now() + fake); } }, fire: () => fire(true), gun, camera, get clock() { return clock; } };
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
    const intro = reduced ? 1 : ease((now - t0) / 1900);
    ptr.x += (ptr.tx - ptr.x) * .05; ptr.y += (ptr.ty - ptr.y) * .05;
    const sp = Math.min(1.2, scrollY / Math.max(1, hero.clientHeight));
    kick += (0 - kick) * Math.min(1, dt * 9);
    const fl = reduced ? 0 : Math.sin(clock * .9) * .12;

    gun.scale.setScalar(base.s);
    gun.position.set(base.x - kick * .35 * base.s, base.y + fl + sp * 2.2, (1 - intro) * -14);
    if (!spin.drag && !reduced) {
      spin.vel += (spin.auto - spin.vel) * Math.min(1, dt * 1.4);
      spin.yaw += spin.vel * dt * intro;
    }
    gun.rotation.set(base.pitch + ptr.y * .1 - kick * .02, base.yaw + spin.yaw + ptr.x * .15 + (1 - intro) * 2.4 + sp * .9, base.roll - kick * .09 + (reduced ? 0 : Math.sin(clock * .6) * .03));
    gun.updateMatrixWorld();
    floor.position.set(gun.position.x, gun.position.y - 2.5 * base.s, 0); key.target.position.copy(gun.position);
    const f = facing();

    // hopper agitation on fire
    balls.position.y = kick * .05 * Math.sin(clock * 60);

    smoke.forEach(s => { const u = s.userData; s.position.set(u.x + Math.sin(clock * u.sp + u.ph) * 1.2, u.y + Math.cos(clock * u.sp * .8 + u.ph) * .6, u.z); s.material.rotation += u.rot * dt; s.material.opacity = u.op * intro; });
    dust.rotation.y = clock * .012; dust.position.y = Math.sin(clock * .2) * .2;

    if (!reduced && intro >= 1 && clock > nextShot && f > .7) fire(false);
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], k = (clock - s.t0) / s.dur;
      if (k >= 1) { scene.remove(s.b); shots.splice(i, 1); if (s.near) splat(s.ndc.x, s.ndc.y); else if (s.far) splat(s.ndc.x, s.ndc.y, .4); continue; }
      s.b.position.lerpVectors(s.from, s.to, k * k * (.6 + .4 * k));
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i], k = (clock - p.t0) / .9;
      if (k >= 1) { scene.remove(p.s); p.s.material.dispose(); puffs.splice(i, 1); continue; }
      const sc = .4 + k * 2.2; p.s.scale.set(sc, sc, 1); p.s.material.opacity = .45 * (1 - k);
    }
    renderer.render(scene, camera);
    drawSplats();
  }
  nextShot = 2.6;
  hero.classList.add('has-3d');
  requestAnimationFrame(tick);

  // pause when the hero is off screen or the tab is hidden
  const resume = () => { if (!running && visible && !document.hidden && !reduced) { running = true; last = performance.now() + fake; requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) running = false; else resume(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (document.hidden) running = false; else resume(); });

  // light / dark theme
  new MutationObserver(() => { applyTheme(); if (reduced) { running = true; requestAnimationFrame(tick); } })
    .observe(html, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------- canvas textures ---------- */
  function noiseTex(n, amt) {
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 255 * amt; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
  }
  function textTex(a, b) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.font = '800 130px "Barlow Condensed", "Arial Narrow", sans-serif'; x.textBaseline = 'alphabetic'; x.fillText(a, 10, 140);
    x.font = '600 38px Barlow, sans-serif'; x.globalAlpha = .7; x.fillText(b.split('').join(String.fromCharCode(8202)), 14, 210);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function gaugeTex() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#0c0c0c'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#eee'; x.lineWidth = 4; x.translate(128, 128);
    for (let i = 0; i <= 10; i++) { const a = -2.4 + i * .48; x.beginPath(); x.moveTo(Math.cos(a) * 92, Math.sin(a) * 92); x.lineTo(Math.cos(a) * (i % 5 ? 78 : 66), Math.sin(a) * (i % 5 ? 78 : 66)); x.stroke(); }
    x.strokeStyle = '#F28C28'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(.5) * 80, Math.sin(.5) * 80); x.stroke();
    x.fillStyle = '#eee'; x.beginPath(); x.arc(0, 0, 9, 0, 6.3); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function glowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function smokeTexture() {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N);
    const G = 9, grid = Array.from({ length: (G + 1) * (G + 1) * 4 }, () => Math.random());
    const val = (u, v, o) => { const g = G >> o === 0 ? 1 : G, X = u * g, Y = v * g, i = Math.floor(X), j = Math.floor(Y), fx = X - i, fy = Y - j, sm = t => t * t * (3 - 2 * t);
      const at = (a, b) => grid[((a % (G + 1)) + (b % (G + 1)) * (G + 1) + o * 97) % grid.length];
      return (at(i, j) * (1 - sm(fx)) + at(i + 1, j) * sm(fx)) * (1 - sm(fy)) + (at(i, j + 1) * (1 - sm(fx)) + at(i + 1, j + 1) * sm(fx)) * sm(fy); };
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
      const u = xx / N, v = y / N; let n = 0, amp = .5, f = 1;
      for (let o = 0; o < 4; o++) { n += amp * val((u * f) % 1, (v * f) % 1, o); amp *= .5; f *= 2; }
      const r = Math.hypot(u - .5, v - .5) * 2, mask = Math.max(0, 1 - r); const sm = Math.min(1, Math.max(0, (n - .3) / .45)); const a = sm * sm * (3 - 2 * sm) * mask * mask * .9;
      const k = (y * N + xx) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = Math.min(255, a * 255);
    }
    x.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

}
