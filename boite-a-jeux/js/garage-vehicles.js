/**
 * La Boîte à Jeux — Station de Lavage & Réparation Vehicles (V4)
 * 11 beloved storybook vehicles designed in Sago Mini / Bimi Boo proportions:
 *   1. Camion de Pompiers (standardisé)
 *   2. Tracteur (couleurs variées)
 *   3. Fusée Spatiale (couleurs variées)
 *   4. Bateau (couleurs variées)
 *   5. Moto (couleurs variées)
 *   6. Ambulance (standardisé)
 *   7. Voiture (couleurs variées)
 *   8. Voiture de Police (standardisé)
 *   9. Pelleteuse (couleurs variées)
 *  10. Camion-Benne (couleurs variées)
 *  11. Camion-Toupie (couleurs variées)
 *
 * V4 Upgrades:
 *  - 3 new construction vehicles (excavator, dumptruck, mixer) with unified #3D2616 ink style,
 *    spotless windshields, flat-tire chassis tilt, and animated broken parts.
 *  - Random color palettes for non-standardized vehicles (keeping firetruck, ambulance & police iconic).
 *  - Shuffled bag queue helper so appearance order is always varied without back-to-back repeats.
 */

export function pickVehiclePalette(vehicle, lastPaletteIdx = -1, rng = Math.random) {
  if (!vehicle || vehicle.standardized || !Array.isArray(vehicle.palettes) || vehicle.palettes.length === 0) {
    return { palette: null, paletteIdx: -1 };
  }
  const len = vehicle.palettes.length;
  if (len === 1) {
    return { palette: vehicle.palettes[0], paletteIdx: 0 };
  }
  let idx = Math.floor(rng() * len) % len;
  if (idx === lastPaletteIdx) {
    idx = (idx + 1 + Math.floor(rng() * (len - 1))) % len;
  }
  return { palette: vehicle.palettes[idx], paletteIdx: idx };
}

export function createShuffledQueue(count, lastIdx = -1, rng = Math.random) {
  const n = Math.max(0, Math.floor(count));
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  if (n > 1 && arr[0] === lastIdx) {
    const swapIdx = 1 + Math.floor(rng() * (n - 1));
    const tmp = arr[0];
    arr[0] = arr[swapIdx];
    arr[swapIdx] = tmp;
  }
  return arr;
}

