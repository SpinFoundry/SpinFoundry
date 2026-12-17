/**
 * SpinFoundry — Polyptyque Modulaire
 * Interactive modular wood-panel mosaic composer with calibrated snapping,
 * "Fenêtre à carreaux" optical projection, assisted fill/subdivision,
 * IndexedDB + localStorage persistence, and 1:1 300 DPI export integration.
 */

import {
  getNumberedTiles,
  computeAssemblyBounds,
  computeGapRegions,
  buildInventoryData,
  formatInventoryText,
  generateFullExportZip,
} from './export-engine.js?v=20261217';

const STORAGE_KEY = 'spinfoundry_polyptyque-modulaire';
const IDB_NAME = 'spinfoundry_polyptyque_db';
const IDB_STORE = 'images';
const LEGACY_IDB_KEY = 'current_artwork';
const EPS = 0.05; // mm tolerance for floating-point contact

const IMAGE_COLORS = [
  '#0284C7', '#E11D48', '#059669', '#D97706',
  '#7C3AED', '#0D9488', '#EA580C', '#4F46E5',
];

const DEFAULT_CATALOG = [
  { id: 'c1', w: 100, h: 100, maxStock: null },
  { id: 'c2', w: 100, h: 150, maxStock: null },
  { id: 'c3', w: 100, h: 200, maxStock: null },
  { id: 'c4', w: 150, h: 150, maxStock: null },
  { id: 'c5', w: 150, h: 200, maxStock: null },
  { id: 'c6', w: 200, h: 200, maxStock: null },
];

const DEFAULT_PROJECT = {
  gap: 5,
  outerMargin: 0,
  bgColor: '#B81D65',
  targetW: 400,
  targetH: 600,
  boardScope: 'target',
  largeGapMode: 'image',
  largeGapFactor: 2.5,
  showHalves: false,
  showThirds: false,
  snapToGuides: true,
  bgImageId: null,
};

/* -------------------------------------------------------------------------- */
/*  Application State                                                         */
/* -------------------------------------------------------------------------- */

let state = {
  catalog: structuredClone(DEFAULT_CATALOG),
  project: { ...DEFAULT_PROJECT },
  tiles: [], // { id, catalogId, w, h, x, y, imageId?: string|null }
  images: [], // { id, name, x, y, scale, rotation, color }
  fillStrategy: 'large-first',
};

let ui = {
  mode: 'tiles', // 'tiles' | 'image'
  purePreview: false,
  selectedIds: new Set(),
  activeImageId: null,
  hoveredTileId: null,
  hoveredAction: null, // { action: 'delete'|'rotate', tileId }
  view: {
    offsetX: 120, // screen px of world (0,0)
    offsetY: 80,
    zoom: 0.9,    // screen px per world mm
  },
  drag: null,
  snapGuides: [], // { type: 'v'|'h', pos: mm }
  spacePressed: false,
  history: [],
  historyIndex: -1,
};

// Runtime map: imageId -> { el: HTMLImageElement, dataUrl: string }
const imageAssets = new Map();
let legacySavedImageState = null;
let uidCounter = 1;

function nextUid(prefix = 'id') {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function getActiveImageEntry() {
  if (!state.images.length) return null;
  return state.images.find(img => img.id === ui.activeImageId) || state.images[0];
}

function getBackingImage() {
  if (!state.images.length) return null;
  const entry = state.images.find(img => img.id === state.project.bgImageId) || state.images[0];
  const asset = imageAssets.get(entry.id);
  return asset?.el ? { entry, el: asset.el } : null;
}

function getTileImage(tile) {
  if (!state.images.length) return null;
  if (tile?.imageId) {
    const entry = state.images.find(img => img.id === tile.imageId);
    if (entry) {
      const asset = imageAssets.get(entry.id);
      if (asset?.el) return { entry, el: asset.el };
    }
  }
  return getBackingImage();
}

function hasAnyLoadedImage() {
  for (const img of state.images) {
    if (imageAssets.get(img.id)?.el) return true;
  }
  return false;
}

/* -------------------------------------------------------------------------- */
/*  IndexedDB for High-Resolution Multi-Image Persistence                     */
/* -------------------------------------------------------------------------- */

function openIdb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveImageAssetToIdb(key, dataUrl) {
  try {
    const db = await openIdb();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    if (dataUrl) {
      tx.objectStore(IDB_STORE).put(dataUrl, key);
    } else {
      tx.objectStore(IDB_STORE).delete(key);
    }
  } catch (err) {
    console.warn('IndexedDB save skipped:', err);
  }
}

async function loadImageAssetFromIdb(key) {
  try {
    const db = await openIdb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function clearAllIdbImages() {
  try {
    const db = await openIdb();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).clear();
  } catch (err) {
    console.warn('IndexedDB clear skipped:', err);
  }
}

/* -------------------------------------------------------------------------- */
/*  LocalStorage & History                                                    */
/* -------------------------------------------------------------------------- */

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('localStorage save failed:', err);
  }
}

function loadStateFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.catalog) && parsed.project) {
      state.catalog = parsed.catalog.length ? parsed.catalog : structuredClone(DEFAULT_CATALOG);
      state.project = { ...DEFAULT_PROJECT, ...parsed.project };
      state.tiles = Array.isArray(parsed.tiles) ? parsed.tiles : [];
      if (Array.isArray(parsed.images)) {
        state.images = parsed.images;
      } else if (parsed.imageState) {
        // Defer legacy single-image migration until IndexedDB check in init()
        legacySavedImageState = parsed.imageState;
        state.images = [];
      }
      if (parsed.fillStrategy) state.fillStrategy = parsed.fillStrategy;
      if (state.images.length) {
        ui.activeImageId = state.images[0].id;
        if (!state.project.bgImageId) state.project.bgImageId = state.images[0].id;
      }
      return true;
    }
  } catch (err) {
    console.warn('Failed to parse saved state:', err);
  }
  return false;
}

function pushHistory() {
  const snapshot = JSON.stringify(state.tiles);
  if (ui.history[ui.historyIndex] === snapshot) return;
  ui.history = ui.history.slice(0, ui.historyIndex + 1);
  ui.history.push(snapshot);
  if (ui.history.length > 40) ui.history.shift();
  ui.historyIndex = ui.history.length - 1;
  updateUndoRedoButtons();
}

function undo() {
  if (ui.historyIndex <= 0) return;
  ui.historyIndex -= 1;
  state.tiles = JSON.parse(ui.history[ui.historyIndex]);
  ui.selectedIds.clear();
  persistState();
  syncAllUI();
}

function redo() {
  if (ui.historyIndex >= ui.history.length - 1) return;
  ui.historyIndex += 1;
  state.tiles = JSON.parse(ui.history[ui.historyIndex]);
  ui.selectedIds.clear();
  persistState();
  syncAllUI();
}

/* -------------------------------------------------------------------------- */
/*  Catalog & Stock Helpers                                                   */
/* -------------------------------------------------------------------------- */

function formatKey(w, h) {
  return `${Math.min(w, h)}x${Math.max(w, h)}`;
}

function getUsedCountForCatalogItem(catItem) {
  const key = formatKey(catItem.w, catItem.h);
  let count = 0;
  for (const t of state.tiles) {
    if (formatKey(t.w, t.h) === key) count++;
  }
  return count;
}

function canUseCatalogItem(catItem, extraNeeded = 1) {
  if (catItem.maxStock === null || catItem.maxStock === '' || catItem.maxStock === undefined) {
    return true;
  }
  const max = Number(catItem.maxStock);
  if (!Number.isFinite(max) || max <= 0) return false;
  return getUsedCountForCatalogItem(catItem) + extraNeeded <= max;
}

/* -------------------------------------------------------------------------- */
/*  Geometry, Collision & Calibrated Edge-to-Edge Snapping                    */
/* -------------------------------------------------------------------------- */

function rectsViolateGap(a, b, gap) {
  // Returns true if a and b overlap OR are closer than `gap`
  const sep = Math.max(0, gap) - EPS;
  return !(
    a.x + a.w + sep <= b.x ||
    b.x + b.w + sep <= a.x ||
    a.y + a.h + sep <= b.y ||
    b.y + b.h + sep <= a.y
  );
}

