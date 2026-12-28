/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Web Audio Cues, French TTS & Timed Steps Engine
   ═══════════════════════════════════════════════ */

let sharedAudioCtx = null;
let sharedAudioMaster = null;
let cachedFrVoice = null;
let pendingSpeechTimer = null;
let testSeqTimers = [];
let soundMuted = false;

export function setAudioMuted(muted) {
  soundMuted = Boolean(muted);
}

function ensureAudioGraph(ctx) {
  if (!ctx) return null;
  if (sharedAudioMaster && sharedAudioMaster.context === ctx) {
    return sharedAudioMaster;
  }
  try {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-16, ctx.currentTime);
    comp.knee.setValueAtTime(12, ctx.currentTime);
    comp.ratio.setValueAtTime(10, ctx.currentTime);
    comp.attack.setValueAtTime(0.002, ctx.currentTime);
    comp.release.setValueAtTime(0.14, ctx.currentTime);

    const master = ctx.createGain();
    master.gain.setValueAtTime(1.0, ctx.currentTime);

    comp.connect(master);
    master.connect(ctx.destination);
    sharedAudioMaster = comp;
    return comp;
  } catch (_) {
    return ctx.destination;
  }
}

export function getSharedAudioContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
    sharedAudioMaster = null;
  }
  if (sharedAudioCtx.state === 'suspended' || sharedAudioCtx.state === 'interrupted') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a sequence of punchy, phone-speaker-friendly notes routed through a
 * dynamics compressor so cues stay loud and clear in noisy gym environments.
 * Each tuple: [freqHz, offsetSec, durSec, optionalWave, optionalVolume]
 */
export function playToneSequence(notes, volume = 0.42, type = 'triangle', forceAudible = false) {
  if (soundMuted && !forceAudible) return;
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    const schedule = () => {
      try {
        const dest = ensureAudioGraph(ctx) || ctx.destination;
        const now = ctx.currentTime;
        notes.forEach(([freq, offsetSec, durSec, waveOverride, volOverride]) => {
          const startAt = now + offsetSec;
          const dur = Math.max(0.03, durSec);
          const peak = Math.min(0.95, Math.max(0.05, volOverride ?? volume));
          const wave = waveOverride || type;

          const osc = ctx.createOscillator();
          const harmonic = ctx.createOscillator();
          const env = ctx.createGain();
          const harmGain = ctx.createGain();

          osc.type = wave;
          osc.frequency.setValueAtTime(freq, startAt);

          // Subtle upper harmonic makes tiny phone speakers cut through ambient noise
          harmonic.type = 'sine';
          harmonic.frequency.setValueAtTime(freq * 2, startAt);
          harmGain.gain.setValueAtTime(0.32, startAt);

          env.gain.setValueAtTime(0.001, startAt);
          env.gain.linearRampToValueAtTime(peak, startAt + 0.008);
          env.gain.setValueAtTime(peak * 0.9, startAt + dur * 0.55);
          env.gain.exponentialRampToValueAtTime(0.001, startAt + dur);

          osc.connect(env);
          harmonic.connect(harmGain);
          harmGain.connect(env);
          env.connect(dest);

          osc.onended = () => {
            try {
              osc.disconnect();
              harmonic.disconnect();
              harmGain.disconnect();
              env.disconnect();
            } catch (_) {}
          };

          osc.start(startAt);
          harmonic.start(startAt);
          osc.stop(startAt + dur + 0.02);
          harmonic.stop(startAt + dur + 0.02);
        });
      } catch (_) {}
    };

    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().then(schedule).catch(schedule);
    } else {
      schedule();
    }
  } catch (_) {}
}

export function playShortCueBeep(freq = 880) {
  try { if (navigator.vibrate) navigator.vibrate(60); } catch (_) {}
  playToneSequence([[freq, 0, 0.14, 'triangle', 0.42]], 0.42, 'triangle');
}

