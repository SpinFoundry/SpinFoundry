/**
 * La Boîte à Jeux — Station de Lavage & Réparation Vehicles (V3)
 * 3 beloved storybook vehicles designed in Sago Mini / Bimi Boo proportions:
 *   1. Camion de Pompiers
 *   2. Tracteur Vert
 *   3. Fusée Spatiale
 *
 * V3 Upgrades:
 *  - Physically unmistakable FLAT TIRE: sagging creased rubber puddle + sunk smaller rim +
 *    animated "psss" air leaks that morph smoothly into a plump circular wheel as air pumps in.
 *  - Real CHASSIS TILT (`.veh-chassis-tilt`): the entire vehicle visibly leans toward its flat
 *    tire (-/+2.8deg) and rises back level step-by-step with every pump!
 *  - Strict `mudClipPath` keeping windshield/porthole face 100% spotless from second 1.
 *  - 4 progressive emotional faces (0/3 sad -> 1/3 relieved -> 2/3 eager -> 3/3 beaming).
 *  - Rocket launch detaches `.rocket-ship` cleanly from `.rocket-dolly` on the floor.
 */

export const VEHICLES = [
  {
    id: 'firetruck',
    name: 'Camion de Pompiers',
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
    name: 'Tracteur Vert',
    accent: '#16A34A',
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
    renderSVG() {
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
            <rect x="116" y="46" width="136" height="18" rx="9" fill="#15803D" stroke="#3D2616" stroke-width="4.5"/>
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
                  fill="#22C55E" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <rect x="248" y="138" width="128" height="16" rx="8" fill="#FACC15" stroke="#3D2616" stroke-width="3.5"/>
            <circle cx="388" cy="154" r="11" fill="#FEF08A" stroke="#3D2616" stroke-width="3.5"/>

            <g clip-path="url(#trShineClip)" class="veh-shine-sweep">
              <polygon points="-80,100 -10,100 -70,220 -140,220" fill="#FFFFFF" opacity="0.55"/>
            </g>

            <!-- Curved rear fender -->
            <path d="M76 164 Q138 110 206 164" fill="none" stroke="#15803D" stroke-width="14" stroke-linecap="round"/>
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
              <ellipse cx="140" cy="214" rx="8" ry="5" fill="#15803D" stroke="#3D2616" stroke-width="3"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 140px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 140px 186px;">
                <circle cx="140" cy="186" r="52" fill="#334155" stroke="#3D2616" stroke-width="5.5"/>
                <circle cx="140" cy="186" r="28" fill="#FACC15" stroke="#3D2616" stroke-width="4.5"/>
                <line x1="140" y1="160" x2="140" y2="212" stroke="#D97706" stroke-width="4" stroke-linecap="round"/>
                <line x1="114" y1="186" x2="166" y2="186" stroke="#D97706" stroke-width="4" stroke-linecap="round"/>
                <circle cx="140" cy="186" r="10" fill="#15803D" stroke="#3D2616" stroke-width="3.5"/>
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
              <circle cx="348" cy="208" r="5.5" fill="#15803D"/>
            </g>
          </g>
        </svg>
      `;
    }
  },
  {
    id: 'rocket',
    name: 'Fusée Spatiale',
    accent: '#0EA5E9',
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
    renderSVG() {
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
                <path d="M132 82 L94 38 L178 74 Z" fill="#F25C43" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
                <g class="veh-bolt" style="transform-origin: 145px 67px;">
                  <polygon points="145,55 156,61 156,73 145,79 134,73 134,61" fill="#FDE047" stroke="#3D2616" stroke-width="3.5" stroke-linejoin="round"/>
                  <circle cx="145" cy="67" r="4" fill="#CA8A04" stroke="#3D2616" stroke-width="2"/>
                </g>
              </g>

              <!-- Healthy lower fin -->
              <path d="M128 160 L98 182 L166 164 Z" fill="#F25C43" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>

              <!-- Rocket fuselage -->
              <path d="M90 98 Q240 44 392 124 Q240 204 90 150 Z"
                    fill="#FFFFFF" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M312 87 Q356 103 392 124 Q356 145 312 161 Q328 124 312 87 Z"
                    fill="#F25C43" stroke="#3D2616" stroke-width="4.5" stroke-linejoin="round"/>
              <path d="M142 82 L168 77 L168 171 L142 166 Z" fill="#0EA5E9" stroke="#3D2616" stroke-width="4"/>
              <rect x="76" y="100" width="18" height="48" rx="6" fill="#475569" stroke="#3D2616" stroke-width="4"/>

              <g clip-path="url(#rkShineClip)" class="veh-shine-sweep">
                <polygon points="-80,40 -10,40 -70,210 -140,210" fill="#BAE6FD" opacity="0.6"/>
              </g>

              <!-- Expressive Porthole Window -->
              <circle cx="244" cy="124" r="34" fill="#38BDF8" stroke="#3D2616" stroke-width="5"/>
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
    name: 'Bateau Marin',
    accent: '#0284C7',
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
    renderSVG() {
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

            <!-- Broken/Loose part: Red & yellow tugboat smokestack funnel with hex bolt -->
            <g class="veh-broken-part" style="transform-origin: 168px 82px;">
              <g class="part-loose-fx">
                <path d="M138 36 Q130 48 136 60" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M198 36 Q206 48 200 60" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <rect x="150" y="34" width="36" height="52" rx="10" fill="#EF4444" stroke="#3D2616" stroke-width="4.5"/>
              <rect x="148" y="48" width="40" height="14" rx="4" fill="#FACC15" stroke="#3D2616" stroke-width="3.5"/>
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
            <rect x="138" y="70" width="168" height="14" rx="7" fill="#0EA5E9" stroke="#3D2616" stroke-width="4.2"/>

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
                  fill="#0284C7" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Red lower hull keel stripe & yellow rail -->
            <path d="M 88 168 L 368 168 Q 354 188 330 192 L 114 192 Q 96 190 88 168 Z"
                  fill="#EF4444" stroke="#3D2616" stroke-width="3.5"/>
            <rect x="66" y="130" width="332" height="12" rx="6" fill="#FDE047" stroke="#3D2616" stroke-width="3.5"/>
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
    name: 'Moto Rouge',
    accent: '#F97316',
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
    renderSVG() {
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

            <!-- Sporty orange-red moto fairing & fuel tank -->
            <path d="M 118 130 Q 170 110 248 110 L 304 120 Q 326 144 312 188 L 138 188 Q 108 164 118 130 Z"
                  fill="#F97316" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Racing white/yellow side stripe -->
            <path d="M 136 154 L 300 144 L 296 160 L 140 168 Z" fill="#FDE047" stroke="#3D2616" stroke-width="3.2" stroke-linejoin="round"/>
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
            <path d="M 304 176 Q 340 152 374 178" fill="none" stroke="#EA580C" stroke-width="11" stroke-linecap="round"/>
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
            <circle cx="136" cy="204" r="6.5" fill="#F97316" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable moto wheel -->
          <g class="veh-tire-flat" style="transform-origin: 340px 240px;">
            <g class="tire-deflated-folds">
              <path d="M292 236 Q290 222 306 214 Q322 205 340 205 Q358 205 374 214 Q390 222 388 236 Q384 242 340 242 Q296 242 292 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M302 233 Q311 227 318 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M362 233 Q369 227 378 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="340" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="340" cy="224" rx="5" ry="3.4" fill="#F97316" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 340px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 340px 204px;">
                <circle cx="340" cy="204" r="36" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="340" cy="204" r="18" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="340" y1="188" x2="340" y2="220" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="324" y1="204" x2="356" y2="204" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="340" cy="204" r="6.5" fill="#F97316" stroke="#3D2616" stroke-width="2.5"/>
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
    name: 'Voiture Bleue',
    accent: '#3B82F6',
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
    renderSVG() {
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
            <!-- Broken/Loose part: Cute yellow roof luggage rack & suitcase with hex bolt -->
            <g class="veh-broken-part" style="transform-origin: 220px 76px;">
              <g class="part-loose-fx">
                <path d="M156 54 Q166 46 178 52" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
                <path d="M264 52 Q276 46 284 54" fill="none" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round"/>
              </g>
              <rect x="176" y="46" width="88" height="28" rx="9" fill="#F59E0B" stroke="#3D2616" stroke-width="4.2"/>
              <line x1="202" y1="46" x2="202" y2="74" stroke="#B45309" stroke-width="4"/>
              <line x1="238" y1="46" x2="238" y2="74" stroke="#B45309" stroke-width="4"/>
              <rect x="164" y="68" width="112" height="10" rx="5" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.8"/>
              <g class="veh-bolt" style="transform-origin: 220px 73px;">
                <polygon points="220,62 230,68 230,78 220,84 210,78 210,68" fill="#F8FAFC" stroke="#3D2616" stroke-width="3.5" stroke-linejoin="round"/>
                <circle cx="220" cy="73" r="3.6" fill="#94A3B8" stroke="#3D2616" stroke-width="2"/>
              </g>
            </g>

            <!-- Rounded friendly sky-blue car silhouette -->
            <path d="M 60 164 Q 68 134 114 132 L 146 84 Q 214 68 298 84 L 338 132 Q 392 138 402 170 L 402 200 L 60 200 Z"
                  fill="#38BDF8" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
            <!-- Sunny cream racing belt -->
            <rect x="64" y="166" width="334" height="12" rx="6" fill="#FEF08A" stroke="#3D2616" stroke-width="3.2"/>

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
            <circle cx="136" cy="206" r="6" fill="#38BDF8" stroke="#3D2616" stroke-width="2.5"/>
          </g>

          <!-- Front inflatable wheel -->
          <g class="veh-tire-flat" style="transform-origin: 332px 240px;">
            <g class="tire-deflated-folds">
              <path d="M284 236 Q282 222 298 214 Q314 205 332 205 Q350 205 366 214 Q382 222 380 236 Q376 242 332 242 Q288 242 284 236 Z"
                    fill="#334155" stroke="#3D2616" stroke-width="5" stroke-linejoin="round"/>
              <path d="M294 233 Q303 227 310 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M354 233 Q361 227 370 233" fill="none" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
              <ellipse cx="332" cy="224" rx="14" ry="9" fill="#CBD5E1" stroke="#3D2616" stroke-width="3.5"/>
              <ellipse cx="332" cy="224" rx="5" ry="3.4" fill="#38BDF8" stroke="#3D2616" stroke-width="2"/>
            </g>
            <g class="tire-plump-wheel" style="transform-origin: 332px 240px;">
              <g class="veh-wheel veh-wheel-spin" style="transform-origin: 332px 206px;">
                <circle cx="332" cy="206" r="33" fill="#334155" stroke="#3D2616" stroke-width="5"/>
                <circle cx="332" cy="206" r="16" fill="#F8FAFC" stroke="#3D2616" stroke-width="4"/>
                <line x1="332" y1="191" x2="332" y2="221" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="317" y1="206" x2="347" y2="206" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="332" cy="206" r="6" fill="#38BDF8" stroke="#3D2616" stroke-width="2.5"/>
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
  }
];
