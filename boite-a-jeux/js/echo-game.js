/**
 * La Boîte à Jeux — Écho Musical Game Controller
 * A warm, tactile, visual & sonic "Jacques a dit" built for a 3-year-old.
 * Features:
 *  - Milo the musical bear mascot (looks toward the playing instrument, listens, cheers, wiggles)
 *  - 3 huge expressive custom SVG instruments: BOOM (bass drum), TCHAK (mid drum), DING (golden bell)
 *  - Visual sequence pearl bar (no numbers needed to understand length!)
 *  - Gentle auto-replay on oops + soft hint shimmer if toddler pauses > 9s
 *  - 6 funny victory celebrations with interactive poppable bubbles & balloons
 */

import {
  playInstrument,
  playGentleOops,
  playLevelDownCue,
  playTurnCue,
  playCelebration,
  unlockAudio
} from './audio.js';
import {
  INSTRUMENT_META,
  createEchoState,
  startNextRound,
  submitTap,
  setManualLevel
} from './echo-engine.js';

const KEY_TO_INSTRUMENT = {
  '1': 'boom',
  a: 'boom',
  q: 'boom',
  arrowleft: 'boom',
  '2': 'tchak',
  s: 'tchak',
  arrowdown: 'tchak',
  arrowup: 'tchak',
  '3': 'ding',
  d: 'ding',
  arrowright: 'ding'
};

function renderMascotSVG() {
  return `
    <svg class="milo-svg" viewBox="0 0 140 120" aria-hidden="true">
      <!-- Ears -->
      <g class="milo-ear milo-ear-l">
        <circle cx="36" cy="30" r="18" fill="#C4824E" stroke="#3D2616" stroke-width="4"/>
        <circle cx="36" cy="30" r="9" fill="#F4B6A1"/>
      </g>
      <g class="milo-ear milo-ear-r">
        <circle cx="104" cy="30" r="18" fill="#C4824E" stroke="#3D2616" stroke-width="4"/>
        <circle cx="104" cy="30" r="9" fill="#F4B6A1"/>
      </g>

      <!-- Head -->
      <ellipse cx="70" cy="64" rx="46" ry="42" fill="#D9945E" stroke="#3D2616" stroke-width="4"/>

      <!-- Cute top tuft -->
      <path d="M62 23 Q70 11 78 23" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>

      <!-- Rosy cheeks -->
      <ellipse cx="42" cy="72" rx="9" ry="6" fill="#F88B8B" opacity="0.65"/>
      <ellipse cx="98" cy="72" rx="9" ry="6" fill="#F88B8B" opacity="0.65"/>

      <!-- Snout -->
      <ellipse cx="70" cy="76" rx="20" ry="15" fill="#FDE6C4"/>
      <ellipse cx="70" cy="70" rx="7" ry="5" fill="#3D2616"/>

      <!-- Eyes (track left / center / right!) -->
      <g class="milo-eyes">
        <circle cx="51" cy="56" r="8" fill="#FFFFFF"/>
        <circle cx="89" cy="56" r="8" fill="#FFFFFF"/>
        <g class="milo-pupils">
          <circle cx="51" cy="56" r="4.5" fill="#2B2118"/>
          <circle cx="53" cy="54" r="1.6" fill="#FFFFFF"/>
          <circle cx="89" cy="56" r="4.5" fill="#2B2118"/>
          <circle cx="91" cy="54" r="1.6" fill="#FFFFFF"/>
        </g>
      </g>

      <!-- Happy squinted eyes for celebration -->
      <g class="milo-eyes-happy">
        <path d="M43 57 Q51 47 59 57" fill="none" stroke="#2B2118" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M81 57 Q89 47 97 57" fill="none" stroke="#2B2118" stroke-width="4.2" stroke-linecap="round"/>
      </g>

      <!-- Mouth expressions -->
      <path class="milo-mouth-smile" d="M60 80 Q70 90 80 80" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
      <path class="milo-mouth-cheer" d="M57 78 Q70 96 83 78 Z" fill="#EF4444" stroke="#3D2616" stroke-width="3.5" stroke-linejoin="round"/>
      <ellipse class="milo-mouth-listen" cx="70" cy="82" rx="5" ry="6" fill="#3D2616"/>
      <path class="milo-mouth-oops" d="M62 84 Q70 79 78 84" fill="none" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>

      <!-- Little musical paws -->
      <g class="milo-paws">
        <ellipse class="milo-paw-l" cx="22" cy="88" rx="12" ry="10" fill="#D9945E" stroke="#3D2616" stroke-width="3.8"/>
        <ellipse class="milo-paw-r" cx="118" cy="88" rx="12" ry="10" fill="#D9945E" stroke="#3D2616" stroke-width="3.8"/>
      </g>

      <!-- Cute conductor red bow-tie -->
      <path d="M55 103 L70 108 L55 113 Z M85 103 L70 108 L85 113 Z" fill="#EF4444" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
      <circle cx="70" cy="108" r="4.5" fill="#FACC15" stroke="#3D2616" stroke-width="2.6"/>

      <!-- Listening sound waves near ear -->
      <g class="milo-listen-waves">
        <path d="M124 22 Q132 30 124 38" fill="none" stroke="#F59E0B" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M131 16 Q141 30 131 44" fill="none" stroke="#F59E0B" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
      </g>
    </svg>
  `;
}

