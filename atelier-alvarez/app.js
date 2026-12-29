/**
 * L'Atelier des Sons (Démarche Céline Alvarez) — Main Shell, Landscape PWA, Parent Drawer & Voice Studio
 */

import { BASKETS, SOUND_ORDER, WORDS } from './js/curriculum.js';
import {
  GUIDE_PHRASES,
  preloadChimes,
  unlockAudio,
  setVolume,
  setMuted,
  setHumanOnlyMode,
  loadCustomVoices,
  listClipKeys,
  playWoodClick
} from './js/speech.js';
import { CelebrationStage } from './js/celebrations.js';
import { ModuleOeil } from './js/module-oeil.js';
import { ModuleRugueuses } from './js/module-rugueuses.js';
import { ModuleMots } from './js/module-mots.js';
import { VoiceStudio } from './js/voice-studio.js';

const STORAGE_KEY = 'spinfoundry_atelier_alvarez_v1';

const DEFAULT_STORE = {
  stars: 0,
  autoDifficulty: true,
  enabledBaskets: [1, 2], // Ideal starting point for 3 ans 4 mois: Voyelles + M, L, S, F
  humanOnly: false,
  volume: 0.9,
  muted: false
};

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORE };
    const p = JSON.parse(raw);
    const baskets = Array.isArray(p.enabledBaskets) && p.enabledBaskets.length
      ? p.enabledBaskets.map(Number).filter((n) => n >= 1 && n <= 5)
      : [1, 2];
    return {
      ...DEFAULT_STORE,
      ...p,
      stars: Math.max(0, Math.round(Number(p.stars) || 0)),
      enabledBaskets: baskets.length ? baskets : [1, 2],
      humanOnly: Boolean(p.humanOnly),
      volume: Math.max(0, Math.min(1, Number(p.volume ?? 0.9))),
      muted: Boolean(p.muted),
      autoDifficulty: p.autoDifficulty !== undefined ? Boolean(p.autoDifficulty) : true
    };
  } catch (_) {
    return { ...DEFAULT_STORE };
  }
}

function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (_) {}
}

function tryLockLandscape() {
  try {
    if (screen && screen.orientation && typeof screen.orientation.lock === 'function') {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (_) {}
}

function isStandaloneMode() {
  return (
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) ||
    window.navigator.standalone === true
  );
}

function isIosSafari() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent || '') && !window.MSStream;
}

