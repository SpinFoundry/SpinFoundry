(function () {
  'use strict';

  /* ═════════════════════════════════════════════
     1. INITIAL SEED RECIPES (8 COMPLETE EXAMPLES)
     ═════════════════════════════════════════════ */
  const SEED_MEALS = [
    {
      id: 'seed_1',
      name: 'Spaghetti Bolognaise',
      type: 'meat',
      season: 'all',
      calorieLevel: 'medium',
      prepTime: 'medium',
      category: 'main',
      tags: 'pâtes;italien;familial',
      recipeUrl: '',
      photo: '',
      ingredients: [
        '400g de spaghetti',
        '350g de bœuf haché',
        '400g de pulpe de tomates',
        '1 oignon et 1 gousse d\'ail',
        '1 carotte en petits dés',
        'Huile d\'olive, origan, parmesan'
      ],
      steps: [
        'Faire revenir l\'oignon, l\'ail et la carotte dans un filet d\'huile d\'olive.',
        'Ajouter la viande hachée et faire dorer 5 minutes.',
        'Verser la pulpe de tomates, l\'origan et laisser mijoter 20 minutes.',
        'Cuire les spaghetti al dente et servir avec la sauce et du parmesan.'
      ]
    },
    {
      id: 'seed_2',
      name: 'Salade Grecque',
      type: 'veggie',
      season: 'summer',
      calorieLevel: 'low',
      prepTime: 'quick',
      category: 'starter',
      tags: 'frais;été;tomates;feta',
      recipeUrl: '',
      photo: '',
      ingredients: [
        '3 tomates mûres',
        '1 concombre',
        '150g de feta',
        '1/2 oignon rouge',
        'Olives noires de Kalamata',
        'Huile d\'olive, origan, citron'
      ],
      steps: [
        'Couper les tomates et le concombre en morceaux généreux.',
        'Émincer finement l\'oignon rouge et ajouter les olives et la feta.',
        'Assaisonner avec huile d\'olive, jus de citron et origan.'
      ]
    },
    {
      id: 'seed_3',
      name: 'Saumon rôti et légumes',
      type: 'fish',
      season: 'all',
      calorieLevel: 'medium',
      prepTime: 'quick',
      category: 'main',
      tags: 'poisson;four;sain',
      recipeUrl: '',
      photo: '',
      ingredients: [
        '2 pavés de saumon',
        '1 brocoli en fleurettes',
        '2 carottes en bâtonnets',
        '1 citron',
        'Huile d\'olive, aneth, sel et poivre'
      ],
      steps: [
        'Préchauffer le four à 200°C et disposer les légumes huilés sur une plaque.',
        'Enfourner les légumes 10 minutes, puis ajouter les pavés de saumon.',
        'Arroser de citron et d\'aneth et poursuivre la cuisson 12 minutes.'
      ]
    },
    {
      id: 'seed_4',
      name: 'Risotto aux fruits de mer',
      type: 'seafood',
      season: 'winter',
      calorieLevel: 'high',
      prepTime: 'long',
      category: 'main',
      tags: 'italien;fruits de mer;riz',
      recipeUrl: '',
      photo: '',
      ingredients: [
        '250g de riz Arborio',
        '300g de mélange de fruits de mer',
        '1 échalote et 1 gousse d\'ail',
        '75cl de bouillon chaud',
        '10cl de vin blanc sec',
        'Persil frais et beurre'
      ],
      steps: [
        'Faire revenir l\'échalote puis nacrer le riz 2 minutes.',
        'Déglacer au vin blanc puis mouiller louche par louche au bouillon chaud (18 min).',
        'Saisir les fruits de mer à l\'ail séparément 3 minutes.',
        'Incorporer les fruits de mer, une noix de beurre et le persil hors du feu.'
      ]
    },
    {
      id: 'seed_5',
      name: 'Tarte aux pommes',
      type: 'veggie',
      season: 'autumn',
      calorieLevel: 'medium',
      prepTime: 'long',
      category: 'dessert',
      tags: 'sucré;dessert;four',
      recipeUrl: '',
      photo: '',
      ingredients: [
        '1 pâte brisée',
        '4 pommes Golden ou Gala',
        '150g de compote de pommes',
        '20g de beurre',
        '1 sachet de sucre vanillé et cannelle'
      ],
      steps: [
        'Foncer un moule avec la pâte brisée et étaler la compote au fond.',
        'Disposer les pommes épluchées en fines lamelles.',
        'Parsemer de beurre, sucre vanillé et cannelle, puis cuire 35 min à 190°C.'
      ]
    },
    {
      id: 'seed_6',
      name: 'Ratatouille',
      type: 'veggie',
      season: 'summer',
      calorieLevel: 'low',
      prepTime: 'medium',
      category: 'main',
      tags: 'légumes;été;provence',
      recipeUrl: '',
      photo: '',
      ingredients: [
        '2 courgettes',
        '1 aubergine',
        '1 poivron rouge',
        '4 tomates',
        '1 oignon et 2 gousses d\'ail',
        'Herbes de Provence et huile d\'olive'
      ],
      steps: [
        'Couper tous les légumes en dés réguliers.',
        'Faire revenir séparément aubergine, courgettes et poivron dans l\'huile d\'olive.',
        'Réunir avec l\'oignon, l\'ail, les tomates et les herbes et mijoter 30 minutes.'
      ]
    },
    {
      id: 'seed_7',
      name: 'Poulet rôti aux herbes et pommes de terre',
      type: 'meat',
      season: 'all',
      calorieLevel: 'medium',
      prepTime: 'long',
      category: 'main',
      tags: 'poulet;four;dimanche',
      recipeUrl: '',
      photo: '',
      ingredients: [
        '4 cuisses de poulet',
        '600g de pommes de terre grenaille',
        '2 gousses d\'ail en chemise',
        'Thym, romarin, huile d\'olive'
      ],
      steps: [
        'Préchauffer le four à 200°C et disposer le poulet et les pommes de terre dans un plat.',
        'Arroser d\'huile d\'olive, ajouter l\'ail et les herbes.',
        'Rôtir 45 minutes en arrosant à mi-cuisson.'
      ]
    },
    {
      id: 'seed_8',
      name: 'Dahl de lentilles corail au lait de coco',
      type: 'veggie',
      season: 'winter',
      calorieLevel: 'medium',
      prepTime: 'quick',
      category: 'main',
      tags: 'indien;épices;rapide',
      recipeUrl: '',
      photo: '',
      ingredients: [
        '250g de lentilles corail',
        '20cl de lait de coco',
        '400g de tomates concassées',
        '1 oignon, ail et gingembre frais',
        '1 c.à.s de curry doux et curcuma',
        'Coriandre fraîche'
      ],
      steps: [
        'Faire revenir l\'oignon, l\'ail, le gingembre et les épices 2 minutes.',
        'Ajouter les lentilles rincées, les tomates, le lait de coco et 30cl d\'eau.',
        'Laisser mijoter 15 minutes à feu doux jusqu\'à consistance crémeuse.'
      ]
    }
  ];

  const DAYS_FR = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

  const DEFAULT_HOUSEHOLD_USERNAME = 'famille';
  const KEY_ACTIVE_USER = 'spinfoundry_mpr_active_user_v2';
  const KEY_VIEW_MODE = 'spinfoundry_mpr_view_mode';
  const KEY_PIN_PREFIX = 'spinfoundry_mpr_pin_';
  const KEY_SNAPSHOT_PREFIX = 'spinfoundry_mpr_snapshot_';
  const KEY_AI_WORKER_URL = 'spinfoundry_mpr_ai_worker_url';
  const KEY_AI_PROVIDER = 'spinfoundry_mpr_ai_provider';
  const KEY_DEEPSEEK_OBF = 'spinfoundry_mpr_ds_k';
  const DEFAULT_AI_WORKER_URL = 'https://steep-poetry-3150.spinfoundry.workers.dev';
  const DEFAULT_SETTINGS = {
    dietProportions: { veggie: 40, meat: 30, fish: 20, seafood: 10 },
    excludedTags: [],
    mainCoursesOnly: true,
    avoidDuplicates: true,
    favorCurrentSeason: true
  };

  /* ═════════════════════════════════════════════
     2. STATE & HELPERS
     ═════════════════════════════════════════════ */
  const rawStoredUser = localStorage.getItem(KEY_ACTIVE_USER);
  let currentUsername = rawStoredUser === null
    ? DEFAULT_HOUSEHOLD_USERNAME
    : (rawStoredUser === '__guest__' ? '' : rawStoredUser);
  let meals = [];
  let localTrash = [];
  let remoteTrashCount = 0;
  let weeklyPlans = [];
  let settings = cloneDefaultSettings();
  let shopChecked = {};
  let shopExtraItems = [];
  let viewMode = localStorage.getItem(KEY_VIEW_MODE) === 'list' ? 'list' : 'grid';
  let pinUnlocked = false;
  let isCheckingRemote = false;
  let lastRemoteCheckAt = 0;
  let pendingSync = false;
  let pendingOps = { upserts: {}, softDeletes: [], restores: [], plannerDirty: false, settingsDirty: false };
  let lastRemoteFingerprint = '';
  let lastSyncAt = null;
  let syncIntervalId = null;

  // Catalog filters
  let activeFilter = 'all';
  let activeFilterCat = 'all';
  let activeFilterSeason = 'all';
  let activeFilterQuick = false;
  let activeSort = 'recent';
  let searchQuery = '';

  // Modals & transient state
  let currentEditingMealId = null;
  let currentViewingMealId = null;
  let currentSlotPicking = null;
  let currentPlanModalSource = null; // { type: 'ai' } | { type: 'meal', mealId }
  let swapSource = null; // { dayIndex, slot } | null
  let currentEditorPhotoBase64 = '';
  let d1Connected = false;
  let isFetchingD1 = false;

  // AI state
  let currentAiSuggestion = null;
  let activeAiCourse = 'all';
  let activeAiDiet = 'all';

  function cloneDefaultSettings() {
    return {
      dietProportions: { ...DEFAULT_SETTINGS.dietProportions },
      excludedTags: [],
      mainCoursesOnly: true,
      avoidDuplicates: true,
      favorCurrentSeason: true
    };
  }

  function getEffectiveUserId() {
    if (currentUsername && currentUsername.trim()) {
      const clean = currentUsername.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
      return clean ? 'usr_' + clean : '';
    }
    return '';
  }

  function getCacheKey() {
    return 'spinfoundry_mpr_cache_' + (getEffectiveUserId() || 'guest');
  }

  function generateMealId(prefix = 'meal') {
    const uidPart = (getEffectiveUserId() || 'guest').slice(0, 12);
    return `${prefix}_${uidPart}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function getCurrentSeason() {
    const m = new Date().getMonth() + 1;
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    if (m >= 9 && m <= 11) return 'autumn';
    return 'winter';
  }

  function getTodayDayIndex() {
    // JS Sunday=0..Saturday=6 -> Monday=0..Sunday=6
    return (new Date().getDay() + 6) % 7;
  }

  function normalizeSearch(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function getMealTagsList(meal) {
    return String(meal?.tags || '').split(/[;,]+/).map((t) => t.trim()).filter(Boolean);
  }

  function getTopCatalogTags(limit = 8) {
    const counts = new Map();
    const displayNames = new Map();
    meals.forEach((m) => {
      getMealTagsList(m).forEach((t) => {
        const key = normalizeSearch(t);
        if (!key) return;
        counts.set(key, (counts.get(key) || 0) + 1);
        if (!displayNames.has(key)) displayNames.set(key, t);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([key, count]) => ({ label: displayNames.get(key), count }));
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(val) {
    const s = String(val || '').trim();
    if (!s) return '';
    return /^https?:\/\//i.test(s) ? s : '';
  }

  function sanitizePhoto(val) {
    const s = String(val || '').trim();
    if (!s) return '';
    if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(s) || /^https?:\/\//i.test(s)) {
      return s;
    }
    return '';
  }

  function parseListField(val) {
    if (Array.isArray(val)) {
      return val.map((x) => String(x || '').trim()).filter(Boolean);
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed) return [];
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((x) => String(x || '').trim()).filter(Boolean);
        }
      } catch (_) {}
      return trimmed.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    }
    return [];
  }

  function normalizeMeal(m) {
    return {
      id: String(m.id || generateMealId()),
      name: String(m.name || 'Sans titre').trim() || 'Sans titre',
      type: ['veggie', 'meat', 'fish', 'seafood'].includes(m.type) ? m.type : 'veggie',
      season: ['all', 'spring', 'summer', 'autumn', 'winter'].includes(m.season) ? m.season : 'all',
      calorieLevel: ['low', 'medium', 'high'].includes(m.calorieLevel || m.calorie_level)
        ? (m.calorieLevel || m.calorie_level)
        : 'medium',
      prepTime: ['quick', 'medium', 'long'].includes(m.prepTime || m.prep_time)
        ? (m.prepTime || m.prep_time)
        : 'medium',
      category: ['starter', 'main', 'dessert'].includes(m.category) ? m.category : 'main',
      tags: String(m.tags || ''),
      recipeUrl: sanitizeUrl(m.recipeUrl || m.recipe_url),
      photo: sanitizePhoto(m.photo),
      ingredients: parseListField(m.ingredients),
      steps: parseListField(m.steps),
      updatedAt: String(m.updatedAt || m.updated_at || new Date().toISOString())
    };
  }

  async function hashHouseholdPin(pin) {
    const raw = 'mpr_pin_v1:' + String(pin || '').trim();
    const data = new TextEncoder().encode(raw);
    if (window.crypto && window.crypto.subtle) {
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Fallback if crypto.subtle is unavailable (non-HTTPS dev)
    throw new Error('WebCrypto SHA-256 requis (ouvrez le site en HTTPS).');
  }

  function getStoredPinHash(uid = getEffectiveUserId()) {
    if (!uid) return '';
    return deobfuscateSecret(localStorage.getItem(KEY_PIN_PREFIX + uid) || '');
  }

  function setStoredPinHash(pinHash, uid = getEffectiveUserId()) {
    if (!uid) return;
    if (pinHash) {
      localStorage.setItem(KEY_PIN_PREFIX + uid, obfuscateSecret(pinHash));
    } else {
      localStorage.removeItem(KEY_PIN_PREFIX + uid);
    }
  }

  function getAuthHeaders(extra = {}) {
    const uid = getEffectiveUserId();
    const pinHash = getStoredPinHash(uid);
    const headers = { ...extra };
    if (uid) headers['X-User-Id'] = uid;
    if (pinHash) headers['X-Household-Pin'] = pinHash;
    return headers;
  }

  function promptHouseholdPin(errorMsg = '') {
    const modal = document.getElementById('modalUserAccount');
    const alertBox = document.getElementById('pinModalAlert');
    const inputPin = document.getElementById('inputPinModal');
    updateUserUI();
    if (alertBox) {
      alertBox.textContent = '🔒 ' + (errorMsg || `Code PIN requis pour accéder au foyer @${currentUsername || DEFAULT_HOUSEHOLD_USERNAME}.`);
      alertBox.classList.remove('hidden');
    }
    if (modal) modal.classList.remove('hidden');
    if (inputPin) {
      inputPin.value = '';
      inputPin.focus();
    }
  }

  function normalizePlan(p) {
    return {
      dayIndex: Number(p.dayIndex ?? p.day_index ?? 0),
      slot: p.slot === 'dinner' ? 'dinner' : 'lunch',
      mealId: p.mealId ?? p.meal_id ?? null,
      isLocked: Boolean(p.isLocked ?? p.is_locked)
    };
  }

  function ensureFull14Slots(list) {
    const map = new Map();
    (list || []).forEach((item) => {
      const n = normalizePlan(item);
      if (n.dayIndex >= 0 && n.dayIndex <= 6) {
        map.set(`${n.dayIndex}_${n.slot}`, n);
      }
    });
    const full = [];
    for (let day = 0; day < 7; day++) {
      for (const slot of ['lunch', 'dinner']) {
        full.push(map.get(`${day}_${slot}`) || { dayIndex: day, slot, mealId: null, isLocked: false });
      }
    }
    return full;
  }

  /* ═════════════════════════════════════════════
     3. TOAST & CUSTOM CONFIRMATION DIALOG
     ═════════════════════════════════════════════ */
  let toastTimer = null;

  function showToast(message, variant = 'info', duration = 3000) {
    const el = document.getElementById('mprToast');
    if (!el) return;
    el.textContent = message;
    el.className = 'mpr-toast is-visible' + (variant !== 'info' ? ` toast-${variant}` : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('is-visible');
    }, duration);
  }

  let confirmResolver = null;
  let confirmRequiredWord = '';

  function openConfirmDialog({ title = 'Confirmation', message = '', okLabel = 'Confirmer', danger = false, requireWord = '' }) {
    return new Promise((resolve) => {
      confirmResolver = resolve;
      confirmRequiredWord = String(requireWord || '').trim().toUpperCase();
      const modal = document.getElementById('modalConfirm');
      const titleEl = document.getElementById('confirmModalTitle');
      const msgEl = document.getElementById('confirmModalMessage');
      const okBtn = document.getElementById('btnConfirmOk');
      const inputWrap = document.getElementById('confirmInputWrap');
      const inputHint = document.getElementById('confirmInputHint');
      const inputEl = document.getElementById('confirmModalInput');

      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;
      if (okBtn) {
        okBtn.textContent = okLabel;
        okBtn.className = danger
          ? 'btn-tap px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-mono font-bold uppercase shadow-sm'
          : 'btn-tap px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-mono font-bold uppercase shadow-sm';
        okBtn.disabled = Boolean(confirmRequiredWord);
      }
      if (inputWrap && inputEl && inputHint) {
        if (confirmRequiredWord) {
          inputWrap.classList.remove('hidden');
          inputHint.textContent = `Tapez « ${confirmRequiredWord} » pour confirmer :`;
          inputEl.value = '';
          inputEl.placeholder = confirmRequiredWord;
        } else {
          inputWrap.classList.add('hidden');
          inputEl.value = '';
        }
      }
      if (modal) modal.classList.remove('hidden');
      if (confirmRequiredWord && inputEl) inputEl.focus();
    });
  }

  function resolveConfirmDialog(value) {
    if (value && confirmRequiredWord) {
      const inputEl = document.getElementById('confirmModalInput');
      if (!inputEl || inputEl.value.trim().toUpperCase() !== confirmRequiredWord) {
        showToast(`Veuillez taper ${confirmRequiredWord} pour confirmer.`, 'warn');
        return;
      }
    }
    confirmRequiredWord = '';
    const modal = document.getElementById('modalConfirm');
    if (modal) modal.classList.add('hidden');
    if (confirmResolver) {
      const fn = confirmResolver;
      confirmResolver = null;
      fn(value);
    }
  }

  /* ═════════════════════════════════════════════
     4. LOCAL OFFLINE CACHE MIRROR & AUTO-SNAPSHOTS
     ═════════════════════════════════════════════ */
  function createAutoSnapshot(reason = 'Sauvegarde auto') {
    if (meals.length === 0) return;
    try {
      const key = KEY_SNAPSHOT_PREFIX + (getEffectiveUserId() || 'guest');
      const snap = {
        reason,
        createdAt: new Date().toISOString(),
        meals: meals.map((m) => ({ ...m, photo: '' })),
        weeklyPlans,
        settings
      };
      localStorage.setItem(key, JSON.stringify(snap));
      updateSnapshotUI();
    } catch (_) {}
  }

  function updateSnapshotUI() {
    const lbl = document.getElementById('lblAutoSnapshotMeta');
    const btn = document.getElementById('btnRestoreAutoSnapshot');
    if (!lbl || !btn) return;
    try {
      const raw = localStorage.getItem(KEY_SNAPSHOT_PREFIX + (getEffectiveUserId() || 'guest'));
      if (!raw) {
        lbl.textContent = "Aucun snapshot automatique enregistré pour l'instant.";
        btn.classList.add('hidden');
        return;
      }
      const snap = JSON.parse(raw);
      const dt = new Date(snap.createdAt);
      const formatted = isNaN(dt.getTime()) ? snap.createdAt : dt.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
      lbl.textContent = `${snap.reason || 'Snapshot'} (${formatted}) — ${(snap.meals || []).length} recette(s).`;
      btn.classList.remove('hidden');
    } catch (_) {
      btn.classList.add('hidden');
    }
  }

  async function restoreAutoSnapshot() {
    try {
      const raw = localStorage.getItem(KEY_SNAPSHOT_PREFIX + (getEffectiveUserId() || 'guest'));
      if (!raw) return;
      const snap = JSON.parse(raw);
      const ok = await openConfirmDialog({
        title: 'Restaurer le snapshot automatique',
        message: `Fusionner les ${(snap.meals || []).length} recette(s) du snapshot avec votre carnet actuel ?`,
        okLabel: 'Restaurer'
      });
      if (!ok) return;

      const addedOrUpdated = [];
      (snap.meals || []).forEach((sm) => {
        const norm = normalizeMeal({ ...sm, updatedAt: new Date().toISOString() });
        const existing = meals.find((m) => m.id === norm.id || m.name.toLowerCase() === norm.name.toLowerCase());
        if (!existing) {
          meals.push(norm);
          addedOrUpdated.push(norm);
        }
      });

      if (addedOrUpdated.length > 0) {
        await persistAllMealsRemote(addedOrUpdated);
      }
      renderMeals();
      renderPlanning();
      updateAiUI();
      showToast(`Snapshot restauré (${addedOrUpdated.length} recette(s) récupérée(s)) !`, 'success');
    } catch (err) {
      showToast('Erreur restauration snapshot : ' + err.message, 'error');
    }
  }

  function hasPendingOps() {
    return pendingSync
      || Object.keys(pendingOps.upserts || {}).length > 0
      || (pendingOps.softDeletes || []).length > 0
      || (pendingOps.restores || []).length > 0
      || Boolean(pendingOps.plannerDirty)
      || Boolean(pendingOps.settingsDirty);
  }

  function saveLocalCache() {
    try {
      const payload = {
        meals,
        localTrash,
        remoteTrashCount,
        weeklyPlans,
        settings,
        shopChecked,
        shopExtraItems,
        pendingSync: hasPendingOps(),
        pendingOps,
        updatedAt: Date.now()
      };
      localStorage.setItem(getCacheKey(), JSON.stringify(payload));
    } catch (err) {
      try {
        const slimMeals = meals.map((m) => ({ ...m, photo: '' }));
        localStorage.setItem(getCacheKey(), JSON.stringify({
          meals: slimMeals,
          localTrash,
          remoteTrashCount,
          weeklyPlans,
          settings,
          shopChecked,
          pendingSync: hasPendingOps(),
          pendingOps,
          updatedAt: Date.now()
        }));
      } catch (_) {}
    }
  }

  function loadLocalCache() {
    try {
      const raw = localStorage.getItem(getCacheKey());
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.meals)) {
        meals = parsed.meals.map(normalizeMeal);
      }
      if (Array.isArray(parsed.localTrash)) {
        localTrash = parsed.localTrash;
      }
      if (typeof parsed.remoteTrashCount === 'number') {
        remoteTrashCount = parsed.remoteTrashCount;
      }
      if (Array.isArray(parsed.weeklyPlans)) {
        weeklyPlans = ensureFull14Slots(parsed.weeklyPlans);
      } else {
        initEmptyWeeklyPlans();
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        settings = mergeSettings(parsed.settings);
      }
      if (parsed.shopChecked && typeof parsed.shopChecked === 'object') {
        shopChecked = parsed.shopChecked;
      }
      if (Array.isArray(parsed.shopExtraItems)) {
        shopExtraItems = parsed.shopExtraItems.map((x) => String(x || '').trim()).filter(Boolean);
      }
      if (parsed.pendingOps && typeof parsed.pendingOps === 'object') {
        pendingOps = {
          upserts: parsed.pendingOps.upserts || {},
          softDeletes: Array.isArray(parsed.pendingOps.softDeletes) ? parsed.pendingOps.softDeletes : [],
          restores: Array.isArray(parsed.pendingOps.restores) ? parsed.pendingOps.restores : [],
          plannerDirty: Boolean(parsed.pendingOps.plannerDirty),
          settingsDirty: Boolean(parsed.pendingOps.settingsDirty)
        };
      }
      pendingSync = Boolean(parsed.pendingSync) || hasPendingOps();
      return true;
    } catch (_) {
      return false;
    }
  }

  function mergeSettings(incoming) {
    const base = cloneDefaultSettings();
    if (!incoming || typeof incoming !== 'object') return base;
    if (incoming.dietProportions) {
      base.dietProportions = {
        veggie: Number(incoming.dietProportions.veggie ?? 40),
        meat: Number(incoming.dietProportions.meat ?? 30),
        fish: Number(incoming.dietProportions.fish ?? 20),
        seafood: Number(incoming.dietProportions.seafood ?? 10)
      };
    }
    if (Array.isArray(incoming.excludedTags)) {
      base.excludedTags = incoming.excludedTags.map((t) => String(t).trim().toLowerCase()).filter(Boolean);
    }
    if (typeof incoming.mainCoursesOnly === 'boolean') base.mainCoursesOnly = incoming.mainCoursesOnly;
    if (typeof incoming.avoidDuplicates === 'boolean') base.avoidDuplicates = incoming.avoidDuplicates;
    if (typeof incoming.favorCurrentSeason === 'boolean') base.favorCurrentSeason = incoming.favorCurrentSeason;
    return base;
  }

  function updateOfflineBanner() {
    const banner = document.getElementById('offlineBanner');
    const txt = document.getElementById('offlineBannerText');
    const retryBtn = document.getElementById('btnRetryOfflineSync');
    if (!banner) return;

    const isOffline = !navigator.onLine;
    const uid = getEffectiveUserId();

    if (isOffline) {
      banner.classList.remove('hidden');
      if (txt) {
        txt.textContent = uid
          ? 'Mode hors-ligne — vos recettes et votre planning restent consultables et modifiables localement.'
          : 'Mode hors-ligne — vos données locales sont accessibles sans connexion.';
      }
      if (retryBtn) retryBtn.classList.add('hidden');
    } else if (uid && pendingSync) {
      banner.classList.remove('hidden');
      if (txt) txt.textContent = 'Des modifications hors-ligne sont en attente de synchronisation vers Cloudflare D1.';
      if (retryBtn) retryBtn.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  /* ═════════════════════════════════════════════
     5. CLOUDFLARE D1 SQL SYNC ENGINE
     ═════════════════════════════════════════════ */
  function initEmptyWeeklyPlans() {
    weeklyPlans = ensureFull14Slots([]);
  }

  function initEmptyState() {
    meals = [];
    initEmptyWeeklyPlans();
    settings = cloneDefaultSettings();
    shopChecked = {};
    pendingSync = false;
    updateSettingsUI();
  }

  function updateUserUI() {
    const btnHeader = document.getElementById('lblHeaderUser');
    const dotHeader = document.getElementById('headerUserDot');
    const badgeSettings = document.getElementById('badgeAccountStatus');
    const inputSettings = document.getElementById('inputUsernameSettings');
    const btnLoginSettings = document.getElementById('btnLoginUsernameSettings');
    const lblModalAccount = document.getElementById('lblModalCurrentAccount');
    const inputModal = document.getElementById('inputUsernameModal');
    const btnLogoutModal = document.getElementById('btnLogoutAccountModal');
    const lblUid = document.getElementById('lblUserIdDisplay');

    const effId = getEffectiveUserId();
    if (lblUid) lblUid.textContent = effId || 'Mode Invité (Local)';

    if (currentUsername && currentUsername.trim()) {
      const display = '@' + currentUsername.trim();
      const locked = !pinUnlocked && !getStoredPinHash(effId);
      if (btnHeader) btnHeader.textContent = locked ? `🔒 ${display}` : display;
      if (dotHeader) {
        dotHeader.className = locked
          ? 'w-2 h-2 rounded-full bg-amber-500'
          : 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse';
      }
      if (badgeSettings) {
        badgeSettings.className = locked
          ? 'text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200'
          : 'text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200';
        badgeSettings.textContent = locked ? `🔒 PIN requis : ${display}` : `● Connecté : ${display}`;
      }
      if (inputSettings) inputSettings.value = currentUsername.trim();
      if (btnLoginSettings) btnLoginSettings.textContent = 'Changer';
      if (lblModalAccount) lblModalAccount.textContent = display;
      if (inputModal) inputModal.value = currentUsername.trim();
      if (btnLogoutModal) btnLogoutModal.classList.remove('hidden');
    } else {
      if (btnHeader) btnHeader.textContent = '👤 Invité';
      if (dotHeader) dotHeader.className = 'w-2 h-2 rounded-full bg-slate-400';
      if (badgeSettings) {
        badgeSettings.className = 'text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200';
        badgeSettings.textContent = '○ Mode Invité (Local)';
      }
      if (inputSettings) inputSettings.value = '';
      if (btnLoginSettings) btnLoginSettings.textContent = 'Se connecter';
      if (lblModalAccount) lblModalAccount.textContent = 'Mode Invité (Local)';
      if (inputModal) inputModal.value = '';
      if (btnLogoutModal) btnLogoutModal.classList.add('hidden');
    }
  }

  function generatePrivateUsername() {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    let suffix = '';
    for (let i = 0; i < 8; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    return 'chef_' + suffix;
  }

  function updateTrashBadge() {
    const el = document.getElementById('badgeTrashCount');
    if (!el) return;
    const count = getEffectiveUserId() ? remoteTrashCount : localTrash.length;
    el.textContent = String(count);
  }

  function updateLastSyncUI() {
    const el = document.getElementById('lblLastSyncTime');
    if (!el) return;
    if (!currentUsername) {
      el.textContent = 'Mode invité local (connectez @famille pour la synchro multi-téléphones)';
      return;
    }
    if (lastSyncAt) {
      const t = lastSyncAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      el.textContent = `Dernière synchro : ${t} · auto (30s + retour app)`;
    } else {
      el.textContent = 'Synchro auto active (toutes les 30s + au retour sur l\'app)';
    }
  }

  async function loginWithUsername(newUsername, rawPin = '') {
    const trimmed = (newUsername || '').trim();
    if (!trimmed) {
      if (currentUsername) {
        const ok = await openConfirmDialog({
          title: 'Déconnexion',
          message: 'Passer en mode invité local ? Vos données Cloud resteront protégées sur Cloudflare D1.',
          okLabel: 'Se déconnecter'
        });
        if (!ok) return;
        currentUsername = '';
        localStorage.setItem(KEY_ACTIVE_USER, '__guest__');
        lastRemoteFingerprint = '';
        lastSyncAt = null;
        updateUserUI();
        updateLastSyncUI();
        if (!loadLocalCache()) {
          initEmptyState();
          meals = SEED_MEALS.map((m) => normalizeMeal({ ...m, id: generateMealId('seed') }));
          saveLocalCache();
        }
        updateSettingsUI();
        updateTrashBadge();
        updateSnapshotUI();
        renderMeals();
        renderPlanning();
        updateAiUI();
        updateOfflineBanner();
        showToast('Passé en mode invité local.', 'info');
      }
      return;
    }

    const cleanName = trimmed.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    if (!cleanName) {
      showToast('Identifiant invalide (utilisez lettres, chiffres, - ou _).', 'warn');
      return;
    }

    const targetUid = 'usr_' + cleanName;
    let pinHashToUse = getStoredPinHash(targetUid);
    if (rawPin && rawPin.trim()) {
      try {
        pinHashToUse = await hashHouseholdPin(rawPin.trim());
      } catch (err) {
        showToast(err.message, 'error');
        return;
      }
    }

    // Verify PIN with server if online
    if (navigator.onLine) {
      try {
        const headers = { 'Content-Type': 'application/json', 'X-User-Id': targetUid };
        if (pinHashToUse) headers['X-Household-Pin'] = pinHashToUse;
        const res = await fetch('/api/pin', {
          method: 'POST',
          headers,
          body: JSON.stringify({ action: 'verify' })
        });
        if (res.status === 401) {
          const data = await res.json().catch(() => ({}));
          currentUsername = cleanName;
          localStorage.setItem(KEY_ACTIVE_USER, currentUsername);
          updateUserUI();
          promptHouseholdPin(data.error || 'Code PIN foyer requis ou incorrect.');
          showToast(data.error || 'Code PIN incorrect.', 'error');
          return;
        }
        if (res.ok && pinHashToUse) {
          setStoredPinHash(pinHashToUse, targetUid);
        }
      } catch (_) {}
    } else if (pinHashToUse) {
      setStoredPinHash(pinHashToUse, targetUid);
    }

    currentUsername = cleanName;
    localStorage.setItem(KEY_ACTIVE_USER, currentUsername);
    lastRemoteFingerprint = '';
    const alertBox = document.getElementById('pinModalAlert');
    if (alertBox) alertBox.classList.add('hidden');
    updateUserUI();
    updateSnapshotUI();

    const hadCache = loadLocalCache();
    if (hadCache) {
      updateSettingsUI();
      updateTrashBadge();
      renderMeals();
      renderPlanning();
    }

    const synced = await fetchUserDataFromD1();
    if (synced) {
      showToast(`Connecté au foyer @${currentUsername} !`, 'success');
    }
  }

  async function checkD1Status() {
    if (!navigator.onLine) {
      updateD1Badge({ d1Bound: false, d1Connected: false, tablesCreated: false, offline: true });
      return false;
    }
    try {
      const uid = getEffectiveUserId() || 'check';
      const res = await fetch('/api/status', { headers: { 'X-User-Id': uid } });
      if (res.ok) {
        const data = await res.json();
        updateD1Badge(data);
        return Boolean(data.d1Bound && data.d1Connected && data.tablesCreated);
      }
      updateD1Badge({ d1Bound: false, d1Connected: false, tablesCreated: false });
      return false;
    } catch (err) {
      updateD1Badge({ d1Bound: false, d1Connected: false, tablesCreated: false, error: err.message });
      return false;
    }
  }

  function updateD1Badge(data) {
    const dot = document.getElementById('d1StatusDot');
    const txt = document.getElementById('d1StatusText');
    const badgeConn = document.getElementById('badgeD1Connectivity');
    const diagBinding = document.getElementById('diagD1Binding');
    const diagSchema = document.getElementById('diagD1Schema');
    const banner = document.getElementById('d1AlertBanner');
    const alertTitle = document.getElementById('d1AlertTitle');
    const alertDetail = document.getElementById('d1AlertDetail');

    const allGood = Boolean(data && data.d1Bound && data.d1Connected && data.tablesCreated);
    d1Connected = allGood;

    if (data && data.offline) {
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-amber-500';
      if (txt) txt.textContent = 'Hors-ligne';
      if (badgeConn) {
        badgeConn.className = 'text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200';
        badgeConn.textContent = '📡 Hors-ligne (Cache local)';
      }
      if (banner) banner.classList.add('hidden');
      return;
    }

    if (allGood) {
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse';
      if (txt) txt.textContent = 'Cloud D1 Actif';
      if (badgeConn) {
        badgeConn.className = 'text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200';
        badgeConn.textContent = '● Cloud D1 Connecté';
      }
      if (diagBinding) { diagBinding.textContent = '✓ Connectée (DB)'; diagBinding.className = 'font-bold text-emerald-600'; }
      if (diagSchema) { diagSchema.textContent = '✓ Tables prêtes (3/3)'; diagSchema.className = 'font-bold text-emerald-600'; }
      if (banner) banner.classList.add('hidden');
    } else {
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-rose-500';
      if (txt) txt.textContent = 'D1 Inactif';
      if (badgeConn) {
        badgeConn.className = 'text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200';
        badgeConn.textContent = '✗ Cloud D1 Inactif';
      }
      if (banner && currentUsername) {
        banner.classList.remove('hidden');
        if (!data || !data.d1Bound) {
          if (alertTitle) alertTitle.textContent = 'Liaison Cloudflare D1 manquante';
          if (alertDetail) alertDetail.textContent = "La liaison 'DB' n'est pas configurée dans Cloudflare Pages > Settings > Functions > D1 database bindings.";
          if (diagBinding) { diagBinding.textContent = '✗ Manquante (DB)'; diagBinding.className = 'font-bold text-rose-600'; }
          if (diagSchema) { diagSchema.textContent = '○ En attente'; diagSchema.className = 'font-bold text-slate-400'; }
        } else if (!data.tablesCreated) {
          const missing = (data.missingTables || []).join(', ') || 'tables';
          if (alertTitle) alertTitle.textContent = 'Schéma SQL incomplet dans D1';
          if (alertDetail) alertDetail.textContent = `Les tables (${missing}) doivent être créées dans votre console D1 Cloudflare.`;
          if (diagBinding) { diagBinding.textContent = '✓ Connectée (DB)'; diagBinding.className = 'font-bold text-emerald-600'; }
          if (diagSchema) { diagSchema.textContent = `✗ Manquantes (${missing})`; diagSchema.className = 'font-bold text-rose-600'; }
        } else {
          if (alertTitle) alertTitle.textContent = 'Erreur de connexion Cloud D1';
          if (alertDetail) alertDetail.textContent = data.error || 'Impossible de joindre la base Cloudflare D1.';
          if (diagBinding) { diagBinding.textContent = '✓ Connectée'; diagBinding.className = 'font-bold text-emerald-600'; }
          if (diagSchema) { diagSchema.textContent = '✗ Erreur SQL'; diagSchema.className = 'font-bold text-rose-600'; }
        }
      }
    }
  }

  async function refreshRemoteFingerprint() {
    const uid = getEffectiveUserId();
    if (!uid || !navigator.onLine) return;
    try {
      const res = await fetch('/api/meals?checkOnly=true', { headers: getAuthHeaders() });
      if (!res.ok) return;
      const meta = await res.json();
      lastRemoteFingerprint = `${meta.activeCount}|${meta.trashCount}|${meta.mealsLastUpdated}|${meta.plansLastUpdated}|${meta.settingsLastUpdated}`;
      remoteTrashCount = Number(meta.trashCount || 0);
      lastSyncAt = new Date();
      updateTrashBadge();
      updateLastSyncUI();
    } catch (_) {}
  }

  async function checkForRemoteUpdates({ notify = false, force = false } = {}) {
    const uid = getEffectiveUserId();
    if (!uid || !navigator.onLine || isFetchingD1 || isCheckingRemote) return;
    const now = Date.now();
    if (!force && now - lastRemoteCheckAt < 5000) return;

    isCheckingRemote = true;
    lastRemoteCheckAt = now;
    try {
      const res = await fetch('/api/meals?checkOnly=true', { headers: getAuthHeaders() });
      if (res.status === 401) {
        pinUnlocked = false;
        updateUserUI();
        return;
      }
      if (!res.ok) return;
      pinUnlocked = true;
      const meta = await res.json();
      const fp = `${meta.activeCount}|${meta.trashCount}|${meta.mealsLastUpdated}|${meta.plansLastUpdated}|${meta.settingsLastUpdated}`;
      remoteTrashCount = Number(meta.trashCount || 0);
      updateTrashBadge();

      if (lastRemoteFingerprint && fp !== lastRemoteFingerprint) {
        const ok = await fetchUserDataFromD1({ silent: true });
        if (ok && notify) {
          showToast('🔄 Base du foyer synchronisée !', 'info', 2500);
        }
      } else if (!lastRemoteFingerprint) {
        lastRemoteFingerprint = fp;
      }
    } catch (_) {
    } finally {
      isCheckingRemote = false;
    }
  }

  async function fetchUserDataFromD1({ silent = false } = {}) {
    const uid = getEffectiveUserId();
    if (!uid || isFetchingD1) return false;
    if (!navigator.onLine) {
      updateOfflineBanner();
      return false;
    }

    isFetchingD1 = true;
    const overlay = document.getElementById('cloudLoadingOverlay');
    if (overlay && !silent) overlay.classList.remove('hidden');

    try {
      if (hasPendingOps()) {
        const pushed = await replayPendingOpsToD1();
        if (pushed) {
          pendingSync = false;
          pendingOps = { upserts: {}, softDeletes: [], restores: [], plannerDirty: false, settingsDirty: false };
          saveLocalCache();
          updateOfflineBanner();
        }
      }

      const headers = getAuthHeaders();
      const [resMeals, resPlans, resSettings] = await Promise.all([
        fetch('/api/meals', { headers }),
        fetch('/api/planner', { headers }),
        fetch('/api/settings', { headers })
      ]);

      if (resMeals.status === 401 || resPlans.status === 401 || resSettings.status === 401) {
        pinUnlocked = false;
        updateUserUI();
        const errData = await resMeals.json().catch(() => ({}));
        promptHouseholdPin(errData.error || 'Code PIN foyer requis.');
        return false;
      }

      pinUnlocked = true;
      updateUserUI();

      if (resMeals.ok) {
        const data = await resMeals.json();
        meals = Array.isArray(data.meals) ? data.meals.map(normalizeMeal) : [];
        remoteTrashCount = Number(data.trashCount || 0);
      }

      if (resPlans.ok) {
        const data = await resPlans.json();
        weeklyPlans = (Array.isArray(data.plans) && data.plans.length > 0)
          ? ensureFull14Slots(data.plans)
          : ensureFull14Slots([]);
      }

      if (resSettings.ok) {
        const data = await resSettings.json();
        if (data.settings) {
          settings = mergeSettings({ ...settings, ...data.settings });
          updateSettingsUI();
        }
      }

      // Refresh fingerprint after pull
      try {
        const metaRes = await fetch('/api/meals?checkOnly=true', { headers });
        if (metaRes.ok) {
          const meta = await metaRes.json();
          lastRemoteFingerprint = `${meta.activeCount}|${meta.trashCount}|${meta.mealsLastUpdated}|${meta.plansLastUpdated}|${meta.settingsLastUpdated}`;
        }
      } catch (_) {}

      lastSyncAt = new Date();
      updateLastSyncUI();
      updateTrashBadge();
      saveLocalCache();
      renderMeals();
      renderPlanning();
      updateAiUI();
      updateOfflineBanner();
      return resMeals.ok;
    } catch (err) {
      console.error('Erreur fetchUserDataFromD1:', err);
      updateOfflineBanner();
      return false;
    } finally {
      isFetchingD1 = false;
      if (overlay) overlay.classList.add('hidden');
    }
  }

  async function replayPendingOpsToD1() {
    const uid = getEffectiveUserId();
    if (!uid || !navigator.onLine) return false;
    try {
      const headersJson = getAuthHeaders({ 'Content-Type': 'application/json' });
      const headers = getAuthHeaders();

      const upsertList = Object.values(pendingOps.upserts || {});
      if (upsertList.length > 0) {
        const CHUNK_SIZE = 15;
        for (let i = 0; i < upsertList.length; i += CHUNK_SIZE) {
          const res = await fetch('/api/meals', {
            method: 'POST',
            headers: headersJson,
            body: JSON.stringify({ meals: upsertList.slice(i, i + CHUNK_SIZE) })
          });
          if (!res.ok) return false;
        }
      }

      for (const delId of (pendingOps.softDeletes || [])) {
        const res = await fetch(`/api/meals?id=${encodeURIComponent(delId)}`, { method: 'DELETE', headers });
        if (!res.ok) return false;
      }

      for (const restId of (pendingOps.restores || [])) {
        const res = await fetch('/api/meals', {
          method: 'POST',
          headers: headersJson,
          body: JSON.stringify({ restoreId: restId })
        });
        if (!res.ok) return false;
      }

      if (pendingOps.plannerDirty) {
        const res = await fetch('/api/planner', {
          method: 'POST',
          headers: headersJson,
          body: JSON.stringify({ plans: weeklyPlans })
        });
        if (!res.ok) return false;
      }

      if (pendingOps.settingsDirty) {
        const res = await fetch('/api/settings', {
          method: 'POST',
          headers: headersJson,
          body: JSON.stringify(settings)
        });
        if (!res.ok) return false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  async function persistMealRemote(meal) {
    meal.updatedAt = new Date().toISOString();
    saveLocalCache();
    const uid = getEffectiveUserId();
    if (!uid) return true;

    if (!navigator.onLine) {
      pendingOps.upserts[meal.id] = meal;
      pendingSync = true;
      saveLocalCache();
      updateOfflineBanner();
      return false;
    }

    try {
      const res = await fetch('/api/meals', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ meal })
      });
      if (res.status === 401) {
        promptHouseholdPin('Code PIN requis pour enregistrer dans le foyer.');
        return false;
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      refreshRemoteFingerprint();
      return true;
    } catch (e) {
      pendingOps.upserts[meal.id] = meal;
      pendingSync = true;
      saveLocalCache();
      updateOfflineBanner();
      showToast('Sauvegardé localement (sync D1 en attente : ' + e.message + ')', 'warn', 4000);
      return false;
    }
  }

  async function persistAllMealsRemote(mealsList, { showOverlay = true } = {}) {
    const now = new Date().toISOString();
    mealsList.forEach((m) => { m.updatedAt = m.updatedAt || now; });
    saveLocalCache();
    const uid = getEffectiveUserId();
    if (!uid) return true;

    if (!navigator.onLine) {
      mealsList.forEach((m) => { pendingOps.upserts[m.id] = m; });
      pendingSync = true;
      saveLocalCache();
      updateOfflineBanner();
      return false;
    }

    const overlay = document.getElementById('cloudLoadingOverlay');
    if (overlay && showOverlay) overlay.classList.remove('hidden');

    try {
      const CHUNK_SIZE = 15;
      for (let i = 0; i < mealsList.length; i += CHUNK_SIZE) {
        const chunk = mealsList.slice(i, i + CHUNK_SIZE);
        const res = await fetch('/api/meals', {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ meals: chunk })
        });
        if (res.status === 401) {
          promptHouseholdPin('Code PIN requis pour synchroniser.');
          return false;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      }
      refreshRemoteFingerprint();
      return true;
    } catch (e) {
      console.error('persistAllMealsRemote error:', e);
      mealsList.forEach((m) => { pendingOps.upserts[m.id] = m; });
      pendingSync = true;
      saveLocalCache();
      updateOfflineBanner();
      return false;
    } finally {
      if (overlay && showOverlay) overlay.classList.add('hidden');
    }
  }

  async function deleteMealRemote(id) {
    saveLocalCache();
    const uid = getEffectiveUserId();
    if (!uid) return true;

    if (!navigator.onLine) {
      delete pendingOps.upserts[id];
      if (!pendingOps.softDeletes.includes(id)) pendingOps.softDeletes.push(id);
      pendingSync = true;
      saveLocalCache();
      updateOfflineBanner();
      return false;
    }

    try {
      const res = await fetch(`/api/meals?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      if (res.status === 401) {
        promptHouseholdPin('Code PIN requis pour supprimer.');
        return false;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      refreshRemoteFingerprint();
      return true;
    } catch (e) {
      if (!pendingOps.softDeletes.includes(id)) pendingOps.softDeletes.push(id);
      pendingSync = true;
      saveLocalCache();
      updateOfflineBanner();
      showToast('Mis en corbeille localement (sync en attente).', 'warn');
      return false;
    }
  }

  async function persistPlannerRemote() {
    saveLocalCache();
    const uid = getEffectiveUserId();
    if (!uid) return true;

    if (!navigator.onLine) {
      pendingOps.plannerDirty = true;
      pendingSync = true;
      saveLocalCache();
      updateOfflineBanner();
      return false;
    }

    try {
      const res = await fetch('/api/planner', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ plans: weeklyPlans })
      });
      if (res.status === 401) {
        promptHouseholdPin('Code PIN requis pour enregistrer le planning.');
        return false;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      refreshRemoteFingerprint();
      return true;
    } catch (e) {
      pendingOps.plannerDirty = true;
      pendingSync = true;
      saveLocalCache();
      updateOfflineBanner();
      return false;
    }
  }

  async function persistSettingsRemote() {
    saveLocalCache();
    const uid = getEffectiveUserId();
    if (!uid) return true;

    if (!navigator.onLine) {
      pendingOps.settingsDirty = true;
      pendingSync = true;
      saveLocalCache();
      updateOfflineBanner();
      return false;
    }

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(settings)
      });
      if (res.status === 401) {
        promptHouseholdPin('Code PIN requis pour enregistrer les paramètres.');
        return false;
      }
      return res.ok;
    } catch (e) {
      pendingOps.settingsDirty = true;
      pendingSync = true;
      saveLocalCache();
      updateOfflineBanner();
      return false;
    }
  }

  async function deleteAllDataRemote() {
    saveLocalCache();
    const uid = getEffectiveUserId();
    if (!uid || !navigator.onLine) return true;

    const overlay = document.getElementById('cloudLoadingOverlay');
    if (overlay) overlay.classList.remove('hidden');
    try {
      const headers = getAuthHeaders();
      const [r1, r2] = await Promise.all([
        fetch('/api/meals?all=true', { method: 'DELETE', headers }),
        fetch('/api/planner', { method: 'DELETE', headers })
      ]);
      if (r1.status === 401 || r2.status === 401) {
        promptHouseholdPin('Code PIN requis.');
        return false;
      }
      refreshRemoteFingerprint();
      return true;
    } catch (e) {
      console.error('deleteAllDataRemote error:', e);
      return false;
    } finally {
      if (overlay) overlay.classList.add('hidden');
    }
  }

  /* ── TRASH (CORBEILLE RESTAURABLE) ── */
  async function openTrashModal() {
    const body = document.getElementById('trashListBody');
    const modal = document.getElementById('modalTrash');
    if (!body || !modal) return;

    body.innerHTML = '<p class="text-xs text-slate-400 text-center py-6 font-mono">Chargement de la corbeille...</p>';
    modal.classList.remove('hidden');

    let items = [];
    const uid = getEffectiveUserId();
    if (uid && navigator.onLine) {
      try {
        const res = await fetch('/api/meals?trash=true', { headers: getAuthHeaders() });
        if (res.status === 401) {
          modal.classList.add('hidden');
          promptHouseholdPin('Code PIN requis pour ouvrir la corbeille.');
          return;
        }
        if (res.ok) {
          const data = await res.json();
          items = Array.isArray(data.trashedMeals) ? data.trashedMeals : [];
          remoteTrashCount = items.length;
          updateTrashBadge();
        }
      } catch (_) {}
    } else {
      items = localTrash;
    }

    renderTrashList(items);
  }

  function renderTrashList(items) {
    const body = document.getElementById('trashListBody');
    if (!body) return;
    body.innerHTML = '';

    if (!items || items.length === 0) {
      body.innerHTML = '<p class="text-xs text-slate-400 text-center py-8">La corbeille est vide. Aucune recette supprimée.</p>';
      return;
    }

    items.forEach((item) => {
      const diet = getDietInfo(item.type);
      const delDate = item.deleted_at || item.deletedAt || '';
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50';
      row.innerHTML = `
        <div class="min-w-0 flex-1">
          <div class="text-xs font-bold text-slate-800 truncate">${diet.icon} ${escapeHtml(item.name)}</div>
          <div class="text-[10px] font-mono text-slate-400">${delDate ? 'Supprimé le ' + escapeHtml(delDate.slice(0, 16).replace('T', ' ')) : 'En corbeille'}</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" class="btn-restore-trash btn-tap px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-mono font-bold hover:opacity-90">
            ♻️ Restaurer
          </button>
          <button type="button" class="btn-perm-delete-trash btn-tap px-2 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-mono hover:bg-rose-100" title="Supprimer définitivement">
            ✕
          </button>
        </div>
      `;

      row.querySelector('.btn-restore-trash').addEventListener('click', () => restoreMealFromTrash(item.id, item.name));
      row.querySelector('.btn-perm-delete-trash').addEventListener('click', () => permanentlyDeleteTrashItem(item.id, item.name));
      body.appendChild(row);
    });
  }

  async function restoreMealFromTrash(id, name) {
    const uid = getEffectiveUserId();
    if (uid && navigator.onLine) {
      try {
        const res = await fetch('/api/meals', {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ restoreId: id })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await fetchUserDataFromD1({ silent: true });
        openTrashModal();
        showToast(`« ${name} » restauré dans votre carnet !`, 'success');
      } catch (err) {
        showToast('Erreur restauration : ' + err.message, 'error');
      }
    } else {
      const idx = localTrash.findIndex((m) => m.id === id);
      if (idx !== -1) {
        const [restored] = localTrash.splice(idx, 1);
        delete restored.deletedAt;
        meals.unshift(normalizeMeal(restored));
        if (uid && !pendingOps.restores.includes(id)) {
          pendingOps.restores.push(id);
          pendingSync = true;
        }
        saveLocalCache();
        updateTrashBadge();
        renderMeals();
        openTrashModal();
        showToast(`« ${name} » restauré !`, 'success');
      }
    }
  }

  async function permanentlyDeleteTrashItem(id, name) {
    const ok = await openConfirmDialog({
      title: 'Suppression définitive',
      message: `Supprimer définitivement « ${name} » ? Cette action est irréversible.`,
      okLabel: 'Supprimer',
      danger: true
    });
    if (!ok) return;

    const uid = getEffectiveUserId();
    if (uid && navigator.onLine) {
      await fetch(`/api/meals?id=${encodeURIComponent(id)}&permanent=true`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
    } else {
      localTrash = localTrash.filter((m) => m.id !== id);
      saveLocalCache();
    }
    openTrashModal();
    showToast(`« ${name} » supprimé définitivement.`, 'info');
  }

  async function restoreAllFromTrash() {
    const uid = getEffectiveUserId();
    if (uid && navigator.onLine) {
      try {
        const res = await fetch('/api/meals', {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ restoreAll: true })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await fetchUserDataFromD1({ silent: true });
        document.getElementById('modalTrash').classList.add('hidden');
        showToast('Toutes les recettes de la corbeille ont été restaurées !', 'success');
      } catch (err) {
        showToast('Erreur restauration : ' + err.message, 'error');
      }
    } else {
      localTrash.forEach((m) => {
        delete m.deletedAt;
        meals.unshift(normalizeMeal(m));
      });
      localTrash = [];
      saveLocalCache();
      updateTrashBadge();
      renderMeals();
      document.getElementById('modalTrash').classList.add('hidden');
      showToast('Corbeille restaurée !', 'success');
    }
  }

  async function emptyTrashPermanently() {
    const ok = await openConfirmDialog({
      title: 'Vider la corbeille',
      message: 'Supprimer définitivement toutes les recettes présentes dans la corbeille ? Action irréversible.',
      okLabel: 'Vider',
      danger: true
    });
    if (!ok) return;

    const uid = getEffectiveUserId();
    if (uid && navigator.onLine) {
      await fetch('/api/meals?trash=all&permanent=true', {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      remoteTrashCount = 0;
    } else {
      localTrash = [];
      saveLocalCache();
    }
    updateTrashBadge();
    renderTrashList([]);
    showToast('Corbeille vidée définitivement.', 'info');
  }

  /* ═════════════════════════════════════════════
     6. FORMATTERS
     ═════════════════════════════════════════════ */
  function getDietInfo(type) {
    switch (type) {
      case 'veggie': return { label: 'Végétarien', class: 'diet-veggie', icon: '🌱' };
      case 'meat': return { label: 'Viande', class: 'diet-meat', icon: '🥩' };
      case 'fish': return { label: 'Poisson', class: 'diet-fish', icon: '🐟' };
      case 'seafood': return { label: 'Fruits de mer', class: 'diet-seafood', icon: '🦐' };
      default: return { label: escapeHtml(type || 'Plat'), class: 'bg-slate-100 text-slate-700', icon: '🍽️' };
    }
  }

  function getSeasonInfo(season) {
    switch (season) {
      case 'spring': return { label: 'Printemps', icon: '🌸' };
      case 'summer': return { label: 'Été', icon: '☀️' };
      case 'autumn': return { label: 'Automne', icon: '🍂' };
      case 'winter': return { label: 'Hiver', icon: '❄️' };
      default: return { label: 'Toutes', icon: '🌍' };
    }
  }

  function getCalorieInfo(cal) {
    switch (cal) {
      case 'low': return { label: 'Léger (L)', tag: 'L' };
      case 'high': return { label: 'Riche (H)', tag: 'H' };
      default: return { label: 'Moyen (M)', tag: 'M' };
    }
  }

  function getPrepTimeInfo(time) {
    switch (time) {
      case 'quick': return { label: 'Rapide', icon: '⚡' };
      case 'long': return { label: 'Long', icon: '⏳' };
      default: return { label: 'Moyen', icon: '⏱️' };
    }
  }

  function getCategoryInfo(cat) {
    switch (cat) {
      case 'starter': return 'Entrée';
      case 'dessert': return 'Dessert';
      default: return 'Plat';
    }
  }

  /* ═════════════════════════════════════════════
     7. SETTINGS UI & PROPORTION NORMALIZATION
     ═════════════════════════════════════════════ */
  function updateProportionsTotalUI() {
    const p = settings.dietProportions;
    const total = (p.veggie || 0) + (p.meat || 0) + (p.fish || 0) + (p.seafood || 0);
    const lbl = document.getElementById('lblProportionsTotal');
    const btnNorm = document.getElementById('btnNormalizeProportions');

    if (lbl) {
      lbl.textContent = `Total : ${total}%`;
      if (total === 100) {
        lbl.className = 'text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200';
      } else {
        lbl.className = 'text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200';
      }
    }
    if (btnNorm) {
      btnNorm.classList.toggle('hidden', total === 100);
    }
  }

  function updateSettingsUI() {
    if (settings.dietProportions) {
      ['Veggie', 'Meat', 'Fish', 'Seafood'].forEach((type) => {
        const val = settings.dietProportions[type.toLowerCase()];
        const slider = document.getElementById(`sliderProp${type}`);
        const lbl = document.getElementById(`lblProp${type}`);
        if (slider && val !== undefined) slider.value = val;
        if (lbl && val !== undefined) lbl.textContent = `${val}%`;
      });
    }
    updateProportionsTotalUI();

    const chkMain = document.getElementById('chkMainCoursesOnly');
    const chkDup = document.getElementById('chkAvoidDuplicates');
    const chkSeas = document.getElementById('chkFavorCurrentSeason');
    if (chkMain) chkMain.checked = settings.mainCoursesOnly !== false;
    if (chkDup) chkDup.checked = settings.avoidDuplicates !== false;
    if (chkSeas) chkSeas.checked = settings.favorCurrentSeason !== false;

    renderExcludedChips();
  }

  function renderExcludedChips() {
    const excludedContainer = document.getElementById('excludedTagsContainer');
    if (!excludedContainer) return;
    excludedContainer.innerHTML = '';

    (settings.excludedTags || []).forEach((tag) => {
      const chip = document.createElement('span');
      chip.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-rose-50 text-rose-800 border border-rose-200';
      chip.innerHTML = `<span>${escapeHtml(tag)}</span><button type="button" class="text-rose-600 hover:text-rose-900 font-bold ml-1" aria-label="Retirer ${escapeHtml(tag)}">&times;</button>`;
      chip.querySelector('button').addEventListener('click', () => {
        settings.excludedTags = settings.excludedTags.filter((t) => t !== tag);
        persistSettingsRemote();
        renderExcludedChips();
      });
      excludedContainer.appendChild(chip);
    });
  }

  /* ═════════════════════════════════════════════
     8. MEALS CATALOG RENDERING & FILTERS
     ═════════════════════════════════════════════ */
  function hasActiveMealFilters() {
    return Boolean(
      searchQuery.trim() ||
      activeFilter !== 'all' ||
      activeFilterCat !== 'all' ||
      activeFilterSeason !== 'all' ||
      activeFilterQuick
    );
  }

  function resetMealFilters() {
    searchQuery = '';
    activeFilter = 'all';
    activeFilterCat = 'all';
    activeFilterSeason = 'all';
    activeFilterQuick = false;

    const searchInput = document.getElementById('inputSearchMeals');
    const clearBtn = document.getElementById('btnClearSearch');
    if (searchInput) searchInput.value = '';
    if (clearBtn) clearBtn.classList.add('hidden');

    document.querySelectorAll('.chip-filter').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.filter === 'all');
    });
    document.querySelectorAll('.chip-cat').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.filterCat === 'all');
    });
    document.querySelectorAll('.chip-season').forEach((b) => {
      b.classList.remove('is-active');
    });
    const quickChip = document.getElementById('chipFilterQuick');
    if (quickChip) quickChip.classList.remove('is-active');

    renderMeals();
  }

  function updateViewModeUI() {
    const grid = document.getElementById('mealsGrid');
    const btn = document.getElementById('btnToggleViewMode');
    if (grid) grid.classList.toggle('is-list-view', viewMode === 'list');
    if (btn) btn.textContent = viewMode === 'list' ? '⊞ Grille' : '☰ Liste';
  }

  function applyQuickTagSearch(tagLabel) {
    const input = document.getElementById('inputSearchMeals');
    const clearBtn = document.getElementById('btnClearSearch');
    const isSame = normalizeSearch(searchQuery.trim()) === normalizeSearch(tagLabel);
    searchQuery = isSame ? '' : tagLabel;
    if (input) input.value = searchQuery;
    if (clearBtn) clearBtn.classList.toggle('hidden', !searchQuery.trim());
    renderMeals();
  }

  function renderTopTagsStrip() {
    const strip = document.getElementById('topTagsStrip');
    if (!strip) return;
    const topTags = getTopCatalogTags(8);
    if (topTags.length === 0) {
      strip.classList.add('hidden');
      return;
    }
    strip.classList.remove('hidden');
    const normQuery = normalizeSearch(searchQuery.trim());
    strip.innerHTML = '<span class="text-[11px] font-mono text-slate-400 uppercase tracking-wider shrink-0 mr-1">Carnets :</span>';
    topTags.forEach(({ label, count }) => {
      const btn = document.createElement('button');
      const isActive = normQuery && normQuery === normalizeSearch(label);
      btn.type = 'button';
      btn.className = 'mpr-chip btn-tap' + (isActive ? ' is-active' : '');
      btn.textContent = `#${label} (${count})`;
      btn.addEventListener('click', () => applyQuickTagSearch(label));
      strip.appendChild(btn);
    });
  }

  function renderEditorTagSuggestions() {
    const container = document.getElementById('editorTagSuggestions');
    if (!container) return;
    const topTags = getTopCatalogTags(8);
    container.innerHTML = '';
    if (topTags.length === 0) return;

    const input = document.getElementById('inputMealTags');
    topTags.forEach(({ label }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'recipe-hash-tag is-clickable';
      btn.textContent = `+ ${label}`;
      btn.title = `Ajouter le tag "${label}"`;
      btn.addEventListener('click', () => {
        if (!input) return;
        const current = input.value.split(/[;,]+/).map((t) => t.trim()).filter(Boolean);
        if (!current.some((t) => normalizeSearch(t) === normalizeSearch(label))) {
          current.push(label);
          input.value = current.join(', ');
        }
      });
      container.appendChild(btn);
    });
  }

  function renderMeals() {
    const container = document.getElementById('mealsGrid');
    const emptyState = document.getElementById('emptyMealsState');
    const emptyTitle = document.getElementById('emptyMealsTitle');
    const emptySub = document.getElementById('emptyMealsSubtitle');
    const btnResetFilters = document.getElementById('btnResetMealFilters');
    const badgeTotal = document.getElementById('badgeTotalMeals');
    if (!container) return;

    updateViewModeUI();
    renderTopTagsStrip();

    const normQ = normalizeSearch(searchQuery.trim());
    const filtered = meals.filter((m) => {
      if (normQ) {
        const matchName = normalizeSearch(m.name).includes(normQ);
        const matchTags = normalizeSearch(m.tags).includes(normQ);
        const matchIng = (m.ingredients || []).some((ing) => normalizeSearch(ing).includes(normQ));
        if (!matchName && !matchTags && !matchIng) return false;
      }
      if (activeFilter !== 'all' && m.type !== activeFilter) return false;
      if (activeFilterCat !== 'all' && m.category !== activeFilterCat) return false;
      if (activeFilterSeason !== 'all' && m.season !== 'all' && m.season !== activeFilterSeason) return false;
      if (activeFilterQuick && m.prepTime !== 'quick') return false;
      return true;
    });

    // Apply sort (non-mutating copy)
    const sorted = [...filtered];
    if (activeSort === 'alpha') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    } else if (activeSort === 'alpha_desc') {
      sorted.sort((a, b) => b.name.localeCompare(a.name, 'fr'));
    } else if (activeSort === 'quick') {
      const rank = { quick: 0, medium: 1, long: 2 };
      sorted.sort((a, b) => (rank[a.prepTime] ?? 1) - (rank[b.prepTime] ?? 1));
    }

    if (badgeTotal) {
      badgeTotal.textContent = hasActiveMealFilters()
        ? `${sorted.length}/${meals.length}`
        : String(meals.length);
    }

    if (sorted.length === 0) {
      container.innerHTML = '';
      if (emptyState) emptyState.classList.remove('hidden');
      const filtering = hasActiveMealFilters() && meals.length > 0;
      if (emptyTitle) emptyTitle.textContent = filtering ? 'Aucune recette ne correspond' : 'Aucun repas dans votre carnet';
      if (emptySub) {
        emptySub.textContent = filtering
          ? 'Essayez d\'élargir votre recherche ou de réinitialiser les filtres actifs.'
          : 'Ajoutez votre première recette ou importez un fichier CSV pour peupler votre carnet.';
      }
      if (btnResetFilters) btnResetFilters.classList.toggle('hidden', !filtering);
      return;
    }

    if (emptyState) emptyState.classList.add('hidden');
    container.innerHTML = '';
    const frag = document.createDocumentFragment();

    sorted.forEach((m) => {
      const diet = getDietInfo(m.type);
      const season = getSeasonInfo(m.season);
      const cal = getCalorieInfo(m.calorieLevel);
      const prep = getPrepTimeInfo(m.prepTime);
      const course = getCategoryInfo(m.category);
      const safeName = escapeHtml(m.name);
      const safePhoto = sanitizePhoto(m.photo);
      const safeLink = sanitizeUrl(m.recipeUrl);
      const ingCount = (m.ingredients || []).length;
      const tagsArr = getMealTagsList(m);
      const tagsHtml = tagsArr.slice(0, 3)
        .map((t) => `<button type="button" class="recipe-hash-tag is-clickable btn-tag-filter" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`)
        .join(' ');

      const card = document.createElement('article');

      if (viewMode === 'list') {
        card.className = 'meal-row-compact';
        card.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer card-open-view">
            ${safePhoto
              ? `<img src="${escapeHtml(safePhoto)}" alt="${safeName}" loading="lazy" class="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200">`
              : `<div class="meal-card-icon-badge ${diet.class}">${diet.icon}</div>`}
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 min-w-0">
                <h3 class="text-xs sm:text-sm font-bold text-slate-900 truncate">${safeName}</h3>
                ${safeLink ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="link-recipe-btn text-slate-400 hover:text-blue-600 shrink-0" title="Recette en ligne">🔗</a>` : ''}
              </div>
              <div class="flex items-center gap-1 flex-wrap mt-0.5">
                <span class="meta-tag">${escapeHtml(course)}</span>
                <span class="meta-tag">${season.icon}</span>
                <span class="meta-tag font-bold">${cal.tag}</span>
                <span class="meta-tag">${prep.icon}</span>
                ${ingCount > 0 ? `<span class="meta-tag">🛒 ${ingCount}</span>` : ''}
                ${tagsArr[0] ? `<button type="button" class="recipe-hash-tag is-clickable btn-tag-filter" data-tag="${escapeHtml(tagsArr[0])}">#${escapeHtml(tagsArr[0])}</button>` : ''}
              </div>
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" class="btn-plan-meal btn-tap p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 text-xs" title="Planifier">📅</button>
            <button type="button" class="btn-edit-meal btn-tap p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 text-xs" title="Modifier">✏️</button>
            <button type="button" class="btn-delete-meal btn-tap p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 text-xs" title="Mettre en corbeille" aria-label="Supprimer ${safeName}">🗑️</button>
          </div>
        `;
      } else {
        card.className = 'meal-card';
        const headerSection = safePhoto
          ? `<div class="meal-card-photo">
              <img src="${escapeHtml(safePhoto)}" alt="${safeName}" loading="lazy">
              <span class="course-badge">${escapeHtml(course)}</span>
            </div>
            <div class="p-3.5 sm:p-4 space-y-2">
              <div class="flex items-start justify-between gap-2">
                <h3 class="text-[15px] sm:text-base font-bold text-slate-900 leading-snug line-clamp-2">${safeName}</h3>
                ${safeLink ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="link-recipe-btn shrink-0 text-slate-400 hover:text-blue-600 p-1 rounded-lg hover:bg-slate-100" title="Consulter la recette en ligne" aria-label="Ouvrir le lien recette"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg></a>` : ''}
              </div>`
          : `<div class="p-3.5 sm:p-4 space-y-2">
              <div class="flex items-start gap-2.5">
                <div class="meal-card-icon-badge ${diet.class}">${diet.icon}</div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-start justify-between gap-1.5">
                    <h3 class="text-[15px] font-bold text-slate-900 leading-snug line-clamp-2">${safeName}</h3>
                    ${safeLink ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="link-recipe-btn shrink-0 text-slate-400 hover:text-blue-600 p-1 rounded-lg hover:bg-slate-100" title="Consulter la recette en ligne" aria-label="Ouvrir le lien recette"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg></a>` : ''}
                  </div>
                  <span class="text-[10px] font-mono uppercase tracking-wider text-slate-400">${escapeHtml(course)}</span>
                </div>
              </div>`;

        card.innerHTML = `
          <div class="cursor-pointer card-open-view">
            ${headerSection}
              <div class="flex items-center gap-1 flex-wrap">
                <span class="diet-tag ${diet.class}">
                  <span class="diet-icon">${diet.icon}</span><span>${diet.label}</span>
                </span>
                <span class="meta-tag" title="Saison">
                  <span>${season.icon}</span><span>${season.label}</span>
                </span>
                <span class="meta-tag font-bold" title="Calories : ${cal.label}">${cal.tag}</span>
                <span class="meta-tag" title="Durée : ${prep.label}">${prep.icon}</span>
                ${ingCount > 0 ? `<span class="meta-tag" title="${ingCount} ingrédient(s) renseigné(s)">🛒 ${ingCount}</span>` : ''}
              </div>
              ${tagsHtml ? `<div class="flex items-center gap-1 flex-wrap pt-0.5">${tagsHtml}</div>` : ''}
            </div>
          </div>

          <div class="px-3.5 sm:px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
            <div class="flex items-center gap-3">
              <button type="button" class="btn-edit-meal text-slate-500 hover:text-slate-900 font-medium text-[11px] font-mono flex items-center gap-1 py-1 rounded" title="Modifier la recette">
                <svg class="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                <span>Modifier</span>
              </button>
              <button type="button" class="btn-plan-meal text-slate-500 hover:text-slate-900 font-medium text-[11px] font-mono flex items-center gap-1 py-1 rounded" title="Planifier cette recette">
                <span>📅 Planifier</span>
              </button>
            </div>
            <button type="button" class="btn-delete-meal text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50" title="Mettre en corbeille" aria-label="Supprimer ${safeName}">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
        `;
      }

      card.querySelector('.card-open-view').addEventListener('click', () => openRecipeView(m.id));
      card.querySelector('.btn-edit-meal').addEventListener('click', (e) => {
        e.stopPropagation();
        openMealEditor(m.id);
      });
      card.querySelector('.btn-plan-meal').addEventListener('click', (e) => {
        e.stopPropagation();
        openPlanSlotModalForMeal(m.id);
      });
      card.querySelector('.btn-delete-meal').addEventListener('click', (e) => {
        e.stopPropagation();
        confirmDeleteMeal(m.id, m.name);
      });
      card.querySelectorAll('.btn-tag-filter').forEach((tagBtn) => {
        tagBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          applyQuickTagSearch(tagBtn.dataset.tag);
        });
      });
      const linkBtn = card.querySelector('.link-recipe-btn');
      if (linkBtn) {
        linkBtn.addEventListener('click', (e) => e.stopPropagation());
      }

      frag.appendChild(card);
    });

    container.appendChild(frag);
  }

  async function confirmDeleteMeal(id, name) {
    const ok = await openConfirmDialog({
      title: 'Mettre à la corbeille',
      message: `Déplacer « ${name} » dans la corbeille ? Vous pourrez la restaurer à tout moment depuis Paramètres > Corbeille.`,
      okLabel: 'Mettre en corbeille',
      danger: true
    });
    if (!ok) return;

    const target = meals.find((m) => m.id === id);
    if (target) {
      localTrash.unshift({ ...target, deletedAt: new Date().toISOString() });
    }
    meals = meals.filter((m) => m.id !== id);
    let planModified = false;
    weeklyPlans.forEach((p) => {
      if (p.mealId === id) {
        p.mealId = null;
        planModified = true;
      }
    });

    await deleteMealRemote(id);
    if (planModified) await persistPlannerRemote();
    updateTrashBadge();
    renderMeals();
    renderPlanning();
    updateAiUI();
    showToast(`« ${name} » déplacé dans la corbeille (restaurable).`, 'info', 3500);
  }

  /* ═════════════════════════════════════════════
     9. RECIPE READER MODAL (READ-ONLY VIEW)
     ═════════════════════════════════════════════ */
  function openRecipeView(mealId) {
    const meal = meals.find((m) => m.id === mealId);
    if (!meal) return;
    currentViewingMealId = mealId;

    const diet = getDietInfo(meal.type);
    const season = getSeasonInfo(meal.season);
    const cal = getCalorieInfo(meal.calorieLevel);
    const prep = getPrepTimeInfo(meal.prepTime);
    const course = getCategoryInfo(meal.category);

    document.getElementById('recipeViewTitle').textContent = meal.name;
    document.getElementById('recipeViewBadges').innerHTML = `
      <span class="course-badge-inline">${escapeHtml(course)}</span>
      <span class="diet-tag ${diet.class}"><span class="diet-icon">${diet.icon}</span><span>${diet.label}</span></span>
      <span class="meta-tag">${season.icon} ${season.label}</span>
      <span class="meta-tag font-bold">${cal.label}</span>
      <span class="meta-tag">${prep.icon} ${prep.label}</span>
    `;

    const photoWrap = document.getElementById('recipeViewPhotoWrap');
    const photoImg = document.getElementById('recipeViewPhoto');
    const safePhoto = sanitizePhoto(meal.photo);
    if (safePhoto) {
      photoImg.src = safePhoto;
      photoImg.alt = meal.name;
      photoWrap.classList.remove('hidden');
    } else {
      photoWrap.classList.add('hidden');
      photoImg.src = '';
    }

    const tagsEl = document.getElementById('recipeViewTags');
    const tagsArr = getMealTagsList(meal);
    if (tagsArr.length > 0) {
      tagsEl.innerHTML = tagsArr
        .map((t) => `<button type="button" class="recipe-hash-tag is-clickable btn-view-tag-filter" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`)
        .join('');
      tagsEl.querySelectorAll('.btn-view-tag-filter').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeRecipeView();
          if (window.location.hash) history.pushState(null, '', window.location.pathname);
          document.getElementById('navTabMeals')?.click();
          applyQuickTagSearch(btn.dataset.tag);
        });
      });
      tagsEl.classList.remove('hidden');
    } else {
      tagsEl.classList.add('hidden');
    }

    const linkWrap = document.getElementById('recipeViewLinkWrap');
    const linkEl = document.getElementById('recipeViewLink');
    const safeLink = sanitizeUrl(meal.recipeUrl);
    if (safeLink) {
      linkEl.href = safeLink;
      linkWrap.classList.remove('hidden');
    } else {
      linkWrap.classList.add('hidden');
    }

    const hasIng = meal.ingredients && meal.ingredients.length > 0;
    const hasSteps = meal.steps && meal.steps.length > 0;
    const aiEnrichWrap = document.getElementById('recipeViewAiEnrichWrap');
    if (aiEnrichWrap) {
      aiEnrichWrap.classList.toggle('hidden', hasIng && hasSteps);
    }

    const ingEl = document.getElementById('recipeViewIngredients');
    ingEl.innerHTML = hasIng
      ? meal.ingredients.map((i) => `<li class="leading-relaxed">${escapeHtml(i)}</li>`).join('')
      : '<li class="text-slate-400 italic list-none">Aucun ingrédient renseigné — cliquez sur ✨ Compléter avec l\'IA ou Modifier.</li>';

    const stepsEl = document.getElementById('recipeViewSteps');
    stepsEl.innerHTML = hasSteps
      ? meal.steps.map((s) => `<li class="leading-relaxed">${escapeHtml(s)}</li>`).join('')
      : '<li class="text-slate-400 italic list-none">Aucune étape renseignée.</li>';

    document.getElementById('modalRecipeView').classList.remove('hidden');
  }

  async function enrichMealWithAi(mealId) {
    const meal = meals.find((m) => m.id === mealId);
    if (!meal) return;

    const btn = document.getElementById('btnRecipeViewAiEnrich');
    const spin = document.getElementById('recipeAiEnrichSpinner');
    const lbl = document.getElementById('recipeAiEnrichLabel');
    if (btn) btn.disabled = true;
    if (spin) spin.classList.remove('hidden');
    if (lbl) lbl.textContent = 'Génération en cours...';

    try {
      const prompt = `Tu es un chef cuisinier français. Génère les ingrédients (pour 2 à 4 personnes) et des étapes de préparation concises pour la recette suivante :
Nom : "${meal.name}"
Régime : ${meal.type}
Catégorie : ${meal.category}
Durée : ${meal.prepTime}
Tags : ${meal.tags || 'aucun'}

Réponds EXCLUSIVEMENT en JSON valide de cette forme :
{
  "ingredients": ["quantité + ingrédient 1", "quantité + ingrédient 2"],
  "steps": ["Étape 1 claire et concise.", "Étape 2..."]
}`;
      const provider = getAiProvider();
      const rawData = provider === 'deepseek'
        ? await callDeepSeekApi(prompt, { jsonMode: true, timeoutMs: 35000 })
        : await fetchAiRawFromWorker(prompt);

      let textContent = '';
      if (typeof rawData === 'string') textContent = rawData;
      else if (rawData && typeof rawData === 'object') {
        if (Array.isArray(rawData.ingredients) || Array.isArray(rawData.steps)) {
          textContent = JSON.stringify(rawData);
        } else {
          textContent = rawData.response || rawData.result?.response || rawData.output || JSON.stringify(rawData);
        }
      }
      let clean = String(textContent || '').trim();
      const fence = clean.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      if (fence) clean = fence[1].trim();
      const fb = clean.indexOf('{');
      const lb = clean.lastIndexOf('}');
      if (fb !== -1 && lb > fb) clean = clean.slice(fb, lb + 1);

      const parsed = JSON.parse(clean);
      const newIngs = parseListField(parsed.ingredients);
      const newSteps = parseListField(parsed.steps);
      if (newIngs.length === 0 && newSteps.length === 0) {
        throw new Error('Réponse IA vide.');
      }

      if (newIngs.length > 0 && (!meal.ingredients || meal.ingredients.length === 0)) {
        meal.ingredients = newIngs;
      }
      if (newSteps.length > 0 && (!meal.steps || meal.steps.length === 0)) {
        meal.steps = newSteps;
      }
      meal.updatedAt = new Date().toISOString();

      await persistMealRemote(meal);
      renderMeals();
      if (currentViewingMealId === meal.id) openRecipeView(meal.id);
      showToast('Ingrédients et étapes générés et sauvegardés !', 'success');
    } catch (err) {
      showToast('Erreur IA : ' + err.message, 'error', 4000);
    } finally {
      if (btn) btn.disabled = false;
      if (spin) spin.classList.add('hidden');
      if (lbl) lbl.textContent = "✨ Compléter avec l'IA";
    }
  }

  function closeRecipeView() {
    document.getElementById('modalRecipeView').classList.add('hidden');
    currentViewingMealId = null;
  }

  /* ═════════════════════════════════════════════
     10. MEAL EDITOR MODAL CONTROLLER
     ═════════════════════════════════════════════ */
  function openMealEditor(mealId = null, initialData = null) {
    currentEditingMealId = mealId;
    const modal = document.getElementById('modalMealEditor');
    const title = document.getElementById('modalEditorTitle');
    const btnDelete = document.getElementById('btnModalDeleteMeal');
    const preview = document.getElementById('imgPhotoPreview');
    const placeholder = document.getElementById('photoPlaceholderContent');
    const btnRemovePhoto = document.getElementById('btnRemovePhoto');

    if (mealId) {
      title.textContent = 'Modifier le repas';
      btnDelete.classList.remove('hidden');
      const meal = meals.find((m) => m.id === mealId);
      if (meal) {
        document.getElementById('inputMealName').value = meal.name || '';
        setMealType(meal.type || 'veggie');
        document.getElementById('selectMealSeason').value = meal.season || 'all';
        document.getElementById('selectMealCalorie').value = meal.calorieLevel || 'medium';
        document.getElementById('selectMealPrepTime').value = meal.prepTime || 'medium';
        setMealCategory(meal.category || 'main');
        document.getElementById('inputMealIngredients').value = (meal.ingredients || []).join('\n');
        document.getElementById('inputMealSteps').value = (meal.steps || []).join('\n');
        document.getElementById('inputMealTags').value = (meal.tags || '').replace(/;/g, ', ');
        document.getElementById('inputMealUrl').value = meal.recipeUrl || '';

        currentEditorPhotoBase64 = sanitizePhoto(meal.photo);
        if (currentEditorPhotoBase64) {
          preview.src = currentEditorPhotoBase64;
          preview.classList.remove('hidden');
          placeholder.classList.add('hidden');
          btnRemovePhoto.classList.remove('hidden');
        } else {
          preview.classList.add('hidden');
          placeholder.classList.remove('hidden');
          btnRemovePhoto.classList.add('hidden');
        }
      }
    } else {
      title.textContent = initialData ? "Ajouter l'idée IA au carnet" : 'Nouveau repas';
      btnDelete.classList.add('hidden');
      document.getElementById('inputMealName').value = initialData?.name || '';
      setMealType(initialData?.type || 'veggie');
      document.getElementById('selectMealSeason').value = initialData?.season || 'all';
      document.getElementById('selectMealCalorie').value = initialData?.calorieLevel || 'medium';
      document.getElementById('selectMealPrepTime').value = initialData?.prepTime || 'medium';
      setMealCategory(initialData?.category || 'main');
      document.getElementById('inputMealIngredients').value = parseListField(initialData?.ingredients).join('\n');
      document.getElementById('inputMealSteps').value = parseListField(initialData?.steps).join('\n');
      document.getElementById('inputMealTags').value = (initialData?.tags || '').replace(/;/g, ', ');
      document.getElementById('inputMealUrl').value = sanitizeUrl(initialData?.recipeUrl);

      currentEditorPhotoBase64 = '';
      preview.classList.add('hidden');
      placeholder.classList.remove('hidden');
      btnRemovePhoto.classList.add('hidden');
    }

    renderEditorTagSuggestions();
    modal.classList.remove('hidden');
    document.getElementById('inputMealName').focus();
  }

  function closeMealEditor() {
    document.getElementById('modalMealEditor').classList.add('hidden');
    currentEditingMealId = null;
  }

  function setMealType(val) {
    const input = document.getElementById('inputMealType');
    if (input) input.value = val;
    document.querySelectorAll('#typeButtonGroup .btn-type-option').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === val);
    });
  }

  function setMealCategory(val) {
    const input = document.getElementById('inputMealCategory');
    if (input) input.value = val;
    document.querySelectorAll('#categoryButtonGroup .btn-category-option').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === val);
    });
  }

  async function saveMealFromEditor() {
    const name = document.getElementById('inputMealName').value.trim();
    if (!name) {
      showToast('Veuillez renseigner le nom de la recette.', 'warn');
      document.getElementById('inputMealName').focus();
      return;
    }

    const rawUrl = document.getElementById('inputMealUrl').value.trim();
    if (rawUrl && !/^https?:\/\//i.test(rawUrl)) {
      showToast('Le lien recette doit commencer par http:// ou https://', 'warn');
      document.getElementById('inputMealUrl').focus();
      return;
    }

    const type = document.getElementById('inputMealType').value || 'veggie';
    const season = document.getElementById('selectMealSeason').value;
    const calorieLevel = document.getElementById('selectMealCalorie').value;
    const prepTime = document.getElementById('selectMealPrepTime').value;
    const category = document.getElementById('inputMealCategory').value || 'main';
    const ingredients = parseListField(document.getElementById('inputMealIngredients').value);
    const steps = parseListField(document.getElementById('inputMealSteps').value);
    const rawTags = document.getElementById('inputMealTags').value.trim();
    const tags = rawTags.split(/[;,]+/).map((t) => t.trim()).filter(Boolean).join(';');
    const recipeUrl = sanitizeUrl(rawUrl);

    let savedMeal = null;
    const isEdit = Boolean(currentEditingMealId);

    if (isEdit) {
      const idx = meals.findIndex((m) => m.id === currentEditingMealId);
      if (idx !== -1) {
        meals[idx] = normalizeMeal({
          ...meals[idx],
          name,
          type,
          season,
          calorieLevel,
          prepTime,
          category,
          ingredients,
          steps,
          tags,
          recipeUrl,
          photo: currentEditorPhotoBase64,
          updatedAt: new Date().toISOString()
        });
        savedMeal = meals[idx];
      }
    } else {
      savedMeal = normalizeMeal({
        id: generateMealId('meal'),
        name,
        type,
        season,
        calorieLevel,
        prepTime,
        category,
        ingredients,
        steps,
        tags,
        recipeUrl,
        photo: currentEditorPhotoBase64,
        updatedAt: new Date().toISOString()
      });
      meals.unshift(savedMeal);
    }

    closeMealEditor();
    renderMeals();
    renderPlanning();
    updateAiUI();

    if (savedMeal) {
      const synced = await persistMealRemote(savedMeal);
      if (synced) {
        showToast(isEdit ? 'Recette mise à jour !' : 'Recette ajoutée au carnet !', 'success');
      }
    }
  }

  /* ═════════════════════════════════════════════
     11. WEEKLY PLANNER UI, BALANCE, SWAP & COPY
     ═════════════════════════════════════════════ */
  function renderBalanceSummary() {
    const statsEl = document.getElementById('planningBalanceStats');
    const seasonEl = document.getElementById('planningCurrentSeasonBadge');
    const counts = { veggie: 0, meat: 0, fish: 0, seafood: 0 };
    let planned = 0;

    weeklyPlans.forEach((p) => {
      if (!p.mealId) return;
      const meal = meals.find((m) => m.id === p.mealId);
      if (!meal) return;
      planned++;
      if (counts[meal.type] !== undefined) counts[meal.type]++;
    });

    if (statsEl) {
      statsEl.innerHTML = `
        <span class="font-bold text-slate-800">${planned}/14</span>
        <span class="text-slate-300">·</span>
        <span class="text-emerald-700">🌱 ${counts.veggie}</span>
        <span class="text-rose-700">🥩 ${counts.meat}</span>
        <span class="text-sky-700">🐟 ${counts.fish}</span>
        <span class="text-teal-700">🦐 ${counts.seafood}</span>
      `;
    }

    if (seasonEl) {
      const s = getSeasonInfo(getCurrentSeason());
      seasonEl.textContent = `Saison : ${s.icon} ${s.label}`;
    }

    const denom = Math.max(1, planned);
    const setW = (id, count) => {
      const el = document.getElementById(id);
      if (el) el.style.width = planned > 0 ? `${(count / denom) * 100}%` : '0%';
    };
    setW('barSegVeggie', counts.veggie);
    setW('barSegMeat', counts.meat);
    setW('barSegFish', counts.fish);
    setW('barSegSeafood', counts.seafood);
  }

  function updateSwapBanner() {
    const banner = document.getElementById('swapModeBanner');
    const text = document.getElementById('swapModeText');
    if (!banner) return;
    if (!swapSource) {
      banner.classList.add('hidden');
      return;
    }
    const dayLabel = DAYS_FR[swapSource.dayIndex];
    const slotLabel = swapSource.slot === 'lunch' ? 'Déjeuner' : 'Dîner';
    if (text) {
      text.textContent = `⇄ Échange depuis ${dayLabel} (${slotLabel}) : cliquez sur un autre créneau pour permuter.`;
    }
    banner.classList.remove('hidden');
  }

  function renderPlanning() {
    const container = document.getElementById('weeklyPlanningContainer');
    if (!container) return;
    container.innerHTML = '';

    renderBalanceSummary();
    updateSwapBanner();

    const todayIdx = getTodayDayIndex();

    for (let day = 0; day < 7; day++) {
      const dayName = DAYS_FR[day];
      const isToday = day === todayIdx;
      const lunchSlot = weeklyPlans.find((p) => p.dayIndex === day && p.slot === 'lunch');
      const dinnerSlot = weeklyPlans.find((p) => p.dayIndex === day && p.slot === 'dinner');

      const dayCard = document.createElement('div');
      dayCard.className = 'mpr-card p-3.5 sm:p-4 space-y-3' + (isToday ? ' day-card-today' : '');

      const buildSlotHtml = (slotObj, slotType, icon, label) => {
        const meal = slotObj && slotObj.mealId ? meals.find((m) => m.id === slotObj.mealId) : null;
        const isSwapSrc = swapSource && swapSource.dayIndex === day && swapSource.slot === slotType;
        const isSwapTgt = Boolean(swapSource) && !isSwapSrc;

        let cardClass = 'slot-card space-y-2 ';
        if (isSwapSrc) cardClass += 'is-swap-source';
        else if (isSwapTgt) cardClass += 'is-swap-target ' + (meal ? (slotType === 'lunch' ? 'slot-card-lunch' : 'slot-card-dinner') : 'slot-card-empty');
        else cardClass += meal ? (slotType === 'lunch' ? 'slot-card-lunch' : 'slot-card-dinner') : 'slot-card-empty';

        return `
          <div class="${cardClass}" data-day="${day}" data-slot="${slotType}">
            <div class="flex items-center justify-between text-[11px] font-mono text-slate-500">
              <span class="font-bold flex items-center gap-1.5 text-slate-700">
                <span>${icon}</span>
                <span>${label}</span>
              </span>
              <div class="flex items-center gap-0.5">
                ${meal ? `<button type="button" class="btn-view-slot-meal p-1 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-800" data-meal-id="${escapeHtml(meal.id)}" title="Voir la fiche recette" aria-label="Voir ${escapeHtml(meal.name)}">📖</button>` : ''}
                <button type="button" class="btn-swap-slot p-1 rounded-md hover:bg-slate-100 ${isSwapSrc ? 'text-blue-600 font-bold bg-blue-100' : 'text-slate-400 hover:text-slate-700'}" data-day="${day}" data-slot="${slotType}" title="Échanger avec un autre créneau" aria-label="Échanger ${dayName} ${label}">⇄</button>
                <button type="button" class="btn-lock-slot p-1 rounded-md hover:bg-slate-100 ${slotObj && slotObj.isLocked ? 'text-amber-600 font-bold' : 'text-slate-400'}" data-day="${day}" data-slot="${slotType}" title="${slotObj && slotObj.isLocked ? 'Déverrouiller ce repas' : 'Verrouiller ce repas'}" aria-label="Verrouiller ${dayName} ${label}">${slotObj && slotObj.isLocked ? '🔒' : '🔓'}</button>
                <button type="button" class="btn-reroll-slot p-1 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-700" data-day="${day}" data-slot="${slotType}" title="Tirer un autre repas au sort" aria-label="Tirer au sort ${dayName} ${label}">🔄</button>
              </div>
            </div>
            <div class="slot-content" data-day="${day}" data-slot="${slotType}">
              ${renderSlotInnerHtml(meal)}
            </div>
          </div>
        `;
      };

      dayCard.innerHTML = `
        <div class="flex items-center justify-between pb-2 border-b border-slate-100">
          <h2 class="text-xs sm:text-sm font-bold font-mono text-slate-800 flex items-center gap-2">
            <span class="w-5 h-5 sm:w-6 sm:h-6 rounded-lg ${isToday ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-700'} flex items-center justify-center text-[11px] font-bold">${day + 1}</span>
            <span>${dayName}</span>
            ${isToday ? '<span class="today-pill">Aujourd\'hui</span>' : ''}
          </h2>
        </div>
        <div class="mpr-grid-2">
          ${buildSlotHtml(lunchSlot, 'lunch', '☀️', 'Déjeuner')}
          ${buildSlotHtml(dinnerSlot, 'dinner', '🌙', 'Dîner')}
        </div>
      `;

      container.appendChild(dayCard);
    }

    container.querySelectorAll('.btn-view-slot-meal').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (btn.dataset.mealId) openRecipeView(btn.dataset.mealId);
      });
    });

    container.querySelectorAll('.btn-lock-slot').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleSlotLock(parseInt(btn.dataset.day, 10), btn.dataset.slot);
      });
    });

    container.querySelectorAll('.btn-reroll-slot').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        rerollSingleSlot(parseInt(btn.dataset.day, 10), btn.dataset.slot);
      });
    });

    container.querySelectorAll('.btn-swap-slot').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleSwapClick(parseInt(btn.dataset.day, 10), btn.dataset.slot);
      });
    });

    container.querySelectorAll('.slot-content').forEach((box) => {
      box.addEventListener('click', () => {
        const day = parseInt(box.dataset.day, 10);
        const slot = box.dataset.slot;
        if (swapSource) {
          handleSwapClick(day, slot);
        } else {
          openSlotMealPicker(day, slot);
        }
      });
    });
  }

  function renderSlotInnerHtml(meal) {
    if (!meal) {
      return `
        <div class="py-2.5 text-center cursor-pointer hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-200">
          <span class="text-xs text-slate-400 font-mono flex items-center justify-center gap-1">
            <span class="text-sm leading-none">+</span>
            <span>Choisir un repas</span>
          </span>
        </div>
      `;
    }

    const diet = getDietInfo(meal.type);
    const prep = getPrepTimeInfo(meal.prepTime);
    const safeName = escapeHtml(meal.name);
    const safePhoto = sanitizePhoto(meal.photo);
    const firstTag = getMealTagsList(meal)[0] || '';
    return `
      <div class="flex items-center gap-2.5 cursor-pointer">
        <div class="w-10 h-10 rounded-xl overflow-hidden shrink-0 flex items-center justify-center text-base border ${safePhoto ? 'bg-slate-100 border-slate-200' : diet.class}">
          ${safePhoto ? `<img src="${escapeHtml(safePhoto)}" alt="${safeName}" class="w-full h-full object-cover">` : diet.icon}
        </div>
        <div class="min-w-0 flex-1">
          <h4 class="text-xs sm:text-[13px] font-bold text-slate-900 truncate">${safeName}</h4>
          <div class="flex items-center gap-1 flex-wrap mt-0.5">
            <span class="diet-tag ${diet.class}">
              <span class="diet-icon">${diet.icon}</span><span>${diet.label}</span>
            </span>
            <span class="meta-tag" title="Durée : ${prep.label}">${prep.icon}</span>
            ${firstTag ? `<span class="recipe-hash-tag truncate" style="max-width: 10rem;">#${escapeHtml(firstTag)}</span>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function handleSwapClick(day, slot) {
    if (!swapSource) {
      swapSource = { dayIndex: day, slot };
      renderPlanning();
      return;
    }
    if (swapSource.dayIndex === day && swapSource.slot === slot) {
      swapSource = null;
      renderPlanning();
      return;
    }
    const src = weeklyPlans.find((p) => p.dayIndex === swapSource.dayIndex && p.slot === swapSource.slot);
    const dst = weeklyPlans.find((p) => p.dayIndex === day && p.slot === slot);
    if (src && dst) {
      const tmpId = src.mealId;
      const tmpLock = src.isLocked;
      src.mealId = dst.mealId;
      src.isLocked = dst.isLocked;
      dst.mealId = tmpId;
      dst.isLocked = tmpLock;
      persistPlannerRemote();
      showToast('Créneaux échangés !', 'success');
    }
    swapSource = null;
    renderPlanning();
  }

  function toggleSlotLock(day, slot) {
    const p = weeklyPlans.find((item) => item.dayIndex === day && item.slot === slot);
    if (p) {
      p.isLocked = !p.isLocked;
      persistPlannerRemote();
      renderPlanning();
    }
  }

  function copyWeeklyMenuAsText() {
    const lines = ['📅 Menu de la semaine (MonPlanningRepas)', ''];
    let count = 0;

    for (let day = 0; day < 7; day++) {
      const lunchSlot = weeklyPlans.find((p) => p.dayIndex === day && p.slot === 'lunch');
      const dinnerSlot = weeklyPlans.find((p) => p.dayIndex === day && p.slot === 'dinner');
      const lunchMeal = lunchSlot?.mealId ? meals.find((m) => m.id === lunchSlot.mealId) : null;
      const dinnerMeal = dinnerSlot?.mealId ? meals.find((m) => m.id === dinnerSlot.mealId) : null;
      if (lunchMeal) count++;
      if (dinnerMeal) count++;

      lines.push(`${DAYS_FR[day]}`);
      lines.push(`  ☀️ Midi : ${lunchMeal ? lunchMeal.name : '—'}`);
      lines.push(`  🌙 Soir : ${dinnerMeal ? dinnerMeal.name : '—'}`);
    }

    if (count === 0) {
      showToast('Votre planning est vide. Générez ou ajoutez des repas d\'abord.', 'warn');
      return;
    }

    const text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast('Menu de la semaine copié !', 'success'))
        .catch(() => fallbackCopyText(text, 'Menu de la semaine copié !'));
    } else {
      fallbackCopyText(text, 'Menu de la semaine copié !');
    }
  }

  function fallbackCopyText(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg, 'success');
    } catch (_) {
      showToast('Impossible de copier dans le presse-papiers.', 'error');
    }
    document.body.removeChild(ta);
  }

  /* ═════════════════════════════════════════════
     12. SMART WEEKLY GENERATOR & REROLL
     ═════════════════════════════════════════════ */
  function isMealBlacklisted(meal) {
    if (!settings.excludedTags || settings.excludedTags.length === 0) return false;
    const haystack = normalizeSearch([
      meal.name || '',
      meal.tags || '',
      ...(meal.ingredients || [])
    ].join(' '));

    return settings.excludedTags.some((ex) => ex && haystack.includes(normalizeSearch(ex)));
  }

  function getEligiblePool() {
    let eligible = meals.filter((m) => !isMealBlacklisted(m));
    if (settings.mainCoursesOnly !== false) {
      const mains = eligible.filter((m) => m.category === 'main');
      if (mains.length > 0) eligible = mains;
    }
    return eligible;
  }

  function pickSmartCandidate(pool, { usedIds, sameDayMealId, favorSeason }) {
    if (!pool || pool.length === 0) return null;
    const currentSeason = getCurrentSeason();

    const filterStages = [
      (list) => list.filter((m) =>
        (!settings.avoidDuplicates || !usedIds.has(m.id)) &&
        m.id !== sameDayMealId &&
        (!favorSeason || m.season === 'all' || m.season === currentSeason)
      ),
      (list) => list.filter((m) =>
        (!settings.avoidDuplicates || !usedIds.has(m.id)) &&
        m.id !== sameDayMealId
      ),
      (list) => list.filter((m) => m.id !== sameDayMealId),
      (list) => list
    ];

    for (const stage of filterStages) {
      const candidates = stage(pool);
      if (candidates.length > 0) {
        return candidates[Math.floor(Math.random() * candidates.length)];
      }
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function generateFullWeek() {
    if (meals.length === 0) {
      showToast('Votre carnet est vide ! Ajoutez des recettes avant de générer.', 'warn');
      return;
    }

    const eligibleMeals = getEligiblePool();
    if (eligibleMeals.length === 0) {
      showToast('Aucune recette disponible avec vos filtres d\'exclusion.', 'warn');
      return;
    }

    const unlockedSlots = weeklyPlans.filter((p) => !p.isLocked);
    if (unlockedSlots.length === 0) {
      showToast('Tous les créneaux sont verrouillés (🔒). Déverrouillez-en au moins un.', 'warn');
      return;
    }

    const diets = ['veggie', 'meat', 'fish', 'seafood'];
    const props = settings.dietProportions || DEFAULT_SETTINGS.dietProportions;
    const sumProps = Math.max(1, diets.reduce((acc, d) => acc + (props[d] || 0), 0));

    // Count already locked meals per diet & track used meal IDs
    const lockedCounts = { veggie: 0, meat: 0, fish: 0, seafood: 0 };
    const usedIds = new Set();
    weeklyPlans.forEach((p) => {
      if (p.isLocked && p.mealId) {
        usedIds.add(p.mealId);
        const m = meals.find((item) => item.id === p.mealId);
        if (m && lockedCounts[m.type] !== undefined) lockedCounts[m.type]++;
      }
    });

    // Largest-remainder apportionment across 14 slots, minus already locked slots
    const totalSlots = weeklyPlans.length;
    const exactTargets = diets.map((d) => {
      const raw = ((props[d] || 0) / sumProps) * totalSlots;
      const needed = Math.max(0, raw - lockedCounts[d]);
      return { diet: d, needed };
    });

    const sumNeeded = exactTargets.reduce((a, b) => a + b.needed, 0);
    const quotas = {};
    let allocated = 0;
    const remainders = exactTargets.map((item) => {
      const scaled = sumNeeded > 0 ? (item.needed / sumNeeded) * unlockedSlots.length : unlockedSlots.length / diets.length;
      const floor = Math.floor(scaled);
      quotas[item.diet] = floor;
      allocated += floor;
      return { diet: item.diet, rem: scaled - floor };
    });

    remainders.sort((a, b) => b.rem - a.rem);
    let idx = 0;
    while (allocated < unlockedSlots.length) {
      quotas[remainders[idx % remainders.length].diet]++;
      allocated++;
      idx++;
    }

    // Build shuffled diet assignment bag
    const dietBag = [];
    diets.forEach((d) => {
      for (let i = 0; i < quotas[d]; i++) dietBag.push(d);
    });
    const shuffledDiets = shuffleArray(dietBag);

    const poolsByDiet = {
      veggie: eligibleMeals.filter((m) => m.type === 'veggie'),
      meat: eligibleMeals.filter((m) => m.type === 'meat'),
      fish: eligibleMeals.filter((m) => m.type === 'fish'),
      seafood: eligibleMeals.filter((m) => m.type === 'seafood')
    };

    const favorSeason = settings.favorCurrentSeason !== false;

    unlockedSlots.forEach((slotItem, i) => {
      const targetDiet = shuffledDiets[i] || 'veggie';
      const otherSlotType = slotItem.slot === 'lunch' ? 'dinner' : 'lunch';
      const siblingSlot = weeklyPlans.find((p) => p.dayIndex === slotItem.dayIndex && p.slot === otherSlotType);
      const sameDayMealId = siblingSlot ? siblingSlot.mealId : null;

      let candidate = null;
      if (poolsByDiet[targetDiet] && poolsByDiet[targetDiet].length > 0) {
        candidate = pickSmartCandidate(poolsByDiet[targetDiet], { usedIds, sameDayMealId, favorSeason });
      }
      if (!candidate) {
        candidate = pickSmartCandidate(eligibleMeals, { usedIds, sameDayMealId, favorSeason });
      }
      if (candidate) {
        slotItem.mealId = candidate.id;
        usedIds.add(candidate.id);
      }
    });

    swapSource = null;
    persistPlannerRemote();
    renderPlanning();
    showToast('Planning de la semaine généré !', 'success');
  }

  function rerollSingleSlot(day, slot) {
    if (meals.length === 0) return;

    const slotObj = weeklyPlans.find((p) => p.dayIndex === day && p.slot === slot);
    if (!slotObj) return;

    if (slotObj.isLocked) {
      showToast('Créneau verrouillé 🔒 — déverrouillez-le pour tirer un autre plat.', 'warn');
      return;
    }

    const eligible = getEligiblePool();
    if (eligible.length === 0) {
      showToast('Aucune recette éligible avec vos exclusions actuelles.', 'warn');
      return;
    }

    const usedIds = new Set(weeklyPlans.filter((p) => p.mealId).map((p) => p.mealId));
    const otherSlotType = slot === 'lunch' ? 'dinner' : 'lunch';
    const siblingSlot = weeklyPlans.find((p) => p.dayIndex === day && p.slot === otherSlotType);
    const sameDayMealId = siblingSlot ? siblingSlot.mealId : null;

    // Exclude current meal if possible
    const withoutCurrent = eligible.filter((m) => m.id !== slotObj.mealId);
    const pool = withoutCurrent.length > 0 ? withoutCurrent : eligible;

    const choice = pickSmartCandidate(pool, {
      usedIds,
      sameDayMealId,
      favorSeason: settings.favorCurrentSeason !== false
    });

    if (choice) {
      slotObj.mealId = choice.id;
      persistPlannerRemote();
      renderPlanning();
    }
  }

  /* ═════════════════════════════════════════════
     13. WEEKLY SHOPPING LIST
     ═════════════════════════════════════════════ */
  function buildShoppingItems() {
    const grouped = new Map();
    const mealsWithoutIngredients = new Set();
    let plannedCount = 0;

    weeklyPlans.forEach((p) => {
      if (!p.mealId) return;
      const meal = meals.find((m) => m.id === p.mealId);
      if (!meal) return;
      plannedCount++;
      const ings = meal.ingredients || [];
      if (ings.length === 0) {
        mealsWithoutIngredients.add(meal.name);
        return;
      }
      ings.forEach((raw) => {
        const clean = raw.trim();
        if (!clean) return;
        const key = clean.toLowerCase();
        if (!grouped.has(key)) {
          grouped.set(key, { key, label: clean, count: 1, meals: new Set([meal.name]) });
        } else {
          const entry = grouped.get(key);
          entry.count++;
          entry.meals.add(meal.name);
        }
      });
    });

    // Include manual extra grocery items
    shopExtraItems.forEach((raw) => {
      const clean = String(raw || '').trim();
      if (!clean) return;
      const key = 'extra::' + normalizeSearch(clean);
      if (!grouped.has(key)) {
        grouped.set(key, { key, label: clean, count: 1, meals: new Set(['Ajout manuel']), isExtra: true });
      }
    });

    return {
      items: Array.from(grouped.values()).sort((a, b) => {
        if (a.isExtra !== b.isExtra) return a.isExtra ? 1 : -1;
        return a.label.localeCompare(b.label, 'fr');
      }),
      mealsWithoutIngredients: Array.from(mealsWithoutIngredients),
      plannedCount
    };
  }

  function openShoppingListModal() {
    const body = document.getElementById('shoppingListBody');
    const sub = document.getElementById('shoppingListSubtitle');
    const missingEl = document.getElementById('shoppingListMissingNote');
    const { items, mealsWithoutIngredients, plannedCount } = buildShoppingItems();

    const updateShopSubtitle = () => {
      if (!sub) return;
      const checkedCount = items.filter((i) => Boolean(shopChecked[i.key])).length;
      sub.textContent = items.length > 0
        ? `${checkedCount}/${items.length} cochés · ${plannedCount} repas planifié(s).`
        : `${plannedCount} repas planifié(s) cette semaine.`;
    };
    updateShopSubtitle();

    body.innerHTML = '';
    if (items.length === 0) {
      body.innerHTML = `
        <div class="text-center py-6 px-3 text-xs text-slate-500 space-y-1">
          <p class="font-bold text-slate-700">Aucun ingrédient automatique</p>
          <p>Ajoutez des articles libres ci-dessous ou cliquez sur ✨ Compléter avec l'IA sur vos recettes planifiées.</p>
        </div>
      `;
    } else {
      items.forEach((item) => {
        const isChecked = Boolean(shopChecked[item.key]);
        const row = document.createElement('div');
        row.className = 'shop-item' + (isChecked ? ' is-checked' : '');
        const mealNames = Array.from(item.meals).join(', ');
        row.innerHTML = `
          <label class="flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer">
            <input type="checkbox" ${isChecked ? 'checked' : ''} class="mt-0.5 rounded border-slate-300 shrink-0">
            <div class="min-w-0 flex-1">
              <div class="text-xs font-medium text-slate-800 flex items-center gap-1.5 flex-wrap">
                <span>${escapeHtml(item.label)}</span>
                ${item.count > 1 ? `<span class="meta-tag font-bold">&times;${item.count}</span>` : ''}
              </div>
              <div class="text-[10px] text-slate-400 truncate">${escapeHtml(mealNames)}</div>
            </div>
          </label>
          ${item.isExtra ? `<button type="button" class="btn-del-extra text-slate-400 hover:text-rose-600 p-1 text-xs leading-none shrink-0" title="Retirer">✕</button>` : ''}
        `;
        row.querySelector('input').addEventListener('change', (e) => {
          shopChecked[item.key] = e.target.checked;
          row.classList.toggle('is-checked', e.target.checked);
          saveLocalCache();
          updateShopSubtitle();
        });
        const delBtn = row.querySelector('.btn-del-extra');
        if (delBtn) {
          delBtn.addEventListener('click', () => {
            shopExtraItems = shopExtraItems.filter((x) => normalizeSearch(x) !== normalizeSearch(item.label));
            delete shopChecked[item.key];
            saveLocalCache();
            openShoppingListModal();
          });
        }
        body.appendChild(row);
      });
    }

    if (mealsWithoutIngredients.length > 0) {
      missingEl.textContent = `ℹ️ ${mealsWithoutIngredients.length} recette(s) planifiée(s) sans ingrédients : ${mealsWithoutIngredients.slice(0, 6).join(', ')}${mealsWithoutIngredients.length > 6 ? '…' : ''}.`;
      missingEl.classList.remove('hidden');
    } else {
      missingEl.classList.add('hidden');
    }

    document.getElementById('modalShoppingList').classList.remove('hidden');
  }

  function copyShoppingListAsText() {
    const { items } = buildShoppingItems();
    const unchecked = items.filter((i) => !shopChecked[i.key]);
    const listToCopy = unchecked.length > 0 ? unchecked : items;
    if (listToCopy.length === 0) {
      showToast('Aucun ingrédient à copier.', 'warn');
      return;
    }
    const text = '🛒 Liste de courses\n\n' + listToCopy.map((i) => `- [ ] ${i.label}${i.count > 1 ? ` (×${i.count})` : ''}`).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast('Liste de courses copiée !', 'success'))
        .catch(() => fallbackCopyText(text, 'Liste de courses copiée !'));
    } else {
      fallbackCopyText(text, 'Liste de courses copiée !');
    }
  }

  /* ═════════════════════════════════════════════
     14. SLOT MEAL PICKER & DIRECT PLAN MODAL
     ═════════════════════════════════════════════ */
  function openSlotMealPicker(day, slot) {
    currentSlotPicking = { dayIndex: day, slot };
    const modal = document.getElementById('modalSlotPicker');
    const title = document.getElementById('slotPickerTitle');
    const searchInput = document.getElementById('inputSlotPickerSearch');
    const dayName = DAYS_FR[day];
    const slotName = slot === 'lunch' ? 'Déjeuner' : 'Dîner';

    title.textContent = `${dayName} — ${slotName}`;
    if (searchInput) searchInput.value = '';
    renderSlotPickerList('');
    modal.classList.remove('hidden');
    if (searchInput) searchInput.focus();
  }

  function renderSlotPickerList(filterText) {
    const container = document.getElementById('slotPickerList');
    container.innerHTML = '';

    const query = normalizeSearch((filterText || '').trim());
    const filtered = meals.filter((m) =>
      !query ||
      normalizeSearch(m.name).includes(query) ||
      normalizeSearch(m.tags).includes(query) ||
      (m.ingredients || []).some((i) => normalizeSearch(i).includes(query))
    );

    if (filtered.length === 0) {
      container.innerHTML = '<p class="text-xs text-slate-400 text-center py-4">Aucune recette trouvée.</p>';
      return;
    }

    const plannedIds = new Set(weeklyPlans.filter((p) => p.mealId).map((p) => p.mealId));
    const frag = document.createDocumentFragment();

    filtered.forEach((m) => {
      const diet = getDietInfo(m.type);
      const firstTag = getMealTagsList(m)[0] || '';
      const isPlanned = plannedIds.has(m.id);
      const item = document.createElement('div');
      item.className = 'flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer';
      item.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-base">${diet.icon}</span>
          <div class="min-w-0">
            <h4 class="text-xs font-bold text-slate-800 truncate">${escapeHtml(m.name)}</h4>
            <div class="mt-0.5 flex items-center gap-1 flex-wrap">
              <span class="diet-tag ${diet.class}">
                <span class="diet-icon">${diet.icon}</span><span>${diet.label}</span>
              </span>
              <span class="meta-tag">${escapeHtml(getCategoryInfo(m.category))}</span>
              ${firstTag ? `<span class="recipe-hash-tag">#${escapeHtml(firstTag)}</span>` : ''}
              ${isPlanned ? '<span class="meta-tag bg-amber-50 text-amber-800 border-amber-200">Déjà planifié</span>' : ''}
            </div>
          </div>
        </div>
        <span class="text-xs font-mono font-semibold text-slate-400 shrink-0 ml-2">Choisir &rarr;</span>
      `;

      item.addEventListener('click', () => {
        if (currentSlotPicking) {
          const p = weeklyPlans.find((slotObj) => slotObj.dayIndex === currentSlotPicking.dayIndex && slotObj.slot === currentSlotPicking.slot);
          if (p) {
            p.mealId = m.id;
            persistPlannerRemote();
            renderPlanning();
          }
        }
        document.getElementById('modalSlotPicker').classList.add('hidden');
      });

      frag.appendChild(item);
    });

    container.appendChild(frag);
  }

  function openPlanSlotModalForMeal(mealId) {
    const meal = meals.find((m) => m.id === mealId);
    if (!meal) return;
    currentPlanModalSource = { type: 'meal', mealId };
    document.getElementById('aiSlotPickerTitleText').textContent = 'Planifier ce repas';
    document.getElementById('aiSlotPickerDesc').textContent = `Choisissez le créneau pour « ${meal.name} » dans votre semaine.`;
    openSharedPlanModal();
  }

  function openAiSlotPickerModal() {
    if (!currentAiSuggestion) return;
    currentPlanModalSource = { type: 'ai' };
    document.getElementById('aiSlotPickerTitleText').textContent = 'Planifier cette idée IA';
    document.getElementById('aiSlotPickerDesc').textContent = 'Sélectionnez le jour et le créneau pour ajouter cette recette (avec ingrédients et étapes) à votre carnet et planning.';
    openSharedPlanModal();
  }

  function openSharedPlanModal() {
    const modal = document.getElementById('modalAiSlotPicker');
    if (!modal) return;
    document.querySelectorAll('#aiSlotChoiceGroup .btn-ai-slot-choice').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.slot === 'lunch');
    });
    document.getElementById('inputAiPlanSlot').value = 'lunch';
    modal.classList.remove('hidden');
  }

  function closeAiSlotPickerModal() {
    const modal = document.getElementById('modalAiSlotPicker');
    if (modal) modal.classList.add('hidden');
    currentPlanModalSource = null;
  }

  async function confirmAiPlanSlot() {
    if (!currentPlanModalSource) return;

    const daySelect = document.getElementById('selectAiPlanDay');
    const dayIndex = parseInt(daySelect ? daySelect.value : '0', 10);
    const slot = document.getElementById('inputAiPlanSlot').value || 'lunch';
    let targetMealId = null;

    if (currentPlanModalSource.type === 'meal') {
      targetMealId = currentPlanModalSource.mealId;
    } else if (currentPlanModalSource.type === 'ai' && currentAiSuggestion) {
      let mealInCatalog = meals.find((m) => m.name.toLowerCase() === currentAiSuggestion.name.toLowerCase());
      if (!mealInCatalog) {
        mealInCatalog = normalizeMeal({
          id: generateMealId('ai'),
          name: currentAiSuggestion.name,
          type: currentAiSuggestion.type,
          season: currentAiSuggestion.season,
          calorieLevel: currentAiSuggestion.calorieLevel,
          prepTime: currentAiSuggestion.prepTime,
          category: currentAiSuggestion.category,
          tags: currentAiSuggestion.tags,
          ingredients: currentAiSuggestion.ingredients,
          steps: currentAiSuggestion.steps,
          recipeUrl: '',
          photo: ''
        });
        meals.unshift(mealInCatalog);
        await persistMealRemote(mealInCatalog);
      }
      targetMealId = mealInCatalog.id;
    }

    if (!targetMealId) return;

    const existingSlot = weeklyPlans.find((p) => p.dayIndex === dayIndex && p.slot === slot);
    if (existingSlot) {
      existingSlot.mealId = targetMealId;
    } else {
      weeklyPlans.push({ dayIndex, slot, mealId: targetMealId, isLocked: false });
    }

    await persistPlannerRemote();
    renderMeals();
    renderPlanning();
    updateAiUI();
    closeAiSlotPickerModal();
    showToast(`Planifié pour ${DAYS_FR[dayIndex]} (${slot === 'lunch' ? 'Midi' : 'Soir'}) !`, 'success');
    window.location.hash = 'planning';
  }

  /* ═════════════════════════════════════════════
     15. CSV IMPORT & EXPORT (BACKWARD-COMPATIBLE)
     ═════════════════════════════════════════════ */
  function escapeCsvField(val) {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportToCsv() {
    const headers = ['name', 'type', 'season', 'calorieLevel', 'prepTime', 'category', 'tags', 'recipeUrl', 'ingredients', 'steps'];
    const rows = meals.map((m) => [
      escapeCsvField(m.name),
      escapeCsvField(m.type),
      escapeCsvField(m.season),
      escapeCsvField(m.calorieLevel),
      escapeCsvField(m.prepTime),
      escapeCsvField(m.category),
      escapeCsvField(m.tags),
      escapeCsvField(m.recipeUrl),
      escapeCsvField((m.ingredients || []).join(' | ')),
      escapeCsvField((m.steps || []).join(' | '))
    ].join(','));

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, `mes_repas_${new Date().toISOString().slice(0, 10)}.csv`);
    showToast(`${meals.length} recette(s) exportée(s) en CSV.`, 'success');
  }

  async function importFromCsv(csvText) {
    const cleanText = String(csvText || '').replace(/^\uFEFF/, '');
    const lines = cleanText.split(/\r?\n/).filter((line) => line.trim().length > 0);
    if (lines.length <= 1) {
      showToast('Le fichier CSV est vide ou ne contient pas de données.', 'warn');
      return;
    }

    const headers = parseCsvRow(lines[0]).map((h) => h.trim().toLowerCase());
    const idxOf = (...names) => names.map((n) => headers.indexOf(n)).find((i) => i !== -1) ?? -1;

    const nameIdx = idxOf('name');
    const typeIdx = idxOf('type');
    const seasonIdx = idxOf('season');
    const calIdx = idxOf('calorielevel', 'calorie_level');
    const prepIdx = idxOf('preptime', 'prep_time');
    const catIdx = idxOf('category');
    const tagsIdx = idxOf('tags');
    const urlIdx = idxOf('recipeurl', 'recipe_url');
    const ingIdx = idxOf('ingredients');
    const stepsIdx = idxOf('steps');

    if (nameIdx === -1 || typeIdx === -1) {
      showToast('Format CSV invalide : colonnes "name" et "type" requises.', 'error');
      return;
    }

    createAutoSnapshot('Avant import CSV');
    let importedCount = 0;
    const touchedMeals = [];

    for (let i = 1; i < lines.length; i++) {
      const row = parseCsvRow(lines[i]);
      if (!row || row.length === 0) continue;
      const name = (row[nameIdx] || '').trim();
      if (!name) continue;

      const parsePipeOrJson = (raw) => {
        const s = (raw || '').trim();
        if (!s) return [];
        if (s.startsWith('[')) return parseListField(s);
        return s.split(/\s*\|\s*/).map((x) => x.trim()).filter(Boolean);
      };

      const incoming = {
        name,
        type: (row[typeIdx] || 'veggie').trim().toLowerCase(),
        season: seasonIdx !== -1 ? (row[seasonIdx] || 'all').trim().toLowerCase() : 'all',
        calorieLevel: calIdx !== -1 ? (row[calIdx] || 'medium').trim().toLowerCase() : 'medium',
        prepTime: prepIdx !== -1 ? (row[prepIdx] || 'medium').trim().toLowerCase() : 'medium',
        category: catIdx !== -1 ? (row[catIdx] || 'main').trim().toLowerCase() : 'main',
        tags: tagsIdx !== -1 ? (row[tagsIdx] || '').trim() : '',
        recipeUrl: urlIdx !== -1 ? (row[urlIdx] || '').trim() : '',
        ingredients: ingIdx !== -1 ? parsePipeOrJson(row[ingIdx]) : undefined,
        steps: stepsIdx !== -1 ? parsePipeOrJson(row[stepsIdx]) : undefined
      };

      const existing = meals.find((m) => m.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        const updated = normalizeMeal({
          ...existing,
          ...incoming,
          ingredients: incoming.ingredients !== undefined ? incoming.ingredients : existing.ingredients,
          steps: incoming.steps !== undefined ? incoming.steps : existing.steps
        });
        Object.assign(existing, updated);
        touchedMeals.push(existing);
      } else {
        const created = normalizeMeal({
          ...incoming,
          id: generateMealId('csv'),
          ingredients: incoming.ingredients || [],
          steps: incoming.steps || [],
          photo: ''
        });
        meals.push(created);
        touchedMeals.push(created);
      }
      importedCount++;
    }

    if (touchedMeals.length > 0) {
      await persistAllMealsRemote(touchedMeals);
    }
    renderMeals();
    updateAiUI();
    showToast(`Import CSV réussi : ${importedCount} recette(s) importée(s).`, 'success');
  }

  function parseCsvRow(rowStr) {
    const res = [];
    let insideQuotes = false;
    let curr = '';
    for (let i = 0; i < rowStr.length; i++) {
      const char = rowStr[i];
      if (char === '"') {
        if (insideQuotes && rowStr[i + 1] === '"') {
          curr += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        res.push(curr);
        curr = '';
      } else {
        curr += char;
      }
    }
    res.push(curr);
    return res;
  }

  /* ═════════════════════════════════════════════
     16. ZIP BACKUP & RESTORE (STORE + DEFLATE!)
     ═════════════════════════════════════════════ */
  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function exportToZip() {
    const backupData = {
      version: 2,
      exportedAt: new Date().toISOString(),
      userId: getEffectiveUserId() || 'guest',
      meals,
      weeklyPlans,
      settings
    };

    const jsonUtf8 = new TextEncoder().encode(JSON.stringify(backupData, null, 2));
    const zipUint8 = buildSimpleZip([
      { filename: 'mon_planning_repas_backup.json', data: jsonUtf8 }
    ]);

    const blob = new Blob([zipUint8], { type: 'application/zip' });
    triggerBlobDownload(blob, `mon_planning_repas_backup_${new Date().toISOString().slice(0, 10)}.zip`);
    showToast('Archive ZIP sauvegardée !', 'success');
  }

  function buildSimpleZip(files) {
    let offset = 0;
    files.forEach((f) => {
      const nameBytes = new TextEncoder().encode(f.filename);
      const crc = crc32(f.data);
      const header = new Uint8Array(30 + nameBytes.length);
      const view = new DataView(header.buffer);

      view.setUint32(0, 0x04034b50, true);
      view.setUint16(4, 20, true);
      view.setUint16(6, 0x0800, true);
      view.setUint16(8, 0, true);
      view.setUint32(14, crc, true);
      view.setUint32(18, f.data.length, true);
      view.setUint32(22, f.data.length, true);
      view.setUint16(26, nameBytes.length, true);
      header.set(nameBytes, 30);

      f.header = header;
      f.offset = offset;
      f.crc = crc;
      f.nameBytes = nameBytes;
      offset += header.length + f.data.length;
    });

    const cdStart = offset;
    const cdHeaders = [];
    files.forEach((f) => {
      const cdHeader = new Uint8Array(46 + f.nameBytes.length);
      const view = new DataView(cdHeader.buffer);

      view.setUint32(0, 0x02014b50, true);
      view.setUint16(4, 20, true);
      view.setUint16(6, 20, true);
      view.setUint16(8, 0x0800, true);
      view.setUint32(16, f.crc, true);
      view.setUint32(20, f.data.length, true);
      view.setUint32(24, f.data.length, true);
      view.setUint16(28, f.nameBytes.length, true);
      view.setUint32(42, f.offset, true);
      cdHeader.set(f.nameBytes, 46);

      cdHeaders.push(cdHeader);
      offset += cdHeader.length;
    });

    const cdSize = offset - cdStart;
    const eocd = new Uint8Array(22);
    const eocdView = new DataView(eocd.buffer);
    eocdView.setUint32(0, 0x06054b50, true);
    eocdView.setUint16(8, files.length, true);
    eocdView.setUint16(10, files.length, true);
    eocdView.setUint32(12, cdSize, true);
    eocdView.setUint32(16, cdStart, true);

    const result = new Uint8Array(offset + eocd.length);
    let pos = 0;
    files.forEach((f) => {
      result.set(f.header, pos); pos += f.header.length;
      result.set(f.data, pos); pos += f.data.length;
    });
    cdHeaders.forEach((cd) => {
      result.set(cd, pos); pos += cd.length;
    });
    result.set(eocd, pos);
    return result;
  }

  const crcTable = (function () {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c;
    }
    return table;
  })();

  function crc32(buf) {
    let c = 0 ^ (-1);
    for (let i = 0; i < buf.length; i++) {
      c = (c >>> 8) ^ crcTable[(c ^ buf[i]) & 0xFF];
    }
    return (c ^ (-1)) >>> 0;
  }

  async function extractJsonFromZip(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let pos = 0;
    while (pos <= bytes.length - 30) {
      if (view.getUint32(pos, true) === 0x04034b50) {
        const flags = view.getUint16(pos + 6, true);
        const compMethod = view.getUint16(pos + 8, true);
        let compSize = view.getUint32(pos + 18, true);
        const nameLen = view.getUint16(pos + 26, true);
        const extraLen = view.getUint16(pos + 28, true);
        const name = new TextDecoder().decode(bytes.subarray(pos + 30, pos + 30 + nameLen));

        if (name.endsWith('.json')) {
          const dataStart = pos + 30 + nameLen + extraLen;
          // Handle data descriptor (bit 3) by locating next PK signature if compSize == 0
          if ((flags & 0x08) && compSize === 0) {
            let scan = dataStart;
            while (scan <= bytes.length - 4) {
              const sig = view.getUint32(scan, true);
              if (sig === 0x08074b50 || sig === 0x02014b50 || sig === 0x04034b50) {
                compSize = scan - dataStart;
                break;
              }
              scan++;
            }
          }
          const rawSlice = bytes.subarray(dataStart, dataStart + compSize);
          if (compMethod === 0) {
            return new TextDecoder().decode(rawSlice);
          }
          if (compMethod === 8 && typeof DecompressionStream !== 'undefined') {
            const ds = new DecompressionStream('deflate-raw');
            const writer = ds.writable.getWriter();
            writer.write(rawSlice);
            writer.close();
            const decompressed = await new Response(ds.readable).arrayBuffer();
            return new TextDecoder().decode(decompressed);
          }
        }
      }
      pos++;
    }
    return null;
  }

  async function restoreFromZip(file) {
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const jsonContent = await extractJsonFromZip(bytes);

      if (!jsonContent) {
        showToast('Archive ZIP invalide ou méthode de compression non supportée.', 'error');
        return;
      }

      const parsed = JSON.parse(jsonContent);
      createAutoSnapshot('Avant restauration ZIP');

      // Non-destructive MERGE by default: never deletes existing household recipes!
      const idMap = new Map();
      const touchedMeals = [];

      if (Array.isArray(parsed.meals)) {
        parsed.meals.forEach((m) => {
          const norm = normalizeMeal({ ...m, updatedAt: new Date().toISOString() });
          const existing = meals.find((ex) => ex.name.toLowerCase() === norm.name.toLowerCase());
          if (existing) {
            idMap.set(norm.id, existing.id);
            const merged = normalizeMeal({
              ...existing,
              ...norm,
              id: existing.id,
              photo: norm.photo || existing.photo,
              ingredients: norm.ingredients.length > 0 ? norm.ingredients : existing.ingredients,
              steps: norm.steps.length > 0 ? norm.steps : existing.steps
            });
            Object.assign(existing, merged);
            touchedMeals.push(existing);
          } else {
            const freshId = generateMealId('zip');
            idMap.set(norm.id, freshId);
            const created = { ...norm, id: freshId };
            meals.push(created);
            touchedMeals.push(created);
          }
        });
      }

      if (Array.isArray(parsed.weeklyPlans)) {
        // Fill empty slots from ZIP without wiping locked slots
        parsed.weeklyPlans.forEach((p) => {
          const norm = normalizePlan(p);
          const slotObj = weeklyPlans.find((s) => s.dayIndex === norm.dayIndex && s.slot === norm.slot);
          if (slotObj && !slotObj.isLocked && !slotObj.mealId && norm.mealId) {
            slotObj.mealId = idMap.get(norm.mealId) || norm.mealId;
          }
        });
      }

      if (parsed.settings) {
        settings = mergeSettings({ ...settings, ...parsed.settings });
      }

      updateSettingsUI();
      if (touchedMeals.length > 0) await persistAllMealsRemote(touchedMeals);
      await persistPlannerRemote();
      await persistSettingsRemote();
      renderMeals();
      renderPlanning();
      updateAiUI();
      showToast(`Archive ZIP fusionnée (${touchedMeals.length} recette(s) ajoutée(s)/mise(s) à jour) !`, 'success', 4000);
    } catch (err) {
      showToast('Erreur lecture ZIP : ' + err.message, 'error', 4000);
    }
  }

  /* ═════════════════════════════════════════════
     17. AI MEAL SUGGESTION CONTROLLER (DEEPSEEK & WORKER)
     ═════════════════════════════════════════════ */
  function getObfuscationSalt() {
    return `${window.location.origin}::SpinFoundry_MPR_Secret_v1`;
  }

  function obfuscateSecret(plain) {
    const raw = String(plain || '').trim();
    if (!raw) return '';
    const bytes = new TextEncoder().encode(raw);
    const salt = new TextEncoder().encode(getObfuscationSalt());
    const out = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      out[i] = bytes[i] ^ salt[i % salt.length] ^ ((i * 31) & 0xff);
    }
    let bin = '';
    for (let i = 0; i < out.length; i++) bin += String.fromCharCode(out[i]);
    return 'obf1:' + btoa(bin);
  }

  function deobfuscateSecret(stored) {
    const s = String(stored || '').trim();
    if (!s || !s.startsWith('obf1:')) return '';
    try {
      const bin = atob(s.slice(5));
      const salt = new TextEncoder().encode(getObfuscationSalt());
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i) ^ salt[i % salt.length] ^ ((i * 31) & 0xff);
      }
      return new TextDecoder().decode(out);
    } catch (_) {
      return '';
    }
  }

  function getDeepSeekKey() {
    return deobfuscateSecret(localStorage.getItem(KEY_DEEPSEEK_OBF) || '');
  }

  function setDeepSeekKey(key) {
    const clean = String(key || '').trim();
    if (clean) {
      localStorage.setItem(KEY_DEEPSEEK_OBF, obfuscateSecret(clean));
    } else {
      localStorage.removeItem(KEY_DEEPSEEK_OBF);
    }
  }

  function maskApiKey(key) {
    if (!key) return '';
    if (key.length <= 8) return '••••••••';
    return `${key.slice(0, 4)}••••••${key.slice(-4)}`;
  }

  function getAiProvider() {
    const stored = localStorage.getItem(KEY_AI_PROVIDER);
    if (stored === 'deepseek' || stored === 'worker') return stored;
    return getDeepSeekKey() ? 'deepseek' : 'worker';
  }

  function setAiProvider(provider) {
    localStorage.setItem(KEY_AI_PROVIDER, provider === 'deepseek' ? 'deepseek' : 'worker');
  }

  function getAiWorkerUrl() {
    const stored = localStorage.getItem(KEY_AI_WORKER_URL);
    return (stored && stored.trim()) ? stored.trim() : DEFAULT_AI_WORKER_URL;
  }

  function setAiWorkerUrl(url) {
    if (url && url.trim()) localStorage.setItem(KEY_AI_WORKER_URL, url.trim());
    else localStorage.removeItem(KEY_AI_WORKER_URL);
  }

  function updateAiUI() {
    const lblCount = document.getElementById('lblAiMealsCount');
    if (lblCount) {
      const count = meals.length;
      lblCount.textContent = `${count} recette${count > 1 ? 's' : ''}`;
    }

    const provider = getAiProvider();
    const dsKey = getDeepSeekKey();

    const selectProvider = document.getElementById('selectAiProvider');
    if (selectProvider) selectProvider.value = provider;

    const dsSection = document.getElementById('aiDeepSeekSection');
    const wkSection = document.getElementById('aiWorkerSection');
    if (dsSection) dsSection.classList.toggle('hidden', provider !== 'deepseek');
    if (wkSection) wkSection.classList.toggle('hidden', provider !== 'worker');

    const lblMask = document.getElementById('lblDeepSeekKeyMask');
    const btnClearDs = document.getElementById('btnClearDeepSeekKey');
    const inputDs = document.getElementById('inputDeepSeekKey');
    if (lblMask) {
      lblMask.textContent = dsKey ? `Clé active : ${maskApiKey(dsKey)}` : 'Aucune clé enregistrée';
      lblMask.className = dsKey ? 'text-[11px] font-mono text-emerald-700 font-semibold' : 'text-[11px] font-mono text-slate-500';
    }
    if (btnClearDs) btnClearDs.classList.toggle('hidden', !dsKey);
    if (inputDs) {
      inputDs.placeholder = dsKey ? `${maskApiKey(dsKey)} (laisser vide pour conserver)` : 'sk-...';
    }

    const inputUrl = document.getElementById('inputAiWorkerUrl');
    if (inputUrl && !inputUrl.value) {
      inputUrl.value = getAiWorkerUrl();
    }

    const badgeStatus = document.getElementById('badgeAiStatus');
    if (badgeStatus) {
      if (provider === 'deepseek') {
        badgeStatus.textContent = dsKey ? 'DeepSeek Actif' : 'DeepSeek (clé requise)';
        badgeStatus.className = dsKey
          ? 'text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200'
          : 'text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200';
      } else {
        const isCustom = Boolean(localStorage.getItem(KEY_AI_WORKER_URL));
        badgeStatus.textContent = isCustom ? 'Worker Personnalisé' : 'Worker Défaut';
        badgeStatus.className = isCustom
          ? 'text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200'
          : 'text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600';
      }
    }

    const badgeModel = document.getElementById('badgeAiModelName');
    if (badgeModel) {
      badgeModel.textContent = provider === 'deepseek' ? 'DeepSeek' : 'Llama 3.1';
    }
  }

  function buildAiPrompt(filterCourse, filterDiet, userNotes) {
    const courseLabels = {
      starter: 'Entrée',
      main: 'Plat principal',
      dessert: 'Dessert',
      all: 'Plat principal ou au choix'
    };
    const dietLabels = {
      veggie: 'Végétarien (aucun produit animal carné)',
      meat: 'À base de Viande',
      fish: 'À base de Poisson',
      seafood: 'À base de Fruits de mer',
      all: 'Tous régimes acceptés'
    };

    const mealsCatalogSummary = meals.length > 0
      ? meals.slice(0, 40).map((m) => `- ${m.name} (${m.type}, ${m.category}, saison: ${m.season}, tags: ${m.tags})`).join('\n')
      : '- Spaghetti Bolognaise (viande, plat)\n- Salade Grecque (végétarien, entrée)\n- Saumon rôti (poisson, plat)\n- Ratatouille (végétarien, plat)';

    const excluded = (settings.excludedTags && settings.excludedTags.length > 0)
      ? `\nALIMENTS STRICTEMENT EXCLUS / ALLERGIES : ${settings.excludedTags.join(', ')}`
      : '';

    const proportions = `\nPROPORTIONS NUTRITIONNELLES DU FOYER : Végétarien ${settings.dietProportions.veggie}%, Viande ${settings.dietProportions.meat}%, Poisson ${settings.dietProportions.fish}%, Fruits de mer ${settings.dietProportions.seafood}%.`;

    return `Tu es un chef cuisinier gastronomique et nutritionniste bienveillant.
L'utilisateur gère son planning de repas avec MonPlanningRepas.
Voici son carnet de recettes existant :
${mealsCatalogSummary}
${proportions}${excluded}

L'utilisateur te demande une NOUVELLE IDÉE de repas originale, saine et savoureuse qui s'accorde avec ses goûts ou complète logiquement son carnet.
Contraintes de la demande :
- Type de plat demandé : ${courseLabels[filterCourse] || 'Plat'}
- Régime / Ingrédient principal demandé : ${dietLabels[filterDiet] || 'Au choix'}
${userNotes ? `- Note spécifique / envie de l'utilisateur : "${userNotes}"` : ''}

Consigne stricte de format :
Tu dois répondre EXCLUSIVEMENT avec un document JSON valide (aucun texte d'accompagnement avant ou après le JSON).
Le JSON doit respecter scrupuleusement la structure suivante :
{
  "name": "Nom gourmand et précis de la recette",
  "type": "veggie" | "meat" | "fish" | "seafood",
  "category": "starter" | "main" | "dessert",
  "season": "all" | "summer" | "winter" | "spring" | "autumn",
  "calorieLevel": "low" | "medium" | "high",
  "prepTime": "quick" | "medium" | "long",
  "tags": "mot-clé1; mot-clé2; mot-clé3",
  "emoji": "🍲",
  "inspiration": "1 à 2 phrases expliquant pourquoi ce plat s'intègre harmonieusement dans son carnet.",
  "ingredients": ["200g de courgettes en rondelles", "1 gousse d'ail émincée"],
  "steps": ["Faire revenir l'ail dans l'huile d'olive.", "Ajouter les courgettes et cuire 10 minutes."]
}`;
  }

  async function callDeepSeekApi(promptText, { apiKeyOverride = '', jsonMode = true, timeoutMs = 35000 } = {}) {
    const apiKey = (apiKeyOverride || getDeepSeekKey()).trim();
    if (!apiKey) {
      throw new Error('Clé API DeepSeek manquante. Renseignez-la dans Paramètres > Intelligence Artificielle.');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      // Primary path: Cloudflare Pages Function proxy /api/ai (avoids CORS, never logs key)
      let response = await fetch('/api/ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-DeepSeek-Key': apiKey
        },
        body: JSON.stringify({ prompt: promptText, model: 'deepseek-chat', jsonMode }),
        signal: controller.signal
      });

      // Fallback to direct DeepSeek endpoint if /api/ai is unavailable (e.g. static local server)
      if (response.status === 404) {
        const directPayload = {
          model: 'deepseek-chat',
          messages: [
            {
              role: 'system',
              content: jsonMode
                ? 'Tu es un chef cuisinier gastronomique et nutritionniste bienveillant. Réponds exclusivement en JSON valide.'
                : 'Tu es un assistant concis.'
            },
            { role: 'user', content: promptText }
          ],
          temperature: 0.7,
          max_tokens: 1200
        };
        if (jsonMode) directPayload.response_format = { type: 'json_object' };

        response = await fetch('https://api.deepseek.com/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify(directPayload),
          signal: controller.signal
        });
      }

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text();
        let msg = `HTTP ${response.status}`;
        try {
          const parsed = JSON.parse(errText);
          msg = parsed?.error?.message || parsed?.error || parsed?.message || msg;
        } catch (_) {}
        throw new Error(`DeepSeek API : ${msg}`);
      }

      const data = await response.json();
      if (data?.choices?.[0]?.message?.content) {
        return { response: data.choices[0].message.content };
      }
      return data;
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        throw new Error("Délai d'attente dépassé (35s). L'API DeepSeek n'a pas répondu à temps.");
      }
      throw err;
    }
  }

  async function fetchAiSuggestionFromDeepSeek(promptText) {
    const rawData = await callDeepSeekApi(promptText, { jsonMode: true, timeoutMs: 35000 });
    return parseAiResponsePayload(rawData);
  }

  async function fetchAiRawFromWorker(promptText) {
    const url = getAiWorkerUrl();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35000);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ prompt: promptText }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text();
        let parsedTitle = '';
        try {
          const errObj = JSON.parse(errText);
          parsedTitle = errObj.title || errObj.error || errObj.message || '';
        } catch (_) {}
        const statusMsg = parsedTitle ? `${parsedTitle} (HTTP ${response.status})` : `HTTP ${response.status} ${response.statusText}`;
        throw new Error(`Le Worker IA a renvoyé : ${statusMsg}`);
      }

      return await response.json();
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        throw new Error("Délai d'attente dépassé (35s). Le modèle Llama 3.1 n'a pas répondu à temps.");
      }
      throw err;
    }
  }

  async function fetchAiSuggestionFromWorker(promptText) {
    const rawData = await fetchAiRawFromWorker(promptText);
    return parseAiResponsePayload(rawData);
  }

  function parseAiResponsePayload(rawData) {
    let textContent = '';
    if (typeof rawData === 'string') {
      textContent = rawData;
    } else if (rawData && typeof rawData === 'object') {
      if (rawData.name && (rawData.type || rawData.ingredients)) return sanitizeAiRecipe(rawData);
      if (typeof rawData.response === 'string') textContent = rawData.response;
      else if (rawData.result && typeof rawData.result.response === 'string') textContent = rawData.result.response;
      else if (typeof rawData.output === 'string') textContent = rawData.output;
      else textContent = JSON.stringify(rawData);
    }

    let clean = (textContent || '').trim();
    const fenceMatch = clean.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch) clean = fenceMatch[1].trim();

    const firstBrace = clean.indexOf('{');
    const lastBrace = clean.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      clean = clean.substring(firstBrace, lastBrace + 1);
    }

    try {
      return sanitizeAiRecipe(JSON.parse(clean));
    } catch (parseErr) {
      throw new Error("La réponse du modèle Llama 3.1 n'est pas un JSON valide : " + parseErr.message);
    }
  }

  function sanitizeAiRecipe(obj) {
    return {
      name: String(obj.name || "Recette Inspirée par l'IA").trim(),
      type: ['veggie', 'meat', 'fish', 'seafood'].includes(obj.type) ? obj.type : 'veggie',
      category: ['starter', 'main', 'dessert'].includes(obj.category) ? obj.category : 'main',
      season: ['summer', 'winter', 'spring', 'autumn', 'all'].includes(obj.season) ? obj.season : 'all',
      calorieLevel: ['low', 'medium', 'high'].includes(obj.calorieLevel) ? obj.calorieLevel : 'medium',
      prepTime: ['quick', 'medium', 'long'].includes(obj.prepTime) ? obj.prepTime : 'medium',
      tags: typeof obj.tags === 'string' ? obj.tags : (Array.isArray(obj.tags) ? obj.tags.join(';') : 'ia;gourmand'),
      emoji: obj.emoji || (obj.category === 'dessert' ? '🍰' : obj.category === 'starter' ? '🥗' : '🍲'),
      inspiration: String(obj.inspiration || 'Une suggestion équilibrée et adaptée à votre carnet.').trim(),
      ingredients: parseListField(obj.ingredients),
      steps: parseListField(obj.steps)
    };
  }

  async function generateAiSuggestion() {
    const btn = document.getElementById('btnGenerateAiSuggestion');
    const spinner = document.getElementById('btnAiSpinner');
    const icon = document.getElementById('btnAiIcon');
    const txt = document.getElementById('btnAiText');
    const errorBanner = document.getElementById('aiErrorBanner');
    const resultContainer = document.getElementById('aiResultContainer');
    const placeholder = document.getElementById('aiPlaceholderState');
    const inputPrompt = document.getElementById('inputAiPrompt');

    const provider = getAiProvider();
    if (errorBanner) errorBanner.classList.add('hidden');
    if (btn) btn.disabled = true;
    if (spinner) spinner.classList.remove('hidden');
    if (icon) icon.classList.add('hidden');
    if (txt) {
      txt.textContent = provider === 'deepseek'
        ? 'Création de la recette avec DeepSeek...'
        : 'Création de la recette avec Llama 3.1...';
    }

    try {
      const userPrompt = inputPrompt ? inputPrompt.value.trim() : '';
      const promptText = buildAiPrompt(activeAiCourse, activeAiDiet, userPrompt);
      const recipe = provider === 'deepseek'
        ? await fetchAiSuggestionFromDeepSeek(promptText)
        : await fetchAiSuggestionFromWorker(promptText);

      currentAiSuggestion = recipe;
      renderAiSuggestionResult(recipe);
      if (resultContainer) resultContainer.classList.remove('hidden');
      if (placeholder) placeholder.classList.add('hidden');
      resultContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      showAiError(err.message || 'Impossible de joindre le Worker IA.');
    } finally {
      if (btn) btn.disabled = false;
      if (spinner) spinner.classList.add('hidden');
      if (icon) icon.classList.remove('hidden');
      if (txt) txt.textContent = "Générer une idée avec l'IA";
    }
  }

  function showAiError(detailMessage) {
    const banner = document.getElementById('aiErrorBanner');
    const detail = document.getElementById('aiErrorDetail');
    const resultContainer = document.getElementById('aiResultContainer');
    const placeholder = document.getElementById('aiPlaceholderState');

    if (detail) detail.textContent = detailMessage;
    if (banner) {
      banner.classList.remove('hidden');
      banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (resultContainer) resultContainer.classList.add('hidden');
    if (placeholder) placeholder.classList.remove('hidden');
  }

  function renderAiSuggestionResult(recipe) {
    document.getElementById('aiResultTitle').textContent = recipe.name;
    document.getElementById('aiResultEmoji').textContent = recipe.emoji;
    document.getElementById('aiResultInspiration').textContent = recipe.inspiration;

    const catMap = { starter: 'Entrée', main: 'Plat principal', dessert: 'Dessert' };
    document.getElementById('aiResultCourseBadge').textContent = catMap[recipe.category] || 'Plat principal';

    const diet = getDietInfo(recipe.type);
    const dietBadge = document.getElementById('aiResultDietBadge');
    dietBadge.textContent = `${diet.icon} ${diet.label}`;
    dietBadge.className = `diet-tag ${diet.class}`;

    const calMap = { low: 'L (Léger)', medium: 'M (Équilibré)', high: 'H (Gourmand)' };
    document.getElementById('aiResultCalBadge').textContent = calMap[recipe.calorieLevel] || 'M';

    const prepMap = { quick: '⚡ Rapide (<20m)', medium: '⏱️ Moyen (~30m)', long: '⏳ Mijoté (>45m)' };
    document.getElementById('aiResultPrepBadge').textContent = prepMap[recipe.prepTime] || '⏱️ Moyen';

    document.getElementById('aiResultIngredients').innerHTML = recipe.ingredients.length > 0
      ? recipe.ingredients.map((ing) => `<li class="leading-relaxed text-slate-700">${escapeHtml(ing)}</li>`).join('')
      : '<li class="text-slate-400 italic">Ingrédients non spécifiés</li>';

    document.getElementById('aiResultSteps').innerHTML = recipe.steps.length > 0
      ? recipe.steps.map((step) => `<li class="leading-relaxed text-slate-700">${escapeHtml(step)}</li>`).join('')
      : '<li class="text-slate-400 italic">Étapes non spécifiées</li>';
  }

  /* ═════════════════════════════════════════════
     18. PHOTO COMPRESSION (WEBP WITH JPEG FALLBACK)
     ═════════════════════════════════════════════ */
  function encodeCanvasOptimized(canvas) {
    try {
      const webp = canvas.toDataURL('image/webp', 0.80);
      if (webp && webp.startsWith('data:image/webp')) return webp;
    } catch (_) {}
    return canvas.toDataURL('image/jpeg', 0.82);
  }

  function processImageFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (evt) {
      const img = new Image();
      img.onload = function () {
        const canvas = document.createElement('canvas');
        const maxDim = 600;
        let w = img.width;
        let h = img.height;
        if (w > h && w > maxDim) { h = Math.round((h * maxDim) / w); w = maxDim; }
        else if (h > maxDim) { w = Math.round((w * maxDim) / h); h = maxDim; }
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);

        currentEditorPhotoBase64 = encodeCanvasOptimized(canvas);
        const preview = document.getElementById('imgPhotoPreview');
        preview.src = currentEditorPhotoBase64;
        preview.classList.remove('hidden');
        document.getElementById('photoPlaceholderContent').classList.add('hidden');
        document.getElementById('btnRemovePhoto').classList.remove('hidden');
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
  }

  /* ═════════════════════════════════════════════
     19. EVENTS & MODAL KEYBOARD / BACKDROP CLOSE
     ═════════════════════════════════════════════ */
  function closeTopmostModal() {
    const modals = [
      { id: 'modalConfirm', close: () => resolveConfirmDialog(false) },
      { id: 'modalAiSlotPicker', close: closeAiSlotPickerModal },
      { id: 'modalSlotPicker', close: () => document.getElementById('modalSlotPicker').classList.add('hidden') },
      { id: 'modalShoppingList', close: () => document.getElementById('modalShoppingList').classList.add('hidden') },
      { id: 'modalMealEditor', close: closeMealEditor },
      { id: 'modalRecipeView', close: closeRecipeView },
      { id: 'modalUserAccount', close: () => document.getElementById('modalUserAccount').classList.add('hidden') },
      { id: 'modalTrash', close: () => document.getElementById('modalTrash').classList.add('hidden') },
      { id: 'modalD1SetupGuide', close: () => document.getElementById('modalD1SetupGuide').classList.add('hidden') }
    ];
    for (const m of modals) {
      const el = document.getElementById(m.id);
      if (el && !el.classList.contains('hidden')) {
        m.close();
        return true;
      }
    }
    return false;
  }

  function setupEvents() {
    // Close modals on Escape key or backdrop click
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!closeTopmostModal() && swapSource) {
          swapSource = null;
          renderPlanning();
        }
      }
    });

    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          if (overlay.id === 'modalConfirm') resolveConfirmDialog(false);
          else overlay.classList.add('hidden');
        }
      });
    });

    // Confirm Dialog buttons & typed word guard
    document.getElementById('btnConfirmOk').addEventListener('click', () => resolveConfirmDialog(true));
    document.getElementById('btnConfirmCancel').addEventListener('click', () => resolveConfirmDialog(false));
    document.getElementById('btnConfirmClose').addEventListener('click', () => resolveConfirmDialog(false));
    const confirmInput = document.getElementById('confirmModalInput');
    if (confirmInput) {
      confirmInput.addEventListener('input', () => {
        const okBtn = document.getElementById('btnConfirmOk');
        if (okBtn && confirmRequiredWord) {
          okBtn.disabled = confirmInput.value.trim().toUpperCase() !== confirmRequiredWord;
        }
      });
      confirmInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') resolveConfirmDialog(true);
      });
    }

    // Auto-sync when switching back to PWA or focusing window
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForRemoteUpdates({ notify: true });
      }
    });
    window.addEventListener('focus', () => {
      checkForRemoteUpdates({ notify: true });
    });

    // Trash & Auto-Snapshot Controls
    document.getElementById('btnOpenTrashModal').addEventListener('click', openTrashModal);
    document.getElementById('btnCloseTrashModal').addEventListener('click', () => {
      document.getElementById('modalTrash').classList.add('hidden');
    });
    document.getElementById('btnTrashRestoreAll').addEventListener('click', restoreAllFromTrash);
    document.getElementById('btnTrashEmptyPermanent').addEventListener('click', emptyTrashPermanently);
    document.getElementById('btnRestoreAutoSnapshot').addEventListener('click', restoreAutoSnapshot);

    // Online / Offline detection
    window.addEventListener('online', async () => {
      updateOfflineBanner();
      const ok = await checkD1Status();
      if (ok && currentUsername) {
        await fetchUserDataFromD1({ silent: true });
        showToast('Connexion rétablie — données synchronisées !', 'success');
      }
    });
    window.addEventListener('offline', () => {
      updateD1Badge({ offline: true });
      updateOfflineBanner();
    });

    document.getElementById('btnRetryOfflineSync').addEventListener('click', async () => {
      const ok = await fetchUserDataFromD1();
      if (ok) showToast('Synchronisation Cloud D1 terminée !', 'success');
    });

    // Navigation Tabs
    const tabs = [
      { btn: document.getElementById('navTabMeals'), screen: 'screenMeals', hash: 'meals' },
      { btn: document.getElementById('navTabPlanning'), screen: 'screenPlanning', hash: 'planning' },
      { btn: document.getElementById('navTabAi'), screen: 'screenAiSuggestions', hash: 'suggestions' },
      { btn: document.getElementById('navTabSettings'), screen: 'screenSettings', hash: 'settings' }
    ];

    function switchScreen(screenId) {
      tabs.forEach((item) => {
        const isTarget = item.screen === screenId;
        const el = document.getElementById(item.screen);
        if (el) el.classList.toggle('hidden', !isTarget);
        if (item.btn) {
          item.btn.classList.toggle('active', isTarget);
          item.btn.classList.toggle('inactive', !isTarget);
        }
      });

      const fab = document.getElementById('fabAddMeal');
      if (fab) fab.classList.toggle('hidden', screenId !== 'screenMeals');
      if (screenId === 'screenAiSuggestions' || screenId === 'screenSettings') updateAiUI();
      if (screenId !== 'screenPlanning' && swapSource) {
        swapSource = null;
        updateSwapBanner();
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    tabs.forEach((t) => {
      t.btn.addEventListener('click', () => {
        if (t.hash === 'meals') {
          if (window.location.hash) history.pushState(null, '', window.location.pathname);
          switchScreen('screenMeals');
        } else {
          window.location.hash = t.hash;
        }
      });
    });

    function handleHashChange() {
      const h = (window.location.hash || '').replace('#', '').toLowerCase();
      if (h === 'planning') switchScreen('screenPlanning');
      else if (h === 'settings') switchScreen('screenSettings');
      else if (h === 'suggestions' || h === 'ai') switchScreen('screenAiSuggestions');
      else switchScreen('screenMeals');
    }
    window.addEventListener('hashchange', handleHashChange);
    handleHashChange();

    // Search (debounced), Clear, Sort, View Mode & Filter Chips
    const searchInput = document.getElementById('inputSearchMeals');
    const btnClearSearch = document.getElementById('btnClearSearch');
    let searchDebounceTimer = null;
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      btnClearSearch.classList.toggle('hidden', !searchQuery.trim());
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => renderMeals(), 80);
    });
    btnClearSearch.addEventListener('click', () => {
      searchQuery = '';
      searchInput.value = '';
      btnClearSearch.classList.add('hidden');
      searchInput.focus();
      renderMeals();
    });

    document.getElementById('selectSortMeals').addEventListener('change', (e) => {
      activeSort = e.target.value;
      renderMeals();
    });

    document.getElementById('btnToggleViewMode').addEventListener('click', () => {
      viewMode = viewMode === 'list' ? 'grid' : 'list';
      localStorage.setItem(KEY_VIEW_MODE, viewMode);
      renderMeals();
    });

    document.querySelectorAll('.chip-filter').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        document.querySelectorAll('.chip-filter').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.filter === activeFilter);
        });
        renderMeals();
      });
    });

    document.getElementById('chipFilterQuick').addEventListener('click', (e) => {
      activeFilterQuick = !activeFilterQuick;
      e.currentTarget.classList.toggle('is-active', activeFilterQuick);
      renderMeals();
    });

    document.querySelectorAll('.chip-cat').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilterCat = btn.dataset.filterCat;
        document.querySelectorAll('.chip-cat').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.filterCat === activeFilterCat);
        });
        renderMeals();
      });
    });

    document.querySelectorAll('.chip-season').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilterSeason = activeFilterSeason === btn.dataset.filterSeason ? 'all' : btn.dataset.filterSeason;
        document.querySelectorAll('.chip-season').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.filterSeason === activeFilterSeason);
        });
        renderMeals();
      });
    });

    document.getElementById('btnResetMealFilters').addEventListener('click', resetMealFilters);

    // Recipe Reader modal actions
    document.getElementById('btnCloseRecipeView').addEventListener('click', closeRecipeView);
    document.getElementById('btnRecipeViewAiEnrich').addEventListener('click', () => {
      if (currentViewingMealId) enrichMealWithAi(currentViewingMealId);
    });
    document.getElementById('btnRecipeViewEdit').addEventListener('click', () => {
      const id = currentViewingMealId;
      closeRecipeView();
      if (id) openMealEditor(id);
    });
    document.getElementById('btnRecipeViewPlan').addEventListener('click', () => {
      const id = currentViewingMealId;
      closeRecipeView();
      if (id) openPlanSlotModalForMeal(id);
    });
    document.getElementById('btnRecipeViewDelete').addEventListener('click', async () => {
      const id = currentViewingMealId;
      const meal = meals.find((m) => m.id === id);
      closeRecipeView();
      if (id) await confirmDeleteMeal(id, meal ? meal.name : 'cette recette');
    });

    // Meal Editor modal actions
    document.getElementById('btnOpenNewMealModal').addEventListener('click', () => openMealEditor());
    document.getElementById('fabAddMeal').addEventListener('click', () => openMealEditor());
    document.getElementById('btnEmptyAddMeal').addEventListener('click', () => openMealEditor());
    document.getElementById('btnModalClose').addEventListener('click', closeMealEditor);
    document.getElementById('btnModalCancel').addEventListener('click', closeMealEditor);
    document.getElementById('btnModalSaveMeal').addEventListener('click', saveMealFromEditor);
    document.getElementById('inputMealName').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveMealFromEditor();
      }
    });

    document.getElementById('btnModalDeleteMeal').addEventListener('click', async () => {
      if (currentEditingMealId) {
        const id = currentEditingMealId;
        const meal = meals.find((m) => m.id === id);
        closeMealEditor();
        await confirmDeleteMeal(id, meal ? meal.name : 'cette recette');
      }
    });

    // Photo capture
    const fileCamera = document.getElementById('fileInputCamera');
    const fileGallery = document.getElementById('fileInputGallery');
    document.getElementById('btnTriggerCamera').addEventListener('click', () => fileCamera.click());
    document.getElementById('btnTriggerGallery').addEventListener('click', () => fileGallery.click());
    fileCamera.addEventListener('change', (e) => { processImageFile(e.target.files[0]); e.target.value = ''; });
    fileGallery.addEventListener('change', (e) => { processImageFile(e.target.files[0]); e.target.value = ''; });
    document.getElementById('photoPreviewBox').addEventListener('click', (e) => {
      if (e.target.id === 'btnRemovePhoto') return;
      fileGallery.click();
    });
    document.getElementById('btnRemovePhoto').addEventListener('click', (e) => {
      e.stopPropagation();
      currentEditorPhotoBase64 = '';
      document.getElementById('imgPhotoPreview').classList.add('hidden');
      document.getElementById('photoPlaceholderContent').classList.remove('hidden');
      document.getElementById('btnRemovePhoto').classList.add('hidden');
    });

    // Segmented controls in Meal Editor
    document.querySelectorAll('#typeButtonGroup .btn-type-option').forEach((btn) => {
      btn.addEventListener('click', () => setMealType(btn.dataset.value));
    });
    document.querySelectorAll('#categoryButtonGroup .btn-category-option').forEach((btn) => {
      btn.addEventListener('click', () => setMealCategory(btn.dataset.value));
    });

    // Planning Controls
    document.getElementById('btnGenerateWeek').addEventListener('click', generateFullWeek);
    document.getElementById('btnCopyWeekText').addEventListener('click', copyWeeklyMenuAsText);
    document.getElementById('btnOpenShoppingList').addEventListener('click', openShoppingListModal);
    document.getElementById('btnToggleAdvancedOptions').addEventListener('click', () => {
      document.getElementById('drawerAdvancedOptions').classList.toggle('hidden');
    });
    document.getElementById('btnCancelSwap').addEventListener('click', () => {
      swapSource = null;
      renderPlanning();
    });

    // Shopping List Modal
    document.getElementById('btnCloseShoppingList').addEventListener('click', () => {
      document.getElementById('modalShoppingList').classList.add('hidden');
    });
    document.getElementById('btnCopyShoppingList').addEventListener('click', copyShoppingListAsText);
    document.getElementById('btnClearShopChecks').addEventListener('click', () => {
      shopChecked = {};
      saveLocalCache();
      openShoppingListModal();
      showToast('Cases décochées.', 'info');
    });

    const addShopExtraFromInput = () => {
      const input = document.getElementById('inputShopExtraItem');
      const val = input ? input.value.trim() : '';
      if (!val) return;
      if (!shopExtraItems.some((x) => normalizeSearch(x) === normalizeSearch(val))) {
        shopExtraItems.push(val);
        saveLocalCache();
      }
      input.value = '';
      openShoppingListModal();
      input.focus();
    };
    document.getElementById('btnAddShopExtraItem').addEventListener('click', addShopExtraFromInput);
    document.getElementById('inputShopExtraItem').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addShopExtraFromInput();
      }
    });

    // Proportions Sliders + Normalize
    let debounceSettingsTimer = null;
    ['Veggie', 'Meat', 'Fish', 'Seafood'].forEach((type) => {
      const slider = document.getElementById(`sliderProp${type}`);
      const lbl = document.getElementById(`lblProp${type}`);
      slider.addEventListener('input', () => {
        lbl.textContent = `${slider.value}%`;
        settings.dietProportions[type.toLowerCase()] = parseInt(slider.value, 10);
        updateProportionsTotalUI();
        clearTimeout(debounceSettingsTimer);
        debounceSettingsTimer = setTimeout(() => persistSettingsRemote(), 400);
      });
    });

    document.getElementById('btnNormalizeProportions').addEventListener('click', () => {
      const keys = ['veggie', 'meat', 'fish', 'seafood'];
      const sum = keys.reduce((a, k) => a + (settings.dietProportions[k] || 0), 0);
      if (sum === 0) {
        settings.dietProportions = { ...DEFAULT_SETTINGS.dietProportions };
      } else {
        let running = 0;
        keys.forEach((k, idx) => {
          if (idx === keys.length - 1) {
            settings.dietProportions[k] = Math.max(0, 100 - running);
          } else {
            const val = Math.round(((settings.dietProportions[k] || 0) / sum) * 20) * 5;
            settings.dietProportions[k] = val;
            running += val;
          }
        });
      }
      updateSettingsUI();
      persistSettingsRemote();
      showToast('Proportions normalisées à 100%.', 'success');
    });

    // Smart Generator Toggles
    const bindToggle = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        settings[key] = el.checked;
        persistSettingsRemote();
      });
    };
    bindToggle('chkMainCoursesOnly', 'mainCoursesOnly');
    bindToggle('chkAvoidDuplicates', 'avoidDuplicates');
    bindToggle('chkFavorCurrentSeason', 'favorCurrentSeason');

    // Blacklist Excluded Tags (click + Enter key)
    function addExcludedTagFromInput() {
      const input = document.getElementById('inputNewExcludedTag');
      const val = input.value.trim().toLowerCase();
      if (val && !settings.excludedTags.includes(val)) {
        settings.excludedTags.push(val);
        input.value = '';
        persistSettingsRemote();
        renderExcludedChips();
      }
    }
    document.getElementById('btnAddExcludedTag').addEventListener('click', addExcludedTagFromInput);
    document.getElementById('inputNewExcludedTag').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addExcludedTagFromInput();
      }
    });

    // Quick Week Management
    document.getElementById('btnUnlockAllSlots').addEventListener('click', () => {
      weeklyPlans.forEach((p) => { p.isLocked = false; });
      persistPlannerRemote();
      renderPlanning();
      showToast('Tous les créneaux ont été déverrouillés.', 'info');
    });

    document.getElementById('btnClearUnlockedSlots').addEventListener('click', async () => {
      const ok = await openConfirmDialog({
        title: 'Vider le planning',
        message: 'Effacer tous les repas non verrouillés de cette semaine ?',
        okLabel: 'Vider',
        danger: true
      });
      if (!ok) return;
      weeklyPlans.forEach((p) => {
        if (!p.isLocked) p.mealId = null;
      });
      persistPlannerRemote();
      renderPlanning();
      showToast('Créneaux non verrouillés vidés.', 'info');
    });

    // Slot Picker Modal
    document.getElementById('btnCloseSlotPicker').addEventListener('click', () => {
      document.getElementById('modalSlotPicker').classList.add('hidden');
    });
    document.getElementById('btnSlotPickerCancel').addEventListener('click', () => {
      document.getElementById('modalSlotPicker').classList.add('hidden');
    });
    document.getElementById('btnSlotPickerClear').addEventListener('click', () => {
      if (currentSlotPicking) {
        const p = weeklyPlans.find((item) => item.dayIndex === currentSlotPicking.dayIndex && item.slot === currentSlotPicking.slot);
        if (p) {
          p.mealId = null;
          persistPlannerRemote();
          renderPlanning();
        }
      }
      document.getElementById('modalSlotPicker').classList.add('hidden');
    });
    document.getElementById('btnSlotPickerRandom').addEventListener('click', () => {
      if (currentSlotPicking) {
        const { dayIndex, slot } = currentSlotPicking;
        document.getElementById('modalSlotPicker').classList.add('hidden');
        rerollSingleSlot(dayIndex, slot);
      }
    });
    document.getElementById('inputSlotPickerSearch').addEventListener('input', (e) => {
      renderSlotPickerList(e.target.value);
    });

    // CSV & ZIP Import/Export (reset input value so same file can be re-imported)
    document.getElementById('btnExportCsv').addEventListener('click', exportToCsv);
    document.getElementById('btnExportZip').addEventListener('click', exportToZip);

    const fileCsv = document.getElementById('fileInputCsv');
    document.getElementById('btnQuickImportCsv').addEventListener('click', () => fileCsv.click());
    document.getElementById('btnTriggerImportCsv').addEventListener('click', () => fileCsv.click());
    fileCsv.addEventListener('change', (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => importFromCsv(evt.target.result);
      reader.readAsText(file, 'UTF-8');
    });

    const fileZip = document.getElementById('fileInputZip');
    document.getElementById('btnTriggerRestoreZip').addEventListener('click', () => fileZip.click());
    fileZip.addEventListener('change', (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      restoreFromZip(file);
    });

    // Account Modal & Settings Account Controls (with Household PIN)
    const modalAccount = document.getElementById('modalUserAccount');
    const inputModal = document.getElementById('inputUsernameModal');
    const inputPinModal = document.getElementById('inputPinModal');
    const closeAccountModal = () => modalAccount.classList.add('hidden');

    document.getElementById('btnAccountHeader').addEventListener('click', () => {
      updateUserUI();
      if (inputPinModal) inputPinModal.value = '';
      const alertBox = document.getElementById('pinModalAlert');
      if (alertBox) alertBox.classList.add('hidden');
      modalAccount.classList.remove('hidden');
      (currentUsername && !getStoredPinHash() && inputPinModal ? inputPinModal : inputModal).focus();
    });
    document.getElementById('btnCloseAccountModal').addEventListener('click', closeAccountModal);
    document.getElementById('btnCancelAccountModal').addEventListener('click', closeAccountModal);
    document.getElementById('btnLogoutAccountModal').addEventListener('click', async () => {
      closeAccountModal();
      await loginWithUsername('');
    });
    document.getElementById('btnGenPrivateUserModal').addEventListener('click', () => {
      inputModal.value = generatePrivateUsername();
    });
    const submitModalLogin = () => {
      const val = inputModal.value.trim();
      const pin = inputPinModal ? inputPinModal.value.trim() : '';
      if (inputPinModal) inputPinModal.value = '';
      closeAccountModal();
      loginWithUsername(val, pin);
    };
    document.getElementById('btnConfirmLoginModal').addEventListener('click', submitModalLogin);
    inputModal.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitModalLogin(); });
    if (inputPinModal) inputPinModal.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitModalLogin(); });

    const inputSettingsUser = document.getElementById('inputUsernameSettings');
    const inputPinSettings = document.getElementById('inputPinSettings');
    document.getElementById('btnGenPrivateUserSettings').addEventListener('click', () => {
      inputSettingsUser.value = generatePrivateUsername();
    });
    const submitSettingsLogin = () => {
      const u = inputSettingsUser.value.trim();
      const p = inputPinSettings ? inputPinSettings.value.trim() : '';
      if (inputPinSettings) inputPinSettings.value = '';
      loginWithUsername(u, p);
    };
    document.getElementById('btnLoginUsernameSettings').addEventListener('click', submitSettingsLogin);
    inputSettingsUser.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitSettingsLogin(); });
    if (inputPinSettings) inputPinSettings.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitSettingsLogin(); });

    const btnSyncNow = document.getElementById('btnSyncNowSettings');
    btnSyncNow.addEventListener('click', async () => {
      if (!currentUsername) {
        showToast('Connectez d\'abord un pseudo pour synchroniser avec D1.', 'warn');
        return;
      }
      btnSyncNow.disabled = true;
      btnSyncNow.textContent = '⏳ Sync...';
      const ok = await fetchUserDataFromD1();
      btnSyncNow.disabled = false;
      btnSyncNow.textContent = '🔄 Synchroniser';
      showToast(ok ? 'Synchronisation Cloud SQL terminée !' : 'Échec de synchronisation (hors-ligne ou D1 inactif).', ok ? 'success' : 'warn');
    });

    // Change Household PIN
    document.getElementById('btnToggleChangePin').addEventListener('click', () => {
      document.getElementById('drawerChangePin').classList.toggle('hidden');
    });
    document.getElementById('btnSaveNewPin').addEventListener('click', async () => {
      const uid = getEffectiveUserId();
      if (!uid) {
        showToast('Connectez d\'abord un foyer Cloud D1 pour définir un code PIN.', 'warn');
        return;
      }
      const inputNew = document.getElementById('inputNewPin');
      const newPin = inputNew ? inputNew.value.trim() : '';
      if (newPin.length < 4) {
        showToast('Le code PIN doit contenir au moins 4 caractères.', 'warn');
        if (inputNew) inputNew.focus();
        return;
      }
      try {
        const newPinHash = await hashHouseholdPin(newPin);
        const res = await fetch('/api/pin', {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ action: 'set', newPinHash })
        });
        if (res.status === 401) {
          promptHouseholdPin('Entrez d\'abord le code PIN actuel pour pouvoir le modifier.');
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setStoredPinHash(newPinHash, uid);
        pinUnlocked = true;
        if (inputNew) inputNew.value = '';
        document.getElementById('drawerChangePin').classList.add('hidden');
        updateUserUI();
        showToast('Code PIN du foyer mis à jour ! Pensez à le saisir sur vos autres appareils.', 'success', 4000);
      } catch (err) {
        showToast('Erreur mise à jour PIN : ' + err.message, 'error');
      }
    });

    // Copy User ID, Reload Seeds, Reset All
    document.getElementById('btnCopyUserId').addEventListener('click', () => {
      const uid = getEffectiveUserId() || 'guest';
      navigator.clipboard.writeText(uid)
        .then(() => showToast('Identifiant copié : ' + uid, 'success'))
        .catch(() => fallbackCopyText(uid, 'Identifiant copié !'));
    });

    document.getElementById('btnReloadSeedData').addEventListener('click', async () => {
      const ok = await openConfirmDialog({
        title: "Recharger les exemples",
        message: "Ajouter les 8 recettes d'exemple manquantes (avec ingrédients et étapes) ? Vos recettes existantes seront conservées.",
        okLabel: 'Ajouter'
      });
      if (!ok) return;

      const added = [];
      SEED_MEALS.forEach((sm) => {
        if (!meals.some((m) => m.name.toLowerCase() === sm.name.toLowerCase())) {
          const seedMeal = normalizeMeal({ ...sm, id: generateMealId('seed') });
          meals.push(seedMeal);
          added.push(seedMeal);
        }
      });

      if (added.length > 0) {
        await persistAllMealsRemote(added);
        renderMeals();
        renderPlanning();
        updateAiUI();
        showToast(`${added.length} recette(s) d'exemple ajoutée(s) !`, 'success');
      } else {
        showToast("Toutes les recettes d'exemple sont déjà présentes.", 'info');
      }
    });

    document.getElementById('btnResetAllData').addEventListener('click', async () => {
      const ok = await openConfirmDialog({
        title: 'Réinitialiser toutes les données',
        message: 'Toutes vos recettes seront déplacées dans la corbeille (restaurables) et votre planning vidé. Un snapshot local sera créé avant.',
        okLabel: 'Réinitialiser',
        danger: true,
        requireWord: 'EFFACER'
      });
      if (!ok) return;

      createAutoSnapshot('Avant réinitialisation');
      localTrash = [...meals.map((m) => ({ ...m, deletedAt: new Date().toISOString() })), ...localTrash];
      meals = [];
      initEmptyWeeklyPlans();
      shopChecked = {};
      await deleteAllDataRemote();
      updateTrashBadge();
      renderMeals();
      renderPlanning();
      updateAiUI();
      showToast('Données réinitialisées (recettes récupérables dans la corbeille).', 'info', 4000);
    });

    // D1 Setup Guide Modal
    const D1_SQL_SCHEMA = `-- Cloudflare D1 SQL Schema for MonPlanningRepas
CREATE TABLE IF NOT EXISTS meals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  season TEXT NOT NULL,
  calorie_level TEXT NOT NULL,
  prep_time TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'main',
  tags TEXT DEFAULT '',
  recipe_url TEXT DEFAULT '',
  photo TEXT DEFAULT '',
  ingredients TEXT DEFAULT '',
  steps TEXT DEFAULT '',
  deleted_at DATETIME DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_meals_user ON meals(user_id);
CREATE INDEX IF NOT EXISTS idx_meals_type ON meals(user_id, type);

CREATE TABLE IF NOT EXISTS weekly_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  day_index INTEGER NOT NULL,
  slot TEXT NOT NULL,
  meal_id TEXT,
  is_locked INTEGER DEFAULT 0,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_plans_user ON weekly_plans(user_id);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id TEXT PRIMARY KEY,
  diet_proportions TEXT,
  calorie_prefs TEXT,
  prep_prefs TEXT,
  excluded_tags TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS household_pins (
  user_id TEXT PRIMARY KEY,
  pin_hash TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);`;

    const txtSqlSchema = document.getElementById('txtSqlSchema');
    if (txtSqlSchema) txtSqlSchema.value = D1_SQL_SCHEMA;

    const modalD1Guide = document.getElementById('modalD1SetupGuide');
    const openD1Guide = () => modalD1Guide.classList.remove('hidden');
    const closeD1Guide = () => modalD1Guide.classList.add('hidden');
    document.getElementById('btnOpenD1Guide').addEventListener('click', openD1Guide);
    document.getElementById('btnOpenD1GuideSettings').addEventListener('click', openD1Guide);
    document.getElementById('btnCloseD1Guide').addEventListener('click', closeD1Guide);
    document.getElementById('btnCloseD1GuideBtn').addEventListener('click', closeD1Guide);
    document.getElementById('btnDismissD1Alert').addEventListener('click', () => {
      document.getElementById('d1AlertBanner').classList.add('hidden');
    });
    document.getElementById('btnCopySqlSchema').addEventListener('click', () => {
      navigator.clipboard.writeText(D1_SQL_SCHEMA)
        .then(() => showToast('Schéma SQL copié !', 'success'))
        .catch(() => fallbackCopyText(D1_SQL_SCHEMA, 'Schéma SQL copié !'));
    });

    // AI Suggestions Screen
    document.querySelectorAll('#aiCourseButtonGroup .btn-ai-course').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeAiCourse = btn.dataset.value;
        document.querySelectorAll('#aiCourseButtonGroup .btn-ai-course').forEach((b) => {
          b.classList.toggle('active', b.dataset.value === activeAiCourse);
        });
      });
    });

    document.querySelectorAll('#aiDietButtonGroup .btn-ai-diet').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeAiDiet = btn.dataset.value;
        document.querySelectorAll('#aiDietButtonGroup .btn-ai-diet').forEach((b) => {
          b.classList.toggle('active', b.dataset.value === activeAiDiet);
        });
      });
    });

    document.getElementById('btnGenerateAiSuggestion').addEventListener('click', generateAiSuggestion);
    document.getElementById('inputAiPrompt').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') generateAiSuggestion();
    });
    document.getElementById('btnRetryAiSuggestion').addEventListener('click', generateAiSuggestion);
    document.getElementById('btnDismissAiError').addEventListener('click', () => {
      document.getElementById('aiErrorBanner').classList.add('hidden');
    });
    document.getElementById('btnGoToAiSettings').addEventListener('click', () => {
      window.location.hash = 'settings';
      setTimeout(() => {
        const targetId = getAiProvider() === 'deepseek' ? 'inputDeepSeekKey' : 'inputAiWorkerUrl';
        const input = document.getElementById(targetId);
        if (input) {
          input.scrollIntoView({ behavior: 'smooth', block: 'center' });
          input.focus();
        }
      }, 100);
    });
    document.getElementById('btnAiAddToMeals').addEventListener('click', () => {
      if (currentAiSuggestion) openMealEditor(null, currentAiSuggestion);
    });
    document.getElementById('btnAiPlanDirectly').addEventListener('click', openAiSlotPickerModal);
    document.getElementById('btnAiRegenerate').addEventListener('click', generateAiSuggestion);

    // AI / Direct Plan Slot Picker
    document.getElementById('btnCloseAiSlotPicker').addEventListener('click', closeAiSlotPickerModal);
    document.getElementById('btnCancelAiSlotPicker').addEventListener('click', closeAiSlotPickerModal);
    document.getElementById('btnConfirmAiPlanSlot').addEventListener('click', confirmAiPlanSlot);
    document.querySelectorAll('#aiSlotChoiceGroup .btn-ai-slot-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#aiSlotChoiceGroup .btn-ai-slot-choice').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('inputAiPlanSlot').value = btn.dataset.slot;
      });
    });

    // Settings AI Provider & DeepSeek API Key
    const selectAiProvider = document.getElementById('selectAiProvider');
    if (selectAiProvider) {
      selectAiProvider.addEventListener('change', () => {
        setAiProvider(selectAiProvider.value);
        updateAiUI();
        const resDiv = document.getElementById('aiWorkerTestResult');
        if (resDiv) resDiv.classList.add('hidden');
      });
    }

    const inputDeepSeekKey = document.getElementById('inputDeepSeekKey');
    document.getElementById('btnSaveDeepSeekKey').addEventListener('click', () => {
      const val = inputDeepSeekKey ? inputDeepSeekKey.value.trim() : '';
      if (!val) {
        showToast('Saisissez une clé API DeepSeek (sk-...) à enregistrer.', 'warn');
        if (inputDeepSeekKey) inputDeepSeekKey.focus();
        return;
      }
      setDeepSeekKey(val);
      setAiProvider('deepseek');
      // Clear DOM input immediately so the key is never exposed in DOM state
      inputDeepSeekKey.value = '';
      updateAiUI();
      showToast('Clé DeepSeek enregistrée et obfusquée localement !', 'success');
    });

    document.getElementById('btnClearDeepSeekKey').addEventListener('click', async () => {
      const ok = await openConfirmDialog({
        title: 'Supprimer la clé DeepSeek',
        message: 'Effacer votre clé API DeepSeek du stockage local de cet appareil ?',
        okLabel: 'Supprimer',
        danger: true
      });
      if (!ok) return;
      setDeepSeekKey('');
      if (inputDeepSeekKey) inputDeepSeekKey.value = '';
      updateAiUI();
      showToast('Clé DeepSeek supprimée.', 'info');
    });

    document.getElementById('btnTestDeepSeekKey').addEventListener('click', async () => {
      const resDiv = document.getElementById('aiWorkerTestResult');
      const typedKey = inputDeepSeekKey ? inputDeepSeekKey.value.trim() : '';
      const keyToTest = typedKey || getDeepSeekKey();
      if (!keyToTest) {
        showToast('Saisissez ou enregistrez d\'abord une clé API DeepSeek.', 'warn');
        return;
      }
      resDiv.classList.remove('hidden');
      resDiv.className = 'text-[11px] font-mono p-2.5 rounded-xl border bg-slate-50 border-slate-200 text-slate-600';
      resDiv.textContent = 'Test de connexion à DeepSeek API en cours...';

      try {
        await callDeepSeekApi('Réponds uniquement par OK.', {
          apiKeyOverride: keyToTest,
          jsonMode: false,
          timeoutMs: 15000
        });
        resDiv.className = 'text-[11px] font-mono p-2.5 rounded-xl border bg-emerald-50 border-emerald-200 text-emerald-800';
        resDiv.textContent = '✅ Clé DeepSeek valide et connectée avec succès.';
      } catch (err) {
        resDiv.className = 'text-[11px] font-mono p-2.5 rounded-xl border bg-rose-50 border-rose-200 text-rose-800';
        resDiv.textContent = `❌ Échec du test DeepSeek : ${err.message}`;
      }
    });

    // Settings AI Worker URL
    document.getElementById('btnSaveAiWorkerUrl').addEventListener('click', () => {
      const val = document.getElementById('inputAiWorkerUrl').value.trim();
      setAiWorkerUrl(val);
      updateAiUI();
      showToast('URL du Worker IA enregistrée !', 'success');
    });

    document.getElementById('btnTestAiWorker').addEventListener('click', async () => {
      const resDiv = document.getElementById('aiWorkerTestResult');
      resDiv.classList.remove('hidden');
      resDiv.className = 'text-[11px] font-mono p-2.5 rounded-xl border bg-slate-50 border-slate-200 text-slate-600';
      resDiv.textContent = 'Connexion au Worker IA en cours...';

      const targetUrl = (document.getElementById('inputAiWorkerUrl').value || getAiWorkerUrl()).trim();
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 12000);
        const resp = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: 'Ping: réponds simplement OK' }),
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (resp.ok) {
          resDiv.className = 'text-[11px] font-mono p-2.5 rounded-xl border bg-emerald-50 border-emerald-200 text-emerald-800';
          resDiv.textContent = `✅ Worker connecté avec succès (HTTP ${resp.status}).`;
        } else {
          resDiv.className = 'text-[11px] font-mono p-2.5 rounded-xl border bg-rose-50 border-rose-200 text-rose-800';
          resDiv.textContent = `⚠️ Erreur HTTP ${resp.status} : ${resp.statusText || 'Erreur du service'}`;
        }
      } catch (err) {
        resDiv.className = 'text-[11px] font-mono p-2.5 rounded-xl border bg-rose-50 border-rose-200 text-rose-800';
        resDiv.textContent = `❌ Échec du test : ${err.message}`;
      }
    });
  }

  /* ═════════════════════════════════════════════
     20. INITIALIZATION & PWA REGISTRATION
     ═════════════════════════════════════════════ */
  async function init() {
    initEmptyState();
    updateUserUI();
    updateAiUI();
    setupEvents();

    // Hydrate immediately from local cache for instant & offline-first rendering
    const hadCache = loadLocalCache();
    if (!hadCache && !currentUsername) {
      meals = SEED_MEALS.map((m) => normalizeMeal({ ...m, id: generateMealId('seed') }));
      saveLocalCache();
    }

    updateSettingsUI();
    updateTrashBadge();
    updateSnapshotUI();
    updateLastSyncUI();
    renderMeals();
    renderPlanning();
    updateAiUI();
    updateOfflineBanner();

    // Single check + single fetch
    const d1Ok = await checkD1Status();
    if (d1Ok && currentUsername) {
      await fetchUserDataFromD1({ silent: hadCache });
    }

    // Lightweight 30s background poll while app is in foreground so both phones stay in sync
    if (syncIntervalId) clearInterval(syncIntervalId);
    syncIntervalId = setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine && currentUsername) {
        checkForRemoteUpdates({ notify: true });
      }
    }, 30000);

    // Deep links
    const params = new URLSearchParams(window.location.search);
    if (params.get('modal') === 'editor') {
      openMealEditor();
    } else if (params.get('modal') === 'account') {
      updateUserUI();
      document.getElementById('modalUserAccount').classList.remove('hidden');
    }
  }

  // PWA Installation & Service Worker
  let deferredInstallPrompt = null;
  const btnInstallPwa = document.getElementById('btnInstallPwa');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (btnInstallPwa) btnInstallPwa.classList.remove('hidden');
  });

  if (btnInstallPwa) {
    btnInstallPwa.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      btnInstallPwa.classList.add('hidden');
    });
  }

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    if (btnInstallPwa) btnInstallPwa.classList.add('hidden');
    showToast('Application installée !', 'success');
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/mon-planning-repas/sw.js', { scope: '/mon-planning-repas/' }).catch((err) => {
      console.warn('ServiceWorker registration failed:', err);
    });
  }

  init();
})();
