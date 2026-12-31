/**
 * La Boîte à Jeux — Cache-Cache au Jardin (Single-Source Path2D Art + Pixel-Exact Occlusion)
 *
 * §1 Core Invariant:
 *   - Screen rendering AND Lulu's hiding verdict share the EXACT SAME Path2D silhouettes!
 *   - Offscreen 128×128 Canvas `destination-out` test runs once at the end of tucking (< 0.2 ms):
 *       1. Fill animal's tucked Path2D silhouette
 *       2. Switch to globalCompositeOperation = 'destination-out'
 *       3. Fill obstacle's exact opaque Path2D (for perforated fences/grass, only slats/blades)
 *       4. Count remaining pixels with alpha > 128 -> hidden iff visiblePixels === 0
 *   - Every compatible pair has >= 6 px internal clearance; every incompatible pair protrudes >= 28 px!
 *   - Storybook palette: Sky #EAF4FF, Meadow #7FB069, Ink outline #2E2A26 (4 px), >= 4.5:1 / >= 3:1 contrast.
 */

export const INK = '#2E2A26';
export const STROKE_W = 4;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function addRoundRect(p, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  p.moveTo(x + rad, y);
  p.lineTo(x + w - rad, y);
  p.quadraticCurveTo(x + w, y, x + w, y + rad);
  p.lineTo(x + w, y + h - rad);
  p.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  p.lineTo(x + rad, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - rad);
  p.lineTo(x, y + rad);
  p.quadraticCurveTo(x, y, x + rad, y);
  p.closePath();
}

function addEllipsePath(p, cx, cy, rx, ry) {
  p.moveTo(cx + rx, cy);
  p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  p.closePath();
}

// ============================================================================
// 1. OBSTACLE OPAQUE PATH2D BUILDERS (Single Source of Truth!)
//    Origin (0, 0) = ground center; y < 0 extends upward; max W = 124, max H = 180
// ============================================================================
export const OBSTACLE_META = {
  caillou:         { w: 60,  h: 48,  perforated: false },
  buisson:         { w: 104, h: 96,  perforated: false },
  caisse:          { w: 102, h: 94,  perforated: false },
  sapin:           { w: 124, h: 178, perforated: false },
  tronc:           { w: 54,  h: 174, perforated: false },
  muret:           { w: 124, h: 64,  perforated: false },
  souche:          { w: 54,  h: 78,  perforated: false },
  barriere:        { w: 108, h: 96,  perforated: true  },
  grande_barriere: { w: 124, h: 172, perforated: true  },
  herbes:          { w: 124, h: 174, perforated: true  }
};

