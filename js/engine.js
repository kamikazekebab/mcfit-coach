/* ==========================================================================
   McFit Coach v2 – Trainings-, Equipment- & Top-Set-Autoregulations-Engine
   ========================================================================== */

import { EXERCISES, TRAINING_PLANS, LEGACY_ID_MAP } from './catalog.js';

export function getActivePlan(appState) {
  const id = appState?.training?.activePlanId || 'gk_hybrid';
  return TRAINING_PLANS[id] || TRAINING_PLANS.gk_hybrid;
}

export function getActiveDayKey(appState) {
  const plan = getActivePlan(appState);
  const cand = appState?.training?.nextWorkout;
  if (cand && plan.days[cand]) return cand;
  return plan.dayOrder[0];
}

export function getNextDayKey(appState, currentDayKey) {
  const plan = getActivePlan(appState);
  const idx = plan.dayOrder.indexOf(currentDayKey);
  if (idx === -1) return plan.dayOrder[0];
  return plan.dayOrder[(idx + 1) % plan.dayOrder.length];
}

export function formatKg(num) {
  const n = Number(num);
  if (isNaN(n)) return '0';
  return n.toLocaleString('de-DE', {
    minimumFractionDigits: n % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 2
  });
}

export function getExerciseDef(exId, appState) {
  if (EXERCISES[exId]) return EXERCISES[exId];
  if (appState?.customExercises?.[exId]) return appState.customExercises[exId];
  const mapped = LEGACY_ID_MAP[exId];
  if (mapped && EXERCISES[mapped]) return EXERCISES[mapped];
  return {
    id: exId,
    name: exId,
    shortName: exId,
    equipment: 'machine',
    defaultWeight: 30,
    core: false,
    isolation: false,
    warmup: false,
    cues: ['Kontrollierte Ausführung über vollen Bewegungsradius.'],
    why: 'Individuell ergänzte Übung.',
    mobility: 'Gelenkachsen sauber ausrichten.'
  };
}

export function getSlotSelectedExId(slotObj, appState) {
  const chosen = appState?.slotSelections?.[slotObj.slotId];
  if (chosen && (EXERCISES[chosen] || appState?.customExercises?.[chosen])) {
    return chosen;
  }
  return slotObj.defaultExId;
}

export function getExerciseProfile(exId, appState) {
  const ex = getExerciseDef(exId, appState);
  const overrides = appState?.equipmentOverrides?.[exId] || {};
  return {
    exId: ex.id,
    equipment: overrides.equipment || ex.equipment || 'machine',
    ratio: overrides.ratio || ex.defaultRatio || '1:1',
    bilateralDumbbell: overrides.bilateralDumbbell ?? Boolean(ex.bilateralDumbbell),
    machineHalfStep: Boolean(overrides.machineHalfStep),
    plateBaseWeight: ex.plateBaseWeight ?? 20
  };
}

export function getValidWeightTable(profile, microPlates, maxWeight = 360) {
  const weights = [];
  if (profile.equipment === 'barbell') {
    const startW = profile.plateBaseWeight || 20;
    if (microPlates) {
      for (let base = startW; base <= maxWeight; base += 5) {
        [0, 1.0, 2.5, 3.5].forEach((offset) => {
          const w = Number((base + offset).toFixed(2));
          if (w <= maxWeight) weights.push(w);
        });
      }
    } else {
      for (let w = startW; w <= maxWeight; w += 2.5) {
        weights.push(Number(w.toFixed(2)));
      }
    }
  } else if (profile.equipment === 'dumbbell') {
    for (let w = 2; w <= 70; w += 2) {
      weights.push(w);
    }
  } else if (profile.equipment === 'cable') {
    for (let w = 5; w <= 160; w += 5) {
      weights.push(w);
    }
  } else {
    const step = profile.machineHalfStep ? 2.5 : 5;
    for (let w = 5; w <= 280; w += step) {
      weights.push(Number(w.toFixed(2)));
    }
  }
  return weights;
}

