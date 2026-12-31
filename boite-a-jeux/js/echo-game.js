/**
 * La Boîte à Jeux — Écho Musical Game Controller (V2 — Expert-Reviewed)
 * A warm, tactile, visual & sonic "Jacques a dit" built for a 3-year-old.
 *
 * V2 Upgrades:
 *  - Free-Play Discovery Phase on entry ("Touche les instruments !") + 1-tap toggle between
 *    Free Jam & Echo Game so the child's very first touch always makes music!
 *  - Real acoustic sound on wrong taps (the child hears the instrument they struck, WITHOUT
 *    misleading reward sparkles, followed 260ms later by the gentle wooden oops & replay!)
 *  - Warm spoken French cues ("Écoute !", "À toi !", "On réécoute !", "Bravo !") toggleable in Parent Drawer
 *  - Fair shared star economy (3 musical rounds = 1 Toybox Star, matching Garage's 3-repair effort)
 *    with a crisp 3-star set gauge & zero overlap with the Home button
 *  - Hold-safe 700ms Home button ring, keyboard locked when Parent Drawer is open
 *  - Snappy 1.65s celebration with playful drum fills allowed after 700ms (no 2s dead silence!)
 *  - Unified #3D2616 ink outlines across BOOM, TCHAK, DING & Milo + expressive Milo `ready` pose!
 */

