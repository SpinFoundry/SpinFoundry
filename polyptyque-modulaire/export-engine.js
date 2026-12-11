/**
 * SpinFoundry — Polyptyque Modulaire
 * Pure-JS 100% client-side Export Engine:
 *  - 300 DPI 1:1 PNG tile renderer with exact PNG pHYs chunk injection
 *  - Multi-page A4 1:1 PDF generator with crop marks, calibration bar & oversized auto-tiling
 *  - Vector SVG + PDF Assembly Plan with exact mm coordinates & orientation arrows
 *  - Inventory (TXT & CSV)
 *  - Zero-dependency ZIP archive writer
 */

export const EXPORT_DPI = 300;
export const PX_PER_MM = EXPORT_DPI / 25.4; // 11.811023622...
const PT_PER_MM = 72 / 25.4; // 2.834645669...

/* -------------------------------------------------------------------------- */
/*  CRC32 (shared by PNG pHYs injector & ZIP writer)                          */
/* -------------------------------------------------------------------------- */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes, start = 0, len = bytes.length - start) {
  let c = 0xffffffff;
  for (let i = start; i < start + len; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/* -------------------------------------------------------------------------- */
/*  Tile Sorting & Numbering                                                  */
/* -------------------------------------------------------------------------- */

export function getNumberedTiles(tiles) {
  const sorted = [...tiles].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 15) return a.y - b.y;
    if (Math.abs(a.x - b.x) > 1) return a.x - b.x;
    return a.y - b.y;
  });
  const pad = sorted.length >= 100 ? 3 : 2;
  return sorted.map((t, idx) => ({
    ...t,
    code: 'T' + String(idx + 1).padStart(pad, '0'),
    index: idx + 1,
  }));
}

export function computeAssemblyBounds(tiles, projectOrMargin = 0) {
  const isObj = typeof projectOrMargin === 'object' && projectOrMargin !== null;
  const m = Math.max(0, Number(isObj ? projectOrMargin.outerMargin : projectOrMargin) || 0);
  const boardScope = isObj ? (projectOrMargin.boardScope || 'target') : 'tiles';
  const targetW = isObj ? (Number(projectOrMargin.targetW) || 400) : 0;
  const targetH = isObj ? (Number(projectOrMargin.targetH) || 600) : 0;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const t of tiles) {
    if (t.x < minX) minX = t.x;
    if (t.y < minY) minY = t.y;
    if (t.x + t.w > maxX) maxX = t.x + t.w;
    if (t.y + t.h > maxY) maxY = t.y + t.h;
  }

  const hasTiles = tiles.length > 0;
  const tilesW = hasTiles ? Math.round((maxX - minX) * 10) / 10 : 0;
  const tilesH = hasTiles ? Math.round((maxY - minY) * 10) / 10 : 0;

  let boardMinX, boardMinY, boardMaxX, boardMaxY;
  if (boardScope === 'target') {
    // Outer margin insets/crops inside the backing board without extending the target frame
    boardMinX = hasTiles ? Math.min(0, minX) : 0;
    boardMinY = hasTiles ? Math.min(0, minY) : 0;
    boardMaxX = hasTiles ? Math.max(targetW, maxX) : targetW;
    boardMaxY = hasTiles ? Math.max(targetH, maxY) : targetH;
  } else {
    if (!hasTiles) {
      return {
        minX: 0, minY: 0, maxX: 0, maxY: 0,
        tilesW: 0, tilesH: 0,
        paintMinX: 0, paintMinY: 0, paintMaxX: 0, paintMaxY: 0,
        boardMinX: 0, boardMinY: 0,
        boardW: 0, boardH: 0,
      };
    }
    boardMinX = minX;
    boardMinY = minY;
    boardMaxX = maxX;
    boardMaxY = maxY;
  }

  const boardW = Math.round((boardMaxX - boardMinX) * 10) / 10;
  const boardH = Math.round((boardMaxY - boardMinY) * 10) / 10;
  const insetX = Math.min(m, (boardMaxX - boardMinX) / 2);
  const insetY = Math.min(m, (boardMaxY - boardMinY) / 2);
  const paintMinX = boardMinX + insetX;
  const paintMinY = boardMinY + insetY;
  const paintMaxX = boardMaxX - insetX;
  const paintMaxY = boardMaxY - insetY;

  return {
    minX: hasTiles ? minX : 0,
    minY: hasTiles ? minY : 0,
    maxX: hasTiles ? maxX : 0,
    maxY: hasTiles ? maxY : 0,
    tilesW,
    tilesH,
    paintMinX,
    paintMinY,
    paintMaxX,
    paintMaxY,
    boardMinX,
    boardMinY,
    boardW,
    boardH,
  };
}

function dedupeSortedCoords(vals, tol = 0.05) {
  const sorted = [...vals].sort((a, b) => a - b);
  const out = [];
  for (const v of sorted) {
    if (!out.length || Math.abs(v - out[out.length - 1]) > tol) {
      out.push(v);
    }
  }
  return out;
}

/**
 * Classifies all un-tiled regions of the paintable backing board into:
 *  - narrowRects: edge-to-edge joints <= largeGapFactor * gap (solid bgColor)
 *  - openRects: wide gaps > largeGapFactor * gap (direct painting on backing board)
 */
