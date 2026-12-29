/**
 * L'Atelier des Sons — Démarche Céline Alvarez (Les Lectures naturelles)
 * Exact color coding:
 *  - vowel     : ROUGE (#D92D20)  -> A, I, O, U, É, E
 *  - consonant : BLEU  (#1D56C4)  -> M, L, S, F, R, V, N, Z, P, T, B, D
 *  - digraph   : VERT  (#15803D)  -> OU, CH, ON, AN, OI
 *  - silent    : GRIS  (#9CA3AF)  -> lettres muettes (ex: E final de LUNE, T de CHAT, P de LOUP)
 *
 * Golden rule of Céline Alvarez:
 *  - Always CAPITALES D'IMPRIMERIE at 3–4 years old.
 *  - Always teach the SOUND (phoneme), NEVER the alphabet name!
 *  - Start with vowels + continuous consonants (M, L, S, F, R, V, N, Z) before plosives (P, T, B, D).
 */

export const COLOR_ROLES = {
  vowel: {
    id: 'vowel',
    label: 'Voyelles',
    hex: '#D92D20',
    dark: '#A61C12',
    softBg: '#FEF2F2',
    border: '#FCA5A5'
  },
  consonant: {
    id: 'consonant',
    label: 'Consonnes',
    hex: '#1D56C4',
    dark: '#143B8A',
    softBg: '#EFF6FF',
    border: '#93C5FD'
  },
  digraph: {
    id: 'digraph',
    label: 'Digrammes',
    hex: '#15803D',
    dark: '#0F5C2C',
    softBg: '#F0FDF4',
    border: '#86EFAC'
  },
  silent: {
    id: 'silent',
    label: 'Muettes',
    hex: '#9CA3AF',
    dark: '#6B7280',
    softBg: '#F3F4F6',
    border: '#D1D5DB'
  }
};

/**
 * 5 progressive Montessori / Céline Alvarez sound baskets
 */
export const BASKETS = [
  { id: 1, title: 'Panier 1 · Voyelles', desc: 'A, I, O, U, É', defaultEnabled: true },
  { id: 2, title: 'Panier 2 · Consonnes douces', desc: 'M, L, S, F', defaultEnabled: true },
  { id: 3, title: 'Panier 3 · Consonnes longues', desc: 'R, V, N, Z', defaultEnabled: false },
  { id: 4, title: 'Panier 4 · Digrammes verts', desc: 'OU, CH, ON, AN', defaultEnabled: false },
  { id: 5, title: 'Panier 5 · Consonnes courtes', desc: 'P, T, B, D', defaultEnabled: false }
];

/**
 * Sound / Grapheme catalog.
 * `ttsPhoneme` is carefully tuned for French Web Speech API so it speaks the SOUND
 * (never "aime", "elle", "esse", "bé"!).
 * `strokes` defines normalized [0..100] guide paths for Module 2 (Lettres Rugueuses).
 */
