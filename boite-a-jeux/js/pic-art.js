/**
 * La Boîte à Jeux — Le Goûter de Pic · ALBUM « CLAIRIÈRE DE MIEL » (Itération 2)
 *
 * Charte unifiée « L'Album de la Clairière » (partagée avec Cache-Cache au Jardin) :
 *  - Encre unique brun noisette chaleureux : #342114
 *  - Lumière unique d'après-midi venant du haut-gauche
 *  - Décor plein-cadre 100% sans contour (3 plans gouache mate) — zéro bandes kaki mortes !
 *  - Branche naturelle émergeant du feuillage gauche (zéro tronc coupé en l'air) et dégagée du bouton parent à droite
 *  - 4 hérissons tendres & individualisés à piquants doux : en célébration `solved`, leurs 2 vraies pattes se lèvent joyeusement (zéro mini-baie parasite, zéro 4-pattes !)
 *  - Bols en bois tourné avec berceaux sculptés en creux alignés sur les galets (pas 48px à 4 baies), pattes chaudes rentrées avec petits doigts, accueil vectoriel net sans flou
 *  - Baies gourmandes à calice vert toujours visible + couronne de sélection papier découpé nette (zéro drop-shadow flou)
 *  - Charrette en 2 couches clippée (zéro débordement sous les roues)
 *  - Cabane à guirlande courbée organique + fanions sauge + bouton × intégré proprement
 */

export const INK = '#342114';
const BERRY = '#D43D2A';
const BERRY_D = '#9F2418';
const BERRY_HI = '#F18068';
const WOOD_HI = '#F2D29B';
const WOOD = '#CC9255';
const WOOD_D = '#A66E39';
const WOOD_DD = '#7D4F27';
const HOLLOW = '#5A3418';
const HOLLOW_LT = '#8A572B';
const STONE = '#725D3F';
const STONE_HI = '#97805A';
const LEAF = '#7FA262';
const LEAF_D = '#597B44';
const GOLD = '#F0BE59';
const GOLD_D = '#966A1E';
const PAW_FILL = '#E6C299';

const W_OBJ = 4.2;
const W_DET = 2.6;

/* ------------------------------------------------------------- géométrie --- */
/** 6 baies sur un pas de 168 px : la 6e baie (922) laisse 102 px libres à droite sous le bouton parent sur 740×360 ! */
export const BRANCH_SLOTS_X = [82, 250, 418, 586, 754, 922];

/** Abscisses des N places (berceaux du bol ET galets), relatives au centre. */
export function slotCenters(n) {
  const pitch = n >= 4 ? 48 : 54;
  const out = [];
  for (let i = 0; i < n; i += 1) out.push((i - (n - 1) / 2) * pitch);
  return out;
}

function contactShadow(cx, baseY, w, h = 11) {
  const hw = w / 2;
  const f = (v) => v.toFixed(1);
  return `<ellipse cx="${f(cx + 3)}" cy="${f(baseY)}" rx="${f(hw)}" ry="${f(h)}" fill="${INK}" opacity="0.13"/>`
    + `<ellipse cx="${f(cx + 5)}" cy="${f(baseY + 2)}" rx="${f(hw * 1.18)}" ry="${f(h * 1.25)}" fill="${INK}" opacity="0.06"/>`;
}

