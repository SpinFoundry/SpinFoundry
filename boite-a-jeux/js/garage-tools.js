/**
 * La Boîte à Jeux — Station de Lavage & Réparation
 * Handcrafted Sago Mini / Bimi Boo Storybook SVG Illustrations:
 *   - Sponge, Bicycle Air Pump, Mechanic Wrench (for dock & live on-vehicle manipulation)
 *   - Horn / Siren / Rocket Launch Finale Badges
 *   - Sunlit Storybook Car Wash & Garage Bay Scenery
 * Zero raw OS emojis — unified bold #3D2616 ink outlines & glossy highlights.
 */

export function renderToolSVG(toolId, className = 'tool-svg') {
  if (toolId === 'sponge') {
    return `
      <svg class="${className}" viewBox="0 0 96 76" aria-hidden="true">
        <!-- Soft drop shadow -->
        <ellipse cx="48" cy="66" rx="34" ry="6" fill="#3D2616" opacity="0.12"/>
        <!-- Soft mint scrubbing pad layer peeking at bottom -->
        <rect x="13" y="34" width="66" height="26" rx="11" fill="#34D399" stroke="#3D2616" stroke-width="4" transform="rotate(-7 46 46)"/>
        <!-- Plump yellow foamy sponge body -->
        <rect x="12" y="18" width="68" height="34" rx="12" fill="#FDE047" stroke="#3D2616" stroke-width="4" transform="rotate(-7 46 35)"/>
        <!-- Glossy highlight -->
        <path d="M22 25 Q42 19 64 21" fill="none" stroke="#FEF9C3" stroke-width="4.5" stroke-linecap="round"/>
        <!-- Cute sponge pores -->
        <g fill="#CA8A04" opacity="0.72" transform="rotate(-7 46 35)">
          <circle cx="27" cy="31" r="3.4"/>
          <circle cx="43" cy="39" r="4"/>
          <circle cx="58" cy="29" r="3"/>
          <circle cx="66" cy="39" r="2.6"/>
          <circle cx="31" cy="43" r="2.5"/>
          <circle cx="51" cy="34" r="2.2"/>
        </g>
        <!-- Glossy white & sky-blue soap foam bubbles clinging to the corner -->
        <circle cx="75" cy="18" r="10.5" fill="#FFFFFF" stroke="#0EA5E9" stroke-width="3"/>
        <path d="M71 14 Q74 11 78 13" fill="none" stroke="#BAE6FD" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="84" cy="30" r="6.5" fill="#FFFFFF" stroke="#38BDF8" stroke-width="2.5"/>
        <circle cx="62" cy="12" r="5.5" fill="#FFFFFF" stroke="#38BDF8" stroke-width="2.4"/>
        <circle cx="17" cy="20" r="5.5" fill="#FFFFFF" stroke="#38BDF8" stroke-width="2.4"/>
      </svg>
    `;
  }

  if (toolId === 'pump') {
    return `
      <svg class="${className}" viewBox="0 0 96 76" aria-hidden="true">
        <ellipse cx="44" cy="68" rx="30" ry="5.5" fill="#3D2616" opacity="0.12"/>
        <!-- Curved flexible air hose + brass nozzle -->
        <path d="M51 56 C70 56 76 42 74 28 C73 21 79 18 84 22" fill="none" stroke="#3D2616" stroke-width="8" stroke-linecap="round"/>
        <path d="M51 56 C70 56 76 42 74 28 C73 21 79 18 84 22" fill="none" stroke="#475569" stroke-width="3.6" stroke-linecap="round"/>
        <rect x="78" y="18" width="12" height="9" rx="3" fill="#FACC15" stroke="#3D2616" stroke-width="3" transform="rotate(28 84 22)"/>
        <!-- Piston rod + red T-handle -->
        <rect x="37" y="12" width="10" height="22" rx="3" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
        <rect x="20" y="6" width="44" height="12" rx="6" fill="#F25C43" stroke="#3D2616" stroke-width="4"/>
        <line x1="27" y1="10" x2="57" y2="10" stroke="#FCA5A5" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Main bright red/amber pump cylinder -->
        <rect x="30" y="26" width="24" height="36" rx="7" fill="#EF4444" stroke="#3D2616" stroke-width="4"/>
        <rect x="34" y="30" width="6" height="26" rx="3" fill="#FCA5A5" opacity="0.65"/>
        <!-- Pressure gauge dial on pump body -->
        <circle cx="42" cy="43" r="6.5" fill="#FEF9C3" stroke="#3D2616" stroke-width="2.6"/>
        <line x1="42" y1="43" x2="46" y2="39.5" stroke="#EF4444" stroke-width="2.2" stroke-linecap="round"/>
        <!-- Sturdy yellow foot base -->
        <rect x="18" y="57" width="48" height="11" rx="5.5" fill="#FACC15" stroke="#3D2616" stroke-width="4"/>
      </svg>
    `;
  }

  // Mechanic wrench
  return `
    <svg class="${className}" viewBox="0 0 96 76" aria-hidden="true">
      <ellipse cx="48" cy="66" rx="32" ry="5.5" fill="#3D2616" opacity="0.12"/>
      <g transform="rotate(-24 48 38)">
        <!-- Metallic wrench shaft -->
        <rect x="28" y="31" width="54" height="15" rx="7.5" fill="#CBD5E1" stroke="#3D2616" stroke-width="4"/>
        <!-- Chunky blue ergonomic rubber grip -->
        <rect x="46" y="29" width="36" height="19" rx="9.5" fill="#0EA5E9" stroke="#3D2616" stroke-width="4"/>
        <line x1="54" y1="34" x2="74" y2="34" stroke="#BAE6FD" stroke-width="3" stroke-linecap="round"/>
        <circle cx="74" cy="38.5" r="3" fill="#E0F2FE" stroke="#3D2616" stroke-width="2"/>
        <!-- Bold open C-jaw head -->
        <path d="M36 24 C22 14 8 22 9 38 C10 54 24 60 36 52 L39 46 L23 46 L18 38 L23 30 L39 30 Z"
              fill="#E2E8F0" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>
        <path d="M22 25 Q15 28 14 35" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      </g>
    </svg>
  `;
}

/**
 * Live attached Bicycle Pump SVG placed beside the flat tire when Pump is active.
 * The `.pump-plunger` group translates down/up physically on every pump stroke!
 */
