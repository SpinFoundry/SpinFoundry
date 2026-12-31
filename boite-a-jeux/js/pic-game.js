/**
 * La Boîte à Jeux — Le Goûter de Pic (Game Controller)
 *
 * Strictly obeys the 3 Non-Negotiable Pedagogical Invariants:
 *  1. ZERO mid-round verdict — no "bravo", no "non", no buzzer, no error shake, no auto-correction.
 *  2. The child is the sole judge — compares pebbles ↔ bowl notches & adjusts freely.
 *  3. Removing is "moins" — tapping/dragging to the cart basket plays the exact same neutral "toc".
 *
 * Strictly obeys the 7 Contract Points:
 *  - Fixed 6-berry dotation on every template (g1..g36)
 *  - Logical 1024x600 stage scaled proportionally for smaller screens (1:1 exact spec px on 1024x600..768)
 *  - Exact sizes: berry 96px (120px T3), pickup/drop zone 168px (224px T2), bowl 144px (3) / 132px (4),
 *    cart basket 144px, pebbles 24px, bowl axes 360px (3) / 240px (4), >= 112px vertical clearance
 *  - Single pointer at a time (multi-touch / palm ignored), 110ms double-tap guard
 *  - Mandatory 1-tap fallback for every drag; dragged berry offset 24px ABOVE the finger
 *  - 3-tier non-intrusive progressive help at 8s / 16s / 24s (never plays for the child)
 *  - Zero visible text, zero digits, zero stars, zero scores, zero emojis inside the game
 */

import {
  TOTAL_TEMPLATES,
  TEMPLATES,
  loadPicProgress,
  getTemplateForIndex,
  createRoundState,
  getBranchBerries,
  getBowlBerries,
  getBasketBerries,
  moveBerryToBowl,
  moveBerryToBasket,
  returnBasketBerryToBranch,
  evaluateRound,
  recordTemplateStamp
} from './pic-engine.js';

import {
  unlockPicAudio,
  playBerryToc,
  playRoundBell,
  playHedgehogSniff,
  playHedgehogGiggle
} from './pic-audio.js';

import {
  renderBranchSVG,
  renderBerrySVG,
  renderHedgehogSVG,
  renderBowlBackSVG,
  renderBowlFrontSVG,
  renderBowlFilledSparklesSVG,
  renderPebbleSVG,
  renderCartBasketSVG,
  renderExitIconSVG,
  renderCabaneIconSVG,
  renderCabaneStampSVG
} from './pic-art.js';

const STAGE_W = 1024;
const STAGE_H = 600;

// Exact geometric layout coordinates inside the 1024x600 logical stage:
// - Branch row y = 82 (96px berries occupy y = 34..130)
// - Bowl row y = 304 (144x96 bowls occupy y = 256..352 -> 126px vertical gap from branch >= 112px!)
// - Pebbles row y = 382 (24px pebbles occupy y = 370..394)
// - Cart basket y = 516 (144x92 target occupies y = 470..562 -> 118px vertical gap from bowls >= 112px!)
const BRANCH_Y = 82;
const BRANCH_SLOTS_X = [112, 272, 432, 592, 752, 912]; // 6 berries, 160px center-to-center
const BOWL_Y = 304;
const BASKET_X = 512;
const BASKET_Y = 516;

const ENTRY_MS = 1200;
const LID_PAUSE_MS = 1050;
const FLAIRAGE_MS = 4000;
const HELP_T1_MS = 8000;
const HELP_T2_MS = 16000;
const HELP_T3_MS = 24000;

const DRAG_THRESHOLD_PX = 10;
const DRAG_FINGER_OFFSET_Y = 24; // Berry floats 24px ABOVE finger so small hand never hides it!
const DOUBLE_TAP_GUARD_MS = 110;
const BACK_HOLD_MS = 1200; // Raised to 1200ms per expert audit (prevents accidental left-hand exits)
const BACK_RING_CIRC = 2 * Math.PI * 19;
const BOWL_TAP_HALF_H = 52; // Strict vertical bowl half-height so tapping pebbles at y=400 NEVER removes a berry!

const REDUCED_MOTION_QUERY =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

function isReducedMotion() {
  return Boolean(REDUCED_MOTION_QUERY && REDUCED_MOTION_QUERY.matches);
}

function getBowlAxesX(bowlCount) {
  if (bowlCount === 4) {
    // Level 3: 4 bowls at exact 240px center-to-center axes (152, 392, 632, 872)
    return [152, 392, 632, 872];
  }
  // Levels 1-2: 3 bowls at exact 360px center-to-center axes (152, 512, 872)
  return [152, 512, 872];
}

/**
 * Compute gentle nestled visual positions for berries inside a bowl so they peek
 * clearly above the wooden front rim (behind the crescent notches!) and overflow
 * berries remain unmistakably visible & countable.
 */