/* ------------------------------------------------ décor plein-cadre gouache */
export function renderPaperSceneSVG() {
  return `
    <svg class="pic-paper-svg" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="picSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F6F1DF"/>
          <stop offset="48%" stop-color="#FCF4E3"/>
          <stop offset="100%" stop-color="#F7E8C9"/>
        </linearGradient>
        <linearGradient id="picGroundGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#EBD3A3"/>
          <stop offset="68%" stop-color="#E3C48E"/>
          <stop offset="100%" stop-color="#D4B079"/>
        </linearGradient>
      </defs>

      <!-- PLAN 0 · Ciel clairière chaud + halo solaire haut-gauche -->
      <rect x="0" y="0" width="1200" height="760" fill="url(#picSkyGrad)"/>
      <circle cx="178" cy="112" r="142" fill="#FFF9E6" opacity="0.82"/>
      <circle cx="178" cy="112" r="78" fill="#FFFDF4" opacity="0.72"/>

      <!-- PLAN 1 · Canopée de sous-bois (masses gouache sans contour, couvrant haut 4:3) -->
      <g fill="#C9D6B0" opacity="0.85">
        <ellipse cx="62" cy="36" rx="220" ry="120"/>
        <ellipse cx="290" cy="12" rx="180" ry="90"/>
        <ellipse cx="1115" cy="32" rx="230" ry="116"/>
        <ellipse cx="905" cy="10" rx="172" ry="86"/>
      </g>
      <g fill="#A8BD91" opacity="0.8">
        <ellipse cx="30" cy="18" rx="160" ry="92"/>
        <ellipse cx="1168" cy="20" rx="168" ry="90"/>
        <ellipse cx="595" cy="-24" rx="210" ry="72"/>
      </g>

      <!-- PLAN 2 · Collines lointaines & bosquets doux (zéro contour) -->
      <path d="M -40 410 Q 210 338 460 378 Q 740 418 990 348 Q 1120 326 1240 368 L 1240 500 L -40 500 Z" fill="#CBD6B1"/>
      <path d="M -40 432 Q 165 370 360 406 Q 605 446 845 384 Q 1055 344 1240 404 L 1240 520 L -40 520 Z" fill="#A9BC93"/>

      <!-- Trois masses de bosquets doux derrière les hérissons -->
      <g fill="#8AA172">
        <ellipse cx="215" cy="396" rx="175" ry="94"/>
        <ellipse cx="600" cy="404" rx="165" ry="88"/>
        <ellipse cx="985" cy="394" rx="175" ry="94"/>
      </g>
      <g fill="#9BB282" opacity="0.65">
        <ellipse cx="178" cy="364" rx="108" ry="54"/>
        <ellipse cx="566" cy="374" rx="102" ry="50"/>
        <ellipse cx="948" cy="364" rx="108" ry="54"/>
      </g>

      <!-- PLAN 3 · Sol de la clairière de miel (plein cadre jusqu'en bas!) -->
      <path d="M -40 438 Q 280 416 600 428 Q 920 440 1240 422 L 1240 760 L -40 760 Z" fill="url(#picGroundGrad)"/>

      <!-- Taches de lumière organiques tombant de haut-gauche -->
      <path d="M 92 548 C 122 504 288 492 438 514 C 542 530 562 574 474 596 C 362 622 150 612 92 572 Z" fill="#F4DFB4" opacity="0.72"/>
      <path d="M 632 568 C 686 528 842 522 978 548 C 1068 566 1072 608 982 624 C 864 644 684 624 632 586 Z" fill="#F4DFB4" opacity="0.65"/>
      <path d="M 332 654 C 420 612 752 612 872 654 C 912 672 864 708 754 714 C 594 724 388 712 332 676 Z" fill="#DFBE88" opacity="0.4"/>

      <!-- Lisière douce au premier plan avec brins d'herbe gouache sans contour (zéro objet dénombrable!) -->
      <path d="M -40 716 Q 210 688 460 712 Q 740 732 1010 698 Q 1125 688 1240 710 L 1240 760 L -40 760 Z" fill="#C4A06C" opacity="0.52"/>
      <path d="M -30 760 C -10 690 54 654 162 658 C 236 662 284 700 304 760 Z" fill="#6F8A5B" opacity="0.74"/>
      <path d="M 896 760 C 920 694 976 660 1058 658 C 1142 656 1196 690 1230 760 Z" fill="#6F8A5B" opacity="0.74"/>
      <!-- Brins d'herbe doux sur les buttes (100% fond sans contour) -->
      <g fill="#84A16B" opacity="0.78">
        <path d="M 68 672 Q 60 644 50 634 Q 68 644 76 670 Z"/>
        <path d="M 90 666 Q 94 638 104 630 Q 100 648 98 666 Z"/>
        <path d="M 1084 666 Q 1078 638 1068 628 Q 1086 642 1094 666 Z"/>
        <path d="M 1110 668 Q 1118 642 1128 634 Q 1122 652 1118 670 Z"/>
      </g>
    </svg>
  `;
}

/* ----------------------------------------------------- branche organique --- */
/**
 * Branche naturelle émergeant hors-cadre à gauche depuis un feuillage doux
 * et s'effilant élégamment à x=964 (toujours dégagée du bouton parent en haut-droite sur 740×360 !).
 * ZÉRO moignon de tronc rectangulaire flottant !
 */
export function renderBranchSVG() {
  const twig = 'M -200 58 C 120 44 335 50 512 43 C 695 36 855 46 958 38';
  return `
    <svg class="pic-branch-svg" viewBox="0 0 1024 102" aria-hidden="true">
      <!-- Grappes de feuilles gouache sans contour accrochées au rameau -->
      <g fill="${LEAF}" opacity="0.92">
        <ellipse cx="-65" cy="40" rx="36" ry="16" transform="rotate(-14 -65 40)"/>
        <ellipse cx="14" cy="36" rx="34" ry="16" transform="rotate(-18 14 36)"/>
        <ellipse cx="48" cy="24" rx="26" ry="13" transform="rotate(-26 48 24)"/>
        <ellipse cx="168" cy="64" rx="22" ry="11" transform="rotate(20 168 64)"/>
        <ellipse cx="504" cy="23" rx="21" ry="10" transform="rotate(-14 504 23)"/>
        <ellipse cx="836" cy="22" rx="24" ry="11" transform="rotate(-18 836 22)"/>
        <ellipse cx="964" cy="30" rx="22" ry="11" transform="rotate(-22 964 30)"/>
        <ellipse cx="968" cy="48" rx="18" ry="9" transform="rotate(20 968 48)"/>
      </g>
      <g fill="${LEAF_D}" opacity="0.72">
        <ellipse cx="12" cy="52" rx="24" ry="11" transform="rotate(14 12 52)"/>
        <ellipse cx="188" cy="70" rx="14" ry="7" transform="rotate(30 188 70)"/>
        <ellipse cx="856" cy="28" rx="15" ry="7" transform="rotate(-6 856 28)"/>
      </g>

      <!-- Ombre portée douce du rameau -->
      <path d="${twig}" fill="none" stroke="${INK}" stroke-width="25" stroke-linecap="round" opacity="0.08" transform="translate(3 9)"/>
      <!-- Corps du rameau de bois tourné prolongé hors-cadre à gauche et effilé à droite -->
      <path d="${twig}" fill="none" stroke="${INK}" stroke-width="23" stroke-linecap="round"/>
      <path d="${twig}" fill="none" stroke="${WOOD_D}" stroke-width="15" stroke-linecap="round"/>
      <path d="M -185 53 C 125 39 335 45 512 38 C 695 31 852 41 954 34" fill="none" stroke="${WOOD}" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M -175 47 C 130 35 335 40 512 33 C 692 26 846 36 946 30" fill="none" stroke="${WOOD_HI}" stroke-width="3" stroke-linecap="round" opacity="0.88"/>
    </svg>
  `;
}