export function renderLivePumpSVG() {
  return `
    <svg class="live-pump-svg" viewBox="0 0 110 118" aria-hidden="true">
      <!-- Flexible hose curving toward the tire -->
      <path class="pump-hose" d="M62 94 C86 94 94 78 104 72" fill="none" stroke="#3D2616" stroke-width="8" stroke-linecap="round"/>
      <path d="M62 94 C86 94 94 78 104 72" fill="none" stroke="#475569" stroke-width="3.6" stroke-linecap="round"/>
      <!-- Animated air puff cloud at nozzle -->
      <g class="pump-air-puff">
        <circle cx="102" cy="64" r="7" fill="#FFFFFF" stroke="#38BDF8" stroke-width="2.5"/>
        <circle cx="96" cy="54" r="4.5" fill="#E0F2FE" stroke="#38BDF8" stroke-width="2"/>
      </g>
      <!-- Moving plunger handle group -->
      <g class="pump-plunger">
        <rect x="40" y="18" width="12" height="36" rx="4" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.8"/>
        <rect x="18" y="8" width="56" height="16" rx="8" fill="#F25C43" stroke="#3D2616" stroke-width="4.2"/>
        <line x1="27" y1="13" x2="65" y2="13" stroke="#FCA5A5" stroke-width="3" stroke-linecap="round"/>
      </g>
      <!-- Downward bounce cue arrow above handle (crisp outlined pill contrast on any chassis!) -->
      <g class="pump-down-arrow">
        <path d="M46 -3 L46 6 M39 1 L46 7 L53 1" fill="none" stroke="#3D2616" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M46 -3 L46 6 M39 1 L46 7 L53 1" fill="none" stroke="#FDE047" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <!-- Main pump cylinder -->
      <rect x="32" y="42" width="28" height="54" rx="8" fill="#EF4444" stroke="#3D2616" stroke-width="4.2"/>
      <rect x="37" y="48" width="6" height="40" rx="3" fill="#FCA5A5" opacity="0.65"/>
      <!-- Dial gauge -->
      <circle cx="46" cy="66" r="8" fill="#FEF9C3" stroke="#3D2616" stroke-width="2.8"/>
      <line class="pump-gauge-needle" x1="46" y1="66" x2="42" y2="61" stroke="#EF4444" stroke-width="2.4" stroke-linecap="round"/>
      <!-- Foot base -->
      <rect x="16" y="92" width="60" height="14" rx="7" fill="#FACC15" stroke="#3D2616" stroke-width="4.2"/>
    </svg>
  `;
}

/**
 * Live attached Wrench SVG gripping the loose bolt when Wrench is active.
 * Pivots right around the bolt center (22, 32) on every twist/turn!
 */
export function renderLiveWrenchSVG() {
  return `
    <svg class="live-wrench-svg" viewBox="0 0 118 64" aria-hidden="true">
      <g class="live-wrench-body">
        <rect x="30" y="24" width="76" height="16" rx="8" fill="#CBD5E1" stroke="#3D2616" stroke-width="4"/>
        <rect x="56" y="22" width="52" height="20" rx="10" fill="#0EA5E9" stroke="#3D2616" stroke-width="4"/>
        <line x1="66" y1="27" x2="96" y2="27" stroke="#BAE6FD" stroke-width="3" stroke-linecap="round"/>
        <circle cx="98" cy="32" r="3.4" fill="#E0F2FE" stroke="#3D2616" stroke-width="2.2"/>
        <!-- C-jaw gripping the bolt at (22, 32) -->
        <path d="M40 16 C24 4 6 14 7 32 C8 50 26 58 40 48 L43 41 L24 41 L18 32 L24 23 L43 23 Z"
              fill="#E2E8F0" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>
        <path d="M24 16 Q16 19 14 27" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      </g>
    </svg>
  `;
}

/**
 * Illustrated Finale Horn Button Icon per Vehicle (zero system emojis!)
 */
export function renderHornIconSVG(vehicleId) {
  if (vehicleId === 'firetruck' || vehicleId === 'ambulance' || vehicleId === 'police') {
    const domeColor = vehicleId === 'police' ? '#2563EB' : '#38BDF8';
    const baseColor = vehicleId === 'police' ? '#1E3A8A' : '#EF4444';
    return `
      <svg class="horn-svg" viewBox="0 0 56 56" aria-hidden="true">
        <line x1="28" y1="6" x2="28" y2="14" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
        <line x1="11" y1="13" x2="17" y2="19" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
        <line x1="45" y1="13" x2="39" y2="19" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M15 39 C15 21 41 21 41 39 Z" fill="${domeColor}" stroke="#3D2616" stroke-width="3.8"/>
        ${vehicleId === 'police' ? '<path d="M15 39 C15 21 28 21 28 39 Z" fill="#EF4444" stroke="#3D2616" stroke-width="3.4"/>' : ''}
        <path d="M22 35 Q23 26 29 25" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
        <rect x="10" y="38" width="36" height="10" rx="5" fill="${baseColor}" stroke="#3D2616" stroke-width="3.8"/>
      </svg>
    `;
  }
  if (vehicleId === 'boat') {
    // Anchor / ship foghorn badge!
    return `
      <svg class="horn-svg" viewBox="0 0 56 56" aria-hidden="true">
        <path d="M10 35 L32 22 L34 44 L10 39 Z" fill="#0284C7" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
        <ellipse cx="34" cy="33" rx="5" ry="12" fill="#38BDF8" stroke="#3D2616" stroke-width="3.4"/>
        <path d="M43 22 Q50 33 43 44 M49 17 Q57 33 49 49" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
      </svg>
    `;
  }
  if (vehicleId === 'moto') {
    // Sporty lightning/revving wheel badge!
    return `
      <svg class="horn-svg" viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="24" cy="30" r="16" fill="#334155" stroke="#3D2616" stroke-width="3.6"/>
        <circle cx="24" cy="30" r="7.5" fill="#FDE047" stroke="#3D2616" stroke-width="3"/>
        <path d="M42 20 L52 18 M44 30 L54 30 M42 40 L52 42" stroke="#3D2616" stroke-width="3.5" stroke-linecap="round"/>
      </svg>
    `;
  }
  if (vehicleId === 'train') {
    // Cheerful steam-whistle chimney puff icon!
    return `
      <svg class="horn-svg" viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="24" cy="14" r="7" fill="#FFFFFF" stroke="#3D2616" stroke-width="2.8"/>
        <circle cx="36" cy="12" r="5.5" fill="#FFFFFF" stroke="#3D2616" stroke-width="2.6"/>
        <path d="M18 46 L14 24 L36 24 L32 46 Z" fill="#334155" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
        <rect x="11" y="20" width="28" height="8" rx="4" fill="#FACC15" stroke="#3D2616" stroke-width="3.2"/>
        <path d="M41 26 Q48 33 41 40 M46 21 Q55 33 46 45" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
      </svg>
    `;
  }
  if (vehicleId === 'excavator' || vehicleId === 'dumptruck' || vehicleId === 'mixer' || vehicleId === 'towtruck' || vehicleId === 'garbagetruck' || vehicleId === 'backhoe') {
    // Bright construction amber beacon badge!
    return `
      <svg class="horn-svg" viewBox="0 0 56 56" aria-hidden="true">
        <line x1="28" y1="6" x2="28" y2="14" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
        <line x1="11" y1="13" x2="17" y2="19" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
        <line x1="45" y1="13" x2="39" y2="19" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M15 39 C15 21 41 21 41 39 Z" fill="#F97316" stroke="#3D2616" stroke-width="3.8"/>
        <path d="M22 35 Q23 26 29 25" fill="none" stroke="#FEF08A" stroke-width="3" stroke-linecap="round"/>
        <rect x="10" y="38" width="36" height="10" rx="5" fill="#FACC15" stroke="#3D2616" stroke-width="3.8"/>
      </svg>
    `;
  }
  if (vehicleId === 'rocket') {
    return `
      <svg class="horn-svg" viewBox="0 0 64 56" aria-hidden="true">
        <!-- Sound/launch shockwaves so the Horn affordance matches all vehicles visually! -->
        <path d="M51 16 Q57 22 55 30 M56 12 Q64 20 61 32" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M12 42 L5 49 L16 46 Z" fill="#F97316" stroke="#3D2616" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M18 33 L10 37 L14 27 Z" fill="#EF4444" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
        <path d="M26 41 L22 48 L32 43 Z" fill="#EF4444" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
        <path d="M15 36 Q21 13 44 9 Q41 31 20 40 Z" fill="#FFFFFF" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M33 12 Q39 10 44 9 Q43 14 40 20 Z" fill="#EF4444" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="27" cy="26" r="5" fill="#38BDF8" stroke="#3D2616" stroke-width="2.8"/>
      </svg>
    `;
  }
  // Classic brass bulb horn for tractor!
  return `
    <svg class="horn-svg" viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="15" cy="31" r="10" fill="#EF4444" stroke="#3D2616" stroke-width="3.6"/>
      <path d="M23 28 L44 16 L46 44 L23 34 Z" fill="#FACC15" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
      <ellipse cx="45" cy="30" rx="5" ry="14" fill="#F59E0B" stroke="#3D2616" stroke-width="3.4"/>
      <path d="M51 23 L54 20 M52 30 L55 30 M51 37 L54 40" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
    </svg>
  `;
}

