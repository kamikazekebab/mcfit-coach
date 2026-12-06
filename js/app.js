/* ==========================================================================
   McFit Coach PRO – Haupt-Controller
   Fokus-UI, Undo-System, On-the-Fly-Ersatz, 5 Pläne & 2D-Übungsdatenbank
   ========================================================================== */

import {
  EXERCISES,
  TRAINING_PLANS,
  MUSCLE_GROUPS,
  SUITABILITY_TAGS,
  JOINT_PRIMERS
} from './catalog.js';
import {
  formatKg,
  getActivePlan,
  getActiveDayKey,
  getNextDayKey,
  getExerciseDef,
  getSlotSelectedExId,
  getExerciseProfile,
  snapToValidWeight,
  stepWeight,
  getEffectiveWeight,
  computeE1RM,
  getPlateBadges,
  formatEquipmentSummary,
  getReEntryState,
  getMesocyclePhase,
  getExercisePrescription,
  buildWarmupSets,
  evaluateExerciseProgression
} from './engine.js';
import { renderExercise2DIllustration, POSE_OPTIONS } from './illustrations.js';
import { WallClockTimer, WakeLockManager } from './timer.js';
import {
  createDefaultState,
  migrateAndHydrateState,
  loadStateFromLocal,
  loadFromIDB,
  persistState,
  performCloudSync,
  pingCloudEndpoint
} from './sync.js';
import { renderQrSvg } from './qr.js';

let appState = createDefaultState();
let syncDebounce = null;

// Undo-Stack gegen Verklicken im Studio (speichert bis zu 15 Schritte)
const undoStack = [];

// Dialog Context States
let activeSwapSlotId = null;
let activeAssignExId = null;
let numpadCtx = null;
let activeHistoryEditId = null;

/* --- Echtzeit-Timer & Wake Lock --- */
const restTimer = new WallClockTimer({
  onTick: renderTimerDock,
  onComplete: (label) => {
    showToast(`⏱ ${label} beendet – nächster Satz!`);
  }
});

const wakeLock = new WakeLockManager((active, err) => {
  const chip = document.getElementById('chip-wakelock');
  const lbl = document.getElementById('wakelock-label');
  if (!chip || !lbl) return;
  chip.classList.toggle('is-on', active);
  chip.setAttribute('aria-pressed', String(active));
  lbl.textContent = active ? '☀️ Display bleibt an' : '☀️ Display wach';
  if (err && !active) {
    showToast('Display-Wachhalter auf diesem Gerät nicht verfügbar.');
  }
});

/* --------------------------------------------------------------------------
   1. UNDO-SYSTEM (ZURÜCKTASTE GEGEN VERKLICKEN)
   -------------------------------------------------------------------------- */
function pushUndoSnapshot(actionLabel) {
  if (!appState.activeSession) return;
  undoStack.push({
    label: actionLabel,
    sessionJson: JSON.stringify(appState.activeSession),
    slotSelectionsJson: JSON.stringify(appState.slotSelections),
    timerWasRunning: restTimer.running,
    timerRemainingSec: Math.ceil(restTimer.getRemainingMs() / 1000),
    timerLabel: restTimer.label
  });
  if (undoStack.length > 15) undoStack.shift();
  updateUndoButton();
}

function performUndo() {
  const snap = undoStack.pop();
  if (!snap) return;
  appState.activeSession = JSON.parse(snap.sessionJson);
  appState.slotSelections = JSON.parse(snap.slotSelectionsJson);

  if (!snap.timerWasRunning) {
    restTimer.stop(true);
  } else if (snap.timerRemainingSec > 2) {
    restTimer.start(snap.timerRemainingSec, snap.timerLabel);
  }

  saveAndMaybeSync({ touchTimestamp: false });
  updateUndoButton();
  renderTrainingView();
  showToast(`↩ Rückgängig gemacht: ${snap.label}`);
}

function updateUndoButton() {
  const btn = document.getElementById('btn-undo-action');
  if (!btn) return;
  btn.disabled = undoStack.length === 0;
  btn.textContent = undoStack.length > 0 ? `↩ Rückgängig (${undoStack.length})` : '↩ Rückgängig';
}

/* --------------------------------------------------------------------------
   2. STATE SPEICHERN & SYNC
   -------------------------------------------------------------------------- */
function saveAndMaybeSync({ queueSync = false, touchTimestamp = true } = {}) {
  persistState(appState, { touchTimestamp, queueSync });
  updateSyncBadges();
  if (queueSync && appState.sync.gasUrl && navigator.onLine) {
    clearTimeout(syncDebounce);
    syncDebounce = setTimeout(() => triggerCloudSync(true), 1000);
  }
}

async function triggerCloudSync(silent = false) {
  updateSyncBadges();
  const res = await performCloudSync(appState);
  if (res.ok) {
    if (res.remoteStateApplied) {
      const hasLoggedSets =
        appState.activeSession &&
        Object.values(appState.activeSession.slots || {}).some((sl) =>
          (sl.sets || []).some((s) => s.completed)
        );
      if (!hasLoggedSets) {
        appState.activeSession = null;
        ensureActiveSession();
      }
    }
    renderAllViews();
    if (!silent) showToast(`Synchronisiert mit ${res.spreadsheetName}`);
  } else if (!silent && res.reason !== 'no_url') {
    showToast(res.reason === 'offline' ? 'Offline – in Warteschlange gespeichert.' : `Sync-Fehler: ${res.error}`);
  }
  updateSyncBadges();
}

/* --------------------------------------------------------------------------
   3. AKTIVE SESSION & MULTI-PLAN LOGIK
   -------------------------------------------------------------------------- */
function getCurrentDaySlotDefs(session) {
  const plan = getActivePlan(appState);
  const dayKey = session?.workoutType || getActiveDayKey(appState);
  const dayObj = plan.days[dayKey] || Object.values(plan.days)[0];
  const baseSlots = dayObj.slots || [];
  const bonusSlots = session?.bonusSlots || [];
  const combined = [...baseSlots, ...bonusSlots];
  return appState.training.minimalMode ? combined.filter((s) => s.core) : combined;
}

function getAllDaySlotDefsUnfiltered(session) {
  const plan = getActivePlan(appState);
  const dayKey = session?.workoutType || getActiveDayKey(appState);
  const dayObj = plan.days[dayKey] || Object.values(plan.days)[0];
  return [...(dayObj.slots || []), ...(session?.bonusSlots || [])];
}

function getGroupKeyForSlot(slotDef, dayKey) {
  if (slotDef.supersetTag) {
    return `superset_${dayKey}_${slotDef.supersetTag}`;
  }
  return `slot_${slotDef.slotId}`;
}

function buildSlotSessionState(slotDef, reEntry, reduceSetsByOne, explicitExId = null) {
  const exId = explicitExId || getSlotSelectedExId(slotDef, appState);
  const ex = getExerciseDef(exId, appState);
  const profile = getExerciseProfile(exId, appState);
  const rx = getExercisePrescription(exId, appState, { reEntry, reduceSetsByOne });

  const sets = [];
  for (let i = 0; i < rx.setsCount; i++) {
    sets.push({
      setIndex: i + 1,
      weight: rx.targetWeight,
      reps: rx.targetReps,
      rir: rx.targetRIRMin,
      completed: false,
      weightEdited: false,
      repsEdited: false
    });
  }

  return {
    slotId: slotDef.slotId,
    exId,
    baseWeight: rx.baseWeight,
    warmupSets: ex.warmup
      ? buildWarmupSets(rx.targetWeight, profile, appState.profile.age, reEntry.extraWarmup)
      : [],
    sets
  };
}

function ensureActiveSession(forceReset = false) {
  const plan = getActivePlan(appState);
  const dayKey = getActiveDayKey(appState);
  appState.training.nextWorkout = dayKey;
  const reEntry = getReEntryState(appState);

  if (
    appState.activeSession &&
    !forceReset &&
    appState.activeSession.planId === plan.id &&
    appState.activeSession.workoutType === dayKey
  ) {
    refreshUncompletedSessionTargets(reEntry);
    return appState.activeSession;
  }

  const dayObj = plan.days[dayKey];
  const slotsMap = {};
  dayObj.slots.forEach((slotDef) => {
    slotsMap[slotDef.slotId] = buildSlotSessionState(slotDef, reEntry, false);
  });

  const firstSlot = dayObj.slots[0];
  appState.activeSession = {
    planId: plan.id,
    workoutType: dayKey,
    startedAt: new Date().toISOString(),
    readiness: 4,
    readinessConfirmed: false,
    bodyweightInput: appState.profile.bodyweightKg,
    reduceSetsByOne: false,
    primerDone: {},
    primerCollapsed: false,
    focusedGroupKey: getGroupKeyForSlot(firstSlot, dayKey),
    expandAll: false,
    bonusSlots: [],
    slots: slotsMap,
    note: ''
  };

  undoStack.length = 0;
  updateUndoButton();
  saveAndMaybeSync({ touchTimestamp: false });
  return appState.activeSession;
}

function refreshUncompletedSessionTargets(reEntry = getReEntryState(appState)) {
  const session = appState.activeSession;
  if (!session) return;

  getAllDaySlotDefsUnfiltered(session).forEach((slotDef) => {
    const selectedExId = slotDef.isBonus
      ? slotDef.defaultExId
      : getSlotSelectedExId(slotDef, appState);
    let sl = session.slots[slotDef.slotId];

    if (!sl || (sl.exId !== selectedExId && !sl.sets.some((s) => s.completed))) {
      session.slots[slotDef.slotId] = buildSlotSessionState(
        slotDef,
        reEntry,
        session.reduceSetsByOne,
        selectedExId
      );
      return;
    }

    const ex = getExerciseDef(sl.exId, appState);
    const profile = getExerciseProfile(sl.exId, appState);
    const rx = getExercisePrescription(sl.exId, appState, {
      reEntry,
      reduceSetsByOne: session.reduceSetsByOne
    });

    sl.baseWeight = rx.baseWeight;
    sl.sets.forEach((s) => {
      if (!s.completed) {
        s.weight = s.weightEdited
          ? snapToValidWeight(s.weight, profile, appState.profile.microPlates)
          : rx.targetWeight;
        if (!s.repsEdited) s.reps = rx.targetReps;
      }
    });

    if (ex.warmup) {
      const doneMap = {};
      (sl.warmupSets || []).forEach((w) => {
        doneMap[w.id] = w.done;
      });
      const firstW = sl.sets[0] ? sl.sets[0].weight : rx.targetWeight;
      sl.warmupSets = buildWarmupSets(firstW, profile, appState.profile.age, reEntry.extraWarmup).map(
        (w) => ({ ...w, done: Boolean(doneMap[w.id]) })
      );
    }
  });
}

function autoAdvanceFocusIfGroupDone(session) {
  if (session.expandAll) return;
  const visibleSlots = getCurrentDaySlotDefs(session);
  const groups = [];
  visibleSlots.forEach((sDef) => {
    const gKey = getGroupKeyForSlot(sDef, session.workoutType);
    let grp = groups.find((g) => g.key === gKey);
    if (!grp) {
      grp = { key: gKey, slotIds: [] };
      groups.push(grp);
    }
    grp.slotIds.push(sDef.slotId);
  });

  const currentGrp = groups.find((g) => g.key === session.focusedGroupKey);
  if (!currentGrp) return;

  const currentAllDone = currentGrp.slotIds.every((sid) => {
    const sets = session.slots[sid]?.sets || [];
    return sets.length > 0 && sets.every((s) => s.completed);
  });

  if (currentAllDone) {
    const nextOpen = groups.find((g) =>
      g.slotIds.some((sid) => (session.slots[sid]?.sets || []).some((s) => !s.completed))
    );
    if (nextOpen) {
      session.focusedGroupKey = nextOpen.key;
    }
  }
}

/* --------------------------------------------------------------------------
   4. RENDER VIEW 1: TRAINING
   -------------------------------------------------------------------------- */
function renderTrainingView() {
  const session = ensureActiveSession();
  const plan = getActivePlan(appState);
  const dayKey = session.workoutType;
  const dayObj = plan.days[dayKey] || Object.values(plan.days)[0];
  const reEntry = getReEntryState(appState);
  const phase = getMesocyclePhase(appState);

  document.getElementById('workout-type-badge').textContent = `Tag ${dayKey}`;
  document.getElementById('workout-focus-title').textContent = dayObj.title;
  document.getElementById('active-plan-sublabel').textContent = `Aktiver Plan: ${plan.name}`;

  const unit = appState.training.mesocycleUnit;
  document.getElementById('meso-phase-badge').textContent =
    appState.training.deloadRemaining > 0
      ? `${phase.label} · Erholung`
      : `Einheit ${unit}/18 · ${phase.label}`;

  const modeNames = { hybrid: 'Hybrid', powerlifting: 'Powerlifting', bodybuilding: 'Bodybuilding' };
  document.getElementById('meso-mode-label').textContent = `Modus: ${modeNames[appState.training.mode] || 'Hybrid'}`;
  document.getElementById('meso-progress-pct').textContent =
    appState.training.deloadRemaining > 0 ? phase.label : `${unit} / 18`;
  const pct = Math.min(100, Math.round((unit / 18) * 100));
  document.getElementById('meso-progress-fill').style.width = `${pct}%`;
  document.getElementById('meso-progress-wrap').setAttribute('aria-valuenow', String(unit));

  updateUndoButton();

  const microBtn = document.getElementById('chip-microplates');
  microBtn.classList.toggle('is-on', Boolean(appState.profile.microPlates));
  microBtn.setAttribute('aria-pressed', String(Boolean(appState.profile.microPlates)));

  const minBtn = document.getElementById('chip-minimal');
  minBtn.classList.toggle('is-on', Boolean(appState.training.minimalMode));
  minBtn.setAttribute('aria-pressed', String(Boolean(appState.training.minimalMode)));

  const expBtn = document.getElementById('chip-expand-all');
  expBtn.classList.toggle('is-on', Boolean(session.expandAll));
  expBtn.setAttribute('aria-pressed', String(Boolean(session.expandAll)));
  expBtn.querySelector('span').textContent = session.expandAll ? '↕ Fokus-Ansicht' : '↕ Alle aufklappen';

  renderBanners(reEntry);
  renderPrecheckCompact(session, reEntry);
  renderPrimerCompact(session, dayObj);
  renderSlotAccordion(session, reEntry);

  document.getElementById('minimal-reveal-card').classList.toggle(
    'is-hidden',
    !appState.training.minimalMode
  );

  const visibleSlots = getCurrentDaySlotDefs(session);
  let doneSets = 0;
  let totalSets = 0;
  visibleSlots.forEach((sd) => {
    const sets = session.slots[sd.slotId]?.sets || [];
    totalSets += sets.length;
    doneSets += sets.filter((s) => s.completed).length;
  });
  document.getElementById('session-sets-summary').textContent =
    `${doneSets}/${totalSets} Sätze abgehakt (erst beim Abschluss unten im Verlauf gespeichert)`;

  const noteInput = document.getElementById('workout-note-input');
  if (document.activeElement !== noteInput) {
    noteInput.value = session.note || '';
  }
}