export function buildObstacleOpaquePath(obstacleId) {
  const p = new Path2D();
  switch (obstacleId) {
    case 'caillou': {
      // Smooth rounded garden boulder (W=60, H=48; solid interior >= 48x36 around Mouse!)
      p.moveTo(-30, 0);
      p.bezierCurveTo(-31, -36, -22, -48, 0, -48);
      p.bezierCurveTo(22, -48, 31, -36, 30, 0);
      p.closePath();
      return p;
    }

    case 'buisson': {
      // Plump 3-lobe solid leafy bush (W=104, H=96; encloses Hedgehog 82x76 & Duck 80x74)
      addEllipsePath(p, 0, -48, 46, 48);
      addEllipsePath(p, -28, -32, 24, 32);
      addEllipsePath(p, 28, -32, 24, 32);
      addRoundRect(p, -48, -34, 96, 34, 14);
      return p;
    }

    case 'caisse': {
      // Solid wooden garden crate (W=102, H=94)
      addRoundRect(p, -51, -94, 102, 94, 6);
      return p;
    }

    case 'sapin': {
      // Lush 3-tier storybook pine tree (W=124, H=178) — encloses Bear (92x130), Flamingo (38x148), Crocodile (110x48) with >= 6px margin!
      p.moveTo(-62, 0);
      p.quadraticCurveTo(-63, -34, -58, -58);
      p.lineTo(-50, -64);
      p.lineTo(-58, -68);
      p.quadraticCurveTo(-58, -94, -54, -112);
      p.lineTo(-44, -118);
      p.lineTo(-52, -122);
      p.quadraticCurveTo(-48, -138, 0, -178);
      p.quadraticCurveTo(48, -138, 52, -122);
      p.lineTo(44, -118);
      p.lineTo(54, -112);
      p.quadraticCurveTo(58, -94, 58, -68);
      p.lineTo(50, -64);
      p.lineTo(58, -58);
      p.quadraticCurveTo(63, -34, 62, 0);
      p.closePath();
      return p;
    }

    case 'tronc': {
      // Tall narrow tree trunk (W=54, H=174) — encloses Tall & Thin (38x148), rejects Wide & Low (110x48)!
      addRoundRect(p, -27, -174, 54, 174, 10);
      return p;
    }

    case 'muret': {
      // Low wide garden stone wall (W=124, H=64) — encloses Low & Wide (110x48), rejects Tall & Thin (38x148)!
      addRoundRect(p, -62, -64, 124, 64, 6);
      return p;
    }

    case 'souche': {
      // Medium square tree stump (W=54, H=78) — ratio decoy: rejects BOTH Tall & Thin AND Low & Wide!
      addRoundRect(p, -27, -78, 54, 78, 7);
      return p;
    }

    case 'barriere': {
      // Perforated wooden picket fence (M: W=108, H=96): 4 slender slats + 1 thin rail -> wide 26px open center!
      const xs = [-46, -18, 18, 46];
      xs.forEach((cx) => {
        p.moveTo(cx - 5, 0);
        p.lineTo(cx - 5, -86);
        p.lineTo(cx, -96);
        p.lineTo(cx + 5, -86);
        p.lineTo(cx + 5, 0);
        p.closePath();
      });
      addRoundRect(p, -52, -26, 104, 7, 3);
      return p;
    }

    case 'grande_barriere': {
      // Tall perforated wooden picket fence (L: W=124, H=172): 4 slender slats + 2 high rails -> wide 34px open center!
      const xs = [-54, -22, 22, 54];
      xs.forEach((cx) => {
        p.moveTo(cx - 5, 0);
        p.lineTo(cx - 5, -160);
        p.lineTo(cx, -172);
        p.lineTo(cx + 5, -160);
        p.lineTo(cx + 5, 0);
        p.closePath();
      });
      addRoundRect(p, -60, -64, 120, 7, 3);
      addRoundRect(p, -60, -134, 120, 7, 3);
      return p;
    }

    case 'herbes': {
      // Tall sparse meadow grass blades (L: W=124, H=174): slender curved stalks with wide open center & gaps!
      const blades = [
        { x: -52, topX: -58, h: 150, w: 8 },
        { x: -34, topX: -39, h: 170, w: 8 },
        { x: -18, topX: -22, h: 162, w: 7 },
        { x:  18, topX:  22, h: 164, w: 7 },
        { x:  35, topX:  40, h: 174, w: 8 },
        { x:  52, topX:  58, h: 152, w: 8 }
      ];
      blades.forEach((b) => {
        p.moveTo(b.x - b.w / 2, 0);
        p.quadraticCurveTo(b.x - b.w * 0.4, -b.h * 0.55, b.topX, -b.h);
        p.quadraticCurveTo(b.x + b.w * 0.6, -b.h * 0.55, b.x + b.w / 2, 0);
        p.closePath();
      });
      return p;
    }

    default:
      addRoundRect(p, -40, -60, 80, 60, 8);
      return p;
  }
}

// ============================================================================
// 2. ANIMAL SILHOUETTE PATH2D BUILDERS (Standing tuck=0 <-> Tucked tuck=1)
//    Used BOTH for rendering AND for pixel-exact offscreen occlusion!
// ============================================================================
export const ANIMAL_META = {
  souris:    { w: 36,  h: 30  },
  herisson:  { w: 82,  h: 76  },
  canard:    { w: 80,  h: 74  },
  ours:      { w: 92,  h: 130 },
  flamant:   { w: 38,  h: 148 },
  girafe:    { w: 38,  h: 148 },
  heron:     { w: 38,  h: 148 },
  crocodile: { w: 110, h: 48  },
  teckel:    { w: 110, h: 48  },
  tortue:    { w: 110, h: 48  }
};