/** Pétales & étincelles douces de banquet lors d'une manche résolue (haut du ciel, zéro collision visages). */
export function renderBranchSparksSVG() {
  const star = (x, y, r) => `<path d="M ${x} ${y - r} Q ${x + r * 0.25} ${y - r * 0.25} ${x + r} ${y} Q ${x + r * 0.25} ${y + r * 0.25} ${x} ${y + r} Q ${x - r * 0.25} ${y + r * 0.25} ${x - r} ${y} Q ${x - r * 0.25} ${y - r * 0.25} ${x} ${y - r} Z" fill="${GOLD}" stroke="${GOLD_D}" stroke-width="2.2" stroke-linejoin="round"/>`;
  const petal = (x, y, rot, col) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="5" fill="${col}" transform="rotate(${rot} ${x} ${y})"/>`;
  return `
    <svg class="pic-branch-sparks-svg" viewBox="0 0 1024 600" aria-hidden="true">
      <g class="pic-reward-c">
        ${star(286, 102, 12)}
        ${star(512, 86, 11)}
        ${star(738, 100, 12)}
        ${petal(195, 112, -24, '#F4C96B')}
        ${petal(405, 118, 18, '#95B576')}
        ${petal(624, 114, -16, '#F29A86')}
        ${petal(835, 110, 26, '#F4C96B')}
      </g>
    </svg>
  `;
}

/* ------------------------------------------------- baie gouache gourmande -- */
export function renderBerrySVG() {
  return `
    <svg class="pic-berry-svg" viewBox="0 0 96 96" aria-hidden="true">
      <!-- Couronne nette papier découpé centrée sur le corps du fruit (derrière le pétiole!) -->
      <circle class="pic-berry-sel-ring" cx="48" cy="56" r="45.5" fill="none" stroke="#FFFDF4" stroke-width="8.5"/>
      <circle class="pic-berry-sel-ring pic-berry-sel-ring-inner" cx="48" cy="56" r="45.5" fill="none" stroke="#E29A2B" stroke-width="4"/>

      <!-- Pétiole continu entrant dans la branche (masqué dans bol/charrette) -->
      <path class="pic-berry-stem" d="M 48 22 C 47.5 6 48 -8 49 -24" fill="none" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/>
      <path class="pic-berry-stem" d="M 48 22 C 47.5 6 48 -8 49 -24" fill="none" stroke="${WOOD_D}" stroke-width="3.8" stroke-linecap="round"/>

      <!-- Corps du fruit gourmand -->
      <path class="pic-berry-disc" d="M 48 21 C 55 15 64 15 72 20 C 83 27 89 39 89 52 C 89 68 80 82 68 88 C 61 91 54 93 48 93 C 42 93 35 91 28 88 C 16 82 7 68 7 52 C 7 39 13 27 24 20 C 32 15 41 15 48 21 Z" fill="${BERRY}" stroke="${INK}" stroke-width="${W_OBJ}" stroke-linejoin="round"/>

      <!-- Ombre gouache croissante en bas-droite -->
      <path d="M 14 66 C 22 79 35 88 49 90 C 66 91 81 79 86 60 C 87 72 80 83 68 88 C 61 91 54 93 48 93 C 34 93 20 84 14 66 Z" fill="${BERRY_D}" opacity="0.88"/>

      <!-- Touche douce de lumière mate haut-gauche -->
      <ellipse cx="30" cy="40" rx="10" ry="6.5" fill="${BERRY_HI}" opacity="0.72" transform="rotate(-28 30 40)"/>

      <!-- Calice vert feuillu TOUJOURS visible (branche, bol, charrette!) -->
      <g class="pic-berry-leaf">
        <path d="M 48 22 C 55 14 66 13 73 19 C 66 25 56 26 48 22 Z" fill="${LEAF}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M 52 20 C 58 18 64 18 69 19" fill="none" stroke="${LEAF_D}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M 48 22 C 42 17 36 17 33 21 C 38 24 44 24 48 22 Z" fill="${LEAF_D}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      </g>
    </svg>
  `;
}

/* ------------------------------------ 4 hérissons tendres & individualisés - */
const HOG_VARIANTS = [
  // 0 : Noisette chaud + petite feuille sur l'oreille
  { coat: '#9B6E47', coatLit: '#BA8B60', coatDark: '#785031', face: '#F9EBD2', cheek: '#EC9D8B', accessory: 'leaf', scaleX: 1.0, scaleY: 1.0, tilt: -2 },
  // 1 : Miel doré + petite houppe claire sur le front
  { coat: '#AE7F4E', coatLit: '#CCA06B', coatDark: '#875D34', face: '#FBF0D9', cheek: '#F0A28D', accessory: 'tuft', scaleX: 1.05, scaleY: 0.96, tilt: 0 },
  // 2 : Châtaigne doux + petite fleur bouton-d'or
  { coat: '#8D5F42', coatLit: '#AD7D5C', coatDark: '#6A442C', face: '#F7E7CC', cheek: '#EA9788', accessory: 'flower', scaleX: 0.97, scaleY: 1.02, tilt: 2 },
  // 3 : Caramel sable + foulard sauge tout doux (jamais de clone en mode 4 bols!)
  { coat: '#A57B5A', coatLit: '#C49A78', coatDark: '#7E593E', face: '#FAF0DA', cheek: '#EE9E8C', accessory: 'scarf', scaleX: 1.02, scaleY: 0.99, tilt: -1.5 }
];

function buildSoftQuillMantle(cx, cy, rx, ry, lobes = 15) {
  const pts = [];
  const startDeg = 196;
  const endDeg = -16;
  for (let i = 0; i <= lobes; i += 1) {
    const t = i / lobes;
    const deg = startDeg + (endDeg - startDeg) * t;
    const a = (deg * Math.PI) / 180;
    const jitter = ((i * 37) % 5) * 0.65 - 1.3;
    const bx = cx + Math.cos(a) * rx;
    const by = cy - Math.sin(a) * ry;
    pts.push({ bx, by, deg, jitter });
  }

  let d = `M ${pts[0].bx.toFixed(1)} 192 L ${pts[0].bx.toFixed(1)} ${pts[0].by.toFixed(1)} `;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const midDeg = (p1.deg + p2.deg) / 2;
    const midA = (midDeg * Math.PI) / 180;
    const tipRx = rx + 10.5 + p1.jitter;
    const tipRy = ry + 10.5 + p1.jitter;
    const tx = cx + Math.cos(midA) * tipRx;
    const ty = cy - Math.sin(midA) * tipRy;
    d += `Q ${tx.toFixed(1)} ${ty.toFixed(1)} ${p2.bx.toFixed(1)} ${p2.by.toFixed(1)} `;
  }
  d += `L ${pts[pts.length - 1].bx.toFixed(1)} 192 Z`;
  return d;
}

const SOFT_QUILL_OUTER = buildSoftQuillMantle(88, 128, 72, 74, 15);
const SOFT_QUILL_INNER = buildSoftQuillMantle(88, 126, 58, 59, 11);

export function renderHedgehogSVG(variantIdx = 0) {
  const v = HOG_VARIANTS[((variantIdx | 0) % HOG_VARIANTS.length + HOG_VARIANTS.length) % HOG_VARIANTS.length];

  let accessorySvg = '';
  if (v.accessory === 'leaf') {
    accessorySvg = `<g transform="translate(56 62) rotate(-26)">
      <path d="M 0 0 C 8 -10 20 -10 26 -1 C 19 8 7 8 0 0 Z" fill="${LEAF}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M 4 -1 L 21 -1" stroke="${LEAF_D}" stroke-width="1.6" stroke-linecap="round"/>
    </g>`;
  } else if (v.accessory === 'flower') {
    accessorySvg = `<g transform="translate(124 64)">
      <circle cx="-5" cy="-3" r="4.5" fill="#FDE68A" stroke="${INK}" stroke-width="2"/>
      <circle cx="5" cy="-3" r="4.5" fill="#FDE68A" stroke="${INK}" stroke-width="2"/>
      <circle cx="0" cy="-8" r="4.5" fill="#FDE68A" stroke="${INK}" stroke-width="2"/>
      <circle cx="0" cy="2" r="4.5" fill="#FDE68A" stroke="${INK}" stroke-width="2"/>
      <circle cx="0" cy="-3" r="3.6" fill="#E89B2D"/>
    </g>`;
  } else if (v.accessory === 'tuft') {
    accessorySvg = `<path d="M 80 68 Q 85 55 91 65 Q 96 57 98 69" fill="${v.coatLit}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (v.accessory === 'scarf') {
    accessorySvg = `<path d="M 58 136 Q 88 148 118 136 Q 120 148 88 156 Q 56 148 58 136 Z" fill="#82A469" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>`;
  }

  return `
    <svg class="pic-hedgehog-svg" viewBox="0 0 176 200" aria-hidden="true">
      <g transform="translate(88 140) scale(${v.scaleX} ${v.scaleY}) translate(-88 -140)">
        <!-- Manteau doux de piquants en couches gouache -->
        <path d="${SOFT_QUILL_OUTER}" fill="${v.coat}" stroke="${INK}" stroke-width="${W_OBJ}" stroke-linejoin="round"/>
        <path d="M 28 118 C 30 74 62 54 102 58 C 72 68 48 88 38 124 Z" fill="${v.coatLit}" opacity="0.7"/>
        <path d="${SOFT_QUILL_INNER}" fill="${v.coatDark}" opacity="0.28"/>
        <g fill="${v.coatLit}" opacity="0.58">
          <ellipse cx="44" cy="96" rx="4" ry="8" transform="rotate(-38 44 96)"/>
          <ellipse cx="62" cy="70" rx="4" ry="8" transform="rotate(-18 62 70)"/>
          <ellipse cx="116" cy="72" rx="4" ry="8" transform="rotate(20 116 72)"/>
          <ellipse cx="134" cy="98" rx="4" ry="8" transform="rotate(38 134 98)"/>
        </g>

        <!-- Tête ronde chaleureuse (pivot centré en fill-box -> ZERO décalage d'oreille!) -->
        <g class="pic-hog-head" style="transform: rotate(${v.tilt}deg);">
          <g class="pic-ear">
            <circle cx="57" cy="86" r="11" fill="${v.face}" stroke="${INK}" stroke-width="3.2"/>
            <circle cx="57" cy="86" r="5.5" fill="${v.cheek}" opacity="0.65"/>
          </g>
          <g class="pic-ear">
            <circle cx="119" cy="86" r="11" fill="${v.face}" stroke="${INK}" stroke-width="3.2"/>
            <circle cx="119" cy="86" r="5.5" fill="${v.cheek}" opacity="0.65"/>
          </g>

          <path d="M 88 68 C 110 68 125 83 125 104 C 125 123 111 140 88 143 C 65 140 51 123 51 104 C 51 83 66 68 88 68 Z"
                fill="${v.face}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
          <ellipse cx="88" cy="116" rx="19" ry="15" fill="#FFF7E6"/>

          <ellipse class="pic-cheeks" cx="65" cy="112" rx="8.5" ry="5" fill="${v.cheek}" opacity="0.72"/>
          <ellipse class="pic-cheeks" cx="111" cy="112" rx="8.5" ry="5" fill="${v.cheek}" opacity="0.72"/>

          <g class="pic-eyes-calm">
            <circle cx="74" cy="99" r="5.4" fill="${INK}"/>
            <circle cx="72.4" cy="97" r="1.9" fill="#FFFFFF"/>
            <circle cx="102" cy="99" r="5.4" fill="${INK}"/>
            <circle cx="100.4" cy="97" r="1.9" fill="#FFFFFF"/>
          </g>
          <g class="pic-eyes-happy">
            <path d="M 67 101 Q 74 91 81 101" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
            <path d="M 95 101 Q 102 91 109 101" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
          </g>

          <g class="pic-nose">
            <ellipse cx="88" cy="114" rx="6.2" ry="4.6" fill="${INK}"/>
            <ellipse cx="86.2" cy="112.6" rx="2" ry="1.2" fill="#FFFFFF" opacity="0.55"/>
          </g>

          <path class="pic-mouth-calm" d="M 81 124 Q 88 130 95 124" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
          <path class="pic-mouth-happy" d="M 79 123 Q 88 135 97 123 Z" fill="#E36E63" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>

          ${accessorySvg}
        </g>

        <!-- En célébration 'solved', les 2 vraies pattes se lèvent joyeusement près des joues (zéro mini-baie, zéro 4-pattes!) -->
        <g class="pic-hog-paws-up">
          <g transform="translate(46 118) rotate(-28)">
            <ellipse cx="0" cy="0" rx="11" ry="8.5" fill="${PAW_FILL}" stroke="${INK}" stroke-width="3.2"/>
            <path d="M -4 -5 L -2 -1 M 2 -6 L 2 -1" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
          </g>
          <g transform="translate(130 118) rotate(28)">
            <ellipse cx="0" cy="0" rx="11" ry="8.5" fill="${PAW_FILL}" stroke="${INK}" stroke-width="3.2"/>
            <path d="M 4 -5 L 2 -1 M -2 -6 L -2 -1" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
          </g>
        </g>
      </g>
    </svg>
  `;
}

