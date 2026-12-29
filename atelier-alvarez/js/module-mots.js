/**
 * MODULE 3 — "Mes Premiers Mots" (L'Alphabet Mobile Coloré · Encoder avant de lire!)
 * Core Céline Alvarez discovery: a 3–4 year old encodes words BEFORE reading them.
 *  - Exact Céline Alvarez color coding on every magnetic slot & wooden tile:
 *      Rouge = voyelle, Bleu = consonne, Vert = digramme, Gris = lettre muette (déjà posée!).
 *  - Starts with ultra-short 2-sound words (OS, ÎLE, LIT, RAT, CHAT, LOUP...) -> adapts up to 3 & 4 sounds.
 *  - Tapping any tile speaks its pure phoneme sound; filling the last slot fuses & reads the full word!
 */

import { COLOR_ROLES, getWordVisual } from './curriculum.js';
import { createAdaptiveTracker, recordOutcome, buildWordEncodingRound } from './alvarez-engine.js';
import {
  unlockAudio,
  speakWord,
  speakPhrase,
  speakPhoneme,
  stopSpeaking,
  playWoodClick,
  playSoftOops,
  playWinChime
} from './speech.js';

export class ModuleMots {
  constructor(mountEl, celebrations, ctx) {
    this.mount = mountEl;
    this.celebrations = celebrations;
    this.ctx = ctx;

    this.tracker = createAdaptiveTracker({
      level: 1,
      minLevel: 1,
      maxLevel: 3,
      autoDifficulty: ctx.getStore().autoDifficulty
    });

    this.round = null;
    this.lastWordId = null;
    this.locked = false;
    this.celebrationCount = 0;
    this.timers = new Set();
  }

  start() {
    this.tracker.autoDifficulty = this.ctx.getStore().autoDifficulty;
    this._renderShell();
    this._nextRound();
  }

  stop() {
    this._clearTimers();
    stopSpeaking();
    this.celebrations.clear();
  }

  setAutoDifficulty(enabled) {
    this.tracker.autoDifficulty = Boolean(enabled);
  }

  refreshBaskets() {
    this._clearTimers();
    this._nextRound();
  }

  _schedule(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
  }

