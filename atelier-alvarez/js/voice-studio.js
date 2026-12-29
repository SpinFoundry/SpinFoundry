/**
 * L'Atelier des Sons — Studio Parents (Human Voice Recording Booth)
 * Allows Papa / Maman to record every phoneme, every word, and every guide phrase
 * in their own warm voice to eliminate robotic TTS completely.
 *
 * Ergonomics:
 *  - Keeps microphone stream warm across consecutive recordings (zero startup lag!).
 *  - Live Web Audio Analyser VU meter while recording.
 *  - Auto-playback verification + 1-tap "Suivant à faire →" rapid flow.
 *  - Filter by active baskets or unrecorded items only.
 *  - Export / Import full voice pack (.json) to transfer from phone to tablet offline.
 */

import {
  BASKETS,
  SOUNDS,
  SOUND_ORDER,
  WORDS,
  getWordVisual,
  renderColoredWordHTML
} from './curriculum.js';
import {
  GUIDE_PHRASES,
  PHONEME_TIPS,
  hasClip,
  saveClip,
  deleteClip,
  playClip,
  speakPhoneme,
  speakWord,
  speakPhrase,
  stopSpeaking,
  pickRecorderMimeType,
  exportVoicePack,
  importVoicePack,
  unlockAudio
} from './speech.js';

export class VoiceStudio {
  constructor(overlayEl, callbacks = {}) {
    this.overlay = overlayEl;
    this.getStore = callbacks.getStore || (() => ({ enabledBaskets: [1, 2], humanOnly: false }));
    this.onHumanOnlyChange = callbacks.onHumanOnlyChange || (() => {});
    this.onClipsChanged = callbacks.onClipsChanged || (() => {});

    this.activeTab = 'sounds'; // 'sounds' | 'words' | 'phrases'
    this.filterMode = 'active'; // 'active' | 'todo' | 'all'
    this.selectedKey = 'sound:A';
    this.autoPreview = true;

    // Recording session state
    this.micStream = null;
    this.analyserCtx = null;
    this.analyser = null;
    this.vuRaf = null;
    this.recorder = null;
    this.recStartMs = 0;
    this.recAutoStopTimer = null;
    this.recTimerInterval = null;
    this.isRecording = false;

    this._renderShell();
    this._bindShellEvents();
  }

  _buildAllItems() {
    const sounds = SOUND_ORDER.map((id) => {
      const s = SOUNDS[id];
      return {
        tab: 'sounds',
        key: `sound:${id}`,
        id,
        basket: s.basket,
        role: s.role,
        title: s.grapheme,
        sub: `comme dans ${s.exampleWord}`,
        tip: PHONEME_TIPS[id] || 'Prononcez le son pur, sans le nom de la lettre.'
      };
    });

    const words = WORDS.map((w) => ({
      tab: 'words',
      key: `word:${w.id}`,
      id: w.id,
      basket: w.basket,
      wordObj: w,
      title: w.word,
      sub: BASKETS.find((b) => b.id === w.basket)?.title || '',
      tip: `Dites simplement « ${w.spoken} » avec une voix douce et bien articulée.`
    }));

    const phrases = GUIDE_PHRASES.map((p) => ({
      tab: 'phrases',
      key: `phrase:${p.id}`,
      id: p.id,
      basket: 0,
      phraseObj: p,
      title: p.label,
      sub: p.text,
      tip: p.tip
    }));

    return { sounds, words, phrases };
  }

  _getTabItems(tab = this.activeTab) {
    const all = this._buildAllItems()[tab] || [];
    if (tab === 'phrases') {
      return this.filterMode === 'todo' ? all.filter((i) => !hasClip(i.key)) : all;
    }

    const enabled = new Set(this.getStore().enabledBaskets || [1, 2]);
    if (this.filterMode === 'active') {
      return all.filter((i) => enabled.has(i.basket));
    }
    if (this.filterMode === 'todo') {
      return all.filter((i) => !hasClip(i.key));
    }
    return all;
  }

  _findItemByKey(key) {
    const all = this._buildAllItems();
    return (
      all.sounds.find((i) => i.key === key) ||
      all.words.find((i) => i.key === key) ||
      all.phrases.find((i) => i.key === key) ||
      all.sounds[0]
    );
  }

