/**
 * La Boîte à Jeux — Toybox Shell, Persistence & Parent Gate
 * Modular architecture ready to welcome new toddler mini-games cleanly.
 */

import {
  unlockAudio,
  setVolume,
  setMuted,
  playMysteryWiggle
} from './js/audio.js';
import { getLevelConfig, clampLevel } from './js/echo-engine.js';
import { CelebrationStage } from './js/celebrations.js';
import { EchoGameController } from './js/echo-game.js';

const STORAGE_KEY = 'spinfoundry_boite_a_jeux_v1';

const DEFAULT_STORE = {
  stars: 0,
  bestLevel: 1,
  roundsCompleted: 0,
  autoDifficulty: true,
  preferredStartLevel: 1,
  volume: 0.85,
  muted: false
};

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORE };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STORE,
      ...parsed,
      stars: Math.max(0, Math.round(Number(parsed.stars) || 0)),
      bestLevel: clampLevel(parsed.bestLevel || 1),
      roundsCompleted: Math.max(0, Math.round(Number(parsed.roundsCompleted) || 0)),
      preferredStartLevel: clampLevel(parsed.preferredStartLevel || 1),
      volume: Math.max(0, Math.min(1, Number(parsed.volume ?? 0.85))),
      muted: Boolean(parsed.muted),
      autoDifficulty: parsed.autoDifficulty !== undefined ? Boolean(parsed.autoDifficulty) : true
    };
  } catch (_) {
    return { ...DEFAULT_STORE };
  }
}

function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (_) {
    // Ignore private mode / quota errors
  }
}

/**
 * Illustrated preview SVG for the Écho Musical toybox card
 */
function renderEchoCardArt() {
  return `
    <svg viewBox="0 0 280 120" aria-hidden="true">
      <!-- Floating musical notes -->
      <text x="26" y="30" font-size="24" font-weight="900" fill="#F25C43">♪</text>
      <text x="134" y="22" font-size="22" font-weight="900" fill="#0EA5E9">♫</text>
      <text x="236" y="30" font-size="24" font-weight="900" fill="#F59E0B">★</text>

      <!-- Mini Boom Drum -->
      <g transform="translate(14, 34)">
        <ellipse cx="40" cy="54" rx="32" ry="15" fill="#B93823" stroke="#3D2616" stroke-width="3.5"/>
        <rect x="8" y="28" width="64" height="26" fill="#E34B32" stroke="#3D2616" stroke-width="3.5"/>
        <path d="M12 34 L22 50 L32 34 L42 50 L52 34 L62 50 L68 38" fill="none" stroke="#FDE68A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="40" cy="28" rx="33" ry="15" fill="#FDE8C8" stroke="#3D2616" stroke-width="3.5"/>
        <circle cx="32" cy="27" r="2.6" fill="#3D2616"/>
        <circle cx="48" cy="27" r="2.6" fill="#3D2616"/>
        <path d="M36 31 Q40 35 44 31" fill="none" stroke="#3D2616" stroke-width="2.4" stroke-linecap="round"/>
      </g>

      <!-- Mini Tchak Drum -->
      <g transform="translate(102, 42)">
        <ellipse cx="38" cy="48" rx="28" ry="12" fill="#0369A1" stroke="#1E293B" stroke-width="3.5"/>
        <rect x="10" y="26" width="56" height="22" fill="#0EA5E9" stroke="#1E293B" stroke-width="3.5"/>
        <circle cx="24" cy="37" r="3" fill="#FDE047"/>
        <circle cx="38" cy="37" r="3" fill="#FDE047"/>
        <circle cx="52" cy="37" r="3" fill="#FDE047"/>
        <ellipse cx="38" cy="26" rx="29" ry="13" fill="#E0F2FE" stroke="#1E293B" stroke-width="3.5"/>
        <circle cx="31" cy="25" r="2.4" fill="#1E293B"/>
        <circle cx="45" cy="25" r="2.4" fill="#1E293B"/>
        <path d="M34 29 Q38 32 42 29" fill="none" stroke="#1E293B" stroke-width="2.2" stroke-linecap="round"/>
      </g>

      <!-- Mini Golden Bell -->
      <g transform="translate(188, 28)">
        <circle cx="42" cy="14" r="7" fill="none" stroke="#B45309" stroke-width="4"/>
        <circle cx="42" cy="70" r="8" fill="#D97706" stroke="#3D2616" stroke-width="3"/>
        <path d="M42 18 C24 18 18 35 16 52 C15 60 10 64 8 67 L76 67 C74 64 69 60 68 52 C66 35 60 18 42 18 Z"
              fill="#FBBF24" stroke="#3D2616" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="34" cy="46" r="2.6" fill="#3D2616"/>
        <circle cx="50" cy="46" r="2.6" fill="#3D2616"/>
        <path d="M38 51 Q42 55 46 51" fill="none" stroke="#3D2616" stroke-width="2.4" stroke-linecap="round"/>
      </g>
    </svg>
  `;
}

