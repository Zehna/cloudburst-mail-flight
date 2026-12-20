/**
 * Procedural CanvasTexture PBR & decal generators for aircraft, runway, lighthouse, props, and cockpit dials.
 * Zero external image requests — everything is synthesized deterministically offline.
 */
import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Vermilion & cream riveted biplane fuselage livery with racing stripes and "07" mail emblem.
 */
export function createFuselageTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  // Cream doped-fabric base
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#fff7e6');
  grad.addColorStop(0.5, '#f2e4c7');
  grad.addColorStop(1, '#d9c5a0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Vermilion upper cowl & side racing stripe
  ctx.fillStyle = '#d93f2b';
  ctx.fillRect(0, 0, 512, 68);
  ctx.fillRect(0, 114, 512, 34);

  // Gold pinstripe accent
  ctx.fillStyle = '#f3b73c';
  ctx.fillRect(0, 68, 512, 6);
  ctx.fillRect(0, 108, 512, 6);
  ctx.fillRect(0, 148, 512, 5);

  // Subtle vertical panel seams & rivets
  ctx.strokeStyle = 'rgba(40, 28, 18, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 32; x < 512; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
    ctx.fillStyle = 'rgba(40, 28, 18, 0.28)';
    for (let y = 12; y < 256; y += 22) {
      ctx.beginPath();
      ctx.arc(x - 4, y, 1.3, 0, Math.PI * 2);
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

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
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

  // Subtle fabric rib bays
  for (let x = 0; x < 512; x += 24) {
    const g = ctx.createLinearGradient(x, 0, x + 24, 0);
    g.addColorStop(0, 'rgba(130, 96, 58, 0.14)');
    g.addColorStop(0.5, 'rgba(255, 252, 244, 0.16)');
    g.addColorStop(1, 'rgba(130, 96, 58, 0.14)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 24, 256);
  }

  // Leading-edge vermilion trim & wingtip chevron bands
  ctx.fillStyle = '#dc412d';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillRect(0, 0, 56, 256);
  ctx.fillRect(456, 0, 56, 256);

  ctx.fillStyle = '#f2b840';
  ctx.fillRect(0, 34, 512, 8);
  ctx.fillRect(56, 0, 10, 256);
  ctx.fillRect(446, 0, 10, 256);

  // Courier wing roundels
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

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Painted coral-asphalt cliffside runway texture with piano keys, "27" stencil, dashes, and tire marks.
 */
export function createRunwayTexture() {
  const c = makeCanvas(512, 1024);
  const ctx = c.getContext('2d');

  // Weathered warm slate tarmac base
  ctx.fillStyle = '#474f59';
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const x = (i * 197) % 512;
    const y = (i * 353) % 1024;
    const v = 58 + (i % 34);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Sun-bleached gravel shoulders on outer strips
  ctx.fillStyle = '#9c8d74';
  ctx.fillRect(0, 0, 28, 1024);
  ctx.fillRect(484, 0, 28, 1024);

  // Crisp white runway edge lines
  ctx.fillStyle = '#f5f2e8';
  ctx.fillRect(40, 16, 10, 992);
  ctx.fillRect(462, 16, 10, 992);

  // Tire touchdown rubber streaks
  ctx.fillStyle = 'rgba(20, 22, 26, 0.34)';
  ctx.fillRect(190, 150, 32, 210);
  ctx.fillRect(290, 150, 32, 210);
  ctx.fillRect(190, 680, 32, 200);
  ctx.fillRect(290, 680, 32, 200);

  // Threshold piano keys (both ends)
  ctx.fillStyle = '#faf6ea';
  for (const baseY of [28, 926]) {
    for (let i = 0; i < 6; i++) {
      const px = 72 + i * 62;
      if (i === 3) continue; // gap at centerline
      ctx.fillRect(px - 10, baseY, 26, 70);
    }
  }

  // "35" painted markings at south approach threshold (heading 347 deg)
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

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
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
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, i * bh + bh - 4, 256, 4);
  }
  // Tiny brass porthole windows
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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

  // Two opposing swept motion arcs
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

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
 * Soft glowing puff sprite for smoke/spray/ring sparkles.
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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