/* ------------------------------------------- bol en bois tourné épuré ------ */
const BOWL_VB_H = 128;

export function renderBowlBackSVG(w = 236) {
  const cx = w / 2;
  const rx = w / 2 - 2;
  const ry = 25;
  const cy = 44;
  const ix = rx - 9;
  const iy = ry - 6;
  return `
    <svg class="pic-bowl-back-svg" viewBox="0 0 ${w} ${BOWL_VB_H}" aria-hidden="true">
      <!-- Couronne d'accueil vectorielle nette (remplace le drop-shadow flou lors de la sélection!) -->
      <ellipse class="pic-bowl-welcome" cx="${cx}" cy="${cy}" rx="${rx + 5}" ry="${ry + 4}" fill="none" stroke="#FFFDF4" stroke-width="8"/>
      <ellipse class="pic-bowl-welcome pic-bowl-welcome-gold" cx="${cx}" cy="${cy}" rx="${rx + 5}" ry="${ry + 4}" fill="none" stroke="#E29A2B" stroke-width="3.8"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${WOOD_HI}" stroke="${INK}" stroke-width="${W_OBJ}"/>
      <ellipse cx="${cx}" cy="${cy + 2}" rx="${ix}" ry="${iy}" fill="${HOLLOW}"/>
      <path d="M ${(cx - ix).toFixed(1)} ${(cy + 2).toFixed(1)} A ${ix} ${iy} 0 0 1 ${(cx + ix).toFixed(1)} ${(cy + 2).toFixed(1)} A ${ix} ${(iy * 0.55).toFixed(1)} 0 0 0 ${(cx - ix).toFixed(1)} ${(cy + 2).toFixed(1)} Z" fill="${HOLLOW_LT}"/>
    </svg>
  `;
}

