/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Plans, Constants, Hydration & Formatters
   ═══════════════════════════════════════════════ */

export const KEYS = {
  ACTIVE_USER: 'spinfoundry_mcm_active_user',
  CACHE: 'spinfoundry_mcm_cache_v2',
  ACTIVE_WORKOUT: 'spinfoundry_mcm_active_workout_v2',
  THEME: 'spinfoundry_mcm_theme',
  ACCENT: 'spinfoundry_mcm_accent',
  TTS: 'spinfoundry_mcm_tts',
  WATCH_MODE: 'spinfoundry_mcm_watch_mode',
  MIGRATED_UID: 'spinfoundry_mcm_migrated_uid'
};

export const LBS_TO_KG = 0.45359237;

export function getExerciseWeightUnit(ex) {
  return ex?.weightUnit === 'lbs' ? 'lbs' : 'kg';
}

export function getExerciseTareKg(ex) {
  const t = Number(ex?.tareKg);
  return Number.isFinite(t) && t > 0 ? t : 0;
}

export function convertRawWeightToKg(rawWeight, ex) {
  const w = Number(rawWeight) || 0;
  if (w <= 0) return 0;
  return getExerciseWeightUnit(ex) === 'lbs' ? w * LBS_TO_KG : w;
}

export const ACCENTS = [
  { id: 'blue', label: 'Bleu', hex: '#2563eb' },
  { id: 'emerald', label: 'Émeraude', hex: '#059669' },
  { id: 'orange', label: 'Orange', hex: '#ea580c' },
  { id: 'rose', label: 'Rose', hex: '#e11d48' },
  { id: 'purple', label: 'Violet', hex: '#7c3aed' }
];

export const CHAIN_LABELS = {
  poussee: 'Poussée',
  tirage: 'Tirage',
  jambes: 'Jambes / Fessiers',
  bras: 'Bras',
  epaules: 'Épaules / Coiffe',
  gainage: 'Gainage L5-S1',
  cardio: 'Cardio Zone 2'
};

export const BAND_LEVELS = [
  { level: 1, label: 'Rouge', dot: '🔴', cls: 'band-1' },
  { level: 2, label: 'Vert', dot: '🟢', cls: 'band-2' },
  { level: 3, label: 'Bleu', dot: '🔵', cls: 'band-3' },
  { level: 4, label: 'Noir', dot: '⚫', cls: 'band-4' }
];

export const BAND_EXERCISE_IDS = new Set([
  'b_ext_rot_opt',
  'm_01_band_pull_apart',
  'm_02_band_dislocates',
  'm_03_pull_apart_x',
  'm_04_bow_thoracic'
]);

export const BODYWEIGHT_EXERCISE_IDS = new Set([
  'm_08_tibialis_raises',
  'm_09_shin_box',
  'm_09b_glute_bridge',
  'm_09c_dead_bug',
  'm_10b_hamstring_walkout',
  'm_test_pushups_max',
  'm_10_fire_hydrant',
  'm_11_knuckle_raises',
  'm_12_scapular_pushups',
  'm_12d_tempo_pushups',
  'm_12e_decline_pushups',
  'm_17_elephant_walk',
  'm_18_thoracic_ext'
]);

export const MINUTES_EXERCISE_IDS = new Set([
  'a_cardio_z2_opt',
  'b_cardio_z2_opt',
  'a_cardio_stairs_opt',
  'b_cardio_stairs_opt',
  'cardio_libre_bike',
  'cardio_libre_rower',
  'cardio_libre_walk',
  'cardio_libre_stairs',
  'cardio_libre_swim',
  'cardio_libre_vo2_z5'
]);

export const CARDIO_EXERCISE_IDS = new Set([
  'a_cardio_z2_opt',
  'b_cardio_z2_opt',
  'a_cardio_stairs_opt',
  'b_cardio_stairs_opt',
  'cardio_libre_bike',
  'cardio_libre_rower',
  'cardio_libre_walk',
  'cardio_libre_stairs',
  'cardio_libre_swim',
  'cardio_libre_vo2_z5'
]);

export const BUREAU_PAUSE_ROUTINE = {
  id: 'bureau_pause_4m',
  name: 'Pause Bureau (4 min)',
  steps: [
    { kind: 'prep', badge: 'PRÊT', sub: 'Levez-vous loin de l’écran, épaules basses...', sec: 4, speech: 'Pause bureau 4 minutes. Levez-vous, en place !', sound: 'prep' },
    { kind: 'hold', badge: '1/4 · THORAX', sub: 'Mains sur dossier/bureau : extension thoracique douce, fessiers serrés', sec: 45, speech: 'Extension thoracique sur le bureau, 45 secondes. Respirez ample.', sound: 'go' },
    { kind: 'switch', badge: 'SUIVANT', sub: 'Debout, grandissez la nuque...', sec: 5, speech: 'Suivant : rétractions cervicales.', sound: 'switch' },
    { kind: 'hold', badge: '2/4 · NUQUE', sub: 'Chin tucks lents : rentrez le menton sans baisser la tête (auto-grandissement)', sec: 40, speech: 'Rétractions cervicales lentes, 40 secondes.', sound: 'go' },
    { kind: 'switch', badge: 'SUIVANT', sub: 'Face au mur, pied avant à 10 cm...', sec: 5, speech: 'Suivant : mobilité chevilles.', sound: 'switch' },
    { kind: 'hold', badge: '3/4 · CHEVILLE G', sub: 'Genou gauche vers le mur en gardant le talon plaqué au sol', sec: 30, speech: 'Cheville gauche, 30 secondes.', sound: 'go' },
    { kind: 'switch', badge: 'CHANGER', sub: 'Changez de pied...', sec: 4, speech: 'Changez de cheville.', sound: 'switch' },
    { kind: 'hold', badge: '3/4 · CHEVILLE D', sub: 'Genou droit vers le mur, talon collé au sol', sec: 30, speech: 'Cheville droite, 30 secondes.', sound: 'go' },
    { kind: 'switch', badge: 'SUIVANT', sub: 'Fente debout douce, bassin en rétroversion...', sec: 5, speech: 'Dernier : ouverture des hanches.', sound: 'switch' },
    { kind: 'hold', badge: '4/4 · HANCHE G', sub: 'Fessier gauche serré, bassin neutre sans creuser L5-S1', sec: 30, speech: 'Ouverture hanche gauche, 30 secondes.', sound: 'go' },
    { kind: 'switch', badge: 'CHANGER', sub: 'Changez de côté...', sec: 4, speech: 'Changez de jambe.', sound: 'switch' },
    { kind: 'hold', badge: '4/4 · HANCHE D', sub: 'Fessier droit serré, étirement doux du psoas', sec: 30, speech: 'Ouverture hanche droite, 30 secondes.', sound: 'go' }
  ]
};

export const CARDIO_LIBRE_CATALOG = [
  {
    id: 'cardio_libre_bike',
    name: 'Vélo / Ergocycle Zone 2',
    label: '🚴 Vélo Z2',
    mode: 'z2',
    defaultMin: 35,
    chain: 'cardio',
    isCardio: true,
    isMinutes: true,
    isTimed: true,
    cue: 'Allure conversationnelle (Zone 2, ~65–75 % FCmax), cadence fluide 75–90 rpm.'
  },
  {
    id: 'cardio_libre_walk',
    name: 'Marche inclinée / Rapide Zone 2',
    label: '🚶 Marche Z2',
    mode: 'z2',
    defaultMin: 40,
    chain: 'cardio',
    isCardio: true,
    isMinutes: true,
    isTimed: true,
    cue: 'Marche active ou tapis incliné 6–10 %, zéro impact L5-S1, respiration nasale possible.'
  },
  {
    id: 'cardio_libre_rower',
    name: 'Rameur Zone 2',
    label: '🚣 Rameur Z2',
    mode: 'z2',
    defaultMin: 25,
    chain: 'cardio',
    isCardio: true,
    isMinutes: true,
    isTimed: true,
    cue: 'Dos neutre gainé, poussée jambes d’abord, amplitude contrôlée sur l’épaule droite.'
  },
  {
    id: 'cardio_libre_stairs',
    name: 'Machine Escalier Zone 2',
    label: '🪜 Escalier Z2',
    mode: 'z2',
    defaultMin: 20,
    chain: 'cardio',
    isCardio: true,
    isMinutes: true,
    isTimed: true,
    cue: 'Buste droit, appui léger sur les mains, cadence régulière.'
  },
  {
    id: 'cardio_libre_swim',
    name: 'Natation / Cardio doux',
    label: '🏊 Natation',
    mode: 'z2',
    defaultMin: 30,
    chain: 'cardio',
    isCardio: true,
    isMinutes: true,
    isTimed: true,
    cue: 'Décompression axiale idéale L5-S1 ; dosez l’amplitude arrière sur l’épaule droite.'
  },
  {
    id: 'cardio_libre_vo2_z5',
    name: 'VO2max Z5 (4 × 3 min sans impact)',
    label: '🔥 VO2max 4×3m',
    mode: 'z5',
    defaultMin: 20,
    chain: 'cardio',
    isCardio: true,
    isMinutes: true,
    isTimed: true,
    cue: 'Protocole norvégien adapté sans impact (vélo/rameur/escalier) : 4 × 3 min soutenues (RPE 8–9) / 2 min récup facile. 1× toutes les 1–2 sem.'
  }
];

export const LONGEVITY_TESTS_CATALOG = [
  {
    id: 'dead_hang_sec',
    title: 'Dead Hang actif',
    pillar: 'Grip & Épaules',
    unit: 's',
    targetText: 'Cible : ≥ 45 s (or ≥ 60 s)',
    green: 45,
    gold: 60,
    higherIsBetter: true,
    hint: 'Suspension propre épaules engagées (sans pincement épaule droite).'
  },
  {
    id: 'carry_pct_bw',
    title: 'Suitcase Carry (40 s / côté)',
    pillar: 'Grip & L5-S1',
    unit: '% PDC',
    targetText: 'Cible : ≥ 25 % PDC (or ≥ 35 %)',
    green: 25,
    gold: 35,
    higherIsBetter: true,
    hint: 'Charge tenue 40 s proprement par main ÷ votre poids corporel (ex. 24 kg à 90 kg ≈ 27 %).'
  },
  {
    id: 'balance_eyes_closed_sec',
    title: 'Équilibre unipodal yeux fermés',
    pillar: 'Proprioception',
    unit: 's',
    targetText: 'Cible : ≥ 20 s (or ≥ 35 s)',
    green: 20,
    gold: 35,
    higherIsBetter: true,
    hint: 'Notez le moins bon des deux côtés (G ou D), pieds nus, yeux fermés.'
  },
  {
    id: 'srt_score',
    title: 'Sitting-Rising Test (SRT)',
    pillar: 'Mobilité globale',
    unit: '/10',
    targetText: 'Cible : ≥ 8/10 (or 9–10/10)',
    green: 8,
    gold: 9,
    higherIsBetter: true,
    hint: 'S’asseoir au sol puis se relever (-1 pt par main/genou posé, -0,5 pt par perte d’équilibre).'
  },
  {
    id: 'ankle_ktw_cm',
    title: 'Knee-to-Wall (Cheville min G/D)',
    pillar: 'Chevilles',
    unit: 'cm',
    targetText: 'Cible : ≥ 9 cm (or ≥ 11 cm)',
    green: 9,
    gold: 11,
    higherIsBetter: true,
    hint: 'Distance gros orteil–mur genou touchant le mur, talon collé (notez le côté le plus raide).'
  },
  {
    id: 'side_plank_sym_pct',
    title: 'Symétrie Planche latérale G/D',
    pillar: 'Bouclier L5-S1',
    unit: '%',
    targetText: 'Cible : ≥ 90 % (écart < 10 %)',
    green: 90,
    gold: 95,
    higherIsBetter: true,
    hint: 'Ratio côté faible / côté fort × 100 (ex. 40 s / 42 s = 95 %).'
  }
];

export const PERF_TESTS_CATALOG = [
  {
    id: 'm_test_pushups_max',
    label: 'Pompes max',
    title: 'Pompes classiques max',
    shortTitle: 'Pompes max',
    unit: 'reps',
    isTimed: false,
    bronze: 20,
    silver: 30,
    gold: 40,
    goldLabel: 'Or Harvard (40+)',
    hint: 'Mains à plat au sol (standard militaire), 1 série max à l’échec technique.'
  },
  {
    id: 'm_test_wall_sit_max',
    label: 'Chaise max',
    title: 'Chaise contre le mur max',
    shortTitle: 'Chaise max',
    unit: 's',
    isTimed: true,
    bronze: 60,
    silver: 90,
    gold: 120,
    goldLabel: 'Or (2 min+)',
    hint: 'Cuisses à 90°, dos neutre plaqué au mur, zéro appui des mains.'
  },
  {
    id: 'm_test_plank_max',
    label: 'Planche max',
    title: 'Planche frontale stricte max',
    shortTitle: 'Planche max',
    unit: 's',
    isTimed: true,
    bronze: 45,
    silver: 75,
    gold: 105,
    goldLabel: 'Or (1m45+)',
    hint: 'Avant-bras au sol, fessiers serrés + rétroversion L5-S1, arrêt dès creux lombaire.'
  }
];

export const PERF_TEST_IDS = new Set(PERF_TESTS_CATALOG.map((t) => t.id));

export const NO_PROGRESS_EXERCISE_IDS = new Set([
  'm_e1_hop',
  'm_e2_moulin',
  'm_13_chevalier_3t',
  'm_14_cat_cow',
  'm_15_child_pose',
  'm_16_frog_rocking',
  'm_19_decomp_90_90'
]);

export const FIXED_WEIGHT_EXERCISE_IDS = new Set([
  'm_05_kb_halo',
  'm_05b_kb_bottoms_up_hold',
  'm_06_cossack_squat',
  'm_07b_bulgarian_split_squat'
]);