function renderBoomSVG() {
  return `
    <svg class="inst-svg" viewBox="0 0 180 170" aria-hidden="true">
      <!-- Sound ripple rings (animated on play) -->
      <circle class="inst-ring" cx="90" cy="88" r="76" fill="none" stroke="#F25C43" stroke-width="5" opacity="0"/>

      <!-- Big round bass drum shell -->
      <ellipse cx="90" cy="120" rx="64" ry="30" fill="#B93823" stroke="#3D2616" stroke-width="4.5"/>
      <rect x="26" y="72" width="128" height="48" fill="#E34B32" stroke="#3D2616" stroke-width="4.5"/>
      <!-- Zigzag rope lacing -->
      <path d="M30 82 L46 116 L64 82 L82 116 L98 82 L116 116 L134 82 L150 116"
            fill="none" stroke="#FDE68A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Warm wooden rim & cream drumhead -->
      <ellipse cx="90" cy="72" rx="66" ry="32" fill="#FDE8C8" stroke="#3D2616" stroke-width="4.5"/>
      <ellipse cx="90" cy="72" rx="54" ry="24" fill="#FFF8EB" stroke="#F3C98B" stroke-width="3"/>

      <!-- Cute drum face (idle vs happy laugh on hit!) -->
      <g class="inst-face-idle">
        <circle cx="72" cy="71" r="4.6" fill="#3D2616"/>
        <circle cx="73.5" cy="69.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="108" cy="71" r="4.6" fill="#3D2616"/>
        <circle cx="109.5" cy="69.5" r="1.5" fill="#FFFFFF"/>
        <ellipse cx="62" cy="76" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.8"/>
        <ellipse cx="118" cy="76" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.8"/>
        <path d="M82 76 Q90 83 98 76" fill="none" stroke="#3D2616" stroke-width="3.4" stroke-linecap="round"/>
      </g>
      <g class="inst-face-happy">
        <path d="M66 72 Q72 64 78 72" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
        <path d="M102 72 Q108 64 114 72" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
        <ellipse cx="61" cy="76" rx="6" ry="3.5" fill="#FB7185" opacity="0.85"/>
        <ellipse cx="119" cy="76" rx="6" ry="3.5" fill="#FB7185" opacity="0.85"/>
        <path d="M80 74 Q90 87 100 74 Z" fill="#EF4444" stroke="#3D2616" stroke-width="2.8" stroke-linejoin="round"/>
      </g>

      <!-- Soft felt mallet bouncing on impact -->
      <g class="boom-mallet">
        <line x1="142" y1="22" x2="104" y2="54" stroke="#92400E" stroke-width="6.5" stroke-linecap="round"/>
        <circle cx="100" cy="57" r="11" fill="#FACC15" stroke="#3D2616" stroke-width="3.5"/>
      </g>
    </svg>
  `;
}

