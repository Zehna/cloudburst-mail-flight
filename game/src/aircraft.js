/**
 * Procedural "Kestrel M-4" float biplane seaplane with sculpted wings, twin pontoons,
 * 7-cylinder radial engine, animated control surfaces, spinning propeller blur disc,
 * stylized pilot + fluttering scarf, and six live backlit brass 3D cockpit instruments.
 */
import * as THREE from '../vendor/three.module.min.js';
import {
  createBrassDashTextures,
  createDialTexture,
  createFuselageTextures,
  createPropBlurTexture,
  createWingTextures,
  createWingUndersideTexture,
} from './textures.js';
import { buildVariantExterior, getAircraftSpec } from './fleet.js';
import { wrapDeg360 } from './random.js';

function createAirfoilGeometry(span, chord, thickness) {
  const s = new THREE.Shape();
  s.moveTo(-chord * 0.5, 0);
  s.bezierCurveTo(-chord * 0.35, thickness * 0.95, chord * 0.12, thickness * 0.85, chord * 0.5, 0.01);
  s.bezierCurveTo(chord * 0.15, -thickness * 0.22, -chord * 0.32, -thickness * 0.28, -chord * 0.5, 0);
  const geom = new THREE.ExtrudeGeometry(s, {
    depth: span,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Orient span along X axis, leading edge along -Z
  geom.translate(0, 0, -span * 0.5);
  geom.rotateY(Math.PI * 0.5);
  geom.computeVertexNormals();
  return geom;
}

function drawDialBase(ctx, s, label) {
  const c = s * 0.5;
  ctx.clearRect(0, 0, s, s);
  // Warm antique cream-amber backlit dial face
  const g = ctx.createRadialGradient(c, c * 0.85, s * 0.06, c, c, s * 0.49);
  g.addColorStop(0, '#2a2219');
  g.addColorStop(0.75, '#19140f');
  g.addColorStop(1, '#0e0b08');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c - 4, 0, Math.PI * 2);
  ctx.fill();

  // Subtle warm backlight glow ring
  const glow = ctx.createRadialGradient(c, c, s * 0.24, c, c, s * 0.47);
  glow.addColorStop(0, 'rgba(255, 198, 102, 0.0)');
  glow.addColorStop(1, 'rgba(255, 186, 82, 0.20)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c, c, c - 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(245, 195, 108, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, c - 7, 0, Math.PI * 2);
  ctx.stroke();

  if (label) {
    ctx.fillStyle = '#f2d394';
    ctx.font = `bold ${Math.round(s * 0.095)}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(label, c, s * 0.34);
  }
}

function drawNeedle(ctx, c, angleRad, len, color = '#ff8b3d', width = 5) {
  ctx.save();
  ctx.translate(c, c);
  ctx.rotate(angleRad);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, len * 0.22);
  ctx.lineTo(0, -len);
  ctx.stroke();
  ctx.fillStyle = '#f6d27a';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createAircraft() {
  const root = new THREE.Group();
  root.name = 'KestrelM4Biplane';

  const fusePair = createFuselageTextures();
  const wingPair = createWingTextures();
  const wingUnderTex = createWingUndersideTexture();
  const dashPair = createBrassDashTextures();
  const blurTex = createPropBlurTexture();

  const matFuselage = new THREE.MeshStandardMaterial({
    map: fusePair.map,
    bumpMap: fusePair.bumpMap,
    bumpScale: 0.08,
    roughness: 0.36,
    metalness: 0.28,
    envMapIntensity: 1.0,
  });
  const matWing = new THREE.MeshStandardMaterial({
    map: wingPair.map,
    bumpMap: wingPair.bumpMap,
    bumpScale: 0.04,
    roughness: 0.56,
    metalness: 0.06,
    envMapIntensity: 0.45,
  });
  const matWingUnder = new THREE.MeshStandardMaterial({
    map: wingUnderTex,
    bumpMap: wingPair.bumpMap,
    bumpScale: 0.04,
    roughness: 0.72,
    metalness: 0.04,
    envMapIntensity: 0.28,
    emissive: '#59422b',
    emissiveIntensity: 0.42,
  });
  const matVermilion = new THREE.MeshStandardMaterial({
    color: '#d93f2b',
    roughness: 0.32,
    metalness: 0.26,
    envMapIntensity: 0.85,
  });
  const matCream = new THREE.MeshStandardMaterial({
    color: '#f5ebd6',
    roughness: 0.52,
    metalness: 0.06,
    envMapIntensity: 0.45,
  });
  const matWood = new THREE.MeshStandardMaterial({
    color: '#7e4e2a',
    roughness: 0.56,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });
  const matBrass = new THREE.MeshStandardMaterial({
    color: '#e0b04e',
    roughness: 0.24,
    metalness: 0.84,
    envMapIntensity: 1.0,
  });
  const matSteel = new THREE.MeshStandardMaterial({
    color: '#7a8592',
    roughness: 0.26,
    metalness: 0.84,
    envMapIntensity: 0.95,
  });
  const matDark = new THREE.MeshStandardMaterial({
    color: '#22262e',
    roughness: 0.55,
    metalness: 0.4,
  });
  const matLeather = new THREE.MeshStandardMaterial({
    color: '#4e2c1a',
    roughness: 0.72,
    metalness: 0.05,
  });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: '#d8f4ff',
    transparent: true,
    opacity: 0.24,
    roughness: 0.06,
    metalness: 0.14,
    reflectivity: 0.85,
    side: THREE.DoubleSide,
  });

  // ── Tapered Sculpted Fuselage (Lathe profile along -Z forward) ──
  const fusePts = [
    new THREE.Vector2(0.05, -4.3),  // tail cone tip
    new THREE.Vector2(0.32, -3.5),
    new THREE.Vector2(0.56, -2.2),
    new THREE.Vector2(0.76, -0.8),
    new THREE.Vector2(0.84, 0.4),   // cockpit widest ring
    new THREE.Vector2(0.88, 1.8),   // engine mount
    new THREE.Vector2(0.82, 2.75),  // cowling nose
    new THREE.Vector2(0.58, 2.95),
    new THREE.Vector2(0.0, 2.98),
  ];
  const fuseGeom = new THREE.LatheGeometry(fusePts, 20);
  // Lathe revolves around +Y; rotate so nose points -Z
  fuseGeom.rotateX(-Math.PI * 0.5);
  fuseGeom.scale(0.92, 1.04, 1.0);
  const fuselage = new THREE.Mesh(fuseGeom, matFuselage);
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  root.add(fuselage);

  // Bronze engine cowling ring
  const cowlGeom = new THREE.TorusGeometry(0.78, 0.12, 10, 24);
  const cowl = new THREE.Mesh(cowlGeom, matBrass);
  cowl.position.set(0, 0, -2.72);
  cowl.castShadow = true;
  root.add(cowl);

  // Vermilion lower nose apron & dorsal fairing
  const noseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.85, 0.9, 18), matVermilion);
  noseCap.rotation.x = Math.PI * 0.5;
  noseCap.position.set(0, 0.0, -2.35);
  noseCap.castShadow = true;
  root.add(noseCap);

  // 7-cylinder radial engine poking out behind cowling
  const engineGroup = new THREE.Group();
  engineGroup.position.set(0, 0, -2.68);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.55, 8), matSteel);
    cyl.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0);
    cyl.rotation.z = a - Math.PI * 0.5;
    engineGroup.add(cyl);
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 8), matDark);
    fin.position.set(Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0);
    fin.rotation.z = a - Math.PI * 0.5;
    engineGroup.add(fin);
  }
  root.add(engineGroup);

  // Twin side exhaust manifold pipes
  for (const side of [-1, 1]) {
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.62, -0.35, -2.4),
      new THREE.Vector3(side * 0.88, -0.45, -1.6),
      new THREE.Vector3(side * 0.86, -0.42, -0.4),
      new THREE.Vector3(side * 0.78, -0.38, 0.5),
    ]);
    const pipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 12, 0.065, 8, false), matSteel);
    root.add(pipe);
  }

  // ── Propeller & Radial Blur Disc ──
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 0, -3.14);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 14), matBrass);
  spinner.rotation.x = -Math.PI * 0.5;
  spinner.position.z = -0.18;
  propGroup.add(spinner);

  const bladeGeom = new THREE.BoxGeometry(2.85, 0.22, 0.05);
  const blade = new THREE.Mesh(bladeGeom, matWood);
  blade.castShadow = true;
  propGroup.add(blade);
  const tipMat = matVermilion;
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.225, 0.055), tipMat);
    tip.position.x = s * 1.32;
    propGroup.add(tip);
  }
  const blurDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(3.05, 3.05),
    new THREE.MeshBasicMaterial({ map: blurTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  blurDisc.position.z = 0.04;
  propGroup.add(blurDisc);
  root.add(propGroup);

  // ── Biplane Airfoil Wings (High parasol-stagger upper wing: <= 7% cream-red ribbed brow in cockpit!) ──
  const upperWing = new THREE.Mesh(createAirfoilGeometry(11.4, 1.56, 0.20), matWing);
  upperWing.position.set(0, 2.56, -0.96);
  upperWing.castShadow = true;
  upperWing.receiveShadow = true;
  root.add(upperWing);

  // Cream-and-vermilion ribbed underside skin so cockpit brow shows painted linen (never mint cyan!)
  const upperWingUnder = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 1.52), matWingUnder);
  upperWingUnder.rotation.x = Math.PI * 0.5;
  upperWingUnder.position.set(0, 2.48, -0.96);
  root.add(upperWingUnder);

  const lowerWing = new THREE.Mesh(createAirfoilGeometry(9.8, 1.62, 0.22), matWing);
  lowerWing.position.set(0, -0.45, -0.52);
  lowerWing.castShadow = true;
  lowerWing.receiveShadow = true;
  root.add(lowerWing);

  // Animated ailerons on upper wing trailing edge
  const aileronGeom = new THREE.BoxGeometry(1.9, 0.08, 0.36);
  const leftAileron = new THREE.Mesh(aileronGeom, matVermilion);
  leftAileron.position.set(-4.15, 2.56, -0.05);
  root.add(leftAileron);
  const rightAileron = new THREE.Mesh(aileronGeom, matVermilion);
  rightAileron.position.set(4.15, 2.56, -0.05);
  root.add(rightAileron);

  // Wingtip Navigation Lights (Red Port / Green Starboard)
  const portLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ff3b30' })
  );
  portLight.position.set(-5.76, 2.62, -0.96);
  root.add(portLight);
  const stbdLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#38e86d' })
  );
  stbdLight.position.set(5.76, 2.62, -0.96);
  root.add(stbdLight);

  // Slim varnished-spruce airfoil interplane struts & wide outboard cabane struts
  const airfoilStrutG = new THREE.CylinderGeometry(0.040, 0.040, 3.06, 8);
  airfoilStrutG.scale(0.55, 1.0, 1.45);
  const strutPositions = [
    [-3.85, -1.22], [-3.85, -0.35],
    [3.85, -1.22], [3.85, -0.35],
    [-2.05, -1.05], [2.05, -1.05],
  ];
  for (const [sx, sz] of strutPositions) {
    const strut = new THREE.Mesh(airfoilStrutG, matWood);
    strut.position.set(sx, 1.05, sz);
    strut.rotation.x = -0.14;
    strut.castShadow = true;
    root.add(strut);
  }
  // Sleek outboard wooden cabane struts pushed wide to frame open panoramic horizon
  const cabaneGeom = new THREE.CylinderGeometry(0.022, 0.026, 1.88, 8);
  cabaneGeom.scale(0.55, 1.0, 1.40);
  for (const sx of [-1.08, 1.08]) {
    for (const sz of [-1.24, -0.68]) {
      const cStrut = new THREE.Mesh(cabaneGeom, matWood);
      cStrut.position.set(sx, 1.66, sz);
      cStrut.rotation.set(-0.14, 0, -sx * 0.24);
      root.add(cStrut);
    }
  }
  // Crossed diagonal steel flying wires (both bays, fine profile visible from cockpit & chase)
  const wireMat = new THREE.MeshBasicMaterial({ color: '#3c3a37', transparent: true, opacity: 0.72 });
  for (const side of [-1, 1]) {
    for (const dir of [-1, 1]) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 3.15, 4), wireMat);
      wire.position.set(side * 2.75, 0.82, -0.88);
      wire.rotation.z = side * dir * 0.68;
      root.add(wire);
    }
    // Inner bay cross-rigging wire
    const innerWire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.25, 4), wireMat);
    innerWire.position.set(side * 1.38, 1.12, -1.10);
    innerWire.rotation.z = -side * 0.62;
    root.add(innerWire);
  }

  // ── Tailplane, Stabilizer, Elevator & Rudder ──
  const hStab = new THREE.Mesh(createAirfoilGeometry(3.8, 1.15, 0.12), matWing);
  hStab.position.set(0, 0.18, 3.55);
  hStab.castShadow = true;
  root.add(hStab);

  const elevator = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.48), matVermilion);
  elevator.position.set(0, 0.18, 4.18);
  root.add(elevator);

  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(1.5, 0);
  finShape.quadraticCurveTo(1.4, 1.35, 0.45, 1.52);
  finShape.quadraticCurveTo(0.1, 1.0, 0, 0);
  const finGeom = new THREE.ExtrudeGeometry(finShape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 1 });
  finGeom.translate(-0.75, 0, -0.05);
  finGeom.rotateY(-Math.PI * 0.5);
  const vFin = new THREE.Mesh(finGeom, matVermilion);
  vFin.position.set(0, 0.18, 3.45);
  vFin.castShadow = true;
  root.add(vFin);

  const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.32, 0.52), matCream);
  rudder.position.set(0, 0.84, 4.25);
  root.add(rudder);

  const tailStrobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#fff2cf' })
  );
  tailStrobe.position.set(0, 1.65, 3.92);
  root.add(tailStrobe);

  // ── Twin Curved Pontoon Floats & Struts ──
  const floatPts = [
    new THREE.Vector2(0.04, -2.55), // prow tip
    new THREE.Vector2(0.28, -2.05),
    new THREE.Vector2(0.38, -0.8),
    new THREE.Vector2(0.38, 0.65),
    new THREE.Vector2(0.30, 1.8),
    new THREE.Vector2(0.08, 2.45),
  ];
  const floatGeom = new THREE.LatheGeometry(floatPts, 14);
  floatGeom.rotateX(Math.PI * 0.5);
  floatGeom.scale(0.95, 0.72, 1.0);

  for (const side of [-1, 1]) {
    const fGroup = new THREE.Group();
    fGroup.position.set(side * 1.62, -1.78, -0.55);

    const floatHull = new THREE.Mesh(floatGeom, matCream);
    floatHull.castShadow = true;
    floatHull.receiveShadow = true;
    fGroup.add(floatHull);

    // Vermilion painted waterline band on each float
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 3.7), matVermilion);
    stripe.position.set(0, -0.04, -0.15);
    fGroup.add(stripe);

    // Water rudder at float stern
    const wRudder = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.34), matSteel);
    wRudder.position.set(0, -0.18, 2.42);
    fGroup.add(wRudder);

    root.add(fGroup);

    // Diagonal struts connecting floats to fuselage
    for (const sz of [-1.45, 0.25]) {
      const fStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 6), matSteel);
      fStrut.position.set(side * 1.12, -1.05, sz);
      fStrut.rotation.z = -side * 0.45;
      fStrut.castShadow = true;
      root.add(fStrut);
    }
  }
  // Spreader crossbars between pontoons
  for (const sz of [-1.45, 0.25]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.25, 6), matSteel);
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(0, -1.52, sz);
    root.add(bar);
  }

  // ── Under-Belly 6-Crate Parachute Mail Release Rack (v7.5: sheds 1-by-1 on F drop!) ──
  const cargoRack = new THREE.Group();
  cargoRack.position.set(0, -0.98, -0.58);
  const rackRailMat = matBrass;
  for (const rx of [-0.62, 0.62]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.56), rackRailMat);
    rail.position.set(rx, 0.22, 0);
    cargoRack.add(rail);
  }
  const crateMat = new THREE.MeshStandardMaterial({
    color: '#b57b42',
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.30,
  });
  const strapMat = new THREE.MeshStandardMaterial({ color: '#4d331d', roughness: 0.90 });
  const cargoCrates = [];
  for (let i = 0; i < 6; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cGroup = new THREE.Group();
    cGroup.position.set(col === 0 ? -0.30 : 0.30, -0.02, -0.44 + row * 0.44);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.36), crateMat);
    box.castShadow = true;
    cGroup.add(box);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.38), strapMat);
    cGroup.add(strap);
    cargoRack.add(cGroup);
    cargoCrates.push(cGroup);
  }
  root.add(cargoRack);

  // ── Open Cockpit Coaming, Windscreen & Pilot Figure ──
  const coaming = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.09, 8, 20), matLeather);
  coaming.rotation.x = Math.PI * 0.5;
  coaming.position.set(0, 0.86, 0.35);
  root.add(coaming);

  const windscreen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.62, 0.24, 20, 1, true, Math.PI * 0.66, Math.PI * 0.68),
    matGlass
  );
  windscreen.position.set(0, 1.49, -0.34);
  windscreen.rotation.x = -0.34;
  root.add(windscreen);

  // Low brass curved windscreen frame arch (peak y = 1.20 + 0.50 = 1.70 -> ~27% from top, far below HDG HUD!)
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(0.50, 0.014, 8, 24, Math.PI * 0.68),
    matBrass
  );
  arch.position.set(0, 1.20, -0.34);
  arch.rotation.set(0.28, Math.PI, Math.PI * 0.16);
  root.add(arch);

  // Subtle sunlit glass glare streak on curved windscreen
  const glareMat = new THREE.MeshBasicMaterial({ color: '#fff8e0', transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
  const glare = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.22), glareMat);
  glare.position.set(-0.28, 1.50, -0.76);
  glare.rotation.set(-0.30, 0.38, 0.22);
  root.add(glare);

  // Pilot figure (hidden automatically when cockpit camera is active!)
  const pilotGroup = new THREE.Group();
  pilotGroup.position.set(0, 0.84, 0.44);
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.55, 10),
    new THREE.MeshStandardMaterial({ color: '#6b3e24', roughness: 0.65 })
  );
  torso.position.y = 0.08;
  pilotGroup.add(torso);
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.46, 0);
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#7e4826', roughness: 0.55 })
  );
  headGroup.add(helmet);
  const face = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#f2b896', roughness: 0.68 })
  );
  face.position.set(0, -0.02, -0.08);
  headGroup.add(face);
  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.12), matBrass);
  goggles.position.set(0, 0.05, -0.18);
  headGroup.add(goggles);
  pilotGroup.add(headGroup);

  // Fluttering cream silk scarf tail
  const scarfSegs = [];
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.28), matCream);
    seg.position.set(0.12, 0.34, 0.16 + i * 0.24);
    pilotGroup.add(seg);
    scarfSegs.push(seg);
  }
  root.add(pilotGroup);

  // ── Illuminated 3D Brass Cockpit Instrument Panel (proud above fuselage curvature!) ──
  const cockpitPanel = new THREE.Group();
  cockpitPanel.position.set(0, 1.20, -0.30);
  cockpitPanel.rotation.x = -0.15;

  const dashBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.42, 0.09),
    new THREE.MeshStandardMaterial({
      map: dashPair.map,
      bumpMap: dashPair.bumpMap,
      bumpScale: 0.015,
      roughness: 0.46,
      metalness: 0.28,
      envMapIntensity: 0.85,
    })
  );
  cockpitPanel.add(dashBoard);

  // Sleek brass eyebrow cowl trim
  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.042, 0.15), matBrass);
  dashTrim.position.set(0, 0.22, 0.03);
  cockpitPanel.add(dashTrim);

  // Create 6 crisp backlit dial instruments cleanly spaced & 100% unobstructed above bottom hint bar
  const dialSpecs = [
    { key: 'asi', label: 'KT', x: -0.37, y: 0.06, r: 0.112 },
    { key: 'att', label: 'ATT', x: -0.125, y: 0.065, r: 0.120 },
    { key: 'alt', label: 'ALT', x: 0.135, y: 0.06, r: 0.112 },
    { key: 'hdg', label: 'HDG', x: 0.38, y: 0.06, r: 0.105 },
    { key: 'fuel', label: 'FUEL', x: -0.25, y: -0.112, r: 0.068 },
    { key: 'hull', label: 'HULL', x: 0.25, y: -0.112, r: 0.068 },
  ];
  const dials = {};
  for (const d of dialSpecs) {
    const dt = createDialTexture(d.r > 0.1 ? 256 : 128);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(d.r, 0.011, 8, 24), matBrass);
    bezel.position.set(d.x, d.y, 0.052);
    cockpitPanel.add(bezel);

    const face = new THREE.Mesh(
      new THREE.CircleGeometry(d.r - 0.005, 24),
      new THREE.MeshBasicMaterial({ map: dt.tex })
    );
    face.position.set(d.x, d.y, 0.049);
    cockpitPanel.add(face);
    dials[d.key] = dt;
  }

  // Warning jewel lamps between bottom gauges
  const lampStall = new THREE.Mesh(
    new THREE.SphereGeometry(0.021, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#401410' })
  );
  lampStall.position.set(-0.07, -0.112, 0.056);
  cockpitPanel.add(lampStall);
  const lampBoost = new THREE.Mesh(
    new THREE.SphereGeometry(0.021, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#382a0e' })
  );
  lampBoost.position.set(0.0, -0.112, 0.056);
  cockpitPanel.add(lampBoost);
  const lampFuel = new THREE.Mesh(
    new THREE.SphereGeometry(0.021, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#14331d' })
  );
  lampFuel.position.set(0.07, -0.112, 0.056);
  cockpitPanel.add(lampFuel);

  // Engraved antique brass aircraft serial plaque beneath the warning lamps
  const plaqueC = document.createElement('canvas');
  plaqueC.width = 256;
  plaqueC.height = 64;
  const pCtx = plaqueC.getContext('2d');
  pCtx.fillStyle = '#a87d32';
  pCtx.fillRect(0, 0, 256, 64);
  pCtx.strokeStyle = '#3b280e';
  pCtx.lineWidth = 4;
  pCtx.strokeRect(4, 4, 248, 56);
  pCtx.fillStyle = '#241706';
  pCtx.font = 'bold 21px ui-monospace, monospace';
  pCtx.textAlign = 'center';
  pCtx.textBaseline = 'middle';
  pCtx.fillText('KESTREL M-4', 128, 22);
  pCtx.font = 'bold 13px ui-monospace, monospace';
  pCtx.fillText('MAIL SERVICE · NO. 42', 128, 44);
  const plaqueTex = new THREE.CanvasTexture(plaqueC);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  function paintPlaque(spec) {
    pCtx.fillStyle = '#a87d32';
    pCtx.fillRect(0, 0, 256, 64);
    pCtx.strokeStyle = '#3b280e';
    pCtx.lineWidth = 4;
    pCtx.strokeRect(4, 4, 248, 56);
    pCtx.fillStyle = '#241706';
    pCtx.font = 'bold 21px ui-monospace, monospace';
    pCtx.textAlign = 'center';
    pCtx.textBaseline = 'middle';
    pCtx.fillText(spec.name.toUpperCase(), 128, 22);
    pCtx.font = 'bold 13px ui-monospace, monospace';
    pCtx.fillText(spec.plaqueSub || 'MAIL SERVICE · NO. 42', 128, 44);
    plaqueTex.needsUpdate = true;
  }
  const plaqueMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 0.046),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.34, metalness: 0.72, envMapIntensity: 0.9 })
  );
  plaqueMesh.position.set(0, -0.165, 0.050);
  cockpitPanel.add(plaqueMesh);

  // Clean vertical bronze throttle quadrant housing flush at left sill (zero stray curved clip!)
  const quadHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.22, 0.14),
    new THREE.MeshStandardMaterial({ color: '#2b241c', roughness: 0.42, metalness: 0.72, envMapIntensity: 0.8 })
  );
  quadHousing.position.set(-0.62, -0.10, 0.12);
  cockpitPanel.add(quadHousing);
  const quadRim = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.018, 0.15), matBrass);
  quadRim.position.set(-0.62, 0.01, 0.12);
  cockpitPanel.add(quadRim);

  const throttlePivot = new THREE.Group();
  throttlePivot.position.set(-0.62, -0.15, 0.12);
  const thrShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 6), matSteel);
  thrShaft.position.y = 0.12;
  throttlePivot.add(thrShaft);
  const thrKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), matVermilion);
  thrKnob.position.y = 0.24;
  throttlePivot.add(thrKnob);
  cockpitPanel.add(throttlePivot);

  const stickPivot = new THREE.Group();
  stickPivot.position.set(0, -0.46, 0.24);
  const stickShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.26, 8), matDark);
  stickShaft.position.y = 0.13;
  stickPivot.add(stickShaft);
  const stickGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.07, 8), matLeather);
  stickGrip.position.y = 0.26;
  stickPivot.add(stickGrip);
  cockpitPanel.add(stickPivot);

  root.add(cockpitPanel);

  // Soft warm cockpit fill light so the wooden coaming & gauges glow in Sunset Squall
  const cockpitGlow = new THREE.PointLight('#ffbe66', 1.1, 2.8);
  cockpitGlow.position.set(0, 1.32, 0.36);
  root.add(cockpitGlow);

  // Wingtip anchor helpers (world positions for vortex ribbons)
  const leftTipAnchor = new THREE.Object3D();
  leftTipAnchor.position.set(-5.7, 2.56, -0.18);
  root.add(leftTipAnchor);
  const rightTipAnchor = new THREE.Object3D();
  rightTipAnchor.position.set(5.7, 2.56, -0.18);
  root.add(rightTipAnchor);

  let lastDialFrame = -1;

  function updateDials(state) {
    // ── Airspeed (knots) ──
    {
      const { ctx, tex, size } = dials.asi;
      const c = size * 0.5;
      drawDialBase(ctx, size, 'KT');
      // Speed arc segments (green cruise / yellow caution / red overspeed)
      const start = Math.PI * 0.75;
      const sweep = Math.PI * 1.5;
      const drawArc = (a0, a1, col) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(c, c, size * 0.37, start + sweep * a0, start + sweep * a1);
        ctx.stroke();
      };
      drawArc(0.22, 0.72, '#3bd480');
      drawArc(0.72, 0.88, '#f5c04a');
      drawArc(0.88, 1.0, '#ff564a');
      const knots = state.speed * 1.94384;
      for (let i = 0; i <= 10; i++) {
        const ang = start + (i / 10) * sweep;
        ctx.strokeStyle = '#fff5dc';
        ctx.lineWidth = i % 2 === 0 ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(ang) * size * 0.30, c + Math.sin(ang) * size * 0.30);
        ctx.lineTo(c + Math.cos(ang) * size * 0.39, c + Math.sin(ang) * size * 0.39);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffe59c';
      ctx.font = 'bold 28px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(knots)}`, c, size * 0.74);
      const frac = Math.max(0, Math.min(1, knots / 200));
      drawNeedle(ctx, c, -Math.PI * 0.75 + frac * Math.PI * 1.5, size * 0.33);
      tex.needsUpdate = true;
    }

    // ── Artificial Horizon (Attitude Ball) ──
    {
      const { ctx, tex, size } = dials.att;
      const c = size * 0.5;
      ctx.save();
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath();
      ctx.arc(c, c, c - 6, 0, Math.PI * 2);
      ctx.clip();

      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(state.roll);
      const pOff = -state.pitch * size * 0.68;
      // Sky
      ctx.fillStyle = '#2d7dc4';
      ctx.fillRect(-size, -size + pOff, size * 2, size);
      // Ground
      ctx.fillStyle = '#996434';
      ctx.fillRect(-size, pOff, size * 2, size);
      // Horizon line + pitch ladder
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-size, pOff);
      ctx.lineTo(size, pOff);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (const deg of [-20, -10, 10, 20]) {
        const y = pOff - (deg * Math.PI / 180) * size * 0.68;
        ctx.beginPath();
        ctx.moveTo(-26, y);
        ctx.lineTo(26, y);
        ctx.stroke();
      }
      ctx.restore();

      // Fixed miniature wings reticle
      ctx.strokeStyle = '#ffda66';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(c - 44, c);
      ctx.lineTo(c - 14, c);
      ctx.lineTo(c - 14, c + 10);
      ctx.moveTo(c + 44, c);
      ctx.lineTo(c + 14, c);
      ctx.lineTo(c + 14, c + 10);
      ctx.stroke();
      ctx.fillStyle = '#ffda66';
      ctx.beginPath();
      ctx.arc(c, c, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#f5c36b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(c, c, c - 7, 0, Math.PI * 2);
      ctx.stroke();
      tex.needsUpdate = true;
    }

    // ── Altimeter (FT) ──
    {
      const { ctx, tex, size } = dials.alt;
      const c = size * 0.5;
      drawDialBase(ctx, size, 'ALT FT');
      const altFt = Math.max(0, state.y * 3.28084);
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI * 0.5 + (i / 10) * Math.PI * 2;
        ctx.fillStyle = '#f6ebd2';
        ctx.font = 'bold 20px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i), c + Math.cos(a) * size * 0.31, c + Math.sin(a) * size * 0.31);
      }
      ctx.fillStyle = '#ffe59c';
      ctx.font = 'bold 24px ui-monospace, monospace';
      ctx.fillText(`${Math.round(altFt)}`, c, size * 0.68);
      drawNeedle(ctx, c, ((altFt % 1000) / 1000) * Math.PI * 2, size * 0.33, '#ffffff', 4);
      drawNeedle(ctx, c, ((altFt / 10000) % 1) * Math.PI * 2, size * 0.22, '#ff9848', 6);
      tex.needsUpdate = true;
    }

    // ── Heading Compass Card ──
    {
      const { ctx, tex, size } = dials.hdg;
      const c = size * 0.5;
      drawDialBase(ctx, size, '');
      const hdgDeg = wrapDeg360((-state.yaw * 180) / Math.PI);
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(-(hdgDeg * Math.PI) / 180);
      const cardinals = [
        [0, 'N'], [90, 'E'], [180, 'S'], [270, 'W'],
      ];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.strokeStyle = i % 3 === 0 ? '#ffd773' : '#dad2bf';
        ctx.lineWidth = i % 3 === 0 ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(Math.sin(a) * size * 0.36, -Math.cos(a) * size * 0.36);
        ctx.lineTo(Math.sin(a) * size * 0.42, -Math.cos(a) * size * 0.42);
        ctx.stroke();
      }
      ctx.font = 'bold 28px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const [deg, lbl] of cardinals) {
        const a = (deg * Math.PI) / 180;
        ctx.fillStyle = lbl === 'N' ? '#ff6958' : '#ffe59c';
        ctx.fillText(lbl, Math.sin(a) * size * 0.27, -Math.cos(a) * size * 0.27);
      }
      ctx.restore();
      ctx.fillStyle = '#fff8e2';
      ctx.beginPath();
      ctx.moveTo(c, 16);
      ctx.lineTo(c - 8, 30);
      ctx.lineTo(c + 8, 30);
      ctx.closePath();
      ctx.fill();
      tex.needsUpdate = true;
    }

    // ── Fuel Gauge ──
    {
      const { ctx, tex, size } = dials.fuel;
      const c = size * 0.5;
      drawDialBase(ctx, size, 'FUEL');
      const frac = Math.max(0, Math.min(1, state.fuel / 100));
      drawNeedle(ctx, c, -Math.PI * 0.65 + frac * Math.PI * 1.3, size * 0.33, frac < 0.22 ? '#ff5548' : '#4be08a', 4);
      tex.needsUpdate = true;
    }

    // ── Hull Gauge ──
    {
      const { ctx, tex, size } = dials.hull;
      const c = size * 0.5;
      drawDialBase(ctx, size, 'HULL');
      const frac = Math.max(0, Math.min(1, state.hull / 100));
      drawNeedle(ctx, c, -Math.PI * 0.65 + frac * Math.PI * 1.3, size * 0.33, frac < 0.35 ? '#ff5548' : '#58e3eb', 4);
      tex.needsUpdate = true;
    }
  }

  // Separate Kestrel M-4 exterior children from shared cockpit/anchors so any of the 6 fleet aircraft can swap cleanly!
  const sharedCockpitSet = new Set([
    coaming,
    windscreen,
    arch,
    glare,
    pilotGroup,
    cockpitPanel,
    cockpitGlow,
    leftTipAnchor,
    rightTipAnchor,
  ]);
  const kestrelExterior = new THREE.Group();
  kestrelExterior.name = 'KestrelExterior';
  for (const ch of [...root.children]) {
    if (!sharedCockpitSet.has(ch)) kestrelExterior.add(ch);
  }
  root.add(kestrelExterior);

  const variantExteriors = new Map();
  let activeAircraftId = 'kestrel';
  let activeVariant = null;

  function setAircraftId(id) {
    const spec = getAircraftSpec(id);
    activeAircraftId = spec.id;
    paintPlaque(spec);

    kestrelExterior.visible = activeAircraftId === 'kestrel';
    for (const v of variantExteriors.values()) v.group.visible = false;

    if (activeAircraftId === 'kestrel') {
      activeVariant = null;
      leftTipAnchor.position.set(-5.7, 2.56, -0.18);
      rightTipAnchor.position.set(5.7, 2.56, -0.18);
    } else {
      let v = variantExteriors.get(activeAircraftId);
      if (!v) {
        v = buildVariantExterior(activeAircraftId, { blurTex });
        variantExteriors.set(activeAircraftId, v);
        root.add(v.group);
      }
      activeVariant = v;
      v.group.visible = true;
      leftTipAnchor.position.copy(v.tipL);
      rightTipAnchor.position.copy(v.tipR);
    }
    return spec;
  }

  return {
    group: root,
    pilotGroup,
    leftTipAnchor,
    rightTipAnchor,
    setAircraftId,
    getAircraftId: () => activeAircraftId,
    update(state, timeSec, cameraMode, forceDialRefresh = false) {
      // Orientation uses YXZ order: heading yaw, pitch nose, banking roll
      root.position.set(state.x, state.y, state.z);
      root.rotation.set(state.pitch, state.yaw, state.roll, 'YXZ');

      // Spinning propeller + dynamic blur opacity (engine sputters below 40% hull)
      const sputter = state.hull < 40 ? (Math.sin(timeSec * 29.0) > 0.25 ? 1.0 : 0.35) : 1.0;
      const rpm = (14 + state.throttle * 34 + (state.boosting ? 18 : 0)) * sputter;
      const blurOp = Math.min(0.88, (0.30 + state.throttle * 0.55) * (0.7 + 0.3 * sputter));

      if (activeVariant) {
        // Hide variant exterior nose when inside cockpit view so brass 6-dial dash & windscreen stay 100% clear!
        activeVariant.group.visible = cameraMode !== 'cockpit';
        kestrelExterior.visible = cameraMode === 'cockpit';
        for (const p of activeVariant.props) {
          p.group.rotation.z += rpm * 0.05;
          p.disc.material.opacity = blurOp;
        }
        if (activeVariant.leftAileron) activeVariant.leftAileron.rotation.x = state.rollInput * 0.42;
        if (activeVariant.rightAileron) activeVariant.rightAileron.rotation.x = -state.rollInput * 0.42;
        if (activeVariant.elevator) activeVariant.elevator.rotation.x = -state.pitchInput * 0.40;
        for (const r of activeVariant.rudders) r.rotation.y = state.yawInput * 0.42;
        const cratesLeft = state.cargoCount ?? 6;
        for (let i = 0; i < activeVariant.cargoCrates.length; i++) {
          activeVariant.cargoCrates[i].visible = i < cratesLeft;
        }
      } else {
        kestrelExterior.visible = true;
      }

      propGroup.rotation.z += rpm * 0.045;
      blurDisc.material.opacity = blurOp;

      // Under-belly mail cargo rack visibility synced 1-by-1 to remaining crates (0..6)
      const cratesLeft = state.cargoCount ?? 6;
      for (let i = 0; i < cargoCrates.length; i++) {
        cargoCrates[i].visible = i < cratesLeft;
      }

      // Control surface deflections match pilot input
      leftAileron.rotation.x = state.rollInput * 0.42;
      rightAileron.rotation.x = -state.rollInput * 0.42;
      elevator.rotation.x = -state.pitchInput * 0.44;
      rudder.rotation.y = state.yawInput * 0.42;

      // Hide pilot silhouette & leather coaming when inside cockpit camera or closed-canopy variant
      pilotGroup.visible = cameraMode !== 'cockpit' && !activeVariant;
      coaming.visible = cameraMode !== 'cockpit' && !activeVariant;
      windscreen.visible = cameraMode === 'cockpit' || !activeVariant;
      arch.visible = cameraMode === 'cockpit' || !activeVariant;
      glare.visible = cameraMode === 'cockpit' || !activeVariant;
      cockpitPanel.visible = cameraMode === 'cockpit' || !activeVariant;
      if (pilotGroup.visible) {
        headGroup.rotation.y = -state.roll * 0.35;
        for (let i = 0; i < scarfSegs.length; i++) {
          scarfSegs[i].position.x = 0.12 + Math.sin(timeSec * 14 + i * 1.1) * (0.04 + i * 0.03);
          scarfSegs[i].position.y = 0.34 + Math.cos(timeSec * 11 + i * 0.9) * 0.03;
        }
      }

      // Physical cockpit throttle & control stick movement
      throttlePivot.rotation.x = 0.35 - state.throttle * 0.95;
      stickPivot.rotation.x = state.pitchInput * 0.32;
      stickPivot.rotation.z = -state.rollInput * 0.36;

      // Indicator jewel lamps
      lampStall.material.color.set(state.stallWarning || state.lowAltWarning ? '#ff4638' : '#3a1410');
      lampBoost.material.color.set(state.boosting || state.boostTimer > 0 ? '#ffd857' : '#382a0e');
      lampFuel.material.color.set(state.fuel < 25 ? '#ffaa38' : '#34e07c');

      // Throttle canvas dial redraws smoothly for SwiftShader performance (always refresh on forced shots)
      const frameSlot = Math.floor(timeSec * 15);
      if (forceDialRefresh || frameSlot !== lastDialFrame) {
        lastDialFrame = frameSlot;
        updateDials(state);
      }
    },
  };
}
