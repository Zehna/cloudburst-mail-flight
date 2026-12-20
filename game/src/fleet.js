/**
 * Cloudburst Mail v8 — World Fleet Hangar (6 Distinct Playable Aircraft Profiles & 3D Airframes).
 * Every aircraft drives real aerodynamics in physics.js (maxSpeedKt, stallKt, climbMult, rollMult,
 * cargoSlots, fuelCap, crosswindResist, amphibious) and renders a distinct multi-tier silhouette
 * with animated propellers, control surfaces, under-belly cargo rack, and dynamic cockpit plaque.
 */
import * as THREE from '../vendor/three.module.min.js';

export const AIRCRAFT_CATALOG = [
  {
    id: 'kestrel',
    code: 'KM-04',
    name: 'Kestrel M-4',
    role: 'Amphibious Float Biplane',
    short: '167 kt · 6 Crates · Sea & RWY',
    maxSpeedKt: 167,
    boostSpeedKt: 198,
    stallKt: 44,
    climbMult: 1.0,
    rollMult: 1.0,
    crosswindResist: 0.25,
    cargoSlots: 6,
    fuelCap: 100,
    amphibious: true,
    accent: '#d93f2b',
    plaqueSub: 'MAIL SERVICE · NO. 42',
  },
  {
    id: 'swallow',
    code: 'SW-02',
    name: 'Swallow S-2',
    role: 'Express Slalom Monoplane',
    short: '178 kt · +38% Roll · Agile',
    maxSpeedKt: 178,
    boostSpeedKt: 210,
    stallKt: 48,
    climbMult: 1.14,
    rollMult: 1.38,
    crosswindResist: 0.30,
    cargoSlots: 4,
    fuelCap: 92,
    amphibious: false,
    accent: '#2466b8',
    plaqueSub: 'EXPRESS RACER · NO. 02',
  },
  {
    id: 'albatross',
    code: 'AL-09',
    name: 'Albatross C-9',
    role: 'Heavy Twin-Prop Flying Boat',
    short: '152 kt · 10 Crates · 145% Fuel',
    maxSpeedKt: 152,
    boostSpeedKt: 178,
    stallKt: 40,
    climbMult: 0.90,
    rollMult: 0.82,
    crosswindResist: 0.45,
    cargoSlots: 10,
    fuelCap: 145,
    amphibious: true,
    accent: '#1f8a88',
    plaqueSub: 'HEAVY FREIGHT · NO. 09',
  },
  {
    id: 'shinden',
    code: 'SH-07',
    name: 'Shinden-K7',
    role: 'Canard Pusher-Prop Interceptor',
    short: '186 kt · +42% Roll · Canard',
    maxSpeedKt: 186,
    boostSpeedKt: 222,
    stallKt: 52,
    climbMult: 1.22,
    rollMult: 1.42,
    crosswindResist: 0.35,
    cargoSlots: 4,
    fuelCap: 88,
    amphibious: false,
    accent: '#cf3428',
    plaqueSub: 'KYOTO EXPRESS · NO. 07',
  },
  {
    id: 'mirage',
    code: 'MR-36',
    name: 'Mirage-36',
    role: 'French Twin-Boom Storm Courier',
    short: '174 kt · Storm-Stable · Twin',
    maxSpeedKt: 174,
    boostSpeedKt: 204,
    stallKt: 45,
    climbMult: 1.10,
    rollMult: 1.18,
    crosswindResist: 0.62,
    cargoSlots: 6,
    fuelCap: 115,
    amphibious: false,
    accent: '#284d8f',
    plaqueSub: 'AEROPOSTALE · NO. 36',
  },
  {
    id: 'zephyr',
    code: 'ZX-01',
    name: 'Zephyr-X1',
    role: 'STOL Bush Floatplane',
    short: '156 kt · 32 kt Stall · 7 Crates',
    maxSpeedKt: 156,
    boostSpeedKt: 184,
    stallKt: 32,
    climbMult: 1.25,
    rollMult: 1.12,
    crosswindResist: 0.40,
    cargoSlots: 7,
    fuelCap: 110,
    amphibious: true,
    accent: '#d98a26',
    plaqueSub: 'FJORD STOL · NO. 01',
  },
];

export function getAircraftSpec(id) {
  return AIRCRAFT_CATALOG.find((a) => a.id === id) || AIRCRAFT_CATALOG[0];
}

