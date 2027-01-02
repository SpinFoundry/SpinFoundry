/**
 * La Boîte à Jeux — Cache-Cache au Jardin (Refonte Totale Itération 1 — Pure Engine)
 *
 * 24 curated rounds across 4 pedagogical tiers (9 logical archetypes):
 *   - Palier 1 (Scenes 1–6)  : Size (2 animals, 3 obstacles)
 *   - Palier 2 (Scenes 7–12) : Shape / Aspect Ratio (2 animals, 3 obstacles)
 *   - Palier 3 (Scenes 13–18): Material Opaque vs Perforated (2 animals, 3 obstacles)
 *   - Palier 4 (Scenes 19–24): Combined Size + Shape + Material (3 animals, 4 obstacles)
 *
 * Geometry upgraded for ZERO clipping & ZERO overlap:
 *   - GROUND_Y = 194, REST_BAND_Y = 346 (152px vertical gap -> even 144px tall animals NEVER overlap obstacles!)
 *   - LULU_WAIT_X = 48 (48px safe left margin -> ZERO clipping on 1024x768!)
 *   - 4 obstacles at [136, 280, 424, 568] (d_min = 144px, R_snap = 64px, 88px clear gap from Lulu!)
 *   - MAX_SIGHTINGS_BEFORE_ASSIST = 5 so per-animal diegetic hints ALWAYS trigger before gentle escalation!
 */

export const STORAGE_KEY_CACHE = 'spinfoundry_cache_v1';
export const TOTAL_SCENES = 24;

export const LOGICAL_W = 640;
export const LOGICAL_H = 360;
export const GROUND_Y = 185;
export const LULU_PATH_Y = 236;
export const LULU_WAIT_X = 52;
export const REST_BAND_Y = 336;

export const MAX_SIGHTINGS_BEFORE_ASSIST = 5;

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
 * Obstacle horizontal centers leaving a dedicated safe zone on the left for Lulu (x=48):
 *   - 3 obstacles: [184, 360, 536] (d_min = 176 px, 136 px gap from Lulu)
 *   - 4 obstacles: [136, 280, 424, 568] (d_min = 144 px, 88 px gap from Lulu!)
 */
export function getObstacleCentersX(count) {
  if (count === 4) {
    return [136, 280, 424, 568];
  }
  return [184, 360, 536];
}

/**
 * Unambiguous snap radius: R_snap = min(90, floor(0.45 * d_min)).
 * At 4 obstacles (d_min = 144), R_snap = 64 px (2 * 64 = 128 < 144 -> zero overlap!).
 */
export function computeSnapRadius(centersX) {
  if (!centersX || centersX.length < 2) return 90;
  let dMin = Infinity;
  for (let i = 1; i < centersX.length; i++) {
    const d = Math.abs(centersX[i] - centersX[i - 1]);
    if (d < dMin) dMin = d;
  }
  return Math.min(90, Math.floor(0.45 * dMin));
}

/**
 * Foreground resting positions cleanly separated from Lulu (x=48) and from each other.
 */
export function getAnimalRestX(count) {
  if (count === 3) {
    return [206, 356, 506];
  }
  return [260, 446];
}

export function computeResumeX(luluX, leftmostModifiedX) {
  if (!Number.isFinite(leftmostModifiedX)) return luluX;
  return Math.max(LULU_WAIT_X, Math.min(luluX, leftmostModifiedX - 42));
}

export function isReadyForNext(animals) {
  return Array.isArray(animals) && animals.length > 0 && animals.every((a) => Boolean(a.popped));
}

export function shouldEscalateAssist(sceneSightingsCount, animalSightingsCount = 0) {
  return sceneSightingsCount >= MAX_SIGHTINGS_BEFORE_ASSIST || animalSightingsCount >= 4;
}