/**
 * Tiny Clean Silhouette Badges for the 3-Vehicle Queue Indicator in Top-Right HUD
 */
export function renderProgressStarSVG() {
  return `
    <svg class="gp-star-svg" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M18 3.5 L22.2 12.2 L31.8 13.5 L24.8 20.2 L26.5 29.8 L18 25.2 L9.5 29.8 L11.2 20.2 L4.2 13.5 L13.8 12.2 Z"
            stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
    </svg>
  `;
}

export function renderMiniVehicleIcon(vehicleId, palette = null) {
  if (vehicleId === 'firetruck') {
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><rect x="3" y="6" width="20" height="11" rx="3" fill="#EF4444" stroke="#3D2616" stroke-width="2"/><path d="M22 5 L30 5 L33 12 L33 17 L22 17 Z" fill="#F25C43" stroke="#3D2616" stroke-width="2" stroke-linejoin="round"/><circle cx="10" cy="18" r="3" fill="#334155"/><circle cx="27" cy="18" r="3" fill="#334155"/></svg>`;
  }
  if (vehicleId === 'tractor') {
    const body = (palette && palette.primary) || '#22C55E';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><rect x="8" y="4" width="11" height="8" rx="2" fill="#BAE6FD" stroke="#3D2616" stroke-width="2"/><path d="M6 11 L30 10 L31 17 L6 17 Z" fill="${body}" stroke="#3D2616" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="16" r="4.5" fill="#334155"/><circle cx="27" cy="17.5" r="2.8" fill="#334155"/></svg>`;
  }
  if (vehicleId === 'rocket') {
    const body = (palette && palette.body) || '#FFFFFF';
    const nose = (palette && palette.nose) || '#EF4444';
    const band = (palette && palette.band) || '#38BDF8';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><path d="M10 7 L6 2 L15 6 Z M10 15 L6 20 L15 16 Z" fill="${nose}" stroke="#3D2616" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 11 Q19 3 32 11 Q19 19 7 11 Z" fill="${body}" stroke="#3D2616" stroke-width="2" stroke-linejoin="round"/><path d="M25 7.5 Q29 9 32 11 Q29 13 25 14.5 Z" fill="${nose}"/><circle cx="18" cy="11" r="2.8" fill="${band}" stroke="#3D2616" stroke-width="1.4"/></svg>`;
  }
  if (vehicleId === 'boat') {
    const hull = (palette && palette.primary) || '#0284C7';
    const keel = (palette && palette.keel) || '#EF4444';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><rect x="11" y="4" width="5" height="6" rx="1.5" fill="${keel}" stroke="#3D2616" stroke-width="1.8"/><rect x="10" y="8" width="14" height="6" rx="2" fill="#FFFFFF" stroke="#3D2616" stroke-width="1.8"/><path d="M4 13 L32 13 L28 19 L8 19 Z" fill="${hull}" stroke="#3D2616" stroke-width="2" stroke-linejoin="round"/></svg>`;
  }
  if (vehicleId === 'moto') {
    const body = (palette && palette.primary) || '#F97316';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><path d="M9 12 L24 10 L28 6 L29 14 L10 16 Z" fill="${body}" stroke="#3D2616" stroke-width="2" stroke-linejoin="round"/><circle cx="10" cy="16.5" r="3.8" fill="#334155" stroke="#3D2616" stroke-width="1.4"/><circle cx="27" cy="16.5" r="3.8" fill="#334155" stroke="#3D2616" stroke-width="1.4"/></svg>`;
  }
  if (vehicleId === 'ambulance') {
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><path d="M4 6 L28 6 L33 12 L33 17 L4 17 Z" fill="#FFFFFF" stroke="#3D2616" stroke-width="2" stroke-linejoin="round"/><path d="M12 8.5 H16 V10.5 H18 V14 H16 V16 H12 V14 H10 V10.5 H12 Z" fill="#EF4444"/><circle cx="10" cy="18" r="2.8" fill="#334155"/><circle cx="27" cy="18" r="2.8" fill="#334155"/></svg>`;
  }
  if (vehicleId === 'car') {
    const body = (palette && palette.primary) || '#38BDF8';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><path d="M4 13 L8 12 L12 6 L24 6 L28 12 L32 13 L32 17 L4 17 Z" fill="${body}" stroke="#3D2616" stroke-width="2" stroke-linejoin="round"/><rect x="13" y="8" width="10" height="4" rx="1" fill="#E0F2FE"/><circle cx="10" cy="18" r="2.8" fill="#334155"/><circle cx="26" cy="18" r="2.8" fill="#334155"/></svg>`;
  }
  if (vehicleId === 'excavator') {
    const body = (palette && palette.primary) || '#FACC15';
    const arm = (palette && palette.arm) || '#F59E0B';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><path d="M21 12 L26 4 L32 11 L29 13 L26 8 L23 13 Z" fill="${arm}" stroke="#3D2616" stroke-width="1.7" stroke-linejoin="round"/><path d="M29 11 L34 11 L33 16 L28 15 Z" fill="#64748B" stroke="#3D2616" stroke-width="1.6" stroke-linejoin="round"/><rect x="4" y="10" width="10" height="7" rx="2" fill="${body}" stroke="#3D2616" stroke-width="1.8"/><path d="M13 6 L21 6 L23 17 L13 17 Z" fill="${body}" stroke="#3D2616" stroke-width="1.8" stroke-linejoin="round"/><rect x="15" y="8" width="5" height="4.5" rx="1" fill="#E0F2FE"/><circle cx="9" cy="18" r="2.8" fill="#334155"/><circle cx="20" cy="18" r="2.8" fill="#334155"/></svg>`;
  }
  if (vehicleId === 'dumptruck') {
    const bed = (palette && palette.primary) || '#FBBF24';
    const cab = (palette && palette.cab) || '#F59E0B';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><path d="M3 6 L22 6 L20 14 L5 14 Z" fill="${bed}" stroke="#3D2616" stroke-width="1.9" stroke-linejoin="round"/><rect x="4" y="13" width="18" height="4" rx="1" fill="#475569" stroke="#3D2616" stroke-width="1.6"/><path d="M21 7 L30 7 L33 12 L33 17 L21 17 Z" fill="${cab}" stroke="#3D2616" stroke-width="1.9" stroke-linejoin="round"/><rect x="24" y="9" width="6" height="3.5" rx="1" fill="#E0F2FE"/><circle cx="10" cy="18" r="2.8" fill="#334155"/><circle cx="27" cy="18" r="2.8" fill="#334155"/></svg>`;
  }
  if (vehicleId === 'mixer') {
    const cab = (palette && palette.primary) || '#FACC15';
    const drum = (palette && palette.drum) || '#FFFFFF';
    const stripe = (palette && palette.stripe) || '#F97316';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><ellipse cx="14" cy="11" rx="8.5" ry="5.5" fill="${drum}" stroke="#3D2616" stroke-width="1.9"/><line x1="12" y1="6.5" x2="10" y2="15.5" stroke="${stripe}" stroke-width="2.4"/><line x1="17" y1="6.5" x2="15" y2="15.5" stroke="${stripe}" stroke-width="2.4"/><rect x="4" y="14" width="18" height="3" fill="#475569" stroke="#3D2616" stroke-width="1.5"/><path d="M22 7 L30 7 L33 12 L33 17 L22 17 Z" fill="${cab}" stroke="#3D2616" stroke-width="1.9" stroke-linejoin="round"/><rect x="24.5" y="9" width="5.5" height="3.5" rx="1" fill="#E0F2FE"/><circle cx="10" cy="18" r="2.8" fill="#334155"/><circle cx="27" cy="18" r="2.8" fill="#334155"/></svg>`;
  }
  if (vehicleId === 'towtruck') {
    const bed = (palette && palette.primary) || '#FACC15';
    const cab = (palette && palette.cab) || '#F59E0B';
    const boom = (palette && palette.boom) || '#EF4444';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><line x1="7" y1="6" x2="7" y2="12" stroke="#3D2616" stroke-width="1.6" stroke-linecap="round"/><path d="M19 14 L8 5 L6 7 L17 15 Z" fill="${boom}" stroke="#3D2616" stroke-width="1.6" stroke-linejoin="round"/><rect x="4" y="13" width="18" height="4.5" rx="1.2" fill="${bed}" stroke="#3D2616" stroke-width="1.7"/><path d="M21 7 L30 7 L33 12 L33 17 L21 17 Z" fill="${cab}" stroke="#3D2616" stroke-width="1.9" stroke-linejoin="round"/><rect x="24" y="9" width="6" height="3.5" rx="1" fill="#E0F2FE"/><circle cx="10" cy="18" r="2.8" fill="#334155"/><circle cx="27" cy="18" r="2.8" fill="#334155"/></svg>`;
  }
  if (vehicleId === 'garbagetruck') {
    const body = (palette && palette.primary) || '#22C55E';
    const cab = (palette && palette.cab) || '#4ADE80';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><path d="M5 10 L9 6 L22 6 L22 17 L5 17 Z" fill="${body}" stroke="#3D2616" stroke-width="1.9" stroke-linejoin="round"/><path d="M22 7 L30 7 L33 12 L33 17 L22 17 Z" fill="${cab}" stroke="#3D2616" stroke-width="1.9" stroke-linejoin="round"/><rect x="24.5" y="9" width="5.5" height="3.5" rx="1" fill="#E0F2FE"/><circle cx="11" cy="18" r="2.8" fill="#334155"/><circle cx="27" cy="18" r="2.8" fill="#334155"/></svg>`;
  }
  if (vehicleId === 'train') {
    const body = (palette && palette.primary) || '#EF4444';
    const trim = (palette && palette.trim) || '#FACC15';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><rect x="24" y="4" width="4.5" height="6" rx="1" fill="#334155" stroke="#3D2616" stroke-width="1.6"/><rect x="5" y="5" width="11" height="12" rx="1.8" fill="${body}" stroke="#3D2616" stroke-width="1.9"/><rect x="7.5" y="7.5" width="6" height="4" rx="1" fill="#E0F2FE"/><rect x="15" y="9" width="15" height="8" rx="2" fill="${body}" stroke="#3D2616" stroke-width="1.9"/><path d="M30 13 L34 17 L29 17 Z" fill="${trim}" stroke="#3D2616" stroke-width="1.5" stroke-linejoin="round"/><circle cx="10.5" cy="17.5" r="3.2" fill="#334155"/><circle cx="19" cy="18" r="2.6" fill="#334155"/><circle cx="26.5" cy="18" r="2.5" fill="#334155"/></svg>`;
  }
  if (vehicleId === 'backhoe') {
    const body = (palette && palette.primary) || '#FACC15';
    const arm = (palette && palette.arm) || '#475569';
    return `<svg viewBox="0 0 36 22" aria-hidden="true"><path d="M11 13 L7 5 L3 11 L5 13 L7 9 L9 14 Z" fill="${arm}" stroke="#3D2616" stroke-width="1.5" stroke-linejoin="round"/><path d="M27 12 L33 11 L32 17 L27 17 Z" fill="${body}" stroke="#3D2616" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 6 L20 6 L22 17 L12 17 Z" fill="${body}" stroke="#3D2616" stroke-width="1.8" stroke-linejoin="round"/><rect x="14" y="8" width="5.5" height="4.5" rx="1" fill="#E0F2FE"/><rect x="20" y="11" width="8" height="6" rx="1.5" fill="${body}" stroke="#3D2616" stroke-width="1.7"/><circle cx="15" cy="17.5" r="3.4" fill="#334155"/><circle cx="25.5" cy="18.2" r="2.4" fill="#334155"/></svg>`;
  }
  // Police car
  return `<svg viewBox="0 0 36 22" aria-hidden="true"><rect x="14" y="4" width="8" height="3" rx="1" fill="#EF4444"/><rect x="18" y="4" width="4" height="3" rx="1" fill="#2563EB"/><path d="M4 13 L8 12 L12 6.5 L24 6.5 L28 12 L32 13 L32 17 L4 17 Z" fill="#1E3A8A" stroke="#3D2616" stroke-width="2" stroke-linejoin="round"/><rect x="12" y="10" width="12" height="7" fill="#FFFFFF"/><circle cx="10" cy="18" r="2.8" fill="#334155"/><circle cx="26" cy="18" r="2.8" fill="#334155"/></svg>`;
}