  _renderShell() {
    this.overlay.innerHTML = `
      <div class="studio-sheet" role="dialog" aria-modal="true" aria-labelledby="studioTitle">
        <header class="studio-head">
          <div class="studio-head-left">
            <h2 id="studioTitle" class="studio-title">🎙️ Studio Parents</h2>
            <span class="studio-progress-pill" id="studioProgressPill">0 / 70</span>
          </div>
          <div class="studio-head-actions">
            <button type="button" class="studio-tool-btn" id="studioExportBtn" title="Exporter mon pack voix">⬇️ Exporter</button>
            <button type="button" class="studio-tool-btn" id="studioImportBtn" title="Importer un pack voix">⬆️ Importer</button>
            <input type="file" id="studioImportInput" accept="application/json,.json" hidden>
            <button type="button" class="studio-close-btn" id="studioCloseBtn" aria-label="Fermer le studio">✕</button>
          </div>
        </header>

        <div class="studio-bar">
          <div class="studio-tabs" role="tablist">
            <button type="button" class="studio-tab is-active" data-tab="sounds" role="tab">Sons <span id="tabCountSounds"></span></button>
            <button type="button" class="studio-tab" data-tab="words" role="tab">Mots <span id="tabCountWords"></span></button>
            <button type="button" class="studio-tab" data-tab="phrases" role="tab">Phrases <span id="tabCountPhrases"></span></button>
          </div>

          <div class="studio-filters">
            <button type="button" class="studio-chip is-active" data-filter="active">Paniers actifs</button>
            <button type="button" class="studio-chip" data-filter="todo">À faire</button>
            <button type="button" class="studio-chip" data-filter="all">Tout</button>
          </div>
        </div>

        <div class="studio-human-banner">
          <label class="studio-human-toggle">
            <input type="checkbox" id="studioHumanOnlyChk">
            <span><strong>Mode 100% Voix Humaine</strong> — coupe complètement la voix robot (seuls vos enregistrements et les carillons en bois jouent)</span>
          </label>
          <span class="studio-toast" id="studioToast" aria-live="polite"></span>
        </div>

        <div class="studio-workspace">
          <!-- Left / Top: Spotlight Recording Booth -->
          <div class="studio-booth" id="studioBooth">
            <div class="booth-preview" id="boothPreview"></div>
            <p class="booth-tip" id="boothTip"></p>

            <div class="vu-wrap" aria-hidden="true">
              <div class="vu-fill" id="studioVuFill"></div>
            </div>

            <div class="booth-controls">
              <button type="button" class="booth-rec-btn" id="boothRecBtn">
                <span class="rec-dot"></span>
                <span id="boothRecLabel">Enregistrer</span>
              </button>
              <button type="button" class="booth-sec-btn" id="boothPlayBtn" title="Écouter">▶ Écouter</button>
              <button type="button" class="booth-del-btn" id="boothDelBtn" title="Effacer cet enregistrement" hidden>🗑️</button>
            </div>

            <div class="booth-footer">
              <label class="booth-auto-chk">
                <input type="checkbox" id="boothAutoPreviewChk" checked>
                <span>Réécouter auto</span>
              </label>
              <button type="button" class="booth-next-btn" id="boothNextBtn">Suivant à faire →</button>
            </div>
          </div>

          <!-- Right / Bottom: Item List -->
          <div class="studio-list" id="studioList" aria-label="Liste des éléments à enregistrer"></div>
        </div>
      </div>
    `;

    this.progressPill = this.overlay.querySelector('#studioProgressPill');
    this.tabCountSounds = this.overlay.querySelector('#tabCountSounds');
    this.tabCountWords = this.overlay.querySelector('#tabCountWords');
    this.tabCountPhrases = this.overlay.querySelector('#tabCountPhrases');
    this.humanOnlyChk = this.overlay.querySelector('#studioHumanOnlyChk');
    this.toastEl = this.overlay.querySelector('#studioToast');
    this.boothPreview = this.overlay.querySelector('#boothPreview');
    this.boothTip = this.overlay.querySelector('#boothTip');
    this.vuFill = this.overlay.querySelector('#studioVuFill');
    this.recBtn = this.overlay.querySelector('#boothRecBtn');
    this.recLabel = this.overlay.querySelector('#boothRecLabel');
    this.playBtn = this.overlay.querySelector('#boothPlayBtn');
    this.delBtn = this.overlay.querySelector('#boothDelBtn');
    this.nextBtn = this.overlay.querySelector('#boothNextBtn');
    this.autoPreviewChk = this.overlay.querySelector('#boothAutoPreviewChk');
    this.listEl = this.overlay.querySelector('#studioList');
    this.importInput = this.overlay.querySelector('#studioImportInput');
  }