function renderTchakSVG() {
  return `
    <svg class="inst-svg" viewBox="0 0 180 170" aria-hidden="true">
      <!-- Crisp comic starburst sparks (animated on play) -->
      <g class="tchak-sparks">
        <path d="M26 42 L38 52 M154 42 L142 52 M90 14 L90 28 M22 92 L35 90 M158 92 L145 90"
              stroke="#38BDF8" stroke-width="5.5" stroke-linecap="round"/>
      </g>

      <!-- Snappy snare/tom drum body -->
      <ellipse cx="90" cy="116" rx="55" ry="23" fill="#0369A1" stroke="#1E293B" stroke-width="4.5"/>
      <rect x="35" y="76" width="110" height="40" fill="#0EA5E9" stroke="#1E293B" stroke-width="4.5"/>

      <!-- Fun geometric stripe & stars -->
      <rect x="37" y="91" width="106" height="12" fill="#38BDF8"/>
      <circle cx="56" cy="97" r="4.5" fill="#FDE047"/>
      <circle cx="90" cy="97" r="5" fill="#FDE047"/>
      <circle cx="124" cy="97" r="4.5" fill="#FDE047"/>

      <!-- Drumhead -->
      <ellipse cx="90" cy="76" rx="57" ry="25" fill="#E0F2FE" stroke="#1E293B" stroke-width="4.5"/>
      <ellipse cx="90" cy="76" rx="46" ry="18" fill="#FFFFFF" stroke="#7DD3FC" stroke-width="2.5"/>

      <!-- Energetic cute face (idle vs happy laugh on hit!) -->
      <g class="inst-face-idle">
        <circle cx="74" cy="74" r="4.4" fill="#1E293B"/>
        <circle cx="75.4" cy="72.6" r="1.4" fill="#FFFFFF"/>
        <circle cx="106" cy="74" r="4.4" fill="#1E293B"/>
        <circle cx="107.4" cy="72.6" r="1.4" fill="#FFFFFF"/>
        <ellipse cx="64" cy="79" rx="5" ry="3" fill="#F9A8D4" opacity="0.8"/>
        <ellipse cx="116" cy="79" rx="5" ry="3" fill="#F9A8D4" opacity="0.8"/>
        <path d="M83 79 Q90 85 97 79" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
      </g>
      <g class="inst-face-happy">
        <path d="M68 75 Q74 68 80 75" fill="none" stroke="#1E293B" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M100 75 Q106 68 112 75" fill="none" stroke="#1E293B" stroke-width="3.6" stroke-linecap="round"/>
        <ellipse cx="63" cy="79" rx="5.5" ry="3.2" fill="#F472B6" opacity="0.85"/>
        <ellipse cx="117" cy="79" rx="5.5" ry="3.2" fill="#F472B6" opacity="0.85"/>
        <path d="M81 77 Q90 88 99 77 Z" fill="#EF4444" stroke="#1E293B" stroke-width="2.6" stroke-linejoin="round"/>
      </g>

      <!-- Twin wooden sticks -->
      <g class="tchak-sticks">
        <line x1="34" y1="26" x2="72" y2="56" stroke="#D97706" stroke-width="6" stroke-linecap="round"/>
        <circle cx="74" cy="58" r="5.5" fill="#FDE68A" stroke="#1E293B" stroke-width="2.5"/>
        <line x1="146" y1="26" x2="108" y2="56" stroke="#D97706" stroke-width="6" stroke-linecap="round"/>
        <circle cx="106" cy="58" r="5.5" fill="#FDE68A" stroke="#1E293B" stroke-width="2.5"/>
      </g>
    </svg>
  `;
}