/**
 * Funny Sleepy-Happy Mechanic Milo waving goodbye for the Garage Closing Screen!
 * Wearing a cute cozy blue nightcap with golden star pom-pom & floating Zzz bubbles.
 */
export function renderGoodbyeMiloSVG() {
  return `
    <svg class="goodbye-milo-svg" viewBox="0 0 180 156" aria-hidden="true">
      <!-- Twinkling bedtime stars & smiling crescent moon -->
      <path d="M18 32 A16 16 0 1 0 36 52 A12 12 0 1 1 18 32 Z" fill="#FDE047" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
      <text x="148" y="34" font-size="20" fill="#FACC15" stroke="#3D2616" stroke-width="0.9">✦</text>
      <text x="158" y="60" font-size="14" fill="#38BDF8">✦</text>

      <!-- Floating playful Zzz -->
      <g class="goodbye-zzz" font-weight="900" fill="#38BDF8" stroke="#3D2616" stroke-width="1.2">
        <text x="128" y="54" font-size="18">Z</text>
        <text x="142" y="42" font-size="22">z</text>
        <text x="155" y="30" font-size="16">z</text>
      </g>

      <!-- Ears -->
      <circle cx="56" cy="54" r="16" fill="#C4824E" stroke="#3D2616" stroke-width="4"/>
      <circle cx="56" cy="54" r="7.5" fill="#F4B6A1"/>
      <circle cx="120" cy="54" r="16" fill="#C4824E" stroke="#3D2616" stroke-width="4"/>
      <circle cx="120" cy="54" r="7.5" fill="#F4B6A1"/>

      <!-- Cozy bear head -->
      <ellipse cx="88" cy="86" rx="44" ry="40" fill="#D9945E" stroke="#3D2616" stroke-width="4.2"/>

      <!-- Cute cozy blue polka-dot nightcap with golden pom-pom! -->
      <path d="M50 64 Q76 16 124 44 Q142 54 148 70 Q122 54 114 60 Q92 50 50 64 Z"
            fill="#0EA5E9" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>
      <rect x="47" y="56" width="80" height="14" rx="7" fill="#FFFFFF" stroke="#3D2616" stroke-width="3.6" transform="rotate(-6 87 63)"/>
      <circle cx="149" cy="73" r="9.5" fill="#FDE047" stroke="#3D2616" stroke-width="3.4"/>
      <circle cx="88" cy="40" r="4" fill="#BAE6FD"/>
      <circle cx="112" cy="46" r="3.5" fill="#BAE6FD"/>

      <!-- Rosy cheeks & proud happy squinted eyes! -->
      <ellipse cx="60" cy="94" rx="9" ry="5.5" fill="#FDA4AF" opacity="0.82"/>
      <ellipse cx="116" cy="94" rx="9" ry="5.5" fill="#FDA4AF" opacity="0.82"/>
      <path d="M62 84 Q70 73 78 84" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M98 84 Q106 73 114 84" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>

      <!-- Snout & beaming grin -->
      <ellipse cx="88" cy="98" rx="19" ry="14" fill="#FDE6C4"/>
      <ellipse cx="88" cy="92" rx="6.5" ry="4.5" fill="#3D2616"/>
      <path d="M77 101 Q88 113 99 101 Z" fill="#F87171" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>

      <!-- Waving left paw (animates goodbye!) -->
      <g class="goodbye-wave-paw">
        <ellipse cx="36" cy="98" rx="13" ry="11" fill="#D9945E" stroke="#3D2616" stroke-width="3.8"/>
        <circle cx="32" cy="96" r="3.5" fill="#F4B6A1"/>
      </g>
      <!-- Right paw hugging a tiny clean sponge! -->
      <g transform="translate(118, 102)">
        <rect x="6" y="4" width="26" height="16" rx="6" fill="#FDE047" stroke="#3D2616" stroke-width="3" transform="rotate(14 19 12)"/>
        <ellipse cx="10" cy="14" rx="12" ry="10" fill="#D9945E" stroke="#3D2616" stroke-width="3.8"/>
      </g>

      <!-- Red mechanic bow-tie -->
      <path d="M74 126 L88 131 L74 136 Z M102 126 L88 131 L102 136 Z" fill="#EF4444" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="88" cy="131" r="4.5" fill="#FACC15" stroke="#3D2616" stroke-width="2.5"/>
    </svg>
  `;
}

