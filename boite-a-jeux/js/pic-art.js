/**
 * La Boîte à Jeux — Le Goûter de Pic Storybook Flat-Vector Illustrations (V2)
 * Strictly obeys §2 & §3 Visual Grammar + Expert Audit P0/P1 Upgrades:
 *   - Background : #FDF3E0
 *   - Bowl       : #F0D9B5
 *   - Pebble     : #E8E2D6
 *   - Berry      : #C8402E (the ONLY saturated red on the entire screen!)
 *   - Ink outline: #3D2616 (4 to 5 px, flat fills, soft drop shadows, ZERO gradients, ZERO emojis!)
 *   - Top-Rim Crescent Notches (up to 48×22 px, visible OVER berries):
 *       * Empty  ("place libre") : hollow cream socket with thin dashed contour
 *       * Filled ("place prise") : bold solid #3D2616 inlaid medallion (10.1:1 vs bowl!)
 *                                  framing a glowing #FFD166 crescent — 100% readable in grayscale!
 *   - NO bowl lids: solved state shows joyful satisfied hedgehog expressions + subtle golden rim shimmer!
 */

/**
 * Horizontal wooden branch spanning the top of the stage (carries up to 6 berries).
 */
export function renderBranchSVG() {
  return `
    <svg class="pic-branch-svg" viewBox="0 0 960 72" aria-hidden="true">
      <path d="M 10 38 Q 220 26 480 34 Q 740 42 950 28"
            fill="none" stroke="#3D2616" stroke-width="22" stroke-linecap="round"/>
      <path d="M 10 38 Q 220 26 480 34 Q 740 42 950 28"
            fill="none" stroke="#A67C52" stroke-width="13" stroke-linecap="round"/>
      <path d="M 28 32 Q 10 10 42 12 Q 52 24 28 32 Z" fill="#9CAF88" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M 922 28 Q 946 8 954 30 Q 938 40 922 28 Z" fill="#9CAF88" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M 330 30 Q 342 16 356 14" fill="none" stroke="#3D2616" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M 650 36 Q 666 50 680 52" fill="none" stroke="#3D2616" stroke-width="6" stroke-linecap="round"/>
    </svg>
  `;
}

/**
 * Plump flat-vector Berry (#C8402E — the ONLY saturated red on the screen!)
 * 96px on branch (120px at Help Tier 3), 72px nestled inside bowls for strong size constancy!
 */
export function renderBerrySVG() {
  return `
    <svg class="pic-berry-svg" viewBox="0 0 96 96" aria-hidden="true">
      <path d="M 48 16 Q 52 8 58 10" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M 48 22 Q 34 14 28 24 Q 38 28 48 24 Q 58 28 68 24 Q 62 14 48 22 Z"
            fill="#8FA876" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
      <circle cx="48" cy="54" r="32" fill="#C8402E" stroke="#3D2616" stroke-width="4.5"/>
      <path d="M 32 42 Q 36 32 45 31" fill="none" stroke="#F6C8BE" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="29" cy="52" r="2.6" fill="#F6C8BE"/>
    </svg>
  `;
}

/**
 * Quiet storybook Hedgehog sitting behind each bowl:
 *  - At rest: calm, neutral face (zero verdict during play!)
 *  - First bowl contact: right ear perks ONCE (acknowledgment, never verdict)
 *  - Unclosed (branch empty + wrong bowl): static lifted wooden spoon, complete silence
 *  - Solved: warm satisfied beaming expression (happy arched eyes, rosy cheeks, wide contented smile!)
 *            + Flairage sniffing & interactive table-tap giggle!
 */