function renderDingSVG() {
  return `
    <svg class="inst-svg" viewBox="0 0 180 170" aria-hidden="true">
      <!-- Sparkling chime rays (animated on play) -->
      <g class="ding-sparkles">
        <path d="M30 58 Q20 74 30 90" fill="none" stroke="#F59E0B" stroke-width="5" stroke-linecap="round"/>
        <path d="M150 58 Q160 74 150 90" fill="none" stroke="#F59E0B" stroke-width="5" stroke-linecap="round"/>
        <path d="M18 48 Q6 74 18 100" fill="none" stroke="#FBBF24" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
        <path d="M162 48 Q174 74 162 100" fill="none" stroke="#FBBF24" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
      </g>

      <!-- Swinging golden bell group -->
      <g class="ding-bell-body">
        <!-- Handle ring on top -->
        <circle cx="90" cy="30" r="12" fill="none" stroke="#B45309" stroke-width="6"/>

        <!-- Clapper peeking out underneath -->
        <circle class="ding-clapper" cx="90" cy="136" r="14" fill="#D97706" stroke="#3D2616" stroke-width="4"/>

        <!-- Bell dome -->
        <path d="M90 36
                 C58 36 46 66 43 96
                 C41 112 31 122 28 127
                 L152 127
                 C149 122 139 112 137 96
                 C134 66 122 36 90 36 Z"
              fill="#FBBF24" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>

        <!-- Glossy golden shine -->
        <path d="M64 56 Q57 76 54 102" fill="none" stroke="#FEF3C7" stroke-width="7" stroke-linecap="round" opacity="0.85"/>

        <!-- Cute bell bottom lip -->
        <ellipse cx="90" cy="127" rx="62" ry="10" fill="#F59E0B" stroke="#3D2616" stroke-width="4"/>

        <!-- Cute face (idle vs happy laugh on ring!) -->
        <g class="inst-face-idle">
          <circle cx="75" cy="88" r="4.6" fill="#3D2616"/>
          <circle cx="76.5" cy="86.5" r="1.5" fill="#FFFFFF"/>
          <circle cx="105" cy="88" r="4.6" fill="#3D2616"/>
          <circle cx="106.5" cy="86.5" r="1.5" fill="#FFFFFF"/>
          <ellipse cx="64" cy="95" rx="5.5" ry="3.2" fill="#FB7185" opacity="0.72"/>
          <ellipse cx="116" cy="95" rx="5.5" ry="3.2" fill="#FB7185" opacity="0.72"/>
          <path d="M82 95 Q90 103 98 95" fill="none" stroke="#3D2616" stroke-width="3.4" stroke-linecap="round"/>
        </g>
        <g class="inst-face-happy">
          <path d="M69 89 Q75 81 81 89" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
          <path d="M99 89 Q105 81 111 89" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
          <ellipse cx="63" cy="95" rx="6" ry="3.5" fill="#FB7185" opacity="0.85"/>
          <ellipse cx="117" cy="95" rx="6" ry="3.5" fill="#FB7185" opacity="0.85"/>
          <path d="M80 93 Q90 106 100 93 Z" fill="#EF4444" stroke="#3D2616" stroke-width="2.8" stroke-linejoin="round"/>
        </g>

        <!-- Little red bow on top -->
        <path d="M77 35 Q85 28 90 36 Q95 28 103 35 Q96 44 90 38 Q84 44 77 35 Z"
              fill="#EF4444" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
      </g>
    </svg>
  `;
}

export class EchoGameController {
  constructor(rootEl, celebrationStage, callbacks = {}) {
    this.root = rootEl;
    this.celebrations = celebrationStage;
    this.onStateChange = callbacks.onStateChange || (() => {});
    this.onBack = callbacks.onBack || (() => {});

    this.state = createEchoState();
    this.phase = 'idle'; // 'idle' | 'demo' | 'input' | 'oops' | 'celebrate'
    this.timers = new Set();
    this.lastTapMs = 0;
    this.destroyed = false;

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._render();
    this._bindEvents();
  }

