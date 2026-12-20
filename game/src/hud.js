/**
 * Crisp glassmorphic aviation HUD for Cloudburst Mail (v4).
 * Includes baked 256x256 hillshaded Archipelago Tactical Minimap, unified RWY 35 THR distance,
 * scrolling HDG tape, ALT/SPD/VSI/WIND, Fuel/Hull/Throttle bars, boost speed-lines & cloud mist
 * overlays, SVG pitch ladder, 3D waypoint diamond, unobstructed title screen, and S/A/B/C debrief.
 */
import { FUEL_BUOY, RUNWAY, SORTIES, WATER_LEVEL, WORLD_MAPS } from './config.js';
import { AIRCRAFT_CATALOG } from './fleet.js';
import { clamp, wrapAngle, wrapDeg360 } from './random.js';
import { getActiveMapId, getTerrainHeight, runwayLocalToWorld } from './world.js';

function degToCardinal(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

const MAP_EXTENT = 720; // world radius baked into 256x256 offscreen radar texture
const MAP_TEX_SIZE = 256;

export class FlightHUD {
  constructor(rootEl, callbacks) {
    this.root = rootEl;
    this.cb = callbacks;
    this.buildDOM();
    this.miniCtx = this.el.minimapCanvas.getContext('2d');
    this.bakedMaps = new Map();
    this.bakedMapId = null;
    this.bakedMap = this.bakeTerrainMinimap(getActiveMapId());
  }

  /**
   * Dynamically bake a dedicated 256x256 tactical radar heightmap per World Map
   * (Tropics Archipelago, Japan Bay, Continental Paris Seine, or U-Shaped Alpine Fjord).
   */
  bakeTerrainMinimap(mapId = 'tropics') {
    if (this.bakedMaps.has(mapId)) {
      this.bakedMapId = mapId;
      this.bakedMap = this.bakedMaps.get(mapId);
      return this.bakedMap;
    }
    const c = document.createElement('canvas');
    c.width = MAP_TEX_SIZE;
    c.height = MAP_TEX_SIZE;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(MAP_TEX_SIZE, MAP_TEX_SIZE);
    const d = img.data;

    const stepWorld = (MAP_EXTENT * 2) / MAP_TEX_SIZE;
    for (let py = 0; py < MAP_TEX_SIZE; py++) {
      const wz = -MAP_EXTENT + (py + 0.5) * stepWorld;
      for (let px = 0; px < MAP_TEX_SIZE; px++) {
        const wx = -MAP_EXTENT + (px + 0.5) * stepWorld;
        const h = getTerrainHeight(wx, wz, mapId);
        const idx = (py * MAP_TEX_SIZE + px) * 4;

        let r, g, b;
        if (h <= WATER_LEVEL) {
          const shallow = clamp(1 - (-h) / 7.5, 0, 1);
          if (mapId === 'paris') {
            r = 26 + shallow * 24; g = 88 + shallow * 46; b = 126 + shallow * 36;
          } else if (mapId === 'fjord') {
            r = 10 + shallow * 16; g = 46 + shallow * 54; b = 88 + shallow * 46;
          } else {
            r = 11 + shallow * 24; g = 62 + shallow * 108; b = 108 + shallow * 64;
          }
        } else {
          const hx = getTerrainHeight(wx + 8, wz, mapId) - getTerrainHeight(wx - 8, wz, mapId);
          const hz = getTerrainHeight(wx, wz + 8, mapId) - getTerrainHeight(wx, wz - 8, mapId);
          const shade = clamp(0.88 - (hx + hz) * 0.016, 0.58, 1.24);
          if (mapId === 'paris') {
            // Warm Parisian limestone urban blocks + subtle boulevard grid shading
            r = 186 * shade; g = 172 * shade; b = 146 * shade;
          } else if (mapId === 'fjord') {
            if (h > 95) { r = 216 * shade; g = 224 * shade; b = 232 * shade; }
            else if (h > 36) { r = 74 * shade; g = 96 * shade; b = 86 * shade; }
            else { r = 108 * shade; g = 116 * shade; b = 126 * shade; }
          } else if (mapId === 'japan') {
            if (h < 3.4) { r = 152 * shade; g = 148 * shade; b = 140 * shade; }
            else if (h < 34) { r = 92 * shade; g = 136 * shade; b = 88 * shade; }
            else { r = 72 * shade; g = 108 * shade; b = 76 * shade; }
          } else {
            if (h < 3.4) { r = 228 * shade; g = 205 * shade; b = 152 * shade; }
            else if (h < 36) { r = 86 * shade; g = 156 * shade; b = 78 * shade; }
            else { r = 148 * shade; g = 132 * shade; b = 96 * shade; }
          }
        }
        d[idx] = clamp(Math.round(r), 0, 255);
        d[idx + 1] = clamp(Math.round(g), 0, 255);
        d[idx + 2] = clamp(Math.round(b), 0, 255);
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Draw RWY 35 centerline bar directly onto baked map
    const toPx = (wx, wz) => [
      ((wx + MAP_EXTENT) / (MAP_EXTENT * 2)) * MAP_TEX_SIZE,
      ((wz + MAP_EXTENT) / (MAP_EXTENT * 2)) * MAP_TEX_SIZE,
    ];
    const pStart = runwayLocalToWorld(0, RUNWAY.length * 0.48);
    const pEnd = runwayLocalToWorld(0, -RUNWAY.length * 0.48);
    const [x0, y0] = toPx(pStart.x, pStart.z);
    const [x1, y1] = toPx(pEnd.x, pEnd.z);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Regional buoy / landmark pin on radar
    if (mapId === 'tropics') {
      const [fx, fy] = toPx(FUEL_BUOY.x, FUEL_BUOY.z);
      ctx.fillStyle = '#44f298';
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    this.bakedMaps.set(mapId, c);
    this.bakedMapId = mapId;
    this.bakedMap = c;
    return c;
  }

  buildDOM() {
    this.root.innerHTML = `
      <div id="fx-boost" class="fx-layer"></div>
      <div id="fx-cloud" class="fx-layer"></div>
      <div id="fx-lightning" class="fx-layer"></div>
      <svg id="reticle-svg" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice"></svg>

      <!-- Active Flight HUD Layer -->
      <div id="play-layer">
        <!-- Top-center Heading Compass Tape -->
        <div class="compass-wrap glass-pill">
          <div class="compass-readout">
            <span class="lbl">HDG</span>
            <span id="hdg-deg">000°</span>
            <span id="hdg-card" class="lbl">N</span>
          </div>
          <div class="compass-tape-viewport">
            <div class="compass-caret"></div>
            <div id="compass-bug" class="compass-bug"></div>
            <div id="compass-ticks" class="compass-ticks"></div>
          </div>
        </div>

        <!-- Top-left Primary Flight Metrics -->
        <div class="panel-left">
          <div class="sortie-tag glass-pill">
            <span class="sortie-dot"></span>
            <span id="sortie-label" class="sortie-name">SORTIE 01 · REEF RINGS</span>
          </div>
          <div class="primary-metrics glass-pill">
            <div class="metric-block">
              <span class="metric-label">SPD</span>
              <span class="metric-val"><span id="spd-kt">112</span><span class="metric-unit">KT</span></span>
              <span id="thr-pct" class="metric-sub">THR 72%</span>
            </div>
            <div class="metric-block">
              <span class="metric-label">ALT</span>
              <span class="metric-val"><span id="alt-m">86</span><span class="metric-unit">M</span></span>
              <span id="alt-ft" class="metric-sub">282 FT</span>
            </div>
            <div class="wind-row">
              <span>VSI <span id="vsi-val" class="accent">+0 FPM</span></span>
              <span>WIND <span id="wind-val" class="accent">5KT</span></span>
            </div>
          </div>
        </div>

        <!-- Top-right Score, Mission & Aircraft Bars -->
        <div class="panel-right">
          <div class="score-box glass-pill">
            <div class="score-top">
              <span id="score-val" class="score-num">0</span>
              <span id="combo-val" class="combo-badge">×1</span>
            </div>
            <div class="objective-row">
              <span id="obj-label">RINGS</span>
              <span id="obj-val" class="obj-val">0/12</span>
            </div>
            <div class="objective-row" id="drop-row" style="display:none">
              <span>DROPS</span>
              <span id="drop-val" class="obj-val">0/4</span>
            </div>
          </div>
          <div class="bars-box glass-pill">
            <div class="bar-row">
              <span>FUEL</span>
              <div class="bar-track"><div id="bar-fuel" class="bar-fill fuel"></div></div>
              <span id="txt-fuel" style="text-align:right">100%</span>
            </div>
            <div class="bar-row">
              <span>HULL</span>
              <div class="bar-track"><div id="bar-hull" class="bar-fill hull"></div></div>
              <span id="txt-hull" style="text-align:right">100%</span>
            </div>
            <div class="bar-row">
              <span>THR</span>
              <div class="bar-track"><div id="bar-thr" class="bar-fill thr"></div></div>
              <span id="txt-thr" style="text-align:right">72%</span>
            </div>
          </div>
          <div class="hud-actions">
            <button id="btn-cam" class="icon-btn" title="Cycle camera (C)">CAM: CHASE</button>
            <button id="btn-mute" class="icon-btn" title="Toggle audio (M)">SFX</button>
            <button id="btn-reset" class="icon-btn" title="Restart sortie (R)">RST</button>
          </div>
        </div>

        <!-- Alert / Status Banner -->
        <div id="alert-banner" class="alert-banner hidden"></div>

        <!-- 3D Projected Waypoint Diamond -->
        <div id="wp-bracket" class="wp-bracket">
          <div id="wp-diamond" class="wp-diamond"></div>
          <div id="wp-label" class="wp-label">RING 1 · 180M</div>
        </div>

        <!-- Lower-left Tactical Archipelago Radar Minimap + Flight Attitude Readout -->
        <div id="mini-gauge" class="mini-gauge-wrap glass-pill">
          <canvas id="minimap-canvas" width="244" height="244"></canvas>
          <div class="mini-stats">
            <div class="row"><span class="k">BANK</span><span id="mini-bank" class="v">0°</span></div>
            <div class="row"><span class="k">PITCH</span><span id="mini-pitch" class="v">0°</span></div>
            <div class="row"><span class="k">TIME</span><span id="mini-time" class="v">00:00</span></div>
            <div class="row"><span class="k">STATE</span><span id="mini-state" class="v boost">CRUISE</span></div>
          </div>
        </div>

        <!-- Lower-center compact key hint -->
        <div id="controls-bar" class="controls-bar glass-pill">
          <kbd>W/S</kbd> Pitch · <kbd>A/D</kbd> Bank · <kbd>Q/E</kbd> Yaw · <kbd>Shift</kbd> Boost · <kbd>Space</kbd> Flaps/Brake · <kbd>C</kbd> Cam · <kbd>F</kbd> Drop · <kbd>R</kbd> Reset
        </div>

        <!-- Lower-right Runway / PAPI Glideslope Card (unified THR threshold distance!) -->
        <div class="approach-card glass-pill">
          <div class="approach-head">
            <span>${RUNWAY.label} THR</span>
            <span id="rwy-dist">590 M</span>
          </div>
          <div id="papi-lights" class="papi-lights">
            <span class="papi-lamp white"></span>
            <span class="papi-lamp white"></span>
            <span class="papi-lamp red"></span>
            <span class="papi-lamp red"></span>
          </div>
          <div id="rwy-slope" class="approach-sub">GLIDE -3.1° · ON PATH</div>
        </div>
      </div>

      <!-- Title Screen Overlay (4 World Maps · 6 Aircraft Fleet · 3 Sorties) -->
      <div id="title-layer" class="title-screen hidden">
        <div class="title-head">
          <span class="title-eyebrow">WORLD COURIER FLEET · 4 MAPS · 6 AIRCRAFT</span>
          <h1 class="title-logo">CLOUDBURST MAIL</h1>
          <p class="title-sub">Tropics · Japan Bay · Paris Seine · Alpine Fjord</p>
        </div>
        <div class="title-dock glass-pill">
          <div class="picker-strip" id="map-picker"><span class="picker-tag">WORLD</span></div>
          <div class="picker-strip" id="fleet-picker"><span class="picker-tag">FLEET</span></div>
          <div class="dock-row">
            <div id="sortie-picker" class="sortie-picker"></div>
            <button id="btn-play" class="btn-play">PLAY</button>
          </div>
        </div>
      </div>

      <!-- Courier Flight Log Debrief Modal (with S/A/B/C rating badge, 4 World Stamps & 6 Aircraft Fleet) -->
      <div id="debrief-layer" class="debrief-wrap hidden">
        <div class="debrief-card glass-pill">
          <div class="debrief-head-row">
            <div>
              <span id="deb-badge" class="debrief-badge">COURIER FLIGHT LOG</span>
              <h2 id="deb-title" class="debrief-title" style="margin-top:6px">Mail Delivered!</h2>
            </div>
            <div id="deb-grade" class="debrief-grade">S</div>
          </div>
          <p id="deb-reason" class="debrief-reason"></p>
          <div id="deb-grid" class="debrief-grid"></div>
          <div id="deb-stamps" class="debrief-stamps"></div>
          <div id="deb-fleet" class="fleet-strip">WORLD FLEET · 6 PLAYABLE AIRCRAFT · 4 GLOBAL MAPS</div>
          <div class="debrief-btns">
            <button id="btn-deb-menu" class="btn-secondary">SORTIES</button>
            <button id="btn-deb-retry" class="btn-secondary">FLY AGAIN</button>
            <button id="btn-deb-next" class="btn-play" style="padding:10px 20px;font-size:13px">NEXT SORTIE</button>
          </div>
        </div>
      </div>
    `;

    this.el = {
      fxBoost: this.root.querySelector('#fx-boost'),
      fxCloud: this.root.querySelector('#fx-cloud'),
      fxLightning: this.root.querySelector('#fx-lightning'),
      reticle: this.root.querySelector('#reticle-svg'),
      playLayer: this.root.querySelector('#play-layer'),
      titleLayer: this.root.querySelector('#title-layer'),
      debriefLayer: this.root.querySelector('#debrief-layer'),
      hdgDeg: this.root.querySelector('#hdg-deg'),
      hdgCard: this.root.querySelector('#hdg-card'),
      compassTicks: this.root.querySelector('#compass-ticks'),
      compassBug: this.root.querySelector('#compass-bug'),
      sortieLabel: this.root.querySelector('#sortie-label'),
      spdKt: this.root.querySelector('#spd-kt'),
      thrPct: this.root.querySelector('#thr-pct'),
      altM: this.root.querySelector('#alt-m'),
      altFt: this.root.querySelector('#alt-ft'),
      vsiVal: this.root.querySelector('#vsi-val'),
      windVal: this.root.querySelector('#wind-val'),
      scoreVal: this.root.querySelector('#score-val'),
      comboVal: this.root.querySelector('#combo-val'),
      objLabel: this.root.querySelector('#obj-label'),
      objVal: this.root.querySelector('#obj-val'),
      dropRow: this.root.querySelector('#drop-row'),
      dropVal: this.root.querySelector('#drop-val'),
      barFuel: this.root.querySelector('#bar-fuel'),
      barHull: this.root.querySelector('#bar-hull'),
      barThr: this.root.querySelector('#bar-thr'),
      txtFuel: this.root.querySelector('#txt-fuel'),
      txtHull: this.root.querySelector('#txt-hull'),
      txtThr: this.root.querySelector('#txt-thr'),
      btnCam: this.root.querySelector('#btn-cam'),
      btnMute: this.root.querySelector('#btn-mute'),
      btnReset: this.root.querySelector('#btn-reset'),
      alertBanner: this.root.querySelector('#alert-banner'),
      wpBracket: this.root.querySelector('#wp-bracket'),
      wpDiamond: this.root.querySelector('#wp-diamond'),
      wpLabel: this.root.querySelector('#wp-label'),
      miniGauge: this.root.querySelector('#mini-gauge'),
      minimapCanvas: this.root.querySelector('#minimap-canvas'),
      miniBank: this.root.querySelector('#mini-bank'),
      miniPitch: this.root.querySelector('#mini-pitch'),
      miniTime: this.root.querySelector('#mini-time'),
      miniState: this.root.querySelector('#mini-state'),
      controlsBar: this.root.querySelector('#controls-bar'),
      rwyDist: this.root.querySelector('#rwy-dist'),
      papiLights: this.root.querySelector('#papi-lights'),
      rwySlope: this.root.querySelector('#rwy-slope'),
      mapPicker: this.root.querySelector('#map-picker'),
      fleetPicker: this.root.querySelector('#fleet-picker'),
      sortiePicker: this.root.querySelector('#sortie-picker'),
      btnPlay: this.root.querySelector('#btn-play'),
      debBadge: this.root.querySelector('#deb-badge'),
      debTitle: this.root.querySelector('#deb-title'),
      debGrade: this.root.querySelector('#deb-grade'),
      debReason: this.root.querySelector('#deb-reason'),
      debGrid: this.root.querySelector('#deb-grid'),
      debStamps: this.root.querySelector('#deb-stamps'),
      debFleet: this.root.querySelector('#deb-fleet'),
      btnDebMenu: this.root.querySelector('#btn-deb-menu'),
      btnDebRetry: this.root.querySelector('#btn-deb-retry'),
      btnDebNext: this.root.querySelector('#btn-deb-next'),
    };

    WORLD_MAPS.forEach((m) => {
      const btn = document.createElement('button');
      btn.className = 'mini-chip';
      btn.dataset.mapId = m.id;
      btn.textContent = `${m.code} · ${m.badge}`;
      btn.addEventListener('click', () => this.cb.onSelectMap && this.cb.onSelectMap(m.id));
      this.el.mapPicker.appendChild(btn);
    });

    AIRCRAFT_CATALOG.forEach((a, idx) => {
      const btn = document.createElement('button');
      btn.className = 'mini-chip';
      btn.dataset.planeId = a.id;
      btn.textContent = `[${idx + 1}] ${a.name}`;
      btn.title = `${a.role} — ${a.short}`;
      btn.addEventListener('click', () => this.cb.onSelectAircraft && this.cb.onSelectAircraft(a.id));
      this.el.fleetPicker.appendChild(btn);
    });

    SORTIES.forEach((s) => {
      const btn = document.createElement('button');
      btn.className = 'sortie-chip';
      btn.dataset.sortieId = String(s.id);
      btn.innerHTML = `<div class="num">${s.code}</div><div class="name">${s.title}</div><div class="desc">${s.short}</div>`;
      btn.addEventListener('click', () => this.cb.onSelectSortie(s.id));
      this.el.sortiePicker.appendChild(btn);
    });

    this.el.btnPlay.addEventListener('click', () => this.cb.onStart());
    this.el.btnCam.addEventListener('click', () => this.cb.onCycleCamera());
    this.el.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.el.btnReset.addEventListener('click', () => this.cb.onRestart());
    this.el.btnDebMenu.addEventListener('click', () => this.cb.onMenu());
    this.el.btnDebRetry.addEventListener('click', () => this.cb.onRestart());
    this.el.btnDebNext.addEventListener('click', () => this.cb.onNextSortie());
  }

  /**
   * Draw north-up, player-centered archipelago tactical radar minimap.
   */
  drawMinimap(state, sortie, rings, drops, activeTarget, timeSec) {
    const ctx = this.miniCtx;
    const s = 244;
    const c = s * 0.5;
    const radarRangeM = 540; // world meters from center to radar rim
    const pxPerM = (c - 6) / radarRangeM;

    ctx.clearRect(0, 0, s, s);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, c - 3, 0, Math.PI * 2);
    ctx.clip();

    // Ocean backdrop
    ctx.fillStyle = '#0c3f6b';
    ctx.fillRect(0, 0, s, s);

    // Draw baked hillshaded terrain centered on player (north-up!)
    const mapPxSpan = (MAP_EXTENT * 2) * pxPerM;
    const dx = c - (state.x + MAP_EXTENT) * pxPerM;
    const dy = c - (state.z + MAP_EXTENT) * pxPerM;
    ctx.drawImage(this.bakedMap, dx, dy, mapPxSpan, mapPxSpan);

    // Subtle concentric radar range rings
    ctx.strokeStyle = 'rgba(255, 245, 220, 0.16)';
    ctx.lineWidth = 1.5;
    for (const frac of [0.38, 0.72]) {
      ctx.beginPath();
      ctx.arc(c, c, (c - 4) * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    const toRadar = (wx, wz) => [c + (wx - state.x) * pxPerM, c + (wz - state.z) * pxPerM];

    // Draw remaining & cleared golden wind rings
    const activeRingIdx = rings.find((r) => !r.cleared)?.index ?? -1;
    for (const r of rings) {
      const [rx, ry] = toRadar(r.x, r.z);
      if (Math.hypot(rx - c, ry - c) > c - 4) continue;
      if (r.cleared) {
        ctx.fillStyle = 'rgba(86, 224, 149, 0.75)';
        ctx.beginPath();
        ctx.arc(rx, ry, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (r.index === activeRingIdx) {
        const pulse = 7 + Math.sin(timeSec * 6) * 2.2;
        ctx.strokeStyle = '#ffe580';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(rx, ry, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffd24d';
        ctx.beginPath();
        ctx.arc(rx, ry, 4.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(245, 185, 66, 0.85)';
        ctx.beginPath();
        ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw mail drop barges (Sortie 2)
    for (const d of drops) {
      const [bx, by] = toRadar(d.x, d.z);
      if (Math.hypot(bx - c, by - c) > c - 4) continue;
      ctx.fillStyle = d.hit ? '#56e095' : '#5ee6e8';
      ctx.fillRect(bx - 4, by - 4, 8, 8);
    }

    // Dashed bearing guide line to active objective (ring, barge, or RWY 35 THR)
    if (activeTarget) {
      const [tx, ty] = toRadar(activeTarget.x, activeTarget.z);
      ctx.save();
      ctx.strokeStyle = activeTarget.kind === 'runway' ? 'rgba(126, 242, 154, 0.85)' : 'rgba(255, 224, 120, 0.75)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }

    // Wind vector arrow indicator in upper-right rim
    const wRad = (sortie.windDirDeg * Math.PI) / 180;
    ctx.save();
    ctx.translate(s - 34, 34);
    ctx.fillStyle = 'rgba(8, 18, 32, 0.65)';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(wRad);
    ctx.strokeStyle = '#5ee6e8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, -8);
    ctx.lineTo(-4, -3);
    ctx.moveTo(0, -8);
    ctx.lineTo(4, -3);
    ctx.stroke();
    ctx.restore();

    // Player aircraft heading chevron at radar center
    const hdgRad = -state.yaw;
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(hdgRad);
    ctx.fillStyle = '#ff583d';
    ctx.strokeStyle = '#fff9e6';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9, 10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Cardinal "N" badge at top rim
    ctx.fillStyle = '#ffe58c';
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('N', c, 7);

    ctx.restore();
  }

  drawReticle(state, cameraMode) {
    const opacity = cameraMode === 'cockpit' ? 0.56 : 0.28;
    const rollDeg = (state.roll * 180) / Math.PI;
    const pitchPx = (state.pitch * 180) / Math.PI * 4.2;
    const parts = [];
    parts.push(`<g transform="translate(640,360) rotate(${rollDeg.toFixed(1)}) translate(0,${pitchPx.toFixed(1)})" opacity="${opacity}">`);
    for (const deg of [-20, -10, 0, 10, 20]) {
      const y = -deg * 4.2;
      const w = deg === 0 ? 74 : 42;
      const stroke = deg === 0 ? '#ffe59c' : '#f8f2e4';
      const sw = deg === 0 ? 2 : 1.5;
      parts.push(`<line x1="${-w}" y1="${y}" x2="-16" y2="${y}" stroke="${stroke}" stroke-width="${sw}"/>`);
      parts.push(`<line x1="16" y1="${y}" x2="${w}" y2="${y}" stroke="${stroke}" stroke-width="${sw}"/>`);
      if (deg !== 0) {
        parts.push(`<text x="${w + 8}" y="${y + 4}" fill="#fff6df" font-size="11" font-family="ui-monospace,monospace" font-weight="700">${deg > 0 ? '+' : ''}${deg}</text>`);
      }
    }
    parts.push('</g>');
    parts.push(`<g transform="translate(640,360)" opacity="${opacity + 0.14}">`);
    parts.push(`<path d="M -22 0 L -8 0 L -4 6 L 0 0 L 4 6 L 8 0 L 22 0" fill="none" stroke="#ffd866" stroke-width="2.2" stroke-linecap="round"/>`);
    parts.push('</g>');
    this.el.reticle.innerHTML = parts.join('');
  }

  update(screen, state, sortie, rings, drops, cameraMode, muted, activeTarget, wpScreen, rwyThreshDistM, glideslopeDeg, fxState, timeSec, mapSpec = null, planeSpec = null) {
    this.el.titleLayer.classList.toggle('hidden', screen !== 'start');
    this.el.playLayer.classList.toggle('hidden', screen !== 'play');
    this.el.reticle.classList.toggle('hidden', screen !== 'play');
    this.el.debriefLayer.classList.toggle('hidden', screen !== 'end');

    // Screen-space VFX overlays
    this.el.fxBoost.style.opacity = screen === 'play' ? String(fxState.boostAlpha.toFixed(2)) : '0';
    this.el.fxCloud.style.opacity = screen === 'play' ? String(fxState.cloudMist.toFixed(2)) : '0';
    this.el.fxLightning.style.opacity = screen === 'play' ? String(fxState.lightningAlpha.toFixed(2)) : '0';

    if (screen === 'start') {
      this.el.sortiePicker.querySelectorAll('.sortie-chip').forEach((chip) => {
        chip.classList.toggle('active', Number(chip.dataset.sortieId) === sortie.id);
      });
      if (mapSpec) {
        this.el.mapPicker.querySelectorAll('.mini-chip').forEach((chip) => {
          chip.classList.toggle('active', chip.dataset.mapId === mapSpec.id);
        });
      }
      if (planeSpec) {
        this.el.fleetPicker.querySelectorAll('.mini-chip').forEach((chip) => {
          chip.classList.toggle('active', chip.dataset.planeId === planeSpec.id);
        });
      }
      return;
    }

    const hdgDeg = wrapDeg360((-state.yaw * 180) / Math.PI);
    this.el.hdgDeg.textContent = `${String(Math.round(hdgDeg)).padStart(3, '0')}°`;
    this.el.hdgCard.textContent = degToCardinal(hdgDeg);

    const tickHtml = [];
    const span = 120;
    const startDeg = Math.floor((hdgDeg - span * 0.5) / 10) * 10;
    for (let d = startDeg; d <= hdgDeg + span * 0.5; d += 10) {
      const wrapped = wrapDeg360(d);
      const frac = 0.5 + (d - hdgDeg) / span;
      if (frac < 0 || frac > 1) continue;
      const isCard = wrapped % 90 === 0;
      const isMajor = wrapped % 30 === 0;
      const lbl = isCard ? degToCardinal(wrapped) : isMajor ? String(wrapped) : '';
      tickHtml.push(
        `<div class="compass-tick ${isMajor ? 'major' : ''} ${isCard ? 'cardinal' : ''}" style="left:${(frac * 100).toFixed(1)}%"><span class="bar"></span>${lbl ? `<span>${lbl}</span>` : ''}</div>`
      );
    }
    this.el.compassTicks.innerHTML = tickHtml.join('');

    if (activeTarget) {
      const bearRad = Math.atan2(-(activeTarget.x - state.x), -(activeTarget.z - state.z));
      const bearDeg = wrapDeg360((-bearRad * 180) / Math.PI);
      const diffDeg = ((wrapAngle(((bearDeg - hdgDeg) * Math.PI) / 180)) * 180) / Math.PI;
      const bugFrac = clamp(0.5 + diffDeg / span, 0.04, 0.96);
      this.el.compassBug.style.left = `${(bugFrac * 100).toFixed(1)}%`;
      this.el.compassBug.classList.toggle('runway', activeTarget.kind === 'runway');
    }

    const spdKt = Math.round(state.speed * 1.94384);
    const altM = Math.max(0, Math.round(state.y));
    const altFt = Math.max(0, Math.round(state.y * 3.28084));
    const vsiFpm = Math.round(state.vy * 196.85);
    if (mapSpec && mapSpec.id !== this.bakedMapId) {
      this.bakeTerrainMinimap(mapSpec.id);
    }
    if (mapSpec && planeSpec) {
      this.el.sortieLabel.textContent = `${mapSpec.badge} · ${planeSpec.name.toUpperCase()}`;
    } else {
      this.el.sortieLabel.textContent = `${sortie.code} · ${sortie.title.toUpperCase()}`;
    }
    this.el.spdKt.textContent = String(spdKt);
    this.el.spdKt.style.color = state.stallWarning ? '#ff6958' : '#ffffff';
    this.el.thrPct.textContent = state.boosting ? 'BOOST!' : state.braking ? 'FLAPS/BRK' : `THR ${Math.round(state.throttle * 100)}%`;
    this.el.altM.textContent = String(altM);
    this.el.altM.style.color = state.lowAltWarning ? '#ff6958' : '#ffffff';
    this.el.altFt.textContent = `${altFt} FT`;
    this.el.vsiVal.textContent = `${vsiFpm >= 0 ? '+' : ''}${vsiFpm} FPM`;
    this.el.windVal.textContent = `${sortie.windSpeedKt}KT`;

    this.el.scoreVal.textContent = state.score.toLocaleString();
    this.el.comboVal.textContent = `×${state.combo}`;
    this.el.objLabel.textContent = 'RINGS';
    this.el.objVal.textContent = `${state.ringsCleared}/${sortie.ringCount}`;
    if (sortie.mode === 'drop') {
      this.el.dropRow.style.display = 'flex';
      this.el.dropVal.textContent = `${state.dropsHit}/${sortie.dropTargets.length}`;
    } else {
      this.el.dropRow.style.display = 'none';
    }

    const fuelP = Math.round(state.fuel);
    const hullP = Math.round(state.hull);
    const thrP = Math.round(state.throttle * 100);
    this.el.barFuel.style.width = `${fuelP}%`;
    this.el.barFuel.classList.toggle('warn', fuelP < 25);
    this.el.txtFuel.textContent = `${fuelP}%`;
    this.el.barHull.style.width = `${hullP}%`;
    this.el.barHull.classList.toggle('warn', hullP < 38);
    this.el.txtHull.textContent = `${hullP}%`;
    this.el.barThr.style.width = `${thrP}%`;
    this.el.txtThr.textContent = state.boosting ? 'MAX' : `${thrP}%`;

    this.el.btnCam.textContent = `CAM: ${cameraMode.toUpperCase()}`;
    this.el.btnMute.textContent = muted ? 'MUTED' : 'SFX';

    // Show Tactical Archipelago Radar Minimap in BOTH Chase & Cockpit views (compact pill in cockpit)
    this.el.miniGauge.classList.toggle('compact', cameraMode === 'cockpit');
    this.drawMinimap(state, sortie, rings, drops, activeTarget, timeSec);
    if (cameraMode !== 'cockpit') {
      this.el.miniBank.textContent = `${Math.round((state.roll * 180) / Math.PI)}°`;
      this.el.miniPitch.textContent = `${Math.round((state.pitch * 180) / Math.PI)}°`;
      const mins = Math.floor(state.elapsed / 60);
      const secs = Math.floor(state.elapsed % 60);
      this.el.miniTime.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      this.el.miniState.textContent = state.onWater
        ? 'WATER'
        : state.onRunway
          ? 'RUNWAY'
          : state.boosting || state.boostTimer > 0
            ? 'BOOST'
            : state.stallWarning
              ? 'STALL'
              : 'CRUISE';
      this.el.miniState.className = `v ${state.stallWarning ? 'warn' : 'boost'}`;
    }

    // Unified RWY 35 THR (threshold) distance & PAPI Glideslope card
    this.el.rwyDist.textContent = `${Math.round(rwyThreshDistM)} M`;
    const whiteCount = clamp(Math.round((glideslopeDeg - 1.5) / 1.1), 0, 4);
    const lamps = this.el.papiLights.children;
    for (let i = 0; i < 4; i++) {
      lamps[i].className = `papi-lamp ${i < whiteCount ? 'white' : 'red'}`;
    }
    const slopeStatus = rwyThreshDistM > 320
      ? 'INBOUND'
      : glideslopeDeg < 2.2 ? 'TOO LOW' : glideslopeDeg > 4.4 ? 'HIGH' : 'ON PATH';
    this.el.rwySlope.textContent = rwyThreshDistM > 320
      ? `HDG 347° · ${slopeStatus}`
      : `GLIDE -${glideslopeDeg.toFixed(1)}° · ${slopeStatus}`;

    // Alert / Bonus Banner
    let alertText = '';
    let alertInfo = false;
    if (state.lowAltWarning) alertText = 'PULL UP · LOW ALTITUDE';
    else if (state.stallWarning) alertText = 'STALL WARNING · ADD THROTTLE';
    else if (state.bannerText) { alertText = state.bannerText; alertInfo = !state.bannerText.includes('GRAZE') && !state.bannerText.includes('HIT'); }
    else if (state.fuel < 20 && !state.ended) alertText = 'LOW FUEL · HARBOR BUOY TO REFUEL';
    else if (state.refueling) { alertText = 'REFUELING AT HARBOR BUOY'; alertInfo = true; }
    else if (state.paused) { alertText = 'PAUSED · PRESS P TO RESUME'; alertInfo = true; }
    this.el.alertBanner.classList.toggle('hidden', !alertText);
    if (alertText) {
      this.el.alertBanner.textContent = alertText;
      this.el.alertBanner.classList.toggle('info', alertInfo);
    }

    // 3D Projected Waypoint Bracket
    if (activeTarget && wpScreen && screen === 'play') {
      this.el.wpBracket.classList.remove('hidden');
      this.el.wpBracket.style.left = `${wpScreen.x.toFixed(1)}px`;
      this.el.wpBracket.style.top = `${wpScreen.y.toFixed(1)}px`;
      this.el.wpDiamond.className = `wp-diamond ${activeTarget.kind === 'drop' ? 'drop' : activeTarget.kind === 'runway' ? 'runway' : ''}`;
      this.el.wpLabel.textContent = `${activeTarget.label} · ${Math.round(activeTarget.dist)}M`;
    } else {
      this.el.wpBracket.classList.add('hidden');
    }

    if (screen === 'play') this.drawReticle(state, cameraMode);

    if (screen === 'end' && state.telemetry) {
      const t = state.telemetry;
      const isCrash = t.rating === 'CRASH' || t.rating === 'DITCH';
      this.el.debBadge.textContent = state.endBadge || t.rating;
      this.el.debBadge.classList.toggle('crash', isCrash);
      this.el.debTitle.textContent = state.endTitle || 'Sortie Complete';
      this.el.debGrade.textContent = t.grade || (isCrash ? 'C' : 'A');
      this.el.debGrade.classList.toggle('crash', isCrash);
      this.el.debReason.textContent = state.endReason || '';
      const sinkMs = (t.sinkFpm / 196.85).toFixed(1);
      const totalSec = Math.round(parseFloat(t.timeSec) || 0);
      const timeFmt = `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
      this.el.debGrid.innerHTML = [
        ['TOTAL SCORE', t.score.toLocaleString()],
        ['SINK RATE', `-${sinkMs} M/S`],
        ['CENTERLINE', `${t.centerlineM} M`],
        ['SORTIE TIME', timeFmt],
        ['FUEL BONUS', `+${t.fuelBonus ?? Math.round(t.fuelPct * 8)}`],
        ['HULL INTEGRITY', `${t.hullPct}%`],
      ].map(([k, v]) => `<div class="debrief-cell"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');

      const completedCount = t.stampsCompleted ?? (isCrash ? 1 : 4);
      const stampNames = ['01 TROPICS', '02 JAPAN', '03 PARIS', '04 FJORD'];
      this.el.debStamps.innerHTML = stampNames
        .map((lbl, idx) => {
          const done = idx < completedCount;
          return `<div class="stamp-pill ${done ? 'done' : ''}">${lbl} ${done ? '✓' : '·'}</div>`;
        })
        .join('');
      if (this.el.debFleet && planeSpec) {
        this.el.debFleet.textContent = `AIRFRAME: ${planeSpec.name.toUpperCase()} · 6-AIRCRAFT WORLD FLEET · 4 GLOBAL MAPS`;
      }
    }
  }
}
