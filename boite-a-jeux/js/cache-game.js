/**
 * La Boîte à Jeux — Cache-Cache au Jardin (v2.1 Game Controller)
 *
 * Strictly obeys all v2.1 architectural invariants:
 *  - Pixel-exact silhouette occlusion via offscreen 128×128 `destination-out` on the exact rendered Path2D
 *  - 4-plan Z-order: Sky/Meadow -> Placed tucked animals -> Obstacles -> Foreground (Lulu, ground, dragged)
 *  - Exact 640×360 floor geometry scaled crisply with devicePixelRatio across all landscape viewports
 *  - Drag (+24 px upward offset) + native tap-to-place fallback from scene 1 + mono-pointer strict lock
 *  - Unambiguous snap radius R_snap = min(90, 0.45 * d_min) with neutral hover outline on ALL obstacles
 *  - Anti-deadlock during LULU_PAUSED (all animals unlocked; resume at min(lulu.x, leftmostModifiedX))
 *  - Degenerate tap on Lulu with ground animals -> opens eyes on the spot (0.8s) & points nearest exposed
 *  - Diegetic gentle hint after 2 consecutive sightings of same animal (brief glance + soft foot tap)
 *  - Interactive FINALE (wiggling obstacles -> tap to pop out + sneeze) -> READY_NEXT (▶ button)
 *  - Full prefers-reduced-motion support, 100% playable muted, ZERO text/digits/timers/defeats
 */

import {
  LOGICAL_W,
  LOGICAL_H,
  GROUND_Y,
  LULU_PATH_Y,
  LULU_WAIT_X,
  REST_BAND_Y,
  loadCacheProgress,
  recordCacheSceneCompletion,
  getSceneForIndex,
  getObstacleCentersX,
  computeSnapRadius,
  getAnimalRestX,
  computeResumeX,
  isReadyForNext,
  shouldEscalateAssist
} from './cache-engine.js';

import {
  OBSTACLE_META,
  ANIMAL_META,
  testOcclusion,
  drawObstacle,
  drawAnimal,
  drawLulu
} from './cache-art.js';

import {
  unlockCacheAudio,
  stopCacheAudio,
  playChirp,
  playPerplex,
  playRustle,
  playSneeze
} from './cache-audio.js';

const TUCK_MS = 280;
const RETURN_MS = 250;
const DRAG_OFFSET_Y = 24;       // Dragged animal floats +24 px ABOVE finger
const SHORT_TAP_DIST = 12;      // Tap is decided by distance ALONE (slow 300-600ms toddler taps always work!)
const IDLE_RELANCE_MS = 12000;  // Gentle 12s foot-tap relance on Lulu (never auto-launches walk!)
const BACK_HOLD_MS = 1200;      // Consistent 1200ms toddler-safe exit hold
const BACK_RING_CIRC = 2 * Math.PI * 19;

const REDUCED_MOTION_MQ =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