export const SOUNDS = {
  A:  { id: 'A',  grapheme: 'A',  role: 'vowel',     basket: 1, ttsPhoneme: 'aaa',   exampleWord: 'avion',  strokes: [[[50,14],[20,86]], [[50,14],[80,86]], [[31,60],[69,60]]] },
  I:  { id: 'I',  grapheme: 'I',  role: 'vowel',     basket: 1, ttsPhoneme: 'iii',   exampleWord: 'île',    strokes: [[[50,16],[50,84]]] },
  O:  { id: 'O',  grapheme: 'O',  role: 'vowel',     basket: 1, ttsPhoneme: 'ooo',   exampleWord: 'ours',   strokes: [[[50,16],[26,28],[20,50],[26,72],[50,84],[74,72],[80,50],[74,28],[50,16]]] },
  U:  { id: 'U',  grapheme: 'U',  role: 'vowel',     basket: 1, ttsPhoneme: 'uuu',   exampleWord: 'usine',  strokes: [[[26,18],[26,64],[36,80],[50,84],[64,80],[74,64],[74,18]]] },
  E_ACUTE: { id: 'E_ACUTE', grapheme: 'É', role: 'vowel', basket: 1, ttsPhoneme: 'ééé', exampleWord: 'étoile', strokes: [[[28,24],[28,84]], [[28,24],[72,24]], [[28,54],[64,54]], [[28,84],[72,84]], [[44,16],[60,6]]] },

  M:  { id: 'M',  grapheme: 'M',  role: 'consonant', basket: 2, ttsPhoneme: 'me',    exampleWord: 'moto',   strokes: [[[18,84],[18,18],[50,58],[82,18],[82,84]]] },
  L:  { id: 'L',  grapheme: 'L',  role: 'consonant', basket: 2, ttsPhoneme: 'le',    exampleWord: 'lune',   strokes: [[[28,16],[28,84],[74,84]]] },
  S:  { id: 'S',  grapheme: 'S',  role: 'consonant', basket: 2, ttsPhoneme: 'se',    exampleWord: 'soleil', strokes: [[[70,24],[52,16],[32,24],[30,42],[50,50],[70,60],[68,78],[48,84],[28,76]]] },
  F:  { id: 'F',  grapheme: 'F',  role: 'consonant', basket: 2, ttsPhoneme: 'fe',    exampleWord: 'fleur',  strokes: [[[28,16],[28,84]], [[28,16],[74,16]], [[28,50],[64,50]]] },

  R:  { id: 'R',  grapheme: 'R',  role: 'consonant', basket: 3, ttsPhoneme: 're',    exampleWord: 'robot',  strokes: [[[28,16],[28,84]], [[28,16],[60,16],[72,28],[72,42],[60,52],[28,52]], [[52,52],[74,84]]] },
  V:  { id: 'V',  grapheme: 'V',  role: 'consonant', basket: 3, ttsPhoneme: 've',    exampleWord: 'vélo',   strokes: [[[22,18],[50,84],[78,18]]] },
  N:  { id: 'N',  grapheme: 'N',  role: 'consonant', basket: 3, ttsPhoneme: 'ne',    exampleWord: 'nuage',  strokes: [[[24,84],[24,18],[76,84],[76,18]]] },
  Z:  { id: 'Z',  grapheme: 'Z',  role: 'consonant', basket: 3, ttsPhoneme: 'ze',    exampleWord: 'zèbre',  strokes: [[[24,20],[76,20],[24,82],[76,82]]] },

  OU: { id: 'OU', grapheme: 'OU', role: 'digraph',   basket: 4, ttsPhoneme: 'ou',    exampleWord: 'ours',   strokes: [[[28,22],[14,34],[12,54],[18,74],[28,80],[40,70],[42,50],[38,30],[28,22]], [[56,22],[56,64],[64,78],[74,80],[84,72],[88,60],[88,22]]] },
  CH: { id: 'CH', grapheme: 'CH', role: 'digraph',   basket: 4, ttsPhoneme: 'che',   exampleWord: 'chat',   strokes: [[[44,26],[28,20],[14,34],[14,68],[28,82],[44,76]], [[56,20],[56,82]], [[88,20],[88,82]], [[56,51],[88,51]]] },
  ON: { id: 'ON', grapheme: 'ON', role: 'digraph',   basket: 4, ttsPhoneme: 'on',    exampleWord: 'bonbon', strokes: [[[28,22],[14,34],[12,54],[18,74],[28,80],[40,70],[42,50],[38,30],[28,22]], [[56,80],[56,22],[88,80],[88,22]]] },
  AN: { id: 'AN', grapheme: 'AN', role: 'digraph',   basket: 4, ttsPhoneme: 'an',    exampleWord: 'panda',  strokes: [[[28,20],[12,82]], [[28,20],[44,82]], [[18,60],[38,60]], [[56,82],[56,20],[88,82],[88,20]]] },

  P:  { id: 'P',  grapheme: 'P',  role: 'consonant', basket: 5, ttsPhoneme: 'pe',    exampleWord: 'pomme',  strokes: [[[28,16],[28,84]], [[28,16],[62,16],[74,28],[74,44],[62,56],[28,56]]] },
  T:  { id: 'T',  grapheme: 'T',  role: 'consonant', basket: 5, ttsPhoneme: 'te',    exampleWord: 'tortue', strokes: [[[20,18],[80,18]], [[50,18],[50,84]]] },
  B:  { id: 'B',  grapheme: 'B',  role: 'consonant', basket: 5, ttsPhoneme: 'be',    exampleWord: 'ballon', strokes: [[[26,16],[26,84]], [[26,16],[58,16],[70,26],[68,40],[56,48],[26,48]], [[26,48],[62,48],[74,60],[72,74],[58,84],[26,84]]] },
  D:  { id: 'D',  grapheme: 'D',  role: 'consonant', basket: 5, ttsPhoneme: 'de',    exampleWord: 'domino', strokes: [[[26,16],[26,84]], [[26,16],[56,16],[74,34],[74,66],[56,84],[26,84]]] }
};

