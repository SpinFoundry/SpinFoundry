/**
 * MODULE 2 — "Les Lettres Rugueuses" (Son + Geste + Reconnaissance · 3 ans ½)
 * Faithful to Montessori & Céline Alvarez's 3-period lesson:
 *  - Mode 1 (✋ Tracer): Tactile sandpaper board in exact Céline Alvarez colors
 *    (Rouge = voyelle, Bleu = consonne, Vert = digramme). Tracing with a finger follows
 *    glowing guide dots with soft marimba sparkles and pronounces the PURE PHONEME SOUND!
 *  - Mode 2 (👂 Trouver): 2, 3, or 4 colored wooden tiles — "Montre-moi le son..."
 *    with automatic adaptive difficulty (2 -> 3 -> 4 and step-down if struggling).
 */

import { SOUNDS, COLOR_ROLES, getWordVisual, renderColoredWordHTML } from './curriculum.js';
import { createAdaptiveTracker, recordOutcome, buildRugueuseRound } from './alvarez-engine.js';
import {
  unlockAudio,
  speakWord,
  speakPhrase,
  speakPhoneme,
  stopSpeaking,
  playWoodClick,
  playSandSparkle,
  playSoftOops,
  playWinChime
} from './speech.js';

export class ModuleRugueuses {
  constructor(mountEl, celebrations, ctx) {
    this.mount = mountEl;
    this.celebrations = celebrations;
    this.ctx = ctx;

    this.subMode = 'trace'; // 'trace' | 'find'
    this.tracker = createAdaptiveTracker({
      level: 1,
      minLevel: 1,
      maxLevel: 3,
      autoDifficulty: ctx.getStore().autoDifficulty
    });

    this.round = null;
    this.lastSoundId = null;
    this.locked = false;
    this.celebrationCount = 0;
    this.timers = new Set();

    // Tracing state
    this.canvas = null;
    this.c2d = null;
    this.isDrawing = false;
    this.checkpoints = [];
    this.tracedDone = false;
    this.sparkleTick = 0;
    this._onResize = () => {
      if (this.subMode === 'trace' && this.round && !this.tracedDone) {
        this._setupTraceCanvas(this.round.target);
      }
    };
  }

  start() {
    this.tracker.autoDifficulty = this.ctx.getStore().autoDifficulty;
    window.addEventListener('resize', this._onResize);
    this._renderShell();
    this._nextRound();
  }

  stop() {
    this._clearTimers();
    window.removeEventListener('resize', this._onResize);
    stopSpeaking();
    this.celebrations.clear();
  }

  setAutoDifficulty(enabled) {
    this.tracker.autoDifficulty = Boolean(enabled);
  }

  refreshBaskets() {
    this._clearTimers();
    this._nextRound();
  }

  _schedule(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
  }