function hasCollision(rect, excludeIds = new Set(), tilesList = state.tiles) {
  const gap = state.project.gap;
  for (const other of tilesList) {
    if (excludeIds.has(other.id)) continue;
    if (rectsViolateGap(rect, other, gap)) return true;
  }
  return false;
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

function getUsableTargetBox() {
  const { targetW, targetH } = state.project;
  const m = Math.max(0, Number(state.project.outerMargin) || 0);
  const left = Math.min(m, targetW / 2);
  const top = Math.min(m, targetH / 2);
  const right = Math.max(left, targetW - m);
  const bottom = Math.max(top, targetH - m);
  return { left, top, right, bottom, w: right - left, h: bottom - top, m };
}

function getCompositionGuides() {
  const usable = getUsableTargetBox();
  const xs = [];
  const ys = [];
  if (usable.w <= 0 || usable.h <= 0) return { xs, ys, usable };

  if (state.project.showHalves) {
    xs.push({ pos: round1(usable.left + usable.w / 2), label: '1/2', kind: 'half' });
    ys.push({ pos: round1(usable.top + usable.h / 2), label: '1/2', kind: 'half' });
  }
  if (state.project.showThirds) {
    xs.push({ pos: round1(usable.left + usable.w / 3), label: '1/3', kind: 'third' });
    xs.push({ pos: round1(usable.left + (2 * usable.w) / 3), label: '2/3', kind: 'third' });
    ys.push({ pos: round1(usable.top + usable.h / 3), label: '1/3', kind: 'third' });
    ys.push({ pos: round1(usable.top + (2 * usable.h) / 3), label: '2/3', kind: 'third' });
  }
  return { xs, ys, usable };
}

function snapTilePosition(rawX, rawY, w, h, excludeIds = new Set()) {
  const gap = state.project.gap;
  const { targetW, targetH } = state.project;
  const usable = getUsableTargetBox();
  const snapThresh = Math.max(8, 16 / ui.view.zoom);

  const xCandidates = [
    { val: usable.left, guide: usable.left },
    { val: usable.right - w, guide: usable.right },
  ];
  const yCandidates = [
    { val: usable.top, guide: usable.top },
    { val: usable.bottom - h, guide: usable.bottom },
  ];
  if (usable.m > 0) {
    xCandidates.push({ val: 0, guide: 0 }, { val: targetW - w, guide: targetW });
    yCandidates.push({ val: 0, guide: 0 }, { val: targetH - h, guide: targetH });
  }

  // Magnetic snapping at `gap` mm offset from active composition guides (never flush on the guide)
  if (state.project.snapToGuides && (state.project.showHalves || state.project.showThirds)) {
    const compGuides = getCompositionGuides();
    for (const gx of compGuides.xs) {
      xCandidates.push(
        { val: gx.pos + gap, guide: gx.pos },
        { val: gx.pos - gap - w, guide: gx.pos }
      );
    }
    for (const gy of compGuides.ys) {
      yCandidates.push(
        { val: gy.pos + gap, guide: gy.pos },
        { val: gy.pos - gap - h, guide: gy.pos }
      );
    }
  }

  for (const o of state.tiles) {
    if (excludeIds.has(o.id)) continue;
    // Exact gap contact along X
    xCandidates.push({ val: o.x + o.w + gap, guide: o.x + o.w + gap });
    xCandidates.push({ val: o.x - gap - w, guide: o.x - gap });
    // Flush & center alignment along X
    xCandidates.push({ val: o.x, guide: o.x });
    xCandidates.push({ val: o.x + o.w - w, guide: o.x + o.w });
    xCandidates.push({ val: o.x + (o.w - w) / 2, guide: o.x + o.w / 2 });

    // Exact gap contact along Y
    yCandidates.push({ val: o.y + o.h + gap, guide: o.y + o.h + gap });
    yCandidates.push({ val: o.y - gap - h, guide: o.y - gap });
    // Flush & center alignment along Y
    yCandidates.push({ val: o.y, guide: o.y });
    yCandidates.push({ val: o.y + o.h - h, guide: o.y + o.h });
    yCandidates.push({ val: o.y + (o.h - h) / 2, guide: o.y + o.h / 2 });
  }

  let bestX = rawX;
  let bestDx = snapThresh;
  let guideX = null;
  for (const c of xCandidates) {
    const d = Math.abs(rawX - c.val);
    if (d < bestDx) {
      bestDx = d;
      bestX = c.val;
      guideX = c.guide;
    }
  }

  let bestY = rawY;
  let bestDy = snapThresh;
  let guideY = null;
  for (const c of yCandidates) {
    const d = Math.abs(rawY - c.val);
    if (d < bestDy) {
      bestDy = d;
      bestY = c.val;
      guideY = c.guide;
    }
  }

  bestX = round1(bestX);
  bestY = round1(bestY);

  const guides = [];
  if (guideX !== null) guides.push({ type: 'v', pos: guideX });
  if (guideY !== null) guides.push({ type: 'h', pos: guideY });

  const testRect = { x: bestX, y: bestY, w, h };
  const valid = !hasCollision(testRect, excludeIds);

  return { x: bestX, y: bestY, valid, guides };
}

/**
 * Finds the best non-overlapping snapped position inside or near the target frame
 * when clicking a catalog item to add a tile.
 */
function findAutoPlacement(w, h) {
  const gap = state.project.gap;
  const usable = getUsableTargetBox();

  const points = [{ x: usable.left, y: usable.top }];
  for (const t of state.tiles) {
    points.push({ x: round1(t.x + t.w + gap), y: t.y });
    points.push({ x: t.x, y: round1(t.y + t.h + gap) });
    points.push({ x: round1(t.x + t.w + gap), y: usable.top });
    points.push({ x: usable.left, y: round1(t.y + t.h + gap) });
  }

  // Sort top-to-bottom, left-to-right
  points.sort((a, b) => a.y - b.y || a.x - b.x);

  // First pass: strictly inside usable (margin-cropped) target frame
  for (const pt of points) {
    if (pt.x >= usable.left - EPS && pt.y >= usable.top - EPS && pt.x + w <= usable.right + EPS && pt.y + h <= usable.bottom + EPS) {
      if (!hasCollision({ x: pt.x, y: pt.y, w, h })) {
        return pt;
      }
    }
  }
  // Second pass: allow extending right/down outside usable frame
  for (const pt of points) {
    if (pt.x >= usable.left - EPS && pt.y >= usable.top - EPS) {
      if (!hasCollision({ x: pt.x, y: pt.y, w, h })) {
        return pt;
      }
    }
  }
  return { x: usable.left, y: state.project.targetH + gap };
}

/* -------------------------------------------------------------------------- */
/*  Assisted Fill, Subdivide & Merge Algorithms                               */
/* -------------------------------------------------------------------------- */

function autoFillTargetFrame() {
  const gap = state.project.gap;
  const usable = getUsableTargetBox();
  if (!state.catalog.length) {
    showToast('Ajoutez au moins un format au catalogue.', 'warn');
    return;
  }

  // Sort catalog items according to selected strategy
  const orderedCatalog = [...state.catalog];
  if (state.fillStrategy === 'large-first') {
    orderedCatalog.sort((a, b) => (b.w * b.h) - (a.w * a.h));
  } else if (state.fillStrategy === 'small-first') {
    orderedCatalog.sort((a, b) => (a.w * a.h) - (b.w * b.h));
  } else {
    // Balanced: sort medium-to-large then mix
    orderedCatalog.sort((a, b) => (b.w * b.h) - (a.w * a.h));
  }

  let addedCount = 0;
  let balancedCursor = 0;
  const maxIter = 200;

  for (let iter = 0; iter < maxIter; iter++) {
    // Collect candidate anchor points inside the margin-cropped usable zone
    const candMap = new Map();
    const addPt = (x, y) => {
      const rx = round1(x);
      const ry = round1(y);
      if (rx < usable.left - EPS || ry < usable.top - EPS || rx >= usable.right - 10 || ry >= usable.bottom - 10) return;
      candMap.set(`${rx},${ry}`, { x: rx, y: ry });
    };
    addPt(usable.left, usable.top);
    for (const t of state.tiles) {
      addPt(t.x + t.w + gap, t.y);
      addPt(t.x, t.y + t.h + gap);
      addPt(t.x + t.w + gap, usable.top);
      addPt(usable.left, t.y + t.h + gap);
      for (const t2 of state.tiles) {
        addPt(t.x + t.w + gap, t2.y + t2.h + gap);
      }
    }

    const points = [...candMap.values()].sort((a, b) => a.y - b.y || a.x - b.x);
    let placedThisStep = false;

    // For balanced mode, rotate starting index in catalog
    const catList = state.fillStrategy === 'balanced'
      ? [...orderedCatalog.slice(balancedCursor % orderedCatalog.length), ...orderedCatalog.slice(0, balancedCursor % orderedCatalog.length)]
      : orderedCatalog;

    for (const pt of points) {
      for (const cat of catList) {
        if (!canUseCatalogItem(cat, 1)) continue;
        const orientations = cat.w === cat.h
          ? [[cat.w, cat.h]]
          : [[cat.w, cat.h], [cat.h, cat.w]];

        for (const [ow, oh] of orientations) {
          if (pt.x + ow <= usable.right + EPS && pt.y + oh <= usable.bottom + EPS) {
            const rect = { x: pt.x, y: pt.y, w: ow, h: oh };
            if (!hasCollision(rect)) {
              state.tiles.push({
                id: nextUid('tile'),
                catalogId: cat.id,
                w: ow,
                h: oh,
                x: pt.x,
                y: pt.y,
              });
              addedCount++;
              balancedCursor++;
              placedThisStep = true;
              break;
            }
          }
        }
        if (placedThisStep) break;
      }
      if (placedThisStep) break;
    }
    if (!placedThisStep) break;
  }

  if (addedCount > 0) {
    pushHistory();
    persistState();
    syncAllUI();
    showToast(`${addedCount} tuile${addedCount > 1 ? 's' : ''} ajoutée${addedCount > 1 ? 's' : ''} automatiquement.`, 'ok');
  } else {
    showToast('Aucun espace libre compatible dans le gabarit cible (ou stock épuisé).', 'warn');
  }
}

function subdivideSelectedTile() {
  if (ui.selectedIds.size !== 1) {
    showToast('Sélectionnez exactement 1 tuile à subdiviser.', 'warn');
    return;
  }
  const tileId = [...ui.selectedIds][0];
  const target = state.tiles.find(t => t.id === tileId);
  if (!target) return;

  const gap = state.project.gap;
  const targetArea = target.w * target.h;
  const smallerFormats = state.catalog
    .filter(c => c.w * c.h < targetArea)
    .sort((a, b) => (b.w * b.h) - (a.w * a.h));

  if (!smallerFormats.length) {
    showToast('Aucun format plus petit disponible dans le catalogue.', 'warn');
    return;
  }

  const excludeSet = new Set([tileId]);
  const others = state.tiles.filter(t => t.id !== tileId);

  // Try strict footprint first, then allow up to +gap tolerance (e.g. 2x100 + 5 = 205 replacing 200)
  const tolerances = [0, gap, gap * 2];
  let bestCluster = null;

  for (const tol of tolerances) {
    const maxW = target.w + tol;
    const maxH = target.h + tol;
    const placed = [];
    const localUsed = new Map();

    const canUseLocal = (cat) => {
      if (cat.maxStock === null || cat.maxStock === '' || cat.maxStock === undefined) return true;
      const key = formatKey(cat.w, cat.h);
      const already = others.filter(t => formatKey(t.w, t.h) === key).length;
      const local = localUsed.get(key) || 0;
      return already + local + 1 <= Number(cat.maxStock);
    };

    for (let step = 0; step < 25; step++) {
      const pts = [{ x: target.x, y: target.y }];
      for (const p of placed) {
        pts.push({ x: round1(p.x + p.w + gap), y: p.y });
        pts.push({ x: p.x, y: round1(p.y + p.h + gap) });
      }
      pts.sort((a, b) => a.y - b.y || a.x - b.x);

      let found = false;
      for (const pt of pts) {
        for (const cat of smallerFormats) {
          if (!canUseLocal(cat)) continue;
          const orients = cat.w === cat.h ? [[cat.w, cat.h]] : [[cat.w, cat.h], [cat.h, cat.w]];
          for (const [ow, oh] of orients) {
            if (pt.x + ow <= target.x + maxW + EPS && pt.y + oh <= target.y + maxH + EPS) {
              const rect = { x: pt.x, y: pt.y, w: ow, h: oh };
              const collideOthers = hasCollision(rect, excludeSet, state.tiles);
              const collidePlaced = placed.some(p => rectsViolateGap(rect, p, gap));
              if (!collideOthers && !collidePlaced) {
                placed.push({ id: nextUid('tile'), catalogId: cat.id, w: ow, h: oh, x: pt.x, y: pt.y });
                const key = formatKey(cat.w, cat.h);
                localUsed.set(key, (localUsed.get(key) || 0) + 1);
                found = true;
                break;
              }
            }
          }
          if (found) break;
        }
        if (found) break;
      }
      if (!found) break;
    }

    if (placed.length >= 2) {
      bestCluster = placed;
      break;
    }
  }

  if (!bestCluster) {
    showToast('Impossible de subdiviser cette tuile avec les formats/espaces disponibles.', 'warn');
    return;
  }

  // Preserve parent tile's assigned image on subdivision
  for (const nt of bestCluster) {
    if (target.imageId) nt.imageId = target.imageId;
  }
  state.tiles = [...others, ...bestCluster];
  ui.selectedIds = new Set(bestCluster.map(t => t.id));
  pushHistory();
  persistState();
  syncAllUI();
  showToast(`Tuile subdivisée en ${bestCluster.length} panneaux plus petits.`, 'ok');
}

function mergeSelectedTiles() {
  if (ui.selectedIds.size < 1) {
    showToast('Sélectionnez 2 tuiles ou plus (Maj+clic ou zone) pour fusionner.', 'warn');
    return;
  }
  const selected = state.tiles.filter(t => ui.selectedIds.has(t.id));
  if (!selected.length) return;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const t of selected) {
    minX = Math.min(minX, t.x);
    minY = Math.min(minY, t.y);
    maxX = Math.max(maxX, t.x + t.w);
    maxY = Math.max(maxY, t.y + t.h);
  }
  const boxW = maxX - minX;
  const boxH = maxY - minY;
  const maxSelectedArea = Math.max(...selected.map(t => t.w * t.h));

  const others = state.tiles.filter(t => !ui.selectedIds.has(t.id));

  // Find catalog tile closest to bounding box (strictly larger than individual tiles if merging >= 2, or larger than single tile)
  const candidates = [];
  for (const cat of state.catalog) {
    if (cat.w * cat.h <= maxSelectedArea && selected.length === 1) continue;
    // Check stock against remaining tiles
    if (cat.maxStock !== null && cat.maxStock !== '' && cat.maxStock !== undefined) {
      const key = formatKey(cat.w, cat.h);
      const usedInOthers = others.filter(t => formatKey(t.w, t.h) === key).length;
      if (usedInOthers + 1 > Number(cat.maxStock)) continue;
    }
    const orients = cat.w === cat.h ? [[cat.w, cat.h]] : [[cat.w, cat.h], [cat.h, cat.w]];
    for (const [ow, oh] of orients) {
      const rect = { x: round1(minX), y: round1(minY), w: ow, h: oh };
      if (!hasCollision(rect, ui.selectedIds)) {
        const diff = Math.abs(ow - boxW) + Math.abs(oh - boxH);
        candidates.push({ cat, rect, diff });
      }
    }
  }

  candidates.sort((a, b) => a.diff - b.diff);
  if (!candidates.length) {
    showToast('Aucun grand format du catalogue ne rentre sans chevauchement à cet emplacement.', 'warn');
    return;
  }

  const best = candidates[0];
  const uniqueImgIds = new Set(selected.map(t => t.imageId || null));
  const inheritedImageId = uniqueImgIds.size === 1 ? [...uniqueImgIds][0] : null;
  const newTile = {
    id: nextUid('tile'),
    catalogId: best.cat.id,
    w: best.rect.w,
    h: best.rect.h,
    x: best.rect.x,
    y: best.rect.y,
    imageId: inheritedImageId,
  };
  state.tiles = [...others, newTile];
  ui.selectedIds = new Set([newTile.id]);
  pushHistory();
  persistState();
  syncAllUI();
  showToast(`Remplacé par 1 panneau ${newTile.w}×${newTile.h} mm.`, 'ok');
}

/* -------------------------------------------------------------------------- */
/*  Tile Actions (Rotate, Delete, Duplicate, Clear)                           */
/* -------------------------------------------------------------------------- */

function rotateSingleTile(tileId) {
  const t = state.tiles.find(tile => tile.id === tileId);
  if (!t || t.w === t.h) {
    showToast('Ce panneau est carré (rotation sans effet).', 'warn');
    return false;
  }
  const nw = t.h;
  const nh = t.w;
  const attempts = [
    { x: t.x, y: t.y },
    { x: round1(t.x + (t.w - nw) / 2), y: round1(t.y + (t.h - nh) / 2) },
  ];
  for (const pos of attempts) {
    if (!hasCollision({ x: pos.x, y: pos.y, w: nw, h: nh }, new Set([t.id]))) {
      t.x = pos.x;
      t.y = pos.y;
      t.w = nw;
      t.h = nh;
      pushHistory();
      persistState();
      syncAllUI();
      return true;
    }
  }
  showToast('Rotation impossible : manque de place autour de la tuile.', 'warn');
  return false;
}

