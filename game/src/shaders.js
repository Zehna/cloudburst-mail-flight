/**
 * Custom GLSL shaders for atmospheric sky dome, Fresnel reef ocean with shoreline foam,
 * Henyey-Greenstein-inspired sunlit cumulus clouds, and volumetric lighthouse beam.
 */
import * as THREE from '../vendor/three.module.min.js';

/**
 * Atmospheric sky dome with zenith-to-horizon scattering, glowing sun disc, Mie halo, and wispy cirrus.
 */
export function createSkyDomeMaterial(preset) {
  const sunDir = new THREE.Vector3(...preset.sunDir).normalize();
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(preset.skyTop) },
      uMid: { value: new THREE.Color(preset.skyMid) },
      uHorizon: { value: new THREE.Color(preset.skyHorizon) },
      uSunColor: { value: new THREE.Color(preset.sunColor) },
      uSunGlow: { value: new THREE.Color(preset.sunGlow) },
      uSunDir: { value: sunDir },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunGlow;
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Smooth three-stop atmospheric sky gradient
        vec3 sky = mix(uHorizon, uMid, pow(h, 0.48));
        sky = mix(sky, uTop, pow(clamp((h - 0.12) / 0.88, 0.0, 1.0), 0.78));

        // Subtle warm horizon haze band
        float band = exp(-abs(d.y) * 9.5);
        sky = mix(sky, uHorizon * 1.04, band * 0.45);

        // High-altitude painted cirrus streaks
        if (d.y > 0.03) {
          vec2 cuv = d.xz / (d.y + 0.18) * 1.65 + vec2(uTime * 0.004, uTime * 0.0015);
          float c = noise(cuv * 1.8) * 0.6 + noise(cuv * 4.1 + 3.2) * 0.4;
          float cirrus = smoothstep(0.60, 0.86, c) * smoothstep(0.03, 0.25, d.y) * (1.0 - smoothstep(0.65, 0.95, d.y));
          sky = mix(sky, mix(vec3(1.0, 0.98, 0.94), uSunGlow, 0.28), cirrus * 0.26);
        }

        // Mie scattering halo and sharp solar disc
        float mu = max(dot(d, normalize(uSunDir)), 0.0);
        float halo = pow(mu, 10.0) * 0.34 + pow(mu, 72.0) * 0.42;
        float disc = smoothstep(0.9982, 0.9994, mu);
        sky += uSunGlow * halo;
        sky = mix(sky, uSunColor * 1.25, disc);

        // Below horizon mirrors warm misty sea scatter so reflections never clip dark
        if (d.y < 0.0) {
          sky = mix(uHorizon * 0.92, uMid * 0.55, clamp(-d.y * 2.5, 0.0, 1.0));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
}

/**
 * Animated turquoise reef ocean shader with Fresnel reflections, specular sun glints,
 * per-island shallow water gradients, and animated white shoreline surf rings.
 */