export function renderHedgehogSVG(variantIdx = 0) {
  const spineTones = ['#8B684B', '#7D5E44', '#967252', '#826247'];
  const spine = spineTones[variantIdx % spineTones.length];
  return `
    <svg class="pic-hedgehog-svg" viewBox="0 0 144 108" aria-hidden="true">
      <!-- Spiky warm woodland back silhouette (grounded snugly behind the bowl rim!) -->
      <path d="M 22 104
               L 14 74 L 24 62 L 18 44 L 34 38 L 36 22 L 54 24
               L 68 12 L 82 24 L 100 20 L 104 36 L 122 42 L 116 60 L 128 74 L 120 104 Z"
            fill="${spine}" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>

      <!-- Left & Right Ears (right ear perks ONCE on first bowl contact!) -->
      <g class="pic-ear-l">
        <circle cx="42" cy="48" r="11" fill="#E8D5B7" stroke="#3D2616" stroke-width="4"/>
        <circle cx="42" cy="48" r="5" fill="#D5B895"/>
      </g>
      <g class="pic-ear-r">
        <circle cx="102" cy="48" r="11" fill="#E8D5B7" stroke="#3D2616" stroke-width="4"/>
        <circle cx="102" cy="48" r="5" fill="#D5B895"/>
      </g>

      <!-- Cream face -->
      <path d="M 32 104 Q 30 46 72 44 Q 114 46 112 104 Z"
            fill="#F6E8CE" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>

      <!-- Warm satisfied rosy cheeks (visible ONLY when round is solved!) -->
      <g class="pic-cheeks">
        <ellipse cx="47" cy="76" rx="8" ry="5" fill="#EFA79B"/>
        <ellipse cx="97" cy="76" rx="8" ry="5" fill="#EFA79B"/>
      </g>

      <!-- Calm resting eyes -->
      <g class="pic-eyes-calm">
        <circle cx="56" cy="66" r="4.2" fill="#3D2616"/>
        <circle cx="88" cy="66" r="4.2" fill="#3D2616"/>
      </g>

      <!-- Delighted / satisfied happy arched eyes (visible when solved & during Flairage!) -->
      <g class="pic-eyes-happy">
        <path d="M 49 68 Q 56 59 63 68" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>
        <path d="M 81 68 Q 88 59 95 68" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>
      </g>

      <!-- Snout & calm resting smile (twitches during Flairage!) -->
      <g class="pic-nose">
        <ellipse cx="72" cy="76" rx="7" ry="5" fill="#3D2616"/>
        <path class="pic-mouth-calm" d="M 66 83 Q 72 87 78 83" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
        <!-- Contented beaming smile when meal is served! -->
        <path class="pic-mouth-happy" d="M 60 82 Q 72 93 84 82" fill="none" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
      </g>

      <!-- Little wooden spoon (hidden calmly at rest; lifts statically if branch empty & round wrong!) -->
      <g class="pic-spoon">
        <line x1="126" y1="88" x2="126" y2="54" stroke="#3D2616" stroke-width="8" stroke-linecap="round"/>
        <line x1="126" y1="88" x2="126" y2="54" stroke="#D9B88C" stroke-width="3.6" stroke-linecap="round"/>
        <ellipse cx="126" cy="48" rx="9" ry="11" fill="#F0D9B5" stroke="#3D2616" stroke-width="3.8"/>
      </g>
    </svg>
  `;
}

/**
 * Wooden Bowl back shell (#F0D9B5, 4.5px #3D2616 contour) — berries rest inside!
 */
export function renderBowlBackSVG() {
  return `
    <svg class="pic-bowl-back-svg" viewBox="0 0 144 96" aria-hidden="true">
      <ellipse cx="72" cy="89" rx="56" ry="7.5" fill="#3D2616" opacity="0.12"/>
      <ellipse cx="72" cy="26" rx="64" ry="17" fill="#D8BC92" stroke="#3D2616" stroke-width="4.5"/>
    </svg>
  `;
}

/**
 * Wooden Bowl front rim (#F0D9B5) carrying BOLD TOP-RIM CRESCENT NOTCHES
 * rendered OVER the berries inside (z-index above berries!) and 100% readable in grayscale:
 *   - Up to 48×22 px on 1–2 slot bowls (40×22 on 3 slots, 32×22 on 4 slots) right on the upper front rim!
 *   - Empty slot ("place libre"): hollow cream socket (#FFFBF2) + dashed #7A5B40 outline (2.6px)
 *   - Filled slot ("place prise"): solid #3D2616 inlaid cradle (10.1:1 contrast vs bowl!)
 *                                  framing a bright #FFD166 crescent + crisp #3D2616 center bar!
 */