function createSculptedWingGeometry(span, chord, thickness) {
  const s = new THREE.Shape();
  s.moveTo(-chord * 0.5, 0);
  s.quadraticCurveTo(-chord * 0.25, thickness * 0.72, chord * 0.08, thickness * 0.52);
  s.quadraticCurveTo(chord * 0.36, thickness * 0.22, chord * 0.5, 0);
  s.quadraticCurveTo(chord * 0.15, -thickness * 0.18, -chord * 0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: span,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  g.translate(0, 0, -span * 0.5);
  g.rotateY(Math.PI * 0.5);
  return g;
}

function makePropellerAssembly(bladeLen, bladeMat, hubMat, blurMat) {
  const g = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 12), hubMat);
  hub.rotation.x = -Math.PI * 0.5;
  hub.position.z = -0.18;
  g.add(hub);

  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, bladeLen, 0.04), bladeMat);
    blade.rotation.z = (i / 3) * Math.PI * 2;
    blade.position.set(
      -Math.sin(blade.rotation.z) * (bladeLen * 0.48),
      Math.cos(blade.rotation.z) * (bladeLen * 0.48),
      0
    );
    g.add(blade);
  }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(bladeLen * 0.96, 20), blurMat);
  disc.position.z = 0.02;
  g.add(disc);
  return { group: g, disc };
}

function makeBellyCrateRack(maxSlots, yPos, zPos, matBrass) {
  const rack = new THREE.Group();
  rack.position.set(0, yPos, zPos);
  const crateMat = new THREE.MeshStandardMaterial({ color: '#b57b42', roughness: 0.84, metalness: 0.04 });
  const strapMat = new THREE.MeshStandardMaterial({ color: '#4d331d', roughness: 0.90 });
  const visibleSlots = Math.min(8, maxSlots);
  const crates = [];
  for (let i = 0; i < visibleSlots; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cg = new THREE.Group();
    cg.position.set(col === 0 ? -0.32 : 0.32, 0, -0.58 + row * 0.40);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.34), crateMat);
    box.castShadow = true;
    cg.add(box);
    cg.add(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.36), strapMat));
    rack.add(cg);
    crates.push(cg);
  }
  for (const rx of [-0.60, 0.60]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.75), matBrass);
    rail.position.set(rx, 0.20, 0);
    rack.add(rail);
  }
  return { rack, crates };
}

/**
 * Construct distinctive exterior 3D airframe for non-Kestrel fleet variants
 * (Swallow S-2, Albatross C-9, Shinden-K7, Mirage-36, Zephyr-X1).
 * Returns { group, props[], leftAileron, rightAileron, elevator, rudders[], cargoCrates[], tipL, tipR }.
 */