export const MAX_SEC_BY_EXERCISE_ID = {
  a_side_plank: 45,
  a_dead_hang: 60,
  b_dead_hang: 60,
  m_05b_kb_bottoms_up_hold: 45,
  m_07_wall_sit: 75,
  m_11b_bird_dog_hold: 45,
  m_11c_hollow_body_hold: 60,
  m_11b_crow_pose: 45,
  m_12b_pseudo_planche_lean: 30,
  m_12c_lsit: 30
};

export const CURRENT_PLAN_MIGRATION_VERSION = 10;

export const DEFAULT_PLANS = {
  A: {
    id: 'A',
    shortName: 'Séance A',
    title: 'Séance A — Développé Incliné 45°, Presse & Gainage',
    subtitle: 'Full body équilibré (~60–65 min socle / ~70–75 min complet) • Adapté L5-S1 & Épaules',
    warmup: 'Mobilité articulaire 2 min (épaules, poignets, hanches) + Kettlebell halo léger (1–2 × 8–10 / sens) + 1 série légère (~50 %) sur Développé incliné & Tirage horizontal + 1–2 séries progressives (~50 % puis ~75 %) avant la Presse à cuisses.',
    exercises: [
      {
        id: 'a_incline_press',
        name: 'Développé incliné 45° (machine)',
        block: 'BLOC A1',
        stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
        priority: 'Socle',
        chain: 'poussee',
        sets: 3, repMin: 10, repMax: 12, restSec: 120,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: "Bas du dos calé, omoplates serrées ; pousse à 45° (haut des pecs + deltoïde antérieur sans risque épaule).",
        note: 'Siège : ',
        variants: [
          { id: 'a_incline_press', label: 'Incliné 45°', name: 'Développé incliné 45° (machine)', note: 'Siège : ' },
          { id: 'a_flat_press', label: 'Pecs Flat', name: 'Développé assis / flat (machine)', note: 'Siège : ' }
        ]
      },
      {
        id: 'a_horiz_row',
        name: 'Tirage horizontal (machine)',
        block: 'BLOC A2',
        stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
        priority: 'Socle',
        chain: 'tirage',
        sets: 3, repMin: 10, repMax: 12, restSec: 120,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Buste parfaitement fixe (appui thoracique si dispo), zéro balancier lombaire.',
        note: 'Appui : '
      },
      {
        id: 'a_leg_press',
        name: 'Presse à cuisses (Leg press)',
        block: 'BLOC A3',
        stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
        priority: 'Socle',
        chain: 'jambes',
        sets: 3, repMin: 10, repMax: 12, restSec: 120,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'L5-S1 : pieds hauts sur le plateau ; stopper avant que le sacrum ne décolle du dossier.',
        note: 'Dossier : ',
        variants: [
          {
            id: 'a_leg_press',
            label: 'Standard (2 jambes)',
            name: 'Presse à cuisses (Leg press)',
            note: 'Dossier : ',
            perSide: false
          },
          {
            id: 'a_leg_press_single',
            label: 'Single leg',
            name: 'Presse à cuisses unilatérale (Single leg)',
            note: 'Dossier : ',
            perSide: true,
            cue: '1 jambe à la fois (gauche puis droite = 1 série). Commence par la jambe la plus faible, bassin parfaitement plaqué au siège sans bascule ni vrille lombaire (L5-S1), ~40–55 % de la charge bilatérale.'
          }
        ]
      },
      {
        id: 'a_leg_curl_opt',
        name: 'Leg curl (machine)',
        block: 'OPTION (+5 min)',
        stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
        priority: 'Option',
        chain: 'jambes',
        sets: 3, repMin: 10, repMax: 12, restSec: 90,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Complète la presse à cuisses sur les ischio-jambiers sans quitter la salle machines. Hanches calées.',
        note: 'Optionnel'
      },
      {
        id: 'a_pec_deck',
        name: 'Pec Deck / Butterfly (machine)',
        block: 'BLOC A4',
        stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
        priority: 'Socle',
        chain: 'poussee',
        sets: 3, repMin: 10, repMax: 15, restSec: 90,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Omoplates fixées au dossier, coudes légèrement fléchis, contrôle sur l’ouverture sans sur-étirer l’épaule droite.',
        note: 'Siège : '
      },
      {
        id: 'a_triceps_rope',
        name: 'Triceps poulie haute (corde)',
        block: 'BLOC A5',
        stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
        priority: 'Socle',
        chain: 'bras',
        sets: 3, repMin: 10, repMax: 12, restSec: 90,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Coudes verrouillés contre les côtes ; écarter légèrement la corde en bas.',
        note: 'Poulie haute'
      },
      {
        id: 'a_face_pull',
        name: 'Face pull (corde, hauteur front)',
        block: 'BLOC A6',
        stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
        priority: 'Socle',
        chain: 'epaules',
        sets: 3, repMin: 12, repMax: 15, restSec: 75,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: "Tirer vers le front en écartant la corde, pouces vers l'arrière (rotation externe).",
        note: 'Poulie haute'
      },
      {
        id: 'a_pallof_press',
        name: 'Pallof press (corde, hauteur sternum)',
        block: 'BLOC A7',
        stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
        priority: 'Socle',
        chain: 'gainage',
        sets: 3, repMin: 8, repMax: 12, restSec: 75,
        isAssisted: false, isTimed: false, perSide: true, isBand: false, isBodyweight: false,
        cue: 'Gauche puis droite enchaînés = 1 série. Bloquer 2 s bras tendus, buste immobile.',
        note: 'Hauteur sternum'
      },
      {
        id: 'a_hammer_curl',
        name: 'Curl marteau (haltères)',
        block: 'BLOC A8',
        stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
        priority: 'Socle',
        chain: 'bras',
        sets: 3, repMin: 10, repMax: 12, restSec: 60,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Pieds décalés, fessiers contractés pour verrouiller le bassin et éviter de cambrer.',
        note: 'Poids / haltère'
      },
      {
        id: 'a_side_plank',
        name: 'Planche latérale (tapis)',
        block: 'BLOC A9',
        stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
        priority: 'Socle',
        chain: 'gainage',
        sets: 3, repMin: 25, repMax: 30, maxSec: 45, restSec: 60,
        isAssisted: false, isTimed: true, perSide: true, isBand: false, isBodyweight: false,
        cue: 'Alignement strict épaules-bassin-chevilles, hanches hautes, respiration fluide.',
        note: 'Poids du corps'
      },
      {
        id: 'a_suitcase_carry_opt',
        name: 'Suitcase carry (haltère ou kettlebell)',
        block: 'OPTION (+4 min)',
        stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
        priority: 'Option',
        chain: 'gainage',
        sets: 3, repMin: 30, repMax: 40, restSec: 60,
        isAssisted: false, isTimed: true, perSide: true, hasWeight: true, isBand: false, isBodyweight: false,
        cue: 'Marche lente buste parfaitement droit (zéro inclinaison latérale), épaule basse, poignée ferme et gainage actif.',
        note: 'Optionnel · 20–28 kg'
      },
      {
        id: 'a_dead_hang',
        name: 'Dead hang (suspension passive)',
        block: 'FINITION',
        stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
        priority: 'Finition',
        chain: 'epaules',
        sets: 2, repMin: 40, repMax: 60, maxSec: 60, restSec: 60,
        isAssisted: false, isTimed: true, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Décompression axiale douce, ouverture scapulaire, pieds en appui léger si besoin.',
        note: 'Relâchement'
      },
      {
        id: 'a_cardio_z2_opt',
        name: 'Cardio Zone 2 (tapis incliné, vélo, rameur)',
        block: 'OPTION CARDIO (+10–15 min)',
        stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
        priority: 'Option',
        chain: 'cardio',
        sets: 1, repMin: 10, repMax: 15, defaultReps: 12, restSec: 0,
        isAssisted: false, isTimed: true, isMinutes: true, isCardio: true, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Allure conversationnelle (Zone 2 : respiration nasale ou phrases courtes possibles, ~65–75 % FC max). En fin de session, note : temps (min), énergie (W) et BPM moyen. Objectif : ≥ 1×/semaine.',
        note: 'Tapis incliné / Vélo · 10–15 min',
        variants: [
          {
            id: 'a_cardio_z2_opt',
            label: 'Tapis / Vélo / Rameur',
            name: 'Cardio Zone 2 (tapis incliné, vélo, rameur)',
            note: 'Tapis incliné / Vélo · 10–15 min'
          },
          {
            id: 'a_cardio_stairs_opt',
            label: 'Escalier',
            name: 'Cardio — Machine escalier',
            note: 'Machine escalier · 10–15 min',
            cue: 'Rythme régulier, buste droit sans s’écraser sur les rampes (protège L5-S1 et épaules). En fin de session, note : temps (min), énergie (W) et BPM moyen.'
          }
        ]
      }
    ]
  },
  B: {
    id: 'B',
    shortName: 'Séance B',
    title: 'Séance B — Dominante Verticale, Isolation & Gainage',
    subtitle: 'Full body équilibré (~70–75 min socle / ~85–90 min complet) • Adapté L5-S1 & Épaules',
    warmup: 'Mobilité articulaire 2 min + 1 série légère de rotations externes (coiffe épaule droite) + Kettlebell halo (1–2 × 8 / sens) + 1 série facile (gros contrepoids) sur Tractions & Dips + 1–2 séries progressives avant le Hip Thrust.',
    exercises: [
      {
        id: 'b_assisted_pullup',
        name: 'Tractions assistées',
        block: 'SUPERSET B1',
        stage: 'ÉTAPE 1 — SALLE MACHINES',
        priority: 'Socle',
        chain: 'tirage',
        sets: 3, repMin: 8, repMax: 10, restSec: 120,
        weightUnit: 'lbs',
        isAssisted: true, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Tirer les coudes vers les hanches, poitrine sortie. Légère décompression lombaire. Pile graduée en lbs (conversion auto kg dans les stats).',
        note: 'Contrepoids (lbs) : '
      },
      {
        id: 'b_assisted_dip',
        name: 'Dips assistés',
        block: 'SUPERSET B1',
        stage: 'ÉTAPE 1 — SALLE MACHINES',
        priority: 'Socle',
        chain: 'poussee',
        sets: 3, repMin: 8, repMax: 10, restSec: 120,
        weightUnit: 'lbs',
        isAssisted: true, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Épaules : arrêter la descente à ~90° aux coudes, épaules basses et stables. Baisser le contrepoids (lbs) si > 12 reps. Si l’épaule droite tiraille, basculez sur Convergente neutre.',
        note: 'Contrepoids (lbs) : ',
        variants: [
          {
            id: 'b_assisted_dip',
            label: 'Dips assistés',
            name: 'Dips assistés',
            note: 'Contrepoids (lbs) : ',
            isAssisted: true,
            weightUnit: 'lbs'
          },
          {
            id: 'b_neutral_chest_press',
            label: 'Convergente neutre',
            name: 'Développé convergent prise neutre (machine)',
            note: 'Siège : ',
            isAssisted: false,
            weightUnit: 'kg',
            cue: 'Alternative douce épaule droite : prise neutre (paumes face à face), coudes à ~45° du buste, omoplates fixées, zéro étirement forcé à l’arrière.'
          }
        ]
      },
      {
        id: 'b_hip_thrust_opt',
        name: 'Hip thrust (machine)',
        block: 'BLOC B2',
        stage: 'ÉTAPE 1 — SALLE MACHINES',
        priority: 'Socle',
        chain: 'jambes',
        sets: 3, repMin: 10, repMax: 12, restSec: 120,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Placé avant les ischios (frais pour zéro crampe/compensation L5-S1). Dos calé sous les omoplates, tibias verticaux en haut, contraction fessiers sans cambrer.',
        note: 'Siège : '
      },
      {
        id: 'b_leg_ext',
        name: 'Leg extension',
        block: 'BLOC B3',
        stage: 'ÉTAPE 1 — SALLE MACHINES',
        priority: 'Socle',
        chain: 'jambes',
        sets: 3, repMin: 10, repMax: 12, restSec: 90,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Bassin plaqué au fond du siège ; contrôle de la descente sans rebond.',
        note: 'Siège : '
      },
      {
        id: 'b_leg_curl',
        name: 'Leg curl',
        block: 'BLOC B4',
        stage: 'ÉTAPE 1 — SALLE MACHINES',
        priority: 'Socle',
        chain: 'jambes',
        sets: 3, repMin: 10, repMax: 12, restSec: 90,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Garder les hanches calées sans cambrer le bas du dos sur les dernières reps.',
        note: 'Coussin : '
      },
      {
        id: 'b_calf_raise_opt',
        name: 'Machine mollets',
        block: 'OPTION (+4 min)',
        stage: 'ÉTAPE 1 — SALLE MACHINES',
        priority: 'Option',
        chain: 'jambes',
        sets: 3, repMin: 12, repMax: 15, restSec: 90,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Amplitude complète (bon étirement en bas, pause 1 s en bas et 1 s en haut, zéro rebond) — renforce mollets/soléaire et mobilité de cheville.',
        note: 'Optionnel · Siège : '
      },
      {
        id: 'b_uni_row',
        name: 'Tirage horizontal unilatéral',
        block: 'BLOC B5',
        stage: 'ÉTAPE 1 — SALLE MACHINES',
        priority: 'Socle',
        chain: 'tirage',
        sets: 3, repMin: 10, repMax: 12, restSec: 90,
        isAssisted: false, isTimed: false, perSide: true, isBand: false, isBodyweight: false,
        cue: 'Buste immobile (privilégier une machine avec appui thoracique pour L5-S1).',
        note: 'Appui thoracique'
      },
      {
        id: 'b_reverse_pec',
        name: 'Oiseau machine (Pec Deck inversé)',
        block: 'SUPERSET B6',
        stage: 'ÉTAPE 1 — SALLE MACHINES',
        priority: 'Socle',
        chain: 'epaules',
        sets: 3, repMin: 12, repMax: 15, restSec: 90,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Prise neutre (paumes face à face), mouvement lent sans hausser les épaules. Enchaînez directement avec Pec Deck sur la même machine.',
        note: 'Prise neutre'
      },
      {
        id: 'b_pec_deck',
        name: 'Pec Deck / Butterfly (machine)',
        block: 'SUPERSET B6',
        stage: 'ÉTAPE 1 — SALLE MACHINES',
        priority: 'Option',
        chain: 'poussee',
        sets: 3, repMin: 10, repMax: 15, restSec: 90,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Même machine que l’oiseau : RIR 2 contrôlé, zéro étirement forcé épaule droite. Optionnel/zappable les semaines à 2× Maison (pompes) pour éviter la surcharge antérieure.',
        note: 'Optionnel · Siège : '
      },
      {
        id: 'b_zottman_curl',
        name: 'Curl Zottman (haltères)',
        block: 'BLOC B7',
        stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
        priority: 'Socle',
        chain: 'bras',
        sets: 3, repMin: 10, repMax: 12, restSec: 60,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Montée supination, rotation en haut, descente pronation lente (~3 s). Pieds décalés.',
        note: '~15-20% < marteau',
        variants: [
          {
            id: 'b_zottman_curl',
            label: 'Zottman (haltères)',
            name: 'Curl Zottman (haltères)',
            note: '~15-20% < marteau'
          },
          {
            id: 'b_cable_biceps_curl',
            label: 'Biceps poulie',
            name: 'Biceps poulie basse',
            note: 'Poulie basse · barre/corde',
            cue: 'Poulie basse (barre EZ/droite ou corde), coudes fixes le long des côtes, buste gainé sans élan lombaire (L5-S1), contrôle sur la descente.'
          }
        ]
      },
      {
        id: 'b_plank_pull',
        name: 'Plank pull-through (tapis + 1 haltère)',
        block: 'BLOC B8',
        stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
        priority: 'Socle',
        chain: 'gainage',
        sets: 3, repMin: 6, repMax: 8, restSec: 60,
        isAssisted: false, isTimed: false, perSide: true, isBand: false, isBodyweight: false,
        cue: "Planche haute, pieds largeur d'épaules ; tirer l'haltère (6–10 kg) sous le buste sans vriller le bassin.",
        note: 'Haltère 6–10 kg'
      },
      {
        id: 'b_ext_rot_opt',
        name: 'Rotations externes épaule (élastique)',
        block: 'BLOC B9',
        stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
        priority: 'Socle',
        chain: 'epaules',
        sets: 2, repMin: 12, repMax: 15, restSec: 30,
        isAssisted: false, isTimed: false, perSide: true, isBand: true, isBodyweight: false,
        cue: 'Coude collé au flanc (serviette si besoin), rotation lente sans compenser avec le buste (protection coiffe épaule droite).',
        note: 'Élastique léger'
      },
      {
        id: 'b_dead_hang',
        name: 'Dead hang (suspension passive)',
        block: 'FINITION',
        stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
        priority: 'Finition',
        chain: 'epaules',
        sets: 2, repMin: 40, repMax: 60, maxSec: 60, restSec: 60,
        isAssisted: false, isTimed: true, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Décompression de fin de séance (enchaîner avec le sauna ensuite si disponible).',
        note: 'Relâchement'
      },
      {
        id: 'b_cardio_z2_opt',
        name: 'Cardio Zone 2 (tapis incliné, vélo, rameur)',
        block: 'OPTION CARDIO (+10–15 min)',
        stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
        priority: 'Option',
        chain: 'cardio',
        sets: 1, repMin: 10, repMax: 15, defaultReps: 12, restSec: 0,
        isAssisted: false, isTimed: true, isMinutes: true, isCardio: true, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Allure conversationnelle (Zone 2 : respiration nasale ou phrases courtes possibles, ~65–75 % FC max). En fin de session, note : temps (min), énergie (W) et BPM moyen. Objectif : ≥ 1×/semaine.',
        note: 'Tapis incliné / Vélo · 10–15 min',
        variants: [
          {
            id: 'b_cardio_z2_opt',
            label: 'Tapis / Vélo / Rameur',
            name: 'Cardio Zone 2 (tapis incliné, vélo, rameur)',
            note: 'Tapis incliné / Vélo · 10–15 min'
          },
          {
            id: 'b_cardio_stairs_opt',
            label: 'Escalier',
            name: 'Cardio — Machine escalier',
            note: 'Machine escalier · 10–15 min',
            cue: 'Rythme régulier, buste droit sans s’écraser sur les rampes (protège L5-S1 et épaules). En fin de session, note : temps (min), énergie (W) et BPM moyen.'
          }
        ]
      }
    ]
  },
  M: {
    id: 'M',
    shortName: 'Séance Maison',
    title: 'Séance Maison — Mobilité, Épaules & Décompression',
    subtitle: 'Complet ~50–60 min / Rush ~30–35 min • Renfo athlétique, mobilité & décompression • Rotation auto',
    warmup: 'Voix & enchaînement automatique actifs sur tous les exercices timés : utilisez « Lancer le bloc » sur chaque étape ou ▶ sur un exercice.',
    exercises: [
      {
        id: 'm_e1_hop',
        name: 'Sautiller sur place (rebonds doux)',
        block: 'E1',
        stage: '0. ÉCHAUFFEMENT (~1,5–2 min complet / ~0,5–1 min rush)',
        priority: 'Option',
        chain: 'jambes',
        sets: 1, repMin: 45, repMax: 60, defaultReps: 45, restSec: 0, noProgress: true,
        isAssisted: false, isTimed: true, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Avant-pied souple, réception silencieuse ; éviter dans les 30–60 min suivant le réveil (pression discale matinale).',
        note: 'Debout · 45–60 s'
      },
      {
        id: 'm_e2_moulin',
        name: 'Moulin tibétain',
        block: 'E2',
        stage: '0. ÉCHAUFFEMENT (~1,5–2 min complet / ~0,5–1 min rush)',
        priority: 'Socle',
        chain: 'epaules',
        sets: 1, repMin: 30, repMax: 45, defaultReps: 40, restSec: 0, noProgress: true,
        isAssisted: false, isTimed: true, perSide: false, isBand: false, isBodyweight: false,
        cue: "Lent et contrôlé (éviter les lancers brusques à froid). Pivoter sur la pointe du pied opposé ; limiter l'amplitude arrière sur l'épaule droite (ou faire des cercles scapulaires doux).",
        note: 'Debout · 30–45 s (contrôlé)'
      },
      {
        id: 'm_01_band_pull_apart',
        name: 'Band Pull-Apart (paumes vers le haut)',
        block: '#1',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Socle',
        chain: 'tirage',
        autoRotateVariants: true,
        sets: 2, repMin: 12, repMax: 15, restSec: 30,
        isAssisted: false, isTimed: false, perSide: false, isBand: true, isBodyweight: false,
        cue: 'Pause 1–2 s omoplates serrées, épaules basses. Alterne d’une séance à l’autre avec la variante Diagonale (X).',
        note: 'Élastique (debout) · 2 × 12–15 lents',
        variants: [
          {
            id: 'm_01_band_pull_apart',
            label: 'Horizontal',
            name: 'Band Pull-Apart (paumes vers le haut)',
            repMin: 12,
            repMax: 15,
            perSide: false,
            cue: 'Pause 1–2 s omoplates serrées, épaules basses. Alterne d’une séance à l’autre avec la variante Diagonale (X).',
            note: 'Élastique (debout) · 2 × 12–15 lents'
          },
          {
            id: 'm_03_pull_apart_x',
            label: 'Diagonale (X)',
            name: 'Pull-Apart en diagonale (X)',
            repMin: 8,
            repMax: 10,
            perSide: true,
            cue: "Un bras haut/extérieur, l'autre bas/extérieur ; alterner le sens à chaque répétition, épaules basses.",
            note: 'Élastique (debout) · 2 × 8–10 / diagonale'
          }
        ]
      },
      {
        id: 'm_02_band_dislocates',
        name: 'Band Dislocates partiels',
        block: '#2',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Socle',
        chain: 'epaules',
        sets: 2, repMin: 8, repMax: 12, restSec: 30,
        isAssisted: false, isTimed: false, perSide: false, isBand: true, isBodyweight: false,
        cue: 'Prise large, arrêt au-dessus de la tête, côtes rentrées.',
        note: 'Élastique (debout) · 2 × 8–12 lents'
      },
      {
        id: 'm_04_bow_thoracic',
        name: "Tir à l'arc thoracique (suivi du regard)",
        block: '#3',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Socle',
        chain: 'tirage',
        sets: 2, repMin: 6, repMax: 10, restSec: 30,
        isAssisted: false, isTimed: false, perSide: true, isBand: true, isBodyweight: false,
        cue: 'Bassin figé, bras avant tendu, suivre le coude arrière des yeux.',
        note: 'Élastique (chevalier) · 2 × 6–10 / côté'
      },
      {
        id: 'm_05_kb_halo',
        name: 'Kettlebell Halo',
        block: '#4',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Socle',
        chain: 'epaules',
        autoRotateVariants: true,
        sets: 2, repMin: 6, repMax: 8, defaultWeight: 6, fixedWeight: true, restSec: 30,
        isAssisted: false, isTimed: false, perSide: true, isBand: false, isBodyweight: false,
        cue: 'Fessier arrière serré pour verrouiller le bassin sans cambrer. Cercles lents autour de la tête en gardant les côtes rentrées.',
        note: 'KB 6 kg (chevalier) · 2 × 6–8 tours / sens',
        variants: [
          {
            id: 'm_05_kb_halo',
            label: 'Halo 6 kg',
            name: 'Kettlebell Halo',
            sets: 2, repMin: 6, repMax: 8, defaultWeight: 6, fixedWeight: true, restSec: 30,
            isTimed: false, hasWeight: false, perSide: true,
            cue: 'Fessier arrière serré pour verrouiller le bassin sans cambrer. Cercles lents autour de la tête en gardant les côtes rentrées.',
            note: 'KB 6 kg (chevalier) · 2 × 6–8 tours / sens'
          },
          {
            id: 'm_05b_kb_bottoms_up_hold',
            label: 'Bottoms-Up Hold',
            name: 'KB Bottoms-Up Hold (coiffe 6 kg)',
            sets: 2, repMin: 20, repMax: 30, defaultReps: 20, maxSec: 45, defaultWeight: 6, fixedWeight: true, restSec: 30,
            isTimed: true, hasWeight: false, perSide: true,
            cue: "En chevalier (fessier arrière serré, côtes rentrées), tiens le KB 6 kg cul vers le haut, coude à 90° dans le plan scapulaire (~30° devant), poignet droit et épaule basse loin de l'oreille. Serre fort la poignée pour activer la coiffe des rotateurs en douceur ; stop dès que le poignet casse ou que l'épaule monte.",
            note: 'KB 6 kg (chevalier) · 2 × 20–30 s / bras (coiffe profonde)'
          }
        ]
      },
      {
        id: 'm_test_pushups_max',
        name: 'Test Perf — Pompes classiques max',
        block: '#5 · TEST',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Option',
        keepInRush: true,
        isMaxTest: true,
        autoRotateVariants: true,
        chain: 'poussee',
        sets: 1, repMin: 1, repMax: 99, defaultReps: 15, restSec: 90,
        isAssisted: false, isTimed: false, isStopwatch: false, perSide: false, isBand: false, isBodyweight: true,
        cue: 'Protocole strict mains à plat au sol (standard militaire, sans poignées). Corps gainé en planche (zéro creux lombaire L5-S1), coudes ~45°, poitrine frôlant le sol, extension complète en haut. 1 seule série max : stop dès que la technique lâche ou que l’épaule droite pince.',
        note: 'Sol (mains à plat) · 1 × MAX à l’échec technique (zappable)',
        variants: [
          {
            id: 'm_test_pushups_max',
            label: 'Pompes max',
            name: 'Test Perf — Pompes classiques max',
            chain: 'poussee',
            sets: 1, repMin: 1, repMax: 99, defaultReps: 15, restSec: 90,
            isTimed: false, isStopwatch: false, isBodyweight: true, isMaxTest: true, perSide: false,
            cue: 'Protocole strict mains à plat au sol (standard militaire, sans poignées). Corps gainé en planche (zéro creux lombaire L5-S1), coudes ~45°, poitrine frôlant le sol, extension complète en haut. 1 seule série max : stop dès que la technique lâche ou que l’épaule droite pince.',
            note: 'Sol (mains à plat) · 1 × MAX à l’échec technique (zappable)'
          },
          {
            id: 'm_test_wall_sit_max',
            label: 'Chaise max',
            name: 'Test Perf — Chaise contre le mur max',
            chain: 'jambes',
            sets: 1, repMin: 30, repMax: 300, defaultReps: 60, restSec: 90,
            isTimed: true, isStopwatch: true, isBodyweight: false, isMaxTest: true, perSide: false,
            cue: 'Dos neutre plaqué au mur, cuisses strictement parallèles au sol (genoux à 90°), mains le long du corps ou sur le torse (jamais sur les cuisses). Lance le chrono montant et appuie sur Stop & Enregistrer à l’échec.',
            note: 'Mur · 1 × MAX chrono montant (zappable)'
          },
          {
            id: 'm_test_plank_max',
            label: 'Planche max',
            name: 'Test Perf — Planche frontale stricte (RKC) max',
            chain: 'gainage',
            sets: 1, repMin: 30, repMax: 300, defaultReps: 60, restSec: 90,
            isTimed: true, isStopwatch: true, isBodyweight: false, isMaxTest: true, perSide: false,
            cue: 'Avant-bras au sol, coudes sous les épaules, fessiers contractés + légère rétroversion du bassin (zéro creux lombaire L5-S1). Pousse activement le sol avec les avant-bras. Stop strict dès que le bassin descend ou que les lombaires tirent.',
            note: 'Sol (avant-bras) · 1 × MAX chrono montant (zappable)'
          }
        ]
      },
      {
        id: 'm_06_cossack_squat',
        name: 'Cossack Squat lent',
        block: '#6',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Option',
        chain: 'jambes',
        sets: 2, repMin: 6, repMax: 8, defaultWeight: 6, fixedWeight: true, restSec: 45,
        isAssisted: false, isTimed: false, perSide: true, isBand: false, isBodyweight: false,
        cue: 'Pause 1–2 s en bas ; stop avant la bascule du bassin.',
        note: 'KB 6 kg (debout) · 2 × 6–8 / côté'
      },
      {
        id: 'm_07_wall_sit',
        name: 'Chaise contre le mur',
        block: '#7',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Socle',
        chain: 'jambes',
        autoRotateVariants: true,
        sets: 2, repMin: 45, repMax: 60, maxSec: 75, defaultReps: 45, restSec: 30,
        isAssisted: false, isTimed: true, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Dos neutre plaqué. Version dure : pose le KB 6 kg sur les cuisses, alterne 10 s sur une jambe ou fais des montées soléaires.',
        note: 'Mur · 2 × 45–60 s (repos 30 s)',
        variants: [
          {
            id: 'm_07_wall_sit',
            label: 'Chaise au mur',
            name: 'Chaise contre le mur',
            chain: 'jambes',
            sets: 2, repMin: 45, repMax: 60, maxSec: 75, defaultReps: 45, restSec: 30,
            isTimed: true, isBodyweight: false, fixedWeight: false, perSide: false,
            cue: 'Dos neutre plaqué. Version dure : pose le KB 6 kg sur les cuisses, alterne 10 s sur une jambe ou fais des montées soléaires.',
            note: 'Mur · 2 × 45–60 s (repos 30 s)'
          },
          {
            id: 'm_07b_bulgarian_split_squat',
            label: 'Split Squat Bulgare',
            name: 'Split Squat Bulgare (canapé + KB 6 kg)',
            chain: 'jambes',
            sets: 3, repMin: 8, repMax: 12, defaultReps: 10, defaultWeight: 6, fixedWeight: true, restSec: 60,
            isTimed: false, isBodyweight: false, perSide: true,
            cue: 'Pied arrière sur le canapé/chaise, buste légèrement penché en avant, dos neutre L5-S1. Descends lentement (3 s) genou avant aligné avec les orteils, pousse dans le talon. Tiens le KB 6 kg en gobelet ou main opposée (sans poids si besoin).',
            note: 'Canapé + KB 6 kg · 3 × 8–12 / jambe (tempo lent 3 s)'
          }
        ]
      },
      {
        id: 'm_08_tibialis_raises',
        name: 'Tibialis Raises au mur',
        block: '#8',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Option',
        chain: 'jambes',
        sets: 2, repMin: 15, repMax: 20, restSec: 30,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: true,
        cue: 'Talons à ~30–40 cm du mur, pause 1 s pointes relevées.',
        note: 'Mur · 2 × 15–20 lents'
      },
      {
        id: 'm_09_shin_box',
        name: 'Shin Box Switches (90/90)',
        block: '#9',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Socle',
        chain: 'jambes',
        autoRotateVariants: true,
        sets: 2, repMin: 8, repMax: 8, restSec: 30,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: true,
        cue: 'Bascule fluide rotation interne/externe, buste grand. Alterne d’une séance à l’autre avec Fire Hydrant.',
        note: 'Sol (assis) · 2 × 8 passages lents',
        variants: [
          {
            id: 'm_09_shin_box',
            label: 'Shin Box 90/90',
            name: 'Shin Box Switches (90/90)',
            repMin: 8, repMax: 8, perSide: false,
            cue: 'Bascule fluide rotation interne/externe, buste grand. Alterne d’une séance à l’autre avec Fire Hydrant.',
            note: 'Sol (assis) · 2 × 8 passages lents'
          },
          {
            id: 'm_10_fire_hydrant',
            label: 'Fire Hydrant',
            name: 'Fire Hydrant lent',
            repMin: 6, repMax: 8, perSide: true,
            cue: 'Bassin horizontal, amplitude strictement sous le frein ; reculer légèrement le genou mobile si besoin.',
            note: 'Sol (4 pattes) · 2 × 6–8 / côté (pause 2 s)'
          }
        ]
      },
      {
        id: 'm_09b_glute_bridge',
        name: 'Pont fessier unilatéral (Single-Leg)',
        block: '#10',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Socle',
        chain: 'jambes',
        autoRotateVariants: true,
        sets: 3, repMin: 10, repMax: 12, restSec: 45,
        isAssisted: false, isTimed: false, perSide: true, isBand: false, isBodyweight: true,
        cue: 'Dos au sol, une jambe pliée pied à plat et l’autre genou ramené vers la poitrine (verrouille L5-S1 zéro cambrure). Pousse fort dans le talon, bassin horizontal, pause 2 s en haut. Pose le KB 6 kg sur la hanche si trop facile.',
        note: 'Sol (dos au sol) · 3 × 10–12 / jambe (pause 2 s)',
        variants: [
          {
            id: 'm_09b_glute_bridge',
            label: 'Pont unilatéral',
            name: 'Pont fessier unilatéral (Single-Leg)',
            sets: 3, repMin: 10, repMax: 12, restSec: 45,
            isTimed: false, isBodyweight: true, perSide: true,
            cue: 'Dos au sol, une jambe pliée pied à plat et l’autre genou ramené vers la poitrine (verrouille L5-S1 zéro cambrure). Pousse fort dans le talon, bassin horizontal, pause 2 s en haut. Pose le KB 6 kg sur la hanche si trop facile.',
            note: 'Sol (dos au sol) · 3 × 10–12 / jambe (pause 2 s)'
          },
          {
            id: 'm_10b_hamstring_walkout',
            label: 'Hamstring Walkouts',
            name: 'Hamstring Walkouts (depuis pont)',
            sets: 3, repMin: 6, repMax: 10, restSec: 45,
            isTimed: false, isBodyweight: true, perSide: false,
            cue: 'Démarre en pont fessier (bassin en rétroversion, fessiers serrés, zéro creux L5-S1). Avance par petits pas sur les talons jusqu’à tendre presque les jambes (forte tension ischios), puis reviens pas à pas sans laisser tomber le bassin. Stop dès que les lombaires creusent.',
            note: 'Sol (dos au sol) · 3 × 6–10 allers-retours lents'
          }
        ]
      },
      {
        id: 'm_09c_dead_bug',
        name: 'Dead Bug pressé (tension / KB 6 kg)',
        block: '#11',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Socle',
        chain: 'gainage',
        autoRotateVariants: true,
        sets: 3, repMin: 8, repMax: 10, restSec: 45,
        isAssisted: false, isTimed: false, perSide: true, isBand: false, isBodyweight: true,
        cue: 'Version challenge : presse FORT la paume libre contre le genou opposé (isométrie 3 s) OU tiens le KB 6 kg bras tendus vers l’arrière sur chaque allongement de jambe ! Bas du dos collé au sol en continu (zéro creux L5-S1), expiration lente 3–4 s.',
        note: 'Sol (dos au sol) · 3 × 8–10 / côté (pression main/genou ou KB 6 kg)',
        variants: [
          {
            id: 'm_09c_dead_bug',
            label: 'Dead Bug pressé',
            name: 'Dead Bug pressé (tension / KB 6 kg)',
            sets: 3, repMin: 8, repMax: 10, restSec: 45,
            isTimed: false, isBodyweight: true, perSide: true,
            cue: 'Version challenge : presse FORT la paume libre contre le genou opposé (isométrie 3 s) OU tiens le KB 6 kg bras tendus vers l’arrière sur chaque allongement de jambe ! Bas du dos collé au sol en continu (zéro creux L5-S1), expiration lente 3–4 s.',
            note: 'Sol (dos au sol) · 3 × 8–10 / côté (pression main/genou ou KB 6 kg)'
          },
          {
            id: 'm_11b_bird_dog_hold',
            label: 'Bird-Dog Hold',
            name: 'Bird-Dog Hold (anti-rotation L5-S1)',
            sets: 3, repMin: 25, repMax: 35, defaultReps: 30, maxSec: 45, restSec: 30,
            isTimed: true, isBodyweight: false, perSide: true,
            cue: 'À 4 pattes, allonge bras et jambe opposés : poing serré, talon qui pousse loin derrière (jambe alignée, ne lève pas trop haut pour L5-S1), bassin strictement horizontal. Version dure : décolle le genou d’appui de 2 cm (Bear Bird-Dog Hold) !',
            note: 'Sol (4 pattes) · 3 × 25–35 s / côté (option genou décollé)'
          },
          {
            id: 'm_11c_hollow_body_hold',
            label: 'Hollow Body',
            name: 'Hollow Body Hold (gainage gymnique)',
            sets: 3, repMin: 25, repMax: 35, defaultReps: 25, maxSec: 60, restSec: 45,
            isTimed: true, isBodyweight: false, perSide: false,
            cue: 'Dos au sol, lombaires PLAQUÉES (zéro espace sous L5-S1). Décolle omoplates et jambes tendues pointées devant. Dose : 1) genoux groupés, 2) 1 jambe tendue, 3) jambes tendues bas + bras tendus derrière. Stop immédiat dès que le bas du dos décolle.',
            note: 'Sol (dos au sol) · 3 × 25–35 s (gainage gymnique dur)'
          }
        ]
      },
      {
        id: 'm_12_scapular_pushups',
        name: 'Scapular Push-ups',
        block: '#12',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Socle',
        chain: 'poussee',
        sets: 2, repMin: 12, repMax: 12, restSec: 30,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: true,
        cue: 'Bras tendus, glissement pur des omoplates.',
        note: 'Poignées (sol) · 2 × 12 lents'
      },
      {
        id: 'm_12d_tempo_pushups',
        name: 'Pompes tempo lent (poignées neutres)',
        block: '#12b',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Socle',
        chain: 'poussee',
        autoRotateVariants: true,
        sets: 3, repMin: 8, repMax: 12, restSec: 60,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: true,
        cue: 'Sur poignées en prise neutre (épargne poignets & épaule droite). Descente contrôlée 3 s, pause 1 s poitrine basse sans rebond, remontée explosive 1 s. Garde RIR 2 (ne va pas à l’échec — construit ton volume pour le Test Pompes max). Corps gainé zéro creux L5-S1.',
        note: 'Poignées (sol) · 3 × 8–12 tempo 3-1-1 (RIR 2)',
        variants: [
          {
            id: 'm_12d_tempo_pushups',
            label: 'Pompes tempo (3-1-1)',
            name: 'Pompes tempo lent (poignées neutres)',
            sets: 3, repMin: 8, repMax: 12, restSec: 60,
            isTimed: false, isBodyweight: true, perSide: false,
            cue: 'Sur poignées en prise neutre (épargne poignets & épaule droite). Descente contrôlée 3 s, pause 1 s poitrine basse sans rebond, remontée explosive 1 s. Garde RIR 2 (ne va pas à l’échec — construit ton volume pour le Test Pompes max). Corps gainé zéro creux L5-S1.',
            note: 'Poignées (sol) · 3 × 8–12 tempo 3-1-1 (RIR 2)'
          },
          {
            id: 'm_12e_decline_pushups',
            label: 'Pieds surélevés',
            name: 'Pompes pieds surélevés (canapé)',
            sets: 3, repMin: 8, repMax: 10, restSec: 60,
            isTimed: false, isBodyweight: true, perSide: false,
            cue: 'Pieds sur le canapé/chaise, mains sur poignées en prise neutre. Gainage hollow body strict (fessiers serrés, zéro creux L5-S1). Descente contrôlée 2–3 s, coudes à ~45°. Si l’épaule droite tire, bascule sur Pompes tempo au sol.',
            note: 'Canapé + poignées · 3 × 8–10 contrôlées (RIR 2)'
          }
        ]
      },
      {
        id: 'm_11_knuckle_raises',
        name: 'First Knuckle Raises',
        block: '#13',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Option',
        chain: 'bras',
        sets: 2, repMin: 10, repMax: 10, restSec: 30,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: true,
        cue: 'Doigts écartés, coudes tendus, descente freinée ; doser en avançant/reculant les genoux.',
        note: 'Sol (4 pattes) · 2 × 10 lents'
      },
      {
        id: 'm_12b_pseudo_planche_lean',
        name: 'Pseudo-Planche Lean',
        block: '#14',
        stage: '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)',
        priority: 'Option',
        chain: 'poussee',
        autoRotateVariants: true,
        sets: 2, repMin: 15, repMax: 20, maxSec: 30, defaultReps: 15, restSec: 45,
        isAssisted: false, isTimed: true, perSide: false, isBand: false, isBodyweight: false,
        cue: "Poignées en prise neutre (ou légèrement tournées vers l'extérieur pour ouvrir les épaules). Planche haute, fessiers serrés + légère rétroversion du bassin (hollow body : zéro creux lombaire pour L5-S1). Pousse le sol pour protraction scapulaire puis avance doucement les épaules devant les mains ; recule dès que les lombaires creusent ou que les coudes plient.",
        note: 'Poignées (sol) · 2 × 15–20 s',
        variants: [
          {
            id: 'm_12b_pseudo_planche_lean',
            label: 'Pseudo-Planche',
            name: 'Pseudo-Planche Lean',
            chain: 'poussee',
            sets: 2, repMin: 15, repMax: 20, maxSec: 30, defaultReps: 15, restSec: 45,
            isTimed: true,
            cue: "Poignées en prise neutre (ou légèrement tournées vers l'extérieur pour ouvrir les épaules). Planche haute, fessiers serrés + légère rétroversion du bassin (hollow body : zéro creux lombaire pour L5-S1). Pousse le sol pour protraction scapulaire puis avance doucement les épaules devant les mains ; recule dès que les lombaires creusent ou que les coudes plient.",
            note: 'Poignées (sol) · 2 × 15–20 s'
          },
          {
            id: 'm_12c_lsit',
            label: 'L-Sit',
            name: 'L-Sit (sur poignées)',
            chain: 'gainage',
            sets: 3, repMin: 10, repMax: 15, maxSec: 30, defaultReps: 10, restSec: 45,
            isTimed: true,
            cue: 'Poignées en prise neutre. Pousse fort vers le bas pour abaisser les épaules loin des oreilles (abaisseurs scapulaires / épaule droite). Commence en Tuck (genoux groupés) ou 1 jambe tendue + 1 pliée pour protéger L5-S1 (zéro enroulement lombaire forcé). Stop dès que les épaules remontent ou que le bas du dos tire.',
            note: 'Poignées (sol) · 3 × 10–15 s (Tuck → 1 jambe → L-Sit)'
          },
          {
            id: 'm_11b_crow_pose',
            label: 'Corbeau',
            name: 'Corbeau (Bakasana)',
            chain: 'gainage',
            sets: 2, repMin: 15, repMax: 30, maxSec: 45, defaultReps: 20, restSec: 30,
            isTimed: true,
            cue: 'Doigts écartés, regard devant les mains (jamais vers les pieds), genoux haut sur les triceps ; pousser fort le sol. Coussin devant si besoin.',
            note: 'Sol / tapis · 2 × 15–30 s'
          }
        ]
      },
      {
        id: 'm_13_chevalier_3t',
        name: 'Chevalier servant en 3 temps',
        block: '#15',
        stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~12–14 min complet / ~8–10 min rush)',
        priority: 'Socle',
        chain: 'jambes',
        sets: 1, repMin: 70, repMax: 70, defaultReps: 70, restSec: 0, noProgress: true,
        isAssisted: false, isTimed: true, perSide: true, isBand: false, isBodyweight: false,
        phases: [
          { label: 'Neutre', sec: 30, cue: '30 s bassin neutre, sans creuser les lombaires' },
          { label: 'Rétroversion', sec: 30, cue: '30 s rétroversion du bassin, fessier engagé' },
          { label: 'Anté / Rétro', sec: 10, cue: '10 s bascules douces antéversion et rétroversion' }
        ],
        cue: 'Éviter de creuser les lombaires pendant les 30 s initiales et en fin de bascule.',
        note: 'Sol (genou) · Par jambe : 30 s neutre + 30 s rétro + 10 s anté/rétro (~2m30)'
      },
      {
        id: 'm_14_cat_cow',
        name: 'Chat-vache',
        block: '#16',
        stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~12–14 min complet / ~8–10 min rush)',
        priority: 'Socle',
        chain: 'gainage',
        sets: 1, repMin: 60, repMax: 60, defaultReps: 60, restSec: 0, noProgress: true,
        isAssisted: false, isTimed: true, perSide: false, isBand: false, isBodyweight: false,
        cue: "Rester dans les ~70–80 % centraux de l'amplitude (pas de butée forcée sur L5-S1).",
        note: 'Sol (4 pattes) · 10 cycles lents (~1 min)'
      },
      {
        id: 'm_15_child_pose',
        name: "Posture de l'enfant",
        block: '#17',
        stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~12–14 min complet / ~8–10 min rush)',
        priority: 'Socle',
        chain: 'gainage',
        sets: 1, repMin: 60, repMax: 60, defaultReps: 60, restSec: 0, noProgress: true,
        isAssisted: false, isTimed: true, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Genoux largement écartés pour limiter la flexion lombaire passive.',
        note: 'Sol (4 pattes) · ~1 min'
      },
      {
        id: 'm_16_frog_rocking',
        name: 'Frog Rocking (en sortie de #17)',
        block: '#18',
        stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~12–14 min complet / ~8–10 min rush)',
        priority: 'Socle',
        chain: 'jambes',
        sets: 1, repMin: 60, repMax: 60, defaultReps: 60, restSec: 0, noProgress: true,
        isAssisted: false, isTimed: true, perSide: false, isBand: false, isBodyweight: false,
        cue: "Repars genoux déjà écartés, buste légèrement relevé sur mains ou avant-bras (gros orteils proches au début). Recule le bassin vers les talons sur l'expiration et stoppe avant que L5-S1 ne s'arrondisse.",
        note: 'Sol (4 pattes) · 8–10 va-et-vient lents (~1 min)'
      },
      {
        id: 'm_17_elephant_walk',
        name: 'Elephant Walk',
        block: '#19',
        stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~12–14 min complet / ~8–10 min rush)',
        priority: 'Option',
        chain: 'jambes',
        sets: 2, repMin: 10, repMax: 12, restSec: 20, noProgress: true,
        isAssisted: false, isTimed: false, perSide: true, isBand: false, isBodyweight: true,
        cue: 'Mains assez hautes pour garder le dos plat ; tendre une jambe à la fois. Stop si picotement électrique (tension sciatique).',
        note: 'Canapé / chaise (debout) · 2 × 10 alternances (ou 1 × 12 / jambe, ~1m30–2 min)'
      },
      {
        id: 'm_18_thoracic_ext',
        name: 'Extension thoracique',
        block: '#20',
        stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~12–14 min complet / ~8–10 min rush)',
        priority: 'Socle',
        chain: 'epaules',
        sets: 2, repMin: 6, repMax: 8, restSec: 20, noProgress: true,
        isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: true,
        cue: "Fessiers engagés (légère rétroversion) ; coudes serrés et amplitude réduite si l'épaule droite tire.",
        note: 'Canapé / chaise (à genoux) · 2 × 6–8 cycles respiratoires (~2 min)'
      },
      {
        id: 'm_19_decomp_90_90',
        name: 'Décompression 90/90',
        block: '#21',
        stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~12–14 min complet / ~8–10 min rush)',
        priority: 'Finition',
        chain: 'gainage',
        sets: 1, repMin: 120, repMax: 120, defaultReps: 120, restSec: 0, noProgress: true,
        isAssisted: false, isTimed: true, perSide: false, isBand: false, isBodyweight: false,
        cue: 'Mollets sur le support, hanches et genoux à 90°, respiration lente (4 s inspi / 6 s expi).',
        note: 'Canapé / chaise (dos au sol) · 2 min (4 s inspi / 6 s expi)'
      }
    ]
  }
};

