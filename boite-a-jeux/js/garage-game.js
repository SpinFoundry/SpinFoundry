/**
 * La Boîte à Jeux — Station de Lavage & Réparation (V2 — Sago Mini / Bimi Boo Craft)
 *
 * Pedagogical & UX Design for 3-year-olds:
 *  - True Executive Function & Agency: NO forced tool auto-selection! All 3 repairs
 *    (mud, flat tire, loose part) can be done in ANY order. The child visually observes
 *    the vehicle's physical problems and picks the matching illustrated tool.
 *  - Playful, educational non-punitive feedback for every tool × zone combination
 *    (including bare hand & mismatched tools), with gentle idle/2nd-try dock wink.
 *  - 3 genuinely distinct, embodied fine-motor gestures with live SVG tools:
 *      1. Sponge  -> continuous scrubbing with live tilting sponge + glossy foam bubbles
 *                    over Canvas 2D 'destination-out' mud strictly clipped to vehicle body.
 *      2. Pump    -> live attached bicycle pump next to the flat tire; rhythmic taps or
 *                    downward plunges drive the T-handle & visibly bounce-inflate the tire.
 *      3. Wrench  -> live attached mechanic wrench gripping the hex bolt; rotational drag
 *                    or taps turn the wrench 65° and snap the crooked part straight.
 *  - 4 progressive emotional states (0/3 sad -> 1/3 relieved -> 2/3 eager -> 3/3 beaming).
 *  - Zero layout jump when the illustrated Horn Finale button replaces the dock.
 */

import { VEHICLES } from './garage-vehicles.js';
import {
  renderToolSVG,
  renderLivePumpSVG,
  renderLiveWrenchSVG,
  renderHornIconSVG,
  renderMiniVehicleIcon,
  renderGarageScenerySVG
} from './garage-tools.js';
import {
  unlockGarageAudio,
  playScrubBubble,
  playTaskSparkle,
  playPumpStep,
  playWrenchTurn,
  playPlayfulMismatch,
  playVehicleGiggle,
  playToolSelect,
  playVehicleArrive,
  playVehicleHorn
} from './garage-audio.js';

const TOOLS = [
  { id: 'sponge', label: 'Éponge' },
  { id: 'pump',   label: 'Pompe'  },
  { id: 'wrench', label: 'Clé'    }
];

const PUMP_STEPS = 4;
const WRENCH_STEPS = 3;
const IDLE_HINT_MS = 7500;

export class GarageGameController {
  constructor(rootEl, celebrationStage, callbacks = {}) {
    this.root = rootEl;
    this.celebrations = celebrationStage;
    this.onBack = callbacks.onBack || (() => {});
    this.onStarEarned = callbacks.onStarEarned || (() => 0);
    this.getStars = callbacks.getStars || (() => 0);

    this.vehicleIndex = 0;
    this.celebrationIdx = 0;
    this.selectedTool = null; // Starts unselected so the 3yo actively chooses!
    this.tasks = { mud: false, tire: false, wrench: false };
    this.pumpProgress = 0;
    this.wrenchProgress = 0;
    this.wrenchRotationDeg = 0;
    this.departing = false;

    // Gentle non-intrusive scaffolding state
    this.mismatchCounts = { mud: 0, tire: 0, wrench: 0 };
    this.idleTimer = null;

    // Mud & Foam Canvas state
    this.mudCanvas = null;
    this.mudCtx = null;
    this.foamCanvas = null;
    this.foamCtx = null;
    this.foamBubbles = [];
    this.foamRaf = null;
    this.initialMudPixels = 1;
    this.isScrubbing = false;
    this.lastScrubPt = null;
    this.scrubTick = 0;
    this.scrubCheckCounter = 0;

    // Pump & Wrench gesture tracking
    this.pumpGestureStartY = null;
    this.pumpGestureTriggered = false;
    this.wrenchDragStart = null;
    this.wrenchDragAccum = 0;
    this.lastWrenchStepMs = 0;

    this.timers = new Set();
    this.destroyed = false;

    this._onResize = () => {
      if (!this.destroyed && this.root.offsetParent && !this.departing) {
        this._resizeCanvasesPreservingMud();
      }
    };

    this._renderShell();
    this._bindShellEvents();
  }

  _schedule(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      if (!this.destroyed) fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  _clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers.clear();
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
  }