export function computeGapRegions(tiles, bounds, project) {
  const gap = Math.max(0, Number(project.gap) || 0);
  const factor = Math.max(1, Number(project.largeGapFactor) || 2.5);
  const maxNarrow = gap * factor;
  const eps = 0.05;

  const { paintMinX, paintMinY, paintMaxX, paintMaxY } = bounds;
  if (paintMaxX - paintMinX <= eps || paintMaxY - paintMinY <= eps) {
    return { narrowRects: [], openRects: [], narrowAreaMm2: 0, openAreaMm2: 0, tilesAreaMm2: 0, maxNarrow };
  }

  const rawX = [paintMinX, paintMaxX];
  const rawY = [paintMinY, paintMaxY];
  for (const t of tiles) {
    if (t.x > paintMinX + eps && t.x < paintMaxX - eps) rawX.push(t.x);
    if (t.x + t.w > paintMinX + eps && t.x + t.w < paintMaxX - eps) rawX.push(t.x + t.w);
    if (t.y > paintMinY + eps && t.y < paintMaxY - eps) rawY.push(t.y);
    if (t.y + t.h > paintMinY + eps && t.y + t.h < paintMaxY - eps) rawY.push(t.y + t.h);
  }

  const xs = dedupeSortedCoords(rawX, eps);
  const ys = dedupeSortedCoords(rawY, eps);
  const cols = xs.length - 1;
  const rows = ys.length - 1;

  const grid = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const x = xs[c];
      const y = ys[r];
      const w = xs[c + 1] - x;
      const h = ys[r + 1] - y;
      const cx = x + w / 2;
      const cy = y + h / 2;
      const isTile = tiles.some(t => cx >= t.x && cx <= t.x + t.w && cy >= t.y && cy <= t.y + t.h);
      return { x, y, w, h, isTile, isNarrowH: false, isNarrowV: false, isNarrowCorner: false };
    })
  );

  let tilesAreaMm2 = 0;

  if (maxNarrow > eps) {
    // Pass 1: Horizontal & Vertical pinches between two tiles
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.isTile) {
          tilesAreaMm2 += cell.w * cell.h;
          continue;
        }

        let leftEdge = null;
        for (let cl = c - 1; cl >= 0; cl--) {
          if (grid[r][cl].isTile) { leftEdge = xs[cl + 1]; break; }
        }
        let rightEdge = null;
        for (let cr = c + 1; cr < cols; cr++) {
          if (grid[r][cr].isTile) { rightEdge = xs[cr]; break; }
        }
        if (leftEdge !== null && rightEdge !== null && (rightEdge - leftEdge) <= maxNarrow + eps) {
          cell.isNarrowH = true;
        }

        let topEdge = null;
        for (let rt = r - 1; rt >= 0; rt--) {
          if (grid[rt][c].isTile) { topEdge = ys[rt + 1]; break; }
        }
        let botEdge = null;
        for (let rb = r + 1; rb < rows; rb++) {
          if (grid[rb][c].isTile) { botEdge = ys[rb]; break; }
        }
        if (topEdge !== null && botEdge !== null && (botEdge - topEdge) <= maxNarrow + eps) {
          cell.isNarrowV = true;
        }
      }
    }

    // Pass 2: Small junction corners (4-way cross, T-junction, L-miter)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.isTile || cell.isNarrowH || cell.isNarrowV) continue;
        if (cell.w > maxNarrow + eps || cell.h > maxNarrow + eps) continue;

        let nearH = false;
        let accY = cell.h;
        for (let rt = r - 1; rt >= 0; rt--) {
          const n = grid[rt][c];
          if (n.isTile) break;
          if (n.isNarrowH) { nearH = true; break; }
          accY += n.h;
          if (accY > maxNarrow + eps) break;
        }
        if (!nearH) {
          accY = cell.h;
          for (let rb = r + 1; rb < rows; rb++) {
            const n = grid[rb][c];
            if (n.isTile) break;
            if (n.isNarrowH) { nearH = true; break; }
            accY += n.h;
            if (accY > maxNarrow + eps) break;
          }
        }

        let nearV = false;
        let accX = cell.w;
        for (let cl = c - 1; cl >= 0; cl--) {
          const n = grid[r][cl];
          if (n.isTile) break;
          if (n.isNarrowV) { nearV = true; break; }
          accX += n.w;
          if (accX > maxNarrow + eps) break;
        }
        if (!nearV) {
          accX = cell.w;
          for (let cr = c + 1; cr < cols; cr++) {
            const n = grid[r][cr];
            if (n.isTile) break;
            if (n.isNarrowV) { nearV = true; break; }
            accX += n.w;
            if (accX > maxNarrow + eps) break;
          }
        }

        if (nearH && nearV) {
          cell.isNarrowCorner = true;
        }
      }
    }
  } else {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].isTile) tilesAreaMm2 += grid[r][c].w * grid[r][c].h;
      }
    }
  }

  const narrowRects = [];
  const openRects = [];
  let narrowAreaMm2 = 0;
  let openAreaMm2 = 0;

  for (let r = 0; r < rows; r++) {
    let curNarrow = null;
    let curOpen = null;
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (cell.isTile) {
        if (curNarrow) { narrowRects.push(curNarrow); curNarrow = null; }
        if (curOpen) { openRects.push(curOpen); curOpen = null; }
        continue;
      }
      const isNarrow = cell.isNarrowH || cell.isNarrowV || cell.isNarrowCorner;
      if (isNarrow) {
        narrowAreaMm2 += cell.w * cell.h;
        if (curOpen) { openRects.push(curOpen); curOpen = null; }
        if (curNarrow && Math.abs(curNarrow.x + curNarrow.w - cell.x) < eps) {
          curNarrow.w += cell.w;
        } else {
          if (curNarrow) narrowRects.push(curNarrow);
          curNarrow = { x: cell.x, y: cell.y, w: cell.w, h: cell.h };
        }
      } else {
        openAreaMm2 += cell.w * cell.h;
        if (curNarrow) { narrowRects.push(curNarrow); curNarrow = null; }
        if (curOpen && Math.abs(curOpen.x + curOpen.w - cell.x) < eps) {
          curOpen.w += cell.w;
        } else {
          if (curOpen) openRects.push(curOpen);
          curOpen = { x: cell.x, y: cell.y, w: cell.w, h: cell.h };
        }
      }
    }
    if (curNarrow) narrowRects.push(curNarrow);
    if (curOpen) openRects.push(curOpen);
  }

  return { narrowRects, openRects, narrowAreaMm2, openAreaMm2, tilesAreaMm2, maxNarrow };
}

