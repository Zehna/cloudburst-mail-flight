/**
 * Crisp glassmorphic aviation HUD for Cloudburst Mail.
 * Renders scrolling HDG compass tape, ALT/SPD/VSI/WIND, mission progress, Fuel/Hull bars,
 * mini brass attitude dial, PAPI glideslope card, pitch ladder + FPV, 3D waypoint bracket,
 * unobstructed title screen, and landing/crash telemetry debrief.
 */
import { RUNWAY, SORTIES } from './config.js';
import { clamp, wrapAngle, wrapDeg360 } from './random.js';

function degToCardinal(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export class FlightHUD {
  constructor(rootEl, callbacks) {
    this.root = rootEl;
    this.cb = callbacks;
    this.lastScreen = '';
    this.buildDOM();
    this.miniCtx = this.el.miniCanvas.getContext('2d');
  }

  buildDOM() {
    this.root.innerHTML = `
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

        <!-- Lower-left Mini Brass Attitude Card (shown in chase view) -->
        <div id="mini-gauge" class="mini-gauge-wrap glass-pill">
          <canvas id="mini-attitude" width="136" height="136"></canvas>
          <div class="mini-stats">
            <div class="row"><span class="k">BANK</span><span id="mini-bank" class="v">0°</span></div>
            <div class="row"><span class="k">PITCH</span><span id="mini-pitch" class="v">0°</span></div>
            <div class="row"><span class="k">TIME</span><span id="mini-time" class="v">00:00</span></div>
            <div class="row"><span class="k">STATE</span><span id="mini-state" class="v boost">CRUISE</span></div>
          </div>
        </div>

        <!-- Lower-center compact key hint -->
        <div id="controls-bar" class="controls-bar glass-pill">
          <kbd>W/S</kbd> Pitch · <kbd>A/D</kbd> Bank · <kbd>Q/E</kbd> Rudder · <kbd>Shift</kbd> Boost · <kbd>C</kbd> Cam · <kbd>F</kbd> Drop · <kbd>R</kbd> Reset
        </div>

        <!-- Lower-right Runway / PAPI Glideslope Card -->
        <div class="approach-card glass-pill">
          <div class="approach-head">
            <span>${RUNWAY.label}</span>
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

      <!-- Title Screen Overlay -->
      <div id="title-layer" class="title-screen hidden">
        <div class="title-head">
          <span class="title-eyebrow">BEACON BLUFF COURIER SERVICE</span>
          <h1 class="title-logo">CLOUDBURST MAIL</h1>
          <p class="title-sub">Tropical Float Biplane · 3 Sorties · Sunlit Archipelago</p>
        </div>
        <div class="title-dock glass-pill">
          <div id="sortie-picker" class="sortie-picker"></div>
          <button id="btn-play" class="btn-play">PLAY</button>
        </div>
      </div>

      <!-- Debrief / Landing / Crash Modal -->
      <div id="debrief-layer" class="debrief-wrap hidden">
        <div class="debrief-card glass-pill">
          <span id="deb-badge" class="debrief-badge">TOUCHDOWN</span>
          <h2 id="deb-title" class="debrief-title">Mail Delivered!</h2>
          <p id="deb-reason" class="debrief-reason"></p>
          <div id="deb-grid" class="debrief-grid"></div>
          <div class="debrief-btns">
            <button id="btn-deb-menu" class="btn-secondary">SORTIES</button>
            <button id="btn-deb-retry" class="btn-secondary">FLY AGAIN</button>
            <button id="btn-deb-next" class="btn-play" style="padding:10px 20px;font-size:13px">NEXT SORTIE</button>
          </div>
        </div>
      </div>
    `;

    this.el = {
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
      miniCanvas: this.root.querySelector('#mini-attitude'),
      miniBank: this.root.querySelector('#mini-bank'),
      miniPitch: this.root.querySelector('#mini-pitch'),
      miniTime: this.root.querySelector('#mini-time'),
      miniState: this.root.querySelector('#mini-state'),
      controlsBar: this.root.querySelector('#controls-bar'),
      rwyDist: this.root.querySelector('#rwy-dist'),
      papiLights: this.root.querySelector('#papi-lights'),
      rwySlope: this.root.querySelector('#rwy-slope'),
      sortiePicker: this.root.querySelector('#sortie-picker'),
      btnPlay: this.root.querySelector('#btn-play'),
      debBadge: this.root.querySelector('#deb-badge'),
      debTitle: this.root.querySelector('#deb-title'),
      debReason: this.root.querySelector('#deb-reason'),
      debGrid: this.root.querySelector('#deb-grid'),
      btnDebMenu: this.root.querySelector('#btn-deb-menu'),
      btnDebRetry: this.root.querySelector('#btn-deb-retry'),
      btnDebNext: this.root.querySelector('#btn-deb-next'),
    };

    // Build sortie selector cards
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

  drawMiniAttitude(state) {
    const ctx = this.miniCtx;
    const s = 136;
    const c = s * 0.5;
    ctx.clearRect(0, 0, s, s);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, c - 6, 0, Math.PI * 2);
    ctx.clip();

    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(state.roll);
    const pOff = -state.pitch * s * 0.72;
    ctx.fillStyle = '#2570b8';
    ctx.fillRect(-s, -s + pOff, s * 2, s);
    ctx.fillStyle = '#8e5b2e';
    ctx.fillRect(-s, pOff, s * 2, s);
    ctx.strokeStyle = '#fffdf5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-s, pOff);
    ctx.lineTo(s, pOff);
    ctx.stroke();
    ctx.restore();

    // Fixed wings reference
    ctx.strokeStyle = '#ffe078';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(c - 32, c);
    ctx.lineTo(c - 10, c);
    ctx.lineTo(c - 10, c + 8);
    ctx.moveTo(c + 32, c);
    ctx.lineTo(c + 10, c);
    ctx.lineTo(c + 10, c + 8);
    ctx.stroke();
    ctx.fillStyle = '#ffe078';
    ctx.beginPath();
    ctx.arc(c, c, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Brushed brass outer bezel ring
    ctx.strokeStyle = '#e5b74e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(c, c, c - 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawReticle(state, cameraMode) {
    const opacity = cameraMode === 'cockpit' ? 0.62 : 0.30;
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
    // Fixed subtle aircraft datum chevron
    parts.push(`<g transform="translate(640,360)" opacity="${opacity + 0.14}">`);
    parts.push(`<path d="M -22 0 L -8 0 L -4 6 L 0 0 L 4 6 L 8 0 L 22 0" fill="none" stroke="#ffd866" stroke-width="2.2" stroke-linecap="round"/>`);
    parts.push('</g>');
    this.el.reticle.innerHTML = parts.join('');
  }

  update(screen, state, sortie, cameraMode, muted, activeTarget, wpScreen, rwyDistM, glideslopeDeg) {
    // Toggle screen layers
    this.el.titleLayer.classList.toggle('hidden', screen !== 'start');
    this.el.playLayer.classList.toggle('hidden', screen === 'start');
    this.el.reticle.classList.toggle('hidden', screen !== 'play');
    this.el.debriefLayer.classList.toggle('hidden', screen !== 'end');

    if (screen === 'start') {
      this.el.sortiePicker.querySelectorAll('.sortie-chip').forEach((chip) => {
        chip.classList.toggle('active', Number(chip.dataset.sortieId) === sortie.id);
      });
      return;
    }

    // Active HUD numbers
    const hdgDeg = wrapDeg360((-state.yaw * 180) / Math.PI);
    this.el.hdgDeg.textContent = `${String(Math.round(hdgDeg)).padStart(3, '0')}°`;
    this.el.hdgCard.textContent = degToCardinal(hdgDeg);

    // Scrolling heading ticks
    const tickHtml = [];
    const span = 120; // visible degrees on tape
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

    // Heading bug pointing to active ring / drop barge / runway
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
    this.el.sortieLabel.textContent = `${sortie.code} · ${sortie.title.toUpperCase()}`;
    this.el.spdKt.textContent = String(spdKt);
    this.el.thrPct.textContent = state.boosting ? 'BOOST!' : `THR ${Math.round(state.throttle * 100)}%`;
    this.el.altM.textContent = String(altM);
    this.el.altFt.textContent = `${altFt} FT`;
    this.el.vsiVal.textContent = `${vsiFpm >= 0 ? '+' : ''}${vsiFpm} FPM`;
    this.el.windVal.textContent = `${sortie.windSpeedKt}KT`;

    this.el.scoreVal.textContent = state.score.toLocaleString();
    this.el.comboVal.textContent = `×${state.combo}`;
    const ringsTotal = sortie.ringCount;
    this.el.objLabel.textContent = 'RINGS';
    this.el.objVal.textContent = `${state.ringsCleared}/${ringsTotal}`;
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

    // Hide mini chase dial inside cockpit view where full 3D brass gauges fill the dash!
    this.el.miniGauge.classList.toggle('hidden', cameraMode === 'cockpit');
    if (cameraMode !== 'cockpit') {
      this.drawMiniAttitude(state);
      this.el.miniBank.textContent = `${Math.round((state.roll * 180) / Math.PI)}°`;
      this.el.miniPitch.textContent = `${Math.round((state.pitch * 180) / Math.PI)}°`;
      const mins = Math.floor(state.elapsed / 60);
      const secs = Math.floor(state.elapsed % 60);
      this.el.miniTime.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      this.el.miniState.textContent = state.onRunway ? 'RUNWAY' : state.boosting || state.boostTimer > 0 ? 'BOOST' : state.stallWarning ? 'STALL' : 'CRUISE';
      this.el.miniState.className = `v ${state.stallWarning ? 'warn' : 'boost'}`;
    }

    // Approach / PAPI Glideslope card
    this.el.rwyDist.textContent = `${Math.round(rwyDistM)} M`;
    const whiteCount = clamp(Math.round((glideslopeDeg - 1.5) / 1.1), 0, 4);
    const lamps = this.el.papiLights.children;
    for (let i = 0; i < 4; i++) {
      lamps[i].className = `papi-lamp ${i < whiteCount ? 'white' : 'red'}`;
    }
    const slopeStatus = rwyDistM > 320
      ? 'INBOUND'
      : glideslopeDeg < 2.2 ? 'TOO LOW' : glideslopeDeg > 4.4 ? 'HIGH' : 'ON PATH';
    this.el.rwySlope.textContent = rwyDistM > 320
      ? `HDG 347° · ${slopeStatus}`
      : `GLIDE -${glideslopeDeg.toFixed(1)}° · ${slopeStatus}`;

    // Alert banner
    let alertText = '';
    let alertInfo = false;
    if (state.lowAltWarning) alertText = 'PULL UP · LOW ALTITUDE';
    else if (state.stallWarning) alertText = 'STALL WARNING · ADD THROTTLE';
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

    // Reticle SVG pitch ladder
    if (screen === 'play') this.drawReticle(state, cameraMode);

    // Debrief card
    if (screen === 'end' && state.telemetry) {
      const t = state.telemetry;
      const isCrash = t.rating === 'CRASH' || t.rating === 'DITCH';
      this.el.debBadge.textContent = state.endBadge || t.rating;
      this.el.debBadge.classList.toggle('crash', isCrash);
      this.el.debTitle.textContent = state.endTitle || 'Sortie Complete';
      this.el.debReason.textContent = state.endReason || '';
      this.el.debGrid.innerHTML = [
        ['SCORE', t.score.toLocaleString()],
        ['SINK RATE', `${t.sinkFpm} FPM`],
        ['CENTERLINE', `${t.centerlineM} M`],
        ['SPEED / PITCH', `${t.speedKt} KT · ${t.pitchDeg}°`],
        ['FUEL / HULL', `${t.fuelPct}% · ${t.hullPct}%`],
        ['SORTIE TIME', `${t.timeSec} S`],
      ].map(([k, v]) => `<div class="debrief-cell"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
    }
  }
}