function renderBanners(reEntry) {
  const wrap = document.getElementById('training-banners');
  const cards = [];

  if (appState.training.deloadRemaining > 0) {
    cards.push(`
      <div class="banner-card banner-blue">
        <div>
          <h3>Deload aktiv (${3 - appState.training.deloadRemaining}/2)</h3>
          <p>${appState.training.deloadReason || '−10 % Gewicht, −40 % Sätze, lockere 3–4 RIR.'}</p>
        </div>
        <span class="badge badge-blue">Regeneration</span>
      </div>
    `);
  }

  if (appState.training.reactiveDeloadSuggested && appState.training.deloadRemaining === 0) {
    cards.push(`
      <div class="banner-card banner-amber">
        <div>
          <h3>Vorgezogener Deload empfohlen</h3>
          <p>${appState.training.reactiveDeloadReason}</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn-amber btn-sm" data-banner-action="start-deload">Deload starten</button>
          <button type="button" class="btn-ghost btn-sm" data-banner-action="dismiss-deload">Später</button>
        </div>
      </div>
    `);
  }

  if (reEntry.type !== 'normal') {
    cards.push(`
      <div class="banner-card banner-blue">
        <div>
          <h3>Smart-Re-Entry: ${reEntry.label}</h3>
          <p>${reEntry.desc}</p>
        </div>
      </div>
    `);
  }

  wrap.innerHTML = cards.join('');
}

function renderPrecheckCompact(session, reEntry) {
  const wrap = document.getElementById('precheck-container');
  if (session.readinessConfirmed) {
    wrap.innerHTML = `
      <div class="collapsed-bar is-done">
        <span>✓ <strong>Check-in:</strong> Tagesform ${session.readiness}/5 · ${formatKg(session.bodyweightInput)} kg${session.reduceSetsByOne ? ' · −1 Satz aktiv' : ''}</span>
        <button type="button" class="btn-ghost btn-xs" data-precheck-action="expand">Ändern</button>
      </div>
    `;
    return;
  }

  const lowOffer =
    Number(session.readiness) <= 2
      ? `
      <div class="banner-card banner-amber" style="margin-top:10px;">
        <div>
          <strong>Müder Tag?</strong>
          <p>Streiche heute −1 Satz pro Übung bei 100 % Gewicht (Krafterhalt ohne Stress).</p>
        </div>
        <button type="button" class="btn-amber btn-sm ${session.reduceSetsByOne ? 'is-active' : ''}" data-precheck-action="toggle-reduce">
          ${session.reduceSetsByOne ? '✓ −1 Satz aktiv' : '−1 Satz aktivieren'}
        </button>
      </div>
    `
      : '';

  wrap.innerHTML = `
    <section class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <strong>10-Sekunden Check-in</strong>
          <span class="muted-text"> · ${reEntry.label}</span>
        </div>
        <button type="button" class="btn-ghost btn-xs" data-precheck-action="collapse">Einklappen</button>
      </div>
      <div class="readiness-row" role="group" aria-label="Tagesform wählen">
        ${[
          [1, 'Müde'],
          [2, 'Zäh'],
          [3, 'Okay'],
          [4, 'Gut'],
          [5, 'Top']
        ]
          .map(
            ([val, txt]) => `
          <button type="button" class="readiness-btn ${Number(session.readiness) === val ? 'is-selected' : ''}" data-readiness="${val}">
            ${val}<small>${txt}</small>
          </button>`
          )
          .join('')}
      </div>
      ${lowOffer}
      <div style="display:flex;gap:8px;align-items:center;margin-top:10px;">
        <label for="quick-bw-input" class="muted-text" style="white-space:nowrap;">Gewicht (kg):</label>
        <input type="number" id="quick-bw-input" step="0.1" min="35" max="250" value="${session.bodyweightInput}" inputmode="decimal" style="max-width:110px;min-height:40px;padding:6px 10px;">
        <button type="button" class="btn-secondary btn-sm" data-precheck-action="save-bw">OK &amp; Fertig</button>
      </div>
    </section>
  `;
}

function renderPrimerCompact(session, dayObj) {
  const wrap = document.getElementById('primer-container');
  if (!appState.profile.hipMobilityPriority) {
    wrap.innerHTML = '';
    return;
  }

  const primer = JOINT_PRIMERS[dayObj.primerType || 'squat'] || JOINT_PRIMERS.squat;
  const doneCount = primer.steps.filter((st) => session.primerDone[st.id]).length;
  const allDone = doneCount === primer.steps.length;

  if (session.primerCollapsed || allDone) {
    wrap.innerHTML = `
      <div class="collapsed-bar ${allDone ? 'is-done' : ''}">
        <span>${allDone ? '✓' : '🧘'} <strong>${primer.title}:</strong> ${doneCount}/${primer.steps.length} erledigt</span>
        <button type="button" class="btn-ghost btn-xs" data-primer-action="toggle-collapse">Aufklappen</button>
      </div>
    `;
    return;
  }

  wrap.innerHTML = `
    <section class="card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
        <div>
          <strong>🧘 ${primer.title}</strong>
          <p class="muted-text">${primer.subtitle}</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn-secondary btn-xs" data-primer-action="complete-all">✓ Alle abhaken</button>
          <button type="button" class="btn-ghost btn-xs" data-primer-action="collapse">Ausblenden</button>
        </div>
      </div>
      <div class="primer-compact-list">
        ${primer.steps
          .map((st) => {
            const done = Boolean(session.primerDone[st.id]);
            return `
            <div class="primer-item ${done ? 'is-done' : ''}">
              <button type="button" class="primer-check" data-primer-step="${st.id}" aria-pressed="${done}" aria-label="${st.short} abhaken">✓</button>
              <div style="flex:1;">
                <strong style="font-size:0.9rem;">${st.short}</strong>
                <p class="muted-text" style="font-size:0.8rem;">${st.detail}</p>
              </div>
              <button type="button" class="btn-ghost btn-xs" data-primer-timer="${st.seconds}" data-primer-label="${st.short}">
                ⏱ ${st.seconds}s
              </button>
            </div>
          `;
          })
          .join('')}
      </div>
    </section>
  `;
}

function renderSlotAccordion(session, reEntry) {
  const container = document.getElementById('slots-container');
  const visibleSlots = getCurrentDaySlotDefs(session);

  const groups = [];
  visibleSlots.forEach((sDef) => {
    const gKey = getGroupKeyForSlot(sDef, session.workoutType);
    let grp = groups.find((g) => g.key === gKey);
    if (!grp) {
      grp = { key: gKey, supersetTag: sDef.supersetTag || null, slots: [] };
      groups.push(grp);
    }
    grp.slots.push(sDef);
  });

  if (!groups.some((g) => g.key === session.focusedGroupKey) && groups.length > 0) {
    session.focusedGroupKey = groups[0].key;
  }

  container.innerHTML = groups
    .map((grp) => {
      const isExpanded = session.expandAll || grp.key === session.focusedGroupKey;
      if (!isExpanded) {
        return renderCollapsedGroupSummary(grp, session, reEntry);
      }

      if (grp.supersetTag && grp.slots.length > 1) {
        return `
          <div class="superset-focus-group">
            <div class="superset-head-bar">
              <span class="superset-pill">⚡ ${grp.supersetTag} (Abwechselnd A → B)</span>
              <span class="muted-text">20s Wechsel, danach Satzpause</span>
            </div>
            ${grp.slots.map((sDef) => renderExpandedSlotCard(sDef, session, reEntry, true)).join('')}
          </div>
        `;
      }

      return renderExpandedSlotCard(grp.slots[0], session, reEntry, false);
    })
    .join('');
}

function renderCollapsedGroupSummary(grp, session, reEntry) {
  const allSets = grp.slots.flatMap((sd) => session.slots[sd.slotId]?.sets || []);
  const doneCount = allSets.filter((s) => s.completed).length;
  const isCompleted = allSets.length > 0 && doneCount === allSets.length;

  const titles = grp.slots
    .map((sd) => {
      const exId = session.slots[sd.slotId]?.exId || getSlotSelectedExId(sd, appState);
      return getExerciseDef(exId, appState).shortName;
    })
    .join(' + ');

  const firstSlot = grp.slots[0];
  const sl = session.slots[firstSlot.slotId];
  const rx = getExercisePrescription(sl.exId, appState, {
    reEntry,
    reduceSetsByOne: session.reduceSetsByOne
  });

  const metaLine = isCompleted
    ? `Alle ${allSets.length} Sätze abgehakt (Tippen zum Prüfen/Ändern)`
    : doneCount > 0
    ? `${doneCount}/${allSets.length} Sätze abgehakt · Tippen zum Fortsetzen`
    : `Ziel: ${sl.sets.length}× ${formatKg(sl.sets[0]?.weight ?? rx.targetWeight)} kg (${rx.rangeMin}–${rx.rangeMax} Wdh.)`;

  return `
    <button type="button" class="slot-summary-card ${isCompleted ? 'is-completed' : ''}" data-focus-group="${grp.key}">
      <div class="slot-sum-left">
        <span class="slot-sum-kicker">${grp.supersetTag || firstSlot.label}</span>
        <span class="slot-sum-title">${isCompleted ? '✓ ' : ''}${titles}</span>
        <span class="slot-sum-meta">${metaLine}</span>
      </div>
      <div class="slot-sum-right">
        <span class="badge ${isCompleted ? 'badge-green' : 'badge-neutral'}">
          ${isCompleted ? 'Fertig' : 'Öffnen'}
        </span>
      </div>
    </button>
  `;
}