export function snapToValidWeight(targetWeight, profile, microPlates) {
  const table = getValidWeightTable(profile, microPlates);
  if (table.length === 0) return targetWeight;
  let best = table[0];
  let bestDiff = Math.abs(targetWeight - best);
  for (let i = 1; i < table.length; i++) {
    const diff = Math.abs(targetWeight - table[i]);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = table[i];
    }
  }
  return best;
}

export function stepWeight(currentWeight, profile, steps, microPlates) {
  const table = getValidWeightTable(profile, microPlates);
  if (steps === 0) return snapToValidWeight(currentWeight, profile, microPlates);

  if (steps > 0) {
    let idx = table.findIndex((w) => w > currentWeight + 0.001);
    if (idx === -1) idx = table.length - 1;
    const targetIdx = Math.min(table.length - 1, idx + (steps - 1));
    return table[targetIdx];
  } else {
    let idx = -1;
    for (let i = table.length - 1; i >= 0; i--) {
      if (table[i] < currentWeight - 0.001) {
        idx = i;
        break;
      }
    }
    if (idx === -1) idx = 0;
    const targetIdx = Math.max(0, idx + (steps + 1));
    return table[targetIdx];
  }
}

export function getEffectiveWeight(displayWeight, profile) {
  if (profile.equipment === 'cable' && profile.ratio === '2:1') {
    return Number((displayWeight * 0.5).toFixed(2));
  }
  return Number(displayWeight);
}

export function computeE1RM(displayWeight, reps, rir, profile) {
  const eff = getEffectiveWeight(displayWeight, profile);
  return Number((eff * (1 + (Number(reps) + Number(rir)) / 30)).toFixed(2));
}

export function roundTo2_5(val, minBar = 20) {
  return Math.max(minBar, Math.round(val / 2.5) * 2.5);
}

export function getPlateBadges(totalKg, profile) {
  const base = profile?.plateBaseWeight || 20;
  if (totalKg <= base) {
    return [{ label: `Nur ${base} kg Basis/Stange`, cls: 'plate-bar', isEmpty: true }];
  }
  let rem = Number(((totalKg - base) / 2).toFixed(3));
  const specs = [
    { p: 20, cls: 'plate-20' },
    { p: 15, cls: 'plate-15' },
    { p: 10, cls: 'plate-10' },
    { p: 5, cls: 'plate-5' },
    { p: 2.5, cls: 'plate-25' },
    { p: 1.25, cls: 'plate-125' },
    { p: 0.5, cls: 'plate-05' }
  ];
  const out = [];
  specs.forEach(({ p, cls }) => {
    let count = 0;
    while (rem >= p - 0.001) {
      count++;
      rem = Number((rem - p).toFixed(3));
    }
    if (count > 0) {
      out.push({
        kg: p,
        count,
        cls,
        label: count > 1 ? `${count}×${formatKg(p)}` : `${formatKg(p)}`
      });
    }
  });
  return out;
}

export function formatEquipmentSummary(profile, microPlates) {
  if (profile.equipment === 'barbell') {
    return microPlates ? 'Langhantel + Micro (0,5 kg)' : 'Langhantel (2,5 kg)';
  }
  if (profile.equipment === 'dumbbell') {
    return profile.bilateralDumbbell ? 'Kurzhanteln (je Hand · 2 kg)' : 'Kurzhantel einarmig (2 kg)';
  }
  if (profile.equipment === 'cable') {
    return profile.ratio === '2:1' ? 'Kabel 2:1 (5 kg = 2,5 kg eff.)' : 'Kabel 1:1 (5 kg)';
  }
  return profile.machineHalfStep ? 'Maschine (2,5 kg)' : 'Maschine (5 kg)';
}