export function buildInventoryData(tiles, project) {
  const counts = new Map();
  let totalAreaMm2 = 0;
  for (const t of tiles) {
    const a = Math.min(t.w, t.h);
    const b = Math.max(t.w, t.h);
    const key = `${a}x${b}`;
    const entry = counts.get(key) || { w: a, h: b, label: `${a} × ${b} mm`, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
    totalAreaMm2 += t.w * t.h;
  }
  const rows = [...counts.values()].sort((a, b) => (a.w * a.h) - (b.w * b.h) || a.w - b.w);
  const bounds = computeAssemblyBounds(tiles, project);
  const gapRegions = computeGapRegions(tiles, bounds, project);
  return {
    rows,
    totalTiles: tiles.length,
    totalAreaCm2: Math.round(totalAreaMm2 / 10) / 10,
    bounds,
    gapRegions,
  };
}

export function formatInventoryText(tiles, project) {
  const inv = buildInventoryData(tiles, project);
  const boardAreaMm2 = Math.max(1, inv.bounds.boardW * inv.bounds.boardH);
  const woodPct = Math.round((inv.gapRegions.tilesAreaMm2 / boardAreaMm2) * 100);
  const openPaintPct = project.largeGapMode === 'image'
    ? Math.round((inv.gapRegions.openAreaMm2 / boardAreaMm2) * 100)
    : 0;
  const lines = [
    'POLYPTYQUE MODULAIRE — LISTE DE MATÉRIEL (INVENTAIRE)',
    '=====================================================',
    `Date : ${new Date().toISOString().slice(0, 10)}`,
    `Nombre total de panneaux bois : ${inv.totalTiles}`,
    `Surface totale de bois : ${inv.totalAreaCm2.toFixed(1)} cm² (${woodPct}% du panneau de fond)`,
    `Dimensions hors-tout des tuiles : ${inv.bounds.tilesW} × ${inv.bounds.tilesH} mm`,
    `Panneau de fond : ${inv.bounds.boardW} × ${inv.bounds.boardH} mm (marge interne ${project.outerMargin} mm → zone utile ${Math.round((inv.bounds.paintMaxX - inv.bounds.paintMinX) * 10) / 10} × ${Math.round((inv.bounds.paintMaxY - inv.bounds.paintMinY) * 10) / 10} mm)`,
    `Espacement des joints : ${project.gap} mm`,
    `Zones larges : ${project.largeGapMode === 'image' ? `Image peinte sur fond (> ${inv.gapRegions.maxNarrow.toFixed(1)} mm, ~${openPaintPct}% du fond)` : 'Fond uni uniquement'}`,
    `Couleur de fond : ${project.bgColor.toUpperCase()}`,
    '',
    'DÉTAIL PAR FORMAT :',
    '-------------------',
  ];
  for (const r of inv.rows) {
    lines.push(`- ${r.label} : ${r.count} panneau${r.count > 1 ? 'x' : ''}`);
  }
  if (!inv.rows.length) {
    lines.push('(Aucune tuile placée)');
  }
  return lines.join('\n');
}

export function formatInventoryCsv(tiles, project) {
  const inv = buildInventoryData(tiles, project);
  const lines = ['Format (mm);Largeur (mm);Hauteur (mm);Quantite'];
  for (const r of inv.rows) {
    lines.push(`${r.w}x${r.h};${r.w};${r.h};${r.count}`);
  }
  lines.push(`TOTAL;;;${inv.totalTiles}`);
  lines.push('');
  lines.push(`Panneau de fond (mm);${inv.bounds.boardW};${inv.bounds.boardH};1`);
  lines.push(`Joints (mm);${project.gap};;`);
  lines.push(`Marge peripherique (mm);${project.outerMargin};;`);
  lines.push(`Couleur fond;${project.bgColor.toUpperCase()};;`);
  return '\uFEFF' + lines.join('\r\n');
}

/* -------------------------------------------------------------------------- */
/*  1:1 300 DPI Tile Rendering + PNG pHYs Chunk Injection                     */
/* -------------------------------------------------------------------------- */

export function renderSubRectToCanvas(rectMm, imageEl, imageState, dpi = EXPORT_DPI, rotate90CW = false) {
  const pxPerMm = dpi / 25.4;
  const srcW = Math.max(1, Math.round(rectMm.w * pxPerMm));
  const srcH = Math.max(1, Math.round(rectMm.h * pxPerMm));
  const canvas = document.createElement('canvas');
  canvas.width = rotate90CW ? srcH : srcW;
  canvas.height = rotate90CW ? srcW : srcH;
  const ctx = canvas.getContext('2d');

  // Solid crisp white base for printing
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (imageEl && imageState && imageEl.naturalWidth > 0) {
    ctx.save();
    if (rotate90CW) {
      ctx.translate(canvas.width, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.scale(pxPerMm, pxPerMm);
    ctx.translate(-rectMm.x, -rectMm.y);

    // Exact same world-mm transform as interactive canvas ("Fenêtre à carreaux")
    ctx.translate(imageState.x, imageState.y);
    ctx.rotate((imageState.rotation * Math.PI) / 180);
    ctx.scale(imageState.scale, imageState.scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imageEl, -imageEl.naturalWidth / 2, -imageEl.naturalHeight / 2);
    ctx.restore();
  }
  return canvas;
}

function canvasToBytes(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        reject(new Error('Échec de la génération image canvas.'));
        return;
      }
      const buf = await blob.arrayBuffer();
      resolve(new Uint8Array(buf));
    }, mimeType, quality);
  });
}

/**
 * Inserts a valid PNG pHYs chunk right after IHDR so image editors and printers
 * recognize exact physical millimeter dimensions (300 DPI = 11811 px/m).
 */
function injectPngDpi(pngBytes, dpi = EXPORT_DPI) {
  const ppm = Math.round(dpi / 0.0254); // 11811 for 300 DPI
  // Build pHYs chunk: length (4) + "pHYs" (4) + data (9) + crc (4) = 21 bytes
  const chunk = new Uint8Array(21);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9, false); // length
  chunk[4] = 0x70; // p
  chunk[5] = 0x48; // H
  chunk[6] = 0x59; // Y
  chunk[7] = 0x73; // s
  dv.setUint32(8, ppm, false);  // X pixels per meter
  dv.setUint32(12, ppm, false); // Y pixels per meter
  chunk[16] = 1; // unit = meter
  const c = crc32(chunk, 4, 13);
  dv.setUint32(17, c, false);

  // PNG signature (8) + IHDR (4 len + 4 type + 13 data + 4 crc = 25) = offset 33
  const insertPos = 33;
  const out = new Uint8Array(pngBytes.length + chunk.length);
  out.set(pngBytes.subarray(0, insertPos), 0);
  out.set(chunk, insertPos);
  out.set(pngBytes.subarray(insertPos), insertPos + chunk.length);
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Pure-JS Minimal PDF 1.4 Writer (Exact mm Coordinates + JPEG XObjects)     */
/* -------------------------------------------------------------------------- */

function toWinAnsiPdfString(str) {
  let out = '(';
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code === 0x2014 || code === 0x2013) code = 0x2d; // em/en dash -> -
    else if (code === 0x00d7) code = 0xd7; // ×
    else if (code === 0x2022) code = 0x95; // •
    else if (code === 0x25b2) code = 0x5e; // ▲ -> ^ (arrow drawn as vector!)
    else if (code > 255) code = 0x3f; // fallback ?

    if (code === 0x28 || code === 0x29 || code === 0x5c) {
      out += '\\' + String.fromCharCode(code);
    } else if (code >= 32 && code <= 126) {
      out += String.fromCharCode(code);
    } else {
      out += '\\' + code.toString(8).padStart(3, '0');
    }
  }
  out += ')';
  return out;
}

function hexToRgb01(hex) {
  const clean = (hex || '#B81D65').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean.padEnd(6, '0');
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 0.72,
    Number.isFinite(g) ? g : 0.11,
    Number.isFinite(b) ? b : 0.4,
  ];
}

class SimplePdfWriter {
  constructor() {
    this.objects = []; // array of Uint8Array or string
    this.pages = [];
    // Reserve objects: 1 = Catalog, 2 = Pages, 3 = Font Helvetica, 4 = Font Helvetica-Bold
    this.objects.push(null, null, null, null);
    this.encoder = new TextEncoder();
  }

  _addObj(content) {
    this.objects.push(content);
    return this.objects.length; // 1-based object id
  }

  addJpegImage(jpegBytes, pxW, pxH) {
    const header = `<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`;
    const footer = `\nendstream`;
    const hBytes = this.encoder.encode(header);
    const fBytes = this.encoder.encode(footer);
    const combined = new Uint8Array(hBytes.length + jpegBytes.length + fBytes.length);
    combined.set(hBytes, 0);
    combined.set(jpegBytes, hBytes.length);
    combined.set(fBytes, hBytes.length + jpegBytes.length);
    return this._addObj(combined);
  }

  createPage(widthMm = 210, heightMm = 297) {
    const page = {
      widthMm,
      heightMm,
      widthPt: widthMm * PT_PER_MM,
      heightPt: heightMm * PT_PER_MM,
      ops: [],
      xobjects: new Map(), // name -> objId
      imgSeq: 0,
    };
    this.pages.push(page);
    return new PdfPageHelper(page, this);
  }