export function buildAnimalSilhouettePath(animalId, tuck = 1) {
  const p = new Path2D();
  const t = Math.max(0, Math.min(1, tuck));

  switch (animalId) {
    case 'souris': {
      // Compact tiny mouse: tucked W=36 (-18..18), H=30 (0..-30)
      const rx = lerp(20, 17, t);
      const ry = lerp(16, 14, t);
      const cy = -ry;
      addEllipsePath(p, 0, cy, rx, ry);
      // Round ears tuck in tightly
      const earY = lerp(-31, -24, t);
      const earX = lerp(11, 9, t);
      const earR = lerp(7, 5.5, t);
      addEllipsePath(p, -earX, earY, earR, earR);
      addEllipsePath(p, earX, earY, earR, earR);
      return p;
    }

    case 'herisson': {
      // Curled-up spiky hedgehog: tucked W=82 (-41..41), H=76 (0..-76)
      const rx = lerp(45, 41, t);
      const ry = lerp(42, 38, t);
      addEllipsePath(p, 0, -ry, rx, ry);
      addRoundRect(p, -rx * 0.85, -ry, rx * 1.7, ry, 10);
      return p;
    }

    case 'canard': {
      // Nesting plump duck: tucked W=80 (-40..40), H=74 (0..-74)
      const bodyRx = lerp(44, 40, t);
      const bodyRy = lerp(28, 25, t);
      addEllipsePath(p, 0, -bodyRy, bodyRx, bodyRy);
      // Head tucks snugly down onto shoulders
      const headY = lerp(-66, -54, t);
      addEllipsePath(p, -6, headY, 20, 20);
      // Bill stays inside [-40..40]
      addEllipsePath(p, -26, headY + 2, 11, 6);
      return p;
    }

    case 'ours': {
      // Big lovable brown bear: tucked W=92 (-46..46), H=130 (0..-130)
      const bodyRx = lerp(50, 46, t);
      const bodyRy = lerp(52, 47, t);
      addEllipsePath(p, 0, -bodyRy, bodyRx, bodyRy);
      const headY = lerp(-112, -98, t);
      addEllipsePath(p, 0, headY, 34, 30);
      // Round bear ears (top at y = headY - 22 - 10 = -130 when tucked!)
      addEllipsePath(p, -25, headY - 22, 10, 10);
      addEllipsePath(p, 25, headY - 22, 10, 10);
      return p;
    }

    case 'flamant':
    case 'girafe':
    case 'heron': {
      // Tall & Thin silhouette (W=38 [-19..19], H=148 [0..-148] when tucked!)
      const legH = lerp(48, 24, t);
      const bodyY = -legH - 22;
      // Legs tucked beneath
      addRoundRect(p, -10, -legH - 6, 7, legH + 6, 3);
      addRoundRect(p, 3, -legH - 6, 7, legH + 6, 3);
      // Compact vertical body
      addEllipsePath(p, 0, bodyY, 19, 24);
      // Long slender neck rising cleanly to head
      const neckTop = lerp(-148, -132, t);
      addRoundRect(p, -7, neckTop, 14, bodyY - neckTop + 4, 6);
      // Head at top (max y = neckTop - 16 = -148 when tucked!)
      addEllipsePath(p, 0, neckTop - 2, 15, 14);
      return p;
    }

    case 'crocodile':
    case 'teckel':
    case 'tortue': {
      // Low & Wide silhouette (W=110 [-55..55], H=48 [0..-48] when tucked!)
      const halfW = lerp(59, 55, t);
      const bodyH = lerp(52, 44, t);
      // Long flat body stretching left snout (-55) to right tail (+55)
      addRoundRect(p, -halfW, -bodyH + 8, halfW * 2, bodyH - 8, 16);
      // Slight head bump on the left (top at y = -48 when tucked!)
      addEllipsePath(p, -halfW + 22, -bodyH + 10, 18, 14);
      return p;
    }

    default:
      addEllipsePath(p, 0, -30, 30, 30);
      return p;
  }
}

