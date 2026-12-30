/**
 * La Boîte à Jeux — Toybox Shell, Landscape PWA, Persistence & Parent Gate
 * Modular architecture ready to welcome new toddler mini-games cleanly.
 */

import {
  preloadAudio,
  unlockAudio,
  setVolume,
  setMuted,
  setVoiceEnabled,
  playMysteryWiggle
} from './js/audio.js';
import { getLevelConfig, clampLevel } from './js/echo-engine.js';
import { CelebrationStage } from './js/celebrations.js';
import { EchoGameController } from './js/echo-game.js';
import { GarageGameController } from './js/garage-game.js';
import { setGarageVoiceEnabled } from './js/garage-audio.js';

const STORAGE_KEY = 'spinfoundry_boite_a_jeux_v1';

const DEFAULT_STORE = {
  stars: 0,
  starProgress: 0,
  bestLevel: 1,
  roundsCompleted: 0,
  autoDifficulty: true,
  preferredStartLevel: 1,
  volume: 0.85,
  muted: false,
  garageVoice: true,
  garageMaxVehicles: 0 // 0 = Illimité, or 2 | 3 | 5 | 8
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
      autoDifficulty: parsed.autoDifficulty !== undefined ? Boolean(parsed.autoDifficulty) : true,
      garageVoice: parsed.garageVoice !== undefined ? Boolean(parsed.garageVoice) : true,
      garageMaxVehicles: [0, 2, 3, 5, 8].includes(Number(parsed.garageMaxVehicles)) ? Number(parsed.garageMaxVehicles) : 0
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

function tryLockLandscape() {
  try {
    if (screen && screen.orientation && typeof screen.orientation.lock === 'function') {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (_) {
    // Unsupported or requires fullscreen on this browser
  }
}

function isStandaloneMode() {
  return (
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) ||
    window.navigator.standalone === true
  );
}

function isIosSafari() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
}

function initApp() {
  const store = loadStore();
  preloadAudio();
  setVolume(store.volume);
  setMuted(store.muted);
  setVoiceEnabled(store.garageVoice);
  setGarageVoiceEnabled(store.garageVoice);

  // DOM references
  const homeScreen = document.getElementById('homeScreen');
  const gameScreen = document.getElementById('gameScreen');
  const gameMount = document.getElementById('gameMount');
  const toyboxGrid = document.getElementById('toyboxGrid');
  const homeStarCount = document.getElementById('homeStarCount');
  const homeInstallBtn = document.getElementById('homeInstallBtn');
  const dismissRotateBtn = document.getElementById('dismissRotateBtn');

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
  const garageLimitPills = document.getElementById('garageLimitPills');
  const parentGarageLimitDesc = document.getElementById('parentGarageLimitDesc');
  const muteToggleBtn = document.getElementById('muteToggleBtn');
  const volumeSlider = document.getElementById('volumeSlider');
  const garageVoiceToggle = document.getElementById('garageVoiceToggle');
  const resetStarsBtn = document.getElementById('resetStarsBtn');
  const parentInstallBtn = document.getElementById('parentInstallBtn');
  const pwaStatusDesc = document.getElementById('pwaStatusDesc');
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  let echoController = null;
  let garageController = null;
  let echoMountEl = null;
  let garageMountEl = null;
  let deferredInstallPrompt = null;

  // Attempt landscape lock immediately (works automatically in installed PWA on Android)
  tryLockLandscape();

  // Optional parent bypass on portrait prompt
  if (dismissRotateBtn) {
    dismissRotateBtn.addEventListener('click', () => {
      document.body.classList.add('allow-portrait');
      celebrationStage.resize();
    });
  }

  // Re-evaluate canvas & orientation lock when device rotates
  window.addEventListener('orientationchange', () => {
    setTimeout(() => celebrationStage.resize(), 180);
  });

  // =========================================================================
  // PWA INSTALLATION & FULLSCREEN LANDSCAPE
  // =========================================================================
  function refreshPwaUi() {
    if (isStandaloneMode()) {
      homeInstallBtn.hidden = true;
      parentInstallBtn.hidden = true;
      pwaStatusDesc.textContent = 'Installée en application PWA (mode paysage hors-ligne actif).';
      return;
    }

    if (deferredInstallPrompt) {
      homeInstallBtn.hidden = false;
      parentInstallBtn.hidden = false;
      pwaStatusDesc.textContent = 'Prête à installer en 1 clic sur l’écran d’accueil (hors-ligne & paysage).';
    } else if (isIosSafari()) {
      homeInstallBtn.hidden = true;
      parentInstallBtn.hidden = true;
      pwaStatusDesc.textContent = 'Sur iPhone / iPad : touchez Partager puis « Sur l’écran d’accueil ».';
    } else {
      homeInstallBtn.hidden = true;
      parentInstallBtn.hidden = true;
      pwaStatusDesc.textContent = 'Utilisez le menu du navigateur (« Installer l’application ») pour l’ajouter sur l’écran d’accueil.';
    }
  }

  async function triggerInstall() {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    try {
      await deferredInstallPrompt.userChoice;
    } catch (_) {
      // Ignore user dismiss
    }
    deferredInstallPrompt = null;
    refreshPwaUi();
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    refreshPwaUi();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    refreshPwaUi();
  });

  homeInstallBtn.addEventListener('click', triggerInstall);
  parentInstallBtn.addEventListener('click', triggerInstall);

  if (fullscreenBtn) {
    const updateFullscreenLabel = () => {
      fullscreenBtn.textContent = document.fullscreenElement
        ? '✕ Quitter le plein écran'
        : '⛶ Plein écran paysage';
    };
    document.addEventListener('fullscreenchange', updateFullscreenLabel);
    fullscreenBtn.addEventListener('click', async () => {
      try {
        if (!document.fullscreenElement) {
          if (document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen();
          }
          tryLockLandscape();
        } else if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch (_) {
        // Ignore if browser blocks fullscreen
      }
      updateFullscreenLabel();
    });
    updateFullscreenLabel();
  }

  // =========================================================================
  // GAME LIFECYCLE
  // =========================================================================
  function ensureEchoController() {
    if (!echoController) {
      echoMountEl = document.createElement('div');
      echoMountEl.className = 'game-mount-slot';
      echoMountEl.hidden = true;
      gameMount.appendChild(echoMountEl);

      echoController = new EchoGameController(echoMountEl, celebrationStage, {
        onBack: () => showHome(),
        onStateChange: (snap) => {
          store.stars = snap.stars;
          store.starProgress = snap.starProgress ?? 0;
          store.bestLevel = Math.max(store.bestLevel, snap.bestLevel);
          store.roundsCompleted = snap.roundsCompleted;
          store.autoDifficulty = snap.autoDifficulty;
          saveStore(store);
          syncDisplays();
        }
      });
      echoController.hydrate({
        level: store.preferredStartLevel,
        autoDifficulty: store.autoDifficulty,
        stars: store.stars,
        starProgress: store.starProgress || 0,
        bestLevel: store.bestLevel,
        roundsCompleted: store.roundsCompleted
      });
    }
    return echoController;
  }

  function ensureGarageController() {
    if (!garageController) {
      garageMountEl = document.createElement('div');
      garageMountEl.className = 'game-mount-slot';
      garageMountEl.hidden = true;
      gameMount.appendChild(garageMountEl);

      garageController = new GarageGameController(garageMountEl, celebrationStage, {
        onBack: () => showHome(),
        getStars: () => store.stars,
        maxVehicles: store.garageMaxVehicles,
        onStarEarned: () => {
          store.stars += 1;
          saveStore(store);
          if (echoController) {
            echoController.hydrate({ stars: store.stars });
          }
          syncDisplays();
          return store.stars;
        }
      });
    }
    return garageController;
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
    if (garageVoiceToggle) garageVoiceToggle.checked = Boolean(store.garageVoice);
    volumeSlider.value = String(Math.round(store.volume * 100));
    muteToggleBtn.textContent = store.muted ? '🔇 Coupé' : '🔊 Activé';

    levelPills.querySelectorAll('.level-pill').forEach((btn) => {
      const lv = Number(btn.dataset.level);
      btn.classList.toggle('is-active', lv === snap.level);
    });

    if (garageLimitPills) {
      garageLimitPills.querySelectorAll('.level-pill').forEach((btn) => {
        const lim = Number(btn.dataset.limit);
        btn.classList.toggle('is-active', lim === store.garageMaxVehicles);
      });
    }
    if (parentGarageLimitDesc) {
      parentGarageLimitDesc.textContent = store.garageMaxVehicles > 0
        ? `${store.garageMaxVehicles} véhicules par séance · Puis écran de fin « le garage fait dodo ! »`
        : 'Illimité · Pas de fin automatique';
    }
  }

  function stopAllGames() {
    if (echoController) echoController.stop();
    if (garageController) garageController.stop();
    if (echoMountEl) echoMountEl.hidden = true;
    if (garageMountEl) garageMountEl.hidden = true;
  }

  function showHome() {
    stopAllGames();
    gameScreen.hidden = true;
    homeScreen.hidden = false;
    syncDisplays();
  }

  function launchGame(gameId) {
    unlockAudio();
    tryLockLandscape();
    stopAllGames();

    if (gameId === 'echo-musical') {
      const ctrl = ensureEchoController();
      ctrl.hydrate({ stars: store.stars });
      homeScreen.hidden = true;
      gameScreen.hidden = false;
      echoMountEl.hidden = false;
      syncDisplays();
      ctrl.start();
    } else if (gameId === 'garage') {
      const ctrl = ensureGarageController();
      homeScreen.hidden = true;
      gameScreen.hidden = false;
      garageMountEl.hidden = false;
      syncDisplays();
      ctrl.start();
    }
  }

  // Bind events to pre-rendered Toybox cards
  function bindToyboxCards() {
    toyboxGrid.querySelectorAll('[data-launch]').forEach((btn) => {
      btn.addEventListener('click', () => launchGame(btn.dataset.launch));
    });

    const mysteryBtn = document.getElementById('mysteryBoxBtn');
    if (mysteryBtn) {
      mysteryBtn.addEventListener('click', () => {
        unlockAudio();
        playMysteryWiggle();
        mysteryBtn.classList.remove('is-wiggling');
        void mysteryBtn.offsetWidth;
        mysteryBtn.classList.add('is-wiggling');
        const rect = mysteryBtn.getBoundingClientRect();
        celebrationStage.burstAt(rect.left + rect.width / 2, rect.top + rect.height * 0.35, '#F59E0B', 10);
      });
    }
  }

  // =========================================================================
  // TODDLER-PROOF PARENT GATE (1.2s on Home, 1.8s inside active toddler games!)
  // =========================================================================
  const RING_CIRCUMFERENCE = 2 * Math.PI * 20;
  let holdStart = 0;
  let holdRaf = null;

  function getHoldMs() {
    return gameScreen.hidden ? 1200 : 1800;
  }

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
    const pct = Math.min(1, elapsed / getHoldMs());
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

  parentGateBtn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openParentDrawer();
    }
  });

  function openParentDrawer() {
    syncDisplays();
    refreshPwaUi();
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

  if (garageLimitPills) {
    garageLimitPills.querySelectorAll('.level-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lim = Number(btn.dataset.limit) || 0;
        store.garageMaxVehicles = lim;
        saveStore(store);
        if (garageController) {
          garageController.setMaxVehicles(lim);
        }
        syncDisplays();
      });
    });
  }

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

  if (garageVoiceToggle) {
    garageVoiceToggle.addEventListener('change', () => {
      store.garageVoice = garageVoiceToggle.checked;
      setVoiceEnabled(store.garageVoice);
      setGarageVoiceEnabled(store.garageVoice);
      saveStore(store);
      syncDisplays();
    });
  }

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
    if (garageController && garageController.starCountEl) {
      garageController.starCountEl.textContent = '0';
    }
    syncDisplays();
  });

  // Register offline PWA Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/boite-a-jeux/sw.js', { scope: '/boite-a-jeux/' }).catch(() => {});
    });
  }

  bindToyboxCards();
  refreshPwaUi();
  syncDisplays();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp, { once: true });
} else {
  initApp();
}