  _clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers.clear();
  }

  _renderShell() {
    this.mount.innerHTML = `
      <div class="mod-shell mod-rugueuses">
        <div class="mod-hud">
          <div class="mod-hud-left">
            <button type="button" class="wood-btn wood-btn-home" id="m2HomeBtn" aria-label="Retour à l'atelier">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5"/>
                <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-5.5h3V21h4a1 1 0 0 0 1-1V9.5"/>
              </svg>
            </button>
            <div class="star-pill" id="m2StarPill">
              <span class="star-glyph" aria-hidden="true">★</span>
              <span id="m2StarCount">${this.ctx.getStore().stars}</span>
            </div>
          </div>

          <div class="submode-tabs" role="tablist" aria-label="Activité des lettres">
            <button type="button" class="submode-tab is-active" data-sub="trace" role="tab" aria-selected="true">✋ Tracer</button>
            <button type="button" class="submode-tab" data-sub="find" role="tab" aria-selected="false">👂 Trouver</button>
          </div>

          <div class="mod-hud-right">
            <button type="button" class="wood-btn wood-btn-ear" id="m2ReplayBtn" aria-label="Réécouter le son">
              <span>👂</span>
            </button>
          </div>
        </div>

        <div class="rug-stage" id="m2Stage"></div>
      </div>
    `;

    this.mount.querySelector('#m2HomeBtn').addEventListener('click', () => {
      this.stop();
      this.ctx.onBack();
    });

    this.stageEl = this.mount.querySelector('#m2Stage');
    this.starCountEl = this.mount.querySelector('#m2StarCount');
    this.starPill = this.mount.querySelector('#m2StarPill');

    this.mount.querySelector('#m2ReplayBtn').addEventListener('click', () => {
      unlockAudio();
      this._speakCurrentPrompt();
    });

    this.mount.querySelectorAll('.submode-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        unlockAudio();
        playWoodClick(1);
        this.subMode = tab.dataset.sub;
        this.mount.querySelectorAll('.submode-tab').forEach((t) => {
          const active = t.dataset.sub === this.subMode;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        this._nextRound();
      });
    });
  }

  _nextRound() {
    this._clearTimers();
    this.locked = false;

    const store = this.ctx.getStore();
    this.round = buildRugueuseRound(store.enabledBaskets, this.tracker.level, this.lastSoundId);
    this.lastSoundId = this.round.target.id;

    if (this.subMode === 'trace') {
      this._renderTraceView();
    } else {
      this._renderFindView();
    }

    this._schedule(() => this._speakCurrentPrompt(), 280);
  }

  async _speakCurrentPrompt() {
    if (!this.round) return;
    if (this.subMode === 'trace') {
      await speakPhoneme(this.round.target.id, { interrupt: true });
      await speakPhrase('comme', 'Comme dans', { rate: 0.92, interrupt: false });
      await speakWord(this.round.exampleWord.id, this.round.exampleWord.spoken, { rate: 0.88, interrupt: false });
    } else {
      await speakPhrase('touche', 'Touche le son', { rate: 0.92, interrupt: true });
      await speakPhoneme(this.round.target.id, { interrupt: false });
    }
  }

  // =========================================================================
  // SUB-MODE 1: TACTILE SANDPAPER LETTER TRACING (Lettre Rugueuse)
  // =========================================================================
  _renderTraceView() {
    const s = this.round.target;
    const roleMeta = COLOR_ROLES[s.role];
    const ex = this.round.exampleWord;
    const vis = getWordVisual(ex.icon);

    this.stageEl.innerHTML = `
      <div class="trace-layout">
        <div class="sand-board role-board-${s.role}" id="sandBoard">
          <span class="role-tag role-bg-${s.role}">${roleMeta.label}</span>
          <canvas id="traceCanvas" class="trace-canvas"></canvas>
          <button type="button" class="board-sound-btn" id="boardSoundBtn" aria-label="Écouter le son">🔊</button>
        </div>

        <div class="trace-side">
          <button type="button" class="example-card" id="traceExampleBtn" aria-label="${ex.word}">
            <span class="example-medallion" style="background:${vis.bg}">
              <span class="example-emoji">${vis.emoji}</span>
            </span>
            <span class="example-word">${renderColoredWordHTML(ex.tokens)}</span>
          </button>

          <div class="trace-actions">
            <button type="button" class="wood-btn wood-btn-soft" id="traceClearBtn" aria-label="Effacer le tracé">↺</button>
            <button type="button" class="wood-btn wood-btn-next" id="traceNextBtn">Suivant →</button>
          </div>
        </div>
      </div>
    `;

    this.mount.querySelector('#boardSoundBtn').addEventListener('click', () => {
      unlockAudio();
      speakPhoneme(s.id, { interrupt: true });
    });

    this.mount.querySelector('#traceExampleBtn').addEventListener('click', () => {
      unlockAudio();
      playWoodClick(0);
      this._speakCurrentPrompt();
    });

    this.mount.querySelector('#traceClearBtn').addEventListener('click', () => {
      unlockAudio();
      playWoodClick(-2);
      this._setupTraceCanvas(s);
    });

    this.mount.querySelector('#traceNextBtn').addEventListener('click', () => {
      unlockAudio();
      playWoodClick(2);
      this._nextRound();
    });

    this._setupTraceCanvas(s);
  }

  _setupTraceCanvas(soundObj) {
    this.canvas = this.mount.querySelector('#traceCanvas');
    if (!this.canvas) return;
    this.c2d = this.canvas.getContext('2d');
    this.tracedDone = false;
    this.isDrawing = false;

    this.canvas.style.width = '';
    this.canvas.style.height = '';
    const boardEl = this.mount.querySelector('#sandBoard');
    const rect = this.canvas.getBoundingClientRect();
    const boardRect = boardEl ? boardEl.getBoundingClientRect() : rect;
    const rawMin = Math.min(rect.width || boardRect.width || 0, rect.height || boardRect.height || 0);
    if (rawMin < 60) {
      requestAnimationFrame(() => {
        if (this.subMode === 'trace' && this.round && this.round.target.id === soundObj.id) {
          this._setupTraceCanvas(soundObj);
        }
      });
      return;
    }
    const size = Math.max(110, Math.round(rawMin));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.width = `${size}px`;
    this.canvas.style.height = `${size}px`;
    this.canvas.width = Math.round(size * dpr);
    this.canvas.height = Math.round(size * dpr);
    this.c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.traceSize = size;

    // Sample checkpoints along each stroke so toddler tracing feels generous & forgiving!
    this.checkpoints = [];
    soundObj.strokes.forEach((stroke) => {
      for (let i = 0; i < stroke.length - 1; i++) {
        const [x1, y1] = stroke[i];
        const [x2, y2] = stroke[i + 1];
        const segSteps = 5;
        for (let k = 0; k <= segSteps; k++) {
          const t = k / segSteps;
          this.checkpoints.push({
            x: ((x1 + (x2 - x1) * t) / 100) * size,
            y: ((y1 + (y2 - y1) * t) / 100) * size,
            hit: false
          });
        }
      }
    });

    this._drawGuide(soundObj);

    const getPt = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * size,
        y: ((e.clientY - r.top) / r.height) * size
      };
    };

    const handleMove = (e) => {
      if (!this.isDrawing || this.tracedDone) return;
      e.preventDefault();
      const pt = getPt(e);
      const roleColor = COLOR_ROLES[soundObj.role].hex;

      // Paint tactile sand stroke
      const ctx = this.c2d;
      ctx.fillStyle = roleColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(10, size * 0.055), 0, Math.PI * 2);
      ctx.fill();

      // Generous hit radius for a 3-year-old finger
      const hitRad = Math.max(24, size * 0.14);
      let newlyHit = 0;
      for (const cp of this.checkpoints) {
        if (cp.hit) continue;
        const dx = pt.x - cp.x;
        const dy = pt.y - cp.y;
        if (dx * dx + dy * dy <= hitRad * hitRad) {
          cp.hit = true;
          newlyHit += 1;
        }
      }

      if (newlyHit > 0) {
        this.sparkleTick += 1;
        if (this.sparkleTick % 2 === 0) {
          playSandSparkle(this.sparkleTick);
        }
      }

      const hitCount = this.checkpoints.filter((c) => c.hit).length;
      if (this.checkpoints.length > 0 && hitCount / this.checkpoints.length >= 0.72) {
        this._completeTrace(soundObj);
      }
    };

    this.canvas.onpointerdown = (e) => {
      e.preventDefault();
      unlockAudio();
      this.isDrawing = true;
      if (this.canvas.setPointerCapture) {
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      handleMove(e);
    };
    this.canvas.onpointermove = handleMove;
    this.canvas.onpointerup = () => { this.isDrawing = false; };
    this.canvas.onpointercancel = () => { this.isDrawing = false; };
  }

  _drawGuide(soundObj) {
    const ctx = this.c2d;
    const size = this.traceSize;
    const roleMeta = COLOR_ROLES[soundObj.role];
    ctx.clearRect(0, 0, size, size);

    // Wide faint guide letter groove (sandpaper texture feel)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = roleMeta.hex + '28';
    ctx.lineWidth = Math.max(22, size * 0.125);

    soundObj.strokes.forEach((stroke) => {
      ctx.beginPath();
      stroke.forEach(([px, py], i) => {
        const x = (px / 100) * size;
        const y = (py / 100) * size;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    });

    // Crisp dashed center guide line
    ctx.save();
    ctx.setLineDash([7, 9]);
    ctx.strokeStyle = roleMeta.hex + '88';
    ctx.lineWidth = 3;
    soundObj.strokes.forEach((stroke) => {
      ctx.beginPath();
      stroke.forEach(([px, py], i) => {
        const x = (px / 100) * size;
        const y = (py / 100) * size;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    });
    ctx.restore();

    // Starting bright green dot on stroke 1 so the child sees where to put their finger!
    const start = soundObj.strokes[0]?.[0];
    if (start) {
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc((start[0] / 100) * size, (start[1] / 100) * size, Math.max(9, size * 0.048), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  async _completeTrace(soundObj) {
    this.tracedDone = true;
    this.isDrawing = false;

    // Redraw crisp finished letter in full vibrant Céline Alvarez color!
    const ctx = this.c2d;
    const size = this.traceSize;
    ctx.clearRect(0, 0, size, size);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = COLOR_ROLES[soundObj.role].hex;
    ctx.lineWidth = Math.max(22, size * 0.12);
    soundObj.strokes.forEach((stroke) => {
      ctx.beginPath();
      stroke.forEach(([px, py], i) => {
        const x = (px / 100) * size;
        const y = (py / 100) * size;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    });

    const stars = this.ctx.addStar();
    this.starCountEl.textContent = String(stars);
    this.starPill.classList.remove('star-pop');
    void this.starPill.offsetWidth;
    this.starPill.classList.add('star-pop');

    const rect = this.canvas.getBoundingClientRect();
    this.celebrations.burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, COLOR_ROLES[soundObj.role].hex, 22);
    playWinChime(false);
    await speakPhoneme(soundObj.id, { interrupt: true });
    await speakPhrase('bravo', 'Bravo !', { rate: 0.94, interrupt: false });
    await speakWord(this.round.exampleWord.id, this.round.exampleWord.spoken, { rate: 0.9, interrupt: false });
  }

  // =========================================================================
  // SUB-MODE 2: "MONTRE-MOI LE SON..." (2nd Period Montessori Recognition)
  // =========================================================================
  _renderFindView() {
    this.stageEl.innerHTML = `
      <div class="find-layout">
        <div class="find-tiles" id="findTiles" data-count="${this.round.choices.length}">
          ${this.round.choices
            .map(
              (s) => `
              <button type="button" class="letter-tile role-tile-${s.role}" data-sound-id="${s.id}" aria-label="Son ${s.grapheme}">
                <span class="tile-glyph">${s.grapheme}</span>
              </button>
            `
            )
            .join('')}
        </div>
        <div class="find-feedback" id="findFeedback">
          <span>Écoute et touche la bonne lettre</span>
        </div>
      </div>
    `;

    this.stageEl.querySelectorAll('.letter-tile').forEach((btn) => {
      btn.addEventListener('click', () => this._onTileTap(btn.dataset.soundId, btn));
    });
  }

  async _onTileTap(soundId, btnEl) {
    if (this.locked || !this.round) return;
    unlockAudio();

    if (soundId === this.round.target.id) {
      this.locked = true;
      const res = recordOutcome(this.tracker, true);
      const stars = this.ctx.addStar();
      this.starCountEl.textContent = String(stars);
      this.starPill.classList.remove('star-pop');
      void this.starPill.offsetWidth;
      this.starPill.classList.add('star-pop');

      btnEl.classList.add('is-correct');
      const rect = btnEl.getBoundingClientRect();
      this.celebrations.burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, COLOR_ROLES[this.round.target.role].hex, 18);

      const ex = this.round.exampleWord;
      const vis = getWordVisual(ex.icon);
      const fb = this.stageEl.querySelector('#findFeedback');
      if (fb) {
        fb.innerHTML = `
          <span class="fb-chip">
            <span>${vis.emoji}</span>
            <span class="reveal-word">${renderColoredWordHTML(ex.tokens)}</span>
          </span>
        `;
      }

      playWinChime(res.leveledUp);
      const dur = this.celebrations.celebrate(this.celebrationCount++);
      await speakPhoneme(soundId, { interrupt: true });
      await speakPhrase('bravo', 'Bravo !', { rate: 0.94, interrupt: false });
      await speakWord(ex.id, ex.spoken, { rate: 0.9, interrupt: false });

      this._schedule(() => this._nextRound(), Math.max(1200, dur - 450));
    } else {
      const res = recordOutcome(this.tracker, false);
      playSoftOops();
      btnEl.classList.remove('is-oops');
      void btnEl.offsetWidth;
      btnEl.classList.add('is-oops');

      await speakPhrase('cest', 'Ça, c’est', { rate: 0.9, interrupt: true });
      await speakPhoneme(soundId, { interrupt: false });
      await speakPhrase('ecoute', 'Écoute encore !', { rate: 0.92, interrupt: false });
      await speakPhoneme(this.round.target.id, { interrupt: false });

      if (res.leveledDown) {
        this._schedule(() => this._nextRound(), 700);
      }
    }
  }
}