import {
  playInstrument,
  playGentleOops,
  playLevelDownCue,
  playTurnCue,
  playCelebration,
  speakWord,
  unlockAudio
} from './audio.js';
import {
  INSTRUMENT_META,
  ROUNDS_PER_STAR,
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

const BACK_HOLD_MS = 700;
const BACK_RING_CIRC = 2 * Math.PI * 19;

function renderMascotSVG() {
  return `
    <svg class="milo-svg" viewBox="0 0 140 120" aria-hidden="true">
      <g class="milo-ear milo-ear-l">
        <circle cx="36" cy="30" r="18" fill="#C4824E" stroke="#3D2616" stroke-width="4"/>
        <circle cx="36" cy="30" r="9" fill="#F4B6A1"/>
      </g>
      <g class="milo-ear milo-ear-r">
        <circle cx="104" cy="30" r="18" fill="#C4824E" stroke="#3D2616" stroke-width="4"/>
        <circle cx="104" cy="30" r="9" fill="#F4B6A1"/>
      </g>

      <ellipse cx="70" cy="64" rx="46" ry="42" fill="#D9945E" stroke="#3D2616" stroke-width="4"/>
      <path d="M62 23 Q70 11 78 23" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>

      <ellipse cx="42" cy="72" rx="9" ry="6" fill="#F88B8B" opacity="0.65"/>
      <ellipse cx="98" cy="72" rx="9" ry="6" fill="#F88B8B" opacity="0.65"/>

      <ellipse cx="70" cy="76" rx="20" ry="15" fill="#FDE6C4"/>
      <ellipse cx="70" cy="70" rx="7" ry="5" fill="#3D2616"/>

      <g class="milo-eyes">
        <circle cx="51" cy="56" r="8" fill="#FFFFFF"/>
        <circle cx="89" cy="56" r="8" fill="#FFFFFF"/>
        <g class="milo-pupils">
          <circle cx="51" cy="56" r="4.5" fill="#3D2616"/>
          <circle cx="53" cy="54" r="1.6" fill="#FFFFFF"/>
          <circle cx="89" cy="56" r="4.5" fill="#3D2616"/>
          <circle cx="91" cy="54" r="1.6" fill="#FFFFFF"/>
        </g>
      </g>

      <g class="milo-eyes-happy">
        <path d="M43 57 Q51 47 59 57" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M81 57 Q89 47 97 57" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
      </g>

      <path class="milo-mouth-smile" d="M60 80 Q70 90 80 80" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
      <path class="milo-mouth-cheer" d="M57 78 Q70 96 83 78 Z" fill="#EF4444" stroke="#3D2616" stroke-width="3.5" stroke-linejoin="round"/>
      <ellipse class="milo-mouth-listen" cx="70" cy="82" rx="5" ry="6" fill="#3D2616"/>
      <path class="milo-mouth-oops" d="M62 84 Q70 79 78 84" fill="none" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>

      <g class="milo-paws">
        <ellipse class="milo-paw-l" cx="22" cy="88" rx="12" ry="10" fill="#D9945E" stroke="#3D2616" stroke-width="3.8"/>
        <ellipse class="milo-paw-r" cx="118" cy="88" rx="12" ry="10" fill="#D9945E" stroke="#3D2616" stroke-width="3.8"/>
      </g>

      <path d="M55 103 L70 108 L55 113 Z M85 103 L70 108 L85 113 Z" fill="#EF4444" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
      <circle cx="70" cy="108" r="4.5" fill="#FACC15" stroke="#3D2616" stroke-width="2.6"/>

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
      <circle class="inst-ring" cx="90" cy="88" r="76" fill="none" stroke="#F25C43" stroke-width="5" opacity="0"/>
      <ellipse cx="90" cy="120" rx="64" ry="30" fill="#B93823" stroke="#3D2616" stroke-width="4.5"/>
      <rect x="26" y="72" width="128" height="48" fill="#E34B32" stroke="#3D2616" stroke-width="4.5"/>
      <path d="M30 82 L46 116 L64 82 L82 116 L98 82 L116 116 L134 82 L150 116"
            fill="none" stroke="#FDE68A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="90" cy="72" rx="66" ry="32" fill="#FDE8C8" stroke="#3D2616" stroke-width="4.5"/>
      <ellipse cx="90" cy="72" rx="54" ry="24" fill="#FFF8EB" stroke="#F3C98B" stroke-width="3"/>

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

      <g class="boom-mallet">
        <line x1="142" y1="22" x2="104" y2="54" stroke="#92400E" stroke-width="6.5" stroke-linecap="round"/>
        <circle cx="100" cy="57" r="11" fill="#FACC15" stroke="#3D2616" stroke-width="3.5"/>
      </g>
    </svg>
  `;
}

function renderTchakSVG() {
  // Unified warm #3D2616 chocolate ink outlines matching BOOM, DING & Milo!
  return `
    <svg class="inst-svg" viewBox="0 0 180 170" aria-hidden="true">
      <g class="tchak-sparks">
        <path d="M26 42 L38 52 M154 42 L142 52 M90 14 L90 28 M22 92 L35 90 M158 92 L145 90"
              stroke="#38BDF8" stroke-width="5.5" stroke-linecap="round"/>
      </g>

      <ellipse cx="90" cy="116" rx="55" ry="23" fill="#0369A1" stroke="#3D2616" stroke-width="4.5"/>
      <rect x="35" y="76" width="110" height="40" fill="#0EA5E9" stroke="#3D2616" stroke-width="4.5"/>

      <rect x="37" y="91" width="106" height="12" fill="#38BDF8"/>
      <circle cx="56" cy="97" r="4.5" fill="#FDE047"/>
      <circle cx="90" cy="97" r="5" fill="#FDE047"/>
      <circle cx="124" cy="97" r="4.5" fill="#FDE047"/>

      <ellipse cx="90" cy="76" rx="57" ry="25" fill="#E0F2FE" stroke="#3D2616" stroke-width="4.5"/>
      <ellipse cx="90" cy="76" rx="46" ry="18" fill="#FFFFFF" stroke="#7DD3FC" stroke-width="2.5"/>

      <g class="inst-face-idle">
        <circle cx="74" cy="74" r="4.4" fill="#3D2616"/>
        <circle cx="75.4" cy="72.6" r="1.4" fill="#FFFFFF"/>
        <circle cx="106" cy="74" r="4.4" fill="#3D2616"/>
        <circle cx="107.4" cy="72.6" r="1.4" fill="#FFFFFF"/>
        <ellipse cx="64" cy="79" rx="5" ry="3" fill="#FDA4AF" opacity="0.8"/>
        <ellipse cx="116" cy="79" rx="5" ry="3" fill="#FDA4AF" opacity="0.8"/>
        <path d="M83 79 Q90 85 97 79" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
      </g>
      <g class="inst-face-happy">
        <path d="M68 75 Q74 68 80 75" fill="none" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M100 75 Q106 68 112 75" fill="none" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
        <ellipse cx="63" cy="79" rx="5.5" ry="3.2" fill="#FB7185" opacity="0.85"/>
        <ellipse cx="117" cy="79" rx="5.5" ry="3.2" fill="#FB7185" opacity="0.85"/>
        <path d="M81 77 Q90 88 99 77 Z" fill="#EF4444" stroke="#3D2616" stroke-width="2.6" stroke-linejoin="round"/>
      </g>

      <!-- Twin wooden sticks in unmistakable V -->
      <g class="tchak-sticks">
        <line x1="34" y1="26" x2="72" y2="56" stroke="#B45309" stroke-width="6" stroke-linecap="round"/>
        <circle cx="74" cy="58" r="5.5" fill="#FDE68A" stroke="#3D2616" stroke-width="2.8"/>
        <line x1="146" y1="26" x2="108" y2="56" stroke="#B45309" stroke-width="6" stroke-linecap="round"/>
        <circle cx="106" cy="58" r="5.5" fill="#FDE68A" stroke="#3D2616" stroke-width="2.8"/>
      </g>
    </svg>
  `;
}

function renderDingSVG() {
  return `
    <svg class="inst-svg" viewBox="0 0 180 170" aria-hidden="true">
      <g class="ding-sparkles">
        <path d="M30 58 Q20 74 30 90" fill="none" stroke="#F59E0B" stroke-width="5" stroke-linecap="round"/>
        <path d="M150 58 Q160 74 150 90" fill="none" stroke="#F59E0B" stroke-width="5" stroke-linecap="round"/>
        <path d="M18 48 Q6 74 18 100" fill="none" stroke="#FBBF24" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
        <path d="M162 48 Q174 74 162 100" fill="none" stroke="#FBBF24" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
      </g>

      <g class="ding-bell-body">
        <circle cx="90" cy="30" r="12" fill="none" stroke="#B45309" stroke-width="6"/>
        <circle class="ding-clapper" cx="90" cy="136" r="14" fill="#D97706" stroke="#3D2616" stroke-width="4"/>

        <path d="M90 36
                 C58 36 46 66 43 96
                 C41 112 31 122 28 127
                 L152 127
                 C149 122 139 112 137 96
                 C134 66 122 36 90 36 Z"
              fill="#FBBF24" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>

        <path d="M64 56 Q57 76 54 102" fill="none" stroke="#FEF3C7" stroke-width="7" stroke-linecap="round" opacity="0.85"/>
        <ellipse cx="90" cy="127" rx="62" ry="10" fill="#F59E0B" stroke="#3D2616" stroke-width="4"/>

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

        <path d="M77 35 Q85 28 90 36 Q95 28 103 35 Q96 44 90 38 Q84 44 77 35 Z"
              fill="#EF4444" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
      </g>
    </svg>
  `;
}

function renderSetStarSVG() {
  return `
    <svg class="echo-set-star-svg" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 3 L19.8 10.8 L28.4 12 L22.2 18 L23.6 26.6 L16 22.5 L8.4 26.6 L9.8 18 L3.6 12 L12.2 10.8 Z"
            stroke="#3D2616" stroke-width="2.8" stroke-linejoin="round"/>
    </svg>
  `;
}

export class EchoGameController {
  constructor(rootEl, celebrationStage, callbacks = {}) {
    this.root = rootEl;
    this.celebrations = celebrationStage;
    this.onStateChange = callbacks.onStateChange || (() => {});
    this.onBack = callbacks.onBack || (() => {});
    this.onTimeUpReached = callbacks.onTimeUpReached || (() => {});

    this.state = createEchoState();
    this.phase = 'idle'; // 'idle' | 'freeplay' | 'demo' | 'input' | 'oops' | 'step-down' | 'celebrate'
    this.timeUpPending = false;
    this.freeplayTried = new Set();
    this.celebrationFreeTapReady = false;
    this.timers = new Set();
    this.lastTapMs = 0;
    this.backHoldStart = 0;
    this.backHoldRaf = null;
    this.destroyed = false;

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._render();
    this._bindEvents();
  }

  _render() {
    this.root.innerHTML = `
      <div class="echo-shell" data-phase="idle">
        <!-- Unified Landscape Top HUD: Hold-Safe Home + 3-Round Star Set | Milo + Cue + Pearls | Mode & Replay -->
        <div class="echo-hud">
          <div class="echo-hud-left">
            <button type="button" class="toy-btn toy-btn-home garage-home-hold" id="echoBackBtn" aria-label="Maintenir pour retourner à la boîte à jeux" title="Maintenir 0,7s pour revenir à l'accueil">
              <svg class="home-hold-ring" viewBox="0 0 46 46" aria-hidden="true">
                <circle class="home-hold-bg" cx="23" cy="23" r="19"/>
                <circle class="home-hold-fg" id="echoHomeHoldFg" cx="23" cy="23" r="19"/>
              </svg>
              <svg class="home-glyph" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5"/>
                <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-5.5h3V21h4a1 1 0 0 0 1-1V9.5"/>
              </svg>
            </button>

            <!-- 3-Round Progress toward 1 Toybox Star (separated cleanly from Home button, zero starPop overlap!) -->
            <div class="echo-set-pill" id="echoSetPill" aria-label="Progression vers la prochaine étoile" title="3 manches réussies = 1 étoile">
              ${Array.from({ length: ROUNDS_PER_STAR }, (_, i) => `
                <span class="echo-set-star" data-set-idx="${i}">${renderSetStarSVG()}</span>
              `).join('')}
            </div>
          </div>

          <div class="echo-mascot-zone">
            <button type="button" class="milo-button" id="miloBtn" aria-label="Milo l'ours — toucher pour réécouter ou jouer" data-mood="idle" data-look="center">
              ${renderMascotSVG()}
            </button>

            <div class="echo-status-stack">
              <div class="echo-cue-row">
                <div class="echo-cue-pill" id="echoCuePill" aria-live="polite">
                  <span class="cue-icon" id="echoCueIcon" aria-hidden="true">🎵</span>
                  <span class="cue-text" id="echoCueText">Essaie !</span>
                </div>
                <button type="button" class="echo-start-btn" id="echoStartBtn" hidden>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
                  <span>Jouer !</span>
                </button>
              </div>

              <div class="pearl-bar" id="echoPearlBar" aria-label="Progression de la séquence"></div>
            </div>
          </div>

          <div class="echo-hud-right">
            <button type="button" class="toy-btn toy-btn-mode" id="echoModeBtn" aria-label="Passer en mode jeu libre ou jeu d'écho" title="Mode Libre / Écho">
              <span class="mode-icon" id="echoModeIcon" aria-hidden="true">🎵</span>
              <span class="mode-label" id="echoModeLabel">Libre</span>
            </button>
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
    this.homeHoldFg = this.root.querySelector('#echoHomeHoldFg');
    this.setPill = this.root.querySelector('#echoSetPill');
    this.replayBtn = this.root.querySelector('#echoReplayBtn');
    this.modeBtn = this.root.querySelector('#echoModeBtn');
    this.modeIcon = this.root.querySelector('#echoModeIcon');
    this.modeLabel = this.root.querySelector('#echoModeLabel');
    this.startBtn = this.root.querySelector('#echoStartBtn');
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
    // Toddler-safe 700ms Press & Hold Home button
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

    // Launch Echo game from Free-Play discovery!
    this.startBtn.addEventListener('click', () => {
      unlockAudio();
      this._beginFreshRound(300);
    });

    // Toggle freely between Free-Play Jam and Echo Game anytime!
    this.modeBtn.addEventListener('click', () => {
      unlockAudio();
      if (this.phase === 'freeplay') {
        this._beginFreshRound(300);
      } else {
        this._enterFreePlay();
      }
    });

    const requestReplay = () => {
      unlockAudio();
      if (this.phase === 'freeplay') {
        this._beginFreshRound(300);
      } else if (this.phase === 'input' || this.phase === 'idle') {
        this._playDemoSequence(this.state.sequence);
      }
    };

    this.replayBtn.addEventListener('click', requestReplay);
    this.miloBtn.addEventListener('click', requestReplay);

    Object.entries(this.padEls).forEach(([id, el]) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        unlockAudio();
        this._handleInstrumentTap(id);
      });
    });

    window.addEventListener('keydown', this._onKeyDown);
  }

  _handleKeyDown(e) {
    if (this.destroyed || !this.root.offsetParent) return;
    // Never capture keyboard when the Parent Drawer is open!
    const parentOverlay = document.getElementById('parentOverlay');
    if (parentOverlay && !parentOverlay.hidden) return;
    if (e.repeat) return;

    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'r') {
      if (this.phase === 'input') {
        e.preventDefault();
        unlockAudio();
        this._playDemoSequence(this.state.sequence);
      } else if (this.phase === 'freeplay') {
        e.preventDefault();
        unlockAudio();
        this._beginFreshRound(300);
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
      starProgress: savedState.starProgress ?? 0,
      bestLevel: savedState.bestLevel ?? 1,
      roundsCompleted: savedState.roundsCompleted ?? 0
    });
    this._updateSetStars(false);
  }

  getSnapshot() {
    return {
      level: this.state.level,
      autoDifficulty: this.state.autoDifficulty,
      stars: this.state.stars,
      starProgress: this.state.starProgress,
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
    if (this.phase !== 'idle' && this.phase !== 'freeplay') {
      this._clearTimers();
      this._beginFreshRound(320);
    }
  }

  resetStars() {
    this.state.stars = 0;
    this.state.starProgress = 0;
    this.state.roundsCompleted = 0;
    this.state.bestLevel = this.state.level;
    this._updateSetStars(false);
    this.onStateChange(this.getSnapshot());
  }

  notifyTimeUp() {
    this.timeUpPending = true;
    // In freeplay, wait a brief cozy beat and then show the bedtime overlay cleanly
    if (this.phase === 'freeplay') {
      this._schedule(() => {
        if (this.timeUpPending && this.phase === 'freeplay') {
          this.timeUpPending = false;
          this.onTimeUpReached();
        }
      }, 1200);
    }
  }

  clearTimeUp() {
    this.timeUpPending = false;
  }

  start() {
    this._clearTimers();
    this.timeUpPending = false;
    this._updateSetStars(false);
    // Open immediately into joyful Free-Play Discovery so the 3yo's first tap always makes music!
    this._enterFreePlay();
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
    const isFree = phase === 'freeplay';
    this.startBtn.hidden = !isFree;
    this.modeBtn.hidden = isFree; // During freeplay, green "▶ Jouer !" is already front & center!
    this.replayBtn.hidden = isFree;
    this.replayBtn.disabled = phase !== 'input';
    this.modeIcon.textContent = '🎵';
    this.modeLabel.textContent = 'Libre';
  }

  _setMilo(mood, look = 'center') {
    this.miloBtn.dataset.mood = mood;
    this.miloBtn.dataset.look = look;
  }

  _setCue(text, icon = '👂') {
    this.cueText.textContent = text;
    if (this.cueIcon) this.cueIcon.textContent = icon;
  }

  _updateSetStars(animatePop = false, overrideLit = null) {
    const lit = overrideLit !== null ? overrideLit : (this.state.starProgress || 0);
    this.setPill.querySelectorAll('.echo-set-star').forEach((el, i) => {
      el.classList.toggle('is-lit', i < lit);
    });
    if (animatePop) {
      this.setPill.classList.remove('star-pop');
      void this.setPill.offsetWidth;
      this.setPill.classList.add('star-pop');
    }
  }

  _enterFreePlay() {
    this._clearTimers();
    this._clearAllPadVisuals();
    this.celebrations.clear();
    this.freeplayTried.clear();

    this._setPhase('freeplay');
    this._setMilo('freeplay', 'center');
    this._setCue('Essaie !', '🎵');
    this._renderDiscoveryPearls();
    this.startBtn.classList.remove('is-inviting');
    this._schedule(() => speakWord('Touche les instruments !'), 250);
  }

  _renderDiscoveryPearls() {
    const ids = ['boom', 'tchak', 'ding'];
    this.pearlBar.innerHTML = ids
      .map((id) => {
        const tried = this.freeplayTried.has(id);
        return `<span class="pearl" data-free-inst="${id}" data-state="${tried ? 'done' : 'empty'}" ${tried ? `data-inst="${id}"` : ''}>♪</span>`;
      })
      .join('');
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

  _triggerPadAnimation(instId, mode = 'demo', durationMs = 420, emitSparks = false) {
    const el = this.padEls[instId];
    if (!el) return;
    const cls = mode === 'demo' ? 'is-playing' : 'is-tapped';
    el.classList.remove('is-playing', 'is-tapped', 'is-hint', 'is-oops');
    void el.offsetWidth;
    el.classList.add(cls);

    // Emit sparkle burst ONLY on genuine successful/freeplay hits (NEVER on wrong taps or demo!)
    if (emitSparks) {
      const rect = el.getBoundingClientRect();
      this.celebrations.burstAt(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        INSTRUMENT_META[instId].color,
        14
      );
    }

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
    this.celebrations.clear();
    this._updateSetStars(false);

    const round = startNextRound(this.state);
    this._renderPearls(round.sequence);
    this.onStateChange(this.getSnapshot());

    this._setPhase('demo');
    this._setMilo('listen', 'center');
    this._setCue('Écoute !', '👂');
    speakWord('Écoute !', { minGapMs: 1200 });

    this._schedule(() => {
      this._playDemoSequence(round.sequence, round.stepMs, round.noteMs);
    }, Math.max(initialDelayMs, 560));
  }

  _playDemoSequence(sequence, stepMs, noteMs, hintSingle = false) {
    this._clearTimers();
    this._clearAllPadVisuals();
    this._resetPearls();

    const fallbackStep = stepMs || (this.state.level <= 2 ? 770 : 700);
    const fallbackNote = noteMs || 440;

    this._setPhase('demo');
    this._setMilo('listen', 'center');
    this._setCue('Écoute !', '👂');

    sequence.forEach((instId, idx) => {
      const startAt = idx * fallbackStep;
      this._schedule(() => {
        this._setMilo('listen', this._lookDirectionFor(instId));
        this._setPearlState(idx, 'demo', instId);
        playInstrument(instId);
        this._triggerPadAnimation(instId, 'demo', fallbackNote, false);
      }, startAt);
    });

    const totalMs = sequence.length * fallbackStep + 220;
    this._schedule(() => {
      this._resetPearls();
      this._setPhase('input');
      this._setMilo('ready', 'center');
      this._setCue('À toi !', '👆');
      playTurnCue();
      speakWord('À toi !', { minGapMs: 1400 });

      if (hintSingle && sequence.length === 1) {
        this.padEls[sequence[0]].classList.add('is-hint');
      }

      this._armIdleHint();
    }, totalMs);
  }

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
    }, 8000);
  }

  _handleInstrumentTap(instId) {
    // Allow joyful drum fills during Free-Play Discovery AND late celebration!
    if (this.phase === 'freeplay') {
      const now = performance.now();
      if (now - this.lastTapMs < 90) return;
      this.lastTapMs = now;

      playInstrument(instId);
      this._triggerPadAnimation(instId, 'tap', 340, true);
      this._setMilo('happy', this._lookDirectionFor(instId));
      this.freeplayTried.add(instId);
      this._renderDiscoveryPearls();

      // Once child has discovered all 3 instruments, gently pulse the green "Jouer !" button!
      if (this.freeplayTried.size >= 3) {
        this.startBtn.classList.add('is-inviting');
      }
      return;
    }

    if (this.phase === 'celebrate' && this.celebrationFreeTapReady) {
      playInstrument(instId);
      this._triggerPadAnimation(instId, 'tap', 300, true);
      return;
    }

    if (this.phase !== 'input') return;

    const now = performance.now();
    if (now - this.lastTapMs < 100) return;
    this.lastTapMs = now;

    Object.values(this.padEls).forEach((el) => el.classList.remove('is-hint'));

    const outcome = submitTap(this.state, instId);

    if (outcome.status === 'step-ok') {
      playInstrument(instId);
      this._triggerPadAnimation(instId, 'tap', 340, true);
      this._setMilo('happy', this._lookDirectionFor(instId));
      this._setPearlState(outcome.matchedIndex, 'done', instId);
      this._armIdleHint();
      return;
    }

    if (outcome.status === 'round-won') {
      playInstrument(instId);
      this._triggerPadAnimation(instId, 'tap', 360, true);
      this._setPearlState(outcome.matchedIndex, 'done', instId);
      this._updateSetStars(outcome.earnedStar, outcome.starProgress);
      this.onStateChange(this.getSnapshot());
      this._runCelebration(outcome);
      return;
    }

    if (outcome.status === 'retry' || outcome.status === 'level-down') {
      this._clearTimers();
      this._setPhase('oops');

      // CRITICAL AUDIO FEEDBACK: Play the REAL acoustic sound of the wrong instrument FIRST
      // so the child hears the exact contrast — with ZERO reward sparkle particles!
      playInstrument(instId, { gain: 0.9 });

      const tappedEl = this.padEls[instId];
      if (tappedEl) {
        tappedEl.classList.remove('is-oops', 'is-tapped');
        void tappedEl.offsetWidth;
        tappedEl.classList.add('is-oops');
      }

      this._setMilo('oops', this._lookDirectionFor(instId));
      this._setCue('On réécoute !', '👂');
      this.onStateChange(this.getSnapshot());

      // 260ms after the wrong drum rings out, play the soft wooden oops + gentle voice cue!
      this._schedule(() => {
        playGentleOops();
        speakWord('On réécoute !', { minGapMs: 1200 });
      }, 260);

      if (outcome.status === 'level-down') {
        this._schedule(() => {
          this._runStepDownTransition(outcome);
        }, 780);
      } else {
        this._schedule(() => {
          this._playDemoSequence(
            this.state.sequence,
            outcome.retryStepMs,
            outcome.retryNoteMs,
            outcome.hintExpected
          );
        }, 1150);
      }
    }
  }

  _runStepDownTransition(outcome) {
    this._clearTimers();
    this._setPhase('step-down');
    this._setMilo('happy', 'center');
    this._setCue('Plus facile !', '🔄');
    playLevelDownCue();
    speakWord('Plus facile !', { force: true });

    const hudPearls = this.pearlBar.querySelectorAll('.pearl');
    const lastPearl = hudPearls[hudPearls.length - 1];
    if (lastPearl) {
      lastPearl.classList.add('is-dropping');
    }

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

    Object.values(this.padEls).forEach((el, idx) => {
      el.classList.remove('is-oops');
      el.style.setProperty('--dance-delay', `${idx * 70}ms`);
      el.classList.add('is-resetting');
    });

    this._schedule(() => {
      if (this.shiftBanner) this.shiftBanner.classList.remove('is-visible');
      this._schedule(() => {
        if (this.shiftBanner) this.shiftBanner.hidden = true;
        this._beginFreshRound(340);
      }, 240);
    }, 1600);
  }

  _runCelebration(outcome) {
    this._clearTimers();
    this._setPhase('celebrate');
    this.celebrationFreeTapReady = false;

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

    // Snappy, energetic 1.65s celebration synced with fanfare (zero 2s silent dead lock!)
    this._schedule(() => {
      Object.values(this.padEls).forEach((el, idx) => {
        el.style.setProperty('--dance-delay', `${idx * 80}ms`);
        el.classList.add('is-dancing');
      });
      playCelebration(outcome.celebrationIndex, outcome.leveledUp);
      speakWord(msg, { force: true });
      this.celebrations.playVictory(outcome.celebrationIndex);

      // Unlock celebratory free drum taps after 680ms so eager hands never feel frozen!
      this._schedule(() => {
        this.celebrationFreeTapReady = true;
      }, 680);

      this._schedule(() => {
        this.celebrationFreeTapReady = false;
        Object.values(this.padEls).forEach((el) => el.classList.remove('is-dancing'));
        if (this.timeUpPending) {
          this.timeUpPending = false;
          this.onTimeUpReached();
        } else {
          this._beginFreshRound(300);
        }
      }, 1650);
    }, 180);
  }
}