/**
 * Hilarious Storybook Illustration for the Adult-Triggered "Pause Pipi du Garagiste" Screen!
 * Mechanic Bear Milo doing a comical crossed-legs "envie pressante" dance clutching a toilet paper
 * roll right next to a wooden WC cabin door in front of the closed striped garage shutter.
 */
export function renderPipiMiloSVG() {
  return `
    <svg class="pipi-milo-svg" viewBox="0 0 264 206" aria-hidden="true">
      <!-- Soft sunlit floor shadow -->
      <ellipse cx="132" cy="192" rx="112" ry="11" fill="#3D2616" opacity="0.14"/>

      <!-- Left Background: Half-lowered corrugated garage shutter + swinging FERMÉ sign -->
      <g>
        <rect x="14" y="20" width="120" height="166" rx="14" fill="#E2E8F0" stroke="#3D2616" stroke-width="4"/>
        <line x1="20" y1="46" x2="128" y2="46" stroke="#94A3B8" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="20" y1="68" x2="128" y2="68" stroke="#94A3B8" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="20" y1="90" x2="128" y2="90" stroke="#94A3B8" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="20" y1="112" x2="128" y2="112" stroke="#94A3B8" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="20" y1="134" x2="128" y2="134" stroke="#94A3B8" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="20" y1="156" x2="128" y2="156" stroke="#94A3B8" stroke-width="3.2" stroke-linecap="round"/>
        <!-- Striped red/white mini garage awning bar -->
        <rect x="10" y="14" width="128" height="16" rx="8" fill="#EF4444" stroke="#3D2616" stroke-width="3.8"/>
        <rect x="34" y="16" width="22" height="12" fill="#FFFDF7"/>
        <rect x="82" y="16" width="22" height="12" fill="#FFFDF7"/>

        <!-- Swinging red FERMÉ hanging door sign (100% clear of Milo's ear!) -->
        <g class="pipi-sign-swing" style="transform-origin: 42px 34px;">
          <line x1="22" y1="54" x2="42" y2="34" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
          <line x1="62" y1="54" x2="42" y2="34" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="42" cy="34" r="3.2" fill="#FACC15" stroke="#3D2616" stroke-width="2"/>
          <rect x="10" y="52" width="64" height="26" rx="8" fill="#EF4444" stroke="#3D2616" stroke-width="3.5" transform="rotate(-7 42 65)"/>
          <text x="42" y="69" text-anchor="middle" font-size="12.5" font-weight="900" fill="#FFFFFF" letter-spacing="0.5" transform="rotate(-7 42 65)">FERMÉ</text>
        </g>
      </g>

      <!-- Right: Charming wooden WC cabin door with heart cutout & bright WC plaque -->
      <g class="pipi-wc-door" style="transform-origin: 204px 186px;">
        <rect x="156" y="24" width="94" height="164" rx="14" fill="#E8C28C" stroke="#3D2616" stroke-width="4.2"/>
        <!-- Wood plank grain lines -->
        <line x1="186" y1="28" x2="186" y2="184" stroke="#C5965C" stroke-width="2.6"/>
        <line x1="218" y1="28" x2="218" y2="184" stroke="#C5965C" stroke-width="2.6"/>
        <!-- Cute storybook heart cutout window -->
        <path d="M203 64 C203 58 194 54 190 60 C186 66 194 74 203 80 C212 74 220 66 216 60 C212 54 203 58 203 64 Z"
              fill="#38BDF8" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
        <!-- Bright WC sign plaque -->
        <rect x="176" y="92" width="54" height="28" rx="9" fill="#FFFDF7" stroke="#3D2616" stroke-width="3.4"/>
        <text x="203" y="111" text-anchor="middle" font-size="15.5" font-weight="900" fill="#0284C7">WC</text>
        <!-- Brass doorknob -->
        <circle cx="171" cy="134" r="6.5" fill="#FACC15" stroke="#3D2616" stroke-width="3"/>
        <circle cx="169.5" cy="132.5" r="2" fill="#FEF9C3"/>
        <!-- Funny floating musical notes (whistling!) -->
        <g class="pipi-notes" font-weight="900" fill="#0EA5E9" stroke="#3D2616" stroke-width="1">
          <text x="228" y="34" font-size="18">♪</text>
          <text x="242" y="50" font-size="15" fill="#F59E0B">♫</text>
        </g>
      </g>

      <!-- Center Hero: Mechanic Bear Milo doing the hilarious crossed-legs potty wiggle with toilet paper! -->
      <g class="pipi-milo-dance" style="transform-origin: 112px 186px;">
        <!-- Comical animated blue sweat drops flying off Milo's cap! -->
        <g class="pipi-sweat-drops">
          <path d="M68 28 Q60 38 68 42 Q76 38 68 28 Z" fill="#38BDF8" stroke="#3D2616" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M156 54 Q164 64 156 68 Q148 64 156 54 Z" fill="#38BDF8" stroke="#3D2616" stroke-width="2.5" stroke-linejoin="round"/>
        </g>

        <!-- Crossed little mechanic boots & legs ("ça presse !!") -->
        <g>
          <!-- Back leg crossing right -->
          <path d="M100 156 Q116 170 124 184" fill="none" stroke="#3D2616" stroke-width="16" stroke-linecap="round"/>
          <path d="M100 156 Q116 170 124 184" fill="none" stroke="#1D4ED8" stroke-width="9" stroke-linecap="round"/>
          <!-- Front leg crossing left -->
          <path d="M122 156 Q106 170 98 184" fill="none" stroke="#3D2616" stroke-width="16" stroke-linecap="round"/>
          <path d="M122 156 Q106 170 98 184" fill="none" stroke="#2563EB" stroke-width="9" stroke-linecap="round"/>
          <!-- Chunky brown work boots -->
          <ellipse cx="95" cy="186" rx="13" ry="7.5" fill="#78350F" stroke="#3D2616" stroke-width="3.5"/>
          <ellipse cx="127" cy="186" rx="13" ry="7.5" fill="#78350F" stroke="#3D2616" stroke-width="3.5"/>
        </g>

        <!-- Mechanic body & blue overalls -->
        <ellipse cx="111" cy="138" rx="30" ry="30" fill="#D9945E" stroke="#3D2616" stroke-width="4"/>
        <path d="M84 134 L138 134 Q140 166 111 168 Q82 166 84 134 Z" fill="#2563EB" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
        <!-- Overall straps & golden buttons -->
        <rect x="92" y="114" width="9" height="24" rx="4" fill="#2563EB" stroke="#3D2616" stroke-width="3"/>
        <rect x="121" y="114" width="9" height="24" rx="4" fill="#2563EB" stroke="#3D2616" stroke-width="3"/>
        <circle cx="96.5" cy="136" r="3.4" fill="#FACC15" stroke="#3D2616" stroke-width="2"/>
        <circle cx="125.5" cy="136" r="3.4" fill="#FACC15" stroke="#3D2616" stroke-width="2"/>
        <!-- Front overall pocket with tiny wrench peeking out -->
        <rect x="101" y="144" width="20" height="14" rx="5" fill="#1D4ED8" stroke="#3D2616" stroke-width="2.6"/>

        <!-- Left paw raised "Attends 1 seconde !" -->
        <ellipse cx="77" cy="126" rx="12" ry="10" fill="#D9945E" stroke="#3D2616" stroke-width="3.8" transform="rotate(-24 77 126)"/>

        <!-- Right paw clutching a big chunky cartoon TOILET PAPER ROLL with flapping ribbon! -->
        <g transform="translate(132, 108)">
          <!-- Flapping white paper ribbon tail -->
          <path class="pipi-tp-tail" d="M24 22 Q36 30 30 48 L12 46 Q18 32 10 22 Z" fill="#FFFFFF" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
          <line x1="15" y1="35" x2="29" y2="37" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="3 3"/>
          <!-- Toilet paper cylinder -->
          <rect x="2" y="2" width="26" height="24" rx="5" fill="#FFFFFF" stroke="#3D2616" stroke-width="3.4"/>
          <ellipse cx="15" cy="4" rx="13" ry="5" fill="#F8FAFC" stroke="#3D2616" stroke-width="3"/>
          <ellipse cx="15" cy="4" rx="5" ry="2.2" fill="#CBD5E1" stroke="#3D2616" stroke-width="2"/>
          <!-- Bear paw hugging the roll -->
          <ellipse cx="6" cy="20" rx="11" ry="9" fill="#D9945E" stroke="#3D2616" stroke-width="3.6"/>
        </g>

        <!-- Bear ears -->
        <circle cx="81" cy="56" r="13.5" fill="#C4824E" stroke="#3D2616" stroke-width="3.8"/>
        <circle cx="81" cy="56" r="6" fill="#F4B6A1"/>
        <circle cx="141" cy="56" r="13.5" fill="#C4824E" stroke="#3D2616" stroke-width="3.8"/>
        <circle cx="141" cy="56" r="6" fill="#F4B6A1"/>

        <!-- Bear head -->
        <ellipse cx="111" cy="82" rx="36" ry="33" fill="#D9945E" stroke="#3D2616" stroke-width="4"/>

        <!-- Blue mechanic cap tilted comically! -->
        <g transform="rotate(-8 111 54)">
          <path d="M80 58 C82 32 140 32 142 58 Z" fill="#0EA5E9" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
          <path d="M76 58 Q112 52 152 60 Q146 66 112 63 Q82 62 76 58 Z" fill="#0369A1" stroke="#3D2616" stroke-width="3.4" stroke-linejoin="round"/>
          <circle cx="111" cy="46" r="6.5" fill="#FDE047" stroke="#3D2616" stroke-width="2.4"/>
        </g>

        <!-- Rosy embarrassed cheeks -->
        <ellipse cx="86" cy="89" rx="8" ry="5" fill="#FB7185" opacity="0.72"/>
        <ellipse cx="136" cy="89" rx="8" ry="5" fill="#FB7185" opacity="0.72"/>

        <!-- Wide comical "oups, ça presse !" eyes looking sideways toward the WC door! -->
        <circle cx="96" cy="79" r="7" fill="#FFFFFF" stroke="#3D2616" stroke-width="3"/>
        <circle cx="99" cy="79" r="3.4" fill="#3D2616"/>
        <circle cx="100.5" cy="77.5" r="1.2" fill="#FFFFFF"/>
        <circle cx="126" cy="79" r="7" fill="#FFFFFF" stroke="#3D2616" stroke-width="3"/>
        <circle cx="129" cy="79" r="3.4" fill="#3D2616"/>
        <circle cx="130.5" cy="77.5" r="1.2" fill="#FFFFFF"/>
        <!-- Raised surprised eyebrows -->
        <path d="M88 68 Q96 63 103 67" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
        <path d="M119 67 Q126 63 134 68" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>

        <!-- Snout & comical squiggly "hihi oups !" mouth -->
        <ellipse cx="111" cy="94" rx="16" ry="12" fill="#FDE6C4"/>
        <ellipse cx="111" cy="89" rx="5.5" ry="3.8" fill="#3D2616"/>
        <path d="M101 98 Q106 104 111 98 Q116 104 121 98" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>

        <!-- Red mechanic bow-tie -->
        <path d="M98 113 L111 118 L98 123 Z M124 113 L111 118 L124 123 Z" fill="#EF4444" stroke="#3D2616" stroke-width="2.8" stroke-linejoin="round"/>
        <circle cx="111" cy="118" r="4" fill="#FACC15" stroke="#3D2616" stroke-width="2.2"/>
      </g>
    </svg>
  `;
}