export function createOceanMaterial(islandSpecs, preset) {
  const maxIslands = 8;
  const islands = [];
  for (let i = 0; i < maxIslands; i++) {
    const s = islandSpecs[i];
    if (s) islands.push(new THREE.Vector4(s.x, s.z, s.rx, s.rz));
    else islands.push(new THREE.Vector4(9999, 9999, 1, 1));
  }
  const sunDir = new THREE.Vector3(...preset.sunDir).normalize();
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color(preset.waterShallow) },
      uDeep: { value: new THREE.Color(preset.waterDeep) },
      uHorizon: { value: new THREE.Color(preset.fogColor) },
      uSunColor: { value: new THREE.Color(preset.sunColor) },
      uSunDir: { value: sunDir },
      uFogNear: { value: preset.fogNear },
      uFogFar: { value: preset.fogFar },
      uIslands: { value: islands },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        // Gentle long-period swell displacement
        wp.y += sin(wp.x * 0.022 + uTime * 0.85) * 0.42 + cos(wp.z * 0.026 - uTime * 0.72) * 0.36;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec4 uIslands[8];
      varying vec3 vWorldPos;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(dot(p, vec2(0.082, 0.044)) + t * 1.40) * 0.34;
        w += sin(dot(p, vec2(-0.064, 0.095)) + t * 1.12) * 0.28;
        w += sin(dot(p, vec2(0.175, -0.145)) - t * 2.10) * 0.14;
        w += sin(dot(p, vec2(-0.255, -0.185)) + t * 2.55) * 0.09;
        return w;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float eps = 0.85;
        float hC = waveHeight(p, uTime);
        float hX = waveHeight(p + vec2(eps, 0.0), uTime);
        float hZ = waveHeight(p + vec2(0.0, eps), uTime);

        // High-frequency micro-ripple normal perturbation for sparkling sun glitter
        float g1 = vnoise(p * 0.42 + vec2(uTime * 0.85, -uTime * 0.62)) - 0.5;
        float g2 = vnoise(p * 0.68 - vec2(uTime * 0.72, uTime * 0.94)) - 0.5;
        vec3 n = normalize(vec3((hC - hX) * 0.52 + g1 * 0.16, 1.0, (hC - hZ) * 0.52 + g2 * 0.16));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 sDir = normalize(uSunDir);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.6);

        // Organic fBm-modulated distance to closest island (zero rigid elliptical rings!)
        float orgWarp = (fbm(p * 0.018 + 3.1) - 0.5) * 0.28 + (vnoise(p * 0.055) - 0.5) * 0.10;
        float minDist = 10.0;
        for (int i = 0; i < 8; i++) {
          vec4 isl = uIslands[i];
          vec2 delta = (p - isl.xy) / max(isl.zw, vec2(1.0));
          float r = length(delta) + orgWarp;
          minDist = min(minDist, r);
        }

        // Depth absorption: luminous turquoise reef fading to deep ocean sapphire
        float shallowMask = 1.0 - smoothstep(0.62, 1.48, minDist);
        float deepMod = clamp(0.5 + hC * 0.5, 0.0, 1.0);
        vec3 baseCol = mix(uDeep, uShallow, clamp(shallowMask * 0.92 + deepMod * 0.08, 0.0, 1.0));

        // Animated shallow-reef underwater caustics shimmer
        float caust1 = vnoise(p * 0.17 + vec2(uTime * 0.55, uTime * 0.35));
        float caust2 = vnoise(p * 0.24 - vec2(uTime * 0.42, -uTime * 0.48));
        float caustics = pow(clamp(1.0 - abs(caust1 - caust2) * 3.8, 0.0, 1.0), 3.0);
        baseCol += vec3(0.32, 0.72, 0.68) * caustics * shallowMask * 0.44;

        // Subsurface aquamarine wave-crest glow when looking toward sunlit swells
        float sssDir = pow(max(dot(viewDir, -sDir), 0.0), 4.0);
        float crest = smoothstep(0.12, 0.75, hC);
        baseCol += vec3(0.14, 0.68, 0.64) * (0.28 + sssDir * 0.85) * crest * 0.42;

        // Sky Fresnel reflection
        vec3 col = mix(baseCol, uHorizon * 1.03, fresnel * 0.62);

        // Sparkling sun glitter path + soft broad solar highlight
        vec3 halfVec = normalize(sDir + viewDir);
        float specGlitter = pow(max(dot(n, halfVec), 0.0), 260.0) * 2.15;
        float specBroad = pow(max(dot(n, halfVec), 0.0), 32.0) * 0.24;
        col += uSunColor * (specGlitter + specBroad);

        // Organic lacy shore swash (thin animated foam breaking along natural shoreline)
        float swashMask = smoothstep(1.06, 0.86, minDist) * smoothstep(0.62, 0.82, minDist);
        float foamNoise = fbm(p * 0.095 + vec2(uTime * 0.14, -uTime * 0.11));
        float swashWave = sin(minDist * 28.0 - uTime * 2.1 + foamNoise * 6.5);
        float shoreFoam = swashMask * smoothstep(0.42, 0.88, swashWave * 0.55 + foamNoise * 0.65);
        // Subtle second delicate inner shoreline rim
        float innerRim = smoothstep(0.86, 0.76, minDist) * smoothstep(0.66, 0.76, minDist) * smoothstep(0.38, 0.72, foamNoise);
        float whiteCap = smoothstep(0.58, 0.82, hC + g1 * 0.22) * 0.16;
        col = mix(col, vec3(0.97, 0.99, 1.0), clamp(shoreFoam * 0.78 + innerRim * 0.75 + whiteCap, 0.0, 0.88));

        // Atmospheric aerial perspective melt into horizon
        float distCam = length(cameraPosition - vWorldPos);
        float fogT = smoothstep(uFogNear, uFogFar, distCam);
        col = mix(col, uHorizon, fogT);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Lightweight sunlit cumulus shader with Henyey-Greenstein forward scattering and warm rim lighting.
 */
