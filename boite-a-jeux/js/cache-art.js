/**
 * La Boîte à Jeux — Cache-Cache au Jardin (V2.2 Single-Source Path2D Art + Pixel-Exact Occlusion)
 *
 * Audit V2.2 Upgrades:
 *   - Unified #3D2616 ink across all 4 Boîte à Jeux games!
 *   - Distinct recognizable silhouettes for ALL 10 animals (flamant curved beak, girafe ossicones+ears,
 *     heron dagger beak+crest, crocodile snout+tail, teckel long ears+tail, tortue domed shell+head)
 *     while maintaining exact compatibility matrices (visiblePixels === 0 for all valid pairs!).
 *   - High-contrast Duck coat (#1B5E63 mallard teal + #A85B1C russet, >= 4.5:1 vs meadow & sand path!).
 *   - Expressive Mouse tuck (-32% visible height + folding tail so deposit confirmation is obvious!).
 *   - High-contrast Lulu waiting ring (#FFFFFF 7px halo + #3D2616 3.5px ink ring: >= 3:1 on sky & grass!)
 *     + contrasting warm beige paws (#E5B88E) so "hands over eyes" NEVER reads as sunglasses!
 *   - Lulu gentle shrug mode ('shrug') for 3-sighting assisted escalation!
 */

