/**
 * La Boîte à Jeux — Station de Lavage & Réparation (V3 — External 4-Expert Masterpiece)
 *
 * Highlights built from the 4-expert review:
 *  - P0: Exact SVG-box + devicePixelRatio Canvas alignment (razor sharp, zero drift in any ratio)
 *  - P0: Toddler-safe 700ms press-and-hold Home button ring + mid-round state restoration
 *  - P1: Real direct drag-and-transport from tool dock onto vehicle (alongside tap selection!)
 *  - P1: Progress-based 5.5s non-resetting hint engine + per-(tool,defect) mismatch tracking +
 *        3-bounce dock pulse + on-defect visual shimmer right where the child is looking
 *  - P1: Storybook #3D2616 ink-outlined matte mud (#4A2A12) + physically sagging creased flat tire
 *        with real vehicle chassis tilt that levels back out with every pump stroke!
 *  - P1: Single clean WCAG >= 3:1 3-star progress meter (no duplicate infinite star pill),
 *        unified high-contrast tool selection rule, throttled scrub audio & foam particles
 *  - P2: Clickable vehicle queue + localStorage wash collection stamps + randomized surprise mud
 *        leaf + full-width 2-honk encore finale + zero empty footer + gentle French spoken words
 */

import { VEHICLES, pickVehiclePalette, createShuffledQueue } from './garage-vehicles.js';
import {
  renderToolSVG,
  renderLivePumpSVG,
  renderLiveWrenchSVG,
  renderHornIconSVG,
  renderProgressStarSVG,
  renderMiniVehicleIcon,
  renderGoodbyeMiloSVG,
  renderGarageScenerySVG
} from './garage-tools.js';
import {
  unlockGarageAudio,
  speakGarageWord,
  playScrubBubble,
  playTaskSparkle,
  playPumpStep,
  playWrenchTurn,
  playPlayfulMismatch,
  playVehicleGiggle,
  playToolSelect,
  playVehicleArrive,
  playHornPreview,
  playGarageGoodbyeLullaby,
  playVehicleHorn
} from './garage-audio.js';

const TOOLS = [
  { id: 'sponge', label: 'Éponge', voice: "L'éponge !" },
  { id: 'pump',   label: 'Pompe',  voice: 'La pompe !' },
  { id: 'wrench', label: 'Clé',    voice: 'La clé !' }
];

const PUMP_STEPS = 4;
const WRENCH_STEPS = 3;
const HINT_NO_PROGRESS_MS = 5500;
const BACK_HOLD_MS = 700;
const BACK_RING_CIRC = 2 * Math.PI * 19; // r=19
const MAX_FOAM_BUBBLES = 36;
const COLLECTION_KEY = 'spinfoundry_garage_collection_v1';