function initApp() {
  const store = loadStore();
  preloadChimes();
  setVolume(store.volume);
  setMuted(store.muted);
  setHumanOnlyMode(store.humanOnly);
  tryLockLandscape();

  const homeScreen = document.getElementById('homeScreen');
  const moduleScreen = document.getElementById('moduleScreen');
  const moduleMount = document.getElementById('moduleMount');
  const homeStarCount = document.getElementById('homeStarCount');
  const homeInstallBtn = document.getElementById('homeInstallBtn');
  const dismissRotateBtn = document.getElementById('dismissRotateBtn');

  const celebrationStage = new CelebrationStage(document.getElementById('celebrationCanvas'));

  // Parent drawer elements
  const parentGateBtn = document.getElementById('parentGateBtn');
  const parentRingFg = document.getElementById('parentRingFg');
  const parentOverlay = document.getElementById('parentOverlay');
  const parentCloseBtn = document.getElementById('parentCloseBtn');
  const basketList = document.getElementById('basketList');
  const openStudioBtn = document.getElementById('openStudioBtn');
  const parentVoiceSummary = document.getElementById('parentVoiceSummary');
  const studioOverlay = document.getElementById('studioOverlay');
  const autoDiffToggle = document.getElementById('autoDiffToggle');
  const muteToggleBtn = document.getElementById('muteToggleBtn');
  const volumeSlider = document.getElementById('volumeSlider');
  const resetStarsBtn = document.getElementById('resetStarsBtn');
  const parentInstallBtn = document.getElementById('parentInstallBtn');
  const pwaStatusDesc = document.getElementById('pwaStatusDesc');
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  let activeModule = null;
  let deferredInstallPrompt = null;

  const totalRecordables = SOUND_ORDER.length + WORDS.length + GUIDE_PHRASES.length;

  function updateVoiceSummary() {
    const count = listClipKeys().length;
    if (count === 0) {
      parentVoiceSummary.textContent = 'Enregistrez chaque son, chaque mot et chaque phrase pour remplacer la voix de robot.';
    } else {
      parentVoiceSummary.textContent = `${count} / ${totalRecordables} clips enregistrés avec votre voix (sauvegardés hors-ligne).`;
    }
  }

  const voiceStudio = new VoiceStudio(studioOverlay, {
    getStore: () => store,
    onHumanOnlyChange: (enabled) => {
      store.humanOnly = Boolean(enabled);
      setHumanOnlyMode(store.humanOnly);
      saveStore(store);
    },
    onClipsChanged: () => {
      updateVoiceSummary();
    }
  });

  openStudioBtn.addEventListener('click', () => {
    parentOverlay.hidden = true;
    voiceStudio.open();
  });

  if (dismissRotateBtn) {
    dismissRotateBtn.addEventListener('click', () => {
      document.body.classList.add('allow-portrait');
      celebrationStage.resize();
    });
  }

  window.addEventListener('orientationchange', () => {
    setTimeout(() => celebrationStage.resize(), 180);
  });

  // =========================================================================
  // PWA INSTALL & FULLSCREEN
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
      pwaStatusDesc.textContent = 'Utilisez le menu du navigateur (« Installer l’application ») pour l’ajouter.';
    }
  }

  async function triggerInstall() {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    try { await deferredInstallPrompt.userChoice; } catch (_) {}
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

  const updateFullscreenLabel = () => {
    fullscreenBtn.textContent = document.fullscreenElement
      ? '✕ Quitter le plein écran'
      : '⛶ Plein écran paysage';
  };
  document.addEventListener('fullscreenchange', updateFullscreenLabel);
  fullscreenBtn.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
        tryLockLandscape();
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch (_) {}
    updateFullscreenLabel();
  });
  updateFullscreenLabel();

  // =========================================================================
  // MODULE ROUTER
  // =========================================================================
  function syncHomeDisplay() {
    homeStarCount.textContent = String(store.stars);
    autoDiffToggle.checked = Boolean(store.autoDifficulty);
    volumeSlider.value = String(Math.round(store.volume * 100));
    muteToggleBtn.textContent = store.muted ? '🔇 Coupé' : '🔊 Activé';
  }

  function showHome() {
    if (activeModule) {
      activeModule.stop();
      activeModule = null;
    }
    moduleScreen.hidden = true;
    homeScreen.hidden = false;
    syncHomeDisplay();
  }

  const sharedCtx = {
    getStore: () => store,
    addStar: () => {
      store.stars += 1;
      saveStore(store);
      syncHomeDisplay();
      return store.stars;
    },
    onBack: showHome
  };

  function openModule(modId) {
    unlockAudio();
    tryLockLandscape();
    playWoodClick(2);

    if (activeModule) activeModule.stop();
    homeScreen.hidden = true;
    moduleScreen.hidden = false;

    if (modId === 'oeil') {
      activeModule = new ModuleOeil(moduleMount, celebrationStage, sharedCtx);
    } else if (modId === 'rugueuses') {
      activeModule = new ModuleRugueuses(moduleMount, celebrationStage, sharedCtx);
    } else if (modId === 'mots') {
      activeModule = new ModuleMots(moduleMount, celebrationStage, sharedCtx);
    }

    if (activeModule) activeModule.start();
  }

  document.querySelectorAll('[data-module]').forEach((btn) => {
    btn.addEventListener('click', () => openModule(btn.dataset.module));
  });

  // =========================================================================
  // PARENT DRAWER: SOUND BASKETS
  // =========================================================================
  function renderBasketSettings() {
    const enabled = new Set(store.enabledBaskets);
    basketList.innerHTML = BASKETS.map((b) => `
      <label class="basket-item">
        <div>
          <div class="basket-name">${b.title}</div>
          <div class="basket-letters">${b.desc}</div>
        </div>
        <input type="checkbox" data-basket="${b.id}" ${enabled.has(b.id) ? 'checked' : ''}>
      </label>
    `).join('');

    basketList.querySelectorAll('input[data-basket]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const checked = Array.from(basketList.querySelectorAll('input[data-basket]:checked'))
          .map((el) => Number(el.dataset.basket));
        if (checked.length === 0) {
          chk.checked = true;
          return;
        }
        store.enabledBaskets = checked;
        saveStore(store);
        if (activeModule && activeModule.refreshBaskets) {
          activeModule.refreshBaskets();
        }
      });
    });
  }

  // =========================================================================
  // TODDLER-PROOF PARENT GATE (Press & Hold 1.2s)
  // =========================================================================
  const HOLD_MS = 1200;
  const RING_C = 2 * Math.PI * 20;
  let holdStart = 0;
  let holdRaf = null;

  function resetHold() {
    if (holdRaf) cancelAnimationFrame(holdRaf);
    holdRaf = null;
    holdStart = 0;
    parentGateBtn.classList.remove('is-holding');
    parentRingFg.style.strokeDashoffset = String(RING_C);
  }

  function stepHold(ts) {
    if (!holdStart) return;
    const pct = Math.min(1, (ts - holdStart) / HOLD_MS);
    parentRingFg.style.strokeDashoffset = String(RING_C * (1 - pct));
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
    syncHomeDisplay();
    refreshPwaUi();
    renderBasketSettings();
    updateVoiceSummary();
    parentOverlay.hidden = false;
  }

  parentCloseBtn.addEventListener('click', () => { parentOverlay.hidden = true; });
  parentOverlay.addEventListener('click', (e) => {
    if (e.target === parentOverlay) parentOverlay.hidden = true;
  });

  autoDiffToggle.addEventListener('change', () => {
    store.autoDifficulty = autoDiffToggle.checked;
    saveStore(store);
    if (activeModule && activeModule.setAutoDifficulty) {
      activeModule.setAutoDifficulty(store.autoDifficulty);
    }
  });

  volumeSlider.addEventListener('input', () => {
    store.volume = Number(volumeSlider.value) / 100;
    if (store.volume > 0 && store.muted) {
      store.muted = false;
      setMuted(false);
    }
    setVolume(store.volume);
    saveStore(store);
    syncHomeDisplay();
  });

  muteToggleBtn.addEventListener('click', () => {
    store.muted = !store.muted;
    setMuted(store.muted);
    saveStore(store);
    syncHomeDisplay();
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
    saveStore(store);
    syncHomeDisplay();
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/atelier-alvarez/sw.js', { scope: '/atelier-alvarez/' }).catch(() => {});
    });
  }

  loadCustomVoices().then(() => {
    updateVoiceSummary();
    if (!studioOverlay.hidden) voiceStudio.render();
  });

  refreshPwaUi();
  syncHomeDisplay();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp, { once: true });
} else {
  initApp();
}