/**
 * Façade du bol : bois tourné chaleureux + berceaux sculptés en creux alignés sur les galets
 * + 2 petites pattes chaudes rentrées avec doigts fins (s'effacent en `solved` quand elles se lèvent!).
 */
export function renderBowlFrontSVG(targetCount, filledCount, w = 236) {
  const n = Math.max(1, Math.min(4, targetCount));
  const cx = w / 2;
  const rx = w / 2 - 2;
  const rimCy = 44;
  const rimRy = 25;
  const baseY = 114;
  const footRx = w * 0.19;
  const offsets = slotCenters(n);

  // Berceaux circulaires sculptés dans le bois de la façade (liseré clair en bas = vrai relief creusé!)
  const cradles = offsets.map((dx) => {
    const x = cx + dx;
    const cy = 83;
    const r = n >= 4 ? 13 : 15;
    return `
      <g class="pic-cradle">
        <circle class="pic-cradle-ring" cx="${x.toFixed(1)}" cy="${cy}" r="${r}" fill="${WOOD_D}" stroke="${INK}" stroke-width="2.6"/>
        <circle cx="${x.toFixed(1)}" cy="${(cy - 1).toFixed(1)}" r="${(r - 3).toFixed(1)}" fill="${HOLLOW}" opacity="0.58"/>
        <!-- Reflet clair dans la lèvre basse du creux (lumière haut-gauche!) -->
        <path d="M ${(x - r + 4.5).toFixed(1)} ${(cy + r - 5.5).toFixed(1)} Q ${x.toFixed(1)} ${(cy + r - 1.5).toFixed(1)} ${(x + r - 4.5).toFixed(1)} ${(cy + r - 5.5).toFixed(1)}" fill="none" stroke="${WOOD_HI}" stroke-width="2.2" stroke-linecap="round" opacity="0.82"/>
      </g>
    `;
  }).join('');

  // Petites pattes tendres rentrées vers l'intérieur (zéro look "anses blanches" et zéro chevauchement baies!)
  const pawDist = n >= 4 ? rx - 14 : Math.min(rx - 18, rx * 0.72);
  const pawLx = cx - pawDist;
  const pawRx = cx + pawDist;
  const pawY = rimCy + Math.sqrt(Math.max(0, 1 - (pawDist / rx) ** 2)) * (rimRy - 2);
  const paws = `
    <g class="pic-paws">
      <g transform="translate(${pawLx.toFixed(1)} ${pawY.toFixed(1)}) rotate(-10)">
        <ellipse cx="0" cy="0" rx="11" ry="8" fill="${PAW_FILL}" stroke="${INK}" stroke-width="3"/>
        <path d="M -3 3 L -3 6.5 M 2 3.5 L 2 6.8" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      </g>
      <g transform="translate(${pawRx.toFixed(1)} ${pawY.toFixed(1)}) rotate(10)">
        <ellipse cx="0" cy="0" rx="11" ry="8" fill="${PAW_FILL}" stroke="${INK}" stroke-width="3"/>
        <path d="M 3 3 L 3 6.5 M -2 3.5 L -2 6.8" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      </g>
    </g>
  `;

  return `
    <svg class="pic-bowl-front-svg" viewBox="0 0 ${w} ${BOWL_VB_H}" aria-hidden="true">
      ${contactShadow(cx, baseY + 5, w * 0.78, 9)}

      <!-- Pied tourné -->
      <path d="M ${(cx - footRx).toFixed(1)} ${(baseY - 12).toFixed(1)} C ${(cx - footRx).toFixed(1)} ${(baseY + 7).toFixed(1)} ${(cx + footRx).toFixed(1)} ${(baseY + 7).toFixed(1)} ${(cx + footRx).toFixed(1)} ${(baseY - 12).toFixed(1)} Z" fill="${WOOD_D}" stroke="${INK}" stroke-width="${W_OBJ}" stroke-linejoin="round"/>

      <!-- Corps en bois tourné -->
      <path d="M 4 ${(rimCy + 2).toFixed(1)} C 8 ${rimCy + 46} ${(cx - rx * 0.56).toFixed(1)} ${baseY - 2} ${cx.toFixed(1)} ${baseY - 2} C ${(cx + rx * 0.56).toFixed(1)} ${baseY - 2} ${w - 8} ${rimCy + 46} ${w - 4} ${(rimCy + 2).toFixed(1)} A ${rx - 2} ${rimRy - 3} 0 0 1 4 ${(rimCy + 2).toFixed(1)} Z" fill="${WOOD}" stroke="${INK}" stroke-width="${W_OBJ}" stroke-linejoin="round"/>

      <!-- Lumière douce sur la lèvre avant -->
      <path d="M 2 ${rimCy} A ${rx} ${rimRy} 0 0 0 ${w - 2} ${rimCy} A ${rx} ${rimRy} 0 0 1 2 ${rimCy} Z" fill="${WOOD_HI}" opacity="0.96"/>
      <path class="pic-bowl-lit" d="M 8 ${rimCy + 1} A ${rx - 6} ${rimRy - 5} 0 0 0 ${w - 8} ${rimCy + 1} A ${rx - 6} ${rimRy - 5} 0 0 1 8 ${rimCy + 1} Z" fill="#FFFDF4" opacity="0.88"/>

      <!-- Ombre douce côté droit -->
      <path d="M ${(w - 13).toFixed(1)} ${rimCy + 6} C ${(w - 9).toFixed(1)} ${rimCy + 40} ${(cx + rx * 0.52).toFixed(1)} ${baseY - 6} ${(cx + rx * 0.22).toFixed(1)} ${baseY - 4} C ${(cx + rx * 0.66).toFixed(1)} ${baseY - 16} ${(w - 28).toFixed(1)} ${rimCy + 32} ${(w - 13).toFixed(1)} ${rimCy + 6} Z" fill="${WOOD_D}" opacity="0.46"/>

      ${cradles}
      ${paws}
    </svg>
  `;
}

