/**
 * La Boîte à Jeux — Cache-Cache au Jardin · ALBUM « CLAIRIÈRE » (Refonte Itération 1)
 *
 * Single-Source Path2D Occlusion + Storybook Gouache Illustration:
 *  - Encre unifiée #342114 (identique au Goûter de Pic !)
 *  - Contours doux teintés (#4A311E, 2.8px) sur les cachettes vs contour franc (#342114, 3.6px) sur les amis
 *  - Lumière d'après-midi venant du haut-gauche sur chaque obstacle & animal
 *  - Flamant 100% réparé (cou en ruban lisse sans auto-intersection, vrai bec courbé gouache !)
 *  - Hérisson unifié avec la famille du Goûter de Pic (vrais piquants doux en lobes !)
 *  - Tronc organique à racines douces & souche à cernes de bois (fini les rectangles bruts !)
 *  - Lulu redessiné avec de VRAIS BRAS repliés devant les yeux (fini les « lunettes » !),
 *    mode 'curious' en FINALE, et médaillon chaud d'invitation dès que tous les animaux sont placés
 */

export const INK = '#342114';
export const OBS_INK = '#47301E';
export const STROKE_ANIMAL = 3.6;
export const STROKE_OBS = 2.8;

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
  caillou:         { w: 62,  h: 48,  perforated: false },
  buisson:         { w: 106, h: 96,  perforated: false },
  caisse:          { w: 102, h: 94,  perforated: false },
  sapin:           { w: 124, h: 176, perforated: false },
  tronc:           { w: 56,  h: 172, perforated: false },
  muret:           { w: 124, h: 64,  perforated: false },
  souche:          { w: 56,  h: 78,  perforated: false },
  barriere:        { w: 108, h: 96,  perforated: true  },
  grande_barriere: { w: 122, h: 170, perforated: true  },
  herbes:          { w: 122, h: 172, perforated: true  }
};