/**
 * Cozy Starry-Night Storybook Illustration for the Adult-Triggered "Le garage fait dodo" Screen!
 * Closed corrugated garage shutter under a smiling golden crescent moon & twinkling stars,
 * hanging "DODO" sign, and Mechanic Milo tucked peacefully into a pillow & starry blanket with
 * floating Zzz bubbles and a tiny plush sponge/wrench cuddly toy.
 */
export function renderDodoGarageMiloSVG() {
  return `
    <svg class="dodo-milo-svg" viewBox="0 0 264 206" aria-hidden="true">
      <defs>
        <linearGradient id="dodoNightBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1E3A5F"/>
          <stop offset="68%" stop-color="#314E78"/>
          <stop offset="100%" stop-color="#435E8C"/>
        </linearGradient>
      </defs>

      <!-- Rounded cozy starry night sky backdrop window -->
      <rect x="8" y="8" width="248" height="186" rx="26" fill="url(#dodoNightBg)" stroke="#3D2616" stroke-width="4.2"/>

      <!-- Smiling golden crescent moon + twinkling bedtime stars -->
      <g class="dodo-moon">
        <path d="M36 26 A20 20 0 1 0 58 52 A15 15 0 1 1 36 26 Z" fill="#FDE047" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M32 45 Q36 49 41 46" fill="none" stroke="#3D2616" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="dodo-stars" fill="#FEF08A">
        <text x="76" y="34" font-size="16">✦</text>
        <text x="196" y="32" font-size="18">✦</text>
        <text x="226" y="54" font-size="13" fill="#BAE6FD">✦</text>
        <circle cx="110" cy="24" r="2.6" fill="#FEF9C3"/>
        <circle cx="236" cy="26" r="2.4" fill="#FEF9C3"/>
      </g>

      <!-- Closed Garage Building in background with lowered shutter & swinging DODO plaque -->
      <g>
        <rect x="84" y="42" width="152" height="148" rx="12" fill="#94A3B8" stroke="#3D2616" stroke-width="4"/>
        <line x1="92" y1="68" x2="228" y2="68" stroke="#64748B" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="92" y1="90" x2="228" y2="90" stroke="#64748B" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="92" y1="112" x2="228" y2="112" stroke="#64748B" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="92" y1="134" x2="228" y2="134" stroke="#64748B" stroke-width="3.2" stroke-linecap="round"/>
        <!-- Night-tinted striped garage awning -->
        <rect x="78" y="36" width="164" height="16" rx="8" fill="#1D4ED8" stroke="#3D2616" stroke-width="3.8"/>
        <rect x="104" y="38" width="24" height="12" fill="#E0F2FE"/>
        <rect x="152" y="38" width="24" height="12" fill="#E0F2FE"/>
        <rect x="200" y="38" width="24" height="12" fill="#E0F2FE"/>

        <!-- Swinging Moon DODO sign -->
        <g class="dodo-sign-swing" style="transform-origin: 192px 54px;">
          <line x1="170" y1="74" x2="192" y2="54" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
          <line x1="214" y1="74" x2="192" y2="54" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="192" cy="54" r="3.2" fill="#FDE047" stroke="#3D2616" stroke-width="2"/>
          <rect x="156" y="72" width="72" height="30" rx="10" fill="#1E3A8A" stroke="#3D2616" stroke-width="3.4"/>
          <text x="192" y="92" text-anchor="middle" font-size="13.5" font-weight="900" fill="#FEF08A" letter-spacing="1">DODO</text>
        </g>
      </g>

      <!-- Soft bedtime ground floor -->
      <path d="M 10 166 L 254 166 L 254 170 Q 254 192 232 192 L 32 192 Q 10 192 10 170 Z" fill="#2A3E63"/>

      <!-- Floating gentle Zzz bubbles rising above Milo -->
      <g class="dodo-zzz" font-weight="900" fill="#BAE6FD" stroke="#1E3A5F" stroke-width="1.2">
        <text x="128" y="92" font-size="18">Z</text>
        <text x="142" y="76" font-size="22">z</text>
        <text x="156" y="62" font-size="15">z</text>
      </g>

      <!-- Cozy Milo sleeping peacefully on a plump pillow under a starry blanket! -->
      <g class="dodo-milo-breathe" style="transform-origin: 108px 170px;">
        <!-- Plump cream pillow on left -->
        <rect x="20" y="132" width="74" height="44" rx="20" fill="#FFF8EB" stroke="#3D2616" stroke-width="4" transform="rotate(-8 57 154)"/>
        <path d="M30 144 Q52 138 74 142" fill="none" stroke="#E2E8F0" stroke-width="3" stroke-linecap="round"/>

        <!-- Milo's bear ears & sleeping head resting on pillow -->
        <circle cx="48" cy="108" r="13" fill="#C4824E" stroke="#3D2616" stroke-width="3.8"/>
        <circle cx="48" cy="108" r="6" fill="#F4B6A1"/>
        <circle cx="102" cy="106" r="13" fill="#C4824E" stroke="#3D2616" stroke-width="3.8"/>
        <circle cx="102" cy="106" r="6" fill="#F4B6A1"/>
        <ellipse cx="75" cy="128" rx="34" ry="30" fill="#D9945E" stroke="#3D2616" stroke-width="4"/>

        <!-- Cozy sky-blue nightcap with golden star pom-pom! -->
        <path d="M44 106 Q72 68 110 92 Q126 102 128 116 Q106 102 98 106 Q76 98 44 106 Z"
              fill="#0EA5E9" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
        <rect x="42" y="100" width="66" height="12" rx="6" fill="#FFFFFF" stroke="#3D2616" stroke-width="3.4" transform="rotate(-5 75 106)"/>
        <circle cx="129" cy="118" r="8.5" fill="#FDE047" stroke="#3D2616" stroke-width="3.2"/>
        <circle cx="78" cy="88" r="3.5" fill="#BAE6FD"/>
        <circle cx="98" cy="94" r="3" fill="#BAE6FD"/>

        <!-- Peaceful closed sleeping eyes (gentle downward arcs) + rosy cheeks + serene smile -->
        <ellipse cx="52" cy="136" rx="7.5" ry="4.5" fill="#FDA4AF" opacity="0.72"/>
        <ellipse cx="98" cy="136" rx="7.5" ry="4.5" fill="#FDA4AF" opacity="0.72"/>
        <path d="M54 128 Q61 135 68 128" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
        <path d="M82 128 Q89 135 96 128" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
        <ellipse cx="75" cy="140" rx="15" ry="11" fill="#FDE6C4"/>
        <ellipse cx="75" cy="135" rx="5.2" ry="3.6" fill="#3D2616"/>
        <path d="M68 144 Q75 149 82 144" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>

        <!-- Starry cozy duvet blanket tucked snugly over Milo -->
        <path d="M 86 134 Q 146 116 218 140 Q 232 152 224 184 L 74 184 Q 72 150 86 134 Z"
              fill="#38BDF8" stroke="#3D2616" stroke-width="4.2" stroke-linejoin="round"/>
        <!-- Folded white top duvet cuff -->
        <path d="M 80 138 Q 108 124 124 140 L 112 162 Q 92 152 76 158 Z"
              fill="#FFFDF7" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
        <!-- Golden stars printed on the cozy blanket -->
        <text x="136" y="158" font-size="16" fill="#FEF08A">★</text>
        <text x="172" y="172" font-size="14" fill="#FEF08A">★</text>
        <text x="196" y="156" font-size="15" fill="#FEF08A">✦</text>

        <!-- Milo's cozy paw hugging a tiny sponge-doudou outside the blanket! -->
        <g transform="translate(92, 146)">
          <rect x="8" y="2" width="24" height="15" rx="6" fill="#FDE047" stroke="#3D2616" stroke-width="3" transform="rotate(10 20 9)"/>
          <ellipse cx="10" cy="12" rx="11" ry="9" fill="#D9945E" stroke="#3D2616" stroke-width="3.6"/>
        </g>
      </g>
    </svg>
  `;
}