function loadCollection() {
  try {
    const raw = localStorage.getItem(COLLECTION_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function saveCollection(col) {
  try {
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(col));
  } catch (_) {}
}

export class GarageGameController {
  constructor(rootEl, celebrationStage, callbacks = {}) {
    this.root = rootEl;
    this.celebrations = celebrationStage;
    this.onBack = callbacks.onBack || (() => {});
    this.onStarEarned = callbacks.onStarEarned || (() => 0);
    this.maxVehicles = Math.max(0, Number(callbacks.maxVehicles) || 0);
    this.isTimeUp = callbacks.isTimeUp || (() => false);
    this.onResetTimer = callbacks.onResetTimer || (() => {});
    this.timeUpFlag = false;

    this.vehicleIndex = 0;
    this.vehicleQueue = [];
    this.lastPaletteByVehicle = {};
    this.currentPalette = null;
    this.visitCount = 0;
    this.celebrationIdx = 0;
    this.collection = loadCollection();
    this.hasLoadedOnce = false;

    // Session screen-time tracking
    this.sessionRepairedCount = 0;
    this.sessionVehicles = [];
    this.sessionComplete = false;
    this.replayHoldStart = 0;
    this.replayHoldRaf = null;

    this.selectedTool = null; // Starts unselected so the 3yo actively chooses!
    this.tasks = { mud: false, tire: false, wrench: false };
    this.pumpProgress = 0;
    this.wrenchProgress = 0;
    this.wrenchRotationDeg = 22;
    this.departing = false;
    this.honkStage = 0; // 0 = ready, 1 = 1st encore honk played, 2 = departing
    this.pendingToolRelease = false;

    // Smart non-resetting scaffolding state
    this.pairMismatchCounts = {};
    this.lastAttemptedDefect = null;
    this.lastProgressMs = performance.now();
    this.lastHintMs = performance.now();
    this.hintInterval = null;

    // High-DPI Mud & Foam Canvas state
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.mudCanvas = null;
    this.mudCtx = null;
    this.foamCanvas = null;
    this.foamCtx = null;
    this.foamBubbles = [];
    this.foamRaf = null;
    this.initialMudPixels = 1;
    this.isScrubbing = false;
    this.lastScrubPt = null;
    this.lastScrubAudioMs = 0;
    this.scrubTick = 0;
    this.scrubCheckCounter = 0;

    // Direct dock-to-vehicle drag transport state
    this.dockDrag = null;

    // Pump & Wrench gesture tracking
    this.pumpGestureStartY = null;
    this.pumpGestureTriggered = false;
    this.wrenchDragStart = null;
    this.wrenchDragAccum = 0;
    this.lastWrenchStepMs = 0;

    // Home hold safety net state
    this.backHoldStart = 0;
    this.backHoldRaf = null;

    this.timers = new Set();
    this.destroyed = false;

    this._onResize = () => {
      if (!this.destroyed && this.root.offsetParent && !this.departing) {
        this._resizeCanvasesPreservingMud();
      }
    };

    this._renderShell();
    this._bindShellEvents();
    this.root.__garageCtrl = this;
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
    if (this.hintInterval) {
      clearInterval(this.hintInterval);
      this.hintInterval = null;
    }
  }

  _markRealProgress() {
    this.lastProgressMs = performance.now();
    this.lastHintMs = this.lastProgressMs;
    this._clearDefectHints();
  }

  _startHintWatcher() {
    if (this.hintInterval) clearInterval(this.hintInterval);
    this.hintInterval = setInterval(() => {
      if (this.destroyed || this.departing || this._completedCount() >= 3) return;
      const now = performance.now();
      if (now - this.lastProgressMs >= HINT_NO_PROGRESS_MS && now - this.lastHintMs >= HINT_NO_PROGRESS_MS) {
        this.lastHintMs = now;
        this._triggerSmartHint();
      }
    }, 900);
  }

  _triggerSmartHint(forcedDefect = null) {
    // Target the defect the child was just trying to fix, or the first remaining unfinished defect
    let defect = forcedDefect || this.lastAttemptedDefect;
    if (!defect || this.tasks[defect]) {
      defect = !this.tasks.mud ? 'mud' : !this.tasks.tire ? 'tire' : 'wrench';
    }
    const toolId = defect === 'mud' ? 'sponge' : defect === 'tire' ? 'pump' : 'wrench';

    // 1. Pulse the matching tool in the dock (3 clear friendly bounces!)
    if (this.selectedTool !== toolId) {
      this._winkTool(toolId);
    }

    // 2. Also show a gentle visual shimmer right ON the defect where the child is already looking!
    this._showDefectHint(defect);
  }

  _showDefectHint(defect) {
    this._clearDefectHints();
    if (defect === 'tire' && !this.tasks.tire) {
      this.tireZone.classList.add('is-hint-glow');
    } else if (defect === 'wrench' && !this.tasks.wrench) {
      this.brokenZone.classList.add('is-hint-glow');
    } else if (defect === 'mud' && !this.tasks.mud) {
      this.vehicleRig.classList.add('is-mud-hint');
    }
    this._schedule(() => this._clearDefectHints(), 2200);
  }

  _clearDefectHints() {
    this.tireZone.classList.remove('is-hint-glow');
    this.brokenZone.classList.remove('is-hint-glow');
    this.vehicleRig.classList.remove('is-mud-hint');
  }

  _completedCount() {
    return (this.tasks.mud ? 1 : 0) + (this.tasks.tire ? 1 : 0) + (this.tasks.wrench ? 1 : 0);
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="garage-shell" data-tool="none">
        <!-- Symmetric Pre-Reader Top HUD: Hold-Safe Home | Centered 3-Star Progress | Clickable Vehicle Queue -->
        <div class="garage-hud">
          <div class="garage-hud-left">
            <button type="button" class="toy-btn toy-btn-home garage-home-hold" id="garageBackBtn" aria-label="Maintenir pour retourner à la boîte à jeux" title="Maintenir 0,7s pour revenir à l'accueil">
              <svg class="home-hold-ring" viewBox="0 0 46 46" aria-hidden="true">
                <circle class="home-hold-bg" cx="23" cy="23" r="19"/>
                <circle class="home-hold-fg" id="homeHoldFg" cx="23" cy="23" r="19"/>
              </svg>
              <svg class="home-glyph" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5"/>
                <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-5.5h3V21h4a1 1 0 0 0 1-1V9.5"/>
              </svg>
            </button>
          </div>

          <!-- High-contrast WCAG >= 3:1 outlined 3-Star Progress Medallions (centered!) -->
          <div class="garage-progress-stars" id="garageProgressStars" aria-label="Progression des 3 réparations">
            <span class="gp-star" data-idx="0">${renderProgressStarSVG()}</span>
            <span class="gp-star" data-idx="1">${renderProgressStarSVG()}</span>
            <span class="gp-star" data-idx="2">${renderProgressStarSVG()}</span>
          </div>

          <!-- Compact Garage Picker Pill + Quick Next Arrow -->
          <div class="garage-hud-right">
            <div class="garage-fleet-pill" id="garageFleetPill">
              <button type="button" class="fleet-open-btn" id="garageFleetBtn" aria-label="Choisir un véhicule parmi ${VEHICLES.length}" title="Choisir un véhicule">
                <span class="fleet-cur-icon" id="fleetCurIcon" aria-hidden="true"></span>
                <span class="fleet-count" id="fleetCount">1/${VEHICLES.length}</span>
              </button>
              <button type="button" class="fleet-next-btn" id="garageNextBtn" aria-label="Véhicule suivant" title="Véhicule suivant">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M7 4l6 6-6 6"/>
                </svg>
              </button>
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

            <!-- High-DPI Canvas 2D Mud Layer strictly clipped to chassis ('destination-out') -->
            <canvas id="mudCanvas" class="garage-mud-canvas" aria-label="Frotter la boue"></canvas>

            <!-- High-DPI Live Soap Foam Bubbles & Air Puff Layer (above sponge so bubbles stay visible!) -->
            <canvas id="foamCanvas" class="garage-foam-canvas" aria-hidden="true"></canvas>

            <!-- Live Embodied Sponge offset gently below-right of scrubbing edge -->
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

        <!-- Locked-Height Bottom Workbench Footer (Swaps Dock <-> Full-Width Horn <-> Roll-In Banner with ZERO jump!) -->
        <div class="garage-footer" id="garageFooter">
          <div class="garage-dock" id="garageDock" role="radiogroup" aria-label="Choisir ou glisser un outil">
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

          <!-- Warm Transition Banner during departure -> arrival (pre-reader friendly with incoming vehicle icon!) -->
          <div class="garage-transition-pill" id="garageTransitionPill" hidden aria-live="polite">
            <span class="trans-dots" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="trans-veh-icon" id="transVehIcon" aria-hidden="true"></span>
            <span class="trans-label" id="transLabel">En route !</span>
          </div>
        </div>

        <!-- Floating Tool Ghost during direct Drag-and-Transport from dock to vehicle! -->
        <div class="drag-tool-ghost" id="dragToolGhost" hidden aria-hidden="true"></div>

        <!-- 8-Vehicle Visual Garage Picker Modal (4x2 landscape grid for 3yo!) -->
        <div class="fleet-overlay" id="fleetOverlay" hidden>
          <div class="fleet-sheet" role="dialog" aria-modal="true" aria-label="Choisir un véhicule">
            <div class="fleet-head">
              <span class="fleet-title">Mon Garage</span>
              <button type="button" class="fleet-close-btn" id="fleetCloseBtn" aria-label="Fermer">✕</button>
            </div>
            <div class="fleet-grid" id="fleetGrid">
              ${VEHICLES.map((v, i) => `
                <button type="button" class="fleet-card" data-veh-idx="${i}" aria-label="${v.name}">
                  <span class="fleet-card-stamp" aria-hidden="true">★</span>
                  <span class="fleet-card-icon" aria-hidden="true">${renderMiniVehicleIcon(v.id)}</span>
                  <span class="fleet-card-name">${v.name}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Joyful Zero-Frustration Session Closing Screen ("Le garage fait dodo !") -->
        <div class="garage-end-overlay" id="garageEndOverlay" hidden>
          <div class="garage-end-card" role="dialog" aria-modal="true" aria-labelledby="garageEndTitle">
            <div class="garage-end-awning" aria-hidden="true"></div>
            <div class="garage-end-body">
              <button type="button" class="end-milo-btn" id="endMiloBtn" aria-label="Milo dit au revoir">
                ${renderGoodbyeMiloSVG()}
              </button>
              <div class="end-content">
                <h2 class="end-title" id="garageEndTitle">Le garage fait dodo !</h2>
                <p class="end-sub" id="garageEndSub">Tous les véhicules sont tout propres !</p>
                <div class="end-parade" id="garageEndParade" aria-label="Véhicules lavés — touche-les pour dire au revoir"></div>
                <div class="end-actions">
                  <button type="button" class="end-home-btn" id="garageEndHomeBtn">
                    <span aria-hidden="true">🏠</span>
                    <span>Boîte à Jeux</span>
                  </button>
                  <button type="button" class="end-replay-btn" id="garageEndReplayBtn" title="Parents : maintenir 1,2s pour rejouer">
                    <span class="end-replay-fill" id="endReplayFill" aria-hidden="true"></span>
                    <span class="end-replay-txt">🔄 Rejouer (maintenir)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.shell = this.root.querySelector('.garage-shell');
    this.backBtn = this.root.querySelector('#garageBackBtn');
    this.homeHoldFg = this.root.querySelector('#homeHoldFg');
    this.progressStarsEl = this.root.querySelector('#garageProgressStars');
    this.fleetBtn = this.root.querySelector('#garageFleetBtn');
    this.fleetCurIcon = this.root.querySelector('#fleetCurIcon');
    this.fleetCountEl = this.root.querySelector('#fleetCount');
    this.fleetNextBtn = this.root.querySelector('#garageNextBtn');
    this.fleetOverlay = this.root.querySelector('#fleetOverlay');
    this.fleetCloseBtn = this.root.querySelector('#fleetCloseBtn');
    this.fleetGrid = this.root.querySelector('#fleetGrid');
    this.endOverlay = this.root.querySelector('#garageEndOverlay');
    this.endMiloBtn = this.root.querySelector('#endMiloBtn');
    this.endSubEl = this.root.querySelector('#garageEndSub');
    this.endParadeEl = this.root.querySelector('#garageEndParade');
    this.endHomeBtn = this.root.querySelector('#garageEndHomeBtn');
    this.endReplayBtn = this.root.querySelector('#garageEndReplayBtn');
    this.endReplayFill = this.root.querySelector('#endReplayFill');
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
    this.transitionPill = this.root.querySelector('#garageTransitionPill');
    this.transVehIcon = this.root.querySelector('#transVehIcon');
    this.transLabel = this.root.querySelector('#transLabel');
    this.dragGhost = this.root.querySelector('#dragToolGhost');
  }

  _bindShellEvents() {
    // 1. Toddler-safe 700ms Press & Hold Home Button (prevents accidental stray palm exits!)
    const resetBackHold = () => {
      if (this.backHoldRaf) {
        cancelAnimationFrame(this.backHoldRaf);
        this.backHoldRaf = null;
      }
      this.backHoldStart = 0;
      this.backBtn.classList.remove('is-holding');
      this.homeHoldFg.style.strokeDashoffset = String(BACK_RING_CIRC);
    };

    const stepBackHold = (ts) => {
      if (!this.backHoldStart) return;
      const pct = Math.min(1, (ts - this.backHoldStart) / BACK_HOLD_MS);
      this.homeHoldFg.style.strokeDashoffset = String(BACK_RING_CIRC * (1 - pct));
      if (pct >= 1) {
        resetBackHold();
        this.stop();
        this.onBack();
        return;
      }
      this.backHoldRaf = requestAnimationFrame(stepBackHold);
    };

    this.backBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.backHoldStart = performance.now();
      this.backBtn.classList.add('is-holding');
      this.backHoldRaf = requestAnimationFrame(stepBackHold);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
      this.backBtn.addEventListener(ev, resetBackHold);
    });
    this.backBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.stop();
        this.onBack();
      }
    });

    // 2. Compact 8-Vehicle Garage Picker & Quick Next Switcher!
    this.fleetBtn.addEventListener('click', () => {
      if (this.departing) return;
      unlockGarageAudio();
      playToolSelect();
      this._updateCollectionBadges();
      this.fleetOverlay.hidden = false;
    });

    this.fleetNextBtn.addEventListener('click', () => {
      if (this.departing) return;
      unlockGarageAudio();
      playToolSelect();
      this._loadVehicle(this._popNextQueuedIndex());
    });

    this.fleetCloseBtn.addEventListener('click', () => {
      this.fleetOverlay.hidden = true;
    });

    this.fleetOverlay.addEventListener('click', (e) => {
      if (e.target === this.fleetOverlay) {
        this.fleetOverlay.hidden = true;
      }
    });

    this.fleetGrid.querySelectorAll('.fleet-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetIdx = Number(btn.dataset.vehIdx);
        this.fleetOverlay.hidden = true;
        if (this.departing) return;
        unlockGarageAudio();
        if (targetIdx === this.vehicleIndex) {
          playVehicleGiggle();
          this._triggerVehicleHop();
          return;
        }
        playToolSelect();
        // Remove manually chosen vehicle from the upcoming bag so it won't immediately repeat next
        const qPos = this.vehicleQueue.indexOf(targetIdx);
        if (qPos >= 0) this.vehicleQueue.splice(qPos, 1);
        this._loadVehicle(targetIdx);
      });
    });

    // Helper: map client coordinates to canvas/viewBox space using exact SVG bounding rect!
    const getCanvasPt = (e) => {
      const r = this.mudCanvas.getBoundingClientRect();
      const normX = (e.clientX - r.left) / Math.max(1, r.width);
      const normY = (e.clientY - r.top) / Math.max(1, r.height);
      return {
        x: normX * this.mudCanvas.width,
        y: normY * this.mudCanvas.height,
        normX,
        normY,
        clientX: e.clientX,
        clientY: e.clientY
      };
    };

    // 3. Tool Dock: Supports BOTH Tap-to-Select AND Real Direct Drag-and-Transport!
    this.dockEl.querySelectorAll('.tool-card').forEach((btn) => {
      const toolId = btn.dataset.tool;
      const toolMeta = TOOLS.find((t) => t.id === toolId);

      btn.addEventListener('pointerdown', (e) => {
        if (this.departing) return;
        e.preventDefault();
        unlockGarageAudio();
        this.dockDrag = {
          toolId,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          dragging: false,
          scrubbingCarried: false,
          lastPt: null
        };
        if (btn.setPointerCapture) {
          try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });

      btn.addEventListener('pointermove', (e) => {
        if (!this.dockDrag || this.dockDrag.toolId !== toolId || this.departing) return;
        const dy = e.clientY - this.dockDrag.startY;
        const dist = Math.hypot(e.clientX - this.dockDrag.startX, dy);

        // Upward drag out of dock -> TRUE tactile transport under the child's finger!
        if (!this.dockDrag.dragging && dy < -20 && dist > 22) {
          this.dockDrag.dragging = true;
          playToolSelect();
          if (toolMeta) speakGarageWord(toolMeta.voice);
          this._selectTool(toolId, { fromDrag: true });
          this.dragGhost.innerHTML = renderToolSVG(toolId, 'drag-ghost-svg');
          this.dragGhost.hidden = false;
        }

        if (this.dockDrag.dragging) {
          this.dragGhost.style.left = `${e.clientX}px`;
          this.dragGhost.style.top = `${e.clientY}px`;

          // If dragging the Sponge over the vehicle rig, scrub seamlessly in the SAME continuous gesture!
          if (toolId === 'sponge' && !this.tasks.mud) {
            const rigRect = this.mudCanvas.getBoundingClientRect();
            const inside =
              e.clientX >= rigRect.left && e.clientX <= rigRect.right &&
              e.clientY >= rigRect.top && e.clientY <= rigRect.bottom;
            if (inside) {
              this.dragGhost.hidden = true;
              const pt = getCanvasPt(e);
              const prev = this.dockDrag.lastPt || pt;
              const dx = pt.x - prev.x;
              this.dockDrag.lastPt = pt;
              this.dockDrag.scrubbingCarried = true;
              this._positionLiveSponge(pt.normX, pt.normY, Math.max(-18, Math.min(18, dx * 0.6)), true);
              this._eraseMudStroke(prev, pt);
            } else {
              this.dragGhost.hidden = false;
              this.dockDrag.lastPt = null;
            }
          }
        }
      });

      const endDockPointer = (e) => {
        if (!this.dockDrag || this.dockDrag.toolId !== toolId) return;
        const drag = this.dockDrag;
        this.dockDrag = null;
        this.dragGhost.hidden = true;
        this.liveSponge.classList.remove('is-scrubbing');

        if (!drag.dragging) {
          // Clean Tap -> select tool + speak its French name!
          playToolSelect();
          if (toolMeta) speakGarageWord(toolMeta.voice);
          this._selectTool(toolId);
          return;
        }

        // Dropped a dragged tool directly onto the vehicle -> trigger matching action OR playful mismatch!
        const pt = getCanvasPt(e);
        const insideRig = pt.normX >= 0 && pt.normX <= 1 && pt.normY >= 0 && pt.normY <= 1;
        if (insideRig) {
          const hit = this._hitTestDefect(pt.normX, pt.normY, 0.22);
          if (toolId === 'pump' && hit === 'tire' && !this.tasks.tire) {
            this._pumpTireStep();
          } else if (toolId === 'wrench' && hit === 'wrench' && !this.tasks.wrench) {
            this._turnWrenchStep();
          } else if (toolId !== 'sponge') {
            if (hit) {
              this._handleMismatch(hit, pt);
            } else if (!this.tasks.mud && this._hasMudNear(pt.x, pt.y)) {
              this._handleMismatch('mud', pt);
            }
          }
        }

        // Immediately check if the last mud smudge was just wiped on drag-drop release!
        if (toolId === 'sponge' && drag.scrubbingCarried && !this.tasks.mud) {
          this._checkMudCompletion();
        }

        // If a task just completed while finger was down, release tool cleanly now
        if (this.pendingToolRelease) {
          this.pendingToolRelease = false;
          this._selectTool(null);
        }
      };

      btn.addEventListener('pointerup', endDockPointer);
      btn.addEventListener('pointercancel', endDockPointer);
    });

    // 4. Unified Vehicle Rig Pointer Routing (scrubbing, bare-hand exploration, playful mismatches!)
    this.vehicleRig.addEventListener('pointerdown', (e) => {
      if (this.departing) return;
      if (e.target.closest('.garage-zone') && this.selectedTool !== 'sponge') return;
      e.preventDefault();
      unlockGarageAudio();

      const pt = getCanvasPt(e);

      // SPONGE ACTIVE: scrub mud directly anywhere on the vehicle!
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
        const nearDef = this._hitTestDefect(pt.normX, pt.normY);
        if (nearDef) {
          this._handleMismatch(nearDef, pt);
        } else {
          this._patCleanVehicle(pt);
        }
        return;
      }

      // NON-SPONGE (pump, wrench, or bare hand)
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

      if (!this.tasks.mud && this._hasMudNear(pt.x, pt.y)) {
        this._handleMismatch('mud', pt);
        return;
      }

      this._patCleanVehicle(pt);
    });

    this.vehicleRig.addEventListener('pointermove', (e) => {
      if (!this.isScrubbing || this.tasks.mud || this.departing) return;
      e.preventDefault();
      const pt = getCanvasPt(e);
      const prev = this.lastScrubPt || pt;
      const dx = pt.x - prev.x;
      this.lastScrubPt = pt;
      this._positionLiveSponge(pt.normX, pt.normY, Math.max(-18, Math.min(18, dx * 0.5)), true);
      this._eraseMudStroke(prev, pt);
    });

    const stopScrub = () => {
      if (!this.isScrubbing) return;
      this.isScrubbing = false;
      this.lastScrubPt = null;
      this.liveSponge.classList.remove('is-scrubbing');
      if (!this.tasks.mud) {
        this._checkMudCompletion();
      }
      if (this.pendingToolRelease) {
        this.pendingToolRelease = false;
        this._selectTool(null);
      }
    };
    this.vehicleRig.addEventListener('pointerup', stopScrub);
    this.vehicleRig.addEventListener('pointercancel', stopScrub);

    // 5. TIRE ZONE + ATTACHED LIVE PUMP (Tap rhythmically OR continuous vertical plunge!)
    this.tireZone.addEventListener('pointerdown', (e) => {
      if (this.departing || this.tasks.tire) return;
      if (this.selectedTool === 'sponge') return;
      e.preventDefault();
      e.stopPropagation();
      unlockGarageAudio();

      if (this.selectedTool !== 'pump') {
        this._handleMismatch('tire', getCanvasPt(e));
        return;
      }

      this.pumpGestureStartY = e.clientY;
      this.pumpGestureTriggered = true;
      if (this.tireZone.setPointerCapture) {
        try { this.tireZone.setPointerCapture(e.pointerId); } catch (_) {}
      }
      this._pumpTireStep();
    });

    this.tireZone.addEventListener('pointermove', (e) => {
      if (this.pumpGestureStartY === null || this.tasks.tire || this.selectedTool !== 'pump') return;
      const dy = e.clientY - this.pumpGestureStartY;
      if (dy > 26 && !this.pumpGestureTriggered) {
        this.pumpGestureTriggered = true;
        this._pumpTireStep();
      } else if (dy < -14) {
        this.pumpGestureStartY = e.clientY;
        this.pumpGestureTriggered = false;
      }
    });

    const endPumpGesture = () => {
      this.pumpGestureStartY = null;
      this.pumpGestureTriggered = false;
      if (this.pendingToolRelease) {
        this.pendingToolRelease = false;
        this._selectTool(null);
      }
    };
    this.tireZone.addEventListener('pointerup', endPumpGesture);
    this.tireZone.addEventListener('pointercancel', endPumpGesture);

    // 6. BROKEN PART ZONE + ATTACHED LIVE WRENCH (Rotational drag OR responsive tap!)
    this.brokenZone.addEventListener('pointerdown', (e) => {
      if (this.departing || this.tasks.wrench) return;
      if (this.selectedTool === 'sponge') return;
      e.preventDefault();
      e.stopPropagation();
      unlockGarageAudio();

      if (this.selectedTool !== 'wrench') {
        this._handleMismatch('wrench', getCanvasPt(e));
        return;
      }

      this.wrenchDragStart = {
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

      const previewDeg = this.wrenchRotationDeg + Math.min(55, this.wrenchDragAccum * 1.4);
      this.liveWrench.style.setProperty('--wrench-deg', `${previewDeg.toFixed(1)}deg`);

      const now = performance.now();
      if (this.wrenchDragAccum >= 24 && now - this.lastWrenchStepMs > 180) {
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
        if (now - this.lastWrenchStepMs > 90) {
          this.lastWrenchStepMs = now;
          this._turnWrenchStep();
        }
      } else {
        this.liveWrench.style.setProperty('--wrench-deg', `${this.wrenchRotationDeg}deg`);
      }
      if (this.pendingToolRelease) {
        this.pendingToolRelease = false;
        this._selectTool(null);
      }
    };
    this.brokenZone.addEventListener('pointerup', endWrenchGesture);
    this.brokenZone.addEventListener('pointercancel', endWrenchGesture);

    // 7. Full-Width 2-Honk Encore Finale Button!
    this.hornBtn.addEventListener('click', () => {
      unlockGarageAudio();
      this._handleHornPress();
    });

    // 8. Joyful Closing Screen Interactions (tappable Milo + Farewell Parade + Home + Hold-Replay)
    this.endMiloBtn.addEventListener('click', () => {
      unlockGarageAudio();
      playVehicleGiggle();
      this.endMiloBtn.classList.remove('is-waving-pop');
      void this.endMiloBtn.offsetWidth;
      this.endMiloBtn.classList.add('is-waving-pop');
      const r = this.endMiloBtn.getBoundingClientRect();
      this.celebrations.burstAt(r.left + r.width * 0.5, r.top + r.height * 0.35, '#FACC15', 14);
    });

    this.endHomeBtn.addEventListener('click', () => {
      this._resetSessionState();
      this.stop();
      this.onBack();
    });

    const REPLAY_HOLD_MS = 1200;
    const resetReplayHold = () => {
      if (this.replayHoldRaf) {
        cancelAnimationFrame(this.replayHoldRaf);
        this.replayHoldRaf = null;
      }
      this.replayHoldStart = 0;
      this.endReplayFill.style.transform = 'scaleX(0)';
    };
    const stepReplayHold = (ts) => {
      if (!this.replayHoldStart) return;
      const pct = Math.min(1, (ts - this.replayHoldStart) / REPLAY_HOLD_MS);
      this.endReplayFill.style.transform = `scaleX(${pct.toFixed(3)})`;
      if (pct >= 1) {
        resetReplayHold();
        unlockGarageAudio();
        playToolSelect();
        this.onResetTimer();
        this._resetSessionState();
        this._loadVehicle(this._popNextQueuedIndex());
        return;
      }
      this.replayHoldRaf = requestAnimationFrame(stepReplayHold);
    };
    this.endReplayBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.replayHoldStart = performance.now();
      this.replayHoldRaf = requestAnimationFrame(stepReplayHold);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
      this.endReplayBtn.addEventListener(ev, resetReplayHold);
    });
    this.endReplayBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this._resetSessionState();
        this._loadVehicle(this._popNextQueuedIndex());
      }
    });

    window.addEventListener('resize', this._onResize);
  }

  setMaxVehicles(limit) {
    this.maxVehicles = Math.max(0, Number(limit) || 0);
    if (this.maxVehicles === 0 && !this.isTimeUp() && this.sessionComplete) {
      this._resetSessionState();
      this._loadVehicle(this.vehicleIndex);
      return;
    }
    this._updateCollectionBadges();
  }

  notifyTimeUp() {
    if (this.sessionComplete) return;
    this.timeUpFlag = true;
    this._updateCollectionBadges();
    // Gentle early-childhood warning so the child finishes washing THIS vehicle calmly!
    if (!this.departing) {
      speakGarageWord('C’est le dernier véhicule !', { force: true });
    }
  }

  clearTimeUp() {
    this.timeUpFlag = false;
    this._updateCollectionBadges();
  }

  _resetSessionState() {
    this.sessionRepairedCount = 0;
    this.sessionVehicles = [];
    this.sessionComplete = false;
    this.timeUpFlag = false;
    if (this.endOverlay) this.endOverlay.hidden = true;
  }

  start() {
    this._clearTimers();
    this._updateCollectionBadges();
    // If previous session finished completely, start a fresh session cleanly!
    if (this.sessionComplete) {
      this._resetSessionState();
      this._loadVehicle(this._popNextQueuedIndex());
      return;
    }
    // P0: Preserve mid-round state if the user accidentally popped Home and came right back!
    if (this.hasLoadedOnce && !this.departing && this._completedCount() < 3) {
      this._resizeCanvasesPreservingMud();
      this._startHintWatcher();
      return;
    }
    this._loadVehicle(this._popNextQueuedIndex());
  }

  _ensureQueue() {
    if (!this.vehicleQueue || this.vehicleQueue.length === 0) {
      const lastIdx = this.hasLoadedOnce ? this.vehicleIndex : -1;
      this.vehicleQueue = createShuffledQueue(VEHICLES.length, lastIdx);
    }
  }

  _peekNextQueuedIndex() {
    this._ensureQueue();
    return this.vehicleQueue[0];
  }

  _popNextQueuedIndex() {
    this._ensureQueue();
    return this.vehicleQueue.shift();
  }

  stop() {
    this._clearTimers();
    this.isScrubbing = false;
    this.dockDrag = null;
    if (this.dragGhost) this.dragGhost.hidden = true;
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
    this.celebrations.clear(); // Cleanly stop leftover bubbles/confetti before the next vehicle rolls in!

    this.hasLoadedOnce = true;
    this.vehicleIndex = ((idx % VEHICLES.length) + VEHICLES.length) % VEHICLES.length;
    this.visitCount += 1;
    const veh = this._currentVehicle();
    const picked = pickVehiclePalette(veh, this.lastPaletteByVehicle[veh.id] ?? -1);
    this.currentPalette = picked.palette;
    if (picked.paletteIdx >= 0) {
      this.lastPaletteByVehicle[veh.id] = picked.paletteIdx;
    }

    this.departing = false;
    this.honkStage = 0;
    this.pendingToolRelease = false;
    this.tasks = { mud: false, tire: false, wrench: false };
    this.pairMismatchCounts = {};
    this.lastAttemptedDefect = null;
    this.pumpProgress = 0;
    this.wrenchProgress = 0;
    this.wrenchRotationDeg = 22;
    this.foamBubbles = [];
    this.hornBtn.hidden = true;
    this.transitionPill.hidden = true;
    if (this.endOverlay) this.endOverlay.hidden = true;
    this.dockEl.hidden = false;

    const needle = this.livePump.querySelector('.pump-gauge-needle');
    if (needle) needle.style.transform = '';

    this.vehicleHost.innerHTML = veh.renderSVG(this.currentPalette);

    // Update clickable top-right vehicle switcher & collection badges
    this._updateCollectionBadges();

    // Position translucent zones over flat tire & loose bolt
    this.tireZone.style.left = `${veh.tireHotspot.x * 100}%`;
    this.tireZone.style.top = `${veh.tireHotspot.y * 100}%`;
    this.tireZone.dataset.side = veh.tireHotspot.side || 'right';
    this.tireZone.hidden = false;
    this.tireZone.classList.remove('is-fixed', 'is-active', 'is-hint-glow');

    this.brokenZone.style.left = `${veh.brokenHotspot.x * 100}%`;
    this.brokenZone.style.top = `${veh.brokenHotspot.y * 100}%`;
    this.brokenZone.hidden = false;
    this.brokenZone.classList.remove('is-fixed', 'is-active', 'is-hint-glow');
    this.liveWrench.style.setProperty('--wrench-deg', `${this.wrenchRotationDeg}deg`);

    this.vehicleRig.dataset.mood = '0';
    this.vehicleRig.classList.remove(
      'is-departing-drive',
      'is-departing-blastoff',
      'is-ready',
      'is-arriving',
      'is-clean-sparkle',
      'is-happy-hop',
      'is-mud-hint',
      'tire-is-fixed',
      'part-is-fixed'
    );
    void this.vehicleRig.offsetWidth;
    this.vehicleRig.classList.add('is-arriving');
    playVehicleArrive(veh.id);

    this._selectTool(null);
    this._applyVehicleDamageVisuals();
    this._updateProgressUI();

    requestAnimationFrame(() => {
      if (!this.destroyed) this._setupMudCanvas();
    });

    this._markRealProgress();
    this._startHintWatcher();

    // Gentle early-childhood anticipation cue when rolling in the final vehicle of a timed session!
    if (this.maxVehicles > 0 && this.sessionRepairedCount === this.maxVehicles - 1) {
      this._schedule(() => {
        if (!this.departing && !this.sessionComplete) {
          speakGarageWord('Le dernier véhicule !', { force: true });
        }
      }, 650);
    }
  }

  _updateCollectionBadges() {
    const veh = this._currentVehicle();
    if (this.fleetCurIcon && veh) {
      this.fleetCurIcon.innerHTML = renderMiniVehicleIcon(veh.id, this.currentPalette);
    }
    if (this.fleetCountEl) {
      const timeEnding = this.timeUpFlag || this.isTimeUp();
      if (this.maxVehicles > 0) {
        const curNum = Math.min(this.maxVehicles, this.sessionRepairedCount + 1);
        this.fleetCountEl.textContent = timeEnding ? 'Dernier' : `${curNum}/${this.maxVehicles}`;
        this.fleetBtn.classList.toggle('is-last-vehicle', timeEnding || curNum === this.maxVehicles);
      } else {
        this.fleetCountEl.textContent = timeEnding ? 'Dernier' : `${this.vehicleIndex + 1}/${VEHICLES.length}`;
        this.fleetBtn.classList.toggle('is-last-vehicle', timeEnding);
      }
    }
    if (this.fleetGrid) {
      this.fleetGrid.querySelectorAll('.fleet-card').forEach((btn, i) => {
        const v = VEHICLES[i];
        btn.classList.toggle('is-current', i === this.vehicleIndex);
        btn.classList.toggle('is-collected', Boolean(v && this.collection[v.id] > 0));
      });
    }
  }

  _selectTool(toolId, { fromDrag = false } = {}) {
    this.selectedTool = toolId;
    this.shell.dataset.tool = toolId || 'none';

    this.dockEl.querySelectorAll('.tool-card').forEach((btn) => {
      const sel = btn.dataset.tool === toolId;
      btn.classList.toggle('is-selected', sel);
      btn.setAttribute('aria-pressed', String(sel));
      btn.classList.remove('is-nudged');
    });

    if (toolId === 'sponge' && !this.tasks.mud) {
      const veh = this._currentVehicle();
      const spot = (veh.mudSpots && veh.mudSpots[0]) || { cx: 0.45, cy: 0.56 };
      this.liveSponge.hidden = false;
      this.liveSponge.classList.remove('is-scrubbing');
      if (!fromDrag) {
        this._positionLiveSponge(spot.cx, spot.cy, -8, false);
      }
    } else {
      this.liveSponge.hidden = true;
    }

    this.tireZone.classList.toggle('is-active', toolId === 'pump' && !this.tasks.tire);
    this.brokenZone.classList.toggle('is-active', toolId === 'wrench' && !this.tasks.wrench);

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

  _hitTestDefect(normX, normY, radius = 0.145) {
    const veh = this._currentVehicle();
    if (!this.tasks.tire) {
      const dt = Math.hypot(normX - veh.tireHotspot.x, (normY - veh.tireHotspot.y) * 0.7);
      if (dt < radius) return 'tire';
    }
    if (!this.tasks.wrench) {
      const db = Math.hypot(normX - veh.brokenHotspot.x, (normY - veh.brokenHotspot.y) * 0.7);
      if (db < radius) return 'wrench';
    }
    return null;
  }

  _hasMudNear(cx, cy) {
    const w = this.mudCanvas.width;
    const h = this.mudCanvas.height;
    if (!w || !h) return false;
    const pad = Math.round(18 * this.dpr);
    const x0 = Math.max(0, Math.floor(cx - pad));
    const y0 = Math.max(0, Math.floor(cy - pad));
    const sw = Math.min(w - x0, pad * 2);
    const sh = Math.min(h - y0, pad * 2);
    if (sw <= 0 || sh <= 0) return false;
    const data = this.mudCtx.getImageData(x0, y0, sw, sh).data;
    for (let i = 3; i < data.length; i += 24) {
      if (data[i] > 50) return true;
    }
    return false;
  }

  /**
   * Playful, educational non-punitive feedback counted per (tool × defect) pair!
   */
  _handleMismatch(defectKey, pt) {
    this.lastAttemptedDefect = defectKey;
    const pairKey = `${this.selectedTool || 'hand'}:${defectKey}`;
    this.pairMismatchCounts[pairKey] = (this.pairMismatchCounts[pairKey] || 0) + 1;

    if (this.selectedTool === 'pump') {
      playPlayfulMismatch('puff');
      this._spawnAirPuff(pt.x, pt.y);
    } else if (defectKey === 'tire') {
      playPlayfulMismatch('boing');
      const tireEl = this.vehicleHost.querySelector('.veh-tire-flat');
      if (tireEl) {
        tireEl.classList.remove('is-wobble');
        void tireEl.offsetWidth;
        tireEl.classList.add('is-wobble');
      }
    } else if (defectKey === 'wrench') {
      playPlayfulMismatch('rattle');
      const partEl = this.vehicleHost.querySelector('.veh-broken-part');
      if (partEl) {
        partEl.classList.remove('is-rattle-tap');
        void partEl.offsetWidth;
        partEl.classList.add('is-rattle-tap');
      }
    } else {
      playPlayfulMismatch('generic');
      this._spawnMudSpeck(pt.x, pt.y);
    }

    // Trigger warm 3-bounce dock hint + on-defect glow on 2nd attempt of this pair (or 2nd bare-hand tap)
    if (this.pairMismatchCounts[pairKey] >= 2 || (this.selectedTool === null && this.pairMismatchCounts[pairKey] >= 1)) {
      this._triggerSmartHint(defectKey);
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
  // HIGH-DPI STORYBOOK MUD CANVAS (Exact SVG Box + #3D2616 Ink Outlines!)
  // =========================================================================
  _getSvgBoxSize() {
    const svgEl = this.vehicleHost.querySelector('.vehicle-svg') || this.vehicleRig;
    const rect = svgEl.getBoundingClientRect();
    return {
      w: Math.max(220, Math.round(rect.width || 460)),
      h: Math.max(124, Math.round(rect.height || 260))
    };
  }

  _setupMudCanvas() {
    const veh = this._currentVehicle();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { w, h } = this._getSvgBoxSize();

    this.mudCanvas.width = Math.round(w * this.dpr);
    this.mudCanvas.height = Math.round(h * this.dpr);
    this.foamCanvas.width = Math.round(w * this.dpr);
    this.foamCanvas.height = Math.round(h * this.dpr);

    const ctx = this.mudCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, this.mudCanvas.width, this.mudCanvas.height);

    // Work directly in exact 460x260 SVG viewBox coordinates scaled by dpr!
    ctx.scale((w * this.dpr) / 460, (h * this.dpr) / 260);

    if (veh.mudClipPath && typeof Path2D !== 'undefined') {
      const clip = new Path2D(veh.mudClipPath);
      ctx.clip(clip, veh.mudClipRule || 'nonzero');
    }

    // Draw bold storybook ink-outlined matte mud splatters (zero "berries"!)
    const jitterSeed = (this.visitCount % 3) * 0.55;
    veh.mudSpots.forEach((spot, idx) => {
      const cx = spot.cx * 460 + (idx % 2 === 0 ? jitterSeed * 6 : -jitterSeed * 5);
      const cy = spot.cy * 260 + (idx % 3 === 0 ? -jitterSeed * 4 : jitterSeed * 4);
      const r = spot.r * 255;

      // Asymmetric multi-arm organic mud splash (harmonics 3 + 5 -> genuine splat, never a bean!)
      const pts = 14;
      const verts = [];
      for (let i = 0; i < pts; i++) {
        const ang = (Math.PI * 2 * i) / pts;
        const splash =
          0.84 +
          0.24 * Math.sin(ang * 3 + idx * 1.6 + jitterSeed) +
          0.16 * Math.cos(ang * 5 - idx * 2.1);
        verts.push({
          x: cx + Math.cos(ang) * r * splash,
          y: cy + Math.sin(ang) * r * splash * 0.86
        });
      }

      ctx.beginPath();
      const mx0 = (verts[pts - 1].x + verts[0].x) / 2;
      const my0 = (verts[pts - 1].y + verts[0].y) / 2;
      ctx.moveTo(mx0, my0);
      for (let i = 0; i < pts; i++) {
        const c = verts[i];
        const n = verts[(i + 1) % pts];
        ctx.quadraticCurveTo(c.x, c.y, (c.x + n.x) / 2, (c.y + n.y) / 2);
      }
      ctx.closePath();

      // Matte rich dark earth mud (#4A2A12) + crisp #3D2616 storybook ink outline!
      ctx.fillStyle = idx % 2 === 0 ? '#4A2A12' : '#5A3519';
      ctx.fill();
      ctx.lineWidth = 3.8;
      ctx.strokeStyle = '#3D2616';
      ctx.stroke();

      // Subtle irregular matte dry-clay smudge inside the splash
      ctx.fillStyle = '#6F4624';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.28, cy);
      ctx.quadraticCurveTo(cx - r * 0.08, cy - r * 0.24, cx + r * 0.22, cy - r * 0.08);
      ctx.quadraticCurveTo(cx + r * 0.08, cy + r * 0.16, cx - r * 0.28, cy);
      ctx.closePath();
      ctx.fill();

      // 3 crisp ink-outlined splatter droplets radiating from the splash!
      for (let k = 0; k < 3; k++) {
        const ang = idx * 1.4 + k * 2.1;
        const dist = r * (1.06 + (k % 2) * 0.22);
        const fx = cx + Math.cos(ang) * dist;
        const fy = cy + Math.sin(ang) * dist * 0.85;
        ctx.fillStyle = '#4A2A12';
        ctx.strokeStyle = '#3D2616';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(fx, fy, 4.2 + (k % 2) * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });

    // P2 surprise detail: on repeat washes, a cute green leaf stuck right in the mud (wipes away!)
    if (this.visitCount % 2 === 0 && veh.mudSpots[1]) {
      const lx = veh.mudSpots[1].cx * 460;
      const ly = veh.mudSpots[1].cy * 260;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(-0.4);
      ctx.fillStyle = '#4ADE80';
      ctx.strokeStyle = '#3D2616';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-16, 2);
      ctx.quadraticCurveTo(0, -14, 18, 0);
      ctx.quadraticCurveTo(0, 14, -16, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-12, 1);
      ctx.lineTo(12, 0);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    this.initialMudPixels = Math.max(1, this._countOpaqueMudPixels());
  }

  _resizeCanvasesPreservingMud() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { w, h } = this._getSvgBoxSize();
    const targetW = Math.round(w * this.dpr);
    const targetH = Math.round(h * this.dpr);
    if (targetW === this.mudCanvas.width && targetH === this.mudCanvas.height) return;

    let snap = null;
    if (!this.tasks.mud && this.mudCanvas.width > 0 && this.mudCanvas.height > 0) {
      snap = document.createElement('canvas');
      snap.width = this.mudCanvas.width;
      snap.height = this.mudCanvas.height;
      snap.getContext('2d').drawImage(this.mudCanvas, 0, 0);
    }

    const oldArea = Math.max(1, this.mudCanvas.width * this.mudCanvas.height);
    this.mudCanvas.width = targetW;
    this.mudCanvas.height = targetH;
    this.foamCanvas.width = targetW;
    this.foamCanvas.height = targetH;

    if (snap) {
      this.mudCtx.drawImage(snap, 0, 0, targetW, targetH);
      this.initialMudPixels = Math.max(1, Math.round(this.initialMudPixels * ((targetW * targetH) / oldArea)));
    }
  }

  _countOpaqueMudPixels() {
    const { width, height } = this.mudCanvas;
    if (!width || !height) return 0;
    const data = this.mudCtx.getImageData(0, 0, width, height).data;
    // Fine 2D grid scan (~3 CSS px step) so no visible mud smudge can ever slip through!
    const step = Math.max(3, Math.round(3 * this.dpr));
    let count = 0;
    for (let y = 0; y < height; y += step) {
      const rowOff = y * width * 4;
      for (let x = 0; x < width; x += step) {
        if (data[rowOff + x * 4 + 3] > 28) count += 1;
      }
    }
    return count;
  }

  _checkMudCompletion() {
    if (this.tasks.mud) return false;
    const remaining = this._countOpaqueMudPixels();
    const cleanedRatio = 1 - remaining / this.initialMudPixels;
    // Require genuinely thorough cleaning: >= 98.2% of mud gone AND <= 5 tiny stray sample points!
    if (cleanedRatio >= 0.982 && remaining <= 5) {
      this._completeMudTask();
      return true;
    }
    return false;
  }

  _eraseMudStroke(p0, p1) {
    const ctx = this.mudCtx;
    const brushR = Math.max(26 * this.dpr, Math.round(Math.min(this.mudCanvas.width, this.mudCanvas.height) * 0.145));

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

    this._markRealProgress();

    // Cap foam particles cleanly (max 36 live bubbles — buttery smooth & clear!)
    if (this.foamBubbles.length < MAX_FOAM_BUBBLES) {
      this.foamBubbles.push({
        kind: Math.random() < 0.28 ? 'spark' : 'bubble',
        x: p1.x + (Math.random() - 0.5) * brushR * 0.9,
        y: p1.y + (Math.random() - 0.5) * brushR * 0.8,
        vx: (Math.random() - 0.5) * 20 * this.dpr,
        vy: -(22 + Math.random() * 26) * this.dpr,
        r: (7 + Math.random() * 10) * this.dpr,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.34
      });
      this._ensureFoamLoop();
    }

    // Throttle scrub sound cleanly to max ~7/sec (min 140ms between triggers!)
    const now = performance.now();
    if (now - this.lastScrubAudioMs >= 140) {
      this.lastScrubAudioMs = now;
      this.scrubTick += 1;
      playScrubBubble(this.scrubTick);
    }

    this.scrubCheckCounter += 1;
    if (this.scrubCheckCounter % 3 === 0) {
      this._checkMudCompletion();
    }
  }

  _spawnAirPuff(x, y) {
    for (let i = 0; i < 4; i++) {
      this.foamBubbles.push({
        kind: 'puff',
        x: x + (Math.random() - 0.5) * 16 * this.dpr,
        y: y + (Math.random() - 0.5) * 12 * this.dpr,
        vx: (Math.random() - 0.5) * 52 * this.dpr,
        vy: -(16 + Math.random() * 30) * this.dpr,
        r: (8 + Math.random() * 6) * this.dpr,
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
        x: x + (Math.random() - 0.5) * 14 * this.dpr,
        y: y + (Math.random() - 0.5) * 10 * this.dpr,
        vx: (Math.random() - 0.5) * 46 * this.dpr,
        vy: -(16 + Math.random() * 22) * this.dpr,
        r: (4 + Math.random() * 3.5) * this.dpr,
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
          ctx.fillStyle = '#4A2A12';
          ctx.strokeStyle = '#3D2616';
          ctx.lineWidth = 1.5 * this.dpr;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (b.kind === 'puff') {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#BAE6FD';
          ctx.lineWidth = 2 * this.dpr;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * (0.9 + b.life), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          const grad = ctx.createRadialGradient(
            b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.12,
            b.x, b.y, b.r
          );
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
          grad.addColorStop(0.68, 'rgba(224, 242, 254, 0.72)');
          grad.addColorStop(1, 'rgba(125, 211, 252, 0.85)');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2 * this.dpr;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.2 * this.dpr;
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
    this.liveSponge.hidden = true;
    this.mudCtx.clearRect(0, 0, this.mudCanvas.width, this.mudCanvas.height);

    this.vehicleRig.classList.remove('is-clean-sparkle');
    void this.vehicleRig.offsetWidth;
    this.vehicleRig.classList.add('is-clean-sparkle');

    playTaskSparkle();
    const r = this.vehicleRig.getBoundingClientRect();
    this.celebrations.burstAt(r.left + r.width * 0.5, r.top + r.height * 0.48, '#38BDF8', 20);

    this._onTaskFinished('mud');
  }

  // =========================================================================
  // PUMPING THE FLAT TIRE (Visibly un-tilts chassis & morphs deflated folds!)
  // =========================================================================
  _pumpTireStep() {
    this.pumpProgress = Math.min(PUMP_STEPS, this.pumpProgress + 1);
    const done = this.pumpProgress >= PUMP_STEPS;

    this._markRealProgress();
    playPumpStep(this.pumpProgress, done);
    this._applyVehicleDamageVisuals();

    this.livePump.classList.remove('is-pumping');
    void this.livePump.offsetWidth;
    this.livePump.classList.add('is-pumping');

    const needle = this.livePump.querySelector('.pump-gauge-needle');
    if (needle) {
      const angle = -45 + (this.pumpProgress / PUMP_STEPS) * 145;
      needle.style.transform = `rotate(${angle}deg)`;
      needle.style.transformOrigin = '46px 66px';
    }

    const tireEl = this.vehicleHost.querySelector('.veh-tire-flat');
    if (tireEl) {
      tireEl.classList.remove('is-inflating');
      void tireEl.offsetWidth;
      tireEl.classList.add('is-inflating');
    }

    const r = this.tireZone.getBoundingClientRect();
    this.celebrations.burstAt(r.left + r.width / 2, r.top + r.height / 2, '#F59E0B', done ? 20 : 8);

    if (done) {
      this.tasks.tire = true;
      this.vehicleRig.classList.add('tire-is-fixed');
      this.tireZone.classList.add('is-fixed');
      this._schedule(() => {
        this.tireZone.hidden = true;
      }, 360);
      this._onTaskFinished('tire');
    } else {
      this._updateProgressUI();
    }
  }

  // =========================================================================
  // FIXING THE LOOSE PART WITH THE LIVE WRENCH
  // =========================================================================
  _turnWrenchStep() {
    this.wrenchProgress = Math.min(WRENCH_STEPS, this.wrenchProgress + 1);
    const done = this.wrenchProgress >= WRENCH_STEPS;

    this._markRealProgress();
    playWrenchTurn(this.wrenchProgress, done);

    this.wrenchRotationDeg += 65;
    this.liveWrench.style.setProperty('--wrench-deg', `${this.wrenchRotationDeg}deg`);
    this._applyVehicleDamageVisuals();

    const r = this.brokenZone.getBoundingClientRect();
    this.celebrations.burstAt(r.left + r.width / 2, r.top + r.height / 2, '#10B981', done ? 20 : 9);

    if (done) {
      this.tasks.wrench = true;
      this.vehicleRig.classList.add('part-is-fixed');
      this.brokenZone.classList.add('is-fixed');
      this._schedule(() => {
        this.brokenZone.hidden = true;
      }, 360);
      this._onTaskFinished('wrench');
    } else {
      this._updateProgressUI();
    }
  }

  _applyVehicleDamageVisuals() {
    const veh = this._currentVehicle();
    const pumpRatio = this.pumpProgress / PUMP_STEPS;

    // 1. REAL CHASSIS TILT! Whole truck/tractor leans toward flat tire and levels up step-by-step!
    const tiltEl = this.vehicleHost.querySelector('.veh-chassis-tilt');
    if (tiltEl) {
      const deg = (veh.tiltDeg || 0) * (1 - pumpRatio);
      const dropY = 5.5 * (1 - pumpRatio);
      tiltEl.style.transform = `translateY(${dropY.toFixed(1)}px) rotate(${deg.toFixed(2)}deg)`;
    }

    // 2. Deflated rubber folds fade out while plump circular wheel grows in cleanly!
    const foldsEl = this.vehicleHost.querySelector('.tire-deflated-folds');
    const plumpEl = this.vehicleHost.querySelector('.tire-plump-wheel');
    if (foldsEl && plumpEl) {
      foldsEl.style.opacity = String(Math.max(0, 1 - pumpRatio * 1.15).toFixed(2));
      const sy = 0.42 + pumpRatio * 0.58;
      const sx = 1.08 - pumpRatio * 0.08;
      plumpEl.style.opacity = String(Math.min(1, pumpRatio * 1.35).toFixed(2));
      plumpEl.style.transform = `scale(${sx.toFixed(2)}, ${sy.toFixed(2)})`;
    }

    // 3. Crooked part straightens -28deg -> 0deg cran par cran!
    const brokenEl = this.vehicleHost.querySelector('.veh-broken-part');
    if (brokenEl) {
      const ratio = this.wrenchProgress / WRENCH_STEPS;
      const deg = -28 * (1 - ratio);
      const dy = 10 * (1 - ratio);
      brokenEl.style.transform = `translateY(${dy.toFixed(1)}px) rotate(${deg.toFixed(1)}deg)`;
    }

    // 4. Spin SVG hex bolt!
    const boltEl = this.vehicleHost.querySelector('.veh-bolt');
    if (boltEl) {
      boltEl.style.transform = `rotate(${this.wrenchProgress * 60}deg)`;
    }
  }

  _updateProgressUI() {
    const completed = this._completedCount();
    this.vehicleRig.dataset.mood = String(completed);

    this.progressStarsEl.querySelectorAll('.gp-star').forEach((el, i) => {
      el.classList.toggle('is-lit', i < completed);
    });

    const map = { sponge: this.tasks.mud, pump: this.tasks.tire, wrench: this.tasks.wrench };
    Object.entries(map).forEach(([toolId, done]) => {
      const btn = this.dockEl.querySelector(`[data-tool="${toolId}"]`);
      if (btn) btn.classList.toggle('is-done', done);
    });

    const C = 276.46;
    this.tireArcFg.style.strokeDashoffset = String(C * (1 - this.pumpProgress / PUMP_STEPS));
    this.wrenchArcFg.style.strokeDashoffset = String(C * (1 - this.wrenchProgress / WRENCH_STEPS));
  }

  _onTaskFinished(completedKind = 'mud') {
    this._markRealProgress();
    this._updateProgressUI();
    this._triggerVehicleHop();

    if (this._completedCount() >= 3) {
      this._selectTool(null);
      this.vehicleRig.classList.add('is-ready');
      this.dockEl.hidden = true;
      this.transitionPill.hidden = true;
      this.hornBtn.hidden = false;
      this.hornBtn.classList.remove('is-popping', 'is-encore');
      void this.hornBtn.offsetWidth;
      this.hornBtn.classList.add('is-popping');

      const veh = this._currentVehicle();
      const labels = { firetruck: 'PIN-PON !', tractor: 'POUET-POUET !', rocket: 'WOOOSH !' };
      this.hornArt.innerHTML = renderHornIconSVG(veh.id);
      this.hornText.textContent = veh.hornLabel || labels[veh.id] || 'TUT-TUT !';
      const bravoPhrase = completedKind === 'mud' ? 'Bravo ! Tout propre !' : 'Bravo ! Tout réparé !';
      this._schedule(() => speakGarageWord(bravoPhrase, { force: true }), 260);
    } else {
      // Do NOT yank the tool mid-touch! Release cleanly on pointer-up (or shortly after if already up)
      const touching = this.isScrubbing || this.dockDrag || this.pumpGestureStartY !== null || this.wrenchDragStart !== null;
      if (touching) {
        this.pendingToolRelease = true;
      } else {
        this._schedule(() => {
          if (!this.departing && !this.isScrubbing && !this.dockDrag) {
            this._selectTool(null);
          }
        }, 420);
      }
    }
  }

  /**
   * Joyful 2-Honk Encore Finale:
   *  - 1st press: plays the funny horn, vehicle jumps & cheers, invites one more joyous press
   *               (or auto-departs smoothly after 2.1s if the toddler is simply watching!)
   *  - 2nd press: full horn fanfare + celebration + drive-out/blastoff!
   */
  _handleHornPress() {
    if (this.departing) return;
    const veh = this._currentVehicle();

    if (this.honkStage === 0) {
      this.honkStage = 1;
      playHornPreview(veh.id);
      this._triggerVehicleHop();
      this.hornBtn.classList.add('is-encore');
      const r = this.hornBtn.getBoundingClientRect();
      this.celebrations.burstAt(r.left + r.width / 2, r.top + r.height / 2, '#F59E0B', 14);
      // Auto-depart gently after 2.1s if toddler only wanted 1 press
      this._schedule(() => {
        if (!this.departing && this.honkStage === 1) {
          this._honkAndDepart();
        }
      }, 2100);
      return;
    }

    this._honkAndDepart();
  }

  _honkAndDepart() {
    if (this.departing) return;
    this.departing = true;
    this.honkStage = 2;
    this.hornBtn.hidden = true;

    const veh = this._currentVehicle();
    const activePalette = this.currentPalette;
    this.sessionRepairedCount += 1;
    this.sessionVehicles.push({ veh, palette: activePalette });
    const reachedLimit = (this.maxVehicles > 0 && this.sessionRepairedCount >= this.maxVehicles) || this.timeUpFlag || this.isTimeUp();

    // Show warm pre-reader transition pill (next shuffled vehicle OR cozy closing notice!)
    const nextVeh = VEHICLES[this._peekNextQueuedIndex()];
    if (reachedLimit) {
      this.transVehIcon.innerHTML = renderMiniVehicleIcon(veh.id, activePalette);
      this.transLabel.textContent = 'Bravo ! Tous les véhicules sont propres !';
    } else {
      this.transVehIcon.innerHTML = renderMiniVehicleIcon(nextVeh.id);
      this.transLabel.textContent = `${nextVeh.name} arrive…`;
    }
    this.transitionPill.hidden = false;

    this.collection[veh.id] = (this.collection[veh.id] || 0) + 1;
    saveCollection(this.collection);
    this._updateCollectionBadges();

    playVehicleHorn(veh.id, this.celebrationIdx);
    this.onStarEarned();

    const dur = this.celebrations.playVictory(this.celebrationIdx);
    this.celebrationIdx += 1;

    this.vehicleRig.classList.remove('is-arriving', 'is-happy-hop');
    this.vehicleRig.classList.add(veh.departure === 'blastoff' ? 'is-departing-blastoff' : 'is-departing-drive');

    this._schedule(() => {
      if (reachedLimit) {
        this._showSessionEndScreen();
      } else {
        this._loadVehicle(this._popNextQueuedIndex());
      }
    }, Math.max(1850, Math.min(2200, dur - 250)));
  }

  _showSessionEndScreen() {
    this._clearTimers();
    this.celebrations.clear();
    this.sessionComplete = true;
    this.departing = false;
    this.transitionPill.hidden = true;

    const count = this.sessionVehicles.length;
    this.endSubEl.textContent = count > 1
      ? `${count} véhicules tout propres ! Touche-les pour leur dire au revoir !`
      : 'Ton véhicule est tout propre ! Touche-le pour lui dire au revoir !';

    // Build interactive farewell parade!
    // If > 6 vehicles (e.g. 10, 20 or 50!), group cleanly by vehicle type with ×N multiplier so it ALWAYS fits!
    let paradeEntries = [];
    if (this.sessionVehicles.length <= 6) {
      paradeEntries = this.sessionVehicles.map((item) => ({ veh: item.veh, palette: item.palette, count: 1 }));
    } else {
      const map = new Map();
      this.sessionVehicles.forEach((item) => {
        const entry = map.get(item.veh.id);
        if (entry) {
          entry.count += 1;
          entry.palette = item.palette;
        } else {
          map.set(item.veh.id, { veh: item.veh, palette: item.palette, count: 1 });
        }
      });
      paradeEntries = Array.from(map.values());
    }

    this.endParadeEl.innerHTML = paradeEntries
      .map(({ veh: v, palette, count: c }, idx) => `
        <button type="button" class="end-parade-item" data-parade-id="${v.id}" data-accent="${(palette && palette.accent) || v.accent || '#F59E0B'}" style="--parade-delay:${idx * 80}ms" aria-label="Dire au revoir à ${v.name}">
          <span class="end-parade-star" aria-hidden="true">${c > 1 ? `×${c}` : '★'}</span>
          <span class="end-parade-icon" aria-hidden="true">${renderMiniVehicleIcon(v.id, palette)}</span>
          <span class="end-parade-name">${v.name.split(' ')[0]}</span>
        </button>
      `)
      .join('');

    this.endParadeEl.querySelectorAll('.end-parade-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = VEHICLES.find((item) => item.id === btn.dataset.paradeId);
        if (!v) return;
        unlockGarageAudio();
        playHornPreview(v.id);
        btn.classList.remove('is-honking');
        void btn.offsetWidth;
        btn.classList.add('is-honking');
        const r = btn.getBoundingClientRect();
        this.celebrations.burstAt(r.left + r.width / 2, r.top + r.height * 0.35, btn.dataset.accent || v.accent || '#F59E0B', 10);
      });
    });

    this.endOverlay.hidden = false;
    playGarageGoodbyeLullaby();
    this._schedule(() => {
      speakGarageWord('Bravo ! Le garage fait dodo ! À bientôt !', { force: true });
    }, 350);
  }
}