  _resetIdleHintTimer() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    if (this.destroyed || this.departing || this._completedCount() >= 3) return;

    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      if (this.destroyed || this.departing || this._completedCount() >= 3) return;
      // Gently wink one remaining unfinished tool in the dock (never auto-selects!)
      const nextTool = !this.tasks.mud ? 'sponge' : !this.tasks.tire ? 'pump' : 'wrench';
      if (this.selectedTool !== nextTool) {
        this._winkTool(nextTool);
      }
    }, IDLE_HINT_MS);
  }

  _completedCount() {
    return (this.tasks.mud ? 1 : 0) + (this.tasks.tire ? 1 : 0) + (this.tasks.wrench ? 1 : 0);
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="garage-shell" data-tool="none">
        <!-- Clean Pre-Reader Top HUD: Home + Stars | 3 Star Progress Sockets | Mini Vehicle Queue -->
        <div class="garage-hud">
          <div class="garage-hud-left">
            <button type="button" class="toy-btn toy-btn-home" id="garageBackBtn" aria-label="Retour à la boîte à jeux">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5"/>
                <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-5.5h3V21h4a1 1 0 0 0 1-1V9.5"/>
              </svg>
            </button>
            <div class="echo-star-pill" id="garageStarPill" aria-live="polite" title="Étoiles gagnées">
              <span class="star-svg-icon" aria-hidden="true">★</span>
              <span class="star-count" id="garageStarCount">0</span>
            </div>
          </div>

          <div class="garage-progress-stars" id="garageProgressStars" aria-label="Progression des réparations">
            <span class="gp-star" data-idx="0" aria-hidden="true">★</span>
            <span class="gp-star" data-idx="1" aria-hidden="true">★</span>
            <span class="gp-star" data-idx="2" aria-hidden="true">★</span>
          </div>

          <div class="garage-hud-right">
            <div class="garage-veh-queue" id="garageVehQueue" aria-label="Véhicule en cours">
              ${VEHICLES.map((v, i) => `
                <span class="veh-q-dot" data-veh-idx="${i}" title="${v.name}">${renderMiniVehicleIcon(v.id)}</span>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Center Storybook Car Wash & Repair Bay -->
        <div class="garage-bay" id="garageBay">
          <div class="garage-scenery" aria-hidden="true">
            ${renderGarageScenerySVG()}
          </div>

          <div class="garage-vehicle-rig" id="vehicleRig" data-mood="0">
            <div class="vehicle-svg-host" id="vehicleSvgHost"></div>

            <!-- Canvas 2D Mud Layer strictly clipped to chassis ('destination-out') -->
            <canvas id="mudCanvas" class="garage-mud-canvas" aria-label="Frotter la boue"></canvas>

            <!-- Live Glossy Soap Foam Bubbles & Air Puff Layer -->
            <canvas id="foamCanvas" class="garage-foam-canvas" aria-hidden="true"></canvas>

            <!-- Live Embodied Sponge following the finger during scrubbing -->
            <div class="live-sponge" id="liveSponge" hidden aria-hidden="true">
              ${renderToolSVG('sponge', 'live-sponge-svg')}
            </div>

            <!-- Translucent Tire Interaction Zone + Attached Live Air Pump -->
            <div class="garage-zone garage-zone-tire" id="tireZone" role="button" tabindex="0" aria-label="Regonfler le pneu">
              <svg class="zone-arc-svg" viewBox="0 0 100 100" aria-hidden="true">
                <circle class="zone-arc-bg" cx="50" cy="50" r="44"/>
                <circle class="zone-arc-fg" id="tireArcFg" cx="50" cy="50" r="44"/>
              </svg>
              <div class="live-pump" id="livePump" aria-hidden="true">
                ${renderLivePumpSVG()}
              </div>
            </div>

            <!-- Translucent Broken-Part Interaction Zone + Attached Live Wrench -->
            <div class="garage-zone garage-zone-broken" id="brokenZone" role="button" tabindex="0" aria-label="Réparer la pièce">
              <svg class="zone-arc-svg" viewBox="0 0 100 100" aria-hidden="true">
                <circle class="zone-arc-bg" cx="50" cy="50" r="44"/>
                <circle class="zone-arc-fg" id="wrenchArcFg" cx="50" cy="50" r="44"/>
              </svg>
              <div class="live-wrench" id="liveWrench" aria-hidden="true">
                ${renderLiveWrenchSVG()}
              </div>
            </div>
          </div>
        </div>

        <!-- Locked-Height Bottom Workbench Footer (Swaps Dock <-> Horn with ZERO layout jump!) -->
        <div class="garage-footer" id="garageFooter">
          <div class="garage-dock" id="garageDock" role="radiogroup" aria-label="Choisir un outil">
            ${TOOLS.map((t) => `
              <button type="button" class="tool-card tool-${t.id}" data-tool="${t.id}" aria-pressed="false" aria-label="${t.label}">
                <span class="tool-done-badge" aria-hidden="true">✓</span>
                <span class="tool-art" aria-hidden="true">${renderToolSVG(t.id)}</span>
                <span class="tool-label">${t.label}</span>
              </button>
            `).join('')}
          </div>

          <button type="button" class="garage-horn-btn" id="garageHornBtn" hidden aria-label="Klaxonner pour faire repartir le véhicule">
            <span class="horn-art" id="hornArt" aria-hidden="true"></span>
            <span class="horn-text" id="hornText">PIN-PON !</span>
          </button>
        </div>
      </div>
    `;

    this.shell = this.root.querySelector('.garage-shell');
    this.backBtn = this.root.querySelector('#garageBackBtn');
    this.starPill = this.root.querySelector('#garageStarPill');
    this.starCountEl = this.root.querySelector('#garageStarCount');
    this.progressStarsEl = this.root.querySelector('#garageProgressStars');
    this.vehQueueEl = this.root.querySelector('#garageVehQueue');
    this.vehicleRig = this.root.querySelector('#vehicleRig');
    this.vehicleHost = this.root.querySelector('#vehicleSvgHost');
    this.mudCanvas = this.root.querySelector('#mudCanvas');
    this.mudCtx = this.mudCanvas.getContext('2d', { willReadFrequently: true });
    this.foamCanvas = this.root.querySelector('#foamCanvas');
    this.foamCtx = this.foamCanvas.getContext('2d');
    this.liveSponge = this.root.querySelector('#liveSponge');
    this.tireZone = this.root.querySelector('#tireZone');
    this.tireArcFg = this.root.querySelector('#tireArcFg');
    this.livePump = this.root.querySelector('#livePump');
    this.brokenZone = this.root.querySelector('#brokenZone');
    this.wrenchArcFg = this.root.querySelector('#wrenchArcFg');
    this.liveWrench = this.root.querySelector('#liveWrench');
    this.dockEl = this.root.querySelector('#garageDock');
    this.hornBtn = this.root.querySelector('#garageHornBtn');
    this.hornArt = this.root.querySelector('#hornArt');
    this.hornText = this.root.querySelector('#hornText');
  }

  _bindShellEvents() {
    this.backBtn.addEventListener('click', () => {
      this.stop();
      this.onBack();
    });

    // Tool dock selection (tap OR upward drag pickup!)
    this.dockEl.querySelectorAll('.tool-card').forEach((btn) => {
      const toolId = btn.dataset.tool;
      btn.addEventListener('pointerdown', () => {
        unlockGarageAudio();
      });
      btn.addEventListener('click', () => {
        if (this.departing) return;
        unlockGarageAudio();
        playToolSelect();
        // Tapping an already-selected tool keeps it active (forgiving for 3yo double-taps!)
        this._selectTool(toolId);
        this._resetIdleHintTimer();
      });
    });

    // Unified vehicle rig pointer handling (scrubbing mud, bare-hand exploration, wrong-tool fun!)
    const getCanvasPt = (e) => {
      const r = this.mudCanvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * this.mudCanvas.width,
        y: ((e.clientY - r.top) / r.height) * this.mudCanvas.height,
        normX: (e.clientX - r.left) / r.width,
        normY: (e.clientY - r.top) / r.height,
        clientX: e.clientX,
        clientY: e.clientY
      };
    };

    this.vehicleRig.addEventListener('pointerdown', (e) => {
      if (this.departing) return;
      // Ignore if handled directly by active tire/broken zone
      if (e.target.closest('.garage-zone') && this.selectedTool !== 'sponge') return;
      e.preventDefault();
      unlockGarageAudio();
      this._resetIdleHintTimer();

      const pt = getCanvasPt(e);

      // 1. SPONGE ACTIVE: scrub mud directly anywhere on the vehicle!
      if (this.selectedTool === 'sponge') {
        if (!this.tasks.mud) {
          this.isScrubbing = true;
          this.lastScrubPt = pt;
          if (this.vehicleRig.setPointerCapture) {
            try { this.vehicleRig.setPointerCapture(e.pointerId); } catch (_) {}
          }
          this._positionLiveSponge(pt.normX, pt.normY, 0, true);
          this._eraseMudStroke(pt, pt);
          return;
        }
        // Mud is already clean -> check if child tapped a remaining defect or happy clean body
        const nearDef = this._hitTestDefect(pt.normX, pt.normY);
        if (nearDef) {
          this._handleMismatch(nearDef, pt);
        } else {
          this._patCleanVehicle(pt);
        }
        return;
      }

      // 2. NON-SPONGE (pump, wrench, or bare hand): detect what the child touched!
      const hitDefect = this._hitTestDefect(pt.normX, pt.normY);
      if (hitDefect === 'tire' && this.selectedTool === 'pump') {
        this._pumpTireStep();
        return;
      }
      if (hitDefect === 'wrench' && this.selectedTool === 'wrench') {
        this._turnWrenchStep();
        return;
      }
      if (hitDefect) {
        this._handleMismatch(hitDefect, pt);
        return;
      }

      // Did they touch remaining mud?
      if (!this.tasks.mud && this._hasMudNear(pt.x, pt.y)) {
        this._handleMismatch('mud', pt);
        return;
      }

      // Otherwise: friendly vehicle pat / giggle bounce!
      this._patCleanVehicle(pt);
    });

    this.vehicleRig.addEventListener('pointermove', (e) => {
      if (!this.isScrubbing || this.tasks.mud || this.departing) return;
      e.preventDefault();
      const pt = getCanvasPt(e);
      const prev = this.lastScrubPt || pt;
      const dx = pt.x - prev.x;
      this.lastScrubPt = pt;
      this._positionLiveSponge(pt.normX, pt.normY, Math.max(-18, Math.min(18, dx * 0.9)), true);
      this._eraseMudStroke(prev, pt);
    });

    const stopScrub = () => {
      if (!this.isScrubbing) return;
      this.isScrubbing = false;
      this.lastScrubPt = null;
      this.liveSponge.classList.remove('is-scrubbing');
    };
    this.vehicleRig.addEventListener('pointerup', stopScrub);
    this.vehicleRig.addEventListener('pointercancel', stopScrub);

    // TIRE ZONE + ATTACHED LIVE PUMP: supports rhythmic taps OR downward pump plunges!
    this.tireZone.addEventListener('pointerdown', (e) => {
      if (this.departing || this.tasks.tire) return;
      if (this.selectedTool === 'sponge') return; // let scrubbing pass through!
      e.preventDefault();
      e.stopPropagation();
      unlockGarageAudio();
      this._resetIdleHintTimer();

      if (this.selectedTool !== 'pump') {
        this._handleMismatch('tire', getCanvasPt(e));
        return;
      }

      this.pumpGestureStartY = e.clientY;
      this.pumpGestureTriggered = false;
      if (this.tireZone.setPointerCapture) {
        try { this.tireZone.setPointerCapture(e.pointerId); } catch (_) {}
      }
      // Immediate tactile plunge on press (forgiving for rhythmic toddler tapping!)
      this.pumpGestureTriggered = true;
      this._pumpTireStep();
    });

    this.tireZone.addEventListener('pointermove', (e) => {
      if (this.pumpGestureStartY === null || this.tasks.tire || this.selectedTool !== 'pump') return;
      const dy = e.clientY - this.pumpGestureStartY;
      // Allow rhythmic up-and-down pumping in a single continuous hold!
      if (dy > 26 && !this.pumpGestureTriggered) {
        this.pumpGestureTriggered = true;
        this._pumpTireStep();
      } else if (dy < -12) {
        this.pumpGestureStartY = e.clientY;
        this.pumpGestureTriggered = false;
      }
    });

    const endPumpGesture = () => {
      this.pumpGestureStartY = null;
      this.pumpGestureTriggered = false;
    };
    this.tireZone.addEventListener('pointerup', endPumpGesture);
    this.tireZone.addEventListener('pointercancel', endPumpGesture);

    // BROKEN PART ZONE + ATTACHED LIVE WRENCH: supports rotational/arc drag OR taps!
    this.brokenZone.addEventListener('pointerdown', (e) => {
      if (this.departing || this.tasks.wrench) return;
      if (this.selectedTool === 'sponge') return; // let scrubbing pass through!
      e.preventDefault();
      e.stopPropagation();
      unlockGarageAudio();
      this._resetIdleHintTimer();

      if (this.selectedTool !== 'wrench') {
        this._handleMismatch('wrench', getCanvasPt(e));
        return;
      }

      const r = this.brokenZone.getBoundingClientRect();
      this.wrenchDragStart = {
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: false
      };
      this.wrenchDragAccum = 0;
      if (this.brokenZone.setPointerCapture) {
        try { this.brokenZone.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    this.brokenZone.addEventListener('pointermove', (e) => {
      if (!this.wrenchDragStart || this.tasks.wrench || this.selectedTool !== 'wrench') return;
      e.preventDefault();
      const dx = e.clientX - this.wrenchDragStart.lastX;
      const dy = e.clientY - this.wrenchDragStart.lastY;
      const dist = Math.hypot(dx, dy);
      this.wrenchDragStart.lastX = e.clientX;
      this.wrenchDragStart.lastY = e.clientY;
      this.wrenchDragAccum += dist;
      if (this.wrenchDragAccum > 8) this.wrenchDragStart.moved = true;

      // Live visual wrench preview rotation following the child's drag!
      const previewDeg = this.wrenchRotationDeg + Math.min(55, this.wrenchDragAccum * 1.4);
      this.liveWrench.style.setProperty('--wrench-deg', `${previewDeg.toFixed(1)}deg`);

      const now = performance.now();
      if (this.wrenchDragAccum >= 26 && now - this.lastWrenchStepMs > 240) {
        this.wrenchDragAccum = 0;
        this.lastWrenchStepMs = now;
        this._turnWrenchStep();
      }
    });

    const endWrenchGesture = () => {
      if (!this.wrenchDragStart) return;
      const wasTap = !this.wrenchDragStart.moved;
      this.wrenchDragStart = null;
      this.wrenchDragAccum = 0;
      if (wasTap && !this.tasks.wrench && this.selectedTool === 'wrench') {
        const now = performance.now();
        if (now - this.lastWrenchStepMs > 200) {
          this.lastWrenchStepMs = now;
          this._turnWrenchStep();
        }
      } else {
        this.liveWrench.style.setProperty('--wrench-deg', `${this.wrenchRotationDeg}deg`);
      }
    };
    this.brokenZone.addEventListener('pointerup', endWrenchGesture);
    this.brokenZone.addEventListener('pointercancel', endWrenchGesture);

    // Horn finale button
    this.hornBtn.addEventListener('click', () => {
      unlockGarageAudio();
      this._honkAndDepart();
    });

    window.addEventListener('resize', this._onResize);
  }

  start() {
    this._clearTimers();
    this.starCountEl.textContent = String(this.getStars());
    this._loadVehicle(this.vehicleIndex);
  }

  stop() {
    this._clearTimers();
    this.isScrubbing = false;
    if (this.foamRaf) {
      cancelAnimationFrame(this.foamRaf);
      this.foamRaf = null;
    }
    this.foamBubbles = [];
    this.celebrations.clear();
  }

  destroy() {
    this.destroyed = true;
    this.stop();
    window.removeEventListener('resize', this._onResize);
  }

  _currentVehicle() {
    return VEHICLES[this.vehicleIndex % VEHICLES.length];
  }

  _loadVehicle(idx) {
    this._clearTimers();
    this.vehicleIndex = idx % VEHICLES.length;
    const veh = this._currentVehicle();

    this.departing = false;
    this.tasks = { mud: false, tire: false, wrench: false };
    this.mismatchCounts = { mud: 0, tire: 0, wrench: 0 };
    this.pumpProgress = 0;
    this.wrenchProgress = 0;
    this.wrenchRotationDeg = 22;
    this.foamBubbles = [];
    this.hornBtn.hidden = true;
    this.dockEl.hidden = false;

    const needle = this.livePump.querySelector('.pump-gauge-needle');
    if (needle) needle.style.transform = '';

    this.vehicleHost.innerHTML = veh.renderSVG();

    // Update top-right visual vehicle queue
    this.vehQueueEl.querySelectorAll('.veh-q-dot').forEach((dot, i) => {
      dot.classList.toggle('is-current', i === this.vehicleIndex);
    });

    // Position translucent zones cleanly over the flat tire and loose bolt
    this.tireZone.style.left = `${veh.tireHotspot.x * 100}%`;
    this.tireZone.style.top = `${veh.tireHotspot.y * 100}%`;
    this.tireZone.dataset.side = veh.tireHotspot.side || 'right';
    this.tireZone.hidden = false;
    this.tireZone.classList.remove('is-fixed', 'is-active');

    this.brokenZone.style.left = `${veh.brokenHotspot.x * 100}%`;
    this.brokenZone.style.top = `${veh.brokenHotspot.y * 100}%`;
    this.brokenZone.hidden = false;
    this.brokenZone.classList.remove('is-fixed', 'is-active');
    this.liveWrench.style.setProperty('--wrench-deg', `${this.wrenchRotationDeg}deg`);

    // Reset rig state & roll in with spinning wheels!
    this.vehicleRig.dataset.mood = '0';
    this.vehicleRig.classList.remove(
      'is-departing-drive',
      'is-departing-blastoff',
      'is-ready',
      'is-arriving',
      'is-clean-sparkle',
      'is-happy-hop',
      'tire-is-fixed',
      'part-is-fixed'
    );
    void this.vehicleRig.offsetWidth;
    this.vehicleRig.classList.add('is-arriving');
    playVehicleArrive(veh.id);

    // NO forced tool selection on arrival! Child inspects the vehicle & chooses freely!
    this._selectTool(null);
    this._applyVehicleDamageVisuals();
    this._updateProgressUI();

    requestAnimationFrame(() => {
      if (!this.destroyed) this._setupMudCanvas();
    });

    this._resetIdleHintTimer();
  }

  _selectTool(toolId) {
    this.selectedTool = toolId;
    this.shell.dataset.tool = toolId || 'none';

    this.dockEl.querySelectorAll('.tool-card').forEach((btn) => {
      const sel = btn.dataset.tool === toolId;
      btn.classList.toggle('is-selected', sel);
      btn.setAttribute('aria-pressed', String(sel));
      btn.classList.remove('is-nudged');
    });

    // Live Sponge resting invitation right on the first mud spot when Sponge is selected
    if (toolId === 'sponge' && !this.tasks.mud) {
      const veh = this._currentVehicle();
      const spot = (veh.mudSpots && veh.mudSpots[0]) || { cx: 0.45, cy: 0.56 };
      this.liveSponge.hidden = false;
      this.liveSponge.classList.remove('is-scrubbing');
      this._positionLiveSponge(spot.cx, spot.cy, -8, false);
    } else {
      this.liveSponge.hidden = true;
    }

    // Contextual translucent halos & live attached pump/wrench ONLY when matching tool is active!
    this.tireZone.classList.toggle('is-active', toolId === 'pump' && !this.tasks.tire);
    this.brokenZone.classList.toggle('is-active', toolId === 'wrench' && !this.tasks.wrench);

    // When sponge is selected and mud remains, let pointer strokes scrub smoothly even over zones!
    const passThrough = toolId === 'sponge' && !this.tasks.mud;
    this.tireZone.style.pointerEvents = passThrough ? 'none' : 'auto';
    this.brokenZone.style.pointerEvents = passThrough ? 'none' : 'auto';
  }

  _positionLiveSponge(normX, normY, tiltDeg = 0, scrubbing = false) {
    const cx = Math.max(0.08, Math.min(0.92, normX)) * 100;
    const cy = Math.max(0.12, Math.min(0.88, normY)) * 100;
    this.liveSponge.style.left = `${cx}%`;
    this.liveSponge.style.top = `${cy}%`;
    this.liveSponge.style.setProperty('--sponge-tilt', `${tiltDeg.toFixed(1)}deg`);
    this.liveSponge.classList.toggle('is-scrubbing', scrubbing);
  }

  _winkTool(toolId) {
    const btn = this.dockEl.querySelector(`[data-tool="${toolId}"]`);
    if (!btn || btn.classList.contains('is-done')) return;
    btn.classList.remove('is-nudged');
    void btn.offsetWidth;
    btn.classList.add('is-nudged');
  }

  _hitTestDefect(normX, normY) {
    const veh = this._currentVehicle();
    if (!this.tasks.tire) {
      const dt = Math.hypot(normX - veh.tireHotspot.x, (normY - veh.tireHotspot.y) * 0.7);
      if (dt < 0.145) return 'tire';
    }
    if (!this.tasks.wrench) {
      const db = Math.hypot(normX - veh.brokenHotspot.x, (normY - veh.brokenHotspot.y) * 0.7);
      if (db < 0.145) return 'wrench';
    }
    return null;
  }

  _hasMudNear(cx, cy) {
    const w = this.mudCanvas.width;
    const h = this.mudCanvas.height;
    if (!w || !h) return false;
    const x0 = Math.max(0, Math.floor(cx - 18));
    const y0 = Math.max(0, Math.floor(cy - 18));
    const sw = Math.min(w - x0, 36);
    const sh = Math.min(h - y0, 36);
    if (sw <= 0 || sh <= 0) return false;
    const data = this.mudCtx.getImageData(x0, y0, sw, sh).data;
    for (let i = 3; i < data.length; i += 16) {
      if (data[i] > 50) return true;
    }
    return false;
  }

  /**
   * Playful, educational non-punitive feedback for every wrong-tool or bare-hand touch!
   */
  _handleMismatch(defectKey, pt) {
    const neededTool = defectKey === 'mud' ? 'sponge' : defectKey === 'tire' ? 'pump' : 'wrench';
    this.mismatchCounts[defectKey] = (this.mismatchCounts[defectKey] || 0) + 1;

    if (this.selectedTool === 'pump') {
      // Pump blows a cute harmless air puff!
      playPlayfulMismatch('puff');
      this._spawnAirPuff(pt.x, pt.y);
    } else if (defectKey === 'tire') {
      // Rubbery flat-tire boing wobble!
      playPlayfulMismatch('boing');
      const tireEl = this.vehicleHost.querySelector('.veh-tire-flat');
      if (tireEl) {
        tireEl.classList.remove('is-wobble');
        void tireEl.offsetWidth;
        tireEl.classList.add('is-wobble');
      }
    } else if (defectKey === 'wrench') {
      // Loose metal rattle!
      playPlayfulMismatch('rattle');
      const partEl = this.vehicleHost.querySelector('.veh-broken-part');
      if (partEl) {
        partEl.classList.remove('is-rattle-tap');
        void partEl.offsetWidth;
        partEl.classList.add('is-rattle-tap');
      }
    } else {
      // Mud squishy splat!
      playPlayfulMismatch('generic');
      this._spawnMudSpeck(pt.x, pt.y);
    }

    // Gentle scaffolding: wink the right tool in the dock on 2nd attempt (or if bare-handed)
    if (this.selectedTool === null || this.mismatchCounts[defectKey] >= 2) {
      this._winkTool(neededTool);
    }
  }

  _patCleanVehicle(pt) {
    playVehicleGiggle();
    this._triggerVehicleHop();
    const r = this.vehicleRig.getBoundingClientRect();
    this.celebrations.burstAt(
      r.left + pt.normX * r.width,
      r.top + pt.normY * r.height,
      '#FACC15',
      8
    );
  }

  _triggerVehicleHop() {
    this.vehicleRig.classList.remove('is-happy-hop');
    void this.vehicleRig.offsetWidth;
    this.vehicleRig.classList.add('is-happy-hop');
  }

  // =========================================================================
  // STRICTLY CLIPPED CANVAS 2D MUD LAYER ('destination-out' + glossy bubbles!)
  // =========================================================================
  _setupMudCanvas() {
    const veh = this._currentVehicle();
    const rect = this.vehicleRig.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 460));
    const h = Math.max(136, Math.round(rect.height || 260));

    this.mudCanvas.width = w;
    this.mudCanvas.height = h;
    this.foamCanvas.width = w;
    this.foamCanvas.height = h;

    const ctx = this.mudCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);

    // Strictly clip mud to the vehicle's exact chassis path (windshield stays 100% clear!)
    if (veh.mudClipPath && typeof Path2D !== 'undefined') {
      ctx.scale(w / 460, h / 260);
      const clip = new Path2D(veh.mudClipPath);
      ctx.clip(clip, veh.mudClipRule || 'nonzero');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    // Draw organic layered storybook mud splatters (irregular lobes, drips, speckles!)
    veh.mudSpots.forEach((spot, idx) => {
      const cx = spot.cx * w;
      const cy = spot.cy * h;
      const r = spot.r * Math.min(w, h);

      // Smooth organic mud splatter blob using quadratic Bézier curves (zero sharp angles!)
      ctx.fillStyle = idx % 2 === 0 ? '#784726' : '#653A1E';
      const pts = 10;
      const verts = [];
      for (let i = 0; i < pts; i++) {
        const ang = (Math.PI * 2 * i) / pts;
        const wobble = 0.80 + 0.28 * Math.sin(ang * 3 + idx * 1.7) * Math.cos(ang * 2 - idx);
        verts.push({
          x: cx + Math.cos(ang) * r * wobble,
          y: cy + Math.sin(ang) * r * wobble * 0.86
        });
      }
      ctx.beginPath();
      const firstMidX = (verts[pts - 1].x + verts[0].x) / 2;
      const firstMidY = (verts[pts - 1].y + verts[0].y) / 2;
      ctx.moveTo(firstMidX, firstMidY);
      for (let i = 0; i < pts; i++) {
        const curr = verts[i];
        const next = verts[(i + 1) % pts];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
      }
      ctx.closePath();
      ctx.fill();

      // Lighter textured dry mud patches & dark wet splatters
      for (let k = 0; k < 5; k++) {
        const ang = (Math.PI * 2 * k) / 5 + idx * 0.9;
        const dist = r * (0.45 + (k % 3) * 0.26);
        const ox = cx + Math.cos(ang) * dist;
        const oy = cy + Math.sin(ang) * dist * 0.85;
        const sr = r * (0.14 + (k % 3) * 0.08);
        ctx.fillStyle = k % 2 === 0 ? '#915C36' : '#532E16';
        ctx.beginPath();
        ctx.arc(ox, oy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft organic teardrop mud drip
      if (idx % 2 === 0) {
        ctx.fillStyle = '#653A1E';
        const dx = cx + (idx % 4 === 0 ? -r * 0.14 : r * 0.16);
        const dy = cy + r * 0.48;
        ctx.beginPath();
        ctx.moveTo(dx - r * 0.11, dy);
        ctx.quadraticCurveTo(dx - r * 0.13, dy + r * 0.52, dx, dy + r * 0.56);
        ctx.quadraticCurveTo(dx + r * 0.13, dy + r * 0.52, dx + r * 0.11, dy);
        ctx.closePath();
        ctx.fill();
      }
    });

    ctx.restore();
    this.initialMudPixels = Math.max(1, this._countOpaqueMudPixels());
  }

  _resizeCanvasesPreservingMud() {
    const rect = this.vehicleRig.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 460));
    const h = Math.max(136, Math.round(rect.height || 260));
    if (w === this.mudCanvas.width && h === this.mudCanvas.height) return;

    // Preserve partially scrubbed mud progress!
    let snap = null;
    if (!this.tasks.mud && this.mudCanvas.width > 0 && this.mudCanvas.height > 0) {
      snap = document.createElement('canvas');
      snap.width = this.mudCanvas.width;
      snap.height = this.mudCanvas.height;
      snap.getContext('2d').drawImage(this.mudCanvas, 0, 0);
    }

    const oldArea = Math.max(1, this.mudCanvas.width * this.mudCanvas.height);
    this.mudCanvas.width = w;
    this.mudCanvas.height = h;
    this.foamCanvas.width = w;
    this.foamCanvas.height = h;

    if (snap) {
      this.mudCtx.drawImage(snap, 0, 0, w, h);
      this.initialMudPixels = Math.max(1, Math.round(this.initialMudPixels * ((w * h) / oldArea)));
    }
  }

  _countOpaqueMudPixels() {
    const { width, height } = this.mudCanvas;
    if (!width || !height) return 0;
    const data = this.mudCtx.getImageData(0, 0, width, height).data;
    let count = 0;
    for (let i = 3; i < data.length; i += 32) {
      if (data[i] > 60) count += 1;
    }
    return count;
  }

  _eraseMudStroke(p0, p1) {
    const ctx = this.mudCtx;
    const brushR = Math.max(24, Math.round(Math.min(this.mudCanvas.width, this.mudCanvas.height) * 0.145));

    // Canvas 2D destination-out erases mud smoothly right under the sponge!
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushR * 2;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, brushR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Glossy iridescent soap bubbles & tiny cyan water sparkles!
    for (let i = 0; i < 2; i++) {
      this.foamBubbles.push({
        kind: i === 0 ? 'bubble' : (Math.random() < 0.35 ? 'spark' : 'bubble'),
        x: p1.x + (Math.random() - 0.5) * brushR * 1.1,
        y: p1.y + (Math.random() - 0.5) * brushR * 0.9,
        vx: (Math.random() - 0.5) * 18,
        vy: -(20 + Math.random() * 28),
        r: 7 + Math.random() * 11,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.38
      });
    }
    this._ensureFoamLoop();

    this.scrubTick += 1;
    if (this.scrubTick % 4 === 0) {
      playScrubBubble(this.scrubTick);
    }

    this.scrubCheckCounter += 1;
    if (this.scrubCheckCounter % 5 === 0) {
      const remaining = this._countOpaqueMudPixels();
      const cleanedRatio = 1 - remaining / this.initialMudPixels;
      if (cleanedRatio >= 0.76) {
        this._completeMudTask();
      }
    }
  }

  _spawnAirPuff(x, y) {
    for (let i = 0; i < 4; i++) {
      this.foamBubbles.push({
        kind: 'puff',
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 55,
        vy: -(16 + Math.random() * 34),
        r: 8 + Math.random() * 7,
        life: 0,
        maxLife: 0.42
      });
    }
    this._ensureFoamLoop();
  }

  _spawnMudSpeck(x, y) {
    for (let i = 0; i < 4; i++) {
      this.foamBubbles.push({
        kind: 'mud',
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 48,
        vy: -(18 + Math.random() * 24),
        r: 4 + Math.random() * 4,
        life: 0,
        maxLife: 0.36
      });
    }
    this._ensureFoamLoop();
  }

  _ensureFoamLoop() {
    if (this.foamRaf) return;
    let lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const ctx = this.foamCtx;
      ctx.clearRect(0, 0, this.foamCanvas.width, this.foamCanvas.height);

      for (let i = this.foamBubbles.length - 1; i >= 0; i--) {
        const b = this.foamBubbles[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          this.foamBubbles.splice(i, 1);
          continue;
        }
        b.x += (b.vx || 0) * dt;
        b.y += b.vy * dt;
        const alpha = 1 - b.life / b.maxLife;

        ctx.save();
        ctx.globalAlpha = alpha * 0.94;
        if (b.kind === 'spark') {
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 0.36, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.kind === 'mud') {
          ctx.fillStyle = '#784726';
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.kind === 'puff') {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#BAE6FD';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * (0.9 + b.life), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          // Glossy iridescent soap bubble with white specular crescent!
          const grad = ctx.createRadialGradient(
            b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.12,
            b.x, b.y, b.r
          );
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
          grad.addColorStop(0.68, 'rgba(224, 242, 254, 0.72)');
          grad.addColorStop(1, 'rgba(125, 211, 252, 0.85)');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // White glossy specular highlight arc
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 0.56, Math.PI * 1.12, Math.PI * 1.52);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (this.foamBubbles.length > 0) {
        this.foamRaf = requestAnimationFrame(tick);
      } else {
        this.foamRaf = null;
      }
    };
    this.foamRaf = requestAnimationFrame(tick);
  }

  _completeMudTask() {
    if (this.tasks.mud) return;
    this.tasks.mud = true;
    this.isScrubbing = false;
    this.liveSponge.hidden = true;

    this.mudCtx.clearRect(0, 0, this.mudCanvas.width, this.mudCanvas.height);

    // Trigger sparkling clean shine sweep!
    this.vehicleRig.classList.remove('is-clean-sparkle');
    void this.vehicleRig.offsetWidth;
    this.vehicleRig.classList.add('is-clean-sparkle');

    playTaskSparkle();
    const r = this.vehicleRig.getBoundingClientRect();
    this.celebrations.burstAt(r.left + r.width * 0.5, r.top + r.height * 0.48, '#38BDF8', 24);

    this._onTaskFinished();
  }

  // =========================================================================
  // PUMPING THE FLAT TIRE (Live plunging bicycle pump + bouncy tire inflation!)
  // =========================================================================
  _pumpTireStep() {
    this.pumpProgress = Math.min(PUMP_STEPS, this.pumpProgress + 1);
    const done = this.pumpProgress >= PUMP_STEPS;

    playPumpStep(this.pumpProgress, done);
    this._applyVehicleDamageVisuals();

    // Physically plunge the bicycle pump handle & puff air into the tire!
    this.livePump.classList.remove('is-pumping');
    void this.livePump.offsetWidth;
    this.livePump.classList.add('is-pumping');

    // Rotate the little dial gauge needle up with pressure!
    const needle = this.livePump.querySelector('.pump-gauge-needle');
    if (needle) {
      const angle = -45 + (this.pumpProgress / PUMP_STEPS) * 145;
      needle.style.transform = `rotate(${angle}deg)`;
      needle.style.transformOrigin = '46px 66px';
    }

    // Rubber inflation bounce on the tire
    const tireEl = this.vehicleHost.querySelector('.veh-tire-flat');
    if (tireEl) {
      tireEl.classList.remove('is-inflating');
      void tireEl.offsetWidth;
      tireEl.classList.add('is-inflating');
    }

    const r = this.tireZone.getBoundingClientRect();
    this.celebrations.burstAt(r.left + r.width / 2, r.top + r.height / 2, '#F59E0B', done ? 22 : 8);

    if (done) {
      this.tasks.tire = true;
      this.vehicleRig.classList.add('tire-is-fixed');
      this.tireZone.classList.add('is-fixed');
      this._schedule(() => {
        this.tireZone.hidden = true;
      }, 360);
      this._onTaskFinished();
    } else {
      this._updateProgressUI();
    }
  }

  // =========================================================================
  // FIXING THE LOOSE PART WITH THE LIVE WRENCH (Real turn + bolt rotation!)
  // =========================================================================
  _turnWrenchStep() {
    this.wrenchProgress = Math.min(WRENCH_STEPS, this.wrenchProgress + 1);
    const done = this.wrenchProgress >= WRENCH_STEPS;

    playWrenchTurn(this.wrenchProgress, done);

    // Visually turn the attached wrench 65 degrees & rotate the hex bolt!
    this.wrenchRotationDeg += 65;
    this.liveWrench.style.setProperty('--wrench-deg', `${this.wrenchRotationDeg}deg`);
    this.liveWrench.classList.remove('is-turning');
    void this.liveWrench.offsetWidth;
    this.liveWrench.classList.add('is-turning');

    this._applyVehicleDamageVisuals();

    const r = this.brokenZone.getBoundingClientRect();
    this.celebrations.burstAt(r.left + r.width / 2, r.top + r.height / 2, '#10B981', done ? 22 : 10);

    if (done) {
      this.tasks.wrench = true;
      this.vehicleRig.classList.add('part-is-fixed');
      this.brokenZone.classList.add('is-fixed');
      this._schedule(() => {
        this.brokenZone.hidden = true;
      }, 380);
      this._onTaskFinished();
    } else {
      this._updateProgressUI();
    }
  }

  _applyVehicleDamageVisuals() {
    // 1. Flat tire squish -> progressive inflation
    const tireEl = this.vehicleHost.querySelector('.veh-tire-flat');
    if (tireEl) {
      const ratio = this.pumpProgress / PUMP_STEPS;
      const sy = 0.54 + ratio * 0.46;
      const sx = 1.26 - ratio * 0.26;
      tireEl.style.transform = `scale(${sx.toFixed(2)}, ${sy.toFixed(2)})`;
    }

    // 2. Broken/crooked part -> unmistakable -28deg tilt straightening cran par cran!
    const brokenEl = this.vehicleHost.querySelector('.veh-broken-part');
    if (brokenEl) {
      const ratio = this.wrenchProgress / WRENCH_STEPS;
      const deg = -28 * (1 - ratio);
      const dy = 10 * (1 - ratio);
      brokenEl.style.transform = `translateY(${dy.toFixed(1)}px) rotate(${deg.toFixed(1)}deg)`;
    }

    // 3. Spin the SVG hex bolt itself!
    const boltEl = this.vehicleHost.querySelector('.veh-bolt');
    if (boltEl) {
      boltEl.style.transform = `rotate(${this.wrenchProgress * 60}deg)`;
    }
  }

  _updateProgressUI() {
    const completed = this._completedCount();
    this.vehicleRig.dataset.mood = String(completed);

    // Top 3 gleaming repair star sockets (zero order spoilers!)
    this.progressStarsEl.querySelectorAll('.gp-star').forEach((el, i) => {
      el.classList.toggle('is-lit', i < completed);
    });

    // Bottom tool dock done checkmarks
    const map = { sponge: this.tasks.mud, pump: this.tasks.tire, wrench: this.tasks.wrench };
    Object.entries(map).forEach(([toolId, done]) => {
      const btn = this.dockEl.querySelector(`[data-tool="${toolId}"]`);
      if (btn) btn.classList.toggle('is-done', done);
    });

    // Circular progress arcs around tire & bolt (circumference = 2*pi*44 ≈ 276.46)
    const C = 276.46;
    this.tireArcFg.style.strokeDashoffset = String(C * (1 - this.pumpProgress / PUMP_STEPS));
    this.wrenchArcFg.style.strokeDashoffset = String(C * (1 - this.wrenchProgress / WRENCH_STEPS));
  }

  _onTaskFinished() {
    this._updateProgressUI();
    this._triggerVehicleHop();

    if (this._completedCount() >= 3) {
      // ALL 3 REPAIRS COMPLETE! Vehicle beams happily & Horn replaces Dock in the SAME footer box!
      if (this.idleTimer) {
        clearTimeout(this.idleTimer);
        this.idleTimer = null;
      }
      this._selectTool(null);
      this.vehicleRig.classList.add('is-ready');
      this.dockEl.hidden = true;
      this.hornBtn.hidden = false;
      this.hornBtn.classList.remove('is-popping');
      void this.hornBtn.offsetWidth;
      this.hornBtn.classList.add('is-popping');

      const veh = this._currentVehicle();
      const labels = { firetruck: 'PIN-PON !', tractor: 'POUET-POUET !', rocket: '3 · 2 · 1 !' };
      this.hornArt.innerHTML = renderHornIconSVG(veh.id);
      this.hornText.textContent = labels[veh.id] || 'TUT-TUT !';
    } else {
      // Executive Function: release the completed tool so the child observes & chooses what to fix next!
      this._schedule(() => {
        if (!this.departing) {
          this._selectTool(null);
          this._resetIdleHintTimer();
        }
      }, 380);
    }
  }

  _honkAndDepart() {
    if (this.departing) return;
    this.departing = true;
    this.hornBtn.hidden = true;

    const veh = this._currentVehicle();
    playVehicleHorn(veh.id, this.celebrationIdx);
    const stars = this.onStarEarned();
    this.starCountEl.textContent = String(stars);
    this.starPill.classList.remove('star-pop');
    void this.starPill.offsetWidth;
    this.starPill.classList.add('star-pop');

    const dur = this.celebrations.playVictory(this.celebrationIdx);
    this.celebrationIdx += 1;

    this.vehicleRig.classList.remove('is-arriving', 'is-happy-hop');
    this.vehicleRig.classList.add(veh.departure === 'blastoff' ? 'is-departing-blastoff' : 'is-departing-drive');

    this._schedule(() => {
      this._loadVehicle(this.vehicleIndex + 1);
    }, Math.max(2000, dur - 180));
  }
}