/* ------------------------------------------- ligne de galets (référence) --- */
export function pebbleLedgeWidth(n) {
  const count = Math.max(1, Math.min(4, n));
  return (count - 1) * (count >= 4 ? 48 : 54) + 64;
}

export function renderPebbleLedgeSVG(n) {
  const count = Math.max(1, Math.min(4, n));
  const offsets = slotCenters(count);
  const width = pebbleLedgeWidth(count);
  const cx = width / 2;
  const y = 21;
  const stones = offsets.map((dx) => {
    const x = cx + dx;
    return `
      <g class="pic-pebble">
        <ellipse cx="${(x + 2).toFixed(1)}" cy="${y + 15}" rx="17" ry="4.5" fill="${INK}" opacity="0.14"/>
        <path d="M ${(x - 19).toFixed(1)} ${y + 4} C ${(x - 21).toFixed(1)} ${y - 8} ${(x - 12).toFixed(1)} ${y - 16} ${x.toFixed(1)} ${y - 16} C ${(x + 12).toFixed(1)} ${y - 16} ${(x + 21).toFixed(1)} ${y - 7} ${(x + 20).toFixed(1)} ${y + 3} C ${(x + 20).toFixed(1)} ${y + 13} ${(x + 10).toFixed(1)} ${y + 16} ${x.toFixed(1)} ${y + 16} C ${(x - 11).toFixed(1)} ${y + 16} ${(x - 18).toFixed(1)} ${y + 12} ${(x - 19).toFixed(1)} ${y + 4} Z" fill="${STONE}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M ${(x - 12).toFixed(1)} ${y - 3} C ${(x - 8).toFixed(1)} ${y - 11} ${(x + 2).toFixed(1)} ${y - 12} ${(x + 9).toFixed(1)} ${y - 8} C ${(x + 2).toFixed(1)} ${y - 6} ${(x - 5).toFixed(1)} ${y - 5} ${(x - 12).toFixed(1)} ${y - 3} Z" fill="${STONE_HI}"/>
      </g>
    `;
  }).join('');

  return `
    <svg class="pic-pebble-ledge-svg" viewBox="0 0 ${width} 44" aria-hidden="true">
      <path class="pic-ledge-socle" d="M 4 ${y + 19} C ${(cx * 0.5).toFixed(1)} ${y + 23} ${(cx * 1.5).toFixed(1)} ${y + 23} ${width - 4} ${y + 19}" fill="none" stroke="${WOOD_DD}" stroke-width="3.6" stroke-linecap="round" opacity="0.52"/>
      ${stones}
    </svg>
  `;
}

