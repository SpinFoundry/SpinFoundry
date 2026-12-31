/**
 * La Boîte à Jeux — Cache-Cache au Jardin (v2.2 Pure Deterministic Engine)
 *
 * 24 curated rounds across 9 distinct logical archetypes (4 pedagogical tiers):
 *   - Palier 1 (Scenes 1–6)  : Size (2 animals, 3 obstacles)
 *       P1-a (1–3): souris + ours vs caillou, buisson, sapin        (2/6)
 *       P1-b (4–6): herisson + ours vs caillou, buisson, sapin      (1/6)
 *   - Palier 2 (Scenes 7–12) : Shape / Aspect Ratio (2 animals, 3 obstacles)
 *       flamant/crocodile, girafe/teckel, heron/tortue vs tronc, muret, souche (1/6)
 *   - Palier 3 (Scenes 13–18): Material Opaque vs Perforated (2 animals, 3 obstacles)
 *       P3-a (13–15): herisson + canard vs buisson, caisse, barriere (2/6)
 *       P3-b (16–18): souris + ours vs caillou, sapin, grande_barriere (1/6)
 *   - Palier 4 (Scenes 19–24): Combined Size + Shape + Material (3 animals, 4 obstacles)
 *       P4-a (19–21): souris + flamant + ours vs caillou, tronc, sapin, grande_barriere (1/24)
 *       P4-b (22–24): crocodile + flamant + ours vs muret, tronc, sapin, herbes (1/24)
 *
 * Beyond 24 rounds, scenes replay seamlessly with freshly permuted obstacle positions.
 */

export const STORAGE_KEY_CACHE = 'spinfoundry_cache_v1';
export const TOTAL_SCENES = 24;

// Logical floor coordinate system (640x360 exact spec proportions, scaled to any landscape screen)
export const LOGICAL_W = 640;
export const LOGICAL_H = 360;
export const GROUND_Y = 216;       // 60% of 360
export const LULU_PATH_Y = 258;    // Foreground sandy path (clearly separated from obstacle 0 in P4!)
export const LULU_WAIT_X = 28;     // Pulled back to 28 so Lulu NEVER intercepts P4 Caillou at x=80!
export const REST_BAND_Y = 315;    // ~87% of 360

export const MAX_SIGHTINGS_BEFORE_ASSIST = 3; // Gentle shrug escalation after 3 sightings on the same scene

/**
 * 24 curated scenes across the 4 pedagogical tiers (9 logical archetypes with varied obstacle layouts).
 */