export const EXERCISE_ALIASES = {
  a_leg_curl_opt: 'leg_curl_shared',
  b_leg_curl: 'leg_curl_shared',
  a_pec_deck: 'pec_deck_shared',
  b_pec_deck: 'pec_deck_shared',
  lib_pec_fly: 'pec_deck_shared',
  lib_calf_raise: 'b_calf_raise_opt',
  a_dead_hang: 'dead_hang_shared',
  b_dead_hang: 'dead_hang_shared',
  a_cardio_z2_opt: 'cardio_z2_shared',
  b_cardio_z2_opt: 'cardio_z2_shared',
  a_cardio_stairs_opt: 'cardio_stairs_shared',
  b_cardio_stairs_opt: 'cardio_stairs_shared'
};

export const PRESET_EXERCISE_LIBRARY = [
  {
    id: 'lib_preacher_curl',
    name: 'Preacher curl (pupitre / machine)',
    chain: 'bras',
    sets: 3, repMin: 10, repMax: 12, restSec: 60,
    isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
    cue: 'Bras calés sur le pupitre, coudes fixes, descente contrôlée sans verrouiller complètement en bas.',
    note: 'Siège : '
  },
  {
    id: 'lib_shoulder_press',
    name: 'Shoulder press (machine)',
    chain: 'epaules',
    sets: 3, repMin: 10, repMax: 12, restSec: 90,
    isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
    cue: 'Dos bien calé au dossier, coudes légèrement en avant (~30°), pousser sans hausser les trapèzes.',
    note: 'Siège : '
  },
  {
    id: 'lib_lat_pulldown',
    name: 'Tirage vertical (poulie haute)',
    chain: 'tirage',
    sets: 3, repMin: 10, repMax: 12, restSec: 90,
    isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
    cue: 'Poitrine sortie, tirer les coudes vers le bas sans basculer excessivement en arrière.',
    note: 'Prise : '
  },
  {
    id: 'lib_lateral_raise',
    name: 'Élévations latérales (haltères / poulie)',
    chain: 'epaules',
    sets: 3, repMin: 12, repMax: 15, restSec: 60,
    isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
    cue: 'Coudes légèrement fléchis, monter dans le plan scapulaire sans dépasser la hauteur d’épaule.',
    note: 'Charge légère'
  },
  {
    id: 'lib_pec_fly',
    name: 'Pec Deck / Butterfly (machine)',
    chain: 'poussee',
    sets: 3, repMin: 12, repMax: 15, restSec: 60,
    isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
    cue: 'Omoplates fixées au dossier, bras légèrement fléchis, contrôle sur l’ouverture.',
    note: 'Siège : '
  },
  {
    id: 'lib_calf_raise',
    name: 'Mollets assis / presse',
    chain: 'jambes',
    sets: 3, repMin: 12, repMax: 15, restSec: 60,
    isAssisted: false, isTimed: false, perSide: false, isBand: false, isBodyweight: false,
    cue: 'Amplitude complète avec 1 s de pause en bas et en haut, zéro rebond.',
    note: 'Contrôle'
  }
];

