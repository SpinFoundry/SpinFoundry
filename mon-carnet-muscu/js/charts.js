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