  _clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers.clear();
  }

  _renderShell() {
    this.mount.innerHTML = `
      <div class="mod-shell mod-mots">
        <div class="mod-hud">
          <div class="mod-hud-left">
            <button type="button" class="wood-btn wood-btn-home" id="m3HomeBtn" aria-label="Retour à l'atelier">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5"/>
                <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-5.5h3V21h4a1 1 0 0 0 1-1V9.5"/>
              </svg>
            </button>
            <div class="star-pill" id="m3StarPill">
              <span class="star-glyph" aria-hidden="true">★</span>
              <span id="m3StarCount">${this.ctx.getStore().stars}</span>
            </div>
          </div>

          <div class="mots-title-pill">
            <span>🧲 Compose le mot</span>
          </div>

          <div class="mod-hud-right">
            <span class="level-dots" id="m3LevelDots" aria-label="Niveau adaptatif"></span>
          </div>
        </div>

        <div class="mots-workspace">
          <!-- Left: Illustrated target word card (tap to hear the word segmented!) -->
          <button type="button" class="mots-pic-card" id="m3PicBtn" aria-label="Écouter le mot à composer">
            <span class="mots-pic-medallion" id="m3PicMedallion">
              <span class="mots-pic-emoji" id="m3PicEmoji">🌙</span>
            </span>
            <span class="mots-pic-listen">🔊 Écouter</span>
          </button>

          <!-- Right: Wooden Magnetic Word Rail + Colored Mobile Letter Tray -->
          <div class="mots-board">
            <div class="word-rail" id="m3WordRail" aria-label="Lettres du mot"></div>
            <div class="letter-tray" id="m3LetterTray" aria-label="Alphabet mobile"></div>
          </div>
        </div>
      </div>
    `;

    this.mount.querySelector('#m3HomeBtn').addEventListener('click', () => {
      this.stop();
      this.ctx.onBack();
    });

    this.picBtn = this.mount.querySelector('#m3PicBtn');
    this.picMedallion = this.mount.querySelector('#m3PicMedallion');
    this.picEmoji = this.mount.querySelector('#m3PicEmoji');
    this.wordRail = this.mount.querySelector('#m3WordRail');
    this.letterTray = this.mount.querySelector('#m3LetterTray');
    this.starCountEl = this.mount.querySelector('#m3StarCount');
    this.starPill = this.mount.querySelector('#m3StarPill');
    this.levelDots = this.mount.querySelector('#m3LevelDots');

    this.picBtn.addEventListener('click', () => {
      unlockAudio();
      this._speakTargetWord(true);
    });
  }

  _updateLevelDots() {
    this.levelDots.innerHTML = [1, 2, 3]
      .map((n) => `<span class="lv-dot ${n <= this.tracker.level ? 'is-on' : ''}"></span>`)
      .join('');
  }

  _activeSlotIndex() {
    if (!this.round) return -1;
    return this.round.slots.findIndex((s) => !s.filled);
  }

  _nextRound() {
    this._clearTimers();
    this.locked = false;

    const store = this.ctx.getStore();
    this.round = buildWordEncodingRound(store.enabledBaskets, this.tracker.level, this.lastWordId);
    this.lastWordId = this.round.word.id;

    const vis = getWordVisual(this.round.word.icon);
    this.picMedallion.style.background = vis.bg;
    this.picEmoji.textContent = vis.emoji;
    this._updateLevelDots();

    this._renderRail();
    this._renderTray();

    this._schedule(() => this._speakTargetWord(false), 300);
  }

  async _speakTargetWord(includeNextHint = false) {
    if (!this.round) return;
    await speakWord(this.round.word.id, this.round.word.spoken, { rate: 0.82, interrupt: true });
    const nextIdx = this._activeSlotIndex();
    if (includeNextHint && nextIdx >= 0) {
      const slot = this.round.slots[nextIdx];
      if (slot && slot.soundId) {
        await speakPhoneme(slot.soundId, { interrupt: false });
      }
    }
  }

  _renderRail() {
    const activeIdx = this._activeSlotIndex();
    this.wordRail.innerHTML = this.round.slots
      .map((slot, idx) => {
        const isActive = idx === activeIdx;
        const isSilent = slot.prefilled;
        const classes = [
          'word-slot',
          `slot-role-${slot.role}`,
          slot.filled ? 'is-filled' : 'is-empty',
          isActive ? 'is-active' : '',
          isSilent ? 'is-silent' : ''
        ]
          .filter(Boolean)
          .join(' ');
        const text = slot.filled ? slot.grapheme : '';
        return `
          <button type="button" class="${classes}" data-slot-idx="${idx}" aria-label="${slot.filled ? slot.grapheme : 'Case à remplir'}">
            <span>${text}</span>
          </button>
        `;
      })
      .join('');

    // Tapping the active empty slot gives a gentle audio hint of the needed sound!
    this.wordRail.querySelectorAll('.word-slot').forEach((btn) => {
      btn.addEventListener('click', () => {
        unlockAudio();
        const idx = Number(btn.dataset.slotIdx);
        const slot = this.round.slots[idx];
        if (!slot || slot.prefilled) return;
        if (slot.soundId) {
          playWoodClick(1);
          speakPhoneme(slot.soundId, { interrupt: true });
        }
      });
    });
  }

  _renderTray() {
    this.letterTray.innerHTML = this.round.trayTiles
      .map((tile) => {
        const classes = [
          'mobile-tile',
          `role-tile-${tile.role}`,
          tile.used ? 'is-used' : ''
        ]
          .filter(Boolean)
          .join(' ');
        return `
          <button type="button" class="${classes}" data-tile-id="${tile.tileId}" ${tile.used ? 'disabled' : ''}>
            <span>${tile.grapheme}</span>
          </button>
        `;
      })
      .join('');

    this.letterTray.querySelectorAll('.mobile-tile').forEach((btn) => {
      btn.addEventListener('click', () => this._onTrayTileTap(btn.dataset.tileId, btn));
    });
  }

  async _onTrayTileTap(tileId, btnEl) {
    if (this.locked || !this.round) return;
    unlockAudio();

    const tile = this.round.trayTiles.find((t) => t.tileId === tileId);
    const activeIdx = this._activeSlotIndex();
    if (!tile || tile.used || activeIdx < 0) return;

    const expectedSlot = this.round.slots[activeIdx];

    if (tile.grapheme === expectedSlot.grapheme) {
      tile.used = true;
      expectedSlot.filled = true;

      playWoodClick(3);
      if (tile.soundId) {
        speakPhoneme(tile.soundId, { interrupt: true });
      }

      this._renderRail();
      this._renderTray();

      const slotEl = this.wordRail.querySelector(`[data-slot-idx="${activeIdx}"]`);
      if (slotEl) {
        const r = slotEl.getBoundingClientRect();
        this.celebrations.burstAt(r.left + r.width / 2, r.top + r.height / 2, COLOR_ROLES[tile.role].hex, 12);
      }

      // Check if word is completely composed!
      if (this._activeSlotIndex() === -1) {
        this._celebrateWordCompleted();
      }
    } else {
      const res = recordOutcome(this.tracker, false);
      playSoftOops();
      btnEl.classList.remove('is-oops');
      void btnEl.offsetWidth;
      btnEl.classList.add('is-oops');

      // Always speak the tapped letter's sound so the child learns through exploration!
      if (tile.soundId) {
        await speakPhoneme(tile.soundId, { interrupt: true });
      }
      if (expectedSlot.soundId) {
        this._schedule(() => {
          if (!this.locked) speakPhoneme(expectedSlot.soundId, { interrupt: false });
        }, 550);
      }

      if (res.leveledDown) {
        this._schedule(() => {
          if (!this.locked) this._nextRound();
        }, 1200);
      }
    }
  }

  async _celebrateWordCompleted() {
    this.locked = true;
    const res = recordOutcome(this.tracker, true);
    const stars = this.ctx.addStar();
    this.starCountEl.textContent = String(stars);
    this.starPill.classList.remove('star-pop');
    void this.starPill.offsetWidth;
    this.starPill.classList.add('star-pop');

    // Sweep highlight left-to-right across the composed word to visually show sound blending!
    const slotBtns = Array.from(this.wordRail.querySelectorAll('.word-slot'));
    slotBtns.forEach((el, i) => {
      this._schedule(() => {
        el.classList.add('is-blending');
      }, i * 160);
    });

    this._schedule(async () => {
      playWinChime(res.leveledUp);
      const dur = this.celebrations.celebrate(this.celebrationCount++);
      await speakPhrase('bravo', 'Bravo !', { rate: 0.94, interrupt: true });
      await speakWord(this.round.word.id, this.round.word.spoken, { rate: 0.9, interrupt: false });
      this._schedule(() => this._nextRound(), Math.max(1250, dur - 450));
    }, slotBtns.length * 160 + 180);
  }
}