/* --- Smart-Re-Entry & Mesozyklus --- */
export function getDaysSinceLastWorkout(appState) {
  const sim = appState.training.simulatedPauseDays;
  if (sim !== null && sim !== '' && !isNaN(sim)) {
    return Math.max(0, Number(sim));
  }
  if (!appState.workouts || appState.workouts.length === 0) return 0;
  const last = appState.workouts[appState.workouts.length - 1];
  const diffMs = Date.now() - Date.parse(last.timestamp);
  return Math.max(0, Math.floor(diffMs / 86400000));
}

export function getReEntryState(appState) {
  const days = getDaysSinceLastWorkout(appState);
  const hasHistory = appState.workouts.length > 0;
  const hasSim = appState.training.simulatedPauseDays !== null && appState.training.simulatedPauseDays !== '';

  if (!hasHistory && !hasSim) {
    return {
      days: 0,
      type: 'normal',
      label: 'Bereit für den Start',
      desc: '',
      weightFactor: 1,
      setDelta: 0,
      maxSets: null,
      extraWarmup: false,
      resetsFatigue: false
    };
  }

  if (appState.training.rampUpRemaining > 0 && days < 14) {
    return {
      days,
      type: 'rampup',
      label: `Ramp-Up (${3 - appState.training.rampUpRemaining}/2)`,
      desc: 'Sanfter Wiedereinstieg nach Pause: 87,5 % Gewicht, max. 2 Arbeitssätze @ 3 RIR.',
      weightFactor: 0.875,
      setDelta: 0,
      maxSets: 2,
      extraWarmup: true,
      resetsFatigue: true
    };
  }

  if (days >= 14) {
    return {
      days,
      type: 'rampup',
      label: `${days}d Pause → Ramp-Up (2 Einheiten)`,
      desc: 'Start bei 87,5 % des Arbeitsgewichts mit max. 2 Sätzen @ 3 RIR – verhindert Überlastung & extremen Muskelkater.',
      weightFactor: 0.875,
      setDelta: 0,
      maxSets: 2,
      extraWarmup: true,
      resetsFatigue: true
    };
  }

  if (days >= 6) {
    return {
      days,
      type: 'primer',
      label: `${days}d Pause → Primer-Einheit`,
      desc: 'Heute −6 % Gewicht und −1 Arbeitssatz @ 2–3 RIR für optimalen Wiedereinstieg ohne starken Muskelkater.',
      weightFactor: 0.94,
      setDelta: -1,
      maxSets: null,
      extraWarmup: false,
      resetsFatigue: true
    };
  }

  if (days >= 3) {
    return {
      days,
      type: 'supercomp',
      label: `${days}d Pause → Superkompensation`,
      desc: '100 % Arbeitsgewicht + 1 zusätzlicher Aufwärmsatz bei der ersten Grundübung.',
      weightFactor: 1,
      setDelta: 0,
      maxSets: null,
      extraWarmup: true,
      resetsFatigue: false
    };
  }

  return {
    days,
    type: 'normal',
    label: days === 0 ? 'Heute aktiv' : `${days}d seit letztem Training`,
    desc: '',
    weightFactor: 1,
    setDelta: 0,
    maxSets: null,
    extraWarmup: false,
    resetsFatigue: false
  };
}

export function getMesocyclePhase(appState) {
  const unit = appState.training.mesocycleUnit;
  if (appState.training.deloadRemaining > 0) {
    const step = appState.training.deloadRemaining === 2 ? 1 : 2;
    return {
      key: 'deload',
      label: `Deload ${step}/2`,
      hint: '−10 % Gewicht · −40 % Sätze · 3–4 RIR'
    };
  }
  if (unit <= 6) {
    return {
      key: 'accumulation',
      label: 'Akkumulation',
      hint: 'Einheit 1–6 · +1 RIR Reserve & saubere Technik'
    };
  }
  if (unit <= 14) {
    return {
      key: 'progression',
      label: 'Progression',
      hint: 'Einheit 7–14 · Reguläres Ziel-RIR'
    };
  }
  return {
    key: 'peak',
    label: 'Peak-Phase',
    hint: 'Einheit 15–18 · Hohe Intensität (0–2 RIR)'
  };
}