  build() {
    // 3: Helvetica with WinAnsiEncoding
    this.objects[2] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    // 4: Helvetica-Bold
    this.objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';

    const pageObjIds = [];
    for (const p of this.pages) {
      const streamStr = p.ops.join('\n');
      const streamBytes = this.encoder.encode(streamStr);
      const contentObjId = this._addObj(
        `<< /Length ${streamBytes.length} >>\nstream\n${streamStr}\nendstream`
      );
      let xobjDict = '';
      if (p.xobjects.size > 0) {
        const entries = [...p.xobjects.entries()].map(([name, id]) => `/${name} ${id} 0 R`).join(' ');
        xobjDict = `/XObject << ${entries} >>`;
      }
      const pageDict = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.widthPt.toFixed(4)} ${p.heightPt.toFixed(4)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> ${xobjDict} >> /Contents ${contentObjId} 0 R >>`;
      pageObjIds.push(this._addObj(pageDict));
    }

    this.objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
    this.objects[1] = `<< /Type /Pages /Kids [${pageObjIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>`;

    // Assemble PDF binary
    const chunks = [];
    let offset = 0;
    const pushStr = (s) => {
      const b = this.encoder.encode(s);
      chunks.push(b);
      offset += b.length;
    };
    const pushBytes = (b) => {
      chunks.push(b);
      offset += b.length;
    };

    pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
    const offsets = [0];
    for (let i = 0; i < this.objects.length; i++) {
      offsets.push(offset);
      pushStr(`${i + 1} 0 obj\n`);
      const obj = this.objects[i];
      if (typeof obj === 'string') {
        pushStr(obj);
      } else {
        pushBytes(obj);
      }
      pushStr('\nendobj\n');
    }

    const xrefOffset = offset;
    pushStr(`xref\n0 ${this.objects.length + 1}\n`);
    pushStr('0000000000 65535 f \n');
    for (let i = 1; i <= this.objects.length; i++) {
      pushStr(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr(`trailer\n<< /Size ${this.objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

    const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const c of chunks) {
      out.set(c, pos);
      pos += c.length;
    }
    return out;
  }
}

class PdfPageHelper {
  constructor(page, writer) {
    this.page = page;
    this.writer = writer;
  }
  _x(mm) { return (mm * PT_PER_MM).toFixed(4); }
  _y(mmFromTop) { return ((this.page.heightMm - mmFromTop) * PT_PER_MM).toFixed(4); }
  _s(mm) { return (mm * PT_PER_MM).toFixed(4); }

  setStrokeColor(r, g, b) {
    this.page.ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG`);
  }
  setFillColor(r, g, b) {
    this.page.ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`);
  }
  setLineWidth(pt) {
    this.page.ops.push(`${pt.toFixed(3)} w`);
  }
  setDash(pattern = []) {
    this.page.ops.push(`[${pattern.join(' ')}] 0 d`);
  }
  line(x1, y1, x2, y2) {
    this.page.ops.push(`${this._x(x1)} ${this._y(y1)} m ${this._x(x2)} ${this._y(y2)} l S`);
  }
  rect(x, y, w, h, mode = 'S') {
    const yBottom = this.page.heightMm - (y + h);
    this.page.ops.push(`${this._x(x)} ${(yBottom * PT_PER_MM).toFixed(4)} ${this._s(w)} ${this._s(h)} re ${mode}`);
  }
  triangle(x1, y1, x2, y2, x3, y3, mode = 'f') {
    this.page.ops.push(`${this._x(x1)} ${this._y(y1)} m ${this._x(x2)} ${this._y(y2)} l ${this._x(x3)} ${this._y(y3)} l h ${mode}`);
  }
  text(str, x, y, sizePt = 9, bold = false) {
    const font = bold ? '/F2' : '/F1';
    this.page.ops.push(`BT ${font} ${sizePt.toFixed(2)} Tf ${this._x(x)} ${this._y(y)} Td ${toWinAnsiPdfString(str)} Tj ET`);
  }
  drawImage(imgObjId, x, y, w, h) {
    const name = 'Im' + (++this.page.imgSeq);
    this.page.xobjects.set(name, imgObjId);
    const yBottomPt = (this.page.heightMm - (y + h)) * PT_PER_MM;
    this.page.ops.push(`q ${this._s(w)} 0 0 ${this._s(h)} ${this._x(x)} ${yBottomPt.toFixed(4)} cm /${name} Do Q`);
  }
  drawCropMarks(x, y, w, h, len = 4, offset = 1.2) {
    this.setStrokeColor(0.15, 0.15, 0.15);
    this.setLineWidth(0.45);
    this.setDash([]);
    // Top-left
    this.line(x - offset - len, y, x - offset, y);
    this.line(x, y - offset - len, x, y - offset);
    // Top-right
    this.line(x + w + offset, y, x + w + offset + len, y);
    this.line(x + w, y - offset - len, x + w, y - offset);
    // Bottom-left
    this.line(x - offset - len, y + h, x - offset, y + h);
    this.line(x, y + h + offset, x, y + h + offset + len);
    // Bottom-right
    this.line(x + w + offset, y + h, x + w + offset + len, y + h);
    this.line(x + w, y + h + offset, x + w, y + h + offset + len);
  }
  drawUpArrow(cx, cy, size = 2.6, dir = 'up') {
    this.setFillColor(0.12, 0.12, 0.12);
    if (dir === 'up') {
      this.triangle(cx, cy - size * 0.6, cx - size * 0.55, cy + size * 0.5, cx + size * 0.55, cy + size * 0.5, 'f');
    } else if (dir === 'right') {
      this.triangle(cx + size * 0.6, cy, cx - size * 0.5, cy - size * 0.55, cx - size * 0.5, cy + size * 0.55, 'f');
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  A4 1:1 Print Sheets Builder (with Packing & Oversized Auto-Tiling)        */
/* -------------------------------------------------------------------------- */

function preparePrintItems(numberedTiles) {
  const MAX_W = 186; // A4 210 - 2*12mm safe margins (room for crop marks & labels)
  const MAX_H = 263; // A4 297 - 12mm top - 22mm bottom (header/footer + calibration)
  const OVERLAP = 15; // mm overlap when splitting an oversized tile
  const items = [];

  for (const tile of numberedTiles) {
    const fitsNormal = tile.w <= MAX_W && tile.h <= MAX_H;
    const fitsRot = tile.h <= MAX_W && tile.w <= MAX_H;

    if (fitsNormal) {
      items.push({
        tile,
        subRect: { x: tile.x, y: tile.y, w: tile.w, h: tile.h },
        printW: tile.w,
        printH: tile.h,
        rotated90: false,
        label: `${tile.code} — ${tile.w}×${tile.h} mm`,
        isSplit: false,
      });
    } else if (fitsRot) {
      items.push({
        tile,
        subRect: { x: tile.x, y: tile.y, w: tile.w, h: tile.h },
        printW: tile.h,
        printH: tile.w,
        rotated90: true,
        label: `${tile.code} — ${tile.w}×${tile.h} mm (pivoté 90° pour A4)`,
        isSplit: false,
      });
    } else {
      // Oversized tile: auto-slice into overlapping A4 sheets
      const stepW = MAX_W - OVERLAP;
      const stepH = MAX_H - OVERLAP;
      const cols = Math.max(1, Math.ceil((tile.w - OVERLAP) / stepW));
      const rows = Math.max(1, Math.ceil((tile.h - OVERLAP) / stepH));
      const totalParts = cols * rows;
      let partIdx = 0;
      for (let r = 0; r < rows; r++) {
        const oy = r * stepH;
        const sh = Math.min(MAX_H, tile.h - oy);
        for (let c = 0; c < cols; c++) {
          partIdx++;
          const ox = c * stepW;
          const sw = Math.min(MAX_W, tile.w - ox);
          items.push({
            tile,
            subRect: { x: tile.x + ox, y: tile.y + oy, w: sw, h: sh },
            printW: sw,
            printH: sh,
            rotated90: false,
            label: `${tile.code} (${partIdx}/${totalParts}) — ${Math.round(sw)}×${Math.round(sh)} mm (recouvrement ${OVERLAP} mm)`,
            isSplit: true,
          });
        }
      }
    }
  }
  return items;
}

function packItemsOntoA4Pages(items) {
  const PAGE_W = 210;
  const PAGE_H = 297;
  const MARGIN_X = 12;
  const MARGIN_TOP = 16;
  const MARGIN_BOTTOM = 22;
  const AVAIL_W = PAGE_W - 2 * MARGIN_X;
  const AVAIL_H = PAGE_H - MARGIN_TOP - MARGIN_BOTTOM;
  const PAD_X = 10;
  const PAD_Y = 12;

  // Sort tallest first for clean shelf packing
  const sorted = [...items].sort((a, b) => Math.max(b.printH, b.printW) - Math.max(a.printH, a.printW));
  const pages = []; // each page: { shelves: [{ y, h, cursorX }], placements: [{ item, x, y }] }

  for (const item of sorted) {
    let placed = false;
    for (const page of pages) {
      // Try existing shelves
      for (const shelf of page.shelves) {
        if (item.printH <= shelf.h && shelf.cursorX + item.printW <= AVAIL_W + 0.01) {
          page.placements.push({
            item,
            x: MARGIN_X + shelf.cursorX,
            y: MARGIN_TOP + shelf.y,
          });
          shelf.cursorX += item.printW + PAD_X;
          placed = true;
          break;
        }
      }
      if (placed) break;
      // Try new shelf on this page
      const usedH = page.shelves.reduce((acc, s) => Math.max(acc, s.y + s.h + PAD_Y), 0);
      if (usedH + item.printH <= AVAIL_H + 0.01) {
        const newShelf = { y: usedH, h: item.printH, cursorX: item.printW + PAD_X };
        page.shelves.push(newShelf);
        page.placements.push({
          item,
          x: MARGIN_X,
          y: MARGIN_TOP + usedH,
        });
        placed = true;
        break;
      }
    }
    if (!placed) {
      const page = {
        shelves: [{ y: 0, h: item.printH, cursorX: item.printW + PAD_X }],
        placements: [{ item, x: MARGIN_X, y: MARGIN_TOP }],
      };
      pages.push(page);
    }
  }
  return pages;
}

async function buildA4PrintPdf(numberedTiles, imageResolver, project, onProgress) {
  const writer = new SimplePdfWriter();
  const items = preparePrintItems(numberedTiles);
  const packedPages = packItemsOntoA4Pages(items);

  for (let pIdx = 0; pIdx < packedPages.length; pIdx++) {
    const pData = packedPages[pIdx];
    const page = writer.createPage(210, 297);

    // Header
    page.setFillColor(0.25, 0.25, 0.28);
    page.text(
      `Polyptyque Modulaire — Planche A4 echelle 1:1 (${pIdx + 1}/${packedPages.length})`,
      12, 9, 8.5, true
    );
    page.setFillColor(0.45, 0.45, 0.5);
    page.text(
      `IMPRIMER A 100% / TAILLE REELLE (sans mise a l'echelle)`,
      115, 9, 7.5, false
    );

    for (const pl of pData.placements) {
      const { item, x, y } = pl;
      const resolved = imageResolver.getTileImage(item.tile);
      const canvas = renderSubRectToCanvas(item.subRect, resolved?.el, resolved?.state, EXPORT_DPI, item.rotated90);
      const jpegBytes = await canvasToBytes(canvas, 'image/jpeg', 0.94);
      const imgId = writer.addJpegImage(jpegBytes, canvas.width, canvas.height);

      // Draw image at EXACT millimeter dimensions
      page.drawImage(imgId, x, y, item.printW, item.printH);

      // Faint hairline border + crisp crop marks
      page.setStrokeColor(0.75, 0.75, 0.78);
      page.setLineWidth(0.25);
      page.rect(x, y, item.printW, item.printH, 'S');
      page.drawCropMarks(x, y, item.printW, item.printH, 4, 1.2);

      // Label below tile
      page.setFillColor(0.12, 0.12, 0.15);
      page.text(item.label, x, y + item.printH + 4.2, 7.5, true);

      // Orientation arrow indicating TRUE TOP ("HAUT")
      if (!item.rotated90) {
        page.drawUpArrow(x + item.printW - 9, y - 2.6, 2.2, 'up');
        page.text('HAUT', x + item.printW - 6.8, y - 1.7, 6, true);
      } else {
        // Rotated 90° CW -> original top edge is now the right edge!
        page.drawUpArrow(x + item.printW + 3.2, y + 6, 2.2, 'right');
        page.text('HAUT', x + item.printW - 14, y - 1.7, 6, true);
      }
    }

    // 50 mm Calibration Ruler in footer
    const calX = 12;
    const calY = 286;
    page.setStrokeColor(0.1, 0.1, 0.1);
    page.setLineWidth(0.6);
    page.line(calX, calY, calX + 50, calY);
    for (let mm = 0; mm <= 50; mm += 10) {
      const tickH = mm % 50 === 0 ? 3 : 1.8;
      page.line(calX + mm, calY - tickH, calX + mm, calY + tickH * 0.4);
    }
    page.setFillColor(0.2, 0.2, 0.25);
    page.text('Regle de controle : 50 mm exacts (verifiez a la regle apres impression)', calX + 53, calY + 1, 7, false);

    if (onProgress) onProgress(`Planche A4 ${pIdx + 1}/${packedPages.length}`);
  }

  return writer.build();
}

function rectsIntersect(a, b) {
  return !(a.x + a.w <= b.x + 0.05 || b.x + b.w <= a.x + 0.05 || a.y + a.h <= b.y + 0.05 || b.y + b.h <= a.y + 0.05);
}

function renderBackingBoardSliceToCanvas(subRect, numberedTiles, bounds, gapRegions, imageEl, imageState, project, dpi = EXPORT_DPI) {
  const pxPerMm = dpi / 25.4;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(subRect.w * pxPerMm));
  canvas.height = Math.max(1, Math.round(subRect.h * pxPerMm));
  const ctx = canvas.getContext('2d');

  // 1. Base backing board color
  ctx.fillStyle = project.bgColor || '#B81D65';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.scale(pxPerMm, pxPerMm);
  ctx.translate(-subRect.x, -subRect.y);

  // 2. Paintable area image projection
  if (imageEl && imageState && imageEl.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(
      bounds.paintMinX,
      bounds.paintMinY,
      bounds.paintMaxX - bounds.paintMinX,
      bounds.paintMaxY - bounds.paintMinY
    );
    ctx.clip();
    ctx.translate(imageState.x, imageState.y);
    ctx.rotate((imageState.rotation * Math.PI) / 180);
    ctx.scale(imageState.scale, imageState.scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imageEl, -imageEl.naturalWidth / 2, -imageEl.naturalHeight / 2);
    ctx.restore();
  }

  // 3. Narrow joints masked in solid backing color
  ctx.fillStyle = project.bgColor || '#B81D65';
  for (const r of gapRegions.narrowRects) {
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }

  // 4. Translucent wood-tile placeholders with crisp dashed border & code
  for (const t of numberedTiles) {
    if (!rectsIntersect(t, subRect)) continue;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
    ctx.fillRect(t.x, t.y, t.w, t.h);

    ctx.save();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 0.6;
    ctx.setLineDash([3, 2]);
    ctx.strokeRect(t.x, t.y, t.w, t.h);
    ctx.restore();

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${t.code} (${t.w}x${t.h})`, t.x + t.w / 2, t.y + t.h / 2);
  }

  ctx.restore();
  return canvas;
}

async function buildBackingBoardA4Pdf(numberedTiles, inv, imageEl, imageState, project, onProgress) {
  const { bounds, gapRegions } = inv;
  const MAX_W = 186;
  const MAX_H = 263;
  const OVERLAP = 15;
  const stepW = MAX_W - OVERLAP;
  const stepH = MAX_H - OVERLAP;

  const cols = Math.max(1, Math.ceil(Math.max(0, bounds.boardW - OVERLAP) / stepW));
  const rows = Math.max(1, Math.ceil(Math.max(0, bounds.boardH - OVERLAP) / stepH));

  const slices = [];
  for (let r = 0; r < rows; r++) {
    const oy = r * stepH;
    const sh = Math.min(MAX_H, bounds.boardH - oy);
    if (sh <= 0.5) continue;
    for (let c = 0; c < cols; c++) {
      const ox = c * stepW;
      const sw = Math.min(MAX_W, bounds.boardW - ox);
      if (sw <= 0.5) continue;
      const subRect = {
        x: bounds.boardMinX + ox,
        y: bounds.boardMinY + oy,
        w: sw,
        h: sh,
      };
      // Only include A4 slices that actually contain at least one large painted zone
      const hasOpen = gapRegions.openRects.some(open => rectsIntersect(open, subRect));
      if (hasOpen) {
        slices.push({ subRect, col: c + 1, row: r + 1 });
      }
    }
  }

  if (!slices.length) return null;

  const writer = new SimplePdfWriter();
  for (let i = 0; i < slices.length; i++) {
    const { subRect, col, row } = slices[i];
    const page = writer.createPage(210, 297);
    const x = 12;
    const y = 16;

    page.setFillColor(0.2, 0.22, 0.26);
    page.text(
      `Planche Fond A4 1:1 — Col ${col}/${cols}, Lig ${row}/${rows} (${i + 1}/${slices.length})`,
      12, 9, 8.5, true
    );
    page.setFillColor(0.45, 0.45, 0.5);
    page.text('Zones larges a peindre sur plaque de fond (100% / taille reelle)', 115, 9, 7.2, false);

    const canvas = renderBackingBoardSliceToCanvas(
      subRect, numberedTiles, bounds, gapRegions, imageEl, imageState, project, EXPORT_DPI
    );
    const jpegBytes = await canvasToBytes(canvas, 'image/jpeg', 0.93);
    const imgId = writer.addJpegImage(jpegBytes, canvas.width, canvas.height);

    page.drawImage(imgId, x, y, subRect.w, subRect.h);
    page.setStrokeColor(0.75, 0.75, 0.78);
    page.setLineWidth(0.25);
    page.rect(x, y, subRect.w, subRect.h, 'S');
    page.drawCropMarks(x, y, subRect.w, subRect.h, 4, 1.2);

    page.setFillColor(0.15, 0.15, 0.2);
    const rx = Math.round((subRect.x - bounds.boardMinX) * 10) / 10;
    const ry = Math.round((subRect.y - bounds.boardMinY) * 10) / 10;
    page.text(
      `Zone fond : ${Math.round(subRect.w)} x ${Math.round(subRect.h)} mm (X:${rx} Y:${ry} mm, recouvrement ${OVERLAP} mm)`,
      x, y + subRect.h + 4.5, 7.2, true
    );

    // 50 mm Calibration Ruler
    const calX = 12;
    const calY = 286;
    page.setStrokeColor(0.1, 0.1, 0.1);
    page.setLineWidth(0.6);
    page.line(calX, calY, calX + 50, calY);
    for (let mm = 0; mm <= 50; mm += 10) {
      const tickH = mm % 50 === 0 ? 3 : 1.8;
      page.line(calX + mm, calY - tickH, calX + mm, calY + tickH * 0.4);
    }
    page.setFillColor(0.2, 0.2, 0.25);
    page.text('Regle de controle : 50 mm exacts', calX + 53, calY + 1, 7, false);

    if (onProgress) onProgress(`Planche fond A4 ${i + 1}/${slices.length}...`);
    await new Promise(r => setTimeout(r, 0));
  }

  return writer.build();
}

/* -------------------------------------------------------------------------- */
/*  Assembly Plan (SVG + PDF)                                                 */
/* -------------------------------------------------------------------------- */

export function buildAssemblySvg(numberedTiles, project) {
  const inv = buildInventoryData(numberedTiles, project);
  const { bounds, gapRegions } = inv;
  const pad = 45;
  const vbW = Math.max(200, bounds.boardW + pad * 2);
  const vbH = Math.max(200, bounds.boardH + pad * 2 + 30);

  const openMarkup = project.largeGapMode === 'image'
    ? gapRegions.openRects.map((r) => {
        const rx = Math.round((r.x - bounds.boardMinX) * 10) / 10;
        const ry = Math.round((r.y - bounds.boardMinY) * 10) / 10;
        return `<rect x="${pad + rx}" y="${pad + ry}" width="${r.w}" height="${r.h}" fill="#e2e8f0" stroke="#94a3b8" stroke-dasharray="3 2" stroke-width="0.6" />`;
      }).join('')
    : '';

  const tilesMarkup = numberedTiles.map((t) => {
    const rx = Math.round((t.x - bounds.boardMinX) * 10) / 10;
    const ry = Math.round((t.y - bounds.boardMinY) * 10) / 10;
    const x = pad + rx;
    const y = pad + ry;
    const cx = x + t.w / 2;
    const cy = y + t.h / 2;
    const fontSize = Math.max(9, Math.min(20, Math.min(t.w, t.h) * 0.18));
    const subSize = Math.max(6.5, fontSize * 0.55);
    const arrowY = y + Math.max(8, subSize * 1.4);

    return `
    <g>
      <rect x="${x}" y="${y}" width="${t.w}" height="${t.h}" fill="#ffffff" stroke="#0f172a" stroke-width="1.2" />
      <polygon points="${cx},${arrowY - 4} ${cx - 3.5},${arrowY + 2} ${cx + 3.5},${arrowY + 2}" fill="#0f172a" />
      <text x="${cx}" y="${cy - subSize * 0.2}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${fontSize}" font-weight="700" fill="#0f172a">${t.code}</text>
      <text x="${cx}" y="${cy + subSize * 1.15}" text-anchor="middle" font-family="monospace" font-size="${subSize}" fill="#334155">${t.w}×${t.h} mm</text>
      <text x="${cx}" y="${cy + subSize * 2.3}" text-anchor="middle" font-family="monospace" font-size="${subSize * 0.85}" fill="#64748b">X:${rx} Y:${ry}</text>
    </g>`;
  }).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" width="${vbW * 2}" height="${vbH * 2}">
  <rect width="100%" height="100%" fill="#f8fafc" />
  <text x="${pad}" y="22" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#0f172a">
    Plan d'assemblage — Panneau de fond ${bounds.boardW} × ${bounds.boardH} mm (joints ${project.gap} mm, marge ${project.outerMargin} mm)
  </text>
  <rect x="${pad}" y="${pad}" width="${bounds.boardW}" height="${bounds.boardH}" fill="${project.bgColor}" stroke="#0f172a" stroke-width="1.5" />
  ${openMarkup}
  ${tilesMarkup}
  <text x="${pad}" y="${pad + bounds.boardH + 22}" font-family="monospace" font-size="10" fill="#475569">
    Total : ${inv.totalTiles} tuiles | Hors-tout tuiles : ${bounds.tilesW}×${bounds.tilesH} mm | Fond : ${project.bgColor.toUpperCase()} | Gris pointillé = zones larges peintes sur le fond
  </text>
</svg>`;
}

function buildAssemblyPdf(numberedTiles, project) {
  const writer = new SimplePdfWriter();
  const inv = buildInventoryData(numberedTiles, project);
  const { bounds, gapRegions } = inv;
  const landscape = bounds.boardW > bounds.boardH * 1.15;
  const pageW = landscape ? 297 : 210;
  const pageH = landscape ? 210 : 297;
  const page = writer.createPage(pageW, pageH);

  // Header
  page.setFillColor(0.08, 0.1, 0.15);
  page.text("PLAN D'ASSEMBLAGE & INVENTAIRE — POLYPTYQUE MODULAIRE", 14, 14, 12, true);
  page.setFillColor(0.35, 0.38, 0.45);
  page.text(
    `Panneau de fond : ${bounds.boardW} x ${bounds.boardH} mm  |  Tuiles hors-tout : ${bounds.tilesW} x ${bounds.tilesH} mm  |  Joints : ${project.gap} mm  |  Marge ext. : ${project.outerMargin} mm  |  Fond : ${project.bgColor.toUpperCase()}`,
    14, 20, 8, false
  );

  // Compute diagram fit area
  const diagX = 16;
  const diagY = 30;
  const diagMaxW = pageW - 32;
  const diagMaxH = pageH - 92;

  const scale = bounds.boardW > 0 && bounds.boardH > 0
    ? Math.min(diagMaxW / bounds.boardW, diagMaxH / bounds.boardH)
    : 1;
  const drawW = bounds.boardW * scale;
  const drawH = bounds.boardH * scale;
  const ox = diagX + (diagMaxW - drawW) / 2;
  const oy = diagY + (diagMaxH - drawH) / 2;

  // Draw backing board
  const [br, bg, bb] = hexToRgb01(project.bgColor);
  page.setFillColor(br, bg, bb);
  page.setStrokeColor(0.1, 0.1, 0.15);
  page.setLineWidth(0.8);
  page.rect(ox, oy, drawW, drawH, 'B');

  // Highlight large open zones painted directly on the backing board
  if (project.largeGapMode === 'image') {
    page.setFillColor(0.89, 0.91, 0.94);
    page.setStrokeColor(0.55, 0.6, 0.68);
    page.setLineWidth(0.3);
    page.setDash([2, 2]);
    for (const r of gapRegions.openRects) {
      const rx = ox + (r.x - bounds.boardMinX) * scale;
      const ry = oy + (r.y - bounds.boardMinY) * scale;
      page.rect(rx, ry, r.w * scale, r.h * scale, 'B');
    }
    page.setDash([]);
  }

  // Overall dimension labels
  page.setFillColor(0.15, 0.15, 0.2);
  page.text(`${bounds.boardW} mm`, ox + drawW / 2 - 8, oy - 3, 8, true);
  page.text(`${bounds.boardH} mm`, ox + drawW + 2.5, oy + drawH / 2, 8, true);

  // Draw each tile
  for (const t of numberedTiles) {
    const rx = Math.round((t.x - bounds.boardMinX) * 10) / 10;
    const ry = Math.round((t.y - bounds.boardMinY) * 10) / 10;
    const tx = ox + rx * scale;
    const ty = oy + ry * scale;
    const tw = t.w * scale;
    const th = t.h * scale;

    page.setFillColor(1, 1, 1);
    page.setStrokeColor(0.1, 0.12, 0.18);
    page.setLineWidth(0.5);
    page.rect(tx, ty, tw, th, 'B');

    // Orientation arrow at top center
    const arrowSz = Math.min(2.4, Math.min(tw, th) * 0.18);
    if (arrowSz >= 1.1) {
      page.drawUpArrow(tx + tw / 2, ty + arrowSz + 1.2, arrowSz, 'up');
    }

    // Tile code & size
    const fs = Math.max(5.5, Math.min(10, Math.min(tw, th) * 0.3));
    page.setFillColor(0.06, 0.08, 0.12);
    page.text(t.code, tx + tw / 2 - fs * 0.4, ty + th / 2 + 0.5, fs, true);
    if (tw >= 18 && th >= 14) {
      const subFs = Math.max(4.5, fs * 0.62);
      page.setFillColor(0.35, 0.38, 0.45);
      page.text(`${t.w}x${t.h}`, tx + tw / 2 - subFs * 0.9, ty + th / 2 + subFs * 0.6 + 2.2, subFs, false);
    }
  }

  // Bottom BOM & Coordinates summary
  const footY = pageH - 54;
  page.setStrokeColor(0.8, 0.82, 0.86);
  page.setLineWidth(0.5);
  page.line(14, footY - 4, pageW - 14, footY - 4);

  page.setFillColor(0.08, 0.1, 0.15);
  page.text(`INVENTAIRE (${inv.totalTiles} panneaux bois — ${inv.totalAreaCm2.toFixed(1)} cm2) :`, 14, footY + 2, 8.5, true);

  let rowY = footY + 8;
  let colX = 14;
  for (const r of inv.rows) {
    page.setFillColor(0.2, 0.22, 0.28);
    page.text(`• ${r.w} x ${r.h} mm : ${r.count} u.`, colX, rowY, 8, false);
    rowY += 4.5;
    if (rowY > pageH - 12) {
      rowY = footY + 8;
      colX += 58;
    }
  }

  // Legend
  page.setFillColor(0.4, 0.42, 0.48);
  page.text("Repere triangle en haut de chaque tuile = sens HAUT pour le collage.", 14, pageH - 7, 7, false);

  // Page 2: Detailed coordinate table for precision gluing
  const tablePage = writer.createPage(210, 297);
  tablePage.setFillColor(0.08, 0.1, 0.15);
  tablePage.text('TABLEAU DE POSE — COORDONNEES EXACTES (EN MM)', 14, 15, 11, true);
  tablePage.setFillColor(0.4, 0.42, 0.48);
  tablePage.text('Origine (X=0, Y=0) = coin superieur gauche du panneau de fond.', 14, 21, 8, false);

  const cols = [14, 34, 72, 108, 144];
  let ty = 32;
  const drawTableHeader = (p, y) => {
    p.setFillColor(0.94, 0.95, 0.97);
    p.rect(14, y - 4.5, 182, 6.5, 'f');
    p.setFillColor(0.1, 0.12, 0.18);
    p.text('ID', cols[0] + 2, y, 8, true);
    p.text('Format (L x H)', cols[1], y, 8, true);
    p.text('Pos. X (mm)', cols[2], y, 8, true);
    p.text('Pos. Y (mm)', cols[3], y, 8, true);
    p.text('Fichier 1:1', cols[4], y, 8, true);
  };
  let curPage = tablePage;
  drawTableHeader(curPage, ty);
  ty += 7;

  for (const t of numberedTiles) {
    if (ty > 282) {
      curPage = writer.createPage(210, 297);
      ty = 20;
      drawTableHeader(curPage, ty);
      ty += 7;
    }
    const rx = Math.round((t.x - bounds.boardMinX) * 10) / 10;
    const ry = Math.round((t.y - bounds.boardMinY) * 10) / 10;
    curPage.setFillColor(0.15, 0.18, 0.22);
    curPage.text(t.code, cols[0] + 2, ty, 8, true);
    curPage.text(`${t.w} x ${t.h} mm`, cols[1], ty, 8, false);
    curPage.text(`${rx}`, cols[2], ty, 8, false);
    curPage.text(`${ry}`, cols[3], ty, 8, false);
    curPage.text(`${t.code}_${t.w}x${t.h}mm.png`, cols[4], ty, 7.5, false);
    curPage.setStrokeColor(0.9, 0.91, 0.94);
    curPage.setLineWidth(0.3);
    curPage.line(14, ty + 1.8, 196, ty + 1.8);
    ty += 5.5;
  }

  return writer.build();
}

/* -------------------------------------------------------------------------- */
/*  Zero-Dependency ZIP Archive Writer (Store Mode, UTF-8 Filenames)          */
/* -------------------------------------------------------------------------- */

function createZipBlob(files) {
  // files: [{ name: 'path/file.ext', data: Uint8Array }]
  const encoder = new TextEncoder();
  const now = new Date();
  const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const f of files) {
    const nameBytes = encoder.encode(f.name);
    const data = f.data instanceof Uint8Array ? f.data : encoder.encode(String(f.data));
    const crc = crc32(data);
    const size = data.length;

    // Local file header (30 bytes + name)
    const lh = new Uint8Array(30 + nameBytes.length);
    const ldv = new DataView(lh.buffer);
    ldv.setUint32(0, 0x04034b50, true);
    ldv.setUint16(4, 20, true); // version needed
    ldv.setUint16(6, 0x0800, true); // UTF-8 flag
    ldv.setUint16(8, 0, true); // store (no compression)
    ldv.setUint16(10, dosTime, true);
    ldv.setUint16(12, dosDate, true);
    ldv.setUint32(14, crc, true);
    ldv.setUint32(18, size, true);
    ldv.setUint32(22, size, true);
    ldv.setUint16(26, nameBytes.length, true);
    ldv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    localParts.push(lh, data);

    // Central directory header (46 bytes + name)
    const ch = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(ch.buffer);
    cdv.setUint32(0, 0x02014b50, true);
    cdv.setUint16(4, 20, true);
    cdv.setUint16(6, 20, true);
    cdv.setUint16(8, 0x0800, true);
    cdv.setUint16(10, 0, true);
    cdv.setUint16(12, dosTime, true);
    cdv.setUint16(14, dosDate, true);
    cdv.setUint32(16, crc, true);
    cdv.setUint32(20, size, true);
    cdv.setUint32(24, size, true);
    cdv.setUint16(28, nameBytes.length, true);
    cdv.setUint16(30, 0, true);
    cdv.setUint16(32, 0, true);
    cdv.setUint16(34, 0, true);
    cdv.setUint16(36, 0, true);
    cdv.setUint32(38, 0, true);
    cdv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);

    centralParts.push(ch);
    offset += lh.length + size;
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const eocd = new Uint8Array(22);
  const edv = new DataView(eocd.buffer);
  edv.setUint32(0, 0x06054b50, true);
  edv.setUint16(4, 0, true);
  edv.setUint16(6, 0, true);
  edv.setUint16(8, files.length, true);
  edv.setUint16(10, files.length, true);
  edv.setUint32(12, centralSize, true);
  edv.setUint32(16, offset, true);
  edv.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
}

/* -------------------------------------------------------------------------- */
/*  Public Master Export Function                                             */
/* -------------------------------------------------------------------------- */

export async function generateFullExportZip(tiles, imageResolver, project, onProgress) {
  if (!tiles.length) {
    throw new Error('Placez au moins une tuile sur le plan de travail avant d\'exporter.');
  }

  const numbered = getNumberedTiles(tiles);
  const zipFiles = [];

  // 1. Individual 1:1 300 DPI PNGs with exact pHYs DPI metadata
  for (let i = 0; i < numbered.length; i++) {
    const t = numbered[i];
    if (onProgress) onProgress(`Tuile ${t.code} (${i + 1}/${numbered.length}) — 300 DPI...`);
    const resolved = imageResolver.getTileImage(t);
    const canvas = renderSubRectToCanvas({ x: t.x, y: t.y, w: t.w, h: t.h }, resolved?.el, resolved?.state, EXPORT_DPI, false);
    const rawPng = await canvasToBytes(canvas, 'image/png');
    const dpiPng = injectPngDpi(rawPng, EXPORT_DPI);
    zipFiles.push({
      name: `tuiles/${t.code}_${t.w}x${t.h}mm.png`,
      data: dpiPng,
    });
    // Yield to UI thread so progress indicator stays fluid
    await new Promise(r => setTimeout(r, 0));
  }

  // 2. Multi-page A4 1:1 print PDF for wood tiles
  if (onProgress) onProgress('Génération des planches A4 calibrées (1:1)...');
  const a4Pdf = await buildA4PrintPdf(numbered, imageResolver, project, onProgress);
  zipFiles.push({ name: 'planches_A4.pdf', data: a4Pdf });

  // 2b. Optional A4 1:1 print PDF for large open zones painted directly on backing board
  const inv = buildInventoryData(numbered, project);
  const boardImg = imageResolver.getBoardImage();
  if (project.largeGapMode === 'image' && boardImg?.el && inv.gapRegions.openRects.length > 0) {
    if (onProgress) onProgress('Génération des planches A4 du fond peint...');
    const boardA4Pdf = await buildBackingBoardA4Pdf(numbered, inv, boardImg.el, boardImg.state, project, onProgress);
    if (boardA4Pdf) {
      zipFiles.push({ name: 'planches_fond_A4.pdf', data: boardA4Pdf });
    }
  }

  // 3. Assembly plan (PDF + SVG)
  if (onProgress) onProgress('Génération du plan d\'assemblage...');
  const assemblyPdf = buildAssemblyPdf(numbered, project);
  const assemblySvg = buildAssemblySvg(numbered, project);
  zipFiles.push({ name: 'plan_assemblage.pdf', data: assemblyPdf });
  zipFiles.push({ name: 'plan_assemblage.svg', data: assemblySvg });

  // 4. Inventory (TXT + CSV)
  zipFiles.push({ name: 'inventaire.txt', data: formatInventoryText(numbered, project) });
  zipFiles.push({ name: 'inventaire.csv', data: formatInventoryCsv(numbered, project) });

  if (onProgress) onProgress('Création de l\'archive ZIP...');
  return createZipBlob(zipFiles);
}