  _bindShellEvents() {
    this.overlay.querySelector('#studioCloseBtn').addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    this.overlay.querySelectorAll('.studio-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.isRecording) this._stopRecording();
        this.activeTab = btn.dataset.tab;
        const items = this._getTabItems(this.activeTab);
        const firstTodo = items.find((i) => !hasClip(i.key)) || items[0];
        if (firstTodo) this.selectedKey = firstTodo.key;
        this.render();
      });
    });

    this.overlay.querySelectorAll('.studio-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.filterMode = btn.dataset.filter;
        const items = this._getTabItems(this.activeTab);
        if (items.length && !items.some((i) => i.key === this.selectedKey)) {
          this.selectedKey = items[0].key;
        }
        this.render();
      });
    });

    this.humanOnlyChk.addEventListener('change', () => {
      this.onHumanOnlyChange(this.humanOnlyChk.checked);
    });

    this.autoPreviewChk.addEventListener('change', () => {
      this.autoPreview = this.autoPreviewChk.checked;
    });

    this.recBtn.addEventListener('click', () => {
      unlockAudio();
      if (this.isRecording) {
        this._stopRecording();
      } else {
        this._startRecording();
      }
    });

    this.playBtn.addEventListener('click', () => {
      unlockAudio();
      this._previewItem(this._findItemByKey(this.selectedKey));
    });

    this.delBtn.addEventListener('click', async () => {
      await deleteClip(this.selectedKey);
      this._showToast('Enregistrement effacé');
      this.onClipsChanged();
      this.render();
    });

    this.nextBtn.addEventListener('click', () => {
      if (this.isRecording) this._stopRecording();
      this._selectNextTodo();
    });

    // Export voice pack (.json)
    this.overlay.querySelector('#studioExportBtn').addEventListener('click', async () => {
      const pack = await exportVoicePack();
      if (pack.count === 0) {
        this._showToast('Enregistrez au moins un son avant d’exporter.');
        return;
      }
      const blob = new Blob([JSON.stringify(pack)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `atelier-alvarez-voix-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this._showToast(`${pack.count} enregistrements exportés !`);
    });

    // Import voice pack (.json)
    this.overlay.querySelector('#studioImportBtn').addEventListener('click', () => {
      this.importInput.value = '';
      this.importInput.click();
    });

    this.importInput.addEventListener('change', async () => {
      const file = this.importInput.files && this.importInput.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        const count = await importVoicePack(data);
        this._showToast(`${count} enregistrements importés !`);
        this.onClipsChanged();
        this.render();
      } catch (_) {
        this._showToast('Impossible de lire ce fichier de voix.');
      }
    });
  }

  open() {
    document.body.classList.add('studio-open');
    this.overlay.hidden = false;
    this.humanOnlyChk.checked = Boolean(this.getStore().humanOnly);

    const items = this._getTabItems(this.activeTab);
    const firstTodo = items.find((i) => !hasClip(i.key)) || items[0];
    if (firstTodo) this.selectedKey = firstTodo.key;

    this.render();
  }

  close() {
    if (this.isRecording) this._stopRecording(true);
    this._releaseMic();
    stopSpeaking();
    document.body.classList.remove('studio-open');
    this.overlay.hidden = true;
  }

  _showToast(msg) {
    this.toastEl.textContent = msg;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastEl.textContent = '';
    }, 3200);
  }

  _selectNextTodo() {
    const items = this._getTabItems(this.activeTab);
    if (!items.length) return;
    const curIdx = items.findIndex((i) => i.key === this.selectedKey);
    // Search after current index first, then wrap around
    for (let step = 1; step <= items.length; step++) {
      const candidate = items[(curIdx + step) % items.length];
      if (!hasClip(candidate.key)) {
        this.selectedKey = candidate.key;
        this.render();
        this._scrollSelectedIntoView();
        return;
      }
    }
    // Everything in this tab is recorded — move to next item cleanly!
    this.selectedKey = items[(curIdx + 1) % items.length].key;
    this._showToast('Bravo ! Tout cet onglet est enregistré 🎉');
    this.render();
    this._scrollSelectedIntoView();
  }

  _scrollSelectedIntoView() {
    const row = this.listEl.querySelector(`[data-item-key="${this.selectedKey}"]`);
    if (row && typeof row.scrollIntoView === 'function') {
      row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  async _previewItem(item) {
    if (!item) return;
    if (hasClip(item.key)) {
      await playClip(item.key, { interrupt: true });
      return;
    }
    if (item.tab === 'sounds') {
      await speakPhoneme(item.id, { interrupt: true });
    } else if (item.tab === 'words') {
      await speakWord(item.id, item.wordObj.spoken, { interrupt: true });
    } else {
      await speakPhrase(item.id, item.phraseObj.text, { interrupt: true });
    }
  }

  // =========================================================================
  // MICROPHONE STREAM & LIVE VU METER
  // =========================================================================
  async _ensureMic() {
    if (this.micStream && this.micStream.active) {
      return this.micStream;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      this._showToast('Micro non disponible sur ce navigateur.');
      return null;
    }
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        this.analyserCtx = new Ctx();
        const src = this.analyserCtx.createMediaStreamSource(this.micStream);
        this.analyser = this.analyserCtx.createAnalyser();
        this.analyser.fftSize = 256;
        src.connect(this.analyser);
      }
      return this.micStream;
    } catch (_) {
      this._showToast('Autorisez le micro pour enregistrer votre voix.');
      return null;
    }
  }

  _releaseMic() {
    if (this.vuRaf) {
      cancelAnimationFrame(this.vuRaf);
      this.vuRaf = null;
    }
    this.vuFill.style.width = '0%';
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.analyserCtx) {
      try { this.analyserCtx.close(); } catch (_) {}
      this.analyserCtx = null;
      this.analyser = null;
    }
  }

  _startVuLoop() {
    if (!this.analyser) return;
    if (this.analyserCtx && this.analyserCtx.state === 'suspended') {
      this.analyserCtx.resume().catch(() => {});
    }
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    const loop = () => {
      if (!this.isRecording || !this.analyser) {
        this.vuFill.style.width = '0%';
        return;
      }
      this.analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const pct = Math.min(100, Math.round(rms * 380));
      this.vuFill.style.width = `${pct}%`;
      this.vuRaf = requestAnimationFrame(loop);
    };
    this.vuRaf = requestAnimationFrame(loop);
  }

  async _startRecording() {
    stopSpeaking();
    const stream = await this._ensureMic();
    if (!stream) return;

    const targetKey = this.selectedKey;
    const mimeType = pickRecorderMimeType();
    const chunks = [];

    try {
      this.recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    } catch (_) {
      this.recorder = new MediaRecorder(stream);
    }

    this.isRecording = true;
    this.recStartMs = performance.now();
    this.recBtn.classList.add('is-recording');
    this.recLabel.textContent = 'Stop (0.0 s)';

    this.recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    this.recorder.onstop = async () => {
      this.isRecording = false;
      clearTimeout(this.recAutoStopTimer);
      clearInterval(this.recTimerInterval);
      this.recBtn.classList.remove('is-recording');
      this.vuFill.style.width = '0%';

      if (this._discardNextRec) {
        this._discardNextRec = false;
        return;
      }

      if (chunks.length) {
        const blob = new Blob(chunks, { type: this.recorder.mimeType || mimeType || 'audio/webm' });
        await saveClip(targetKey, blob);
        this.onClipsChanged();
        this.render();
        if (this.autoPreview) {
          playClip(targetKey, { interrupt: true });
        }
      }
    };

    this.recorder.start();
    this._startVuLoop();

    this.recTimerInterval = setInterval(() => {
      const sec = ((performance.now() - this.recStartMs) / 1000).toFixed(1);
      this.recLabel.textContent = `Stop (${sec} s)`;
    }, 100);

    // Safety cap at 4.5s so a parent never records silence accidentally
    this.recAutoStopTimer = setTimeout(() => {
      if (this.isRecording) this._stopRecording();
    }, 4500);
  }

  _stopRecording(discard = false) {
    this._discardNextRec = discard;
    clearTimeout(this.recAutoStopTimer);
    clearInterval(this.recTimerInterval);
    if (this.recorder && this.recorder.state === 'recording') {
      try { this.recorder.stop(); } catch (_) {}
    } else {
      this.isRecording = false;
      this.recBtn.classList.remove('is-recording');
    }
  }

  // =========================================================================
  // RENDERING
  // =========================================================================
  render() {
    const all = this._buildAllItems();
    const sDone = all.sounds.filter((i) => hasClip(i.key)).length;
    const wDone = all.words.filter((i) => hasClip(i.key)).length;
    const pDone = all.phrases.filter((i) => hasClip(i.key)).length;
    const totalDone = sDone + wDone + pDone;
    const totalAll = all.sounds.length + all.words.length + all.phrases.length;

    this.progressPill.textContent = `${totalDone} / ${totalAll} enregistrés`;
    this.tabCountSounds.textContent = `(${sDone}/${all.sounds.length})`;
    this.tabCountWords.textContent = `(${wDone}/${all.words.length})`;
    this.tabCountPhrases.textContent = `(${pDone}/${all.phrases.length})`;

    this.overlay.querySelectorAll('.studio-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === this.activeTab);
    });
    this.overlay.querySelectorAll('.studio-chip').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.filter === this.filterMode);
      if (btn.dataset.filter === 'active') {
        btn.hidden = this.activeTab === 'phrases';
      }
    });

    // Render Spotlight Booth
    const cur = this._findItemByKey(this.selectedKey);
    const recorded = hasClip(cur.key);

    if (cur.tab === 'sounds') {
      this.boothPreview.innerHTML = `
        <div class="booth-sound-tile role-tile-${cur.role}">${cur.title}</div>
        <div class="booth-meta">
          <div class="booth-name">Son « ${cur.title} »</div>
          <div class="booth-sub">${cur.sub}</div>
          <span class="booth-badge ${recorded ? 'is-ok' : ''}">${recorded ? '✓ Ma voix enregistrée' : 'Voix par défaut (robot)'}</span>
        </div>
      `;
    } else if (cur.tab === 'words') {
      const vis = getWordVisual(cur.wordObj.icon);
      this.boothPreview.innerHTML = `
        <div class="booth-word-medallion" style="background:${vis.bg}">${vis.emoji}</div>
        <div class="booth-meta">
          <div class="booth-name">${renderColoredWordHTML(cur.wordObj.tokens)}</div>
          <div class="booth-sub">${cur.sub}</div>
          <span class="booth-badge ${recorded ? 'is-ok' : ''}">${recorded ? '✓ Ma voix enregistrée' : 'Voix par défaut (robot)'}</span>
        </div>
      `;
    } else {
      this.boothPreview.innerHTML = `
        <div class="booth-phrase-box">
          <div class="booth-phrase-quote">« ${cur.phraseObj.text} »</div>
          <span class="booth-badge ${recorded ? 'is-ok' : ''}">${recorded ? '✓ Ma voix enregistrée' : 'Voix par défaut (robot)'}</span>
        </div>
      `;
    }

    this.boothTip.textContent = cur.tip;
    if (!this.isRecording) {
      this.recLabel.textContent = recorded ? 'Refaire' : 'Enregistrer';
    }
    this.delBtn.hidden = !recorded;

    // Render Scrollable List
    const items = this._getTabItems(this.activeTab);
    if (!items.length) {
      this.listEl.innerHTML = `<div class="studio-empty">Tout est déjà enregistré dans cette vue 🎉</div>`;
      return;
    }

    this.listEl.innerHTML = items
      .map((it) => {
        const isDone = hasClip(it.key);
        const isSel = it.key === this.selectedKey;
        let leftHtml = '';
        if (it.tab === 'sounds') {
          leftHtml = `
            <span class="row-sound-chip role-bg-${it.role}">${it.title}</span>
            <span class="row-text"><strong>${it.title}</strong> · ${it.sub}</span>
          `;
        } else if (it.tab === 'words') {
          const vis = getWordVisual(it.wordObj.icon);
          leftHtml = `
            <span class="row-emoji">${vis.emoji}</span>
            <span class="row-text">${renderColoredWordHTML(it.wordObj.tokens)}</span>
          `;
        } else {
          leftHtml = `
            <span class="row-emoji">💬</span>
            <span class="row-text"><strong>${it.title}</strong></span>
          `;
        }

        return `
          <div class="studio-row ${isSel ? 'is-selected' : ''} ${isDone ? 'is-done' : ''}" data-item-key="${it.key}">
            <button type="button" class="studio-row-select" data-select-key="${it.key}">
              ${leftHtml}
            </button>
            <span class="row-status" title="${isDone ? 'Enregistré' : 'Non enregistré'}">${isDone ? '✓' : '○'}</span>
            <button type="button" class="row-play-btn" data-play-key="${it.key}" aria-label="Écouter">▶</button>
          </div>
        `;
      })
      .join('');

    this.listEl.querySelectorAll('[data-select-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.isRecording) this._stopRecording();
        this.selectedKey = btn.dataset.selectKey;
        this.render();
      });
    });

    this.listEl.querySelectorAll('[data-play-key]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        unlockAudio();
        this._previewItem(this._findItemByKey(btn.dataset.playKey));
      });
    });
  }
}