export function playCountdownTick(secLeft = 3, forceAudible = false) {
  try { if (navigator.vibrate) navigator.vibrate(secLeft === 1 ? 95 : 65); } catch (_) {}
  const freq = secLeft === 1 ? 1318.51 : (secLeft === 2 ? 1046.5 : 880);
  const dur = secLeft === 1 ? 0.18 : 0.14;
  playToneSequence([
    [freq, 0, dur, 'square', 0.34],
    [freq, 0, dur + 0.02, 'triangle', 0.48]
  ], 0.48, 'triangle', forceAudible);
}

export function playGoBeep() {
  try { if (navigator.vibrate) navigator.vibrate([110, 45, 110]); } catch (_) {}
  playToneSequence([
    [880, 0, 0.13, 'triangle', 0.46],
    [1318.51, 0.13, 0.24, 'triangle', 0.56],
    [1760, 0.13, 0.24, 'sine', 0.3]
  ], 0.52, 'triangle');
}

export function playPhaseSwitchBeep() {
  try { if (navigator.vibrate) navigator.vibrate([90, 55, 110]); } catch (_) {}
  playToneSequence([
    [987.77, 0, 0.14, 'triangle', 0.46],
    [1479.98, 0.15, 0.22, 'triangle', 0.54]
  ], 0.5, 'triangle');
}

export function playExerciseCompleteChime() {
  try { if (navigator.vibrate) navigator.vibrate([180, 70, 180, 70, 300]); } catch (_) {}
  // Bright 3-hit rising gym bell alarm with resonant chord tail (~1.0 s)
  playToneSequence([
    [1046.5, 0.00, 0.20, 'triangle', 0.56],
    [1046.5, 0.00, 0.16, 'square', 0.22],
    [1318.51, 0.22, 0.22, 'triangle', 0.60],
    [1318.51, 0.22, 0.18, 'square', 0.22],
    [1567.98, 0.44, 0.56, 'triangle', 0.66],
    [2093.00, 0.44, 0.52, 'sine', 0.42]
  ], 0.62, 'triangle');
}

export function playTimerDoneFeedback(forceAudible = false) {
  try {
    if (navigator.vibrate) navigator.vibrate([220, 80, 220, 80, 340]);
  } catch (_) {}
  // Unmistakable 3-pulse end-of-rest bell alarm (~1.05 s)
  playToneSequence([
    [1046.5, 0.00, 0.18, 'triangle', 0.58],
    [1046.5, 0.00, 0.14, 'square', 0.26],
    [1318.51, 0.22, 0.18, 'triangle', 0.62],
    [1318.51, 0.22, 0.14, 'square', 0.26],
    [1567.98, 0.44, 0.60, 'triangle', 0.68],
    [2093.00, 0.44, 0.56, 'sine', 0.44]
  ], 0.64, 'triangle', forceAudible);
}

export function playTestTimerSequence() {
  testSeqTimers.forEach((id) => clearTimeout(id));
  testSeqTimers = [];
  unlockAudioAndSpeech();
  testSeqTimers.push(setTimeout(() => playCountdownTick(3, true), 0));
  testSeqTimers.push(setTimeout(() => playCountdownTick(2, true), 650));
  testSeqTimers.push(setTimeout(() => playCountdownTick(1, true), 1300));
  testSeqTimers.push(setTimeout(() => playTimerDoneFeedback(true), 1950));
}