export function buildObstacleOpaquePath(obstacleId) {
  const p = new Path2D();
  switch (obstacleId) {
    case 'caillou': {
      // Organic sunlit river boulder
      p.moveTo(-31, 0);
      p.bezierCurveTo(-32, -26, -24, -46, -2, -48);
      p.bezierCurveTo(21, -49, 32, -32, 31, 0);
      p.closePath();
      return p;
    }

    case 'buisson': {
      // Lush multi-lobed storybook woodland shrub
      addEllipsePath(p, 0, -49, 46, 47);
      addEllipsePath(p, -29, -32, 24, 32);
      addEllipsePath(p, 29, -32, 24, 32);
      addRoundRect(p, -49, -34, 98, 34, 15);
      return p;
    }

    case 'caisse': {
      addRoundRect(p, -51, -94, 102, 94, 8);
      return p;
    }

    case 'sapin': {
      // Organic scalloped Nordic spruce
      p.moveTo(-62, 0);
      p.quadraticCurveTo(-63, -34, -57, -56);
      p.lineTo(-49, -62);
      p.lineTo(-57, -67);
      p.quadraticCurveTo(-57, -92, -52, -110);
      p.lineTo(-43, -116);
      p.lineTo(-50, -120);
      p.quadraticCurveTo(-46, -138, 0, -176);
      p.quadraticCurveTo(46, -138, 50, -120);
      p.lineTo(43, -116);
      p.lineTo(52, -110);
      p.quadraticCurveTo(57, -92, 57, -67);
      p.lineTo(49, -62);
      p.lineTo(57, -56);
      p.quadraticCurveTo(63, -34, 62, 0);
      p.closePath();
      return p;
    }

    case 'tronc': {
      // Organic gnarled tree trunk with flared mossy root base & gentle canopy shoulder (strictly hides tall/narrow!)
      p.moveTo(-31, 0);
      p.quadraticCurveTo(-27, -26, -26, -64);
      p.quadraticCurveTo(-28, -118, -26, -162);
      p.quadraticCurveTo(-25, -172, 0, -172);
      p.quadraticCurveTo(25, -172, 26, -162);
      p.quadraticCurveTo(28, -118, 26, -64);
      p.quadraticCurveTo(27, -26, 31, 0);
      p.closePath();
      return p;
    }

    case 'muret': {
      // Organic dry-stone garden wall with slightly rounded top coping
      p.moveTo(-62, 0);
      p.lineTo(-62, -56);
      p.quadraticCurveTo(-62, -64, -52, -64);
      p.lineTo(52, -64);
      p.quadraticCurveTo(62, -64, 62, -56);
      p.lineTo(62, 0);
      p.closePath();
      return p;
    }

    case 'souche': {
      // Rustic cut stump with gently flared base & rounded cut top (hides only souris!)
      p.moveTo(-31, 0);
      p.quadraticCurveTo(-27, -26, -26, -68);
      p.quadraticCurveTo(-25, -78, 0, -78);
      p.quadraticCurveTo(25, -78, 26, -68);
      p.quadraticCurveTo(27, -26, 31, 0);
      p.closePath();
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
        p.lineTo(cx - 5, -158);
        p.lineTo(cx, -170);
        p.lineTo(cx + 5, -158);
        p.lineTo(cx + 5, 0);
        p.closePath();
      });
      addRoundRect(p, -60, -64, 120, 7, 3);
      addRoundRect(p, -60, -132, 120, 7, 3);
      return p;
    }

    case 'herbes': {
      const blades = [
        { x: -52, topX: -58, h: 148, w: 8 },
        { x: -34, topX: -39, h: 168, w: 8 },
        { x: -18, topX: -22, h: 160, w: 7 },
        { x:  18, topX:  22, h: 162, w: 7 },
        { x:  35, topX:  40, h: 172, w: 8 },
        { x:  52, topX:  58, h: 150, w: 8 }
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
//    Zero self-intersections, storybook silhouettes, exact occlusion matrices!
// ============================================================================
export const ANIMAL_META = {
  souris:    { w: 36,  h: 32,  standH: 48  },
  herisson:  { w: 82,  h: 76,  standH: 88  },
  canard:    { w: 80,  h: 74,  standH: 88  },
  ours:      { w: 92,  h: 126, standH: 146 },
  flamant:   { w: 38,  h: 144, standH: 150 },
  girafe:    { w: 38,  h: 144, standH: 156 },
  heron:     { w: 38,  h: 144, standH: 150 },
  crocodile: { w: 110, h: 48,  standH: 54  },
  teckel:    { w: 110, h: 48,  standH: 56  },
  tortue:    { w: 110, h: 48,  standH: 54  }
};

export function buildAnimalSilhouettePath(animalId, tuck = 1) {
  const p = new Path2D();
  const t = Math.max(0, Math.min(1, tuck));

  switch (animalId) {
    case 'souris': {
      const rx = lerp(21, 17, t);
      const ry = lerp(19, 13, t);
      addEllipsePath(p, 0, -ry, rx, ry);
      const earY = lerp(-39, -23, t);
      const earX = lerp(12, 9, t);
      const earR = lerp(8.5, 5.5, t);
      addEllipsePath(p, -earX, earY, earR, earR);
      addEllipsePath(p, earX, earY, earR, earR);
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
      // Adorable scalloped woodland hedgehog matching Le Goûter de Pic (soft quill lobes around mantle!)
      const rx = lerp(45, 40, t);
      const ry = lerp(42, 36, t);
      const cy = -ry;
      const lobes = 11;
      const startDeg = 192;
      const endDeg = -12;
      const pts = [];
      for (let i = 0; i <= lobes; i += 1) {
        const deg = startDeg + ((endDeg - startDeg) * i) / lobes;
        const a = (deg * Math.PI) / 180;
        pts.push({ x: Math.cos(a) * rx, y: cy - Math.sin(a) * ry, deg });
      }
      p.moveTo(-rx * 0.84, 0);
      p.lineTo(pts[0].x, pts[0].y);
      for (let i = 0; i < pts.length - 1; i += 1) {
        const midDeg = (pts[i].deg + pts[i + 1].deg) / 2;
        const ma = (midDeg * Math.PI) / 180;
        const tx = Math.cos(ma) * (rx + lerp(6.5, 4.5, t));
        const ty = cy - Math.sin(ma) * (ry + lerp(6.5, 4.5, t));
        p.quadraticCurveTo(tx, ty, pts[i + 1].x, pts[i + 1].y);
      }
      p.lineTo(rx * 0.84, 0);
      p.closePath();
      return p;
    }

    case 'canard': {
      const bodyRx = lerp(44, 39, t);
      const bodyRy = lerp(29, 24, t);
      addEllipsePath(p, 0, -bodyRy, bodyRx, bodyRy);
      const headY = lerp(-66, -53, t);
      addEllipsePath(p, -6, headY, 20, 19);
      addEllipsePath(p, -26, headY + 2, 11, 6);
      return p;
    }

    case 'ours': {
      const bodyRx = lerp(50, 45, t);
      const bodyRy = lerp(50, 44, t);
      addEllipsePath(p, 0, -bodyRy, bodyRx, bodyRy);
      // Cute grounded feet when standing (tucked neatly inside body when hiding!)
      if (t < 0.7) {
        const fw = lerp(14, 8, t);
        addEllipsePath(p, -22, -6, fw, 7);
        addEllipsePath(p, 22, -6, fw, 7);
      }
      const headY = lerp(-112, -95, t);
      addEllipsePath(p, 0, headY, 33, 29);
      addEllipsePath(p, -24, headY - 21, 10, 10);
      addEllipsePath(p, 24, headY - 21, 10, 10);
      return p;
    }

    case 'flamant': {
      // 100% CLEAN NON-SELF-INTERSECTING FLAMINGO SILHOUETTE (zero black triangles!)
      const legH = lerp(48, 22, t);
      const bodyY = -legH - 21;
      addRoundRect(p, -8.5, -legH - 6, 5.5, legH + 6, 2.5);
      addRoundRect(p, 3, -legH - 6, 5.5, legH + 6, 2.5);
      // Plump rose feathered body
      addEllipsePath(p, -2, bodyY, 17, 22);
      // Smooth non-intersecting S-curved neck ribbon sampled cleanly along centerline!
      const headY = lerp(-136, -126, t);
      const yBot = bodyY - 14;
      const yTop = headY + 5;
      const steps = 10;
      const leftPts = [];
      const rightPts = [];
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const yy = lerp(yBot, yTop, u);
        // Gentle S-curve: swings softly left at bottom, right at top (never folds over itself!)
        const cx = -2 + Math.sin(u * Math.PI * 1.35 - 0.5) * 4.8;
        const hw = lerp(6.2, 4.6, u);
        leftPts.push([cx - hw, yy]);
        rightPts.push([cx + hw, yy]);
      }
      p.moveTo(leftPts[0][0], leftPts[0][1]);
      for (let i = 1; i < leftPts.length; i += 1) p.lineTo(leftPts[i][0], leftPts[i][1]);
      for (let i = rightPts.length - 1; i >= 0; i -= 1) p.lineTo(rightPts[i][0], rightPts[i][1]);
      p.closePath();

      // Round head + graceful downward curved flamingo beak (strictly inside [-19..+19]!)
      addEllipsePath(p, 0, headY, 11.5, 10.5);
      p.moveTo(8, headY - 4);
      p.quadraticCurveTo(19, headY - 2, 18, headY + 12);
      p.quadraticCurveTo(12, headY + 10, 10, headY + 3);
      p.lineTo(6, headY + 4);
      p.closePath();
      return p;
    }

    case 'girafe': {
      const legH = lerp(46, 20, t);
      const bodyY = -legH - 21;
      addRoundRect(p, -11, -legH - 6, 6.5, legH + 6, 3);
      addRoundRect(p, 4.5, -legH - 6, 6.5, legH + 6, 3);
      addEllipsePath(p, 0, bodyY, 18, 22);
      const headY = lerp(-132, -122, t);
      p.moveTo(-9, bodyY - 10);
      p.lineTo(-6.5, headY + 4);
      p.lineTo(6.5, headY + 4);
      p.lineTo(9, bodyY - 10);
      p.closePath();
      addEllipsePath(p, 1, headY, 12.5, 9.5);
      addEllipsePath(p, 11, headY + 3, 7.5, 5.5);
      addRoundRect(p, -6.5, headY - 16, 4.2, 12, 2);
      addEllipsePath(p, -4.4, headY - 16, 3.4, 3.4);
      addRoundRect(p, 2.3, headY - 16, 4.2, 12, 2);
      addEllipsePath(p, 4.4, headY - 16, 3.4, 3.4);
      addEllipsePath(p, -12.5, headY - 5, 5.5, 3.2);
      return p;
    }

    case 'heron': {
      const legH = lerp(48, 22, t);
      const bodyY = -legH - 21;
      addRoundRect(p, -7.5, -legH - 6, 5, legH + 6, 2.5);
      addRoundRect(p, 2.5, -legH - 6, 5, legH + 6, 2.5);
      addEllipsePath(p, -1, bodyY, 16, 24);
      const headY = lerp(-136, -126, t);
      addRoundRect(p, -5, headY + 4, 10, bodyY - headY - 12, 5);
      addEllipsePath(p, -2, headY, 10.5, 9.5);
      p.moveTo(-7, headY - 6);
      p.lineTo(-19, headY - 10);
      p.lineTo(-10, headY - 1);
      p.closePath();
      p.moveTo(6, headY - 3.5);
      p.lineTo(19, headY + 1);
      p.lineTo(6, headY + 4.5);
      p.closePath();
      return p;
    }

    case 'crocodile': {
      const halfW = lerp(58, 54, t);
      const bodyH = lerp(46, 39, t);
      p.moveTo(-halfW, -9);
      p.quadraticCurveTo(-halfW, -23, -halfW + 10, -23);
      p.lineTo(-26, -23);
      p.quadraticCurveTo(-24, -bodyH, -10, -bodyH);
      p.lineTo(22, -bodyH + 5);
      p.quadraticCurveTo(42, -24, halfW, -13);
      p.quadraticCurveTo(halfW, 0, halfW - 12, 0);
      p.lineTo(-halfW + 10, 0);
      p.quadraticCurveTo(-halfW, 0, -halfW, -9);
      p.closePath();
      addEllipsePath(p, -23, -bodyH + 6, 10.5, 9.5);
      return p;
    }

    case 'teckel': {
      const halfW = lerp(58, 54, t);
      const legH = lerp(13, 6, t);
      const bodyTop = -legH - 22;
      addRoundRect(p, -26, -legH - 6, 9, legH + 6, 4);
      addRoundRect(p, 20, -legH - 6, 9, legH + 6, 4);
      addRoundRect(p, -34, bodyTop, 74, 24, 12);
      addEllipsePath(p, -34, bodyTop - 6, 14, 12);
      addEllipsePath(p, -46, bodyTop - 2, 9, 6.5);
      p.moveTo(36, bodyTop + 6);
      p.quadraticCurveTo(halfW, bodyTop + 2, halfW - 2, bodyTop - 10);
      p.quadraticCurveTo(44, bodyTop - 4, 34, bodyTop + 14);
      p.closePath();
      return p;
    }

    case 'tortue': {
      const halfW = lerp(58, 54, t);
      const shellH = lerp(48, 43, t);
      addRoundRect(p, -34, -14, 68, 14, 6);
      p.moveTo(-36, -8);
      p.bezierCurveTo(-36, -shellH - 4, 36, -shellH - 4, 36, -8);
      p.closePath();
      addRoundRect(p, -46, -24, 20, 12, 6);
      addEllipsePath(p, -44, -24, 11, 10);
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
// 3. REAL OFFSCREEN 128×128 PIXEL-EXACT OCCLUSION TEST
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
// 4. STORYBOOK GOUACHE OBSTACLE RENDERER
// ============================================================================
export function drawObstacle(ctx, obstacleId, x, y, opts = {}) {
  const {
    hover = false,
    welcomeRing = false,
    hintShimmer = 0,
    squash = 0,
    wigglePhase = 0,
    reducedMotion = false,
    finaleActive = false
  } = opts;
  const meta = OBSTACLE_META[obstacleId] || { w: 80, h: 80 };
  const path = buildObstacleOpaquePath(obstacleId);

  ctx.save();
  ctx.translate(x, y);

  // Soft sunlit ground contact shadow (shifted right since sun is top-left!)
  ctx.fillStyle = 'rgba(52, 33, 20, 0.14)';
  ctx.beginPath();
  ctx.ellipse(4, 2, meta.w * 0.5, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle welcoming neutral halo on free obstacles when an animal is selected (1-tap!)
  if (welcomeRing && !hover) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 234, 0.9)';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
    ctx.restore();
  }

  // Micro-squash bounce on deposit
  if (squash > 0 && !reducedMotion) {
    const sx = 1 + squash * 0.08;
    const sy = 1 - squash * 0.07;
    ctx.scale(sx, sy);
  }

  // Expressive FINALE peekaboo wiggle (±6 deg!)
  if (finaleActive && !reducedMotion && wigglePhase) {
    const rot = Math.sin(wigglePhase) * 0.11;
    const sy = 1 + Math.sin(wigglePhase * 2) * 0.036;
    ctx.rotate(rot);
    ctx.scale(1 / sy, sy);
  }

  if (hover) {
    ctx.save();
    ctx.strokeStyle = '#FFFDF5';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
    ctx.strokeStyle = '#E89B2D';
    ctx.lineWidth = 5.5;
    ctx.stroke(path);
    ctx.restore();
  }

  if (finaleActive && reducedMotion) {
    // Warm storybook golden silhouette halo instead of clinical dashed rectangle!
    ctx.save();
    ctx.strokeStyle = '#FFFDF4';
    ctx.lineWidth = 12;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
    ctx.strokeStyle = '#E29A2B';
    ctx.lineWidth = 5.5;
    ctx.stroke(path);
    ctx.restore();
  }

  const fills = {
    caillou:         '#9D9587',
    buisson:         '#59854C',
    caisse:          '#C68D4E',
    sapin:           '#3B6E47',
    tronc:           '#8B5D3B',
    muret:           '#BE8B67',
    souche:          '#986A45',
    barriere:        '#D7A86E',
    grande_barriere: '#D7A86E',
    herbes:          '#5E934E'
  };

  ctx.strokeStyle = OBS_INK;
  ctx.lineWidth = STROKE_OBS * 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(path);

  ctx.fillStyle = fills[obstacleId] || '#8B684B';
  ctx.fill(path);

  ctx.save();
  ctx.clip(path);
  drawObstacleInteriorDetails(ctx, obstacleId);
  ctx.restore();

  // Gentle 1.2s soft rustle shimmer at top of compatible obstacle on 2nd-sighting hint (even for tiny Mouse!)
  if (hintShimmer > 0 && !finaleActive) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, hintShimmer * 1.4) * 0.72;
    ctx.strokeStyle = '#D98A1B';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-meta.w * 0.28, -meta.h - 6, 8, Math.PI * 0.85, Math.PI * 1.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(meta.w * 0.28, -meta.h - 6, 8, -Math.PI * 0.42, Math.PI * 0.15);
    ctx.stroke();
    ctx.restore();
  }

  // Floating playful peekaboo sparkles + soft giggle flutter arcs above wiggling obstacles during FINALE!
  if (finaleActive) {
    const bob = reducedMotion ? 0 : Math.sin(wigglePhase * 1.4) * 5;
    ctx.save();
    // Soft curved motion arcs near top sides
    ctx.strokeStyle = 'rgba(52, 33, 20, 0.5)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-meta.w * 0.44, -meta.h * 0.72, 9, Math.PI * 0.75, Math.PI * 1.32);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(meta.w * 0.44, -meta.h * 0.72, 9, -Math.PI * 0.32, Math.PI * 0.25);
    ctx.stroke();

    ctx.fillStyle = '#F2C14E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    const drawSpark = (sx, sy, r) => {
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.quadraticCurveTo(sx + r * 0.25, sy - r * 0.25, sx + r, sy);
      ctx.quadraticCurveTo(sx + r * 0.25, sy + r * 0.25, sx, sy + r);
      ctx.quadraticCurveTo(sx - r * 0.25, sy + r * 0.25, sx - r, sy);
      ctx.quadraticCurveTo(sx - r * 0.25, sy - r * 0.25, sx, sy - r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawSpark(-meta.w * 0.34, -meta.h - 10 + bob, 6.8);
    drawSpark(meta.w * 0.32, -meta.h - 6 - bob * 0.8, 5.8);
    ctx.restore();
  }

  ctx.restore();
}

function drawObstacleInteriorDetails(ctx, id) {
  ctx.lineCap = 'round';

  if (id === 'caillou') {
    // Sunlit stone top-left + shaded right + tiny green moss cap
    ctx.fillStyle = '#BBB3A4';
    ctx.beginPath();
    ctx.ellipse(-9, -31, 16, 10, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7C7468';
    ctx.beginPath();
    ctx.ellipse(22, -16, 16, 20, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#769A58';
    ctx.beginPath();
    ctx.ellipse(-12, -45, 13, 6, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'buisson') {
    // Layered gouache foliage (matches Pic's woodland bushes!)
    ctx.fillStyle = '#73A060';
    ctx.beginPath();
    ctx.arc(-18, -64, 22, 0, Math.PI * 2);
    ctx.arc(10, -70, 18, 0, Math.PI * 2);
    ctx.arc(-32, -38, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#43693A';
    ctx.beginPath();
    ctx.ellipse(28, -22, 26, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    // Little warm cream meadow blossoms
    ctx.fillStyle = '#FFF6DC';
    [[-26, -42], [18, -54], [-2, -76], [30, -34]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'caisse') {
    // Organic garden crate with horizontal bevelled slats & perimeter wood frame (ZERO straight vertical half-cut!)
    // Warm sunlit upper slat tint + shaded bottom bevels
    ctx.fillStyle = '#D9A160';
    ctx.fillRect(-51, -94, 102, 28);
    ctx.fillStyle = '#CE9554';
    ctx.fillRect(-51, -62, 102, 28);
    ctx.fillStyle = '#BC8344';
    ctx.fillRect(-51, -30, 102, 30);
    // Soft diagonal shadow under slats
    ctx.fillStyle = 'rgba(52, 33, 20, 0.14)';
    ctx.fillRect(-51, -66, 102, 4);
    ctx.fillRect(-51, -34, 102, 4);
    // Perimeter corner wood frame posts
    ctx.fillStyle = '#E0AE71';
    ctx.fillRect(-51, -94, 12, 94);
    ctx.fillStyle = '#AD773E';
    ctx.fillRect(39, -94, 12, 94);
    // Wood slat lines + subtle diagonal brace
    ctx.strokeStyle = 'rgba(52, 33, 20, 0.3)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-39, -63); ctx.lineTo(39, -63);
    ctx.moveTo(-39, -31); ctx.lineTo(39, -31);
    ctx.moveTo(-39, -94); ctx.lineTo(-39, 0);
    ctx.moveTo(39, -94);  ctx.lineTo(39, 0);
    ctx.moveTo(-36, -86); ctx.lineTo(36, -8);
    ctx.stroke();
    ctx.fillStyle = '#6E4926';
    [[-45, -84], [45, -84], [-45, -10], [45, -10]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'sapin') {
    // Organic storybook spruce: soft curved foliage tiers, subtle sunlit left slope crescents & organic right shadow!
    ctx.fillStyle = '#2B5736';
    ctx.beginPath();
    ctx.moveTo(2, -176);
    ctx.quadraticCurveTo(54, -124, 62, 0);
    ctx.lineTo(14, 0);
    ctx.quadraticCurveTo(22, -74, 2, -176);
    ctx.closePath();
    ctx.fill();
    // Soft sunlit gouache bough tiers across center-left
    ctx.fillStyle = '#4B8656';
    [
      { topY: -166, botY: -116, lx: -42, rx: 12 },
      { topY: -114, botY: -62,  lx: -53, rx: 16 },
      { topY: -60,  botY: -4,   lx: -60, rx: 20 }
    ].forEach((tier) => {
      ctx.beginPath();
      ctx.moveTo(-2, tier.topY);
      ctx.quadraticCurveTo(tier.lx * 0.62, (tier.topY + tier.botY) * 0.5, tier.lx, tier.botY);
      ctx.quadraticCurveTo(-8, tier.botY - 8, tier.rx, tier.botY - 2);
      ctx.quadraticCurveTo(8, (tier.topY + tier.botY) * 0.55, -2, tier.topY);
      ctx.closePath();
      ctx.fill();
    });
    // Subtle curved shaded undersides beneath each upper tier
    ctx.strokeStyle = 'rgba(28, 60, 36, 0.42)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-44, -114); ctx.quadraticCurveTo(0, -106, 44, -114);
    ctx.moveTo(-52, -60);  ctx.quadraticCurveTo(0, -52, 52, -60);
    ctx.stroke();
    // Painterly gouache sunlit crescents hugging the upper-left slope of each tier (zero oval "bubbles"!)
    ctx.fillStyle = '#65A068';
    [
      'M -6 -166 Q -28 -144 -38 -120 Q -20 -132 -4 -154 Z',
      'M -14 -110 Q -38 -88 -48 -66 Q -28 -78 -10 -100 Z',
      'M -18 -56 Q -44 -34 -54 -10 Q -32 -22 -14 -46 Z'
    ].forEach((d) => {
      ctx.fill(new Path2D(d));
    });
  } else if (id === 'tronc') {
    // Warm sunlit oak bark left, shaded right, organic grain lines, knothole & asymmetric root moss!
    ctx.fillStyle = '#A4724B';
    ctx.fillRect(-32, -174, 24, 174);
    ctx.fillStyle = '#6F472A';
    ctx.fillRect(12, -174, 22, 174);
    ctx.strokeStyle = 'rgba(52, 33, 20, 0.28)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-12, -158); ctx.quadraticCurveTo(-15, -90, -11, -18);
    ctx.moveTo(8, -148); ctx.quadraticCurveTo(11, -84, 7, -22);
    ctx.stroke();
    ctx.fillStyle = '#53331C';
    ctx.beginPath();
    ctx.ellipse(0, -96, 6.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B8845B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-1, -96, 9, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
    // Natural asymmetric moss tuft on left root (no symmetric "shoes"!)
    ctx.fillStyle = '#739A56';
    ctx.beginPath();
    ctx.ellipse(-18, -4, 15, 7, -0.1, 0, Math.PI * 2);
    ctx.ellipse(-4, -2, 8, 4.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8DB36B';
    ctx.beginPath();
    ctx.ellipse(-20, -6, 8, 3.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'muret') {
    // Warm hand-laid rounded garden stones in varied earthy shades!
    const stones = [
      [-60, -64, 40, 21, '#CFA07A'], [-18, -64, 42, 21, '#C4926B'], [26, -64, 38, 21, '#B3805B'],
      [-64, -42, 30, 21, '#C19069'], [-32, -42, 44, 21, '#D3A680'], [14, -42, 50, 21, '#B7845F'],
      [-62, -20, 44, 21, '#BA8862'], [-16, -20, 40, 21, '#C99872'], [26, -20, 38, 21, '#AE7B57']
    ];
    stones.forEach(([sx, sy, sw, sh, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(sx + 1, sy + 1, sw - 2, sh - 2, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 33, 20, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    // Tiny moss patches on top coping
    ctx.fillStyle = '#769B58';
    ctx.beginPath();
    ctx.ellipse(-34, -63, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(22, -63, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'souche') {
    // Rustic stump with sunlit bark + cream cut-wood top oval with growth rings + moss!
    ctx.fillStyle = '#B18057';
    ctx.fillRect(-32, -78, 24, 78);
    ctx.fillStyle = '#7B5132';
    ctx.fillRect(12, -78, 22, 78);
    ctx.fillStyle = '#EAD0A6';
    ctx.beginPath();
    ctx.ellipse(0, -72, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B28454';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -72, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#739A56';
    ctx.beginPath();
    ctx.ellipse(-15, -4, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'barriere' || id === 'grande_barriere') {
    ctx.fillStyle = '#E8BE88';
    const xs = id === 'barriere' ? [-46, -18, 18, 46] : [-54, -22, 22, 54];
    xs.forEach((px) => {
      ctx.fillRect(px - 5, -172, 4, 172);
    });
    ctx.fillStyle = '#6E4F32';
    const ys = id === 'barriere' ? [-22] : [-60, -128];
    xs.forEach((nx) => ys.forEach((ny) => {
      ctx.beginPath();
      ctx.arc(nx, ny, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }));
  } else if (id === 'herbes') {
    ctx.fillStyle = '#79AF62';
    ctx.fillRect(-62, -174, 58, 174);
  }
}

// ============================================================================
// 5. STORYBOOK GOUACHE ANIMAL RENDERER
// ============================================================================
export function drawAnimal(ctx, animalId, x, y, opts = {}) {
  const {
    tuck = 0,
    laughing = false,
    surprised = false,
    selected = false,
    pressed = false,
    glanceDir = 0,
    hintActive = false,
    hintPhase = 0,
    footTap = 0,
    bounceY = 0
  } = opts;

  const t = Math.max(0, Math.min(1, tuck));
  const meta = ANIMAL_META[animalId] || { w: 50, h: 60, standH: 60 };
  const visualTopY = -lerp(meta.standH || meta.h, meta.h, t);
  const path = buildAnimalSilhouettePath(animalId, t);

  ctx.save();
  ctx.translate(x, y + bounceY + (selected ? -10 : 0));

  // Warm ground shadow (only when not deeply tucked behind an obstacle)
  if (t < 0.75) {
    ctx.fillStyle = 'rgba(52, 33, 20, 0.16)';
    ctx.beginPath();
    ctx.ellipse(3, 2 - bounceY + (selected ? 10 : 0), meta.w * 0.44, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (pressed) {
    ctx.scale(1.06, 0.94);
  }

  // Gentle diegetic lean toward a better hiding spot on 2nd sighting hint!
  if (hintActive && glanceDir !== 0) {
    const lean = glanceDir * (0.075 + Math.sin(hintPhase) * 0.025);
    ctx.rotate(lean);
  }

  if (selected) {
    ctx.save();
    ctx.strokeStyle = '#FFFDF5';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
    ctx.strokeStyle = '#E89B2D';
    ctx.lineWidth = 5.5;
    ctx.stroke(path);
    ctx.restore();
  }

  // Warm storybook gouache coats (all WCAG >= 4.5:1 against sand path!)
  const coats = {
    souris:    '#68707D',
    herisson:  '#9B6E47',
    canard:    '#216364',
    ours:      '#88562C',
    flamant:   '#E15B74',
    girafe:    '#D98D26',
    heron:     '#426380',
    crocodile: '#336E4B',
    teckel:    '#934028',
    tortue:    '#547932'
  };

  ctx.strokeStyle = INK;
  ctx.lineWidth = STROKE_ANIMAL * 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(path);

  ctx.fillStyle = coats[animalId] || '#8D5B4C';
  ctx.fill(path);

  ctx.save();
  ctx.clip(path);
  drawAnimalMarkings(ctx, animalId, t);
  ctx.restore();

  drawAnimalFace(ctx, animalId, t, { laughing, surprised, glanceDir, footTap });

  // Surprised playful comic rays cleanly ABOVE the real head/ears (standH!) — never on forehead!
  if (surprised) {
    ctx.save();
    const topY = visualTopY - 10;
    ctx.strokeStyle = '#E89B2D';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, topY + 6); ctx.lineTo(-22, topY - 4);
    ctx.moveTo(0, topY + 2);   ctx.lineTo(0, topY - 11);
    ctx.moveTo(14, topY + 6);  ctx.lineTo(22, topY - 4);
    ctx.stroke();
    ctx.restore();
  }

  // Expressive diegetic 2nd-sighting hint VISIBLE ABOVE THE OBSTACLE (soft comic glimpse arcs toward glanceDir!)
  if (hintActive && glanceDir !== 0) {
    ctx.save();
    const arcX = glanceDir * (Math.min(34, meta.w * 0.36) + 10);
    const arcY = visualTopY - 2;
    const pulse = 0.72 + Math.sin(hintPhase * 1.4) * 0.25;
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#D98A1B';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const aStart = glanceDir > 0 ? -Math.PI * 0.38 : Math.PI * 0.62;
    const aEnd = glanceDir > 0 ? Math.PI * 0.38 : Math.PI * 1.38;
    ctx.beginPath();
    ctx.arc(arcX, arcY, 8, aStart, aEnd);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(arcX + glanceDir * 5, arcY, 13, aStart, aEnd);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawAnimalMarkings(ctx, id, t) {
  if (id === 'souris') {
    const earY = lerp(-39, -23, t);
    const earX = lerp(12, 9, t);
    // Sunlit soft back + rosy ears + cream belly
    ctx.fillStyle = '#848D9C';
    ctx.beginPath();
    ctx.ellipse(-6, -18, 12, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2B4BE';
    ctx.beginPath();
    ctx.arc(-earX, earY, 4, 0, Math.PI * 2);
    ctx.arc(earX, earY, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'herisson') {
    // Matches Pic's hedgehog family! Highlight quills top-left + warm cream heart face + tiny cozy paws
    ctx.fillStyle = '#BA8B60';
    ctx.beginPath();
    ctx.ellipse(-18, -46, 20, 26, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F9EBD2';
    ctx.beginPath();
    ctx.ellipse(0, -29, 25, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EC9D8B';
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(-14, -24, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(14, -24, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Cute tucked little paws at base inside silhouette
    ctx.fillStyle = '#E6C299';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-15, -5, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(15, -5, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (id === 'canard') {
    const headY = lerp(-66, -53, t);
    ctx.fillStyle = '#B26324';
    ctx.beginPath();
    ctx.ellipse(5, -21, 34, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    // Curved organic white neck collar (no straight fillRect!)
    ctx.strokeStyle = '#FFF9EC';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-21, headY + 13);
    ctx.quadraticCurveTo(-6, headY + 19, 8, headY + 13);
    ctx.stroke();
    // Warm orange bill
    ctx.fillStyle = '#E86A17';
    ctx.beginPath();
    ctx.ellipse(-26, headY + 2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Graceful teardrop feather wing with 2 soft plume arcs
    ctx.fillStyle = '#F0C765';
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.quadraticCurveTo(6, -34, 28, -22);
    ctx.quadraticCurveTo(10, -10, -12, -24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 33, 20, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -24); ctx.quadraticCurveTo(10, -25, 20, -21);
    ctx.moveTo(-4, -19); ctx.quadraticCurveTo(6, -18, 15, -18);
    ctx.stroke();
  } else if (id === 'ours') {
    const headY = lerp(-112, -95, t);
    // Warm sunlit left shoulder + soft cream tummy & muzzle + rosy inner ears + cuddly front paws!
    ctx.fillStyle = '#A66F3E';
    ctx.beginPath();
    ctx.ellipse(-18, -56, 22, 34, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D4A574';
    ctx.beginPath();
    ctx.ellipse(0, -37, 25, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    // Two warm cuddly paws resting gently at sides of tummy
    ctx.fillStyle = '#9D6535';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-28, -46, 10, 14, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(28, -46, 10, 14, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7E2C2';
    ctx.beginPath();
    ctx.ellipse(0, headY + 8, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EBA390';
    ctx.beginPath();
    ctx.arc(-24, headY - 21, 5, 0, Math.PI * 2);
    ctx.arc(24, headY - 21, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'flamant') {
    // Clean gouache wing + clean curved white-and-ink bill (ZERO sloppy fillRect!)
    const legH = lerp(48, 22, t);
    const bodyY = -legH - 21;
    const headY = lerp(-136, -126, t);
    ctx.fillStyle = '#F599AB';
    ctx.beginPath();
    ctx.ellipse(-4, bodyY + 1, 11, 15, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Clean flamingo beak shading
    ctx.fillStyle = '#FFF4E6';
    ctx.beginPath();
    ctx.moveTo(7, headY - 5);
    ctx.quadraticCurveTo(20, headY - 3, 19, headY + 5);
    ctx.lineTo(7, headY + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(10, headY + 4);
    ctx.lineTo(20, headY + 4);
    ctx.lineTo(19, headY + 14);
    ctx.lineTo(10, headY + 10);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'girafe') {
    const headY = lerp(-132, -122, t);
    ctx.fillStyle = '#7A431D';
    [[0, headY + 24, 4.6], [-3, headY + 42, 5], [3, headY + 60, 4.6], [-6, -40, 6.5], [7, -32, 5.5]].forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#F5DBA8';
    ctx.beginPath();
    ctx.ellipse(11, headY + 3, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'heron') {
    const headY = lerp(-136, -126, t);
    ctx.fillStyle = '#EEF4F8';
    ctx.fillRect(-5, headY + 6, 10, 92);
    ctx.fillStyle = '#F0A458';
    ctx.beginPath();
    ctx.moveTo(5, headY - 4);
    ctx.lineTo(20, headY + 1);
    ctx.lineTo(5, headY + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#263C52';
    ctx.beginPath();
    ctx.moveTo(-6, headY - 7);
    ctx.lineTo(-20, headY - 11);
    ctx.lineTo(-10, headY);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'crocodile') {
    // Organic curved sunlit belly strip + playful curved dorsal scales (no flat fillRect!)
    ctx.fillStyle = '#79BE82';
    ctx.beginPath();
    ctx.moveTo(-54, -9);
    ctx.quadraticCurveTo(-4, -15, 52, -7);
    ctx.lineTo(52, 2);
    ctx.lineTo(-54, 2);
    ctx.closePath();
    ctx.fill();
    // Cute curved dorsal ridges
    ctx.fillStyle = '#224C34';
    for (let rx = -6; rx <= 32; rx += 12) {
      ctx.beginPath();
      ctx.arc(rx, -30, 4.4, Math.PI, 0);
      ctx.fill();
    }
    // Two cozy tucked little legs
    ctx.fillStyle = '#285A3D';
    ctx.beginPath();
    ctx.ellipse(-14, -5, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(18, -5, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'teckel') {
    const legH = lerp(13, 6, t);
    const bodyTop = -legH - 22;
    ctx.fillStyle = '#572212';
    ctx.beginPath();
    ctx.ellipse(-28, bodyTop + 2, 7.5, 12, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2C95A';
    ctx.fillRect(-22, bodyTop, 6, 24);
  } else if (id === 'tortue') {
    ctx.fillStyle = '#7FA949';
    ctx.beginPath();
    ctx.ellipse(0, -23, 28, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38521E';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
}

function drawEye(ctx, x, y, r, laughing, glanceDir) {
  if (laughing) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(x, y + 1, r + 1.3, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x, y, r + 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x + glanceDir * 2.2, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Tiny warm life catchlight!
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x + glanceDir * 2.2 - r * 0.3, y - r * 0.32, Math.max(0.9, r * 0.34), 0, Math.PI * 2);
  ctx.fill();
}

function drawAnimalFace(ctx, id, t, { laughing, glanceDir, footTap }) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';

  if (id === 'souris') {
    const cy = lerp(-21, -13, t);
    drawEye(ctx, -5, cy - 2, 2.3, laughing, glanceDir);
    drawEye(ctx, 5, cy - 2, 2.3, laughing, glanceDir);
    ctx.fillStyle = '#E85D75';
    ctx.beginPath();
    ctx.arc(0, cy + 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Cute delicate mouse whiskers
    ctx.strokeStyle = 'rgba(52, 33, 20, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-9, cy + 2); ctx.lineTo(-16, cy + 1);
    ctx.moveTo(9, cy + 2);  ctx.lineTo(16, cy + 1);
    ctx.stroke();
  } else if (id === 'herisson') {
    drawEye(ctx, -8, -35, 3, laughing, glanceDir);
    drawEye(ctx, 8, -35, 3, laughing, glanceDir);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, -26, 4.4, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -21, 4.2, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (id === 'canard') {
    const headY = lerp(-66, -53, t);
    drawEye(ctx, -10, headY - 3, 3, laughing, glanceDir);
  } else if (id === 'ours') {
    const headY = lerp(-112, -95, t);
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
    const headY = lerp(-136, -126, t);
    drawEye(ctx, 1, headY - 2, 2.5, laughing, glanceDir);
  } else if (id === 'girafe') {
    const headY = lerp(-132, -122, t);
    drawEye(ctx, 1, headY - 2, 2.5, laughing, glanceDir);
  } else if (id === 'heron') {
    const headY = lerp(-136, -126, t);
    drawEye(ctx, 0, headY - 2, 2.5, laughing, glanceDir);
  } else if (id === 'crocodile') {
    const bodyH = lerp(46, 39, t);
    drawEye(ctx, -23, -bodyH + 5, 2.8, laughing, glanceDir);
    // Friendly curved storybook smile + rounded little teeth!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-52, -12);
    ctx.quadraticCurveTo(-38, -8, -24, -13);
    ctx.stroke();
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(-45, -10.5, 2.3, 0, Math.PI);
    ctx.arc(-35, -10, 2.3, 0, Math.PI);
    ctx.fill();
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

  // Expressive hint foot-tap & little directional hop indicator
  if (footTap > 0) {
    const lift = Math.abs(Math.sin(footTap)) * 7;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(glanceDir * 10, -2 - lift, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ============================================================================
// 6. LULU THE RABBIT — REAL BENT ARMS OVER EYES + CLEAR WARM AFFORDANCE
// ============================================================================
export function drawLulu(ctx, x, y, opts = {}) {
  const {
    mode = 'waiting', // 'waiting' | 'walking' | 'perplexed' | 'pointing' | 'curious' | 'shrug' | 'happy'
    walkPhase = 0,
    facing = 1,
    pointTarget = null,
    readyPulse = 0,
    relanceBounce = 0,
    allPlaced = false,
    tapSquash = 0,
    reducedMotion = false
  } = opts;

  ctx.save();
  ctx.translate(x, y);

  // Soft sunlit ground shadow
  ctx.fillStyle = 'rgba(52, 33, 20, 0.16)';
  ctx.beginPath();
  ctx.ellipse(3, 3, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm Storybook Invitation Halo ONLY when allPlaced === true!
  if (mode === 'waiting' && allPlaced) {
    const pulse = reducedMotion ? 0 : Math.sin(readyPulse) * 3;
    const r = 34 + pulse;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 248, 224, 0.52)';
    ctx.beginPath();
    ctx.arc(0, -38, r + 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFDF5';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -38, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#D98A1B';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -38, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (tapSquash > 0 && !reducedMotion) {
    ctx.scale(1 + tapSquash * 0.08, 1 - tapSquash * 0.07);
  }

  const hop = mode === 'walking'
    ? Math.abs(Math.sin(walkPhase)) * 6.5
    : mode === 'happy'
      ? Math.abs(Math.sin(walkPhase)) * 10
      : relanceBounce > 0
        ? Math.abs(Math.sin(relanceBounce)) * 8
        : 0;
  ctx.translate(0, -hop);

  if (facing < 0) ctx.scale(-1, 1);

  const headTilt = mode === 'perplexed' ? 0.2 : mode === 'shrug' ? -0.14 : mode === 'curious' ? 0.1 : 0;

  // Fluffy round white rabbit tail
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(-17, -18, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm cream bunny body
  ctx.fillStyle = '#FCF4E3';
  ctx.beginPath();
  ctx.ellipse(0, -24, 17.5, 21.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft storybook denim-sage garden overalls
  ctx.fillStyle = '#3F6F99';
  ctx.beginPath();
  ctx.arc(0, -18, 16.5, 0.06, Math.PI - 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Little golden button on overalls
  ctx.fillStyle = '#F2C14E';
  ctx.beginPath();
  ctx.arc(0, -13, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Little bunny feet
  ctx.fillStyle = '#E8C39E';
  const fOff = mode === 'walking' ? Math.sin(walkPhase) * 6 : 0;
  const tapLift = relanceBounce > 0 ? Math.abs(Math.sin(relanceBounce * 2)) * 5 : 0;
  ctx.beginPath();
  ctx.ellipse(-7 - fOff, -3, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(8 + fOff, -3 - tapLift, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Shrug arms
  if (mode === 'shrug') {
    ctx.fillStyle = '#FCF4E3';
    ctx.beginPath();
    ctx.ellipse(-21, -30, 8, 5.5, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(21, -30, 8, 5.5, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head + Long Expressive Bunny Ears
  ctx.save();
  ctx.translate(0, -51);
  ctx.rotate(headTilt);

  const earWiggle = mode === 'perplexed' || mode === 'curious'
    ? Math.sin(walkPhase * 2) * 0.14
    : (allPlaced && mode === 'waiting' && !reducedMotion)
      ? Math.sin(readyPulse * 1.4) * 0.12
      : 0;

  // Left ear
  ctx.save();
  ctx.translate(-8, -14);
  ctx.rotate(-0.18 + earWiggle);
  ctx.fillStyle = '#FCF4E3';
  ctx.beginPath();
  ctx.ellipse(0, -16, 7.2, 19.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F2B2BE';
  ctx.beginPath();
  ctx.ellipse(0, -15, 3.4, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Right ear
  ctx.save();
  ctx.translate(8, -14);
  ctx.rotate(0.18 - earWiggle * 0.6);
  ctx.fillStyle = '#FCF4E3';
  ctx.beginPath();
  ctx.ellipse(0, -16, 7.2, 19.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F2B2BE';
  ctx.beginPath();
  ctx.ellipse(0, -15, 3.4, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Round Bunny Head
  ctx.fillStyle = '#FCF4E3';
  ctx.beginPath();
  ctx.ellipse(0, 0, 18.5, 16.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks & pink nose
  ctx.fillStyle = '#F2B2BE';
  ctx.beginPath();
  ctx.arc(-10, 4.5, 3.6, 0, Math.PI * 2);
  ctx.arc(10, 4.5, 3.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#DE6577';
  ctx.beginPath();
  ctx.ellipse(1.5, 3, 3.8, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mode === 'waiting') {
    // REAL CURVED ARMS reaching from shoulders up to paws covering eyes (100% readable peekaboo, ZERO sunglasses!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.fillStyle = '#FCF4E3';
    // Left arm curving from shoulder (-16, 18) up to left eye (-7, -2)
    ctx.beginPath();
    ctx.moveTo(-14, 18);
    ctx.quadraticCurveTo(-24, 6, -12, -5);
    ctx.quadraticCurveTo(-4, -10, -2, -1);
    ctx.quadraticCurveTo(-3, 6, -11, 5);
    ctx.quadraticCurveTo(-13, 12, -7, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right arm curving from shoulder (+14, 18) up to right eye (+8, -2)
    ctx.beginPath();
    ctx.moveTo(14, 18);
    ctx.quadraticCurveTo(24, 6, 13, -5);
    ctx.quadraticCurveTo(5, -10, 3, -1);
    ctx.quadraticCurveTo(4, 6, 12, 5);
    ctx.quadraticCurveTo(14, 12, 7, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gentle happy smile peeking below paws
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(1.5, 7.5, 3.8, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    if (mode === 'happy' || mode === 'shrug') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(-6, -3, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, -3, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      // Bright eyes with white catchlights
      const lookX = mode === 'curious' ? Math.sin(walkPhase * 0.9) * 1.8 : 0;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-6 + lookX, -3, 3.2, 0, Math.PI * 2);
      ctx.arc(8 + lookX, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-7 + lookX, -4.2, 1.1, 0, Math.PI * 2);
      ctx.arc(7 + lookX, -4.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    if (mode === 'curious') {
      // Cute surprised little "o" mouth ("Where did everyone go?!")
      ctx.beginPath();
      ctx.arc(1.5, 8.5, 2.8, 0, Math.PI * 2);
      ctx.stroke();
      // Visor paw raised above brow!
      ctx.fillStyle = '#FCF4E3';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(9, -11, 9, 4.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(1.5, 7, 4.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }

    if (mode === 'perplexed') {
      ctx.fillStyle = '#FCF4E3';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-14, -17 + Math.sin(walkPhase * 3) * 3, 6.5, 5.2, -0.4, 0, Math.PI * 2);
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
    ctx.fillStyle = '#FCF4E3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(13, 0, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Storybook Golden "Go Search!" Medallion floating cleanly CLEAR of Lulu's right ear when ALL animals are placed!
  if (mode === 'waiting' && allPlaced) {
    ctx.save();
    if (facing < 0) ctx.scale(-1, 1);
    const bx = 32;
    const by = -58 + (reducedMotion ? 0 : Math.sin(readyPulse * 1.3) * 2.5);
    // Crisp cream outer rim so medallion pops off sky & hills cleanly
    ctx.fillStyle = '#FFFDF4';
    ctx.beginPath();
    ctx.arc(bx, by, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2BD49';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crisp dark ink ▶ play triangle inside medallion
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(bx - 3.2, by - 5.2);
    ctx.lineTo(bx + 5.6, by);
    ctx.lineTo(bx - 3.2, by + 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
