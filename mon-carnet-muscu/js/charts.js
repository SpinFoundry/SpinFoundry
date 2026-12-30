/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Pure SVG Chart Builders
   ═══════════════════════════════════════════════ */

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildRingTileHtml(label, sub, valText, ratio, strokeColor, doneFlag) {
  const r = 26;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, ratio));
  const offset = (circ * (1 - clamped)).toFixed(1);
  const progressCircle = clamped > 0
    ? `<circle cx="33" cy="33" r="${r}" fill="none" stroke="${strokeColor}" stroke-width="6"
            stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset}" />`
    : '';
  return `
    <div class="ring-tile">
      <div class="ring-svg-wrap">
        <svg viewBox="0 0 66 66">
          <circle cx="33" cy="33" r="${r}" fill="none" stroke="var(--border-strong)" stroke-width="6" />
          ${progressCircle}
        </svg>
        <div class="ring-center">
          <span class="ring-val" style="color:${doneFlag ? 'var(--ok)' : 'var(--text)'};">${esc(valText)}</span>
        </div>
      </div>
      <div class="ring-label">${esc(label)}</div>
      <div class="ring-sub">${doneFlag ? '✓ Objectif atteint' : esc(sub)}</div>
    </div>
  `;
}

export function buildDonutHtml(countA, countB, countM) {
  const total = countA + countB + countM;
  if (total === 0) {
    return `<div class="og-muted" style="text-align:center;padding:18px 0;font-size:12px;">Aucune séance sur cette période.</div>`;
  }
  const items = [
    { label: 'Séance A', count: countA, color: 'var(--accent)' },
    { label: 'Séance B', count: countB, color: 'var(--ok)' },
    { label: 'Maison', count: countM, color: '#a855f7' }
  ].filter((it) => it.count > 0);
  const r = 40;
  const circ = 2 * Math.PI * r;
  let offsetAcc = 0;
  const arcs = items.map((it) => {
    const frac = it.count / total;
    const len = frac * circ;
    const seg = `<circle cx="56" cy="56" r="${r}" fill="none" stroke="${it.color}" stroke-width="14"
      stroke-dasharray="${len.toFixed(1)} ${(circ - len).toFixed(1)}"
      stroke-dashoffset="${(-offsetAcc).toFixed(1)}" />`;
    offsetAcc += len;
    return seg;
  }).join('');

  return `
    <div class="donut-layout">
      <div class="donut-svg-wrap">
        <svg viewBox="0 0 112 112">
          <circle cx="56" cy="56" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="14" />
          ${arcs}
        </svg>
        <div class="donut-center">
          <div class="donut-total">${total}</div>
          <div class="og-label-sm" style="font-size:10px;">séance${total > 1 ? 's' : ''}</div>
        </div>
      </div>
      <div class="donut-legend">
        ${items.map((it) => {
          const pct = Math.round((it.count / total) * 100);
          return `
            <div class="donut-leg-row">
              <span class="legend-item"><span class="legend-dot" style="background:${it.color};"></span>${esc(it.label)}</span>
              <span class="tabular" style="font-weight:700;">${it.count} <span class="og-label-sm">(${pct}%)</span></span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

export function buildWeekdaysSvgHtml(days) {
  const maxD = Math.max(0, ...days.map((d) => d.count));
  if (maxD === 0) {
    return `<div class="og-muted" style="text-align:center;padding:18px 0;font-size:12px;">Enregistrez des séances pour voir vos jours favoris.</div>`;
  }
  const W = 250, H = 112, padL = 8, padR = 8, padT = 18, padB = 22;
  const plotH = H - padT - padB;
  const colW = (W - padL - padR) / 7;
  const barW = Math.min(22, colW * 0.62);
  const bars = days.map((d, i) => {
    const cx = padL + i * colW + colW / 2;
    const bx = cx - barW / 2;
    const isTop = d.count === maxD && d.count > 0;
    const bh = d.count > 0 ? Math.max(4, (d.count / maxD) * plotH) : 2;
    const by = padT + plotH - bh;
    const fill = d.count === 0 ? 'var(--border-strong)' : (isTop ? 'var(--ok)' : 'var(--accent)');
    return `
      <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${fill}" opacity="${isTop ? '1' : '0.82'}" />
      ${d.count > 0 ? `<text x="${cx.toFixed(1)}" y="${(by - 4).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="${isTop ? 'var(--ok)' : 'var(--text-muted)'}">${d.count}</text>` : ''}
      <text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10" font-weight="${isTop ? '800' : '600'}" fill="${isTop ? 'var(--text)' : 'var(--label)'}">${d.label}</text>
    `;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">${bars}</svg>`;
}

export function buildMuscleRadarSvg(chainSets) {
  const keys = ['poussee', 'tirage', 'jambes', 'bras', 'epaules', 'gainage'];
  if ((chainSets.cardio || 0) > 0) keys.push('cardio');
  const shortLabels = {
    poussee: 'Poussée',
    tirage: 'Tirage',
    jambes: 'Jambes',
    bras: 'Bras',
    epaules: 'Épaules',
    gainage: 'Gainage',
    cardio: 'Cardio'
  };
  const vals = keys.map((k) => chainSets[k] || 0);
  const maxV = Math.max(0, ...vals);
  if (maxV === 0) return '';

  const cx = 140, cy = 112, R = 68;
  const n = keys.length;
  const angleOf = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i, frac) => ({
    x: cx + Math.cos(angleOf(i)) * R * frac,
    y: cy + Math.sin(angleOf(i)) * R * frac
  });

  const ringsSvg = [0.33, 0.66, 1].map((f) => {
    const pts = keys.map((_, i) => {
      const p = pt(i, f);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="var(--border)" stroke-width="1" />`;
  }).join('');

  const spokesSvg = keys.map((k, i) => {
    const pOuter = pt(i, 1);
    const pLbl = pt(i, 1.24);
    const anchor = Math.abs(pLbl.x - cx) < 8 ? 'middle' : (pLbl.x > cx ? 'start' : 'end');
    return `
      <line x1="${cx}" y1="${cy}" x2="${pOuter.x.toFixed(1)}" y2="${pOuter.y.toFixed(1)}" stroke="var(--border)" stroke-width="1" />
      <text x="${pLbl.x.toFixed(1)}" y="${(pLbl.y + 3).toFixed(1)}" text-anchor="${anchor}" font-size="10.5" font-weight="700" fill="var(--text-muted)">${shortLabels[k]}</text>
    `;
  }).join('');

  const dataPts = keys.map((_, i) => pt(i, Math.max(0.08, vals[i] / maxV)));
  const polyPts = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const dotsSvg = dataPts.map((p, i) =>
    `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${vals[i] > 0 ? 3.5 : 2}" fill="${vals[i] > 0 ? 'var(--accent)' : 'var(--border-strong)'}" stroke="var(--surface)" stroke-width="1.5" />`
  ).join('');

  return `
    <svg viewBox="0 0 280 224">
      ${ringsSvg}
      ${spokesSvg}
      <polygon points="${polyPts}" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" />
      ${dotsSvg}
    </svg>
  `;
}

/**
 * Interactive Front + Back Anatomical Muscle Heatmap & Freshness SVG.
 * Zero external dependencies, clean minimalist silhouette with L5-S1 & Right Shoulder markers.
 */
export function buildAnatomyBodySvg(anatomyData, mode = 'volume', selectedRegionId = null) {
  if (!anatomyData || !anatomyData.byId) return '';
  const byId = anatomyData.byId;

  const fillFor = (regId) => {
    const r = byId[regId];
    if (!r) return 'var(--surface-2)';
    if (mode === 'freshness') {
      if (r.freshness === 'fatigued') return 'rgba(239, 68, 68, 0.82)';
      if (r.freshness === 'recovering') return 'rgba(245, 158, 11, 0.78)';
      return r.lastHours !== null ? 'rgba(16, 185, 129, 0.58)' : 'var(--surface-2)';
    }
    if (r.volumeSets <= 0) return 'var(--surface-2)';
    if (r.intensity >= 0.75) return 'var(--accent)';
    if (r.intensity >= 0.40) return 'color-mix(in srgb, var(--accent) 62%, var(--surface-2))';
    return 'color-mix(in srgb, var(--accent) 32%, var(--surface-2))';
  };

  const partAttrs = (regId) => {
    const isSel = selectedRegionId === regId;
    const stroke = isSel ? 'var(--text)' : 'var(--bg)';
    const sw = isSel ? '2' : '1.1';
    return `data-muscle-region="${regId}" class="anatomy-part ${isSel ? 'selected' : ''}" fill="${fillFor(regId)}" stroke="${stroke}" stroke-width="${sw}"`;
  };

  const jointColor = (st) => {
    if (st === 'danger' || st === 'fatigued') return 'var(--danger)';
    if (st === 'recovering') return 'var(--warn)';
    return 'var(--ok)';
  };
  const shCol = jointColor(anatomyData.joints?.rightShoulder?.status);
  const l5Col = jointColor(anatomyData.joints?.l5s1?.status);

  return `
    <svg viewBox="0 0 360 276" class="anatomy-svg" role="img" aria-label="Silhouette anatomique face et dos">
      <!-- Labels -->
      <text x="90" y="16" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--label)">FACE</text>
      <text x="270" y="16" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--label)">DOS</text>

      <!-- ═══ FRONT SILHOUETTE (cx=90) ═══ -->
      <g>
        <!-- Head & Neck -->
        <ellipse cx="90" cy="36" rx="12" ry="14" fill="var(--surface-2)" stroke="var(--border-strong)" stroke-width="1.2" />
        <rect x="84" y="49" width="12" height="9" rx="3" fill="var(--surface-2)" />

        <!-- Shoulders (Front Delts) -->
        <ellipse cx="62" cy="69" rx="10" ry="11" ${partAttrs('shoulders')} />
        <ellipse cx="118" cy="69" rx="10" ry="11" ${partAttrs('shoulders')} />

        <!-- Chest (Pectoraux) -->
        <path d="M 69 62 Q 90 58 111 62 L 109 86 Q 90 91 71 86 Z" ${partAttrs('chest')} />

        <!-- Biceps -->
        <rect x="52" y="80" width="13" height="30" rx="6" ${partAttrs('biceps')} />
        <rect x="115" y="80" width="13" height="30" rx="6" ${partAttrs('biceps')} />

        <!-- Forearms -->
        <rect x="47" y="112" width="11" height="34" rx="5" ${partAttrs('forearms')} />
        <rect x="122" y="112" width="11" height="34" rx="5" ${partAttrs('forearms')} />

        <!-- Core / Abs -->
        <path d="M 73 88 L 107 88 L 104 134 Q 90 140 76 134 Z" ${partAttrs('core')} />

        <!-- Quads -->
        <path d="M 71 138 L 88 140 L 85 198 L 71 198 Z" ${partAttrs('quads')} />
        <path d="M 92 140 L 109 138 L 109 198 L 95 198 Z" ${partAttrs('quads')} />

        <!-- Front Calves / Tibialis -->
        <path d="M 72 204 L 84 204 L 82 254 L 74 254 Z" ${partAttrs('calves')} />
        <path d="M 96 204 L 108 204 L 106 254 L 98 254 Z" ${partAttrs('calves')} />

        <!-- Right Shoulder Joint Marker (viewer's left on Front view) -->
        <circle cx="60" cy="64" r="5" fill="${shCol}" stroke="var(--surface)" stroke-width="1.8" />
        <text x="45" y="54" text-anchor="end" font-size="9" font-weight="800" fill="${shCol}">Ép. D</text>
      </g>

      <!-- ═══ BACK SILHOUETTE (cx=270) ═══ -->
      <g>
        <!-- Head & Neck -->
        <ellipse cx="270" cy="36" rx="12" ry="14" fill="var(--surface-2)" stroke="var(--border-strong)" stroke-width="1.2" />
        <rect x="264" y="49" width="12" height="9" rx="3" fill="var(--surface-2)" />

        <!-- Upper Back / Traps / Rear Delts -->
        <path d="M 252 60 Q 270 53 288 60 L 293 84 L 247 84 Z" ${partAttrs('upper_back')} />

        <!-- Rear Shoulders -->
        <ellipse cx="242" cy="69" rx="10" ry="11" ${partAttrs('shoulders')} />
        <ellipse cx="298" cy="69" rx="10" ry="11" ${partAttrs('shoulders')} />

        <!-- Lats (Dorsaux) -->
        <path d="M 248 85 L 292 85 L 285 122 L 255 122 Z" ${partAttrs('lats')} />

        <!-- Triceps -->
        <rect x="232" y="80" width="13" height="30" rx="6" ${partAttrs('triceps')} />
        <rect x="295" y="80" width="13" height="30" rx="6" ${partAttrs('triceps')} />

        <!-- Forearms (Back) -->
        <rect x="227" y="112" width="11" height="34" rx="5" ${partAttrs('forearms')} />
        <rect x="302" y="112" width="11" height="34" rx="5" ${partAttrs('forearms')} />

        <!-- Glutes (Fessiers) -->
        <path d="M 252 125 L 288 125 L 291 154 Q 270 160 249 154 Z" ${partAttrs('glutes')} />

        <!-- Hamstrings (Ischios) -->
        <path d="M 251 156 L 268 158 L 265 200 L 252 200 Z" ${partAttrs('hamstrings')} />
        <path d="M 272 158 L 289 156 L 288 200 L 275 200 Z" ${partAttrs('hamstrings')} />

        <!-- Calves (Mollets) -->
        <path d="M 252 205 L 265 205 L 263 254 L 254 254 Z" ${partAttrs('calves')} />
        <path d="M 275 205 L 288 205 L 286 254 L 277 254 Z" ${partAttrs('calves')} />

        <!-- L5-S1 Lumbar Joint Marker -->
        <circle cx="270" cy="123" r="5.5" fill="${l5Col}" stroke="var(--surface)" stroke-width="1.8" />
        <text x="312" y="126" text-anchor="start" font-size="9" font-weight="800" fill="${l5Col}">L5-S1</text>

        <!-- Right Shoulder Joint Marker (viewer's right on Back view) -->
        <circle cx="300" cy="64" r="5" fill="${shCol}" stroke="var(--surface)" stroke-width="1.8" />
      </g>
    </svg>
  `;
}

function fmtPerfVal(val, isTimed) {
  if (val === null || val === undefined) return '—';
  const n = Math.round(Number(val) || 0);
  if (isTimed) {
    if (n >= 60) {
      const m = Math.floor(n / 60);
      const r = n % 60;
      return `${m}m${String(r).padStart(2, '0')}`;
    }
    return `${n}s`;
  }
  return `${n} reps`;
}

export function buildPerformanceTestsHtml(summary) {
  const tests = summary?.tests || [];
  if (!tests.length) return '';

  const tierBadge = (tier) => {
    if (tier === 'gold') return '<span class="og-badge og-badge-test-gold">🏆 Or</span>';
    if (tier === 'silver') return '<span class="og-badge og-badge-test-silver">🥈 Argent</span>';
    if (tier === 'bronze') return '<span class="og-badge og-badge-test-bronze">🥉 Bronze</span>';
    if (tier === 'base') return '<span class="og-badge">En cours</span>';
    return '<span class="og-badge">À tester</span>';
  };

  const buildSparkSvg = (pts, strokeCol) => {
    if (!Array.isArray(pts) || pts.length < 2) return '';
    const slice = pts.slice(-10);
    const vals = slice.map((p) => Number(p.value) || 0);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = Math.max(1, maxV - minV);
    const W = 120;
    const H = 26;
    const pad = 4;
    const coords = vals.map((v, i) => {
      const x = pad + (i / (vals.length - 1)) * (W - pad * 2);
      const y = H - pad - ((v - minV) / span) * (H - pad * 2);
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });
    const poly = coords.map((c) => c.join(',')).join(' ');
    const last = coords[coords.length - 1];
    return `
      <svg class="perf-test-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        <polyline fill="none" stroke="${strokeCol}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />
        <circle cx="${last[0]}" cy="${last[1]}" r="2.8" fill="${strokeCol}" />
      </svg>
    `;
  };

  return `
    <div class="perf-tests-grid">
      ${tests.map((t) => {
        const stroke = t.tier === 'gold'
          ? '#eab308'
          : (t.tier === 'silver' ? '#94a3b8' : (t.tier === 'bronze' ? '#f97316' : 'var(--accent)'));
        const deltaStr = t.delta === null
          ? ''
          : (t.delta > 0
              ? ` <span style="color:var(--ok);font-weight:700;">(+${t.isTimed ? `${t.delta}s` : t.delta})</span>`
              : (t.delta < 0
                  ? ` <span style="color:var(--warn);font-weight:700;">(${t.isTimed ? `${t.delta}s` : t.delta})</span>`
                  : ' <span style="color:var(--text-muted);">(=)</span>'));
        const lastLine = t.latest !== null
          ? `Dernier : ${esc(fmtPerfVal(t.latest, t.isTimed))}${deltaStr}`
          : 'Aucun essai enregistré';
        const tierTicks = t.isTimed
          ? `${fmtPerfVal(t.bronze, true)} · ${fmtPerfVal(t.silver, true)} · ${fmtPerfVal(t.gold, true)}+`
          : `${t.bronze} · ${t.silver} · ${t.gold}+`;
        return `
          <button type="button" class="perf-test-tile lvl-${esc(t.tier)}" data-open-perf-exo="${esc(t.id)}">
            <div class="flex-between" style="gap:6px;width:100%;">
              <span style="font-size:12.5px;font-weight:800;color:var(--text);text-align:left;">${esc(t.shortTitle)}</span>
              ${tierBadge(t.tier)}
            </div>
            <div class="perf-test-val tabular">${esc(fmtPerfVal(t.pr, t.isTimed))}</div>
            <div class="og-label-sm" style="text-align:left;">${lastLine}</div>
            ${buildSparkSvg(t.points, stroke)}
            <div class="perf-tier-bar">
              <div class="perf-tier-fill" style="width:${t.progressPct}%;background:${stroke};"></div>
            </div>
            <div class="og-label-sm" style="font-size:10px;text-align:left;width:100%;display:flex;justify-content:space-between;">
              <span>Paliers : ${esc(tierTicks)}</span>
              <span style="color:var(--accent);font-weight:700;">Courbe →</span>
            </div>
          </button>
        `;
      }).join('')}
    </div>
  `;
}
