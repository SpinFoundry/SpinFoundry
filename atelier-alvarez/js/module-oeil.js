/**
 * MODULE 1 — "Mon Petit Œil" (Conscience Phonémique à l'Oral · dès 3 ans)
 * Step 1 of Céline Alvarez's progression: train the ear to hear the first sound of a word!
 *  - Shows 2, 3, or 4 illustrated Montessori object cards (distinct initial sounds).
 *  - Displays the Céline Alvarez color-coded sound medallion (Red/Blue/Green) as soft visual exposure.
 *  - Reveals the full word in exact Céline Alvarez colors (Red/Blue/Green/Grey silent) upon victory!
 */

import { getWordVisual, renderColoredWordHTML } from './curriculum.js';
import { createAdaptiveTracker, recordOutcome, buildOeilRound } from './alvarez-engine.js';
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

export class ModuleOeil {
  constructor(mountEl, celebrations, ctx) {
    this.mount = mountEl;
    this.celebrations = celebrations;
    this.ctx = ctx; // { getStore, addStar, onBack, onTrackerChange }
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
      <div class="mod-shell mod-oeil">
        <div class="mod-hud">
          <div class="mod-hud-left">
            <button type="button" class="wood-btn wood-btn-home" id="m1HomeBtn" aria-label="Retour à l'atelier">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5"/>
                <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-5.5h3V21h4a1 1 0 0 0 1-1V9.5"/>
              </svg>
            </button>
            <div class="star-pill" id="m1StarPill">
              <span class="star-glyph" aria-hidden="true">★</span>
              <span id="m1StarCount">${this.ctx.getStore().stars}</span>
            </div>
          </div>

          <button type="button" class="sound-prompt-pill" id="m1PromptBtn" aria-label="Réécouter le son cherché">
            <span class="prompt-ear" aria-hidden="true">👂</span>
            <span class="prompt-phrase">Commence par</span>
            <span class="prompt-badge" id="m1SoundBadge">A</span>
          </button>

          <div class="mod-hud-right">
            <span class="level-dots" id="m1LevelDots" aria-label="Niveau adaptatif"></span>
          </div>
        </div>

        <div class="oeil-cards" id="m1Cards"></div>

        <div class="oeil-reveal-bar" id="m1RevealBar" aria-live="polite">
          <span class="reveal-hint">Touche l'image qui commence par ce son</span>
        </div>
      </div>
    `;

    this.mount.querySelector('#m1HomeBtn').addEventListener('click', () => {
      this.stop();
      this.ctx.onBack();
    });

    this.promptBtn = this.mount.querySelector('#m1PromptBtn');
    this.soundBadge = this.mount.querySelector('#m1SoundBadge');
    this.cardsEl = this.mount.querySelector('#m1Cards');
    this.revealBar = this.mount.querySelector('#m1RevealBar');
    this.starCountEl = this.mount.querySelector('#m1StarCount');
    this.starPill = this.mount.querySelector('#m1StarPill');
    this.levelDots = this.mount.querySelector('#m1LevelDots');

    this.promptBtn.addEventListener('click', () => {
      unlockAudio();
      this._speakPrompt();
    });
  }

  _updateLevelDots() {
    this.levelDots.innerHTML = [1, 2, 3]
      .map((n) => `<span class="lv-dot ${n <= this.tracker.level ? 'is-on' : ''}"></span>`)
      .join('');
  }

  _nextRound() {
    this._clearTimers();
    this.locked = false;

    const store = this.ctx.getStore();
    this.round = buildOeilRound(store.enabledBaskets, this.tracker.level, this.lastWordId);
    this.lastWordId = this.round.target.id;

    const s = this.round.sound;
    this.soundBadge.textContent = s.grapheme;
    this.soundBadge.className = `prompt-badge role-bg-${s.role}`;
    this._updateLevelDots();

    this.revealBar.innerHTML = `<span class="reveal-hint">Touche l'image qui commence par le son</span>`;
    this.cardsEl.dataset.count = String(this.round.choices.length);

    this.cardsEl.innerHTML = this.round.choices
      .map((w) => {
        const vis = getWordVisual(w.icon);
        return `
          <div class="oeil-card-wrap">
            <button type="button" class="oeil-card" data-word-id="${w.id}" aria-label="${w.word}">
              <span class="oeil-medallion" style="background:${vis.bg}" aria-hidden="true">
                <span class="oeil-emoji">${vis.emoji}</span>
              </span>
              <span class="oeil-word-label">${renderColoredWordHTML(w.tokens)}</span>
            </button>
            <button type="button" class="oeil-peek-audio" data-word-id="${w.id}" data-say="${w.spoken}" aria-label="Écouter le mot ${w.word}" title="Écouter le mot">
              🔊
            </button>
          </div>
        `;
      })
      .join('');

    this.cardsEl.querySelectorAll('.oeil-card').forEach((btn) => {
      btn.addEventListener('click', () => this._onCardTap(btn.dataset.wordId, btn));
    });

    this.cardsEl.querySelectorAll('.oeil-peek-audio').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        unlockAudio();
        playWoodClick(2);
        speakWord(btn.dataset.wordId, btn.dataset.say, { rate: 0.84, interrupt: true });
      });
    });

    this._schedule(() => this._speakPrompt(), 280);
  }

  async _speakPrompt() {
    if (!this.round) return;
    this.promptBtn.classList.remove('is-speaking');
    void this.promptBtn.offsetWidth;
    this.promptBtn.classList.add('is-speaking');

    await speakPhrase('oeil', 'Mon petit œil voit ce qui commence par', { rate: 0.9, interrupt: true });
    await speakPhoneme(this.round.sound.id, { interrupt: false });
  }

  async _onCardTap(wordId, btnEl) {
    if (this.locked || !this.round) return;
    unlockAudio();

    const tappedWord = this.round.choices.find((w) => w.id === wordId);
    if (!tappedWord) return;

    if (wordId === this.round.target.id) {
      this.locked = true;
      const res = recordOutcome(this.tracker, true);
      const stars = this.ctx.addStar();
      this.starCountEl.textContent = String(stars);
      this.starPill.classList.remove('star-pop');
      void this.starPill.offsetWidth;
      this.starPill.classList.add('star-pop');

      btnEl.classList.add('is-correct');
      const rect = btnEl.getBoundingClientRect();
      this.celebrations.burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, '#15803D', 18);

      // Reveal word prominently in exact Céline Alvarez color coding!
      this.revealBar.innerHTML = `
        <span class="reveal-word">${renderColoredWordHTML(tappedWord.tokens)}</span>
      `;

      playWinChime(res.leveledUp);
      const dur = this.celebrations.celebrate(this.celebrationCount++);
      await speakPhrase('bravo', 'Bravo !', { rate: 0.94, interrupt: true });
      await speakWord(tappedWord.id, tappedWord.spoken, { rate: 0.9, interrupt: false });

      this._schedule(() => this._nextRound(), Math.max(1200, dur - 450));
    } else {
      const res = recordOutcome(this.tracker, false);
      playSoftOops();
      btnEl.classList.remove('is-oops');
      void btnEl.offsetWidth;
      btnEl.classList.add('is-oops');

      await speakPhrase('cest', 'Ça, c’est', { rate: 0.92, interrupt: true });
      await speakWord(tappedWord.id, tappedWord.spoken, { rate: 0.88, interrupt: false });
      await speakPhrase('ecoute', 'Écoute encore !', { rate: 0.92, interrupt: false });
      await speakPhoneme(this.round.sound.id, { interrupt: false });

      if (res.leveledDown) {
        // Auto-eased to fewer choices on a fresh gentle round!
        this._schedule(() => this._nextRound(), 650);
      }
    }
  }
}