export const SOUND_ORDER = Object.keys(SOUNDS);

/**
 * Helper to create a color-coded grapheme token for words:
 *  { t: 'CH', role: 'digraph', soundId: 'CH' }
 *  { t: 'E',  role: 'silent' }
 */
const V = (t, soundId = t) => ({ t, role: 'vowel', soundId });
const C = (t, soundId = t) => ({ t, role: 'consonant', soundId });
const D = (t, soundId = t) => ({ t, role: 'digraph', soundId });
const S = (t) => ({ t, role: 'silent' });

/**
 * Toddler-friendly French Vocabulary Bank (3–4 years old)
 * Every word has:
 *  - onset: initial phoneme ID (for Module 1 "Mon Petit Œil")
 *  - tokens: Céline Alvarez color-coded graphemes (for Module 1 reveal & Module 3 encoding!)
 *  - encodeLevel: 1 (2 sounds), 2 (3 sounds), 3 (4 sounds / digraphs), or null (Module 1 only)
 *  - icon: crisp visual icon key rendered as friendly storybook SVG
 */
export const WORDS = [
  // Voyelles (Panier 1)
  { id: 'avion',   word: 'avion',   spoken: 'avion',   onset: 'A',       basket: 1, encodeLevel: null, icon: 'avion',   tokens: [V('A'), C('V'), V('I'), D('ON')] },
  { id: 'arbre',   word: 'arbre',   spoken: 'arbre',   onset: 'A',       basket: 1, encodeLevel: null, icon: 'arbre',   tokens: [V('A'), C('R'), C('B'), C('R'), S('E')] },
  { id: 'ami',     word: 'ami',     spoken: 'ami',     onset: 'A',       basket: 1, encodeLevel: 2,    icon: 'ami',     tokens: [V('A'), C('M'), V('I')] },
  { id: 'ile',     word: 'île',     spoken: 'île',     onset: 'I',       basket: 1, encodeLevel: 1,    icon: 'ile',     tokens: [V('I'), C('L'), S('E')] },
  { id: 'igloo',   word: 'igloo',   spoken: 'igloo',   onset: 'I',       basket: 1, encodeLevel: null, icon: 'igloo',   tokens: [V('I'), C('G'), C('L'), D('OO', 'OU')] },
  { id: 'os',      word: 'os',      spoken: 'os',      onset: 'O',       basket: 1, encodeLevel: 1,    icon: 'os',      tokens: [V('O'), C('S')] },
  { id: 'orange',  word: 'orange',  spoken: 'orange',  onset: 'O',       basket: 1, encodeLevel: null, icon: 'orange',  tokens: [V('O'), C('R'), D('AN'), C('G'), S('E')] },
  { id: 'usine',   word: 'usine',   spoken: 'usine',   onset: 'U',       basket: 1, encodeLevel: null, icon: 'usine',   tokens: [V('U'), C('S', 'Z'), V('I'), C('N'), S('E')] },
  { id: 'etoile',  word: 'étoile',  spoken: 'étoile',  onset: 'E_ACUTE', basket: 1, encodeLevel: null, icon: 'etoile',  tokens: [V('É', 'E_ACUTE'), C('T'), D('OI'), C('L'), S('E')] },

  // Consonnes douces (Panier 2: M, L, S, F)
  { id: 'moto',    word: 'moto',    spoken: 'moto',    onset: 'M',       basket: 2, encodeLevel: 3,    icon: 'moto',    tokens: [C('M'), V('O'), C('T'), V('O')] },
  { id: 'mur',     word: 'mur',     spoken: 'mur',     onset: 'M',       basket: 2, encodeLevel: 2,    icon: 'mur',     tokens: [C('M'), V('U'), C('R')] },
  { id: 'maison',  word: 'maison',  spoken: 'maison',  onset: 'M',       basket: 2, encodeLevel: null, icon: 'maison',  tokens: [C('M'), D('AI'), C('S', 'Z'), D('ON')] },
  { id: 'lune',    word: 'lune',    spoken: 'lune',    onset: 'L',       basket: 2, encodeLevel: 2,    icon: 'lune',    tokens: [C('L'), V('U'), C('N'), S('E')] },
  { id: 'lit',     word: 'lit',     spoken: 'lit',     onset: 'L',       basket: 2, encodeLevel: 1,    icon: 'lit',     tokens: [C('L'), V('I'), S('T')] },
  { id: 'lion',    word: 'lion',    spoken: 'lion',    onset: 'L',       basket: 2, encodeLevel: 2,    icon: 'lion',    tokens: [C('L'), V('I'), D('ON')] },
  { id: 'soleil',  word: 'soleil',  spoken: 'soleil',  onset: 'S',       basket: 2, encodeLevel: null, icon: 'soleil',  tokens: [C('S'), V('O'), C('L'), D('EIL')] },
  { id: 'sac',     word: 'sac',     spoken: 'sac',     onset: 'S',       basket: 2, encodeLevel: null, icon: 'sac',     tokens: [C('S'), V('A'), C('C')] },
  { id: 'sofa',    word: 'sofa',    spoken: 'sofa',    onset: 'S',       basket: 2, encodeLevel: 3,    icon: 'sofa',    tokens: [C('S'), V('O'), C('F'), V('A')] },
  { id: 'fleur',   word: 'fleur',   spoken: 'fleur',   onset: 'F',       basket: 2, encodeLevel: null, icon: 'fleur',   tokens: [C('F'), C('L'), D('EU'), C('R')] },
  { id: 'fusee',   word: 'fusée',   spoken: 'fusée',   onset: 'F',       basket: 2, encodeLevel: null, icon: 'fusee',   tokens: [C('F'), V('U'), C('S', 'Z'), V('É', 'E_ACUTE'), S('E')] },
  { id: 'fil',     word: 'fil',     spoken: 'fil',     onset: 'F',       basket: 2, encodeLevel: 2,    icon: 'fil',     tokens: [C('F'), V('I'), C('L')] },

  // Consonnes longues (Panier 3: R, V, N, Z)
  { id: 'rat',     word: 'rat',     spoken: 'rat',     onset: 'R',       basket: 3, encodeLevel: 1,    icon: 'rat',     tokens: [C('R'), V('A'), S('T')] },
  { id: 'rue',     word: 'rue',     spoken: 'rue',     onset: 'R',       basket: 3, encodeLevel: 1,    icon: 'rue',     tokens: [C('R'), V('U'), S('E')] },
  { id: 'robot',   word: 'robot',   spoken: 'robot',   onset: 'R',       basket: 3, encodeLevel: 3,    icon: 'robot',   tokens: [C('R'), V('O'), C('B'), V('O'), S('T')] },
  { id: 'velo',    word: 'vélo',    spoken: 'vélo',    onset: 'V',       basket: 3, encodeLevel: 3,    icon: 'velo',    tokens: [C('V'), V('É', 'E_ACUTE'), C('L'), V('O')] },
  { id: 'vache',   word: 'vache',   spoken: 'vache',   onset: 'V',       basket: 3, encodeLevel: 2,    icon: 'vache',   tokens: [C('V'), V('A'), D('CH'), S('E')] },
  { id: 'nuage',   word: 'nuage',   spoken: 'nuage',   onset: 'N',       basket: 3, encodeLevel: null, icon: 'nuage',   tokens: [C('N'), V('U'), V('A'), C('G'), S('E')] },
  { id: 'nid',     word: 'nid',     spoken: 'nid',     onset: 'N',       basket: 3, encodeLevel: 1,    icon: 'nid',     tokens: [C('N'), V('I'), S('D')] },
  { id: 'zebre',   word: 'zèbre',   spoken: 'zèbre',   onset: 'Z',       basket: 3, encodeLevel: null, icon: 'zebre',   tokens: [C('Z'), V('È'), C('B'), C('R'), S('E')] },

  // Digrammes verts (Panier 4: OU, CH, ON, AN)
  { id: 'ours',    word: 'ours',    spoken: 'ours',    onset: 'OU',      basket: 4, encodeLevel: 2,    icon: 'ours',    tokens: [D('OU'), C('R'), C('S')] },
  { id: 'loup',    word: 'loup',    spoken: 'loup',    onset: 'L',       basket: 4, encodeLevel: 1,    icon: 'loup',    tokens: [C('L'), D('OU'), S('P')] },
  { id: 'chat',    word: 'chat',    spoken: 'chat',    onset: 'CH',      basket: 4, encodeLevel: 1,    icon: 'chat',    tokens: [D('CH'), V('A'), S('T')] },
  { id: 'chou',    word: 'chou',    spoken: 'chou',    onset: 'CH',      basket: 4, encodeLevel: 1,    icon: 'chou',    tokens: [D('CH'), D('OU')] },
  { id: 'bonbon',  word: 'bonbon',  spoken: 'bonbon',  onset: 'B',       basket: 4, encodeLevel: 3,    icon: 'bonbon',  tokens: [C('B'), D('ON'), C('B'), D('ON')] },
  { id: 'panda',   word: 'panda',   spoken: 'panda',   onset: 'P',       basket: 4, encodeLevel: 3,    icon: 'panda',   tokens: [C('P'), D('AN'), C('D'), V('A')] },

  // Consonnes courtes (Panier 5: P, T, B, D)
  { id: 'papa',    word: 'papa',    spoken: 'papa',    onset: 'P',       basket: 5, encodeLevel: 3,    icon: 'papa',    tokens: [C('P'), V('A'), C('P'), V('A')] },
  { id: 'pomme',   word: 'pomme',   spoken: 'pomme',   onset: 'P',       basket: 5, encodeLevel: null, icon: 'pomme',   tokens: [C('P'), V('O'), C('M'), S('M'), S('E')] },
  { id: 'tortue',  word: 'tortue',  spoken: 'tortue',  onset: 'T',       basket: 5, encodeLevel: null, icon: 'tortue',  tokens: [C('T'), V('O'), C('R'), C('T'), V('U'), S('E')] },
  { id: 'bus',     word: 'bus',     spoken: 'bus',     onset: 'B',       basket: 5, encodeLevel: 2,    icon: 'bus',     tokens: [C('B'), V('U'), C('S')] },
  { id: 'bol',     word: 'bol',     spoken: 'bol',     onset: 'B',       basket: 5, encodeLevel: 2,    icon: 'bol',     tokens: [C('B'), V('O'), C('L')] },
  { id: 'ballon',  word: 'ballon',  spoken: 'ballon',  onset: 'B',       basket: 5, encodeLevel: null, icon: 'ballon',  tokens: [C('B'), V('A'), C('L'), S('L'), D('ON')] },
  { id: 'domino',  word: 'domino',  spoken: 'domino',  onset: 'D',       basket: 5, encodeLevel: null, icon: 'domino',  tokens: [C('D'), V('O'), C('M'), V('I'), C('N'), V('O')] },
  { id: 'de',      word: 'dé',      spoken: 'dé',      onset: 'D',       basket: 5, encodeLevel: 1,    icon: 'de',      tokens: [C('D'), V('É', 'E_ACUTE')] }
];