function rotateSelectedTiles() {
  if (!ui.selectedIds.size) return;
  let rotated = 0;
  for (const id of ui.selectedIds) {
    const t = state.tiles.find(tile => tile.id === id);
    if (!t || t.w === t.h) continue;
    const nw = t.h;
    const nh = t.w;
    // Try rotating around center or top-left
    const attempts = [
      { x: t.x, y: t.y },
      { x: round1(t.x + (t.w - nw) / 2), y: round1(t.y + (t.h - nh) / 2) },
    ];
    for (const pos of attempts) {
      if (!hasCollision({ x: pos.x, y: pos.y, w: nw, h: nh }, new Set([t.id]))) {
        t.x = pos.x;
        t.y = pos.y;
        t.w = nw;
        t.h = nh;
        rotated++;
        break;
      }
    }
  }
  if (rotated > 0) {
    pushHistory();
    persistState();
    syncAllUI();
  } else {
    showToast('Rotation impossible : manque de place autour de la tuile (ou format carré).', 'warn');
  }
}

function deleteTileById(tileId) {
  const before = state.tiles.length;
  state.tiles = state.tiles.filter(t => t.id !== tileId);
  if (state.tiles.length === before) return;
  ui.selectedIds.delete(tileId);
  if (ui.hoveredTileId === tileId) ui.hoveredTileId = null;
  if (ui.hoveredAction?.tileId === tileId) ui.hoveredAction = null;
  pushHistory();
  persistState();
  syncAllUI();
}

function deleteSelectedTiles() {
  if (!ui.selectedIds.size) return;
  const count = ui.selectedIds.size;
  state.tiles = state.tiles.filter(t => !ui.selectedIds.has(t.id));
  ui.selectedIds.clear();
  ui.hoveredTileId = null;
  ui.hoveredAction = null;
  pushHistory();
  persistState();
  syncAllUI();
  if (count > 1) {
    showToast(`${count} tuiles supprimées (Ctrl+Z pour annuler).`, 'ok');
  }
}

function selectAllTiles() {
  if (!state.tiles.length) return;
  ui.selectedIds = new Set(state.tiles.map(t => t.id));
  syncSelectionToolbar();
  renderCanvas();
}

function duplicateSelectedTiles() {
  const selected = state.tiles.filter(t => ui.selectedIds.has(t.id));
  if (!selected.length) return;

  const gap = state.project.gap;
  const created = [];
  for (const src of selected) {
    const cat = state.catalog.find(c => formatKey(c.w, c.h) === formatKey(src.w, src.h));
    if (cat && !canUseCatalogItem(cat, 1)) {
      showToast(`Stock maximal atteint pour ${src.w}×${src.h} mm.`, 'warn');
      continue;
    }
    // Prefer placing directly adjacent right or below, otherwise auto-place
    const candidates = [
      { x: round1(src.x + src.w + gap), y: src.y },
      { x: src.x, y: round1(src.y + src.h + gap) },
      { x: round1(src.x - src.w - gap), y: src.y },
      { x: src.x, y: round1(src.y - src.h - gap) },
    ];
    let pos = candidates.find(p => !hasCollision({ x: p.x, y: p.y, w: src.w, h: src.h }));
    if (!pos) pos = findAutoPlacement(src.w, src.h);

    const copy = {
      id: nextUid('tile'),
      catalogId: src.catalogId,
      w: src.w,
      h: src.h,
      x: pos.x,
      y: pos.y,
      imageId: src.imageId || null,
    };
    state.tiles.push(copy);
    created.push(copy);
  }

  if (created.length > 0) {
    ui.selectedIds = new Set(created.map(t => t.id));
    pushHistory();
    persistState();
    syncAllUI();
    showToast(`${created.length} tuile${created.length > 1 ? 's' : ''} dupliquée${created.length > 1 ? 's' : ''}.`, 'ok');
  }
}

function nudgeSelectedTiles(dx, dy) {
  const selected = state.tiles.filter(t => ui.selectedIds.has(t.id));
  if (!selected.length) return;
  const proposed = new Map();
  for (const t of selected) {
    proposed.set(t.id, { x: t.x + dx, y: t.y + dy });
  }
  applyTileLayoutProposal(proposed);
}

function addTileFromCatalog(catId) {
  const cat = state.catalog.find(c => c.id === catId);
  if (!cat) return;
  if (!canUseCatalogItem(cat, 1)) {
    showToast(`Stock maximal atteint pour ${cat.w}×${cat.h} mm.`, 'warn');
    return;
  }
  const pos = findAutoPlacement(cat.w, cat.h);
  const newTile = {
    id: nextUid('tile'),
    catalogId: cat.id,
    w: cat.w,
    h: cat.h,
    x: pos.x,
    y: pos.y,
  };
  state.tiles.push(newTile);
  ui.selectedIds = new Set([newTile.id]);
  pushHistory();
  persistState();
  syncAllUI();
}

/* -------------------------------------------------------------------------- */
/*  Quick Tile Alignment, Centering, Packing & Distribution                   */
/* -------------------------------------------------------------------------- */

function applyTileLayoutProposal(proposedPositions, okMsg = '') {
  const gap = state.project.gap;
  const testTiles = state.tiles.map(t => {
    const p = proposedPositions.get(t.id);
    return p ? { ...t, x: round1(p.x), y: round1(p.y) } : t;
  });

  // Strict collision & joint verification across all tiles
  for (let i = 0; i < testTiles.length; i++) {
    for (let j = i + 1; j < testTiles.length; j++) {
      if (rectsViolateGap(testTiles[i], testTiles[j], gap)) {
        showToast('Mise en forme bloquée : chevauchement ou non-respect du joint.', 'warn');
        return false;
      }
    }
  }

  let changed = false;
  for (const t of state.tiles) {
    const p = proposedPositions.get(t.id);
    if (!p) continue;
    const nx = round1(p.x);
    const ny = round1(p.y);
    if (Math.abs(nx - t.x) > 0.01 || Math.abs(ny - t.y) > 0.01) {
      t.x = nx;
      t.y = ny;
      changed = true;
    }
  }

  if (changed) {
    pushHistory();
    persistState();
    syncAllUI();
    if (okMsg) showToast(okMsg, 'ok');
  }
  return changed;
}

function alignSelectedTiles(dir) {
  const selected = state.tiles.filter(t => ui.selectedIds.has(t.id));
  if (!selected.length) return;

  const usable = getUsableTargetBox();
  const proposed = new Map();

  if (selected.length === 1) {
    const t = selected[0];
    let nx = t.x, ny = t.y;
    if (dir === 'left') nx = usable.left;
    else if (dir === 'centerH') nx = usable.left + (usable.w - t.w) / 2;
    else if (dir === 'right') nx = usable.right - t.w;
    else if (dir === 'top') ny = usable.top;
    else if (dir === 'centerV') ny = usable.top + (usable.h - t.h) / 2;
    else if (dir === 'bottom') ny = usable.bottom - t.h;
    proposed.set(t.id, { x: nx, y: ny });
  } else {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const t of selected) {
      minX = Math.min(minX, t.x);
      minY = Math.min(minY, t.y);
      maxX = Math.max(maxX, t.x + t.w);
      maxY = Math.max(maxY, t.y + t.h);
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    for (const t of selected) {
      let nx = t.x, ny = t.y;
      if (dir === 'left') nx = minX;
      else if (dir === 'centerH') nx = cx - t.w / 2;
      else if (dir === 'right') nx = maxX - t.w;
      else if (dir === 'top') ny = minY;
      else if (dir === 'centerV') ny = cy - t.h / 2;
      else if (dir === 'bottom') ny = maxY - t.h;
      proposed.set(t.id, { x: nx, y: ny });
    }
  }
  applyTileLayoutProposal(proposed);
}

function centerTilesInFrame() {
  if (!state.tiles.length) return;
  const targets = ui.selectedIds.size > 0
    ? state.tiles.filter(t => ui.selectedIds.has(t.id))
    : state.tiles;
  if (!targets.length) return;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const t of targets) {
    minX = Math.min(minX, t.x);
    minY = Math.min(minY, t.y);
    maxX = Math.max(maxX, t.x + t.w);
    maxY = Math.max(maxY, t.y + t.h);
  }
  const usable = getUsableTargetBox();
  const dx = (usable.left + usable.w / 2) - (minX + maxX) / 2;
  const dy = (usable.top + usable.h / 2) - (minY + maxY) / 2;

  const proposed = new Map();
  for (const t of targets) {
    proposed.set(t.id, { x: t.x + dx, y: t.y + dy });
  }
  applyTileLayoutProposal(
    proposed,
    ui.selectedIds.size > 0 ? 'Sélection centrée dans le gabarit.' : 'Composition centrée dans le gabarit.'
  );
}

function packSelectedTiles(axis) {
  const selected = state.tiles.filter(t => ui.selectedIds.has(t.id));
  if (selected.length < 2) return;
  const gap = state.project.gap;
  const proposed = new Map();

  if (axis === 'row') {
    const sorted = [...selected].sort((a, b) => a.x - b.x || a.y - b.y);
    let cursorX = sorted[0].x;
    const baseY = Math.min(...sorted.map(t => t.y));
    for (const t of sorted) {
      proposed.set(t.id, { x: cursorX, y: baseY });
      cursorX += t.w + gap;
    }
    applyTileLayoutProposal(proposed, 'Tuiles accolées en ligne avec joint exact.');
  } else {
    const sorted = [...selected].sort((a, b) => a.y - b.y || a.x - b.x);
    let cursorY = sorted[0].y;
    const baseX = Math.min(...sorted.map(t => t.x));
    for (const t of sorted) {
      proposed.set(t.id, { x: baseX, y: cursorY });
      cursorY += t.h + gap;
    }
    applyTileLayoutProposal(proposed, 'Tuiles accolées en colonne avec joint exact.');
  }
}

function distributeSelectedTiles(axis) {
  const selected = state.tiles.filter(t => ui.selectedIds.has(t.id));
  if (selected.length < 3) return;
  const gap = state.project.gap;
  const proposed = new Map();

  if (axis === 'h') {
    const sorted = [...selected].sort((a, b) => a.x - b.x);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const middleWidth = sorted.slice(1, -1).reduce((acc, t) => acc + t.w, 0);
    const freeSpace = (last.x - (first.x + first.w)) - middleWidth;
    const step = freeSpace / (sorted.length - 1);
    if (step < gap - EPS) {
      showToast('Espace insuffisant pour répartir horizontalement en respectant le joint.', 'warn');
      return;
    }
    let cursor = first.x + first.w + step;
    for (let i = 1; i < sorted.length - 1; i++) {
      proposed.set(sorted[i].id, { x: cursor, y: sorted[i].y });
      cursor += sorted[i].w + step;
    }
    applyTileLayoutProposal(proposed, 'Espacement horizontal réparti uniformément.');
  } else {
    const sorted = [...selected].sort((a, b) => a.y - b.y);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const middleHeight = sorted.slice(1, -1).reduce((acc, t) => acc + t.h, 0);
    const freeSpace = (last.y - (first.y + first.h)) - middleHeight;
    const step = freeSpace / (sorted.length - 1);
    if (step < gap - EPS) {
      showToast('Espace insuffisant pour répartir verticalement en respectant le joint.', 'warn');
      return;
    }
    let cursor = first.y + first.h + step;
    for (let i = 1; i < sorted.length - 1; i++) {
      proposed.set(sorted[i].id, { x: sorted[i].x, y: cursor });
      cursor += sorted[i].h + step;
    }
    applyTileLayoutProposal(proposed, 'Espacement vertical réparti uniformément.');
  }
}

/* -------------------------------------------------------------------------- */
/*  Multi-Image Loading, Zone Assignment & Framing                            */
/* -------------------------------------------------------------------------- */

function loadImageElement(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image illisible'));
    img.src = dataUrl;
  });
}

function fitImageEntryToBox(entry, el, boxMinX, boxMinY, boxW, boxH) {
  if (!entry || !el || !el.naturalWidth) return;
  const cx = boxMinX + boxW / 2;
  const cy = boxMinY + boxH / 2;
  const scale = Math.max(boxW / el.naturalWidth, boxH / el.naturalHeight);
  entry.x = round1(cx);
  entry.y = round1(cy);
  entry.scale = Math.round(scale * 10000) / 10000;
  entry.rotation = 0;
}

function fitActiveImageToTarget() {
  const entry = getActiveImageEntry();
  if (!entry) return;
  const asset = imageAssets.get(entry.id);
  if (!asset?.el) return;
  const bounds = computeAssemblyBounds(state.tiles, state.project);
  const refW = (bounds.paintMaxX - bounds.paintMinX) || state.project.targetW;
  const refH = (bounds.paintMaxY - bounds.paintMinY) || state.project.targetH;
  fitImageEntryToBox(entry, asset.el, bounds.paintMinX, bounds.paintMinY, refW, refH);
  persistState();
  syncAllUI();
}