export function getExercisePrescription(exId, appState, options = {}) {
  const ex = getExerciseDef(exId, appState);
  const profile = getExerciseProfile(exId, appState);
  const mode = appState.training.mode || 'hybrid';
  const phase = getMesocyclePhase(appState);
  const reEntry = options.reEntry || getReEntryState(appState);
  const isDeload = appState.training.deloadRemaining > 0;
  const reduceSets = Boolean(options.reduceSetsByOne);
  const microPlates = Boolean(appState.profile.microPlates);

  let rangeMin = 8;
  let rangeMax = 12;
  let baseSets = 3;
  let baseRIR = 2;
  let restSec = 105;

  if (mode === 'hybrid') {
    if (ex.core) {
      rangeMin = 5;
      rangeMax = 8;
      baseSets = 3;
      baseRIR = 2;
      restSec = 165;
    } else if (ex.isolation) {
      rangeMin = 10;
      rangeMax = 15;
      baseSets = 3;
      baseRIR = 1;
      restSec = 75;
    } else {
      rangeMin = 8;
      rangeMax = 12;
      baseSets = 3;
      baseRIR = 2;
      restSec = 105;
    }
  } else if (mode === 'powerlifting') {
    if (ex.core && profile.equipment === 'barbell') {
      rangeMin = 3;
      rangeMax = 6;
      baseSets = 4;
      baseRIR = 2;
      restSec = 210;
    } else if (ex.core) {
      rangeMin = 5;
      rangeMax = 8;
      baseSets = 3;
      baseRIR = 2;
      restSec = 165;
    } else {
      rangeMin = 8;
      rangeMax = 12;
      baseSets = 3;
      baseRIR = 2;
      restSec = 105;
    }
  } else if (mode === 'bodybuilding') {
    if (ex.core) {
      rangeMin = 6;
      rangeMax = 10;
      baseSets = 3;
      baseRIR = 2;
      restSec = 135;
    } else {
      rangeMin = 10;
      rangeMax = 15;
      baseSets = 3;
      baseRIR = 1;
      restSec = 80;
    }
  }

  let targetRIRMin = baseRIR;
  let targetRIRLabel = `${baseRIR} RIR`;

  if (phase.key === 'accumulation') {
    targetRIRMin = Math.min(4, baseRIR + 1);
    targetRIRLabel = `${targetRIRMin} RIR`;
  } else if (phase.key === 'progression') {
    targetRIRMin = baseRIR;
    targetRIRLabel = `${baseRIR}–${baseRIR + 1} RIR`;
  } else if (phase.key === 'peak') {
    targetRIRMin = ex.core ? 1 : 0;
    targetRIRLabel = ex.core ? '1–2 RIR' : '0–1 RIR';
  }

  const prog = appState.progressionByExercise[exId] || {
    weight: ex.defaultWeight,
    targetReps: null
  };

  const baseWeight = snapToValidWeight(prog.weight ?? ex.defaultWeight, profile, microPlates);
  let targetWeight = baseWeight;
  let setsCount = baseSets;
  let activeModifier = null;

  if (isDeload) {
    targetWeight = snapToValidWeight(baseWeight * 0.9, profile, microPlates);
    setsCount = Math.max(1, Math.round(baseSets * 0.6));
    targetRIRMin = 3;
    targetRIRLabel = '3–4 RIR';
    activeModifier = { type: 'deload', badge: 'Deload (−10 %)' };
  } else if (reEntry.type === 'rampup') {
    targetWeight = snapToValidWeight(baseWeight * reEntry.weightFactor, profile, microPlates);
    setsCount = Math.min(reEntry.maxSets || 2, baseSets);
    targetRIRMin = 3;
    targetRIRLabel = '3 RIR';
    activeModifier = { type: 'rampup', badge: 'Ramp-Up (87,5 %)' };
  } else if (reEntry.type === 'primer') {
    targetWeight = snapToValidWeight(baseWeight * reEntry.weightFactor, profile, microPlates);
    setsCount = Math.max(1, baseSets + reEntry.setDelta);
    targetRIRMin = 2;
    targetRIRLabel = '2–3 RIR';
    activeModifier = { type: 'primer', badge: 'Primer (−6 %)' };
  }

  if (reduceSets && !isDeload && reEntry.type !== 'rampup') {
    setsCount = Math.max(1, setsCount - 1);
  }

  const targetReps = prog.targetReps
    ? Math.max(rangeMin, Math.min(rangeMax, prog.targetReps))
    : rangeMin;

  return {
    rangeMin,
    rangeMax,
    setsCount,
    targetRIRMin,
    targetRIRLabel,
    restSec,
    targetWeight,
    baseWeight,
    targetReps,
    activeModifier
  };
}

