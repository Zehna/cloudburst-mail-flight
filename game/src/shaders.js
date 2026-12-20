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

      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(dot(p, vec2(0.085, 0.042)) + t * 1.45) * 0.35;
        w += sin(dot(p, vec2(-0.062, 0.098)) + t * 1.15) * 0.28;
        w += sin(dot(p, vec2(0.18, -0.14)) - t * 2.15) * 0.14;
        w += sin(dot(p, vec2(-0.24, -0.19)) + t * 2.60) * 0.08;
        return w;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float eps = 0.9;
        float hC = waveHeight(p, uTime);
        float hX = waveHeight(p + vec2(eps, 0.0), uTime);
        float hZ = waveHeight(p + vec2(0.0, eps), uTime);
        vec3 n = normalize(vec3((hC - hX) * 0.48, 1.0, (hC - hZ) * 0.48));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.4);

        // Compute organic normalized radial proximity to closest island for reef tint & surf foam
        float shoreWarp = sin(p.x * 0.045 + p.y * 0.032) * 0.065 + cos(p.x * 0.022 - p.y * 0.058) * 0.05;
        float minDist = 10.0;
        for (int i = 0; i < 8; i++) {
          vec4 isl = uIslands[i];
          vec2 delta = (p - isl.xy) / max(isl.zw, vec2(1.0));
          float r = length(delta) + shoreWarp;
          minDist = min(minDist, r);
        }

        // Shallow turquoise lagoon ring fading into deep oceanic cobalt
        float shallowMask = 1.0 - smoothstep(0.68, 1.56, minDist);
        vec3 baseCol = mix(uDeep, uShallow, shallowMask * 0.90 + 0.10 * clamp(0.5 + hC, 0.0, 1.0));

        // Sky reflection blend
        vec3 col = mix(baseCol, uHorizon * 1.02, fresnel * 0.60);

        // Crisp sunlight glints across wave crests
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float specTight = pow(max(dot(n, halfVec), 0.0), 220.0) * 1.55;
        float specSoft = pow(max(dot(n, halfVec), 0.0), 28.0) * 0.22;
        col += uSunColor * (specTight + specSoft);

        // Animated lacy white shoreline surf rings + gentle open-sea whitecaps
        float surfBand = smoothstep(1.18, 0.80, minDist) * smoothstep(0.55, 0.78, minDist);
        float surfRipple = 0.52 + 0.48 * sin(minDist * 38.0 - uTime * 2.2 + sin(p.x * 0.07 + p.y * 0.05) * 2.8);
        float shoreFoam = surfBand * smoothstep(0.38, 0.86, surfRipple);
        float whiteCap = smoothstep(0.56, 0.78, hC) * 0.16;
        col = mix(col, vec3(0.96, 0.985, 1.0), clamp(shoreFoam * 0.76 + whiteCap, 0.0, 0.86));

        // Soft atmospheric horizon blend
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
        // Flatten underside of every puff into classic flat-bottom cumulus deck
        vec3 pos = position;
        if (pos.y < 0.0) pos.y *= 0.28;
        vLocalY = pos.y;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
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
 * Soft additive volumetric amber lighthouse beam cone shader.
 */
export function createBeaconBeamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color('#ffd980') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      void main() {
        vUv = uv;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalV;
      void main() {
        float fade = pow(clamp(vUv.y, 0.0, 1.0), 1.45);
        float edge = pow(abs(vNormalV.z), 0.65);
        gl_FragColor = vec4(uColor, fade * edge * 0.28);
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
