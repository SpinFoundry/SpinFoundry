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
  }
];