export function renderBowlFrontSVG(targetCount, filledCount) {
  const count = Math.max(1, Math.min(4, targetCount));

  // Generous notch dimensions right along the top front rim (crossing over the berry lip!)
  const cfg =
    count === 1 ? { halfW: 24, h: 22, spacing: 0 } :
    count === 2 ? { halfW: 24, h: 22, spacing: 56 } :
    count === 3 ? { halfW: 20, h: 22, spacing: 43 } :
                  { halfW: 15, h: 20, spacing: 32 };

  const startX = 72 - ((count - 1) * cfg.spacing) / 2;
  const rimY = 34; // Top front lip — visibly overlaps the front edge of the nestled berries!

  const notches = Array.from({ length: count }, (_, i) => {
    const cx = startX + i * cfg.spacing;
    const isFilled = i < filledCount;
    const hw = cfg.halfW;
    const hh = cfg.h;

    if (!isFilled) {
      // EMPTY SOCKET: hollow recessed half-moon pocket with dashed contour (zero confusion with closed eyes!)
      return `
        <g class="pic-crescent is-empty" transform="translate(${cx.toFixed(1)}, ${rimY})">
          <path d="M ${-hw} 0 A ${hw} ${hh} 0 0 0 ${hw} 0 Z"
                fill="#FFFBF2"
                stroke="#7A5B40"
                stroke-width="2.6"
                stroke-dasharray="5 3.5"
                stroke-linejoin="round"/>
          <path d="M ${(-hw * 0.55).toFixed(1)} 3 Q 0 ${(hh * 0.52).toFixed(1)} ${(hw * 0.55).toFixed(1)} 3"
                fill="none" stroke="#CBB799" stroke-width="2.2" stroke-linecap="round"/>
        </g>
      `;
    }

    // FILLED SOCKET: bold solid #3D2616 inlaid cradle (10.1:1 contrast!) framing a clean golden #FFD166 half-moon!
    // (No center dot -> zero "eyes" pareidolia, pure Montessori inlaid crescent readable in grayscale!)
    const ihw = Math.max(8, hw - 4.2);
    const ihh = Math.max(10, hh - 4.2);
    return `
      <g class="pic-crescent is-filled" transform="translate(${cx.toFixed(1)}, ${rimY})">
        <path d="M ${-hw} 0 A ${hw} ${hh} 0 0 0 ${hw} 0 Z"
              fill="#3D2616"
              stroke="#3D2616"
              stroke-width="3.6"
              stroke-linejoin="round"/>
        <path d="M ${-ihw} 1.5 A ${ihw} ${ihh} 0 0 0 ${ihw} 1.5 Z"
              fill="#FFD166"/>
        <path d="M ${(-ihw * 0.65).toFixed(1)} 4 Q 0 ${(ihh * 0.72).toFixed(1)} ${(ihw * 0.65).toFixed(1)} 4"
              fill="none" stroke="#3D2616" stroke-width="2.4" stroke-linecap="round"/>
      </g>
    `;
  }).join('');

  return `
    <svg class="pic-bowl-front-svg" viewBox="0 0 144 96" aria-hidden="true">
      <!-- Front curved wooden bowl wall -->
      <path d="M 8 26 Q 8 86 72 86 Q 136 86 136 26 Q 72 38 8 26 Z"
            fill="#F0D9B5" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
      <!-- Subtle wooden foot rim -->
      <path d="M 44 82 Q 72 89 100 82" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>
      <!-- High-contrast top-rim crescent sockets (visible OVER the berries!) -->
      ${notches}
    </svg>
  `;
}

/**
 * Gentle golden sparkle aura radiating softly around a filled bowl on a solved round (replaces bowl lids!).
 */
export function renderBowlFilledSparklesSVG() {
  return `
    <svg class="pic-filled-sparkles-svg" viewBox="0 0 168 112" aria-hidden="true">
      <g transform="translate(14, 24)">
        <g class="pic-sparkle sp-1">
          <path d="M 0 -9 L 2.5 -2.5 L 9 0 L 2.5 2.5 L 0 9 L -2.5 2.5 L -9 0 L -2.5 -2.5 Z"
                fill="#FFD166" stroke="#3D2616" stroke-width="2.2" stroke-linejoin="round"/>
        </g>
      </g>
      <g transform="translate(154, 24)">
        <g class="pic-sparkle sp-2">
          <path d="M 0 -9 L 2.5 -2.5 L 9 0 L 2.5 2.5 L 0 9 L -2.5 2.5 L -9 0 L -2.5 -2.5 Z"
                fill="#FFD166" stroke="#3D2616" stroke-width="2.2" stroke-linejoin="round"/>
        </g>
      </g>
      <g transform="translate(84, 6)">
        <g class="pic-sparkle sp-3">
          <circle cx="0" cy="0" r="5" fill="#FFD166" stroke="#3D2616" stroke-width="2.2"/>
        </g>
      </g>
    </svg>
  `;
}

/**
 * Single smooth round Pebble (#E8E2D6, 24px logical, crisp #3D2616 outline).
 */
