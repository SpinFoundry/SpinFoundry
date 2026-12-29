/**
 * L'Atelier des Sons (Démarche Céline Alvarez) — Main Shell, Landscape PWA & Parent Drawer
 */

import { BASKETS, SOUNDS, SOUND_ORDER } from './js/curriculum.js';
import {
  preloadChimes,
  unlockAudio,
  setVolume,
  setMuted,
  speakPhoneme,
  loadCustomVoices,
  hasCustomVoice,
  saveCustomVoice,
  deleteCustomVoice,
  playWoodClick
} from './js/speech.js';
import { CelebrationStage } from './js/celebrations.js';
import { ModuleOeil } from './js/module-oeil.js';
import { ModuleRugueuses } from './js/module-rugueuses.js';
import { ModuleMots } from './js/module-mots.js';

const STORAGE_KEY = 'spinfoundry_atelier_alvarez_v1';

const DEFAULT_STORE = {
  stars: 0,
  autoDifficulty: true,
  enabledBaskets: [1, 2], // Ideal starting point for 3 ans 4 mois: Voyelles + M, L, S, F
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
  const voiceGrid = document.getElementById('voiceGrid');
  const autoDiffToggle = document.getElementById('autoDiffToggle');
  const muteToggleBtn = document.getElementById('muteToggleBtn');
  const volumeSlider = document.getElementById('volumeSlider');
  const resetStarsBtn = document.getElementById('resetStarsBtn');
  const parentInstallBtn = document.getElementById('parentInstallBtn');
  const pwaStatusDesc = document.getElementById('pwaStatusDesc');
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  let activeModule = null;
  let deferredInstallPrompt = null;
  let activeRecorder = null;
  let recordingSoundId = null;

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
  // PARENT DRAWER: BASKETS & OPTIONAL VOICE RECORDER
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

  function renderVoiceRecorder() {
    voiceGrid.innerHTML = SOUND_ORDER.map((id) => {
      const s = SOUNDS[id];
      const rec = hasCustomVoice(id);
      const active = recordingSoundId === id;
      const cls = ['voice-btn', `role-${s.role}`, rec ? 'has-rec' : '', active ? 'is-rec' : '']
        .filter(Boolean)
        .join(' ');
      return `
        <button type="button" class="${cls}" data-voice-id="${id}" title="Cliquer pour enregistrer (1,2 s) — Shift+clic pour effacer">
          <span>${active ? '⏺' : rec ? '✓' : '🎙️'}</span>
          <span>${s.grapheme}</span>
        </button>
      `;
    }).join('');

    voiceGrid.querySelectorAll('[data-voice-id]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const id = btn.dataset.voiceId;
        if (e.shiftKey && hasCustomVoice(id)) {
          await deleteCustomVoice(id);
          renderVoiceRecorder();
          return;
        }
        await recordOnePhoneme(id);
      });
    });
  }

  async function recordOnePhoneme(soundId) {
    if (activeRecorder) {
      try { activeRecorder.stop(); } catch (_) {}
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      speakPhoneme(soundId);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const rec = new MediaRecorder(stream);
      activeRecorder = rec;
      recordingSoundId = soundId;
      renderVoiceRecorder();

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        activeRecorder = null;
        recordingSoundId = null;
        if (chunks.length) {
          const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
          await saveCustomVoice(soundId, blob);
          speakPhoneme(soundId);
        }
        renderVoiceRecorder();
      };

      rec.start();
      setTimeout(() => {
        if (rec.state === 'recording') rec.stop();
      }, 1250);
    } catch (_) {
      activeRecorder = null;
      recordingSoundId = null;
      renderVoiceRecorder();
    }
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
    renderVoiceRecorder();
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
    if (!parentOverlay.hidden) renderVoiceRecorder();
  });

  refreshPwaUi();
  syncHomeDisplay();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp, { once: true });
} else {
  initApp();
}