export function createCloudMaterial(preset) {
  const sunDir = new THREE.Vector3(...preset.sunDir).normalize();
  return new THREE.ShaderMaterial({
    uniforms: {
      uLit: { value: new THREE.Color(preset.cloudLit) },
      uShadow: { value: new THREE.Color(preset.cloudShadow) },
      uSunGlow: { value: new THREE.Color(preset.sunGlow) },
      uSunDir: { value: sunDir },
      uFogColor: { value: new THREE.Color(preset.fogColor) },
      uFogNear: { value: preset.fogNear * 1.15 },
      uFogFar: { value: preset.fogFar * 1.25 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying float vLocalY;
      void main() {
        // Flatten underside of every puff into classic flat-bottom cumulus deck (supports InstancedMesh!)
        vec3 pos = position;
        if (pos.y < 0.0) pos.y *= 0.28;
        vLocalY = pos.y;
        mat4 worldMat = modelMatrix;
        #ifdef USE_INSTANCING
          worldMat = modelMatrix * instanceMatrix;
        #endif
        vec4 wp = worldMat * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(worldMat) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLit;
      uniform vec3 uShadow;
      uniform vec3 uSunGlow;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying float vLocalY;

      void main() {
        vec3 n = normalize(vNormalW);
        vec3 s = normalize(uSunDir);
        vec3 v = normalize(cameraPosition - vWorldPos);

        // Flat cumulus base sits warm-cool shaded while upper domes catch sunlit cream
        float ndl = dot(n, s) * 0.5 + 0.5;
        float topBias = smoothstep(-0.22, 0.72, vLocalY * 0.65 + n.y * 0.55);
        float shade = clamp(mix(ndl, topBias, 0.58), 0.0, 1.0);
        vec3 warmBase = mix(uShadow, uLit * vec3(0.92, 0.90, 0.96), 0.22);
        vec3 col = mix(warmBase, uLit, smoothstep(0.08, 0.80, shade));

        // Henyey-Greenstein-inspired forward scattering silver lining
        float cosTheta = max(dot(-v, s), 0.0);
        float rim = pow(1.0 - max(dot(n, v), 0.0), 2.1);
        float hg = pow(cosTheta, 4.0) * 0.45 + rim * 0.45;
        col += uSunGlow * hg * (0.24 + 0.22 * topBias);

        float distCam = length(cameraPosition - vWorldPos);
        float fogT = smoothstep(uFogNear, uFogFar, distCam);
        col = mix(col, uFogColor, fogT * 0.72);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * True Volumetric God-Ray GLSL lighthouse beam shader (v7.5):
 * Fresnel silhouette fade pow(facing, 2.2) x axial falloff pow(1 - dist, 1.55) x dusk intensity,
 * producing silky atmospheric light shafts with zero hard cone edges.
 */
export function createBeaconBeamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color('#ffda7a') },
      uDuskFactor: { value: 0.45 },
    },
    vertexShader: /* glsl */ `
      varying float vAxial;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        // Cone apex is at origin (vUv.y = 1), wide mouth at far end (vUv.y = 0)
        vAxial = 1.0 - clamp(uv.y, 0.0, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uDuskFactor;
      varying float vAxial;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float facing = abs(dot(normalize(vNormalV), viewDir));
        float edgeSoft = pow(clamp(facing, 0.0, 1.0), 2.2);
        float axialFade = pow(clamp(1.0 - vAxial, 0.0, 1.0), 1.55) * smoothstep(0.0, 0.06, vAxial);
        float intensity = mix(0.24, 0.62, clamp(uDuskFactor, 0.0, 1.0));
        float alpha = edgeSoft * axialFade * intensity;
        if (alpha < 0.004) discard;
        vec3 beamCol = mix(uColor, vec3(1.0, 0.96, 0.84), pow(1.0 - vAxial, 2.2) * 0.45);
        gl_FragColor = vec4(beamCol, alpha);
      }
    `,
  });
}

/**
 * Analytical Kelvin V-wake shader (~19.5 deg diverging cusp arms + frothy centerline stern trail)
 * for moving lagoon sailboats and seaplane water skimming.
 */
export function createKelvinWakeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.78 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        // vUv.y = 0 at bow/stern origin, 1 at far tail; vUv.x = 0..1 across width
        float x = (vUv.x - 0.5) * 2.0;
        float y = clamp(vUv.y, 0.0, 1.0);

        // Diverging Kelvin V-wedge arms expanding linearly with stern distance
        float armPos = 0.06 + y * 0.78;
        float armDist = abs(abs(x) - armPos);
        float arm = exp(-armDist * armDist * 95.0);
        float ripples = 0.65 + 0.35 * sin(y * 34.0 - uTime * 5.2 - abs(x) * 14.0);

        // Frothy center stern slipstream
        float centerFoam = exp(-x * x * 18.0) * (1.0 - y * 0.85) * (0.68 + 0.32 * sin(y * 46.0 - uTime * 6.5));

        // Smooth fade-in behind hull and gradual dissipation at tail
        float env = smoothstep(0.0, 0.08, y) * pow(1.0 - y, 1.35);
        float alpha = clamp((arm * ripples * 0.92 + centerFoam * 0.62) * env * uOpacity, 0.0, 0.90);
        if (alpha < 0.02) discard;

        vec3 col = mix(vec3(0.76, 0.96, 0.98), vec3(0.98, 0.995, 1.0), clamp(arm + centerFoam, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Animated cascading basalt cliff waterfall shader (scrolling turquoise core + bright foam ribbons).
 */
export function createWaterfallFlowMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float edgeMask = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float flow1 = sin(vUv.x * 26.0 + sin(vUv.y * 8.0 + uTime * 3.8) * 1.4) * 0.5 + 0.5;
        float flow2 = sin((vUv.y * 16.0 + uTime * 5.2) + vUv.x * 9.0) * 0.5 + 0.5;
        float foam = smoothstep(0.45, 0.92, flow1 * 0.58 + flow2 * 0.42);
        float splashBase = smoothstep(0.24, 0.0, vUv.y);
        float crestFoam = smoothstep(0.84, 1.0, vUv.y);
        vec3 col = mix(vec3(0.22, 0.74, 0.82), vec3(0.95, 0.99, 1.0), clamp(foam * 0.75 + splashBase * 0.65 + crestFoam * 0.55, 0.0, 1.0));
        float alpha = edgeMask * (0.72 + foam * 0.22 + splashBase * 0.15);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
      }
    `,
  });
}

/**
 * Single-draw-call GPU ambient particle field (Sakura petals, Paris twilight dust,
 * Alpine Fjord snow flurries, or golden Tropics sea-spray/sun motes).
 */
export function createAmbientParticles(biome, anchorX, anchorY, anchorZ, seed = 1) {
  const count = biome === 'fjord' ? 220 : biome === 'japan' ? 180 : 150;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  let s = (seed * 1664525 + 1013904223) >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * 280;
    positions[i * 3 + 1] = rand() * 110;
    positions[i * 3 + 2] = (rand() - 0.5) * 280;
    phases[i] = rand() * Math.PI * 2;
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const colorMap = {
    japan: '#ffc2d6',
    paris: '#ffdf9a',
    fjord: '#eef6ff',
    tropics: '#fff2c2',
  };
  const sizeMap = {
    japan: 7.2,
    paris: 5.4,
    fjord: 6.2,
    tropics: 5.0,
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: biome === 'paris' || biome === 'tropics' ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorMap[biome] || '#fff2c2') },
      uSize: { value: sizeMap[biome] || 5.4 },
      uFallSpeed: { value: biome === 'fjord' ? 14.0 : biome === 'japan' ? 6.5 : 2.2 },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      uniform float uTime;
      uniform float uSize;
      uniform float uFallSpeed;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float drift = uTime * 3.8 + aPhase * 3.0;
        p.x = mod(p.x + drift * 1.4 + 140.0, 280.0) - 140.0;
        p.y = mod(p.y - uTime * uFallSpeed + 110.0, 110.0);
        p.z = mod(p.z + sin(uTime * 0.9 + aPhase) * 8.0 + 140.0, 280.0) - 140.0;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mvPos.z);
        gl_PointSize = clamp(uSize * (160.0 / dist), 1.8, 13.0);
        vAlpha = smoothstep(0.0, 12.0, p.y) * smoothstep(110.0, 82.0, p.y) * (0.45 + 0.35 * sin(uTime * 2.4 + aPhase));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = dot(d, d);
        if (r > 0.25) discard;
        float soft = pow(max(0.0, 1.0 - r * 4.0), 1.8);
        gl_FragColor = vec4(uColor, soft * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geom, mat);
  points.position.set(anchorX, anchorY, anchorZ);
  points.frustumCulled = false;
  return {
    points,
    update(simTime, center) {
      mat.uniforms.uTime.value = simTime;
      if (center) points.position.set(center.x, Math.max(2, center.y - 24), center.z);
    },
  };
}