function getBowlBerryOffset(idx, total) {
  if (total === 1) {
    return { dx: 0, dy: -6 };
  }
  if (total === 2) {
    return idx === 0 ? { dx: -22, dy: -5 } : { dx: 22, dy: -5 };
  }
  if (total === 3) {
    const pts = [
      { dx: -30, dy: -4 },
      { dx: 0, dy: -12 },
      { dx: 30, dy: -4 }
    ];
    return pts[idx] || { dx: 0, dy: -12 };
  }
  if (total === 4) {
    const pts = [
      { dx: -34, dy: -3 },
      { dx: -12, dy: -14 },
      { dx: 12, dy: -14 },
      { dx: 34, dy: -3 }
    ];
    return pts[idx] || { dx: 0, dy: -14 };
  }
  // 5 or 6 berries piled in one bowl: second visible tier above the rim
  const pts = [
    { dx: -34, dy: -2 },
    { dx: -12, dy: -8 },
    { dx: 12, dy: -8 },
    { dx: 34, dy: -2 },
    { dx: -18, dy: -26 },
    { dx: 18, dy: -26 }
  ];
  return pts[idx % pts.length];
}

function getBasketBerryOffset(idx) {
  const pts = [
    { dx: -32, dy: -10 },
    { dx: 0, dy: -14 },
    { dx: 32, dy: -10 },
    { dx: -18, dy: -26 },
    { dx: 18, dy: -26 },
    { dx: 0, dy: -36 }
  ];
  return pts[idx % pts.length];
}

export class PicGameController {
  constructor(rootEl, callbacks = {}) {
    this.root = rootEl;
    this.onBack = callbacks.onBack || (() => {});
    this.onTimeUpReached = callbacks.onTimeUpReached || (() => {});
    this.timeUpFlag = false;

    this.progress = loadPicProgress();
    this.round = null;
    this.phase = 'idle'; // 'idle' | 'entry' | 'playing' | 'flairage'
    this.activeHelpTier = 'none'; // visual active tier ('none' | 8 | 16 | 24)
    this.noProgressElapsedMs = 0;
    this.lastTickMs = 0;
    this.helpTickInterval = null;
    this.cabaneOpen = false;
    this.isRunning = false;

    // Single-pointer & drag state
    this.activePointerId = null;
    this.dragState = null; // { berryId, sourceZone, sourceBowlIdx, startX, startY, currentX, currentY, isDragging }
    this.lastActionMs = 0;

    // Flairage timers
    this.flairageRemainingMs = 0;
    this.flairageEndTimeout = null;
    this.flairageSniffTimers = [];

    // Back button 700ms hold state
    this.backHoldStart = 0;
    this.backHoldRaf = null;

    // Scale state
    this.stageScale = 1;
    this.timers = new Set();

    this._onResize = () => this._updateStageScale();
    this._onVisibilityChange = () => this._handleVisibilityChange();

    this._renderShell();
    this._bindEvents();
  }

  _schedule(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      if (this.isRunning) fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  _clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers.clear();
    this._clearFlairageTimers();
    if (this.helpTickInterval) {
      clearInterval(this.helpTickInterval);
      this.helpTickInterval = null;
    }
  }