export function cloneDefaultPlans() {
  const copy = JSON.parse(JSON.stringify(DEFAULT_PLANS));
  copy.migrationVersion = CURRENT_PLAN_MIGRATION_VERSION;
  return copy;
}

export function getCanonicalExerciseKey(exerciseId) {
  return EXERCISE_ALIASES[exerciseId] || exerciseId;
}

export function hydratePlanDefaults(plans) {
  if (!plans) return;

  // Always backfill harmless metadata flags on existing exercises without re-adding deleted ones
  ['A', 'B', 'M'].forEach((pKey) => {
    (plans[pKey]?.exercises || []).forEach((ex) => {
      if (BAND_EXERCISE_IDS.has(ex.id) && ex.isBand === undefined) ex.isBand = true;
      if (BODYWEIGHT_EXERCISE_IDS.has(ex.id) && ex.isBodyweight === undefined) ex.isBodyweight = true;
      if (MINUTES_EXERCISE_IDS.has(ex.id) && ex.isMinutes === undefined) ex.isMinutes = true;
      if ((CARDIO_EXERCISE_IDS.has(ex.id) || ex.chain === 'cardio') && ex.isCardio === undefined) ex.isCardio = true;
      if (NO_PROGRESS_EXERCISE_IDS.has(ex.id) && ex.noProgress === undefined) ex.noProgress = true;
      if (FIXED_WEIGHT_EXERCISE_IDS.has(ex.id) && ex.fixedWeight === undefined) ex.fixedWeight = true;
      if (MAX_SEC_BY_EXERCISE_ID[ex.id] && ex.maxSec === undefined) ex.maxSec = MAX_SEC_BY_EXERCISE_ID[ex.id];
      if (PERF_TEST_IDS.has(ex.id)) {
        if (ex.isMaxTest === undefined) ex.isMaxTest = true;
        if (ex.keepInRush === undefined) ex.keepInRush = true;
        if (ex.isTimed && ex.isStopwatch === undefined) ex.isStopwatch = true;
      }
    });
  });

  // Versioned one-time structural migrations so user deletions/customizations are never overwritten later!
  const currentVer = Number(plans.migrationVersion) || 0;
  if (currentVer >= CURRENT_PLAN_MIGRATION_VERSION) {
    return;
  }

  const insertCalfRaiseB = () => {
    const listBRef = plans.B?.exercises;
    if (!Array.isArray(listBRef) || listBRef.some((e) => e.id === 'b_calf_raise_opt')) return;
    const defCalf = DEFAULT_PLANS.B.exercises.find((e) => e.id === 'b_calf_raise_opt');
    if (!defCalf) return;
    const legCurlIdx = listBRef.findIndex((e) => e.id === 'b_leg_curl');
    const stage2Idx = listBRef.findIndex((e) => (e.stage || '').includes('ÉTAPE 2'));
    const copy = JSON.parse(JSON.stringify(defCalf));
    if (legCurlIdx !== -1) listBRef.splice(legCurlIdx + 1, 0, copy);
    else if (stage2Idx !== -1) listBRef.splice(stage2Idx, 0, copy);
    else listBRef.push(copy);
  };

  const insertLsitM = () => {
    const listMRef = plans.M?.exercises;
    if (!Array.isArray(listMRef) || listMRef.some((e) => e.id === 'm_12c_lsit')) return;
    const defLsit = DEFAULT_PLANS.M.exercises.find((e) => e.id === 'm_12c_lsit');
    if (!defLsit) return;
    const pplIdx = listMRef.findIndex((e) => e.id === 'm_12b_pseudo_planche_lean');
    const scapIdx = listMRef.findIndex((e) => e.id === 'm_12_scapular_pushups');
    const chevIdx = listMRef.findIndex((e) => e.id === 'm_13_chevalier_3t');
    const copy = JSON.parse(JSON.stringify(defLsit));
    if (pplIdx !== -1) listMRef.splice(pplIdx + 1, 0, copy);
    else if (scapIdx !== -1) listMRef.splice(scapIdx + 1, 0, copy);
    else if (chevIdx !== -1) listMRef.splice(chevIdx, 0, copy);
    else listMRef.push(copy);
  };

  const insertDeadBugM = () => {
    const listMRef = plans.M?.exercises;
    if (!Array.isArray(listMRef) || listMRef.some((e) => e.id === 'm_09c_dead_bug')) return;
    const defDb = DEFAULT_PLANS.M.exercises.find((e) => e.id === 'm_09c_dead_bug');
    if (!defDb) return;
    const bridgeIdx = listMRef.findIndex((e) => e.id === 'm_09b_glute_bridge');
    const shinIdx = listMRef.findIndex((e) => e.id === 'm_09_shin_box');
    const fhIdx = listMRef.findIndex((e) => e.id === 'm_10_fire_hydrant');
    const copy = JSON.parse(JSON.stringify(defDb));
    if (bridgeIdx !== -1) listMRef.splice(bridgeIdx + 1, 0, copy);
    else if (shinIdx !== -1) listMRef.splice(shinIdx + 1, 0, copy);
    else if (fhIdx !== -1) listMRef.splice(fhIdx, 0, copy);
    else listMRef.push(copy);
  };

  const rationalizeMaisonV6 = () => {
    if (!plans.M || !Array.isArray(plans.M.exercises)) return;
    const knownDefaultIds = new Set();
    DEFAULT_PLANS.M.exercises.forEach((d) => {
      knownDefaultIds.add(d.id);
      if (Array.isArray(d.variants)) {
        d.variants.forEach((v) => knownDefaultIds.add(v.id));
      }
    });

    const existingIds = new Set();
    plans.M.exercises.forEach((ex) => {
      if (ex?.id) existingIds.add(ex.id);
      if (Array.isArray(ex?.variants)) {
        ex.variants.forEach((v) => { if (v?.id) existingIds.add(v.id); });
      }
    });

    const customUserExos = plans.M.exercises.filter((ex) => ex?.id && !knownDefaultIds.has(ex.id));
    const nextList = [];
    DEFAULT_PLANS.M.exercises.forEach((defEx) => {
      const memberIds = Array.isArray(defEx.variants) && defEx.variants.length > 0
        ? defEx.variants.map((v) => v.id).filter((id) => id !== 'm_05b_kb_bottoms_up_hold')
        : [defEx.id];
      const userHasSlot = memberIds.some((id) => existingIds.has(id));
      if (userHasSlot) {
        nextList.push(JSON.parse(JSON.stringify(defEx)));
      }
    });

    plans.M.exercises = [...nextList, ...customUserExos];
    plans.M.subtitle = DEFAULT_PLANS.M.subtitle;
  };

  const insertPerfTestM = () => {
    const listMRef = plans.M?.exercises;
    if (!Array.isArray(listMRef)) return;
    const alreadyHas = listMRef.some((e) =>
      PERF_TEST_IDS.has(e.id) || (Array.isArray(e.variants) && e.variants.some((v) => PERF_TEST_IDS.has(v.id)))
    );
    if (!alreadyHas) {
      const defTest = DEFAULT_PLANS.M.exercises.find((e) => e.id === 'm_test_pushups_max');
      if (defTest) {
        const copy = JSON.parse(JSON.stringify(defTest));
        const haloIdx = listMRef.findIndex((e) => e.id === 'm_05_kb_halo');
        const cossackIdx = listMRef.findIndex((e) => e.id === 'm_06_cossack_squat');
        const wallIdx = listMRef.findIndex((e) => e.id === 'm_07_wall_sit');
        if (haloIdx !== -1) listMRef.splice(haloIdx + 1, 0, copy);
        else if (cossackIdx !== -1) listMRef.splice(cossackIdx, 0, copy);
        else if (wallIdx !== -1) listMRef.splice(wallIdx, 0, copy);
        else listMRef.push(copy);
      }
    }
    const blockById = new Map(DEFAULT_PLANS.M.exercises.map((d) => [d.id, d.block]));
    listMRef.forEach((ex) => {
      if (blockById.has(ex.id)) ex.block = blockById.get(ex.id);
      if (ex.id === 'm_16_frog_rocking' && ex.name === 'Frog Rocking (en sortie de #16)') {
        ex.name = 'Frog Rocking (en sortie de #17)';
      }
    });
  };

  const upgradeMaisonAthleticV8 = () => {
    const listMRef = plans.M?.exercises;
    if (!Array.isArray(listMRef)) return;
    const upgradeIds = new Set(['m_07_wall_sit', 'm_09b_glute_bridge', 'm_09c_dead_bug']);
    const defById = new Map(DEFAULT_PLANS.M.exercises.map((d) => [d.id, d]));

    for (let i = 0; i < listMRef.length; i++) {
      const ex = listMRef[i];
      if (upgradeIds.has(ex.id) && defById.has(ex.id)) {
        listMRef[i] = JSON.parse(JSON.stringify(defById.get(ex.id)));
      }
    }

    const hasPushupsSlot = listMRef.some((e) =>
      e.id === 'm_12d_tempo_pushups' || e.id === 'm_12e_decline_pushups'
      || (Array.isArray(e.variants) && e.variants.some((v) => v.id === 'm_12d_tempo_pushups' || v.id === 'm_12e_decline_pushups'))
    );
    if (!hasPushupsSlot && defById.has('m_12d_tempo_pushups')) {
      const copy = JSON.parse(JSON.stringify(defById.get('m_12d_tempo_pushups')));
      const scapIdx = listMRef.findIndex((e) => e.id === 'm_12_scapular_pushups');
      const knuckleIdx = listMRef.findIndex((e) => e.id === 'm_11_knuckle_raises');
      const pplIdx = listMRef.findIndex((e) => e.id === 'm_12b_pseudo_planche_lean');
      if (scapIdx !== -1) listMRef.splice(scapIdx + 1, 0, copy);
      else if (knuckleIdx !== -1) listMRef.splice(knuckleIdx, 0, copy);
      else if (pplIdx !== -1) listMRef.splice(pplIdx, 0, copy);
      else listMRef.push(copy);
    }

    const newStage1 = '1. SOCLE ACTIF (~20–26 min complet / ~13–16 min rush)';
    listMRef.forEach((ex) => {
      if ((ex.stage || '').startsWith('1. SOCLE ACTIF')) ex.stage = newStage1;
    });
    plans.M.subtitle = DEFAULT_PLANS.M.subtitle;
  };

  const upgradeGymPecDeckAndHygieneV9 = () => {
    const defA = DEFAULT_PLANS.A;
    const defB = DEFAULT_PLANS.B;
    const defM = DEFAULT_PLANS.M;

    // 1. Séance A: insert a_pec_deck before a_triceps_rope, renumber blocks, align restSec, notes & dead_hang
    const listA = plans.A?.exercises;
    if (Array.isArray(listA)) {
      if (!listA.some((e) => e.id === 'a_pec_deck')) {
        const defPecA = defA.exercises.find((e) => e.id === 'a_pec_deck');
        if (defPecA) {
          const triIdx = listA.findIndex((e) => e.id === 'a_triceps_rope');
          const copy = JSON.parse(JSON.stringify(defPecA));
          if (triIdx !== -1) listA.splice(triIdx, 0, copy);
          else listA.push(copy);
        }
      }
      const defAById = new Map(defA.exercises.map((d) => [d.id, d]));
      listA.forEach((ex) => {
        const d = defAById.get(ex.id);
        if (!d) return;
        if (/^BLOC A[4-9]$/.test(d.block || '') && /^BLOC A[4-8]$/.test(ex.block || '')) {
          ex.block = d.block;
        }
        if (d.restSec && (Number(ex.restSec) || 0) < d.restSec) ex.restSec = d.restSec;
        if (ex.id === 'a_suitcase_carry_opt' && ex.note === 'Optionnel · 12–20 kg') {
          ex.note = d.note;
        }
        if (ex.id === 'a_dead_hang' && ex.repMin === 20 && ex.repMax === 30) {
          ex.repMin = d.repMin;
          ex.repMax = d.repMax;
        }
      });
      plans.A.subtitle = defA.subtitle;
    }

    // 2. Séance B: Superset Oiseau / Pec Deck (SUPERSET B6), align restSec & dead_hang
    const listB = plans.B?.exercises;
    if (Array.isArray(listB)) {
      const revIdx = listB.findIndex((e) => e.id === 'b_reverse_pec');
      if (revIdx !== -1) {
        listB[revIdx].block = 'SUPERSET B6';
        if (!listB.some((e) => e.id === 'b_pec_deck')) {
          const defPecB = defB.exercises.find((e) => e.id === 'b_pec_deck');
          if (defPecB) {
            listB.splice(revIdx + 1, 0, JSON.parse(JSON.stringify(defPecB)));
          }
        }
      }
      const defBById = new Map(defB.exercises.map((d) => [d.id, d]));
      listB.forEach((ex) => {
        const d = defBById.get(ex.id);
        if (!d) return;
        if (d.restSec && (Number(ex.restSec) || 0) < d.restSec) ex.restSec = d.restSec;
        if (ex.id === 'b_dead_hang' && ex.repMin === 20 && ex.repMax === 30) {
          ex.repMin = d.repMin;
          ex.repMax = d.repMax;
        }
      });
      plans.B.subtitle = defB.subtitle;
    }

    // 3. Séance Maison: align realistic duration subtitle & stage headers
    if (plans.M && Array.isArray(plans.M.exercises)) {
      plans.M.subtitle = defM.subtitle;
      plans.M.exercises.forEach((ex) => {
        if ((ex.stage || '').startsWith('1. SOCLE ACTIF')) {
          ex.stage = '1. SOCLE ACTIF (~35–42 min complet / ~20–25 min rush)';
        } else if ((ex.stage || '').startsWith('2. ÉTIREMENTS')) {
          ex.stage = '2. ÉTIREMENTS & DÉCOMPRESSION (~12–14 min complet / ~8–10 min rush)';
        }
      });
    }
  };

  const upgradeUnitsAndPecDeckOptionV10 = () => {
    const listB = plans.B?.exercises;
    if (Array.isArray(listB)) {
      const pullup = listB.find((e) => e.id === 'b_assisted_pullup');
      if (pullup && !pullup.weightUnit) {
        pullup.weightUnit = 'lbs';
      }
      const dip = listB.find((e) => e.id === 'b_assisted_dip');
      if (dip) {
        if (!dip.weightUnit) dip.weightUnit = 'lbs';
        if (Array.isArray(dip.variants)) {
          dip.variants.forEach((v) => {
            if (v.id === 'b_assisted_dip' && !v.weightUnit) v.weightUnit = 'lbs';
            if (v.id === 'b_neutral_chest_press' && !v.weightUnit) v.weightUnit = 'kg';
          });
        }
      }
      const pecB = listB.find((e) => e.id === 'b_pec_deck');
      if (pecB) {
        pecB.priority = 'Option';
        const defPecB = DEFAULT_PLANS.B.exercises.find((d) => d.id === 'b_pec_deck');
        if (defPecB?.cue) pecB.cue = defPecB.cue;
      }
    }
  };

  // Incremental non-destructive migrations for already-migrated plans (v1..v9 -> v10)
  if (currentVer >= 1) {
    if (currentVer < 2) {
      const curThoracic = (plans.M?.exercises || []).find((e) => e.id === 'm_18_thoracic_ext');
      if (curThoracic && curThoracic.priority === 'Option') {
        curThoracic.priority = 'Socle';
      }
    }
    if (currentVer < 3) {
      insertCalfRaiseB();
    }
    if (currentVer < 4) {
      insertLsitM();
    }
    if (currentVer < 5) {
      insertDeadBugM();
    }
    if (currentVer < 6) {
      rationalizeMaisonV6();
    }
    if (currentVer < 7) {
      insertPerfTestM();
    }
    if (currentVer < 8) {
      upgradeMaisonAthleticV8();
    }
    if (currentVer < 9) {
      upgradeGymPecDeckAndHygieneV9();
    }
    if (currentVer < 10) {
      upgradeUnitsAndPecDeckOptionV10();
    }
    plans.migrationVersion = CURRENT_PLAN_MIGRATION_VERSION;
    return;
  }

  const defA0 = DEFAULT_PLANS.A.exercises[0];
  const target = (plans.A?.exercises || []).find((e) => e.id === 'a_incline_press');
  if (target && (!Array.isArray(target.variants) || target.variants.length < 2)) {
    target.variants = JSON.parse(JSON.stringify(defA0.variants));
    if (target.note) target.variants[0].note = target.note;
    if (target.name) target.variants[0].name = target.name;
  }

  const defLegPress = DEFAULT_PLANS.A.exercises.find((e) => e.id === 'a_leg_press');
  const legPress = (plans.A?.exercises || []).find((e) => e.id === 'a_leg_press');
  if (legPress && defLegPress && (!Array.isArray(legPress.variants) || legPress.variants.length < 2)) {
    legPress.variants = JSON.parse(JSON.stringify(defLegPress.variants));
    if (legPress.note) legPress.variants[0].note = legPress.note;
    if (legPress.name) legPress.variants[0].name = legPress.name;
  }

  const listB = plans.B?.exercises;
  if (Array.isArray(listB)) {
    const lungeIdx = listB.findIndex((e) => e.id === 'b_rev_lunge_opt');
    const hasHipThrust = listB.some((e) => e.id === 'b_hip_thrust_opt');
    const defHipThrust = DEFAULT_PLANS.B.exercises.find((e) => e.id === 'b_hip_thrust_opt');
    if (lungeIdx !== -1 && !hasHipThrust && defHipThrust) {
      listB.splice(lungeIdx, 1);
      const stage2Idx = listB.findIndex((e) => (e.stage || '').includes('ÉTAPE 2'));
      const copy = JSON.parse(JSON.stringify(defHipThrust));
      if (stage2Idx !== -1) listB.splice(stage2Idx, 0, copy);
      else listB.push(copy);
    }

    // Add shoulder-friendly Neutral Chest Press variant on Dips
    const defDip = DEFAULT_PLANS.B.exercises.find((e) => e.id === 'b_assisted_dip');
    const curDip = listB.find((e) => e.id === 'b_assisted_dip');
    if (curDip && defDip && (!Array.isArray(curDip.variants) || curDip.variants.length < 2)) {
      curDip.variants = JSON.parse(JSON.stringify(defDip.variants));
      if (curDip.note) curDip.variants[0].note = curDip.note;
      if (curDip.name) curDip.variants[0].name = curDip.name;
    }

    // Promote Hip Thrust to Socle and move before Leg Ext / Leg Curl (fresh hamstrings)
    const hipIdx = listB.findIndex((e) => e.id === 'b_hip_thrust_opt');
    if (hipIdx !== -1) {
      const existingHipThrust = listB[hipIdx];
      if (existingHipThrust.priority === 'Option' && existingHipThrust.block === 'OPTION (+6 min)') {
        existingHipThrust.priority = 'Socle';
        if (existingHipThrust.note === 'Optionnel') existingHipThrust.note = 'Siège : ';
      }
      const legExtIdx = listB.findIndex((e) => e.id === 'b_leg_ext');
      if (legExtIdx !== -1 && hipIdx > legExtIdx) {
        const [movedHip] = listB.splice(hipIdx, 1);
        listB.splice(legExtIdx, 0, movedHip);
      }
    }

    // Promote External Rotations to Socle (right shoulder protection)
    const curExtRot = listB.find((e) => e.id === 'b_ext_rot_opt');
    if (curExtRot && curExtRot.priority === 'Option') {
      curExtRot.priority = 'Socle';
      curExtRot.block = 'BLOC B9';
      curExtRot.repMin = 12;
      curExtRot.repMax = 15;
    }

    const legacyBlockMapB = {
      b_hip_thrust_opt: 'BLOC B2',
      b_leg_ext: 'BLOC B3',
      b_leg_curl: 'BLOC B4',
      b_uni_row: 'BLOC B5',
      b_reverse_pec: 'BLOC B6',
      b_zottman_curl: 'BLOC B7',
      b_plank_pull: 'BLOC B8'
    };
    listB.forEach((ex) => {
      if (legacyBlockMapB[ex.id] && /^(SUPERSET|TRISET)\s+B[234]$|^BLOC B[2-6]b?$/.test(ex.block || '')) {
        ex.block = legacyBlockMapB[ex.id];
      }
    });

    const defZottman = DEFAULT_PLANS.B.exercises.find((e) => e.id === 'b_zottman_curl');
    const curZottman = listB.find((e) => e.id === 'b_zottman_curl');
    if (curZottman && defZottman && (!Array.isArray(curZottman.variants) || curZottman.variants.length < 2)) {
      curZottman.variants = JSON.parse(JSON.stringify(defZottman.variants));
      if (curZottman.note) curZottman.variants[0].note = curZottman.note;
      if (curZottman.name) curZottman.variants[0].name = curZottman.name;
    }

    const defCardioB = DEFAULT_PLANS.B.exercises.find((e) => e.id === 'b_cardio_z2_opt');
    const curCardioB = listB.find((e) => e.id === 'b_cardio_z2_opt');
    if (!curCardioB) {
      if (defCardioB) listB.push(JSON.parse(JSON.stringify(defCardioB)));
    } else if (defCardioB && (!Array.isArray(curCardioB.variants) || curCardioB.variants.length < 2)) {
      curCardioB.variants = JSON.parse(JSON.stringify(defCardioB.variants));
      if (curCardioB.note) curCardioB.variants[0].note = curCardioB.note;
      if (curCardioB.name) curCardioB.variants[0].name = curCardioB.name;
    }

    insertCalfRaiseB();
  }

  if (plans.A && typeof plans.A.warmup === 'string' && !plans.A.warmup.toLowerCase().includes('presse')) {
    plans.A.warmup = DEFAULT_PLANS.A.warmup;
  }
  if (plans.B && typeof plans.B.warmup === 'string' && !plans.B.warmup.toLowerCase().includes('hip thrust')) {
    plans.B.warmup = DEFAULT_PLANS.B.warmup;
  }
  if (plans.B && typeof plans.B.subtitle === 'string' && plans.B.subtitle.includes('45–50 min')) {
    plans.B.subtitle = DEFAULT_PLANS.B.subtitle;
  }

  const listA = plans.A?.exercises;
  if (Array.isArray(listA)) {
    const legacyBlockMapA = {
      a_incline_press: 'BLOC A1',
      a_horiz_row: 'BLOC A2',
      a_leg_press: 'BLOC A3',
      a_triceps_rope: 'BLOC A4',
      a_face_pull: 'BLOC A5',
      a_pallof_press: 'BLOC A6',
      a_hammer_curl: 'BLOC A7',
      a_side_plank: 'BLOC A8'
    };
    listA.forEach((ex) => {
      if (legacyBlockMapA[ex.id] && /^(SUPERSET|TRISET)\s+A[134]$|^BLOC A2$/.test(ex.block || '')) {
        ex.block = legacyBlockMapA[ex.id];
      }
    });
    const curPallof = listA.find((e) => e.id === 'a_pallof_press');
    if (curPallof && curPallof.repMin === 10 && curPallof.repMax === 10) {
      curPallof.repMin = 8;
      curPallof.repMax = 12;
    }
    const existingSuitcase = listA.find((e) => e.id === 'a_suitcase_carry_opt');
    if (!existingSuitcase) {
      const defSuitcase = DEFAULT_PLANS.A.exercises.find((e) => e.id === 'a_suitcase_carry_opt');
      if (defSuitcase) {
        const finIdx = listA.findIndex((e) => e.priority === 'Finition');
        const copy = JSON.parse(JSON.stringify(defSuitcase));
        if (finIdx !== -1) listA.splice(finIdx, 0, copy);
        else listA.push(copy);
      }
    } else if (existingSuitcase.hasWeight === undefined) {
      existingSuitcase.hasWeight = true;
    }
    const defCardioA = DEFAULT_PLANS.A.exercises.find((e) => e.id === 'a_cardio_z2_opt');
    const curCardioA = listA.find((e) => e.id === 'a_cardio_z2_opt');
    if (!curCardioA) {
      if (defCardioA) listA.push(JSON.parse(JSON.stringify(defCardioA)));
    } else if (defCardioA && (!Array.isArray(curCardioA.variants) || curCardioA.variants.length < 2)) {
      curCardioA.variants = JSON.parse(JSON.stringify(defCardioA.variants));
      if (curCardioA.note) curCardioA.variants[0].note = curCardioA.note;
      if (curCardioA.name) curCardioA.variants[0].name = curCardioA.name;
    }
  }

  if (!plans.M || !Array.isArray(plans.M.exercises) || plans.M.exercises.length === 0) {
    plans.M = JSON.parse(JSON.stringify(DEFAULT_PLANS.M));
  } else {
    const defChevalier = DEFAULT_PLANS.M.exercises.find((e) => e.id === 'm_13_chevalier_3t');
    const curChevalier = plans.M.exercises.find((e) => e.id === 'm_13_chevalier_3t');
    if (defChevalier && curChevalier && !Array.isArray(curChevalier.phases)) {
      curChevalier.phases = JSON.parse(JSON.stringify(defChevalier.phases));
    }

    const listM = plans.M.exercises;
    if (!listM.some((e) => e.id === 'm_09b_glute_bridge')) {
      const defBridge = DEFAULT_PLANS.M.exercises.find((e) => e.id === 'm_09b_glute_bridge');
      if (defBridge) {
        const shinIdx = listM.findIndex((e) => e.id === 'm_09_shin_box');
        const fhIdx = listM.findIndex((e) => e.id === 'm_10_fire_hydrant');
        const copy = JSON.parse(JSON.stringify(defBridge));
        if (shinIdx !== -1) listM.splice(shinIdx + 1, 0, copy);
        else if (fhIdx !== -1) listM.splice(fhIdx, 0, copy);
        else listM.push(copy);
      }
    }

    insertDeadBugM();

    if (!listM.some((e) => e.id === 'm_11b_crow_pose')) {
      const defCrow = DEFAULT_PLANS.M.exercises.find((e) => e.id === 'm_11b_crow_pose');
      if (defCrow) {
        const knuckleIdx = listM.findIndex((e) => e.id === 'm_11_knuckle_raises');
        const scapIdx = listM.findIndex((e) => e.id === 'm_12_scapular_pushups');
        const copy = JSON.parse(JSON.stringify(defCrow));
        if (knuckleIdx !== -1) listM.splice(knuckleIdx + 1, 0, copy);
        else if (scapIdx !== -1) listM.splice(scapIdx, 0, copy);
        else listM.push(copy);
      }
    }

    if (!listM.some((e) => e.id === 'm_12b_pseudo_planche_lean')) {
      const defPpl = DEFAULT_PLANS.M.exercises.find((e) => e.id === 'm_12b_pseudo_planche_lean');
      if (defPpl) {
        const scapIdx = listM.findIndex((e) => e.id === 'm_12_scapular_pushups');
        const chevIdx = listM.findIndex((e) => e.id === 'm_13_chevalier_3t');
        const copy = JSON.parse(JSON.stringify(defPpl));
        if (scapIdx !== -1) listM.splice(scapIdx + 1, 0, copy);
        else if (chevIdx !== -1) listM.splice(chevIdx, 0, copy);
        else listM.push(copy);
      }
    }

    insertLsitM();
    rationalizeMaisonV6();
    insertPerfTestM();
    upgradeMaisonAthleticV8();
  }

  upgradeGymPecDeckAndHygieneV9();
  upgradeUnitsAndPecDeckOptionV10();

  // Re-run flag backfill for any newly inserted exercises & stamp migrationVersion
  ['A', 'B', 'M'].forEach((pKey) => {
    (plans[pKey]?.exercises || []).forEach((ex) => {
      if (BAND_EXERCISE_IDS.has(ex.id) && ex.isBand === undefined) ex.isBand = true;
      if (BODYWEIGHT_EXERCISE_IDS.has(ex.id) && ex.isBodyweight === undefined) ex.isBodyweight = true;
      if (MINUTES_EXERCISE_IDS.has(ex.id) && ex.isMinutes === undefined) ex.isMinutes = true;
      if ((CARDIO_EXERCISE_IDS.has(ex.id) || ex.chain === 'cardio') && ex.isCardio === undefined) ex.isCardio = true;
      if (NO_PROGRESS_EXERCISE_IDS.has(ex.id) && ex.noProgress === undefined) ex.noProgress = true;
      if (FIXED_WEIGHT_EXERCISE_IDS.has(ex.id) && ex.fixedWeight === undefined) ex.fixedWeight = true;
      if (MAX_SEC_BY_EXERCISE_ID[ex.id] && ex.maxSec === undefined) ex.maxSec = MAX_SEC_BY_EXERCISE_ID[ex.id];
      if (PERF_TEST_IDS.has(ex.id)) {
        if (ex.isMaxTest === undefined) ex.isMaxTest = true;
        if (ex.keepInRush === undefined) ex.keepInRush = true;
        if (ex.isTimed && ex.isStopwatch === undefined) ex.isStopwatch = true;
      }
    });
  });
  plans.migrationVersion = CURRENT_PLAN_MIGRATION_VERSION;
}