function renderExpandedSlotCard(slotDef, session, reEntry, insideSuperset = false) {
  const sl = session.slots[slotDef.slotId];
  const ex = getExerciseDef(sl.exId, appState);
  const profile = getExerciseProfile(sl.exId, appState);
  const microPlates = Boolean(appState.profile.microPlates);
  const rx = getExercisePrescription(sl.exId, appState, {
    reEntry,
    reduceSetsByOne: session.reduceSetsByOne
  });
  const prog = appState.progressionByExercise[sl.exId] || { status: 'baseline', reason: '' };

  let statusBadge = '<span class="badge badge-neutral">Startwert</span>';
  if (rx.activeModifier) {
    statusBadge = `<span class="badge badge-blue">${rx.activeModifier.badge}</span>`;
  } else if (prog.status === 'up') {
    statusBadge = '<span class="badge badge-green">▲ Gewicht gesteigert</span>';
  } else if (prog.status === 'hold') {
    statusBadge = '<span class="badge badge-amber">● Konsolidieren</span>';
  } else if (prog.status === 'down') {
    statusBadge = '<span class="badge badge-red">▼ −1 Stufe (Schutz)</span>';
  }

  const allDone = sl.sets.length > 0 && sl.sets.every((s) => s.completed);
  const sampleW = sl.sets[0] ? sl.sets[0].weight : rx.targetWeight;

  // On-the-Fly "Gerät vergriffen?" Direkt-Ausweichleiste!
  const candidateAlts = Array.from(
    new Set([...(slotDef.alternatives || []), ...(ex.busyFallbacks || [])])
  ).filter((altId) => altId !== sl.exId && (EXERCISES[altId] || appState.customExercises?.[altId]));

  const busyFallbackHtml =
    candidateAlts.length > 0
      ? `
      <div class="busy-fallback-bar">
        <span class="muted-text">🚧 <strong>Gerät besetzt?</strong> Sofort-Ausweichoption:</span>
        ${candidateAlts
          .slice(0, 3)
          .map((altId) => {
            const altEx = getExerciseDef(altId, appState);
            const altW = appState.progressionByExercise[altId]?.weight ?? altEx.defaultWeight;
            return `<button type="button" class="fallback-chip" data-quick-swap="${slotDef.slotId}" data-exid="${altId}">→ ${altEx.shortName} (${formatKg(altW)} kg)</button>`;
          })
          .join('')}
        <button type="button" class="btn-ghost btn-xs" data-open-swap="${slotDef.slotId}">Alle…</button>
      </div>
    `
      : '';

  // Scheiben-Visualisierung / Hardware-Bar
  let hardwareBarHtml = '';
  if (profile.equipment === 'barbell') {
    const badges = getPlateBadges(sampleW, profile);
    hardwareBarHtml = `
      <div class="plate-strip">
        <span class="muted-text">Pro Seite (${profile.plateBaseWeight || 20} kg Basis):</span>
        ${badges.map((b) => `<span class="plate-chip ${b.cls}">${b.label}</span>`).join('')}
      </div>
    `;
  } else if (profile.equipment === 'cable') {
    const eff = getEffectiveWeight(sampleW, profile);
    hardwareBarHtml = `
      <div class="plate-strip" style="justify-content:space-between;">
        <span>Steckgewicht <strong>${formatKg(sampleW)} kg</strong> → Effektiv: <strong>${formatKg(eff)} kg</strong></span>
        <button type="button" class="btn-ghost btn-xs" data-toggle-ratio="${sl.exId}">
          ⇄ Rolle: ${profile.ratio === '2:1' ? '2:1 Flaschenzug' : '1:1 Direkt'}
        </button>
      </div>
    `;
  } else if (profile.equipment === 'dumbbell') {
    hardwareBarHtml = `
      <div class="plate-strip">
        <span>${profile.bilateralDumbbell ? `Je Hand <strong>${formatKg(sampleW)} kg</strong> (Gesamt: ${formatKg(sampleW * 2)} kg)` : `Einarmig <strong>${formatKg(sampleW)} kg</strong>`} · McFit 2-kg-Raster</span>
      </div>
    `;
  } else {
    hardwareBarHtml = `
      <div class="plate-strip" style="justify-content:space-between;">
        <span>Maschine · Schrittweite: <strong>${profile.machineHalfStep ? '2,5 kg' : '5,0 kg'}</strong></span>
        <button type="button" class="btn-ghost btn-xs" data-toggle-halfstep="${sl.exId}">
          ${profile.machineHalfStep ? '✓ 2,5 kg Zusatzscheibe AN' : '+ 2,5 kg Zusatzscheibe'}
        </button>
      </div>
    `;
  }

  let warmupHtml = '';
  if (ex.warmup && sl.warmupSets && sl.warmupSets.length > 0) {
    const wDone = sl.warmupSets.filter((w) => w.done).length;
    warmupHtml = `
      <details class="warmup-details" ${wDone < sl.warmupSets.length ? 'open' : ''}>
        <summary>Aufwärmsätze (${wDone}/${sl.warmupSets.length} erledigt · Altersfaktor ${appState.profile.age}+)</summary>
        <div class="warmup-chips-row">
          ${sl.warmupSets
            .map(
              (w) => `
            <button type="button" class="warmup-pill ${w.done ? 'is-done' : ''}" data-warmup-slot="${slotDef.slotId}" data-wid="${w.id}" aria-pressed="${w.done}">
              ${w.done ? '✓ ' : ''}${formatKg(w.weight)} kg × ${w.reps}
            </button>`
            )
            .join('')}
        </div>
      </details>
    `;
  }

  const doneSets = sl.sets.filter((s) => s.completed);
  const demanding = doneSets.find((s) => s.rir < rx.targetRIRMin);
  const hasOpenSets = sl.sets.some((s) => !s.completed);
  const liveHint =
    demanding && hasOpenSets
      ? `<div class="live-rir-hint">Satz ${demanding.setIndex} war mit ${demanding.rir} RIR nah am Limit (Ziel ${rx.targetRIRLabel}) – Pause voll ausnutzen, 1 Wdh. weniger im Folgesatz ist völlig normal!</div>`
      : '';

  const setsHtml = sl.sets
    .map((s) => {
      const e1 = computeE1RM(s.weight, s.reps, s.rir, profile);
      const unitHint =
        profile.equipment === 'cable' && profile.ratio === '2:1'
          ? `Stack (eff. ${formatKg(s.weight * 0.5)})`
          : profile.bilateralDumbbell
          ? 'kg je Hand'
          : 'kg';

      return `
        <div class="set-row ${s.completed ? 'is-completed' : ''}">
          <div class="set-top-line">
            <strong>Satz ${s.setIndex}</strong>
            <span class="muted-text">Ziel: ${rx.rangeMin}–${rx.rangeMax} Wdh. @ ${rx.targetRIRLabel}</span>
            <span class="muted-text">E1RM ${formatKg(e1)}</span>
          </div>

          <div class="set-controls-grid">
            <div class="stepper-field">
              <span class="stepper-label">Gewicht (${unitHint})</span>
              <div class="stepper-box">
                <button type="button" class="step-btn" data-step-w="${slotDef.slotId}" data-set="${s.setIndex}" data-dir="-1" aria-label="Gewicht senken bei Satz ${s.setIndex}">−</button>
                <button type="button" class="step-val-btn" data-open-numpad="${slotDef.slotId}" data-set="${s.setIndex}" data-field="weight" aria-label="Gewicht direkt eingeben für Satz ${s.setIndex}">
                  ${formatKg(s.weight)}
                  <small>✎ Eingeben</small>
                </button>
                <button type="button" class="step-btn" data-step-w="${slotDef.slotId}" data-set="${s.setIndex}" data-dir="1" aria-label="Gewicht erhöhen bei Satz ${s.setIndex}">+</button>
              </div>
            </div>

            <div class="stepper-field">
              <span class="stepper-label">Wiederholungen</span>
              <div class="stepper-box">
                <button type="button" class="step-btn" data-step-r="${slotDef.slotId}" data-set="${s.setIndex}" data-dir="-1" aria-label="Wiederholungen senken bei Satz ${s.setIndex}">−</button>
                <button type="button" class="step-val-btn" data-open-numpad="${slotDef.slotId}" data-set="${s.setIndex}" data-field="reps" aria-label="Wiederholungen direkt eingeben für Satz ${s.setIndex}">
                  ${s.reps}
                  <small>✎ Wdh.</small>
                </button>
                <button type="button" class="step-btn" data-step-r="${slotDef.slotId}" data-set="${s.setIndex}" data-dir="1" aria-label="Wiederholungen erhöhen bei Satz ${s.setIndex}">+</button>
              </div>
            </div>

            <div class="stepper-field rir-field">
              <span class="stepper-label">Reserve im Tank (RIR)</span>
              <div class="rir-pills" role="group" aria-label="RIR wählen für Satz ${s.setIndex}">
                ${[0, 1, 2, 3, 4]
                  .map(
                    (r) => `
                  <button type="button" class="rir-pill ${s.rir === r ? 'is-selected' : ''}"
                    data-set-rir="${slotDef.slotId}" data-set="${s.setIndex}" data-rir="${r}">
                    ${r === 4 ? '4+' : r}
                  </button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="set-done-wrap">
              <button type="button" class="set-done-btn" data-complete-set="${slotDef.slotId}" data-set="${s.setIndex}" aria-pressed="${s.completed}">
                ${s.completed ? '✓ Abgehakt (Tippen = Aufheben)' : '✓ Abhaken'}
              </button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <article class="${insideSuperset ? 'card' : 'active-slot-card'} ${allDone ? 'is-all-done' : ''}" id="slot-card-${slotDef.slotId}">
      <div class="ex-top-bar">
        <div>
          <span class="ex-slot-label">${slotDef.label}</span>
          <h2 class="ex-heading">${ex.name}</h2>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            ${statusBadge}
            <span class="muted-text" style="font-size:0.8rem;">· ${formatEquipmentSummary(profile, microPlates)} · Pause ${rx.restSec}s</span>
          </div>
        </div>
        <div class="ex-toolbar">
          <button type="button" class="swap-btn" data-open-swap="${slotDef.slotId}">
            ⇄ Tauschen
          </button>
          <button type="button" class="btn-ghost btn-sm" data-open-knowledge="${sl.exId}" aria-label="2D-Bewegung &amp; Technik für ${ex.shortName}">
            ℹ️ 2D
          </button>
        </div>
      </div>

      ${busyFallbackHtml}
      ${prog.reason ? `<div class="muted-text" style="font-size:0.82rem;">💡 ${prog.reason}</div>` : ''}
      ${hardwareBarHtml}
      ${warmupHtml}
      ${liveHint}

      <div class="sets-list">
        ${setsHtml}
      </div>

      <div class="set-manage-row">
        <button type="button" class="btn-ghost btn-xs" data-remove-set="${slotDef.slotId}" ${sl.sets.length <= 1 ? 'disabled' : ''}>
          − Satz entfernen
        </button>
        <button type="button" class="btn-secondary btn-xs" data-add-set="${slotDef.slotId}">
          + Zusatzsatz hinzufügen
        </button>
      </div>
    </article>
  `;
}

/* --------------------------------------------------------------------------
   5. RENDER VIEW 2: TRAININGSPLÄNE NACH PROFIL (`🗂️ Pläne`)
   -------------------------------------------------------------------------- */
function renderPlansView() {
  const wrap = document.getElementById('plans-list');
  const activeId = getActivePlan(appState).id;

  wrap.innerHTML = Object.values(TRAINING_PLANS)
    .map((plan) => {
      const isActive = plan.id === activeId;
      const daysHtml = plan.dayOrder
        .map((dKey) => {
          const d = plan.days[dKey];
          return `
            <div class="plan-day-box">
              <strong style="color:var(--blue);">Tag ${dKey}: ${escapeHtml(d.title)}</strong>
              <ul>
                ${d.slots
                  .map((s) => {
                    const ex = getExerciseDef(s.defaultExId, appState);
                    const fallbacks = (s.alternatives || [])
                      .filter((id) => id !== s.defaultExId)
                      .slice(0, 2)
                      .map((id) => getExerciseDef(id, appState).shortName)
                      .join(' / ');
                    return `<li><strong>${escapeHtml(ex.shortName)}</strong>${fallbacks ? ` <span class="muted-text">(Besetzt? → ${escapeHtml(fallbacks)})</span>` : ''}</li>`;
                  })
                  .join('')}
              </ul>
            </div>
          `;
        })
        .join('');

      return `
        <article class="card plan-card ${isActive ? 'is-active-plan' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                <span class="badge ${isActive ? 'badge-green' : 'badge-blue'}">${isActive ? '✓ Aktiver Plan' : escapeHtml(plan.badge)}</span>
                <span class="badge badge-neutral">🕒 ${escapeHtml(plan.duration)}</span>
                <span class="badge badge-neutral">📅 ${escapeHtml(plan.frequency)}</span>
              </div>
              <h2 style="margin:4px 0;">${escapeHtml(plan.name)}</h2>
              <p class="muted-text">${escapeHtml(plan.audience)}</p>
            </div>
            <button type="button" class="${isActive ? 'btn-secondary' : 'btn-primary'}" data-activate-plan="${plan.id}" ${isActive ? 'disabled' : ''}>
              ${isActive ? '✓ Derzeit ausgewählt' : 'Diesen Plan aktivieren'}
            </button>
          </div>
          <div class="plan-days-grid">
            ${daysHtml}
          </div>
        </article>
      `;
    })
    .join('');
}

/* --------------------------------------------------------------------------
   6. RENDER VIEW 3: ÜBUNGSDATENBANK MIT FILTERN & 2D-GRAFIKEN (`📚 Übungen`)
   -------------------------------------------------------------------------- */
function renderDatabaseView() {
  const muscleSel = document.getElementById('db-filter-muscle');
  if (muscleSel.options.length <= 1) {
    Object.entries(MUSCLE_GROUPS).forEach(([k, label]) => {
      const opt = document.createElement('option');
      opt.value = k;
      opt.textContent = label;
      muscleSel.appendChild(opt);
    });
  }

  const query = (document.getElementById('db-search').value || '').trim().toLowerCase();
  const suitFilter = document.getElementById('db-filter-suitability').value || 'ALL';
  const muscleFilter = muscleSel.value || 'ALL';
  const equipFilter = document.getElementById('db-filter-equip').value || 'ALL';

  const allExercises = [
    ...Object.values(EXERCISES),
    ...Object.values(appState.customExercises || {})
  ];

  const filtered = allExercises.filter((ex) => {
    if (query && !ex.name.toLowerCase().includes(query) && !ex.shortName.toLowerCase().includes(query)) {
      return false;
    }
    if (suitFilter !== 'ALL' && !(ex.suitability || []).includes(suitFilter)) {
      return false;
    }
    if (muscleFilter !== 'ALL' && ex.muscleGroup !== muscleFilter) {
      return false;
    }
    if (equipFilter !== 'ALL' && ex.equipment !== equipFilter) {
      return false;
    }
    return true;
  });

  document.getElementById('db-count-label').textContent =
    `${filtered.length} von ${allExercises.length} Übungen angezeigt`;

  const grid = document.getElementById('db-exercises-grid');
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="card"><h3>Keine passenden Übungen gefunden</h3><p class="muted-text">Setze die Filter zurück oder lege oben rechts deine eigene Übung an.</p></div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((ex) => {
      const profile = getExerciseProfile(ex.id, appState);
      const prog = appState.progressionByExercise[ex.id] || { weight: ex.defaultWeight };
      const muscleLabel = MUSCLE_GROUPS[ex.muscleGroup] || 'Allgemein';
      const suitBadges = (ex.suitability || [])
        .map((tag) => {
          const def = SUITABILITY_TAGS[tag];
          return def ? `<span class="badge ${def.badge}">${def.label}</span>` : '';
        })
        .join('');

      const fallbacks = (ex.busyFallbacks || [])
        .map((fid) => getExerciseDef(fid, appState).shortName)
        .join(', ');

      return `
        <article class="card db-ex-card">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <span class="ex-slot-label">${escapeHtml(muscleLabel)}</span>
              <span class="badge badge-neutral">${formatKg(prog.weight)} kg${prog.lastE1RM ? ` · E1RM ${formatKg(prog.lastE1RM)}` : ''}</span>
            </div>
            <h2 style="margin:3px 0 6px;font-size:1.05rem;">${escapeHtml(ex.name)}</h2>
            <div style="display:flex;flex-wrap:wrap;gap:5px;">
              ${suitBadges}
            </div>
          </div>

          <!-- 2D Start- & Endpositions-Grafik -->
          ${renderExercise2DIllustration(ex)}

          <div class="muted-text" style="font-size:0.82rem;">
            <strong>Equipment:</strong> ${formatEquipmentSummary(profile, appState.profile.microPlates)}
            ${fallbacks ? `<br><strong>🚧 Wenn besetzt:</strong> ${escapeHtml(fallbacks)}` : ''}
          </div>

          <details class="warmup-details">
            <summary>Technik-Cues &amp; Biomechanik lesen</summary>
            <ul style="margin:8px 0 6px;padding-left:18px;font-size:0.82rem;color:var(--text-secondary);display:flex;flex-direction:column;gap:4px;">
              ${(ex.cues || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
            </ul>
            <p class="muted-text" style="font-size:0.8rem;"><strong>Warum:</strong> ${escapeHtml(ex.why || '')}</p>
          </details>

          <button type="button" class="btn-secondary btn-sm" data-assign-db-ex="${ex.id}" style="margin-top:auto;">
            + Ins heutige Training einbauen
          </button>
        </article>
      `;
    })
    .join('');
}

/* --------------------------------------------------------------------------
   7. DIALOGE: TAUSCH, DATENBANK-EINBAU, EIGENE ÜBUNG, NUMPAD & 2D-GUIDE
   -------------------------------------------------------------------------- */
function swapSlotToExercise(slotId, newExId) {
  const session = appState.activeSession;
  if (!session) return;
  const slotDef = getAllDaySlotDefsUnfiltered(session).find((s) => s.slotId === slotId);
  if (!slotDef) return;

  pushUndoSnapshot(`Gerät gewechselt auf ${getExerciseDef(newExId, appState).shortName}`);
  if (slotDef.isBonus) {
    slotDef.defaultExId = newExId;
  } else {
    appState.slotSelections[slotId] = newExId;
  }
  session.slots[slotId] = buildSlotSessionState(
    slotDef,
    getReEntryState(appState),
    session.reduceSetsByOne,
    newExId
  );

  saveAndMaybeSync({ queueSync: true });
  renderTrainingView();
  showToast(`⇄ Aktiv: ${getExerciseDef(newExId, appState).shortName} (eigenes Gewicht geladen)`);
}

function openSwapModal(slotId) {
  activeSwapSlotId = slotId;
  const session = appState.activeSession;
  const slotDef = getAllDaySlotDefsUnfiltered(session).find((s) => s.slotId === slotId);
  if (!slotDef) return;

  const currentExId = session.slots[slotId].exId;
  const curEx = getExerciseDef(currentExId, appState);
  document.getElementById('swap-slot-badge').textContent = slotDef.label;

  const sameMuscleCustom = Object.values(appState.customExercises || {})
    .filter((ce) => ce.muscleGroup === curEx.muscleGroup)
    .map((ce) => ce.id);

  const allAltIds = Array.from(
    new Set([
      currentExId,
      ...(slotDef.alternatives || []),
      ...(curEx.busyFallbacks || []),
      ...sameMuscleCustom
    ])
  );

  document.getElementById('swap-options-list').innerHTML =
    allAltIds
      .map((exId) => {
        const ex = getExerciseDef(exId, appState);
        const profile = getExerciseProfile(exId, appState);
        const prog = appState.progressionByExercise[exId] || { weight: ex.defaultWeight };
        const isCur = exId === currentExId;
        return `
          <button type="button" class="swap-option-btn ${isCur ? 'is-current' : ''}" data-select-swap="${exId}">
            <div>
              <strong>${isCur ? '✓ ' : ''}${escapeHtml(ex.name)}</strong>
              <div class="muted-text" style="font-size:0.8rem;">${formatEquipmentSummary(profile, appState.profile.microPlates)}</div>
            </div>
            <div style="text-align:right;">
              <span class="badge ${isCur ? 'badge-green' : 'badge-neutral'}">${formatKg(prog.weight)} kg</span>
            </div>
          </button>
        `;
      })
      .join('') +
    `<button type="button" class="btn-secondary btn-sm" id="btn-swap-open-db" style="margin-top:6px;">📚 Weitere Übung aus Datenbank suchen / neu anlegen</button>`;

  document.getElementById('btn-swap-open-db').onclick = () => {
    document.getElementById('modal-swap-exercise').close();
    switchView('database');
  };

  document.getElementById('modal-swap-exercise').showModal();
}

function openAssignExerciseModal(exId) {
  activeAssignExId = exId;
  const session = ensureActiveSession();
  const ex = getExerciseDef(exId, appState);
  document.getElementById('assign-ex-title').textContent = `${ex.shortName} einbauen`;
  document.getElementById('assign-ex-subtitle').textContent =
    `Wähle, ob du eine heutige Übung in Tag ${session.workoutType} ersetzen oder sie als Zusatzübung anhängen möchtest:`;

  const daySlots = getAllDaySlotDefsUnfiltered(session);
  document.getElementById('assign-slot-options').innerHTML =
    `<button type="button" class="swap-option-btn" data-assign-target="BONUS">
      <div>
        <strong>➕ Als Zusatzübung ans heutige Training anhängen</strong>
        <div class="muted-text" style="font-size:0.8rem;">Behält alle bisherigen Übungen bei</div>
      </div>
      <span class="badge badge-green">Neu</span>
    </button>` +
    daySlots
      .map((sd) => {
        const curName = getExerciseDef(session.slots[sd.slotId]?.exId || sd.defaultExId, appState).shortName;
        return `
          <button type="button" class="swap-option-btn" data-assign-target="${sd.slotId}">
            <div>
              <strong>Ersetze ${escapeHtml(sd.label)}</strong>
              <div class="muted-text" style="font-size:0.8rem;">Aktuell: ${escapeHtml(curName)}</div>
            </div>
            <span class="badge badge-neutral">Tauschen</span>
          </button>
        `;
      })
      .join('');

  document.getElementById('modal-assign-db-ex').showModal();
}

function openCreateExerciseModal() {
  const mSel = document.getElementById('new-ex-muscle');
  mSel.innerHTML = Object.entries(MUSCLE_GROUPS)
    .map(([k, l]) => `<option value="${k}">${l}</option>`)
    .join('');

  const pSel = document.getElementById('new-ex-pose');
  pSel.innerHTML = POSE_OPTIONS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('');

  document.getElementById('new-ex-name').value = '';
  document.getElementById('modal-create-exercise').showModal();
}

function openNumpadModal(slotId, setIndex, field) {
  const session = appState.activeSession;
  const sl = session?.slots?.[slotId];
  const setObj = sl?.sets?.find((s) => s.setIndex === setIndex);
  if (!sl || !setObj) return;

  numpadCtx = { slotId, setIndex, field };
  const ex = getExerciseDef(sl.exId, appState);
  const profile = getExerciseProfile(sl.exId, appState);
  const input = document.getElementById('numpad-input');
  const presetsWrap = document.getElementById('numpad-presets');
  const title = document.getElementById('numpad-title');
  const hint = document.getElementById('numpad-hint');

  if (field === 'weight') {
    title.textContent = `${ex.shortName} · Gewicht (Satz ${setIndex})`;
    hint.textContent = `Wird automatisch auf eine gültige Stufe (${formatEquipmentSummary(profile, appState.profile.microPlates)}) gerundet.`;
    input.step = '0.5';
    input.min = '2';
    input.max = '360';
    input.value = setObj.weight;

    const presets =
      profile.equipment === 'dumbbell'
        ? [8, 12, 16, 20, 24, 30, 36]
        : profile.equipment === 'cable'
        ? [15, 25, 35, 50, 65, 80]
        : [40, 60, 70, 80, 100, 120, 140];

    presetsWrap.innerHTML = presets
      .map((v) => `<button type="button" class="btn-secondary btn-xs" data-numpad-preset="${v}">${v} kg</button>`)
      .join('');
  } else {
    title.textContent = `${ex.shortName} · Wiederholungen (Satz ${setIndex})`;
    hint.textContent = 'Wiederholungen direkt antippen oder eingeben.';
    input.step = '1';
    input.min = '1';
    input.max = '50';
    input.value = setObj.reps;
    presetsWrap.innerHTML = [5, 6, 8, 10, 12, 15, 20]
      .map((v) => `<button type="button" class="btn-secondary btn-xs" data-numpad-preset="${v}">${v} Wdh.</button>`)
      .join('');
  }

  document.getElementById('modal-numpad').showModal();
  setTimeout(() => {
    input.focus();
    input.select();
  }, 40);
}

function openKnowledgeModal(exId) {
  const ex = getExerciseDef(exId, appState);
  const fallbacks = (ex.busyFallbacks || [])
    .map((fid) => getExerciseDef(fid, appState).name)
    .join(' · ');

  document.getElementById('knowledge-modal-title').textContent = ex.name;
  document.getElementById('knowledge-modal-body').innerHTML = `
    ${renderExercise2DIllustration(ex)}
    <div class="progression-result-row">
      <strong>🎯 4 Technik-Cues (Start → Endposition)</strong>
      <ul style="margin:6px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:5px;font-size:0.88rem;color:var(--text-secondary);">
        ${(ex.cues || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
      </ul>
    </div>
    <div class="progression-result-row">
      <strong>🔬 Biomechanik &amp; Nutzen</strong>
      <p class="muted-text" style="color:var(--text-secondary);">${escapeHtml(ex.why || '')}</p>
    </div>
    <div class="progression-result-row">
      <strong>🛡️ Gelenkschutz &amp; Ausweichgeräte</strong>
      <p class="muted-text" style="color:var(--text-secondary);">${escapeHtml(ex.mobility || '')}</p>
      ${fallbacks ? `<p class="muted-text" style="margin-top:6px;"><strong>🚧 Wenn besetzt:</strong> ${escapeHtml(fallbacks)}</p>` : ''}
    </div>
  `;
  document.getElementById('modal-knowledge').showModal();
}

/* --------------------------------------------------------------------------
   8. WORKOUT ABSCHLIESSEN & IM VERLAUF SPEICHERN
   -------------------------------------------------------------------------- */
function finishWorkout() {
  const session = appState.activeSession;
  if (!session) return;

  const reEntry = getReEntryState(appState);
  const dayKey = session.workoutType;
  const visibleSlots = getCurrentDaySlotDefs(session);

  let totalLogged = 0;
  visibleSlots.forEach((sd) => {
    totalLogged += (session.slots[sd.slotId]?.sets || []).filter((s) => s.completed).length;
  });

  if (totalLogged === 0) {
    showToast('Bitte hake mindestens einen Arbeitssatz mit ✓ ab.');
    return;
  }

  const nowIso = new Date().toISOString();
  const isDeload = appState.training.deloadRemaining > 0;
  const progressionResults = [];
  const recordedExercises = [];

  visibleSlots.forEach((sd) => {
    const sl = session.slots[sd.slotId];
    const completedSets = (sl?.sets || []).filter((s) => s.completed);
    if (completedSets.length === 0) return;

    const ex = getExerciseDef(sl.exId, appState);
    const profile = getExerciseProfile(sl.exId, appState);
    const rx = getExercisePrescription(sl.exId, appState, {
      reEntry,
      reduceSetsByOne: session.reduceSetsByOne
    });

    const evalRes = evaluateExerciseProgression(
      sl,
      rx,
      profile,
      Boolean(appState.profile.microPlates)
    );

    const prevProg = appState.progressionByExercise[sl.exId] || {};
    appState.progressionByExercise[sl.exId] = {
      weight: evalRes.newWeight,
      targetReps: evalRes.newTargetReps,
      status: evalRes.status,
      reason: evalRes.reason,
      prevE1RM: prevProg.lastE1RM || null,
      lastE1RM: evalRes.bestE1RM || prevProg.lastE1RM || null
    };

    if (evalRes.bestE1RM && !appState.training.cycleStartE1RMs[sl.exId]) {
      appState.training.cycleStartE1RMs[sl.exId] = evalRes.bestE1RM;
    }

    progressionResults.push({
      exId: sl.exId,
      name: ex.shortName,
      ...evalRes
    });

    recordedExercises.push({
      slotId: sd.slotId,
      exId: sl.exId,
      name: ex.name,
      equipment: profile.equipment,
      ratio: profile.ratio,
      bestE1RM: evalRes.bestE1RM,
      sets: completedSets.map((s, idx) => ({
        setIndex: idx + 1,
        weight: s.weight,
        effectiveWeight: getEffectiveWeight(s.weight, profile),
        reps: s.reps,
        rir: s.rir,
        e1rm: computeE1RM(s.weight, s.reps, s.rir, profile)
      }))
    });
  });

  const bwVal = parseFloat(session.bodyweightInput);
  if (!isNaN(bwVal) && bwVal >= 35 && bwVal <= 250) {
    appState.profile.bodyweightKg = bwVal;
    const lastBw = appState.bodyweightLog[appState.bodyweightLog.length - 1];
    if (!lastBw || Math.abs(lastBw.weightKg - bwVal) >= 0.05 || Date.now() - Date.parse(lastBw.timestamp) > 21600000) {
      appState.bodyweightLog.push({
        timestamp: nowIso,
        updatedAt: nowIso,
        weightKg: bwVal,
        note: `Tag ${dayKey}`
      });
    }
  }

  const workoutRecord = {
    id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: nowIso,
    updatedAt: nowIso,
    planId: getActivePlan(appState).id,
    workoutType: dayKey,
    mode: appState.training.mode,
    mesocycleNumber: appState.training.mesocycleNumber,
    mesocycleUnit: appState.training.mesocycleUnit,
    isDeload,
    reEntryType: reEntry.type,
    readiness: Number(session.readiness),
    bodyweight: appState.profile.bodyweightKg,
    minimalMode: Boolean(appState.training.minimalMode),
    microPlates: Boolean(appState.profile.microPlates),
    note: (session.note || '').trim(),
    exercises: recordedExercises
  };
  appState.workouts.push(workoutRecord);

  if (reEntry.resetsFatigue) {
    appState.training.lowReadinessStreak = 0;
    appState.training.e1rmDropStreak = 0;
  } else if (!isDeload) {
    appState.training.lowReadinessStreak =
      Number(session.readiness) <= 2 ? appState.training.lowReadinessStreak + 1 : 0;

    const firstRecorded = recordedExercises[0];
    if (firstRecorded && firstRecorded.bestE1RM && reEntry.days <= 5) {
      const p = appState.progressionByExercise[firstRecorded.exId];
      if (p?.prevE1RM && firstRecorded.bestE1RM < p.prevE1RM * 0.96) {
        appState.training.e1rmDropStreak += 1;
      } else {
        appState.training.e1rmDropStreak = 0;
      }
    }

    if (appState.training.lowReadinessStreak >= 3) {
      appState.training.reactiveDeloadSuggested = true;
      appState.training.reactiveDeloadReason = '3× in Folge niedrige Tagesform (1–2) – 2 lockere Deload-Einheiten empfohlen.';
    } else if (appState.training.e1rmDropStreak >= 2) {
      appState.training.reactiveDeloadSuggested = true;
      appState.training.reactiveDeloadReason = 'Hauptübungs-E1RM 2× hintereinander >4 % gefallen – vorgezogener Deload empfohlen.';
    }
  }

  appState.training.nextWorkout = getNextDayKey(appState, dayKey);
  appState.training.simulatedPauseDays = null;

  if (reEntry.type === 'rampup') {
    appState.training.rampUpRemaining =
      appState.training.rampUpRemaining > 0 ? appState.training.rampUpRemaining - 1 : 1;
  }

  let triggerMesoModal = false;
  if (isDeload) {
    appState.training.deloadRemaining -= 1;
    if (appState.training.deloadRemaining <= 0) {
      appState.training.deloadRemaining = 0;
      appState.training.deloadType = null;
      appState.training.deloadReason = '';
      appState.training.lowReadinessStreak = 0;
      appState.training.e1rmDropStreak = 0;
      triggerMesoModal = true;
    }
  } else if (appState.training.mesocycleUnit >= 18) {
    appState.training.deloadRemaining = 2;
    appState.training.deloadType = 'planned';
    appState.training.deloadReason = 'Geplanter Deload nach Einheit 18/18.';
  } else {
    appState.training.mesocycleUnit += 1;
  }

  appState.activeSession = null;
  undoStack.length = 0;
  restTimer.stop(true);
  saveAndMaybeSync({ queueSync: true });

  openWorkoutCompleteModal(workoutRecord, progressionResults, triggerMesoModal);
}

function openWorkoutCompleteModal(workoutRecord, progressionResults, triggerMesoModal) {
  const modal = document.getElementById('modal-workout-complete');
  document.getElementById('complete-modal-title').textContent =
    `Tag ${workoutRecord.workoutType} gespeichert!`;

  document.getElementById('complete-modal-body').innerHTML = `
    <p class="muted-text">Neue Ziele für deine absolvierten Übungen (als Nächstes steht <strong>Tag ${appState.training.nextWorkout}</strong> an):</p>
    ${progressionResults
      .map((r) => {
        const cls =
          r.status === 'up'
            ? 'badge-green'
            : r.status === 'down'
            ? 'badge-red'
            : r.status === 'blue'
            ? 'badge-blue'
            : 'badge-amber';
        return `
          <div class="progression-result-row">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong>${escapeHtml(r.name)}</strong>
              <span class="badge ${cls}">${formatKg(r.newWeight)} kg · Ziel ${r.newTargetReps} Wdh.</span>
            </div>
            <small class="muted-text">${escapeHtml(r.reason)}</small>
          </div>
        `;
      })
      .join('')}
  `;

  document.getElementById('btn-confirm-next-workout').onclick = () => {
    modal.close();
    if (triggerMesoModal) openMesocycleCompleteModal();
    else renderAllViews();
  };
  modal.showModal();
}

function openMesocycleCompleteModal() {
  const modal = document.getElementById('modal-mesocycle-complete');
  const trackedIds = Object.keys(appState.training.cycleStartE1RMs || {});
  const rows = trackedIds.slice(0, 6).map((exId) => {
    const start = appState.training.cycleStartE1RMs[exId];
    const end = appState.progressionByExercise[exId]?.lastE1RM;
    const diff = start && end ? Number((end - start).toFixed(1)) : 0;
    return `
      <div class="progression-result-row" style="flex-direction:row;justify-content:space-between;align-items:center;">
        <strong>${escapeHtml(getExerciseDef(exId, appState).shortName)}</strong>
        <span class="badge ${diff >= 0 ? 'badge-green' : 'badge-neutral'}">
          ${end ? `${formatKg(end)} kg E1RM` : '–'} (${diff >= 0 ? '+' : ''}${formatKg(diff)} kg)
        </span>
      </div>
    `;
  });

  document.getElementById('meso-complete-body').innerHTML = `
    <p>Dein 18-Einheiten-Zyklus samt Deload ist abgeschlossen. Du kannst direkt weitertrainieren oder unter „Pläne“ einen neuen Schwerpunkt wählen.</p>
    ${rows.join('')}
  `;

  document.getElementById('btn-start-new-meso').onclick = () => {
    appState.training.mesocycleNumber += 1;
    appState.training.mesocycleUnit = 1;
    appState.training.cycleStartE1RMs = {};
    appState.activeSession = null;
    saveAndMaybeSync({ queueSync: true });
    modal.close();
    renderAllViews();
    showToast(`Mesozyklus ${appState.training.mesocycleNumber} gestartet!`);
  };

  modal.showModal();
}

/* --------------------------------------------------------------------------
   9. VERLAUF, ANALYTICS & SETTINGS
   -------------------------------------------------------------------------- */
function renderHistoryView() {
  const typeSel = document.getElementById('history-filter-type');
  const prevType = typeSel.value || 'ALL';
  const distinctDays = Array.from(new Set(appState.workouts.map((w) => w.workoutType).filter(Boolean)));
  typeSel.innerHTML =
    '<option value="ALL">Alle Trainingstage</option>' +
    distinctDays.map((d) => `<option value="${escapeHtml(d)}">Nur Tag ${escapeHtml(d)}</option>`).join('');
  typeSel.value = distinctDays.includes(prevType) ? prevType : 'ALL';

  const exSel = document.getElementById('history-filter-exercise');
  const prevVal = exSel.value || 'ALL';
  const allEx = { ...EXERCISES, ...(appState.customExercises || {}) };
  exSel.innerHTML =
    '<option value="ALL">Alle Übungen</option>' +
    Object.values(allEx)
      .map((ex) => `<option value="${ex.id}">${escapeHtml(ex.shortName)}</option>`)
      .join('');
  exSel.value = allEx[prevVal] ? prevVal : 'ALL';

  const typeFilter = typeSel.value;
  const exFilter = exSel.value;
  const listEl = document.getElementById('history-list');

  let items = [...appState.workouts].reverse();
  if (typeFilter !== 'ALL') items = items.filter((w) => w.workoutType === typeFilter);
  if (exFilter !== 'ALL') items = items.filter((w) => (w.exercises || []).some((e) => e.exId === exFilter));

  if (items.length === 0) {
    listEl.innerHTML = `
      <div class="card">
        <h3>Noch keine Einträge im Verlauf</h3>
        <p class="muted-text">Abgeschlossene Workouts erscheinen hier und können jederzeit bearbeitet oder gelöscht werden.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = items
    .map((w) => {
      const dt = new Date(w.timestamp).toLocaleString('de-DE', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      return `
        <article class="card">
          <div class="history-item-head">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="workout-badge">Tag ${escapeHtml(w.workoutType)}</span>
              <strong>${dt}</strong>
              <span class="badge badge-neutral">Einheit ${w.mesocycleUnit || 1}/18</span>
              ${w.isDeload ? '<span class="badge badge-blue">Deload</span>' : ''}
            </div>
            <button type="button" class="btn-secondary btn-xs" data-edit-workout="${w.id}">
              ✎ Bearbeiten / Löschen
            </button>
          </div>

          <div class="history-ex-list">
            ${(w.exercises || [])
              .map(
                (ex) => `
              <div class="history-ex-chip">
                <strong>${escapeHtml(getExerciseDef(ex.exId, appState).shortName || ex.name)}</strong>
                ${ex.bestE1RM ? `<span class="muted-text"> · E1RM ${formatKg(ex.bestE1RM)}</span>` : ''}
                <div class="muted-text" style="margin-top:3px;">
                  ${(ex.sets || []).map((s) => `${formatKg(s.weight)}×${s.reps} (@${s.rir})`).join(' · ')}
                </div>
              </div>
            `
              )
              .join('')}
          </div>
          ${w.note ? `<p class="muted-text" style="margin-top:8px;">📝 ${escapeHtml(w.note)}</p>` : ''}
        </article>
      `;
    })
    .join('');
}

function openHistoryEditModal(workoutId) {
  const w = appState.workouts.find((item) => item.id === workoutId);
  if (!w) return;
  activeHistoryEditId = workoutId;

  document.getElementById('edit-history-body').innerHTML = `
    <div class="form-row">
      <label for="hist-edit-note">Trainingsnotiz</label>
      <input type="text" id="hist-edit-note" value="${escapeHtml(w.note || '')}">
    </div>
    ${(w.exercises || [])
      .map(
        (ex, exIdx) => `
      <div class="progression-result-row">
        <strong>${escapeHtml(getExerciseDef(ex.exId, appState).shortName || ex.name)}</strong>
        ${(ex.sets || [])
          .map(
            (s, sIdx) => `
          <div style="display:grid;grid-template-columns:auto 1fr 1fr 1fr;gap:6px;align-items:center;margin-top:6px;">
            <span class="muted-text" style="font-size:0.8rem;">S${sIdx + 1}</span>
            <input type="number" step="0.5" value="${s.weight}" data-hedit-w="${exIdx}_${sIdx}" aria-label="Gewicht Satz ${sIdx + 1}" style="min-height:38px;padding:4px 8px;">
            <input type="number" step="1" value="${s.reps}" data-hedit-r="${exIdx}_${sIdx}" aria-label="Wiederholungen Satz ${sIdx + 1}" style="min-height:38px;padding:4px 8px;">
            <input type="number" step="1" min="0" max="5" value="${s.rir}" data-hedit-rir="${exIdx}_${sIdx}" aria-label="RIR Satz ${sIdx + 1}" style="min-height:38px;padding:4px 8px;">
          </div>
        `
          )
          .join('')}
      </div>
    `
      )
      .join('')}
  `;

  document.getElementById('modal-edit-history').showModal();
}

function renderAnalyticsView() {
  const kpiWrap = document.getElementById('analytics-kpis');
  const bw = appState.profile.bodyweightKg || 82;
  const sq = appState.progressionByExercise.squat_bb?.lastE1RM || appState.progressionByExercise.hack_squat?.lastE1RM || 0;
  const bn = appState.progressionByExercise.bench_bb?.lastE1RM || appState.progressionByExercise.bench_db?.lastE1RM || 0;
  const dl = appState.progressionByExercise.rdl_bb?.lastE1RM || appState.progressionByExercise.deadlift_conv?.lastE1RM || 0;
  const rel = sq || bn || dl ? ((sq + bn + dl) / bw).toFixed(2) : null;

  kpiWrap.innerHTML = `
    <div class="kpi-card"><span>Absolvierte Trainings</span><strong>${appState.workouts.length}</strong></div>
    <div class="kpi-card"><span>Zyklus-Stand</span><strong>#${appState.training.mesocycleNumber} · ${appState.training.mesocycleUnit}/18</strong></div>
    <div class="kpi-card"><span>Körpergewicht</span><strong>${formatKg(bw)} kg</strong></div>
    <div class="kpi-card"><span>Relativkraft-Index</span><strong>${rel ? `${rel}× KG` : '–'}</strong></div>
  `;

  const sel = document.getElementById('chart-e1rm-filter');
  const prev = sel.value || 'CORE';
  const coreOpts = [
    ['CORE', 'Hauptübungen im Vergleich'],
    ['squat_bb', 'Kniebeuge (LH)'],
    ['hack_squat', 'Hackenschmidt'],
    ['leg_press_45', '45°-Beinpresse'],
    ['bench_bb', 'Bankdrücken (LH)'],
    ['bench_db', 'Bankdrücken (KH)'],
    ['rdl_bb', 'Rumän. Kreuzheben'],
    ['deadlift_conv', 'Klass. Kreuzheben'],
    ['incline_db', 'Schrägbank (KH)']
  ];
  sel.innerHTML = coreOpts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  sel.value = coreOpts.some(([v]) => v === prev) ? prev : 'CORE';

  renderE1RMChart();
  renderBodyweightChart();
  renderFrequencyChart();
  renderExerciseMemoryTable();
}

function renderE1RMChart() {
  const wrap = document.getElementById('chart-e1rm');
  const filter = document.getElementById('chart-e1rm-filter').value || 'CORE';
  const defs = [
    { id: 'squat_bb', legacy: 'squat', label: 'Kniebeuge', color: '#22c55e' },
    { id: 'bench_bb', legacy: 'bench', label: 'Bankdrücken', color: '#38bdf8' },
    { id: 'rdl_bb', legacy: 'deadlift', label: 'RDL / Kreuzheben', color: '#f59e0b' },
    { id: 'incline_db', legacy: 'incline_db', label: 'Schrägbank KH', color: '#a78bfa' }
  ];

  const activeDefs =
    filter === 'CORE'
      ? defs
      : [{ id: filter, legacy: filter, label: getExerciseDef(filter, appState).shortName, color: '#22c55e' }];

  const series = activeDefs.map((d) => {
    const pts = [];
    appState.workouts.forEach((w, idx) => {
      const ex = (w.exercises || []).find((e) => e.exId === d.id || e.exId === d.legacy);
      if (ex && ex.bestE1RM) {
        pts.push({
          t: Date.parse(w.timestamp) || idx,
          label: new Date(w.timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }),
          y: ex.bestE1RM
        });
      }
    });
    return { ...d, pts };
  });

  const allPts = series.flatMap((s) => s.pts);
  if (allPts.length === 0) {
    wrap.innerHTML = '<p class="muted-text">Logge dein erstes Workout, um hier deinen E1RM-Verlauf zu sehen.</p>';
    return;
  }

  const W = 700;
  const H = 220;
  const pad = { top: 18, right: 22, bottom: 28, left: 44 };
  const minY = Math.floor(Math.min(...allPts.map((p) => p.y)) * 0.92);
  const maxY = Math.ceil(Math.max(...allPts.map((p) => p.y)) * 1.06) || minY + 10;
  const minT = Math.min(...allPts.map((p) => p.t));
  const maxT = Math.max(...allPts.map((p) => p.t));

  const xOf = (t) => (maxT === minT ? (pad.left + W - pad.right) / 2 : pad.left + ((t - minT) / (maxT - minT)) * (W - pad.left - pad.right));
  const yOf = (v) => pad.top + ((maxY - v) / Math.max(1, maxY - minY)) * (H - pad.top - pad.bottom);

  const grid = [0, 0.5, 1]
    .map((f) => {
      const y = pad.top + f * (H - pad.top - pad.bottom);
      const val = Math.round(maxY - f * (maxY - minY));
      return `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#263449" stroke-dasharray="3 3"/><text x="${pad.left - 6}" y="${y + 4}" text-anchor="end" fill="#94a3b8" font-size="11">${val}</text>`;
    })
    .join('');

  const paths = series
    .map((s) => {
      if (!s.pts.length) return '';
      const coords = s.pts.map((p) => ({ x: xOf(p.t), y: yOf(p.y), v: p.y, l: p.label }));
      const d = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
      const dots = coords
        .map(
          (c) => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="${s.color}" stroke="#080c14" stroke-width="2"><title>${s.label} (${c.l}): ${formatKg(c.v)} kg</title></circle>`
        )
        .join('');
      return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.6"/>${dots}`;
    })
    .join('');

  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="E1RM Kraftverlauf">
      <title>E1RM Kraftverlauf der Hauptübungen</title>
      ${grid}${paths}
    </svg>
    <div class="chart-legend">
      ${series.map((s) => `<span><i class="legend-dot" style="background:${s.color}"></i>${s.label}</span>`).join('')}
    </div>
  `;
}

function renderBodyweightChart() {
  const wrap = document.getElementById('chart-bodyweight');
  const pts = appState.bodyweightLog.slice(-14);
  if (!pts.length) {
    wrap.innerHTML = '<p class="muted-text">Noch keine Gewichts-Einträge vorhanden.</p>';
    return;
  }
  const W = 400;
  const H = 190;
  const pad = { top: 18, right: 18, bottom: 28, left: 42 };
  const vals = pts.map((p) => Number(p.weightKg));
  const minY = Math.floor(Math.min(...vals) - 1.5);
  const maxY = Math.ceil(Math.max(...vals) + 1.5);
  const coords = pts.map((p, i) => ({
    x: pts.length === 1 ? W / 2 : pad.left + (i / (pts.length - 1)) * (W - pad.left - pad.right),
    y: pad.top + ((maxY - Number(p.weightKg)) / Math.max(1, maxY - minY)) * (H - pad.top - pad.bottom)
  }));
  const d = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Körpergewicht Trend">
      <title>Körpergewicht Verlauf</title>
      <text x="${pad.left - 6}" y="${pad.top + 4}" text-anchor="end" fill="#94a3b8" font-size="11">${maxY}</text>
      <text x="${pad.left - 6}" y="${H - pad.bottom}" text-anchor="end" fill="#94a3b8" font-size="11">${minY}</text>
      ${coords.length > 1 ? `<path d="${d}" fill="none" stroke="#38bdf8" stroke-width="2.5"/>` : ''}
      ${coords.map((c) => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" fill="#38bdf8"/>`).join('')}
    </svg>
  `;
}

function renderFrequencyChart() {
  const wrap = document.getElementById('chart-frequency');
  const now = new Date();
  const buckets = [];
  for (let w = 7; w >= 0; w--) {
    const start = new Date(now);
    start.setDate(now.getDate() - w * 7 - 6);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setDate(now.getDate() - w * 7);
    end.setHours(23, 59, 59, 999);
    const count = appState.workouts.filter((wo) => {
      const t = new Date(wo.timestamp);
      return t >= start && t <= end;
    }).length;
    buckets.push({ label: w === 0 ? 'Akt.' : `-${w}W`, count });
  }
  const W = 400;
  const H = 190;
  const pad = { top: 20, right: 12, bottom: 26, left: 24 };
  const maxC = Math.max(4, ...buckets.map((b) => b.count));
  const bw = (W - pad.left - pad.right) / buckets.length;

  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Wöchentliche Trainingsfrequenz">
      <title>Trainings pro Woche in den letzten 8 Wochen</title>
      ${buckets
        .map((b, i) => {
          const h = (b.count / maxC) * (H - pad.top - pad.bottom);
          const x = pad.left + i * bw + 6;
          const y = H - pad.bottom - h;
          return `<rect x="${x}" y="${y}" width="${bw - 12}" height="${Math.max(3, h)}" rx="4" fill="${b.count > 0 ? '#22c55e' : '#263449'}"/><text x="${x + (bw - 12) / 2}" y="${y - 5}" text-anchor="middle" fill="#cbd5e1" font-size="11">${b.count}</text><text x="${x + (bw - 12) / 2}" y="${H - 8}" text-anchor="middle" fill="#94a3b8" font-size="10">${b.label}</text>`;
        })
        .join('')}
    </svg>
  `;
}

function renderExerciseMemoryTable() {
  const wrap = document.getElementById('analytics-exercise-table');
  const allEx = { ...EXERCISES, ...(appState.customExercises || {}) };
  const rows = Object.values(allEx).map((ex) => {
    const prog = appState.progressionByExercise[ex.id] || { weight: ex.defaultWeight };
    return `
      <tr>
        <td><strong>${escapeHtml(ex.shortName)}</strong></td>
        <td>${formatKg(prog.weight)} kg</td>
        <td>${prog.lastE1RM ? `${formatKg(prog.lastE1RM)} kg` : '–'}</td>
        <td>${prog.status === 'up' ? '🟢 Steigern' : prog.status === 'down' ? '🔴 Schutz' : prog.status === 'hold' ? '🟡 Konsolidieren' : '⚪ Bereit'}</td>
      </tr>
    `;
  });

  wrap.innerHTML = `
    <table class="data-table">
      <caption>Arbeitsgewichte und E1RM-Gedächtnis aller hinterlegten Übungen</caption>
      <thead>
        <tr>
          <th scope="col">Übung</th>
          <th scope="col">Arbeitsgewicht</th>
          <th scope="col">Letztes E1RM</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>${rows.join('')}</tbody>
    </table>
  `;
}

function getEffectivePairUrl() {
  const pubInput = document.getElementById('setting-public-app-url');
  let base = (pubInput?.value || '').trim();
  if (!base) {
    base =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'https://kamikazekebab.github.io/mcfit-coach/'
        : `${window.location.origin}${window.location.pathname}`;
    if (pubInput) pubInput.value = base;
  }
  const gas = (appState.sync.gasUrl || '').trim();
  return gas ? `${base.replace(/#.*$/, '')}#gas=${encodeURIComponent(gas)}` : base;
}

function renderSettingsView() {
  document.getElementById('setting-mode').value = appState.training.mode || 'hybrid';
  document.getElementById('setting-age').value = appState.profile.age;
  document.getElementById('setting-bw').value = appState.profile.bodyweightKg;
  document.getElementById('setting-hip-mobility').checked = Boolean(appState.profile.hipMobilityPriority);
  document.getElementById('setting-microplates').checked = Boolean(appState.profile.microPlates);
  document.getElementById('setting-gas-url').value = appState.sync.gasUrl || '';
  document.getElementById('sim-pause-days').value =
    appState.training.simulatedPauseDays !== null ? appState.training.simulatedPauseDays : '';

  renderQrPairingBox();
  updateSyncBadges();
}

function renderQrPairingBox() {
  const qrWrap = document.getElementById('qr-code-container');
  if (!qrWrap) return;
  try {
    qrWrap.innerHTML = renderQrSvg(getEffectivePairUrl());
  } catch (err) {
    qrWrap.innerHTML = `<p class="muted-text">Bitte „Handy-Startlink kopieren“ nutzen.</p>`;
  }
}

function updateSyncBadges() {
  const pill = document.getElementById('global-sync-pill');
  const pillText = document.getElementById('global-sync-text');
  const statusLbl = document.getElementById('settings-sync-status-label');
  const queueLbl = document.getElementById('settings-sync-queue-label');
  const lastLbl = document.getElementById('settings-last-sync-label');

  pill.classList.remove('is-synced', 'is-queued', 'is-error');
  const hasUrl = Boolean((appState.sync.gasUrl || '').trim());
  const q = appState.sync.queueCount || 0;

  let txt = 'Lokal gespeichert';
  if (hasUrl) {
    if (!navigator.onLine || appState.sync.status === 'queued' || q > 0) {
      pill.classList.add('is-queued');
      txt = `Offline gepuffert (${q})`;
    } else if (appState.sync.status === 'synced') {
      pill.classList.add('is-synced');
      txt = 'Synchronisiert';
    } else if (appState.sync.status === 'error') {
      pill.classList.add('is-error');
      txt = 'Sync-Fehler';
    } else {
      txt = 'Cloud bereit';
    }
  }

  pillText.textContent = txt;
  if (statusLbl) statusLbl.textContent = hasUrl ? txt : 'Nur lokal (keine URL)';
  if (queueLbl) queueLbl.textContent = `${q} ausstehende Änderung(en)`;
  if (lastLbl) {
    lastLbl.textContent = appState.sync.lastSyncAt
      ? new Date(appState.sync.lastSyncAt).toLocaleString('de-DE')
      : 'Noch nie';
  }
}

function renderTimerDock(snap) {
  const dock = document.getElementById('rest-timer-dock');
  if (!snap.running) {
    dock.classList.add('is-hidden');
    return;
  }
  dock.classList.remove('is-hidden');
  const mins = String(Math.floor(snap.remainingSec / 60)).padStart(2, '0');
  const secs = String(snap.remainingSec % 60).padStart(2, '0');
  document.getElementById('timer-clock').textContent = `${mins}:${secs}`;
  document.getElementById('timer-exercise-label').textContent = snap.label;
  document.getElementById('timer-toggle-pause').textContent = snap.paused ? 'Weiter' : 'Pause';
  document.getElementById('timer-progress-bar').style.width = `${snap.progressPct}%`;
}

/* --------------------------------------------------------------------------
   10. EVENTS & NAVIGATION
   -------------------------------------------------------------------------- */
function switchView(viewName) {
  document.querySelectorAll('.nav-btn').forEach((b) => {
    const active = b.dataset.view === viewName;
    b.classList.toggle('is-active', active);
    if (active) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  document.querySelectorAll('.view').forEach((v) => {
    v.classList.toggle('is-active', v.id === `view-${viewName}`);
  });

  if (viewName === 'training') renderTrainingView();
  if (viewName === 'plans') renderPlansView();
  if (viewName === 'database') renderDatabaseView();
  if (viewName === 'history') renderHistoryView();
  if (viewName === 'analytics') renderAnalyticsView();
  if (viewName === 'settings') renderSettingsView();
}

function renderAllViews() {
  renderTrainingView();
  renderPlansView();
  renderDatabaseView();
  renderHistoryView();
  renderAnalyticsView();
  renderSettingsView();
}

function loadDemoData() {
  const now = Date.now();
  const day = 86400000;
  const entries = [
    { d: 17, t: 'A', u: 1, bw: 83.0, e1: ['squat_bb', 60, 8, 3], e2: ['bench_bb', 55, 8, 3] },
    { d: 14, t: 'B', u: 2, bw: 82.8, e1: ['rdl_bb', 70, 8, 3], e2: ['incline_db', 20, 8, 3] },
    { d: 10, t: 'A', u: 3, bw: 82.5, e1: ['squat_bb', 61, 8, 3], e2: ['bench_bb', 56, 8, 3] },
    { d: 7, t: 'B', u: 4, bw: 82.3, e1: ['rdl_bb', 72.5, 8, 3], e2: ['incline_db', 22, 7, 2] },
    { d: 4, t: 'A', u: 5, bw: 82.1, e1: ['squat_bb', 62.5, 8, 2], e2: ['bench_bb', 57.5, 8, 2] },
    { d: 2, t: 'B', u: 6, bw: 81.9, e1: ['rdl_bb', 75, 8, 2], e2: ['incline_db', 22, 8, 2] }
  ];

  appState.workouts = entries.map((it, i) => {
    const ts = new Date(now - it.d * day).toISOString();
    const mkEx = ([id, w, r, rir]) => ({
      exId: id,
      name: getExerciseDef(id, appState).name,
      bestE1RM: computeE1RM(w, r, rir, getExerciseProfile(id, appState)),
      sets: [1, 2, 3].map((si) => ({ setIndex: si, weight: w, reps: si === 3 ? r - 1 : r, rir }))
    });
    return {
      id: `demo_v3_${i + 1}`,
      timestamp: ts,
      updatedAt: ts,
      workoutType: it.t,
      mode: 'hybrid',
      mesocycleNumber: 1,
      mesocycleUnit: it.u,
      isDeload: false,
      readiness: 4,
      bodyweight: it.bw,
      note: 'Beispiel-Training',
      exercises: [mkEx(it.e1), mkEx(it.e2)]
    };
  });

  appState.bodyweightLog = entries.map((it) => {
    const ts = new Date(now - it.d * day).toISOString();
    return { timestamp: ts, updatedAt: ts, weightKg: it.bw, note: 'Demo' };
  });

  appState.profile.bodyweightKg = 81.9;
  appState.training.mesocycleUnit = 7;
  appState.progressionByExercise.squat_bb.weight = 63.5;
  appState.progressionByExercise.squat_bb.lastE1RM = 83.3;
  appState.progressionByExercise.bench_bb.weight = 58.5;
  appState.progressionByExercise.bench_bb.lastE1RM = 76.7;
  appState.progressionByExercise.rdl_bb.weight = 76;
  appState.progressionByExercise.rdl_bb.lastE1RM = 100.0;
  appState.progressionByExercise.incline_db.weight = 24;
  appState.progressionByExercise.incline_db.lastE1RM = 29.3;

  appState.activeSession = null;
  saveAndMaybeSync({ queueSync: true });
  renderAllViews();
  showToast('6 Beispiel-Einheiten geladen!');
}

function bindEvents() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.closeModal)?.close();
    });
  });

  document.getElementById('global-sync-pill').addEventListener('click', () => {
    if (appState.sync.gasUrl) triggerCloudSync(false);
    else switchView('settings');
  });

  // Undo & Tag wechseln
  document.getElementById('btn-undo-action').addEventListener('click', performUndo);

  document.getElementById('btn-switch-day').addEventListener('click', () => {
    const cur = getActiveDayKey(appState);
    appState.training.nextWorkout = getNextDayKey(appState, cur);
    appState.activeSession = null;
    saveAndMaybeSync();
    renderTrainingView();
    showToast(`Gewechselt auf Tag ${appState.training.nextWorkout}`);
  });

  document.getElementById('chip-microplates').addEventListener('click', () => {
    appState.profile.microPlates = !appState.profile.microPlates;
    refreshUncompletedSessionTargets();
    saveAndMaybeSync({ queueSync: true });
    renderTrainingView();
    showToast(appState.profile.microPlates ? 'Micro-Plates (0,5 kg) AN' : 'Micro-Plates AUS');
  });

  document.getElementById('chip-minimal').addEventListener('click', () => {
    appState.training.minimalMode = !appState.training.minimalMode;
    saveAndMaybeSync();
    renderTrainingView();
  });

  document.getElementById('btn-reveal-all').addEventListener('click', () => {
    appState.training.minimalMode = false;
    saveAndMaybeSync();
    renderTrainingView();
  });

  document.getElementById('chip-wakelock').addEventListener('click', () => wakeLock.toggle());

  document.getElementById('chip-expand-all').addEventListener('click', () => {
    if (!appState.activeSession) return;
    appState.activeSession.expandAll = !appState.activeSession.expandAll;
    saveAndMaybeSync({ touchTimestamp: false });
    renderTrainingView();
  });

  // Pläne aktivieren (`🗂️ Pläne`)
  document.getElementById('plans-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-activate-plan]');
    if (!btn) return;
    const plan = TRAINING_PLANS[btn.dataset.activatePlan];
    if (!plan) return;
    appState.training.activePlanId = plan.id;
    appState.training.mode = plan.recommendedMode || 'hybrid';
    appState.training.nextWorkout = plan.dayOrder[0];
    appState.activeSession = null;
    saveAndMaybeSync({ queueSync: true });
    renderAllViews();
    switchView('training');
    showToast(`✓ Trainingsplan aktiviert: ${plan.name}`);
  });

  // Übungsdatenbank Filter & Aktionen (`📚 Übungen`)
  ['db-search', 'db-filter-suitability', 'db-filter-muscle', 'db-filter-equip'].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener(id === 'db-search' ? 'input' : 'change', renderDatabaseView);
  });

  document.getElementById('btn-open-new-db-ex').addEventListener('click', openCreateExerciseModal);

  document.getElementById('db-exercises-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-assign-db-ex]');
    if (btn) openAssignExerciseModal(btn.dataset.assignDbEx);
  });

  document.getElementById('assign-slot-options').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-assign-target]');
    if (!btn || !activeAssignExId) return;
    const target = btn.dataset.assignTarget;
    const session = ensureActiveSession();
    const ex = getExerciseDef(activeAssignExId, appState);

    if (target === 'BONUS') {
      pushUndoSnapshot(`Zusatzübung ${ex.shortName} hinzugefügt`);
      const bonusSlotId = `BONUS_${Date.now().toString(36)}`;
      const bonusDef = {
        slotId: bonusSlotId,
        label: `Zusatz · ${ex.shortName}`,
        core: false,
        isBonus: true,
        defaultExId: activeAssignExId,
        alternatives: ex.busyFallbacks || []
      };
      session.bonusSlots = session.bonusSlots || [];
      session.bonusSlots.push(bonusDef);
      session.slots[bonusSlotId] = buildSlotSessionState(
        bonusDef,
        getReEntryState(appState),
        session.reduceSetsByOne,
        activeAssignExId
      );
      session.focusedGroupKey = getGroupKeyForSlot(bonusDef, session.workoutType);
      saveAndMaybeSync({ touchTimestamp: false });
      document.getElementById('modal-assign-db-ex').close();
      switchView('training');
      showToast(`➕ ${ex.shortName} ans heutige Training angehängt!`);
    } else {
      document.getElementById('modal-assign-db-ex').close();
      swapSlotToExercise(target, activeAssignExId);
      switchView('training');
    }
  });

  document.getElementById('create-ex-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('new-ex-name').value.trim();
    if (!name) return;
    const muscleGroup = document.getElementById('new-ex-muscle').value;
    const pose = document.getElementById('new-ex-pose').value;
    const eqRaw = document.getElementById('new-ex-equip').value;
    const startW = Math.max(2, parseFloat(document.getElementById('new-ex-weight').value) || 30);

    let equipment = eqRaw;
    let defaultRatio = '1:1';
    if (eqRaw === 'cable_1') {
      equipment = 'cable';
      defaultRatio = '1:1';
    } else if (eqRaw === 'cable_2') {
      equipment = 'cable';
      defaultRatio = '2:1';
    }

    const newId = `custom_${Date.now().toString(36)}`;
    appState.customExercises[newId] = {
      id: newId,
      name,
      shortName: name,
      muscleGroup,
      pose,
      suitability: ['hypertrophy', 'fitness'],
      busyFallbacks: [],
      equipment,
      defaultRatio,
      bilateralDumbbell: equipment === 'dumbbell',
      defaultWeight: startW,
      core: false,
      isolation: false,
      warmup: false,
      cues: ['Sauberes Setup, kontrollierte Exzentrik (2–3 Sek.) und ruhiger Umkehrpunkt.'],
      why: 'Deine individuell angelegte Übung mit eigenem Kraftgedächtnis.',
      mobility: 'Bewegungsumfang an deine aktive Gelenkkontrolle anpassen.'
    };
    appState.progressionByExercise[newId] = {
      weight: startW,
      targetReps: null,
      status: 'baseline',
      reason: 'Eigene Übung in Datenbank erstellt',
      lastE1RM: null,
      prevE1RM: null
    };

    document.getElementById('modal-create-exercise').close();
    saveAndMaybeSync({ queueSync: true });
    renderDatabaseView();
    showToast(`✓ "${name}" zur Übungsdatenbank hinzugefügt!`);
  });

  // Banner, Precheck & Primer Delegation
  document.getElementById('training-banners').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-banner-action]');
    if (!btn) return;
    if (btn.dataset.bannerAction === 'start-deload') {
      appState.training.deloadRemaining = 2;
      appState.training.deloadType = 'reactive';
      appState.training.deloadReason = appState.training.reactiveDeloadReason;
      appState.training.reactiveDeloadSuggested = false;
      appState.activeSession = null;
      saveAndMaybeSync({ queueSync: true });
      renderTrainingView();
      showToast('Deload (2 Einheiten) aktiviert.');
    } else if (btn.dataset.bannerAction === 'dismiss-deload') {
      appState.training.reactiveDeloadSuggested = false;
      saveAndMaybeSync();
      renderTrainingView();
    }
  });

  document.getElementById('precheck-container').addEventListener('click', (e) => {
    const session = appState.activeSession;
    if (!session) return;

    const rBtn = e.target.closest('[data-readiness]');
    if (rBtn) {
      const val = Number(rBtn.dataset.readiness);
      session.readiness = val;
      if (val >= 3) {
        session.reduceSetsByOne = false;
        session.readinessConfirmed = true;
      }
      refreshUncompletedSessionTargets();
      saveAndMaybeSync({ touchTimestamp: false });
      renderTrainingView();
      return;
    }

    const actBtn = e.target.closest('[data-precheck-action]');
    if (!actBtn) return;
    const act = actBtn.dataset.precheckAction;
    if (act === 'expand') session.readinessConfirmed = false;
    else if (act === 'collapse') session.readinessConfirmed = true;
    else if (act === 'toggle-reduce') {
      session.reduceSetsByOne = !session.reduceSetsByOne;
      getAllDaySlotDefsUnfiltered(session).forEach((sd) => {
        const sl = session.slots[sd.slotId];
        const rx = getExercisePrescription(sl.exId, appState, {
          reduceSetsByOne: session.reduceSetsByOne
        });
        const done = sl.sets.filter((s) => s.completed);
        if (done.length < rx.setsCount) {
          while (sl.sets.length < rx.setsCount) {
            const last = sl.sets[sl.sets.length - 1];
            sl.sets.push({ ...last, setIndex: sl.sets.length + 1, completed: false });
          }
          while (sl.sets.length > rx.setsCount && !sl.sets[sl.sets.length - 1].completed) {
            sl.sets.pop();
          }
        }
      });
      session.readinessConfirmed = true;
    } else if (act === 'save-bw') {
      const inp = document.getElementById('quick-bw-input');
      const val = parseFloat(inp?.value);
      if (!isNaN(val) && val >= 35 && val <= 250) {
        session.bodyweightInput = val;
        appState.profile.bodyweightKg = val;
        const nowIso = new Date().toISOString();
        appState.bodyweightLog.push({ timestamp: nowIso, updatedAt: nowIso, weightKg: val, note: 'Check-in' });
      }
      session.readinessConfirmed = true;
      saveAndMaybeSync({ queueSync: true });
      renderTrainingView();
      return;
    }
    saveAndMaybeSync({ touchTimestamp: false });
    renderTrainingView();
  });

  document.getElementById('primer-container').addEventListener('click', (e) => {
    const session = appState.activeSession;
    if (!session) return;
    const plan = getActivePlan(appState);
    const dayObj = plan.days[session.workoutType] || Object.values(plan.days)[0];
    const primer = JOINT_PRIMERS[dayObj.primerType || 'squat'] || JOINT_PRIMERS.squat;

    const stepBtn = e.target.closest('[data-primer-step]');
    if (stepBtn) {
      session.primerDone[stepBtn.dataset.primerStep] = !session.primerDone[stepBtn.dataset.primerStep];
      saveAndMaybeSync({ touchTimestamp: false });
      renderTrainingView();
      return;
    }

    const timerBtn = e.target.closest('[data-primer-timer]');
    if (timerBtn) {
      restTimer.start(Number(timerBtn.dataset.primerTimer), timerBtn.dataset.primerLabel);
      return;
    }

    const actBtn = e.target.closest('[data-primer-action]');
    if (!actBtn) return;
    const act = actBtn.dataset.primerAction;
    if (act === 'complete-all') {
      primer.steps.forEach((st) => {
        session.primerDone[st.id] = true;
      });
      session.primerCollapsed = true;
    } else if (act === 'collapse') {
      session.primerCollapsed = true;
    } else if (act === 'toggle-collapse') {
      const allDone = primer.steps.every((st) => session.primerDone[st.id]);
      if (allDone) {
        primer.steps.forEach((st) => {
          session.primerDone[st.id] = false;
        });
        session.primerCollapsed = false;
      } else {
        session.primerCollapsed = !session.primerCollapsed;
      }
    }
    saveAndMaybeSync({ touchTimestamp: false });
    renderTrainingView();
  });

  // Slots-Container Delegation
  document.getElementById('slots-container').addEventListener('click', (e) => {
    const session = appState.activeSession;
    if (!session) return;

    const focusBtn = e.target.closest('[data-focus-group]');
    if (focusBtn) {
      session.focusedGroupKey = focusBtn.dataset.focusGroup;
      saveAndMaybeSync({ touchTimestamp: false });
      renderTrainingView();
      return;
    }

    // Direkt-Ausweichchip ("Gerät besetzt?")
    const quickSwap = e.target.closest('[data-quick-swap]');
    if (quickSwap) {
      swapSlotToExercise(quickSwap.dataset.quickSwap, quickSwap.dataset.exid);
      return;
    }

    const swapBtn = e.target.closest('[data-open-swap]');
    if (swapBtn) {
      openSwapModal(swapBtn.dataset.openSwap);
      return;
    }

    const infoBtn = e.target.closest('[data-open-knowledge]');
    if (infoBtn) {
      openKnowledgeModal(infoBtn.dataset.openKnowledge);
      return;
    }

    const ratioBtn = e.target.closest('[data-toggle-ratio]');
    if (ratioBtn) {
      const exId = ratioBtn.dataset.toggleRatio;
      const cur = getExerciseProfile(exId, appState).ratio;
      appState.equipmentOverrides[exId] = {
        ...(appState.equipmentOverrides[exId] || {}),
        ratio: cur === '2:1' ? '1:1' : '2:1'
      };
      saveAndMaybeSync({ queueSync: true });
      renderTrainingView();
      return;
    }

    const halfBtn = e.target.closest('[data-toggle-halfstep]');
    if (halfBtn) {
      const exId = halfBtn.dataset.toggleHalfstep;
      const cur = getExerciseProfile(exId, appState).machineHalfStep;
      appState.equipmentOverrides[exId] = {
        ...(appState.equipmentOverrides[exId] || {}),
        machineHalfStep: !cur
      };
      saveAndMaybeSync({ queueSync: true });
      renderTrainingView();
      return;
    }

    const warmBtn = e.target.closest('[data-warmup-slot]');
    if (warmBtn) {
      const sl = session.slots[warmBtn.dataset.warmupSlot];
      const w = sl?.warmupSets?.find((x) => x.id === warmBtn.dataset.wid);
      if (w) w.done = !w.done;
      saveAndMaybeSync({ touchTimestamp: false });
      renderTrainingView();
      return;
    }

    const numBtn = e.target.closest('[data-open-numpad]');
    if (numBtn) {
      openNumpadModal(numBtn.dataset.openNumpad, Number(numBtn.dataset.set), numBtn.dataset.field);
      return;
    }

    const stepW = e.target.closest('[data-step-w]');
    if (stepW) {
      const slotId = stepW.dataset.stepW;
      const setIdx = Number(stepW.dataset.set);
      const dir = Number(stepW.dataset.dir);
      const sl = session.slots[slotId];
      const setObj = sl?.sets?.find((s) => s.setIndex === setIdx);
      if (!setObj) return;
      pushUndoSnapshot(`Gewicht geändert (Satz ${setIdx})`);
      const profile = getExerciseProfile(sl.exId, appState);
      const newW = stepWeight(setObj.weight, profile, dir, Boolean(appState.profile.microPlates));
      setObj.weight = newW;
      setObj.weightEdited = true;
      sl.sets.forEach((s) => {
        if (s.setIndex > setIdx && !s.completed && !s.weightEdited) s.weight = newW;
      });
      refreshUncompletedSessionTargets();
      saveAndMaybeSync({ touchTimestamp: false });
      renderTrainingView();
      return;
    }

    const stepR = e.target.closest('[data-step-r]');
    if (stepR) {
      const sl = session.slots[stepR.dataset.stepR];
      const setObj = sl?.sets?.find((s) => s.setIndex === Number(stepR.dataset.set));
      if (!setObj) return;
      pushUndoSnapshot(`Wdh. geändert (Satz ${setObj.setIndex})`);
      setObj.reps = Math.max(1, Math.min(50, setObj.reps + Number(stepR.dataset.dir)));
      setObj.repsEdited = true;
      saveAndMaybeSync({ touchTimestamp: false });
      renderTrainingView();
      return;
    }

    const rirBtn = e.target.closest('[data-set-rir]');
    if (rirBtn) {
      const sl = session.slots[rirBtn.dataset.setRir];
      const setObj = sl?.sets?.find((s) => s.setIndex === Number(rirBtn.dataset.set));
      if (!setObj) return;
      setObj.rir = Number(rirBtn.dataset.rir);
      saveAndMaybeSync({ touchTimestamp: false });
      renderTrainingView();
      return;
    }

    // Satz abhaken / aufheben MIT UNDO-TOAST
    const doneBtn = e.target.closest('[data-complete-set]');
    if (doneBtn) {
      const slotId = doneBtn.dataset.completeSet;
      const setIdx = Number(doneBtn.dataset.set);
      const sl = session.slots[slotId];
      const setObj = sl?.sets?.find((s) => s.setIndex === setIdx);
      if (!setObj) return;

      const ex = getExerciseDef(sl.exId, appState);
      pushUndoSnapshot(`${ex.shortName} Satz ${setIdx}`);

      setObj.completed = !setObj.completed;
      if (setObj.completed) {
        const rx = getExercisePrescription(sl.exId, appState, {
          reduceSetsByOne: session.reduceSetsByOne
        });
        const slotDef = getAllDaySlotDefsUnfiltered(session).find((s) => s.slotId === slotId);
        const isFirstOfSuperset =
          slotDef?.supersetTag &&
          getAllDaySlotDefsUnfiltered(session).find((s) => s.supersetTag === slotDef.supersetTag)?.slotId === slotId;

        if (isFirstOfSuperset) {
          restTimer.start(20, 'Supersatz-Wechsel');
        } else {
          restTimer.start(rx.restSec, `Pause nach ${ex.shortName}`);
        }
        autoAdvanceFocusIfGroupDone(session);
        showToastWithUndo(`✓ ${ex.shortName} Satz ${setIdx} abgehakt`);
      } else {
        restTimer.stop(true);
        showToast(`Haken bei ${ex.shortName} Satz ${setIdx} entfernt.`);
      }

      saveAndMaybeSync({ touchTimestamp: false });
      renderTrainingView();
      return;
    }

    const addBtn = e.target.closest('[data-add-set]');
    if (addBtn) {
      const sl = session.slots[addBtn.dataset.addSet];
      if (!sl) return;
      pushUndoSnapshot('Zusatzsatz hinzugefügt');
      const last = sl.sets[sl.sets.length - 1] || { weight: 20, reps: 8, rir: 2 };
      sl.sets.push({
        setIndex: sl.sets.length + 1,
        weight: last.weight,
        reps: last.reps,
        rir: last.rir,
        completed: false,
        weightEdited: true,
        repsEdited: true
      });
      saveAndMaybeSync({ touchTimestamp: false });
      renderTrainingView();
      return;
    }

    const remBtn = e.target.closest('[data-remove-set]');
    if (remBtn) {
      const sl = session.slots[remBtn.dataset.removeSet];
      if (!sl || sl.sets.length <= 1) return;
      pushUndoSnapshot('Satz entfernt');
      sl.sets.pop();
      saveAndMaybeSync({ touchTimestamp: false });
      renderTrainingView();
    }
  });

  // Swap Modal Auswahl
  document.getElementById('swap-options-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-select-swap]');
    if (btn && activeSwapSlotId) {
      document.getElementById('modal-swap-exercise').close();
      swapSlotToExercise(activeSwapSlotId, btn.dataset.selectSwap);
    }
  });

  // Numpad
  document.getElementById('numpad-presets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-numpad-preset]');
    if (btn) document.getElementById('numpad-input').value = btn.dataset.numpadPreset;
  });

  document.getElementById('numpad-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!numpadCtx || !appState.activeSession) return;
    const { slotId, setIndex, field } = numpadCtx;
    const sl = appState.activeSession.slots[slotId];
    const setObj = sl?.sets?.find((s) => s.setIndex === setIndex);
    if (!setObj) return;

    const rawVal = parseFloat(document.getElementById('numpad-input').value);
    const applyAll = document.getElementById('numpad-apply-all').checked;
    if (isNaN(rawVal) || rawVal <= 0) return;

    pushUndoSnapshot(`Direkteingabe (${field === 'weight' ? 'Gewicht' : 'Wdh.'})`);

    if (field === 'weight') {
      const profile = getExerciseProfile(sl.exId, appState);
      const snapped = snapToValidWeight(rawVal, profile, Boolean(appState.profile.microPlates));
      setObj.weight = snapped;
      setObj.weightEdited = true;
      if (applyAll) {
        sl.sets.forEach((s) => {
          if (s.setIndex > setIndex && !s.completed) {
            s.weight = snapped;
            s.weightEdited = true;
          }
        });
      }
      refreshUncompletedSessionTargets();
    } else {
      const reps = Math.max(1, Math.min(60, Math.round(rawVal)));
      setObj.reps = reps;
      setObj.repsEdited = true;
      if (applyAll) {
        sl.sets.forEach((s) => {
          if (s.setIndex > setIndex && !s.completed) {
            s.reps = reps;
            s.repsEdited = true;
          }
        });
      }
    }

    document.getElementById('modal-numpad').close();
    saveAndMaybeSync({ touchTimestamp: false });
    renderTrainingView();
  });

  // Footer & Timer
  document.getElementById('workout-note-input').addEventListener('input', (e) => {
    if (appState.activeSession) {
      appState.activeSession.note = e.target.value;
      saveAndMaybeSync({ touchTimestamp: false });
    }
  });

  document.getElementById('btn-reset-session').addEventListener('click', () => {
    pushUndoSnapshot('Einheit zurückgesetzt');
    ensureActiveSession(true);
    restTimer.stop(true);
    renderTrainingView();
    showToast('Heutige Einheit frisch zurückgesetzt.');
  });

  document.getElementById('btn-finish-workout').addEventListener('click', finishWorkout);

  document.getElementById('timer-sub-15').addEventListener('click', () => restTimer.adjustSeconds(-15));
  document.getElementById('timer-add-15').addEventListener('click', () => restTimer.adjustSeconds(15));
  document.getElementById('timer-toggle-pause').addEventListener('click', () => restTimer.togglePause());
  document.getElementById('timer-sound-toggle').addEventListener('click', (e) => {
    restTimer.soundEnabled = !restTimer.soundEnabled;
    e.currentTarget.textContent = restTimer.soundEnabled ? '🔔' : '🔕';
    e.currentTarget.setAttribute('aria-pressed', String(restTimer.soundEnabled));
  });
  document.getElementById('timer-skip').addEventListener('click', () => restTimer.stop(true));

  // Verlauf & Analytics
  document.getElementById('history-filter-type').addEventListener('change', renderHistoryView);
  document.getElementById('history-filter-exercise').addEventListener('change', renderHistoryView);
  document.getElementById('chart-e1rm-filter').addEventListener('change', renderE1RMChart);

  document.getElementById('history-list').addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit-workout]');
    if (editBtn) openHistoryEditModal(editBtn.dataset.editWorkout);
  });

  document.getElementById('btn-save-history-edits').addEventListener('click', () => {
    const w = appState.workouts.find((item) => item.id === activeHistoryEditId);
    if (!w) return;
    w.note = document.getElementById('hist-edit-note').value.trim();
    const modal = document.getElementById('modal-edit-history');

    (w.exercises || []).forEach((ex, exIdx) => {
      const profile = getExerciseProfile(ex.exId, appState);
      let best = 0;
      (ex.sets || []).forEach((s, sIdx) => {
        const wInp = modal.querySelector(`[data-hedit-w="${exIdx}_${sIdx}"]`);
        const rInp = modal.querySelector(`[data-hedit-r="${exIdx}_${sIdx}"]`);
        const rirInp = modal.querySelector(`[data-hedit-rir="${exIdx}_${sIdx}"]`);
        if (wInp) s.weight = Math.max(1, parseFloat(wInp.value) || s.weight);
        if (rInp) s.reps = Math.max(1, parseInt(rInp.value, 10) || s.reps);
        if (rirInp) s.rir = Math.max(0, Math.min(5, parseInt(rirInp.value, 10) || 0));
        s.e1rm = computeE1RM(s.weight, s.reps, s.rir, profile);
        if (s.e1rm > best) best = s.e1rm;
      });
      ex.bestE1RM = best;
    });
    w.updatedAt = new Date().toISOString();

    modal.close();
    saveAndMaybeSync({ queueSync: true });
    renderAllViews();
    showToast('Trainingseinheit aktualisiert.');
  });

  document.getElementById('btn-delete-workout-confirm').addEventListener('click', () => {
    if (!activeHistoryEditId) return;
    if (!appState.deletedWorkoutIds.includes(activeHistoryEditId)) {
      appState.deletedWorkoutIds.push(activeHistoryEditId);
    }
    appState.workouts = appState.workouts.filter((w) => w.id !== activeHistoryEditId);
    document.getElementById('modal-edit-history').close();
    saveAndMaybeSync({ queueSync: true });
    renderAllViews();
    showToast('Trainingseinheit gelöscht.');
  });

  // Settings
  document.getElementById('setting-mode').addEventListener('change', (e) => {
    appState.training.mode = e.target.value;
    refreshUncompletedSessionTargets();
    saveAndMaybeSync({ queueSync: true });
    renderTrainingView();
    showToast('Wiederholungs-Modus aktualisiert.');
  });

  document.getElementById('setting-age').addEventListener('change', (e) => {
    appState.profile.age = Math.max(16, Math.min(90, parseInt(e.target.value, 10) || 35));
    refreshUncompletedSessionTargets();
    saveAndMaybeSync({ queueSync: true });
  });

  document.getElementById('btn-save-bw-settings').addEventListener('click', () => {
    const val = parseFloat(document.getElementById('setting-bw').value);
    if (isNaN(val) || val < 35 || val > 250) return;
    appState.profile.bodyweightKg = val;
    if (appState.activeSession) appState.activeSession.bodyweightInput = val;
    const nowIso = new Date().toISOString();
    appState.bodyweightLog.push({ timestamp: nowIso, updatedAt: nowIso, weightKg: val, note: 'Settings' });
    saveAndMaybeSync({ queueSync: true });
    renderAllViews();
    showToast(`Körpergewicht (${formatKg(val)} kg) gespeichert.`);
  });

  document.getElementById('setting-hip-mobility').addEventListener('change', (e) => {
    appState.profile.hipMobilityPriority = e.target.checked;
    saveAndMaybeSync({ queueSync: true });
    renderTrainingView();
  });

  document.getElementById('setting-microplates').addEventListener('change', (e) => {
    appState.profile.microPlates = e.target.checked;
    refreshUncompletedSessionTargets();
    saveAndMaybeSync({ queueSync: true });
    renderTrainingView();
  });

  document.getElementById('setting-public-app-url').addEventListener('input', renderQrPairingBox);

  document.getElementById('btn-copy-pair-link').addEventListener('click', async () => {
    const link = getEffectivePairUrl();
    try {
      await navigator.clipboard.writeText(link);
      showToast('Handy-Startlink kopiert!');
    } catch (e) {
      showToast(link);
    }
  });

  document.getElementById('btn-test-sync').addEventListener('click', async () => {
    const url = document.getElementById('setting-gas-url').value.trim();
    appState.sync.gasUrl = url;
    saveAndMaybeSync({ touchTimestamp: false });
    renderQrPairingBox();
    if (!url) {
      showToast('URL entfernt – App speichert rein lokal.');
      return;
    }
    try {
      const info = await pingCloudEndpoint(url);
      showToast(`Verbunden mit "${info.spreadsheetName}"!`);
      await triggerCloudSync(false);
    } catch (err) {
      appState.sync.status = 'error';
      updateSyncBadges();
      showToast(`Verbindung fehlgeschlagen: ${err.message}`);
    }
  });

  document.getElementById('btn-sync-now').addEventListener('click', () => {
    const url = document.getElementById('setting-gas-url').value.trim();
    if (url) appState.sync.gasUrl = url;
    renderQrPairingBox();
    triggerCloudSync(false);
  });

  document.getElementById('btn-export-json').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mcfit-coach-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup heruntergeladen.');
  });

  document.getElementById('input-import-json').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        appState = migrateAndHydrateState(JSON.parse(String(reader.result)));
        saveAndMaybeSync({ queueSync: true });
        renderAllViews();
        showToast('Backup erfolgreich geladen!');
      } catch (err) {
        showToast('Ungültige JSON-Datei.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('btn-trigger-deload-manual').addEventListener('click', () => {
    appState.training.deloadRemaining = 2;
    appState.training.deloadType = 'reactive';
    appState.training.deloadReason = 'Manuell gestarteter Deload (2 Einheiten).';
    appState.activeSession = null;
    saveAndMaybeSync({ queueSync: true });
    renderAllViews();
    switchView('training');
    showToast('Deload (2 Einheiten) gestartet.');
  });

  document.getElementById('btn-load-demo').addEventListener('click', loadDemoData);

  document.getElementById('btn-apply-pause-sim').addEventListener('click', () => {
    const val = parseInt(document.getElementById('sim-pause-days').value, 10);
    if (isNaN(val) || val < 0) return;
    appState.training.simulatedPauseDays = val;
    appState.activeSession = null;
    saveAndMaybeSync({ touchTimestamp: false });
    renderAllViews();
    switchView('training');
    showToast(`Simulation: ${val} Tage Pause aktiv.`);
  });

  document.getElementById('btn-clear-pause-sim').addEventListener('click', () => {
    appState.training.simulatedPauseDays = null;
    document.getElementById('sim-pause-days').value = '';
    appState.activeSession = null;
    saveAndMaybeSync({ touchTimestamp: false });
    renderAllViews();
    showToast('Echtes Datum wieder aktiv.');
  });

  document.getElementById('btn-factory-reset').addEventListener('click', () => {
    const keepUrl = appState.sync.gasUrl;
    appState = createDefaultState();
    appState.sync.gasUrl = keepUrl;
    undoStack.length = 0;
    saveAndMaybeSync({ touchTimestamp: true });
    renderAllViews();
    showToast('Lokale Trainingsdaten zurückgesetzt (Sync-URL behalten).');
  });

  window.addEventListener('online', () => {
    updateSyncBadges();
    if (appState.sync.gasUrl && appState.sync.queueCount > 0) triggerCloudSync(true);
  });
  window.addEventListener('offline', updateSyncBadges);
}

