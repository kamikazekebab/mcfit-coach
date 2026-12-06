/* ==========================================================================
   McFit Coach v2 – Persistenz, v1->v2 Migration & Cloud-Sync mit Tombstones
   ========================================================================== */

import { EXERCISES, TRAINING_PLANS, LEGACY_ID_MAP } from './catalog.js';

export const STORAGE_KEY = 'mcfit_coach_state_v1';
const IDB_NAME = 'McFitCoachDB';
const IDB_STORE = 'stateStore';

export function createDefaultState() {
  const progressionByExercise = {};
  Object.values(EXERCISES).forEach((ex) => {
    progressionByExercise[ex.id] = {
      weight: ex.defaultWeight,
      targetReps: null,
      status: 'baseline',
      reason: 'Startwert nach McFit-Profil',
      lastE1RM: null,
      prevE1RM: null
    };
  });

  const slotSelections = {};
  Object.values(TRAINING_PLANS).forEach((plan) => {
    Object.values(plan.days).forEach((day) => {
      day.slots.forEach((s) => {
        slotSelections[s.slotId] = s.defaultExId;
      });
    });
  });

  return {
    version: 2,
    updatedAt: '1970-01-01T00:00:00.000Z',
    profile: {
      age: 35,
      bodyweightKg: 82.0,
      hipMobilityPriority: true,
      microPlates: true
    },
    training: {
      activePlanId: 'gk_hybrid',
      nextWorkout: 'A',
      mode: 'hybrid',
      minimalMode: false,
      mesocycleNumber: 1,
      mesocycleUnit: 1,
      deloadRemaining: 0,
      deloadType: null,
      deloadReason: '',
      rampUpRemaining: 0,
      lowReadinessStreak: 0,
      e1rmDropStreak: 0,
      reactiveDeloadSuggested: false,
      reactiveDeloadReason: '',
      cycleStartE1RMs: {},
      simulatedPauseDays: null
    },
    slotSelections,
    equipmentOverrides: {},
    customExercises: {},
    progressionByExercise,
    workouts: [],
    deletedWorkoutIds: [],
    bodyweightLog: [],
    sync: {
      gasUrl: '',
      status: 'local',
      lastSyncAt: null,
      queueCount: 0,
      lastError: ''
    },
    activeSession: null
  };
}

export function migrateAndHydrateState(raw) {
  const def = createDefaultState();
  if (!raw || typeof raw !== 'object') return def;

  const merged = {
    ...def,
    version: 2,
    updatedAt: raw.updatedAt || def.updatedAt,
    profile: { ...def.profile, ...(raw.profile || {}) },
    training: { ...def.training, ...(raw.training || {}) },
    slotSelections: { ...def.slotSelections, ...(raw.slotSelections || {}) },
    equipmentOverrides: { ...(raw.equipmentOverrides || {}) },
    customExercises: { ...(raw.customExercises || {}) },
    progressionByExercise: {
      ...def.progressionByExercise,
      ...(raw.progressionByExercise || {})
    },
    workouts: Array.isArray(raw.workouts) ? raw.workouts : [],
    deletedWorkoutIds: Array.isArray(raw.deletedWorkoutIds) ? raw.deletedWorkoutIds : [],
    bodyweightLog: Array.isArray(raw.bodyweightLog) ? raw.bodyweightLog : [],
    sync: { ...def.sync, ...(raw.sync || {}) },
    activeSession: raw.version === 2 ? raw.activeSession || null : null
  };

  // Migrate v1 progressionState & equipmentConfig seamlessly!
  if (raw.progressionState && !raw.progressionByExercise) {
    const cfg = raw.equipmentConfig || {};
    Object.entries(raw.progressionState).forEach(([oldId, oldProg]) => {
      let targetId = LEGACY_ID_MAP[oldId] || oldId;
      if (oldId === 'bench' && cfg.benchVariant === 'dumbbell') targetId = 'bench_db';
      if (oldId === 'legcurl' && cfg.legcurlVariant === 'seated') targetId = 'leg_curl_seated';
      if (oldId === 'lateralraise' && cfg.lateralraiseVariant === 'cable') targetId = 'lateral_cable';
      if (oldId === 'deadlift' && cfg.deadliftVariant === 'conventional') targetId = 'deadlift_conv';

      if (merged.progressionByExercise[targetId] && oldProg) {
        merged.progressionByExercise[targetId] = {
          ...merged.progressionByExercise[targetId],
          ...oldProg
        };
      }
    });

    if (cfg.benchVariant === 'dumbbell') merged.slotSelections.A2 = 'bench_db';
    if (cfg.legcurlVariant === 'lying') merged.slotSelections.A4 = 'leg_curl_lying';
    if (cfg.lateralraiseVariant === 'cable') merged.slotSelections.A5 = 'lateral_cable';
    if (cfg.deadliftVariant === 'conventional') merged.slotSelections.B1 = 'deadlift_conv';
    if (cfg.latpulldownRatio) merged.equipmentOverrides.lat_pulldown = { ratio: cfg.latpulldownRatio };
    if (cfg.cablerowRatio) merged.equipmentOverrides.cable_row = { ratio: cfg.cablerowRatio };
  }

  // Filter out deleted workouts locally
  const deletedSet = new Set(merged.deletedWorkoutIds);
  merged.workouts = merged.workouts.filter((w) => w && !deletedSet.has(w.id));

  return merged;
}

function openIDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('No IDB'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveToIDB(stateObj) {
  try {
    const db = await openIDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(stateObj, 'main');
  } catch (e) {}
}

export async function loadFromIDB() {
  try {
    const db = await openIDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get('main');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch (e) {
    return null;
  }
}

export function loadStateFromLocal() {
  try {
    const str = localStorage.getItem(STORAGE_KEY);
    if (str) return migrateAndHydrateState(JSON.parse(str));
  } catch (e) {}
  return null;
}

export function persistState(appState, { touchTimestamp = true, queueSync = false } = {}) {
  if (touchTimestamp) {
    appState.updatedAt = new Date().toISOString();
  }
  if (queueSync && appState.sync.gasUrl) {
    appState.sync.queueCount = (appState.sync.queueCount || 0) + 1;
    appState.sync.status = 'queued';
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (e) {}
  saveToIDB(appState);
}

function mergeByTimestamp(localArr, remoteArr, keyField, deletedIdsSet = null) {
  const map = new Map();
  localArr.forEach((item) => {
    if (item && item[keyField] && (!deletedIdsSet || !deletedIdsSet.has(item[keyField]))) {
      map.set(item[keyField], item);
    }
  });
  remoteArr.forEach((item) => {
    if (!item || !item[keyField]) return;
    if (deletedIdsSet && deletedIdsSet.has(item[keyField])) return;
    const prev = map.get(item[keyField]);
    if (!prev) {
      map.set(item[keyField], item);
    } else {
      const prevTs = Date.parse(prev.updatedAt || prev.timestamp || 0) || 0;
      const nextTs = Date.parse(item.updatedAt || item.timestamp || 0) || 0;
      if (nextTs >= prevTs) map.set(item[keyField], item);
    }
  });
  return Array.from(map.values()).sort(
    (a, b) => (Date.parse(a.timestamp || 0) || 0) - (Date.parse(b.timestamp || 0) || 0)
  );
}

export async function performCloudSync(appState) {
  const url = (appState.sync.gasUrl || '').trim();
  if (!url) {
    appState.sync.status = 'local';
    return { ok: false, reason: 'no_url' };
  }
  if (!navigator.onLine) {
    appState.sync.status = 'queued';
    return { ok: false, reason: 'offline' };
  }

  try {
    const payload = {
      action: 'sync',
      workouts: appState.workouts,
      deletedWorkoutIds: appState.deletedWorkoutIds || [],
      bodyweightLog: appState.bodyweightLog,
      appState: {
        version: 2,
        updatedAt: appState.updatedAt,
        profile: appState.profile,
        training: appState.training,
        slotSelections: appState.slotSelections,
        equipmentOverrides: appState.equipmentOverrides,
        customExercises: appState.customExercises,
        progressionByExercise: appState.progressionByExercise,
        deletedWorkoutIds: appState.deletedWorkoutIds || []
      }
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Sync-Fehler');

    // Merge deletedWorkoutIds from local + remote appState
    const remoteDeleted = data.appState?.deletedWorkoutIds || data.deletedWorkoutIds || [];
    const combinedDeleted = Array.from(new Set([...(appState.deletedWorkoutIds || []), ...remoteDeleted]));
    appState.deletedWorkoutIds = combinedDeleted;
    const deletedSet = new Set(combinedDeleted);

    if (Array.isArray(data.workouts)) {
      appState.workouts = mergeByTimestamp(appState.workouts, data.workouts, 'id', deletedSet);
    }
    if (Array.isArray(data.bodyweightLog)) {
      appState.bodyweightLog = mergeByTimestamp(appState.bodyweightLog, data.bodyweightLog, 'timestamp');
    }

    let remoteStateApplied = false;
    if (data.appState && data.appState.updatedAt) {
      const remoteTs = Date.parse(data.appState.updatedAt) || 0;
      const localTs = Date.parse(appState.updatedAt) || 0;
      if (remoteTs > localTs) {
        const hydratedRemote = migrateAndHydrateState({
          ...data.appState,
          workouts: appState.workouts,
          bodyweightLog: appState.bodyweightLog,
          sync: appState.sync
        });
        appState.updatedAt = data.appState.updatedAt;
        appState.profile = hydratedRemote.profile;
        appState.training = hydratedRemote.training;
        appState.slotSelections = hydratedRemote.slotSelections;
        appState.equipmentOverrides = hydratedRemote.equipmentOverrides;
        appState.customExercises = hydratedRemote.customExercises;
        appState.progressionByExercise = hydratedRemote.progressionByExercise;
        remoteStateApplied = true;
      }
    }

    appState.sync.status = 'synced';
    appState.sync.queueCount = 0;
    appState.sync.lastSyncAt = data.syncedAt || new Date().toISOString();
    appState.sync.lastError = '';
    persistState(appState, { touchTimestamp: false, queueSync: false });

    return {
      ok: true,
      spreadsheetName: data.spreadsheetName || 'McFit_Coach_Log',
      remoteStateApplied
    };
  } catch (err) {
    appState.sync.status = appState.sync.queueCount > 0 ? 'queued' : 'error';
    appState.sync.lastError = err.message || 'Verbindungsfehler';
    persistState(appState, { touchTimestamp: false, queueSync: false });
    return { ok: false, error: appState.sync.lastError };
  }
}

export async function pingCloudEndpoint(url) {
  const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}action=ping`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Ping fehlgeschlagen');
  return data;
}