export const SCENES = [
  // Palier 1 — La Taille (P1-a: 1–3, P1-b: 4–6)
  { id: 'c1',  tier: 1, sub: 'P1-a', walkMs: 3000, animals: ['souris', 'ours'],    obstacles: ['caillou', 'buisson', 'sapin'] },
  { id: 'c2',  tier: 1, sub: 'P1-a', walkMs: 3000, animals: ['ours', 'souris'],    obstacles: ['sapin', 'caillou', 'buisson'] },
  { id: 'c3',  tier: 1, sub: 'P1-a', walkMs: 3000, animals: ['souris', 'ours'],    obstacles: ['buisson', 'sapin', 'caillou'] },
  { id: 'c4',  tier: 1, sub: 'P1-b', walkMs: 3000, animals: ['herisson', 'ours'],  obstacles: ['caillou', 'buisson', 'sapin'] },
  { id: 'c5',  tier: 1, sub: 'P1-b', walkMs: 3000, animals: ['ours', 'herisson'],  obstacles: ['buisson', 'sapin', 'caillou'] },
  { id: 'c6',  tier: 1, sub: 'P1-b', walkMs: 3000, animals: ['herisson', 'ours'],  obstacles: ['sapin', 'caillou', 'buisson'] },

  // Palier 2 — La Forme / Ratio (7–12)
  { id: 'c7',  tier: 2, sub: 'P2',   walkMs: 3000, animals: ['flamant', 'crocodile'], obstacles: ['tronc', 'souche', 'muret'] },
  { id: 'c8',  tier: 2, sub: 'P2',   walkMs: 3000, animals: ['crocodile', 'flamant'], obstacles: ['muret', 'tronc', 'souche'] },
  { id: 'c9',  tier: 2, sub: 'P2',   walkMs: 3000, animals: ['girafe', 'teckel'],     obstacles: ['souche', 'muret', 'tronc'] },
  { id: 'c10', tier: 2, sub: 'P2',   walkMs: 3000, animals: ['teckel', 'girafe'],     obstacles: ['tronc', 'muret', 'souche'] },
  { id: 'c11', tier: 2, sub: 'P2',   walkMs: 3000, animals: ['heron', 'tortue'],      obstacles: ['muret', 'souche', 'tronc'] },
  { id: 'c12', tier: 2, sub: 'P2',   walkMs: 3000, animals: ['tortue', 'heron'],      obstacles: ['souche', 'tronc', 'muret'] },

  // Palier 3 — La Matière Opaque vs Ajouré (P3-a: 13–15, P3-b: 16–18)
  { id: 'c13', tier: 3, sub: 'P3-a', walkMs: 3000, animals: ['herisson', 'canard'],   obstacles: ['buisson', 'barriere', 'caisse'] },
  { id: 'c14', tier: 3, sub: 'P3-a', walkMs: 3000, animals: ['canard', 'herisson'],   obstacles: ['barriere', 'caisse', 'buisson'] },
  { id: 'c15', tier: 3, sub: 'P3-a', walkMs: 3000, animals: ['herisson', 'canard'],   obstacles: ['caisse', 'buisson', 'barriere'] },
  { id: 'c16', tier: 3, sub: 'P3-b', walkMs: 3000, animals: ['souris', 'ours'],       obstacles: ['caillou', 'grande_barriere', 'sapin'] },
  { id: 'c17', tier: 3, sub: 'P3-b', walkMs: 3000, animals: ['ours', 'souris'],       obstacles: ['grande_barriere', 'sapin', 'caillou'] },
  { id: 'c18', tier: 3, sub: 'P3-b', walkMs: 3000, animals: ['souris', 'ours'],       obstacles: ['sapin', 'caillou', 'grande_barriere'] },

  // Palier 4 — Le Combiné (3 animals, 4 obstacles, P4-a: 19–21, P4-b: 22–24)
  { id: 'c19', tier: 4, sub: 'P4-a', walkMs: 3500, animals: ['souris', 'flamant', 'ours'],    obstacles: ['caillou', 'tronc', 'grande_barriere', 'sapin'] },
  { id: 'c20', tier: 4, sub: 'P4-a', walkMs: 3500, animals: ['ours', 'souris', 'flamant'],    obstacles: ['grande_barriere', 'sapin', 'caillou', 'tronc'] },
  { id: 'c21', tier: 4, sub: 'P4-a', walkMs: 3500, animals: ['flamant', 'ours', 'souris'],    obstacles: ['tronc', 'caillou', 'sapin', 'grande_barriere'] },
  { id: 'c22', tier: 4, sub: 'P4-b', walkMs: 3500, animals: ['crocodile', 'flamant', 'ours'], obstacles: ['muret', 'tronc', 'herbes', 'sapin'] },
  { id: 'c23', tier: 4, sub: 'P4-b', walkMs: 3500, animals: ['ours', 'crocodile', 'flamant'], obstacles: ['herbes', 'sapin', 'muret', 'tronc'] },
  { id: 'c24', tier: 4, sub: 'P4-b', walkMs: 3500, animals: ['flamant', 'ours', 'crocodile'], obstacles: ['tronc', 'muret', 'sapin', 'herbes'] }
];

export function createDefaultCacheProgress() {
  return {
    sceneIndex: 0,
    completedCount: 0,
    assistedScenes: {}
  };
}

export function loadCacheProgress(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    if (!storage) return createDefaultCacheProgress();
    const raw = storage.getItem(STORAGE_KEY_CACHE);
    if (!raw) return createDefaultCacheProgress();
    const parsed = JSON.parse(raw);
    return {
      sceneIndex: Math.max(0, Math.round(Number(parsed.sceneIndex) || 0)),
      completedCount: Math.max(0, Math.round(Number(parsed.completedCount) || 0)),
      assistedScenes: parsed.assistedScenes && typeof parsed.assistedScenes === 'object' ? parsed.assistedScenes : {}
    };
  } catch (_) {
    return createDefaultCacheProgress();
  }
}

