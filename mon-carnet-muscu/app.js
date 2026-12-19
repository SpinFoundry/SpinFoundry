(() => {
  'use strict';

  /* ═══════════════════════════════════════════════
     1. CONSTANTS & DEFAULT PLAN A/B
     ═══════════════════════════════════════════════ */
  const KEY_ACTIVE_USER = 'spinfoundry_mcm_active_user';
  const KEY_CACHE = 'spinfoundry_mcm_cache_v2';
  const KEY_ACTIVE_WORKOUT = 'spinfoundry_mcm_active_workout_v2';
  const KEY_THEME = 'spinfoundry_mcm_theme';
  const KEY_ACCENT = 'spinfoundry_mcm_accent';
  const KEY_TTS = 'spinfoundry_mcm_tts';

  const ACCENTS = [
    { id: 'blue', label: 'Bleu', hex: '#3b82f6' },
    { id: 'emerald', label: 'Émeraude', hex: '#10b981' },
    { id: 'orange', label: 'Orange', hex: '#f97316' },
    { id: 'rose', label: 'Rose', hex: '#f43f5e' },
    { id: 'purple', label: 'Violet', hex: '#a855f7' }
  ];

  const CHAIN_LABELS = {
    poussee: 'Poussée',
    tirage: 'Tirage',
    jambes: 'Jambes / Fessiers',
    bras: 'Bras',
    epaules: 'Épaules / Coiffe',
    gainage: 'Gainage L5-S1'
  };

  const BAND_LEVELS = [
    { level: 1, label: 'Rouge', dot: '🔴', cls: 'band-1' },
    { level: 2, label: 'Vert', dot: '🟢', cls: 'band-2' },
    { level: 3, label: 'Bleu', dot: '🔵', cls: 'band-3' },
    { level: 4, label: 'Noir', dot: '⚫', cls: 'band-4' }
  ];

  const DEFAULT_PLANS = {
    A: {
      id: 'A',
      shortName: 'Séance A',
      title: 'Séance A — Développé Incliné 45°, Presse & Gainage',
      subtitle: 'Full body équilibré (45–50 min socle / ~55–60 min complet) • Adapté L5-S1 & Épaules',
      warmup: 'Mobilité articulaire 2 min (épaules, poignets, hanches) + suggestion Kettlebell halo léger (1–2 × 8–10 / sens) + 1 série légère 12–15 reps à ~50 % sur Développé incliné & Tirage horizontal.',
      exercises: [
        {
          id: 'a_incline_press',
          name: 'Développé incliné 45° (machine)',
          block: 'SUPERSET A1',
          stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
          priority: 'Socle',
          chain: 'poussee',
          sets: 3, repMin: 10, repMax: 12, restSec: 90,
          isAssisted: false, isTimed: false, perSide: false, isBand: false,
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
          block: 'SUPERSET A1',
          stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
          priority: 'Socle',
          chain: 'tirage',
          sets: 3, repMin: 10, repMax: 12, restSec: 90,
          isAssisted: false, isTimed: false, perSide: false, isBand: false,
          cue: 'Buste parfaitement fixe (appui thoracique si dispo), zéro balancier lombaire.',
          note: 'Appui : '
        },
        {
          id: 'a_leg_press',
          name: 'Presse à cuisses (Leg press)',
          block: 'BLOC A2',
          stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
          priority: 'Socle',
          chain: 'jambes',
          sets: 3, repMin: 10, repMax: 12, restSec: 90,
          isAssisted: false, isTimed: false, perSide: false, isBand: false,
          cue: 'L5-S1 : pieds hauts sur le plateau ; stopper avant que le sacrum ne décolle du dossier.',
          note: 'Dossier : '
        },
        {
          id: 'a_leg_curl_opt',
          name: 'Leg curl (machine)',
          block: 'OPTION (+5 min)',
          stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
          priority: 'Option',
          chain: 'jambes',
          sets: 3, repMin: 10, repMax: 12, restSec: 75,
          isAssisted: false, isTimed: false, perSide: false,
          cue: 'Complète la presse à cuisses sur les ischio-jambiers sans quitter la salle machines. Hanches calées.',
          note: 'Optionnel'
        },
        {
          id: 'a_triceps_rope',
          name: 'Triceps poulie haute (corde)',
          block: 'TRISET A3',
          stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
          priority: 'Socle',
          chain: 'bras',
          sets: 3, repMin: 10, repMax: 12, restSec: 60,
          isAssisted: false, isTimed: false, perSide: false,
          cue: 'Coudes verrouillés contre les côtes ; écarter légèrement la corde en bas.',
          note: 'Poulie haute'
        },
        {
          id: 'a_face_pull',
          name: 'Face pull (corde, hauteur front)',
          block: 'TRISET A3',
          stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
          priority: 'Socle',
          chain: 'epaules',
          sets: 3, repMin: 12, repMax: 15, restSec: 60,
          isAssisted: false, isTimed: false, perSide: false,
          cue: "Tirer vers le front en écartant la corde, pouces vers l'arrière (rotation externe).",
          note: 'Poulie haute'
        },
        {
          id: 'a_pallof_press',
          name: 'Pallof press (corde, hauteur sternum)',
          block: 'TRISET A3',
          stage: 'ÉTAPE 1 — SALLE MACHINES & POULIES',
          priority: 'Socle',
          chain: 'gainage',
          sets: 3, repMin: 10, repMax: 10, restSec: 60,
          isAssisted: false, isTimed: false, perSide: true,
          cue: 'Gauche puis droite enchaînés = 1 tour. Bloquer 2 s bras tendus, buste immobile.',
          note: 'Hauteur sternum'
        },
        {
          id: 'a_hammer_curl',
          name: 'Curl marteau (haltères)',
          block: 'SUPERSET A4',
          stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
          priority: 'Socle',
          chain: 'bras',
          sets: 3, repMin: 10, repMax: 12, restSec: 45,
          isAssisted: false, isTimed: false, perSide: false,
          cue: 'Pieds décalés, fessiers contractés pour verrouiller le bassin et éviter de cambrer.',
          note: 'Poids / haltère'
        },
        {
          id: 'a_side_plank',
          name: 'Planche latérale (tapis)',
          block: 'SUPERSET A4',
          stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
          priority: 'Socle',
          chain: 'gainage',
          sets: 3, repMin: 25, repMax: 30, restSec: 45,
          isAssisted: false, isTimed: true, perSide: true,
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
          sets: 3, repMin: 30, repMax: 40, restSec: 45,
          isAssisted: false, isTimed: true, perSide: true, hasWeight: true,
          cue: 'Marche lente buste parfaitement droit (zéro inclinaison latérale), épaule basse, poignée ferme et gainage actif.',
          note: 'Optionnel · 12–20 kg'
        },
        {
          id: 'a_dead_hang',
          name: 'Dead hang (suspension passive)',
          block: 'FINITION',
          stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
          priority: 'Finition',
          chain: 'epaules',
          sets: 2, repMin: 20, repMax: 30, restSec: 45,
          isAssisted: false, isTimed: true, perSide: false,
          cue: 'Décompression axiale douce, ouverture scapulaire, pieds en appui léger si besoin.',
          note: 'Relâchement'
        }
      ]
    },
    B: {
      id: 'B',
      shortName: 'Séance B',
      title: 'Séance B — Dominante Verticale, Isolation & Gainage',
      subtitle: 'Full body équilibré (45–50 min socle / ~60 min complet) • Adapté L5-S1 & Épaules',
      warmup: 'Mobilité articulaire 2 min (épaules, poignets, hanches) + suggestion Kettlebell halo léger (1–2 × 8–10 / sens) + 1 série facile 10 reps (gros contrepoids) sur Tractions & Dips assistés.',
      exercises: [
        {
          id: 'b_assisted_pullup',
          name: 'Tractions assistées',
          block: 'SUPERSET B1',
          stage: 'ÉTAPE 1 — SALLE MACHINES',
          priority: 'Socle',
          chain: 'tirage',
          sets: 3, repMin: 8, repMax: 10, restSec: 120,
          isAssisted: true, isTimed: false, perSide: false,
          cue: 'Tirer les coudes vers les hanches, poitrine sortie. Légère décompression lombaire.',
          note: 'Contrepoids : '
        },
        {
          id: 'b_assisted_dip',
          name: 'Dips assistés',
          block: 'SUPERSET B1',
          stage: 'ÉTAPE 1 — SALLE MACHINES',
          priority: 'Socle',
          chain: 'poussee',
          sets: 3, repMin: 8, repMax: 10, restSec: 120,
          isAssisted: true, isTimed: false, perSide: false,
          cue: 'Épaules : arrêter la descente à ~90° aux coudes, épaules basses et stables.',
          note: 'Contrepoids : '
        },
        {
          id: 'b_leg_ext',
          name: 'Leg extension',
          block: 'SUPERSET B2',
          stage: 'ÉTAPE 1 — SALLE MACHINES',
          priority: 'Socle',
          chain: 'jambes',
          sets: 3, repMin: 10, repMax: 12, restSec: 90,
          isAssisted: false, isTimed: false, perSide: false, isBand: false,
          cue: 'Bassin plaqué au fond du siège ; contrôle de la descente sans rebond.',
          note: 'Siège : '
        },
        {
          id: 'b_leg_curl',
          name: 'Leg curl',
          block: 'SUPERSET B2',
          stage: 'ÉTAPE 1 — SALLE MACHINES',
          priority: 'Socle',
          chain: 'jambes',
          sets: 3, repMin: 10, repMax: 12, restSec: 90,
          isAssisted: false, isTimed: false, perSide: false, isBand: false,
          cue: 'Garder les hanches calées sans cambrer le bas du dos sur les dernières reps.',
          note: 'Coussin : '
        },
        {
          id: 'b_uni_row',
          name: 'Tirage horizontal unilatéral',
          block: 'SUPERSET B3',
          stage: 'ÉTAPE 1 — SALLE MACHINES',
          priority: 'Socle',
          chain: 'tirage',
          sets: 3, repMin: 10, repMax: 12, restSec: 60,
          isAssisted: false, isTimed: false, perSide: true,
          cue: 'Buste immobile (privilégier une machine avec appui thoracique pour L5-S1).',
          note: 'Appui thoracique'
        },
        {
          id: 'b_reverse_pec',
          name: 'Oiseau machine (Pec Deck inversé)',
          block: 'SUPERSET B3',
          stage: 'ÉTAPE 1 — SALLE MACHINES',
          priority: 'Socle',
          chain: 'epaules',
          sets: 3, repMin: 12, repMax: 15, restSec: 60,
          isAssisted: false, isTimed: false, perSide: false,
          cue: 'Prise neutre (paumes face à face), mouvement lent sans hausser les épaules.',
          note: 'Prise neutre'
        },
        {
          id: 'b_hip_thrust_opt',
          name: 'Hip thrust (machine)',
          block: 'OPTION (+6 min)',
          stage: 'ÉTAPE 1 — SALLE MACHINES',
          priority: 'Option',
          chain: 'jambes',
          sets: 3, repMin: 10, repMax: 12, restSec: 75,
          isAssisted: false, isTimed: false, perSide: false,
          cue: 'Dos calé sous les omoplates, tibias verticaux en haut, contraction fessiers sans cambrer les lombaires.',
          note: 'Optionnel'
        },
        {
          id: 'b_zottman_curl',
          name: 'Curl Zottman (haltères)',
          block: 'SUPERSET B4',
          stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
          priority: 'Socle',
          chain: 'bras',
          sets: 3, repMin: 10, repMax: 12, restSec: 45,
          isAssisted: false, isTimed: false, perSide: false,
          cue: 'Montée supination, rotation en haut, descente pronation lente (~3 s). Pieds décalés.',
          note: '~15-20% < marteau'
        },
        {
          id: 'b_plank_pull',
          name: 'Plank pull-through (tapis + 1 haltère)',
          block: 'SUPERSET B4',
          stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
          priority: 'Socle',
          chain: 'gainage',
          sets: 3, repMin: 6, repMax: 8, restSec: 45,
          isAssisted: false, isTimed: false, perSide: true,
          cue: "Planche haute, pieds largeur d'épaules ; tirer l'haltère (6–10 kg) sous le buste sans vriller le bassin.",
          note: 'Haltère 6–10 kg'
        },
        {
          id: 'b_ext_rot_opt',
          name: 'Rotations externes épaule (élastique)',
          block: 'OPTION (+4 min)',
          stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
          priority: 'Option',
          chain: 'epaules',
          sets: 2, repMin: 15, repMax: 15, restSec: 30,
          isAssisted: false, isTimed: false, perSide: true, isBand: true,
          cue: 'Coude collé au flanc (serviette si besoin), rotation lente pour renforcer la coiffe.',
          note: 'Élastique léger'
        },
        {
          id: 'b_dead_hang',
          name: 'Dead hang (suspension passive)',
          block: 'FINITION',
          stage: 'ÉTAPE 2 — SALLE HALTÈRES, TAPIS & BARRES',
          priority: 'Finition',
          chain: 'epaules',
          sets: 2, repMin: 20, repMax: 30, restSec: 45,
          isAssisted: false, isTimed: true, perSide: false,
          cue: 'Décompression de fin de séance (enchaîner avec le sauna ensuite si disponible).',
          note: 'Relâchement'
        }
      ]
    },
    M: {
      id: 'M',
      shortName: 'Séance Maison',
      title: 'Séance Maison — Mobilité, Épaules & Décompression',
      subtitle: 'Complet ~32–39 min / Rush ~19–23 min • Enchaînement auto & guidage vocal sur les exos timés',
      warmup: 'Voix & enchaînement automatique actifs sur tous les exercices timés : touchez ▶ sur E1 (ou E2 en mode Rush) et sur #13 pour enchaîner sans toucher l’écran.',
      exercises: [
        // 0. Échauffement (~1,5–2 min complet / ~0,5–1 min rush)
        {
          id: 'm_e1_hop',
          name: 'Sautiller sur place (rebonds doux)',
          block: 'E1',
          stage: '0. ÉCHAUFFEMENT (~1,5–2 min complet / ~0,5–1 min rush)',
          priority: 'Option',
          chain: 'jambes',
          sets: 1, repMin: 45, repMax: 60, defaultReps: 45, restSec: 0,
          isAssisted: false, isTimed: true, perSide: false,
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
          sets: 1, repMin: 30, repMax: 45, defaultReps: 40, restSec: 0,
          isAssisted: false, isTimed: true, perSide: false,
          cue: "Pivoter sur la pointe du pied opposé si rotation du buste ; limiter l'amplitude arrière sur l'épaule droite.",
          note: 'Debout · 30–45 s (modéré)'
        },
        // 1. Socle actif (~20–25 min complet / ~11–14 min rush)
        {
          id: 'm_01_band_pull_apart',
          name: 'Band Pull-Apart (paumes vers le haut)',
          block: '#1',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Socle',
          chain: 'tirage',
          sets: 2, repMin: 12, repMax: 15, restSec: 30,
          isAssisted: false, isTimed: false, perSide: false, isBand: true,
          cue: 'Pause 1–2 s omoplates serrées, épaules basses.',
          note: 'Élastique (debout) · 2 × 12–15 lents'
        },
        {
          id: 'm_02_band_dislocates',
          name: 'Band Dislocates partiels',
          block: '#2',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Socle',
          chain: 'epaules',
          sets: 2, repMin: 10, repMax: 10, restSec: 30,
          isAssisted: false, isTimed: false, perSide: false, isBand: true,
          cue: 'Prise large, arrêt au-dessus de la tête, côtes rentrées.',
          note: 'Élastique (debout) · 2 × 10 lents'
        },
        {
          id: 'm_03_pull_apart_x',
          name: 'Pull-Apart en diagonale (X)',
          block: '#3',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Option',
          chain: 'tirage',
          sets: 2, repMin: 8, repMax: 10, restSec: 30,
          isAssisted: false, isTimed: false, perSide: true, isBand: true,
          cue: "Un bras haut/extérieur, l'autre bas/extérieur ; alterner le sens.",
          note: 'Élastique (debout) · 2 × 8–10 / diagonale'
        },
        {
          id: 'm_04_bow_thoracic',
          name: "Tir à l'arc thoracique (suivi du regard)",
          block: '#4',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Socle',
          chain: 'tirage',
          sets: 2, repMin: 8, repMax: 8, restSec: 30,
          isAssisted: false, isTimed: false, perSide: true, isBand: true,
          cue: 'Bassin figé, bras avant tendu, suivre le coude arrière des yeux.',
          note: 'Élastique (chevalier) · 2 × 8 / côté'
        },
        {
          id: 'm_05_kb_halo',
          name: 'Kettlebell Halo',
          block: '#5',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Socle',
          chain: 'epaules',
          sets: 2, repMin: 6, repMax: 6, defaultWeight: 6, restSec: 30,
          isAssisted: false, isTimed: false, perSide: true,
          cue: 'Fessier arrière serré pour verrouiller le bassin sans cambrer.',
          note: 'KB 6 kg (chevalier) · 2 × 6 tours / sens'
        },
        {
          id: 'm_06_cossack_squat',
          name: 'Cossack Squat lent',
          block: '#6',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Option',
          chain: 'jambes',
          sets: 2, repMin: 6, repMax: 6, defaultWeight: 6, restSec: 45,
          isAssisted: false, isTimed: false, perSide: true,
          cue: 'Pause 1–2 s en bas ; stop avant la bascule du bassin.',
          note: 'KB 6 kg (debout) · 2 × 6 / côté'
        },
        {
          id: 'm_07_wall_sit',
          name: 'Chaise contre le mur',
          block: '#7',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Socle',
          chain: 'jambes',
          sets: 2, repMin: 45, repMax: 60, defaultReps: 45, restSec: 30,
          isAssisted: false, isTimed: true, perSide: false,
          cue: 'Dos neutre plaqué. (Variante soléaire : montées lentes sur pointes pendant la tenue).',
          note: 'Mur · 2 × 45–60 s (repos 30 s)'
        },
        {
          id: 'm_08_tibialis_raises',
          name: 'Tibialis Raises au mur',
          block: '#8',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Option',
          chain: 'jambes',
          sets: 2, repMin: 15, repMax: 20, restSec: 30,
          isAssisted: false, isTimed: false, perSide: false,
          cue: 'Talons à ~30–40 cm du mur, pause 1 s pointes relevées.',
          note: 'Mur · 2 × 15–20 lents'
        },
        {
          id: 'm_09_shin_box',
          name: 'Shin Box Switches (90/90)',
          block: '#9',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Socle',
          chain: 'jambes',
          sets: 2, repMin: 8, repMax: 8, restSec: 30,
          isAssisted: false, isTimed: false, perSide: false,
          cue: 'Bascule fluide rotation interne/externe, buste grand.',
          note: 'Sol (assis) · 2 × 8 passages lents'
        },
        {
          id: 'm_10_fire_hydrant',
          name: 'Fire Hydrant lent',
          block: '#10',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Option',
          chain: 'jambes',
          sets: 2, repMin: 6, repMax: 8, restSec: 30,
          isAssisted: false, isTimed: false, perSide: true,
          cue: 'Bassin horizontal, amplitude strictement sous le frein ; reculer légèrement le genou mobile si besoin.',
          note: 'Sol (4 pattes) · 2 × 6–8 / côté (pause 2 s)'
        },
        {
          id: 'm_11_knuckle_raises',
          name: 'First Knuckle Raises',
          block: '#11',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Option',
          chain: 'bras',
          sets: 2, repMin: 10, repMax: 10, restSec: 30,
          isAssisted: false, isTimed: false, perSide: false,
          cue: 'Doigts écartés, coudes tendus, descente freinée ; doser en avançant/reculant les genoux.',
          note: 'Sol (4 pattes) · 2 × 10 lents'
        },
        {
          id: 'm_11b_crow_pose',
          name: 'Corbeau (Bakasana)',
          block: '#11b',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Option',
          chain: 'gainage',
          sets: 2, repMin: 15, repMax: 30, defaultReps: 20, restSec: 30,
          isAssisted: false, isTimed: true, perSide: false,
          cue: 'Doigts écartés, regard devant les mains (jamais vers les pieds), genoux haut sur les triceps ; pousser fort le sol. Coussin devant si besoin.',
          note: 'Sol / tapis · 2 × 15–30 s'
        },
        {
          id: 'm_12_scapular_pushups',
          name: 'Scapular Push-ups',
          block: '#12',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Socle',
          chain: 'poussee',
          sets: 2, repMin: 12, repMax: 12, restSec: 30,
          isAssisted: false, isTimed: false, perSide: false,
          cue: 'Bras tendus, glissement pur des omoplates.',
          note: 'Poignées (sol) · 2 × 12 lents'
        },
        {
          id: 'm_12b_pseudo_planche_lean',
          name: 'Pseudo-Planche Lean',
          block: '#12b',
          stage: '1. SOCLE ACTIF (~20–25 min complet / ~11–14 min rush)',
          priority: 'Option',
          chain: 'poussee',
          sets: 2, repMin: 15, repMax: 20, defaultReps: 15, restSec: 45,
          isAssisted: false, isTimed: true, perSide: false,
          cue: "Poignées en prise neutre (ou légèrement tournées vers l'extérieur pour ouvrir les épaules). Planche haute, fessiers serrés + légère rétroversion du bassin (hollow body : zéro creux lombaire pour L5-S1). Pousse le sol vers le bas pour arrondir légèrement le haut du dos (protraction), puis avance doucement les épaules devant les mains. À ~90 kg, quelques cm suffisent au début : recule dès que les lombaires creusent ou que les coudes se plient.",
          note: 'Poignées (sol) · 2–3 × 15–20 s (repos 45 s)'
        },
        // 2. Étirements & décompression (~10,5–12 min complet / ~7–8 min rush)
        {
          id: 'm_13_chevalier_3t',
          name: 'Chevalier servant en 3 temps',
          block: '#13',
          stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~10,5–12 min complet / ~7–8 min rush)',
          priority: 'Socle',
          chain: 'jambes',
          sets: 1, repMin: 70, repMax: 70, defaultReps: 70, restSec: 0,
          isAssisted: false, isTimed: true, perSide: true,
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
          block: '#14',
          stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~10,5–12 min complet / ~7–8 min rush)',
          priority: 'Socle',
          chain: 'gainage',
          sets: 1, repMin: 60, repMax: 60, defaultReps: 60, restSec: 0,
          isAssisted: false, isTimed: true, perSide: false,
          cue: "Rester dans les ~70–80 % centraux de l'amplitude (pas de butée forcée sur L5-S1).",
          note: 'Sol (4 pattes) · 10 cycles lents (~1 min)'
        },
        {
          id: 'm_15_child_pose',
          name: "Posture de l'enfant",
          block: '#15',
          stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~10,5–12 min complet / ~7–8 min rush)',
          priority: 'Socle',
          chain: 'gainage',
          sets: 1, repMin: 60, repMax: 60, defaultReps: 60, restSec: 0,
          isAssisted: false, isTimed: true, perSide: false,
          cue: 'Genoux largement écartés pour limiter la flexion lombaire passive.',
          note: 'Sol (4 pattes) · ~1 min'
        },
        {
          id: 'm_16_frog_rocking',
          name: 'Frog Rocking (en sortie de #15)',
          block: '#16',
          stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~10,5–12 min complet / ~7–8 min rush)',
          priority: 'Socle',
          chain: 'jambes',
          sets: 1, repMin: 60, repMax: 60, defaultReps: 60, restSec: 0,
          isAssisted: false, isTimed: true, perSide: false,
          cue: "Repars genoux déjà écartés, buste légèrement relevé sur mains ou avant-bras (gros orteils proches au début). Recule le bassin vers les talons sur l'expiration et stoppe avant que L5-S1 ne s'arrondisse.",
          note: 'Sol (4 pattes) · 8–10 va-et-vient lents (~1 min)'
        },
        {
          id: 'm_17_elephant_walk',
          name: 'Elephant Walk',
          block: '#17',
          stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~10,5–12 min complet / ~7–8 min rush)',
          priority: 'Option',
          chain: 'jambes',
          sets: 2, repMin: 10, repMax: 12, restSec: 20,
          isAssisted: false, isTimed: false, perSide: true,
          cue: 'Mains assez hautes pour garder le dos plat ; tendre une jambe à la fois. Stop si picotement électrique (tension sciatique).',
          note: 'Canapé / chaise (debout) · 2 × 10 alternances (ou 1 × 12 / jambe, ~1m30–2 min)'
        },
        {
          id: 'm_18_thoracic_ext',
          name: 'Extension thoracique',
          block: '#18',
          stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~10,5–12 min complet / ~7–8 min rush)',
          priority: 'Option',
          chain: 'epaules',
          sets: 2, repMin: 6, repMax: 8, restSec: 20,
          isAssisted: false, isTimed: false, perSide: false,
          cue: "Fessiers engagés (légère rétroversion) ; coudes serrés et amplitude réduite si l'épaule droite tire.",
          note: 'Canapé / chaise (à genoux) · 2 × 6–8 cycles respiratoires (~2 min)'
        },
        {
          id: 'm_19_decomp_90_90',
          name: 'Décompression 90/90',
          block: '#19',
          stage: '2. ÉTIREMENTS & DÉCOMPRESSION (~10,5–12 min complet / ~7–8 min rush)',
          priority: 'Finition',
          chain: 'gainage',
          sets: 1, repMin: 120, repMax: 120, defaultReps: 120, restSec: 0,
          isAssisted: false, isTimed: true, perSide: false,
          cue: 'Mollets sur le support, hanches et genoux à 90°, respiration lente (4 s inspi / 6 s expi).',
          note: 'Canapé / chaise (dos au sol) · 2 min (4 s inspi / 6 s expi)'
        }
      ]
    }
  };

  function cloneDefaultPlans() {
    return JSON.parse(JSON.stringify(DEFAULT_PLANS));
  }

  const EXERCISE_ALIASES = {
    a_leg_curl_opt: 'leg_curl_shared',
    b_leg_curl: 'leg_curl_shared',
    a_dead_hang: 'dead_hang_shared',
    b_dead_hang: 'dead_hang_shared'
  };

  const PRESET_EXERCISE_LIBRARY = [
    {
      id: 'lib_preacher_curl',
      name: 'Preacher curl (pupitre / machine)',
      chain: 'bras',
      sets: 3, repMin: 10, repMax: 12, restSec: 60,
      isAssisted: false, isTimed: false, perSide: false,
      cue: 'Bras calés sur le pupitre, coudes fixes, descente contrôlée sans verrouiller complètement en bas.',
      note: 'Siège : '
    },
    {
      id: 'lib_shoulder_press',
      name: 'Shoulder press (machine)',
      chain: 'epaules',
      sets: 3, repMin: 10, repMax: 12, restSec: 90,
      isAssisted: false, isTimed: false, perSide: false,
      cue: 'Dos bien calé au dossier, coudes légèrement en avant (~30°), pousser sans hausser les trapèzes.',
      note: 'Siège : '
    },
    {
      id: 'lib_lat_pulldown',
      name: 'Tirage vertical (poulie haute)',
      chain: 'tirage',
      sets: 3, repMin: 10, repMax: 12, restSec: 90,
      isAssisted: false, isTimed: false, perSide: false,
      cue: 'Poitrine sortie, tirer les coudes vers le bas sans basculer excessivement en arrière.',
      note: 'Prise : '
    },
    {
      id: 'lib_lateral_raise',
      name: 'Élévations latérales (haltères / poulie)',
      chain: 'epaules',
      sets: 3, repMin: 12, repMax: 15, restSec: 60,
      isAssisted: false, isTimed: false, perSide: false,
      cue: 'Coudes légèrement fléchis, monter dans le plan scapulaire sans dépasser la hauteur d’épaule.',
      note: 'Charge légère'
    },
    {
      id: 'lib_pec_fly',
      name: 'Pec Deck / Butterfly (machine)',
      chain: 'poussee',
      sets: 3, repMin: 12, repMax: 15, restSec: 60,
      isAssisted: false, isTimed: false, perSide: false,
      cue: 'Omoplates fixées au dossier, bras légèrement fléchis, contrôle sur l’ouverture.',
      note: 'Siège : '
    },
    {
      id: 'lib_calf_raise',
      name: 'Mollets assis / presse',
      chain: 'jambes',
      sets: 3, repMin: 12, repMax: 15, restSec: 60,
      isAssisted: false, isTimed: false, perSide: false,
      cue: 'Amplitude complète avec 1 s de pause en bas et en haut, zéro rebond.',
      note: 'Contrôle'
    }
  ];

  function getCanonicalExerciseKey(exerciseId) {
    return EXERCISE_ALIASES[exerciseId] || exerciseId;
  }

  /* ═══════════════════════════════════════════════
     2. APPLICATION STATE
     ═══════════════════════════════════════════════ */
  let currentTab = 'workout';
  let currentPlanTab = 'A';
  let statsPeriod = 'month';
  let statsMetric = 'weight'; // 'weight' | '1rm' | 'volume'
  let selectedChartPointIdx = null;
  let lastChartPoints = [];
  let historyFilter = 'all';
  let selectedStatsExoId = 'a_incline_press';
  let editingVariants = [];
  let sharedAudioCtx = null;

  let currentUsername = localStorage.getItem(KEY_ACTIVE_USER) || '';
  let theme = localStorage.getItem(KEY_THEME) || 'dark';
  let accent = localStorage.getItem(KEY_ACCENT) || '#3b82f6';
  let ttsEnabled = localStorage.getItem(KEY_TTS) !== 'false';
  let cachedFrVoice = null;

  let plans = cloneDefaultPlans();
  let sessions = [];
  let allSets = [];
  let pendingDeletes = [];
  let planUpdatedAt = 0;
  let planDirty = false;
  let isSyncing = false;
  let lastSyncAttemptAt = 0;
  let activeWorkout = null;
  let finishModalState = { sauna: false };

  let workoutClockInterval = null;
  let restTimerInterval = null;
  let restEndTime = 0;
  let restSecondsLeft = 0;
  let timedInterval = null;
  let activeTimedSet = null; // { exIdx, sIdx, phase, phaseStartTime, phaseEndTime, durationSec, perSide }
  let wakeLockSentinel = null;
  let wakeLockWanted = true;
  let syncState = 'local'; // 'online' | 'syncing' | 'offline' | 'local'
  let deferredInstallPrompt = null;

  /* ═══════════════════════════════════════════════
     3. HELPERS & STORAGE
     ═══════════════════════════════════════════════ */
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function getEffectiveUserId() {
    if (currentUsername && currentUsername.trim()) {
      const clean = currentUsername.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
      return 'usr_' + clean;
    }
    return 'anonymous_default';
  }

  function applyThemeAndAccent() {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
      $('metaThemeColor').setAttribute('content', '#f6f6f7');
    } else {
      document.documentElement.removeAttribute('data-theme');
      $('metaThemeColor').setAttribute('content', '#111111');
    }
    document.documentElement.style.setProperty('--accent', accent);
    localStorage.setItem(KEY_THEME, theme);
    localStorage.setItem(KEY_ACCENT, accent);

    const darkBtn = $('btnThemeDark');
    const lightBtn = $('btnThemeLight');
    if (darkBtn && lightBtn) {
      darkBtn.classList.toggle('og-btn-primary', theme === 'dark');
      lightBtn.classList.toggle('og-btn-primary', theme === 'light');
    }
    renderAccentSwatches();
  }

  function saveLocalCache() {
    try {
      localStorage.setItem(KEY_CACHE, JSON.stringify({
        plans,
        sessions,
        allSets,
        pendingDeletes,
        planUpdatedAt,
        planDirty,
        theme,
        accent
      }));
    } catch (err) {
      console.warn('Cache write failed', err);
    }
  }

  function markPlanDirty() {
    planUpdatedAt = Date.now();
    planDirty = true;
    saveLocalCache();
  }

  function toIsoUtc(val, fallbackIso = null) {
    if (!val) return fallbackIso || new Date().toISOString();
    const str = String(val).trim();
    const sqliteLike = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(str);
    const parsed = new Date(sqliteLike ? str.replace(' ', 'T') + 'Z' : str);
    if (Number.isNaN(parsed.getTime())) return fallbackIso || new Date().toISOString();
    return parsed.toISOString();
  }

  function normalizeSessionRecord(s) {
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

  function normalizeSetRecord(st) {
    return {
      id: st.id,
      session_id: st.session_id,
      exercise_id: st.exercise_id,
      set_number: Number(st.set_number) || 1,
      weight_kg: Number(st.weight_kg) || 0,
      reps: parseInt(st.reps, 10) || 0,
      is_failure: st.is_failure ? 1 : 0,
      is_warmup: st.is_warmup ? 1 : 0,
      created_at: toIsoUtc(st.created_at)
    };
  }

  function normalizeStoreRecords() {
    sessions = sessions.filter((s) => s && s.id).map(normalizeSessionRecord);
    allSets = allSets
      .filter((st) => st && st.id)
      .map(normalizeSetRecord)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || (a.set_number - b.set_number));
  }

  function hydratePlanDefaults() {
    const defA0 = DEFAULT_PLANS.A.exercises[0];
    const target = (plans.A?.exercises || []).find((e) => e.id === 'a_incline_press');
    if (target && (!Array.isArray(target.variants) || target.variants.length < 2)) {
      target.variants = JSON.parse(JSON.stringify(defA0.variants));
      if (target.note) target.variants[0].note = target.note;
      if (target.name) target.variants[0].name = target.name;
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
    }

    if (plans.A && typeof plans.A.warmup === 'string' && !plans.A.warmup.toLowerCase().includes('halo')) {
      plans.A.warmup = DEFAULT_PLANS.A.warmup;
    }
    if (plans.B && typeof plans.B.warmup === 'string' && !plans.B.warmup.toLowerCase().includes('halo')) {
      plans.B.warmup = DEFAULT_PLANS.B.warmup;
    }

    const listA = plans.A?.exercises;
    if (Array.isArray(listA)) {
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
    }

    // Non-destructive injection of Séance Spéciale Maison (Plan M)
    if (!plans.M || !Array.isArray(plans.M.exercises) || plans.M.exercises.length === 0) {
      plans.M = JSON.parse(JSON.stringify(DEFAULT_PLANS.M));
    } else {
      // Ensure multi-phase metadata stays intact on Chevalier servant en 3 temps
      const defChevalier = DEFAULT_PLANS.M.exercises.find((e) => e.id === 'm_13_chevalier_3t');
      const curChevalier = plans.M.exercises.find((e) => e.id === 'm_13_chevalier_3t');
      if (defChevalier && curChevalier && !Array.isArray(curChevalier.phases)) {
        curChevalier.phases = JSON.parse(JSON.stringify(defChevalier.phases));
      }

      // Inject optional Corbeau (Bakasana) right after First Knuckle Raises if missing
      const listM = plans.M.exercises;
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

      // Inject optional Pseudo-Planche Lean right after Scapular Push-ups if missing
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
    }

    // Ensure elastic band exercises default to isBand: true
    const bandIds = new Set([
      'b_ext_rot_opt',
      'm_01_band_pull_apart',
      'm_02_band_dislocates',
      'm_03_pull_apart_x',
      'm_04_bow_thoracic'
    ]);
    ['B', 'M'].forEach((pKey) => {
      (plans[pKey]?.exercises || []).forEach((ex) => {
        if (bandIds.has(ex.id) && ex.isBand === undefined) {
          ex.isBand = true;
        }
      });
    });
  }

  function loadLocalCache() {
    try {
      const raw = localStorage.getItem(KEY_CACHE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.plans && parsed.plans.A && parsed.plans.B) plans = parsed.plans;
        if (Array.isArray(parsed.sessions)) sessions = parsed.sessions;
        if (Array.isArray(parsed.allSets)) allSets = parsed.allSets;
        if (Array.isArray(parsed.pendingDeletes)) pendingDeletes = parsed.pendingDeletes;
        if (typeof parsed.planUpdatedAt === 'number') planUpdatedAt = parsed.planUpdatedAt;
        if (typeof parsed.planDirty === 'boolean') planDirty = parsed.planDirty;
        if (parsed.theme) theme = parsed.theme;
        if (parsed.accent) accent = parsed.accent;
      }
    } catch (err) {
      console.warn('Cache read failed', err);
    }
    hydratePlanDefaults();
    normalizeStoreRecords();

    try {
      const rawActive = localStorage.getItem(KEY_ACTIVE_WORKOUT);
      if (rawActive) {
        const parsed = JSON.parse(rawActive);
        if (parsed && parsed.id && Array.isArray(parsed.exercises)) {
          activeWorkout = parsed;
          activeWorkout.exercises.forEach((wEx) => {
            const pEx = findPlanExercise(wEx.planExerciseId || wEx.exerciseId);
            if (!wEx.variants && pEx && Array.isArray(pEx.variants)) {
              wEx.variants = JSON.parse(JSON.stringify(pEx.variants));
            }
            if (!wEx.phases && pEx && Array.isArray(pEx.phases)) {
              wEx.phases = JSON.parse(JSON.stringify(pEx.phases));
            }
            if (wEx.isBand === undefined && pEx?.isBand) {
              wEx.isBand = true;
            }
            if (wEx.hasWeight === undefined && pEx?.hasWeight) {
              wEx.hasWeight = true;
            }
          });
        }
      }
    } catch (_) {
      activeWorkout = null;
    }
  }

  function saveActiveWorkout() {
    if (activeWorkout) {
      localStorage.setItem(KEY_ACTIVE_WORKOUT, JSON.stringify(activeWorkout));
    } else {
      localStorage.removeItem(KEY_ACTIVE_WORKOUT);
    }
  }

  function setSyncStatus(state, labelText) {
    syncState = state;
    const dot = $('syncDot');
    dot.className = 'sync-dot ' + state;
    $('syncLabel').textContent = labelText;
    $('syncAccountInfo').textContent = 'Identifiant D1 : ' + (currentUsername || 'anonyme');
  }

  function parseSessionMeta(session) {
    if (!session) return { plan: null, sauna: false, l5s1: 0, options: false, text: '' };
    const raw = session.notes || '';
    if (raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw);
        return {
          plan: parsed.plan || inferPlanFromName(session.name),
          sauna: Boolean(parsed.sauna),
          l5s1: Number(parsed.l5s1 || 0),
          options: Boolean(parsed.options),
          text: parsed.text || ''
        };
      } catch (_) { /* fallback below */ }
    }
    return {
      plan: inferPlanFromName(session.name),
      sauna: false,
      l5s1: 0,
      options: false,
      text: raw
    };
  }

  function inferPlanFromName(name) {
    const n = (name || '').toLowerCase();
    if (n.includes('maison')) return 'M';
    if (n.includes('séance a') || n.includes('seance a')) return 'A';
    if (n.includes('séance b') || n.includes('seance b')) return 'B';
    return null;
  }

  function generateUid(prefix) {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    }
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function getLocalDateKey(dateInput) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getAllConfiguredExercises(options = {}) {
    const { deduplicateAliases = false } = options;
    const map = new Map();
    const seenCanon = new Set();

    const addEntry = (entry) => {
      if (map.has(entry.id)) return;
      if (deduplicateAliases) {
        const canon = getCanonicalExerciseKey(entry.id);
        if (seenCanon.has(canon)) return;
        seenCanon.add(canon);
      }
      map.set(entry.id, entry);
    };

    ['A', 'B', 'M'].forEach((pKey) => {
      (plans[pKey]?.exercises || []).forEach((ex) => {
        if (Array.isArray(ex.variants) && ex.variants.length > 0) {
          ex.variants.forEach((v) => {
            addEntry({ ...ex, id: v.id, name: v.name, note: v.note ?? ex.note, plan: pKey });
          });
        } else {
          addEntry({ ...ex, plan: pKey });
        }
      });
    });

    allSets.forEach((s) => {
      if (!map.has(s.exercise_id)) {
        const preset = PRESET_EXERCISE_LIBRARY.find((p) => p.id === s.exercise_id);
        addEntry(preset
          ? { ...preset, plan: 'Libre' }
          : {
              id: s.exercise_id,
              name: s.exercise_id,
              chain: 'poussee',
              isAssisted: false,
              isTimed: false,
              perSide: false,
              plan: 'Libre'
            });
      }
    });
    return Array.from(map.values());
  }

  function findPlanExercise(exerciseId) {
    for (const pKey of ['A', 'B', 'M']) {
      const list = plans[pKey]?.exercises || [];
      for (const ex of list) {
        if (ex.id === exerciseId) return ex;
        if (Array.isArray(ex.variants)) {
          const v = ex.variants.find((item) => item.id === exerciseId);
          if (v) return { ...ex, id: v.id, name: v.name, note: v.note ?? ex.note };
        }
      }
    }
    const preset = PRESET_EXERCISE_LIBRARY.find((p) => p.id === exerciseId);
    if (preset) return preset;
    return null;
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}h${String(m).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function formatMinutes(sec) {
    return Math.round((sec || 0) / 60) + ' min';
  }

  function formatDateFr(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  function formatTargetRange(ex) {
    const unit = ex.isTimed ? 's' : '';
    const side = ex.perSide ? ' / côté' : '';
    const range = ex.repMin === ex.repMax ? `${ex.repMin}${unit}` : `${ex.repMin}–${ex.repMax}${unit}`;
    const setsCount = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 3);
    return `${setsCount} × ${range}${side}`;
  }

  function getBandInfo(val) {
    const lvl = Math.round(Number(val) || 0);
    return BAND_LEVELS.find((b) => b.level === lvl) || null;
  }

  function formatBandLabel(val, withDot = false) {
    const info = getBandInfo(val);
    if (!info) return '—';
    return withDot ? `${info.dot} ${info.label}` : info.label;
  }

  function formatPrevSetText(ex, prevSet) {
    if (!prevSet) return '—';
    if (ex?.isTimed) {
      const w = Number(prevSet.weight_kg) || 0;
      if (ex?.hasWeight && w > 0) return `${w}kg·${prevSet.reps}s`;
      return `${prevSet.reps}s`;
    }
    if (ex?.isBand) {
      const lbl = formatBandLabel(prevSet.weight_kg, false);
      return lbl !== '—' ? `${lbl}×${prevSet.reps}` : `${prevSet.reps} reps`;
    }
    return `${prevSet.weight_kg}×${prevSet.reps}`;
  }

  function formatRest(sec) {
    if (!sec) return '0s';
    const m = Math.floor(sec / 60);
    const r = sec % 60;
    if (m > 0 && r > 0) return `${m}m${String(r).padStart(2, '0')}`;
    if (m > 0) return `${m}m`;
    return `${r}s`;
  }

  /* ═══════════════════════════════════════════════
     4. AUDIO CUES (SINGLETON), TTS, HAPTIC & WAKE LOCK
     ═══════════════════════════════════════════════ */
  function getSharedAudioContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  function playToneSequence(notes, volume = 0.08, type = 'sine') {
    try {
      const ctx = getSharedAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      notes.forEach(([freq, offsetSec, durSec]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + offsetSec);
        gain.gain.setValueAtTime(volume, now + offsetSec);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offsetSec + durSec);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offsetSec);
        osc.stop(now + offsetSec + durSec + 0.015);
      });
    } catch (_) {}
  }

  function playShortCueBeep(freq = 660) {
    try { if (navigator.vibrate) navigator.vibrate(45); } catch (_) {}
    playToneSequence([[freq, 0, 0.1]], 0.07, 'sine');
  }

  function playCountdownTick() {
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (_) {}
    playToneSequence([[523.25, 0, 0.075]], 0.07, 'triangle');
  }

  function playGoBeep() {
    try { if (navigator.vibrate) navigator.vibrate(80); } catch (_) {}
    playToneSequence([[659.25, 0, 0.09], [880, 0.09, 0.16]], 0.1, 'sine');
  }

  function playPhaseSwitchBeep() {
    try { if (navigator.vibrate) navigator.vibrate([60, 50, 60]); } catch (_) {}
    playToneSequence([[739.99, 0, 0.1], [987.77, 0.12, 0.15]], 0.09, 'sine');
  }

  function playExerciseCompleteChime() {
    try { if (navigator.vibrate) navigator.vibrate([100, 60, 100, 60, 140]); } catch (_) {}
    playToneSequence([
      [880, 0, 0.11],
      [1046.5, 0.12, 0.11],
      [1318.51, 0.24, 0.22]
    ], 0.095, 'sine');
  }

  function cleanSpeechName(raw) {
    return String(raw || '')
      .replace(/\(en sortie de #[0-9]+\)/gi, '')
      .replace(/#[0-9]+/g, '')
      .replace(/90\/90/g, '90 90')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function pickFrenchVoice() {
    if (!('speechSynthesis' in window)) return null;
    try {
      const voices = window.speechSynthesis.getVoices() || [];
      if (!voices.length) return cachedFrVoice;
      const frVoices = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('fr'));
      if (!frVoices.length) return null;
      cachedFrVoice =
        frVoices.find((v) => (v.lang || '').toLowerCase() === 'fr-fr' && v.localService)
        || frVoices.find((v) => (v.lang || '').toLowerCase() === 'fr-fr')
        || frVoices[0];
      return cachedFrVoice;
    } catch (_) {
      return null;
    }
  }

  function unlockAudioAndSpeech() {
    getSharedAudioContext();
    pickFrenchVoice();
  }

  function speakText(text) {
    if (!ttsEnabled || !text || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(String(text));
      utter.lang = 'fr-FR';
      const voice = pickFrenchVoice();
      if (voice) utter.voice = voice;
      utter.rate = 1.04;
      utter.pitch = 1.0;
      utter.volume = 1.0;
      synth.speak(utter);
    } catch (_) {}
  }

  function updateTtsToggleButton() {
    const btn = $('btnTtsToggle');
    if (!btn) return;
    const supported = 'speechSynthesis' in window;
    btn.classList.toggle('hidden', !supported);
    btn.classList.toggle('og-btn-primary', ttsEnabled);
    btn.textContent = ttsEnabled ? '🔊 Voix ON' : '🔇 Voix OFF';
  }

  async function requestWakeLock() {
    const btn = $('btnWakeLock');
    if (!wakeLockWanted || !activeWorkout || !('wakeLock' in navigator)) {
      if (btn) btn.classList.remove('og-btn-primary');
      return;
    }
    try {
      if (wakeLockSentinel) {
        try { await wakeLockSentinel.release(); } catch (_) {}
      }
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      if (btn) {
        btn.classList.add('og-btn-primary');
        btn.textContent = '☀️ Écran ON';
      }
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
        if (btn && !wakeLockWanted) {
          btn.classList.remove('og-btn-primary');
          btn.textContent = '☀️ Écran';
        }
      });
    } catch (_) {
      if (btn) btn.classList.remove('og-btn-primary');
    }
  }

  async function releaseWakeLock() {
    if (wakeLockSentinel) {
      try { await wakeLockSentinel.release(); } catch (_) {}
      wakeLockSentinel = null;
    }
    const btn = $('btnWakeLock');
    if (btn) {
      btn.classList.remove('og-btn-primary');
      btn.textContent = '☀️ Écran';
    }
  }

  function playTimerDoneFeedback() {
    try {
      if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
    } catch (_) {}
    try {
      const ctx = getSharedAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [880, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.14);
        gain.gain.setValueAtTime(0.08, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.13);
      });
    } catch (_) {}
  }

  /* ═══════════════════════════════════════════════
     5. CLOUDFLARE D1 BIDIRECTIONAL NON-DESTRUCTIVE SYNC
     ═══════════════════════════════════════════════ */
  async function postSessionPayload(uid, session, sets) {
    const res = await fetch('/api/workouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Id': uid },
      body: JSON.stringify({ session, sets })
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
  }

  async function postPlanConfigPayload(uid) {
    const res = await fetch('/api/workouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Id': uid },
      body: JSON.stringify({
        planConfig: { plans, theme, accent, updatedAt: planUpdatedAt || Date.now() }
      })
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
  }

  async function syncWithCloud(silent = false) {
    if (isSyncing) return;
    isSyncing = true;
    lastSyncAttemptAt = Date.now();
    const uid = getEffectiveUserId();
    setSyncStatus('syncing', 'Synchro...');

    try {
      // 1. Flush any explicit offline deletions first
      if (pendingDeletes.length > 0) {
        const stillPending = [];
        for (const delId of pendingDeletes) {
          try {
            const delRes = await fetch(`/api/workouts?session_id=${encodeURIComponent(delId)}`, {
              method: 'DELETE',
              headers: { 'X-User-Id': uid }
            });
            if (!delRes.ok) stillPending.push(delId);
          } catch (_) {
            stillPending.push(delId);
          }
        }
        pendingDeletes = stillPending;
      }

      // 2. Fetch remote state from D1
      const res = await fetch('/api/workouts', {
        headers: { 'X-User-Id': uid }
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();

      const remoteSessions = Array.isArray(data.sessions) ? data.sessions : [];
      const remoteSets = Array.isArray(data.sets) ? data.sets : [];
      const remoteSessionIds = new Set(remoteSessions.map((s) => s.id));
      const deletedSet = new Set(pendingDeletes);

      // 3. Upload local-only sessions to D1 (never drop local data)
      let uploadedCount = 0;
      let failedUploads = 0;
      for (const localSess of sessions) {
        if (!remoteSessionIds.has(localSess.id) && !deletedSet.has(localSess.id)) {
          const localSessSets = allSets.filter((st) => st.session_id === localSess.id);
          try {
            await postSessionPayload(uid, localSess, localSessSets);
            uploadedCount++;
          } catch (_) {
            failedUploads++;
          }
        }
      }

      // 4. Non-destructive merge of remote sessions & sets into local
      const localSessionMap = new Map(sessions.map((s) => [s.id, normalizeSessionRecord(s)]));
      let downloadedCount = 0;
      for (const rs of remoteSessions) {
        if (!localSessionMap.has(rs.id) && !deletedSet.has(rs.id)) {
          localSessionMap.set(rs.id, normalizeSessionRecord(rs));
          downloadedCount++;
        }
      }
      sessions = Array.from(localSessionMap.values());

      const localSetIds = new Set(allSets.map((st) => st.id));
      const localSetSessionIds = new Set(allSets.map((st) => st.session_id));
      for (const rst of remoteSets) {
        if (deletedSet.has(rst.session_id)) continue;
        if (!localSetIds.has(rst.id) && !localSetSessionIds.has(rst.session_id)) {
          allSets.push(normalizeSetRecord(rst));
          localSetIds.add(rst.id);
        }
      }
      normalizeStoreRecords();

      // 5. Bidirectional planConfig sync (local dirty wins; otherwise newer timestamp wins)
      const remoteCfg = data.planConfig;
      const remotePlansValid = Boolean(remoteCfg?.plans?.A && remoteCfg?.plans?.B);
      const remoteUpdatedAt = Number(remoteCfg?.updatedAt || 0);

      if (planDirty || !remotePlansValid || (planUpdatedAt > 0 && remoteUpdatedAt === 0)) {
        if (!planUpdatedAt) planUpdatedAt = Date.now();
        await postPlanConfigPayload(uid);
        planDirty = false;
      } else if (remotePlansValid && (planUpdatedAt === 0 || remoteUpdatedAt > planUpdatedAt)) {
        plans = remoteCfg.plans;
        hydratePlanDefaults();
        if (remoteCfg.theme) theme = remoteCfg.theme;
        if (remoteCfg.accent) accent = remoteCfg.accent;
        planUpdatedAt = remoteUpdatedAt || Date.now();
        planDirty = false;
        applyThemeAndAccent();
      }

      saveLocalCache();
      if (failedUploads > 0) {
        setSyncStatus('offline', `${failedUploads} en attente`);
      } else {
        setSyncStatus('online', currentUsername ? currentUsername : 'D1 OK');
      }

      if (uploadedCount > 0 || downloadedCount > 0) {
        showToast(`Synchro D1 : ${uploadedCount} envoyée(s), ${downloadedCount} reçue(s)`);
      } else if (!silent) {
        showToast('À jour avec Cloudflare D1');
      }
      renderAll();
    } catch (err) {
      console.warn('D1 sync unavailable:', err);
      setSyncStatus('offline', 'Hors-ligne');
      if (!silent) showToast('Mode hors-ligne (données locales conservées)');
    } finally {
      isSyncing = false;
    }
  }

  async function pushPlanConfigToCloud() {
    markPlanDirty();
    const uid = getEffectiveUserId();
    setSyncStatus('syncing', 'Envoi...');
    try {
      await postPlanConfigPayload(uid);
      planDirty = false;
      saveLocalCache();
      setSyncStatus('online', currentUsername ? currentUsername : 'D1 OK');
    } catch (err) {
      console.warn('Plan config D1 sync skipped:', err);
      setSyncStatus('offline', 'En attente');
    }
  }

  async function pushSessionToCloud(session, sets) {
    const uid = getEffectiveUserId();
    setSyncStatus('syncing', 'Sauvegarde...');
    try {
      await postSessionPayload(uid, session, sets);
      setSyncStatus('online', currentUsername ? currentUsername : 'D1 OK');
      return true;
    } catch (err) {
      console.warn('Session D1 push failed:', err);
      setSyncStatus('offline', 'En attente');
      return false;
    }
  }

  /* ═══════════════════════════════════════════════
     6. PROGRESSION & STATS ENGINE
     ═══════════════════════════════════════════════ */
  function getExerciseSessionHistory(exerciseId) {
    const sessionMap = new Map();
    sessions.forEach((s) => sessionMap.set(s.id, s));
    const targetKey = getCanonicalExerciseKey(exerciseId);

    const grouped = new Map();
    allSets.forEach((set) => {
      if (getCanonicalExerciseKey(set.exercise_id) !== targetKey || set.is_warmup) return;
      const sess = sessionMap.get(set.session_id);
      if (!sess) return;
      if (!grouped.has(sess.id)) {
        grouped.set(sess.id, { session: sess, sets: [] });
      }
      grouped.get(sess.id).sets.push(set);
    });

    return Array.from(grouped.values()).sort(
      (a, b) => new Date(a.session.started_at) - new Date(b.session.started_at)
    );
  }

  function detectExerciseStep(hist, ex) {
    const weights = new Set();
    hist.forEach((entry) => {
      entry.sets.forEach((s) => {
        const w = Number(s.weight_kg);
        if (w > 0) weights.add(w);
      });
    });
    const sortedW = Array.from(weights).sort((a, b) => a - b);
    let minStep = Infinity;
    for (let i = 1; i < sortedW.length; i++) {
      const diff = Math.round((sortedW[i] - sortedW[i - 1]) * 4) / 4;
      if (diff >= 0.5 && diff <= 10 && diff < minStep) minStep = diff;
    }
    if (minStep !== Infinity) return minStep;

    const lastW = sortedW.length ? sortedW[sortedW.length - 1] : 0;
    if (ex?.isAssisted) return lastW > 0 && lastW <= 15 ? 2.5 : 5;
    if (ex?.chain === 'jambes') return lastW >= 60 ? 5 : 2.5;
    if (ex?.chain === 'poussee' || ex?.chain === 'tirage') return lastW >= 40 ? 2.5 : 2;
    return lastW >= 10 ? 2 : 1;
  }

  function roundToStep(value, step) {
    if (!step || step <= 0) return Math.round(value * 2) / 2;
    return Math.max(0, Math.round(value / step) * step);
  }

  function computeLinearSlopePerMonth(samples) {
    // samples: [{ tDays, value }]
    if (samples.length < 2) return null;
    const n = samples.length;
    const meanX = samples.reduce((acc, p) => acc + p.tDays, 0) / n;
    const meanY = samples.reduce((acc, p) => acc + p.value, 0) / n;
    let num = 0, den = 0;
    samples.forEach((p) => {
      const dx = p.tDays - meanX;
      num += dx * (p.value - meanY);
      den += dx * dx;
    });
    if (den < 1e-6) return 0;
    return Math.round(((num / den) * 30) * 10) / 10;
  }

  function analyzeExerciseProgression(exerciseId, planExoOverride) {
    const ex = planExoOverride || findPlanExercise(exerciseId) || {
      id: exerciseId, sets: 3, repMin: 10, repMax: 12, isAssisted: false, isTimed: false, chain: 'poussee'
    };
    const hist = getExerciseSessionHistory(exerciseId);
    if (!hist.length) {
      return {
        status: 'Nouveau',
        badgeType: 'accent',
        showBanner: false,
        title: '',
        reason: 'Première séance sur cet exercice : trouvez une charge propre.',
        actionLabel: '',
        suggestedWeight: null,
        suggestedReps: ex.repMin || 10,
        stepKg: detectExerciseStep([], ex),
        trendPerMonth: null,
        daysSinceLast: null
      };
    }

    const latest = hist[hist.length - 1];
    const lastSets = [...latest.sets].sort((a, b) => a.set_number - b.set_number);
    const daysSinceLast = Math.floor((Date.now() - new Date(latest.session.started_at).getTime()) / 86400000);
    const step = detectExerciseStep(hist, ex);

    // Compute session-level performance scores for trend regression (last 6 sessions)
    const recent = hist.slice(-6);
    const t0 = new Date(recent[0].session.started_at).getTime();
    const trendSamples = recent.map((entry) => {
      const tDays = (new Date(entry.session.started_at).getTime() - t0) / 86400000;
      if (ex.isTimed) {
        const bestSec = Math.max(...entry.sets.map((s) => Number(s.reps) || 0));
        return { tDays, value: bestSec };
      }
      if (ex.isBand) {
        const bestLvl = Math.max(...entry.sets.map((s) => Math.round(Number(s.weight_kg) || 0)));
        const maxR = Math.max(...entry.sets.map((s) => Number(s.reps) || 0));
        return { tDays, value: bestLvl * 10 + maxR * 0.2 };
      }
      if (ex.isAssisted) {
        const minW = Math.min(...entry.sets.map((s) => Number(s.weight_kg) || 0));
        const maxR = Math.max(...entry.sets.map((s) => Number(s.reps) || 0));
        // Lower counterweight = higher score
        return { tDays, value: -minW + maxR * 0.25 };
      }
      const best1RM = Math.max(...entry.sets.map((s) => estimate1RM(s.weight_kg, s.reps)));
      return { tDays, value: best1RM };
    });
    const trendPerMonth = computeLinearSlopePerMonth(trendSamples);

    // Timed exercise heuristic (Planche latérale / Dead hang / Maison)
    if (ex.isTimed) {
      const targetSets = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 2);
      const repMax = ex.repMax || 30;
      const allHitMax = lastSets.length >= targetSets && lastSets.every((s) => Number(s.reps) >= repMax);
      if (allHitMax) {
        const nextSec = Math.max(...lastSets.map((s) => Number(s.reps) || repMax)) + 5;
        return {
          status: 'Prêt à allonger',
          badgeType: 'ok',
          showBanner: true,
          title: `+5 s conseillé (${nextSec}s)`,
          reason: `Toutes les séries tenues ≥ ${repMax}s la dernière fois.`,
          actionLabel: `Viser ${nextSec}s`,
          suggestedWeight: 0,
          suggestedReps: nextSec,
          stepKg: 0,
          trendPerMonth,
          daysSinceLast
        };
      }
      return {
        status: trendPerMonth > 0 ? 'En progression' : 'Consolidation',
        badgeType: 'accent',
        showBanner: false,
        title: '',
        reason: `Dernière séance : ${lastSets.map((s) => s.reps + 's').join(' / ')}`,
        actionLabel: '',
        suggestedWeight: 0,
        suggestedReps: ex.repMin || 25,
        stepKg: 0,
        trendPerMonth,
        daysSinceLast
      };
    }

    // Elastic band heuristic (1=Rouge, 2=Vert, 3=Bleu, 4=Noir)
    if (ex.isBand) {
      const targetSets = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 2);
      const repMin = ex.repMin || 10;
      const repMax = ex.repMax || 12;
      const lastLvl = Math.max(...lastSets.map((s) => Math.round(Number(s.weight_kg) || 0)));
      const repsListBand = lastSets.map((s) => Number(s.reps) || 0);
      const repsSummaryBand = repsListBand.join('/');
      const bandName = formatBandLabel(lastLvl);
      const allHitMaxBand = lastSets.length >= targetSets && repsListBand.every((r) => r >= repMax);

      if (daysSinceLast >= 14 && lastLvl > 1) {
        const prevBandName = formatBandLabel(lastLvl - 1);
        return {
          status: 'Reprise douce',
          badgeType: 'warn',
          showBanner: true,
          title: `Reprise après ${daysSinceLast} j`,
          reason: `Élastique ${prevBandName} conseillé pour reprendre en douceur.`,
          actionLabel: `Passer en ${prevBandName}`,
          suggestedWeight: lastLvl - 1,
          suggestedReps: repMin,
          stepKg: 1,
          trendPerMonth,
          daysSinceLast
        };
      }
      if (allHitMaxBand && lastLvl >= 1 && lastLvl < 4) {
        const nextLvl = lastLvl + 1;
        const nextBandName = formatBandLabel(nextLvl);
        return {
          status: 'Prêt à monter',
          badgeType: 'ok',
          showBanner: true,
          title: `↑ Passer à l’élastique ${nextBandName}`,
          reason: `Plafond validé (${repsSummaryBand} en ${bandName}) • repartez à ${repMin} reps.`,
          actionLabel: `Passer en ${nextBandName} × ${repMin}`,
          suggestedWeight: nextLvl,
          suggestedReps: repMin,
          stepKg: 1,
          trendPerMonth,
          daysSinceLast
        };
      }
      if (allHitMaxBand && lastLvl === 4) {
        return {
          status: 'Maîtrisé',
          badgeType: 'ok',
          showBanner: false,
          title: '',
          reason: `Élastique Noir maîtrisé (${repsSummaryBand} reps).`,
          actionLabel: '',
          suggestedWeight: 4,
          suggestedReps: repMax,
          stepKg: 1,
          trendPerMonth,
          daysSinceLast
        };
      }
      return {
        status: trendPerMonth > 0 ? 'En progression' : 'Consolidation',
        badgeType: trendPerMonth > 0 ? 'ok' : 'accent',
        showBanner: false,
        title: '',
        reason: `Dernière séance : ${repsSummaryBand}${lastLvl ? ' • élastique ' + bandName : ''}`,
        actionLabel: '',
        suggestedWeight: lastLvl || 1,
        suggestedReps: repMin,
        stepKg: 1,
        trendPerMonth,
        daysSinceLast
      };
    }

    // Weighted / Assisted exercises
    const targetSets = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 3);
    const repMin = ex.repMin || 10;
    const repMax = ex.repMax || 12;
    const lastWeights = lastSets.map((s) => Number(s.weight_kg) || 0);
    const refWeight = ex.isAssisted ? Math.min(...lastWeights) : Math.max(...lastWeights);
    const repsList = lastSets.map((s) => Number(s.reps) || 0);
    const repsSummary = repsList.join('/');

    // SIGNAL 1: Reprise après pause (>= 14 jours)
    if (daysSinceLast >= 14 && refWeight > 0) {
      const rawTarget = ex.isAssisted ? refWeight * 1.1 : refWeight * 0.9;
      let repriseWeight = roundToStep(rawTarget, step);
      if (repriseWeight === refWeight) {
        repriseWeight = ex.isAssisted ? refWeight + step : Math.max(0, refWeight - step);
      }
      return {
        status: 'Reprise douce',
        badgeType: 'warn',
        showBanner: true,
        title: `Reprise après ${daysSinceLast} j`,
        reason: `Charge allégée de ~10 % conseillée pour protéger les tendons.`,
        actionLabel: `Appliquer ${repriseWeight} kg`,
        suggestedWeight: repriseWeight,
        suggestedReps: repMin,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }

    // Helper: compute Epley-matched target reps for newWeight
    const computeTargetReps = (newW) => {
      if (ex.isAssisted || newW <= 0 || refWeight <= 0) return repMin;
      const prev1RM = estimate1RM(refWeight, repMax);
      const rawReps = Math.round(((prev1RM / newW) - 1) * 30);
      return Math.max(repMin, Math.min(repMax, rawReps || repMin));
    };

    // SIGNAL 2: Double progression validée (toutes séries >= repMax)
    const allHitMax = lastSets.length >= targetSets && repsList.every((r) => r >= repMax);
    if (allHitMax && (refWeight > 0 || !ex.isAssisted)) {
      const newW = ex.isAssisted ? Math.max(0, roundToStep(refWeight - step, step)) : roundToStep(refWeight + step, step);
      const targetR = computeTargetReps(newW);
      const sign = ex.isAssisted ? '-' : '+';
      return {
        status: 'Prêt à monter',
        badgeType: 'ok',
        showBanner: true,
        title: `${ex.isAssisted ? '↓' : '↑'} ${sign}${step} kg conseillé`,
        reason: `Plafond validé (${repsSummary} @ ${refWeight} kg) • cible ${targetR} reps.`,
        actionLabel: `Appliquer ${newW} kg × ${targetR}`,
        suggestedWeight: newW,
        suggestedReps: targetR,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }

    // SIGNAL 3: Quasi-plafond sur 2 séances consécutives (ex: 12/12/11 deux fois)
    if (hist.length >= 2) {
      const prevEntry = hist[hist.length - 2];
      const prevSets = [...prevEntry.sets].sort((a, b) => a.set_number - b.set_number);
      const prevW = ex.isAssisted
        ? Math.min(...prevSets.map((s) => Number(s.weight_kg) || 0))
        : Math.max(...prevSets.map((s) => Number(s.weight_kg) || 0));
      const sameWeight = Math.abs(prevW - refWeight) < 0.01;
      const nearCap = (setsArr) => {
        if (setsArr.length < targetSets) return false;
        const totalReps = setsArr.slice(0, targetSets).reduce((a, s) => a + (Number(s.reps) || 0), 0);
        const capTotal = targetSets * repMax;
        return totalReps >= capTotal - 1 && setsArr[0].reps >= repMax;
      };
      if (sameWeight && nearCap(lastSets) && nearCap(prevSets)) {
        const newW = ex.isAssisted ? Math.max(0, roundToStep(refWeight - step, step)) : roundToStep(refWeight + step, step);
        return {
          status: 'Prêt à tenter',
          badgeType: 'accent',
          showBanner: true,
          title: `Quasi-plafond depuis 2 séances`,
          reason: `À 1 rep du max (${repsSummary}) → tentez ${newW} kg × ${repMin} aujourd’hui.`,
          actionLabel: `Tenter ${newW} kg × ${repMin}`,
          suggestedWeight: newW,
          suggestedReps: repMin,
          stepKg: step,
          trendPerMonth,
          daysSinceLast
        };
      }
    }

    // SIGNAL 4: Plateau ou fatigue (3+ séances, pente 1RM <= 0)
    if (hist.length >= 3 && trendPerMonth !== null && trendPerMonth <= 0) {
      const last3 = trendSamples.slice(-3);
      const dropPct = last3[0].value > 0
        ? ((last3[last3.length - 1].value - last3[0].value) / last3[0].value) * 100
        : 0;
      if (!ex.isAssisted && dropPct <= -5 && refWeight > step) {
        const deloadW = roundToStep(refWeight * 0.9, step);
        return {
          status: 'Fatigue / Deload',
          badgeType: 'warn',
          showBanner: true,
          title: `Baisse récente détectée`,
          reason: `1RM en recul sur 3 séances → séance de décharge légère conseillée.`,
          actionLabel: `Deload ${deloadW} kg`,
          suggestedWeight: deloadW,
          suggestedReps: repMin,
          stepKg: step,
          trendPerMonth,
          daysSinceLast
        };
      }
      const nextRepS1 = Math.min(repMax, (repsList[0] || repMin) + 1);
      return {
        status: 'Plateau',
        badgeType: 'warn',
        showBanner: true,
        title: `Plateau sur 3+ séances`,
        reason: `Charge stable (${refWeight} kg) → visez +1 rep sur la série 1 (${nextRepS1} reps).`,
        actionLabel: `Viser ${nextRepS1} reps en S1`,
        suggestedWeight: refWeight,
        suggestedReps: nextRepS1,
        onlyFirstSetRep: true,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }

    return {
      status: trendPerMonth > 0 ? 'En progression' : 'Consolidation',
      badgeType: trendPerMonth > 0 ? 'ok' : 'accent',
      showBanner: false,
      title: '',
      reason: `Dernière séance : ${repsSummary} @ ${refWeight} kg • pas détecté ${step} kg.`,
      actionLabel: '',
      suggestedWeight: null,
      suggestedReps: repMin,
      stepKg: step,
      trendPerMonth,
      daysSinceLast
    };
  }

  function getPreviousExerciseData(exerciseId) {
    const hist = getExerciseSessionHistory(exerciseId);
    if (hist.length === 0) return { lastSets: [], advice: analyzeExerciseProgression(exerciseId) };
    const latest = hist[hist.length - 1];
    const sortedSets = [...latest.sets].sort((a, b) => a.set_number - b.set_number);
    return { lastSets: sortedSets, advice: analyzeExerciseProgression(exerciseId), lastDate: latest.session.started_at };
  }

  function estimate1RM(weight, reps) {
    const w = Number(weight) || 0;
    const r = Number(reps) || 0;
    if (w <= 0 || r <= 0) return 0;
    if (r === 1) return w;
    return Math.round(w * (1 + r / 30) * 10) / 10;
  }

  function getPeriodCutoff(period) {
    const now = new Date();
    if (period === 'week') {
      const d = new Date(now);
      const day = d.getDay();
      const diffToMon = (day === 0 ? 6 : day - 1);
      d.setDate(d.getDate() - diffToMon);
      d.setHours(0, 0, 0, 0);
      return d;
    }
    if (period === 'month') {
      return new Date(now.getFullYear(), now.getMonth(), 1);
    }
    if (period === 'year') {
      return new Date(now.getFullYear(), 0, 1);
    }
    return null;
  }

  function getSetTonnage(set, planExo) {
    if (set.is_warmup) return 0;
    if (planExo?.isTimed || planExo?.isAssisted || planExo?.isBand) return 0;
    const mult = planExo?.perSide ? 2 : 1;
    return (Number(set.weight_kg) || 0) * (Number(set.reps) || 0) * mult;
  }

  /* ═══════════════════════════════════════════════
     7. RENDER : WORKOUT VIEW (IDLE + ACTIVE)
     ═══════════════════════════════════════════════ */
  function syncChromeVisibility() {
    const isActive = Boolean(activeWorkout);
    $('bottomNav').classList.toggle('hidden', isActive);
    $('dockedWorkoutBar').classList.toggle('hidden', !isActive);
  }

  function renderWorkoutView() {
    const isActive = Boolean(activeWorkout);
    $('workoutIdle').classList.toggle('hidden', isActive);
    $('workoutActive').classList.toggle('hidden', !isActive);
    syncChromeVisibility();

    if (!isActive) {
      renderWorkoutIdle();
    } else {
      renderActiveWorkout();
    }
  }

  function renderWorkoutIdle() {
    const sortedSessions = [...sessions].sort(
      (a, b) => new Date(b.started_at) - new Date(a.started_at)
    );
    const lastSess = sortedSessions[0] || null;
    const lastMeta = parseSessionMeta(lastSess);
    // Keep A <-> B gym rotation unaffected by Maison (M) sessions
    const lastGymSess = sortedSessions.find((s) => {
      const p = parseSessionMeta(s).plan;
      return p === 'A' || p === 'B';
    }) || null;
    const lastGymPlan = lastGymSess ? parseSessionMeta(lastGymSess).plan : null;
    const nextKey = lastGymPlan === 'A' ? 'B' : 'A';
    const nextPlan = plans[nextKey] || plans.A;

    $('suggestedBadge').textContent = lastGymSess
      ? `Prochaine conseillée (après Séance ${lastGymPlan})`
      : 'Première séance conseillée';
    $('suggestedTitle').textContent = nextPlan.title;
    $('suggestedSubtitle').textContent = nextPlan.subtitle;

    $('btnStartA').classList.toggle('og-btn-primary', nextKey === 'A');
    $('btnStartB').classList.toggle('og-btn-primary', nextKey === 'B');

    const lastCard = $('lastSessionCard');
    if (!lastSess) {
      lastCard.innerHTML = `
        <div style="font-size:14px;font-weight:700;">Prêt à démarrer</div>
        <p class="og-muted" style="margin:4px 0 0;">
          Votre programme Séance A &amp; Séance B est chargé avec tous vos repères L5-S1 et Épaules.
        </p>
      `;
    } else {
      const sessSets = allSets.filter((s) => s.session_id === lastSess.id && !s.is_warmup);
      let ton = 0;
      sessSets.forEach((s) => { ton += getSetTonnage(s, findPlanExercise(s.exercise_id)); });
      lastCard.innerHTML = `
        <div class="flex-between">
          <div>
            <div class="og-label-sm">Dernière séance</div>
            <div style="font-size:15px;font-weight:700;margin-top:2px;">${escapeHtml(lastSess.name)}</div>
            <div class="og-muted" style="font-size:12px;">${formatDateFr(lastSess.started_at)} • ${formatMinutes(lastSess.duration_seconds)} • ${sessSets.length} séries • ${Math.round(ton).toLocaleString('fr-FR')} kg</div>
          </div>
          <div class="flex-row">
            ${lastMeta.sauna ? '<span class="og-badge og-badge-warn">Sauna</span>' : ''}
          </div>
        </div>
      `;
    }
  }

  function startWorkout(planKey, options = {}) {
    const plan = plans[planKey];
    if (!plan) return;
    const rushMode = Boolean(options.rush);
    unlockAudioAndSpeech();

    // Always load ALL exercises including Option blocks (in Rush mode, Options start skipped and remain 1-tap restorable)
    const workoutExercises = plan.exercises.map((ex) => {
      const hasVariants = Array.isArray(ex.variants) && ex.variants.length > 1;
      const activeVar = hasVariants ? ex.variants[0] : null;
      const activeId = activeVar ? activeVar.id : ex.id;
      const activeName = activeVar ? activeVar.name : ex.name;
      const activeNote = activeVar ? (activeVar.note ?? ex.note ?? '') : (ex.note || '');
      const prev = getPreviousExerciseData(activeId);
      const sets = [];
      const fallbackWeight = ex.isTimed && !ex.hasWeight
        ? '0'
        : (ex.isBand
            ? String(ex.defaultWeight || 1)
            : (ex.defaultWeight !== undefined && ex.defaultWeight !== null ? String(ex.defaultWeight) : ''));
      const fallbackReps = String(ex.defaultReps || ex.repMin || 10);
      for (let i = 0; i < (ex.sets || 3); i++) {
        const prevSet = prev.lastSets[i] || prev.lastSets[prev.lastSets.length - 1] || null;
        sets.push({
          weight_kg: prevSet ? String(prevSet.weight_kg) : fallbackWeight,
          reps: prevSet ? String(prevSet.reps) : fallbackReps,
          prevText: formatPrevSetText(ex, prevSet),
          done: false,
          warmup: false,
          completed_at: null,
          customWeight: false
        });
      }
      return {
        exerciseId: activeId,
        planExerciseId: ex.id,
        name: activeName,
        block: ex.block,
        stage: ex.stage,
        priority: ex.priority,
        chain: ex.chain,
        repMin: ex.repMin,
        repMax: ex.repMax,
        restSec: ex.restSec,
        isAssisted: Boolean(ex.isAssisted),
        isTimed: Boolean(ex.isTimed),
        isBand: Boolean(ex.isBand),
        hasWeight: Boolean(ex.hasWeight),
        perSide: Boolean(ex.perSide),
        phases: Array.isArray(ex.phases) ? JSON.parse(JSON.stringify(ex.phases)) : null,
        cue: ex.cue || '',
        note: activeNote,
        variants: hasVariants ? JSON.parse(JSON.stringify(ex.variants)) : null,
        advice: prev.advice,
        progressionApplied: false,
        cueOpen: false,
        skipped: rushMode && ex.priority === 'Option',
        forceExpanded: false,
        sets
      };
    });

    activeWorkout = {
      id: 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      planKey,
      rushMode,
      name: rushMode ? `${plan.shortName} (Rush)` : plan.title,
      warmup: plan.warmup,
      warmupDone: false,
      restEndTime: 0,
      started_at: new Date().toISOString(),
      exercises: workoutExercises
    };
    saveActiveWorkout();
    startWorkoutClock();
    requestWakeLock();
    renderWorkoutView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleRushMode() {
    if (!activeWorkout || activeWorkout.planKey !== 'M') return;
    activeWorkout.rushMode = !activeWorkout.rushMode;
    const plan = plans.M || DEFAULT_PLANS.M;
    activeWorkout.name = activeWorkout.rushMode ? `${plan.shortName} (Rush)` : plan.title;
    activeWorkout.exercises.forEach((ex) => {
      if (ex.priority !== 'Option') return;
      const hasDone = ex.sets.some((s) => s.done);
      if (activeWorkout.rushMode) {
        if (!hasDone) ex.skipped = true;
      } else {
        ex.skipped = false;
      }
    });
    saveActiveWorkout();
    renderActiveWorkout();
    showToast(activeWorkout.rushMode ? 'Mode Rush activé (options masquées)' : 'Mode Complet activé (toutes les options affichées)');
  }

  function getActiveExerciseGroups() {
    if (!activeWorkout) return [];
    const groups = [];
    activeWorkout.exercises.forEach((ex, idx) => {
      const prevGroup = groups[groups.length - 1];
      const sameBlock = prevGroup && ex.block && prevGroup.block === ex.block;
      if (sameBlock) {
        prevGroup.indices.push(idx);
      } else {
        groups.push({
          block: ex.block || 'BLOC',
          stage: ex.stage || '',
          priority: ex.priority || 'Socle',
          restSec: ex.restSec || 90,
          indices: [idx]
        });
      }
    });
    return groups;
  }

  function isExerciseCompleted(ex) {
    if (ex.skipped || !ex.sets.length) return false;
    const workSets = ex.sets.filter((s) => !s.warmup);
    const targetSets = workSets.length > 0 ? workSets : ex.sets;
    return targetSets.every((s) => s.done);
  }

  function formatCompletedSummary(ex) {
    const doneSets = ex.sets.filter((s) => s.done && !s.warmup);
    if (!doneSets.length) return 'Échauffement validé';
    if (ex.isTimed) {
      const maxS = Math.max(...doneSets.map((s) => parseInt(s.reps, 10) || 0));
      if (ex.hasWeight) {
        const bestCarryW = Math.max(...doneSets.map((s) => parseFloat(s.weight_kg) || 0));
        return `${doneSets.length} × ${maxS}s${ex.perSide ? ' / côté' : ''}${bestCarryW > 0 ? ` @ ${bestCarryW} kg` : ''}`;
      }
      return `${doneSets.length} × ${maxS}s${ex.perSide ? ' / côté' : ''}`;
    }
    const weights = doneSets.map((s) => parseFloat(s.weight_kg) || 0);
    const reps = doneSets.map((s) => parseInt(s.reps, 10) || 0);
    const bestW = ex.isAssisted ? Math.min(...weights) : Math.max(...weights);
    const minR = Math.min(...reps);
    const maxR = Math.max(...reps);
    const rStr = minR === maxR ? `${minR}` : `${minR}–${maxR}`;
    if (ex.isBand) {
      return `${doneSets.length}×${rStr} • ${formatBandLabel(bestW, true)}`;
    }
    return `${doneSets.length}×${rStr} @ ${bestW} kg${ex.isAssisted ? ' (contrepoids)' : ''}`;
  }

  function renderSingleExerciseMarkup(ex, exIdx, inGroup) {
    const completed = isExerciseCompleted(ex);

    if (ex.skipped) {
      return `
        <div class="exo-collapsed-row skipped ${inGroup ? 'in-group' : ''}">
          <div style="min-width:0;">
            <div style="font-size:13px;font-weight:700;color:var(--text-muted);">↷ ${escapeHtml(ex.name)}</div>
            <div class="og-label-sm">Option passée</div>
          </div>
          <button type="button" class="og-btn og-btn-xs" data-toggle-skip="${exIdx}">Rétablir</button>
        </div>
      `;
    }

    if (completed && !ex.forceExpanded) {
      return `
        <div class="exo-collapsed-row ${inGroup ? 'in-group' : ''}">
          <div style="min-width:0;">
            <div style="font-size:13px;font-weight:800;color:var(--ok);">✓ ${escapeHtml(ex.name)}</div>
            <div class="og-label-sm tabular">${escapeHtml(formatCompletedSummary(ex))}</div>
          </div>
          <button type="button" class="og-btn og-btn-xs" data-toggle-expand="${exIdx}">Ouvrir</button>
        </div>
      `;
    }

    const targetStr = formatTargetRange(ex);
    const restStr = formatRest(ex.restSec);
    const colWeightLabel = ex.isTimed
      ? (ex.hasWeight ? 'Chrono / kg' : 'Minuteur')
      : (ex.isBand ? 'Élastique' : (ex.isAssisted ? 'Contrepoids' : 'Charge (kg)'));
    const colRepLabel = ex.isTimed ? 'Durée (s)' : 'Reps';
    const stepDelta = ex.isTimed ? 5 : 1;

    let progressNudgeHtml = '';
    const adv = ex.advice;
    if (adv && adv.showBanner && !ex.progressionApplied) {
      const tone = adv.badgeType === 'warn' ? 'warn' : (adv.badgeType === 'accent' ? 'accent' : '');
      const btnClass = adv.badgeType === 'ok' ? 'og-btn-ok' : (adv.badgeType === 'accent' ? 'og-btn-primary' : '');
      progressNudgeHtml = `
        <div class="progress-nudge ${tone}">
          <div style="min-width:0;">
            <div>💡 ${escapeHtml(adv.title)}</div>
            <div class="progress-nudge-sub">${escapeHtml(adv.reason)}</div>
          </div>
          ${adv.actionLabel ? `
            <button type="button" class="og-btn og-btn-xs ${btnClass}" data-apply-progress="${exIdx}" style="flex-shrink:0;">
              ${escapeHtml(adv.actionLabel)}
            </button>
          ` : ''}
        </div>
      `;
    }

    let quickWeightHtml = '';
    if (ex.isBand) {
      const targetSetsForBand = ex.sets.filter((s) => !s.warmup && !s.done);
      const refForActive = targetSetsForBand.length ? targetSetsForBand : ex.sets.filter((s) => !s.warmup);
      const activeBandLvl = refForActive.length ? Math.round(Number(refForActive[0].weight_kg) || 0) : 0;
      const allSameBand = refForActive.length > 0 && refForActive.every((s) => Math.round(Number(s.weight_kg) || 0) === activeBandLvl);
      quickWeightHtml = `
        <div class="quick-band-bar" data-band-bar="${exIdx}" aria-label="Couleur d’élastique">
          ${BAND_LEVELS.map((b) => `
            <button type="button" class="qb-btn ${b.cls} ${allSameBand && activeBandLvl === b.level ? 'active' : ''}" data-quick-band="${exIdx}:${b.level}">
              <span>${b.dot}</span><span>${b.label}</span>
            </button>
          `).join('')}
        </div>
      `;
    } else if (!ex.isTimed || ex.hasWeight) {
      quickWeightHtml = `
        <div class="quick-weight-bar" aria-label="Ajustement rapide de la charge">
          <button type="button" class="qw-btn neg" data-quick-weight="${exIdx}:-5">-5</button>
          <button type="button" class="qw-btn neg" data-quick-weight="${exIdx}:-2">-2</button>
          <button type="button" class="qw-btn neg" data-quick-weight="${exIdx}:-1">-1</button>
          <button type="button" class="qw-btn pos" data-quick-weight="${exIdx}:1">+1</button>
          <button type="button" class="qw-btn pos" data-quick-weight="${exIdx}:2">+2</button>
          <button type="button" class="qw-btn pos" data-quick-weight="${exIdx}:5">+5</button>
          <button type="button" class="qw-btn pos" data-quick-weight="${exIdx}:10">+10</button>
        </div>
      `;
    }

    let workCounter = 0;
    const setsHtml = ex.sets.map((s, sIdx) => {
      if (!s.warmup) workCounter++;
      const badgeLabel = s.warmup ? 'W' : String(workCounter);
      let thirdColHtml = '';
      if (ex.isTimed) {
        const timerBtnHtml = `<button type="button" class="timed-start-btn" data-start-timed="${exIdx}:${sIdx}">▶ ${Array.isArray(ex.phases) && ex.phases.length ? `3 temps (${escapeHtml(s.reps || ex.repMin || 70)}s)` : `${escapeHtml(s.reps || ex.repMin || 30)}s`}</button>`;
        if (ex.hasWeight) {
          thirdColHtml = `<div class="timed-weight-cell">
            ${timerBtnHtml}
            <div class="timed-weight-wrap">
              <input type="number" step="0.5" min="0" inputmode="decimal"
                class="og-input og-input-num"
                placeholder="kg"
                value="${escapeHtml(s.weight_kg)}"
                data-ex="${exIdx}" data-set="${sIdx}" data-field="weight_kg">
              <span class="timed-weight-unit">kg</span>
            </div>
          </div>`;
        } else {
          thirdColHtml = timerBtnHtml;
        }
      } else if (ex.isBand) {
        const bInfo = getBandInfo(s.weight_kg);
        thirdColHtml = `<button type="button" class="band-set-btn ${bInfo ? bInfo.cls : ''}" data-cycle-band="${exIdx}:${sIdx}" title="Changer la couleur d’élastique">${bInfo ? `${bInfo.dot} ${bInfo.label}` : 'Choisir'}</button>`;
      } else {
        thirdColHtml = `<input type="number" step="0.5" min="0" inputmode="decimal"
            class="og-input og-input-num"
            placeholder="kg"
            value="${escapeHtml(s.weight_kg)}"
            data-ex="${exIdx}" data-set="${sIdx}" data-field="weight_kg">`;
      }

      return `
        <div class="set-grid-row ${ex.isTimed ? 'timed-mode' : ''} ${s.warmup ? 'warmup' : ''} ${s.done ? 'done' : ''}">
          <button type="button" class="set-num-btn ${s.warmup ? 'is-warmup' : ''}" data-toggle-warmup="${exIdx}:${sIdx}" title="Basculer série d’échauffement (W)">${badgeLabel}</button>
          <div class="set-prev">${s.warmup ? 'Échauf.' : escapeHtml(s.prevText)}</div>
          ${thirdColHtml}
          <div class="rep-stepper">
            <button type="button" class="rep-step-btn" data-step-rep="${exIdx}:${sIdx}:-${stepDelta}" aria-label="Diminuer">−</button>
            <input type="number" step="${stepDelta}" min="0" inputmode="numeric"
              class="rep-step-input"
              value="${escapeHtml(s.reps)}"
              data-ex="${exIdx}" data-set="${sIdx}" data-field="reps">
            <button type="button" class="rep-step-btn" data-step-rep="${exIdx}:${sIdx}:${stepDelta}" aria-label="Augmenter">+</button>
          </div>
          <button type="button" class="set-check-btn" data-toggle-set="${exIdx}:${sIdx}" title="Valider la série">
            ${s.done ? '✓' : '○'}
          </button>
        </div>
      `;
    }).join('');

    const headerBadges = `
      <div class="flex-row flex-wrap" style="gap:5px;margin-bottom:5px;">
        ${!inGroup ? `<span class="og-badge og-badge-accent">${escapeHtml(ex.block || 'BLOC')}</span>` : ''}
        <span class="og-badge chain-${escapeHtml(ex.chain)}">${escapeHtml(CHAIN_LABELS[ex.chain] || ex.chain)}</span>
        ${ex.isTimed && activeWorkout?.planKey === 'M' ? '<span class="og-badge og-badge-maison">🔁 Auto</span>' : ''}
        ${ex.priority === 'Option' ? '<span class="og-badge og-badge-warn">OPTION · Zappable</span>' : ''}
        ${ex.priority === 'Finition' ? '<span class="og-badge og-badge-ok">Finition</span>' : ''}
        ${ex.cue ? `<button type="button" class="og-btn og-btn-xs og-btn-ghost" data-toggle-cue="${exIdx}" style="padding:2px 6px;font-size:11px;">ⓘ Repère</button>` : ''}
        ${completed ? `<button type="button" class="og-btn og-btn-xs og-btn-ghost" data-toggle-expand="${exIdx}" style="padding:2px 6px;font-size:11px;">Replier</button>` : ''}
      </div>
    `;

    const singleTopActions = !inGroup ? `
      <div class="flex-row" style="gap:4px;flex-shrink:0;">
        ${ex.priority === 'Option' ? `<button type="button" class="og-btn og-btn-xs" data-toggle-skip="${exIdx}" title="Zapper cette option">Passer</button>` : ''}
        <button type="button" class="og-btn og-btn-xs og-btn-ghost" data-defer-group="${exIdx}:1" title="Machine prise : déplacer plus bas">↓ Plus tard</button>
      </div>
    ` : '';

    const variantSwitchHtml = (Array.isArray(ex.variants) && ex.variants.length > 1)
      ? `<div class="variant-switch-row" role="group" aria-label="Variante de machine">
          ${ex.variants.map((v) => `
            <button type="button" class="variant-pill ${ex.exerciseId === v.id ? 'active' : ''}"
              data-switch-variant="${exIdx}:${escapeHtml(v.id)}">${escapeHtml(v.label)}</button>
          `).join('')}
        </div>`
      : '';

    const innerHtml = `
      <div class="og-card-header" style="margin-bottom:6px;">
        <div style="min-width:0;">
          ${headerBadges}
          <h3 class="og-h2">${escapeHtml(ex.name)}</h3>
          ${variantSwitchHtml}
          <div class="og-label-sm" style="margin-top:2px;">
            Cible : <strong style="color:var(--text);">${escapeHtml(targetStr)}</strong>${!inGroup ? ` • Repos : <strong style="color:var(--text);">${escapeHtml(restStr)}</strong>` : ''}
          </div>
        </div>
        ${singleTopActions}
      </div>

      ${progressNudgeHtml}
      ${ex.cue && ex.cueOpen ? `<div class="cue-box">${escapeHtml(ex.cue)}</div>` : ''}

      <div class="note-inline-wrap">
        <span class="og-label-sm">Réglage :</span>
        <input type="text" class="note-inline-input" data-ex-note="${exIdx}"
          value="${escapeHtml(ex.note)}" placeholder="Siège, dossier, repère...">
      </div>

      ${quickWeightHtml}

      <div class="set-grid-head ${ex.isTimed ? 'timed-mode' : ''}">
        <div>#</div>
        <div>Préc.</div>
        <div>${colWeightLabel}</div>
        <div>${colRepLabel}</div>
        <div>OK</div>
      </div>
      <div>${setsHtml}</div>

      <div class="flex-between" style="margin-top:6px;">
        <div class="flex-row" style="gap:4px;">
          ${!ex.isTimed && !ex.isBand ? `<button type="button" class="og-btn og-btn-xs" data-add-warmup="${exIdx}" title="Ajouter une série d’échauffement ~50 %">+ Échauff.</button>` : ''}
          <button type="button" class="og-btn og-btn-xs" data-add-set="${exIdx}">+ Série</button>
          <button type="button" class="og-btn og-btn-xs og-btn-ghost" data-del-set="${exIdx}">- Série</button>
        </div>
        <button type="button" class="og-btn og-btn-xs" data-start-rest="${ex.restSec || 90}">
          Chrono ${escapeHtml(restStr)}
        </button>
      </div>
    `;

    const isRunningTimed = activeTimedSet && activeTimedSet.exIdx === exIdx;
    if (inGroup) {
      return `<div class="block-exo-item" data-exo-idx="${exIdx}">${innerHtml}</div>`;
    }
    return `<article class="og-card ${ex.priority === 'Option' ? 'is-option' : ''} ${isRunningTimed ? 'timed-running' : ''}" data-exo-idx="${exIdx}">${innerHtml}</article>`;
  }

  function renderActiveWorkout() {
    if (!activeWorkout) return;
    const isMaison = activeWorkout.planKey === 'M';
    const badgeEl = $('activePlanBadge');
    badgeEl.textContent = isMaison
      ? (activeWorkout.rushMode ? '⚡ MAISON RUSH' : '🏠 MAISON')
      : ('SÉANCE ' + activeWorkout.planKey);
    badgeEl.className = 'og-badge ' + (isMaison ? 'og-badge-maison' : 'og-badge-accent');

    const rushBtn = $('btnToggleRush');
    if (rushBtn) {
      rushBtn.classList.toggle('hidden', !isMaison);
      rushBtn.classList.toggle('og-btn-primary', Boolean(activeWorkout.rushMode));
      rushBtn.textContent = activeWorkout.rushMode ? '⚡ Rush ON' : '⚡ Rush';
    }
    updateTtsToggleButton();

    $('activePlanTitle').textContent = activeWorkout.name;
    $('activeWarmupText').textContent = activeWorkout.warmup || '';
    $('warmupCard').classList.toggle('hidden', Boolean(activeWorkout.warmupDone) || !activeWorkout.warmup);

    updateActiveProgressBar();

    const container = $('activeExercisesContainer');
    const groups = getActiveExerciseGroups();
    let html = '';
    let lastStage = '';

    groups.forEach((group) => {
      if (group.stage && group.stage !== lastStage) {
        lastStage = group.stage;
        html += `<div class="og-section-label">${escapeHtml(group.stage)}</div>`;
      }

      if (group.indices.length === 1) {
        const idx = group.indices[0];
        html += renderSingleExerciseMarkup(activeWorkout.exercises[idx], idx, false);
      } else {
        // Grouped Superset / Triset card (tour count based on working sets)
        const groupExos = group.indices.map((i) => activeWorkout.exercises[i]);
        const workSetsOf = (e) => e.sets.filter((s) => !s.warmup);
        const maxRounds = Math.max(1, ...groupExos.map((e) => workSetsOf(e).length));
        let completedRounds = 0;
        for (let r = 0; r < maxRounds; r++) {
          const roundDone = groupExos.every((e) => {
            if (e.skipped) return true;
            const ws = workSetsOf(e);
            return ws[r] ? ws[r].done : true;
          });
          if (roundDone) completedRounds++;
        }
        const restStr = formatRest(group.restSec);
        const firstIdx = group.indices[0];
        const isOpt = group.priority === 'Option';

        html += `
          <section class="block-group ${isOpt ? 'is-option' : ''}">
            <div class="block-group-head">
              <div class="flex-row flex-wrap" style="gap:6px;">
                <span class="og-badge og-badge-accent">${escapeHtml(group.block)}</span>
                <span class="og-badge tabular">Tour ${Math.min(completedRounds + 1, maxRounds)} / ${maxRounds}</span>
                <span class="og-label-sm">Repos ${escapeHtml(restStr)} fin de tour</span>
              </div>
              <button type="button" class="og-btn og-btn-xs og-btn-ghost" data-defer-group="${firstIdx}:${group.indices.length}" title="Machine prise : déplacer le bloc plus bas">↓ Plus tard</button>
            </div>
            ${group.indices.map((idx) => renderSingleExerciseMarkup(activeWorkout.exercises[idx], idx, true)).join('')}
          </section>
        `;
      }
    });

    container.innerHTML = html;
  }

  function updateActiveProgressBar() {
    if (!activeWorkout) return;
    let total = 0;
    let done = 0;
    let tonnage = 0;
    activeWorkout.exercises.forEach((ex) => {
      if (ex.skipped) return;
      const isOptional = ex.priority === 'Option';
      ex.sets.forEach((s) => {
        if (s.warmup) return;
        if (!isOptional || s.done) total++;
        if (s.done) {
          done++;
          tonnage += getSetTonnage({ weight_kg: s.weight_kg, reps: s.reps, is_warmup: 0 }, ex);
        }
      });
    });
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    $('activeProgressLabel').textContent = `${done} / ${total} séries validées`;
    $('activeTonnageLabel').textContent = `${Math.round(tonnage).toLocaleString('fr-FR')} kg`;
    $('activeProgressFill').style.width = pct + '%';
  }

  function startWorkoutClock() {
    clearInterval(workoutClockInterval);
    const tick = () => {
      if (!activeWorkout) return;
      const elapsed = Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000);
      $('activeClock').textContent = formatDuration(elapsed);
    };
    tick();
    workoutClockInterval = setInterval(tick, 1000);
  }

  /* Timestamp-based Lock-Screen-Proof Rest Timer */
  function startRestTimer(seconds) {
    clearInterval(restTimerInterval);
    const sec = Math.max(0, Math.round(seconds || 90));
    if (sec <= 0) {
      stopRestTimer();
      return;
    }
    restEndTime = Date.now() + sec * 1000;
    if (activeWorkout) {
      activeWorkout.restEndTime = restEndTime;
      saveActiveWorkout();
    }
    tickRestTimer();
    restTimerInterval = setInterval(tickRestTimer, 250);
  }

  function stopRestTimer() {
    clearInterval(restTimerInterval);
    restTimerInterval = null;
    restEndTime = 0;
    restSecondsLeft = 0;
    if (activeWorkout) {
      activeWorkout.restEndTime = 0;
      saveActiveWorkout();
    }
    renderRestTimer();
  }

  function tickRestTimer() {
    if (!restEndTime) {
      restSecondsLeft = 0;
      renderRestTimer();
      return;
    }
    const remaining = Math.ceil((restEndTime - Date.now()) / 1000);
    if (remaining <= 0) {
      clearInterval(restTimerInterval);
      restTimerInterval = null;
      restEndTime = 0;
      restSecondsLeft = 0;
      if (activeWorkout) {
        activeWorkout.restEndTime = 0;
        saveActiveWorkout();
      }
      renderRestTimer();
      playTimerDoneFeedback();
      showToast('Repos terminé ! Série suivante.');
    } else {
      if (remaining !== restSecondsLeft) {
        restSecondsLeft = remaining;
        renderRestTimer();
      }
    }
  }

  function renderRestTimer() {
    const clock = $('restClockDisplay');
    const skipBtn = $('btnRestSkip');
    if (restSecondsLeft > 0) {
      clock.textContent = formatDuration(restSecondsLeft);
      clock.classList.remove('idle');
      skipBtn.classList.remove('hidden');
    } else {
      clock.textContent = 'Repos prêt';
      clock.classList.add('idle');
      skipBtn.classList.add('hidden');
    }
  }

  /* Smart Superset / Triset Rest Trigger */
  function handlePostSetChecked(exIdx, sIdx) {
    if (!activeWorkout) return;
    const ex = activeWorkout.exercises[exIdx];
    const setObj = ex?.sets[sIdx];
    if (!ex || !setObj) return;

    if (setObj.warmup) {
      startRestTimer(45);
      showToast('Échauffement validé • Repos court 45s');
      return;
    }

    const groups = getActiveExerciseGroups();
    const grp = groups.find((g) => g.indices.includes(exIdx));

    if (grp && grp.indices.length > 1) {
      const workIndex = ex.sets.slice(0, sIdx + 1).filter((s) => !s.warmup).length - 1;
      const allDoneInRound = grp.indices.every((idx) => {
        const gEx = activeWorkout.exercises[idx];
        if (gEx.skipped) return true;
        const ws = gEx.sets.filter((s) => !s.warmup);
        return ws[workIndex] ? ws[workIndex].done : true;
      });

      if (allDoneInRound) {
        if (ex.restSec > 0) startRestTimer(ex.restSec);
        showToast(`Tour ${workIndex + 1} terminé • Repos ${formatRest(ex.restSec)}`);
      } else {
        const nextIdx = grp.indices.find((idx) => {
          const gEx = activeWorkout.exercises[idx];
          if (gEx.skipped) return false;
          const ws = gEx.sets.filter((s) => !s.warmup);
          return ws[workIndex] && !ws[workIndex].done;
        });
        if (nextIdx !== undefined) {
          showToast(`Enchaîne → ${activeWorkout.exercises[nextIdx].name}`);
        }
      }
    } else if (ex.restSec > 0) {
      startRestTimer(ex.restSec);
    }
  }

  /* Built-in Timed Exercise Runner with Multi-Phase, Auto-Chain, Audio Signals & TTS */
  function getNextChainInfo(exIdx, sIdx) {
    if (!activeWorkout) return { type: 'none' };
    const ex = activeWorkout.exercises[exIdx];
    const groups = getActiveExerciseGroups();
    const grp = groups.find((g) => g.indices.includes(exIdx));
    const inSuperset = Boolean(grp && grp.indices.length > 1);

    // 1. Next unchecked working set in the same solo timed exercise (e.g. Chaise contre le mur S1 -> S2)
    if (ex && !inSuperset) {
      for (let i = sIdx + 1; i < ex.sets.length; i++) {
        if (!ex.sets[i].done && !ex.sets[i].warmup) {
          return {
            type: 'same-exo-set',
            exIdx,
            sIdx: i,
            ex,
            restSec: Math.max(5, Number(ex.restSec) || 30)
          };
        }
      }
    }

    // 2. Next non-skipped exercise with an unchecked working set
    for (let i = exIdx + 1; i < activeWorkout.exercises.length; i++) {
      const nextEx = activeWorkout.exercises[i];
      if (!nextEx || nextEx.skipped) continue;
      const nextSIdx = nextEx.sets.findIndex((st) => !st.done && !st.warmup);
      if (nextSIdx !== -1) {
        return {
          type: nextEx.isTimed ? 'next-timed-exo' : 'next-manual-exo',
          exIdx: i,
          sIdx: nextSIdx,
          ex: nextEx
        };
      }
    }

    return { type: 'workout-done' };
  }

  function buildTimedSteps(ex, sIdx, durationSec, options = {}) {
    const steps = [];
    const spokenName = cleanSpeechName(ex.name);
    const shortSupport = ex.note ? ex.note.split('·')[0].trim() : '';

    // Initial prep / rest / transition step
    if (options.autoChain === 'same-exo-rest') {
      const rSec = Math.max(5, Number(options.restSec) || Number(ex.restSec) || 30);
      steps.push({
        kind: 'rest',
        badge: 'REPOS',
        sub: `Repos ${rSec} s avant série ${sIdx + 1}/${ex.sets.length} — ${ex.name}`,
        sec: rSec,
        speech: `Terminé ! Repos ${rSec} secondes. Prochaine série : ${spokenName}.`,
        sound: 'complete'
      });
    } else if (options.autoChain === 'next-exo') {
      const tSec = Number(options.transitionSec) || 8;
      steps.push({
        kind: 'transition',
        badge: 'SUIVANT',
        sub: `Mise en place : ${ex.name}${shortSupport ? ' (' + shortSupport + ')' : ''}`,
        sec: tSec,
        speech: `Terminé ! Prochain exercice : ${spokenName}. En place !`,
        sound: 'complete'
      });
    } else {
      steps.push({
        kind: 'prep',
        badge: 'PRÊT',
        sub: `Mettez-vous en position${shortSupport ? ' — ' + shortSupport : ''}...`,
        sec: 3,
        speech: `${spokenName}. En position !`,
        sound: 'prep'
      });
    }

    // Multi-phase exercise (e.g. Chevalier servant en 3 temps: 30s neutre + 30s rétro + 10s anté/rétro)
    if (Array.isArray(ex.phases) && ex.phases.length > 0) {
      const totalSides = ex.perSide ? 2 : 1;
      for (let side = 1; side <= totalSides; side++) {
        if (side === 2) {
          steps.push({
            kind: 'switch',
            badge: 'CHANGER',
            sub: 'Changez de jambe, mettez-vous en place...',
            sec: 6,
            speech: 'Changez de jambe !',
            sound: 'switch'
          });
        }
        ex.phases.forEach((p, pIdx) => {
          const pSec = Math.max(3, Number(p.sec) || 15);
          const sidePrefix = totalSides > 1 ? `JAMBE ${side} · ` : '';
          const spokenSide = totalSides > 1 && pIdx === 0 ? `Jambe ${side}, ` : '';
          steps.push({
            kind: 'hold',
            badge: `${sidePrefix}${String(p.label || 'PHASE').toUpperCase()}`,
            sub: p.cue || p.label || ex.cue || '',
            sec: pSec,
            speech: `${pIdx === 0 && side === 1 ? 'C’est parti ! ' : ''}${spokenSide}${p.label}, ${pSec} secondes.`,
            sound: pIdx === 0 ? 'go' : 'switch'
          });
        });
      }
      return steps;
    }

    // Standard perSide timed hold
    if (ex.perSide) {
      steps.push({
        kind: 'hold',
        badge: 'CÔTÉ 1',
        sub: ex.cue || 'Alignement et respiration fluide',
        sec: durationSec,
        speech: `C’est parti ! Côté 1, ${durationSec} secondes.`,
        sound: 'go'
      });
      steps.push({
        kind: 'switch',
        badge: 'CHANGER',
        sub: 'Passez sur l’autre côté...',
        sec: 5,
        speech: 'Changez de côté !',
        sound: 'switch'
      });
      steps.push({
        kind: 'hold',
        badge: 'CÔTÉ 2',
        sub: ex.cue || 'Dernier côté, tenez bon !',
        sec: durationSec,
        speech: `Côté 2, c’est parti ! ${durationSec} secondes.`,
        sound: 'go'
      });
      return steps;
    }

    // Single timed hold
    steps.push({
      kind: 'hold',
      badge: 'EN COURS',
      sub: ex.cue || 'Respiration fluide et contrôle',
      sec: durationSec,
      speech: `C’est parti ! ${durationSec} secondes.`,
      sound: 'go'
    });
    return steps;
  }

  function triggerStepFeedback(step) {
    if (!step) return;
    if (step.sound === 'complete') playExerciseCompleteChime();
    else if (step.sound === 'go') playGoBeep();
    else if (step.sound === 'switch') playPhaseSwitchBeep();
    else playShortCueBeep(520);
    if (step.speech) speakText(step.speech);
  }

  function startTimedSet(exIdx, sIdx, options = {}) {
    if (!activeWorkout) return;
    const ex = activeWorkout.exercises[exIdx];
    const s = ex?.sets[sIdx];
    if (!ex || !s) return;

    unlockAudioAndSpeech();
    stopRestTimer();
    clearInterval(timedInterval);

    const durationSec = Math.max(5, parseInt(s.reps, 10) || ex.repMin || 30);
    const steps = buildTimedSteps(ex, sIdx, durationSec, options);
    const firstStep = steps[0];
    const now = Date.now();

    activeTimedSet = {
      exIdx,
      sIdx,
      name: ex.name,
      totalSets: ex.sets.filter((st) => !st.warmup).length,
      steps,
      stepIndex: 0,
      phaseStartTime: now,
      phaseEndTime: now + firstStep.sec * 1000,
      paused: false,
      pausedRemainingMs: 0,
      lastTickSec: null
    };

    const banner = $('timedBanner');
    banner.classList.remove('hidden', 'is-paused');
    const pauseBtn = $('btnTimedPause');
    if (pauseBtn) pauseBtn.textContent = '⏸ Pause';

    triggerStepFeedback(firstStep);
    renderActiveWorkout();
    if (options.autoChain === 'next-exo') {
      const cardEl = document.querySelector(`[data-exo-idx="${exIdx}"]`);
      if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    tickTimedSet();
    timedInterval = setInterval(tickTimedSet, 150);
  }

  function toggleTimedPause() {
    if (!activeTimedSet) return;
    const t = activeTimedSet;
    const banner = $('timedBanner');
    const pauseBtn = $('btnTimedPause');
    if (!t.paused) {
      t.paused = true;
      t.pausedRemainingMs = Math.max(500, t.phaseEndTime - Date.now());
      banner.classList.add('is-paused');
      if (pauseBtn) pauseBtn.textContent = '▶ Reprendre';
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
    } else {
      const now = Date.now();
      const step = t.steps[t.stepIndex];
      t.paused = false;
      t.phaseEndTime = now + t.pausedRemainingMs;
      t.phaseStartTime = t.phaseEndTime - (step ? step.sec * 1000 : t.pausedRemainingMs);
      t.pausedRemainingMs = 0;
      banner.classList.remove('is-paused');
      if (pauseBtn) pauseBtn.textContent = '⏸ Pause';
      playShortCueBeep(660);
      tickTimedSet();
    }
  }

  function advanceTimedPhase() {
    if (!activeTimedSet) return;
    const t = activeTimedSet;
    const now = Date.now();

    if (t.stepIndex + 1 < t.steps.length) {
      t.stepIndex++;
      const nextStep = t.steps[t.stepIndex];
      t.paused = false;
      t.pausedRemainingMs = 0;
      t.lastTickSec = null;
      t.phaseStartTime = now;
      t.phaseEndTime = now + nextStep.sec * 1000;
      $('timedBanner').classList.remove('is-paused');
      const pauseBtn = $('btnTimedPause');
      if (pauseBtn) pauseBtn.textContent = '⏸ Pause';
      triggerStepFeedback(nextStep);
      tickTimedSet();
      return;
    }

    // Current timed set completed! Mark done and decide auto-chain vs stop
    const { exIdx, sIdx } = t;
    const ex = activeWorkout?.exercises[exIdx];
    const s = ex?.sets[sIdx];
    if (s) {
      s.done = true;
      s.completed_at = new Date().toISOString();
      if (isExerciseCompleted(ex)) ex.forceExpanded = false;
      saveActiveWorkout();
    }

    const next = getNextChainInfo(exIdx, sIdx);

    if (next.type === 'same-exo-set') {
      startTimedSet(next.exIdx, next.sIdx, { autoChain: 'same-exo-rest', restSec: next.restSec });
      return;
    }

    if (next.type === 'next-timed-exo') {
      startTimedSet(next.exIdx, next.sIdx, { autoChain: 'next-exo', transitionSec: 8 });
      return;
    }

    // End of timed chain
    stopTimedSet(false);
    renderActiveWorkout();
    playExerciseCompleteChime();

    if (next.type === 'next-manual-exo' && next.ex) {
      const nextSpoken = cleanSpeechName(next.ex.name);
      speakText(`Terminé ! Prochain exercice : ${nextSpoken}.`);
      showToast(`✓ ${ex?.name || 'Terminé'} • Suite → ${next.ex.name}`);
      handlePostSetChecked(exIdx, sIdx);
      const nextCard = document.querySelector(`[data-exo-idx="${next.exIdx}"]`);
      if (nextCard) nextCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (next.type === 'workout-done') {
      speakText('Séance terminée, bravo !');
      showToast('Séance terminée ! Touchez Terminer pour enregistrer.');
    } else {
      speakText('Terminé !');
      handlePostSetChecked(exIdx, sIdx);
    }
  }

  function tickTimedSet() {
    if (!activeTimedSet) return;
    const t = activeTimedSet;
    if (t.paused) return;

    const now = Date.now();
    const remainingMs = t.phaseEndTime - now;

    if (remainingMs <= 0) {
      advanceTimedPhase();
      return;
    }

    const step = t.steps[t.stepIndex];
    const totalMs = Math.max(1000, t.phaseEndTime - t.phaseStartTime);
    const pct = Math.min(100, Math.max(0, Math.round(((totalMs - remainingMs) / totalMs) * 100)));
    const secLeft = Math.ceil(remainingMs / 1000);

    // 3-2-1 audio countdown ticks (once per second)
    if (secLeft <= 3 && secLeft >= 1 && t.lastTickSec !== secLeft) {
      t.lastTickSec = secLeft;
      playCountdownTick();
    }

    const banner = $('timedBanner');
    const isTrans = step.kind === 'prep' || step.kind === 'transition' || step.kind === 'rest' || step.kind === 'switch';
    banner.classList.toggle('is-transition', isTrans);

    $('timedPhaseBadge').textContent = step.badge || 'EN COURS';
    $('timedExoName').textContent = t.totalSets > 1
      ? `${t.name} (S${t.sIdx + 1}/${t.totalSets})`
      : t.name;
    $('timedSubLabel').textContent = step.sub || '';
    $('timedClockDisplay').textContent = secLeft >= 60 ? formatDuration(secLeft) : String(secLeft).padStart(2, '0');
    $('timedProgressFill').style.width = pct + '%';

    // Show next-up auto-chain preview
    const nextEl = $('timedNextLabel');
    if (nextEl) {
      const nextInfo = getNextChainInfo(t.exIdx, t.sIdx);
      let nextTxt = '';
      if (nextInfo.type === 'same-exo-set') {
        nextTxt = `🔁 Suite auto : Série ${nextInfo.sIdx + 1}/${t.totalSets} (repos ${nextInfo.restSec}s)`;
      } else if (nextInfo.type === 'next-timed-exo') {
        nextTxt = `🔁 Suite auto : ${nextInfo.ex.name}`;
      } else if (nextInfo.type === 'next-manual-exo') {
        nextTxt = `⏭ Ensuite : ${nextInfo.ex.name}`;
      } else if (nextInfo.type === 'workout-done') {
        nextTxt = '🏁 Dernier exercice de la séance';
      }
      nextEl.textContent = nextTxt;
      nextEl.classList.toggle('hidden', !nextTxt);
    }
  }

  function stopTimedSet(cancelSpeech = true) {
    clearInterval(timedInterval);
    timedInterval = null;
    activeTimedSet = null;
    const banner = $('timedBanner');
    if (banner) {
      banner.classList.add('hidden');
      banner.classList.remove('is-transition', 'is-paused');
    }
    if (cancelSpeech && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    document.querySelectorAll('.og-card.timed-running').forEach((el) => el.classList.remove('timed-running'));
  }

  function openFinishModal() {
    if (!activeWorkout) return;
    const durationSec = Math.max(60, Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000));
    let doneSets = 0;
    let tonnage = 0;
    activeWorkout.exercises.forEach((ex) => {
      ex.sets.forEach((s) => {
        if (s.done && !s.warmup) {
          doneSets++;
          tonnage += getSetTonnage({ weight_kg: s.weight_kg, reps: s.reps, is_warmup: 0 }, ex);
        }
      });
    });

    $('finishSummaryGrid').innerHTML = `
      <div class="kpi-tile"><div class="og-label-sm">Durée</div><div class="kpi-val">${formatMinutes(durationSec)}</div></div>
      <div class="kpi-tile"><div class="og-label-sm">Séries</div><div class="kpi-val">${doneSets}</div></div>
      <div class="kpi-tile"><div class="og-label-sm">Volume</div><div class="kpi-val">${Math.round(tonnage)} kg</div></div>
    `;

    finishModalState = { sauna: false };
    $('switchFinishSauna').classList.remove('on');
    $('finishNotesInput').value = '';
    $('modalFinish').classList.remove('hidden');
  }

  async function confirmFinishWorkout() {
    if (!activeWorkout) return;
    const endedAt = new Date().toISOString();
    const durationSeconds = Math.max(60, Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000));

    const setsToSave = [];
    activeWorkout.exercises.forEach((ex) => {
      let num = 1;
      ex.sets.forEach((s) => {
        if (!s.done) return;
        setsToSave.push({
          id: generateUid('set'),
          session_id: activeWorkout.id,
          exercise_id: ex.exerciseId,
          set_number: num++,
          weight_kg: parseFloat(s.weight_kg) || 0,
          reps: parseInt(s.reps, 10) || 0,
          is_failure: 0,
          is_warmup: s.warmup ? 1 : 0,
          created_at: toIsoUtc(s.completed_at, endedAt)
        });
      });
    });

    if (setsToSave.length === 0) {
      showToast('Validez au moins une série avant d’enregistrer.');
      return;
    }

    const didAnyOption = activeWorkout.exercises.some(
      (ex) => ex.priority === 'Option' && ex.sets.some((s) => s.done && !s.warmup)
    );
    const metaPayload = {
      plan: activeWorkout.planKey,
      sauna: finishModalState.sauna,
      options: didAnyOption,
      text: $('finishNotesInput').value.trim()
    };

    const newSession = {
      id: activeWorkout.id,
      name: activeWorkout.name,
      started_at: toIsoUtc(activeWorkout.started_at),
      ended_at: endedAt,
      duration_seconds: durationSeconds,
      notes: JSON.stringify(metaPayload),
      created_at: endedAt
    };

    // Persist modified machine notes back into plans (including variants)
    let planChanged = false;
    activeWorkout.exercises.forEach((wEx) => {
      const planList = plans[activeWorkout.planKey]?.exercises || [];
      const pEx = planList.find((e) => e.id === (wEx.planExerciseId || wEx.exerciseId))
        || planList.find((e) => Array.isArray(e.variants) && e.variants.some((v) => v.id === wEx.exerciseId));
      if (!pEx) return;
      if (Array.isArray(pEx.variants)) {
        const pv = pEx.variants.find((v) => v.id === wEx.exerciseId);
        if (pv && pv.note !== wEx.note) {
          pv.note = wEx.note;
          planChanged = true;
        }
      }
      if (pEx.id === wEx.exerciseId && pEx.note !== wEx.note) {
        pEx.note = wEx.note;
        planChanged = true;
      }
    });

    sessions.unshift(newSession);
    allSets.push(...setsToSave);
    activeWorkout = null;
    saveActiveWorkout();
    clearInterval(workoutClockInterval);
    stopRestTimer();
    stopTimedSet();
    releaseWakeLock();
    saveLocalCache();

    $('modalFinish').classList.add('hidden');
    switchTab('stats');

    const ok = await pushSessionToCloud(newSession, setsToSave);
    if (planChanged) await pushPlanConfigToCloud();
    showToast(ok ? 'Séance enregistrée et synchronisée D1' : 'Séance enregistrée localement');
  }

  /* ═══════════════════════════════════════════════
     8. RENDER : PROGRAMME EDITOR (PLAN A / B)
     ═══════════════════════════════════════════════ */
  function renderPlanView() {
    document.querySelectorAll('[data-plan-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.planTab === currentPlanTab);
    });

    const plan = plans[currentPlanTab];
    if (!plan) return;

    $('planMetaCard').innerHTML = `
      <div class="og-label-sm">Échauffement (${escapeHtml(plan.shortName)})</div>
      <p class="og-muted" style="margin:4px 0 0;font-size:12.5px;">${escapeHtml(plan.warmup)}</p>
    `;

    const list = $('planExercisesList');
    if (!plan.exercises.length) {
      list.innerHTML = `<div class="og-card"><p class="og-muted">Aucun exercice dans cette séance.</p></div>`;
      return;
    }

    list.innerHTML = plan.exercises.map((ex, idx) => `
      <article class="og-card">
        <div class="flex-between" style="align-items:flex-start;">
          <div style="min-width:0;">
            <div class="flex-row flex-wrap" style="gap:5px;margin-bottom:4px;">
              <span class="og-badge og-badge-accent">${escapeHtml(ex.block || 'BLOC')}</span>
              <span class="og-badge chain-${escapeHtml(ex.chain)}">${escapeHtml(CHAIN_LABELS[ex.chain] || ex.chain)}</span>
              <span class="og-badge">${escapeHtml(ex.priority)}</span>
              ${ex.isAssisted ? '<span class="og-badge">Contrepoids</span>' : ''}
              ${ex.isBand ? '<span class="og-badge">Élastique</span>' : ''}
              ${Array.isArray(ex.variants) && ex.variants.length > 1 ? `<span class="og-badge">${ex.variants.length} variantes</span>` : ''}
            </div>
            <div style="font-size:15px;font-weight:700;">${escapeHtml(ex.name)}</div>
            <div class="og-label-sm" style="margin-top:3px;">
              ${escapeHtml(formatTargetRange(ex))} • Repos ${escapeHtml(formatRest(ex.restSec))} • ${escapeHtml(ex.note || 'Sans note')}
            </div>
          </div>
          <div class="flex-row" style="gap:4px;flex-shrink:0;">
            <button type="button" class="og-btn og-btn-xs" data-move-exo="${idx}:-1" ${idx === 0 ? 'disabled' : ''} title="Monter">↑</button>
            <button type="button" class="og-btn og-btn-xs" data-move-exo="${idx}:1" ${idx === plan.exercises.length - 1 ? 'disabled' : ''} title="Descendre">↓</button>
          </div>
        </div>
        <div class="flex-row" style="margin-top:10px;justify-content:flex-end;">
          <button type="button" class="og-btn og-btn-xs" data-edit-exo="${idx}">Modifier</button>
          <button type="button" class="og-btn og-btn-xs og-btn-danger" data-delete-exo="${idx}">Supprimer</button>
        </div>
      </article>
    `).join('');
  }

  function getLibraryCatalog() {
    const map = new Map();
    PRESET_EXERCISE_LIBRARY.forEach((p) => map.set(p.id, { ...p, source: 'Bibliothèque' }));
    ['A', 'B', 'M'].forEach((pKey) => {
      const srcLabel = pKey === 'M' ? 'Maison' : `Séance ${pKey}`;
      (plans[pKey]?.exercises || []).forEach((ex) => {
        if (Array.isArray(ex.variants) && ex.variants.length > 0) {
          ex.variants.forEach((v) => {
            if (!map.has(v.id)) {
              map.set(v.id, { ...ex, id: v.id, name: v.name, note: v.note ?? ex.note, source: srcLabel });
            }
          });
        } else if (!map.has(ex.id)) {
          map.set(ex.id, { ...ex, source: srcLabel });
        }
      });
    });
    return Array.from(map.values());
  }

  function populatePresetSelect(selectEl, placeholderText) {
    if (!selectEl) return;
    const catalog = getLibraryCatalog();
    const libItems = catalog.filter((c) => c.source === 'Bibliothèque');
    const planItems = catalog.filter((c) => c.source !== 'Bibliothèque');
    selectEl.innerHTML = `
      <option value="">${escapeHtml(placeholderText)}</option>
      <optgroup label="Bibliothèque d’exercices">
        ${libItems.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}
      </optgroup>
      <optgroup label="Exercices du programme A / B / Maison">
        ${planItems.map((c) => `<option value="${escapeHtml(c.id)}">[${escapeHtml(c.source)}] ${escapeHtml(c.name)}</option>`).join('')}
      </optgroup>
    `;
  }

  function renderEditVariantsList() {
    const wrap = $('editExoVariantsList');
    if (!wrap) return;
    if (!editingVariants.length) {
      wrap.innerHTML = `<div class="og-label-sm">Aucune variante (un seul suivi de charge pour cet exercice).</div>`;
      return;
    }
    wrap.innerHTML = editingVariants.map((v, idx) => `
      <div class="variant-edit-row" data-var-idx="${idx}">
        <input type="text" class="og-input" data-var-field="label" value="${escapeHtml(v.label || '')}" placeholder="Bouton (ex: Flat)" style="font-size:12px;padding:6px 8px;">
        <input type="text" class="og-input" data-var-field="name" value="${escapeHtml(v.name || '')}" placeholder="Nom complet" style="font-size:12px;padding:6px 8px;">
        <button type="button" class="og-btn og-btn-xs og-btn-danger" data-remove-variant="${idx}" ${idx === 0 ? 'disabled title="Variante principale"' : 'title="Supprimer"'}>×</button>
        <input type="text" class="og-input variant-edit-note" data-var-field="note" value="${escapeHtml(v.note || '')}" placeholder="Réglage machine (ex: Siège : 3)" style="font-size:12px;padding:5px 8px;">
      </div>
    `).join('');
  }

  function openEditExoModal(indexOrNull) {
    const isNew = indexOrNull === null || indexOrNull === undefined;
    const plan = plans[currentPlanTab];
    const ex = isNew
      ? {
          id: generateUid(currentPlanTab.toLowerCase() + '_exo'),
          name: '',
          block: 'BLOC',
          stage: 'ÉTAPE 1 — SALLE MACHINES',
          priority: 'Socle',
          chain: 'poussee',
          sets: 3, repMin: 10, repMax: 12, restSec: 90,
          isAssisted: false, isTimed: false, perSide: false, isBand: false,
          cue: '', note: '',
          variants: null
        }
      : plan.exercises[indexOrNull];

    $('editExoPresetGroup').classList.toggle('hidden', !isNew);
    if (isNew) populatePresetSelect($('editExoPreset'), '— Choisir un exercice ou saisir librement —');

    $('modalEditExoTitle').textContent = isNew ? `Ajouter à ${plan.shortName}` : `Modifier — ${ex.name}`;
    $('editExoId').value = isNew ? '__NEW__' + ex.id : ex.id;
    $('editExoPlan').value = currentPlanTab;
    $('editExoName').value = ex.name;
    $('editExoBlock').value = ex.block || '';
    $('editExoPriority').value = ex.priority || 'Socle';
    $('editExoStage').value = ex.stage || '';
    $('editExoChain').value = ex.chain || 'poussee';
    $('editExoSets').value = ex.sets || 3;
    $('editExoRepMin').value = ex.repMin || 10;
    $('editExoRepMax').value = ex.repMax || 12;
    $('editExoRest').value = ex.restSec ?? 90;
    $('editExoAssisted').checked = Boolean(ex.isAssisted);
    $('editExoTimed').checked = Boolean(ex.isTimed);
    $('editExoPerSide').checked = Boolean(ex.perSide);
    $('editExoBand').checked = Boolean(ex.isBand);
    $('editExoCue').value = ex.cue || '';
    $('editExoNote').value = ex.note || '';

    editingVariants = Array.isArray(ex.variants) && ex.variants.length > 0
      ? JSON.parse(JSON.stringify(ex.variants))
      : [];
    renderEditVariantsList();

    $('modalEditExo').classList.remove('hidden');
  }

  function openAdHocModal() {
    if (!activeWorkout) return;
    populatePresetSelect($('adHocPreset'), '— Saisie libre ou choisir un exercice —');
    $('adHocName').value = '';
    $('adHocChain').value = 'bras';
    $('adHocRest').value = 60;
    $('adHocSets').value = 3;
    $('adHocRepMin').value = 10;
    $('adHocRepMax').value = 12;
    $('modalAddAdHoc').classList.remove('hidden');
  }

  /* ═══════════════════════════════════════════════
     9. RENDER : STATISTICS (WEEK / MONTH / YEAR / ALL)
     ═══════════════════════════════════════════════ */
  function renderStatsView() {
    document.querySelectorAll('#statsPeriodBar .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.period === statsPeriod);
    });

    const cutoff = getPeriodCutoff(statsPeriod);
    const filteredSessions = sessions.filter((s) => {
      if (!cutoff) return true;
      return new Date(s.started_at) >= cutoff;
    });

    const periodLabels = {
      week: 'Semaine en cours (depuis lundi)',
      month: 'Mois en cours',
      year: 'Année en cours',
      all: 'Tout l’historique'
    };
    $('statsPeriodCaption').textContent = periodLabels[statsPeriod] || '';

    const filteredIds = new Set(filteredSessions.map((s) => s.id));
    const filteredSets = allSets.filter((st) => filteredIds.has(st.session_id) && !st.is_warmup);

    let countA = 0, countB = 0, countM = 0, saunaCount = 0, totalDuration = 0, totalVolume = 0;
    const chainSets = { poussee: 0, tirage: 0, jambes: 0, bras: 0, epaules: 0, gainage: 0 };

    filteredSessions.forEach((s) => {
      const meta = parseSessionMeta(s);
      if (meta.plan === 'A') countA++;
      else if (meta.plan === 'B') countB++;
      else if (meta.plan === 'M') countM++;
      if (meta.sauna) saunaCount++;
      totalDuration += Number(s.duration_seconds) || 0;
    });

    filteredSets.forEach((st) => {
      const ex = findPlanExercise(st.exercise_id);
      totalVolume += getSetTonnage(st, ex);
      const c = ex?.chain || 'poussee';
      if (chainSets[c] !== undefined) chainSets[c]++;
    });

    const avgMin = filteredSessions.length ? Math.round(totalDuration / filteredSessions.length / 60) : 0;
    const volStr = totalVolume >= 1000
      ? (totalVolume / 1000).toFixed(1).replace('.', ',') + ' t'
      : Math.round(totalVolume) + ' kg';

    $('statsKpiGrid').innerHTML = `
      <div class="kpi-tile">
        <div class="og-label-sm">Séances</div>
        <div class="kpi-val">${filteredSessions.length}</div>
        <div class="kpi-sub">${countA} A • ${countB} B • ${countM} Maison${saunaCount ? ` • ${saunaCount} sauna` : ''}</div>
      </div>
      <div class="kpi-tile">
        <div class="og-label-sm">Tonnage cumulé</div>
        <div class="kpi-val">${volStr}</div>
        <div class="kpi-sub">${filteredSets.length} séries validées</div>
      </div>
      <div class="kpi-tile">
        <div class="og-label-sm">Durée moyenne</div>
        <div class="kpi-val">${avgMin} min</div>
        <div class="kpi-sub">Total : ${Math.round(totalDuration / 60)} min</div>
      </div>
      <div class="kpi-tile">
        <div class="og-label-sm">Volume total temps</div>
        <div class="kpi-val">${(totalDuration / 3600).toFixed(1).replace('.', ',')} h</div>
        <div class="kpi-sub">Sous tension &amp; repos</div>
      </div>
    `;

    // Pull / Push Ratio & Chain Bars
    const pull = chainSets.tirage;
    const push = chainSets.poussee;
    const ratio = push > 0 ? (pull / push).toFixed(2).replace('.', ',') : (pull > 0 ? '∞' : '—');
    const ratioBadge = $('pullPushBadge');
    ratioBadge.textContent = `Ratio Tirage/Poussée : ${ratio}`;
    ratioBadge.className = 'og-badge ' + (push > 0 && pull / push >= 1.2 ? 'og-badge-ok' : 'og-badge-warn');

    const maxChain = Math.max(1, ...Object.values(chainSets));
    $('statsChainBars').innerHTML = Object.keys(CHAIN_LABELS).map((c) => {
      const val = chainSets[c] || 0;
      const pct = Math.round((val / maxChain) * 100);
      return `
        <div class="sbar-row">
          <div class="sbar-l">${escapeHtml(CHAIN_LABELS[c])}</div>
          <div class="sbar-t"><div class="sbar-f" style="width:${pct}%;"></div></div>
          <div class="sbar-v">${val} sér.</div>
        </div>
      `;
    }).join('');

    // Exercise Progression Selector & Chart (deduplicated across A/B aliases)
    const allExos = getAllConfiguredExercises({ deduplicateAliases: true });
    const select = $('statsExoSelect');
    if (!allExos.some((e) => e.id === selectedStatsExoId) && allExos.length) {
      selectedStatsExoId = allExos[0].id;
    }
    select.innerHTML = allExos.map((e) =>
      `<option value="${escapeHtml(e.id)}" ${e.id === selectedStatsExoId ? 'selected' : ''}>[${escapeHtml(e.plan || '?')}] ${escapeHtml(e.name)}</option>`
    ).join('');

    renderExerciseProgression(selectedStatsExoId);
    renderPrSummaryTable(allExos);
    renderHeatmap();
  }

  function renderSelectedChartPointInfo(ex, points) {
    const box = $('statsChartPointInfo');
    if (!box) return;
    if (!points.length || selectedChartPointIdx === null || !points[selectedChartPointIdx]) {
      box.classList.add('hidden');
      return;
    }
    const p = points[selectedChartPointIdx];
    const setsDetail = p.rawSets.map((s) => {
      if (ex.isTimed) {
        const w = Number(s.weight_kg) || 0;
        return ex.hasWeight && w > 0 ? `${w}kg×${s.reps}s` : `${s.reps}s`;
      }
      if (ex.isBand) return `${formatBandLabel(s.weight_kg)}×${s.reps}`;
      return `${s.weight_kg}×${s.reps}`;
    }).join(' · ');
    const metricDisplay = ex.isBand ? formatBandLabel(p.metric, true) : `${p.metric} ${p.unit}`;
    const extraInfo = ex.isTimed
      ? `Max : ${p.maxReps}s${ex.hasWeight && p.bestWeight > 0 ? ` • Charge max : ${p.bestWeight} kg` : ''}`
      : (ex.isBand
          ? `Élastique max : ${formatBandLabel(p.bestWeight, true)}`
          : (ex.isAssisted
              ? `Contrepoids min : ${p.minWeight} kg`
              : `1RM est. ${p.best1RM} kg • Vol. ${Math.round(p.volume).toLocaleString('fr-FR')} kg`));
    box.classList.remove('hidden');
    box.innerHTML = `
      <div>
        <strong>${escapeHtml(p.label)}</strong>
        <span style="color:var(--accent);font-weight:800;margin-left:6px;" class="tabular">${escapeHtml(metricDisplay)}</span>
      </div>
      <div class="og-label-sm mono tabular">${escapeHtml(setsDetail)} • ${escapeHtml(extraInfo)}</div>
    `;
  }

  function renderExerciseProgression(exerciseId) {
    const ex = findPlanExercise(exerciseId) || { id: exerciseId, name: exerciseId, isAssisted: false, isTimed: false };
    const hist = getExerciseSessionHistory(exerciseId);
    const advice = analyzeExerciseProgression(exerciseId, ex);

    const metricBar = $('statsMetricBar');
    if (metricBar) {
      const showMetricSwitch = !ex.isTimed && !ex.isAssisted && !ex.isBand;
      metricBar.classList.toggle('hidden', !showMetricSwitch);
      metricBar.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.metric === statsMetric);
      });
    }

    const adviceBox = $('statsExoAdvice');
    if (adviceBox) {
      const badgeCls = advice.badgeType === 'ok' ? 'og-badge-ok' : (advice.badgeType === 'warn' ? 'og-badge-warn' : 'og-badge-accent');
      const trendUnit = ex.isTimed ? 's/mois' : (ex.isBand ? 'pts/mois' : 'kg/mois');
      const trendText = advice.trendPerMonth !== null
        ? `Tendance : ${advice.trendPerMonth >= 0 ? '+' : ''}${String(advice.trendPerMonth).replace('.', ',')} ${trendUnit}`
        : 'Tendance : 2+ séances requises';
      adviceBox.innerHTML = `
        <div class="pulse-item">
          <div class="flex-between flex-wrap" style="gap:6px;">
            <span class="og-badge ${badgeCls}">${escapeHtml(advice.status)}</span>
            <span class="og-label-sm tabular">${escapeHtml(trendText)}</span>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:5px;">
            ${escapeHtml(advice.title ? advice.title + ' — ' + advice.reason : advice.reason)}
          </div>
        </div>
      `;
    }

    if (hist.length === 0) {
      lastChartPoints = [];
      selectedChartPointIdx = null;
      $('statsChartPointInfo')?.classList.add('hidden');
      $('statsExoKpis').innerHTML = `
        <div class="kpi-tile"><div class="og-label-sm">Départ</div><div class="kpi-val">—</div></div>
        <div class="kpi-tile"><div class="og-label-sm">Record</div><div class="kpi-val">—</div></div>
        <div class="kpi-tile"><div class="og-label-sm">Évolution</div><div class="kpi-val">—</div></div>
      `;
      $('statsExoChart').innerHTML = `<div class="og-muted" style="text-align:center;padding:24px 0;">Aucune séance enregistrée sur cet exercice pour le moment.</div>`;
      return;
    }

    const activeMetric = (ex.isTimed || ex.isAssisted || ex.isBand) ? 'weight' : statsMetric;
    const unit = ex.isTimed ? 's' : (ex.isBand ? 'niv.' : 'kg');

    const points = hist.map((entry) => {
      let bestWeight = 0;
      let minWeight = Infinity;
      let best1RM = 0;
      let maxReps = 0;
      let volume = 0;
      const sortedRaw = [...entry.sets].sort((a, b) => a.set_number - b.set_number);
      sortedRaw.forEach((s) => {
        const w = Number(s.weight_kg) || 0;
        const r = Number(s.reps) || 0;
        if (w > bestWeight) bestWeight = w;
        if (w < minWeight) minWeight = w;
        if (r > maxReps) maxReps = r;
        const rm = estimate1RM(w, r);
        if (rm > best1RM) best1RM = rm;
        volume += getSetTonnage(s, ex);
      });
      let metric = bestWeight;
      if (ex.isTimed) metric = maxReps;
      else if (ex.isAssisted) metric = minWeight === Infinity ? 0 : minWeight;
      else if (activeMetric === '1rm') metric = best1RM;
      else if (activeMetric === 'volume') metric = Math.round(volume);

      return {
        date: entry.session.started_at,
        label: formatDateFr(entry.session.started_at),
        metric,
        unit,
        bestWeight,
        minWeight: minWeight === Infinity ? 0 : minWeight,
        best1RM,
        maxReps,
        volume,
        rawSets: sortedRaw
      };
    });

    lastChartPoints = points;
    if (selectedChartPointIdx === null || selectedChartPointIdx >= points.length) {
      selectedChartPointIdx = points.length - 1;
    }

    const firstVal = points[0].metric;
    const recordVal = ex.isAssisted
      ? Math.min(...points.map((p) => p.metric))
      : Math.max(...points.map((p) => p.metric));
    const delta = ex.isAssisted ? (firstVal - recordVal) : (recordVal - firstVal);
    const deltaStr = ex.isBand
      ? (delta === 0 ? 'Stable' : `${delta > 0 ? '+' : ''}${Math.round(delta)} niv.`)
      : ((delta >= 0 ? '+' : '') + (Math.round(delta * 10) / 10) + ' ' + unit);
    const best1RMAll = Math.max(...points.map((p) => p.best1RM));
    const firstKpiStr = ex.isBand ? formatBandLabel(firstVal, true) : `${firstVal} ${unit}`;
    const recordKpiStr = ex.isBand ? formatBandLabel(recordVal, true) : `${recordVal} ${unit}`;

    $('statsExoKpis').innerHTML = `
      <div class="kpi-tile">
        <div class="og-label-sm">Départ</div>
        <div class="kpi-val">${escapeHtml(firstKpiStr)}</div>
      </div>
      <div class="kpi-tile">
        <div class="og-label-sm">${ex.isAssisted ? 'Meilleur (min)' : 'Record (PR)'}</div>
        <div class="kpi-val" style="color:var(--accent);">${escapeHtml(recordKpiStr)}</div>
      </div>
      <div class="kpi-tile">
        <div class="og-label-sm">Évolution</div>
        <div class="kpi-val" style="color:${delta >= 0 ? 'var(--ok)' : 'var(--danger)'};">${escapeHtml(deltaStr)}</div>
        ${!ex.isTimed && !ex.isAssisted && !ex.isBand ? `<div class="kpi-sub">1RM est. ${best1RMAll} kg</div>` : ''}
      </div>
    `;

    renderSelectedChartPointInfo(ex, points);

    // Interactive Pure SVG Line Chart
    const W = 560, H = 180, padL = ex.isBand ? 48 : 42, padR = 16, padT = 18, padB = 28;
    const vals = points.map((p) => p.metric);
    let minV = ex.isBand ? Math.min(1, ...vals) : Math.min(...vals);
    let maxV = ex.isBand ? 4 : Math.max(...vals);
    if (!ex.isBand) {
      if (minV === maxV) { minV = Math.max(0, minV - 5); maxV = maxV + 5; }
      else { const span = maxV - minV; minV = Math.max(0, minV - span * 0.15); maxV += span * 0.15; }
    }

    const xOf = (i) => points.length === 1
      ? (padL + (W - padL - padR) / 2)
      : padL + (i / (points.length - 1)) * (W - padL - padR);
    const yOf = (v) => H - padB - ((v - minV) / (maxV - minV)) * (H - padT - padB);

    const coords = points.map((p, i) => ({ x: xOf(i), y: yOf(p.metric), p }));
    const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const area = coords.length > 1
      ? `M ${coords[0].x.toFixed(1)},${H - padB} L ${coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' L ')} L ${coords[coords.length - 1].x.toFixed(1)},${H - padB} Z`
      : '';

    const gridLines = ex.isBand
      ? BAND_LEVELS.map((b) => {
          const y = yOf(b.level);
          return `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 3" />
            <text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--label)">${b.label}</text>
          `;
        }).join('')
      : [0, 0.5, 1].map((t) => {
          const val = minV + t * (maxV - minV);
          const y = yOf(val);
          return `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 3" />
            <text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--label)">${Math.round(val)}</text>
          `;
        }).join('');

    const dots = coords.map((c, idx) => {
      const isSel = idx === selectedChartPointIdx;
      return `
        ${isSel ? `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="8.5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />` : ''}
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isSel ? '5' : '4'}" fill="var(--accent)" stroke="var(--surface)" stroke-width="2" />
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="15" fill="transparent" class="chart-hit-dot" data-chart-pt="${idx}" />
        ${idx === 0 || idx === coords.length - 1 ? `<text x="${c.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="var(--label)">${escapeHtml(c.p.label)}</text>` : ''}
      `;
    }).join('');

    $('statsExoChart').innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
        ${gridLines}
        ${area ? `<path d="${area}" fill="var(--accent-soft)" />` : ''}
        ${coords.length > 1 ? `<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />` : ''}
        ${dots}
      </svg>
    `;
  }

  function renderPrSummaryTable(allExos) {
    const wrap = $('statsPrTableWrap');
    if (!wrap) return;
    const rows = allExos.map((ex) => {
      const hist = getExerciseSessionHistory(ex.id);
      const advice = analyzeExerciseProgression(ex.id, ex);
      const unit = ex.isTimed ? 's' : (ex.isBand ? 'niv.' : 'kg');
      if (!hist.length) {
        return { ex, start: null, record: null, delta: null, unit, advice };
      }
      const getVal = (entry) => {
        if (ex.isTimed) return Math.max(...entry.sets.map((s) => Number(s.reps) || 0));
        if (ex.isAssisted) return Math.min(...entry.sets.map((s) => Number(s.weight_kg) || 0));
        return Math.max(...entry.sets.map((s) => Number(s.weight_kg) || 0));
      };
      const vals = hist.map(getVal);
      const start = vals[0];
      const record = ex.isAssisted ? Math.min(...vals) : Math.max(...vals);
      const delta = Math.round((ex.isAssisted ? (start - record) : (record - start)) * 10) / 10;
      return { ex, start, record, delta, unit, advice };
    });

    wrap.innerHTML = `
      <table class="pr-table">
        <thead>
          <tr>
            <th>Exercice</th>
            <th class="num">Départ</th>
            <th class="num">Record</th>
            <th class="num">Δ</th>
            <th class="num">Statut</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((r) => {
            const isSel = r.ex.id === selectedStatsExoId;
            const deltaColor = r.delta === null ? 'var(--label)' : (r.delta > 0 ? 'var(--ok)' : (r.delta < 0 ? 'var(--danger)' : 'var(--text-muted)'));
            const badgeCls = r.advice.badgeType === 'ok' ? 'og-badge-ok' : (r.advice.badgeType === 'warn' ? 'og-badge-warn' : '');
            const startStr = r.start === null ? '—' : (r.ex.isBand ? formatBandLabel(r.start, true) : `${r.start} ${r.unit}`);
            const recordStr = r.record === null ? '—' : (r.ex.isBand ? formatBandLabel(r.record, true) : `${r.record} ${r.unit}`);
            const deltaStr = r.delta === null ? '—' : (r.ex.isBand ? (r.delta === 0 ? '0' : `${r.delta > 0 ? '+' : ''}${r.delta}`) : `${r.delta >= 0 ? '+' : ''}${r.delta}`);
            return `
              <tr class="pr-row ${isSel ? 'selected' : ''}" data-select-pr-exo="${escapeHtml(r.ex.id)}">
                <td>
                  <div style="font-weight:700;line-height:1.25;">${escapeHtml(r.ex.name)}</div>
                  <div class="og-label-sm">${escapeHtml(r.ex.plan || '')}</div>
                </td>
                <td class="num">${escapeHtml(startStr)}</td>
                <td class="num" style="font-weight:800;color:var(--accent);">${escapeHtml(recordStr)}</td>
                <td class="num" style="font-weight:700;color:${deltaColor};">${escapeHtml(deltaStr)}</td>
                <td class="num"><span class="og-badge ${badgeCls}" style="font-size:10px;padding:1px 6px;">${escapeHtml(r.advice.status)}</span></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  function renderHeatmap() {
    const dayTypeMap = new Map();
    sessions.forEach((s) => {
      const key = getLocalDateKey(s.started_at);
      if (!key) return;
      const meta = parseSessionMeta(s);
      dayTypeMap.set(key, meta.plan || 'other');
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayOfWeek = (today.getDay() + 6) % 7; // Mon=0..Sun=6
    const start = new Date(today);
    start.setDate(today.getDate() - dayOfWeek - 15 * 7);

    let colsHtml = '';
    for (let w = 0; w < 16; w++) {
      let cellsHtml = '';
      for (let d = 0; d < 7; d++) {
        const cur = new Date(start);
        cur.setDate(start.getDate() + w * 7 + d);
        const key = getLocalDateKey(cur);
        const type = dayTypeMap.get(key);
        const cls = type ? `type-${type}` : '';
        const typeLabel = type === 'M' ? 'Séance Maison' : (type ? `Séance ${type}` : '');
        cellsHtml += `<div class="heatmap-cell ${cls}" title="${key}${typeLabel ? ' • ' + typeLabel : ''}"></div>`;
      }
      colsHtml += `<div class="heatmap-col">${cellsHtml}</div>`;
    }
    $('statsHeatmap').innerHTML = `<div class="heatmap-grid">${colsHtml}</div>`;
  }

  /* ═══════════════════════════════════════════════
     10. HISTORY HEURISTIC ENGINE & APPEARANCE
     ═══════════════════════════════════════════════ */
  function getIsoWeekKey(dateObj) {
    const d = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function computeSessionPerfScore(sessSets) {
    let score = 0;
    sessSets.forEach((st) => {
      const ex = findPlanExercise(st.exercise_id);
      if (ex?.isTimed) {
        score += (Number(st.reps) || 0) * (ex.perSide ? 2 : 1) * 2;
      } else if (ex?.isBand) {
        const lvl = Math.max(1, Math.round(Number(st.weight_kg) || 1));
        score += lvl * 5 * (Number(st.reps) || 0);
      } else if (ex?.isAssisted) {
        // Lower counterweight = higher effective load (proxy relative to 100 kg reference)
        const eff = Math.max(5, 100 - (Number(st.weight_kg) || 0));
        score += eff * (Number(st.reps) || 0);
      } else {
        score += getSetTonnage(st, ex);
      }
    });
    return score;
  }

  function computeChronologicalSessionInsights() {
    const asc = [...sessions].sort((a, b) => new Date(a.started_at) - new Date(b.started_at));
    const insights = new Map();
    const bestByCanon = new Map(); // canonKey -> { bestWeight, best1RM, minAssist, bestSec, seenCount }
    const prevScoreByPlan = { A: [], B: [], M: [] };
    let prevGymTime = null;
    let prevAnyTime = null;

    asc.forEach((sess) => {
      const meta = parseSessionMeta(sess);
      const sessAllSets = allSets.filter((st) => st.session_id === sess.id);
      const sessSets = sessAllSets.filter((st) => !st.is_warmup);
      const score = computeSessionPerfScore(sessSets);

      let tonnage = 0;
      const byExo = new Map();
      const byExoAll = new Map();
      sessAllSets.forEach((st) => {
        if (!byExoAll.has(st.exercise_id)) byExoAll.set(st.exercise_id, []);
        byExoAll.get(st.exercise_id).push(st);
      });
      sessSets.forEach((st) => {
        const ex = findPlanExercise(st.exercise_id);
        tonnage += getSetTonnage(st, ex);
        if (!byExo.has(st.exercise_id)) byExo.set(st.exercise_id, []);
        byExo.get(st.exercise_id).push(st);
      });

      // Detect PRs beaten on this exact session (excluding very first execution of an exercise)
      const prExerciseIds = new Set();
      byExo.forEach((sets, exId) => {
        const ex = findPlanExercise(exId);
        const canon = getCanonicalExerciseKey(exId);
        const rec = bestByCanon.get(canon) || {
          bestWeight: 0, best1RM: 0, minAssist: Infinity, bestSec: 0, seenCount: 0
        };

        let beatPr = false;
        if (ex?.isTimed) {
          const sMax = Math.max(...sets.map((s) => Number(s.reps) || 0));
          if (rec.seenCount > 0 && sMax > rec.bestSec) beatPr = true;
          if (sMax > rec.bestSec) rec.bestSec = sMax;
        } else if (ex?.isAssisted) {
          const sMin = Math.min(...sets.map((s) => Number(s.weight_kg) || 0));
          if (rec.seenCount > 0 && sMin < rec.minAssist) beatPr = true;
          if (sMin < rec.minAssist) rec.minAssist = sMin;
        } else {
          const sMaxW = Math.max(...sets.map((s) => Number(s.weight_kg) || 0));
          const sMax1RM = Math.max(...sets.map((s) => estimate1RM(s.weight_kg, s.reps)));
          if (rec.seenCount > 0 && (sMaxW > rec.bestWeight || sMax1RM > rec.best1RM + 0.4)) {
            beatPr = true;
          }
          if (sMaxW > rec.bestWeight) rec.bestWeight = sMaxW;
          if (sMax1RM > rec.best1RM) rec.best1RM = sMax1RM;
        }
        rec.seenCount++;
        bestByCanon.set(canon, rec);
        if (beatPr) prExerciseIds.add(exId);
      });

      // Delta vs immediately previous session of same plan (A vs A, B vs B, M vs M)
      let deltaPct = null;
      if (meta.plan === 'A' || meta.plan === 'B' || meta.plan === 'M') {
        const histScores = prevScoreByPlan[meta.plan];
        if (histScores.length > 0 && histScores[histScores.length - 1] > 0 && score > 0) {
          const prevScore = histScores[histScores.length - 1];
          deltaPct = Math.round(((score - prevScore) / prevScore) * 100);
        }
        if (score > 0) histScores.push(score);
      }

      // Spacing context (reprise >= 14j on any session; quick turnaround < 48h only between gym A/B sessions)
      const curTime = new Date(sess.started_at).getTime();
      let gapHours = null;
      let gymGapHours = null;
      if (prevAnyTime !== null && !Number.isNaN(curTime)) {
        gapHours = (curTime - prevAnyTime) / 3600000;
      }
      if ((meta.plan === 'A' || meta.plan === 'B') && !Number.isNaN(curTime)) {
        if (prevGymTime !== null) gymGapHours = (curTime - prevGymTime) / 3600000;
        prevGymTime = curTime;
      }
      if (!Number.isNaN(curTime)) prevAnyTime = curTime;

      // Options / Density
      const didOptions = meta.options || Array.from(byExo.keys()).some((id) => findPlanExercise(id)?.priority === 'Option');
      const durationMin = Math.max(1, Math.round((sess.duration_seconds || 0) / 60));
      const kgPerMin = Math.round(tonnage / durationMin);

      insights.set(sess.id, {
        tonnage,
        score,
        prExerciseIds,
        deltaPct,
        gapHours,
        gymGapHours,
        didOptions,
        kgPerMin,
        byExo,
        byExoAll,
        setsCount: sessSets.length
      });
    });

    return { insights, prevScoreByPlan };
  }

  function computeHistoryPulse(insightsMap, scoresByPlan) {
    const sortedDesc = [...sessions].sort((a, b) => new Date(b.started_at) - new Date(a.started_at));
    if (!sortedDesc.length) return null;

    // 1. Cadence over last 30 days (or last 6 sessions)
    const now = Date.now();
    const last30 = sortedDesc.filter((s) => (now - new Date(s.started_at).getTime()) <= 30 * 86400000);
    const cadenceSrc = last30.length >= 2 ? last30 : sortedDesc.slice(0, 6);
    let avgGapDays = null;
    if (cadenceSrc.length >= 2) {
      let totalGap = 0;
      for (let i = 0; i < cadenceSrc.length - 1; i++) {
        totalGap += (new Date(cadenceSrc[i].started_at) - new Date(cadenceSrc[i + 1].started_at)) / 86400000;
      }
      avgGapDays = Math.round((totalGap / (cadenceSrc.length - 1)) * 10) / 10;
    }

    let rhythmLabel = 'Démarrage';
    let rhythmTone = 'accent';
    if (avgGapDays !== null) {
      if (avgGapDays <= 4.5) { rhythmLabel = '🔥 Rythme 2×/sem'; rhythmTone = 'ok'; }
      else if (avgGapDays <= 8.5) { rhythmLabel = '✅ Rythme 1×/sem'; rhythmTone = 'ok'; }
      else { rhythmLabel = `⏱️ 1 séance / ${avgGapDays} j`; rhythmTone = 'warn'; }
    }

    // Weekly streak (consecutive ISO weeks with >= 1 session)
    const weekSet = new Set(sortedDesc.map((s) => getIsoWeekKey(new Date(s.started_at))));
    let streakWeeks = 0;
    const probe = new Date();
    if (!weekSet.has(getIsoWeekKey(probe))) {
      probe.setDate(probe.getDate() - 7); // Allow current week not done yet
    }
    while (weekSet.has(getIsoWeekKey(probe))) {
      streakWeeks++;
      probe.setDate(probe.getDate() - 7);
    }

    const latestGymSess = sortedDesc.find((s) => {
      const p = parseSessionMeta(s).plan;
      return p === 'A' || p === 'B';
    });
    const latestGymGapH = latestGymSess ? insightsMap.get(latestGymSess.id)?.gymGapHours : null;
    const shortRecoveryWarning = latestGymGapH !== null && latestGymGapH !== undefined && latestGymGapH < 48;

    // 2. Form trend A vs mean(prev 3 A) and B vs mean(prev 3 B)
    const calcPlanTrend = (arr) => {
      if (!arr || arr.length < 2) return null;
      const last = arr[arr.length - 1];
      const base = arr.slice(-4, -1);
      const avg = base.reduce((a, b) => a + b, 0) / base.length;
      if (!avg) return null;
      return Math.round(((last - avg) / avg) * 100);
    };
    const trendA = calcPlanTrend(scoresByPlan.A);
    const trendB = calcPlanTrend(scoresByPlan.B);

    // 3. Sauna effect on next-session performance (when >= 3 of each)
    const asc = [...sortedDesc].reverse();
    const afterSaunaDeltas = [];
    const afterNoSaunaDeltas = [];
    let saunaTotal = 0;
    asc.forEach((s, i) => {
      const m = parseSessionMeta(s);
      if (m.sauna) saunaTotal++;
      if (i < asc.length - 1) {
        const nextDelta = insightsMap.get(asc[i + 1].id)?.deltaPct;
        if (nextDelta !== null && nextDelta !== undefined) {
          if (m.sauna) afterSaunaDeltas.push(nextDelta);
          else afterNoSaunaDeltas.push(nextDelta);
        }
      }
    });

    let saunaSummary = `${saunaTotal} / ${sortedDesc.length} séances avec Sauna`;
    if (afterSaunaDeltas.length >= 3 && afterNoSaunaDeltas.length >= 3) {
      const avgS = Math.round(afterSaunaDeltas.reduce((a, b) => a + b, 0) / afterSaunaDeltas.length);
      const avgN = Math.round(afterNoSaunaDeltas.reduce((a, b) => a + b, 0) / afterNoSaunaDeltas.length);
      saunaSummary = `Perf séance suivante : ${avgS >= 0 ? '+' : ''}${avgS} % après Sauna vs ${avgN >= 0 ? '+' : ''}${avgN} % sans`;
    }

    const daysSinceLast = Math.floor((now - new Date(sortedDesc[0].started_at).getTime()) / 86400000);

    return {
      rhythmLabel,
      rhythmTone,
      avgGapDays,
      streakWeeks,
      shortRecoveryWarning,
      trendA,
      trendB,
      saunaSummary,
      daysSinceLast
    };
  }

  function renderAccentSwatches() {
    const wrap = $('accentSwatches');
    if (!wrap) return;
    wrap.innerHTML = ACCENTS.map((a) => `
      <button type="button" class="swatch-btn ${accent === a.hex ? 'active' : ''}"
        style="background:${a.hex};" data-accent="${a.hex}" title="${a.label}"></button>
    `).join('');
  }

  function renderHistoryView() {
    const pulseCard = $('historyPulseCard');
    const list = $('historyList');
    const sorted = [...sessions].sort((a, b) => new Date(b.started_at) - new Date(a.started_at));

    document.querySelectorAll('#historyFilterBar .filter-pill').forEach((b) => {
      b.classList.toggle('active', b.dataset.hfilter === historyFilter);
    });

    if (!sorted.length) {
      pulseCard.innerHTML = `
        <div style="font-size:14px;font-weight:700;">Pouls d’entraînement</div>
        <p class="og-muted" style="margin:4px 0 0;">Enregistrez votre première séance pour activer les repères de rythme, records (PR) et tendances.</p>
      `;
      list.innerHTML = `<div class="og-card"><p class="og-muted" style="margin:0;">Aucune séance enregistrée pour l’instant.</p></div>`;
      return;
    }

    const { insights, prevScoreByPlan } = computeChronologicalSessionInsights();
    const pulse = computeHistoryPulse(insights, prevScoreByPlan);

    const fmtTrend = (val) => {
      if (val === null) return '<span style="color:var(--label);">—</span>';
      if (val >= 2) return `<span style="color:var(--ok);">↗ +${val} %</span>`;
      if (val <= -2) return `<span style="color:var(--warn);">↘ ${val} %</span>`;
      return `<span style="color:var(--text-muted);">→ Stable</span>`;
    };

    pulseCard.innerHTML = `
      <div class="og-card-header" style="margin-bottom:8px;">
        <div>
          <h2 class="og-h2">Pouls d’entraînement</h2>
          <div class="og-label-sm">Dernière séance : ${pulse.daysSinceLast === 0 ? 'aujourd’hui' : `il y a ${pulse.daysSinceLast} j`}</div>
        </div>
        <span class="og-badge og-badge-${pulse.rhythmTone}">${escapeHtml(pulse.rhythmLabel)}</span>
      </div>
      <div class="grid-2" style="gap:8px;margin-bottom:8px;">
        <div class="pulse-item">
          <div class="og-label-sm">Série hebdo</div>
          <div style="font-size:16px;font-weight:800;margin-top:2px;" class="tabular">${pulse.streakWeeks} sem. de suite</div>
          <div class="og-label-sm">${pulse.shortRecoveryWarning ? '⚡ Dernier écart < 48 h' : (pulse.avgGapDays ? `Écart moy. : ${pulse.avgGapDays} j` : 'Bon départ')}</div>
        </div>
        <div class="pulse-item">
          <div class="og-label-sm">Forme A &amp; B (vs 3 préc.)</div>
          <div style="font-size:13px;font-weight:800;margin-top:4px;" class="tabular">
            A : ${fmtTrend(pulse.trendA)} &nbsp;•&nbsp; B : ${fmtTrend(pulse.trendB)}
          </div>
          <div class="og-label-sm">Comparaison A/A et B/B</div>
        </div>
      </div>
      <div class="og-label-sm" style="padding:2px 2px 0;">Sauna : ${escapeHtml(pulse.saunaSummary)}</div>
    `;

    const filtered = sorted.filter((sess) => {
      const meta = parseSessionMeta(sess);
      const info = insights.get(sess.id);
      if (historyFilter === 'A') return meta.plan === 'A';
      if (historyFilter === 'B') return meta.plan === 'B';
      if (historyFilter === 'M') return meta.plan === 'M';
      if (historyFilter === 'pr') return (info?.prExerciseIds.size || 0) > 0;
      if (historyFilter === 'sauna') return Boolean(meta.sauna);
      return true;
    });

    if (!filtered.length) {
      list.innerHTML = `<div class="og-card"><p class="og-muted" style="margin:0;">Aucune séance ne correspond à ce filtre.</p></div>`;
      return;
    }

    list.innerHTML = filtered.map((sess) => {
      const meta = parseSessionMeta(sess);
      const info = insights.get(sess.id);
      const prCount = info?.prExerciseIds.size || 0;

      let deltaBadge = '';
      if (info?.deltaPct !== null && info?.deltaPct !== undefined) {
        if (info.deltaPct >= 2) deltaBadge = `<span class="og-badge og-badge-ok">↗ +${info.deltaPct} %</span>`;
        else if (info.deltaPct <= -5) deltaBadge = `<span class="og-badge og-badge-warn">↘ ${info.deltaPct} %</span>`;
        else deltaBadge = `<span class="og-badge">→ Stable</span>`;
      }

      let gapBadge = '';
      if (info?.gapHours !== null && info?.gapHours !== undefined && info.gapHours >= 14 * 24) {
        gapBadge = `<span class="og-badge og-badge-warn">Reprise (+${Math.round(info.gapHours / 24)} j)</span>`;
      } else if (info?.gymGapHours !== null && info?.gymGapHours !== undefined && info.gymGapHours < 48) {
        gapBadge = `<span class="og-badge og-badge-warn">&lt; 48 h</span>`;
      }

      const detailsHtml = Array.from((info.byExoAll || info.byExo).entries()).map(([exId, sets]) => {
        const ex = findPlanExercise(exId);
        const label = ex ? ex.name : exId;
        const isPr = info.prExerciseIds.has(exId);
        const summary = sets.map((s) => {
          let val = `${s.weight_kg}×${s.reps}`;
          if (ex?.isTimed) {
            const w = Number(s.weight_kg) || 0;
            val = ex?.hasWeight && w > 0 ? `${w}kg×${s.reps}s` : `${s.reps}s`;
          } else if (ex?.isBand) {
            val = `${formatBandLabel(s.weight_kg)}×${s.reps}`;
          }
          return s.is_warmup ? `<span style="color:var(--warn);">W ${escapeHtml(val)}</span>` : escapeHtml(val);
        }).join(' • ');
        return `<div style="font-size:12px;padding:3px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:8px;">
          <span style="font-weight:600;">${isPr ? '<span style="color:var(--warn);">★</span> ' : ''}${escapeHtml(label)}</span>
          <span class="mono tabular" style="color:var(--text-muted);">${summary}</span>
        </div>`;
      }).join('');

      return `
        <article class="og-card">
          <div class="flex-between" style="align-items:flex-start;">
            <div>
              <div class="flex-row flex-wrap" style="gap:5px;margin-bottom:5px;">
                ${meta.plan === 'M'
                  ? '<span class="og-badge og-badge-maison">🏠 Maison</span>'
                  : (meta.plan ? `<span class="og-badge og-badge-accent">Séance ${meta.plan}</span>` : '')}
                <span class="og-badge">${formatDateFr(sess.started_at)}</span>
                ${prCount > 0 ? `<span class="og-badge og-badge-warn">🏆 ${prCount} PR</span>` : ''}
                ${deltaBadge}
                ${gapBadge}
                ${meta.sauna ? '<span class="og-badge">Sauna</span>' : ''}
              </div>
              <div style="font-size:15px;font-weight:700;">${escapeHtml(sess.name)}</div>
              <div class="og-label-sm" style="margin-top:2px;">
                ${formatMinutes(sess.duration_seconds)} • ${info.setsCount} séries • ${Math.round(info.tonnage).toLocaleString('fr-FR')} kg (${info.kgPerMin} kg/min) • ${info.didOptions ? 'Complète (+Options)' : 'Socle'}
              </div>
            </div>
            <button type="button" class="og-btn og-btn-xs og-btn-danger" data-del-session="${escapeHtml(sess.id)}">Suppr.</button>
          </div>
          ${meta.text ? `<p class="og-muted" style="margin:8px 0 0;font-size:12px;">« ${escapeHtml(meta.text)} »</p>` : ''}
          <div style="margin-top:10px;">${detailsHtml}</div>
        </article>
      `;
    }).join('');
  }

  /* ═══════════════════════════════════════════════
     11. NAVIGATION & FULL RENDER
     ═══════════════════════════════════════════════ */
  function switchTab(tab) {
    currentTab = tab;
    ['workout', 'plan', 'stats', 'history'].forEach((t) => {
      $('view-' + t).classList.toggle('hidden', t !== tab);
    });
    document.querySelectorAll('.nav-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    renderAll();
  }

  function renderAll() {
    syncChromeVisibility();
    if (currentTab === 'workout') renderWorkoutView();
    else if (currentTab === 'plan') renderPlanView();
    else if (currentTab === 'stats') renderStatsView();
    else if (currentTab === 'history') renderHistoryView();
  }

  /* ═══════════════════════════════════════════════
     12. EVENT LISTENERS
     ═══════════════════════════════════════════════ */
  function bindEvents() {
    // Bottom Nav
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Workout Idle Controls
    $('btnStartA').addEventListener('click', () => startWorkout('A'));
    $('btnStartB').addEventListener('click', () => startWorkout('B'));
    $('btnStartM').addEventListener('click', () => startWorkout('M', { rush: false }));
    $('btnStartMRush').addEventListener('click', () => startWorkout('M', { rush: true }));

    // TTS & Rush Toggles (Active Workout)
    $('btnTtsToggle').addEventListener('click', () => {
      ttsEnabled = !ttsEnabled;
      localStorage.setItem(KEY_TTS, String(ttsEnabled));
      updateTtsToggleButton();
      if (ttsEnabled) {
        unlockAudioAndSpeech();
        speakText('Guidage vocal activé.');
        showToast('Guidage vocal activé');
      } else {
        if ('speechSynthesis' in window) {
          try { window.speechSynthesis.cancel(); } catch (_) {}
        }
        showToast('Guidage vocal coupé (bips conservés)');
      }
    });
    $('btnToggleRush').addEventListener('click', toggleRushMode);

    $('btnToggleMemo').addEventListener('click', () => {
      const body = $('memoBody');
      const hidden = body.classList.toggle('hidden');
      $('memoChevron').textContent = hidden ? 'Afficher' : 'Masquer';
    });

    // Wake Lock Toggle
    $('btnWakeLock').addEventListener('click', () => {
      wakeLockWanted = !wakeLockWanted;
      if (wakeLockWanted) {
        requestWakeLock();
        showToast('Écran maintenu allumé pendant la séance');
      } else {
        releaseWakeLock();
        showToast('Mise en veille normale réactivée');
      }
    });

    // Active Workout Actions (delegated)
    $('btnDismissWarmup').addEventListener('click', () => {
      if (!activeWorkout) return;
      activeWorkout.warmupDone = true;
      saveActiveWorkout();
      $('warmupCard').classList.add('hidden');
    });

    $('btnCancelWorkout').addEventListener('click', () => {
      if (!confirm('Annuler la séance en cours sans enregistrer ?')) return;
      activeWorkout = null;
      saveActiveWorkout();
      clearInterval(workoutClockInterval);
      stopRestTimer();
      stopTimedSet();
      releaseWakeLock();
      renderWorkoutView();
    });

    const activeContainer = $('activeExercisesContainer');
    activeContainer.addEventListener('input', (e) => {
      if (!activeWorkout) return;
      const t = e.target;
      if (t.dataset.ex !== undefined && t.dataset.set !== undefined) {
        const exIdx = Number(t.dataset.ex);
        const sIdx = Number(t.dataset.set);
        const field = t.dataset.field;
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (s) {
          s[field] = t.value;
          if (field === 'weight_kg') {
            const firstWorkIdx = ex.sets.findIndex((item) => !item.warmup);
            if (!s.warmup && sIdx === firstWorkIdx) {
              // Propagate first working set weight to subsequent unchecked non-custom working sets
              ex.sets.forEach((other, oIdx) => {
                if (oIdx > sIdx && !other.warmup && !other.done && !other.customWeight) {
                  other.weight_kg = t.value;
                  const otherInput = activeContainer.querySelector(`input[data-ex="${exIdx}"][data-set="${oIdx}"][data-field="weight_kg"]`);
                  if (otherInput) otherInput.value = t.value;
                }
              });
            } else if (!s.warmup) {
              s.customWeight = true;
            }
          }
          saveActiveWorkout();
          updateActiveProgressBar();
        }
      } else if (t.dataset.exNote !== undefined) {
        const ex = activeWorkout.exercises[Number(t.dataset.exNote)];
        if (ex) {
          ex.note = t.value;
          saveActiveWorkout();
        }
      }
    });

    activeContainer.addEventListener('click', (e) => {
      if (!activeWorkout) return;

      // Switch Machine Variant (e.g. Incliné 45° <-> Pecs Flat)
      const varBtn = e.target.closest('[data-switch-variant]');
      if (varBtn) {
        const [exIdxStr, targetVarId] = varBtn.dataset.switchVariant.split(':');
        const ex = activeWorkout.exercises[Number(exIdxStr)];
        if (!ex || !Array.isArray(ex.variants) || ex.exerciseId === targetVarId) return;

        // Preserve current note on previous variant before switching
        const prevVar = ex.variants.find((v) => v.id === ex.exerciseId);
        if (prevVar) prevVar.note = ex.note;

        const nextVar = ex.variants.find((v) => v.id === targetVarId);
        if (!nextVar) return;

        ex.exerciseId = nextVar.id;
        ex.name = nextVar.name;
        ex.note = nextVar.note ?? '';
        const prevData = getPreviousExerciseData(nextVar.id);
        ex.advice = prevData.advice;
        ex.progressionApplied = false;

        let workIdx = 0;
        ex.sets.forEach((s) => {
          if (s.warmup) return;
          const prevSet = prevData.lastSets[workIdx] || prevData.lastSets[prevData.lastSets.length - 1] || null;
          workIdx++;
          s.prevText = formatPrevSetText(ex, prevSet);
          if (!s.done) {
            s.weight_kg = prevSet ? String(prevSet.weight_kg) : (ex.isTimed ? '0' : (ex.isBand ? '1' : ''));
            s.reps = prevSet ? String(prevSet.reps) : String(ex.repMin || 10);
            s.customWeight = false;
          }
        });

        saveActiveWorkout();
        renderActiveWorkout();
        showToast(`Machine sélectionnée : ${nextVar.label}`);
        return;
      }

      // Quick Band Color Selector (Rouge=1, Vert=2, Bleu=3, Noir=4)
      const qbBtn = e.target.closest('[data-quick-band]');
      if (qbBtn) {
        const [exIdx, level] = qbBtn.dataset.quickBand.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        if (!ex) return;
        const bInfo = getBandInfo(level);
        if (!bInfo) return;
        let updatedAny = false;
        ex.sets.forEach((s, sIdx) => {
          if (s.done || s.warmup) return;
          s.weight_kg = String(level);
          updatedAny = true;
          const setBtn = activeContainer.querySelector(`button[data-cycle-band="${exIdx}:${sIdx}"]`);
          if (setBtn) {
            setBtn.className = `band-set-btn ${bInfo.cls}`;
            setBtn.textContent = `${bInfo.dot} ${bInfo.label}`;
          }
        });
        if (!updatedAny) {
          showToast('Toutes les séries de cet exercice sont déjà validées');
          return;
        }
        const bar = activeContainer.querySelector(`[data-band-bar="${exIdx}"]`);
        if (bar) {
          bar.querySelectorAll('.qb-btn').forEach((btn) => {
            const btnLvl = Number(btn.dataset.quickBand.split(':')[1]);
            btn.classList.toggle('active', btnLvl === level);
          });
        }
        saveActiveWorkout();
        return;
      }

      // Cycle Single Set Elastic Band Color (Rouge -> Vert -> Bleu -> Noir)
      const cycleBandBtn = e.target.closest('[data-cycle-band]');
      if (cycleBandBtn) {
        const [exIdx, sIdx] = cycleBandBtn.dataset.cycleBand.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (!s) return;
        const curLvl = Math.round(Number(s.weight_kg) || 0);
        const nextLvl = curLvl >= 1 && curLvl < 4 ? curLvl + 1 : 1;
        const bInfo = getBandInfo(nextLvl);
        s.weight_kg = String(nextLvl);
        if (bInfo) {
          cycleBandBtn.className = `band-set-btn ${bInfo.cls}`;
          cycleBandBtn.textContent = `${bInfo.dot} ${bInfo.label}`;
        }
        const bar = activeContainer.querySelector(`[data-band-bar="${exIdx}"]`);
        if (bar) {
          const refSets = ex.sets.filter((it) => !it.warmup && !it.done);
          const allSame = refSets.length > 0 && refSets.every((it) => Math.round(Number(it.weight_kg) || 0) === nextLvl);
          bar.querySelectorAll('.qb-btn').forEach((btn) => {
            const btnLvl = Number(btn.dataset.quickBand.split(':')[1]);
            btn.classList.toggle('active', allSame && btnLvl === nextLvl);
          });
        }
        saveActiveWorkout();
        return;
      }

      // Quick Weight Adjustment (-5, -2, -1, +1, +2, +5, +10) — Targeted DOM update (0 scroll jump)
      const qwBtn = e.target.closest('[data-quick-weight]');
      if (qwBtn) {
        const [exIdx, delta] = qwBtn.dataset.quickWeight.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        if (!ex) return;
        let updatedAny = false;
        ex.sets.forEach((s, sIdx) => {
          if (s.done || s.warmup) return;
          const cur = parseFloat(s.weight_kg) || 0;
          const next = Math.max(0, Math.round((cur + delta) * 2) / 2);
          s.weight_kg = String(next);
          updatedAny = true;
          const inputEl = activeContainer.querySelector(`input[data-ex="${exIdx}"][data-set="${sIdx}"][data-field="weight_kg"]`);
          if (inputEl) inputEl.value = s.weight_kg;
        });
        if (!updatedAny) {
          showToast('Toutes les séries de cet exercice sont déjà validées');
          return;
        }
        saveActiveWorkout();
        updateActiveProgressBar();
        return;
      }

      // Reps / Duration Stepper (-1/+1 or -5/+5) — Targeted DOM update (0 scroll jump)
      const stepBtn = e.target.closest('[data-step-rep]');
      if (stepBtn) {
        const [exIdx, sIdx, delta] = stepBtn.dataset.stepRep.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (!s) return;
        const cur = parseInt(s.reps, 10) || 0;
        s.reps = String(Math.max(1, cur + delta));
        const inputEl = activeContainer.querySelector(`input[data-ex="${exIdx}"][data-set="${sIdx}"][data-field="reps"]`);
        if (inputEl) inputEl.value = s.reps;
        if (ex.isTimed) {
          const tBtn = activeContainer.querySelector(`button[data-start-timed="${exIdx}:${sIdx}"]`);
          if (tBtn) {
            tBtn.textContent = (Array.isArray(ex.phases) && ex.phases.length)
              ? `▶ 3 temps (${s.reps}s)`
              : `▶ ${s.reps}s`;
          }
        }
        saveActiveWorkout();
        updateActiveProgressBar();
        return;
      }

      // 1-Tap Adaptive Progression Apply
      const progBtn = e.target.closest('[data-apply-progress]');
      if (progBtn) {
        const exIdx = Number(progBtn.dataset.applyProgress);
        const ex = activeWorkout.exercises[exIdx];
        const adv = ex?.advice;
        if (!ex || !adv) return;

        if (adv.onlyFirstSetRep) {
          const firstUnchecked = ex.sets.find((s) => !s.done && !s.warmup);
          if (firstUnchecked) firstUnchecked.reps = String(adv.suggestedReps);
        } else {
          ex.sets.forEach((s) => {
            if (s.done || s.warmup) return;
            if (!ex.isTimed && adv.suggestedWeight !== null && adv.suggestedWeight !== undefined) {
              s.weight_kg = String(adv.suggestedWeight);
            }
            if (adv.suggestedReps) {
              s.reps = String(adv.suggestedReps);
            }
          });
        }
        ex.progressionApplied = true;
        saveActiveWorkout();
        renderActiveWorkout();
        showToast(`Suggestion appliquée : ${adv.actionLabel}`);
        return;
      }

      // Start Timed Exercise Countdown (Planche / Dead hang)
      const timedBtn = e.target.closest('[data-start-timed]');
      if (timedBtn) {
        const [exIdx, sIdx] = timedBtn.dataset.startTimed.split(':').map(Number);
        startTimedSet(exIdx, sIdx);
        return;
      }

      // Toggle Cue L5-S1
      const cueBtn = e.target.closest('[data-toggle-cue]');
      if (cueBtn) {
        const ex = activeWorkout.exercises[Number(cueBtn.dataset.toggleCue)];
        if (!ex) return;
        ex.cueOpen = !ex.cueOpen;
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      // Toggle Skip Option
      const skipBtn = e.target.closest('[data-toggle-skip]');
      if (skipBtn) {
        const ex = activeWorkout.exercises[Number(skipBtn.dataset.toggleSkip)];
        if (!ex) return;
        ex.skipped = !ex.skipped;
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      // Toggle Expand Completed Exercise
      const expBtn = e.target.closest('[data-toggle-expand]');
      if (expBtn) {
        const ex = activeWorkout.exercises[Number(expBtn.dataset.toggleExpand)];
        if (!ex) return;
        ex.forceExpanded = !ex.forceExpanded;
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      // Machine prise: Defer whole block further down
      const deferBtn = e.target.closest('[data-defer-group]');
      if (deferBtn) {
        const [startIdx, count] = deferBtn.dataset.deferGroup.split(':').map(Number);
        if (startIdx + count >= activeWorkout.exercises.length) {
          showToast('Déjà en fin de séance');
          return;
        }
        const moved = activeWorkout.exercises.splice(startIdx, count);
        const finIdx = activeWorkout.exercises.findIndex((e) => e.priority === 'Finition');
        if (finIdx !== -1 && finIdx >= startIdx) {
          activeWorkout.exercises.splice(finIdx, 0, ...moved);
        } else {
          activeWorkout.exercises.push(...moved);
        }
        saveActiveWorkout();
        renderActiveWorkout();
        showToast('Bloc déplacé plus bas dans la séance');
        return;
      }

      // Toggle Warmup flag (W) on a set
      const warmupBtn = e.target.closest('[data-toggle-warmup]');
      if (warmupBtn) {
        const [exIdx, sIdx] = warmupBtn.dataset.toggleWarmup.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (!s) return;
        s.warmup = !s.warmup;
        saveActiveWorkout();
        renderActiveWorkout();
        showToast(s.warmup ? 'Série marquée en échauffement (W)' : 'Série remise en série de travail');
        return;
      }

      // Add a pre-filled ~50% Warmup set (W)
      const addWarmupBtn = e.target.closest('[data-add-warmup]');
      if (addWarmupBtn) {
        const ex = activeWorkout.exercises[Number(addWarmupBtn.dataset.addWarmup)];
        if (!ex) return;
        const firstWork = ex.sets.find((s) => !s.warmup) || ex.sets[0];
        const workW = parseFloat(firstWork?.weight_kg) || 0;
        const warmupW = ex.isAssisted
          ? (workW > 0 ? Math.round((workW * 1.4) / 2.5) * 2.5 : 30)
          : (workW > 0 ? Math.max(0, Math.round((workW * 0.5) / 2.5) * 2.5) : 0);
        ex.sets.unshift({
          weight_kg: warmupW > 0 ? String(warmupW) : '',
          reps: String(Math.max(12, ex.repMax || 12)),
          prevText: 'Échauf.',
          done: false,
          warmup: true,
          completed_at: null,
          customWeight: false
        });
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      // Check / Uncheck Set (with real per-set timestamp & Smart Superset/Triset Rest Logic)
      const toggleBtn = e.target.closest('[data-toggle-set]');
      if (toggleBtn) {
        const [exIdx, sIdx] = toggleBtn.dataset.toggleSet.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (!s) return;
        s.done = !s.done;
        s.completed_at = s.done ? new Date().toISOString() : null;
        if (!s.done) ex.forceExpanded = true;
        else if (isExerciseCompleted(ex)) ex.forceExpanded = false;
        saveActiveWorkout();
        renderActiveWorkout();
        if (s.done) handlePostSetChecked(exIdx, sIdx);
        return;
      }

      const addBtn = e.target.closest('[data-add-set]');
      if (addBtn) {
        const ex = activeWorkout.exercises[Number(addBtn.dataset.addSet)];
        if (!ex) return;
        const last = [...ex.sets].reverse().find((s) => !s.warmup) || ex.sets[ex.sets.length - 1] || { weight_kg: '', reps: String(ex.repMin || 10), prevText: '—' };
        ex.sets.push({ weight_kg: last.weight_kg, reps: last.reps, prevText: last.prevText, done: false, warmup: false, completed_at: null, customWeight: false });
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      const delBtn = e.target.closest('[data-del-set]');
      if (delBtn) {
        const ex = activeWorkout.exercises[Number(delBtn.dataset.delSet)];
        if (!ex || ex.sets.length <= 1) return;
        ex.sets.pop();
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      const restBtn = e.target.closest('[data-start-rest]');
      if (restBtn) {
        startRestTimer(Number(restBtn.dataset.startRest));
      }
    });

    // Timed Exercise Banner Controls
    $('btnTimedPause').addEventListener('click', toggleTimedPause);
    $('btnTimedSkipPhase').addEventListener('click', advanceTimedPhase);
    $('btnTimedStop').addEventListener('click', () => stopTimedSet(true));

    // Docked Rest Bar (Timestamp-based)
    $('btnRestMinus').addEventListener('click', () => {
      if (!restEndTime) return;
      restEndTime = Math.max(Date.now(), restEndTime - 15000);
      if (activeWorkout) { activeWorkout.restEndTime = restEndTime; saveActiveWorkout(); }
      tickRestTimer();
    });
    $('btnRestPlus').addEventListener('click', () => {
      if (!restEndTime || restSecondsLeft <= 0) {
        startRestTimer(30);
      } else {
        restEndTime += 15000;
        if (activeWorkout) { activeWorkout.restEndTime = restEndTime; saveActiveWorkout(); }
        tickRestTimer();
      }
    });
    $('btnRestSkip').addEventListener('click', stopRestTimer);
    $('btnFinishWorkout').addEventListener('click', openFinishModal);

    // Lock-screen / app-switch resync & automatic background D1 sync
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (activeWorkout) {
          requestWakeLock();
          if (restEndTime) tickRestTimer();
          if (activeTimedSet) tickTimedSet();
        }
        if (navigator.onLine && Date.now() - lastSyncAttemptAt > 60000) {
          syncWithCloud(true);
        }
      }
    });
    window.addEventListener('online', () => {
      syncWithCloud(true);
    });

    // Finish Modal
    $('finishSaunaRow').addEventListener('click', () => {
      finishModalState.sauna = !finishModalState.sauna;
      $('switchFinishSauna').classList.toggle('on', finishModalState.sauna);
    });
    $('btnConfirmFinish').addEventListener('click', confirmFinishWorkout);

    // History Filter Pills
    document.querySelectorAll('#historyFilterBar .filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        historyFilter = btn.dataset.hfilter;
        renderHistoryView();
      });
    });

    // Plan Tab
    document.querySelectorAll('[data-plan-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentPlanTab = btn.dataset.planTab;
        renderPlanView();
      });
    });
    $('btnAddPlanExo').addEventListener('click', () => openEditExoModal(null));
    $('btnResetDefaultPlans').addEventListener('click', async () => {
      if (!confirm('Restaurer le programme Séance A, Séance B & Séance Maison d’origine ?')) return;
      plans = cloneDefaultPlans();
      await pushPlanConfigToCloud();
      renderPlanView();
      showToast('Programme par défaut restauré');
    });

    $('planExercisesList').addEventListener('click', async (e) => {
      const plan = plans[currentPlanTab];
      const moveBtn = e.target.closest('[data-move-exo]');
      if (moveBtn) {
        const [idx, dir] = moveBtn.dataset.moveExo.split(':').map(Number);
        const targetIdx = idx + dir;
        if (targetIdx < 0 || targetIdx >= plan.exercises.length) return;
        const [item] = plan.exercises.splice(idx, 1);
        plan.exercises.splice(targetIdx, 0, item);
        renderPlanView();
        await pushPlanConfigToCloud();
        return;
      }

      const editBtn = e.target.closest('[data-edit-exo]');
      if (editBtn) {
        openEditExoModal(Number(editBtn.dataset.editExo));
        return;
      }

      const delBtn = e.target.closest('[data-delete-exo]');
      if (delBtn) {
        const idx = Number(delBtn.dataset.deleteExo);
        if (!confirm(`Supprimer "${plan.exercises[idx]?.name}" de la ${plan.shortName} ?`)) return;
        plan.exercises.splice(idx, 1);
        renderPlanView();
        await pushPlanConfigToCloud();
        showToast('Exercice supprimé');
      }
    });

    // Ad-hoc Exercise in Active Workout
    $('btnAddAdHocExo').addEventListener('click', openAdHocModal);
    $('adHocPreset').addEventListener('change', (e) => {
      const presetId = e.target.value;
      if (!presetId) return;
      const item = getLibraryCatalog().find((c) => c.id === presetId);
      if (!item) return;
      $('adHocName').value = item.name;
      $('adHocChain').value = item.chain || 'bras';
      $('adHocRest').value = item.restSec ?? 60;
      $('adHocSets').value = item.sets || 3;
      $('adHocRepMin').value = item.repMin || 10;
      $('adHocRepMax').value = item.repMax || 12;
    });
    $('formAddAdHoc').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!activeWorkout) return;
      const presetId = $('adHocPreset').value;
      const preset = presetId ? getLibraryCatalog().find((c) => c.id === presetId) : null;
      const name = $('adHocName').value.trim();
      if (!name) return;
      const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 36);
      const exId = preset ? preset.id : ('adhoc_' + (slug || generateUid('exo')));
      const setsCount = Math.max(1, parseInt($('adHocSets').value, 10) || 3);
      const repMin = Math.max(1, parseInt($('adHocRepMin').value, 10) || 10);
      const repMax = Math.max(repMin, parseInt($('adHocRepMax').value, 10) || repMin);
      const restSec = Math.max(0, parseInt($('adHocRest').value, 10) || 60);
      const isTimed = Boolean(preset?.isTimed);
      const isAssisted = Boolean(preset?.isAssisted);
      const isBand = Boolean(preset?.isBand);
      const perSide = Boolean(preset?.perSide);

      const prev = getPreviousExerciseData(exId);
      const sets = [];
      for (let i = 0; i < setsCount; i++) {
        const prevSet = prev.lastSets[i] || prev.lastSets[prev.lastSets.length - 1] || null;
        sets.push({
          weight_kg: prevSet ? String(prevSet.weight_kg) : (isTimed ? '0' : (isBand ? '1' : '')),
          reps: prevSet ? String(prevSet.reps) : String(repMin),
          prevText: formatPrevSetText({ isTimed, isBand }, prevSet),
          done: false,
          warmup: false,
          completed_at: null,
          customWeight: false
        });
      }

      const adHocObj = {
        exerciseId: exId,
        planExerciseId: exId,
        name,
        block: 'PONCTUEL',
        stage: 'EXERCICES PONCTUELS',
        priority: 'Option',
        chain: $('adHocChain').value,
        repMin, repMax, restSec,
        isAssisted, isTimed, isBand, perSide,
        cue: preset?.cue || '',
        note: preset?.note || '',
        variants: null,
        advice: prev.advice,
        progressionApplied: false,
        cueOpen: false,
        skipped: false,
        forceExpanded: false,
        sets
      };

      const finIdx = activeWorkout.exercises.findIndex((x) => x.priority === 'Finition');
      if (finIdx !== -1) activeWorkout.exercises.splice(finIdx, 0, adHocObj);
      else activeWorkout.exercises.push(adHocObj);

      $('modalAddAdHoc').classList.add('hidden');
      saveActiveWorkout();
      renderActiveWorkout();
      showToast(`Ajouté à la séance : ${name}`);
    });

    // Preset & Variants Editor in Modal Edit Exo
    $('editExoPreset').addEventListener('change', (e) => {
      const presetId = e.target.value;
      if (!presetId) return;
      const item = getLibraryCatalog().find((c) => c.id === presetId);
      if (!item) return;
      $('editExoId').value = '__NEW__' + item.id;
      $('editExoName').value = item.name;
      $('editExoChain').value = item.chain || 'poussee';
      $('editExoSets').value = item.sets || 3;
      $('editExoRepMin').value = item.repMin || 10;
      $('editExoRepMax').value = item.repMax || 12;
      $('editExoRest').value = item.restSec ?? 60;
      $('editExoAssisted').checked = Boolean(item.isAssisted);
      $('editExoTimed').checked = Boolean(item.isTimed);
      $('editExoPerSide').checked = Boolean(item.perSide);
      $('editExoBand').checked = Boolean(item.isBand);
      $('editExoCue').value = item.cue || '';
      $('editExoNote').value = item.note || '';
    });

    $('btnAddVariantRow').addEventListener('click', () => {
      const baseId = $('editExoId').value.replace('__NEW__', '');
      const baseName = $('editExoName').value.trim() || 'Variante 1';
      const baseNote = $('editExoNote').value.trim();
      if (editingVariants.length === 0) {
        editingVariants.push({ id: baseId, label: 'Principal', name: baseName, note: baseNote });
      }
      editingVariants.push({
        id: generateUid(baseId + '_v'),
        label: `Variante ${editingVariants.length + 1}`,
        name: `${baseName} (var. ${editingVariants.length + 1})`,
        note: ''
      });
      renderEditVariantsList();
    });

    $('editExoVariantsList').addEventListener('input', (e) => {
      const row = e.target.closest('[data-var-idx]');
      const field = e.target.dataset.varField;
      if (!row || !field) return;
      const idx = Number(row.dataset.varIdx);
      if (editingVariants[idx]) editingVariants[idx][field] = e.target.value;
    });

    $('editExoVariantsList').addEventListener('click', (e) => {
      const remBtn = e.target.closest('[data-remove-variant]');
      if (!remBtn) return;
      const idx = Number(remBtn.dataset.removeVariant);
      if (idx === 0) return;
      editingVariants.splice(idx, 1);
      if (editingVariants.length <= 1) editingVariants = [];
      renderEditVariantsList();
    });

    $('formEditExo').addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawId = $('editExoId').value;
      const pKey = $('editExoPlan').value;
      const plan = plans[pKey];
      const isNew = rawId.startsWith('__NEW__');
      let id = isNew ? rawId.replace('__NEW__', '') : rawId;
      if (isNew && plan.exercises.some((x) => x.id === id)) {
        id = generateUid(id);
      }

      const cleanedVariants = editingVariants
        .map((v) => ({
          id: v.id || generateUid(id + '_v'),
          label: (v.label || '').trim() || 'Variante',
          name: (v.name || '').trim() || $('editExoName').value.trim(),
          note: (v.note || '').trim()
        }))
        .filter((v) => v.name);

      const obj = {
        id,
        name: $('editExoName').value.trim(),
        block: $('editExoBlock').value.trim() || 'BLOC',
        stage: $('editExoStage').value.trim() || 'ÉTAPE 1',
        priority: $('editExoPriority').value,
        chain: $('editExoChain').value,
        sets: Math.max(1, parseInt($('editExoSets').value, 10) || 3),
        repMin: Math.max(1, parseInt($('editExoRepMin').value, 10) || 10),
        repMax: Math.max(1, parseInt($('editExoRepMax').value, 10) || 12),
        restSec: Math.max(0, parseInt($('editExoRest').value, 10) || 60),
        isAssisted: $('editExoAssisted').checked,
        isTimed: $('editExoTimed').checked,
        perSide: $('editExoPerSide').checked,
        isBand: $('editExoBand').checked,
        cue: $('editExoCue').value.trim(),
        note: $('editExoNote').value.trim()
      };

      if (cleanedVariants.length > 1) {
        cleanedVariants[0].id = id;
        obj.variants = cleanedVariants;
      }

      if (isNew) {
        plan.exercises.push(obj);
      } else {
        const idx = plan.exercises.findIndex((x) => x.id === id);
        if (idx !== -1) {
          if (Array.isArray(plan.exercises[idx].phases)) {
            obj.phases = plan.exercises[idx].phases;
          }
          if (plan.exercises[idx].hasWeight) {
            obj.hasWeight = true;
          }
          plan.exercises[idx] = obj;
        }
      }

      $('modalEditExo').classList.add('hidden');
      renderPlanView();
      await pushPlanConfigToCloud();
      showToast('Programme mis à jour');
    });

    // Stats Tab
    document.querySelectorAll('#statsPeriodBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statsPeriod = btn.dataset.period;
        renderStatsView();
      });
    });
    document.querySelectorAll('#statsMetricBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statsMetric = btn.dataset.metric;
        selectedChartPointIdx = null;
        renderExerciseProgression(selectedStatsExoId);
      });
    });
    $('statsExoSelect').addEventListener('change', (e) => {
      selectedStatsExoId = e.target.value;
      selectedChartPointIdx = null;
      renderExerciseProgression(selectedStatsExoId);
      renderPrSummaryTable(getAllConfiguredExercises({ deduplicateAliases: true }));
    });
    $('statsExoChart').addEventListener('click', (e) => {
      const pt = e.target.closest('[data-chart-pt]');
      if (!pt) return;
      selectedChartPointIdx = Number(pt.dataset.chartPt);
      renderExerciseProgression(selectedStatsExoId);
    });
    $('statsPrTableWrap').addEventListener('click', (e) => {
      const row = e.target.closest('[data-select-pr-exo]');
      if (!row) return;
      selectedStatsExoId = row.dataset.selectPrExo;
      selectedChartPointIdx = null;
      $('statsExoSelect').value = selectedStatsExoId;
      renderExerciseProgression(selectedStatsExoId);
      renderPrSummaryTable(getAllConfiguredExercises({ deduplicateAliases: true }));
      $('statsExoSelect').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    // History & Settings
    $('btnThemeDark').addEventListener('click', async () => {
      theme = 'dark';
      applyThemeAndAccent();
      await pushPlanConfigToCloud();
    });
    $('btnThemeLight').addEventListener('click', async () => {
      theme = 'light';
      applyThemeAndAccent();
      await pushPlanConfigToCloud();
    });
    $('accentSwatches').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-accent]');
      if (!btn) return;
      accent = btn.dataset.accent;
      applyThemeAndAccent();
      await pushPlanConfigToCloud();
    });

    $('historyList').addEventListener('click', async (e) => {
      const delBtn = e.target.closest('[data-del-session]');
      if (!delBtn) return;
      const sid = delBtn.dataset.delSession;
      if (!confirm('Supprimer définitivement cette séance ?')) return;
      sessions = sessions.filter((s) => s.id !== sid);
      allSets = allSets.filter((st) => st.session_id !== sid);
      if (!pendingDeletes.includes(sid)) pendingDeletes.push(sid);
      saveLocalCache();
      renderHistoryView();
      try {
        const res = await fetch(`/api/workouts?session_id=${encodeURIComponent(sid)}`, {
          method: 'DELETE',
          headers: { 'X-User-Id': getEffectiveUserId() }
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        pendingDeletes = pendingDeletes.filter((id) => id !== sid);
        saveLocalCache();
        showToast('Séance supprimée');
      } catch (_) {
        showToast('Supprimée localement (synchro D1 en attente)');
      }
    });

    // Account Modal & Sync
    const openAcct = () => {
      $('inputUsername').value = currentUsername;
      $('modalAccount').classList.remove('hidden');
    };
    $('btnSyncStatus').addEventListener('click', openAcct);
    $('btnOpenAccount').addEventListener('click', openAcct);
    $('btnSaveAccount').addEventListener('click', () => {
      currentUsername = $('inputUsername').value.trim();
      localStorage.setItem(KEY_ACTIVE_USER, currentUsername);
      $('modalAccount').classList.add('hidden');
      syncWithCloud(false);
    });
    $('btnForceSync').addEventListener('click', () => syncWithCloud(false));

    // Export / Copy / Import
    $('btnCopySummary').addEventListener('click', async () => {
      const lines = [`MonCarnetMuscu — Bilan (${sessions.length} séances)`];
      const sorted = [...sessions].sort((a, b) => new Date(b.started_at) - new Date(a.started_at)).slice(0, 15);
      sorted.forEach((s) => {
        const meta = parseSessionMeta(s);
        const count = allSets.filter((st) => st.session_id === s.id && !st.is_warmup).length;
        lines.push(`• ${formatDateFr(s.started_at)} | ${s.name} | ${formatMinutes(s.duration_seconds)} | ${count} séries${meta.sauna ? ' | Sauna' : ''}`);
      });
      try {
        await navigator.clipboard.writeText(lines.join('\n'));
        showToast('Bilan copié dans le presse-papiers');
      } catch (_) {
        showToast('Impossible de copier automatiquement');
      }
    });

    $('btnExportJson').addEventListener('click', () => {
      const payload = JSON.stringify({ exportedAt: new Date().toISOString(), plans, sessions, allSets }, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mon-carnet-muscu-${getLocalDateKey(new Date())}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    $('inputImportJson').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const data = JSON.parse(String(reader.result));
          if (data.plans?.A && data.plans?.B) {
            plans = data.plans;
            hydratePlanDefaults();
            markPlanDirty();
          }
          if (Array.isArray(data.sessions)) {
            const map = new Map(sessions.map((s) => [s.id, s]));
            data.sessions.forEach((s) => {
              if (s && s.id && !map.has(s.id)) map.set(s.id, s);
            });
            sessions = Array.from(map.values());
          }
          if (Array.isArray(data.allSets)) {
            const setIds = new Set(allSets.map((st) => st.id));
            data.allSets.forEach((st) => {
              if (st && st.id && !setIds.has(st.id)) {
                allSets.push(st);
                setIds.add(st.id);
              }
            });
          }
          normalizeStoreRecords();
          saveLocalCache();
          renderAll();
          await syncWithCloud(false);
          showToast('Sauvegarde fusionnée et synchronisée');
        } catch (_) {
          showToast('Fichier JSON invalide');
        }
      };
      reader.readAsText(file);
    });

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => $(btn.dataset.closeModal).classList.add('hidden'));
    });

    // PWA Install Prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $('btnInstallPwa').classList.remove('hidden');
    });
    $('btnInstallPwa').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      $('btnInstallPwa').classList.add('hidden');
    });
  }

  /* ═══════════════════════════════════════════════
     13. BOOTSTRAP
     ═══════════════════════════════════════════════ */
  function init() {
    loadLocalCache();
    applyThemeAndAccent();
    bindEvents();
    if ('speechSynthesis' in window) {
      pickFrenchVoice();
      try { window.speechSynthesis.onvoiceschanged = pickFrenchVoice; } catch (_) {}
    }
    updateTtsToggleButton();

    if (activeWorkout) {
      startWorkoutClock();
      requestWakeLock();
      if (activeWorkout.restEndTime && activeWorkout.restEndTime > Date.now()) {
        restEndTime = activeWorkout.restEndTime;
        tickRestTimer();
        restTimerInterval = setInterval(tickRestTimer, 250);
      }
    }
    renderAll();
    syncWithCloud(true);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/mon-carnet-muscu/sw.js').catch((err) => {
        console.warn('SW registration skipped:', err);
      });
    }
  }

  init();
})();