export function buildVariantExterior(id, shared) {
  const g = new THREE.Group();
  g.name = `Variant_${id}`;

  const matCream = new THREE.MeshStandardMaterial({ color: '#f5ebd6', roughness: 0.42, metalness: 0.16, envMapIntensity: 0.72 });
  const matPrimary = new THREE.MeshStandardMaterial({
    color: getAircraftSpec(id).accent,
    roughness: 0.34,
    metalness: 0.26,
    envMapIntensity: 0.85,
  });
  const matGold = new THREE.MeshStandardMaterial({ color: '#e6b84c', roughness: 0.26, metalness: 0.82, envMapIntensity: 1.0 });
  const matDark = new THREE.MeshStandardMaterial({ color: '#27303c', roughness: 0.45, metalness: 0.58, envMapIntensity: 0.75 });
  const matCanopy = new THREE.MeshPhysicalMaterial({
    color: '#bde6fa',
    roughness: 0.10,
    metalness: 0.08,
    transmission: 0.35,
    transparent: true,
    opacity: 0.72,
    envMapIntensity: 1.15,
  });
  const matBlur = new THREE.MeshBasicMaterial({
    map: shared.blurTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const props = [];
  const rudders = [];
  let leftAileron;
  let rightAileron;
  let elevator;
  let tipL = new THREE.Vector3(-5.8, 0.5, 0.0);
  let tipR = new THREE.Vector3(5.8, 0.5, 0.0);
  let cargoRackY = -0.78;

  if (id === 'swallow') {
    // ── Swallow S-2: Sleek Cobalt-and-Gold Racing Monoplane with Wheel Pants ──
    const fusePts = [
      new THREE.Vector2(0.05, -3.45),
      new THREE.Vector2(0.48, -2.55),
      new THREE.Vector2(0.58, -0.5),
      new THREE.Vector2(0.52, 1.4),
      new THREE.Vector2(0.24, 3.65),
      new THREE.Vector2(0.06, 4.15),
    ];
    const fuseG = new THREE.LatheGeometry(fusePts, 16);
    fuseG.rotateX(Math.PI * 0.5);
    const fuse = new THREE.Mesh(fuseG, matPrimary);
    fuse.castShadow = true;
    g.add(fuse);

    // Racing gold lightning stripe along fuselage sides
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 4.8), matGold);
    stripe.position.set(0, 0.05, -0.35);
    g.add(stripe);

    // Swept low gull-wing monoplane
    const wing = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.19, 1.85), matCream);
    wing.position.set(0, -0.14, -0.65);
    wing.castShadow = true;
    g.add(wing);
    for (const s of [-1, 1]) {
      const tipBand = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.21, 1.88), matPrimary);
      tipBand.position.set(s * 4.65, -0.14, -0.65);
      g.add(tipBand);
    }
    leftAileron = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.09, 0.42), matGold);
    leftAileron.position.set(-3.6, -0.14, 0.35);
    rightAileron = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.09, 0.42), matGold);
    rightAileron.position.set(3.6, -0.14, 0.35);
    g.add(leftAileron, rightAileron);

    // Bubble racing canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 8), matCanopy);
    canopy.scale.set(0.95, 0.78, 2.2);
    canopy.position.set(0, 0.55, 0.2);
    g.add(canopy);

    // Tailplane + vertical fin + rudder
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.11, 0.95), matCream);
    hStab.position.set(0, 0.12, 3.35);
    g.add(hStab);
    elevator = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.42), matPrimary);
    elevator.position.set(0, 0.12, 3.92);
    g.add(elevator);

    const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.55, 1.2), matPrimary);
    vFin.position.set(0, 0.85, 3.35);
    g.add(vFin);
    const rud = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.45, 0.55), matGold);
    rud.position.set(0, 0.85, 4.08);
    g.add(rud);
    rudders.push(rud);

    // Streamlined wheel pants
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.25, 6), matDark);
      leg.position.set(s * 1.15, -0.78, -0.95);
      leg.rotation.z = -s * 0.25;
      g.add(leg);
      const spat = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), matPrimary);
      spat.scale.set(0.65, 0.72, 2.1);
      spat.position.set(s * 1.32, -1.35, -0.95);
      g.add(spat);
    }

    const p = makePropellerAssembly(1.18, matDark, matGold, matBlur);
    p.group.position.set(0, 0, -3.55);
    g.add(p.group);
    props.push(p);
    tipL.set(-5.3, -0.12, -0.65);
    tipR.set(5.3, -0.12, -0.65);
    cargoRackY = -0.68;
  } else if (id === 'albatross') {
    // ── Albatross C-9: Grand Twin-Engine Amphibious Flying Boat (10-crate carrier) ──
    const hullPts = [
      new THREE.Vector2(0.06, -4.4),
      new THREE.Vector2(0.75, -3.1),
      new THREE.Vector2(0.95, -0.4),
      new THREE.Vector2(0.86, 1.9),
      new THREE.Vector2(0.42, 4.4),
      new THREE.Vector2(0.10, 5.0),
    ];
    const hullG = new THREE.LatheGeometry(hullPts, 14);
    hullG.rotateX(Math.PI * 0.5);
    hullG.scale(1.0, 1.15, 1.0);
    const hull = new THREE.Mesh(hullG, matCream);
    hull.castShadow = true;
    g.add(hull);

    // Teal maritime boat chine keel + bow anchor stripe
    const keel = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.58, 6.2), matPrimary);
    keel.position.set(0, -0.62, -0.65);
    g.add(keel);

    // High parasol sculpted airfoil cargo wing + wingtip nav lights + twin stabilizing pontoons
    const wing = new THREE.Mesh(createSculptedWingGeometry(14.6, 2.35, 0.34), matCream);
    wing.position.set(0, 1.48, -0.65);
    wing.castShadow = true;
    g.add(wing);
    const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.06, 0.52), matPrimary);
    wingStripe.position.set(0, 1.66, -1.22);
    g.add(wingStripe);

    const portNav = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff3b30' }));
    portNav.position.set(-7.35, 1.52, -0.65);
    const stbdNav = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: '#38e86d' }));
    stbdNav.position.set(7.35, 1.52, -0.65);
    g.add(portNav, stbdNav);

    leftAileron = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.09, 0.44), matPrimary);
    leftAileron.position.set(-5.2, 1.48, 0.62);
    rightAileron = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.09, 0.44), matPrimary);
    rightAileron.position.set(5.2, 1.48, 0.62);
    g.add(leftAileron, rightAileron);

    // Sculpted cockpit greenhouse frame + twin engine nacelles + exhaust stubs
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.68, 1.95), matCanopy);
    bridge.position.set(0, 0.94, -1.25);
    const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 2.02), matPrimary);
    bridgeRoof.position.set(0, 1.30, -1.25);
    g.add(bridge, bridgeRoof);

    for (const s of [-1, 1]) {
      const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 2.2, 12), matPrimary);
      nac.rotation.x = Math.PI * 0.5;
      nac.position.set(s * 2.65, 1.42, -1.45);
      nac.castShadow = true;
      g.add(nac);
      const p = makePropellerAssembly(1.08, matDark, matGold, matBlur);
      p.group.position.set(s * 2.65, 1.42, -2.62);
      g.add(p.group);
      props.push(p);

      // Wingtip float pontoons
      const wFloat = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.8, 6, 10), matCream);
      wFloat.rotation.x = Math.PI * 0.5;
      wFloat.position.set(s * 6.2, -0.25, -0.65);
      g.add(wFloat);
      const fStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.65, 6), matDark);
      fStrut.position.set(s * 6.2, 0.62, -0.65);
      g.add(fStrut);
    }

    // Cruciform high tail
    const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 1.65), matPrimary);
    vFin.position.set(0, 1.35, 4.15);
    g.add(vFin);
    const rud = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.65), matCream);
    rud.position.set(0, 1.35, 5.15);
    g.add(rud);
    rudders.push(rud);

    const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 1.15), matCream);
    hStab.position.set(0, 1.42, 4.25);
    g.add(hStab);
    elevator = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.10, 0.45), matPrimary);
    elevator.position.set(0, 1.42, 4.95);
    g.add(elevator);

    tipL.set(-7.3, 1.5, -0.65);
    tipR.set(7.3, 1.5, -0.65);
    cargoRackY = -1.18;
  } else if (id === 'shinden') {
    // ── Shinden-K7: Iconic Japanese Canard Pusher-Prop Express Interceptor ──
    const fusePts = [
      new THREE.Vector2(0.05, -3.75),
      new THREE.Vector2(0.38, -2.5),
      new THREE.Vector2(0.56, -0.2),
      new THREE.Vector2(0.62, 1.7),
      new THREE.Vector2(0.45, 3.05),
      new THREE.Vector2(0.26, 3.35),
    ];
    const fuseG = new THREE.LatheGeometry(fusePts, 16);
    fuseG.rotateX(Math.PI * 0.5);
    const fuse = new THREE.Mesh(fuseG, matCream);
    fuse.castShadow = true;
    g.add(fuse);

    // Forward swept canard foreplanes at nose
    const canard = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.11, 0.68), matPrimary);
    canard.position.set(0, 0.08, -2.65);
    g.add(canard);
    elevator = canard;

    // Rear swept delta-like main wing with twin mid-wing vertical stabilizers
    for (const s of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.17, 1.95), matCream);
      panel.position.set(s * 2.85, -0.12, 1.25);
      panel.rotation.y = s * 0.24;
      panel.castShadow = true;
      g.add(panel);

      // Crimson hinomaru-inspired wing accent band
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.19, 1.98), matPrimary);
      band.position.set(s * 4.3, -0.12, 1.62);
      band.rotation.y = s * 0.24;
      g.add(band);

      // Mid-wing vertical fin + twin rudders
      const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.55, 1.25), matPrimary);
      vFin.position.set(s * 2.65, 0.62, 1.85);
      g.add(vFin);
      const rud = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.45, 0.48), matCream);
      rud.position.set(s * 2.65, 0.62, 2.62);
      g.add(rud);
      rudders.push(rud);
    }
    leftAileron = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 0.40), matPrimary);
    leftAileron.position.set(-4.0, -0.12, 2.35);
    rightAileron = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 0.40), matPrimary);
    rightAileron.position.set(4.0, -0.12, 2.35);
    g.add(leftAileron, rightAileron);

    // Teardrop canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 8), matCanopy);
    canopy.scale.set(0.92, 0.78, 2.25);
    canopy.position.set(0, 0.55, -0.35);
    g.add(canopy);

    // Rear pusher 6-blade-style spinner assembly behind fuselage!
    const p = makePropellerAssembly(1.18, matDark, matPrimary, matBlur);
    p.group.position.set(0, 0, 3.55);
    p.group.rotation.y = Math.PI;
    g.add(p.group);
    props.push(p);

    tipL.set(-5.45, -0.1, 1.85);
    tipR.set(5.45, -0.1, 1.85);
    cargoRackY = -0.72;
  } else if (id === 'mirage') {
    // ── Mirage-36: French Twin-Boom Storm-Stable Aéropostale Courier ──
    // Central streamlined mail nacelle pod
    const podPts = [
      new THREE.Vector2(0.06, -3.15),
      new THREE.Vector2(0.55, -2.05),
      new THREE.Vector2(0.68, -0.2),
      new THREE.Vector2(0.58, 1.35),
      new THREE.Vector2(0.14, 2.25),
    ];
    const podG = new THREE.LatheGeometry(podPts, 14);
    podG.rotateX(Math.PI * 0.5);
    const pod = new THREE.Mesh(podG, matCream);
    pod.castShadow = true;
    g.add(pod);

    // Tricolor French Aeropostale stripe on nacelle nose
    const blueBand = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 2.6), matPrimary);
    blueBand.position.set(0, 0.08, -0.65);
    const redBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.10, 2.6),
      new THREE.MeshStandardMaterial({ color: '#d43a2a', roughness: 0.36 })
    );
    redBand.position.set(0, -0.05, -0.65);
    g.add(blueBand, redBand);

    // Sculpted high-aspect airfoil storm wing + French Aeropostale wingtip trim & nav lights
    const wing = new THREE.Mesh(createSculptedWingGeometry(12.8, 1.88, 0.26), matCream);
    wing.position.set(0, 0.15, -0.45);
    wing.castShadow = true;
    g.add(wing);
    for (const s of [-1, 1]) {
      const tipTrim = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.72), matPrimary);
      tipTrim.position.set(s * 5.75, 0.16, -0.45);
      g.add(tipTrim);
    }
    const mPort = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff3b30' }));
    mPort.position.set(-6.45, 0.18, -0.45);
    const mStbd = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), new THREE.MeshBasicMaterial({ color: '#38e86d' }));
    mStbd.position.set(6.45, 0.18, -0.45);
    g.add(mPort, mStbd);

    leftAileron = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.40), matPrimary);
    leftAileron.position.set(-4.4, 0.15, 0.56);
    rightAileron = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.40), matPrimary);
    rightAileron.position.set(4.4, 0.15, 0.56);
    g.add(leftAileron, rightAileron);

    // Sculpted tapered twin engine booms + swept twin vertical fins + dorsal fillets!
    for (const s of [-1, 1]) {
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 6.2, 12), matCream);
      boom.rotation.x = Math.PI * 0.5;
      boom.position.set(s * 2.15, 0.12, 1.45);
      boom.castShadow = true;
      g.add(boom);

      const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.40, 1.35, 14), matPrimary);
      cowl.rotation.x = Math.PI * 0.5;
      cowl.position.set(s * 2.15, 0.12, -1.75);
      const cowlRing = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.06, 8, 16), matGold);
      cowlRing.position.set(s * 2.15, 0.12, -2.36);
      g.add(cowl, cowlRing);

      const p = makePropellerAssembly(0.96, matDark, matGold, matBlur);
      p.group.position.set(s * 2.15, 0.12, -2.48);
      g.add(p.group);
      props.push(p);

      // Swept vertical fin using ExtrudeGeometry (not boxy plank!)
      const finS = new THREE.Shape();
      finS.moveTo(0, 0); finS.lineTo(1.5, 0); finS.lineTo(1.3, 1.72); finS.lineTo(0.45, 1.72); finS.closePath();
      const finG = new THREE.ExtrudeGeometry(finS, { depth: 0.10, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
      finG.translate(-0.75, 0, -0.05);
      finG.rotateY(-Math.PI * 0.5);
      const vFin = new THREE.Mesh(finG, matPrimary);
      vFin.position.set(s * 2.15, 0.10, 3.85);
      g.add(vFin);

      const rud = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.56, 0.44), matCream);
      rud.position.set(s * 2.15, 0.92, 4.82);
      g.add(rud);
      rudders.push(rud);
    }

    // Sculpted airfoil horizontal stabilizer spanning between twin booms
    const hStab = new THREE.Mesh(createSculptedWingGeometry(4.4, 0.98, 0.14), matCream);
    hStab.position.set(0, 0.48, 4.15);
    g.add(hStab);
    elevator = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.08, 0.38), matPrimary);
    elevator.position.set(0, 0.48, 4.74);
    g.add(elevator);

    // Panoramic nose canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 8), matCanopy);
    canopy.scale.set(1.0, 0.76, 1.9);
    canopy.position.set(0, 0.56, -0.45);
    g.add(canopy);

    tipL.set(-6.4, 0.15, -0.45);
    tipR.set(6.4, 0.15, -0.45);
    cargoRackY = -0.82;
  } else {
    // ── Zephyr-X1: High-Wing STOL Alpine Bush Amphibian with Oversized Floats ──
    const fuse = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.22, 4.6), matPrimary);
    fuse.position.set(0, 0.1, -0.2);
    fuse.castShadow = true;
    g.add(fuse);
    const tailBoom = new THREE.Mesh(new THREE.ConeGeometry(0.62, 3.8, 8), matCream);
    tailBoom.rotation.x = Math.PI * 0.5;
    tailBoom.position.set(0, 0.16, 3.7);
    g.add(tailBoom);

    // High-lift STOL wing with diagonal V-struts
    const wing = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.22, 1.95), matCream);
    wing.position.set(0, 1.15, -0.55);
    wing.castShadow = true;
    g.add(wing);
    leftAileron = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.44), matPrimary);
    leftAileron.position.set(-4.4, 1.15, 0.52);
    rightAileron = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.44), matPrimary);
    rightAileron.position.set(4.4, 1.15, 0.52);
    g.add(leftAileron, rightAileron);

    for (const s of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 6), matDark);
      strut.position.set(s * 1.65, 0.42, -0.55);
      strut.rotation.z = s * 0.88;
      g.add(strut);

      // Rugged twin alpine amphibious floats
      const pontoon = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 3.6, 6, 10), matCream);
      pontoon.rotation.x = Math.PI * 0.5;
      pontoon.position.set(s * 1.55, -1.52, -0.45);
      pontoon.castShadow = true;
      g.add(pontoon);
      const fStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.65, 6), matDark);
      fStrut.position.set(s * 1.05, -0.78, -0.45);
      fStrut.rotation.z = -s * 0.42;
      g.add(fStrut);
    }

    const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 1.2), matPrimary);
    vFin.position.set(0, 1.02, 4.15);
    g.add(vFin);
    const rud = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.55, 0.52), matCream);
    rud.position.set(0, 1.02, 4.88);
    g.add(rud);
    rudders.push(rud);

    const hStab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 0.95), matCream);
    hStab.position.set(0, 0.35, 4.15);
    g.add(hStab);
    elevator = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.42), matPrimary);
    elevator.position.set(0, 0.35, 4.72);
    g.add(elevator);

    const p = makePropellerAssembly(1.15, matDark, matGold, matBlur);
    p.group.position.set(0, 0.1, -2.65);
    g.add(p.group);
    props.push(p);

    tipL.set(-6.1, 1.15, -0.55);
    tipR.set(6.1, 1.15, -0.55);
    cargoRackY = -0.92;
  }

  const rackObj = makeBellyCrateRack(getAircraftSpec(id).cargoSlots, cargoRackY, -0.45, matGold);
  g.add(rackObj.rack);

  return {
    group: g,
    props,
    leftAileron,
    rightAileron,
    elevator,
    rudders,
    cargoCrates: rackObj.crates,
    tipL,
    tipR,
  };
}