export const VEHICLES = [
  {
    id: 'firetruck',
    name: 'Camion de Pompiers',
    standardized: true,
    accent: '#EF4444',
    departure: 'drive',
    tiltDeg: 2.8, // leans down toward front-right flat tire!
    tireHotspot: { x: 0.743, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.358, y: 0.315 },
    mudClipPath:
      'M 54 114 Q 54 96 74 96 L 266 96 L 266 158 L 398 158 L 405 170 Q 408 188 396 200 L 54 200 Z M 132 170 A 36 36 0 1 0 132 242 A 36 36 0 1 0 132 170 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.20, cy: 0.56, r: 0.135 },
      { cx: 0.36, cy: 0.58, r: 0.145 },
      { cx: 0.50, cy: 0.55, r: 0.13 },
      { cx: 0.65, cy: 0.70, r: 0.12 },
      { cx: 0.78, cy: 0.71, r: 0.11 }
    ],
    renderSVG() {
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="ftShineClip">
              <path d="M 52 96 L 254 96 L 254 84 L 354 84 Q 388 84 396 124 L 406 164 Q 410 184 398 202 L 52 202 Z"/>
            </clipPath>
          </defs>

          <!-- Ground shadow -->
          <ellipse cx="232" cy="240" rx="178" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Chassis Group (pivots around healthy rear wheel 132,206; tilts down on flat front tire!) -->
          <g class="veh-chassis-tilt" style="transform-origin: 132px 206px;">
            <!-- Broken/Loose part: Roof ladder with prominent hex bolt + rattle lines -->
            <g class="veh-broken-part" style="transform-origin: 165px 86px;">
              <g class="part-loose-fx">
                <path d="M62 60 Q72 52 84 58" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M232 58 Q242 52 250 62" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <rect x="66" y="72" width="184" height="18" rx="9" fill="#FACC15" stroke="#3D2616" stroke-width="4.5"/>
              <line x1="94" y1="72" x2="94" y2="90" stroke="#3D2616" stroke-width="4"/>
              <line x1="126" y1="72" x2="126" y2="90" stroke="#3D2616" stroke-width="4"/>
              <line x1="158" y1="72" x2="158" y2="90" stroke="#3D2616" stroke-width="4"/>
              <line x1="190" y1="72" x2="190" y2="90" stroke="#3D2616" stroke-width="4"/>
              <line x1="222" y1="72" x2="222" y2="90" stroke="#3D2616" stroke-width="4"/>
              <g class="veh-bolt" style="transform-origin: 165px 81px;">
                <polygon points="165,67 177,74 177,88 165,95 153,88 153,74" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
                <circle cx="165" cy="81" r="5" fill="#94A3B8" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>

            <!-- Blue siren beacon on cab roof -->
            <g class="veh-siren">
              <path d="M302 74 C302 52 334 52 334 74 Z" fill="#38BDF8" stroke="#3D2616" stroke-width="4"/>
              <path d="M311 69 Q312 60 318 59" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
              <rect x="296" y="72" width="44" height="10" rx="4" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <g class="veh-ready-glow">
                <line x1="318" y1="42" x2="318" y2="24" stroke="#38BDF8" stroke-width="5.5" stroke-linecap="round"/>
                <line x1="292" y1="50" x2="278" y2="36" stroke="#FACC15" stroke-width="5.5" stroke-linecap="round"/>
                <line x1="344" y1="50" x2="358" y2="36" stroke="#FACC15" stroke-width="5.5" stroke-linecap="round"/>
              </g>
            </g>

            <!-- Main fire truck body -->
            <rect x="52" y="96" width="212" height="106" rx="22" fill="#EF4444" stroke="#3D2616" stroke-width="5"/>
            <!-- Cab -->
            <path d="M254 84 L354 84 Q388 84 396 124 L406 164 Q410 184 398 202 L254 202 Z"
                  fill="#F25C43" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Glossy stripe -->
            <rect x="56" y="156" width="344" height="16" rx="6" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>
            <!-- Equipment roller shutter -->
            <rect x="82" y="112" width="114" height="36" rx="10" fill="#FEE2E2" stroke="#3D2616" stroke-width="3.5"/>
            <line x1="92" y1="124" x2="186" y2="124" stroke="#FCA5A5" stroke-width="3" stroke-linecap="round"/>
            <line x1="92" y1="136" x2="186" y2="136" stroke="#FCA5A5" stroke-width="3" stroke-linecap="round"/>

            <!-- Sparkling Clean Sweep Effect -->
            <g clip-path="url(#ftShineClip)" class="veh-shine-sweep">
              <polygon points="-80,70 -10,70 -70,220 -140,220" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Expressive Windshield (ALWAYS clear of mud!) -->
            <path d="M276 98 L348 98 Q372 98 378 126 L382 146 L276 146 Z"
                  fill="#E0F2FE" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>

            <!-- Mood 0 (0/3): Worried / sad puppy-dog brows -->
            <g class="veh-face veh-face-0">
              <path d="M303 116 Q311 110 319 112" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M359 116 Q351 110 343 112" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="312" cy="123" r="5" fill="#3D2616"/>
              <circle cx="314" cy="121" r="1.8" fill="#FFFFFF"/>
              <circle cx="350" cy="123" r="5" fill="#3D2616"/>
              <circle cx="352" cy="121" r="1.8" fill="#FFFFFF"/>
              <path d="M321 139 Q331 132 341 139" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <!-- Mood 1 (1/3): Relieved / hopeful -->
            <g class="veh-face veh-face-1">
              <circle cx="312" cy="122" r="5.2" fill="#3D2616"/>
              <circle cx="314" cy="120" r="1.8" fill="#FFFFFF"/>
              <circle cx="350" cy="122" r="5.2" fill="#3D2616"/>
              <circle cx="352" cy="120" r="1.8" fill="#FFFFFF"/>
              <path d="M323 135 Q331 139 339 135" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <!-- Mood 2 (2/3): Eager / smiling -->
            <g class="veh-face veh-face-2">
              <circle cx="312" cy="120" r="5.5" fill="#3D2616"/>
              <circle cx="314" cy="118" r="2.2" fill="#FFFFFF"/>
              <circle cx="350" cy="120" r="5.5" fill="#3D2616"/>
              <circle cx="352" cy="118" r="2.2" fill="#FFFFFF"/>
              <ellipse cx="301" cy="129" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <ellipse cx="361" cy="129" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <path d="M319 131 Q331 142 343 131" fill="none" stroke="#3D2616" stroke-width="3.5" stroke-linecap="round"/>
            </g>
            <!-- Mood 3 (3/3): Beaming joyful crescent eyes! -->
            <g class="veh-face veh-face-3">
              <path d="M303 123 Q312 111 321 123" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M341 123 Q350 111 359 123" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <ellipse cx="299" cy="131" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="363" cy="131" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <path d="M318 129 Q331 144 344 129 Z" fill="#F87171" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            </g>

            <!-- Headlight & chrome bumper -->
            <circle cx="400" cy="174" r="10" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>
            <rect x="44" y="190" width="372" height="16" rx="8" fill="#E2E8F0" stroke="#3D2616" stroke-width="4"/>

            <g class="veh-sparkle-stars">
              <text x="86" y="102" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="234" y="108" font-size="18" fill="#38BDF8" stroke="#3D2616" stroke-width="0.8">✦</text>
              <text x="382" y="96" font-size="20" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
            </g>
          </g>

          <!-- Rear healthy wheel -->
          <g class="veh-wheel-wrap">
            <g class="veh-wheel veh-wheel-spin" style="transform-origin: 132px 206px;">
              <circle cx="132" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
              <circle cx="132" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
              <line x1="132" y1="191" x2="132" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
              <line x1="117" y1="206" x2="147" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
              <circle cx="132" cy="206" r="6.5" fill="#EF4444" stroke="#3D2616" stroke-width="2.5"/>
            </g>
          </g>

          <!-- Front inflatable wheel: visibly squashed sagging rubber folds + sunk small rim when flat! -->
          <g class="veh-tire-flat" style="transform-origin: 342px 240px;">
            <!-- Flattened rubber puddle with sidewall creases (fades out as air pumps in!) -->
            <g class="tire-deflated-folds">
              <path d="M294 236 Q292 222 308 214 Q324 205 342 205 Q360 205 376 214 Q392 222 390 236 Q386 242 342 242 Q298 242 294 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <!-- Sidewall rubber crease lines! -->
              <path d="M304 233 Q313 227 320 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M364 233 Q371 227 380 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <!-- Sunk smaller rim -->
              <ellipse cx="342" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="342" cy="224" rx="5" ry="3.4" fill="#EF4444" stroke="#3D2616" stroke-width="2"/>
            </g>
            <!-- Healthy circular tire (scales in smoothly as pumpProgress climbs!) -->
            <g class="tire-plump-wheel" style="transform-origin: 342px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 342px 206px;">
                <circle cx="342" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="342" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="342" y1="191" x2="342" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="327" y1="206" x2="357" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="342" cy="206" r="6.5" fill="#EF4444" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <!-- Animated "psss" air-leak puffs next to the flat tire -->
          <g class="tire-flat-fx">
            <path d="M392 228 Q402 223 410 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M395 216 Q406 209 414 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'tractor',
    name: 'Tracteur',
    standardized: false,
    accent: '#16A34A',
    palettes: [
      { primary: '#22C55E', dark: '#15803D', stripe: '#FACC15', accent: '#16A34A' },
      { primary: '#EF4444', dark: '#B91C1C', stripe: '#FEF08A', accent: '#EF4444' },
      { primary: '#38BDF8', dark: '#0284C7', stripe: '#FDE047', accent: '#0284C7' },
      { primary: '#FACC15', dark: '#CA8A04', stripe: '#F97316', accent: '#D97706' },
      { primary: '#FB923C', dark: '#C2410C', stripe: '#FEF08A', accent: '#EA580C' }
    ],
    departure: 'drive',
    tiltDeg: -3.1, // leans down toward giant rear-left flat tire!
    tireHotspot: { x: 0.304, y: 0.74, side: 'left' },
    brokenHotspot: { x: 0.722, y: 0.385 },
    mudClipPath:
      'M 204 128 L 364 114 Q 390 114 394 142 L 394 188 Q 394 202 374 202 L 204 202 Z',
    mudSpots: [
      { cx: 0.50, cy: 0.62, r: 0.135 },
      { cx: 0.62, cy: 0.58, r: 0.145 },
      { cx: 0.74, cy: 0.60, r: 0.135 },
      { cx: 0.58, cy: 0.69, r: 0.12 },
      { cx: 0.80, cy: 0.66, r: 0.11 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="trShineClip">
              <path d="M 96 132 L 364 112 Q 390 112 394 142 L 394 188 Q 394 202 374 202 L 96 202 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="232" cy="240" rx="168" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Tractor Body (pivots around healthy front wheel 348,208) -->
          <g class="veh-chassis-tilt" style="transform-origin: 348px 208px;">
            <!-- Broken/Loose part: Smokestack chimney with prominent hex bolt -->
            <g class="veh-broken-part" style="transform-origin: 332px 112px;">
              <g class="part-loose-fx">
                <path d="M300 44 Q292 54 298 66" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M364 44 Q372 54 366 66" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <rect x="320" y="42" width="24" height="72" rx="10" fill="#64748B" stroke="#3D2616" stroke-width="4.5"/>
              <rect x="314" y="34" width="36" height="14" rx="7" fill="#94A3B8" stroke="#3D2616" stroke-width="4"/>
              <g class="veh-bolt" style="transform-origin: 332px 100px;">
                <polygon points="332,87 343,93 343,107 332,113 321,107 321,93" fill="#FDE047" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
                <circle cx="332" cy="100" r="4.5" fill="#CA8A04" stroke="#3D2616" stroke-width="2.2"/>
              </g>
              <g class="veh-ready-glow">
                <circle cx="336" cy="20" r="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
                <circle cx="354" cy="11" r="13" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
              </g>
            </g>

            <!-- Cab roof & sunlit glass frame -->
            <rect x="116" y="46" width="136" height="18" rx="9" fill="${p.dark}" stroke="#3D2616" stroke-width="4.5"/>
            <path d="M128 64 L240 64 L248 136 L116 136 Z" fill="#E0F2FE" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>

            <!-- 4 Progressive Emotional Faces -->
            <g class="veh-face veh-face-0">
              <path d="M155 89 Q163 83 171 85" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M213 89 Q205 83 197 85" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="164" cy="96" r="5" fill="#3D2616"/>
              <circle cx="166" cy="94" r="1.8" fill="#FFFFFF"/>
              <circle cx="204" cy="96" r="5" fill="#3D2616"/>
              <circle cx="206" cy="94" r="1.8" fill="#FFFFFF"/>
              <path d="M174 115 Q184 108 194 115" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="164" cy="96" r="5.2" fill="#3D2616"/>
              <circle cx="166" cy="94" r="1.8" fill="#FFFFFF"/>
              <circle cx="204" cy="96" r="5.2" fill="#3D2616"/>
              <circle cx="206" cy="94" r="1.8" fill="#FFFFFF"/>
              <path d="M176 111 Q184 115 192 111" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="164" cy="94" r="5.5" fill="#3D2616"/>
              <circle cx="166" cy="92" r="2.2" fill="#FFFFFF"/>
              <circle cx="204" cy="94" r="5.5" fill="#3D2616"/>
              <circle cx="206" cy="92" r="2.2" fill="#FFFFFF"/>
              <ellipse cx="153" cy="105" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <ellipse cx="215" cy="105" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <path d="M172 106 Q184 118 196 106" fill="none" stroke="#3D2616" stroke-width="3.6" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M155 97 Q164 85 173 97" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M195 97 Q204 85 213 97" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <ellipse cx="150" cy="106" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="218" cy="106" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <path d="M170 105 Q184 121 198 105 Z" fill="#F87171" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            </g>

            <!-- Engine hood & body -->
            <path d="M96 132 L364 112 Q390 112 394 142 L394 188 Q394 202 374 202 L96 202 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <rect x="248" y="138" width="128" height="16" rx="8" fill="${p.stripe}" stroke="#3D2616" stroke-width="3.5"/>
            <circle cx="388" cy="154" r="11" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>

            <g clip-path="url(#trShineClip)" class="veh-shine-sweep">
              <polygon points="-80,100 -10,100 -70,220 -140,220" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Curved rear fender -->
            <path d="M76 164 Q138 110 206 164" fill="none" stroke="${p.dark}" stroke-width="14" stroke-linecap="round"/>
            <path d="M76 164 Q138 110 206 164" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>

            <g class="veh-sparkle-stars">
              <text x="266" y="102" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="380" y="104" font-size="18" fill="#38BDF8" stroke="#3D2616" stroke-width="0.8">✦</text>
            </g>
          </g>

          <!-- Giant inflatable rear tractor wheel (squashed rubber folds + sunk small rim when flat!) -->
          <g class="veh-tire-flat" style="transform-origin: 140px 240px;">
            <g class="tire-deflated-folds">
              <path d="M74 234 Q72 204 96 190 Q118 178 140 178 Q162 178 184 190 Q208 204 206 234 Q198 242 140 242 Q82 242 74 234 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5.5" stroke-linejoin="round"/>
              <path d="M88 228 Q100 219 112 228" fill="none" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
              <path d="M168 228 Q180 219 192 228" fill="none" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
              <ellipse cx="140" cy="214" rx="22" ry="14" fill="#EAB308" stroke="#3D2616" stroke-width="4"/>
              <ellipse cx="140" cy="214" rx="8" ry="5" fill="${p.dark}" stroke="#3D2616" stroke-width="3"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 140px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 140px 186px;">
                <circle cx="140" cy="186" r="52" fill="#334155" stroke="#3D2616" stroke-width="5.5"/>
                <circle cx="140" cy="186" r="28" fill="#FACC15" stroke="#3D2616" stroke-width="4.5"/>
                <line x1="140" y1="160" x2="140" y2="212" stroke="#D97706" stroke-width="4" stroke-linecap="round"/>
                <line x1="114" y1="186" x2="166" y2="186" stroke="#D97706" stroke-width="4" stroke-linecap="round"/>
                <circle cx="140" cy="186" r="10" fill="${p.dark}" stroke="#3D2616" stroke-width="3.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M62 228 Q50 223 42 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M59 214 Q48 208 40 213" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>

          <!-- Front healthy wheel -->
          <g class="veh-wheel-wrap">
            <g class="veh-wheel veh-wheel-spin" style="transform-origin: 348px 208px;">
              <circle cx="348" cy="208" r="30" fill="#334155" stroke="#3D2616" stroke-width="5"/>
              <circle cx="348" cy="208" r="15" fill="#FACC15" stroke="#3D2616" stroke-width="4"/>
              <line x1="348" y1="194" x2="348" y2="222" stroke="#D97706" stroke-width="3" stroke-linecap="round"/>
              <line x1="334" y1="208" x2="362" y2="208" stroke="#D97706" stroke-width="3" stroke-linecap="round"/>
              <circle cx="348" cy="208" r="5.5" fill="${p.dark}"/>
            </g>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'rocket',
    name: 'Fusée Spatiale',
    standardized: false,
    accent: '#0EA5E9',
    palettes: [
      { body: '#FFFFFF', nose: '#F25C43', band: '#0EA5E9', accent: '#0EA5E9' },
      { body: '#FAF5FF', nose: '#A855F7', band: '#FACC15', accent: '#9333EA' },
      { body: '#F0FDFA', nose: '#14B8A6', band: '#FB923C', accent: '#0D9488' },
      { body: '#FFFBEB', nose: '#F59E0B', band: '#EC4899', accent: '#D97706' }
    ],
    departure: 'blastoff',
    tiltDeg: 2.5, // leans down toward front-right flat dolly wheel!
    tireHotspot: { x: 0.708, y: 0.82, side: 'right' },
    brokenHotspot: { x: 0.315, y: 0.255 },
    mudClipPath:
      'M 92 98 Q 240 44 390 124 Q 240 204 92 150 Z M 244 88 A 36 36 0 1 0 244 160 A 36 36 0 1 0 244 88 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.27, cy: 0.46, r: 0.115 },
      { cx: 0.39, cy: 0.45, r: 0.12 },
      { cx: 0.39, cy: 0.56, r: 0.115 },
      { cx: 0.67, cy: 0.46, r: 0.12 },
      { cx: 0.74, cy: 0.52, r: 0.115 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="rkShineClip">
              <path d="M90 98 Q240 44 392 124 Q240 204 90 150 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="234" cy="240" rx="162" ry="12" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Rocket + Cradle Beam (pivots around healthy rear dolly wheel 152,212) -->
          <g class="veh-chassis-tilt" style="transform-origin: 152px 212px;">
            <g class="rocket-dolly">
              <rect x="116" y="182" width="234" height="22" rx="10" fill="#94A3B8" stroke="#3D2616" stroke-width="4.5"/>
              <rect x="148" y="168" width="18" height="18" rx="4" fill="#64748B" stroke="#3D2616" stroke-width="3.5"/>
              <rect x="294" y="168" width="18" height="18" rx="4" fill="#64748B" stroke="#3D2616" stroke-width="3.5"/>
            </g>

            <!-- Rocket ship group (blasts off independently off the dolly!) -->
            <g class="rocket-ship">
              <g class="veh-ready-glow rocket-flames">
                <path d="M82 102 L22 124 L82 146 Z" fill="#F97316" stroke="#EA580C" stroke-width="3.5" stroke-linejoin="round"/>
                <path d="M82 110 L44 124 L82 138 Z" fill="#FACC15"/>
                <path d="M82 117 L60 124 L82 131 Z" fill="#FEF9C3"/>
              </g>

              <!-- Broken/Loose TOP fin with prominent hex bolt -->
              <g class="veh-broken-part" style="transform-origin: 146px 76px;">
                <g class="part-loose-fx">
                  <path d="M98 34 Q108 26 120 32" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                  <path d="M168 44 Q178 40 184 50" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                </g>
                <path d="M132 82 L94 38 L178 74 Z" fill="${p.nose}" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
                <g class="veh-bolt" style="transform-origin: 145px 67px;">
                  <polygon points="145,55 156,61 156,73 145,79 134,73 134,61" fill="#FDE047" stroke="#3D2616" stroke-width="3.5" stroke-linejoin="round"/>
                  <circle cx="145" cy="67" r="4" fill="#CA8A04" stroke="#3D2616" stroke-width="2"/>
                </g>
              </g>

              <!-- Healthy lower fin -->
              <path d="M128 160 L98 182 L166 164 Z" fill="${p.nose}" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>

              <!-- Rocket fuselage -->
              <path d="M90 98 Q240 44 392 124 Q240 204 90 150 Z"
                    fill="${p.body}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M312 87 Q356 103 392 124 Q356 145 312 161 Q328 124 312 87 Z"
                    fill="${p.nose}" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
              <path d="M142 82 L168 77 L168 171 L142 166 Z" fill="${p.band}" stroke="#3D2616" stroke-width="4"/>
              <rect x="76" y="100" width="18" height="48" rx="6" fill="#475569" stroke="#3D2616" stroke-width="4"/>

              <g clip-path="url(#rkShineClip)" class="veh-shine-sweep">
                <polygon points="-80,40 -10,40 -70,210 -140,210" fill="#BAE6FD" opacity="0.6"/>
              </g>

              <!-- Expressive Porthole Window -->
              <circle cx="244" cy="124" r="34" fill="${p.band}" stroke="#3D2616" stroke-width="5"/>
              <circle cx="244" cy="124" r="26" fill="#E0F2FE"/>

              <g class="veh-face veh-face-0">
                <path d="M226 115 Q233 110 239 112" fill="none" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
                <path d="M262 115 Q255 110 249 112" fill="none" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
                <circle cx="233" cy="121" r="4.5" fill="#3D2616"/>
                <circle cx="235" cy="119" r="1.6" fill="#FFFFFF"/>
                <circle cx="255" cy="121" r="4.5" fill="#3D2616"/>
                <circle cx="257" cy="119" r="1.6" fill="#FFFFFF"/>
                <path d="M236 137 Q244 131 252 137" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
              </g>
              <g class="veh-face veh-face-1">
                <circle cx="233" cy="121" r="4.8" fill="#3D2616"/>
                <circle cx="235" cy="119" r="1.6" fill="#FFFFFF"/>
                <circle cx="255" cy="121" r="4.8" fill="#3D2616"/>
                <circle cx="257" cy="119" r="1.6" fill="#FFFFFF"/>
                <path d="M237 134 Q244 137 251 134" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
              </g>
              <g class="veh-face veh-face-2">
                <circle cx="233" cy="119" r="5" fill="#3D2616"/>
                <circle cx="235" cy="117" r="1.8" fill="#FFFFFF"/>
                <circle cx="255" cy="119" r="5" fill="#3D2616"/>
                <circle cx="257" cy="117" r="1.8" fill="#FFFFFF"/>
                <ellipse cx="224" cy="129" rx="5" ry="2.8" fill="#FDA4AF" opacity="0.7"/>
                <ellipse cx="264" cy="129" rx="5" ry="2.8" fill="#FDA4AF" opacity="0.7"/>
                <path d="M234 130 Q244 140 254 130" fill="none" stroke="#3D2616" stroke-width="3.4" stroke-linecap="round"/>
              </g>
              <g class="veh-face veh-face-3">
                <path d="M225 121 Q233 111 241 121" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M247 121 Q255 111 263 121" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
                <ellipse cx="222" cy="129" rx="5.8" ry="3.2" fill="#FDA4AF" opacity="0.88"/>
                <ellipse cx="266" cy="129" rx="5.8" ry="3.2" fill="#FDA4AF" opacity="0.88"/>
                <path d="M233 129 Q244 142 255 129 Z" fill="#F87171" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
              </g>

              <g class="veh-sparkle-stars">
                <text x="190" y="68" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
                <text x="336" y="74" font-size="18" fill="#38BDF8" stroke="#3D2616" stroke-width="0.8">✦</text>
              </g>
            </g>
          </g>

          <!-- Rear healthy dolly wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 152px 212px;">
            <circle cx="152" cy="212" r="24" fill="#334155" stroke="#3D2616" stroke-width="4.5"/>
            <circle cx="152" cy="212" r="10" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.5"/>
            <line x1="152" y1="202" x2="152" y2="222" stroke="#94A3B8" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable dolly wheel (visibly squashed folds + sunk rim!) -->
          <g class="veh-tire-flat" style="transform-origin: 326px 238px;">
            <g class="tire-deflated-folds">
              <path d="M290 234 Q289 221 304 216 Q314 212 326 212 Q338 212 348 216 Q363 221 362 234 Q358 239 326 239 Q294 239 290 234 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
              <path d="M299 231 Q306 226 312 231" fill="none" stroke="#1E293B" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M340 231 Q346 226 353 231" fill="none" stroke="#1E293B" stroke-width="2.8" stroke-linecap="round"/>
              <ellipse cx="326" cy="226" rx="10" ry="6.5" fill="#CBD5E1" stroke="#3D2616" stroke-width="3"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 326px 238px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 326px 212px;">
                <circle cx="326" cy="212" r="24" fill="#334155" stroke="#3D2616" stroke-width="4.5"/>
                <circle cx="326" cy="212" r="10" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.5"/>
                <line x1="326" y1="202" x2="326" y2="222" stroke="#94A3B8" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M366 228 Q376 223 383 229" fill="none" stroke="#0EA5E9" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M368 216 Q379 210 385 215" fill="none" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'boat',
    name: 'Bateau',
    standardized: false,
    accent: '#0284C7',
    palettes: [
      { primary: '#0284C7', keel: '#EF4444', rail: '#FDE047', roof: '#0EA5E9', accent: '#0284C7' },
      { primary: '#10B981', keel: '#F97316', rail: '#FEF08A', roof: '#059669', accent: '#10B981' },
      { primary: '#EF4444', keel: '#1E3A8A', rail: '#FDE047', roof: '#DC2626', accent: '#EF4444' },
      { primary: '#F59E0B', keel: '#0EA5E9', rail: '#FFFFFF', roof: '#D97706', accent: '#D97706' },
      { primary: '#F43F5E', keel: '#0D9488', rail: '#FEF08A', roof: '#E11D48', accent: '#E11D48' }
    ],
    hornLabel: 'TOUUUT !',
    departure: 'drive',
    tiltDeg: 2.6, // leans down toward front-right flat trailer wheel!
    tireHotspot: { x: 0.715, y: 0.825, side: 'right' },
    brokenHotspot: { x: 0.365, y: 0.27 },
    // Strictly clips mud to the tugboat hull (cabin windows stay 100% clear!)
    mudClipPath:
      'M 72 134 L 392 134 Q 376 184 328 190 L 116 190 Q 82 186 72 134 Z',
    mudSpots: [
      { cx: 0.28, cy: 0.62, r: 0.125 },
      { cx: 0.43, cy: 0.63, r: 0.135 },
      { cx: 0.58, cy: 0.63, r: 0.135 },
      { cx: 0.72, cy: 0.61, r: 0.12 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="btShineClip">
              <path d="M 72 134 L 392 134 Q 376 184 328 190 L 116 190 Q 82 186 72 134 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="234" cy="240" rx="164" ry="12" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Boat + Trailer Cradle (pivots around healthy rear trailer wheel 154,212) -->
          <g class="veh-chassis-tilt" style="transform-origin: 154px 212px;">
            <!-- Rolling boat trailer cradle -->
            <rect x="108" y="186" width="248" height="18" rx="9" fill="#94A3B8" stroke="#3D2616" stroke-width="4.5"/>

            <!-- Broken/Loose part: Tugboat smokestack funnel with hex bolt -->
            <g class="veh-broken-part" style="transform-origin: 168px 82px;">
              <g class="part-loose-fx">
                <path d="M138 36 Q130 48 136 60" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M198 36 Q206 48 200 60" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <rect x="150" y="34" width="36" height="52" rx="10" fill="${p.keel}" stroke="#3D2616" stroke-width="4.5"/>
              <rect x="148" y="48" width="40" height="14" rx="4" fill="${p.rail}" stroke="#3D2616" stroke-width="3.5"/>
              <g class="veh-bolt" style="transform-origin: 168px 72px;">
                <polygon points="168,61 178,67 178,77 168,83 158,77 158,67" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.5" stroke-linejoin="round"/>
                <circle cx="168" cy="72" r="3.8" fill="#94A3B8" stroke="#3D2616" stroke-width="2"/>
              </g>
              <!-- Happy steam puffs when ready! -->
              <g class="veh-ready-glow">
                <circle cx="170" cy="20" r="9" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2.5"/>
                <circle cx="188" cy="12" r="12" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2.5"/>
              </g>
            </g>

            <!-- Cozy white wheelhouse cabin (ALWAYS clear of mud!) -->
            <rect x="146" y="78" width="152" height="58" rx="14" fill="#FFFFFF" stroke="#3D2616" stroke-width="4.8"/>
            <rect x="138" y="70" width="168" height="14" rx="7" fill="${p.roof}" stroke="#3D2616" stroke-width="4.2"/>

            <!-- Expressive Wheelhouse Window -->
            <rect x="192" y="88" width="92" height="40" rx="10" fill="#E0F2FE" stroke="#3D2616" stroke-width="3.8"/>

            <g class="veh-face veh-face-0">
              <path d="M214 98 Q221 93 227 95" fill="none" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M262 98 Q255 93 249 95" fill="none" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="222" cy="105" r="4.6" fill="#3D2616"/>
              <circle cx="224" cy="103" r="1.6" fill="#FFFFFF"/>
              <circle cx="254" cy="105" r="4.6" fill="#3D2616"/>
              <circle cx="256" cy="103" r="1.6" fill="#FFFFFF"/>
              <path d="M230 120 Q238 113 246 120" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="222" cy="105" r="4.8" fill="#3D2616"/>
              <circle cx="224" cy="103" r="1.7" fill="#FFFFFF"/>
              <circle cx="254" cy="105" r="4.8" fill="#3D2616"/>
              <circle cx="256" cy="103" r="1.7" fill="#FFFFFF"/>
              <path d="M231 117 Q238 121 245 117" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="222" cy="103" r="5" fill="#3D2616"/>
              <circle cx="224" cy="101" r="2" fill="#FFFFFF"/>
              <circle cx="254" cy="103" r="5" fill="#3D2616"/>
              <circle cx="256" cy="101" r="2" fill="#FFFFFF"/>
              <ellipse cx="212" cy="112" rx="5" ry="2.8" fill="#FDA4AF" opacity="0.7"/>
              <ellipse cx="264" cy="112" rx="5" ry="2.8" fill="#FDA4AF" opacity="0.7"/>
              <path d="M228 113 Q238 123 248 113" fill="none" stroke="#3D2616" stroke-width="3.4" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M214 106 Q222 96 230 106" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
              <path d="M246 106 Q254 96 262 106" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
              <ellipse cx="210" cy="114" rx="6" ry="3.2" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="266" cy="114" rx="6" ry="3.2" fill="#FDA4AF" opacity="0.88"/>
              <path d="M227 112 Q238 125 249 112 Z" fill="#F87171" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
            </g>

            <!-- Cute round lifebuoy hanging on rear cabin -->
            <circle cx="168" cy="110" r="13" fill="#EF4444" stroke="#3D2616" stroke-width="3.5"/>
            <circle cx="168" cy="110" r="6" fill="#FFFFFF" stroke="#3D2616" stroke-width="2.5"/>

            <!-- Boat Hull -->
            <path d="M 68 134 L 396 134 Q 380 186 330 192 L 114 192 Q 78 188 68 134 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Lower hull keel stripe & rail -->
            <path d="M 88 168 L 368 168 Q 354 188 330 192 L 114 192 Q 96 190 88 168 Z"
                  fill="${p.keel}" stroke="#3D2616" stroke-width="3.5"/>
            <rect x="66" y="130" width="332" height="12" rx="6" fill="${p.rail}" stroke="#3D2616" stroke-width="3.5"/>
            <!-- 3 cute portholes on hull -->
            <circle cx="144" cy="154" r="9" fill="#E0F2FE" stroke="#3D2616" stroke-width="3"/>
            <circle cx="232" cy="154" r="9" fill="#E0F2FE" stroke="#3D2616" stroke-width="3"/>
            <circle cx="320" cy="154" r="9" fill="#E0F2FE" stroke="#3D2616" stroke-width="3"/>

            <g clip-path="url(#btShineClip)" class="veh-shine-sweep">
              <polygon points="-80,120 -10,120 -70,210 -140,210" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <g class="veh-sparkle-stars">
              <text x="92" y="114" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="358" y="112" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Rear healthy trailer wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 154px 212px;">
            <circle cx="154" cy="212" r="24" fill="#334155" stroke="#3D2616" stroke-width="4.5"/>
            <circle cx="154" cy="212" r="10" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.5"/>
            <line x1="154" y1="202" x2="154" y2="222" stroke="#94A3B8" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable trailer wheel -->
          <g class="veh-tire-flat" style="transform-origin: 329px 238px;">
            <g class="tire-deflated-folds">
              <path d="M293 234 Q292 221 307 216 Q317 212 329 212 Q341 212 351 216 Q366 221 365 234 Q361 239 329 239 Q297 239 293 234 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
              <path d="M302 231 Q309 226 315 231" fill="none" stroke="#1E293B" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M343 231 Q349 226 356 231" fill="none" stroke="#1E293B" stroke-width="2.8" stroke-linecap="round"/>
              <ellipse cx="329" cy="226" rx="10" ry="6.5" fill="#CBD5E1" stroke="#3D2616" stroke-width="3"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 329px 238px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 329px 212px;">
                <circle cx="329" cy="212" r="24" fill="#334155" stroke="#3D2616" stroke-width="4.5"/>
                <circle cx="329" cy="212" r="10" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.5"/>
                <line x1="329" y1="202" x2="329" y2="222" stroke="#94A3B8" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M369 228 Q379 223 386 229" fill="none" stroke="#0EA5E9" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M371 216 Q382 210 388 215" fill="none" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'moto',
    name: 'Moto',
    standardized: false,
    accent: '#F97316',
    palettes: [
      { primary: '#F97316', dark: '#EA580C', stripe: '#FDE047', accent: '#F97316' },
      { primary: '#EF4444', dark: '#B91C1C', stripe: '#FFFFFF', accent: '#EF4444' },
      { primary: '#3B82F6', dark: '#1D4ED8', stripe: '#FDE047', accent: '#2563EB' },
      { primary: '#22C55E', dark: '#15803D', stripe: '#FEF08A', accent: '#16A34A' },
      { primary: '#A855F7', dark: '#7E22CE', stripe: '#FDE047', accent: '#9333EA' },
      { primary: '#FACC15', dark: '#CA8A04', stripe: '#38BDF8', accent: '#D97706' }
    ],
    hornLabel: 'VROUM !',
    departure: 'drive',
    tiltDeg: 3.1, // leans forward onto its flat front wheel!
    tireHotspot: { x: 0.74, y: 0.795, side: 'right' },
    brokenHotspot: { x: 0.255, y: 0.56 },
    // Strictly clips mud to moto body tank & fairing (headlight face & wheels stay 100% clear!)
    mudClipPath:
      'M 122 128 Q 168 112 240 112 L 296 122 Q 318 148 308 186 L 138 186 Q 112 162 122 128 Z M 136 168 A 36 36 0 1 0 136 240 A 36 36 0 1 0 136 168 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.37, cy: 0.57, r: 0.12 },
      { cx: 0.50, cy: 0.58, r: 0.13 },
      { cx: 0.61, cy: 0.60, r: 0.12 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="mtShineClip">
              <path d="M 122 128 Q 168 112 240 112 L 296 122 Q 318 148 308 186 L 138 186 Q 112 162 122 128 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="236" cy="240" rx="158" ry="12" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Moto Frame (pivots around healthy rear wheel 136,204) -->
          <g class="veh-chassis-tilt" style="transform-origin: 136px 204px;">
            <!-- Broken/Loose part: Chrome exhaust muffler pipe at back with hex bolt! -->
            <g class="veh-broken-part" style="transform-origin: 128px 148px;">
              <g class="part-loose-fx">
                <path d="M68 134 Q60 144 66 156" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M84 124 Q94 118 104 124" fill="none" stroke="#F59E0B" stroke-width="3.6" stroke-linecap="round"/>
              </g>
              <rect x="74" y="138" width="70" height="22" rx="11" fill="#CBD5E1" stroke="#3D2616" stroke-width="4.5"/>
              <rect x="72" y="142" width="14" height="14" rx="5" fill="#475569" stroke="#3D2616" stroke-width="3.5"/>
              <g class="veh-bolt" style="transform-origin: 118px 149px;">
                <polygon points="118,138 128,144 128,154 118,160 108,154 108,144" fill="#FDE047" stroke="#3D2616" stroke-width="3.5" stroke-linejoin="round"/>
                <circle cx="118" cy="149" r="3.8" fill="#CA8A04" stroke="#3D2616" stroke-width="2"/>
              </g>
              <!-- Happy zoom puffs when ready! -->
              <g class="veh-ready-glow">
                <circle cx="56" cy="144" r="9" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2.5"/>
                <circle cx="40" cy="136" r="12" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2.5"/>
              </g>
            </g>

            <!-- Front fork connecting handlebars to front wheel -->
            <line x1="292" y1="90" x2="340" y2="204" stroke="#3D2616" stroke-width="16" stroke-linecap="round"/>
            <line x1="292" y1="90" x2="340" y2="204" stroke="#CBD5E1" stroke-width="8" stroke-linecap="round"/>

            <!-- Sporty moto fairing & fuel tank -->
            <path d="M 118 130 Q 170 110 248 110 L 304 120 Q 326 144 312 188 L 138 188 Q 108 164 118 130 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Racing side stripe -->
            <path d="M 136 154 L 300 144 L 296 160 L 140 168 Z" fill="${p.stripe}" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            <!-- Cozy dark leather seat -->
            <path d="M 138 118 Q 178 128 218 116 Q 222 104 206 102 L 142 104 Q 126 108 138 118 Z"
                  fill="#334155" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
            <!-- Handlebars -->
            <path d="M 264 78 Q 282 72 296 86" fill="none" stroke="#3D2616" stroke-width="11" stroke-linecap="round"/>
            <path d="M 264 78 Q 282 72 296 86" fill="none" stroke="#475569" stroke-width="5" stroke-linecap="round"/>

            <g clip-path="url(#mtShineClip)" class="veh-shine-sweep">
              <polygon points="-80,90 -10,90 -70,210 -140,210" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Expressive Windshield Visor & Headlight Face (ALWAYS clear of mud!) -->
            <path d="M 294 64 Q 344 62 356 104 L 348 130 L 288 126 Z"
                  fill="#E0F2FE" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
            <circle cx="356" cy="126" r="12" fill="#FEF08A" stroke="#3D2616" stroke-width="3.8"/>

            <g class="veh-face veh-face-0">
              <path d="M303 86 Q310 81 316 83" fill="none" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M342 86 Q335 81 329 83" fill="none" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="311" cy="94" r="4.5" fill="#3D2616"/>
              <circle cx="313" cy="92" r="1.5" fill="#FFFFFF"/>
              <circle cx="335" cy="94" r="4.5" fill="#3D2616"/>
              <circle cx="337" cy="92" r="1.5" fill="#FFFFFF"/>
              <path d="M315 110 Q323 103 331 110" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="311" cy="94" r="4.8" fill="#3D2616"/>
              <circle cx="313" cy="92" r="1.6" fill="#FFFFFF"/>
              <circle cx="335" cy="94" r="4.8" fill="#3D2616"/>
              <circle cx="337" cy="92" r="1.6" fill="#FFFFFF"/>
              <path d="M316 108 Q323 112 330 108" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="311" cy="92" r="5" fill="#3D2616"/>
              <circle cx="313" cy="90" r="2" fill="#FFFFFF"/>
              <circle cx="335" cy="92" r="5" fill="#3D2616"/>
              <circle cx="337" cy="90" r="2" fill="#FFFFFF"/>
              <ellipse cx="303" cy="102" rx="4.5" ry="2.6" fill="#FDA4AF" opacity="0.72"/>
              <ellipse cx="343" cy="102" rx="4.5" ry="2.6" fill="#FDA4AF" opacity="0.72"/>
              <path d="M314 103 Q323 114 332 103" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M304 95 Q311 85 318 95" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
              <path d="M328 95 Q335 85 342 95" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>
              <ellipse cx="301" cy="103" rx="5.2" ry="3" fill="#FDA4AF" opacity="0.9"/>
              <ellipse cx="345" cy="103" rx="5.2" ry="3" fill="#FDA4AF" opacity="0.9"/>
              <path d="M314 102 Q323 115 332 102 Z" fill="#F87171" stroke="#3D2616" stroke-width="2.8" stroke-linejoin="round"/>
            </g>

            <!-- Front curved fender -->
            <path d="M 304 176 Q 340 152 374 178" fill="none" stroke="${p.dark}" stroke-width="11" stroke-linecap="round"/>
            <path d="M 304 176 Q 340 152 374 178" fill="none" stroke="#3D2616" stroke-width="3.8" stroke-linecap="round"/>

            <g class="veh-sparkle-stars">
              <text x="196" y="96" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="364" y="88" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Rear healthy moto wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 136px 204px;">
            <circle cx="136" cy="204" r="36" fill="#334155" stroke="#3D2616" stroke-width="5"/>
            <circle cx="136" cy="204" r="18" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
            <line x1="136" y1="188" x2="136" y2="220" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="120" y1="204" x2="152" y2="204" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="136" cy="204" r="6.5" fill="${p.primary}" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable moto wheel -->
          <g class="veh-tire-flat" style="transform-origin: 340px 240px;">
            <g class="tire-deflated-folds">
              <path d="M292 236 Q290 222 306 214 Q322 205 340 205 Q358 205 374 214 Q390 222 388 236 Q384 242 340 242 Q296 242 292 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M302 233 Q311 227 318 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M362 233 Q369 227 378 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="340" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="340" cy="224" rx="5" ry="3.4" fill="${p.primary}" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 340px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 340px 204px;">
                <circle cx="340" cy="204" r="36" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="340" cy="204" r="18" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="340" y1="188" x2="340" y2="220" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="324" y1="204" x2="356" y2="204" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="340" cy="204" r="6.5" fill="${p.primary}" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M390 228 Q400 223 408 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M393 216 Q404 209 412 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'ambulance',
    name: 'Ambulance',
    standardized: true,
    accent: '#EF4444',
    hornLabel: 'PIM-PON !',
    departure: 'drive',
    tiltDeg: 2.8, // leans down toward front-right flat tire!
    tireHotspot: { x: 0.743, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.48, y: 0.275 },
    // Strictly clips mud to white rescue van body (tilted windshield & rear wheel excluded!)
    mudClipPath:
      'M 58 106 Q 58 88 78 88 L 270 88 L 270 162 L 398 162 L 404 176 Q 406 190 394 200 L 58 200 Z M 134 170 A 36 36 0 1 0 134 242 A 36 36 0 1 0 134 170 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.21, cy: 0.54, r: 0.13 },
      { cx: 0.37, cy: 0.56, r: 0.14 },
      { cx: 0.51, cy: 0.54, r: 0.13 },
      { cx: 0.66, cy: 0.70, r: 0.12 },
      { cx: 0.78, cy: 0.70, r: 0.11 }
    ],
    renderSVG() {
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="amShineClip">
              <path d="M 56 88 L 348 88 Q 384 88 394 128 L 404 168 Q 408 188 396 202 L 56 202 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="232" cy="240" rx="176" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Ambulance Body (pivots around healthy rear wheel 134,206) -->
          <g class="veh-chassis-tilt" style="transform-origin: 134px 206px;">
            <!-- Broken/Loose part: Roof emergency lightbar with hex bolt -->
            <g class="veh-broken-part" style="transform-origin: 220px 80px;">
              <g class="part-loose-fx">
                <path d="M168 54 Q178 46 190 52" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M250 52 Q262 46 270 54" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <rect x="176" y="64" width="88" height="20" rx="10" fill="#38BDF8" stroke="#3D2616" stroke-width="4.2"/>
              <rect x="206" y="64" width="28" height="20" fill="#FFFFFF" stroke="#3D2616" stroke-width="3.5"/>
              <g class="veh-bolt" style="transform-origin: 220px 74px;">
                <polygon points="220,63 230,69 230,79 220,85 210,79 210,69" fill="#FDE047" stroke="#3D2616" stroke-width="3.4" stroke-linejoin="round"/>
                <circle cx="220" cy="74" r="3.6" fill="#CA8A04" stroke="#3D2616" stroke-width="2"/>
              </g>
              <!-- Flashing emergency light rays when ready! -->
              <g class="veh-ready-glow">
                <line x1="220" y1="54" x2="220" y2="36" stroke="#38BDF8" stroke-width="5.5" stroke-linecap="round"/>
                <line x1="194" y1="58" x2="180" y2="44" stroke="#EF4444" stroke-width="5.5" stroke-linecap="round"/>
                <line x1="246" y1="58" x2="260" y2="44" stroke="#EF4444" stroke-width="5.5" stroke-linecap="round"/>
              </g>
            </g>

            <!-- Crisp white rescue van silhouette -->
            <path d="M 56 106 Q 56 84 80 84 L 348 84 Q 384 84 394 126 L 404 166 Q 408 188 396 202 L 56 202 Z"
                  fill="#FFFFFF" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Bold red rescue stripe -->
            <rect x="60" y="158" width="340" height="18" rx="6" fill="#EF4444" stroke="#3D2616" stroke-width="3.5"/>
            <!-- Iconic bright Red Cross medical emblem -->
            <g transform="translate(132, 102)">
              <rect x="16" y="0" width="18" height="48" rx="5" fill="#EF4444" stroke="#3D2616" stroke-width="3.5"/>
              <rect x="1" y="15" width="48" height="18" rx="5" fill="#EF4444" stroke="#3D2616" stroke-width="3.5"/>
              <rect x="18.5" y="15" width="13" height="18" fill="#EF4444"/>
            </g>

            <g clip-path="url(#amShineClip)" class="veh-shine-sweep">
              <polygon points="-80,70 -10,70 -70,220 -140,220" fill="#BAE6FD" opacity="0.6"/>
            </g>

            <!-- Expressive Windshield (ALWAYS clear of mud!) -->
            <path d="M 278 96 L 348 96 Q 372 96 378 124 L 382 146 L 278 146 Z"
                  fill="#E0F2FE" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>

            <g class="veh-face veh-face-0">
              <path d="M304 116 Q312 110 320 112" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M360 116 Q352 110 344 112" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="313" cy="123" r="5" fill="#3D2616"/>
              <circle cx="315" cy="121" r="1.8" fill="#FFFFFF"/>
              <circle cx="351" cy="123" r="5" fill="#3D2616"/>
              <circle cx="353" cy="121" r="1.8" fill="#FFFFFF"/>
              <path d="M322 139 Q332 132 342 139" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="313" cy="122" r="5.2" fill="#3D2616"/>
              <circle cx="315" cy="120" r="1.8" fill="#FFFFFF"/>
              <circle cx="351" cy="122" r="5.2" fill="#3D2616"/>
              <circle cx="353" cy="120" r="1.8" fill="#FFFFFF"/>
              <path d="M324 135 Q332 139 340 135" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="313" cy="120" r="5.5" fill="#3D2616"/>
              <circle cx="315" cy="118" r="2.2" fill="#FFFFFF"/>
              <circle cx="351" cy="120" r="5.5" fill="#3D2616"/>
              <circle cx="353" cy="118" r="2.2" fill="#FFFFFF"/>
              <ellipse cx="302" cy="129" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <ellipse cx="362" cy="129" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <path d="M320 131 Q332 142 344 131" fill="none" stroke="#3D2616" stroke-width="3.5" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M304 123 Q313 111 322 123" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M342 123 Q351 111 360 123" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <ellipse cx="300" cy="131" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="364" cy="131" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <path d="M319 129 Q332 144 345 129 Z" fill="#F87171" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            </g>

            <circle cx="399" cy="176" r="10" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>
            <rect x="46" y="190" width="368" height="16" rx="8" fill="#E2E8F0" stroke="#3D2616" stroke-width="4"/>

            <g class="veh-sparkle-stars">
              <text x="84" y="102" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="378" y="96" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Rear healthy wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 134px 206px;">
            <circle cx="134" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
            <circle cx="134" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
            <line x1="134" y1="191" x2="134" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="119" y1="206" x2="149" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="134" cy="206" r="6.5" fill="#EF4444" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable wheel -->
          <g class="veh-tire-flat" style="transform-origin: 342px 240px;">
            <g class="tire-deflated-folds">
              <path d="M294 236 Q292 222 308 214 Q324 205 342 205 Q360 205 376 214 Q392 222 390 236 Q386 242 342 242 Q298 242 294 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M304 233 Q313 227 320 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M364 233 Q371 227 380 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="342" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="342" cy="224" rx="5" ry="3.4" fill="#EF4444" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 342px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 342px 206px;">
                <circle cx="342" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="342" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="342" y1="191" x2="342" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="327" y1="206" x2="357" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="342" cy="206" r="6.5" fill="#EF4444" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M392 228 Q402 223 410 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M395 216 Q406 209 414 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'car',
    name: 'Voiture',
    standardized: false,
    accent: '#3B82F6',
    palettes: [
      { primary: '#38BDF8', stripe: '#FEF08A', bag: '#F59E0B', bagDark: '#B45309', accent: '#0284C7' },
      { primary: '#F43F5E', stripe: '#FFFFFF', bag: '#FACC15', bagDark: '#CA8A04', accent: '#E11D48' },
      { primary: '#34D399', stripe: '#FEF08A', bag: '#FB923C', bagDark: '#C2410C', accent: '#059669' },
      { primary: '#FACC15', stripe: '#FFFFFF', bag: '#0EA5E9', bagDark: '#0369A1', accent: '#D97706' },
      { primary: '#A78BFA', stripe: '#FEF08A', bag: '#F472B6', bagDark: '#BE185D', accent: '#7C3AED' },
      { primary: '#FB923C', stripe: '#FFFFFF', bag: '#38BDF8', bagDark: '#0284C7', accent: '#EA580C' }
    ],
    hornLabel: 'TUT-TUT !',
    departure: 'drive',
    tiltDeg: 2.7,
    tireHotspot: { x: 0.72, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.48, y: 0.27 },
    // Strictly clips mud to lower rounded car doors & hood (windows & rear wheel excluded!)
    mudClipPath:
      'M 64 146 L 392 146 Q 406 164 398 198 L 62 198 Q 52 172 64 146 Z M 136 170 A 35 35 0 1 0 136 240 A 35 35 0 1 0 136 170 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.24, cy: 0.65, r: 0.12 },
      { cx: 0.42, cy: 0.67, r: 0.13 },
      { cx: 0.56, cy: 0.67, r: 0.13 },
      { cx: 0.73, cy: 0.66, r: 0.12 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="crShineClip">
              <path d="M 60 156 Q 74 134 114 132 L 146 84 Q 212 68 296 84 L 336 134 Q 388 138 400 168 L 400 200 L 60 200 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="232" cy="240" rx="174" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Family Car Body (pivots around healthy rear wheel 136,206) -->
          <g class="veh-chassis-tilt" style="transform-origin: 136px 206px;">
            <!-- Broken/Loose part: Cute roof luggage rack & suitcase with hex bolt -->
            <g class="veh-broken-part" style="transform-origin: 220px 76px;">
              <g class="part-loose-fx">
                <path d="M156 54 Q166 46 178 52" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M264 52 Q276 46 284 54" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <rect x="176" y="46" width="88" height="28" rx="9" fill="${p.bag}" stroke="#3D2616" stroke-width="4.2"/>
              <line x1="202" y1="46" x2="202" y2="74" stroke="${p.bagDark}" stroke-width="4"/>
              <line x1="238" y1="46" x2="238" y2="74" stroke="${p.bagDark}" stroke-width="4"/>
              <rect x="164" y="68" width="112" height="10" rx="5" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.8"/>
              <g class="veh-bolt" style="transform-origin: 220px 73px;">
                <polygon points="220,62 230,68 230,78 220,84 210,78 210,68" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.5" stroke-linejoin="round"/>
                <circle cx="220" cy="73" r="3.6" fill="#94A3B8" stroke="#3D2616" stroke-width="2"/>
              </g>
            </g>

            <!-- Rounded friendly car silhouette -->
            <path d="M 60 164 Q 68 134 114 132 L 146 84 Q 214 68 298 84 L 338 132 Q 392 138 402 170 L 402 200 L 60 200 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Racing belt -->
            <rect x="64" y="166" width="334" height="12" rx="6" fill="${p.stripe}" stroke="#3D2616" stroke-width="3.2"/>

            <g clip-path="url(#crShineClip)" class="veh-shine-sweep">
              <polygon points="-80,70 -10,70 -70,220 -140,220" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Rear side window -->
            <path d="M 154 94 L 204 92 L 204 136 L 128 136 Z" fill="#E0F2FE" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>
            <!-- Expressive Front Windshield Window (ALWAYS clear of mud!) -->
            <path d="M 218 92 L 290 94 L 322 136 L 218 136 Z" fill="#E0F2FE" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>

            <g class="veh-face veh-face-0">
              <path d="M242 108 Q249 102 256 104" fill="none" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M294 108 Q287 102 280 104" fill="none" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="250" cy="115" r="4.8" fill="#3D2616"/>
              <circle cx="252" cy="113" r="1.6" fill="#FFFFFF"/>
              <circle cx="286" cy="115" r="4.8" fill="#3D2616"/>
              <circle cx="288" cy="113" r="1.6" fill="#FFFFFF"/>
              <path d="M259 130 Q268 123 277 130" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="250" cy="115" r="5" fill="#3D2616"/>
              <circle cx="252" cy="113" r="1.7" fill="#FFFFFF"/>
              <circle cx="286" cy="115" r="5" fill="#3D2616"/>
              <circle cx="288" cy="113" r="1.7" fill="#FFFFFF"/>
              <path d="M260 127 Q268 131 276 127" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="250" cy="113" r="5.2" fill="#3D2616"/>
              <circle cx="252" cy="111" r="2" fill="#FFFFFF"/>
              <circle cx="286" cy="113" r="5.2" fill="#3D2616"/>
              <circle cx="288" cy="111" r="2" fill="#FFFFFF"/>
              <ellipse cx="240" cy="122" rx="5" ry="2.8" fill="#FDA4AF" opacity="0.7"/>
              <ellipse cx="296" cy="122" rx="5" ry="2.8" fill="#FDA4AF" opacity="0.7"/>
              <path d="M257 123 Q268 133 279 123" fill="none" stroke="#3D2616" stroke-width="3.4" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M242 116 Q250 105 258 116" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>
              <path d="M278 116 Q286 105 294 116" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>
              <ellipse cx="238" cy="124" rx="6" ry="3.4" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="298" cy="124" rx="6" ry="3.4" fill="#FDA4AF" opacity="0.88"/>
              <path d="M256 122 Q268 135 280 122 Z" fill="#F87171" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
            </g>

            <!-- Headlight glow + bumper -->
            <circle cx="394" cy="166" r="11" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>
            <g class="veh-ready-glow">
              <line x1="412" y1="166" x2="428" y2="166" stroke="#FACC15" stroke-width="5" stroke-linecap="round"/>
              <line x1="410" y1="152" x2="424" y2="144" stroke="#FACC15" stroke-width="4.5" stroke-linecap="round"/>
              <line x1="410" y1="180" x2="424" y2="188" stroke="#FACC15" stroke-width="4.5" stroke-linecap="round"/>
            </g>
            <rect x="50" y="190" width="360" height="15" rx="7.5" fill="#E2E8F0" stroke="#3D2616" stroke-width="4"/>

            <g class="veh-sparkle-stars">
              <text x="104" y="102" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="348" y="106" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Rear healthy wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 136px 206px;">
            <circle cx="136" cy="206" r="33" fill="#334155" stroke="#3D2616" stroke-width="5"/>
            <circle cx="136" cy="206" r="16" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
            <line x1="136" y1="191" x2="136" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="121" y1="206" x2="151" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="136" cy="206" r="6" fill="${p.primary}" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable wheel -->
          <g class="veh-tire-flat" style="transform-origin: 332px 240px;">
            <g class="tire-deflated-folds">
              <path d="M284 236 Q282 222 298 214 Q314 205 332 205 Q350 205 366 214 Q382 222 380 236 Q376 242 332 242 Q288 242 284 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M294 233 Q303 227 310 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M354 233 Q361 227 370 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="332" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="332" cy="224" rx="5" ry="3.4" fill="${p.primary}" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 332px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 332px 206px;">
                <circle cx="332" cy="206" r="33" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="332" cy="206" r="16" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="332" y1="191" x2="332" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="317" y1="206" x2="347" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="332" cy="206" r="6" fill="${p.primary}" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M382 228 Q392 223 400 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M385 216 Q396 209 404 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'police',
    name: 'Voiture de Police',
    standardized: true,
    accent: '#1D4ED8',
    hornLabel: 'WII-WUU !',
    departure: 'drive',
    tiltDeg: 2.7,
    tireHotspot: { x: 0.725, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.48, y: 0.27 },
    mudClipPath:
      'M 60 144 L 396 144 Q 408 164 400 198 L 58 198 Q 50 172 60 144 Z M 134 170 A 35 35 0 1 0 134 240 A 35 35 0 1 0 134 170 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.23, cy: 0.65, r: 0.12 },
      { cx: 0.42, cy: 0.67, r: 0.135 },
      { cx: 0.56, cy: 0.67, r: 0.135 },
      { cx: 0.73, cy: 0.66, r: 0.12 }
    ],
    renderSVG() {
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="plShineClip">
              <path d="M 56 154 Q 68 134 110 132 L 146 84 L 298 84 L 336 132 Q 390 136 404 166 L 404 200 L 56 200 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="232" cy="240" rx="176" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Police Car Body (pivots around healthy rear wheel 134,206) -->
          <g class="veh-chassis-tilt" style="transform-origin: 134px 206px;">
            <!-- Broken/Loose part: Red & Blue Police Lightbar with hex bolt -->
            <g class="veh-broken-part" style="transform-origin: 220px 76px;">
              <g class="part-loose-fx">
                <path d="M168 54 Q178 46 190 52" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M250 52 Q262 46 270 54" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <path d="M 176 76 Q 176 60 192 60 L 220 60 L 220 82 L 176 82 Z" fill="#EF4444" stroke="#3D2616" stroke-width="4"/>
              <path d="M 220 60 L 248 60 Q 264 60 264 76 L 264 82 L 220 82 Z" fill="#2563EB" stroke="#3D2616" stroke-width="4"/>
              <g class="veh-bolt" style="transform-origin: 220px 72px;">
                <polygon points="220,61 230,67 230,77 220,83 210,77 210,67" fill="#FDE047" stroke="#3D2616" stroke-width="3.5" stroke-linejoin="round"/>
                <circle cx="220" cy="72" r="3.6" fill="#CA8A04" stroke="#3D2616" stroke-width="2"/>
              </g>
              <g class="veh-ready-glow">
                <line x1="220" y1="50" x2="220" y2="32" stroke="#FACC15" stroke-width="5.5" stroke-linecap="round"/>
                <line x1="192" y1="54" x2="178" y2="40" stroke="#EF4444" stroke-width="5.5" stroke-linecap="round"/>
                <line x1="248" y1="54" x2="262" y2="40" stroke="#38BDF8" stroke-width="5.5" stroke-linecap="round"/>
              </g>
            </g>

            <!-- Classic Navy & White Patrol Car Body -->
            <path d="M 56 162 Q 66 134 110 132 L 146 84 L 298 84 L 336 132 Q 392 136 404 168 L 404 200 L 56 200 Z"
                  fill="#1E3A8A" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Crisp white patrol door panel & roof -->
            <path d="M 146 84 L 298 84 L 326 132 L 320 198 L 154 198 L 146 132 Z"
                  fill="#FFFFFF" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>
            <!-- Blue & gold patrol stripe + sheriff star badge -->
            <rect x="60" y="164" width="340" height="12" rx="4" fill="#38BDF8" stroke="#3D2616" stroke-width="3"/>
            <polygon points="236,144 240,153 250,154 242,160 244,170 236,165 228,170 230,160 222,154 232,153"
                     fill="#FACC15" stroke="#3D2616" stroke-width="2.6" stroke-linejoin="round"/>

            <g clip-path="url(#plShineClip)" class="veh-shine-sweep">
              <polygon points="-80,70 -10,70 -70,220 -140,220" fill="#BAE6FD" opacity="0.58"/>
            </g>

            <!-- Rear window & Expressive Front Windshield (ALWAYS clear of mud!) -->
            <path d="M 154 94 L 204 94 L 204 134 L 128 134 Z" fill="#E0F2FE" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>
            <path d="M 218 94 L 290 94 L 322 134 L 218 134 Z" fill="#E0F2FE" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>

            <g class="veh-face veh-face-0">
              <path d="M242 108 Q249 102 256 104" fill="none" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M294 108 Q287 102 280 104" fill="none" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="250" cy="115" r="4.8" fill="#3D2616"/>
              <circle cx="252" cy="113" r="1.6" fill="#FFFFFF"/>
              <circle cx="286" cy="115" r="4.8" fill="#3D2616"/>
              <circle cx="288" cy="113" r="1.6" fill="#FFFFFF"/>
              <path d="M259 129 Q268 122 277 129" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="250" cy="115" r="5" fill="#3D2616"/>
              <circle cx="252" cy="113" r="1.7" fill="#FFFFFF"/>
              <circle cx="286" cy="115" r="5" fill="#3D2616"/>
              <circle cx="288" cy="113" r="1.7" fill="#FFFFFF"/>
              <path d="M260 126 Q268 130 276 126" fill="none" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="250" cy="113" r="5.2" fill="#3D2616"/>
              <circle cx="252" cy="111" r="2" fill="#FFFFFF"/>
              <circle cx="286" cy="113" r="5.2" fill="#3D2616"/>
              <circle cx="288" cy="111" r="2" fill="#FFFFFF"/>
              <ellipse cx="240" cy="122" rx="5" ry="2.8" fill="#FDA4AF" opacity="0.7"/>
              <ellipse cx="296" cy="122" rx="5" ry="2.8" fill="#FDA4AF" opacity="0.7"/>
              <path d="M257 122 Q268 132 279 122" fill="none" stroke="#3D2616" stroke-width="3.4" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M242 115 Q250 104 258 115" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>
              <path d="M278 115 Q286 104 294 115" fill="none" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>
              <ellipse cx="238" cy="123" rx="6" ry="3.4" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="298" cy="123" rx="6" ry="3.4" fill="#FDA4AF" opacity="0.88"/>
              <path d="M256 121 Q268 134 280 121 Z" fill="#F87171" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
            </g>

            <circle cx="396" cy="166" r="10" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>
            <rect x="48" y="190" width="364" height="15" rx="7.5" fill="#E2E8F0" stroke="#3D2616" stroke-width="4"/>

            <g class="veh-sparkle-stars">
              <text x="100" y="102" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="348" y="106" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Rear healthy wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 134px 206px;">
            <circle cx="134" cy="206" r="33" fill="#334155" stroke="#3D2616" stroke-width="5"/>
            <circle cx="134" cy="206" r="16" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
            <line x1="134" y1="191" x2="134" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="119" y1="206" x2="149" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="134" cy="206" r="6" fill="#2563EB" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable wheel -->
          <g class="veh-tire-flat" style="transform-origin: 334px 240px;">
            <g class="tire-deflated-folds">
              <path d="M286 236 Q284 222 300 214 Q316 205 334 205 Q352 205 368 214 Q384 222 382 236 Q378 242 334 242 Q290 242 286 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M296 233 Q305 227 312 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M356 233 Q363 227 372 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="334" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="334" cy="224" rx="5" ry="3.4" fill="#2563EB" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 334px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 334px 206px;">
                <circle cx="334" cy="206" r="33" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="334" cy="206" r="16" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="334" y1="191" x2="334" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="319" y1="206" x2="349" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="334" cy="206" r="6" fill="#2563EB" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M384 228 Q394 223 402 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M387 216 Q398 209 406 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'excavator',
    name: 'Pelleteuse',
    standardized: false,
    accent: '#F59E0B',
    palettes: [
      { primary: '#FACC15', dark: '#CA8A04', stripe: '#334155', arm: '#F59E0B', accent: '#EAB308' },
      { primary: '#FB923C', dark: '#C2410C', stripe: '#FEF08A', arm: '#EA580C', accent: '#F97316' },
      { primary: '#22C55E', dark: '#15803D', stripe: '#FDE047', arm: '#16A34A', accent: '#16A34A' },
      { primary: '#38BDF8', dark: '#0284C7', stripe: '#FDE047', arm: '#0EA5E9', accent: '#0284C7' },
      { primary: '#F87171', dark: '#B91C1C', stripe: '#FEF08A', arm: '#EF4444', accent: '#EF4444' }
    ],
    hornLabel: 'BIP-BIP !',
    departure: 'drive',
    tiltDeg: 2.8, // leans forward onto its flat front wheel!
    tireHotspot: { x: 0.583, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.745, y: 0.305 },
    // Clips mud strictly to rear counterweight & lower undercarriage skirt (cab windshield stays 100% spotless!)
    mudClipPath:
      'M 58 116 Q 58 104 72 104 L 170 104 L 170 152 L 314 152 Q 320 164 314 196 L 60 196 Z M 118 170 A 36 36 0 1 0 118 242 A 36 36 0 1 0 118 170 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.21, cy: 0.54, r: 0.125 },
      { cx: 0.33, cy: 0.58, r: 0.13 },
      { cx: 0.45, cy: 0.67, r: 0.12 },
      { cx: 0.59, cy: 0.67, r: 0.115 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="exShineClip">
              <path d="M 58 114 Q 58 102 74 102 L 166 102 L 166 68 Q 166 58 182 58 L 260 58 Q 278 58 284 82 L 296 146 L 316 154 L 316 196 L 58 196 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="206" cy="240" rx="152" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Excavator Chassis (pivots around healthy rear wheel 118,206) -->
          <g class="veh-chassis-tilt" style="transform-origin: 118px 206px;">
            <!-- Broken/Loose part: Articulated Hydraulic Digging Boom & Toothed Bucket with prominent hex bolt! -->
            <g class="veh-broken-part" style="transform-origin: 274px 128px;">
              <g class="part-loose-fx">
                <path d="M312 36 Q326 26 340 32" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M366 44 Q378 46 382 58" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <!-- Hydraulic piston rod -->
              <line x1="286" y1="114" x2="328" y2="78" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
              <!-- Main articulated digging boom arm -->
              <path d="M 272 138 L 328 58 Q 338 46 352 56 L 402 120 L 386 132 L 340 76 L 288 152 Z"
                    fill="${p.arm}" stroke="#3D2616" stroke-width="4.8" stroke-linejoin="round"/>
              <!-- Curved steel excavator digging bucket with 3 chunky teeth -->
              <path d="M 380 124 L 424 118 Q 436 146 416 168 L 372 162 Q 382 146 380 124 Z"
                    fill="#64748B" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
              <path d="M 372 162 L 362 170 L 378 168 M 388 164 L 380 174 L 396 168 M 404 166 L 398 176 L 414 168"
                    fill="#CBD5E1" stroke="#3D2616" stroke-width="3" stroke-linejoin="round"/>
              <!-- Joint pins & prominent hex bolt at boom elbow -->
              <circle cx="392" cy="125" r="7" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.2"/>
              <g class="veh-bolt" style="transform-origin: 342px 72px;">
                <polygon points="342,58 354,65 354,79 342,86 330,79 330,65" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
                <circle cx="342" cy="72" r="4.8" fill="#94A3B8" stroke="#3D2616" stroke-width="2.4"/>
              </g>
            </g>

            <!-- Amber roof safety beacon -->
            <g class="veh-siren">
              <path d="M206 54 C206 36 234 36 234 54 Z" fill="#F97316" stroke="#3D2616" stroke-width="3.8"/>
              <path d="M214 49 Q215 42 220 41" fill="none" stroke="#FEF08A" stroke-width="2.8" stroke-linecap="round"/>
              <rect x="200" y="52" width="40" height="9" rx="4" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.2"/>
              <g class="veh-ready-glow">
                <line x1="220" y1="28" x2="220" y2="12" stroke="#FACC15" stroke-width="5.2" stroke-linecap="round"/>
                <line x1="196" y1="36" x2="184" y2="24" stroke="#F97316" stroke-width="5" stroke-linecap="round"/>
                <line x1="244" y1="36" x2="256" y2="24" stroke="#F97316" stroke-width="5" stroke-linecap="round"/>
              </g>
            </g>

            <!-- Rear counterweight engine house -->
            <path d="M 56 118 Q 56 102 74 102 L 176 102 L 176 172 L 56 172 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Hazard / decorative side stripe on counterweight -->
            <rect x="64" y="136" width="98" height="16" rx="6" fill="${p.stripe}" stroke="#3D2616" stroke-width="3.2"/>
            <!-- Exhaust vent grille -->
            <rect x="74" y="114" width="46" height="14" rx="5" fill="${p.dark}" stroke="#3D2616" stroke-width="2.8"/>

            <!-- Operator Cab -->
            <path d="M 164 60 L 258 60 Q 280 60 286 90 L 296 154 L 296 174 L 164 174 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>

            <!-- Heavy lower undercarriage chassis skirt -->
            <rect x="54" y="164" width="264" height="34" rx="14" fill="#475569" stroke="#3D2616" stroke-width="4.8"/>
            <rect x="66" y="172" width="240" height="12" rx="6" fill="${p.dark}" opacity="0.55"/>

            <g clip-path="url(#exShineClip)" class="veh-shine-sweep">
              <polygon points="-80,50 -10,50 -70,210 -140,210" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Big Expressive Operator Windshield (ALWAYS 100% clear of mud!) -->
            <path d="M 178 74 L 252 74 Q 268 74 274 98 L 280 140 L 178 140 Z"
                  fill="#E0F2FE" stroke="#3D2616" stroke-width="4.2" stroke-linejoin="round"/>

            <!-- 4 Progressive Emotional Faces -->
            <g class="veh-face veh-face-0">
              <path d="M201 98 Q209 92 217 94" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M257 98 Q249 92 241 94" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="210" cy="105" r="5" fill="#3D2616"/>
              <circle cx="212" cy="103" r="1.8" fill="#FFFFFF"/>
              <circle cx="248" cy="105" r="5" fill="#3D2616"/>
              <circle cx="250" cy="103" r="1.8" fill="#FFFFFF"/>
              <path d="M219 124 Q229 117 239 124" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="210" cy="105" r="5.2" fill="#3D2616"/>
              <circle cx="212" cy="103" r="1.8" fill="#FFFFFF"/>
              <circle cx="248" cy="105" r="5.2" fill="#3D2616"/>
              <circle cx="250" cy="103" r="1.8" fill="#FFFFFF"/>
              <path d="M221 120 Q229 124 237 120" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="210" cy="103" r="5.5" fill="#3D2616"/>
              <circle cx="212" cy="101" r="2.2" fill="#FFFFFF"/>
              <circle cx="248" cy="103" r="5.5" fill="#3D2616"/>
              <circle cx="250" cy="101" r="2.2" fill="#FFFFFF"/>
              <ellipse cx="199" cy="113" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <ellipse cx="259" cy="113" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <path d="M217 115 Q229 126 241 115" fill="none" stroke="#3D2616" stroke-width="3.5" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M201 106 Q210 94 219 106" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M239 106 Q248 94 257 106" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <ellipse cx="197" cy="115" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="261" cy="115" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <path d="M216 113 Q229 128 242 113 Z" fill="#F87171" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            </g>

            <g class="veh-sparkle-stars">
              <text x="82" y="92" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="292" y="76" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Rear healthy construction wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 118px 206px;">
            <circle cx="118" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
            <circle cx="118" cy="206" r="17" fill="${p.primary}" stroke="#3D2616" stroke-width="4"/>
            <line x1="118" y1="191" x2="118" y2="221" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
            <line x1="103" y1="206" x2="133" y2="206" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
            <circle cx="118" cy="206" r="6" fill="#F8FAFC" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable construction wheel -->
          <g class="veh-tire-flat" style="transform-origin: 268px 240px;">
            <g class="tire-deflated-folds">
              <path d="M220 236 Q218 222 234 214 Q250 205 268 205 Q286 205 302 214 Q318 222 316 236 Q312 242 268 242 Q224 242 220 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M230 233 Q239 227 246 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M290 233 Q297 227 306 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="268" cy="224" rx="14" ry="9" fill="${p.primary}" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="268" cy="224" rx="5" ry="3.4" fill="#F8FAFC" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 268px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 268px 206px;">
                <circle cx="268" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="268" cy="206" r="17" fill="${p.primary}" stroke="#3D2616" stroke-width="4"/>
                <line x1="268" y1="191" x2="268" y2="221" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
                <line x1="253" y1="206" x2="283" y2="206" stroke="#3D2616" stroke-width="3" stroke-linecap="round"/>
                <circle cx="268" cy="206" r="6" fill="#F8FAFC" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M318 228 Q328 223 336 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M321 216 Q332 209 340 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'dumptruck',
    name: 'Camion-Benne',
    standardized: false,
    accent: '#F59E0B',
    palettes: [
      { primary: '#FBBF24', cab: '#F59E0B', dark: '#B45309', stripe: '#FEF08A', accent: '#F59E0B' },
      { primary: '#FB923C', cab: '#F97316', dark: '#C2410C', stripe: '#FDE047', accent: '#EA580C' },
      { primary: '#38BDF8', cab: '#0EA5E9', dark: '#0369A1', stripe: '#FDE047', accent: '#0284C7' },
      { primary: '#34D399', cab: '#10B981', dark: '#047857', stripe: '#FEF08A', accent: '#059669' },
      { primary: '#F87171', cab: '#EF4444', dark: '#B91C1C', stripe: '#FDE047', accent: '#EF4444' }
    ],
    hornLabel: 'POUET !',
    departure: 'drive',
    tiltDeg: 2.8, // leans down toward front-right flat tire!
    tireHotspot: { x: 0.743, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.345, y: 0.415 },
    // Clips mud strictly to heavy stationary chassis frame & lower cab skirt (dump bed tilts cleanly & windshield stays 100% spotless even while tilted!)
    mudClipPath:
      'M 54 150 L 264 150 L 264 162 L 398 162 L 404 176 Q 406 188 394 200 L 54 200 Z M 134 170 A 36 36 0 1 0 134 242 A 36 36 0 1 0 134 170 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.21, cy: 0.67, r: 0.115 },
      { cx: 0.38, cy: 0.68, r: 0.125 },
      { cx: 0.54, cy: 0.69, r: 0.12 },
      { cx: 0.72, cy: 0.72, r: 0.105 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="dtShineClip">
              <path d="M 54 148 L 260 148 L 260 84 L 354 84 Q 388 84 396 124 L 406 164 Q 410 184 398 202 L 54 202 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="232" cy="240" rx="178" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Dump Truck Chassis (pivots around healthy rear wheel 134,206) -->
          <g class="veh-chassis-tilt" style="transform-origin: 134px 206px;">
            <!-- Broken/Loose part: Big heavy trapezoidal dump bed full of sand & pebbles with prominent hex bolt! -->
            <g class="veh-broken-part" style="transform-origin: 158px 148px;">
              <g class="part-loose-fx">
                <path d="M52 54 Q64 44 78 52" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M234 52 Q246 44 256 54" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <!-- Warm sand & cute round construction pebbles peeking over top of bed -->
              <path d="M 74 82 Q 114 48 158 58 Q 202 44 242 82 Z" fill="#FDE68A" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>
              <circle cx="122" cy="68" r="6" fill="#D97706" opacity="0.5"/>
              <circle cx="188" cy="65" r="7" fill="#B45309" opacity="0.45"/>
              <circle cx="156" cy="72" r="5" fill="#F59E0B" opacity="0.55"/>
              <!-- Iconic trapezoidal dump bed with cab guard overhang -->
              <path d="M 48 78 L 274 78 L 274 90 L 254 96 L 250 152 L 68 152 Z"
                    fill="${p.primary}" stroke="#3D2616" stroke-width="4.8" stroke-linejoin="round"/>
              <!-- Structural vertical steel ribs -->
              <line x1="104" y1="82" x2="104" y2="148" stroke="${p.dark}" stroke-width="6" stroke-linecap="round"/>
              <line x1="212" y1="82" x2="212" y2="148" stroke="${p.dark}" stroke-width="6" stroke-linecap="round"/>
              <line x1="60" y1="112" x2="248" y2="112" stroke="${p.stripe}" stroke-width="5" stroke-linecap="round"/>
              <!-- Prominent hex bolt right in the center of the dump bed -->
              <g class="veh-bolt" style="transform-origin: 158px 108px;">
                <polygon points="158,94 170,101 170,115 158,122 146,115 146,101" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
                <circle cx="158" cy="108" r="4.8" fill="#94A3B8" stroke="#3D2616" stroke-width="2.4"/>
              </g>
            </g>

            <!-- Amber roof warning beacon on cab -->
            <g class="veh-siren">
              <path d="M304 74 C304 54 334 54 334 74 Z" fill="#F97316" stroke="#3D2616" stroke-width="3.8"/>
              <path d="M312 69 Q313 61 319 60" fill="none" stroke="#FEF08A" stroke-width="2.8" stroke-linecap="round"/>
              <rect x="298" y="72" width="42" height="10" rx="4" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.4"/>
              <g class="veh-ready-glow">
                <line x1="319" y1="44" x2="319" y2="26" stroke="#FACC15" stroke-width="5.5" stroke-linecap="round"/>
                <line x1="294" y1="52" x2="280" y2="38" stroke="#F97316" stroke-width="5.2" stroke-linecap="round"/>
                <line x1="344" y1="52" x2="358" y2="38" stroke="#F97316" stroke-width="5.2" stroke-linecap="round"/>
              </g>
            </g>

            <!-- Heavy reinforced lower frame & toolbox beam -->
            <rect x="52" y="148" width="214" height="54" rx="14" fill="#475569" stroke="#3D2616" stroke-width="5"/>
            <rect x="172" y="158" width="76" height="28" rx="8" fill="#94A3B8" stroke="#3D2616" stroke-width="3.2"/>

            <!-- Friendly chunky Dump Truck Cab -->
            <path d="M 258 84 L 354 84 Q 388 84 396 124 L 406 164 Q 410 184 398 202 L 258 202 Z"
                  fill="${p.cab}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <rect x="262" y="156" width="138" height="16" rx="6" fill="${p.stripe}" stroke="#3D2616" stroke-width="3.4"/>

            <g clip-path="url(#dtShineClip)" class="veh-shine-sweep">
              <polygon points="-80,70 -10,70 -70,220 -140,220" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Expressive Windshield (ALWAYS 100% spotless!) -->
            <path d="M 278 96 L 348 96 Q 372 96 378 124 L 382 146 L 278 146 Z"
                  fill="#E0F2FE" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>

            <g class="veh-face veh-face-0">
              <path d="M304 116 Q312 110 320 112" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M360 116 Q352 110 344 112" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="313" cy="123" r="5" fill="#3D2616"/>
              <circle cx="315" cy="121" r="1.8" fill="#FFFFFF"/>
              <circle cx="351" cy="123" r="5" fill="#3D2616"/>
              <circle cx="353" cy="121" r="1.8" fill="#FFFFFF"/>
              <path d="M322 139 Q332 132 342 139" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="313" cy="122" r="5.2" fill="#3D2616"/>
              <circle cx="315" cy="120" r="1.8" fill="#FFFFFF"/>
              <circle cx="351" cy="122" r="5.2" fill="#3D2616"/>
              <circle cx="353" cy="120" r="1.8" fill="#FFFFFF"/>
              <path d="M324 135 Q332 139 340 135" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="313" cy="120" r="5.5" fill="#3D2616"/>
              <circle cx="315" cy="118" r="2.2" fill="#FFFFFF"/>
              <circle cx="351" cy="120" r="5.5" fill="#3D2616"/>
              <circle cx="353" cy="118" r="2.2" fill="#FFFFFF"/>
              <ellipse cx="302" cy="129" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <ellipse cx="362" cy="129" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <path d="M320 131 Q332 142 344 131" fill="none" stroke="#3D2616" stroke-width="3.5" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M304 123 Q313 111 322 123" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M342 123 Q351 111 360 123" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <ellipse cx="300" cy="131" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="364" cy="131" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <path d="M319 129 Q332 144 345 129 Z" fill="#F87171" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            </g>

            <circle cx="399" cy="174" r="10" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>
            <rect x="44" y="190" width="372" height="16" rx="8" fill="#E2E8F0" stroke="#3D2616" stroke-width="4"/>

            <g class="veh-sparkle-stars">
              <text x="86" y="70" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="380" y="96" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Rear healthy heavy wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 134px 206px;">
            <circle cx="134" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
            <circle cx="134" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
            <line x1="134" y1="191" x2="134" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="119" y1="206" x2="149" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="134" cy="206" r="6.5" fill="${p.cab}" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable heavy wheel -->
          <g class="veh-tire-flat" style="transform-origin: 342px 240px;">
            <g class="tire-deflated-folds">
              <path d="M294 236 Q292 222 308 214 Q324 205 342 205 Q360 205 376 214 Q392 222 390 236 Q386 242 342 242 Q298 242 294 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M304 233 Q313 227 320 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M364 233 Q371 227 380 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="342" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="342" cy="224" rx="5" ry="3.4" fill="${p.cab}" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 342px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 342px 206px;">
                <circle cx="342" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="342" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="342" y1="191" x2="342" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="327" y1="206" x2="357" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="342" cy="206" r="6.5" fill="${p.cab}" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M392 228 Q402 223 410 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M395 216 Q406 209 414 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'mixer',
    name: 'Camion-Toupie',
    standardized: false,
    accent: '#0EA5E9',
    palettes: [
      { primary: '#FACC15', drum: '#FFFFFF', stripe: '#F97316', dark: '#CA8A04', accent: '#EAB308' },
      { primary: '#0EA5E9', drum: '#FFFFFF', stripe: '#38BDF8', dark: '#0369A1', accent: '#0284C7' },
      { primary: '#22C55E', drum: '#FFFBEB', stripe: '#16A34A', dark: '#15803D', accent: '#16A34A' },
      { primary: '#F97316', drum: '#FFFFFF', stripe: '#FACC15', dark: '#C2410C', accent: '#EA580C' },
      { primary: '#A855F7', drum: '#FAF5FF', stripe: '#EC4899', dark: '#7E22CE', accent: '#9333EA' }
    ],
    hornLabel: 'ROULE !',
    departure: 'drive',
    tiltDeg: 2.8, // leans down toward front-right flat tire!
    tireHotspot: { x: 0.743, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.185, y: 0.37 },
    // Clips mud to the big iconic cement mixer drum AND lower chassis/cab skirt (windshield stays 100% spotless!)
    mudClipPath:
      'M 102 108 Q 112 72 182 72 Q 250 72 260 124 L 260 156 L 398 156 L 404 174 Q 406 188 394 200 L 64 200 L 64 166 L 106 166 Z M 134 170 A 36 36 0 1 0 134 242 A 36 36 0 1 0 134 170 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.32, cy: 0.48, r: 0.13 },
      { cx: 0.45, cy: 0.50, r: 0.135 },
      { cx: 0.41, cy: 0.68, r: 0.12 },
      { cx: 0.66, cy: 0.69, r: 0.115 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="mxDrumClip">
              <path d="M 98 96 Q 118 66 182 68 Q 248 70 262 118 Q 268 156 226 168 L 122 162 Q 90 144 98 96 Z"/>
            </clipPath>
            <clipPath id="mxShineClip">
              <path d="M 98 96 Q 118 66 182 68 Q 248 70 262 118 L 262 86 L 356 86 Q 388 86 396 124 L 406 166 Q 410 186 398 202 L 58 202 L 58 164 L 104 164 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="232" cy="240" rx="178" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Cement Mixer Truck (pivots around healthy rear wheel 134,206) -->
          <g class="veh-chassis-tilt" style="transform-origin: 134px 206px;">
            <!-- Broken/Loose part: Rear concrete hopper funnel & pouring chute with hex bolt! -->
            <g class="veh-broken-part" style="transform-origin: 96px 116px;">
              <g class="part-loose-fx">
                <path d="M40 58 Q48 48 60 52" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M98 44 Q110 42 116 52" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <!-- Pouring chute spout extending out back -->
              <path d="M 88 106 L 38 128 L 44 142 L 96 122 Z" fill="#94A3B8" stroke="#3D2616" stroke-width="4.2" stroke-linejoin="round"/>
              <!-- Top loading hopper funnel -->
              <path d="M 58 56 L 114 56 L 102 108 L 72 108 Z" fill="#64748B" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
              <rect x="54" y="50" width="64" height="12" rx="6" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.8"/>
              <!-- Prominent hex bolt on hopper -->
              <g class="veh-bolt" style="transform-origin: 85px 96px;">
                <polygon points="85,84 96,90 96,102 85,108 74,102 74,90" fill="#FDE047" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
                <circle cx="85" cy="96" r="4.2" fill="#CA8A04" stroke="#3D2616" stroke-width="2.2"/>
              </g>
            </g>

            <!-- Rear steel drum support cradle -->
            <rect x="116" y="148" width="22" height="28" rx="6" fill="#64748B" stroke="#3D2616" stroke-width="3.8"/>
            <rect x="216" y="146" width="24" height="30" rx="6" fill="#64748B" stroke="#3D2616" stroke-width="3.8"/>

            <!-- Iconic Big Striped Cement Drum -->
            <g>
              <path d="M 98 96 Q 118 66 182 68 Q 248 70 262 118 Q 268 156 226 168 L 122 162 Q 90 144 98 96 Z"
                    fill="${p.drum}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <!-- Cheerful diagonal spiral cement-mixer stripes clipped inside drum! -->
              <g clip-path="url(#mxDrumClip)">
                <polygon points="104,58 134,58 106,178 76,178" fill="${p.stripe}" stroke="#3D2616" stroke-width="3"/>
                <polygon points="164,58 196,58 168,178 136,178" fill="${p.stripe}" stroke="#3D2616" stroke-width="3"/>
                <polygon points="224,58 256,58 228,178 196,178" fill="${p.stripe}" stroke="#3D2616" stroke-width="3"/>
              </g>
              <!-- Crisp outer ink border over stripes -->
              <path d="M 98 96 Q 118 66 182 68 Q 248 70 262 118 Q 268 156 226 168 L 122 162 Q 90 144 98 96 Z"
                    fill="none" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            </g>

            <!-- Amber roof warning beacon on cab -->
            <g class="veh-siren">
              <path d="M306 76 C306 56 336 56 336 76 Z" fill="#F97316" stroke="#3D2616" stroke-width="3.8"/>
              <path d="M314 71 Q315 63 321 62" fill="none" stroke="#FEF08A" stroke-width="2.8" stroke-linecap="round"/>
              <rect x="300" y="74" width="42" height="10" rx="4" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.4"/>
              <g class="veh-ready-glow">
                <line x1="321" y1="46" x2="321" y2="28" stroke="#FACC15" stroke-width="5.5" stroke-linecap="round"/>
                <line x1="296" y1="54" x2="282" y2="40" stroke="#F97316" stroke-width="5.2" stroke-linecap="round"/>
                <line x1="346" y1="54" x2="360" y2="40" stroke="#F97316" stroke-width="5.2" stroke-linecap="round"/>
              </g>
            </g>

            <!-- Sturdy truck frame deck -->
            <rect x="56" y="162" width="214" height="40" rx="12" fill="#475569" stroke="#3D2616" stroke-width="4.8"/>

            <!-- Mixer Truck Cab -->
            <path d="M 262 86 L 356 86 Q 388 86 396 124 L 406 164 Q 410 184 398 202 L 262 202 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <rect x="266" y="156" width="134" height="16" rx="6" fill="${p.drum}" stroke="#3D2616" stroke-width="3.4"/>

            <g clip-path="url(#mxShineClip)" class="veh-shine-sweep">
              <polygon points="-80,60 -10,60 -70,220 -140,220" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Expressive Windshield (ALWAYS 100% spotless!) -->
            <path d="M 280 98 L 350 98 Q 374 98 380 126 L 384 146 L 280 146 Z"
                  fill="#E0F2FE" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>

            <g class="veh-face veh-face-0">
              <path d="M306 116 Q314 110 322 112" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M362 116 Q354 110 346 112" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="315" cy="123" r="5" fill="#3D2616"/>
              <circle cx="317" cy="121" r="1.8" fill="#FFFFFF"/>
              <circle cx="353" cy="123" r="5" fill="#3D2616"/>
              <circle cx="355" cy="121" r="1.8" fill="#FFFFFF"/>
              <path d="M324 139 Q334 132 344 139" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="315" cy="122" r="5.2" fill="#3D2616"/>
              <circle cx="317" cy="120" r="1.8" fill="#FFFFFF"/>
              <circle cx="353" cy="122" r="5.2" fill="#3D2616"/>
              <circle cx="355" cy="120" r="1.8" fill="#FFFFFF"/>
              <path d="M326 135 Q334 139 342 135" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="315" cy="120" r="5.5" fill="#3D2616"/>
              <circle cx="317" cy="118" r="2.2" fill="#FFFFFF"/>
              <circle cx="353" cy="120" r="5.5" fill="#3D2616"/>
              <circle cx="355" cy="118" r="2.2" fill="#FFFFFF"/>
              <ellipse cx="304" cy="129" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <ellipse cx="364" cy="129" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <path d="M322 131 Q334 142 346 131" fill="none" stroke="#3D2616" stroke-width="3.5" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M306 123 Q315 111 324 123" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M344 123 Q353 111 362 123" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <ellipse cx="302" cy="131" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="366" cy="131" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <path d="M321 129 Q334 144 347 129 Z" fill="#F87171" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            </g>

            <circle cx="399" cy="174" r="10" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>
            <rect x="46" y="190" width="370" height="16" rx="8" fill="#E2E8F0" stroke="#3D2616" stroke-width="4"/>

            <g class="veh-sparkle-stars">
              <text x="150" y="62" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="380" y="96" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Rear healthy wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 134px 206px;">
            <circle cx="134" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
            <circle cx="134" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
            <line x1="134" y1="191" x2="134" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="119" y1="206" x2="149" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="134" cy="206" r="6.5" fill="${p.primary}" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable wheel -->
          <g class="veh-tire-flat" style="transform-origin: 342px 240px;">
            <g class="tire-deflated-folds">
              <path d="M294 236 Q292 222 308 214 Q324 205 342 205 Q360 205 376 214 Q392 222 390 236 Q386 242 342 242 Q298 242 294 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M304 233 Q313 227 320 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M364 233 Q371 227 380 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="342" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="342" cy="224" rx="5" ry="3.4" fill="${p.primary}" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 342px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 342px 206px;">
                <circle cx="342" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="342" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="342" y1="191" x2="342" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="327" y1="206" x2="357" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="342" cy="206" r="6.5" fill="${p.primary}" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M392 228 Q402 223 410 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M395 216 Q406 209 414 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'towtruck',
    name: 'Dépanneuse',
    standardized: false,
    accent: '#F59E0B',
    palettes: [
      { primary: '#FACC15', dark: '#CA8A04', cab: '#F59E0B', stripe: '#334155', boom: '#EF4444', accent: '#EAB308' },
      { primary: '#F87171', dark: '#B91C1C', cab: '#EF4444', stripe: '#FEF08A', boom: '#FACC15', accent: '#EF4444' },
      { primary: '#38BDF8', dark: '#0284C7', cab: '#0EA5E9', stripe: '#FEF08A', boom: '#F97316', accent: '#0284C7' },
      { primary: '#34D399', dark: '#047857', cab: '#10B981', stripe: '#FEF08A', boom: '#F59E0B', accent: '#059669' },
      { primary: '#FB923C', dark: '#C2410C', cab: '#F97316', stripe: '#FFFFFF', boom: '#38BDF8', accent: '#EA580C' }
    ],
    hornLabel: 'TUUUT !',
    departure: 'drive',
    tiltDeg: 2.8, // leans down toward front-right flat tire!
    tireHotspot: { x: 0.743, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.355, y: 0.365 },
    // Clips mud strictly to rear flatbed toolbox & lower cab skirt (windshield & rear wheel excluded!)
    mudClipPath:
      'M 64 148 L 264 148 L 264 156 L 398 156 L 404 174 Q 406 188 394 200 L 64 200 Z M 134 170 A 36 36 0 1 0 134 242 A 36 36 0 1 0 134 170 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.22, cy: 0.68, r: 0.125 },
      { cx: 0.43, cy: 0.67, r: 0.135 },
      { cx: 0.57, cy: 0.68, r: 0.125 },
      { cx: 0.70, cy: 0.69, r: 0.115 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="twShineClip">
              <path d="M 60 148 L 260 148 L 260 86 L 356 86 Q 388 86 396 124 L 406 166 Q 410 186 398 202 L 60 202 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="232" cy="240" rx="178" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Tow Truck Body (pivots around healthy rear wheel 134,206) -->
          <g class="veh-chassis-tilt" style="transform-origin: 134px 206px;">
            <!-- Sturdy A-frame gantry mast mounted solidly on rear bed -->
            <path d="M 192 150 L 222 86 L 244 150 Z"
                  fill="${p.dark}" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>

            <!-- Amber roof safety beacon on cab -->
            <g class="veh-siren">
              <path d="M304 76 C304 56 334 56 334 76 Z" fill="#F97316" stroke="#3D2616" stroke-width="3.8"/>
              <path d="M312 71 Q313 63 319 62" fill="none" stroke="#FEF08A" stroke-width="2.8" stroke-linecap="round"/>
              <rect x="298" y="74" width="42" height="10" rx="4" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.4"/>
              <g class="veh-ready-glow">
                <line x1="319" y1="46" x2="319" y2="28" stroke="#FACC15" stroke-width="5.5" stroke-linecap="round"/>
                <line x1="294" y1="54" x2="280" y2="40" stroke="#F97316" stroke-width="5.2" stroke-linecap="round"/>
                <line x1="344" y1="54" x2="358" y2="40" stroke="#F97316" stroke-width="5.2" stroke-linecap="round"/>
              </g>
            </g>

            <!-- Sturdy rear wrecker flatbed & side tool locker -->
            <rect x="56" y="146" width="212" height="56" rx="12" fill="${p.primary}" stroke="#3D2616" stroke-width="5"/>
            <rect x="170" y="156" width="76" height="28" rx="7" fill="${p.dark}" stroke="#3D2616" stroke-width="3.2"/>
            <rect x="196" y="164" width="24" height="5" rx="2.5" fill="#FEF08A"/>
            <!-- Hazard rear stripe -->
            <rect x="64" y="156" width="90" height="14" rx="5" fill="${p.stripe}" stroke="#3D2616" stroke-width="3"/>

            <!-- Broken/Loose part (drawn IN FRONT of flatbed so crane boom & steel tow hook stay 100% visible even when sagging!) -->
            <g class="veh-broken-part" style="transform-origin: 214px 136px;">
              <g class="part-loose-fx">
                <path d="M72 22 Q86 12 102 20" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M156 42 Q170 34 182 44" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <!-- Steel cable dropping cleanly behind the rear bed to the chunky tow hook -->
              <line x1="66" y1="48" x2="58" y2="86" stroke="#3D2616" stroke-width="4.6" stroke-linecap="round"/>
              <!-- Chunky curved steel tow hook (clearly visible behind the truck!) -->
              <path d="M 58 84 C 72 84 76 102 62 110 C 48 116 38 106 44 95"
                    fill="none" stroke="#3D2616" stroke-width="11.5" stroke-linecap="round"/>
              <path d="M 58 84 C 72 84 76 102 62 110 C 48 116 38 106 44 95"
                    fill="none" stroke="#E2E8F0" stroke-width="5.2" stroke-linecap="round"/>
              <!-- Rear pulley wheel at top of boom -->
              <circle cx="70" cy="46" r="11" fill="#FDE047" stroke="#3D2616" stroke-width="3.8"/>
              <circle cx="70" cy="46" r="3.6" fill="#3D2616"/>

              <!-- Diagonal towing crane boom arm -->
              <path d="M 220 134 L 84 38 Q 71 30 62 42 L 72 57 L 200 144 Z"
                    fill="${p.boom}" stroke="#3D2616" stroke-width="4.8" stroke-linejoin="round"/>

              <!-- Prominent hex bolt right on the crane boom elbow! -->
              <g class="veh-bolt" style="transform-origin: 152px 92px;">
                <polygon points="152,78 164,85 164,99 152,106 140,99 140,85" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
                <circle cx="152" cy="92" r="4.8" fill="#94A3B8" stroke="#3D2616" stroke-width="2.4"/>
              </g>
            </g>

            <!-- Friendly Tow Truck Cab -->
            <path d="M 260 86 L 356 86 Q 388 86 396 124 L 406 164 Q 410 184 398 202 L 260 202 Z"
                  fill="${p.cab}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <rect x="264" y="156" width="136" height="16" rx="6" fill="${p.stripe}" stroke="#3D2616" stroke-width="3.4"/>

            <g clip-path="url(#twShineClip)" class="veh-shine-sweep">
              <polygon points="-80,70 -10,70 -70,220 -140,220" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Expressive Windshield (ALWAYS 100% spotless!) -->
            <path d="M 278 98 L 350 98 Q 374 98 380 126 L 384 146 L 278 146 Z"
                  fill="#E0F2FE" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>

            <g class="veh-face veh-face-0">
              <path d="M304 116 Q312 110 320 112" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M360 116 Q352 110 344 112" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="313" cy="123" r="5" fill="#3D2616"/>
              <circle cx="315" cy="121" r="1.8" fill="#FFFFFF"/>
              <circle cx="351" cy="123" r="5" fill="#3D2616"/>
              <circle cx="353" cy="121" r="1.8" fill="#FFFFFF"/>
              <path d="M322 139 Q332 132 342 139" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="313" cy="122" r="5.2" fill="#3D2616"/>
              <circle cx="315" cy="120" r="1.8" fill="#FFFFFF"/>
              <circle cx="351" cy="122" r="5.2" fill="#3D2616"/>
              <circle cx="353" cy="120" r="1.8" fill="#FFFFFF"/>
              <path d="M324 135 Q332 139 340 135" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="313" cy="120" r="5.5" fill="#3D2616"/>
              <circle cx="315" cy="118" r="2.2" fill="#FFFFFF"/>
              <circle cx="351" cy="120" r="5.5" fill="#3D2616"/>
              <circle cx="353" cy="118" r="2.2" fill="#FFFFFF"/>
              <ellipse cx="302" cy="129" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <ellipse cx="362" cy="129" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <path d="M320 131 Q332 142 344 131" fill="none" stroke="#3D2616" stroke-width="3.5" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M304 123 Q313 111 322 123" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M342 123 Q351 111 360 123" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <ellipse cx="300" cy="131" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="364" cy="131" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <path d="M319 129 Q332 144 345 129 Z" fill="#F87171" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            </g>

            <circle cx="399" cy="174" r="10" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>
            <rect x="46" y="190" width="370" height="16" rx="8" fill="#E2E8F0" stroke="#3D2616" stroke-width="4"/>

            <g class="veh-sparkle-stars">
              <text x="128" y="64" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="380" y="96" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Rear healthy wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 134px 206px;">
            <circle cx="134" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
            <circle cx="134" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
            <line x1="134" y1="191" x2="134" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="119" y1="206" x2="149" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="134" cy="206" r="6.5" fill="${p.cab}" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable wheel -->
          <g class="veh-tire-flat" style="transform-origin: 342px 240px;">
            <g class="tire-deflated-folds">
              <path d="M294 236 Q292 222 308 214 Q324 205 342 205 Q360 205 376 214 Q392 222 390 236 Q386 242 342 242 Q298 242 294 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M304 233 Q313 227 320 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M364 233 Q371 227 380 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="342" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="342" cy="224" rx="5" ry="3.4" fill="${p.cab}" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 342px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 342px 206px;">
                <circle cx="342" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="342" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="342" y1="191" x2="342" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="327" y1="206" x2="357" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="342" cy="206" r="6.5" fill="${p.cab}" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M392 228 Q402 223 410 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M395 216 Q406 209 414 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'garbagetruck',
    name: 'Camion-Poubelle',
    standardized: false,
    accent: '#16A34A',
    palettes: [
      { primary: '#22C55E', dark: '#15803D', cab: '#4ADE80', stripe: '#FEF08A', bin: '#38BDF8', accent: '#16A34A' },
      { primary: '#0EA5E9', dark: '#0369A1', cab: '#38BDF8', stripe: '#FEF08A', bin: '#22C55E', accent: '#0284C7' },
      { primary: '#F97316', dark: '#C2410C', cab: '#FB923C', stripe: '#FFFFFF', bin: '#22C55E', accent: '#EA580C' },
      { primary: '#EAB308', dark: '#A16207', cab: '#FACC15', stripe: '#334155', bin: '#0EA5E9', accent: '#CA8A04' },
      { primary: '#14B8A6', dark: '#0F766E', cab: '#2DD4BF', stripe: '#FEF08A', bin: '#F59E0B', accent: '#0D9488' }
    ],
    hornLabel: 'BIP-POUET !',
    departure: 'drive',
    tiltDeg: 2.8,
    tireHotspot: { x: 0.743, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.19, y: 0.44 },
    // Clips mud strictly to compactor body & lower cab skirt (windshield & rear wheel excluded!)
    mudClipPath:
      'M 106 86 L 266 86 L 266 156 L 398 156 L 404 174 Q 406 188 394 200 L 106 200 Z M 162 170 A 36 36 0 1 0 162 242 A 36 36 0 1 0 162 170 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.34, cy: 0.50, r: 0.135 },
      { cx: 0.48, cy: 0.54, r: 0.135 },
      { cx: 0.54, cy: 0.69, r: 0.12 },
      { cx: 0.70, cy: 0.69, r: 0.115 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="gbShineClip">
              <path d="M 104 82 L 356 82 Q 388 82 396 124 L 406 166 Q 410 186 398 202 L 104 202 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="236" cy="240" rx="178" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Garbage Truck (pivots around healthy rear wheel 162,206) -->
          <g class="veh-chassis-tilt" style="transform-origin: 162px 206px;">
            <!-- Amber roof safety beacon -->
            <g class="veh-siren">
              <path d="M306 72 C306 52 336 52 336 72 Z" fill="#F97316" stroke="#3D2616" stroke-width="3.8"/>
              <path d="M314 67 Q315 59 321 58" fill="none" stroke="#FEF08A" stroke-width="2.8" stroke-linecap="round"/>
              <rect x="300" y="70" width="42" height="10" rx="4" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.4"/>
              <g class="veh-ready-glow">
                <line x1="321" y1="42" x2="321" y2="24" stroke="#FACC15" stroke-width="5.5" stroke-linecap="round"/>
                <line x1="296" y1="50" x2="282" y2="36" stroke="#F97316" stroke-width="5.2" stroke-linecap="round"/>
                <line x1="346" y1="50" x2="360" y2="36" stroke="#F97316" stroke-width="5.2" stroke-linecap="round"/>
              </g>
            </g>

            <!-- Big chunky rear compactor box -->
            <path d="M 106 86 Q 106 74 124 74 L 266 74 L 266 198 L 106 198 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Compactor ribs & recycling emblem -->
            <line x1="152" y1="78" x2="152" y2="148" stroke="${p.dark}" stroke-width="4.5" stroke-linecap="round"/>
            <line x1="224" y1="78" x2="224" y2="148" stroke="${p.dark}" stroke-width="4.5" stroke-linecap="round"/>
            <rect x="110" y="152" width="154" height="14" rx="5" fill="${p.stripe}" stroke="#3D2616" stroke-width="3.2"/>
            <!-- Cute 3-arrow recycling circle badge on compactor side -->
            <circle cx="188" cy="114" r="22" fill="#FFFFFF" stroke="#3D2616" stroke-width="3.5"/>
            <path d="M 188 100 L 198 117 L 178 117 Z" fill="none" stroke="${p.dark}" stroke-width="4" stroke-linejoin="round"/>
            <circle cx="188" cy="112" r="4" fill="${p.primary}"/>

            <!-- Friendly Garbage Truck Cab -->
            <path d="M 264 82 L 356 82 Q 388 82 396 124 L 406 164 Q 410 184 398 202 L 264 202 Z"
                  fill="${p.cab}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <rect x="268" y="152" width="132" height="14" rx="5" fill="${p.stripe}" stroke="#3D2616" stroke-width="3.2"/>

            <g clip-path="url(#gbShineClip)" class="veh-shine-sweep">
              <polygon points="-80,60 -10,60 -70,220 -140,220" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Broken/Loose part (drawn IN FRONT so rear hopper & cute mini wheelie-bin lift stay 100% visible!) -->
            <g class="veh-broken-part" style="transform-origin: 112px 104px;">
              <g class="part-loose-fx">
                <path d="M32 62 Q42 50 56 54" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M84 48 Q98 44 106 54" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <!-- Sloped rear loader hopper tailgate -->
              <path d="M 114 76 L 78 96 L 68 164 L 114 164 Z"
                    fill="${p.dark}" stroke="#3D2616" stroke-width="4.6" stroke-linejoin="round"/>
              <!-- Cute mini wheelie trash bin hooked on the rear lifter! -->
              <rect x="42" y="110" width="32" height="44" rx="6" fill="${p.bin}" stroke="#3D2616" stroke-width="4"/>
              <path d="M 38 110 Q 58 98 76 110 Z" fill="#FDE047" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
              <line x1="52" y1="120" x2="52" y2="144" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round" opacity="0.45"/>
              <line x1="64" y1="120" x2="64" y2="144" stroke="#3D2616" stroke-width="2.6" stroke-linecap="round" opacity="0.45"/>
              <circle cx="48" cy="156" r="7" fill="#334155" stroke="#3D2616" stroke-width="3"/>
              <!-- Prominent hex bolt on hopper hinge -->
              <g class="veh-bolt" style="transform-origin: 90px 114px;">
                <polygon points="90,100 102,107 102,121 90,128 78,121 78,107" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
                <circle cx="90" cy="114" r="4.8" fill="#94A3B8" stroke="#3D2616" stroke-width="2.4"/>
              </g>
            </g>

            <!-- Expressive Windshield (ALWAYS 100% spotless!) -->
            <path d="M 280 94 L 350 94 Q 374 94 380 122 L 384 142 L 280 142 Z"
                  fill="#E0F2FE" stroke="#3D2616" stroke-width="4" stroke-linejoin="round"/>

            <g class="veh-face veh-face-0">
              <path d="M306 112 Q314 106 322 108" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M362 112 Q354 106 346 108" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="315" cy="119" r="5" fill="#3D2616"/>
              <circle cx="317" cy="117" r="1.8" fill="#FFFFFF"/>
              <circle cx="353" cy="119" r="5" fill="#3D2616"/>
              <circle cx="355" cy="117" r="1.8" fill="#FFFFFF"/>
              <path d="M324 135 Q334 128 344 135" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="315" cy="118" r="5.2" fill="#3D2616"/>
              <circle cx="317" cy="116" r="1.8" fill="#FFFFFF"/>
              <circle cx="353" cy="118" r="5.2" fill="#3D2616"/>
              <circle cx="355" cy="116" r="1.8" fill="#FFFFFF"/>
              <path d="M326 131 Q334 135 342 131" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="315" cy="116" r="5.5" fill="#3D2616"/>
              <circle cx="317" cy="114" r="2.2" fill="#FFFFFF"/>
              <circle cx="353" cy="116" r="5.5" fill="#3D2616"/>
              <circle cx="355" cy="114" r="2.2" fill="#FFFFFF"/>
              <ellipse cx="304" cy="125" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <ellipse cx="364" cy="125" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <path d="M322 127 Q334 138 346 127" fill="none" stroke="#3D2616" stroke-width="3.5" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M306 119 Q315 107 324 119" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M344 119 Q353 107 362 119" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <ellipse cx="302" cy="127" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="366" cy="127" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <path d="M321 125 Q334 140 347 125 Z" fill="#F87171" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            </g>

            <circle cx="399" cy="174" r="10" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>
            <rect x="92" y="190" width="324" height="16" rx="8" fill="#E2E8F0" stroke="#3D2616" stroke-width="4"/>

            <g class="veh-sparkle-stars">
              <text x="128" y="64" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="380" y="92" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Rear healthy wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 162px 206px;">
            <circle cx="162" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
            <circle cx="162" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
            <line x1="162" y1="191" x2="162" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="147" y1="206" x2="177" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="162" cy="206" r="6.5" fill="${p.primary}" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable wheel -->
          <g class="veh-tire-flat" style="transform-origin: 342px 240px;">
            <g class="tire-deflated-folds">
              <path d="M294 236 Q292 222 308 214 Q324 205 342 205 Q360 205 376 214 Q392 222 390 236 Q386 242 342 242 Q298 242 294 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M304 233 Q313 227 320 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M364 233 Q371 227 380 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="342" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="342" cy="224" rx="5" ry="3.4" fill="${p.primary}" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 342px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 342px 206px;">
                <circle cx="342" cy="206" r="34" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="342" cy="206" r="17" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="342" y1="191" x2="342" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="327" y1="206" x2="357" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="342" cy="206" r="6.5" fill="${p.primary}" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M392 228 Q402 223 410 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M395 216 Q406 209 414 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'train',
    name: 'Train',
    standardized: false,
    accent: '#EF4444',
    palettes: [
      { primary: '#EF4444', dark: '#B91C1C', cab: '#DC2626', trim: '#FACC15', roof: '#334155', accent: '#EF4444' },
      { primary: '#2563EB', dark: '#1D4ED8', cab: '#3B82F6', trim: '#FDE047', roof: '#1E293B', accent: '#2563EB' },
      { primary: '#16A34A', dark: '#15803D', cab: '#22C55E', trim: '#FACC15', roof: '#334155', accent: '#16A34A' },
      { primary: '#9333EA', dark: '#6B21A8', cab: '#A855F7', trim: '#FDE047', roof: '#312E81', accent: '#9333EA' },
      { primary: '#EA580C', dark: '#C2410C', cab: '#F97316', trim: '#FEF08A', roof: '#334155', accent: '#EA580C' }
    ],
    hornLabel: 'TCHOU-TCHOU !',
    departure: 'drive',
    tiltDeg: 2.6,
    tireHotspot: { x: 0.72, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.735, y: 0.30 },
    // Clips mud strictly to steam boiler side & lower cab base (expressive cab window & rear wheels excluded!)
    mudClipPath:
      'M 74 146 L 204 146 L 204 106 L 368 106 Q 382 126 376 196 L 74 196 Z M 136 164 A 40 40 0 1 0 136 244 A 40 40 0 1 0 136 164 Z M 234 172 A 34 34 0 1 0 234 240 A 34 34 0 1 0 234 172 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.25, cy: 0.68, r: 0.115 },
      { cx: 0.56, cy: 0.56, r: 0.135 },
      { cx: 0.71, cy: 0.56, r: 0.135 },
      { cx: 0.64, cy: 0.68, r: 0.115 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="trShineClip">
              <path d="M 70 74 L 204 74 L 204 102 L 368 102 Q 388 124 380 198 L 70 198 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="236" cy="240" rx="184" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Steam Locomotive (pivots around healthy large rear wheel 136,204) -->
          <g class="veh-chassis-tilt" style="transform-origin: 136px 204px;">
            <!-- Broken/Loose part: Iconic Front Funnel Smokestack with Hex Bolt & Happy Steam Puffs! -->
            <g class="veh-broken-part" style="transform-origin: 338px 104px;">
              <g class="part-loose-fx">
                <path d="M294 42 Q304 30 318 36" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M358 36 Q372 32 380 44" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <!-- Happy white steam puffs rising when fixed & ready! -->
              <g class="veh-ready-glow">
                <circle cx="338" cy="26" r="14" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="3"/>
                <circle cx="316" cy="18" r="11" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2.6"/>
                <circle cx="358" cy="16" r="9" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2.4"/>
              </g>
              <!-- Classic flared funnel smokestack -->
              <path d="M 322 104 L 314 52 L 362 52 L 354 104 Z"
                    fill="${p.roof}" stroke="#3D2616" stroke-width="4.6" stroke-linejoin="round"/>
              <rect x="308" y="44" width="60" height="14" rx="7" fill="${p.trim}" stroke="#3D2616" stroke-width="4"/>
              <!-- Prominent hex bolt on smokestack -->
              <g class="veh-bolt" style="transform-origin: 338px 80px;">
                <polygon points="338,67 349,73 349,87 338,93 327,87 327,73" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.6" stroke-linejoin="round"/>
                <circle cx="338" cy="80" r="4.4" fill="#94A3B8" stroke="#3D2616" stroke-width="2.2"/>
              </g>
            </g>

            <!-- Golden brass steam dome -->
            <path d="M 244 104 C 244 74 288 74 288 104 Z" fill="${p.trim}" stroke="#3D2616" stroke-width="4.5"/>

            <!-- Sturdy Steam Boiler Cylinder -->
            <path d="M 200 102 L 362 102 Q 382 102 384 146 Q 382 190 362 190 L 200 190 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Decorative brass boiler bands -->
            <rect x="234" y="102" width="12" height="88" fill="${p.trim}" stroke="#3D2616" stroke-width="3"/>
            <rect x="298" y="102" width="12" height="88" fill="${p.trim}" stroke="#3D2616" stroke-width="3"/>
            <!-- Dark smokebox nose & glowing round front headlight -->
            <path d="M 352 102 L 364 102 Q 384 102 384 146 Q 384 190 364 190 L 352 190 Z"
                  fill="${p.roof}" stroke="#3D2616" stroke-width="4.5"/>
            <circle cx="384" cy="134" r="12" fill="#FEF08A" stroke="#3D2616" stroke-width="3.8"/>

            <!-- Striped Cowcatcher Plow at Front -->
            <path d="M 378 164 L 420 202 L 372 202 Z" fill="${p.trim}" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
            <line x1="386" y1="172" x2="394" y2="200" stroke="#3D2616" stroke-width="3.2"/>
            <line x1="398" y1="183" x2="408" y2="200" stroke="#3D2616" stroke-width="3.2"/>

            <!-- Cozy Tall Locomotive Engineer Cab (rear) -->
            <rect x="74" y="72" width="132" height="122" rx="12" fill="${p.cab}" stroke="#3D2616" stroke-width="5"/>
            <!-- Curved overhanging cab roof -->
            <path d="M 60 76 Q 140 52 220 76 L 214 86 L 66 86 Z"
                  fill="${p.roof}" stroke="#3D2616" stroke-width="4.6" stroke-linejoin="round"/>
            <rect x="78" y="156" width="124" height="14" rx="5" fill="${p.trim}" stroke="#3D2616" stroke-width="3"/>

            <g clip-path="url(#trShineClip)" class="veh-shine-sweep">
              <polygon points="-80,60 -10,60 -70,220 -140,220" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Big Expressive Cab Window (ALWAYS 100% spotless!) -->
            <rect x="92" y="92" width="96" height="54" rx="12" fill="#E0F2FE" stroke="#3D2616" stroke-width="4.2"/>

            <g class="veh-face veh-face-0">
              <path d="M113 112 Q121 106 129 108" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M167 112 Q159 106 151 108" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="122" cy="119" r="5" fill="#3D2616"/>
              <circle cx="124" cy="117" r="1.8" fill="#FFFFFF"/>
              <circle cx="158" cy="119" r="5" fill="#3D2616"/>
              <circle cx="160" cy="117" r="1.8" fill="#FFFFFF"/>
              <path d="M130 135 Q140 128 150 135" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="122" cy="118" r="5.2" fill="#3D2616"/>
              <circle cx="124" cy="116" r="1.8" fill="#FFFFFF"/>
              <circle cx="158" cy="118" r="5.2" fill="#3D2616"/>
              <circle cx="160" cy="116" r="1.8" fill="#FFFFFF"/>
              <path d="M132 132 Q140 136 148 132" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="122" cy="116" r="5.5" fill="#3D2616"/>
              <circle cx="124" cy="114" r="2.2" fill="#FFFFFF"/>
              <circle cx="158" cy="116" r="5.5" fill="#3D2616"/>
              <circle cx="160" cy="114" r="2.2" fill="#FFFFFF"/>
              <ellipse cx="111" cy="126" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <ellipse cx="169" cy="126" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <path d="M128 127 Q140 138 152 127" fill="none" stroke="#3D2616" stroke-width="3.5" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M113 119 Q122 107 131 119" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M149 119 Q158 107 167 119" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <ellipse cx="109" cy="127" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="171" cy="127" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <path d="M127 125 Q140 140 153 125 Z" fill="#F87171" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            </g>

            <!-- Heavy locomotive underframe beam & rear coupler -->
            <rect x="64" y="186" width="320" height="16" rx="8" fill="${p.roof}" stroke="#3D2616" stroke-width="4"/>

            <g class="veh-sparkle-stars">
              <text x="80" y="54" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="272" y="72" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Large rear steam driving wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 136px 204px;">
            <circle cx="136" cy="204" r="38" fill="${p.dark}" stroke="#3D2616" stroke-width="5"/>
            <circle cx="136" cy="204" r="22" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
            <line x1="136" y1="184" x2="136" y2="224" stroke="${p.primary}" stroke-width="4" stroke-linecap="round"/>
            <line x1="116" y1="204" x2="156" y2="204" stroke="${p.primary}" stroke-width="4" stroke-linecap="round"/>
            <circle cx="136" cy="204" r="7.5" fill="${p.trim}" stroke="#3D2616" stroke-width="2.8"/>
          </g>

          <!-- Middle steam driving wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 234px 206px;">
            <circle cx="234" cy="206" r="32" fill="${p.dark}" stroke="#3D2616" stroke-width="5"/>
            <circle cx="234" cy="206" r="16" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
            <line x1="234" y1="192" x2="234" y2="220" stroke="${p.primary}" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="220" y1="206" x2="248" y2="206" stroke="${p.primary}" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="234" cy="206" r="6.5" fill="${p.trim}" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Classic side connecting piston rod linking rear & middle wheels -->
          <rect x="132" y="200" width="106" height="10" rx="5" fill="#FDE047" stroke="#3D2616" stroke-width="3.2"/>

          <!-- Front inflatable locomotive wheel -->
          <g class="veh-tire-flat" style="transform-origin: 332px 240px;">
            <g class="tire-deflated-folds">
              <path d="M286 236 Q284 222 300 214 Q316 205 332 205 Q348 205 364 214 Q380 222 378 236 Q374 242 332 242 Q290 242 286 236 Z"
                    fill="${p.dark}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M296 233 Q305 227 312 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M352 233 Q359 227 368 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="332" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="332" cy="224" rx="5" ry="3.4" fill="${p.trim}" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 332px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 332px 208px;">
                <circle cx="332" cy="208" r="30" fill="${p.dark}" stroke="#3D2616" stroke-width="5"/>
                <circle cx="332" cy="208" r="15" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="332" y1="195" x2="332" y2="221" stroke="${p.primary}" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="319" y1="208" x2="345" y2="208" stroke="${p.primary}" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="332" cy="208" r="6" fill="${p.trim}" stroke="#3D2616" stroke-width="2.5"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M380 228 Q390 223 398 229" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M383 216 Q394 209 402 214" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'backhoe',
    name: 'Tractopelle',
    standardized: false,
    accent: '#EAB308',
    palettes: [
      { primary: '#FACC15', dark: '#CA8A04', arm: '#475569', stripe: '#334155', accent: '#EAB308' },
      { primary: '#F97316', dark: '#C2410C', arm: '#334155', stripe: '#FEF08A', accent: '#EA580C' },
      { primary: '#EF4444', dark: '#B91C1C', arm: '#475569', stripe: '#FEF08A', accent: '#EF4444' },
      { primary: '#0EA5E9', dark: '#0369A1', arm: '#334155', stripe: '#FDE047', accent: '#0284C7' },
      { primary: '#22C55E', dark: '#15803D', arm: '#334155', stripe: '#FEF08A', accent: '#16A34A' }
    ],
    hornLabel: 'VROUM-BIP !',
    departure: 'drive',
    tiltDeg: 2.9,
    tireHotspot: { x: 0.725, y: 0.81, side: 'right' },
    brokenHotspot: { x: 0.21, y: 0.34 },
    // Clips mud strictly to engine hood & lower tractor chassis (high cab glass & giant rear wheel excluded!)
    mudClipPath:
      'M 152 142 L 352 142 Q 364 156 356 196 L 152 196 Z M 192 162 A 42 42 0 1 0 192 246 A 42 42 0 1 0 192 162 Z',
    mudClipRule: 'evenodd',
    mudSpots: [
      { cx: 0.44, cy: 0.66, r: 0.115 },
      { cx: 0.56, cy: 0.64, r: 0.13 },
      { cx: 0.69, cy: 0.64, r: 0.125 }
    ],
    renderSVG(palette = null) {
      const p = palette || this.palettes[0];
      return `
        <svg class="vehicle-svg" viewBox="0 0 460 260" aria-hidden="true">
          <defs>
            <clipPath id="bhShineClip">
              <path d="M 158 58 L 254 58 L 266 132 L 354 138 Q 366 164 358 198 L 152 198 Z"/>
            </clipPath>
          </defs>

          <ellipse cx="250" cy="240" rx="176" ry="13" fill="#3D2616" opacity="0.14"/>

          <!-- Tilting Backhoe Loader (pivots around giant healthy rear wheel 192,202) -->
          <g class="veh-chassis-tilt" style="transform-origin: 192px 202px;">
            <!-- Iconic FRONT Loader Arms + Big Front Bulldozer Scoop Bucket (right!) -->
            <g>
              <path d="M 270 156 L 368 124 L 382 184 L 366 188 L 356 142 L 274 170 Z"
                    fill="${p.arm}" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
              <!-- Big curved front loader scoop bucket -->
              <path d="M 374 148 L 424 138 Q 432 178 416 202 L 366 202 Q 378 180 374 148 Z"
                    fill="${p.primary}" stroke="#3D2616" stroke-width="4.8" stroke-linejoin="round"/>
              <path d="M 370 194 L 420 194" stroke="#3D2616" stroke-width="4" stroke-linecap="round"/>
              <circle cx="372" cy="182" r="6" fill="#CBD5E1" stroke="#3D2616" stroke-width="3"/>
            </g>

            <!-- Amber roof safety beacon on tall cab -->
            <g class="veh-siren">
              <path d="M192 50 C192 32 220 32 220 50 Z" fill="#F97316" stroke="#3D2616" stroke-width="3.8"/>
              <path d="M200 45 Q201 38 206 37" fill="none" stroke="#FEF08A" stroke-width="2.8" stroke-linecap="round"/>
              <rect x="186" y="48" width="40" height="9" rx="4" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.2"/>
              <g class="veh-ready-glow">
                <line x1="206" y1="24" x2="206" y2="10" stroke="#FACC15" stroke-width="5.2" stroke-linecap="round"/>
                <line x1="182" y1="32" x2="170" y2="20" stroke="#F97316" stroke-width="5" stroke-linecap="round"/>
                <line x1="230" y1="32" x2="242" y2="20" stroke="#F97316" stroke-width="5" stroke-linecap="round"/>
              </g>
            </g>

            <!-- Engine hood extending forward (right) + vertical exhaust pipe -->
            <rect x="278" y="88" width="12" height="48" rx="6" fill="#475569" stroke="#3D2616" stroke-width="3.8"/>
            <path d="M 252 134 L 348 138 Q 362 142 362 164 L 362 198 L 154 198 L 154 148 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <rect x="266" y="152" width="76" height="16" rx="6" fill="${p.stripe}" stroke="#3D2616" stroke-width="3.2"/>
            <circle cx="358" cy="166" r="9.5" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>

            <!-- Tall Panoramic Tractor Cab -->
            <path d="M 156 56 L 252 56 Q 262 56 266 78 L 274 144 L 152 144 Z"
                  fill="${p.primary}" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <rect x="148" y="50" width="114" height="12" rx="6" fill="${p.dark}" stroke="#3D2616" stroke-width="4"/>

            <g clip-path="url(#bhShineClip)" class="veh-shine-sweep">
              <polygon points="-80,46 -10,46 -70,210 -140,210" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Expressive Tall Cab Window (ALWAYS 100% spotless!) -->
            <path d="M 168 68 L 244 68 Q 252 68 256 88 L 262 132 L 166 132 Z"
                  fill="#E0F2FE" stroke="#3D2616" stroke-width="4.2" stroke-linejoin="round"/>

            <g class="veh-face veh-face-0">
              <path d="M188 92 Q196 86 204 88" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M242 92 Q234 86 226 88" fill="none" stroke="#3D2616" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="197" cy="99" r="5" fill="#3D2616"/>
              <circle cx="199" cy="97" r="1.8" fill="#FFFFFF"/>
              <circle cx="233" cy="99" r="5" fill="#3D2616"/>
              <circle cx="235" cy="97" r="1.8" fill="#FFFFFF"/>
              <path d="M205 117 Q215 110 225 117" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-1">
              <circle cx="197" cy="99" r="5.2" fill="#3D2616"/>
              <circle cx="199" cy="97" r="1.8" fill="#FFFFFF"/>
              <circle cx="233" cy="99" r="5.2" fill="#3D2616"/>
              <circle cx="235" cy="97" r="1.8" fill="#FFFFFF"/>
              <path d="M207 114 Q215 118 223 114" fill="none" stroke="#3D2616" stroke-width="3.2" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-2">
              <circle cx="197" cy="97" r="5.5" fill="#3D2616"/>
              <circle cx="199" cy="95" r="2.2" fill="#FFFFFF"/>
              <circle cx="233" cy="97" r="5.5" fill="#3D2616"/>
              <circle cx="235" cy="95" r="2.2" fill="#FFFFFF"/>
              <ellipse cx="186" cy="107" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <ellipse cx="244" cy="107" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
              <path d="M203 109 Q215 120 227 109" fill="none" stroke="#3D2616" stroke-width="3.5" stroke-linecap="round"/>
            </g>
            <g class="veh-face veh-face-3">
              <path d="M188 100 Q197 88 206 100" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M224 100 Q233 88 242 100" fill="none" stroke="#3D2616" stroke-width="4.2" stroke-linecap="round"/>
              <ellipse cx="184" cy="109" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <ellipse cx="246" cy="109" rx="6.5" ry="3.8" fill="#FDA4AF" opacity="0.88"/>
              <path d="M202 107 Q215 122 228 107 Z" fill="#F87171" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
            </g>

            <!-- Broken/Loose part (drawn IN FRONT so rear backhoe digging arm & toothed bucket stay 100% visible!) -->
            <g class="veh-broken-part" style="transform-origin: 152px 158px;">
              <g class="part-loose-fx">
                <path d="M68 48 Q82 36 98 42" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M118 52 Q132 48 138 60" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <!-- Rear articulated backhoe digging arm (left side!) -->
              <path d="M 154 156 L 106 76 Q 96 64 84 74 L 46 132 L 60 144 L 94 94 L 140 166 Z"
                    fill="${p.arm}" stroke="#3D2616" stroke-width="4.6" stroke-linejoin="round"/>
              <!-- Curved rear backhoe digging bucket with teeth -->
              <path d="M 62 138 L 28 136 Q 22 162 40 176 L 74 166 Q 64 154 62 138 Z"
                    fill="#64748B" stroke="#3D2616" stroke-width="4.4" stroke-linejoin="round"/>
              <path d="M 40 176 L 46 184 L 54 172 M 56 171 L 64 179 L 70 167"
                    fill="#CBD5E1" stroke="#3D2616" stroke-width="2.8" stroke-linejoin="round"/>
              <!-- Prominent hex bolt right at the backhoe elbow! -->
              <g class="veh-bolt" style="transform-origin: 96px 86px;">
                <polygon points="96,72 108,79 108,93 96,100 84,93 84,79" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.8" stroke-linejoin="round"/>
                <circle cx="96" cy="86" r="4.8" fill="#94A3B8" stroke="#3D2616" stroke-width="2.4"/>
              </g>
            </g>

            <g class="veh-sparkle-stars">
              <text x="128" y="64" font-size="22" fill="#FACC15" stroke="#3D2616" stroke-width="1">✦</text>
              <text x="312" y="96" font-size="20" fill="#38BDF8" stroke="#3D2616" stroke-width="0.9">✦</text>
            </g>
          </g>

          <!-- Giant heavy-duty tractor rear wheel -->
          <g class="veh-wheel veh-wheel-spin" style="transform-origin: 192px 202px;">
            <circle cx="192" cy="202" r="40" fill="#334155" stroke="#3D2616" stroke-width="5.2"/>
            <circle cx="192" cy="202" r="21" fill="#FDE047" stroke="#3D2616" stroke-width="4"/>
            <line x1="192" y1="184" x2="192" y2="220" stroke="#CA8A04" stroke-width="3.8" stroke-linecap="round"/>
            <line x1="174" y1="202" x2="210" y2="202" stroke="#CA8A04" stroke-width="3.8" stroke-linecap="round"/>
            <circle cx="192" cy="202" r="7.5" fill="${p.primary}" stroke="#3D2616" stroke-width="2.8"/>
          </g>

          <!-- Smaller front inflatable loader wheel -->
          <g class="veh-tire-flat" style="transform-origin: 334px 240px;">
            <g class="tire-deflated-folds">
              <path d="M292 236 Q290 223 304 216 Q319 208 334 208 Q349 208 364 216 Q378 223 376 236 Q372 242 334 242 Q296 242 292 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M302 233 Q310 227 316 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M352 233 Q358 227 366 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="334" cy="226" rx="12" ry="8" fill="#FDE047" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="334" cy="226" rx="4.5" ry="3.2" fill="${p.primary}" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 334px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 334px 212px;">
                <circle cx="334" cy="212" r="29" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="334" cy="212" r="14" fill="#FDE047" stroke="#3D2616" stroke-width="3.8"/>
                <line x1="334" y1="200" x2="334" y2="224" stroke="#CA8A04" stroke-width="3.2" stroke-linecap="round"/>
                <line x1="322" y1="212" x2="346" y2="212" stroke="#CA8A04" stroke-width="3.2" stroke-linecap="round"/>
                <circle cx="334" cy="212" r="5.5" fill="${p.primary}" stroke="#3D2616" stroke-width="2.4"/>
              </g>
            </g>
          </g>
          <g class="tire-flat-fx">
            <path d="M378 229 Q388 224 396 230" fill="none" stroke="#0EA5E9" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M381 218 Q392 211 400 216" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }
  }
];