/**
 * Clean, colorful Montessori object medallion illustrations (consistent across iOS, Android, Windows!)
 */
const ICON_EMOJIS = {
  avion:   { emoji: '✈️', bg: '#E0F2FE' },
  arbre:   { emoji: '🌳', bg: '#DCFCE7' },
  ami:     { emoji: '🧑‍🤝‍🧑', bg: '#FEF3C7' },
  ile:     { emoji: '🏝️', bg: '#CFFAFE' },
  igloo:   { emoji: '❄️', bg: '#E0F2FE' },
  os:      { emoji: '🦴', bg: '#F3F4F6' },
  orange:  { emoji: '🍊', bg: '#FFEDD5' },
  usine:   { emoji: '🏭', bg: '#F1F5F9' },
  etoile:  { emoji: '⭐', bg: '#FEF9C3' },
  moto:    { emoji: '🏍️', bg: '#FEE2E2' },
  mur:     { emoji: '🧱', bg: '#FFEDD5' },
  maison:  { emoji: '🏠', bg: '#FEF3C7' },
  lune:    { emoji: '🌙', bg: '#EDE9FE' },
  lit:     { emoji: '🛏️', bg: '#DBEAFE' },
  lion:    { emoji: '🦁', bg: '#FEF3C7' },
  soleil:  { emoji: '☀️', bg: '#FEF9C3' },
  sac:     { emoji: '🎒', bg: '#FCE7F3' },
  sofa:    { emoji: '🛋️', bg: '#FFEDD5' },
  fleur:   { emoji: '🌸', bg: '#FCE7F3' },
  fusee:   { emoji: '🚀', bg: '#DBEAFE' },
  fil:     { emoji: '🧵', bg: '#FEE2E2' },
  rat:     { emoji: '🐭', bg: '#F3F4F6' },
  rue:     { emoji: '🛣️', bg: '#E2E8F0' },
  robot:   { emoji: '🤖', bg: '#E0F2FE' },
  velo:    { emoji: '🚲', bg: '#DCFCE7' },
  vache:   { emoji: '🐄', bg: '#F3F4F6' },
  nuage:   { emoji: '☁️', bg: '#E0F2FE' },
  nid:     { emoji: '🪹', bg: '#FEF3C7' },
  zebre:   { emoji: '🦓', bg: '#F1F5F9' },
  ours:    { emoji: '🐻', bg: '#FEF3C7' },
  loup:    { emoji: '🐺', bg: '#E2E8F0' },
  chat:    { emoji: '🐱', bg: '#FFEDD5' },
  chou:    { emoji: '🥬', bg: '#DCFCE7' },
  bonbon:  { emoji: '🍬', bg: '#FCE7F3' },
  panda:   { emoji: '🐼', bg: '#F3F4F6' },
  papa:    { emoji: '👨', bg: '#DBEAFE' },
  pomme:   { emoji: '🍎', bg: '#FEE2E2' },
  tortue:  { emoji: '🐢', bg: '#DCFCE7' },
  bus:     { emoji: '🚌', bg: '#FEF9C3' },
  bol:     { emoji: '🥣', bg: '#E0F2FE' },
  ballon:  { emoji: '🎈', bg: '#FEE2E2' },
  domino:  { emoji: '🁣', bg: '#F1F5F9' },
  de:      { emoji: '🎲', bg: '#FEF2F2' }
};

export function getWordVisual(iconKey) {
  return ICON_EMOJIS[iconKey] || { emoji: '✨', bg: '#FEF3C7' };
}

/**
 * Render a word in exact Céline Alvarez color coding:
 *  - Voyelles in Red, Consonnes in Blue, Digrammes in Green, Lettres muettes in Grey.
 */
export function renderColoredWordHTML(tokens) {
  return tokens
    .map((tok) => `<span class="alvarez-tok role-${tok.role}">${tok.t}</span>`)
    .join('');
}

export function getSoundsForBaskets(enabledBasketIds) {
  const set = new Set(enabledBasketIds && enabledBasketIds.length ? enabledBasketIds : [1, 2]);
  return SOUND_ORDER.map((id) => SOUNDS[id]).filter((s) => set.has(s.basket));
}

export function getWordsForBaskets(enabledBasketIds) {
  const set = new Set(enabledBasketIds && enabledBasketIds.length ? enabledBasketIds : [1, 2]);
  return WORDS.filter((w) => set.has(w.basket));
}