export function renderPebbleSVG() {
  return `
    <svg class="pic-pebble-svg" viewBox="0 0 32 28" aria-hidden="true">
      <ellipse cx="16" cy="15" rx="12" ry="9.5" fill="#E8E2D6" stroke="#3D2616" stroke-width="3.6"/>
      <path d="M 10 11 Q 14 8.5 19 9.5" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
    </svg>
  `;
}

/**
 * Wooden Wheelbarrow / Cart with Basket (144px) — the noble destination of "moins"!
 */
export function renderCartBasketSVG() {
  return `
    <svg class="pic-cart-svg" viewBox="0 0 184 96" aria-hidden="true">
      <ellipse cx="96" cy="88" rx="68" ry="7" fill="#3D2616" opacity="0.12"/>
      <path d="M 10 46 L 44 54" stroke="#3D2616" stroke-width="11" stroke-linecap="round"/>
      <path d="M 10 46 L 44 54" stroke="#C59B6D" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M 52 72 L 46 86" stroke="#3D2616" stroke-width="7" stroke-linecap="round"/>
      <path d="M 38 30 L 154 30 L 142 74 Q 96 80 50 74 Z"
            fill="#E5C596" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
      <line x1="44" y1="45" x2="149" y2="45" stroke="#B68E5C" stroke-width="3"/>
      <line x1="48" y1="60" x2="145" y2="60" stroke="#B68E5C" stroke-width="3"/>
      <line x1="74" y1="32" x2="78" y2="74" stroke="#B68E5C" stroke-width="3"/>
      <line x1="114" y1="32" x2="110" y2="74" stroke="#B68E5C" stroke-width="3"/>
      <rect x="34" y="24" width="124" height="11" rx="5.5" fill="#F0D9B5" stroke="#3D2616" stroke-width="4"/>
      <circle cx="152" cy="72" r="16" fill="#C59B6D" stroke="#3D2616" stroke-width="4.5"/>
      <circle cx="152" cy="72" r="6" fill="#F0D9B5" stroke="#3D2616" stroke-width="3.2"/>
    </svg>
  `;
}

/**
 * Distinct Exit Chevron Icon (left side, 1200ms hold) — ZERO house metaphor!
 */
export function renderExitIconSVG() {
  return `
    <svg class="pic-ctrl-glyph" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#3D2616" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="15 5 8 12 15 19"/>
    </svg>
  `;
}

/**
 * Distinct Wooden Cabane Stamp-Board Icon (right side, tap to consult) — roof + 3 stamp medallions!
 */
export function renderCabaneIconSVG() {
  return `
    <svg viewBox="0 0 38 34" width="28" height="26" aria-hidden="true">
      <!-- Wooden roof chevron -->
      <path d="M 4 13 L 19 4 L 34 13" fill="none" stroke="#3D2616" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Stamp shelf board -->
      <rect x="4" y="15" width="30" height="15" rx="5" fill="#F0D9B5" stroke="#3D2616" stroke-width="2.8"/>
      <!-- 3 stamp medallions (2 filled red berries, 1 waiting cream) -->
      <circle cx="11" cy="22.5" r="3.4" fill="#C8402E" stroke="#3D2616" stroke-width="2"/>
      <circle cx="19" cy="22.5" r="3.4" fill="#C8402E" stroke="#3D2616" stroke-width="2"/>
      <circle cx="27" cy="22.5" r="3.2" fill="#FFFDF7" stroke="#3D2616" stroke-width="1.8" stroke-dasharray="2.4 1.6"/>
    </svg>
  `;
}

/**
 * Single Cabane stamp tile (solid border = unassisted, dashed border = help tier triggered).
 */
export function renderCabaneStampSVG(stamp) {
  if (!stamp) {
    return `
      <svg class="cabane-stamp-svg" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="16" fill="#F5EBDA" stroke="#D5C4A8" stroke-width="2.6"/>
      </svg>
    `;
  }
  const dash = stamp.assisted ? 'stroke-dasharray="5 4"' : '';
  return `
    <svg class="cabane-stamp-svg" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="17" fill="#FFFDF7" stroke="#3D2616" stroke-width="3" ${dash}/>
      <circle cx="22" cy="24" r="9" fill="#C8402E" stroke="#3D2616" stroke-width="2.6"/>
      <path d="M 22 14 Q 17 10 14 14 Q 18 16 22 15 Q 26 16 30 14 Q 27 10 22 14 Z"
            fill="#8FA876" stroke="#3D2616" stroke-width="2"/>
    </svg>
  `;
}