function isReducedMotion() {
  return Boolean(REDUCED_MOTION_MQ && REDUCED_MOTION_MQ.matches);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export class CacheGameController {
  constructor(rootEl, callbacks = {}) {
    this.root = rootEl;
    this.onBack = callbacks.onBack || (() => {});
    this.onTimeUpReached = callbacks.onTimeUpReached || (() => {});
    this.timeUpFlag = false;

    this.progress = loadCacheProgress();
    this.scene = null;
    this.state = 'PLACEMENT'; // 'PLACEMENT' | 'LULU_WALKING' | 'LULU_PAUSED' | 'FINALE' | 'READY_NEXT'
    this.isRunning = false;

    // Scene entities
    this.obstacles = []; // [{ idx, id, x, y, occupiedBy, checkedThisWalk, wiggleSeed }]
    this.animals = [];   // [{ idx, id, zone, obsIdx, x, y, homeX, homeY, tuck, tuckFrom, tuckTo, tuckStart, tuckDur, moveAnim, isHidden, visiblePixels, laughingUntil, spottedStreak, popped, popBounceStart }]
    this.snapRadius = 80;
    this.selectedAnimalIdx = null;
    this.hoverObsIdx = -1;

    // Lulu seeker state
    this.lulu = {
      x: LULU_WAIT_X,
      y: LULU_PATH_Y,
      mode: 'waiting', // 'waiting' | 'walking' | 'perplexed' | 'pointing' | 'happy'
      facing: 1,
      walkPhase: 0,
      pointTarget: null,
      rewindTargetX: null,
      perplexUntil: 0,
      pauseActionUntil: 0,
      speedPxPerSec: 185
    };
    this.leftmostModifiedX = Infinity;
    this.sceneSightingsCount = 0;
    this.assistedRound = false;
    this.lastInteractionMs = performance.now();

    // Mono-pointer drag state
    this.activePointerId = null;
    this.drag = null; // { animalIdx, originZone, originObsIdx, startX, startY, downMs, isDragging, x, y }

    // Canvas viewport transform
    this.viewW = LOGICAL_W;
    this.viewH = LOGICAL_H;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;

    // Loop & timers
    this.rafId = null;
    this.lastFrameMs = 0;
    this.backHoldStart = 0;
    this.backHoldRaf = null;

    this._onResize = () => this._resizeCanvas();
    this._onVisibility = () => {
      if (document.hidden) {
        this._cancelDrag();
      } else {
        this.lastFrameMs = performance.now();
      }
    };

    this._renderShell();
    this._bindEvents();
    this.root.__cacheCtrl = this;
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="cache-shell" data-state="PLACEMENT">
        <canvas class="cache-canvas" id="cacheCanvas"></canvas>

        <!-- Hold-safe 700ms Home button tucked in bottom-left empty grass corner (zero text!) -->
        <button
          type="button"
          class="cache-home-btn"
          id="cacheBackBtn"
          aria-label="Maintenir pour revenir à la boîte à jeux"
        >
          <svg class="home-hold-ring" viewBox="0 0 46 46" aria-hidden="true">
            <circle class="home-hold-bg" cx="23" cy="23" r="19"/>
            <circle class="home-hold-fg" id="cacheHomeHoldFg" cx="23" cy="23" r="19"/>
          </svg>
          <svg class="cache-home-glyph" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="15 5 8 12 15 19"/>
          </svg>
        </button>

        <!-- READY_NEXT ▶ button (identical triangle pictogram to SpinFoundry Hub, ZERO text!) -->
        <button
          type="button"
          class="cache-next-btn"
          id="cacheNextBtn"
          hidden
          aria-label="Manche suivante"
        >
          <svg viewBox="0 0 24 24" width="38" height="38" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7z"/>
          </svg>
        </button>
      </div>
    `;

    this.shell = this.root.querySelector('.cache-shell');
    this.canvas = this.root.querySelector('#cacheCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.backBtn = this.root.querySelector('#cacheBackBtn');
    this.backRingFg = this.root.querySelector('#cacheHomeHoldFg');
    this.nextBtn = this.root.querySelector('#cacheNextBtn');
  }

  _bindEvents() {
    // 700ms hold-safe Home button
    const resetBackHold = () => {
      if (this.backHoldRaf) {
        cancelAnimationFrame(this.backHoldRaf);
        this.backHoldRaf = null;
      }
      this.backHoldStart = 0;
      this.backBtn.classList.remove('is-holding');
      this.backRingFg.style.strokeDashoffset = String(BACK_RING_CIRC);
    };

    const stepBackHold = (ts) => {
      if (!this.backHoldStart) return;
      const pct = Math.min(1, (ts - this.backHoldStart) / BACK_HOLD_MS);
      this.backRingFg.style.strokeDashoffset = String(BACK_RING_CIRC * (1 - pct));
      if (pct >= 1) {
        resetBackHold();
        this.onBack();
        return;
      }
      this.backHoldRaf = requestAnimationFrame(stepBackHold);
    };

    this.backBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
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
        this.onBack();
      }
    });

    // Next round ▶ button
    this.nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.state !== 'READY_NEXT') return;
      unlockCacheAudio();
      this._advanceToNextScene();
    });

    // Mono-pointer Canvas interactions
    this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    window.addEventListener('pointermove', (e) => this._onPointerMove(e));
    window.addEventListener('pointerup', (e) => this._onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this._onPointerCancel(e));

    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  _resizeCanvas() {
    if (!this.canvas || !this.shell) return;
    const rect = this.shell.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.viewW = rect.width;
    this.viewH = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);

    this.scale = Math.min(this.viewW / LOGICAL_W, this.viewH / LOGICAL_H);
    this.offsetX = (this.viewW - LOGICAL_W * this.scale) / 2;
    this.offsetY = (this.viewH - LOGICAL_H * this.scale) / 2;
  }

  _clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.offsetX) / this.scale,
      y: (clientY - rect.top - this.offsetY) / this.scale
    };
  }

  // =========================================================================
  // LIFECYCLE
  // =========================================================================
  start() {
    this.isRunning = true;
    this.progress = loadCacheProgress();
    this._resizeCanvas();

    if (!this.scene || this.state === 'READY_NEXT') {
      this._loadScene(this.progress.sceneIndex);
    } else {
      // Mid-round restoration on return from Home!
      this.shell.dataset.state = this.state;
      this.nextBtn.hidden = this.state !== 'READY_NEXT';
    }

    this.lastFrameMs = performance.now();
    this._startLoop();
  }

  stop() {
    this.isRunning = false;
    stopCacheAudio();
    this._cancelDrag();
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  notifyTimeUp() {
    this.timeUpFlag = true;
  }

  clearTimeUp() {
    this.timeUpFlag = false;
  }

  _setState(next) {
    this.state = next;
    if (this.shell) this.shell.dataset.state = next;
    if (this.nextBtn) this.nextBtn.hidden = next !== 'READY_NEXT';
  }

  _loadScene(sceneIndex) {
    this.scene = getSceneForIndex(sceneIndex);
    const obsCenters = getObstacleCentersX(this.scene.obstacles.length);
    this.snapRadius = computeSnapRadius(obsCenters);

    this.obstacles = this.scene.obstacles.map((id, idx) => ({
      idx,
      id,
      x: obsCenters[idx],
      y: GROUND_Y,
      occupiedBy: null,
      checkedThisWalk: false,
      wiggleSeed: idx * 1.9
    }));

    const restXs = getAnimalRestX(this.scene.animals.length);
    this.animals = this.scene.animals.map((id, idx) => ({
      idx,
      id,
      zone: 'ground', // 'ground' | 'obstacle' | 'popped'
      obsIdx: -1,
      x: restXs[idx],
      y: REST_BAND_Y,
      homeX: restXs[idx],
      homeY: REST_BAND_Y,
      tuck: 0,
      tuckFrom: 0,
      tuckTo: 0,
      tuckStart: 0,
      tuckDur: 0,
      pendingOcclusionObs: -1,
      moveAnim: null,
      isHidden: false,
      visiblePixels: 999,
      laughingUntil: 0,
      totalSightingsThisScene: 0,
      hintUsedThisScene: false,
      hintUntil: 0,
      glanceTargetX: null,
      popped: false,
      popBounceStart: 0
    }));

    this.selectedAnimalIdx = null;
    this.hoverObsIdx = -1;
    this.leftmostModifiedX = Infinity;
    this.sceneSightingsCount = 0;
    this.assistedRound = false;
    this.lastInteractionMs = performance.now();
    this._cancelDrag();

    this.lulu = {
      x: LULU_WAIT_X,
      y: LULU_PATH_Y,
      mode: 'waiting',
      facing: 1,
      walkPhase: 0,
      pointTarget: null,
      rewindTargetX: null,
      perplexUntil: 0,
      pauseActionUntil: 0,
      speedPxPerSec: (596 - LULU_WAIT_X) / (this.scene.walkMs / 1000)
    };

    this.shell.dataset.sceneId = this.scene.id;
    this.shell.dataset.tier = String(this.scene.tier);
    this.shell.dataset.assisted = 'false';
    this._setState('PLACEMENT');
  }

  _advanceToNextScene() {
    recordCacheSceneCompletion(this.progress, this.scene.id, this.assistedRound);

    if (this.timeUpFlag) {
      this.scene = null;
      this.onTimeUpReached();
      return;
    }
    this._loadScene(this.progress.sceneIndex);
  }

  // =========================================================================
  // INTERACTIONS: MONO-POINTER DRAG (+24px) & TAP-TO-PLACE FALLBACK
  // =========================================================================
  _getMinTouchRadiusLogical() {
    // Guarantee >= 96×96 CSS px hit zone (radius >= 48 CSS px) at every viewport scale!
    return Math.max(48, 48 / Math.max(0.5, this.scale));
  }

  _hitTestLulu(pt) {
    const r = this._getMinTouchRadiusLogical();
    return Math.hypot(pt.x - this.lulu.x, pt.y - (this.lulu.y - 34)) <= r;
  }

  _findAnimalAt(pt) {
    const minR = this._getMinTouchRadiusLogical();
    // Prefer foreground ground animals first, then placed animals (including tapping anywhere on their obstacle!)
    let bestIdx = -1;
    let bestDist = Infinity;

    const tappedObsIdx = this._findObstacleAtTap(pt);

    for (const a of this.animals) {
      if (a.zone === 'popped') continue;
      const meta = ANIMAL_META[a.id] || { w: 50, h: 50 };
      const cy = a.y - Math.min(meta.h * 0.45, 58);
      const hitR = Math.max(minR, Math.max(meta.w, meta.h) * 0.48);
      const d = Math.hypot(pt.x - a.x, pt.y - cy);
      const onOwnObstacle = a.zone === 'obstacle' && tappedObsIdx === a.obsIdx;
      const score = a.zone === 'ground' ? d * 0.92 : (onOwnObstacle ? Math.min(d, 36) : d);

      if ((d <= hitR || onOwnObstacle) && score < bestDist) {
        bestDist = score;
        bestIdx = a.idx;
      }
    }
    return bestIdx;
  }

  _findNearestFreeObstacle(pt, radius = this.snapRadius) {
    let bestIdx = -1;
    let bestDist = Infinity;
    for (const obs of this.obstacles) {
      if (obs.occupiedBy !== null) continue;
      const meta = OBSTACLE_META[obs.id] || { w: 80, h: 80 };
      const cy = obs.y - meta.h * 0.45;
      // Check euclidean distance to obstacle center (§3 R_snap formula)
      const d = Math.hypot(pt.x - obs.x, pt.y - cy);
      const dGround = Math.hypot(pt.x - obs.x, pt.y - (obs.y - 45));
      const eff = Math.min(d, dGround);
      if (eff <= radius && eff < bestDist) {
        bestDist = eff;
        bestIdx = obs.idx;
      }
    }
    return bestIdx;
  }

  _findObstacleAtTap(pt) {
    let bestIdx = -1;
    let bestDist = Infinity;
    for (const obs of this.obstacles) {
      const meta = OBSTACLE_META[obs.id] || { w: 80, h: 80 };
      const cy = obs.y - meta.h * 0.45;
      const rx = Math.max(48, meta.w * 0.56);
      const ry = Math.max(48, meta.h * 0.56);
      if (Math.abs(pt.x - obs.x) <= rx && Math.abs(pt.y - cy) <= ry) {
        const d = Math.hypot(pt.x - obs.x, pt.y - cy);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = obs.idx;
        }
      }
    }
    return bestIdx;
  }

  _onPointerDown(e) {
    if (!this.isRunning || !this.scene) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    // §3: Strict mono-pointer — ignore any 2nd contact / resting palm!
    if (this.activePointerId !== null) return;

    unlockCacheAudio();
    e.preventDefault();
    this.lastInteractionMs = performance.now();
    const pt = this._clientToLogical(e.clientX, e.clientY);

    // FINALE: tap any wiggling occupied obstacle to make its hidden animal pop out + sneeze!
    if (this.state === 'FINALE') {
      const obsIdx = this._findObstacleAtTap(pt);
      if (obsIdx !== -1) {
        this._popAnimalFromObstacle(obsIdx);
      }
      return;
    }

    // Locked during LULU_WALKING or READY_NEXT!
    if (this.state === 'LULU_WALKING' || this.state === 'READY_NEXT') {
      return;
    }

    // Also wait while Lulu is mid-pointing animation during LULU_PAUSED
    if (this.state === 'LULU_PAUSED' && this.lulu.mode === 'pointing') {
      return;
    }

    // P0 #1: ALWAYS test tap-to-place BEFORE Lulu when an animal is selected (Lulu NEVER steals P4 Caillou!)
    if (this.selectedAnimalIdx !== null) {
      const tapObs = this._findNearestFreeObstacle(pt, Math.max(this.snapRadius, 68));
      if (tapObs !== -1) {
        const aIdx = this.selectedAnimalIdx;
        this.selectedAnimalIdx = null;
        this._placeAnimalAtObstacle(aIdx, tapObs, true);
        return;
      }
    }

    // Check tap on Lulu vs grabbing an animal (never let Lulu steal a tap on an animal right beside him!)
    const hitLulu = this._hitTestLulu(pt);
    const hitAnimalIdx = this._findAnimalAt(pt);

    if (hitLulu) {
      let luluWins = true;
      if (hitAnimalIdx !== -1 && pt.y < LULU_PATH_Y - 12) {
        const a = this.animals[hitAnimalIdx];
        const dLulu = Math.hypot(pt.x - this.lulu.x, pt.y - (this.lulu.y - 34));
        const dAnimal = Math.hypot(pt.x - a.x, pt.y - (a.y - 40));
        if (dAnimal < dLulu) luluWins = false;
      }
      if (luluWins) {
        this.selectedAnimalIdx = null;
        this._triggerLuluSearch();
        return;
      }
    }

    // Check grabbing an animal (ground OR already placed behind an obstacle!)
    if (hitAnimalIdx !== -1) {
      const animal = this.animals[hitAnimalIdx];
      this.activePointerId = e.pointerId;
      this.drag = {
        animalIdx: hitAnimalIdx,
        originZone: animal.zone,
        originObsIdx: animal.obsIdx,
        startX: pt.x,
        startY: pt.y,
        x: pt.x,
        y: pt.y,
        downMs: performance.now(),
        isDragging: false
      };
      return;
    }

    // Tapping empty space clears tap-to-place selection
    this.selectedAnimalIdx = null;
  }

  _onPointerMove(e) {
    if (!this.drag || e.pointerId !== this.activePointerId) return;
    const pt = this._clientToLogical(e.clientX, e.clientY);
    this.drag.x = pt.x;
    this.drag.y = pt.y;

    const dist = Math.hypot(pt.x - this.drag.startX, pt.y - this.drag.startY);
    if (!this.drag.isDragging && dist >= SHORT_TAP_DIST) {
      this.drag.isDragging = true;
      this.selectedAnimalIdx = null;
      const animal = this.animals[this.drag.animalIdx];

      // If dragged out from behind an obstacle: free immediately, untuck (280ms), record anti-deadlock x!
      if (animal.zone === 'obstacle' && animal.obsIdx >= 0) {
        const oldObs = this.obstacles[animal.obsIdx];
        if (oldObs) {
          this._recordModifiedX(oldObs.x);
          oldObs.occupiedBy = null;
        }
        animal.zone = 'ground';
        animal.obsIdx = -1;
        animal.isHidden = false;
        animal.pendingOcclusionObs = -1;
        this._animateTuck(animal, 0);
      }
      animal.moveAnim = null;
    }

    if (this.drag.isDragging) {
      const animal = this.animals[this.drag.animalIdx];
      // §3: Dragged animal floats +24 px ABOVE finger!
      animal.x = Math.max(24, Math.min(LOGICAL_W - 24, pt.x));
      animal.y = Math.max(56, Math.min(LOGICAL_H - 12, pt.y - DRAG_OFFSET_Y));

      // Neutral hover outline on closest free obstacle within R_snap!
      const visualPt = { x: animal.x, y: animal.y - 26 };
      this.hoverObsIdx = this._findNearestFreeObstacle(visualPt, this.snapRadius);
    }
  }

  _onPointerUp(e) {
    if (!this.drag || e.pointerId !== this.activePointerId) return;

    const d = this.drag;
    const animal = this.animals[d.animalIdx];
    const elapsed = performance.now() - d.downMs;

    this.activePointerId = null;
    this.drag = null;
    this.hoverObsIdx = -1;

    if (!animal) return;

    if (d.isDragging) {
      const visualPt = { x: animal.x, y: animal.y - 26 };
      const targetObs = this._findNearestFreeObstacle(visualPt, this.snapRadius);

      if (targetObs !== -1) {
        this._placeAnimalAtObstacle(animal.idx, targetObs, false);
      } else {
        // §3: Drop on occupied obstacle or outside (sky, grass, Lulu) -> silent 250ms return to origin!
        if (d.originZone === 'obstacle' && d.originObsIdx >= 0 && this.obstacles[d.originObsIdx].occupiedBy === null) {
          this._placeAnimalAtObstacle(animal.idx, d.originObsIdx, true, true);
        } else {
          this._returnAnimalToGround(animal);
        }
      }
      return;
    }

    // P1 #1: Tap is decided by DISTANCE ALONE (< 12px) — slow 300-600ms toddler taps ALWAYS work!
    if (d.originZone === 'obstacle' && animal.obsIdx >= 0) {
      // Tap on placed animal -> untuck (280ms) & glide back to ground (250ms)!
      const oldObs = this.obstacles[animal.obsIdx];
      if (oldObs) {
        this._recordModifiedX(oldObs.x);
        oldObs.occupiedBy = null;
      }
      animal.obsIdx = -1;
      animal.zone = 'ground';
      animal.isHidden = false;
      animal.pendingOcclusionObs = -1;
      this._animateTuck(animal, 0);
      this._returnAnimalToGround(animal);
    } else if (d.originZone === 'ground') {
      // Native tap-to-place selection (gentle +8px lift!)
      this.selectedAnimalIdx = this.selectedAnimalIdx === animal.idx ? null : animal.idx;
    }
  }

  _onPointerCancel(e) {
    if (this.activePointerId !== null && e.pointerId === this.activePointerId) {
      this._cancelDrag();
    }
  }

  _cancelDrag() {
    if (this.drag) {
      const animal = this.animals[this.drag.animalIdx];
      if (animal && this.drag.isDragging) {
        this._returnAnimalToGround(animal);
      }
    }
    this.activePointerId = null;
    this.drag = null;
    this.hoverObsIdx = -1;
  }

  // =========================================================================
  // PLACEMENT, TUCK ANIMATION & REAL PIXEL-EXACT OCCLUSION TRIGGER
  // =========================================================================
  _recordModifiedX(x) {
    if (this.state === 'LULU_PAUSED' && x < this.leftmostModifiedX) {
      this.leftmostModifiedX = x;
    }
  }

  _animateTuck(animal, targetTuck) {
    const dur = isReducedMotion() ? 0 : TUCK_MS;
    if (dur === 0) {
      animal.tuck = targetTuck;
      animal.tuckDur = 0;
      if (targetTuck === 1 && animal.pendingOcclusionObs >= 0) {
        this._finalizeOcclusion(animal);
      }
      return;
    }
    animal.tuckFrom = animal.tuck;
    animal.tuckTo = targetTuck;
    animal.tuckStart = performance.now();
    animal.tuckDur = dur;
  }

  _animateMove(animal, toX, toY, onDone = null) {
    const dur = isReducedMotion() ? 0 : RETURN_MS;
    if (dur === 0) {
      animal.x = toX;
      animal.y = toY;
      animal.moveAnim = null;
      if (onDone) onDone();
      return;
    }
    animal.moveAnim = {
      fromX: animal.x,
      fromY: animal.y,
      toX,
      toY,
      start: performance.now(),
      dur,
      onDone
    };
  }

  _placeAnimalAtObstacle(animalIdx, obsIdx, glide = false, silent = false) {
    const animal = this.animals[animalIdx];
    const obs = this.obstacles[obsIdx];
    if (!animal || !obs || obs.occupiedBy !== null) return;

    // Free previous obstacle if any
    if (animal.obsIdx >= 0 && this.obstacles[animal.obsIdx]) {
      this.obstacles[animal.obsIdx].occupiedBy = null;
    }

    obs.occupiedBy = animal.idx;
    animal.zone = 'obstacle';
    animal.obsIdx = obs.idx;
    animal.pendingOcclusionObs = obs.idx;
    this.lastInteractionMs = performance.now();
    this._recordModifiedX(obs.x);

    if (!silent) playRustle();

    const startTuck = () => {
      animal.x = obs.x;
      animal.y = obs.y;
      this._animateTuck(animal, 1);
    };

    if (glide) {
      this._animateMove(animal, obs.x, obs.y, startTuck);
    } else {
      animal.moveAnim = null;
      startTuck();
    }
  }

  _returnAnimalToGround(animal) {
    animal.zone = 'ground';
    animal.obsIdx = -1;
    animal.isHidden = false;
    animal.pendingOcclusionObs = -1;
    this._animateMove(animal, animal.homeX, animal.homeY);
  }

  _finalizeOcclusion(animal) {
    const obsIdx = animal.pendingOcclusionObs;
    animal.pendingOcclusionObs = -1;
    const obs = this.obstacles[obsIdx];
    if (!obs || animal.zone !== 'obstacle' || animal.obsIdx !== obsIdx) return;

    // §1: Real offscreen 128×128 destination-out pixel-exact occlusion check (< 0.2 ms)!
    const { hidden, visiblePixels } = testOcclusion(animal.id, obs.id);
    animal.isHidden = hidden;
    animal.visiblePixels = visiblePixels;
  }

  // =========================================================================
  // LULU SEARCH ENGINE, ANTI-DEADLOCK & DIEGETIC HINT
  // =========================================================================
  _triggerLuluSearch() {
    // Finish any in-flight tuck/occlusion synchronously before Lulu walks!
    for (const a of this.animals) {
      if (a.zone === 'obstacle' && a.pendingOcclusionObs >= 0) {
        a.tuck = 1;
        a.tuckDur = 0;
        this._finalizeOcclusion(a);
      }
      if (a.moveAnim) {
        a.x = a.moveAnim.toX;
        a.y = a.moveAnim.toY;
        const done = a.moveAnim.onDone;
        a.moveAnim = null;
        if (done) done();
        if (a.zone === 'obstacle' && a.pendingOcclusionObs >= 0) {
          a.tuck = 1;
          a.tuckDur = 0;
          this._finalizeOcclusion(a);
        }
      }
    }

    // §4 Degenerate state: ANY animal still sitting on the ground is visible!
    // Lulu opens eyes on the spot (0.8s), points nearest ground animal (chirp + laugh), -> LULU_PAUSED!
    const groundAnimals = this.animals.filter((a) => a.zone === 'ground');
    if (groundAnimals.length > 0) {
      let nearest = groundAnimals[0];
      let bestD = Math.abs(nearest.x - this.lulu.x);
      for (const ga of groundAnimals) {
        const d = Math.abs(ga.x - this.lulu.x);
        if (d < bestD) {
          bestD = d;
          nearest = ga;
        }
      }
      this._spotAnimal(nearest, 800, false);
      return;
    }

    // Anti-deadlock coherent resume (§3): x_reprise = max(LULU_WAIT_X, min(lulu.x, leftmostModifiedX - 42))
    const resumeX = computeResumeX(this.lulu.x, this.leftmostModifiedX);

    this.leftmostModifiedX = Infinity;
    this.obstacles.forEach((obs) => {
      obs.checkedThisWalk = obs.x < resumeX - 6;
    });

    this._setState('LULU_WALKING');
    this.lulu.pointTarget = null;
    this.lulu.perplexUntil = 0;

    if (resumeX < this.lulu.x - 6) {
      if (isReducedMotion()) {
        this.lulu.x = resumeX;
        this.lulu.facing = 1;
        this.lulu.mode = 'walking';
        this.lulu.rewindTargetX = null;
      } else {
        this.lulu.facing = -1;
        this.lulu.mode = 'walking';
        this.lulu.rewindTargetX = resumeX;
      }
    } else {
      this.lulu.facing = 1;
      this.lulu.mode = 'walking';
      this.lulu.rewindTargetX = null;
    }
  }

  _spotAnimal(animal, durationMs = 1100, countAsWalkSighting = true) {
    const now = performance.now();
    this.lastInteractionMs = now;
    this._setState('LULU_PAUSED');
    this.lulu.mode = 'pointing';
    this.lulu.facing = animal.x >= this.lulu.x ? 1 : -1;
    this.lulu.pointTarget = { x: animal.x, y: animal.y - 30 };
    this.lulu.pauseActionUntil = now + (isReducedMotion() ? 450 : durationMs);

    playChirp();

    if (animal.tuck > 0) {
      this._animateTuck(animal, 0);
    }
    animal.laughingUntil = now + 1150;

    if (countAsWalkSighting) {
      this.sceneSightingsCount += 1;
      animal.totalSightingsThisScene += 1;

      // P1 #3: Safety-net escalation after 3 walk sightings on the same scene -> Lulu shrugs kindly -> READY_NEXT (assisted)!
      if (shouldEscalateAssist(this.sceneSightingsCount)) {
        this.assistedRound = true;
        this.shell.dataset.assisted = 'true';
        return;
      }

      // P1 #2: Gentle diegetic hint ONCE per animal per scene, glancing toward the CLOSEST compatible obstacle!
      if (animal.totalSightingsThisScene >= 2 && !animal.hintUsedThisScene) {
        let closestObs = null;
        let bestDist = Infinity;
        for (const o of this.obstacles) {
          if (!testOcclusion(animal.id, o.id).hidden) continue;
          const dist = Math.abs(o.x - animal.x);
          if (dist < bestDist) {
            bestDist = dist;
            closestObs = o;
          }
        }
        if (closestObs) {
          animal.glanceTargetX = closestObs.x;
          animal.hintUntil = now + 2600;
          animal.hintUsedThisScene = true;
        }
      }
    }
  }

  _enterAssistedReadyNext() {
    this._setState('READY_NEXT');
    this.lulu.mode = 'shrug';
    this.lulu.facing = 1;
    this.lulu.pointTarget = null;
    this.obstacles.forEach((o) => { o.occupiedBy = null; });
    this.animals.forEach((a) => {
      a.popped = true;
      a.zone = 'popped';
      a.obsIdx = -1;
      a.popBounceStart = performance.now();
      a.laughingUntil = performance.now() + 2600;
      this._animateTuck(a, 0);
    });
  }

  _enterFinale() {
    this._setState('FINALE');
    this.lulu.mode = 'happy';
    this.lulu.facing = -1;
    this.lulu.x = Math.min(this.lulu.x, 588);
    this.animals.forEach((a) => {
      a.popped = false;
    });
  }

  _popAnimalFromObstacle(obsIdx) {
    const obs = this.obstacles[obsIdx];
    if (!obs || obs.occupiedBy === null) return;
    const animal = this.animals[obs.occupiedBy];
    if (!animal || animal.popped) return;

    obs.occupiedBy = null;
    animal.popped = true;
    animal.zone = 'popped';
    animal.obsIdx = -1;
    animal.popBounceStart = performance.now();
    animal.laughingUntil = performance.now() + 2500;
    this._animateTuck(animal, 0);
    playSneeze();

    // Check if ALL hidden animals have popped out at least once -> READY_NEXT!
    if (isReadyForNext(this.animals)) {
      this._setState('READY_NEXT');
      this.lulu.mode = 'happy';
      this.lulu.facing = 1;
    }
  }

  // =========================================================================
  // MAIN ANIMATION & SIMULATION LOOP
  // =========================================================================
  _startLoop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    const step = (now) => {
      if (!this.isRunning) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - (this.lastFrameMs || now)) / 1000));
      this.lastFrameMs = now;

      this._update(now, dt);
      this._draw(now);
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  _update(now, dt) {
    // 1. Update animal tuck & return glide animations
    for (const a of this.animals) {
      if (a.tuckDur > 0) {
        const p = Math.min(1, (now - a.tuckStart) / a.tuckDur);
        a.tuck = a.tuckFrom + (a.tuckTo - a.tuckFrom) * easeOutBack(p);
        a.tuck = Math.max(0, Math.min(1, a.tuck));
        if (p >= 1) {
          a.tuck = a.tuckTo;
          a.tuckDur = 0;
          if (a.tuck === 1 && a.pendingOcclusionObs >= 0) {
            this._finalizeOcclusion(a);
          }
        }
      }

      if (a.moveAnim) {
        const p = Math.min(1, (now - a.moveAnim.start) / a.moveAnim.dur);
        const e = easeOutCubic(p);
        a.x = a.moveAnim.fromX + (a.moveAnim.toX - a.moveAnim.fromX) * e;
        a.y = a.moveAnim.fromY + (a.moveAnim.toY - a.moveAnim.fromY) * e;
        if (p >= 1) {
          a.x = a.moveAnim.toX;
          a.y = a.moveAnim.toY;
          const done = a.moveAnim.onDone;
          a.moveAnim = null;
          if (done) done();
        }
      }
    }

    // 2. Update Lulu state transitions
    if (this.state === 'LULU_PAUSED' && this.lulu.mode === 'pointing') {
      if (now >= this.lulu.pauseActionUntil) {
        if (this.assistedRound) {
          this._enterAssistedReadyNext();
        } else {
          this.lulu.mode = 'waiting';
          this.lulu.pointTarget = null;
          this.lastInteractionMs = now;
        }
      }
    } else if (this.state === 'LULU_WALKING') {
      // Brief rewind step if user modified an obstacle behind Lulu (<= 1s)
      if (this.lulu.rewindTargetX !== null) {
        const rewindSpeed = Math.max(420, Math.abs(this.lulu.x - this.lulu.rewindTargetX) / 0.65);
        this.lulu.x -= rewindSpeed * dt;
        this.lulu.walkPhase += dt * 15;
        if (this.lulu.x <= this.lulu.rewindTargetX) {
          this.lulu.x = this.lulu.rewindTargetX;
          this.lulu.rewindTargetX = null;
          this.lulu.facing = 1;
        }
        return;
      }

      // Perplexed head-tilt & ear-scratch pause before a hidden animal
      if (this.lulu.mode === 'perplexed') {
        this.lulu.walkPhase += dt * 8;
        if (now >= this.lulu.perplexUntil) {
          this.lulu.mode = 'walking';
        }
        return;
      }

      // Instant step under reduced motion (§7)
      if (isReducedMotion()) {
        const nextObs = this.obstacles
          .filter((o) => !o.checkedThisWalk && o.occupiedBy !== null)
          .sort((a, b) => a.x - b.x)[0];

        if (nextObs) {
          nextObs.checkedThisWalk = true;
          this.lulu.x = Math.max(LULU_WAIT_X, nextObs.x - 28);
          const animal = this.animals[nextObs.occupiedBy];
          if (!animal.isHidden) {
            this._spotAnimal(animal, 600);
          } else {
            this.lulu.mode = 'perplexed';
            this.lulu.perplexUntil = now + 450;
            playPerplex();
          }
          return;
        }
        this.lulu.x = 588;
        this._enterFinale();
        return;
      }

      // Smooth walk left-to-right across the garden
      this.lulu.x += this.lulu.speedPxPerSec * dt;
      this.lulu.walkPhase += dt * 11;

      // Check each occupied obstacle as Lulu reaches it
      for (const obs of this.obstacles) {
        if (obs.checkedThisWalk || obs.occupiedBy === null) continue;
        if (this.lulu.x >= obs.x - 16) {
          obs.checkedThisWalk = true;
          const animal = this.animals[obs.occupiedBy];
          if (animal && !animal.isHidden) {
            this.lulu.x = Math.max(LULU_WAIT_X, obs.x - 52);
            this._spotAnimal(animal, 1100);
            return;
          }
          // Animal is 100% hidden! Lulu slows, tilts head & scratches ear!
          this.lulu.mode = 'perplexed';
          this.lulu.perplexUntil = now + 680;
          playPerplex();
          return;
        }
      }

      // Reached right edge with 100% animals hidden -> FINALE!
      if (this.lulu.x >= 594) {
        this._enterFinale();
      }
    } else if (this.state === 'FINALE' || this.state === 'READY_NEXT') {
      this.lulu.walkPhase += dt * 7;
    }
  }

  // =========================================================================
  // STRICT 4-PLAN Z-ORDER CANVAS RENDERER (§5)
  // =========================================================================
  _draw(now) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const horizonScreenY = this.offsetY + GROUND_Y * this.scale;
    const pathTopScreenY = this.offsetY + (LULU_PATH_Y - 12) * this.scale;

    // -----------------------------------------------------------------------
    // PLAN 1: Sky (#EAF4FF), Horizon, Meadow (#7FB069) & Foreground Path (full bleed!)
    // -----------------------------------------------------------------------
    ctx.fillStyle = '#EAF4FF';
    ctx.fillRect(0, 0, this.viewW, Math.max(0, horizonScreenY + 2));

    ctx.fillStyle = '#7FB069';
    ctx.fillRect(0, horizonScreenY, this.viewW, this.viewH - horizonScreenY);

    // Warm sandy garden path strip across the foreground
    ctx.fillStyle = '#E8D9BC';
    ctx.fillRect(0, pathTopScreenY, this.viewW, this.viewH - pathTopScreenY);

    // Apply exact 640×360 logical coordinate transform
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    // Calm distant storybook clouds & horizon line (zero visual noise)
    this._drawSkyAndMeadowDetails(ctx);

    const reduced = isReducedMotion();
    const draggedIdx = this.drag && this.drag.isDragging ? this.drag.animalIdx : -1;

    // -----------------------------------------------------------------------
    // PLAN 2: Animals placed behind obstacles (tucked posture!)
    // -----------------------------------------------------------------------
    for (const a of this.animals) {
      if (a.zone !== 'obstacle' || a.idx === draggedIdx) continue;
      const hintActive = now < a.hintUntil;
      const glanceDir = hintActive && a.glanceTargetX !== null
        ? (a.glanceTargetX > a.x ? 1 : a.glanceTargetX < a.x ? -1 : 0)
        : 0;
      const footTap = !reduced && hintActive ? now * 0.012 : 0;

      drawAnimal(ctx, a.id, a.x, a.y, {
        tuck: a.tuck,
        laughing: now < a.laughingUntil,
        glanceDir,
        footTap
      });
    }

    // -----------------------------------------------------------------------
    // PLAN 3: Obstacles (solid & perforated exact Path2D silhouettes!)
    // -----------------------------------------------------------------------
    for (const obs of this.obstacles) {
      const finaleWiggle = this.state === 'FINALE' && obs.occupiedBy !== null;
      drawObstacle(ctx, obs.id, obs.x, obs.y, {
        hover: this.hoverObsIdx === obs.idx,
        finaleActive: finaleWiggle,
        wigglePhase: finaleWiggle ? now * 0.012 + obs.wiggleSeed : 0,
        reducedMotion: reduced
      });
    }

    // -----------------------------------------------------------------------
    // PLAN 4: Foreground Path (Lulu, resting animals, popped-out animals, dragged animal)
    // -----------------------------------------------------------------------
    // Popped-out finale animals sit cheerfully right in front of their obstacle!
    for (const a of this.animals) {
      if (a.zone !== 'popped') continue;
      const age = (now - a.popBounceStart) / 1000;
      const bounce = !reduced && age < 0.7 ? -Math.abs(Math.sin(age * Math.PI * 2.5)) * 22 * (1 - age / 0.7) : 0;
      drawAnimal(ctx, a.id, a.x, a.y + 18, {
        tuck: a.tuck,
        laughing: true,
        bounceY: bounce
      });
    }

    // Lulu the Rabbit (high-contrast ring >= 3:1 + gentle 12s relance foot-tap!)
    const isLuluWaiting = (this.state === 'PLACEMENT' || this.state === 'LULU_PAUSED') && this.lulu.mode === 'waiting';
    const allPlaced = this.animals.length > 0 && this.animals.every((a) => a.zone === 'obstacle');
    const waitingPulse = !reduced && isLuluWaiting ? now * (allPlaced ? 0.0065 : 0.0042) : 0;
    const relanceActive = !reduced && isLuluWaiting && (now - this.lastInteractionMs >= IDLE_RELANCE_MS);
    const relanceBounce = relanceActive ? now * 0.009 : 0;

    drawLulu(ctx, this.lulu.x, this.lulu.y, {
      mode: this.lulu.mode,
      walkPhase: reduced ? 0 : this.lulu.walkPhase,
      facing: this.lulu.facing,
      pointTarget: this.lulu.pointTarget,
      readyPulse: waitingPulse,
      relanceBounce,
      allPlaced
    });

    // Resting animals on foreground path (y = 87%)
    for (const a of this.animals) {
      if (a.zone !== 'ground' || a.idx === draggedIdx) continue;
      const hintActive = now < a.hintUntil;
      const glanceDir = hintActive && a.glanceTargetX !== null
        ? (a.glanceTargetX > a.x ? 1 : a.glanceTargetX < a.x ? -1 : 0)
        : 0;
      const footTap = !reduced && hintActive ? now * 0.012 : 0;

      drawAnimal(ctx, a.id, a.x, a.y, {
        tuck: a.tuck,
        laughing: now < a.laughingUntil,
        selected: this.selectedAnimalIdx === a.idx,
        glanceDir,
        footTap
      });
    }

    // Dragged animal ALWAYS at max z-order (Plan 4 top!)
    if (draggedIdx !== -1) {
      const a = this.animals[draggedIdx];
      drawAnimal(ctx, a.id, a.x, a.y, {
        tuck: a.tuck,
        laughing: false,
        selected: false
      });
    }

    ctx.restore();
  }

  _drawSkyAndMeadowDetails(ctx) {
    // Soft sunlit clouds (pure flat cream-white, calm background)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    const drawCloud = (cx, cy, s) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 18 * s, 0, Math.PI * 2);
      ctx.arc(cx + 16 * s, cy - 5 * s, 15 * s, 0, Math.PI * 2);
      ctx.arc(cx + 30 * s, cy, 14 * s, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(88, 42, 0.9);
    drawCloud(485, 36, 1.0);

    // Subtle rolling far hill behind the garden fence line
    ctx.fillStyle = '#92C17A';
    ctx.beginPath();
    ctx.moveTo(-200, GROUND_Y);
    ctx.quadraticCurveTo(160, GROUND_Y - 26, 360, GROUND_Y - 8);
    ctx.quadraticCurveTo(540, GROUND_Y - 24, 840, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Subtle crisp path top edge
    ctx.strokeStyle = 'rgba(46, 42, 38, 0.14)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-200, LULU_PATH_Y - 12);
    ctx.lineTo(LOGICAL_W + 200, LULU_PATH_Y - 12);
    ctx.stroke();
  }
}