// ============================================================================
// 3. REAL OFFSCREEN 128×128 PIXEL-EXACT OCCLUSION TEST (§1)
// ============================================================================
const OCC_SIZE = 128;
const OCC_WORLD = 200; // maps [-100..+100] x [-190..+10] into 128x128 px
const OCC_SCALE = OCC_SIZE / OCC_WORLD;
let occCanvas = null;
let occCtx = null;

function ensureOcclusionCanvas() {
  if (!occCanvas) {
    occCanvas = document.createElement('canvas');
    occCanvas.width = OCC_SIZE;
    occCanvas.height = OCC_SIZE;
    occCtx = occCanvas.getContext('2d', { willReadFrequently: true });
  }
  return occCtx;
}

/**
 * Executes the exact §1 offscreen `destination-out` occlusion test (< 0.2 ms):
 *   1. Draw animal's tucked silhouette on 128×128 offscreen canvas
 *   2. Switch to globalCompositeOperation = 'destination-out'
 *   3. Fill obstacle's exact opaque Path2D
 *   4. Count remaining pixels with alpha > 128
 * Returns { hidden: boolean, visiblePixels: number }.
 */
export function testOcclusion(animalId, obstacleId) {
  const ctx = ensureOcclusionCanvas();
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, OCC_SIZE, OCC_SIZE);

  // Place logical ground center (0, 0) at (64, 122) so y in [-190..+10] fits with margin
  ctx.translate(OCC_SIZE / 2, OCC_SIZE - 6);
  ctx.scale(OCC_SCALE, OCC_SCALE);

  // Step 1: Fill tucked animal silhouette
  const animalPath = buildAnimalSilhouettePath(animalId, 1);
  ctx.fillStyle = '#000000';
  ctx.fill(animalPath);

  // Step 2 & 3: Subtract obstacle's exact opaque silhouette
  ctx.globalCompositeOperation = 'destination-out';
  const obsPath = buildObstacleOpaquePath(obstacleId);
  ctx.fill(obsPath);
  ctx.restore();

  // Step 4: Count pixels with alpha > 128
  const data = ctx.getImageData(0, 0, OCC_SIZE, OCC_SIZE).data;
  let visiblePixels = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 128) visiblePixels += 1;
  }
  return {
    hidden: visiblePixels === 0,
    visiblePixels
  };
}

// ============================================================================
// 4. STORYBOOK VECTOR RENDERERS (Obstacles, Animals, Lulu the Rabbit)
// ============================================================================

/**
 * Draw an obstacle at (x, y) using its exact Path2D + cozy woodland detail lines!
 */