export function toIsoUtc(val, fallbackIso = null) {
  if (!val) return fallbackIso || new Date().toISOString();
  const str = String(val).trim();
  const sqliteLike = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(str);
  const parsed = new Date(sqliteLike ? str.replace(' ', 'T') + 'Z' : str);
  if (Number.isNaN(parsed.getTime())) return fallbackIso || new Date().toISOString();
  return parsed.toISOString();
}

export function normalizeSessionRecord(s) {
  const started = toIsoUtc(s?.started_at);
  const ended = s?.ended_at ? toIsoUtc(s.ended_at, started) : null;
  return {
    id: s.id,
    name: s.name || 'Séance de Musculation',
    started_at: started,
    ended_at: ended,
    duration_seconds: Number(s.duration_seconds) || 0,
    notes: s.notes || '',
    created_at: toIsoUtc(s.created_at, ended || started)
  };
}

export function normalizeSetRecord(st) {
  const exerciseId = st.exercise_id === 'lib_calf_raise' ? 'b_calf_raise_opt' : st.exercise_id;
  let weightKg = Number(st.weight_kg) || 0;
  if (FIXED_WEIGHT_EXERCISE_IDS.has(exerciseId) && weightKg <= 0) {
    weightKg = 6;
  }
  return {
    id: st.id,
    session_id: st.session_id,
    exercise_id: exerciseId,
    set_number: Number(st.set_number) || 1,
    weight_kg: weightKg,
    reps: parseInt(st.reps, 10) || 0,
    is_failure: st.is_failure ? 1 : 0,
    is_warmup: st.is_warmup ? 1 : 0,
    created_at: toIsoUtc(st.created_at)
  };
}