export function buildWarmupSets(workWeight, profile, age = 35, extraWarmup = false) {
  const minBar = profile?.plateBaseWeight || 20;
  if (workWeight <= minBar + 2.5) {
    return [{ id: 'w1', label: 'Aufwärmsatz', weight: minBar, reps: 10, done: false }];
  }

  const s1 = minBar;
  const s2 = roundTo2_5(workWeight * 0.5, minBar);
  const s3 = roundTo2_5(workWeight * 0.7, minBar);
  const s4 = roundTo2_5(workWeight * 0.85, minBar);

  let sets =
    Number(age) >= 35
      ? [
          { id: 'w1', label: 'Stange / Basis', weight: s1, reps: 10, done: false },
          { id: 'w2', label: '50 % Last', weight: s2, reps: 6, done: false },
          { id: 'w3', label: '70 % Last', weight: s3, reps: 3, done: false },
          { id: 'w4', label: '85 % Last', weight: s4, reps: 1, done: false }
        ]
      : [
          { id: 'w1', label: 'Stange / Basis', weight: s1, reps: 10, done: false },
          { id: 'w2', label: '55 % Last', weight: roundTo2_5(workWeight * 0.55, minBar), reps: 5, done: false },
          { id: 'w3', label: '80 % Last', weight: roundTo2_5(workWeight * 0.8, minBar), reps: 2, done: false }
        ];

  if (extraWarmup) {
    sets.splice(2, 0, {
      id: 'w_extra',
      label: '60 % Gelenk-Primer',
      weight: roundTo2_5(workWeight * 0.6, minBar),
      reps: 4,
      done: false
    });
  }

  return sets;
}