  _render() {
    this.root.innerHTML = `
      <div class="echo-shell" data-phase="idle">
        <!-- Unified Landscape Top HUD: Home House + Stars | Milo + Cue + Pearls | Ear Replay -->
        <div class="echo-hud">
          <div class="echo-hud-left">
            <button type="button" class="toy-btn toy-btn-home" id="echoBackBtn" aria-label="Retour à la boîte à jeux">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5"/>
                <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-5.5h3V21h4a1 1 0 0 0 1-1V9.5"/>
              </svg>
            </button>

            <div class="echo-star-pill" id="echoStarPill" aria-live="polite" title="Étoiles gagnées">
              <span class="star-svg-icon" aria-hidden="true">★</span>
              <span class="star-count" id="echoStarCount">0</span>
            </div>
          </div>

          <div class="echo-mascot-zone">
            <button type="button" class="milo-button" id="miloBtn" aria-label="Milo l'ours — toucher pour réécouter" data-mood="idle" data-look="center">
              ${renderMascotSVG()}
            </button>

            <div class="echo-status-stack">
              <div class="echo-cue-pill" id="echoCuePill" aria-live="polite">
                <span class="cue-icon" id="echoCueIcon" aria-hidden="true">👂</span>
                <span class="cue-text" id="echoCueText">Écoute !</span>
              </div>

              <div class="pearl-bar" id="echoPearlBar" aria-label="Progression de la séquence"></div>
            </div>
          </div>

          <div class="echo-hud-right">
            <button type="button" class="toy-btn toy-btn-replay" id="echoReplayBtn" aria-label="Réécouter la séquence" title="Réécouter">
              <span class="replay-ear" aria-hidden="true">👂</span>
              <span class="replay-label">Écouter</span>
            </button>
          </div>
        </div>

        <!-- Friendly visual transition banner when switching to an easier sequence -->
        <div class="echo-shift-banner" id="echoShiftBanner" hidden aria-live="polite">
          <span class="shift-icon" aria-hidden="true">🔄</span>
          <div class="shift-body">
            <span class="shift-title">Nouvelle musique plus facile !</span>
            <div class="shift-pearls" id="echoShiftPearls" aria-hidden="true"></div>
          </div>
        </div>

        <!-- 3 Huge Side-by-Side Tactile Instruments -->
        <div class="instruments-stage" id="instrumentsStage">
          <button type="button" class="instrument-pad inst-boom" data-inst="boom" aria-label="Tambour grave Boom">
            <span class="inst-pop-label" aria-hidden="true">BOOM !</span>
            ${renderBoomSVG()}
            <span class="inst-name">BOOM</span>
          </button>

          <button type="button" class="instrument-pad inst-tchak" data-inst="tchak" aria-label="Tambour moyen Tchak">
            <span class="inst-pop-label" aria-hidden="true">TCHAK !</span>
            ${renderTchakSVG()}
            <span class="inst-name">TCHAK</span>
          </button>

          <button type="button" class="instrument-pad inst-ding" data-inst="ding" aria-label="Cloche Ding">
            <span class="inst-pop-label" aria-hidden="true">DING !</span>
            ${renderDingSVG()}
            <span class="inst-name">DING</span>
          </button>
        </div>
      </div>
    `;

    this.shell = this.root.querySelector('.echo-shell');
    this.backBtn = this.root.querySelector('#echoBackBtn');
    this.replayBtn = this.root.querySelector('#echoReplayBtn');
    this.starPill = this.root.querySelector('#echoStarPill');
    this.starCountEl = this.root.querySelector('#echoStarCount');
    this.miloBtn = this.root.querySelector('#miloBtn');
    this.cuePill = this.root.querySelector('#echoCuePill');
    this.cueIcon = this.root.querySelector('#echoCueIcon');
    this.cueText = this.root.querySelector('#echoCueText');
    this.pearlBar = this.root.querySelector('#echoPearlBar');
    this.shiftBanner = this.root.querySelector('#echoShiftBanner');
    this.shiftPearls = this.root.querySelector('#echoShiftPearls');
    this.padEls = {
      boom: this.root.querySelector('[data-inst="boom"]'),
      tchak: this.root.querySelector('[data-inst="tchak"]'),
      ding: this.root.querySelector('[data-inst="ding"]')
    };
  }