/**
 * Full Storybook Car Wash & Repair Bay Scenery SVG
 * Soft pastel low-contrast background so the vehicle remains 100% the bright hero!
 */
export function renderGarageScenerySVG() {
  return `
    <svg class="garage-scenery-svg" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="bayWallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#E8F6FF"/>
          <stop offset="68%" stop-color="#FFFDF5"/>
          <stop offset="100%" stop-color="#F7EFE0"/>
        </linearGradient>
        <linearGradient id="bayFloorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#E7DFD1"/>
          <stop offset="100%" stop-color="#D5C8B4"/>
        </linearGradient>
      </defs>

      <!-- Sunlit Wash Bay Interior Wall -->
      <rect x="0" y="0" width="1000" height="330" fill="url(#bayWallGrad)"/>

      <!-- Soft arched garage opening looking onto bright sky -->
      <path d="M165 326 L165 92 Q165 36 235 36 L765 36 Q835 36 835 92 L835 326 Z"
            fill="#F3FAFF" stroke="#DFD1BA" stroke-width="6"/>
      <!-- Soft pastel sky clouds visible outside the wash arch -->
      <g fill="#FFFFFF" opacity="0.86">
        <path d="M225 186 C225 170 241 160 259 164 C269 148 293 150 301 166 C315 164 327 174 325 188 Z"/>
        <path d="M685 178 C685 164 699 156 715 160 C725 146 747 148 753 162 C765 160 775 170 773 182 Z"/>
      </g>

      <!-- Subtle pastel wall tiles on left & right pillars -->
      <g stroke="#E7DBC7" stroke-width="2" opacity="0.55">
        <line x1="0" y1="145" x2="162" y2="145"/>
        <line x1="0" y1="208" x2="162" y2="208"/>
        <line x1="0" y1="270" x2="162" y2="270"/>
        <line x1="838" y1="145" x2="1000" y2="145"/>
        <line x1="838" y1="208" x2="1000" y2="208"/>
        <line x1="838" y1="270" x2="1000" y2="270"/>
      </g>

      <!-- Subtle side garage props (low contrast so vehicle stays the clear hero) -->
      <g opacity="0.76" transform="translate(46, 250)">
        <path d="M12 24 L52 24 L46 72 L18 72 Z" fill="#7DD3FC" stroke="#648B9F" stroke-width="3.5" stroke-linejoin="round"/>
        <ellipse cx="32" cy="24" rx="20" ry="6" fill="#E0F2FE" stroke="#648B9F" stroke-width="3"/>
        <circle cx="24" cy="18" r="7" fill="#FFFFFF" stroke="#7DD3FC" stroke-width="2"/>
        <circle cx="38" cy="16" r="9" fill="#FFFFFF" stroke="#7DD3FC" stroke-width="2"/>
      </g>
      <g opacity="0.76" transform="translate(888, 254)">
        <rect x="6" y="58" width="52" height="12" rx="5" fill="#FDBA74" stroke="#B6763E" stroke-width="3"/>
        <path d="M15 58 L27 12 Q32 6 37 12 L49 58 Z" fill="#FB923C" stroke="#B6763E" stroke-width="3" stroke-linejoin="round"/>
        <path d="M21 38 L43 38 L46 47 L18 47 Z" fill="#FFFFFF" opacity="0.9"/>
      </g>

      <!-- Grounded Wash-Bay Concrete Floor -->
      <rect x="0" y="324" width="1000" height="96" fill="url(#bayFloorGrad)"/>
      <line x1="0" y1="324" x2="1000" y2="324" stroke="#C5B49A" stroke-width="4"/>

      <!-- Yellow/White garage bay guide stripes on left & right -->
      <rect x="148" y="336" width="52" height="10" rx="5" fill="#FDE047" opacity="0.78"/>
      <rect x="800" y="336" width="52" height="10" rx="5" fill="#FDE047" opacity="0.78"/>

      <!-- Central water drain grate under the vehicle -->
      <rect x="330" y="358" width="340" height="22" rx="11" fill="#C4B5A0" stroke="#A6957E" stroke-width="3"/>
      <g stroke="#92806A" stroke-width="3.5" stroke-linecap="round">
        <line x1="360" y1="364" x2="360" y2="374"/>
        <line x1="395" y1="364" x2="395" y2="374"/>
        <line x1="430" y1="364" x2="430" y2="374"/>
        <line x1="465" y1="364" x2="465" y2="374"/>
        <line x1="500" y1="364" x2="500" y2="374"/>
        <line x1="535" y1="364" x2="535" y2="374"/>
        <line x1="570" y1="364" x2="570" y2="374"/>
        <line x1="605" y1="364" x2="605" y2="374"/>
        <line x1="640" y1="364" x2="640" y2="374"/>
      </g>
    </svg>

    <!-- Always-visible top striped car-wash awning + overhead shower nozzles! -->
    <svg class="garage-awning-svg" viewBox="0 0 1000 66" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <!-- Overhead shower bar tucked right below the awning -->
      <rect x="290" y="28" width="420" height="11" rx="5.5" fill="#BAE6FD" stroke="#7BAAC2" stroke-width="2.6"/>
      <g fill="#7DD3FC" stroke="#7BAAC2" stroke-width="2.4">
        <rect x="355" y="38" width="20" height="12" rx="4.5"/>
        <rect x="490" y="38" width="20" height="12" rx="4.5"/>
        <rect x="625" y="38" width="20" height="12" rx="4.5"/>
      </g>
      <g fill="#7DD3FC" opacity="0.65">
        <circle cx="365" cy="58" r="2.8"/>
        <circle cx="500" cy="60" r="3"/>
        <circle cx="635" cy="58" r="2.8"/>
      </g>
      <!-- Cheerful scalloped car-wash striped awning -->
      <g>
        <path d="M0 0 L100 0 L100 20 Q50 34 0 20 Z" fill="#F87171" stroke="#C76A5B" stroke-width="2.2"/>
        <path d="M100 0 L200 0 L200 20 Q150 34 100 20 Z" fill="#FFFDF7" stroke="#DFD1BA" stroke-width="2.2"/>
        <path d="M200 0 L300 0 L300 20 Q250 34 200 20 Z" fill="#38BDF8" stroke="#4D99BD" stroke-width="2.2"/>
        <path d="M300 0 L400 0 L400 20 Q350 34 300 20 Z" fill="#FFFDF7" stroke="#DFD1BA" stroke-width="2.2"/>
        <path d="M400 0 L500 0 L500 20 Q450 34 400 20 Z" fill="#FBBF24" stroke="#C79434" stroke-width="2.2"/>
        <path d="M500 0 L600 0 L600 20 Q550 34 500 20 Z" fill="#FFFDF7" stroke="#DFD1BA" stroke-width="2.2"/>
        <path d="M600 0 L700 0 L700 20 Q650 34 600 20 Z" fill="#38BDF8" stroke="#4D99BD" stroke-width="2.2"/>
        <path d="M700 0 L800 0 L800 20 Q750 34 700 20 Z" fill="#FFFDF7" stroke="#DFD1BA" stroke-width="2.2"/>
        <path d="M800 0 L900 0 L900 20 Q850 34 800 20 Z" fill="#F87171" stroke="#C76A5B" stroke-width="2.2"/>
        <path d="M900 0 L1000 0 L1000 20 Q950 34 900 20 Z" fill="#FFFDF7" stroke="#DFD1BA" stroke-width="2.2"/>
      </g>
    </svg>
  `;
}