/* --- Top-Set / First-Set Autoregulations-Auswertung 2.0 --- */
export function evaluateExerciseProgression(exLog, prescription, profile, microPlates) {
  const completedSets = (exLog.sets || []).filter((s) => s.completed);
  const oldWeight = exLog.baseWeight;

  if (completedSets.length === 0) {
    return {
      newWeight: oldWeight,
      newTargetReps: prescription.targetReps,
      status: 'hold',
      reason: 'Nicht absolviert – letztes Zielgewicht bleibt gespeichert.',
      bestE1RM: null
    };
  }

  let bestE1RM = 0;
  completedSets.forEach((s) => {
    const e1 = computeE1RM(s.weight, s.reps, s.rir, profile);
    if (e1 > bestE1RM) bestE1RM = e1;
  });

  if (prescription.activeModifier) {
    return {
      newWeight: oldWeight,
      newTargetReps: prescription.targetReps,
      status: 'blue',
      reason: `${prescription.activeModifier.badge} beendet – Arbeitsgewicht (${formatKg(oldWeight)} kg) bleibt erhalten.`,
      bestE1RM
    };
  }

  // Top-Set (Satz 1) steuert primär den Kraftfortschritt (physiologischer Ermüdungsabfall in Satz 2-3 wird toleriert!)
  const topSet = completedSets[0];
  const zeroRirCount = completedSets.filter((s) => s.rir === 0).length;
  const minRepsFollowUp = Math.min(...completedSets.map((s) => s.reps));
  const targetRIR = prescription.targetRIRMin;
  const { rangeMin, rangeMax } = prescription;

  // Fall 3: Ungeplantes Muskelversagen früh im Training (Satz 1 = 0 RIR oder >= 2 Sätze @ 0 RIR bei Ziel >= 2)
  if ((topSet.rir === 0 || zeroRirCount >= 2) && targetRIR >= 2) {
    const reducedW = stepWeight(topSet.weight, profile, -1, microPlates);
    return {
      newWeight: reducedW,
      newTargetReps: rangeMin,
      status: 'down',
      reason: `Ungeplantes Muskelversagen (0 RIR bei Ziel ${targetRIR} RIR): −1 Stufe auf ${formatKg(reducedW)} kg zum ZNS-/Sehnenschutz.`,
      bestE1RM
    };
  }

  // Fall 2: Top-Set war zu schwer (Ist-RIR im 1. Satz unter Ziel-RIR)
  if (topSet.rir < targetRIR) {
    return {
      newWeight: topSet.weight,
      newTargetReps: Math.max(rangeMin, Math.min(rangeMax, topSet.reps)),
      status: 'hold',
      reason: `Satz 1 war mit ${topSet.rir} RIR noch fordernd (Ziel ${targetRIR} RIR) – ${formatKg(topSet.weight)} kg konsolidieren.`,
      bestE1RM
    };
  }

  // Fall 4: Deutlich zu leicht im Top-Set (Ist-RIR >= Ziel-RIR + 2)
  if (topSet.rir >= targetRIR + 2 && topSet.reps >= rangeMin) {
    const steps = topSet.reps >= rangeMax ? 2 : 1;
    const nextW = stepWeight(topSet.weight, profile, steps, microPlates);
    const nextEff = getEffectiveWeight(nextW, profile);
    const calcReps = Math.round(30 * (bestE1RM / nextEff - 1) - targetRIR);
    const resetReps = Math.max(rangeMin, Math.min(rangeMax, calcReps));
    return {
      newWeight: nextW,
      newTargetReps: resetReps,
      status: 'up',
      reason: `Deutlich Reserve (${topSet.rir} RIR): +${steps} Stufe(n) auf ${formatKg(nextW)} kg · Startziel ${resetReps} Wdh.`,
      bestE1RM
    };
  }

  // Fall 1: Top-Set hat oberes Wiederholungsziel im Ziel-RIR erreicht (und Folgesätze nicht völlig eingebrochen)
  if (topSet.reps >= rangeMax && topSet.rir >= targetRIR && minRepsFollowUp >= Math.max(1, rangeMin - 1)) {
    const nextW = stepWeight(topSet.weight, profile, 1, microPlates);
    const nextEff = getEffectiveWeight(nextW, profile);
    const calcReps = Math.round(30 * (bestE1RM / nextEff - 1) - targetRIR);
    const resetReps = Math.max(rangeMin, Math.min(rangeMax, calcReps));
    return {
      newWeight: nextW,
      newTargetReps: resetReps,
      status: 'up',
      reason: `Top-Set gemeistert (${topSet.reps} Wdh. @ ${topSet.rir} RIR) → Steigerung auf ${formatKg(nextW)} kg (Ziel: ${resetReps} Wdh.).`,
      bestE1RM
    };
  }

  // Regulärer Wiederholungs-Aufbau
  const nextRepGoal = Math.min(rangeMax, Math.max(rangeMin, topSet.reps + 1));
  return {
    newWeight: topSet.weight,
    newTargetReps: nextRepGoal,
    status: 'hold',
    reason: `Saubere Ausführung (${topSet.reps} Wdh. @ ${topSet.rir} RIR) → ${formatKg(topSet.weight)} kg behalten, Ziel nächstes Mal: ${nextRepGoal} Wdh.`,
    bestE1RM
  };
}