export function inferPlanFromName(name) {
  const n = (name || '').toLowerCase();
  if (n.includes('maison')) return 'M';
  if (n.includes('séance a') || n.includes('seance a')) return 'A';
  if (n.includes('séance b') || n.includes('seance b')) return 'B';
  return null;
}

export function parseSessionMeta(session) {
  if (!session) return { plan: null, sauna: false, options: false, text: '', cardioBpm: {}, exoFeel: {}, exoSym: {}, setRir: {}, updatedAt: 0 };
  const raw = session.notes || '';
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      const cardioBpm = (parsed.cardioBpm && typeof parsed.cardioBpm === 'object' && !Array.isArray(parsed.cardioBpm))
        ? parsed.cardioBpm
        : {};
      const exoFeel = (parsed.exoFeel && typeof parsed.exoFeel === 'object' && !Array.isArray(parsed.exoFeel))
        ? parsed.exoFeel
        : {};
      const exoSym = (parsed.exoSym && typeof parsed.exoSym === 'object' && !Array.isArray(parsed.exoSym))
        ? parsed.exoSym
        : {};
      const setRir = (parsed.setRir && typeof parsed.setRir === 'object' && !Array.isArray(parsed.setRir))
        ? parsed.setRir
        : {};
      return {
        plan: parsed.plan || inferPlanFromName(session.name),
        sauna: Boolean(parsed.sauna),
        options: Boolean(parsed.options),
        text: parsed.text || '',
        cardioBpm,
        exoFeel,
        exoSym,
        setRir,
        updatedAt: Number(parsed.updatedAt) || 0
      };
    } catch (_) { /* fallback below */ }
  }
  return {
    plan: inferPlanFromName(session.name),
    sauna: false,
    options: false,
    text: raw,
    cardioBpm: {},
    exoFeel: {},
    exoSym: {},
    setRir: {},
    updatedAt: 0
  };
}

