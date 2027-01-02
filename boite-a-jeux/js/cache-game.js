/**
 * La Boîte à Jeux — Cache-Cache au Jardin (Refonte Totale Itération 1)
 *
 * Toutes les améliorations arbitrées par le jury :
 *  - Décor gouache album jeunesse plein cadre harmonisé avec Le Goûter de Pic (zéro clipart, zéro bandes vides 4:3)
 *  - Géométrie sans chevauchement : GROUND_Y=194, REST_BAND_Y=346, LULU_WAIT_X=48, 4 obstacles=[136,280,424,568]
 *  - Bump-out / swap automatique lorsqu'on pose un animal sur un obstacle occupé (1 geste au lieu de 3 !)
 *  - Priorité 1-tap corrigée : taper un autre animal au sol bascule la sélection au lieu de jeter le premier
 *  - Lulu en attente : zéro anneau prématuré ; dès `allPlaced`, médaillon doré chaud + relance douce à 4,5 s
 *  - En LULU_PAUSED : après le pointage, Lulu retourne proprement à gauche sans bloquer les obstacles centraux
 *  - Indice diégétique garanti avant l'escalade (4,5 s APRÈS le pointage, dès le 2e repérage du même animal)
 *  - FINALE séquencée : Lulu curieux (« Où sont-ils ? ») → obstacles gigotants + relance 3,5 s → Atchoum + pétales → Lulu ravi + ▶ bois/miel !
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
  playBumpOut,
  playSneeze,
  playFinaleChime
} from './cache-audio.js';

const TUCK_MS = 280;
const RETURN_MS = 250;
const DRAG_OFFSET_Y = 24;
const SHORT_TAP_DIST = 12;
const DOUBLE_TAP_GUARD_MS = 180;
const READY_RELANCE_MS = 4500;
const FINALE_NUDGE_MS = 3500;
const FINALE_NUDGE_2_MS = 7500;
const BACK_HOLD_MS = 1200;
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

    this.obstacles = [];
    this.animals = [];
    this.particles = []; // Soft floating leaves & celebration petals
    this.snapRadius = 72;
    this.selectedAnimalIdx = null;
    this.hoverObsIdx = -1;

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
      tapSquashUntil: 0,
      speedPxPerSec: 185,
      returningHome: false
    };
    this.leftmostModifiedX = Infinity;
    this.sceneSightingsCount = 0;
    this.assistedRound = false;
    this.lastInteractionMs = performance.now();
    this.lastTapMs = 0;
    this.finaleEnteredMs = 0;
    this.finaleNudgePlayed = false;
    this.finaleNudge2Played = false;
    this.pendingHintAnimalIdx = -1;
    this._globalListenersBound = false;

    this.activePointerId = null;
    this.drag = null;

    this.viewW = LOGICAL_W;
    this.viewH = LOGICAL_H;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;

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
    this._boundPointerMove = (e) => this._onPointerMove(e);
    this._boundPointerUp = (e) => this._onPointerUp(e);
    this._boundPointerCancel = (e) => this._onPointerCancel(e);

    this._renderShell();
    this._bindLocalEvents();
    this.root.__cacheCtrl = this;
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="cache-shell" data-state="PLACEMENT">
        <canvas class="cache-canvas" id="cacheCanvas"></canvas>

        <!-- Unified Storybook Hold-Safe Exit Button (bottom-left) -->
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
          <svg class="cache-home-glyph" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#342114" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="15 5 8 12 15 19"/>
          </svg>
        </button>

        <!-- Storybook Golden-Honey Next Medallion ▶ (unified with Album palette, ZERO neon!) -->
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

  _bindLocalEvents() {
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

    this.nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.state !== 'READY_NEXT') return;
      unlockCacheAudio();
      this._advanceToNextScene();
    });

    this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
  }

  _attachGlobalListeners() {
    if (this._globalListenersBound) return;
    this._globalListenersBound = true;
    window.addEventListener('pointermove', this._boundPointerMove);
    window.addEventListener('pointerup', this._boundPointerUp);
    window.addEventListener('pointercancel', this._boundPointerCancel);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  _detachGlobalListeners() {
    if (!this._globalListenersBound) return;
    this._globalListenersBound = false;
    window.removeEventListener('pointermove', this._boundPointerMove);
    window.removeEventListener('pointerup', this._boundPointerUp);
    window.removeEventListener('pointercancel', this._boundPointerCancel);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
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
    // Slightly lower logical stage on tall 4:3 tablets so sky & meadow breathe like a double-page picture book!
    const extraY = this.viewH - LOGICAL_H * this.scale;
    this.offsetY = extraY > 24 ? extraY * 0.56 : extraY * 0.5;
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
    this._attachGlobalListeners();
    this._resizeCanvas();

    if (!this.scene || this.state === 'READY_NEXT') {
      this._loadScene(this.progress.sceneIndex);
    } else {
      this.shell.dataset.state = this.state;
      this.nextBtn.hidden = this.state !== 'READY_NEXT';
    }

    this.lastFrameMs = performance.now();
    this._startLoop();
  }

  stop() {
    this.isRunning = false;
    this._detachGlobalListeners();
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
      validatedOnce: false,
      wiggleSeed: idx * 1.9,
      squashUntil: 0,
      hintShimmerUntil: 0
    }));

    const restXs = getAnimalRestX(this.scene.animals.length);
    this.animals = this.scene.animals.map((id, idx) => ({
      idx,
      id,
      zone: 'ground',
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
      surprisedUntil: 0,
      totalSightingsThisScene: 0,
      hintUsedThisScene: false,
      hintUntil: 0,
      glanceTargetX: null,
      popped: false,
      popBounceStart: 0
    }));

    this.particles = [];
    this.selectedAnimalIdx = null;
    this.hoverObsIdx = -1;
    this.leftmostModifiedX = Infinity;
    this.sceneSightingsCount = 0;
    this.assistedRound = false;
    this.pendingHintAnimalIdx = -1;
    this.finaleEnteredMs = 0;
    this.finaleNudgePlayed = false;
    this.finaleNudge2Played = false;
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
      tapSquashUntil: 0,
      speedPxPerSec: (596 - LULU_WAIT_X) / (this.scene.walkMs / 1000),
      returningHome: false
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

  _spawnParticles(x, y, kind = 'leaf', count = 5) {
    if (isReducedMotion()) return;
    const colors = kind === 'petal'
      ? ['#F2C14E', '#F4A088', '#89B26D', '#FFF6DC']
      : ['#7EA85F', '#A7C48B', '#D9B783'];
    for (let i = 0; i < count; i += 1) {
      const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = kind === 'petal' ? 52 + Math.random() * 58 : 42 + Math.random() * 58;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (kind === 'petal' ? (Math.random() - 0.5) * 8 : -18 + (Math.random() - 0.5) * 12),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'petal' ? 38 : 18),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 7,
        size: kind === 'petal' ? 5.5 + Math.random() * 3.2 : 4 + Math.random() * 2.5,
        color: colors[i % colors.length],
        born: performance.now(),
        life: kind === 'petal' ? 880 : 520
      });
    }
  }

  // =========================================================================
  // INTERACTIONS: MONO-POINTER DRAG (+24px), BUMP-OUT SWAP & 1-TAP FALLBACK
  // =========================================================================
  _getMinTouchRadiusLogical() {
    return Math.max(44, 44 / Math.max(0.55, this.scale));
  }

  /** Exact union of Lulu's body/halo AND his golden ▶ medallion (+10px margin) without touching Caillou! */
  _hitTestLulu(pt) {
    const r = Math.min(46, this._getMinTouchRadiusLogical());
    if (Math.hypot(pt.x - this.lulu.x, pt.y - (this.lulu.y - 38)) <= r) return true;
    const allPlaced = this.animals.length > 0 && this.animals.every((a) => a.zone === 'obstacle');
    if (allPlaced && this.lulu.mode === 'waiting') {
      const mx = this.lulu.x + 32;
      const my = this.lulu.y - 58;
      if (Math.hypot(pt.x - mx, pt.y - my) <= 21) return true;
    }
    return false;
  }

  _findGroundAnimalAt(pt) {
    const minR = this._getMinTouchRadiusLogical();
    let bestIdx = -1;
    let bestDist = Infinity;
    for (const a of this.animals) {
      if (a.zone !== 'ground') continue;
      const meta = ANIMAL_META[a.id] || { w: 50, h: 50 };
      const cy = a.y - Math.min(meta.h * 0.45, 58);
      const hitR = Math.max(minR, Math.max(meta.w, meta.h) * 0.48);
      const d = Math.hypot(pt.x - a.x, pt.y - cy);
      if (d <= hitR && d < bestDist) {
        bestDist = d;
        bestIdx = a.idx;
      }
    }
    return bestIdx;
  }

  _findAnimalAt(pt) {
    const groundHit = this._findGroundAnimalAt(pt);
    if (groundHit !== -1) return groundHit;

    const minR = this._getMinTouchRadiusLogical();
    let bestIdx = -1;
    let bestDist = Infinity;
    const tappedObsIdx = this._findObstacleAtTap(pt);

    for (const a of this.animals) {
      if (a.zone !== 'obstacle') continue;
      const meta = ANIMAL_META[a.id] || { w: 50, h: 50 };
      const cy = a.y - Math.min(meta.h * 0.45, 58);
      const hitR = Math.max(minR, Math.max(meta.w, meta.h) * 0.48);
      const d = Math.hypot(pt.x - a.x, pt.y - cy);
      const onOwnObstacle = tappedObsIdx === a.obsIdx;
      const score = onOwnObstacle ? Math.min(d, 36) : d;
      if ((d <= hitR || onOwnObstacle) && score < bestDist) {
        bestDist = score;
        bestIdx = a.idx;
      }
    }
    return bestIdx;
  }

  /** Finds nearest obstacle (free OR occupied, since bump-out swap is supported!). */
  _findNearestObstacle(pt, radius = this.snapRadius) {
    let bestIdx = -1;
    let bestDist = Infinity;
    for (const obs of this.obstacles) {
      const meta = OBSTACLE_META[obs.id] || { w: 80, h: 80 };
      const cy = obs.y - meta.h * 0.45;
      const d = Math.hypot(pt.x - obs.x, pt.y - cy);
      const dGround = Math.hypot(pt.x - obs.x, pt.y - (obs.y - 42));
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
      const rx = Math.max(46, meta.w * 0.56);
      const ry = Math.max(46, meta.h * 0.56);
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

  _passDoubleTapGuard() {
    const now = performance.now();
    if (now - this.lastTapMs < DOUBLE_TAP_GUARD_MS) return false;
    this.lastTapMs = now;
    return true;
  }

  _onPointerDown(e) {
    if (!this.isRunning || !this.scene) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (this.activePointerId !== null) return;

    unlockCacheAudio();
    e.preventDefault();
    this.lastInteractionMs = performance.now();
    const pt = this._clientToLogical(e.clientX, e.clientY);

    if (this.state === 'FINALE') {
      const obsIdx = this._findObstacleAtTap(pt);
      if (obsIdx !== -1) {
        this._popAnimalFromObstacle(obsIdx);
      }
      return;
    }

    if (this.state === 'LULU_WALKING' || this.state === 'READY_NEXT') {
      return;
    }

    if (this.state === 'LULU_PAUSED' && this.lulu.mode === 'pointing') {
      return;
    }

    // 1-TAP PRIORITY FIX: if an animal is selected:
    //   a) tapping ANOTHER ground animal switches selection cleanly!
    //   b) tapping ANY obstacle (free OR occupied -> bump-out swap!) places the selected animal there!
    if (this.selectedAnimalIdx !== null) {
      const otherGround = this._findGroundAnimalAt(pt);
      if (otherGround !== -1 && otherGround !== this.selectedAnimalIdx) {
        if (!this._passDoubleTapGuard()) return;
        this.selectedAnimalIdx = otherGround;
        return;
      }

      const tapObs = this._findNearestObstacle(pt, Math.max(this.snapRadius, 66));
      if (tapObs !== -1) {
        if (!this._passDoubleTapGuard()) return;
        const aIdx = this.selectedAnimalIdx;
        this.selectedAnimalIdx = null;
        this._placeAnimalAtObstacle(aIdx, tapObs, true);
        return;
      }
    }

    // Check Lulu trigger (cleanly covers Lulu + golden ▶ medallion, 0px overlap with Caillou!)
    if (this._hitTestLulu(pt) && !this.lulu.returningHome) {
      this.selectedAnimalIdx = null;
      this.lulu.tapSquashUntil = performance.now() + 145;
      this._triggerLuluSearch();
      return;
    }

    // Grab an animal (ground OR placed behind obstacle)
    const hitAnimalIdx = this._findAnimalAt(pt);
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
        isDragging: false
      };
      return;
    }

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

      if (animal.zone === 'obstacle' && animal.obsIdx >= 0) {
        const oldObs = this.obstacles[animal.obsIdx];
        if (oldObs) {
          this._recordModifiedX(oldObs.x);
          oldObs.occupiedBy = null;
          oldObs.validatedOnce = false;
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
      animal.x = Math.max(24, Math.min(LOGICAL_W - 24, pt.x));
      animal.y = Math.max(54, Math.min(LOGICAL_H - 12, pt.y - DRAG_OFFSET_Y));

      const visualPt = { x: animal.x, y: animal.y - 26 };
      this.hoverObsIdx = this._findNearestObstacle(visualPt, this.snapRadius);
    }
  }

  _onPointerUp(e) {
    if (!this.drag || e.pointerId !== this.activePointerId) return;

    const d = this.drag;
    const animal = this.animals[d.animalIdx];

    this.activePointerId = null;
    this.drag = null;
    this.hoverObsIdx = -1;

    if (!animal) return;

    if (d.isDragging) {
      const visualPt = { x: animal.x, y: animal.y - 26 };
      const targetObs = this._findNearestObstacle(visualPt, this.snapRadius);

      if (targetObs !== -1) {
        this._placeAnimalAtObstacle(animal.idx, targetObs, false, false, d.originObsIdx);
      } else {
        if (d.originZone === 'obstacle' && d.originObsIdx >= 0 && this.obstacles[d.originObsIdx].occupiedBy === null) {
          this._placeAnimalAtObstacle(animal.idx, d.originObsIdx, true, true);
        } else {
          this._returnAnimalToGround(animal);
        }
      }
      return;
    }

    // Distance-only tap (< 12px) with 180ms double-tap guard!
    if (!this._passDoubleTapGuard()) return;

    if (d.originZone === 'obstacle' && animal.obsIdx >= 0) {
      const oldObs = this.obstacles[animal.obsIdx];
      if (oldObs) {
        this._recordModifiedX(oldObs.x);
        oldObs.occupiedBy = null;
        oldObs.validatedOnce = false;
      }
      animal.obsIdx = -1;
      animal.zone = 'ground';
      animal.isHidden = false;
      animal.pendingOcclusionObs = -1;
      this._animateTuck(animal, 0);
      this._returnAnimalToGround(animal);
    } else if (d.originZone === 'ground') {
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
  // PLACEMENT, BUMP-OUT SWAP, TUCK & PIXEL-EXACT OCCLUSION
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

  _placeAnimalAtObstacle(animalIdx, obsIdx, glide = false, silent = false, swapFromObsIdx = -1) {
    const animal = this.animals[animalIdx];
    const obs = this.obstacles[obsIdx];
    if (!animal || !obs) return;

    // AUTOMATIC BUMP-OUT / SWAP: if obstacle is occupied by another animal B, gently displace B!
    let bumped = false;
    if (obs.occupiedBy !== null && obs.occupiedBy !== animal.idx) {
      const displaced = this.animals[obs.occupiedBy];
      obs.occupiedBy = null;
      if (displaced) {
        bumped = true;
        displaced.obsIdx = -1;
        displaced.isHidden = false;
        displaced.pendingOcclusionObs = -1;
        // If animal A came directly from another now-empty obstacle, swap them smoothly!
        if (swapFromObsIdx >= 0 && swapFromObsIdx !== obsIdx && this.obstacles[swapFromObsIdx]?.occupiedBy === null) {
          this._placeAnimalAtObstacle(displaced.idx, swapFromObsIdx, true, true);
        } else {
          this._animateTuck(displaced, 0);
          this._returnAnimalToGround(displaced);
        }
      }
    }

    if (animal.obsIdx >= 0 && animal.obsIdx !== obsIdx && this.obstacles[animal.obsIdx]) {
      this.obstacles[animal.obsIdx].occupiedBy = null;
      this.obstacles[animal.obsIdx].validatedOnce = false;
    }

    obs.occupiedBy = animal.idx;
    obs.validatedOnce = false;
    obs.squashUntil = performance.now() + 230;
    animal.zone = 'obstacle';
    animal.obsIdx = obs.idx;
    animal.pendingOcclusionObs = obs.idx;
    animal.hintUntil = 0;
    this.lastInteractionMs = performance.now();
    this._recordModifiedX(obs.x);

    if (!silent) {
      if (bumped) playBumpOut();
      else playRustle();
      this._spawnParticles(obs.x, obs.y - 24, 'leaf', 5);
    }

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

    const { hidden, visiblePixels } = testOcclusion(animal.id, obs.id);
    animal.isHidden = hidden;
    animal.visiblePixels = visiblePixels;
  }

  // =========================================================================
  // LULU SEARCH ENGINE, ANTI-DEADLOCK & DIEGETIC HINT
  // =========================================================================
  _triggerLuluSearch() {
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
      this._spotAnimal(nearest, 850, false);
      return;
    }

    const resumeX = computeResumeX(this.lulu.x, this.leftmostModifiedX);
    this.leftmostModifiedX = Infinity;
    this.obstacles.forEach((obs) => {
      obs.checkedThisWalk = obs.x < resumeX - 6;
    });

    this._setState('LULU_WALKING');
    this.lulu.pointTarget = null;
    this.lulu.perplexUntil = 0;
    this.lulu.returningHome = false;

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
    animal.surprisedUntil = now + 1150;

    if (countAsWalkSighting) {
      this.sceneSightingsCount += 1;
      animal.totalSightingsThisScene += 1;

      if (shouldEscalateAssist(this.sceneSightingsCount, animal.totalSightingsThisScene)) {
        this.assistedRound = true;
        this.shell.dataset.assisted = 'true';
        return;
      }

      // Schedule gentle 4.5s diegetic hint to start RIGHT AFTER Lulu finishes pointing!
      if (animal.totalSightingsThisScene >= 2 && !animal.hintUsedThisScene) {
        this.pendingHintAnimalIdx = animal.idx;
      }
    }
  }

  _activatePendingHint(now) {
    if (this.pendingHintAnimalIdx < 0) return;
    const animal = this.animals[this.pendingHintAnimalIdx];
    this.pendingHintAnimalIdx = -1;
    if (!animal || animal.hintUsedThisScene) return;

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
      animal.hintUntil = now + 4500;
      animal.hintUsedThisScene = true;
      closestObs.hintShimmerUntil = now + 1400;
      // Gentle leaf rustle from top of the compatible obstacle to support the animal's glance!
      const obsMeta = OBSTACLE_META[closestObs.id] || { h: 80 };
      this._spawnParticles(closestObs.x, closestObs.y - obsMeta.h + 12, 'leaf', 3);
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
    // Sequenced FINALE: Lulu starts CURIOUS ("Where did everyone go?!") until first pop-out!
    this.lulu.mode = 'curious';
    this.lulu.facing = -1;
    this.lulu.x = Math.min(this.lulu.x, 594);
    this.finaleEnteredMs = performance.now();
    this.finaleNudgePlayed = false;
    this.finaleNudge2Played = false;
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
    obs.squashUntil = performance.now() + 240;
    animal.popped = true;
    animal.zone = 'popped';
    animal.obsIdx = -1;
    animal.popBounceStart = performance.now();
    animal.laughingUntil = performance.now() + 3000;
    this._animateTuck(animal, 0);
    // Spawn joyful petal crown ABOVE the animal's head (NEVER covering Bear/Flamingo faces!)
    const crownTop = Math.max(
      OBSTACLE_META[obs.id]?.h || 70,
      ANIMAL_META[animal.id]?.standH || 70
    );
    this._spawnParticles(obs.x, Math.max(24, obs.y - crownTop - 6), 'petal', 9);
    playSneeze();

    // Lulu beams with joy as soon as the first friend pops out!
    this.lulu.mode = 'happy';

    if (isReadyForNext(this.animals)) {
      this._setState('READY_NEXT');
      this.lulu.mode = 'happy';
      this.lulu.facing = 1;
      playFinaleChime();
    }
  }

  // =========================================================================
  // MAIN SIMULATION LOOP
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
    // 1. Update animal tuck & glide animations
    for (const a of this.animals) {
      if (a.tuckDur > 0) {
        const p = Math.min(1, (now - a.tuckStart) / a.tuckDur);
        a.tuck = Math.max(0, Math.min(1, a.tuckFrom + (a.tuckTo - a.tuckFrom) * easeOutBack(p)));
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

    // 2. Update floating leaves/petals particles
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      if (now - pt.born >= pt.life) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 120 * dt;
      pt.rot += pt.vrot * dt;
    }

    // 3. Update Lulu state transitions
    if (this.state === 'LULU_PAUSED' && this.lulu.mode === 'pointing') {
      if (now >= this.lulu.pauseActionUntil) {
        if (this.assistedRound) {
          this._enterAssistedReadyNext();
        } else {
          this.lulu.pointTarget = null;
          this.lastInteractionMs = now;
          this._activatePendingHint(now);
          // Smoothly glide Lulu back to the left safe waiting spot so he NEVER blocks middle obstacles!
          if (this.lulu.x > LULU_WAIT_X + 10 && !isReducedMotion()) {
            this.lulu.returningHome = true;
            this.lulu.mode = 'walking';
            this.lulu.facing = -1;
          } else {
            this.lulu.x = LULU_WAIT_X;
            this.lulu.facing = 1;
            this.lulu.mode = 'waiting';
            this.lulu.returningHome = false;
          }
        }
      }
    } else if (this.state === 'LULU_PAUSED' && this.lulu.returningHome) {
      const speed = Math.max(420, (this.lulu.x - LULU_WAIT_X) / 0.45);
      this.lulu.x -= speed * dt;
      this.lulu.walkPhase += dt * 14;
      if (this.lulu.x <= LULU_WAIT_X) {
        this.lulu.x = LULU_WAIT_X;
        this.lulu.facing = 1;
        this.lulu.mode = 'waiting';
        this.lulu.returningHome = false;
      }
    } else if (this.state === 'LULU_WALKING') {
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

      if (this.lulu.mode === 'perplexed') {
        this.lulu.walkPhase += dt * 8;
        if (now >= this.lulu.perplexUntil) {
          this.lulu.mode = 'walking';
        }
        return;
      }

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
        this.lulu.x = 594;
        this._enterFinale();
        return;
      }

      this.lulu.x += this.lulu.speedPxPerSec * dt;
      this.lulu.walkPhase += dt * 11;

      for (const obs of this.obstacles) {
        if (obs.checkedThisWalk || obs.occupiedBy === null) continue;
        if (this.lulu.x >= obs.x - 16) {
          obs.checkedThisWalk = true;
          const animal = this.animals[obs.occupiedBy];
          if (animal && !animal.isHidden) {
            this.lulu.x = Math.max(LULU_WAIT_X, obs.x - 56);
            this._spotAnimal(animal, 1100);
            return;
          }
          // Faster, snappy re-check on obstacles already validated & untouched!
          const repeatCheck = Boolean(obs.validatedOnce);
          obs.validatedOnce = true;
          this.lulu.mode = 'perplexed';
          this.lulu.perplexUntil = now + (repeatCheck ? 240 : 660);
          if (!repeatCheck) playPerplex();
          return;
        }
      }

      if (this.lulu.x >= 596) {
        this._enterFinale();
      }
    } else if (this.state === 'FINALE') {
      this.lulu.walkPhase += dt * 6.5;
      // 1st gentle nudge at 3.5s, 2nd gentle nudge at 7.5s so no 3-year-old ever gets stuck!
      if (!this.finaleNudgePlayed && now - this.finaleEnteredMs >= FINALE_NUDGE_MS) {
        this.finaleNudgePlayed = true;
        playRustle();
      } else if (!this.finaleNudge2Played && now - this.finaleEnteredMs >= FINALE_NUDGE_2_MS) {
        this.finaleNudge2Played = true;
        playRustle();
        this.obstacles.forEach((o) => {
          if (o.occupiedBy !== null) {
            const mh = OBSTACLE_META[o.id]?.h || 70;
            this._spawnParticles(o.x, o.y - mh + 6, 'leaf', 3);
          }
        });
      }
    } else if (this.state === 'READY_NEXT') {
      this.lulu.walkPhase += dt * 7;
    }
  }

  // =========================================================================
  // STRICT 4-PLAN Z-ORDER STORYBOOK GOUACHE RENDERER
  // =========================================================================
  _draw(now) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // -----------------------------------------------------------------------
    // PLAN 1: Full-Bleed Gouache Garden Backdrop (Harmonized with Le Goûter de Pic!)
    // -----------------------------------------------------------------------
    this._drawFullBleedGarden(ctx);

    // Apply logical 640x360 coordinate transform
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    const reduced = isReducedMotion();
    const draggedIdx = this.drag && this.drag.isDragging ? this.drag.animalIdx : -1;
    const pressedIdx = this.drag && !this.drag.isDragging ? this.drag.animalIdx : -1;

    // -----------------------------------------------------------------------
    // PLAN 2: Animals placed behind obstacles (strictly clipped at ground line -> ZERO brown stroke leaks!)
    // -----------------------------------------------------------------------
    for (const a of this.animals) {
      if (a.zone !== 'obstacle' || a.idx === draggedIdx) continue;
      const hintActive = now < a.hintUntil;
      const glanceDir = hintActive && a.glanceTargetX !== null
        ? (a.glanceTargetX > a.x ? 1 : a.glanceTargetX < a.x ? -1 : 0)
        : 0;
      const footTap = !reduced && hintActive ? now * 0.014 : 0;
      const hintHop = !reduced && hintActive ? -Math.abs(Math.sin(now * 0.008)) * 5 : 0;

      ctx.save();
      // Strict bottom clip above obstacle base so outer stroke NEVER peeks beneath caillou/tronc/sapin!
      ctx.beginPath();
      ctx.rect(-120, -320, LOGICAL_W + 240, a.y + 318.8);
      ctx.clip();

      drawAnimal(ctx, a.id, a.x, a.y - a.tuck * 2.6, {
        tuck: a.tuck,
        laughing: now < a.laughingUntil,
        surprised: now < a.surprisedUntil,
        glanceDir,
        hintActive,
        hintPhase: now * 0.01,
        footTap,
        bounceY: hintHop
      });
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // PLAN 3: Obstacles (solid & perforated exact Path2D silhouettes!)
    // -----------------------------------------------------------------------
    const showWelcome = this.selectedAnimalIdx !== null;
    for (const obs of this.obstacles) {
      const finaleWiggle = this.state === 'FINALE' && obs.occupiedBy !== null;
      const squash = obs.squashUntil > now ? (obs.squashUntil - now) / 230 : 0;
      const hintShimmer = obs.hintShimmerUntil > now ? (obs.hintShimmerUntil - now) / 1400 : 0;
      drawObstacle(ctx, obs.id, obs.x, obs.y, {
        hover: this.hoverObsIdx === obs.idx,
        welcomeRing: showWelcome && obs.occupiedBy === null,
        hintShimmer,
        squash,
        finaleActive: finaleWiggle,
        wigglePhase: finaleWiggle ? now * 0.013 + obs.wiggleSeed : 0,
        reducedMotion: reduced
      });
    }

    // -----------------------------------------------------------------------
    // PLAN 4: Foreground Path (Popped animals, Lulu, resting animals, particles, dragged)
    // -----------------------------------------------------------------------
    for (const a of this.animals) {
      if (a.zone !== 'popped') continue;
      const age = (now - a.popBounceStart) / 1000;
      const bounce = !reduced && age < 0.72 ? -Math.abs(Math.sin(age * Math.PI * 2.5)) * 22 * (1 - age / 0.72) : 0;
      drawAnimal(ctx, a.id, a.x, a.y + 18, {
        tuck: a.tuck,
        laughing: true,
        bounceY: bounce
      });
    }

    // Lulu the Rabbit
    const isLuluWaiting = (this.state === 'PLACEMENT' || this.state === 'LULU_PAUSED') && this.lulu.mode === 'waiting';
    const allPlaced = this.animals.length > 0 && this.animals.every((a) => a.zone === 'obstacle');
    const waitingPulse = !reduced && isLuluWaiting && allPlaced ? now * 0.006 : 0;
    const relanceActive = !reduced && isLuluWaiting && allPlaced && (now - this.lastInteractionMs >= READY_RELANCE_MS);
    const relanceBounce = relanceActive ? now * 0.0095 : 0;

    const tapSquash = this.lulu.tapSquashUntil > now ? (this.lulu.tapSquashUntil - now) / 145 : 0;

    drawLulu(ctx, this.lulu.x, this.lulu.y, {
      mode: this.lulu.mode,
      walkPhase: reduced ? 0 : this.lulu.walkPhase,
      facing: this.lulu.facing,
      pointTarget: this.lulu.pointTarget,
      readyPulse: waitingPulse,
      relanceBounce,
      allPlaced,
      tapSquash,
      reducedMotion: reduced
    });

    // Resting animals on foreground path (strictly below GROUND_Y -> ZERO overlap on obstacles!)
    for (const a of this.animals) {
      if (a.zone !== 'ground' || a.idx === draggedIdx) continue;
      const hintActive = now < a.hintUntil;
      const glanceDir = hintActive && a.glanceTargetX !== null
        ? (a.glanceTargetX > a.x ? 1 : a.glanceTargetX < a.x ? -1 : 0)
        : 0;
      const footTap = !reduced && hintActive ? now * 0.014 : 0;

      drawAnimal(ctx, a.id, a.x, a.y, {
        tuck: a.tuck,
        laughing: now < a.laughingUntil,
        surprised: now < a.surprisedUntil,
        selected: this.selectedAnimalIdx === a.idx,
        pressed: pressedIdx === a.idx,
        glanceDir,
        footTap
      });
    }

    // Floating leaves & celebration petals
    for (const pt of this.particles) {
      const lifeRatio = 1 - (now - pt.born) / pt.life;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, lifeRatio * 1.4));
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size, pt.size * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Dragged animal ALWAYS on top of Plan 4!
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

  /**
   * Lush full-bleed matte-gouache garden matching Le Goûter de Pic ("L'Album de la Clairière").
   * Zero outlines on background layers, warm sunlight top-left, rich framing in both 4:3 and 16:9!
   */
  _drawFullBleedGarden(ctx) {
    const w = this.viewW;
    const h = this.viewH;
    const horizonY = this.offsetY + GROUND_Y * this.scale;
    const pathY = this.offsetY + (LULU_PATH_Y - 12) * this.scale;

    // 1. Warm afternoon sky gradient (soft periwinkle zenith -> sunlit cream horizon)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(120, horizonY));
    skyGrad.addColorStop(0, '#D8EAEF');
    skyGrad.addColorStop(0.55, '#F0F3E8');
    skyGrad.addColorStop(1, '#FCF4E2');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, Math.max(0, horizonY + 8));

    // Soft glowing afternoon sun top-left (positioned cleanly clear of the corner canopy!)
    const sunX = Math.max(96, w * 0.145);
    const sunY = Math.max(66, horizonY * 0.34);
    ctx.fillStyle = 'rgba(255, 250, 224, 0.85)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(w, h) * 0.095, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 253, 240, 0.82)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(w, h) * 0.052, 0, Math.PI * 2);
    ctx.fill();

    // Silky cut-paper clouds (separate fill passes per puff -> ZERO notch/pinch artifact!)
    ctx.fillStyle = 'rgba(255, 252, 244, 0.86)';
    const drawCloud = (cx, cy, r) => {
      [
        [cx, cy, r * 1.35, r * 0.62],
        [cx - r * 0.68, cy + r * 0.14, r * 0.82, r * 0.48],
        [cx + r * 0.68, cy + r * 0.12, r * 0.86, r * 0.5]
      ].forEach(([px, py, rx, ry]) => {
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    };
    drawCloud(w * 0.31, horizonY * 0.36, Math.max(18, this.scale * 22));
    drawCloud(w * 0.74, horizonY * 0.28, Math.max(20, this.scale * 25));

    // Gentle top-corner woodland canopy leaves (frames 4:3 cleanly WITHOUT cutting across the sun!)
    if (this.offsetY > 18) {
      ctx.fillStyle = 'rgba(176, 198, 154, 0.68)';
      [
        [w * 0.02, 4, w * 0.13, this.offsetY * 0.62],
        [w * 0.98, 6, w * 0.18, this.offsetY * 0.78],
        [w * 0.86, -6, w * 0.12, this.offsetY * 0.52]
      ].forEach(([cx, cy, rx, ry]) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = 'rgba(148, 175, 128, 0.52)';
      [
        [w * 0.0, 0, w * 0.08, this.offsetY * 0.46],
        [w * 1.0, 0, w * 0.11, this.offsetY * 0.58]
      ].forEach(([cx, cy, rx, ry]) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 2. Layered contourless rolling hills & distant woodland silhouettes
    ctx.fillStyle = '#C7D6B0';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 8);
    ctx.quadraticCurveTo(w * 0.24, horizonY - this.scale * 42, w * 0.52, horizonY - this.scale * 14);
    ctx.quadraticCurveTo(w * 0.78, horizonY - this.scale * 48, w, horizonY - this.scale * 12);
    ctx.lineTo(w, horizonY + 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#A8BE8E';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 8);
    ctx.quadraticCurveTo(w * 0.18, horizonY - this.scale * 22, w * 0.42, horizonY - this.scale * 8);
    ctx.quadraticCurveTo(w * 0.68, horizonY - this.scale * 28, w, horizonY - this.scale * 6);
    ctx.lineTo(w, horizonY + 14);
    ctx.closePath();
    ctx.fill();

    // 3. Sunlit garden meadow
    const meadowGrad = ctx.createLinearGradient(0, horizonY - 4, 0, pathY + 24);
    meadowGrad.addColorStop(0, '#89AE6B');
    meadowGrad.addColorStop(1, '#759D5A');
    ctx.fillStyle = meadowGrad;
    ctx.fillRect(0, horizonY - 2, w, Math.max(0, h - horizonY + 2));

    // Soft sunlit meadow wave highlight + tiny contourless cream meadow daisies (pure backdrop!)
    ctx.fillStyle = 'rgba(174, 206, 134, 0.45)';
    ctx.beginPath();
    ctx.ellipse(w * 0.26, horizonY + this.scale * 18, w * 0.34, this.scale * 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 232, 0.78)';
    [[0.18, 16], [0.54, 22], [0.85, 14]].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(w * fx, horizonY + this.scale * fy, Math.max(2.2, this.scale * 2.6), 0, Math.PI * 2);
      ctx.fill();
    });

    // 4. Organic curved honey-sand garden path (NO ruler-straight horizontal bar!)
    const pathGrad = ctx.createLinearGradient(0, pathY, 0, h);
    pathGrad.addColorStop(0, '#EED9AE');
    pathGrad.addColorStop(0.65, '#E4C895');
    pathGrad.addColorStop(1, '#D4B27A');
    ctx.fillStyle = pathGrad;
    ctx.beginPath();
    ctx.moveTo(0, pathY + this.scale * 4);
    ctx.bezierCurveTo(w * 0.28, pathY - this.scale * 7, w * 0.68, pathY + this.scale * 9, w, pathY - this.scale * 4);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Soft sunlit glow pools on the path
    ctx.fillStyle = 'rgba(251, 241, 214, 0.55)';
    ctx.beginPath();
    ctx.ellipse(w * 0.36, pathY + this.scale * 56, w * 0.26, this.scale * 26, -0.04, 0, Math.PI * 2);
    ctx.ellipse(w * 0.72, pathY + this.scale * 74, w * 0.22, this.scale * 22, 0.03, 0, Math.PI * 2);
    ctx.fill();

    // Gentle foreground grassy frame + contourless grass tufts on bottom edge of tall 4:3 screens
    if (h - (this.offsetY + LOGICAL_H * this.scale) > 22) {
      const botY = h - Math.max(20, (h - (this.offsetY + LOGICAL_H * this.scale)) * 0.55);
      ctx.fillStyle = '#739859';
      ctx.beginPath();
      ctx.moveTo(0, botY + 12);
      ctx.quadraticCurveTo(w * 0.22, botY - 12, w * 0.48, botY + 6);
      ctx.quadraticCurveTo(w * 0.78, botY - 14, w, botY + 8);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#89AE6B';
      [[0.18, -4], [0.46, 4], [0.74, -5]].forEach(([gx, gy]) => {
        const x0 = w * gx;
        const y0 = botY + gy + 8;
        ctx.beginPath();
        ctx.moveTo(x0 - 5, y0);
        ctx.quadraticCurveTo(x0 - 8, y0 - 16, x0 - 13, y0 - 20);
        ctx.quadraticCurveTo(x0 - 4, y0 - 14, x0, y0);
        ctx.moveTo(x0 + 2, y0);
        ctx.quadraticCurveTo(x0 + 5, y0 - 15, x0 + 11, y0 - 18);
        ctx.quadraticCurveTo(x0 + 8, y0 - 10, x0 + 6, y0);
        ctx.fill();
      });
    }
  }
}