export function cleanSpeechName(raw) {
  return String(raw || '')
    .replace(/\(en sortie de #[0-9]+\)/gi, '')
    .replace(/#[0-9]+/g, '')
    .replace(/90\/90/g, '90 90')
    .replace(/\s+/g, ' ')
    .trim();
}

export function pickFrenchVoice() {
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

export function unlockAudioAndSpeech() {
  const ctx = getSharedAudioContext();
  if (ctx) {
    try {
      ensureAudioGraph(ctx);
      // 1-sample silent buffer unlocks iOS Safari / Android Web Audio reliably
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch (_) {}
  }
  pickFrenchVoice();
}

export function cancelSpeech() {
  if (pendingSpeechTimer) {
    clearTimeout(pendingSpeechTimer);
    pendingSpeechTimer = null;
  }
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (_) {}
  }
}

export function speakText(text, ttsEnabled, delayMs = 0) {
  if (!ttsEnabled || !text || !('speechSynthesis' in window)) return;
  if (pendingSpeechTimer) {
    clearTimeout(pendingSpeechTimer);
    pendingSpeechTimer = null;
  }
  const doSpeak = () => {
    pendingSpeechTimer = null;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      // Small 45ms gap prevents Chrome Android / Safari from silently dropping utterances after cancel()
      pendingSpeechTimer = setTimeout(() => {
        pendingSpeechTimer = null;
        try {
          const utter = new SpeechSynthesisUtterance(String(text));
          utter.lang = 'fr-FR';
          const voice = pickFrenchVoice();
          if (voice) utter.voice = voice;
          utter.rate = 1.04;
          utter.pitch = 1.0;
          utter.volume = 1.0;
          synth.speak(utter);
        } catch (_) {}
      }, 45);
    } catch (_) {}
  };
  if (delayMs > 0) {
    pendingSpeechTimer = setTimeout(doSpeak, delayMs);
  } else {
    doSpeak();
  }
}

export function buildTimedSteps(ex, sIdx, durationSec, options = {}) {
  const steps = [];
  const spokenName = cleanSpeechName(ex.name);
  const shortSupport = ex.note ? ex.note.split('·')[0].trim() : '';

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

  // Multi-phase exercise (scales proportionally when user adjusts durationSec via stepper or input)
  if (Array.isArray(ex.phases) && ex.phases.length > 0) {
    const baseSum = ex.phases.reduce((acc, p) => acc + Math.max(3, Number(p.sec) || 15), 0);
    let scaledPhases;
    if (durationSec > 0 && Math.abs(durationSec - baseSum) >= 1) {
      scaledPhases = ex.phases.map((p) => ({
        ...p,
        sec: Math.max(5, Math.round((Math.max(3, Number(p.sec) || 15) * durationSec) / baseSum))
      }));
      const scaledSum = scaledPhases.reduce((acc, p) => acc + p.sec, 0);
      const diff = durationSec - scaledSum;
      if (scaledPhases.length > 0 && scaledPhases[scaledPhases.length - 1].sec + diff >= 3) {
        scaledPhases[scaledPhases.length - 1].sec += diff;
      }
    } else {
      scaledPhases = ex.phases.map((p) => ({ ...p, sec: Math.max(3, Number(p.sec) || 15) }));
    }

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
      scaledPhases.forEach((p, pIdx) => {
        const pSec = p.sec;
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

  const spokenDuration = ex.isMinutes
    ? `${Math.max(1, Math.round(durationSec / 60))} minutes`
    : `${durationSec} secondes`;

  steps.push({
    kind: 'hold',
    badge: 'EN COURS',
    sub: ex.cue || 'Respiration fluide et contrôle',
    sec: durationSec,
    speech: `C’est parti ! ${spokenDuration}.`,
    sound: 'go'
  });
  return steps;
}

export function triggerStepFeedback(step, ttsEnabled) {
  if (!step) return;
  let speechDelay = 200;
  if (step.sound === 'complete') {
    playExerciseCompleteChime();
    speechDelay = 800;
  } else if (step.sound === 'go') {
    playGoBeep();
    speechDelay = 380;
  } else if (step.sound === 'switch') {
    playPhaseSwitchBeep();
    speechDelay = 380;
  } else {
    playShortCueBeep(520);
    speechDelay = 200;
  }
  if (step.speech) speakText(step.speech, ttsEnabled, speechDelay);
}

/**
 * Multi-phase catch-up helper for wake-from-background:
 * advances stepIndex across all elapsed phases cleanly without skipping the clock.
 */
export function advanceTimedStateForElapsed(t, now) {
  let advanced = 0;
  while (now >= t.phaseEndTime) {
    if (t.stepIndex + 1 < t.steps.length) {
      t.stepIndex++;
      const nextStep = t.steps[t.stepIndex];
      t.phaseStartTime = t.phaseEndTime;
      t.phaseEndTime = t.phaseStartTime + nextStep.sec * 1000;
      t.lastTickSec = null;
      advanced++;
    } else {
      return { completed: true, advanced, currentStep: t.steps[t.stepIndex] };
    }
  }
  return { completed: false, advanced, currentStep: t.steps[t.stepIndex] };
}