function fitActiveImageToZone() {
  const entry = getActiveImageEntry();
  if (!entry) return;
  const asset = imageAssets.get(entry.id);
  if (!asset?.el) return;

  // Tiles explicitly assigned to this image (or all tiles using it as default)
  let zoneTiles = state.tiles.filter(t => t.imageId === entry.id);
  if (!zoneTiles.length && state.project.bgImageId === entry.id) {
    zoneTiles = state.tiles.filter(t => !t.imageId);
  }
  if (!zoneTiles.length) {
    fitActiveImageToTarget();
    return;
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const t of zoneTiles) {
    minX = Math.min(minX, t.x);
    minY = Math.min(minY, t.y);
    maxX = Math.max(maxX, t.x + t.w);
    maxY = Math.max(maxY, t.y + t.h);
  }
  fitImageEntryToBox(entry, asset.el, minX, minY, maxX - minX, maxY - minY);
  persistState();
  syncAllUI();
  showToast(`Image recadrée sur sa zone (${zoneTiles.length} tuile${zoneTiles.length > 1 ? 's' : ''}).`, 'ok');
}

async function addImageFromDataUrl(dataUrl, fileName = 'Image', autoFit = true, customEntry = null) {
  const el = await loadImageElement(dataUrl);
  const id = customEntry?.id || nextUid('img');
  const color = customEntry?.color || IMAGE_COLORS[state.images.length % IMAGE_COLORS.length];
  const entry = customEntry || {
    id,
    name: fileName || `Image ${state.images.length + 1}`,
    x: state.project.targetW / 2,
    y: state.project.targetH / 2,
    scale: 0.5,
    rotation: 0,
    color,
  };

  imageAssets.set(id, { el, dataUrl });
  if (!state.images.some(i => i.id === id)) {
    state.images.push(entry);
  }
  ui.activeImageId = id;
  if (!state.project.bgImageId) {
    state.project.bgImageId = id;
  }

  // If tiles are currently selected and this is an additional image, auto-assign it to those tiles!
  let assignedToSelection = false;
  if (autoFit && state.images.length > 1 && ui.selectedIds.size > 0) {
    for (const t of state.tiles) {
      if (ui.selectedIds.has(t.id)) {
        t.imageId = id;
      }
    }
    assignedToSelection = true;
    pushHistory();
  }

  if (autoFit) {
    if (assignedToSelection) {
      fitActiveImageToZone();
    } else {
      fitActiveImageToTarget();
    }
  } else {
    persistState();
    syncAllUI();
  }
  return entry;
}

function handleImageFiles(fileList) {
  const files = [...(fileList || [])].filter(f => f && f.type.startsWith('image/'));
  if (!files.length) {
    showToast('Format non supporté. Utilisez JPG, PNG ou WebP.', 'warn');
    return;
  }
  for (const file of files) {
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const dataUrl = ev.target.result;
        const entry = await addImageFromDataUrl(dataUrl, file.name, true);
        await saveImageAssetToIdb(entry.id, dataUrl);
        showToast(`Image ajoutée : ${file.name}`, 'ok');
      } catch {
        showToast(`Impossible de charger ${file.name}.`, 'err');
      }
    };
    reader.readAsDataURL(file);
  }
}

function assignActiveImageToSelectedTiles() {
  const entry = getActiveImageEntry();
  if (!entry) return;
  if (!ui.selectedIds.size) {
    showToast('Sélectionnez d\'abord une ou plusieurs tuiles.', 'warn');
    return;
  }
  let count = 0;
  for (const t of state.tiles) {
    if (ui.selectedIds.has(t.id)) {
      t.imageId = entry.id;
      count++;
    }
  }
  if (count > 0) {
    pushHistory();
    persistState();
    syncAllUI();
    showToast(`« ${entry.name} » affectée à ${count} tuile${count > 1 ? 's' : ''}.`, 'ok');
  }
}

function setActiveImageAsBacking() {
  const entry = getActiveImageEntry();
  if (!entry) return;
  state.project.bgImageId = entry.id;
  persistState();
  syncAllUI();
  showToast(`« ${entry.name} » définie comme image par défaut et fond.`, 'ok');
}

async function removeImageById(imgId) {
  state.images = state.images.filter(i => i.id !== imgId);
  imageAssets.delete(imgId);
  await saveImageAssetToIdb(imgId, null);

  for (const t of state.tiles) {
    if (t.imageId === imgId) t.imageId = null;
  }
  if (state.project.bgImageId === imgId) {
    state.project.bgImageId = state.images[0]?.id || null;
  }
  if (ui.activeImageId === imgId) {
    ui.activeImageId = state.images[0]?.id || null;
  }
  persistState();
  syncAllUI();
}

/* -------------------------------------------------------------------------- */
/*  Canvas Viewport & Rendering ("Fenêtre à carreaux")                        */
/* -------------------------------------------------------------------------- */

const canvas = document.getElementById('workspaceCanvas');
const ctx = canvas.getContext('2d');

function worldToScreen(wx, wy) {
  return {
    x: wx * ui.view.zoom + ui.view.offsetX,
    y: wy * ui.view.zoom + ui.view.offsetY,
  };
}

function screenToWorld(sx, sy) {
  return {
    x: (sx - ui.view.offsetX) / ui.view.zoom,
    y: (sy - ui.view.offsetY) / ui.view.zoom,
  };
}

function fitViewportToContent() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  let minX = 0, minY = 0, maxX = state.project.targetW, maxY = state.project.targetH;
  const b = computeAssemblyBounds(state.tiles, state.project);
  if (b.boardW > 0 && b.boardH > 0) {
    if (ui.purePreview) {
      minX = b.boardMinX;
      minY = b.boardMinY;
      maxX = b.boardMinX + b.boardW;
      maxY = b.boardMinY + b.boardH;
    } else {
      minX = Math.min(0, b.boardMinX);
      minY = Math.min(0, b.boardMinY);
      maxX = Math.max(state.project.targetW, b.boardMinX + b.boardW);
      maxY = Math.max(state.project.targetH, b.boardMinY + b.boardH);
    }
  }

  const contentW = Math.max(100, maxX - minX);
  const contentH = Math.max(100, maxY - minY);
  const pad = ui.purePreview ? 48 : 56;
  const zoom = Math.min((rect.width - pad * 2) / contentW, (rect.height - pad * 2) / contentH);
  ui.view.zoom = Math.max(0.15, Math.min(3.5, zoom));
  ui.view.offsetX = (rect.width - contentW * ui.view.zoom) / 2 - minX * ui.view.zoom;
  ui.view.offsetY = (rect.height - contentH * ui.view.zoom) / 2 - minY * ui.view.zoom;
  renderCanvas();
  updateZoomLabel();
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  renderCanvas();
}

function drawImageEntry(c, entry, el) {
  if (!entry || !el || !el.naturalWidth) return;
  c.save();
  c.translate(entry.x, entry.y);
  c.rotate((entry.rotation * Math.PI) / 180);
  c.scale(entry.scale, entry.scale);
  c.drawImage(el, -el.naturalWidth / 2, -el.naturalHeight / 2);
  c.restore();
}

function renderCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const targetW = Math.max(1, Math.round(rect.width * dpr));
  const targetH = Math.max(1, Math.round(rect.height * dpr));
  if (rect.width > 0 && rect.height > 0 && (canvas.width !== targetW || canvas.height !== targetH)) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const cw = canvas.width / dpr;
  const ch = canvas.height / dpr;

  ctx.save();
  ctx.scale(dpr, dpr);

  // 1. Studio / Gallery backdrop
  ctx.fillStyle = ui.purePreview ? '#ECEAE4' : '#F1F3F5';
  ctx.fillRect(0, 0, cw, ch);

  // Subtle dot grid in edit mode
  if (!ui.purePreview) {
    const stepMm = ui.view.zoom < 0.45 ? 100 : 50;
    const stepPx = stepMm * ui.view.zoom;
    const startX = ((ui.view.offsetX % stepPx) + stepPx) % stepPx;
    const startY = ((ui.view.offsetY % stepPx) + stepPx) % stepPx;
    ctx.fillStyle = '#CBD5E1';
    for (let x = startX; x < cw; x += stepPx) {
      for (let y = startY; y < ch; y += stepPx) {
        ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
      }
    }
  }

  // Transform into world-mm coordinate space
  ctx.save();
  ctx.translate(ui.view.offsetX, ui.view.offsetY);
  ctx.scale(ui.view.zoom, ui.view.zoom);

  const bounds = computeAssemblyBounds(state.tiles, state.project);
  const hasTiles = state.tiles.length > 0;
  const anyImgLoaded = hasAnyLoadedImage();
  const backingImg = getBackingImage();
  const activeEntry = getActiveImageEntry();
  const activeEl = activeEntry ? imageAssets.get(activeEntry.id)?.el : null;
  const showBoard = bounds.boardW > 0 && bounds.boardH > 0 && (hasTiles || (anyImgLoaded && state.project.boardScope === 'target'));
  const gapRegions = computeGapRegions(state.tiles, bounds, state.project);

  // 2a. Faint ghost of ACTIVE image OUTSIDE the board in Image Edit Mode
  if (!ui.purePreview && activeEntry && activeEl && ui.mode === 'image') {
    ctx.save();
    ctx.globalAlpha = 0.22;
    drawImageEntry(ctx, activeEntry, activeEl);
    ctx.restore();
  }

  // 2b. Backing board (opaque matte magenta / chosen color)
  if (showBoard) {
    ctx.save();
    ctx.shadowColor = ui.purePreview ? 'rgba(15, 23, 42, 0.22)' : 'rgba(15, 23, 42, 0.12)';
    ctx.shadowBlur = ui.purePreview ? 28 : 14;
    ctx.shadowOffsetY = ui.purePreview ? 12 : 5;
    ctx.fillStyle = state.project.bgColor;
    ctx.fillRect(bounds.boardMinX, bounds.boardMinY, bounds.boardW, bounds.boardH);
    ctx.restore();

    // 2c. Large open zones painted directly on backing board + narrow seams masked in bgColor
    if (backingImg && state.project.largeGapMode === 'image') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(
        bounds.paintMinX,
        bounds.paintMinY,
        bounds.paintMaxX - bounds.paintMinX,
        bounds.paintMaxY - bounds.paintMinY
      );
      ctx.clip();
      drawImageEntry(ctx, backingImg.entry, backingImg.el);

      // Re-mask narrow edge-to-edge joints (<= factor * gap) in solid backing color
      ctx.fillStyle = state.project.bgColor;
      for (const r of gapRegions.narrowRects) {
        ctx.fillRect(r.x, r.y, r.w, r.h);
      }
      ctx.restore();
    } else if (!ui.purePreview && activeEntry && activeEl && ui.mode === 'image') {
      // Classic solid-board framing ghost inside board when largeGapMode === 'solid'
      ctx.save();
      ctx.beginPath();
      ctx.rect(bounds.boardMinX, bounds.boardMinY, bounds.boardW, bounds.boardH);
      ctx.clip();
      ctx.globalAlpha = 0.22;
      drawImageEntry(ctx, activeEntry, activeEl);
      ctx.restore();
    }
  } else if (!ui.purePreview) {
    // Empty target frame preview with subtle tint of background color
    ctx.fillStyle = state.project.bgColor;
    ctx.globalAlpha = 0.12;
    ctx.fillRect(0, 0, state.project.targetW, state.project.targetH);
    ctx.globalAlpha = 1;
  }

  // 4. Render each tile in strict "Fenêtre à carreaux" optical mode (per-tile multi-image)
  const numbered = getNumberedTiles(state.tiles);
  const codeById = new Map(numbered.map(t => [t.id, t.code]));
  const showColorDots = state.images.length >= 2;

  for (const tile of state.tiles) {
    const isSelected = !ui.purePreview && ui.selectedIds.has(tile.id);
    const isInvalid = !ui.purePreview && ui.drag && ui.drag.type === 'move-tiles' && ui.drag.invalid && ui.selectedIds.has(tile.id);
    const tileImg = getTileImage(tile);

    ctx.save();
    // Subtle physical wood panel elevation shadow on the magenta backing board
    if (ui.purePreview) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 4 / ui.view.zoom;
      ctx.shadowOffsetX = 0.6;
      ctx.shadowOffsetY = 1.2;
    }

    // Tile base fill (birch wood cream if no image, crisp white under image)
    ctx.fillStyle = tileImg ? '#FFFFFF' : '#F6EFE6';
    ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
    ctx.restore();

    // Clip to exact tile boundary -> projects continuous world-mm image through window
    if (tileImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(tile.x, tile.y, tile.w, tile.h);
      ctx.clip();
      drawImageEntry(ctx, tileImg.entry, tileImg.el);
      ctx.restore();
    }

    // Subtle wood-edge bevel highlight in pure preview
    if (ui.purePreview) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 0.8 / ui.view.zoom;
      ctx.strokeRect(tile.x, tile.y, tile.w, tile.h);
    }

    // Edit-mode overlays (borders, ID badge, dimensions, multi-image color dot)
    if (!ui.purePreview) {
      ctx.lineWidth = (isSelected ? 2.4 : 1) / ui.view.zoom;
      ctx.strokeStyle = isInvalid
        ? '#EF4444'
        : isSelected
          ? '#0F172A'
          : 'rgba(15, 23, 42, 0.35)';
      ctx.strokeRect(tile.x, tile.y, tile.w, tile.h);

      if (isInvalid) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
      }

      // Crisp pill label showing Tile ID & Dimensions
      const minDimPx = Math.min(tile.w, tile.h) * ui.view.zoom;
      if (minDimPx >= 36) {
        const code = codeById.get(tile.id) || '';
        const label = `${code} · ${tile.w}×${tile.h}`;
        const fontSize = Math.max(9, Math.min(12, minDimPx * 0.16)) / ui.view.zoom;
        ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        const textW = ctx.measureText(label).width;
        const padX = 5 / ui.view.zoom;
        const padY = 3 / ui.view.zoom;
        const dotSpace = (showColorDots && tileImg) ? (10 / ui.view.zoom) : 0;
        const boxW = textW + padX * 2 + dotSpace;
        const boxH = fontSize + padY * 2;
        const bx = tile.x + 5 / ui.view.zoom;
        const by = tile.y + 5 / ui.view.zoom;

        ctx.fillStyle = isSelected ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.86)';
        ctx.fillRect(bx, by, boxW, boxH);

        if (showColorDots && tileImg) {
          ctx.beginPath();
          ctx.arc(bx + padX + 3 / ui.view.zoom, by + boxH / 2, 3.2 / ui.view.zoom, 0, Math.PI * 2);
          ctx.fillStyle = tileImg.entry.color || '#0284C7';
          ctx.fill();
        }

        ctx.fillStyle = isSelected ? '#FFFFFF' : '#0F172A';
        ctx.textBaseline = 'top';
        ctx.fillText(label, bx + padX + dotSpace, by + padY);
      }

      // Quick corner action buttons (× delete on every tile, ↻ rotate on hovered/selected rectangular tiles)
      if (ui.mode === 'tiles') {
        const btns = getTileActionButtons(tile);
        if (btns.delRect) {
          const r = btns.delRect;
          const isDelHover = ui.hoveredAction?.action === 'delete' && ui.hoveredAction?.tileId === tile.id;
          ctx.save();
          ctx.fillStyle = isDelHover ? '#DC2626' : 'rgba(255, 255, 255, 0.88)';
          ctx.strokeStyle = isDelHover ? '#B91C1C' : 'rgba(15, 23, 42, 0.25)';
          ctx.lineWidth = 1 / ui.view.zoom;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(r.x, r.y, r.w, r.h, 3.5 / ui.view.zoom);
          } else {
            ctx.rect(r.x, r.y, r.w, r.h);
          }
          ctx.fill();
          ctx.stroke();

          // Crisp × glyph drawn as vector lines
          const pad = r.w * 0.28;
          ctx.strokeStyle = isDelHover ? '#FFFFFF' : '#334155';
          ctx.lineWidth = 1.6 / ui.view.zoom;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(r.x + pad, r.y + pad);
          ctx.lineTo(r.x + r.w - pad, r.y + r.h - pad);
          ctx.moveTo(r.x + r.w - pad, r.y + pad);
          ctx.lineTo(r.x + pad, r.y + r.h - pad);
          ctx.stroke();
          ctx.restore();
        }

        if (btns.rotRect && (isSelected || ui.hoveredTileId === tile.id)) {
          const r = btns.rotRect;
          const isRotHover = ui.hoveredAction?.action === 'rotate' && ui.hoveredAction?.tileId === tile.id;
          ctx.save();
          ctx.fillStyle = isRotHover ? '#0F172A' : 'rgba(255, 255, 255, 0.88)';
          ctx.strokeStyle = isRotHover ? '#0F172A' : 'rgba(15, 23, 42, 0.25)';
          ctx.lineWidth = 1 / ui.view.zoom;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(r.x, r.y, r.w, r.h, 3.5 / ui.view.zoom);
          } else {
            ctx.rect(r.x, r.y, r.w, r.h);
          }
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isRotHover ? '#FFFFFF' : '#334155';
          ctx.font = `700 ${11 / ui.view.zoom}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('↻', r.x + r.w / 2, r.y + r.h / 2 + 0.5 / ui.view.zoom);
          ctx.restore();
        }
      }
    }
  }

  // 5. Target Guide Frame + Inset Margin Guide (dashed, non-blocking)
  if (!ui.purePreview) {
    const usable = getUsableTargetBox();
    ctx.save();
    ctx.setLineDash([7 / ui.view.zoom, 5 / ui.view.zoom]);
    ctx.lineWidth = 1.5 / ui.view.zoom;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.strokeRect(0, 0, state.project.targetW, state.project.targetH);

    // Draw inner margin-cropped usable guide when outerMargin > 0
    if (usable.m > 0 && usable.w > 0 && usable.h > 0) {
      ctx.setLineDash([4 / ui.view.zoom, 4 / ui.view.zoom]);
      ctx.lineWidth = 1.1 / ui.view.zoom;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.strokeRect(usable.left, usable.top, usable.w, usable.h);
    }
    ctx.setLineDash([]);

    // Label top-left of target frame
    const fSize = 11 / ui.view.zoom;
    ctx.font = `600 ${fSize}px system-ui, sans-serif`;
    ctx.fillStyle = '#475569';
    ctx.textBaseline = 'bottom';
    const guideText = usable.m > 0
      ? `Gabarit : ${state.project.targetW} × ${state.project.targetH} mm (zone utile : ${Math.round(usable.w)} × ${Math.round(usable.h)} mm)`
      : `Gabarit cible : ${state.project.targetW} × ${state.project.targetH} mm`;
    ctx.fillText(guideText, 0, -6 / ui.view.zoom);
    ctx.restore();

    // 5b. Composition Guides (Halves 1/2 & Thirds 1/3)
    if (state.project.showHalves || state.project.showThirds) {
      const compGuides = getCompositionGuides();
      const labelFs = 9.5 / ui.view.zoom;
      ctx.save();
      ctx.font = `600 ${labelFs}px ui-monospace, SFMono-Regular, Menlo, monospace`;

      for (const gx of compGuides.xs) {
        const color = gx.kind === 'half' ? 'rgba(2, 132, 199, 0.85)' : 'rgba(217, 119, 6, 0.85)';
        ctx.beginPath();
        ctx.moveTo(gx.pos, usable.top);
        ctx.lineTo(gx.pos, usable.bottom);
        // Subtle white halo for readability on dark images
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 2.6 / ui.view.zoom;
        ctx.stroke();
        // Crisp dashed guide line
        ctx.setLineDash([5 / ui.view.zoom, 4 / ui.view.zoom]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2 / ui.view.zoom;
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(gx.label, gx.pos, state.project.targetH + 4 / ui.view.zoom);
      }

      for (const gy of compGuides.ys) {
        const color = gy.kind === 'half' ? 'rgba(2, 132, 199, 0.85)' : 'rgba(217, 119, 6, 0.85)';
        ctx.beginPath();
        ctx.moveTo(usable.left, gy.pos);
        ctx.lineTo(usable.right, gy.pos);
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 2.6 / ui.view.zoom;
        ctx.stroke();
        ctx.setLineDash([5 / ui.view.zoom, 4 / ui.view.zoom]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2 / ui.view.zoom;
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(gy.label, -5 / ui.view.zoom, gy.pos);
      }

      // Rule-of-thirds power-point intersection markers
      if (state.project.showThirds) {
        const thirdXs = compGuides.xs.filter(g => g.kind === 'third');
        const thirdYs = compGuides.ys.filter(g => g.kind === 'third');
        for (const gx of thirdXs) {
          for (const gy of thirdYs) {
            ctx.beginPath();
            ctx.arc(gx.pos, gy.pos, 3.5 / ui.view.zoom, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(217, 119, 6, 0.95)';
            ctx.lineWidth = 1.4 / ui.view.zoom;
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
  }

  // 6. Active Snap Alignment Guides
  if (!ui.purePreview && ui.snapGuides.length) {
    ctx.save();
    ctx.strokeStyle = '#0EA5E9';
    ctx.lineWidth = 1.2 / ui.view.zoom;
    ctx.setLineDash([4 / ui.view.zoom, 4 / ui.view.zoom]);
    for (const g of ui.snapGuides) {
      ctx.beginPath();
      if (g.type === 'v') {
        ctx.moveTo(g.pos, -2000);
        ctx.lineTo(g.pos, 4000);
      } else {
        ctx.moveTo(-2000, g.pos);
        ctx.lineTo(4000, g.pos);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // 7. Marquee selection box
  if (!ui.purePreview && ui.drag && ui.drag.type === 'marquee') {
    const { startWorld, curWorld } = ui.drag;
    const mx = Math.min(startWorld.x, curWorld.x);
    const my = Math.min(startWorld.y, curWorld.y);
    const mw = Math.abs(curWorld.x - startWorld.x);
    const mh = Math.abs(curWorld.y - startWorld.y);
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1 / ui.view.zoom;
    ctx.setLineDash([4 / ui.view.zoom, 3 / ui.view.zoom]);
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeRect(mx, my, mw, mh);
    ctx.restore();
  }

  ctx.restore(); // exit world space
  ctx.restore(); // exit dpr
}

/* -------------------------------------------------------------------------- */
/*  Pointer & Keyboard Interaction on Canvas                                  */
/* -------------------------------------------------------------------------- */

function getTileActionButtons(tile) {
  const z = ui.view.zoom;
  const wPx = tile.w * z;
  const hPx = tile.h * z;
  const minSidePx = Math.min(wPx, hPx);
  let delRect = null;
  let rotRect = null;

  if (wPx >= 26 && hPx >= 22) {
    const btnPx = Math.min(16, Math.max(10, minSidePx * 0.24));
    const marginPx = Math.min(4, Math.max(2, minSidePx * 0.06));
    const s = btnPx / z;
    const m = marginPx / z;
    delRect = {
      x: tile.x + tile.w - s - m,
      y: tile.y + m,
      w: s,
      h: s,
    };
    if (tile.w !== tile.h && wPx >= 52) {
      rotRect = {
        x: delRect.x - s - (3 / z),
        y: delRect.y,
        w: s,
        h: s,
      };
    }
  }
  return { delRect, rotRect };
}

function pointInRect(px, py, r) {
  return r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function hitTestTileAction(wx, wy) {
  if (ui.purePreview || ui.mode !== 'tiles') return null;
  for (let i = state.tiles.length - 1; i >= 0; i--) {
    const t = state.tiles[i];
    const btns = getTileActionButtons(t);
    if (pointInRect(wx, wy, btns.delRect)) {
      return { action: 'delete', tile: t };
    }
    if ((ui.selectedIds.has(t.id) || ui.hoveredTileId === t.id) && pointInRect(wx, wy, btns.rotRect)) {
      return { action: 'rotate', tile: t };
    }
  }
  return null;
}

function hitTestTile(wx, wy) {
  for (let i = state.tiles.length - 1; i >= 0; i--) {
    const t = state.tiles[i];
    if (wx >= t.x && wx <= t.x + t.w && wy >= t.y && wy <= t.y + t.h) {
      return t;
    }
  }
  return null;
}

canvas.addEventListener('pointerdown', (e) => {
  // Move keyboard focus to canvas so Suppr/R/Ctrl+A/Arrows always target tiles, never a stale <input>
  canvas.focus({ preventScroll: true });

  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  const world = screenToWorld(sx, sy);

  // Middle click, Space+drag, or Pure Preview -> pan viewport
  if (e.button === 1 || ui.spacePressed || ui.purePreview) {
    canvas.setPointerCapture(e.pointerId);
    ui.drag = {
      type: 'pan-view',
      startScreenX: sx,
      startScreenY: sy,
      origOffsetX: ui.view.offsetX,
      origOffsetY: ui.view.offsetY,
    };
    return;
  }

  if (ui.mode === 'image') {
    const activeEntry = getActiveImageEntry();
    if (!activeEntry || !imageAssets.get(activeEntry.id)?.el) {
      showToast('Importez d\'abord une image pour la caler.', 'warn');
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    ui.drag = {
      type: 'pan-image',
      imageId: activeEntry.id,
      startWorldX: world.x,
      startWorldY: world.y,
      origImgX: activeEntry.x,
      origImgY: activeEntry.y,
    };
    return;
  }

  // Mode Tuiles: check quick corner buttons (× delete / ↻ rotate) first!
  const actionHit = hitTestTileAction(world.x, world.y);
  if (actionHit) {
    if (actionHit.action === 'delete') {
      deleteTileById(actionHit.tile.id);
    } else if (actionHit.action === 'rotate') {
      rotateSingleTile(actionHit.tile.id);
    }
    return;
  }

  canvas.setPointerCapture(e.pointerId);

  const hit = hitTestTile(world.x, world.y);
  const additive = e.shiftKey || e.ctrlKey || e.metaKey;
  if (hit) {
    if (additive) {
      if (ui.selectedIds.has(hit.id)) ui.selectedIds.delete(hit.id);
      else ui.selectedIds.add(hit.id);
    } else if (!ui.selectedIds.has(hit.id)) {
      ui.selectedIds = new Set([hit.id]);
    }

    const origPositions = new Map();
    for (const id of ui.selectedIds) {
      const t = state.tiles.find(tile => tile.id === id);
      if (t) origPositions.set(id, { x: t.x, y: t.y });
    }

    ui.drag = {
      type: 'move-tiles',
      anchorId: hit.id,
      startWorldX: world.x,
      startWorldY: world.y,
      origPositions,
      invalid: false,
      moved: false,
    };
    canvas.style.cursor = 'grabbing';
    syncSelectionToolbar();
    renderCanvas();
  } else {
    if (!additive) ui.selectedIds.clear();
    ui.drag = {
      type: 'marquee',
      startWorld: world,
      curWorld: world,
    };
    syncSelectionToolbar();
    renderCanvas();
  }
});

canvas.addEventListener('dblclick', (e) => {
  if (ui.purePreview || ui.mode !== 'tiles') return;
  const rect = canvas.getBoundingClientRect();
  const world = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
  if (hitTestTileAction(world.x, world.y)) return;
  const hit = hitTestTile(world.x, world.y);
  if (hit) {
    rotateSingleTile(hit.id);
  }
});

canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  const world = screenToWorld(sx, sy);

  if (!ui.drag) {
    if (!ui.purePreview && ui.mode === 'tiles' && !ui.spacePressed) {
      const actionHit = hitTestTileAction(world.x, world.y);
      const tileHit = hitTestTile(world.x, world.y);
      const newHoverTile = tileHit ? tileHit.id : null;
      const newAction = actionHit ? { action: actionHit.action, tileId: actionHit.tile.id } : null;

      const changed =
        newHoverTile !== ui.hoveredTileId ||
        newAction?.action !== ui.hoveredAction?.action ||
        newAction?.tileId !== ui.hoveredAction?.tileId;

      ui.hoveredTileId = newHoverTile;
      ui.hoveredAction = newAction;

      if (newAction) canvas.style.cursor = 'pointer';
      else if (newHoverTile) canvas.style.cursor = 'grab';
      else canvas.style.cursor = 'default';

      if (changed) renderCanvas();
    }
    return;
  }

  if (ui.drag.type === 'pan-view') {
    ui.view.offsetX = ui.drag.origOffsetX + (sx - ui.drag.startScreenX);
    ui.view.offsetY = ui.drag.origOffsetY + (sy - ui.drag.startScreenY);
    renderCanvas();
    return;
  }

  if (ui.drag.type === 'pan-image') {
    const entry = state.images.find(i => i.id === ui.drag.imageId);
    if (entry) {
      entry.x = round1(ui.drag.origImgX + (world.x - ui.drag.startWorldX));
      entry.y = round1(ui.drag.origImgY + (world.y - ui.drag.startWorldY));
      renderCanvas();
    }
    return;
  }

  if (ui.drag.type === 'marquee') {
    ui.drag.curWorld = world;
    renderCanvas();
    return;
  }

  if (ui.drag.type === 'move-tiles') {
    const dx = world.x - ui.drag.startWorldX;
    const dy = world.y - ui.drag.startWorldY;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) ui.drag.moved = true;

    const anchorOrig = ui.drag.origPositions.get(ui.drag.anchorId);
    const anchorTile = state.tiles.find(t => t.id === ui.drag.anchorId);
    if (!anchorOrig || !anchorTile) return;

    const snap = snapTilePosition(
      anchorOrig.x + dx,
      anchorOrig.y + dy,
      anchorTile.w,
      anchorTile.h,
      ui.selectedIds
    );
    const snappedDx = snap.x - anchorOrig.x;
    const snappedDy = snap.y - anchorOrig.y;

    let anyCollision = false;
    for (const id of ui.selectedIds) {
      const t = state.tiles.find(tile => tile.id === id);
      const orig = ui.drag.origPositions.get(id);
      if (!t || !orig) continue;
      const nx = round1(orig.x + snappedDx);
      const ny = round1(orig.y + snappedDy);
      t.x = nx;
      t.y = ny;
      if (hasCollision({ x: nx, y: ny, w: t.w, h: t.h }, ui.selectedIds)) {
        anyCollision = true;
      }
    }

    ui.drag.invalid = anyCollision;
    ui.snapGuides = anyCollision ? [] : snap.guides;
    renderCanvas();
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (!ui.drag) return;
  const drag = ui.drag;
  ui.drag = null;
  ui.snapGuides = [];

  if (drag.type === 'pan-image') {
    persistState();
    syncImageControls();
  } else if (drag.type === 'marquee') {
    const mx1 = Math.min(drag.startWorld.x, drag.curWorld.x);
    const my1 = Math.min(drag.startWorld.y, drag.curWorld.y);
    const mx2 = Math.max(drag.startWorld.x, drag.curWorld.x);
    const my2 = Math.max(drag.startWorld.y, drag.curWorld.y);
    if (mx2 - mx1 > 3 || my2 - my1 > 3) {
      for (const t of state.tiles) {
        if (t.x + t.w >= mx1 && t.x <= mx2 && t.y + t.h >= my1 && t.y <= my2) {
          ui.selectedIds.add(t.id);
        }
      }
    }
    syncSelectionToolbar();
  } else if (drag.type === 'move-tiles') {
    canvas.style.cursor = 'grab';
    if (drag.invalid) {
      // Revert to last valid positions
      for (const [id, orig] of drag.origPositions.entries()) {
        const t = state.tiles.find(tile => tile.id === id);
        if (t) { t.x = orig.x; t.y = orig.y; }
      }
      showToast('Position bloquée : chevauchement ou non-respect du joint.', 'warn');
    } else if (drag.moved) {
      pushHistory();
      persistState();
      syncMetricsAndInventory();
    }
  }
  renderCanvas();
});

canvas.addEventListener('pointerleave', () => {
  if (ui.hoveredTileId || ui.hoveredAction) {
    ui.hoveredTileId = null;
    ui.hoveredAction = null;
    renderCanvas();
  }
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;

  if (ui.mode === 'image' && !ui.purePreview && !e.ctrlKey) {
    const activeEntry = getActiveImageEntry();
    if (activeEntry && imageAssets.get(activeEntry.id)?.el) {
      // Zoom ACTIVE image around cursor in Image mode
      const before = screenToWorld(sx, sy);
      const newScale = Math.max(0.02, Math.min(5, activeEntry.scale * factor));
      const ratio = newScale / activeEntry.scale;
      activeEntry.x = round1(before.x - (before.x - activeEntry.x) * ratio);
      activeEntry.y = round1(before.y - (before.y - activeEntry.y) * ratio);
      activeEntry.scale = Math.round(newScale * 10000) / 10000;
      persistState();
      syncImageControls();
      renderCanvas();
      return;
    }
  }

  // Zoom viewport around cursor
  const worldBefore = screenToWorld(sx, sy);
  ui.view.zoom = Math.max(0.12, Math.min(4.5, ui.view.zoom * factor));
  ui.view.offsetX = sx - worldBefore.x * ui.view.zoom;
  ui.view.offsetY = sy - worldBefore.y * ui.view.zoom;
  updateZoomLabel();
  renderCanvas();
}, { passive: false });

// Drag & Drop local image onto canvas
canvas.addEventListener('dragover', (e) => {
  e.preventDefault();
  canvas.classList.add('ring-2', 'ring-slate-900');
});
canvas.addEventListener('dragleave', () => {
  canvas.classList.remove('ring-2', 'ring-slate-900');
});
canvas.addEventListener('drop', (e) => {
  e.preventDefault();
  canvas.classList.remove('ring-2', 'ring-slate-900');
  if (e.dataTransfer?.files?.length) {
    handleImageFiles(e.dataTransfer.files);
  }
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

  if (e.code === 'Space') {
    ui.spacePressed = true;
    canvas.style.cursor = 'grab';
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) redo(); else undo();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    redo();
    return;
  }
  if (e.key.toLowerCase() === 'p') {
    e.preventDefault();
    togglePurePreview();
    return;
  }
  if (ui.purePreview) return;

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
    e.preventDefault();
    selectAllTiles();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
    e.preventDefault();
    duplicateSelectedTiles();
    return;
  }

  const nudgeStep = e.shiftKey ? 5 : 1;
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    nudgeSelectedTiles(-nudgeStep, 0);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    nudgeSelectedTiles(nudgeStep, 0);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    nudgeSelectedTiles(0, -nudgeStep);
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    nudgeSelectedTiles(0, nudgeStep);
  } else if (e.key.toLowerCase() === 'r') {
    e.preventDefault();
    rotateSelectedTiles();
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault();
    deleteSelectedTiles();
  } else if (e.key === 'Escape') {
    ui.selectedIds.clear();
    syncSelectionToolbar();
    renderCanvas();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    ui.spacePressed = false;
    canvas.style.cursor = ui.mode === 'image' ? 'move' : 'default';
  }
});

/* -------------------------------------------------------------------------- */
/*  UI Rendering & DOM Bindings                                               */
/* -------------------------------------------------------------------------- */

function showToast(msg, type = 'ok') {
  const el = document.getElementById('toastBanner');
  if (!el) return;
  el.textContent = msg;
  el.className = `fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg text-xs font-medium shadow-lg transition-all ${
    type === 'warn'
      ? 'bg-amber-900 text-amber-50'
      : type === 'err'
        ? 'bg-red-700 text-white'
        : 'bg-slate-900 text-white'
  }`;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 3200);
}

function updateZoomLabel() {
  const el = document.getElementById('zoomLabel');
  if (el) el.textContent = `${Math.round(ui.view.zoom * 100)}%`;
}

function updateUndoRedoButtons() {
  const u = document.getElementById('btnUndo');
  const r = document.getElementById('btnRedo');
  if (u) u.disabled = ui.historyIndex <= 0;
  if (r) r.disabled = ui.historyIndex >= ui.history.length - 1;
}

function togglePurePreview(force) {
  ui.purePreview = typeof force === 'boolean' ? force : !ui.purePreview;
  const btn = document.getElementById('btnPurePreview');
  const exitBanner = document.getElementById('purePreviewExit');
  if (btn) {
    btn.classList.toggle('bg-slate-900', ui.purePreview);
    btn.classList.toggle('text-white', ui.purePreview);
    btn.classList.toggle('bg-white', !ui.purePreview);
    btn.classList.toggle('text-slate-700', !ui.purePreview);
  }
  if (exitBanner) {
    exitBanner.classList.toggle('hidden', !ui.purePreview);
  }
  fitViewportToContent();
}

function setMode(mode) {
  ui.mode = mode;
  document.getElementById('btnModeTiles')?.classList.toggle('bg-slate-900', mode === 'tiles');
  document.getElementById('btnModeTiles')?.classList.toggle('text-white', mode === 'tiles');
  document.getElementById('btnModeTiles')?.classList.toggle('bg-white', mode !== 'tiles');
  document.getElementById('btnModeTiles')?.classList.toggle('text-slate-700', mode !== 'tiles');

  document.getElementById('btnModeImage')?.classList.toggle('bg-slate-900', mode === 'image');
  document.getElementById('btnModeImage')?.classList.toggle('text-white', mode === 'image');
  document.getElementById('btnModeImage')?.classList.toggle('bg-white', mode !== 'image');
  document.getElementById('btnModeImage')?.classList.toggle('text-slate-700', mode !== 'image');

  canvas.style.cursor = mode === 'image' ? 'move' : 'default';
  renderCanvas();
}

function renderCatalogList() {
  const container = document.getElementById('catalogList');
  if (!container) return;
  container.innerHTML = '';

  for (const cat of state.catalog) {
    const used = getUsedCountForCatalogItem(cat);
    const hasLimit = cat.maxStock !== null && cat.maxStock !== '' && Number(cat.maxStock) > 0;
    const exhausted = hasLimit && used >= Number(cat.maxStock);
    const isRect = cat.w !== cat.h;
    const maxSide = Math.max(cat.w, cat.h);
    const iconW = Math.max(8, Math.round((cat.w / maxSide) * 16));
    const iconH = Math.max(8, Math.round((cat.h / maxSide) * 16));

    const row = document.createElement('div');
    row.className = 'flex items-center justify-between gap-1.5 p-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.disabled = exhausted;
    addBtn.className = `flex-1 text-left flex items-center gap-2 min-w-0 ${exhausted ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`;
    addBtn.innerHTML = `
      <span class="inline-flex items-center justify-center w-6 h-6 rounded bg-slate-100 text-slate-700 shrink-0">
        <span style="display:inline-block;width:${iconW}px;height:${iconH}px;border:1.5px solid #334155;border-radius:1.5px;background:#fff;"></span>
      </span>
      <span class="font-mono text-xs font-semibold text-slate-900 truncate">${cat.w} × ${cat.h} mm</span>
    `;
    addBtn.title = 'Cliquer pour placer cette tuile sur le plan de travail';
    addBtn.addEventListener('click', () => addTileFromCatalog(cat.id));

    if (isRect) {
      const orientBtn = document.createElement('button');
      orientBtn.type = 'button';
      orientBtn.className = 'w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 bg-slate-50 hover:bg-slate-200 text-slate-700 text-xs font-bold shrink-0 transition-colors';
      orientBtn.textContent = '↻';
      orientBtn.title = cat.w < cat.h
        ? `Passer en paysage (${cat.h} × ${cat.w} mm)`
        : `Passer en portrait (${cat.h} × ${cat.w} mm)`;
      orientBtn.addEventListener('click', () => {
        const tmp = cat.w;
        cat.w = cat.h;
        cat.h = tmp;
        persistState();
        renderCatalogList();
      });
      row.append(addBtn, orientBtn);
    } else {
      row.append(addBtn);
    }

    const stockInput = document.createElement('input');
    stockInput.type = 'number';
    stockInput.min = '1';
    stockInput.placeholder = '∞';
    stockInput.value = hasLimit ? cat.maxStock : '';
    stockInput.title = 'Stock max (laisser vide = illimité)';
    stockInput.className = 'w-12 px-1.5 py-1 text-[11px] font-mono text-center border border-slate-200 rounded bg-slate-50 focus:outline-none focus:border-slate-400';
    stockInput.addEventListener('change', () => {
      const val = parseInt(stockInput.value, 10);
      cat.maxStock = Number.isFinite(val) && val > 0 ? val : null;
      persistState();
      renderCatalogList();
    });

    const badge = document.createElement('span');
    badge.className = `text-[11px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
      exhausted ? 'bg-amber-100 text-amber-800 font-semibold' : 'bg-slate-100 text-slate-600'
    }`;
    badge.textContent = hasLimit ? `${used}/${cat.maxStock}` : `${used}`;
    badge.title = 'Utilisées / Stock max';

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'text-slate-400 hover:text-red-600 px-1 text-xs font-bold';
    delBtn.textContent = '×';
    delBtn.title = 'Supprimer ce format du catalogue';
    delBtn.addEventListener('click', () => {
      state.catalog = state.catalog.filter(c => c.id !== cat.id);
      persistState();
      renderCatalogList();
    });

    row.append(badge, stockInput, delBtn);
    container.appendChild(row);
  }
}

function syncSelectionToolbar() {
  const n = ui.selectedIds.size;
  const info = document.getElementById('selectionInfo');
  if (info) {
    info.textContent = n === 0
      ? 'Aucune tuile sélectionnée'
      : n === 1
        ? '1 tuile sélectionnée'
        : `${n} tuiles sélectionnées`;
  }
  const setDis = (id, dis) => {
    const el = document.getElementById(id);
    if (el) el.disabled = dis;
  };
  setDis('btnSelectAll', state.tiles.length === 0);
  setDis('btnDuplicateTile', n === 0);
  setDis('btnRotateTile', n === 0);
  setDis('btnDeleteTile', n === 0);
  setDis('btnSubdivide', n !== 1);
  setDis('btnMerge', n === 0);

  // Quick alignment & formatting buttons
  setDis('btnAlignLeft', n === 0);
  setDis('btnAlignCenterH', n === 0);
  setDis('btnAlignRight', n === 0);
  setDis('btnAlignTop', n === 0);
  setDis('btnAlignCenterV', n === 0);
  setDis('btnAlignBottom', n === 0);
  setDis('btnCenterInFrame', state.tiles.length === 0);
  setDis('btnPackRow', n < 2);
  setDis('btnPackCol', n < 2);
  setDis('btnDistH', n < 3);
  setDis('btnDistV', n < 3);

  // Multi-image assign button
  const hasActiveImg = !!getActiveImageEntry();
  setDis('btnAssignImgToTiles', !hasActiveImg || n === 0);
  setDis('btnSetImgAsBg', !hasActiveImg);
}

function syncMetricsAndInventory() {
  const inv = buildInventoryData(state.tiles, state.project);
  const boardAreaMm2 = Math.max(1, (inv.bounds.paintMaxX - inv.bounds.paintMinX) * (inv.bounds.paintMaxY - inv.bounds.paintMinY));
  const woodPct = Math.min(100, Math.round((inv.gapRegions.tilesAreaMm2 / boardAreaMm2) * 100));
  const openPct = state.project.largeGapMode === 'image'
    ? Math.min(100, Math.round((inv.gapRegions.openAreaMm2 / boardAreaMm2) * 100))
    : 0;
  const remainCm2 = Math.max(0, inv.gapRegions.openAreaMm2 / 100);

  document.getElementById('statAssemblyDims').textContent = state.tiles.length
    ? `${inv.bounds.tilesW} × ${inv.bounds.tilesH} mm`
    : '—';
  document.getElementById('statBoardDims').textContent = inv.bounds.boardW > 0
    ? `${inv.bounds.boardW} × ${inv.bounds.boardH} mm`
    : '—';
  document.getElementById('statRemainArea').textContent = state.project.largeGapMode === 'image'
    ? `${woodPct}% bois · ${openPct}% fond (${remainCm2.toFixed(0)} cm²)`
    : `${remainCm2.toFixed(0)} cm² (${woodPct}% bois)`;
  document.getElementById('statTotalTiles').textContent = `${inv.totalTiles} panneau${inv.totalTiles > 1 ? 'x' : ''}`;

  const invList = document.getElementById('inventoryBreakdown');
  if (invList) {
    if (!inv.rows.length) {
      invList.innerHTML = '<p class="text-xs text-slate-400 italic">Cliquez sur un format du catalogue ou utilisez « Remplir les vides ».</p>';
    } else {
      invList.innerHTML = inv.rows.map(r => `
        <div class="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
          <span class="font-mono text-slate-700">${r.label}</span>
          <span class="font-mono font-semibold text-slate-900">${r.count} u.</span>
        </div>
      `).join('');
    }
  }
}

function syncProjectInputs() {
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) el.value = val;
  };
  setVal('inputGap', state.project.gap);
  setVal('inputOuterMargin', state.project.outerMargin);
  setVal('inputBgColor', state.project.bgColor);
  setVal('inputBgHex', state.project.bgColor.toUpperCase());
  setVal('inputTargetW', state.project.targetW);
  setVal('inputTargetH', state.project.targetH);
  setVal('selectBoardScope', state.project.boardScope);
  setVal('selectLargeGapMode', state.project.largeGapMode);
  setVal('rangeLargeGapFactor', state.project.largeGapFactor);
  setVal('selectFillStrategy', state.fillStrategy);

  const setChk = (id, checked) => {
    const el = document.getElementById(id);
    if (el) el.checked = !!checked;
  };
  setChk('chkGuideHalves', state.project.showHalves);
  setChk('chkGuideThirds', state.project.showThirds);
  setChk('chkSnapGuides', state.project.snapToGuides);

  const threshRow = document.getElementById('largeGapThresholdRow');
  if (threshRow) threshRow.classList.toggle('hidden', state.project.largeGapMode !== 'image');
  const threshLabel = document.getElementById('largeGapThresholdLabel');
  if (threshLabel) {
    const cutoff = Math.round(state.project.gap * state.project.largeGapFactor * 10) / 10;
    threshLabel.textContent = `${state.project.largeGapFactor}× joint (> ${cutoff} mm)`;
  }
}

function renderImagesList() {
  const list = document.getElementById('imagesList');
  const countBadge = document.getElementById('imagesCountBadge');
  if (countBadge) {
    const n = state.images.length;
    countBadge.textContent = `${n} image${n > 1 ? 's' : ''}`;
  }
  if (!list) return;
  list.innerHTML = '';

  const active = getActiveImageEntry();
  for (const img of state.images) {
    const isActive = active && active.id === img.id;
    const isBg = state.project.bgImageId === img.id;
    const explicitTiles = state.tiles.filter(t => t.imageId === img.id).length;

    const row = document.createElement('div');
    row.className = `flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border text-xs transition-colors ${
      isActive
        ? 'border-slate-900 bg-slate-50'
        : 'border-slate-200 bg-white hover:border-slate-300'
    }`;

    const selectBtn = document.createElement('button');
    selectBtn.type = 'button';
    selectBtn.className = 'flex-1 flex items-center gap-1.5 min-w-0 text-left';
    selectBtn.innerHTML = `
      <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${img.color || '#0284C7'};"></span>
      <span class="truncate font-medium text-slate-800">${img.name || 'Image'}</span>
    `;
    selectBtn.title = 'Sélectionner cette image pour la caler ou l\'affecter';
    selectBtn.addEventListener('click', () => {
      ui.activeImageId = img.id;
      syncImageControls();
      syncSelectionToolbar();
      renderCanvas();
    });

    const tags = document.createElement('div');
    tags.className = 'flex items-center gap-1 shrink-0';
    if (isBg) {
      const bgTag = document.createElement('span');
      bgTag.className = 'text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-white';
      bgTag.textContent = 'Fond';
      tags.appendChild(bgTag);
    }
    if (explicitTiles > 0) {
      const tTag = document.createElement('span');
      tTag.className = 'text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600';
      tTag.textContent = `${explicitTiles}t`;
      tTag.title = `${explicitTiles} tuile${explicitTiles > 1 ? 's' : ''} affectée${explicitTiles > 1 ? 's' : ''}`;
      tags.appendChild(tTag);
    }

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'text-slate-400 hover:text-red-600 px-1 text-xs font-bold shrink-0';
    delBtn.textContent = '×';
    delBtn.title = 'Retirer cette image';
    delBtn.addEventListener('click', () => removeImageById(img.id));

    row.append(selectBtn, tags, delBtn);
    list.appendChild(row);
  }
}

function syncImageControls() {
  renderImagesList();
  const active = getActiveImageEntry();
  const hasImg = !!(active && imageAssets.get(active.id)?.el);
  const controls = document.getElementById('imageControlsBox');
  const label = document.getElementById('imageFileName');
  if (controls) controls.classList.toggle('opacity-50', !hasImg);
  if (label) {
    label.textContent = hasImg
      ? `Active : ${active.name || 'Image'}`
      : 'JPG, PNG, WebP (ou glisser sur le plan)';
  }

  const zoomSlider = document.getElementById('imgZoomSlider');
  const rotSlider = document.getElementById('imgRotSlider');
  const rotLabel = document.getElementById('imgRotValue');
  const zoomVal = document.getElementById('imgZoomValue');

  const sc = active ? active.scale : 0.5;
  const rot = active ? active.rotation : 0;
  if (zoomSlider) zoomSlider.value = Math.round(sc * 100);
  if (zoomVal) zoomVal.textContent = `${Math.round(sc * 100)}%`;
  if (rotSlider) rotSlider.value = rot;
  if (rotLabel) rotLabel.textContent = `${rot}°`;
}

function syncAllUI() {
  syncProjectInputs();
  renderCatalogList();
  syncSelectionToolbar();
  syncMetricsAndInventory();
  syncImageControls();
  updateUndoRedoButtons();
  renderCanvas();
}

/* -------------------------------------------------------------------------- */
/*  Event Listeners Wiring                                                    */
/* -------------------------------------------------------------------------- */

function wireEvents() {
  // Add new format to catalog
  document.getElementById('addCatalogForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const w = parseInt(document.getElementById('newTileW').value, 10);
    const h = parseInt(document.getElementById('newTileH').value, 10);
    const stockRaw = document.getElementById('newTileStock').value.trim();
    const maxStock = stockRaw ? parseInt(stockRaw, 10) : null;
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 20 || h < 20 || w > 2000 || h > 2000) {
      showToast('Dimensions invalides (20 à 2000 mm).', 'warn');
      return;
    }
    state.catalog.push({
      id: nextUid('cat'),
      w,
      h,
      maxStock: Number.isFinite(maxStock) && maxStock > 0 ? maxStock : null,
    });
    document.getElementById('newTileW').value = '';
    document.getElementById('newTileH').value = '';
    document.getElementById('newTileStock').value = '';
    persistState();
    renderCatalogList();
  });

  // Project parameters
  document.getElementById('inputGap').addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    if (Number.isFinite(v) && v >= 0 && v <= 50) {
      state.project.gap = v;
      persistState();
      syncProjectInputs();
      syncMetricsAndInventory();
      renderCanvas();
    }
  });

  document.getElementById('inputOuterMargin').addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    if (Number.isFinite(v) && v >= 0 && v <= 200) {
      state.project.outerMargin = v;
      persistState();
      syncMetricsAndInventory();
      renderCanvas();
    }
  });

  document.getElementById('inputBgColor').addEventListener('input', (e) => {
    state.project.bgColor = e.target.value;
    document.getElementById('inputBgHex').value = e.target.value.toUpperCase();
    persistState();
    renderCanvas();
  });

  document.getElementById('inputBgHex').addEventListener('change', (e) => {
    const hex = e.target.value.trim();
    if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      state.project.bgColor = hex;
      document.getElementById('inputBgColor').value = hex;
      persistState();
      renderCanvas();
    }
  });

  document.getElementById('inputTargetW').addEventListener('input', (e) => {
    const v = parseInt(e.target.value, 10);
    if (Number.isFinite(v) && v >= 50 && v <= 3000) {
      state.project.targetW = v;
      persistState();
      syncMetricsAndInventory();
      renderCanvas();
    }
  });

  document.getElementById('inputTargetH').addEventListener('input', (e) => {
    const v = parseInt(e.target.value, 10);
    if (Number.isFinite(v) && v >= 50 && v <= 3000) {
      state.project.targetH = v;
      persistState();
      syncMetricsAndInventory();
      renderCanvas();
    }
  });

  document.getElementById('btnSwapTarget').addEventListener('click', () => {
    const tmp = state.project.targetW;
    state.project.targetW = state.project.targetH;
    state.project.targetH = tmp;
    persistState();
    syncProjectInputs();
    syncMetricsAndInventory();
    fitViewportToContent();
  });

  document.getElementById('selectBoardScope').addEventListener('change', (e) => {
    state.project.boardScope = e.target.value;
    persistState();
    syncMetricsAndInventory();
    fitViewportToContent();
  });

  document.getElementById('chkGuideHalves').addEventListener('change', (e) => {
    state.project.showHalves = e.target.checked;
    persistState();
    renderCanvas();
  });

  document.getElementById('chkGuideThirds').addEventListener('change', (e) => {
    state.project.showThirds = e.target.checked;
    persistState();
    renderCanvas();
  });

  document.getElementById('chkSnapGuides').addEventListener('change', (e) => {
    state.project.snapToGuides = e.target.checked;
    persistState();
  });

  document.getElementById('selectLargeGapMode').addEventListener('change', (e) => {
    state.project.largeGapMode = e.target.value;
    persistState();
    syncProjectInputs();
    syncMetricsAndInventory();
    renderCanvas();
  });

  document.getElementById('rangeLargeGapFactor').addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    if (Number.isFinite(v) && v >= 1 && v <= 10) {
      state.project.largeGapFactor = v;
      persistState();
      syncProjectInputs();
      syncMetricsAndInventory();
      renderCanvas();
    }
  });

  // Modes & Preview
  document.getElementById('btnModeTiles').addEventListener('click', () => setMode('tiles'));
  document.getElementById('btnModeImage').addEventListener('click', () => setMode('image'));
  document.getElementById('btnPurePreview').addEventListener('click', () => togglePurePreview());
  document.getElementById('btnExitPurePreview').addEventListener('click', () => togglePurePreview(false));

  // Canvas actions (defensive optional chaining against stale HTML cache)
  document.getElementById('btnSelectAll')?.addEventListener('click', selectAllTiles);
  document.getElementById('btnDuplicateTile')?.addEventListener('click', duplicateSelectedTiles);
  document.getElementById('btnRotateTile')?.addEventListener('click', rotateSelectedTiles);
  document.getElementById('btnDeleteTile')?.addEventListener('click', deleteSelectedTiles);
  document.getElementById('btnSubdivide')?.addEventListener('click', subdivideSelectedTile);
  document.getElementById('btnMerge')?.addEventListener('click', mergeSelectedTiles);
  document.getElementById('btnUndo')?.addEventListener('click', undo);
  document.getElementById('btnRedo')?.addEventListener('click', redo);

  // Quick alignment & layout tools
  document.getElementById('btnAlignLeft')?.addEventListener('click', () => alignSelectedTiles('left'));
  document.getElementById('btnAlignCenterH')?.addEventListener('click', () => alignSelectedTiles('centerH'));
  document.getElementById('btnAlignRight')?.addEventListener('click', () => alignSelectedTiles('right'));
  document.getElementById('btnAlignTop')?.addEventListener('click', () => alignSelectedTiles('top'));
  document.getElementById('btnAlignCenterV')?.addEventListener('click', () => alignSelectedTiles('centerV'));
  document.getElementById('btnAlignBottom')?.addEventListener('click', () => alignSelectedTiles('bottom'));
  document.getElementById('btnCenterInFrame')?.addEventListener('click', centerTilesInFrame);
  document.getElementById('btnPackRow')?.addEventListener('click', () => packSelectedTiles('row'));
  document.getElementById('btnPackCol')?.addEventListener('click', () => packSelectedTiles('col'));
  document.getElementById('btnDistH')?.addEventListener('click', () => distributeSelectedTiles('h'));
  document.getElementById('btnDistV')?.addEventListener('click', () => distributeSelectedTiles('v'));

  document.getElementById('selectFillStrategy').addEventListener('change', (e) => {
    state.fillStrategy = e.target.value;
    persistState();
  });
  document.getElementById('btnAutoFill').addEventListener('click', autoFillTargetFrame);
  document.getElementById('btnClearTiles').addEventListener('click', () => {
    if (!state.tiles.length) return;
    if (!confirm('Retirer toutes les tuiles du plan de travail ?')) return;
    state.tiles = [];
    ui.selectedIds.clear();
    pushHistory();
    persistState();
    syncAllUI();
  });

  // Viewport zoom controls
  document.getElementById('btnZoomIn').addEventListener('click', () => {
    ui.view.zoom = Math.min(4.5, ui.view.zoom * 1.2);
    updateZoomLabel();
    renderCanvas();
  });
  document.getElementById('btnZoomOut').addEventListener('click', () => {
    ui.view.zoom = Math.max(0.12, ui.view.zoom / 1.2);
    updateZoomLabel();
    renderCanvas();
  });
  document.getElementById('btnZoomFit').addEventListener('click', fitViewportToContent);

  // Multi-image import & transform controls
  document.getElementById('inputImageFile').addEventListener('change', (e) => {
    if (e.target.files?.length) handleImageFiles(e.target.files);
    e.target.value = '';
  });

  document.getElementById('btnAssignImgToTiles').addEventListener('click', assignActiveImageToSelectedTiles);
  document.getElementById('btnSetImgAsBg').addEventListener('click', setActiveImageAsBacking);

  document.getElementById('imgZoomSlider').addEventListener('input', (e) => {
    const active = getActiveImageEntry();
    if (!active) return;
    active.scale = Math.max(0.02, parseFloat(e.target.value) / 100);
    document.getElementById('imgZoomValue').textContent = `${e.target.value}%`;
    persistState();
    renderCanvas();
  });

  document.getElementById('imgRotSlider').addEventListener('input', (e) => {
    const active = getActiveImageEntry();
    if (!active) return;
    active.rotation = parseFloat(e.target.value);
    document.getElementById('imgRotValue').textContent = `${e.target.value}°`;
    persistState();
    renderCanvas();
  });

  document.getElementById('btnFitImage').addEventListener('click', fitActiveImageToTarget);
  document.getElementById('btnFitImageToZone').addEventListener('click', fitActiveImageToZone);

  // Copy Inventory (SpinFoundry standard export/share utility)
  document.getElementById('btnCopyInventory').addEventListener('click', async () => {
    const text = formatInventoryText(state.tiles, state.project);
    try {
      await navigator.clipboard.writeText(text);
      showToast('Inventaire copié dans le presse-papiers !', 'ok');
    } catch {
      showToast('Impossible d\'accéder au presse-papiers.', 'err');
    }
  });

  // Project JSON Save / Load (v2 multi-image + v1 backward compatible)
  document.getElementById('btnExportProjectJson').addEventListener('click', () => {
    const imagesData = {};
    for (const img of state.images) {
      const asset = imageAssets.get(img.id);
      if (asset?.dataUrl) imagesData[img.id] = asset.dataUrl;
    }
    const payload = {
      version: 2,
      tool: 'polyptyque-modulaire',
      savedAt: new Date().toISOString(),
      state,
      imagesData,
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `projet-polyptyque-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Fichier projet .json téléchargé.', 'ok');
  });

  document.getElementById('inputProjectJson').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!data?.state?.project || !Array.isArray(data?.state?.catalog)) {
          throw new Error('Structure invalide');
        }
        state = {
          catalog: data.state.catalog,
          project: { ...DEFAULT_PROJECT, ...data.state.project },
          tiles: Array.isArray(data.state.tiles) ? data.state.tiles : [],
          images: Array.isArray(data.state.images) ? data.state.images : [],
          fillStrategy: data.state.fillStrategy || 'large-first',
        };
        ui.selectedIds.clear();
        imageAssets.clear();
        await clearAllIdbImages();

        if (data.imagesData && typeof data.imagesData === 'object') {
          for (const entry of state.images) {
            const dUrl = data.imagesData[entry.id];
            if (dUrl) {
              await saveImageAssetToIdb(entry.id, dUrl);
              const el = await loadImageElement(dUrl);
              imageAssets.set(entry.id, { el, dataUrl: dUrl });
            }
          }
          ui.activeImageId = state.images[0]?.id || null;
        } else if (data.imageDataUrl) {
          // Legacy v1 project file import
          const legacyEntry = {
            id: nextUid('img'),
            name: data.state.imageState?.name || 'Image',
            x: data.state.imageState?.x ?? state.project.targetW / 2,
            y: data.state.imageState?.y ?? state.project.targetH / 2,
            scale: data.state.imageState?.scale ?? 0.5,
            rotation: data.state.imageState?.rotation ?? 0,
            color: IMAGE_COLORS[0],
          };
          await addImageFromDataUrl(data.imageDataUrl, legacyEntry.name, false, legacyEntry);
          await saveImageAssetToIdb(legacyEntry.id, data.imageDataUrl);
        } else {
          ui.activeImageId = null;
        }

        pushHistory();
        persistState();
        syncAllUI();
        fitViewportToContent();
        showToast('Projet chargé avec succès.', 'ok');
      } catch {
        showToast('Fichier projet .json invalide.', 'err');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // Master 1:1 Print & Transfer ZIP Export
  document.getElementById('btnExportZip').addEventListener('click', async () => {
    if (!state.tiles.length) {
      showToast('Placez au moins une tuile avant d\'exporter.', 'warn');
      return;
    }
    const btn = document.getElementById('btnExportZip');
    const status = document.getElementById('exportProgress');
    btn.disabled = true;
    status.classList.remove('hidden');
    status.textContent = 'Préparation des fichiers 300 DPI...';

    try {
      const imageResolver = {
        getTileImage: (tile) => {
          const resolved = getTileImage(tile);
          return resolved ? { el: resolved.el, state: resolved.entry } : null;
        },
        getBoardImage: () => {
          const resolved = getBackingImage();
          return resolved ? { el: resolved.el, state: resolved.entry } : null;
        },
      };
      const zipBlob = await generateFullExportZip(
        state.tiles,
        imageResolver,
        state.project,
        (msg) => { status.textContent = msg; }
      );
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `polyptyque-modulaire-${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Archive ZIP complète générée (tuiles 300 DPI + A4 PDF + plan + inventaire) !', 'ok');
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Erreur lors de la génération de l\'archive.', 'err');
    } finally {
      btn.disabled = false;
      status.classList.add('hidden');
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Bootstrap                                                                 */
/* -------------------------------------------------------------------------- */

async function init() {
  const restored = loadStateFromStorage();
  if (!restored) {
    state.tiles = [
      { id: nextUid('tile'), catalogId: 'c6', w: 200, h: 200, x: 0, y: 0 },
      { id: nextUid('tile'), catalogId: 'c3', w: 200, h: 100, x: 205, y: 0 },
      { id: nextUid('tile'), catalogId: 'c1', w: 100, h: 100, x: 205, y: 105 },
      { id: nextUid('tile'), catalogId: 'c1', w: 100, h: 100, x: 310, y: 105 },
      { id: nextUid('tile'), catalogId: 'c5', w: 150, h: 200, x: 0, y: 205 },
      { id: nextUid('tile'), catalogId: 'c6', w: 200, h: 200, x: 155, y: 205 },
    ];
  }

  pushHistory();
  wireEvents();
  resizeCanvas();
  syncAllUI();
  fitViewportToContent();

  // Restore saved multi-image assets from IndexedDB (with seamless legacy migration)
  if (state.images.length) {
    const validImages = [];
    for (const entry of state.images) {
      const dataUrl = await loadImageAssetFromIdb(entry.id);
      if (dataUrl) {
        try {
          const el = await loadImageElement(dataUrl);
          imageAssets.set(entry.id, { el, dataUrl });
          validImages.push(entry);
        } catch {
          // skip corrupted image
        }
      }
    }
    state.images = validImages;
    if (!state.images.some(i => i.id === state.project.bgImageId)) {
      state.project.bgImageId = state.images[0]?.id || null;
    }
    ui.activeImageId = state.images[0]?.id || null;
    syncAllUI();
  } else {
    const legacyImg = await loadImageAssetFromIdb(LEGACY_IDB_KEY);
    if (legacyImg) {
      try {
        const entry = {
          id: nextUid('img'),
          name: legacySavedImageState?.name || 'Image',
          x: legacySavedImageState?.x ?? state.project.targetW / 2,
          y: legacySavedImageState?.y ?? state.project.targetH / 2,
          scale: legacySavedImageState?.scale ?? 0.5,
          rotation: legacySavedImageState?.rotation ?? 0,
          color: IMAGE_COLORS[0],
        };
        await addImageFromDataUrl(legacyImg, entry.name, false, entry);
        await saveImageAssetToIdb(entry.id, legacyImg);
        await saveImageAssetToIdb(LEGACY_IDB_KEY, null);
      } catch {
        // ignore migration failure
      }
    }
  }

  window.addEventListener('resize', resizeCanvas);
}

init();
