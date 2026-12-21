/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Web Audio Cues, French TTS & Timed Steps Engine
   ═══════════════════════════════════════════════ */

let sharedAudioCtx = null;
let cachedFrVoice = null;

export function getSharedAudioContext() {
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

export function playToneSequence(notes, volume = 0.08, type = 'sine') {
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

export function playShortCueBeep(freq = 660) {
  try { if (navigator.vibrate) navigator.vibrate(45); } catch (_) {}
  playToneSequence([[freq, 0, 0.1]], 0.07, 'sine');
}

export function playCountdownTick() {
  try { if (navigator.vibrate) navigator.vibrate(25); } catch (_) {}
  playToneSequence([[523.25, 0, 0.075]], 0.07, 'triangle');
}

export function playGoBeep() {
  try { if (navigator.vibrate) navigator.vibrate(80); } catch (_) {}
  playToneSequence([[659.25, 0, 0.09], [880, 0.09, 0.16]], 0.1, 'sine');
}

export function playPhaseSwitchBeep() {
  try { if (navigator.vibrate) navigator.vibrate([60, 50, 60]); } catch (_) {}
  playToneSequence([[739.99, 0, 0.1], [987.77, 0.12, 0.15]], 0.09, 'sine');
}

export function playExerciseCompleteChime() {
  try { if (navigator.vibrate) navigator.vibrate([100, 60, 100, 60, 140]); } catch (_) {}
  playToneSequence([
    [880, 0, 0.11],
    [1046.5, 0.12, 0.11],
    [1318.51, 0.24, 0.22]
  ], 0.095, 'sine');
}

export function playTimerDoneFeedback() {
  try {
    if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
  } catch (_) {}
  playToneSequence([
    [880, 0, 0.12],
    [1046.5, 0.14, 0.12]
  ], 0.08, 'sine');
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
  getSharedAudioContext();
  pickFrenchVoice();
}

export function cancelSpeech() {
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (_) {}
  }
}

export function speakText(text, ttsEnabled) {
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
  if (step.sound === 'complete') playExerciseCompleteChime();
  else if (step.sound === 'go') playGoBeep();
  else if (step.sound === 'switch') playPhaseSwitchBeep();
  else playShortCueBeep(520);
  if (step.speech) speakText(step.speech, ttsEnabled);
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
