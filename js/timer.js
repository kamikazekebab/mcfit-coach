/* ==========================================================================
   McFit Coach v2 – Echtzeit-Pausentimer (Date.now-basiert) & Screen Wake Lock
   Überlebt Handy-Sperrbildschirm, Spotify-/App-Wechsel und Seiten-Reload!
   ========================================================================== */

const TIMER_SESSION_KEY = 'mcfit_coach_active_timer_v2';

export class WallClockTimer {
  constructor({ onTick, onComplete }) {
    this.onTick = onTick;
    this.onComplete = onComplete;
    this.totalMs = 0;
    this.endTimeMs = 0;
    this.pausedRemainingMs = 0;
    this.running = false;
    this.paused = false;
    this.soundEnabled = true;
    this.label = 'Satzpause';
    this.intervalId = null;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.running && !this.paused) {
        this.checkNow();
      }
    });

    this.restoreFromSession();
  }

  saveToSession() {
    try {
      if (!this.running) {
        sessionStorage.removeItem(TIMER_SESSION_KEY);
        return;
      }
      sessionStorage.setItem(
        TIMER_SESSION_KEY,
        JSON.stringify({
          totalMs: this.totalMs,
          endTimeMs: this.endTimeMs,
          pausedRemainingMs: this.pausedRemainingMs,
          running: this.running,
          paused: this.paused,
          soundEnabled: this.soundEnabled,
          label: this.label
        })
      );
    } catch (e) {}
  }

  restoreFromSession() {
    try {
      const raw = sessionStorage.getItem(TIMER_SESSION_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!d || !d.running) return;
      this.totalMs = d.totalMs || 90000;
      this.endTimeMs = d.endTimeMs || 0;
      this.pausedRemainingMs = d.pausedRemainingMs || 0;
      this.paused = Boolean(d.paused);
      this.soundEnabled = d.soundEnabled !== false;
      this.label = d.label || 'Satzpause';

      if (!this.paused && this.endTimeMs <= Date.now()) {
        sessionStorage.removeItem(TIMER_SESSION_KEY);
        return;
      }
      this.running = true;
      this.ensureLoop();
      this.checkNow();
    } catch (e) {}
  }

  start(seconds, label = 'Satzpause') {
    this.stop(false);
    const ms = Math.max(1, Math.round(seconds)) * 1000;
    this.totalMs = ms;
    this.endTimeMs = Date.now() + ms;
    this.pausedRemainingMs = 0;
    this.running = true;
    this.paused = false;
    this.label = label;
    this.saveToSession();
    this.ensureLoop();
    this.checkNow();
  }

  adjustSeconds(deltaSec) {
    if (!this.running) return;
    const deltaMs = deltaSec * 1000;
    if (this.paused) {
      this.pausedRemainingMs = Math.max(3000, this.pausedRemainingMs + deltaMs);
      this.totalMs = Math.max(this.totalMs, this.pausedRemainingMs);
    } else {
      const rem = Math.max(3000, this.getRemainingMs() + deltaMs);
      this.endTimeMs = Date.now() + rem;
      this.totalMs = Math.max(this.totalMs, rem);
    }
    this.saveToSession();
    this.checkNow();
  }

  togglePause() {
    if (!this.running) return;
    if (this.paused) {
      this.paused = false;
      this.endTimeMs = Date.now() + this.pausedRemainingMs;
    } else {
      this.pausedRemainingMs = this.getRemainingMs();
      this.paused = true;
    }
    this.saveToSession();
    this.checkNow();
  }

  stop(notifyUI = true) {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.running = false;
    this.paused = false;
    this.saveToSession();
    if (notifyUI && this.onTick) {
      this.onTick(this.getSnapshot());
    }
  }

  getRemainingMs() {
    if (!this.running) return 0;
    if (this.paused) return Math.max(0, this.pausedRemainingMs);
    return Math.max(0, this.endTimeMs - Date.now());
  }

  getSnapshot() {
    const remMs = this.getRemainingMs();
    return {
      running: this.running,
      paused: this.paused,
      soundEnabled: this.soundEnabled,
      label: this.label,
      remainingSec: Math.ceil(remMs / 1000),
      totalSec: Math.round(this.totalMs / 1000),
      progressPct: this.totalMs > 0 ? Math.min(100, Math.max(0, (remMs / this.totalMs) * 100)) : 0
    };
  }

  ensureLoop() {
    if (this.intervalId) clearInterval(this.intervalId);
    this.intervalId = setInterval(() => this.checkNow(), 250);
  }

  checkNow() {
    if (!this.running) return;
    const remMs = this.getRemainingMs();
    if (!this.paused && remMs <= 0) {
      const finishedLabel = this.label;
      this.stop(true);
      this.playChime();
      if (this.onComplete) this.onComplete(finishedLabel);
      return;
    }
    if (this.onTick) {
      this.onTick(this.getSnapshot());
    }
  }

  playChime() {
    if (navigator.vibrate) {
      try {
        navigator.vibrate([180, 90, 220]);
      } catch (e) {}
    }
    if (!this.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [
        { t: 0, f: 587.33 },
        { t: 0.16, f: 783.99 },
        { t: 0.34, f: 1046.5 }
      ].forEach(({ t, f }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.22, ctx.currentTime + t);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + t);
        osc.stop(ctx.currentTime + t + 0.2);
      });
    } catch (e) {}
  }
}

/* --- Screen Wake Lock Manager (Display im Studio wachhalten) --- */
export class WakeLockManager {
  constructor(onChange) {
    this.sentinel = null;
    this.wanted = false;
    this.onChange = onChange;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.wanted && !this.sentinel) {
        this.acquire();
      }
    });
  }

  isSupported() {
    return 'wakeLock' in navigator;
  }

  isActive() {
    return Boolean(this.sentinel && !this.sentinel.released);
  }

  async toggle() {
    if (this.wanted) {
      await this.release();
      return false;
    }
    this.wanted = true;
    return await this.acquire();
  }

  async acquire() {
    if (!this.isSupported()) {
      this.wanted = false;
      if (this.onChange) this.onChange(false, 'Nicht vom Browser unterstützt');
      return false;
    }
    try {
      this.sentinel = await navigator.wakeLock.request('screen');
      this.sentinel.addEventListener('release', () => {
        if (this.onChange) this.onChange(this.isActive());
      });
      if (this.onChange) this.onChange(true);
      return true;
    } catch (err) {
      this.wanted = false;
      if (this.onChange) this.onChange(false, err.message);
      return false;
    }
  }

  async release() {
    this.wanted = false;
    if (this.sentinel) {
      try {
        await this.sentinel.release();
      } catch (e) {}
      this.sentinel = null;
    }
    if (this.onChange) this.onChange(false);
  }
}
