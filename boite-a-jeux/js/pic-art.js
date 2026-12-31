/**
 * La Boîte à Jeux — Le Goûter de Pic Storybook Flat-Vector Illustrations
 * Strictly obeys §2 & §3 Visual Grammar:
 *   - Background : #FDF3E0
 *   - Bowl       : #F0D9B5
 *   - Pebble     : #E8E2D6
 *   - Berry      : #C8402E (the ONLY saturated red on the entire screen!)
 *   - Ink outline: #3D2616 (4 to 5 px, flat fills, soft drop shadows, ZERO gradients, ZERO emojis!)
 *   - Crescent   : #FFD166 (48px half-moon notches on front rim of bowl, visible OVER berries)
 */

/**
 * Horizontal wooden branch spanning the top of the stage (carries the 6 berries).
 */
export function renderBranchSVG() {
  return `
    <svg class="pic-branch-svg" viewBox="0 0 960 72" aria-hidden="true">
      <!-- Main gently curving woodland branch -->
      <path d="M 10 38 Q 220 26 480 34 Q 740 42 950 28"
            fill="none" stroke="#3D2616" stroke-width="22" stroke-linecap="round"/>
      <path d="M 10 38 Q 220 26 480 34 Q 740 42 950 28"
            fill="none" stroke="#A67C52" stroke-width="13" stroke-linecap="round"/>
      <!-- Subtle muted woodland leaves at the ends (calm olive/sage, never competing with red berries) -->
      <path d="M 28 32 Q 10 10 42 12 Q 52 24 28 32 Z" fill="#9CAF88" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M 922 28 Q 946 8 954 30 Q 938 40 922 28 Z" fill="#9CAF88" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
      <!-- Small branch twig knot -->
      <path d="M 330 30 Q 342 16 356 14" fill="none" stroke="#3D2616" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M 650 36 Q 666 50 680 52" fill="none" stroke="#3D2616" stroke-width="6" stroke-linecap="round"/>
    </svg>
  `;
}

/**
 * Plump flat-vector Berry (#C8402E — the ONLY saturated red on the screen!)
 * 96px default (grows cleanly to 120px at Help Tier 3).
 */
export function renderBerrySVG() {
  return `
    <svg class="pic-berry-svg" viewBox="0 0 96 96" aria-hidden="true">
      <!-- Tiny stem & calm olive calyx leaf -->
      <path d="M 48 16 Q 52 8 58 10" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M 48 22 Q 34 14 28 24 Q 38 28 48 24 Q 58 28 68 24 Q 62 14 48 22 Z"
            fill="#8FA876" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
      <!-- Plump round red berry body (#C8402E) with 4.5px ink contour -->
      <circle cx="48" cy="54" r="32" fill="#C8402E" stroke="#3D2616" stroke-width="4.5"/>
      <!-- Single flat soft cream highlight crescent (no gradient!) -->
      <path d="M 32 42 Q 36 32 45 31" fill="none" stroke="#F6C8BE" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="29" cy="52" r="2.6" fill="#F6C8BE"/>
    </svg>
  `;
}

/**
 * Quiet storybook Hedgehog sitting behind each bowl.
 * - `.pic-ear-r` perks once on the bowl's first berry contact (acknowledgment, never verdict!)
 * - `.pic-spoon` lifts calmly & statically if branch empties while round is not yet right!
 * - `.pic-nose` twitches during the end-of-round Flairage!
 */
export function renderHedgehogSVG(variantIdx = 0) {
  // Subtle warm woodland brown tones per friend (all calm wood/cream, zero saturated colors!)
  const spineTones = ['#8B684B', '#7D5E44', '#967252', '#826247'];
  const spine = spineTones[variantIdx % spineTones.length];
  return `
    <svg class="pic-hedgehog-svg" viewBox="0 0 144 108" aria-hidden="true">
      <!-- Spiky warm woodland back silhouette -->
      <path d="M 22 92
               L 14 74 L 24 62 L 18 44 L 34 38 L 36 22 L 54 24
               L 68 12 L 82 24 L 100 20 L 104 36 L 122 42 L 116 60 L 128 74 L 120 92 Z"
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
      <path d="M 32 92 Q 30 46 72 44 Q 114 46 112 92 Z"
            fill="#F6E8CE" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>

      <!-- Calm resting eyes -->
      <g class="pic-eyes-calm">
        <circle cx="56" cy="68" r="4.2" fill="#3D2616"/>
        <circle cx="88" cy="68" r="4.2" fill="#3D2616"/>
      </g>
      <!-- Happy eyes during Flairage sniffing -->
      <g class="pic-eyes-sniff">
        <path d="M 50 69 Q 56 62 62 69" fill="none" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M 82 69 Q 88 62 94 69" fill="none" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
      </g>

      <!-- Cute snout & nose (twitches during Flairage!) -->
      <g class="pic-nose">
        <ellipse cx="72" cy="79" rx="7" ry="5" fill="#3D2616"/>
        <path d="M 65 86 Q 72 91 79 86" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
      </g>

      <!-- Little wooden spoon held on the side (lifts silently if branch is empty & round not right!) -->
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
      <!-- Ground soft shadow -->
      <ellipse cx="72" cy="88" rx="56" ry="8" fill="#3D2616" opacity="0.12"/>
      <!-- Inner bowl cavity -->
      <ellipse cx="72" cy="28" rx="64" ry="18" fill="#D8BC92" stroke="#3D2616" stroke-width="4.5"/>
    </svg>
  `;
}