  _bindEvents() {
    this.backBtn.addEventListener('click', () => {
      this.stop();
      this.onBack();
    });

    const requestReplay = () => {
      unlockAudio();
      if (this.phase === 'input' || this.phase === 'idle') {
        this._playDemoSequence(this.state.sequence);
      }
    };

    this.replayBtn.addEventListener('click', requestReplay);
    this.miloBtn.addEventListener('click', requestReplay);

    Object.entries(this.padEls).forEach(([id, el]) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        unlockAudio();
        this._handleInstrumentTap(id, e);
      });
    });

    window.addEventListener('keydown', this._onKeyDown);
  }

  _handleKeyDown(e) {
    if (this.destroyed || !this.root.offsetParent) return;
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'r') {
      if (this.phase === 'input') {
        e.preventDefault();
        unlockAudio();
        this._playDemoSequence(this.state.sequence);
      }
      return;
    }
    const inst = KEY_TO_INSTRUMENT[key];
    if (inst) {
      e.preventDefault();
      unlockAudio();
      this._handleInstrumentTap(inst);
    }
  }

  hydrate(savedState) {
    this.state = createEchoState({
      level: savedState.level ?? 1,
      autoDifficulty: savedState.autoDifficulty ?? true,
      stars: savedState.stars ?? 0,
      bestLevel: savedState.bestLevel ?? 1,
      roundsCompleted: savedState.roundsCompleted ?? 0
    });
    this._updateStarCounter(false);
  }

  getSnapshot() {
    return {
      level: this.state.level,
      autoDifficulty: this.state.autoDifficulty,
      stars: this.state.stars,
      bestLevel: this.state.bestLevel,
      roundsCompleted: this.state.roundsCompleted,
      winStreak: this.state.winStreak
    };
  }

  setAutoDifficulty(enabled) {
    this.state.autoDifficulty = Boolean(enabled);
    this.onStateChange(this.getSnapshot());
  }

  jumpToLevel(level) {
    setManualLevel(this.state, level);
    this.onStateChange(this.getSnapshot());
    if (this.phase !== 'idle') {
      this._clearTimers();
      this._beginFreshRound(350);
    }
  }

  resetStars() {
    this.state.stars = 0;
    this.state.roundsCompleted = 0;
    this.state.bestLevel = this.state.level;
    this._updateStarCounter(false);
    this.onStateChange(this.getSnapshot());
  }

  start() {
    this._clearTimers();
    this._updateStarCounter(false);
    this._setPhase('demo');
    this._setMilo('listen', 'center');
    this._setCue('Écoute !');
    this._beginFreshRound(520);
  }

  stop() {
    this._clearTimers();
    this._clearAllPadVisuals();
    this._setPhase('idle');
    this.celebrations.clear();
  }

  destroy() {
    this.destroyed = true;
    this.stop();
    window.removeEventListener('keydown', this._onKeyDown);
  }

  _schedule(fn, delayMs) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      if (!this.destroyed) fn();
    }, delayMs);
    this.timers.add(id);
    return id;
  }

  _clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers.clear();
  }

  _setPhase(phase) {
    this.phase = phase;
    this.shell.dataset.phase = phase;
    this.replayBtn.disabled = phase !== 'input';
  }

  _setMilo(mood, look = 'center') {
    this.miloBtn.dataset.mood = mood;
    this.miloBtn.dataset.look = look;
  }

  _setCue(text, icon = '👂') {
    this.cueText.textContent = text;
    if (this.cueIcon) this.cueIcon.textContent = icon;
  }

  _updateStarCounter(animate = true) {
    this.starCountEl.textContent = String(this.state.stars);
    if (animate) {
      this.starPill.classList.remove('star-pop');
      void this.starPill.offsetWidth;
      this.starPill.classList.add('star-pop');
    }
  }

  _renderPearls(sequence) {
    this.pearlBar.innerHTML = sequence
      .map((_, i) => `<span class="pearl" data-index="${i}" data-state="empty">★</span>`)
      .join('');
  }

  _setPearlState(index, state, instId = '') {
    const el = this.pearlBar.querySelector(`[data-index="${index}"]`);
    if (!el) return;
    el.dataset.state = state;
    if (instId) {
      el.dataset.inst = instId;
    } else {
      delete el.dataset.inst;
    }
  }

  _resetPearls() {
    this.pearlBar.querySelectorAll('.pearl').forEach((p) => {
      p.dataset.state = 'empty';
      delete p.dataset.inst;
    });
  }

  _clearAllPadVisuals() {
    Object.values(this.padEls).forEach((el) => {
      el.classList.remove('is-playing', 'is-tapped', 'is-oops', 'is-dancing', 'is-hint', 'is-resetting');
    });
    if (this.shiftBanner) {
      this.shiftBanner.hidden = true;
      this.shiftBanner.classList.remove('is-visible');
    }
  }

  _triggerPadAnimation(instId, mode = 'demo', durationMs = 460) {
    const el = this.padEls[instId];
    if (!el) return;
    const cls = mode === 'demo' ? 'is-playing' : 'is-tapped';
    el.classList.remove('is-playing', 'is-tapped', 'is-hint', 'is-oops');
    void el.offsetWidth; // restart CSS keyframe cleanly
    el.classList.add(cls);

    // Emit sparkle burst right from the center of the instrument!
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    this.celebrations.burstAt(cx, cy, INSTRUMENT_META[instId].color, mode === 'demo' ? 10 : 16);

    this._schedule(() => {
      el.classList.remove(cls);
    }, durationMs);
  }

  _lookDirectionFor(instId) {
    if (instId === 'boom') return 'left';
    if (instId === 'ding') return 'right';
    return 'center';
  }

  _beginFreshRound(initialDelayMs = 420) {
    this._clearTimers();
    this._clearAllPadVisuals();

    const round = startNextRound(this.state);
    this._renderPearls(round.sequence);
    this.onStateChange(this.getSnapshot());

    this._setPhase('demo');
    this._setMilo('listen', 'center');
    this._setCue('Écoute !');

    this._schedule(() => {
      this._playDemoSequence(round.sequence, round.stepMs, round.noteMs);
    }, initialDelayMs);
  }

  _playDemoSequence(sequence, stepMs, noteMs, hintSingle = false) {
    this._clearTimers();
    this._clearAllPadVisuals();
    this._resetPearls();

    const fallbackStep = stepMs || (this.state.level <= 2 ? 890 : 790);
    const fallbackNote = noteMs || 480;

    this._setPhase('demo');
    this._setMilo('listen', 'center');
    this._setCue('Écoute !');

    sequence.forEach((instId, idx) => {
      const startAt = idx * fallbackStep;
      this._schedule(() => {
        this._setMilo('listen', this._lookDirectionFor(instId));
        this._setPearlState(idx, 'demo', instId);
        playInstrument(instId);
        this._triggerPadAnimation(instId, 'demo', fallbackNote);
      }, startAt);
    });

    const totalMs = sequence.length * fallbackStep + 260;
    this._schedule(() => {
      this._resetPearls();
      this._setPhase('input');
      this._setMilo('ready', 'center');
      this._setCue('À toi !', '👆');
      playTurnCue();

      if (hintSingle && sequence.length === 1) {
        this.padEls[sequence[0]].classList.add('is-hint');
      }

      this._armIdleHint();
    }, totalMs);
  }

  /**
   * Gentle visual shimmer if the toddler pauses for 9 seconds without tapping
   */
  _armIdleHint() {
    if (this._idleHintTimer) {
      clearTimeout(this._idleHintTimer);
      this.timers.delete(this._idleHintTimer);
    }
    this._idleHintTimer = this._schedule(() => {
      if (this.phase !== 'input') return;
      const expected = this.state.sequence[this.state.inputIndex];
      if (!expected) return;
      const el = this.padEls[expected];
      if (el) {
        el.classList.add('is-hint');
        this._setMilo('ready', this._lookDirectionFor(expected));
      }
    }, 9000);
  }

  _handleInstrumentTap(instId) {
    if (this.phase !== 'input') return;

    // Gentle debounce for toddler palm double-bounces (110ms)
    const now = performance.now();
    if (now - this.lastTapMs < 110) return;
    this.lastTapMs = now;

    // Remove any idle hint immediately
    Object.values(this.padEls).forEach((el) => el.classList.remove('is-hint'));

    const outcome = submitTap(this.state, instId);

    if (outcome.status === 'step-ok') {
      playInstrument(instId);
      this._triggerPadAnimation(instId, 'tap', 360);
      this._setMilo('happy', this._lookDirectionFor(instId));
      this._setPearlState(outcome.matchedIndex, 'done', instId);
      this._armIdleHint();
      return;
    }

    if (outcome.status === 'round-won') {
      playInstrument(instId);
      this._triggerPadAnimation(instId, 'tap', 380);
      this._setPearlState(outcome.matchedIndex, 'done', instId);
      this._updateStarCounter(true);
      this.onStateChange(this.getSnapshot());
      this._runCelebration(outcome);
      return;
    }

    if (outcome.status === 'retry' || outcome.status === 'level-down') {
      this._clearTimers();
      this._setPhase('oops');
      playGentleOops();

      const tappedEl = this.padEls[instId];
      if (tappedEl) {
        tappedEl.classList.remove('is-oops');
        void tappedEl.offsetWidth;
        tappedEl.classList.add('is-oops');
      }

      this._setMilo('oops', 'center');
      this._setCue('On réécoute !', '👂');
      this.onStateChange(this.getSnapshot());

      if (outcome.status === 'level-down') {
        // After 3 attempts, clearly announce the switch to a brand-new easier sequence!
        this._schedule(() => {
          this._runStepDownTransition(outcome);
        }, 520);
      } else {
        // Gently replay the exact same sequence slightly slower
        this._schedule(() => {
          this._playDemoSequence(
            this.state.sequence,
            outcome.retryStepMs,
            outcome.retryNoteMs,
            outcome.hintExpected
          );
        }, 950);
      }
    }
  }

  _runStepDownTransition(outcome) {
    this._clearTimers();
    this._setPhase('step-down');
    this._setMilo('happy', 'center');
    this._setCue('Plus facile !', '🔄');
    playLevelDownCue();

    // Animate the last pearl in the HUD bar dropping away so the shorter length is unmistakable
    const hudPearls = this.pearlBar.querySelectorAll('.pearl');
    const lastPearl = hudPearls[hudPearls.length - 1];
    if (lastPearl) {
      lastPearl.classList.add('is-dropping');
    }

    // Build visual pearl comparison inside the friendly banner: e.g. ● ● ● → ● ●
    const oldLen = Math.max(2, outcome.previousLevel || (outcome.newLevel + 1));
    const newLen = Math.max(1, outcome.newLevel);
    const oldDots = Array.from({ length: oldLen }, (_, i) =>
      `<span class="shift-dot ${i === oldLen - 1 ? 'is-removed' : ''}"></span>`
    ).join('');
    const newDots = Array.from({ length: newLen }, () =>
      `<span class="shift-dot is-new"></span>`
    ).join('');

    if (this.shiftPearls && this.shiftBanner) {
      this.shiftPearls.innerHTML = `
        <span class="shift-group">${oldDots}</span>
        <span class="shift-arrow">→</span>
        <span class="shift-group">${newDots}</span>
      `;
      this.shiftBanner.hidden = false;
      this.shiftBanner.classList.remove('is-visible');
      void this.shiftBanner.offsetWidth;
      this.shiftBanner.classList.add('is-visible');
    }

    // Gentle reset sway on all 3 instruments so it's clearly a fresh round
    Object.values(this.padEls).forEach((el, idx) => {
      el.classList.remove('is-oops');
      el.style.setProperty('--dance-delay', `${idx * 70}ms`);
      el.classList.add('is-resetting');
    });

    this._schedule(() => {
      if (this.shiftBanner) {
        this.shiftBanner.classList.remove('is-visible');
      }
      this._schedule(() => {
        if (this.shiftBanner) this.shiftBanner.hidden = true;
        this._beginFreshRound(360);
      }, 260);
    }, 1750);
  }

  _runCelebration(outcome) {
    this._clearTimers();
    this._setPhase('celebrate');

    const cheers = ['Bravo !', 'Super !', 'Youpi !', 'Génial !', 'Hourra !'];
    const icons = ['🎉', '⭐', '🎵', '🌈', '🎈'];
    const msg = outcome.leveledUp
      ? 'Super fort !'
      : cheers[outcome.celebrationIndex % cheers.length];
    const icon = outcome.leveledUp
      ? '🌟'
      : icons[outcome.celebrationIndex % icons.length];

    this._setCue(msg, icon);
    this._setMilo('cheer', 'center');

    // Make all 3 instruments do a joyful synchronized dance!
    this._schedule(() => {
      Object.values(this.padEls).forEach((el, idx) => {
        el.style.setProperty('--dance-delay', `${idx * 90}ms`);
        el.classList.add('is-dancing');
      });
      playCelebration(outcome.celebrationIndex, outcome.leveledUp);
      const durationMs = this.celebrations.playVictory(outcome.celebrationIndex);

      this._schedule(() => {
        Object.values(this.padEls).forEach((el) => el.classList.remove('is-dancing'));
        this._beginFreshRound(320);
      }, durationMs);
    }, 240);
  }
}