export function saveCacheProgress(progress, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    if (storage) storage.setItem(STORAGE_KEY_CACHE, JSON.stringify(progress));
  } catch (_) {}
}

export function recordCacheSceneCompletion(progress, sceneId, assisted = false, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  progress.sceneIndex = (progress.sceneIndex || 0) + 1;
  progress.completedCount = (progress.completedCount || 0) + 1;
  if (!progress.assistedScenes) progress.assistedScenes = {};
  if (assisted) {
    progress.assistedScenes[sceneId] = true;
  } else {
    delete progress.assistedScenes[sceneId];
  }
  saveCacheProgress(progress, storage);
}

function shuffleCopy(arr, rng = Math.random) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/**
 * Resolve scene definition for `sceneIndex`.
 * For 0..23 plays curated order; beyond 24 permutes obstacle order on every loop.
 */
export function getSceneForIndex(sceneIndex, rng = Math.random) {
  const idx = Math.max(0, Math.round(Number(sceneIndex) || 0));
  const base = SCENES[idx % TOTAL_SCENES];
  if (idx < TOTAL_SCENES) {
    return {
      ...base,
      animals: base.animals.slice(),
      obstacles: base.obstacles.slice()
    };
  }
  return {
    ...base,
    animals: shuffleCopy(base.animals, rng),
    obstacles: shuffleCopy(base.obstacles, rng)
  };
}

/**
 * Compute obstacle horizontal center coordinates inside 640x360 logical stage:
 *   - 3 obstacles: 22%, 50%, 78% -> x = 141, 320, 499 (d_min = 179 px)
 *   - 4 obstacles: 12.5%, 37.5%, 62.5%, 87.5% -> x = 80, 240, 400, 560 (d_min = 160 px exact!)
 */
export function getObstacleCentersX(count) {
  if (count === 4) {
    return [80, 240, 400, 560];
  }
  return [141, 320, 499];
}

/**
 * Compute unambiguous snap radius:
 *   R_snap = min(90, 0.45 * d_min)
 * At 4 obstacles (d_min = 160), R_snap = 72 px (2 * 72 = 144 < 160 -> zero overlap!).
 */
export function computeSnapRadius(centersX) {
  if (!centersX || centersX.length < 2) return 90;
  let dMin = Infinity;
  for (let i = 1; i < centersX.length; i++) {
    const d = Math.abs(centersX[i] - centersX[i - 1]);
    if (d < dMin) dMin = d;
  }
  return Math.min(90, 0.45 * dMin);
}

/**
 * Compute foreground resting path centers for animals:
 *   - 2 animals: 35% & 65% -> x = 224, 416
 *   - 3 animals: 28%, 50%, 72% -> x = 179, 320, 461
 */
export function getAnimalRestX(count) {
  if (count === 3) {
    return [179, 320, 461];
  }
  return [224, 416];
}

/**
 * Anti-deadlock coherent resume X coordinate when Lulu restarts after LULU_PAUSED:
 *   x_reprise = max(LULU_WAIT_X, min(luluX, leftmostModifiedX - 42))
 */
export function computeResumeX(luluX, leftmostModifiedX) {
  if (!Number.isFinite(leftmostModifiedX)) return luluX;
  return Math.max(LULU_WAIT_X, Math.min(luluX, leftmostModifiedX - 42));
}

/**
 * Check whether every animal in the round has popped out (READY_NEXT condition).
 */
export function isReadyForNext(animals) {
  return Array.isArray(animals) && animals.length > 0 && animals.every((a) => Boolean(a.popped));
}

/**
 * Gentle safety-net escalation trigger: after 3 sightings on the same scene, Lulu shrugs
 * kindly and ends the round marked `assisted: true` so a 3yo can never get stuck on P4!
 */
export function shouldEscalateAssist(sceneSightingsCount) {
  return sceneSightingsCount >= MAX_SIGHTINGS_BEFORE_ASSIST;
}