export function getSetRir(sessionMeta, set) {
  if (!sessionMeta?.setRir || !set) return null;
  const key = `${set.exercise_id}:${set.set_number || 1}`;
  const raw = sessionMeta.setRir[key];
  if (raw === undefined || raw === null || raw === '') return null;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 && num <= 5 ? Math.round(num) : null;
}

export function getCardioSetBpm(sessionMeta, set) {
  if (!sessionMeta?.cardioBpm || !set) return 0;
  const key = `${set.exercise_id}:${set.set_number || 1}`;
  const val = Number(sessionMeta.cardioBpm[key]);
  return Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
}

export function formatCardioSummary(minutes, watts, bpm) {
  const parts = [];
  const m = Math.round(Number(minutes) || 0);
  const w = Math.round(Number(watts) || 0);
  const b = Math.round(Number(bpm) || 0);
  if (m > 0) parts.push(`${m} min`);
  if (w > 0) parts.push(`${w} W`);
  if (b > 0) parts.push(`${b} bpm`);
  return parts.length ? parts.join(' · ') : '—';
}

export function generateUid(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getLocalDateKey(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}h${String(m).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function formatMinutes(sec) {
  return Math.round((sec || 0) / 60) + ' min';
}

export function formatDateFr(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatTimeFr(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export function formatTargetRange(ex) {
  if (ex?.isMaxTest) {
    return ex.isTimed ? '1 × MAX (chrono)' : '1 × MAX (échec)';
  }
  const unit = ex.isMinutes ? ' min' : (ex.isTimed ? 's' : '');
  const side = ex.perSide ? ' / côté' : '';
  const range = ex.repMin === ex.repMax ? `${ex.repMin}${unit}` : `${ex.repMin}–${ex.repMax}${unit}`;
  const setsCount = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 3);
  return `${setsCount} × ${range}${side}`;
}

export function getBandInfo(val) {
  const lvl = Math.round(Number(val) || 0);
  return BAND_LEVELS.find((b) => b.level === lvl) || null;
}

export function formatBandLabel(val, withDot = false) {
  const info = getBandInfo(val);
  if (!info) return '—';
  return withDot ? `${info.dot} ${info.label}` : info.label;
}

export function formatPrevSetText(ex, prevSet, prevBpm = 0) {
  if (!prevSet) return '—';
  if (ex?.isMinutes) {
    const m = Math.round(Number(prevSet.reps) || 0);
    const w = Math.round(Number(prevSet.weight_kg) || 0);
    const b = Math.round(Number(prevBpm) || 0);
    if (w > 0 && b > 0) return `${m}m·${w}W·${b}`;
    if (w > 0) return `${m}m·${w}W`;
    if (b > 0) return `${m}m·${b}bpm`;
    return `${m} min`;
  }
  if (ex?.isTimed) {
    const w = Number(prevSet.weight_kg) || 0;
    if (ex?.hasWeight && w > 0) return `${w}kg·${prevSet.reps}s`;
    return `${prevSet.reps}s`;
  }
  if (ex?.isBand) {
    const lbl = formatBandLabel(prevSet.weight_kg, false);
    return lbl !== '—' ? `${lbl}×${prevSet.reps}` : `${prevSet.reps} reps`;
  }
  if (ex?.isBodyweight) {
    return `${prevSet.reps} reps`;
  }
  const unitSuffix = getExerciseWeightUnit(ex) === 'lbs' ? 'lb' : '';
  return `${prevSet.weight_kg}${unitSuffix}×${prevSet.reps}`;
}

export function formatRest(sec) {
  if (!sec) return '0s';
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  if (m > 0 && r > 0) return `${m}m${String(r).padStart(2, '0')}`;
  if (m > 0) return `${m}m`;
  return `${r}s`;
}

export const VARIANT_OVERRIDE_KEYS = [
  'chain', 'sets', 'repMin', 'repMax', 'defaultReps', 'defaultWeight',
  'restSec', 'maxSec', 'perSide', 'isAssisted', 'isTimed', 'isMinutes',
  'isBand', 'isBodyweight', 'hasWeight', 'fixedWeight', 'noProgress',
  'isMaxTest', 'isStopwatch', 'keepInRush', 'weightUnit', 'tareKg'
];

export function mergeExerciseVariant(ex, v) {
  if (!ex || !v) return ex;
  const merged = {
    ...ex,
    id: v.id,
    name: v.name ?? ex.name,
    note: v.note ?? ex.note,
    cue: v.cue ?? ex.cue
  };
  VARIANT_OVERRIDE_KEYS.forEach((k) => {
    if (v[k] !== undefined) merged[k] = v[k];
  });
  return merged;
}

function getVariantFatigueReason(varId, overloadCtx) {
  if (!overloadCtx) return null;
  if (varId === 'm_test_pushups_max' || varId === 'm_12e_decline_pushups') {
    if (overloadCtx.shoulderHigh?.recentPain) return 'Gêne épaule récente';
    if (overloadCtx.shoulderHigh?.lastHours !== null && overloadCtx.shoulderHigh.lastHours < 36) {
      return 'Pecs/Épaule < 36h';
    }
    return null;
  }
  if (varId === 'm_11b_crow_pose' || varId === 'm_12b_pseudo_planche_lean') {
    if (overloadCtx.shoulderHigh?.recentPain) return 'Gêne épaule récente';
    if (overloadCtx.shoulderHigh?.lastHours !== null && overloadCtx.shoulderHigh.lastHours < 36) {
      return 'Épaule < 36h';
    }
    if (overloadCtx.wristHeavy?.lastHours !== null && overloadCtx.wristHeavy.lastHours < 36) {
      return 'Poignets < 36h';
    }
    return null;
  }
  if (varId === 'm_test_wall_sit_max' || varId === 'm_07b_bulgarian_split_squat') {
    if (overloadCtx.l5s1Heavy?.recentPain) return 'Gêne L5-S1 récente';
    if (overloadCtx.l5s1Heavy?.lastHours !== null && overloadCtx.l5s1Heavy.lastHours < 36) {
      return 'Jambes/L5-S1 < 36h';
    }
    return null;
  }
  if (varId === 'm_test_plank_max' || varId === 'm_11c_hollow_body_hold' || varId === 'm_12c_lsit') {
    if (overloadCtx.l5s1Heavy?.recentPain) return 'Gêne L5-S1 récente';
    return null;
  }
  return null;
}

export function pickInitialVariant(ex, sessions, allSets, overloadCtx = null) {
  if (!ex || !Array.isArray(ex.variants) || ex.variants.length <= 1) return null;
  if (!ex.autoRotateVariants) {
    return { variant: ex.variants[0], rotatedFromLabel: null, adaptedReason: null };
  }
  const varIds = new Set(ex.variants.map((v) => v.id));
  const sessMap = new Map();
  (sessions || []).forEach((s) => {
    const ts = new Date(s.ended_at || s.started_at).getTime();
    if (!Number.isNaN(ts)) sessMap.set(s.id, { ts, meta: parseSessionMeta(s) });
  });

  let latestTs = -1;
  let latestVarId = null;
  let latestFeel = 'clean';
  (allSets || []).forEach((st) => {
    if (st.is_warmup || !varIds.has(st.exercise_id)) return;
    const sInfo = sessMap.get(st.session_id);
    const ts = sInfo ? sInfo.ts : new Date(st.created_at).getTime();
    if (!Number.isNaN(ts) && ts >= latestTs) {
      latestTs = ts;
      latestVarId = st.exercise_id;
      latestFeel = sInfo?.meta?.exoFeel?.[st.exercise_id] || 'clean';
    }
  });

  const lastIdx = latestVarId ? ex.variants.findIndex((v) => v.id === latestVarId) : -1;
  // Do not escalate to a harder variant (higher index) if the last execution felt hard or painful
  const holdForMastery = lastIdx !== -1 && (latestFeel === 'hard' || latestFeel === 'pain' || latestFeel === 'pain_severe');
  const baseIdx = lastIdx === -1 ? 0 : (holdForMastery ? lastIdx : (lastIdx + 1) % ex.variants.length);
  const rotatedFromLabel = (lastIdx === -1 || holdForMastery)
    ? null
    : (ex.variants[lastIdx].label || ex.variants[lastIdx].name);

  if (overloadCtx) {
    const baseReason = getVariantFatigueReason(ex.variants[baseIdx].id, overloadCtx);
    if (baseReason) {
      for (let offset = 1; offset < ex.variants.length; offset++) {
        const cand = ex.variants[(baseIdx + offset) % ex.variants.length];
        if (!getVariantFatigueReason(cand.id, overloadCtx)) {
          return {
            variant: cand,
            rotatedFromLabel,
            adaptedReason: `${ex.variants[baseIdx].label} évité (${baseReason})`
          };
        }
      }
    }
  }

  return {
    variant: ex.variants[baseIdx],
    rotatedFromLabel,
    adaptedReason: holdForMastery ? `Consolidation (${latestFeel === 'hard' ? 'ressenti limite' : 'gêne récente'})` : null
  };
}

export function findPlanExercise(plans, exerciseId) {
  const libreCardio = CARDIO_LIBRE_CATALOG.find((c) => c.id === exerciseId);
  if (libreCardio) return libreCardio;
  for (const pKey of ['A', 'B', 'M']) {
    const list = plans?.[pKey]?.exercises || [];
    for (const ex of list) {
      if (ex.id === exerciseId) return ex;
      if (Array.isArray(ex.variants)) {
        const v = ex.variants.find((item) => item.id === exerciseId);
        if (v) return mergeExerciseVariant(ex, v);
      }
    }
  }
  return PRESET_EXERCISE_LIBRARY.find((p) => p.id === exerciseId) || null;
}

export function getAllConfiguredExercises(plans, allSets, options = {}) {
  const { deduplicateAliases = false, scope = 'all' } = options;
  const map = new Map();
  const seenCanon = new Set();

  const planKeys = scope === 'gym' ? ['A', 'B'] : (scope === 'M' ? ['M'] : ['A', 'B', 'M']);

  const addEntry = (entry) => {
    if (map.has(entry.id)) return;
    if (deduplicateAliases) {
      const canon = getCanonicalExerciseKey(entry.id);
      if (seenCanon.has(canon)) return;
      seenCanon.add(canon);
    }
    map.set(entry.id, entry);
  };

  planKeys.forEach((pKey) => {
    (plans?.[pKey]?.exercises || []).forEach((ex) => {
      if (Array.isArray(ex.variants) && ex.variants.length > 0) {
        ex.variants.forEach((v) => {
          addEntry({
            ...mergeExerciseVariant(ex, v),
            plan: pKey
          });
        });
      } else {
        addEntry({ ...ex, plan: pKey });
      }
    });
  });

  if (scope !== 'M') {
    (allSets || []).forEach((s) => {
      if (!map.has(s.exercise_id)) {
        const inOtherPlan = findPlanExercise(plans, s.exercise_id);
        if (scope === 'gym' && inOtherPlan) {
          const isInM = (plans?.M?.exercises || []).some(
            (e) => e.id === s.exercise_id || (Array.isArray(e.variants) && e.variants.some((v) => v.id === s.exercise_id))
          );
          const isInGym = ['A', 'B'].some((pk) =>
            (plans?.[pk]?.exercises || []).some(
              (e) => e.id === s.exercise_id || (Array.isArray(e.variants) && e.variants.some((v) => v.id === s.exercise_id))
            )
          );
          if (isInM && !isInGym) return;
        }
        const preset = PRESET_EXERCISE_LIBRARY.find((p) => p.id === s.exercise_id);
        addEntry(preset
          ? { ...preset, plan: 'Libre' }
          : {
              id: s.exercise_id,
              name: s.exercise_id,
              chain: 'poussee',
              isAssisted: false,
              isTimed: false,
              isBand: false,
              isBodyweight: false,
              perSide: false,
              plan: 'Libre'
            });
      }
    });
  }

  return Array.from(map.values());
}

export function getLibraryCatalog(plans) {
  const map = new Map();
  PRESET_EXERCISE_LIBRARY.forEach((p) => map.set(p.id, { ...p, source: 'Bibliothèque' }));
  ['A', 'B', 'M'].forEach((pKey) => {
    const srcLabel = pKey === 'M' ? 'Maison' : `Séance ${pKey}`;
    (plans?.[pKey]?.exercises || []).forEach((ex) => {
      if (Array.isArray(ex.variants) && ex.variants.length > 0) {
        ex.variants.forEach((v) => {
          if (!map.has(v.id)) {
            map.set(v.id, {
              ...mergeExerciseVariant(ex, v),
              source: srcLabel
            });
          }
        });
      } else if (!map.has(ex.id)) {
        map.set(ex.id, { ...ex, source: srcLabel });
      }
    });
  });
  return Array.from(map.values());
}
