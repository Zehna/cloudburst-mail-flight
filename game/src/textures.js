/**
 * Correlated 3x3 Stylized PBR Texture Atlas for Cloudburst Mail (v6).
 * Uses deterministic integer-hashed periodic noise so map (SRGBColorSpace) and
 * bumpMap / roughnessMap (NoColorSpace) are generated from ONE shared height field per tile,
 * eliminating plastic specular artifacts and tiling seams on WebGL2 / SwiftShader.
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

/** Deterministic integer hash (tileable periodic grid). */
function iHash2(ix, iy, period, seed) {
  const px = ((ix % period) + period) % period;
  const py = ((iy % period) + period) % period;
  let n = Math.imul(px, 374761393) + Math.imul(py, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function periodicNoise(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = iHash2(ix, iy, period, seed);
  const b = iHash2(ix + 1, iy, period, seed);
  const c = iHash2(ix, iy + 1, period, seed);
  const d = iHash2(ix + 1, iy + 1, period, seed);
  return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
}

/** Seamless tileable periodic fBm in [0, 1]. */
function periodicFbm(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += amp * periodicNoise(u, v, p, seed + o * 31);
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

/**
 * Tile 01: Volcanic Rock Strata — correlated albedo + bump from one periodic height field.
 */
export function createCliffStrataTextures() {
  const S = 256;
  const colC = makeCanvas(S, S);
  const bmpC = makeCanvas(S, S);
  const cCtx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');
  const cImg = cCtx.createImageData(S, S);
  const bImg = bCtx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const warp = periodicFbm(u, v, 4, 3, 17) * 0.12;
      const bandPhase = (v + warp) * Math.PI * 12.0;
      const strata = Math.sin(bandPhase) * 0.5 + 0.5;
      const crackH = Math.pow(Math.abs(Math.sin((v + warp * 0.8) * Math.PI * 6.0)), 0.35);
      const grain = periodicFbm(u, v, 16, 3, 73);
      const height = Math.max(0, Math.min(1, (strata * 0.45 + grain * 0.45) * crackH + 0.10));

      // Warm terracotta-ochre limestone ledges vs deep volcanic umber crevices
      const r = 92 + height * 112 + (strata > 0.62 ? 18 : 0);
      const g = 66 + height * 84 + (strata > 0.62 ? 10 : 0);
      const b = 50 + height * 58;
      const idx = (y * S + x) * 4;
      cImg.data[idx] = clampByte(r);
      cImg.data[idx + 1] = clampByte(g);
      cImg.data[idx + 2] = clampByte(b);
      cImg.data[idx + 3] = 255;

      const bv = clampByte(height * 255);
      bImg.data[idx] = bv;
      bImg.data[idx + 1] = bv;
      bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  return {
    map: finalizeTexture(colC, true, 2, 2),
    bumpMap: finalizeTexture(bmpC, false, 2, 2),
  };
}

/**
 * Tile 07: Strictly Matte Dappled Tropical Grass & Earth Grain — correlated periodic albedo + bump.
 */
export function createTerrainGrainTextures() {
  const S = 256;
  const colC = makeCanvas(S, S);
  const bmpC = makeCanvas(S, S);
  const cCtx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');
  const cImg = cCtx.createImageData(S, S);
  const bImg = bCtx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const macro = periodicFbm(u, v, 6, 3, 101);
      const micro = periodicFbm(u, v, 24, 2, 211);
      const h = macro * 0.62 + micro * 0.38;
      // Neutral-warm multiplicative albedo tint around 225 so vertex colors drive biome hues cleanly
      const base = 198 + h * 54;
      const idx = (y * S + x) * 4;
      cImg.data[idx] = clampByte(base * 0.99);
      cImg.data[idx + 1] = clampByte(base * 1.01);
      cImg.data[idx + 2] = clampByte(base * 0.94);
      cImg.data[idx + 3] = 255;

      const bv = clampByte(h * 255);
      bImg.data[idx] = bv;
      bImg.data[idx + 1] = bv;
      bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  return {
    map: finalizeTexture(colC, true, 12, 12),
    bumpMap: finalizeTexture(bmpC, false, 12, 12),
  };
}

/**
 * Tile 03: Riveted Vermilion & Cream Aircraft Aluminum (correlated albedo + bump from same rivet/panel layout).
 */
export function createFuselageTextures() {
  const W = 512;
  const H = 256;
  const colC = makeCanvas(W, H);
  const bmpC = makeCanvas(W, H);
  const ctx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');

  // Cream aluminum painted base
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#fff7e6');
  grad.addColorStop(0.5, '#f2e4c7');
  grad.addColorStop(1, '#d9c5a0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, W, H);

  // Subtle periodic brushed aluminum grain
  for (let i = 0; i < 800; i++) {
    const x = iHash2(i, 1, 512, 7) * W;
    const y = iHash2(i, 2, 256, 13) * H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(60,40,20,0.05)';
    ctx.fillRect(x, y, 22, 1.5);
  }

  // Vermilion upper cowl & side racing stripe + gold pinstripe
  ctx.fillStyle = '#d93f2b';
  ctx.fillRect(0, 0, W, 68);
  ctx.fillRect(0, 114, W, 34);
  ctx.fillStyle = '#f3b73c';
  ctx.fillRect(0, 68, W, 6);
  ctx.fillRect(0, 108, W, 6);
  ctx.fillRect(0, 148, W, 5);

  // 1:1 correlated panel seams & raised rivets in both albedo & bump
  ctx.strokeStyle = 'rgba(40, 28, 18, 0.28)';
  ctx.lineWidth = 2;
  bCtx.strokeStyle = '#323232';
  bCtx.lineWidth = 2.5;
  for (let x = 32; x < W; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    bCtx.beginPath(); bCtx.moveTo(x, 0); bCtx.lineTo(x, H); bCtx.stroke();
    for (let y = 12; y < H; y += 20) {
      ctx.fillStyle = 'rgba(40, 28, 18, 0.34)';
      ctx.beginPath(); ctx.arc(x - 5, y, 1.4, 0, Math.PI * 2); ctx.fill();
      bCtx.fillStyle = '#e0e0e0';
      bCtx.beginPath(); bCtx.arc(x - 5, y, 1.8, 0, Math.PI * 2); bCtx.fill();
    }
  }
  for (const y of [68, 114, 152]) {
    bCtx.beginPath(); bCtx.moveTo(0, y); bCtx.lineTo(W, y); bCtx.stroke();
  }

  // Painted "07" courier badge
  ctx.fillStyle = '#183454';
  ctx.beginPath(); ctx.arc(280, 196, 36, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f3b73c'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#fff6df';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('07', 280, 198);

  const map = finalizeTexture(colC, true, 1, 1);
  const bumpMap = finalizeTexture(bmpC, false, 1, 1);
  map.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapS = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/**
 * Ribbed cream-and-vermilion doped-linen wing texture + correlated rib bump map.
 */
export function createWingTextures() {
  const W = 512;
  const H = 256;
  const colC = makeCanvas(W, H);
  const bmpC = makeCanvas(W, H);
  const ctx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');

  ctx.fillStyle = '#f8ecd4';
  ctx.fillRect(0, 0, W, H);

  for (let x = 0; x < W; x += 24) {
    const g = ctx.createLinearGradient(x, 0, x + 24, 0);
    g.addColorStop(0, 'rgba(130, 96, 58, 0.18)');
    g.addColorStop(0.5, 'rgba(255, 252, 244, 0.20)');
    g.addColorStop(1, 'rgba(130, 96, 58, 0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 24, H);

    const bg = bCtx.createLinearGradient(x, 0, x + 24, 0);
    bg.addColorStop(0, '#555555');
    bg.addColorStop(0.5, '#c8c8c8');
    bg.addColorStop(1, '#555555');
    bCtx.fillStyle = bg;
    bCtx.fillRect(x, 0, 24, H);
  }

  ctx.fillStyle = '#dc412d';
  ctx.fillRect(0, 0, W, 34);
  ctx.fillRect(0, 0, 56, H);
  ctx.fillRect(456, 0, 56, H);

  ctx.fillStyle = '#f2b840';
  ctx.fillRect(0, 34, W, 8);
  ctx.fillRect(56, 0, 10, H);
  ctx.fillRect(446, 0, 10, H);

  for (const cx of [126, 386]) {
    ctx.fillStyle = '#183454';
    ctx.beginPath(); ctx.arc(cx, 140, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2b840';
    ctx.beginPath(); ctx.arc(cx, 140, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dc412d';
    ctx.beginPath(); ctx.arc(cx, 140, 10, 0, Math.PI * 2); ctx.fill();
  }

  return {
    map: finalizeTexture(colC, true, 1, 1),
    bumpMap: finalizeTexture(bmpC, false, 1, 1),
  };
}

/**
 * Warm cream ribbed underside texture for the upper wing so cockpit view shows authentic painted linen!
 */
export function createWingUndersideTexture() {
  const c = makeCanvas(512, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#efe2c6';
  ctx.fillRect(0, 0, 512, 128);
  for (let x = 0; x < 512; x += 24) {
    const g = ctx.createLinearGradient(x, 0, x + 24, 0);
    g.addColorStop(0, 'rgba(128, 92, 56, 0.24)');
    g.addColorStop(0.5, 'rgba(255, 250, 236, 0.16)');
    g.addColorStop(1, 'rgba(128, 92, 56, 0.24)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 24, 128);
  }
  // Subtle vermilion leading-edge trim along underside brow
  ctx.fillStyle = '#c83e2b';
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillStyle = '#e8b03e';
  ctx.fillRect(0, 18, 512, 5);
  return finalizeTexture(c, true, 1, 1);
}

/**
 * Tiles 04-06: Correlated Village & Pier PBR textures (Terracotta Roof, Stucco + Stone Base, Pier Timber).
 */
export function createVillageTextures() {
  const S = 256;

  // Tile 05: Cream stucco transitioning to stacked fieldstone masonry along bottom 26%
  const stC = makeCanvas(S, S);
  const stB = makeCanvas(S, S);
  const stCtx = stC.getContext('2d');
  const stbCtx = stB.getContext('2d');
  const stImg = stCtx.createImageData(S, S);
  const stbImg = stbCtx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const n = periodicFbm(u, v, 8, 3, 303);
      const fine = periodicNoise(u, v, 32, 317);
      let r, g, b, h;
      if (v > 0.74) {
        // Stacked stone base masonry
        const row = Math.floor((v - 0.74) * 26);
        const colOff = (row % 2) * 0.5;
        const bx = ((u * 8 + colOff) % 1);
        const by = (((v - 0.74) * 26) % 1);
        const mortar = bx < 0.08 || bx > 0.92 || by < 0.12 || by > 0.88;
        const stoneTone = iHash2(Math.floor(u * 8 + colOff), row, 16, 409);
        h = mortar ? 0.18 : 0.55 + stoneTone * 0.35 + fine * 0.10;
        r = mortar ? 112 : 132 + stoneTone * 54;
        g = mortar ? 104 : 120 + stoneTone * 48;
        b = mortar ? 90 : 102 + stoneTone * 40;
      } else {
        h = 0.50 + (n - 0.5) * 0.32 + (fine - 0.5) * 0.18;
        r = 236 + (h - 0.5) * 28;
        g = 223 + (h - 0.5) * 26;
        b = 198 + (h - 0.5) * 24;
      }
      const idx = (y * S + x) * 4;
      stImg.data[idx] = clampByte(r);
      stImg.data[idx + 1] = clampByte(g);
      stImg.data[idx + 2] = clampByte(b);
      stImg.data[idx + 3] = 255;
      const bv = clampByte(h * 255);
      stbImg.data[idx] = bv;
      stbImg.data[idx + 1] = bv;
      stbImg.data[idx + 2] = bv;
      stbImg.data[idx + 3] = 255;
    }
  }
  stCtx.putImageData(stImg, 0, 0);
  stbCtx.putImageData(stbImg, 0, 0);

  // Tile 04: Ribbed barrel terracotta roof tiles (correlated height + shadow overlap)
  const rfC = makeCanvas(S, S);
  const rfB = makeCanvas(S, S);
  const rfCtx = rfC.getContext('2d');
  const rfbCtx = rfB.getContext('2d');
  for (let y = 0; y < S; y += 24) {
    for (let x = 0; x < S; x += 20) {
      const shade = 0.86 + iHash2(x, y, 256, 503) * 0.26;
      const g = rfCtx.createLinearGradient(x, y, x + 20, y);
      g.addColorStop(0, `rgb(${clampByte(150 * shade)},${clampByte(60 * shade)},${clampByte(36 * shade)})`);
      g.addColorStop(0.48, `rgb(${clampByte(218 * shade)},${clampByte(98 * shade)},${clampByte(56 * shade)})`);
      g.addColorStop(1, `rgb(${clampByte(138 * shade)},${clampByte(54 * shade)},${clampByte(32 * shade)})`);
      rfCtx.fillStyle = g;
      rfCtx.fillRect(x, y, 20, 22);
      rfCtx.fillStyle = 'rgba(42, 16, 8, 0.42)';
      rfCtx.fillRect(x, y + 21, 20, 3);

      const bg = rfbCtx.createLinearGradient(x, y, x + 20, y);
      bg.addColorStop(0, '#2e2e2e');
      bg.addColorStop(0.5, '#e6e6e6');
      bg.addColorStop(1, '#2e2e2e');
      rfbCtx.fillStyle = bg;
      rfbCtx.fillRect(x, y, 20, 22);
      rfbCtx.fillStyle = '#141414';
      rfbCtx.fillRect(x, y + 21, 20, 3);
    }
  }

  // Tile 06: Weathered harbor pier timber planks with wood grain & iron nail heads
  const wdC = makeCanvas(S, S);
  const wdB = makeCanvas(S, S);
  const wdCtx = wdC.getContext('2d');
  const wdbCtx = wdB.getContext('2d');
  for (let y = 0; y < S; y += 32) {
    const s = 0.84 + iHash2(y, 3, 256, 613) * 0.30;
    wdCtx.fillStyle = `rgb(${clampByte(126 * s)},${clampByte(88 * s)},${clampByte(54 * s)})`;
    wdCtx.fillRect(0, y, S, 30);
    wdCtx.fillStyle = '#2d1c0f';
    wdCtx.fillRect(0, y + 30, S, 2);
    wdbCtx.fillStyle = '#9a9a9a';
    wdbCtx.fillRect(0, y, S, 30);
    wdbCtx.fillStyle = '#1a1a1a';
    wdbCtx.fillRect(0, y + 30, S, 2);
    for (let k = 0; k < 24; k++) {
      const gy = y + 2 + iHash2(y, k, 256, 631) * 26;
      wdCtx.fillStyle = 'rgba(38,22,10,0.18)';
      wdCtx.fillRect(0, gy, S, 1.4);
      wdbCtx.fillStyle = 'rgba(55,55,55,0.34)';
      wdbCtx.fillRect(0, gy, S, 1.4);
    }
    // Iron deck nails at plank ends
    for (const nx of [14, 128, 242]) {
      wdCtx.fillStyle = '#302822';
      wdCtx.beginPath(); wdCtx.arc(nx, y + 15, 2.2, 0, Math.PI * 2); wdCtx.fill();
      wdbCtx.fillStyle = '#222222';
      wdbCtx.beginPath(); wdbCtx.arc(nx, y + 15, 2.5, 0, Math.PI * 2); wdbCtx.fill();
    }
  }

  return {
    stuccoMap: finalizeTexture(stC, true, 1, 1),
    stuccoBump: finalizeTexture(stB, false, 1, 1),
    roofMap: finalizeTexture(rfC, true, 2, 2),
    roofBump: finalizeTexture(rfB, false, 2, 2),
    woodMap: finalizeTexture(wdC, true, 2, 2),
    woodBump: finalizeTexture(wdB, false, 2, 2),
  };
}

/**
 * Tile 09: Brushed Antique Brass Cockpit Fascia Plate with bevel rivets (SRGB + bump).
 */
export function createBrassDashTextures() {
  const W = 512;
  const H = 256;
  const colC = makeCanvas(W, H);
  const bmpC = makeCanvas(W, H);
  const ctx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');

  // Deep warm walnut-bronze fascia plate
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#5a3a22');
  g.addColorStop(0.5, '#412716');
  g.addColorStop(1, '#2b180d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = '#7e7e7e';
  bCtx.fillRect(0, 0, W, H);

  // Horizontal brushed grain lines
  for (let y = 0; y < H; y += 2) {
    const v = iHash2(y, 1, 256, 701);
    ctx.fillStyle = v > 0.5 ? 'rgba(255, 224, 160, 0.05)' : 'rgba(18, 10, 4, 0.08)';
    ctx.fillRect(0, y, W, 1.5);
    bCtx.fillStyle = v > 0.5 ? 'rgba(180,180,180,0.22)' : 'rgba(65,65,65,0.22)';
    bCtx.fillRect(0, y, W, 1.5);
  }

  // Brass perimeter inlay frame & corner screws
  ctx.strokeStyle = '#c89c42';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  bCtx.strokeStyle = '#d4d4d4';
  bCtx.lineWidth = 6;
  bCtx.strokeRect(10, 10, W - 20, H - 20);
  for (const [sx, sy] of [[24, 24], [W - 24, 24], [24, H - 24], [W - 24, H - 24], [W * 0.5, 22]]) {
    ctx.fillStyle = '#e5be62';
    ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3b2510'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx - 4, sy - 2); ctx.lineTo(sx + 4, sy + 2); ctx.stroke();
    bCtx.fillStyle = '#f0f0f0';
    bCtx.beginPath(); bCtx.arc(sx, sy, 6.5, 0, Math.PI * 2); bCtx.fill();
  }

  return {
    map: finalizeTexture(colC, true, 1, 1),
    bumpMap: finalizeTexture(bmpC, false, 1, 1),
  };
}

/**
 * Tile 02: Correlated Runway Asphalt Albedo + Bump (RWY 35 / 17, piano keys, skid streaks, cracks).
 */
export function createRunwayTextures() {
  const W = 512;
  const H = 1024;
  const colC = makeCanvas(W, H);
  const bmpC = makeCanvas(W, H);
  const ctx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');

  ctx.fillStyle = '#424952';
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, W, H);

  for (let i = 0; i < 9000; i++) {
    const x = (i * 197) % W;
    const y = (i * 353) % H;
    const v = 54 + (i % 40);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    ctx.fillRect(x, y, 2, 2);
    const bv = 90 + (i % 80);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  // Hairline asphalt cracks correlated in albedo & bump
  ctx.strokeStyle = 'rgba(18, 22, 26, 0.40)';
  ctx.lineWidth = 1.5;
  bCtx.strokeStyle = '#242424';
  bCtx.lineWidth = 2;
  for (let k = 0; k < 24; k++) {
    let cx = 60 + iHash2(k, 1, 512, 809) * 390;
    let cy = 60 + iHash2(k, 2, 512, 811) * 900;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    bCtx.beginPath(); bCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (iHash2(k, s + 10, 64, 821) - 0.5) * 26;
      cy += 12 + iHash2(k, s + 20, 64, 827) * 18;
      ctx.lineTo(cx, cy);
      bCtx.lineTo(cx, cy);
    }
    ctx.stroke();
    bCtx.stroke();
  }

  // Dusty coral-gravel shoulders blending softly into coastal plateau
  const leftGrad = ctx.createLinearGradient(0, 0, 44, 0);
  leftGrad.addColorStop(0, '#8d8b65');
  leftGrad.addColorStop(0.55, '#a89675');
  leftGrad.addColorStop(1, 'rgba(168, 150, 117, 0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, 44, H);

  const rightGrad = ctx.createLinearGradient(W, 0, W - 44, 0);
  rightGrad.addColorStop(0, '#8d8b65');
  rightGrad.addColorStop(0.55, '#a89675');
  rightGrad.addColorStop(1, 'rgba(168, 150, 117, 0)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(W - 44, 0, 44, H);

  ctx.fillStyle = '#f5f2e8';
  ctx.fillRect(42, 16, 10, 992);
  ctx.fillRect(460, 16, 10, 992);

  // Heavy rubber touchdown skid streaks
  for (const [sx, sy] of [[184, 140], [286, 140], [184, 650], [286, 650]]) {
    const sg = ctx.createLinearGradient(0, sy, 0, sy + 240);
    sg.addColorStop(0, 'rgba(14, 16, 20, 0.04)');
    sg.addColorStop(0.35, 'rgba(14, 16, 20, 0.46)');
    sg.addColorStop(0.75, 'rgba(14, 16, 20, 0.36)');
    sg.addColorStop(1, 'rgba(14, 16, 20, 0.04)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx, sy, 36, 240);
  }

  ctx.fillStyle = '#faf6ea';
  for (const baseY of [28, 926]) {
    for (let i = 0; i < 6; i++) {
      const px = 72 + i * 62;
      if (i === 3) continue;
      ctx.fillRect(px - 10, baseY, 26, 70);
    }
  }

  ctx.save();
  ctx.translate(256, 835);
  ctx.fillStyle = '#faf6ea';
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('35', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(256, 190);
  ctx.rotate(Math.PI);
  ctx.fillStyle = '#faf6ea';
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('17', 0, 0);
  ctx.restore();

  ctx.fillStyle = '#faf6ea';
  ctx.fillRect(118, 690, 56, 78);
  ctx.fillRect(338, 690, 56, 78);
  ctx.fillRect(118, 256, 56, 78);
  ctx.fillRect(338, 256, 56, 78);

  for (let y = 260; y < 765; y += 64) {
    ctx.fillRect(249, y, 14, 38);
  }

  const map = finalizeTexture(colC, true, 1, 1);
  const bumpMap = finalizeTexture(bmpC, false, 1, 1);
  map.anisotropy = 8;
  bumpMap.anisotropy = 8;
  return { map, bumpMap };
}

export function createApronTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5a5f66';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = iHash2(i, 1, 256, 907) * 256;
    const y = iHash2(i, 2, 256, 911) * 256;
    const v = 72 + (i % 34);
    ctx.fillStyle = `rgb(${v},${v},${v - 2})`;
    ctx.fillRect(x, y, 2, 2);
  }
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

export function createLighthouseTexture() {
  const c = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  const bands = 6;
  const bh = 512 / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#d83f2b' : '#f7f0df';
    ctx.fillRect(0, i * bh, 256, bh + 1);
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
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
  ctx.beginPath(); ctx.arc(cx, cy, 122, 0, Math.PI * 2); ctx.fill();
  for (const ang of [0.2, Math.PI + 0.2]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(255, 250, 235, 0.26)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 118, -0.35, 0.35); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  return finalizeTexture(c, true, 1, 1);
}

export function createBargeTargetTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5f4632';
  ctx.fillRect(0, 0, 256, 256);
  for (const [r, col] of [[116, '#f6efde'], [90, '#de422c'], [62, '#f6efde'], [36, '#f2b840'], [14, '#de422c']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(128, 128, r, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTexture(c, true, 1, 1);
}

export function createDialTexture(size = 256) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx, tex, size };
}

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

/**
 * Correlated Parisian Haussmann Limestone & Balcony Facade PBR set (map + bumpMap + emissiveMap).
 * Eliminates flat "kotak polos" walls: renders carved ashlar stone courses, cornice moldings,
 * tall French windows with dark iron balcony balustrades, and individually lit warm dusk panes.
 */
export function createHaussmannFacadeTextures() {
  const W = 512;
  const H = 512;
  const colC = makeCanvas(W, H);
  const bmpC = makeCanvas(W, H);
  const emC = makeCanvas(W, H);
  const ctx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');
  const eCtx = emC.getContext('2d');

  // Warm Parisian cream limestone base
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0.0, '#efe4ce');
  grad.addColorStop(0.75, '#e2d4ba');
  grad.addColorStop(1.0, '#c8b89d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, W, H);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, W, H);

  // Fine horizontal ashlar limestone block joints
  for (let y = 0; y < H; y += 24) {
    ctx.fillStyle = 'rgba(110, 92, 68, 0.14)';
    ctx.fillRect(0, y, W, 2);
    bCtx.fillStyle = '#606060';
    bCtx.fillRect(0, y, W, 2);
  }

  // Carved horizontal stone cornice bands separating stories
  for (const cy of [12, 138, 266, 392]) {
    ctx.fillStyle = '#f6ecd8';
    ctx.fillRect(0, cy, W, 9);
    ctx.fillStyle = 'rgba(84, 68, 48, 0.34)';
    ctx.fillRect(0, cy + 9, W, 5);
    bCtx.fillStyle = '#dcdcdc';
    bCtx.fillRect(0, cy, W, 9);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, cy + 9, W, 5);
  }

  // 3 upper residential floors of tall French windows + wrought-iron balconies + ground cafe arcades
  const floorYs = [32, 160, 288];
  const cols = 4;
  for (let r = 0; r < floorYs.length; r++) {
    const fy = floorYs[r];
    for (let c = 0; c < cols; c++) {
      const fx = 28 + c * 120;
      const ww = 66;
      const wh = 88;
      // Stone recessed frame casing
      ctx.fillStyle = '#b9a88e';
      ctx.fillRect(fx - 5, fy - 5, ww + 10, wh + 10);
      bCtx.fillStyle = '#464646';
      bCtx.fillRect(fx - 3, fy - 3, ww + 6, wh + 6);

      // Deterministic warm lit vs cool dusk-reflected window interiors (~50% varied occupancy, never uniform yellow grid!)
      const hash = ((r * 19 + c * 37 + r * c * 11 + 5) % 12);
      const isBright = hash < 3;
      const isAmber = hash >= 3 && hash < 6;
      const lit = isBright || isAmber;
      if (isBright) {
        ctx.fillStyle = '#ffd588';
      } else if (isAmber) {
        ctx.fillStyle = '#d49a5a';
      } else {
        ctx.fillStyle = hash % 2 === 0 ? '#2f4054' : '#3d4d61';
      }
      ctx.fillRect(fx, fy, ww, wh);
      if (lit) {
        const wg = eCtx.createLinearGradient(fx, fy, fx, fy + wh);
        wg.addColorStop(0, isBright ? '#ffcb6b' : '#b87638');
        wg.addColorStop(1, isBright ? '#d88836' : '#7a4924');
        eCtx.fillStyle = wg;
        eCtx.fillRect(fx + 3, fy + 3, ww - 6, wh - 6);
        // Subtle interior curtain/drape edge shading for authentic Parisian apartment depth
        ctx.fillStyle = 'rgba(72, 46, 26, 0.28)';
        ctx.fillRect(fx, fy, 10, wh);
        ctx.fillRect(fx + ww - 10, fy, 10, wh);
      } else {
        // Cool sky-reflection diagonal glint across unlit dusk glazing
        ctx.fillStyle = 'rgba(175, 200, 224, 0.16)';
        ctx.fillRect(fx + 6, fy + 6, ww * 0.34, wh - 16);
      }

      // Dark wooden French casement mullions + subtle carved limestone pediment cap
      ctx.fillStyle = '#dfd1b8';
      ctx.fillRect(fx - 7, fy - 11, ww + 14, 6);
      ctx.fillStyle = '#3d342d';
      ctx.fillRect(fx + ww * 0.5 - 2, fy, 4, wh);
      ctx.fillRect(fx, fy + wh * 0.36, ww, 3);
      ctx.fillRect(fx, fy + wh * 0.68, ww, 3);
      eCtx.fillStyle = '#000000';
      eCtx.fillRect(fx + ww * 0.5 - 2, fy, 4, wh);
      eCtx.fillRect(fx, fy + wh * 0.36, ww, 3);
      eCtx.fillRect(fx, fy + wh * 0.68, ww, 3);

      // Ornate dark wrought-iron balcony railing across lower third
      ctx.fillStyle = '#20252c';
      ctx.fillRect(fx - 10, fy + wh - 24, ww + 20, 4);
      ctx.fillRect(fx - 10, fy + wh - 4, ww + 20, 5);
      for (let bx = fx - 6; bx <= fx + ww + 6; bx += 9) {
        ctx.fillRect(bx, fy + wh - 24, 2, 22);
      }
    }
  }

  // Ground-floor arched stone shopfront / bistro arcades
  for (let c = 0; c < cols; c++) {
    const fx = 22 + c * 120;
    const fy = 414;
    const ww = 78;
    const wh = 92;
    ctx.fillStyle = '#382a20';
    ctx.fillRect(fx, fy, ww, wh);
    ctx.fillStyle = '#ffbe62';
    ctx.fillRect(fx + 6, fy + 8, ww - 12, wh - 12);
    eCtx.fillStyle = '#f2a94b';
    eCtx.fillRect(fx + 6, fy + 8, ww - 12, wh - 12);
    // Warm crimson bistro awning stripe above arcade
    ctx.fillStyle = c % 2 === 0 ? '#b8352a' : '#244f66';
    ctx.fillRect(fx - 4, fy - 4, ww + 8, 15);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(fx - 4, fy - 4, ww + 8, 15);
  }

  // Crisp weathered limestone corner quoins + plaster micro-grit
  for (let y = 0; y < H; y += 36) {
    ctx.fillStyle = 'rgba(255, 248, 232, 0.24)';
    ctx.fillRect(0, y, 12, 20);
    ctx.fillRect(W - 12, y, 12, 20);
    bCtx.fillStyle = '#cfcfcf';
    bCtx.fillRect(0, y, 12, 20);
    bCtx.fillRect(W - 12, y, 12, 20);
  }
  for (let i = 0; i < 420; i++) {
    const gx = (i * 97) % W;
    const gy = (i * 151) % H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92,76,58,0.08)' : 'rgba(255,248,236,0.08)';
    ctx.fillRect(gx, gy, 3, 3);
  }

  return {
    map: finalizeTexture(colC, true, 1, 1),
    bumpMap: finalizeTexture(bmpC, false, 1, 1),
    emissiveMap: finalizeTexture(emC, true, 1, 1),
  };
}

/**
 * Correlated Art-Deco Skyscraper Facade PBR set (map + bumpMap + emissiveMap).
 * Renders fluted limestone/granite vertical piers, dark bronze spandrels, and crisp
 * multi-story twilight lit office window grids for Metropolis & Alpine Fjord towers.
 */
export function createArtDecoFacadeTextures() {
  const W = 512;
  const H = 512;
  const colC = makeCanvas(W, H);
  const bmpC = makeCanvas(W, H);
  const emC = makeCanvas(W, H);
  const ctx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');
  const eCtx = emC.getContext('2d');

  // Rich twilight granite-and-limestone base
  ctx.fillStyle = '#4c5968';
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, W, H);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, W, H);

  // Fluted Art-Deco vertical masonry piers
  const cols = 8;
  const colW = W / cols;
  for (let c = 0; c < cols; c++) {
    const px = c * colW;
    ctx.fillStyle = '#7c848c';
    ctx.fillRect(px, 0, 14, H);
    ctx.fillStyle = '#a8a296';
    ctx.fillRect(px + 2, 0, 6, H);
    bCtx.fillStyle = '#e0e0e0';
    bCtx.fillRect(px, 0, 14, H);
  }

  // 10 office floors with recessed bronze spandrels & glowing twilight office panes
  const rows = 10;
  const rowH = H / rows;
  for (let r = 0; r < rows; r++) {
    const ry = r * rowH;
    // Horizontal copper-bronze spandrel band
    ctx.fillStyle = '#2d3743';
    ctx.fillRect(0, ry, W, 14);
    bCtx.fillStyle = '#505050';
    bCtx.fillRect(0, ry, W, 14);

    for (let c = 0; c < cols; c++) {
      const wx = c * colW + 17;
      const wy = ry + 16;
      const ww = colW - 21;
      const wh = rowH - 20;
      const hash = ((r * 31 + c * 17 + r * c * 5) % 15);
      const isWarmLit = hash < 5;
      const isBrightLit = hash < 2;
      const isCoolOffice = hash === 6;
      if (isWarmLit) {
        ctx.fillStyle = isBrightLit ? '#ffe6a3' : '#cf9652';
        ctx.fillRect(wx, wy, ww, wh);
        eCtx.fillStyle = isBrightLit ? '#ffdc80' : '#9c6c34';
        eCtx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
      } else if (isCoolOffice) {
        ctx.fillStyle = '#4e7898';
        ctx.fillRect(wx, wy, ww, wh);
        eCtx.fillStyle = '#264660';
        eCtx.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);
      } else {
        ctx.fillStyle = '#1b2838';
        ctx.fillRect(wx, wy, ww, wh);
      }
      bCtx.fillStyle = '#2a2a2a';
      bCtx.fillRect(wx, wy, ww, wh);
      // Center vertical window mullion
      ctx.fillStyle = '#28323e';
      ctx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      eCtx.fillStyle = '#000000';
      eCtx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
    }
  }

  return {
    map: finalizeTexture(colC, true, 1, 2),
    bumpMap: finalizeTexture(bmpC, false, 1, 2),
    emissiveMap: finalizeTexture(emC, true, 1, 2),
  };
}

/**
 * Correlated Parisian Limestone Cobblestone & Boulevard Paving PBR set (map + bumpMap).
 * Ensures Paris's ground reads as authentic European stone boulevards instead of green grass.
 */
export function createParisCobbleTextures() {
  const S = 256;
  const colC = makeCanvas(S, S);
  const bmpC = makeCanvas(S, S);
  const ctx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');

  ctx.fillStyle = '#c4b8a1';
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#555555';
  bCtx.fillRect(0, 0, S, S);

  const rows = 16;
  const cols = 8;
  const rh = S / rows;
  const cw = S / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const h = ((r * 29 + c * 47 + 13) & 31) / 31;
      const lum = Math.round(182 + h * 26);
      ctx.fillStyle = `rgb(${lum + 10}, ${lum + 2}, ${lum - 14})`;
      ctx.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
      const bv = Math.round(155 + h * 65);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
    }
  }
  return {
    map: finalizeTexture(colC, true, 18, 18),
    bumpMap: finalizeTexture(bmpC, false, 18, 18),
  };
}

/**
 * Correlated Harbor Concrete & Urban Asphalt Deck PBR set (map + bumpMap) for Metropolis & Fjord.
 */
export function createConcretePortTextures() {
  const S = 256;
  const colC = makeCanvas(S, S);
  const bmpC = makeCanvas(S, S);
  const ctx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');

  ctx.fillStyle = '#5c6670';
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 64) {
    ctx.fillStyle = 'rgba(28, 34, 42, 0.36)';
    ctx.fillRect(0, y, S, 2);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, y, S, 2);
  }
  for (let x = 0; x < S; x += 64) {
    ctx.fillStyle = 'rgba(28, 34, 42, 0.30)';
    ctx.fillRect(x, 0, 2, S);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(x, 0, 2, S);
  }
  for (let i = 0; i < 600; i++) {
    const px = ((i * 73) % S);
    const py = ((i * 137) % S);
    const v = 86 + (i % 24);
    ctx.fillStyle = `rgba(${v},${v + 5},${v + 10},0.25)`;
    ctx.fillRect(px, py, 3, 3);
  }
  return {
    map: finalizeTexture(colC, true, 14, 14),
    bumpMap: finalizeTexture(bmpC, false, 14, 14),
  };
}