/**
 * Toybox Game Registry — add new toddler games here as the toybox grows!
 */
const GAMES = [
  {
    id: 'echo-musical',
    title: 'Écho Musical',
    featured: true,
    renderArt: renderEchoCardArt
  }
];

function initApp() {
  const store = loadStore();
  setVolume(store.volume);
  setMuted(store.muted);

  // DOM references
  const homeScreen = document.getElementById('homeScreen');
  const gameScreen = document.getElementById('gameScreen');
  const gameMount = document.getElementById('gameMount');
  const toyboxGrid = document.getElementById('toyboxGrid');
  const homeStarCount = document.getElementById('homeStarCount');

  const celebrationCanvas = document.getElementById('celebrationCanvas');
  const celebrationStage = new CelebrationStage(celebrationCanvas);

  // Parent drawer elements
  const parentGateBtn = document.getElementById('parentGateBtn');
  const parentRingFg = document.getElementById('parentRingFg');
  const parentOverlay = document.getElementById('parentOverlay');
  const parentCloseBtn = document.getElementById('parentCloseBtn');
  const parentStatStars = document.getElementById('parentStatStars');
  const parentStatLevel = document.getElementById('parentStatLevel');
  const parentStatBest = document.getElementById('parentStatBest');
  const parentLevelDesc = document.getElementById('parentLevelDesc');
  const autoDiffToggle = document.getElementById('autoDiffToggle');
  const levelPills = document.getElementById('levelPills');
  const muteToggleBtn = document.getElementById('muteToggleBtn');
  const volumeSlider = document.getElementById('volumeSlider');
  const resetStarsBtn = document.getElementById('resetStarsBtn');

  let activeGame = null;
  let echoController = null;

  function ensureEchoController() {
    if (!echoController) {
      echoController = new EchoGameController(gameMount, celebrationStage, {
        onBack: () => showHome(),
        onStateChange: (snap) => {
          store.stars = snap.stars;
          store.bestLevel = Math.max(store.bestLevel, snap.bestLevel);
          store.roundsCompleted = snap.roundsCompleted;
          store.autoDifficulty = snap.autoDifficulty;
          saveStore(store);
          syncDisplays();
        }
      });
      // Always start a fresh session gently at preferredStartLevel (default 1 = instant confidence!)
      echoController.hydrate({
        level: store.preferredStartLevel,
        autoDifficulty: store.autoDifficulty,
        stars: store.stars,
        bestLevel: store.bestLevel,
        roundsCompleted: store.roundsCompleted
      });
    }
    return echoController;
  }

  function syncDisplays() {
    const snap = echoController ? echoController.getSnapshot() : {
      level: store.preferredStartLevel,
      bestLevel: store.bestLevel,
      stars: store.stars,
      autoDifficulty: store.autoDifficulty
    };

    homeStarCount.textContent = String(store.stars);
    parentStatStars.textContent = String(store.stars);
    parentStatLevel.textContent = `${snap.level} ${snap.level > 1 ? 'sons' : 'son'}`;
    parentStatBest.textContent = `${store.bestLevel} ${store.bestLevel > 1 ? 'sons' : 'son'}`;
    parentLevelDesc.textContent = getLevelConfig(snap.level).label;

    autoDiffToggle.checked = Boolean(store.autoDifficulty);
    volumeSlider.value = String(Math.round(store.volume * 100));
    muteToggleBtn.textContent = store.muted ? '🔇 Coupé' : '🔊 Activé';

    levelPills.querySelectorAll('.level-pill').forEach((btn) => {
      const lv = Number(btn.dataset.level);
      btn.classList.toggle('is-active', lv === snap.level);
    });
  }

  function showHome() {
    if (echoController) {
      echoController.stop();
    }
    activeGame = null;
    gameScreen.hidden = true;
    homeScreen.hidden = false;
    syncDisplays();
  }

  function launchGame(gameId) {
    unlockAudio();
    if (gameId === 'echo-musical') {
      const ctrl = ensureEchoController();
      activeGame = 'echo-musical';
      homeScreen.hidden = true;
      gameScreen.hidden = false;
      syncDisplays();
      ctrl.start();
    }
  }

  // Render Toybox Home Cards
  function renderToybox() {
    const cardsHtml = GAMES.map((g) => `
      <button type="button" class="game-card ${g.featured ? 'game-card-featured' : ''}" data-launch="${g.id}">
        <div class="game-card-art">${g.renderArt()}</div>
        <h2 class="game-card-title">${g.title}</h2>
        <span class="game-card-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
          Jouer
        </span>
      </button>
    `).join('');

    const mysteryHtml = `
      <button type="button" class="game-card game-card-mystery" id="mysteryBoxBtn" aria-label="Bientôt d'autres jeux dans la boîte">
        <span class="mystery-emoji" aria-hidden="true">🎁</span>
        <span class="mystery-label">Bientôt d'autres jeux !</span>
      </button>
    `;

    toyboxGrid.innerHTML = cardsHtml + mysteryHtml;

    toyboxGrid.querySelectorAll('[data-launch]').forEach((btn) => {
      btn.addEventListener('click', () => launchGame(btn.dataset.launch));
    });

    const mysteryBtn = document.getElementById('mysteryBoxBtn');
    mysteryBtn.addEventListener('click', () => {
      unlockAudio();
      playMysteryWiggle();
      mysteryBtn.classList.remove('is-wiggling');
      void mysteryBtn.offsetWidth;
      mysteryBtn.classList.add('is-wiggling');
    });
  }

  // =========================================================================
  // TODDLER-PROOF PARENT GATE (Press & Hold 1.2 seconds)
  // =========================================================================
  const HOLD_MS = 1200;
  const RING_CIRCUMFERENCE = 2 * Math.PI * 20;
  let holdStart = 0;
  let holdRaf = null;

  function resetHold() {
    if (holdRaf) {
      cancelAnimationFrame(holdRaf);
      holdRaf = null;
    }
    holdStart = 0;
    parentGateBtn.classList.remove('is-holding');
    parentRingFg.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
  }

  function stepHold(ts) {
    if (!holdStart) return;
    const elapsed = ts - holdStart;
    const pct = Math.min(1, elapsed / HOLD_MS);
    parentRingFg.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - pct));

    if (pct >= 1) {
      resetHold();
      openParentDrawer();
      return;
    }
    holdRaf = requestAnimationFrame(stepHold);
  }

  parentGateBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    holdStart = performance.now();
    parentGateBtn.classList.add('is-holding');
    holdRaf = requestAnimationFrame(stepHold);
  });

  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
    parentGateBtn.addEventListener(ev, resetHold);
  });

  // Also allow keyboard activation (Enter/Space) for accessibility
  parentGateBtn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openParentDrawer();
    }
  });

  function openParentDrawer() {
    syncDisplays();
    parentOverlay.hidden = false;
  }

  function closeParentDrawer() {
    parentOverlay.hidden = true;
  }

  parentCloseBtn.addEventListener('click', closeParentDrawer);
  parentOverlay.addEventListener('click', (e) => {
    if (e.target === parentOverlay) closeParentDrawer();
  });

  autoDiffToggle.addEventListener('change', () => {
    store.autoDifficulty = autoDiffToggle.checked;
    saveStore(store);
    if (echoController) {
      echoController.setAutoDifficulty(store.autoDifficulty);
    }
    syncDisplays();
  });

  levelPills.querySelectorAll('.level-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lv = clampLevel(btn.dataset.level);
      store.preferredStartLevel = lv;
      saveStore(store);
      if (echoController) {
        echoController.jumpToLevel(lv);
      }
      syncDisplays();
    });
  });

  volumeSlider.addEventListener('input', () => {
    store.volume = Number(volumeSlider.value) / 100;
    if (store.volume > 0 && store.muted) {
      store.muted = false;
      setMuted(false);
    }
    setVolume(store.volume);
    saveStore(store);
    syncDisplays();
  });

  muteToggleBtn.addEventListener('click', () => {
    store.muted = !store.muted;
    setMuted(store.muted);
    saveStore(store);
    syncDisplays();
  });

  let resetArmed = false;
  let resetTimer = null;
  resetStarsBtn.addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      resetStarsBtn.textContent = 'Confirmer la remise à zéro ?';
      resetTimer = setTimeout(() => {
        resetArmed = false;
        resetStarsBtn.textContent = 'Réinitialiser les étoiles';
      }, 3000);
      return;
    }
    clearTimeout(resetTimer);
    resetArmed = false;
    resetStarsBtn.textContent = 'Réinitialiser les étoiles';
    store.stars = 0;
    store.roundsCompleted = 0;
    store.bestLevel = 1;
    saveStore(store);
    if (echoController) {
      echoController.resetStars();
    }
    syncDisplays();
  });

  // Register offline PWA Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/boite-a-jeux/sw.js').catch(() => {});
    });
  }

  renderToybox();
  syncDisplays();
}

initApp();