/**
 * Wooden Bowl front rim (#F0D9B5) carrying the 48px crescent-moon notches (#FFD166 when filled)
 * rendered OVER the berries inside so the child ALWAYS sees empty & filled places!
 */
export function renderBowlFrontSVG(targetCount, filledCount) {
  // Space crescent notches cleanly along the front rim
  const count = Math.max(1, Math.min(4, targetCount));
  const spacing = count === 4 ? 26 : count === 3 ? 32 : count === 2 ? 38 : 0;
  const startX = 72 - ((count - 1) * spacing) / 2;

  const crescents = Array.from({ length: count }, (_, i) => {
    const cx = startX + i * spacing;
    const isFilled = i < filledCount;
    // Bold crescent-moon notch (scaled clearly inside the front rim, high contrast >= 3:1!)
    return `
      <g class="pic-crescent ${isFilled ? 'is-filled' : ''}" transform="translate(${cx.toFixed(1)}, 56)">
        <path d="M -11 -7 A 11 11 0 1 0 11 -7 Q 0 2 -11 -7 Z"
              fill="${isFilled ? '#FFD166' : '#FDF3E0'}"
              stroke="#3D2616"
              stroke-width="3.6"
              stroke-linejoin="round"/>
      </g>
    `;
  }).join('');

  return `
    <svg class="pic-bowl-front-svg" viewBox="0 0 144 96" aria-hidden="true">
      <!-- Front curved wooden bowl wall -->
      <path d="M 8 28 Q 8 86 72 86 Q 136 86 136 28 Q 72 44 8 28 Z"
            fill="#F0D9B5" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
      <!-- Subtle wooden base rim -->
      <path d="M 44 82 Q 72 89 100 82" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>
      <!-- Front-rim crescent notches (always visible OVER berries!) -->
      ${crescents}
    </svg>
  `;
}

/**
 * Matching Wooden Lid that glides gently onto each bowl on a solved round!
 */
export function renderBowlLidSVG() {
  return `
    <svg class="pic-lid-svg" viewBox="0 0 144 52" aria-hidden="true">
      <!-- Round wooden lid knob -->
      <circle cx="72" cy="14" r="10" fill="#D9B88C" stroke="#3D2616" stroke-width="4.2"/>
      <!-- Domed wooden lid matching exact bowl diameter (144px) -->
      <path d="M 6 38 Q 16 18 72 18 Q 128 18 138 38 Q 72 48 6 38 Z"
            fill="#F0D9B5" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
    </svg>
  `;
}

/**
 * Single smooth round Pebble (#E8E2D6, 24px visual, crisp #3D2616 outline).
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
      <!-- Ground shadow -->
      <ellipse cx="96" cy="88" rx="68" ry="7" fill="#3D2616" opacity="0.12"/>
      <!-- Wooden cart handle on left -->
      <path d="M 10 46 L 44 54" stroke="#3D2616" stroke-width="11" stroke-linecap="round"/>
      <path d="M 10 46 L 44 54" stroke="#C59B6D" stroke-width="4.5" stroke-linecap="round"/>
      <!-- Support leg -->
      <path d="M 52 72 L 46 86" stroke="#3D2616" stroke-width="7" stroke-linecap="round"/>
      <!-- Woven wooden basket tray (144px wide hero!) -->
      <path d="M 38 30 L 154 30 L 142 74 Q 96 80 50 74 Z"
            fill="#E5C596" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
      <!-- Basket weave lines -->
      <line x1="44" y1="45" x2="149" y2="45" stroke="#B68E5C" stroke-width="3"/>
      <line x1="48" y1="60" x2="145" y2="60" stroke="#B68E5C" stroke-width="3"/>
      <line x1="74" y1="32" x2="78" y2="74" stroke="#B68E5C" stroke-width="3"/>
      <line x1="114" y1="32" x2="110" y2="74" stroke="#B68E5C" stroke-width="3"/>
      <!-- Top basket rim -->
      <rect x="34" y="24" width="124" height="11" rx="5.5" fill="#F0D9B5" stroke="#3D2616" stroke-width="4"/>
      <!-- Wooden wheel on right -->
      <circle cx="152" cy="72" r="16" fill="#C59B6D" stroke="#3D2616" stroke-width="4.5"/>
      <circle cx="152" cy="72" r="6" fill="#F0D9B5" stroke="#3D2616" stroke-width="3.2"/>
    </svg>
  `;
}

/**
 * Pure-icon Wooden Cabane button for viewing the 36-stamp collection (zero text!).
 */
export function renderCabaneIconSVG() {
  return `
    <svg viewBox="0 0 36 34" width="26" height="24" aria-hidden="true">
      <path d="M 4 17 L 18 5 L 32 17 Z" fill="#C59B6D" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
      <rect x="7" y="16" width="22" height="14" rx="3" fill="#F0D9B5" stroke="#3D2616" stroke-width="3"/>
      <circle cx="18" cy="23" r="4" fill="#C8402E" stroke="#3D2616" stroke-width="2.2"/>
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