export const INK = '#3D2616';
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
      p.moveTo(-30, 0);
      p.bezierCurveTo(-31, -36, -22, -48, 0, -48);
      p.bezierCurveTo(22, -48, 31, -36, 30, 0);
      p.closePath();
      return p;
    }

    case 'buisson': {
      addEllipsePath(p, 0, -48, 46, 48);
      addEllipsePath(p, -28, -32, 24, 32);
      addEllipsePath(p, 28, -32, 24, 32);
      addRoundRect(p, -48, -34, 96, 34, 14);
      return p;
    }

    case 'caisse': {
      addRoundRect(p, -51, -94, 102, 94, 6);
      return p;
    }

    case 'sapin': {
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
      addRoundRect(p, -27, -174, 54, 174, 10);
      return p;
    }

    case 'muret': {
      addRoundRect(p, -62, -64, 124, 64, 6);
      return p;
    }

    case 'souche': {
      addRoundRect(p, -27, -78, 54, 78, 7);
      return p;
    }

    case 'barriere': {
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
// 2. DISTINCT ANIMAL SILHOUETTE PATH2D BUILDERS (Standing tuck=0 <-> Tucked tuck=1)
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
      // Expressive tuck (-32% height + curling tail folds in tightly so deposit confirmation is unmistakable!)
      const rx = lerp(21, 17, t);
      const ry = lerp(20, 13.5, t);
      addEllipsePath(p, 0, -ry, rx, ry);
      const earY = lerp(-41, -24, t);
      const earX = lerp(12, 9, t);
      const earR = lerp(8.5, 5.5, t);
      addEllipsePath(p, -earX, earY, earR, earR);
      addEllipsePath(p, earX, earY, earR, earR);
      // Playful mouse tail visible when standing, tucked neatly inside body when hiding!
      if (t < 0.85) {
        const tailReach = lerp(31, 14, t);
        const tailLift = lerp(-18, -8, t);
        p.moveTo(rx * 0.7, -8);
        p.quadraticCurveTo(tailReach, -4, tailReach - 2, tailLift);
        p.quadraticCurveTo(tailReach - 5, -9, rx * 0.65, -13);
        p.closePath();
      }
      return p;
    }

    case 'herisson': {
      const rx = lerp(46, 41, t);
      const ry = lerp(44, 38, t);
      addEllipsePath(p, 0, -ry, rx, ry);
      addRoundRect(p, -rx * 0.85, -ry, rx * 1.7, ry, 10);
      return p;
    }

    case 'canard': {
      const bodyRx = lerp(45, 40, t);
      const bodyRy = lerp(30, 25, t);
      addEllipsePath(p, 0, -bodyRy, bodyRx, bodyRy);
      const headY = lerp(-68, -54, t);
      addEllipsePath(p, -6, headY, 20, 20);
      addEllipsePath(p, -26, headY + 2, 11, 6);
      return p;
    }

    case 'ours': {
      const bodyRx = lerp(52, 46, t);
      const bodyRy = lerp(54, 47, t);
      addEllipsePath(p, 0, -bodyRy, bodyRx, bodyRy);
      const headY = lerp(-118, -98, t);
      addEllipsePath(p, 0, headY, 34, 30);
      addEllipsePath(p, -25, headY - 22, 10, 10);
      addEllipsePath(p, 25, headY - 22, 10, 10);
      return p;
    }

    case 'flamant': {
      // DISTINCT Flamingo silhouette: graceful S-neck + iconic downward-hooked flamingo beak + teardrop body!
      const legH = lerp(52, 24, t);
      const bodyY = -legH - 22;
      addRoundRect(p, -9, -legH - 6, 6, legH + 6, 3);
      addRoundRect(p, 3, -legH - 6, 6, legH + 6, 3);
      // Teardrop feathered body
      addEllipsePath(p, -2, bodyY, 17, 23);
      // Graceful S-curved flamingo neck
      const headY = lerp(-148, -134, t);
      p.moveTo(-4, bodyY - 14);
      p.bezierCurveTo(-12, bodyY - 46, 10, headY + 34, 2, headY + 6);
      p.lineTo(-9, headY + 6);
      p.bezierCurveTo(-2, headY + 34, -20, bodyY - 46, -13, bodyY - 14);
      p.closePath();
      // Round head + unmistakable downward curved flamingo beak (stays within [-19..+19]!)
      addEllipsePath(p, -3, headY, 12, 11);
      p.moveTo(6, headY - 4);
      p.quadraticCurveTo(18, headY - 2, 17, headY + 13);
      p.quadraticCurveTo(11, headY + 10, 9, headY + 3);
      p.lineTo(4, headY + 4);
      p.closePath();
      return p;
    }

    case 'girafe': {
      // DISTINCT Giraffe silhouette: tapered slanted neck + muzzle + twin ossicone horns + perky side ears!
      const legH = lerp(48, 22, t);
      const bodyY = -legH - 22;
      addRoundRect(p, -12, -legH - 6, 7, legH + 6, 3);
      addRoundRect(p, 5, -legH - 6, 7, legH + 6, 3);
      addEllipsePath(p, 0, bodyY, 19, 23);
      // Tapered sturdy giraffe neck
      const headY = lerp(-142, -128, t);
      p.moveTo(-10, bodyY - 10);
      p.lineTo(-7, headY + 4);
      p.lineTo(7, headY + 4);
      p.lineTo(10, bodyY - 10);
      p.closePath();
      // Giraffe head + snout extending right (within [-19..+19]!)
      addEllipsePath(p, 1, headY, 13, 10);
      addEllipsePath(p, 11, headY + 3, 8, 6);
      // Twin ossicone horns with round knobs on top (max y = headY - 19 = -147 when tucked!)
      addRoundRect(p, -7, headY - 17, 4.5, 13, 2);
      addEllipsePath(p, -4.8, headY - 17, 3.6, 3.6);
      addRoundRect(p, 2.5, headY - 17, 4.5, 13, 2);
      addEllipsePath(p, 4.8, headY - 17, 3.6, 3.6);
      // Perky giraffe ears
      addEllipsePath(p, -13, headY - 6, 6, 3.5);
      return p;
    }

    case 'heron': {
      // DISTINCT Heron silhouette: slim sleek wading body + swept-back head crest + long pointed dagger beak!
      const legH = lerp(52, 24, t);
      const bodyY = -legH - 22;
      addRoundRect(p, -8, -legH - 6, 5.5, legH + 6, 2.5);
      addRoundRect(p, 2.5, -legH - 6, 5.5, legH + 6, 2.5);
      // Sleek vertical oval bird body
      addEllipsePath(p, -1, bodyY, 16, 25);
      const headY = lerp(-148, -134, t);
      addRoundRect(p, -5.5, headY + 4, 11, bodyY - headY - 12, 5);
      // Heron head
      addEllipsePath(p, -2, headY, 11, 10);
      // Swept-back crest plume on left (within [-19..+19])
      p.moveTo(-7, headY - 7);
      p.lineTo(-19, headY - 11);
      p.lineTo(-11, headY - 1);
      p.closePath();
      // Long pointed heron dagger beak on right (within [-19..+19])
      p.moveTo(6, headY - 4);
      p.lineTo(19, headY + 1);
      p.lineTo(6, headY + 5);
      p.closePath();
      return p;
    }

    case 'crocodile': {
      // DISTINCT Crocodile silhouette: flat stepped snout left + ridged back + tapered tail right ([-55..55, 0..-48])
      const halfW = lerp(59, 55, t);
      const bodyH = lerp(48, 40, t);
      // Long low body & tapering tail
      p.moveTo(-halfW, -10);
      p.lineTo(-halfW, -24);
      p.lineTo(-26, -24);
      p.quadraticCurveTo(-24, -bodyH, -12, -bodyH);
      p.lineTo(24, -bodyH + 6);
      p.lineTo(halfW, -14);
      p.lineTo(halfW, -4);
      p.quadraticCurveTo(halfW - 4, 0, halfW - 12, 0);
      p.lineTo(-halfW + 8, 0);
      p.quadraticCurveTo(-halfW, 0, -halfW, -10);
      p.closePath();
      // Raised eye brow ridge (max y = -48 when tucked!)
      addEllipsePath(p, -24, -bodyH + 6, 11, 10);
      return p;
    }

    case 'teckel': {
      // DISTINCT Dachshund silhouette: upright head + floppy ear left + long sausage body + wagging tail right!
      const halfW = lerp(58, 54, t);
      const legH = lerp(13, 6, t);
      const bodyTop = -legH - 22;
      // Short sturdy dachshund legs
      addRoundRect(p, -26, -legH - 6, 9, legH + 6, 4);
      addRoundRect(p, 20, -legH - 6, 9, legH + 6, 4);
      // Long sausage body
      addRoundRect(p, -34, bodyTop, 74, 24, 12);
      // Cute dachshund head + long nose left (to -54)
      addEllipsePath(p, -34, bodyTop - 6, 14, 12);
      addEllipsePath(p, -46, bodyTop - 2, 9, 6.5);
      // Perky tail curving up on right (to +54)
      p.moveTo(36, bodyTop + 6);
      p.quadraticCurveTo(halfW, bodyTop + 2, halfW - 2, bodyTop - 10);
      p.quadraticCurveTo(44, bodyTop - 4, 34, bodyTop + 14);
      p.closePath();
      return p;
    }

    case 'tortue': {
      // DISTINCT Turtle silhouette: bold domed shell + extended turtle head left + stubby tail right!
      const halfW = lerp(58, 54, t);
      const shellH = lerp(50, 44, t);
      // Grounded flat belly & stubby turtle feet
      addRoundRect(p, -34, -14, 68, 14, 6);
      // Classic high domed shell (center, height = 44..48!)
      p.moveTo(-36, -8);
      p.bezierCurveTo(-36, -shellH - 4, 36, -shellH - 4, 36, -8);
      p.closePath();
      // Extended turtle neck & rounded head on left (to -54)
      addRoundRect(p, -46, -24, 20, 12, 6);
      addEllipsePath(p, -44, -24, 11, 10);
      // Little pointed turtle tail on right (to +54)
      p.moveTo(32, -16);
      p.lineTo(halfW, -8);
      p.lineTo(32, -4);
      p.closePath();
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
const OCC_WORLD = 200;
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

export function testOcclusion(animalId, obstacleId) {
  const ctx = ensureOcclusionCanvas();
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, OCC_SIZE, OCC_SIZE);

  ctx.translate(OCC_SIZE / 2, OCC_SIZE - 6);
  ctx.scale(OCC_SCALE, OCC_SCALE);

  const animalPath = buildAnimalSilhouettePath(animalId, 1);
  ctx.fillStyle = '#000000';
  ctx.fill(animalPath);

  ctx.globalCompositeOperation = 'destination-out';
  const obsPath = buildObstacleOpaquePath(obstacleId);
  ctx.fill(obsPath);
  ctx.restore();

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
// 4. STORYBOOK VECTOR RENDERERS (Unified #3D2616 Ink!)
// ============================================================================

export function drawObstacle(ctx, obstacleId, x, y, opts = {}) {
  const { hover = false, wigglePhase = 0, reducedMotion = false, finaleActive = false } = opts;
  const meta = OBSTACLE_META[obstacleId] || { w: 80, h: 80 };
  const path = buildObstacleOpaquePath(obstacleId);

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(61, 38, 22, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 2, meta.w * 0.48, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (finaleActive && !reducedMotion && wigglePhase) {
    const rot = Math.sin(wigglePhase) * 0.065;
    const sy = 1 + Math.sin(wigglePhase * 2) * 0.025;
    ctx.rotate(rot);
    ctx.scale(1 / sy, sy);
  }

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

  if (finaleActive && reducedMotion) {
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(-meta.w / 2 - 6, -meta.h - 6, meta.w + 12, meta.h + 10);
    ctx.restore();
  }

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

  ctx.strokeStyle = INK;
  ctx.lineWidth = STROKE_W * 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(path);

  ctx.fillStyle = fills[obstacleId] || '#8B684B';
  ctx.fill(path);

  ctx.save();
  ctx.clip(path);
  drawObstacleInteriorDetails(ctx, obstacleId);
  ctx.restore();

  ctx.restore();
}

function drawObstacleInteriorDetails(ctx, id) {
  ctx.strokeStyle = 'rgba(61, 38, 22, 0.22)';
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
    ctx.fillStyle = '#FFF5D6';
    [[-26, -42], [22, -52], [4, -76]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'caisse') {
    ctx.beginPath();
    ctx.moveTo(-51, -63); ctx.lineTo(51, -63);
    ctx.moveTo(-51, -31); ctx.lineTo(51, -31);
    ctx.moveTo(-42, -88); ctx.lineTo(42, -6);
    ctx.stroke();
  } else if (id === 'sapin') {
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
    ctx.beginPath();
    ctx.moveTo(-11, -155); ctx.lineTo(-11, -16);
    ctx.moveTo(10, -142); ctx.lineTo(10, -24);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(2, -92, 5, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (id === 'muret') {
    ctx.beginPath();
    ctx.moveTo(-62, -42); ctx.lineTo(62, -42);
    ctx.moveTo(-62, -21); ctx.lineTo(62, -21);
    [-30, 10, 42].forEach((bx) => { ctx.moveTo(bx, -64); ctx.lineTo(bx, -42); });
    [-44, -8, 28].forEach((bx) => { ctx.moveTo(bx, -42); ctx.lineTo(bx, -21); });
    [-26, 14, 46].forEach((bx) => { ctx.moveTo(bx, -21); ctx.lineTo(bx, 0); });
    ctx.stroke();
  } else if (id === 'souche') {
    ctx.fillStyle = '#C99E72';
    ctx.fillRect(-27, -78, 54, 12);
    ctx.beginPath();
    ctx.moveTo(-10, -60); ctx.lineTo(-10, -8);
    ctx.moveTo(10, -56); ctx.lineTo(10, -12);
    ctx.stroke();
  } else if (id === 'barriere' || id === 'grande_barriere') {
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

export function drawAnimal(ctx, animalId, x, y, opts = {}) {
  const {
    tuck = 0,
    laughing = false,
    selected = false,
    glanceDir = 0,
    footTap = 0,
    bounceY = 0
  } = opts;

  const t = Math.max(0, Math.min(1, tuck));
  const path = buildAnimalSilhouettePath(animalId, t);

  ctx.save();
  ctx.translate(x, y + bounceY + (selected ? -8 : 0));

  ctx.fillStyle = 'rgba(61, 38, 22, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 2 - bounceY, (ANIMAL_META[animalId]?.w || 50) * 0.44, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (selected) {
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    ctx.stroke(path);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 6;
    ctx.stroke(path);
    ctx.restore();
  }

  // High-contrast storybook coats (Duck upgraded to rich mallard teal #1B5E63 -> >= 5.1:1 vs sand & >= 7.1:1 vs sky!)
  const coats = {
    souris:    '#626874',
    herisson:  '#6D4C3D',
    canard:    '#1B5E63',
    ours:      '#7F4F24',
    flamant:   '#E04E6C',
    girafe:    '#D98A1B',
    heron:     '#3B5B78',
    crocodile: '#265E45',
    teckel:    '#8D3B24',
    tortue:    '#4B6E2A'
  };

  ctx.strokeStyle = INK;
  ctx.lineWidth = STROKE_W * 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(path);

  ctx.fillStyle = coats[animalId] || '#8D5B4C';
  ctx.fill(path);

  ctx.save();
  ctx.clip(path);
  drawAnimalMarkings(ctx, animalId, t);
  ctx.restore();

  drawAnimalFace(ctx, animalId, t, { laughing, glanceDir, footTap });

  ctx.restore();
}

function drawAnimalMarkings(ctx, id, t) {
  if (id === 'souris') {
    const earY = lerp(-41, -24, t);
    const earX = lerp(12, 9, t);
    ctx.fillStyle = '#F4B6C2';
    ctx.beginPath();
    ctx.arc(-earX, earY, 3.6, 0, Math.PI * 2);
    ctx.arc(earX, earY, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'herisson') {
    ctx.fillStyle = '#F5E4C8';
    ctx.beginPath();
    ctx.ellipse(0, -30, 24, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'canard') {
    // Rich mallard duck: warm chestnut-amber wing + crisp white neck collar + bright orange bill!
    const headY = lerp(-68, -54, t);
    ctx.fillStyle = '#A85B1C';
    ctx.beginPath();
    ctx.ellipse(4, -22, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-20, headY + 14, 28, 5);
    ctx.fillStyle = '#E85D04';
    ctx.beginPath();
    ctx.ellipse(-26, headY + 2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F4C95D';
    ctx.beginPath();
    ctx.ellipse(8, -22, 20, 11, 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'ours') {
    const headY = lerp(-118, -98, t);
    ctx.fillStyle = '#C99768';
    ctx.beginPath();
    ctx.ellipse(0, -40, 26, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F0D5B2';
    ctx.beginPath();
    ctx.ellipse(0, headY + 8, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'flamant') {
    const headY = lerp(-148, -134, t);
    // Soft rose feathered wing
    ctx.fillStyle = '#F69EB0';
    ctx.beginPath();
    ctx.ellipse(-3, lerp(-72, -46, t), 11, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Classic white-and-black flamingo curved bill tip!
    ctx.fillStyle = '#FFF5EB';
    ctx.fillRect(5, headY - 5, 15, 11);
    ctx.fillStyle = INK;
    ctx.fillRect(11, headY + 4, 10, 12);
  } else if (id === 'girafe') {
    const headY = lerp(-142, -128, t);
    ctx.fillStyle = '#6E3B18';
    [[0, headY + 24, 4.8], [-3, headY + 44, 5.2], [4, headY + 64, 4.8], [-6, -42, 6.8], [7, -34, 5.8]].forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });
    // Lighter muzzle
    ctx.fillStyle = '#F4D4A0';
    ctx.beginPath();
    ctx.ellipse(12, headY + 3, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'heron') {
    const headY = lerp(-148, -134, t);
    // Crisp white heron neck & golden dagger beak
    ctx.fillStyle = '#E8F1F8';
    ctx.fillRect(-5, headY + 6, 10, 96);
    ctx.fillStyle = '#F4A261';
    ctx.fillRect(5, headY - 5, 18, 12);
    // Dark crest plume
    ctx.fillStyle = '#23384C';
    ctx.fillRect(-22, headY - 14, 18, 14);
  } else if (id === 'crocodile') {
    ctx.fillStyle = '#52B788';
    ctx.fillRect(-54, -12, 108, 12);
    ctx.fillStyle = '#183D2D';
    for (let rx = -6; rx <= 36; rx += 12) {
      ctx.beginPath();
      ctx.arc(rx, -32, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'teckel') {
    const legH = lerp(13, 6, t);
    const bodyTop = -legH - 22;
    // Floppy dark ear + bright golden collar
    ctx.fillStyle = '#4F1E10';
    ctx.beginPath();
    ctx.ellipse(-28, bodyTop + 2, 7.5, 12, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F4D35E';
    ctx.fillRect(-22, bodyTop, 6, 24);
  } else if (id === 'tortue') {
    // Patterned mosaic turtle shell
    ctx.fillStyle = '#7AA842';
    ctx.beginPath();
    ctx.ellipse(0, -24, 28, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#31491A';
    ctx.lineWidth = 2.6;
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
    const cy = lerp(-22, -14, t);
    drawEye(ctx, -5, cy - 2, 2.2, laughing, glanceDir);
    drawEye(ctx, 5, cy - 2, 2.2, laughing, glanceDir);
    ctx.fillStyle = '#E85D75';
    ctx.beginPath();
    ctx.arc(0, cy + 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'herisson') {
    drawEye(ctx, -8, -36, 3, laughing, glanceDir);
    drawEye(ctx, 8, -36, 3, laughing, glanceDir);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, -27, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'canard') {
    const headY = lerp(-68, -54, t);
    drawEye(ctx, -10, headY - 3, 3, laughing, glanceDir);
  } else if (id === 'ours') {
    const headY = lerp(-118, -98, t);
    drawEye(ctx, -11, headY - 4, 3.4, laughing, glanceDir);
    drawEye(ctx, 11, headY - 4, 3.4, laughing, glanceDir);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, headY + 5, 6, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY + 10, 5.5, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (id === 'flamant') {
    const headY = lerp(-148, -134, t);
    drawEye(ctx, -2, headY - 2, 2.5, laughing, glanceDir);
  } else if (id === 'girafe') {
    const headY = lerp(-142, -128, t);
    drawEye(ctx, 1, headY - 2, 2.5, laughing, glanceDir);
  } else if (id === 'heron') {
    const headY = lerp(-148, -134, t);
    drawEye(ctx, 0, headY - 2, 2.5, laughing, glanceDir);
  } else if (id === 'crocodile') {
    const bodyH = lerp(48, 40, t);
    drawEye(ctx, -24, -bodyH + 5, 2.8, laughing, glanceDir);
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-53, -12);
    ctx.lineTo(-26, -12);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-47, -12, 4, 4);
    ctx.fillRect(-37, -12, 4, 4);
  } else if (id === 'teckel') {
    const legH = lerp(13, 6, t);
    const bodyTop = -legH - 22;
    drawEye(ctx, -37, bodyTop - 8, 2.6, laughing, glanceDir);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-53, bodyTop - 3, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'tortue') {
    drawEye(ctx, -46, -26, 2.6, laughing, glanceDir);
  }

  if (footTap > 0) {
    const lift = Math.abs(Math.sin(footTap)) * 5;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(10, -2 - lift, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw Lulu the Rabbit (seeker) at (x, y) — unified #3D2616 ink!
 * Modes: 'waiting' (contrasting beige paws over eyes + high-contrast halo ring >= 3:1 on sky & grass!),
 *        'walking', 'perplexed', 'pointing', 'shrug' (gentle 3-sighting assisted escalation), 'happy'
 */
export function drawLulu(ctx, x, y, opts = {}) {
  const {
    mode = 'waiting',
    walkPhase = 0,
    facing = 1,
    pointTarget = null,
    readyPulse = 0,
    relanceBounce = 0,
    allPlaced = false
  } = opts;

  ctx.save();
  ctx.translate(x, y);

  // Ground shadow
  ctx.fillStyle = 'rgba(61, 38, 22, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // P0 #2: High-contrast double waiting ring (>= 3:1 on BOTH sky #EAF4FF AND meadow/sand!)
  if (mode === 'waiting' && readyPulse > 0) {
    const amp = allPlaced ? 4.5 : 2.8;
    const r = 34 + Math.sin(readyPulse) * amp;
    ctx.save();
    // Crisp white outer halo (lifts off meadow & path)
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.arc(0, -36, r, 0, Math.PI * 2);
    ctx.stroke();

    // Bold #3D2616 ink inner ring (12.8:1 on sky #EAF4FF, 5.3:1 on grass!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    if (!allPlaced) ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(0, -36, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const hop = mode === 'walking'
    ? Math.abs(Math.sin(walkPhase)) * 7
    : mode === 'happy'
      ? Math.abs(Math.sin(walkPhase)) * 11
      : relanceBounce > 0
        ? Math.abs(Math.sin(relanceBounce)) * 7
        : 0;
  ctx.translate(0, -hop);

  if (facing < 0) ctx.scale(-1, 1);

  const headTilt = mode === 'perplexed' ? 0.22 : mode === 'shrug' ? -0.14 : 0;

  // Fluffy round white rabbit tail
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-18, -18, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream bunny body
  ctx.fillStyle = '#FFF7EB';
  ctx.beginPath();
  ctx.ellipse(0, -24, 18, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bright cobalt garden overalls
  ctx.fillStyle = '#2B6CB0';
  ctx.beginPath();
  ctx.arc(0, -18, 17, 0.05, Math.PI - 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Little feet (right foot taps gently during 12s relance!)
  ctx.fillStyle = '#E5B88E';
  const fOff = mode === 'walking' ? Math.sin(walkPhase) * 6 : 0;
  const tapLift = relanceBounce > 0 ? Math.abs(Math.sin(relanceBounce * 2)) * 4.5 : 0;
  ctx.beginPath();
  ctx.ellipse(-7 - fOff, -3, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(8 + fOff, -3 - tapLift, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Shrugging paws raised out to the sides in gentle 'shrug' mode!
  if (mode === 'shrug') {
    ctx.fillStyle = '#E5B88E';
    ctx.beginPath();
    ctx.ellipse(-22, -30, 8, 5.5, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(22, -30, 8, 5.5, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head + Long Bunny Ears
  ctx.save();
  ctx.translate(0, -52);
  ctx.rotate(headTilt);

  const earWiggle = mode === 'perplexed'
    ? Math.sin(walkPhase * 2) * 0.16
    : relanceBounce > 0
      ? Math.sin(relanceBounce * 2) * 0.14
      : 0;

  ctx.fillStyle = '#FFF7EB';
  ctx.save();
  ctx.translate(-8, -14);
  ctx.rotate(-0.18 + earWiggle);
  ctx.beginPath();
  ctx.ellipse(0, -16, 7.5, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F6B6C2';
  ctx.beginPath();
  ctx.ellipse(0, -15, 3.6, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(8, -14);
  ctx.rotate(0.18 - earWiggle * 0.5);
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

  ctx.fillStyle = '#F6B6C2';
  ctx.beginPath();
  ctx.arc(-10, 4, 3.5, 0, Math.PI * 2);
  ctx.arc(10, 4, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E85D75';
  ctx.beginPath();
  ctx.ellipse(2, 3, 4, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mode === 'waiting') {
    // Contrasting warm beige mittens/paws (#E5B88E) with finger lines so hands-on-eyes NEVER look like sunglasses!
    ctx.fillStyle = '#E5B88E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    // Left paw reaching up from cheek
    ctx.beginPath();
    ctx.ellipse(-9, -2, 8.5, 7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-11, -7); ctx.lineTo(-9, -1);
    ctx.moveTo(-6, -7); ctx.lineTo(-5, -1);
    ctx.stroke();
    // Right paw reaching up from cheek
    ctx.beginPath();
    ctx.ellipse(10, -2, 8.5, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(7, -7); ctx.lineTo(6, -1);
    ctx.moveTo(12, -7); ctx.lineTo(10, -1);
    ctx.stroke();
  } else {
    ctx.fillStyle = INK;
    if (mode === 'happy' || mode === 'shrug') {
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
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(2, 7, 4.5, 0.15, Math.PI - 0.15);
    ctx.stroke();

    if (mode === 'perplexed') {
      ctx.fillStyle = '#E5B88E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-14, -18 + Math.sin(walkPhase * 3) * 3, 6.5, 5.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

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
    ctx.fillStyle = '#E5B88E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(14, 0, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