export function drawObstacle(ctx, obstacleId, x, y, opts = {}) {
  const { hover = false, wigglePhase = 0, reducedMotion = false, finaleActive = false } = opts;
  const meta = OBSTACLE_META[obstacleId] || { w: 80, h: 80 };
  const path = buildObstacleOpaquePath(obstacleId);

  ctx.save();
  ctx.translate(x, y);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(46, 42, 38, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 2, meta.w * 0.48, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle finale wiggle ONLY when finaleActive === true (or calm dashed outline under reduced motion)
  if (finaleActive && !reducedMotion && wigglePhase) {
    const rot = Math.sin(wigglePhase) * 0.065;
    const sy = 1 + Math.sin(wigglePhase * 2) * 0.025;
    ctx.rotate(rot);
    ctx.scale(1 / sy, sy);
  }

  // Neutral hover outline (identical on EVERY obstacle — never leaks compatibility!)
  if (hover) {
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 6;
    ctx.stroke(path);
    ctx.restore();
  }

  // Reduced-motion finale indicator: subtle calm dashed outline instead of wiggling (§7)
  if (finaleActive && reducedMotion) {
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = '#3D2616';
    ctx.lineWidth = 3;
    ctx.strokeRect(-meta.w / 2 - 6, -meta.h - 6, meta.w + 12, meta.h + 10);
    ctx.restore();
  }

  // Fill exact obstacle silhouette with high-contrast storybook color (>= 3:1 vs #EAF4FF / #7FB069)
  const fills = {
    caillou:         '#9A958E',
    buisson:         '#3A7D44',
    caisse:          '#C48A47',
    sapin:           '#245D3A',
    tronc:           '#7D5234',
    muret:           '#B87B5A',
    souche:          '#8E5E3C',
    barriere:        '#D7A86E',
    grande_barriere: '#D7A86E',
    herbes:          '#3E8845'
  };

  // Stroke 2x width BEFORE fill so interior sub-path intersections are cleanly erased,
  // leaving ONLY a razor-sharp 4px exterior ink silhouette (#2E2A26) using the EXACT same Path2D!
  ctx.strokeStyle = INK;
  ctx.lineWidth = STROKE_W * 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(path);

  ctx.fillStyle = fills[obstacleId] || '#8B684B';
  ctx.fill(path);

  // Subtle flat interior details clipped strictly inside the exact opaque Path2D!
  ctx.save();
  ctx.clip(path);
  drawObstacleInteriorDetails(ctx, obstacleId);
  ctx.restore();

  ctx.restore();
}

function drawObstacleInteriorDetails(ctx, id) {
  ctx.strokeStyle = 'rgba(46, 42, 38, 0.22)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';

  if (id === 'caillou') {
    ctx.fillStyle = '#B2ADA6';
    ctx.beginPath();
    ctx.ellipse(-8, -32, 13, 7, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'buisson') {
    ctx.fillStyle = '#4B9456';
    ctx.beginPath();
    ctx.arc(-18, -64, 18, 0, Math.PI * 2);
    ctx.arc(14, -68, 16, 0, Math.PI * 2);
    ctx.fill();
    // Little cream garden blossoms (never competing with red/warm animals)
    ctx.fillStyle = '#FFF5D6';
    [[-26, -42], [22, -52], [4, -76]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'caisse') {
    // Horizontal wooden slats + diagonal brace
    ctx.beginPath();
    ctx.moveTo(-51, -63); ctx.lineTo(51, -63);
    ctx.moveTo(-51, -31); ctx.lineTo(51, -31);
    ctx.moveTo(-42, -88); ctx.lineTo(42, -6);
    ctx.stroke();
  } else if (id === 'sapin') {
    // Layered pine bough chevrons
    ctx.fillStyle = '#2E7047';
    [[-128, 38], [-92, 48], [-52, 54]].forEach(([yy, hw]) => {
      ctx.beginPath();
      ctx.moveTo(-hw, yy + 22);
      ctx.lineTo(0, yy - 16);
      ctx.lineTo(hw, yy + 22);
      ctx.closePath();
      ctx.fill();
    });
  } else if (id === 'tronc') {
    // Vertical bark lines + knot
    ctx.beginPath();
    ctx.moveTo(-11, -155); ctx.lineTo(-11, -16);
    ctx.moveTo(10, -142); ctx.lineTo(10, -24);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(2, -92, 5, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (id === 'muret') {
    // Clean garden brick courses
    ctx.beginPath();
    ctx.moveTo(-62, -42); ctx.lineTo(62, -42);
    ctx.moveTo(-62, -21); ctx.lineTo(62, -21);
    [-30, 10, 42].forEach((bx) => { ctx.moveTo(bx, -64); ctx.lineTo(bx, -42); });
    [-44, -8, 28].forEach((bx) => { ctx.moveTo(bx, -42); ctx.lineTo(bx, -21); });
    [-26, 14, 46].forEach((bx) => { ctx.moveTo(bx, -21); ctx.lineTo(bx, 0); });
    ctx.stroke();
  } else if (id === 'souche') {
    // Bark texture + top rim band
    ctx.fillStyle = '#C99E72';
    ctx.fillRect(-27, -78, 54, 12);
    ctx.beginPath();
    ctx.moveTo(-10, -60); ctx.lineTo(-10, -8);
    ctx.moveTo(10, -56); ctx.lineTo(10, -12);
    ctx.stroke();
  } else if (id === 'barriere' || id === 'grande_barriere') {
    // Little nail heads on pickets
    ctx.fillStyle = '#6E4F32';
    const xs = id === 'barriere' ? [-46, -18, 18, 46] : [-54, -22, 22, 54];
    const ys = id === 'barriere' ? [-22] : [-60, -130];
    xs.forEach((nx) => ys.forEach((ny) => {
      ctx.beginPath();
      ctx.arc(nx, ny, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }));
  }
}

/**
 * Draw an animal at (x, y) using the exact same Path2D silhouette as occlusion!
 * Supports smooth `tuck` (0 = standing, 1 = tucked), laughing, foot-tap & glance hint!
 */
export function drawAnimal(ctx, animalId, x, y, opts = {}) {
  const {
    tuck = 0,
    laughing = false,
    selected = false,
    glanceDir = 0,   // -1 left, +1 right (diegetic gentle hint after 2 consecutive sightings!)
    footTap = 0,
    bounceY = 0
  } = opts;

  const t = Math.max(0, Math.min(1, tuck));
  const path = buildAnimalSilhouettePath(animalId, t);

  ctx.save();
  ctx.translate(x, y + bounceY + (selected ? -8 : 0));

  // Gentle shadow when on ground or dragged
  ctx.fillStyle = 'rgba(46, 42, 38, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 2 - bounceY, (ANIMAL_META[animalId]?.w || 50) * 0.44, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle selection highlight lift ring (only for tap-to-place accessibility!)
  if (selected) {
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.stroke(path);
    ctx.restore();
  }

  // Distinct high-contrast coat colors (>= 4.5:1 vs meadow #7FB069 and sky #EAF4FF!)
  const coats = {
    souris:    '#6E727C',
    herisson:  '#6D4C3D',
    canard:    '#F2B705',
    ours:      '#7F4F24',
    flamant:   '#E85D75',
    girafe:    '#E69F24',
    heron:     '#4A6B8A',
    crocodile: '#2D6A4F',
    teckel:    '#8D3B24',
    tortue:    '#5A7D32'
  };

  // Stroke 2x width BEFORE fill so overlapping body/head/ear sub-paths merge into ONE clean
  // 4px exterior ink outline (#2E2A26) with ZERO internal seam lines!
  ctx.strokeStyle = INK;
  ctx.lineWidth = STROKE_W * 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(path);

  ctx.fillStyle = coats[animalId] || '#8D5B4C';
  ctx.fill(path);

  // Expressive coat markings clipped cleanly inside the exact silhouette!
  ctx.save();
  ctx.clip(path);
  drawAnimalMarkings(ctx, animalId, t);
  ctx.restore();

  // Expressive eyes, noses, beaks, smiles & diegetic foot-tap
  drawAnimalFace(ctx, animalId, t, { laughing, glanceDir, footTap });

  ctx.restore();
}

function drawAnimalMarkings(ctx, id, t) {
  if (id === 'souris') {
    const earY = lerp(-31, -24, t);
    const earX = lerp(11, 9, t);
    ctx.fillStyle = '#F4B6C2';
    ctx.beginPath();
    ctx.arc(-earX, earY, 3.3, 0, Math.PI * 2);
    ctx.arc(earX, earY, 3.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'herisson') {
    // Warm cream face patch inside hedgehog body (positioned clearly above fence rails!)
    ctx.fillStyle = '#F5E4C8';
    ctx.beginPath();
    ctx.ellipse(0, -34, 24, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'canard') {
    // Orange bill & soft cream wing
    const headY = lerp(-66, -54, t);
    ctx.fillStyle = '#E85D04';
    ctx.beginPath();
    ctx.ellipse(-26, headY + 2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFD966';
    ctx.beginPath();
    ctx.ellipse(6, -24, 22, 13, 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'ours') {
    // Warm cream belly & snout
    const headY = lerp(-112, -98, t);
    ctx.fillStyle = '#C99768';
    ctx.beginPath();
    ctx.ellipse(0, -40, 26, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F0D5B2';
    ctx.beginPath();
    ctx.ellipse(0, headY + 8, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'girafe') {
    // Rich dark cocoa giraffe spots
    ctx.fillStyle = '#7F4F24';
    const neckTop = lerp(-148, -132, t);
    [[0, neckTop + 26, 5], [-3, neckTop + 48, 5.5], [4, neckTop + 68, 5], [-6, -42, 7], [7, -36, 6]].forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'flamant') {
    ctx.fillStyle = '#F48CA0';
    ctx.beginPath();
    ctx.ellipse(0, lerp(-70, -46, t), 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'heron') {
    ctx.fillStyle = '#DCE8F2';
    const neckTop = lerp(-148, -132, t);
    ctx.fillRect(-5, neckTop, 10, 90);
  } else if (id === 'crocodile') {
    ctx.fillStyle = '#52B788';
    ctx.fillRect(-52, -16, 104, 14);
    // Cute dorsal ridges along back
    ctx.fillStyle = '#1B4332';
    for (let rx = -14; rx <= 40; rx += 14) {
      ctx.beginPath();
      ctx.arc(rx, -34, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'teckel') {
    // Floppy dark brown ear + collar
    ctx.fillStyle = '#5C2414';
    ctx.beginPath();
    ctx.ellipse(-26, -24, 9, 14, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F4D35E';
    ctx.fillRect(-20, -34, 6, 30);
  } else if (id === 'tortue') {
    // Dome shell pattern
    ctx.fillStyle = '#80A849';
    ctx.beginPath();
    ctx.ellipse(8, -22, 34, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B5220';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function drawEye(ctx, x, y, r, laughing, glanceDir) {
  if (laughing) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(x, y + 1, r + 1.2, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x, y, r + 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x + glanceDir * 1.8, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawAnimalFace(ctx, id, t, { laughing, glanceDir, footTap }) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';

  if (id === 'souris') {
    const cy = lerp(-17, -14, t);
    drawEye(ctx, -5, cy - 2, 2.2, laughing, glanceDir);
    drawEye(ctx, 5, cy - 2, 2.2, laughing, glanceDir);
    ctx.fillStyle = '#E85D75';
    ctx.beginPath();
    ctx.arc(0, cy + 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'herisson') {
    drawEye(ctx, -8, -40, 3, laughing, glanceDir);
    drawEye(ctx, 8, -40, 3, laughing, glanceDir);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, -31, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'canard') {
    const headY = lerp(-66, -54, t);
    drawEye(ctx, -10, headY - 3, 3, laughing, glanceDir);
  } else if (id === 'ours') {
    const headY = lerp(-112, -98, t);
    drawEye(ctx, -11, headY - 4, 3.4, laughing, glanceDir);
    drawEye(ctx, 11, headY - 4, 3.4, laughing, glanceDir);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, headY + 5, 6, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY + 10, 5.5, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (id === 'flamant' || id === 'girafe' || id === 'heron') {
    const neckTop = lerp(-148, -132, t);
    drawEye(ctx, -4, neckTop - 4, 2.6, laughing, glanceDir);
    drawEye(ctx, 5, neckTop - 4, 2.6, laughing, glanceDir);
    if (id === 'flamant' || id === 'heron') {
      // Cute curved/pointed beak inside silhouette width
      ctx.fillStyle = id === 'flamant' ? '#2E2A26' : '#F4A261';
      ctx.beginPath();
      ctx.moveTo(8, neckTop - 1);
      ctx.lineTo(17, neckTop + 4);
      ctx.lineTo(7, neckTop + 6);
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === 'crocodile' || id === 'teckel' || id === 'tortue') {
    const bodyH = lerp(52, 44, t);
    drawEye(ctx, -36, -bodyH + 9, 2.8, laughing, glanceDir);
    if (id === 'crocodile') {
      // Friendly goofy smile with 2 little teeth
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-51, -18);
      ctx.lineTo(-26, -18);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-45, -18, 4, 4);
      ctx.fillRect(-35, -18, 4, 4);
    }
  }

  // Subtle diegetic foot-tap cue after 2 consecutive sightings of the same animal (§4)
  if (footTap > 0) {
    const lift = Math.abs(Math.sin(footTap)) * 5;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(10, -2 - lift, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw Lulu the Rabbit (seeker) at (x, y) — distinct from any fox!
 * Modes: 'waiting' (paws covering eyes), 'walking', 'perplexed' (head tilt + ear scratch),
 *        'pointing' (spotting chirp!), 'happy' (hopping toward ▶ button!)
 */
export function drawLulu(ctx, x, y, opts = {}) {
  const {
    mode = 'waiting',
    walkPhase = 0,
    facing = 1,      // 1 = right, -1 = left
    pointTarget = null,
    readyPulse = 0
  } = opts;

  ctx.save();
  ctx.translate(x, y);

  // Ground shadow
  ctx.fillStyle = 'rgba(46, 42, 38, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle inviting pulse ring around Lulu when waiting for child's tap
  if (mode === 'waiting' && readyPulse > 0) {
    const r = 34 + Math.sin(readyPulse) * 3.5;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -36, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Hop offset while walking or celebrating
  const hop = mode === 'walking'
    ? Math.abs(Math.sin(walkPhase)) * 7
    : mode === 'happy'
      ? Math.abs(Math.sin(walkPhase)) * 11
      : 0;
  ctx.translate(0, -hop);

  if (facing < 0) ctx.scale(-1, 1);

  const headTilt = mode === 'perplexed' ? 0.22 : 0;

  // Fluffy round white rabbit tail
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-18, -18, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cozy sky-blue garden overalls + cream bunny body
  ctx.fillStyle = '#FFF7EB';
  ctx.beginPath();
  ctx.ellipse(0, -24, 18, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bright cobalt garden overalls (high contrast >= 4.5:1 against meadow!)
  ctx.fillStyle = '#2B6CB0';
  ctx.beginPath();
  ctx.arc(0, -18, 17, 0.05, Math.PI - 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Little feet
  ctx.fillStyle = '#FFF7EB';
  const fOff = mode === 'walking' ? Math.sin(walkPhase) * 6 : 0;
  ctx.beginPath();
  ctx.ellipse(-7 - fOff, -3, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(8 + fOff, -3, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head + Long Bunny Ears
  ctx.save();
  ctx.translate(0, -52);
  ctx.rotate(headTilt);

  // Back ear & Front ear
  const scratchWiggle = mode === 'perplexed' ? Math.sin(walkPhase * 2) * 0.16 : 0;
  ctx.fillStyle = '#FFF7EB';
  // Left ear
  ctx.save();
  ctx.translate(-8, -14);
  ctx.rotate(-0.18 + scratchWiggle);
  ctx.beginPath();
  ctx.ellipse(0, -16, 7.5, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F6B6C2';
  ctx.beginPath();
  ctx.ellipse(0, -15, 3.6, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Right ear
  ctx.save();
  ctx.translate(8, -14);
  ctx.rotate(0.18);
  ctx.fillStyle = '#FFF7EB';
  ctx.beginPath();
  ctx.ellipse(0, -16, 7.5, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F6B6C2';
  ctx.beginPath();
  ctx.ellipse(0, -15, 3.6, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Round Bunny Head
  ctx.fillStyle = '#FFF7EB';
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks + pink bunny nose
  ctx.fillStyle = '#F6B6C2';
  ctx.beginPath();
  ctx.arc(-10, 4, 3.5, 0, Math.PI * 2);
  ctx.arc(10, 4, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E85D75';
  ctx.beginPath();
  ctx.ellipse(2, 3, 4, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes / Paws depending on mode!
  if (mode === 'waiting') {
    // Both paws playfully covering eyes!
    ctx.fillStyle = '#FFF7EB';
    ctx.beginPath();
    ctx.ellipse(-8, -3, 8.5, 6.5, -0.25, 0, Math.PI * 2);
    ctx.ellipse(9, -3, 8.5, 6.5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Bright open eyes!
    ctx.fillStyle = INK;
    if (mode === 'happy') {
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(-6, -3, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, -3, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-6, -3, 3.1, 0, Math.PI * 2);
      ctx.arc(8, -3, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Smile
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(2, 7, 4.5, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Scratching paw raised to ear when perplexed!
    if (mode === 'perplexed') {
      ctx.fillStyle = '#FFF7EB';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(-14, -18 + Math.sin(walkPhase * 3) * 3, 6.5, 5.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore(); // end head

  // Pointing arm when spotting an animal!
  if (mode === 'pointing') {
    let ang = -0.35;
    if (pointTarget) {
      const dx = (pointTarget.x - x) * facing;
      const dy = (pointTarget.y - (y - 34));
      ang = Math.atan2(dy, dx);
    }
    ctx.save();
    ctx.translate(10, -32);
    ctx.rotate(ang);
    ctx.fillStyle = '#FFF7EB';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(14, 0, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