function showToast(msg) {
  const region = document.getElementById('toast-region');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${escapeHtml(msg)}</span>`;
  region.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function showToastWithUndo(msg) {
  const region = document.getElementById('toast-region');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `
    <span>${escapeHtml(msg)}</span>
    <button type="button" class="btn-amber btn-xs">↩ Rückgängig</button>
  `;
  el.querySelector('button').addEventListener('click', () => {
    el.remove();
    performUndo();
  });
  region.appendChild(el);
  setTimeout(() => el.remove(), 5000);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* --------------------------------------------------------------------------
   11. BOOTSTRAP
   -------------------------------------------------------------------------- */
async function bootstrap() {
  const local = loadStateFromLocal();
  if (local) {
    appState = local;
  } else {
    const idb = await loadFromIDB();
    if (idb) appState = migrateAndHydrateState(idb);
  }

  if (window.location.hash && window.location.hash.startsWith('#gas=')) {
    const rawUrl = decodeURIComponent(window.location.hash.slice(5)).trim();
    if (rawUrl.startsWith('https://script.google.com/')) {
      appState.sync.gasUrl = rawUrl;
      persistState(appState, { touchTimestamp: false, queueSync: false });
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      setTimeout(() => showToast('📱 Sync-Verbindung erfolgreich vom QR-Link übernommen!'), 300);
    }
  }

  bindEvents();
  ensureActiveSession();
  renderAllViews();
  renderTimerDock(restTimer.getSnapshot());

  if (appState.sync.gasUrl && navigator.onLine) {
    triggerCloudSync(true);
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', bootstrap);