/* ------------------------------------------- charrette en 2 couches -------- */
export function renderCartBackSVG() {
  return `
    <svg class="pic-cart-svg" viewBox="0 0 212 104" aria-hidden="true">
      ${contactShadow(114, 92, 134, 9)}
      <!-- Anneau d'accueil vectoriel net pour la charrette -->
      <path class="pic-cart-welcome" d="M 44 30 L 184 30 L 176 84 C 148 90 80 90 52 84 Z" fill="none" stroke="#FFFDF4" stroke-width="9" stroke-linejoin="round"/>
      <path class="pic-cart-welcome pic-cart-welcome-gold" d="M 44 30 L 184 30 L 176 84 C 148 90 80 90 52 84 Z" fill="none" stroke="#E29A2B" stroke-width="4.2" stroke-linejoin="round"/>
      <!-- Timon en bois à gauche -->
      <path d="M 22 36 L 52 54" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
      <path d="M 22 36 L 52 54" fill="none" stroke="${WOOD_HI}" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="20" cy="35" r="5" fill="${WOOD}" stroke="${INK}" stroke-width="3"/>
      <!-- Paroi arrière & creux sombre de la caisse -->
      <path d="M 48 34 L 180 34 L 174 78 C 148 84 80 84 54 78 Z" fill="${HOLLOW}" stroke="${INK}" stroke-width="${W_OBJ}" stroke-linejoin="round"/>
      <path d="M 52 34 L 176 34 L 174 44 L 54 44 Z" fill="${HOLLOW_LT}" opacity="0.72"/>
    </svg>
  `;
}