  _clearFlairageTimers() {
    if (this.flairageEndTimeout) {
      clearTimeout(this.flairageEndTimeout);
      this.flairageEndTimeout = null;
    }
    this.flairageSniffTimers.forEach((id) => clearTimeout(id));
    this.flairageSniffTimers = [];
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="pic-shell" data-phase="idle">
        <!-- Distinct Separated Controls: Exit chevron (left, 1200ms hold) | Cabane stamps (bottom-right, tap) -->
        <div class="pic-exit-wrap">
          <button
            type="button"
            class="pic-ctrl-btn pic-home-hold"
            id="picBackBtn"
            aria-label="Maintenir 1,2 seconde pour revenir à la boîte à jeux"
          >
            <svg class="home-hold-ring" viewBox="0 0 46 46" aria-hidden="true">
              <circle class="home-hold-bg" cx="23" cy="23" r="19"/>
              <circle class="home-hold-fg" id="picHomeHoldFg" cx="23" cy="23" r="19"/>
            </svg>
            ${renderExitIconSVG()}
          </button>
        </div>

        <div class="pic-cabane-wrap">
          <button
            type="button"
            class="pic-ctrl-btn pic-cabane-btn"
            id="picCabaneBtn"
            aria-label="Ouvrir la cabane aux tampons"
          >
            ${renderCabaneIconSVG()}
          </button>
        </div>

        <!-- Centered viewport scaling the exact 1024x600 logical stage -->
        <div class="pic-viewport" id="picViewport">
          <div class="pic-stage" id="picStage">
            <!-- Quiet wooden tabletop strip grounding the bowls, pebbles & cart -->
            <div class="pic-table-surface" id="picTableSurface" aria-hidden="true"></div>

            <!-- 1. Horizontal top wooden branch carrying the 6 berries -->
            <div class="pic-branch-layer" id="picBranchLayer">
              ${renderBranchSVG()}
              <div class="pic-branch-berries" id="picBranchBerries"></div>
            </div>

            <!-- 2, 3, 4. Hedgehogs behind Bowls + Front-rim Crescents + Pebble lines -->
            <div class="pic-bowls-layer" id="picBowlsLayer"></div>

            <!-- 5. Wooden Wheelbarrow / Cart Basket at bottom ("moins") -->
            <div class="pic-cart-zone" id="picCartZone" role="button" tabindex="0" aria-label="Panier de la charrette">
              <div class="pic-cart-berries" id="picCartBerries"></div>
              <div class="pic-cart-art">${renderCartBasketSVG()}</div>
            </div>

            <!-- Floating Drag Layer (renders dragged berry 24px ABOVE the finger!) -->
            <div class="pic-drag-layer" id="picDragLayer" hidden>
              ${renderBerrySVG()}
            </div>
          </div>
        </div>

        <!-- 36-Slot Cabane Modal (Pure Visual Consultation — ZERO text, ZERO digits!) -->
        <div class="pic-cabane-overlay" id="picCabaneOverlay" hidden>
          <div class="pic-cabane-sheet" role="dialog" aria-modal="true" aria-label="Cabane aux tampons">
            <div class="pic-cabane-roof" aria-hidden="true"></div>
            <button type="button" class="pic-cabane-close" id="picCabaneCloseBtn" aria-label="Fermer la cabane">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round" aria-hidden="true">
                <line x1="6" y1="6" x2="18" y2="18"/>
                <line x1="18" y1="6" x2="6" y2="18"/>
              </svg>
            </button>
            <div class="pic-cabane-grid" id="picCabaneGrid"></div>
          </div>
        </div>
      </div>
    `;

    this.shell = this.root.querySelector('.pic-shell');
    this.viewport = this.root.querySelector('#picViewport');
    this.stage = this.root.querySelector('#picStage');
    this.tableSurface = this.root.querySelector('#picTableSurface');
    this.branchBerriesEl = this.root.querySelector('#picBranchBerries');
    this.bowlsLayerEl = this.root.querySelector('#picBowlsLayer');
    this.cartZoneEl = this.root.querySelector('#picCartZone');
    this.cartBerriesEl = this.root.querySelector('#picCartBerries');
    this.dragLayerEl = this.root.querySelector('#picDragLayer');

    this.backBtn = this.root.querySelector('#picBackBtn');
    this.backRingFg = this.root.querySelector('#picHomeHoldFg');
    this.cabaneBtn = this.root.querySelector('#picCabaneBtn');
    this.cabaneOverlay = this.root.querySelector('#picCabaneOverlay');
    this.cabaneCloseBtn = this.root.querySelector('#picCabaneCloseBtn');
    this.cabaneGrid = this.root.querySelector('#picCabaneGrid');
  }

  _bindEvents() {
    // 700ms toddler-safe Home button hold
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

    // Cabane consultation modal
    this.cabaneBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._openCabane();
    });
    this.cabaneCloseBtn.addEventListener('click', () => this._closeCabane());
    this.cabaneOverlay.addEventListener('click', (e) => {
      if (e.target === this.cabaneOverlay) this._closeCabane();
    });

    // Unified single-pointer stage interaction
    this.stage.addEventListener('pointerdown', (e) => this._onStagePointerDown(e));
    window.addEventListener('pointermove', (e) => this._onWindowPointerMove(e));
    window.addEventListener('pointerup', (e) => this._onWindowPointerUp(e));
    window.addEventListener('pointercancel', (e) => this._onWindowPointerCancel(e));

    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  _updateStageScale() {
    if (!this.viewport || !this.stage) return;
    const rect = this.viewport.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // Exact 1:1 spec pixels on 1024x600..768+; smooth proportional fit on smaller phones (640x360..844x390)
    const scale = Math.min(rect.width / STAGE_W, rect.height / STAGE_H, 1);
    this.stageScale = scale;
    this.stage.style.transform = `scale(${scale.toFixed(4)})`;
  }

  _clientToStage(clientX, clientY) {
    const rect = this.stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * STAGE_W,
      y: ((clientY - rect.top) / rect.height) * STAGE_H
    };
  }

  _handleVisibilityChange() {
    if (document.hidden) {
      this._cancelActiveDrag();
      this.lastTickMs = 0;
    } else if (this.isRunning) {
      this.lastTickMs = performance.now();
    }
  }

  _isParentDrawerOpen() {
    const overlay = document.getElementById('parentOverlay');
    return Boolean(overlay && !overlay.hidden);
  }

  // =========================================================================
  // LIFECYCLE (Start / Resume Mid-Round / Stop / Time-Up Hook)
  // =========================================================================
  start() {
    this.isRunning = true;
    this.cabaneOpen = false;
    this.cabaneOverlay.hidden = true;
    this.progress = loadPicProgress();

    requestAnimationFrame(() => this._updateStageScale());

    // §13: Mid-round state restoration! If returning from Home mid-round, resume identically.
    if (this.round && !this.round.closed) {
      this.phase = 'playing';
      this.shell.dataset.phase = 'playing';
      this.lastTickMs = performance.now();
      this._renderRound();
      this._startHelpWatcher();
      return;
    }

    this._loadNextTemplate();
  }

  stop() {
    this.isRunning = false;
    this._clearTimers();
    this._cancelActiveDrag();
    this._closeCabane();
    // Preserve unfinished round state for §13 exact restoration on return!
    if (this.round && this.round.closed) {
      this.round = null;
    }
  }

  notifyTimeUp() {
    this.timeUpFlag = true;
  }

  clearTimeUp() {
    this.timeUpFlag = false;
  }

  _loadNextTemplate() {
    this._clearTimers();
    this._cancelActiveDrag();

    const template = getTemplateForIndex(this.progress);
    this.round = createRoundState(template);
    this.activeHelpTier = 'none';
    this.noProgressElapsedMs = 0;
    this.phase = 'entry';
    this.shell.dataset.phase = 'entry';
    this.stage.classList.remove('is-unclosed', 'is-solved', 'is-flairage', 'help-t1', 'help-t2', 'help-t3');

    this._renderRound();

    // §5 Step 1: Calm 1.2s passive entry (instant under reduced motion)
    const entryDelay = isReducedMotion() ? 180 : ENTRY_MS;
    this._schedule(() => {
      if (!this.round || this.round.closed) return;
      this.phase = 'playing';
      this.shell.dataset.phase = 'playing';
      this.lastTickMs = performance.now();
      this._startHelpWatcher();
    }, entryDelay);
  }

  // =========================================================================
  // PROGRESSIVE 3-TIER HELP TIMER (8s / 16s / 24s without progress)
  // =========================================================================
  _startHelpWatcher() {
    if (this.helpTickInterval) clearInterval(this.helpTickInterval);
    this.lastTickMs = performance.now();

    this.helpTickInterval = setInterval(() => {
      if (!this.isRunning || this.phase !== 'playing' || !this.round || this.round.closed) return;
      if (document.hidden || this.cabaneOpen || this._isParentDrawerOpen()) {
        this.lastTickMs = performance.now();
        return;
      }

      const now = performance.now();
      const dt = Math.min(1000, Math.max(0, now - (this.lastTickMs || now)));
      this.lastTickMs = now;
      this.noProgressElapsedMs += dt;

      let nextTier = 'none';
      if (this.noProgressElapsedMs >= HELP_T3_MS) {
        nextTier = 24;
      } else if (this.noProgressElapsedMs >= HELP_T2_MS) {
        nextTier = 16;
      } else if (this.noProgressElapsedMs >= HELP_T1_MS) {
        nextTier = 8;
      }

      if (nextTier !== this.activeHelpTier) {
        this._applyHelpTier(nextTier);
      }
    }, 350);
  }

  _applyHelpTier(tier) {
    this.activeHelpTier = tier;
    if (this.round && tier !== 'none') {
      const prevRank = this.round.helpTier === 'none' ? 0 : this.round.helpTier;
      if (tier > prevRank) {
        this.round.helpTier = tier; // Memorized on the round for Cabane dashed stamp border
      }
    }

    this.stage.classList.toggle('help-t1', tier === 8 || tier === 16 || tier === 24);
    this.stage.classList.toggle('help-t2', tier === 16 || tier === 24);
    this.stage.classList.toggle('help-t3', tier === 24);
    this._syncLastPlacedPulse();
  }

  _resetProgressIdle() {
    this.noProgressElapsedMs = 0;
    this.lastTickMs = performance.now();
    if (this.activeHelpTier !== 'none') {
      this._applyHelpTier('none');
    }
  }

  _syncLastPlacedPulse() {
    this.stage.querySelectorAll('.is-help-last-berry').forEach((el) => {
      el.classList.remove('is-help-last-berry');
    });
    if (this.activeHelpTier !== 24 || !this.round) return;

    let targetId = this.round.lastPlacedBerryId;
    if (targetId === null) {
      const branchBerries = getBranchBerries(this.round);
      if (branchBerries.length > 0) targetId = branchBerries[0].id;
    }
    if (targetId !== null) {
      const el = this.stage.querySelector(`[data-berry-id="${targetId}"]`);
      if (el) el.classList.add('is-help-last-berry');
    }
  }

  // =========================================================================
  // RENDERING THE 5 STAGE ELEMENTS (Branch, Bowls, Pebbles, Hedgehogs, Cart)
  // =========================================================================
  _renderRound() {
    if (!this.round) return;
    const { targets } = this.round.template;
    const bowlCount = targets.length;
    const axesX = getBowlAxesX(bowlCount);
    const bowlW = bowlCount === 4 ? 132 : 144;
    const bowlH = bowlCount === 4 ? 88 : 96;

    this.stage.dataset.bowlCount = String(bowlCount);
    this.stage.dataset.templateId = this.round.template.id;
    this.stage.dataset.level = String(this.round.template.level);

    // 1. Render Branch Berries
    const branchBerries = getBranchBerries(this.round);
    this.branchBerriesEl.innerHTML = branchBerries
      .map((b) => {
        const cx = BRANCH_SLOTS_X[b.slot] ?? BRANCH_SLOTS_X[0];
        const isSel = this.round.selectedBerryId === b.id;
        return `
          <div
            class="pic-branch-berry-hit ${isSel ? 'is-pressed' : ''}"
            data-berry-id="${b.id}"
            data-zone="branch"
            style="left:${cx}px; top:${BRANCH_Y}px;"
          >
            <div class="pic-berry-visual">${renderBerrySVG()}</div>
          </div>
        `;
      })
      .join('');

    // 2, 3, 4. Render Hedgehogs + Wooden Bowls (back + nestled berries + front rim crescents + lid) + Pebble lines
    this.bowlsLayerEl.innerHTML = targets
      .map((target, idx) => {
        const cx = axesX[idx];
        const inBowl = getBowlBerries(this.round, idx);
        const filled = Math.min(target, inBowl.length);

        const berriesHtml = inBowl
          .map((b, i) => {
            const off = getBowlBerryOffset(i, inBowl.length);
            return `
              <div
                class="pic-bowl-berry"
                data-berry-id="${b.id}"
                data-zone="bowl"
                data-bowl-idx="${idx}"
                style="transform: translate(${off.dx}px, ${off.dy}px);"
              >
                <div class="pic-berry-visual pic-berry-in-bowl">${renderBerrySVG()}</div>
              </div>
            `;
          })
          .join('');

        const pebblesHtml = Array.from({ length: target }, () => `
          <span class="pic-pebble">${renderPebbleSVG()}</span>
        `).join('');

        return `
          <div
            class="pic-station"
            data-bowl-idx="${idx}"
            style="left:${cx}px;"
          >
            <!-- Quiet Hedgehog behind bowl -->
            <div class="pic-hedgehog" data-hedgehog-idx="${idx}">
              ${renderHedgehogSVG(idx)}
            </div>

            <!-- Bowl target (exact 144px in N1/N2, 132px in N3; NO lid — joyful filled sparkle aura!) -->
            <div
              class="pic-bowl-unit"
              data-bowl-idx="${idx}"
              style="width:${bowlW}px; height:${bowlH}px;"
              role="button"
              tabindex="0"
              aria-label="Bol ${idx + 1}"
            >
              <div class="pic-bowl-back">${renderBowlBackSVG()}</div>
              <div class="pic-bowl-berries">${berriesHtml}</div>
              <div class="pic-bowl-front">${renderBowlFrontSVG(target, filled)}</div>
              <div class="pic-filled-sparkles">${renderBowlFilledSparklesSVG()}</div>
            </div>

            <!-- Pebble reference line directly in front of the bowl -->
            <div class="pic-pebbles-row" data-target-count="${target}">
              ${pebblesHtml}
            </div>
          </div>
        `;
      })
      .join('');

    // 5. Render Berries resting inside the Cart Basket
    const inBasket = getBasketBerries(this.round);
    this.cartBerriesEl.innerHTML = inBasket
      .map((b, i) => {
        const off = getBasketBerryOffset(i);
        return `
          <div
            class="pic-basket-berry"
            data-berry-id="${b.id}"
            style="transform: translate(${off.dx}px, ${off.dy}px);"
          >
            ${renderBerrySVG()}
          </div>
        `;
      })
      .join('');

    this.cartZoneEl.classList.toggle('has-berries', inBasket.length > 0);
    this._syncLastPlacedPulse();
  }

  // =========================================================================
  // SINGLE-POINTER HIT-TESTING, DRAG (+24px ABOVE FINGER) & 1-TAP FALLBACK
  // =========================================================================
  _getPickupRadius() {
    // 168px hit zone diameter = 84px radius; Help Tier 2 widens to 224px diameter = 112px radius!
    return this.activeHelpTier === 16 || this.activeHelpTier === 24 ? 112 : 84;
  }

  _findNearestBranchBerry(pt) {
    if (!this.round) return null;
    const maxR = this._getPickupRadius();
    const branchBerries = getBranchBerries(this.round);
    let best = null;
    let bestDist = Infinity;

    for (const b of branchBerries) {
      const bx = BRANCH_SLOTS_X[b.slot] ?? BRANCH_SLOTS_X[0];
      const dist = Math.hypot(pt.x - bx, pt.y - BRANCH_Y);
      if (dist <= maxR && dist < bestDist) {
        best = b;
        bestDist = dist;
      }
    }
    return best;
  }

  _findBowlAt(pt, halfW, halfH = BOWL_TAP_HALF_H) {
    if (!this.round) return -1;
    const axesX = getBowlAxesX(this.round.template.targets.length);
    let bestIdx = -1;
    let bestDist = Infinity;

    for (let i = 0; i < axesX.length; i++) {
      const dx = pt.x - axesX[i];
      const dy = pt.y - BOWL_Y;
      // Exact elliptical hitbox with tight vertical half-height (52px on tap -> NEVER hits pebbles at y=400!)
      const norm = (dx * dx) / (halfW * halfW) + (dy * dy) / (halfH * halfH);
      if (norm <= 1) {
        const dist = Math.hypot(dx, dy);
        if (dist < bestDist) {
          bestIdx = i;
          bestDist = dist;
        }
      }
    }
    return bestIdx;
  }

  _isPointInBasket(pt, radius) {
    return Math.hypot(pt.x - BASKET_X, pt.y - BASKET_Y) <= radius;
  }

  _onStagePointerDown(e) {
    if (!this.isRunning || !this.round || this.cabaneOpen) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    // §6 & §13: Single pointer at a time — ignore secondary fingers / resting palm!
    if (this.activePointerId !== null) return;

    unlockPicAudio();

    // During Flairage: tapping the wooden table triggers a joyful hedgehog giggle & speeds it gently!
    if (this.phase === 'flairage') {
      e.preventDefault();
      this._handleFlairageTableTap();
      return;
    }

    if (this.phase !== 'playing') return;

    e.preventDefault();
    const pt = this._clientToStage(e.clientX, e.clientY);

    // 1. Check Branch Berry pickup (168px / 224px generous zone, always choosing closest!)
    if (pt.y <= 205) {
      const branchBerry = this._findNearestBranchBerry(pt);
      if (branchBerry) {
        this.activePointerId = e.pointerId;
        this.dragState = {
          berryId: branchBerry.id,
          sourceZone: 'branch',
          sourceBowlIdx: -1,
          startX: pt.x,
          startY: pt.y,
          currentX: pt.x,
          currentY: pt.y,
          isDragging: false
        };
        // §4 & §6: Immediate press sink (4px) + "toc" within <= 100ms, NO color highlight!
        const el = this.branchBerriesEl.querySelector(`[data-berry-id="${branchBerry.id}"]`);
        if (el) el.classList.add('is-pressed');
        playBerryToc();
        return;
      }
    }

    // 2. Check Bowls (strict 52px vertical half-height so tapping the pebble reference line at y=400 NEVER removes a berry!)
    const bowlHalfW = this.round.template.targets.length === 4 ? 70 : 78;
    const bowlIdx = this._findBowlAt(pt, bowlHalfW, BOWL_TAP_HALF_H);
    if (bowlIdx !== -1) {
      // Mandatory 1-tap fallback: if a branch berry is already selected, tapping the bowl places it directly!
      if (this.round.selectedBerryId !== null) {
        if (!this._passDoubleTapGuard()) return;
        this._placeBerryInBowl(this.round.selectedBerryId, bowlIdx);
        return;
      }

      // Otherwise, if this bowl holds berries, prepare drag-to-other-bowl / drag-to-basket OR 1-tap to basket ("moins")!
      const inBowl = getBowlBerries(this.round, bowlIdx);
      if (inBowl.length === 0) {
        // §13: Tap on empty bowl with no selected berry -> nothing, no sound, no shake!
        return;
      }

      const topBerry = inBowl[inBowl.length - 1];
      this.activePointerId = e.pointerId;
      this.dragState = {
        berryId: topBerry.id,
        sourceZone: 'bowl',
        sourceBowlIdx: bowlIdx,
        startX: pt.x,
        startY: pt.y,
        currentX: pt.x,
        currentY: pt.y,
        isDragging: false
      };
      const el = this.bowlsLayerEl.querySelector(`[data-berry-id="${topBerry.id}"]`);
      if (el) el.classList.add('is-pressed');
      return;
    }

    // 3. Check Cart Basket (144px target: tap selected berry -> basket, or tap basket -> return berry to branch!)
    if (this._isPointInBasket(pt, 92)) {
      if (!this._passDoubleTapGuard()) return;
      if (this.round.selectedBerryId !== null) {
        const res = moveBerryToBasket(this.round, this.round.selectedBerryId);
        if (res.moved) {
          playBerryToc();
          this._afterMove();
        }
      } else {
        const res = returnBasketBerryToBranch(this.round);
        if (res.moved) {
          playBerryToc();
          this._afterMove();
        }
      }
    }
  }

  _onWindowPointerMove(e) {
    if (!this.dragState || e.pointerId !== this.activePointerId) return;
    const pt = this._clientToStage(e.clientX, e.clientY);
    this.dragState.currentX = pt.x;
    this.dragState.currentY = pt.y;

    const dist = Math.hypot(pt.x - this.dragState.startX, pt.y - this.dragState.startY);
    if (!this.dragState.isDragging && dist > DRAG_THRESHOLD_PX) {
      this.dragState.isDragging = true;
      // Hide source berry while floating in drag layer
      const srcEl = this.stage.querySelector(`[data-berry-id="${this.dragState.berryId}"]`);
      if (srcEl) srcEl.classList.add('is-dragging-source');
      this.dragLayerEl.hidden = false;
      this.stage.classList.add('is-dragging-berry');
      // If dragging out of a bowl, play the neutral wooden toc on pickup
      if (this.dragState.sourceZone === 'bowl') {
        playBerryToc();
      }
    }

    if (this.dragState.isDragging) {
      // §4: Berry floats 24px ABOVE the finger so the child's hand NEVER hides it!
      const visualX = Math.max(48, Math.min(STAGE_W - 48, pt.x));
      const visualY = Math.max(48, Math.min(STAGE_H - 48, pt.y - DRAG_FINGER_OFFSET_Y));
      this.dragLayerEl.style.left = `${visualX}px`;
      this.dragLayerEl.style.top = `${visualY}px`;
    }
  }

  _onWindowPointerUp(e) {
    if (!this.dragState || e.pointerId !== this.activePointerId) return;

    const drag = this.dragState;
    this.activePointerId = null;
    this.dragState = null;
    this.dragLayerEl.hidden = true;
    this.stage.classList.remove('is-dragging-berry');

    if (!this.round || this.round.closed) return;

    if (drag.isDragging) {
      const pt = this._clientToStage(e.clientX, e.clientY);
      const visualPt = { x: pt.x, y: pt.y - DRAG_FINGER_OFFSET_Y };

      // §13: Dropping onto the branch is strictly refused (branch is source only -> silent return!)
      if (visualPt.y < 165 && pt.y < 175) {
        this._renderRound();
        return;
      }

      const dropHalfW = this.activeHelpTier === 16 || this.activeHelpTier === 24 ? 102 : 84;
      const dropHalfH = this.activeHelpTier === 16 || this.activeHelpTier === 24 ? 72 : 64;

      // Test Bowls (prefer visual berry position, fallback to pointer tip)
      let targetBowl = this._findBowlAt(visualPt, dropHalfW, dropHalfH);
      if (targetBowl === -1) targetBowl = this._findBowlAt(pt, dropHalfW, dropHalfH);

      if (targetBowl !== -1) {
        if (drag.sourceZone === 'bowl' && drag.sourceBowlIdx === targetBowl) {
          // Dropped back on its own bowl -> silent return
          this._renderRound();
          return;
        }
        this._placeBerryInBowl(drag.berryId, targetBowl);
        return;
      }

      // Test Cart Basket ("moins")
      const basketR = this.activeHelpTier === 16 || this.activeHelpTier === 24 ? 114 : 96;
      if (this._isPointInBasket(visualPt, basketR) || this._isPointInBasket(pt, basketR)) {
        const res = moveBerryToBasket(this.round, drag.berryId);
        if (res.moved) {
          playBerryToc();
          this._afterMove();
          return;
        }
      }

      // §13: Drop outside valid targets -> returns silently to origin (no sound, no shake!)
      this._renderRound();
      return;
    }

    // Short TAP release (dist <= 10px)
    if (!this._passDoubleTapGuard()) {
      this._renderRound();
      return;
    }

    if (drag.sourceZone === 'branch') {
      // Toggle selected branch berry (for 1-tap fallback onto any bowl or basket!)
      if (this.round.selectedBerryId === drag.berryId) {
        this.round.selectedBerryId = null;
      } else {
        this.round.selectedBerryId = drag.berryId;
      }
      this._renderRound();
    } else if (drag.sourceZone === 'bowl') {
      // §5 Step 3: Tap on a berry inside a bowl -> moves cleanly to cart basket ("moins"!)
      const res = moveBerryToBasket(this.round, drag.berryId);
      if (res.moved) {
        playBerryToc();
        this._afterMove();
      } else {
        this._renderRound();
      }
    }
  }

  _onWindowPointerCancel(e) {
    if (this.activePointerId !== null && e.pointerId === this.activePointerId) {
      this._cancelActiveDrag();
      this._renderRound();
    }
  }

  _cancelActiveDrag() {
    this.activePointerId = null;
    this.dragState = null;
    if (this.dragLayerEl) this.dragLayerEl.hidden = true;
    if (this.stage) this.stage.classList.remove('is-dragging-berry');
  }

  _passDoubleTapGuard() {
    const now = performance.now();
    if (now - this.lastActionMs < DOUBLE_TAP_GUARD_MS) return false;
    this.lastActionMs = now;
    return true;
  }

  // =========================================================================
  // MOVE EXECUTION, EAR PERK, UNCLOSED SPOON & SOLVED FLAIRAGE
  // =========================================================================
  _placeBerryInBowl(berryId, bowlIdx) {
    const res = moveBerryToBowl(this.round, berryId, bowlIdx);
    if (!res.moved) {
      this._renderRound();
      return;
    }

    playBerryToc();
    this._afterMove(res.firstContactForBowl ? bowlIdx : -1);
  }

  _afterMove(firstContactBowlIdx = -1) {
    this._resetProgressIdle();
    this._renderRound();

    // §4 & §10: First contact of a bowl perks that hedgehog's ear ONCE (acknowledgment, never verdict!)
    if (firstContactBowlIdx >= 0) {
      const hog = this.bowlsLayerEl.querySelector(`[data-hedgehog-idx="${firstContactBowlIdx}"]`);
      if (hog) {
        hog.classList.add('is-ear-perked');
        this._schedule(() => hog.classList.remove('is-ear-perked'), 700);
      }
    }

    const { isSolved, isUnclosed } = evaluateRound(this.round);

    // §5 Step 5 & §7: Branch empty + wrong bowl -> static lifted wooden spoon, COMPLETE SILENCE!
    this.stage.classList.toggle('is-unclosed', isUnclosed);

    if (isSolved) {
      this._enterSolvedFlairage();
    }
  }

  _enterSolvedFlairage() {
    this.round.closed = true;
    this.phase = 'flairage';
    this.shell.dataset.phase = 'flairage';
    this.stage.classList.remove('is-unclosed', 'help-t1', 'help-t2', 'help-t3');
    this.stage.classList.add('is-solved');

    if (this.helpTickInterval) {
      clearInterval(this.helpTickInterval);
      this.helpTickInterval = null;
    }

    // Record stamp in the 36-slot Cabane (solid border if unassisted, dashed if any help tier triggered)
    recordTemplateStamp(this.progress, this.round.template.id, this.round.helpTier);

    // §5 Step 4 & §9: Lids settle on every bowl + 3-note bell chime
    playRoundBell();

    const lidWait = isReducedMotion() ? 220 : LID_PAUSE_MS;
    this._schedule(() => {
      if (!this.isRunning || this.phase !== 'flairage') return;
      this._startFlairageSequence();
    }, lidWait);
  }

  _startFlairageSequence() {
    this.stage.classList.add('is-flairage');
    const bowlCount = this.round.template.targets.length;
    const hogs = Array.from(this.bowlsLayerEl.querySelectorAll('.pic-hedgehog'));
    const totalMs = isReducedMotion() ? 1800 : FLAIRAGE_MS;
    this.flairageRemainingMs = totalMs;

    // Hedgehogs take turns leaning in to sniff their covered bowls!
    const stepMs = Math.floor(totalMs / (bowlCount + 0.6));
    hogs.forEach((hog, i) => {
      const t = setTimeout(() => {
        if (!this.isRunning || this.phase !== 'flairage') return;
        hogs.forEach((h) => h.classList.remove('is-sniffing'));
        hog.classList.add('is-sniffing');
        playHedgehogSniff();
      }, i * stepMs);
      this.flairageSniffTimers.push(t);
    });

    this._scheduleFlairageFinish(totalMs);
  }

  _scheduleFlairageFinish(ms) {
    if (this.flairageEndTimeout) clearTimeout(this.flairageEndTimeout);
    this.flairageStartMs = performance.now();
    this.flairageRemainingMs = ms;

    this.flairageEndTimeout = setTimeout(() => {
      this.flairageEndTimeout = null;
      if (!this.isRunning || this.phase !== 'flairage') return;
      if (this.timeUpFlag) {
        this.round = null;
        this.onTimeUpReached();
        return;
      }
      this._loadNextTemplate();
    }, ms);
  }

  /**
   * §5 Step 6: Interactive "moment gratuit" — tapping the wooden table during Flairage
   * triggers a soft joyful hedgehog giggle & gently accelerates into the next round!
   */
  _handleFlairageTableTap() {
    if (!this._passDoubleTapGuard()) return;
    playHedgehogGiggle();

    const hogs = this.bowlsLayerEl.querySelectorAll('.pic-hedgehog');
    hogs.forEach((h) => {
      h.classList.remove('is-giggling');
      void h.offsetWidth;
      h.classList.add('is-giggling');
    });

    if (this.flairageEndTimeout && this.flairageStartMs) {
      const elapsed = performance.now() - this.flairageStartMs;
      const rem = Math.max(0, this.flairageRemainingMs - elapsed);
      const spedUp = Math.max(550, rem - 950);
      this._scheduleFlairageFinish(spedUp);
    }
  }

  // =========================================================================
  // 36-SLOT CABANE CONSULTATION MODAL (Pure Visual, Zero Text)
  // =========================================================================
  _openCabane() {
    this.cabaneOpen = true;
    this.progress = loadPicProgress();
    this.cabaneGrid.innerHTML = TEMPLATES.slice(0, TOTAL_TEMPLATES)
      .map((tpl) => {
        const stamp = this.progress.stamps[tpl.id] || null;
        return `
          <div class="pic-cabane-slot ${stamp ? (stamp.assisted ? 'is-assisted' : 'is-solid') : 'is-empty'}" data-slot-id="${tpl.id}">
            ${renderCabaneStampSVG(stamp)}
          </div>
        `;
      })
      .join('');
    this.cabaneOverlay.hidden = false;
  }

  _closeCabane() {
    this.cabaneOpen = false;
    if (this.cabaneOverlay) this.cabaneOverlay.hidden = true;
    this.lastTickMs = performance.now();
  }
}
