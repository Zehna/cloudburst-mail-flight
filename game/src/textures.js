/**
 * Procedural CanvasTexture PBR albedo + bump generators for Cloudburst Mail (v5).
 * Enforces PBR color-space contract: SRGBColorSpace for color maps, NoColorSpace for bump/data maps.
 * Zero external image requests — everything is synthesized deterministically offline.
 */
import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, isColor = true, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function detRand(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Vermilion & cream riveted biplane fuselage livery with racing stripes and "07" mail emblem.
 */
export function createFuselageTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#fff7e6');
  grad.addColorStop(0.5, '#f2e4c7');
  grad.addColorStop(1, '#d9c5a0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle brushed aluminum grain
  for (let i = 0; i < 900; i++) {
    const x = detRand(i * 3) * 512;
    const y = detRand(i * 3 + 1) * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(60,40,20,0.05)';
    ctx.fillRect(x, y, 22, 1.5);
  }

  // Vermilion upper cowl & side racing stripe
  ctx.fillStyle = '#d93f2b';
  ctx.fillRect(0, 0, 512, 68);
  ctx.fillRect(0, 114, 512, 34);

  // Gold pinstripe accent
  ctx.fillStyle = '#f3b73c';
  ctx.fillRect(0, 68, 512, 6);
  ctx.fillRect(0, 108, 512, 6);
  ctx.fillRect(0, 148, 512, 5);

  // Panel seams & rivets
  ctx.strokeStyle = 'rgba(40, 28, 18, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 32; x < 512; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
    ctx.fillStyle = 'rgba(40, 28, 18, 0.34)';
    for (let y = 12; y < 256; y += 20) {
      ctx.beginPath();
      ctx.arc(x - 4, y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Painted "07" courier badge
  ctx.fillStyle = '#183454';
  ctx.beginPath();
  ctx.arc(280, 196, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f3b73c';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#fff6df';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('07', 280, 198);

  const tex = finalizeTexture(c, true, 1, 1);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * Fuselage recessed panel seams & rivet dimple height map (NoColorSpace).
 */
export function createFuselageBumpTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#383838';
  ctx.lineWidth = 2.5;
  for (let x = 32; x < 512; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
    for (let y = 12; y < 256; y += 20) {
      ctx.fillStyle = '#d4d4d4';
      ctx.beginPath();
      ctx.arc(x - 4, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Horizontal stringer seams
  ctx.strokeStyle = '#505050';
  ctx.lineWidth = 2;
  for (const y of [68, 114, 152]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  const tex = finalizeTexture(c, false, 1, 1);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * Ribbed cream-and-vermilion canvas wing texture with gold tips and mail roundel.
 */
export function createWingTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f8ecd4';
  ctx.fillRect(0, 0, 512, 256);

  for (let x = 0; x < 512; x += 24) {
    const g = ctx.createLinearGradient(x, 0, x + 24, 0);
    g.addColorStop(0, 'rgba(130, 96, 58, 0.16)');
    g.addColorStop(0.5, 'rgba(255, 252, 244, 0.18)');
    g.addColorStop(1, 'rgba(130, 96, 58, 0.16)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 24, 256);
  }

  ctx.fillStyle = '#dc412d';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillRect(0, 0, 56, 256);
  ctx.fillRect(456, 0, 56, 256);

  ctx.fillStyle = '#f2b840';
  ctx.fillRect(0, 34, 512, 8);
  ctx.fillRect(56, 0, 10, 256);
  ctx.fillRect(446, 0, 10, 256);

  for (const cx of [126, 386]) {
    ctx.fillStyle = '#183454';
    ctx.beginPath();
    ctx.arc(cx, 140, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2b840';
    ctx.beginPath();
    ctx.arc(cx, 140, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc412d';
    ctx.beginPath();
    ctx.arc(cx, 140, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, true, 1, 1);
}

/**
 * Doped-linen wing rib bump map (NoColorSpace).
 */
export function createWingBumpTexture() {
  const c = makeCanvas(256, 128);
  const ctx = c.getContext('2d');
  for (let x = 0; x < 256; x += 12) {
    const g = ctx.createLinearGradient(x, 0, x + 12, 0);
    g.addColorStop(0, '#5a5a5a');
    g.addColorStop(0.5, '#b8b8b8');
    g.addColorStop(1, '#5a5a5a');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 12, 128);
  }
  return finalizeTexture(c, false, 1, 1);
}

/**
 * Terrain painterly mottled ground/grass grain albedo + bump maps (RepeatWrapping).
 */
export function createTerrainGrainTextures() {
  const colC = makeCanvas(256, 256);
  const cCtx = colC.getContext('2d');
  cCtx.fillStyle = '#e8e8e2';
  cCtx.fillRect(0, 0, 256, 256);

  const bmpC = makeCanvas(256, 256);
  const bCtx = bmpC.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  // Painterly dabs & fine grass/soil speckle (modulated smoothly over vertex colors)
  for (let i = 0; i < 3200; i++) {
    const x = detRand(i * 4) * 256;
    const y = detRand(i * 4 + 1) * 256;
    const r = 1.5 + detRand(i * 4 + 2) * 5.5;
    const bright = detRand(i * 4 + 3) > 0.48;
    cCtx.fillStyle = bright ? 'rgba(255, 255, 242, 0.14)' : 'rgba(90, 102, 76, 0.14)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = bright ? 'rgba(215, 215, 215, 0.28)' : 'rgba(42, 42, 42, 0.28)';
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }
  // Subtle directional meadow strokes
  cCtx.strokeStyle = 'rgba(255, 250, 224, 0.12)';
  cCtx.lineWidth = 1.4;
  for (let i = 0; i < 520; i++) {
    const x = detRand(i * 5 + 9) * 256;
    const y = detRand(i * 5 + 10) * 256;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + 4, y - 7);
    cCtx.stroke();
  }

  return {
    map: finalizeTexture(colC, true, 12, 12),
    bumpMap: finalizeTexture(bmpC, false, 12, 12),
  };
}

/**
 * Horizontal layered volcanic/limestone cliff strata albedo + sharp bump map.
 */
export function createCliffStrataTextures() {
  const colC = makeCanvas(256, 256);
  const cCtx = colC.getContext('2d');
  const bmpC = makeCanvas(256, 256);
  const bCtx = bmpC.getContext('2d');

  const bands = ['#9b7657', '#b88c63', '#7f624c', '#c9a176', '#896b54', '#a87d58', '#6f5646', '#bf956a'];
  const bh = 256 / bands.length;
  bands.forEach((hex, idx) => {
    cCtx.fillStyle = hex;
    cCtx.fillRect(0, idx * bh, 256, bh + 1);
    const v = 90 + (idx % 3) * 35;
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(0, idx * bh, 256, bh + 1);

    // Dark fractured strata crease line
    cCtx.fillStyle = 'rgba(38, 26, 18, 0.42)';
    cCtx.fillRect(0, idx * bh + bh - 3, 256, 3);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, idx * bh + bh - 3, 256, 4);
  });

  // Angular rock facets & vertical joints
  for (let i = 0; i < 950; i++) {
    const x = detRand(i * 7 + 1) * 256;
    const y = detRand(i * 7 + 2) * 256;
    const w = 4 + detRand(i * 7 + 3) * 18;
    const h = 2 + detRand(i * 7 + 4) * 6;
    const hi = detRand(i * 7 + 5) > 0.5;
    cCtx.fillStyle = hi ? 'rgba(248, 228, 196, 0.16)' : 'rgba(42, 28, 18, 0.18)';
    cCtx.fillRect(x, y, w, h);
    bCtx.fillStyle = hi ? 'rgba(235, 235, 235, 0.35)' : 'rgba(28, 28, 28, 0.35)';
    bCtx.fillRect(x, y, w, h);
  }

  return {
    map: finalizeTexture(colC, true, 2, 2),
    bumpMap: finalizeTexture(bmpC, false, 2, 2),
  };
}

/**
 * Village architectural PBR textures: stucco plaster, ribbed terracotta tiles, & weathered pier timber.
 */
export function createVillageTextures() {
  // 1. Warm Mediterranean stucco plaster
  const stC = makeCanvas(256, 256);
  const stCtx = stC.getContext('2d');
  const stB = makeCanvas(256, 256);
  const stbCtx = stB.getContext('2d');
  stCtx.fillStyle = '#f3e7d2';
  stCtx.fillRect(0, 0, 256, 256);
  stbCtx.fillStyle = '#808080';
  stbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    const x = detRand(i * 3 + 11) * 256;
    const y = detRand(i * 3 + 12) * 256;
    const r = 1.2 + detRand(i * 3 + 13) * 3.5;
    stCtx.fillStyle = i % 2 === 0 ? 'rgba(255,252,244,0.18)' : 'rgba(150,126,96,0.12)';
    stCtx.fillRect(x, y, r, r);
    stbCtx.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.32)' : 'rgba(55,55,55,0.32)';
    stbCtx.fillRect(x, y, r, r);
  }

  // 2. Ribbed terracotta roof tiles
  const rfC = makeCanvas(256, 256);
  const rfCtx = rfC.getContext('2d');
  const rfB = makeCanvas(256, 256);
  const rfbCtx = rfB.getContext('2d');
  for (let y = 0; y < 256; y += 24) {
    for (let x = 0; x < 256; x += 20) {
      const shade = 0.88 + detRand(x * 13 + y * 7) * 0.24;
      rfCtx.fillStyle = `rgb(${Math.round(202 * shade)},${Math.round(88 * shade)},${Math.round(52 * shade)})`;
      rfCtx.fillRect(x, y, 19, 22);
      rfCtx.fillStyle = 'rgba(55, 22, 12, 0.35)';
      rfCtx.fillRect(x, y + 21, 20, 3);
      rfCtx.fillRect(x + 18, y, 2, 24);

      const g = rfbCtx.createLinearGradient(x, y, x + 20, y);
      g.addColorStop(0, '#363636');
      g.addColorStop(0.5, '#dcdcdc');
      g.addColorStop(1, '#363636');
      rfbCtx.fillStyle = g;
      rfbCtx.fillRect(x, y, 20, 22);
      rfbCtx.fillStyle = '#181818';
      rfbCtx.fillRect(x, y + 21, 20, 3);
    }
  }

  // 3. Weathered maritime timber planks
  const wdC = makeCanvas(256, 256);
  const wdCtx = wdC.getContext('2d');
  const wdB = makeCanvas(256, 256);
  const wdbCtx = wdB.getContext('2d');
  for (let y = 0; y < 256; y += 32) {
    const s = 0.85 + detRand(y * 19) * 0.28;
    wdCtx.fillStyle = `rgb(${Math.round(118 * s)},${Math.round(80 * s)},${Math.round(48 * s)})`;
    wdCtx.fillRect(0, y, 256, 30);
    wdCtx.fillStyle = '#382313';
    wdCtx.fillRect(0, y + 30, 256, 2);
    wdbCtx.fillStyle = '#909090';
    wdbCtx.fillRect(0, y, 256, 30);
    wdbCtx.fillStyle = '#202020';
    wdbCtx.fillRect(0, y + 30, 256, 2);
    for (let k = 0; k < 22; k++) {
      const gy = y + 3 + detRand(y * 3 + k) * 24;
      wdCtx.fillStyle = 'rgba(40,24,12,0.16)';
      wdCtx.fillRect(0, gy, 256, 1.3);
      wdbCtx.fillStyle = 'rgba(60,60,60,0.3)';
      wdbCtx.fillRect(0, gy, 256, 1.3);
    }
  }

  return {
    stuccoMap: finalizeTexture(stC, true, 2, 2),
    stuccoBump: finalizeTexture(stB, false, 2, 2),
    roofMap: finalizeTexture(rfC, true, 2, 2),
    roofBump: finalizeTexture(rfB, false, 2, 2),
    woodMap: finalizeTexture(wdC, true, 2, 2),
    woodBump: finalizeTexture(wdB, false, 2, 2),
  };
}

/**
 * Painted coral-asphalt cliffside runway texture with piano keys, "35"/"17", skid marks, cracks & dusty borders.
 */
export function createRunwayTexture() {
  const c = makeCanvas(512, 1024);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#434b54';
  ctx.fillRect(0, 0, 512, 1024);

  // Rich mineral asphalt aggregate speckle
  for (let i = 0; i < 8500; i++) {
    const x = (i * 197) % 512;
    const y = (i * 353) % 1024;
    const v = 54 + (i % 38);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle asphalt hairline weathering cracks
  ctx.strokeStyle = 'rgba(20, 24, 28, 0.36)';
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 24; k++) {
    let cx = 60 + detRand(k * 9) * 390;
    let cy = 60 + detRand(k * 9 + 1) * 900;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (detRand(k * 17 + s) - 0.5) * 26;
      cy += 12 + detRand(k * 17 + s + 5) * 18;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Sun-bleached dusty coral-gravel shoulders blending into grass
  const leftGrad = ctx.createLinearGradient(0, 0, 44, 0);
  leftGrad.addColorStop(0, '#8d8b65');
  leftGrad.addColorStop(0.55, '#a89675');
  leftGrad.addColorStop(1, 'rgba(168, 150, 117, 0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, 44, 1024);

  const rightGrad = ctx.createLinearGradient(512, 0, 468, 0);
  rightGrad.addColorStop(0, '#8d8b65');
  rightGrad.addColorStop(0.55, '#a89675');
  rightGrad.addColorStop(1, 'rgba(168, 150, 117, 0)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(468, 0, 44, 1024);

  // Crisp white runway edge lines
  ctx.fillStyle = '#f5f2e8';
  ctx.fillRect(42, 16, 10, 992);
  ctx.fillRect(460, 16, 10, 992);

  // Heavy rubber touchdown skid streaks at both ends
  for (const [sx, sy] of [[184, 140], [286, 140], [184, 650], [286, 650]]) {
    const sg = ctx.createLinearGradient(0, sy, 0, sy + 240);
    sg.addColorStop(0, 'rgba(14, 16, 20, 0.04)');
    sg.addColorStop(0.35, 'rgba(14, 16, 20, 0.44)');
    sg.addColorStop(0.75, 'rgba(14, 16, 20, 0.34)');
    sg.addColorStop(1, 'rgba(14, 16, 20, 0.04)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx, sy, 36, 240);
  }

  // Threshold piano keys
  ctx.fillStyle = '#faf6ea';
  for (const baseY of [28, 926]) {
    for (let i = 0; i < 6; i++) {
      const px = 72 + i * 62;
      if (i === 3) continue;
      ctx.fillRect(px - 10, baseY, 26, 70);
    }
  }

  // "35" painted markings at south approach threshold
  ctx.save();
  ctx.translate(256, 835);
  ctx.fillStyle = '#faf6ea';
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('35', 0, 0);
  ctx.restore();

  // "17" painted markings at north threshold
  ctx.save();
  ctx.translate(256, 190);
  ctx.rotate(Math.PI);
  ctx.fillStyle = '#faf6ea';
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('17', 0, 0);
  ctx.restore();

  // Touchdown aiming point bars
  ctx.fillStyle = '#faf6ea';
  ctx.fillRect(118, 690, 56, 78);
  ctx.fillRect(338, 690, 56, 78);
  ctx.fillRect(118, 256, 56, 78);
  ctx.fillRect(338, 256, 56, 78);

  // Dashed centerline
  for (let y = 260; y < 765; y += 64) {
    ctx.fillRect(249, y, 14, 38);
  }

  const tex = finalizeTexture(c, true, 1, 1);
  tex.anisotropy = 8;
  return tex;
}

/**
 * Hangar apron & connecting taxiway tarmac with painted yellow parking lines & dusty border.
 */
export function createApronTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c6066';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = detRand(i * 5 + 3) * 256;
    const y = detRand(i * 5 + 4) * 256;
    const v = 74 + (i % 34);
    ctx.fillStyle = `rgb(${v},${v},${v - 2})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Yellow taxiway centerline & hangar parking bay T-mark
  ctx.strokeStyle = '#f4c044';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 220, 220);
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(195, 128);
  ctx.moveTo(195, 76);
  ctx.lineTo(195, 180);
  ctx.stroke();

  return finalizeTexture(c, true, 1, 1);
}

/**
 * Red-and-cream striped coastal lighthouse masonry texture.
 */
export function createLighthouseTexture() {
  const c = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  const bands = 6;
  const bh = 512 / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#d83f2b' : '#f7f0df';
    ctx.fillRect(0, i * bh, 256, bh + 1);
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    ctx.fillRect(0, i * bh + bh - 4, 256, 4);
  }
  for (let i = 1; i < bands - 1; i++) {
    const wy = i * bh + bh * 0.5;
    for (const wx of [64, 192]) {
      ctx.fillStyle = '#233245';
      ctx.fillRect(wx - 7, wy - 12, 14, 24);
      ctx.strokeStyle = '#d4b483';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx - 7, wy - 12, 14, 24);
    }
  }
  return finalizeTexture(c, true, 1, 1);
}

/**
 * Radial propeller motion-blur disc texture with warm mahogany tip bands.
 */
export function createPropBlurTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 122);
  grad.addColorStop(0.0, 'rgba(240, 232, 214, 0.25)');
  grad.addColorStop(0.25, 'rgba(215, 200, 175, 0.14)');
  grad.addColorStop(0.75, 'rgba(235, 224, 200, 0.20)');
  grad.addColorStop(0.87, 'rgba(245, 190, 68, 0.42)');
  grad.addColorStop(0.95, 'rgba(218, 66, 42, 0.36)');
  grad.addColorStop(1.0, 'rgba(218, 66, 42, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  for (const ang of [0.2, Math.PI + 0.2]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(255, 250, 235, 0.26)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 118, -0.35, 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return finalizeTexture(c, true, 1, 1);
}

/**
 * Bullseye drop-barge target deck texture for Sortie 2.
 */
export function createBargeTargetTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5f4632';
  ctx.fillRect(0, 0, 256, 256);
  const rings = [
    [116, '#f6efde'],
    [90, '#de422c'],
    [62, '#f6efde'],
    [36, '#f2b840'],
    [14, '#de422c'],
  ];
  for (const [r, col] of rings) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, true, 1, 1);
}

/**
 * Live backlit brass instrument dial helper used by the 3D cockpit panel.
 */
export function createDialTexture(size = 256) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx, tex, size };
}

/**
 * Soft glowing puff sprite for smoke/spray/ring sparkles/emissive halos.
 */
export function createSoftParticleTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.45, 'rgba(255,250,238,0.68)');
  g.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(c, true, 1, 1);
}