export function renderCartFrontSVG() {
  return `
    <svg class="pic-cart-svg" viewBox="0 0 212 104" aria-hidden="true">
      <path d="M 46 44 L 182 44 L 172 80 C 146 86 82 86 56 80 Z" fill="${WOOD}" stroke="${INK}" stroke-width="${W_OBJ}" stroke-linejoin="round"/>
      <path d="M 51 56 C 88 53 140 53 177 56 L 175 63 C 140 66 88 66 53 63 Z" fill="${WOOD_D}" opacity="0.7"/>
      <path d="M 54 70 C 90 67 138 67 173 70 L 171 76 C 138 79 90 79 56 76 Z" fill="${WOOD_D}" opacity="0.55"/>
      <path d="M 44 42 L 184 42 L 181 49 L 47 49 Z" fill="${WOOD_HI}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 74 49 L 72 81 M 114 49 L 114 83 M 154 49 L 156 81" fill="none" stroke="${WOOD_DD}" stroke-width="2.4" opacity="0.55"/>
      <circle cx="80" cy="84" r="15" fill="${WOOD_D}" stroke="${INK}" stroke-width="${W_OBJ}"/>
      <circle cx="80" cy="84" r="5.5" fill="${WOOD_HI}" stroke="${INK}" stroke-width="${W_DET}"/>
      <circle cx="148" cy="84" r="15" fill="${WOOD_D}" stroke="${INK}" stroke-width="${W_OBJ}"/>
      <circle cx="148" cy="84" r="5.5" fill="${WOOD_HI}" stroke="${INK}" stroke-width="${W_DET}"/>
    </svg>
  `;
}

/* ------------------------------------------- chrome unifié & cabane -------- */
export function renderExitIconSVG() {
  return `
    <svg class="pic-ctrl-glyph" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="15 4.5 7.5 12 15 19.5"/>
    </svg>
  `;
}

export function renderCabaneIconSVG() {
  return `
    <svg viewBox="0 0 38 34" width="28" height="26" aria-hidden="true">
      <path d="M 4 13.5 L 19 4 L 34 13.5" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 5 16 L 33 16 L 31 30 C 24 32 14 32 7 30 Z" fill="${WOOD}" stroke="${INK}" stroke-width="3"/>
      <circle cx="13" cy="23" r="3.4" fill="${BERRY}" stroke="${INK}" stroke-width="2"/>
      <circle cx="24" cy="23" r="3.4" fill="${BERRY}" stroke="${INK}" stroke-width="2"/>
    </svg>
  `;
}

/** Cordelette en guirlande souple + 2 petits fanions sauge aux extrémités. */
export function renderCabaneTwineSVG() {
  return `
    <svg class="pic-cabane-twine-svg" viewBox="0 0 460 36" preserveAspectRatio="none" aria-hidden="true">
      <path d="M 6 10 Q 230 28 454 10" fill="none" stroke="${WOOD_DD}" stroke-width="3.8" stroke-linecap="round"/>
      <polygon points="18,12 36,14 25,28" fill="${LEAF}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="442,12 424,14 435,28" fill="${LEAF}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    </svg>
  `;
}

export function renderCabaneStampSVG(stamp) {
  if (!stamp) {
    return `
      <svg class="cabane-stamp-svg" viewBox="0 0 48 56" aria-hidden="true">
        <circle cx="24" cy="34" r="15" fill="none" stroke="${WOOD_DD}" stroke-width="2.6" stroke-dasharray="4 5" opacity="0.65"/>
      </svg>
    `;
  }
  const dash = stamp.assisted ? 'stroke-dasharray="5 4"' : '';
  return `
    <svg class="cabane-stamp-svg" viewBox="0 0 48 56" aria-hidden="true">
      <rect x="20" y="3" width="8" height="14" rx="3" fill="${WOOD_D}" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="24" cy="34" r="18" fill="${WOOD_HI}" stroke="${INK}" stroke-width="3" ${dash}/>
      <path d="M 24 24 C 31 24 35 29 35 35 C 35 40 30 43 24 43 C 18 43 13 40 13 35 C 13 29 17 24 24 24 Z" fill="${BERRY}" stroke="${INK}" stroke-width="2.5"/>
      <path d="M 24 24 C 28 20 33 20 35 23 C 31 25 27 25 24 24 Z" fill="${LEAF}" stroke="${INK}" stroke-width="1.8"/>
    </svg>
  `;
}

export function renderCabaneEmptySVG() {
  const xs = [32, 74, 116, 158, 200, 242];
  const clips = xs.map((x) => `<rect x="${x - 3.5}" y="8" width="7" height="13" rx="2.5" fill="${WOOD_D}" stroke="${INK}" stroke-width="2.2"/>`).join('');
  const rings = xs.map((x) => `<circle cx="${x}" cy="38" r="15" fill="none" stroke="${WOOD_DD}" stroke-width="3.2" stroke-dasharray="5 5" opacity="0.72"/>`).join('');
  return `
    <svg class="pic-cabane-empty-svg" viewBox="0 0 274 64" aria-hidden="true">
      <path d="M 6 12 Q 137 28 268 12" fill="none" stroke="${WOOD_DD}" stroke-width="4" stroke-linecap="round"/>
      ${clips}
      ${rings}
    </svg>
  `;
}
