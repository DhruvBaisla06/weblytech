/**
 * SOUND CONTROLLER
 * ----------------
 * One Web Audio graph for the whole site, entirely synthesized (no files).
 *
 * Rules it enforces:
 *  - Muted by default. Nothing is created until sound is enabled AND the
 *    visitor has made a gesture (click / tap / key). Enabling from the mute
 *    button counts as that gesture.
 *  - Master gain ramps on mute/unmute: no clicks or pops.
 *  - No repeated or overlapping effects: per-effect cooldown plus a voice
 *    limit (a new shutter stops the previous one instead of stacking).
 *  - The context suspends while the tab is hidden.
 *  - Every call is a safe no-op when muted, unsupported or not yet unlocked.
 */
export type SfxId = "focus" | "shutter" | "key" | "edit" | "notify";

type Voice = { stop: () => void };

const COOLDOWN_MS: Record<SfxId, number> = { focus: 300, shutter: 450, key: 45, edit: 600, notify: 5000 };
const MAX_VOICES: Record<SfxId, number> = { focus: 1, shutter: 1, key: 2, edit: 1, notify: 1 };
const MASTER_LEVEL = 0.8;

class SoundController {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private ambienceSources: AudioScheduledSourceNode[] = [];
  private noise: AudioBuffer | null = null;
  private enabled = false;
  private ambienceWanted = false;
  private lastPlayed: Partial<Record<SfxId, number>> = {};
  private voices: Record<SfxId, Voice[]> = { focus: [], shutter: [], key: [], edit: [], notify: [] };
  private unlockArmed = false;
  private listeners: (() => void)[] = [];
  /** Counters exposed for QA in development (see `debug`). */
  readonly stats = { played: {} as Partial<Record<SfxId, number>>, suppressed: 0 };

  get isEnabled() {
    return this.enabled;
  }
  get state(): AudioContextState | "uncreated" {
    return this.ctx?.state ?? "uncreated";
  }

  /** Call synchronously from the mute button's click handler when possible. */
  setEnabled(on: boolean) {
    if (typeof window === "undefined") return;
    this.enabled = on;
    if (on) {
      // If we are inside a user gesture this unlocks immediately; otherwise wait for one.
      if (navigator.userActivation?.isActive) this.unlock();
      else this.armUnlock();
    }
    this.applyMaster();
    this.syncAmbience();
    this.debug();
  }

  /** Studio ambience is wanted while the studio is on screen. */
  setAmbience(on: boolean) {
    this.ambienceWanted = on;
    this.syncAmbience();
    this.debug();
  }

  play(id: SfxId, opts: { volume?: number } = {}) {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || !this.master || ctx.state !== "running") return;
    const now = performance.now();
    if (now - (this.lastPlayed[id] ?? -Infinity) < COOLDOWN_MS[id]) {
      this.stats.suppressed++;
      this.debug();
      return;
    }
    this.lastPlayed[id] = now;
    const voices = this.voices[id];
    while (voices.length >= MAX_VOICES[id]) voices.shift()?.stop();
    const voice = this.synth(id, ctx, this.master, opts.volume ?? 1);
    voices.push(voice);
    this.stats.played[id] = (this.stats.played[id] ?? 0) + 1;
    this.debug();
  }

  /** Release everything (used by tests / hot reload). */
  dispose() {
    this.listeners.forEach((off) => off());
    this.listeners = [];
    this.stopAmbience();
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
  }

  /* ---------------- internals ---------------- */

  private armUnlock() {
    if (this.unlockArmed || this.ctx?.state === "running") return;
    this.unlockArmed = true;
    const handler = () => {
      this.unlockArmed = false;
      remove();
      if (this.enabled) this.unlock();
    };
    const remove = () => {
      window.removeEventListener("pointerdown", handler);
      window.removeEventListener("keydown", handler);
    };
    window.addEventListener("pointerdown", handler, { once: true });
    window.addEventListener("keydown", handler, { once: true });
    this.listeners.push(remove);
  }

  private unlock() {
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0;
        this.master.connect(this.ctx.destination);
        const onVisibility = () => {
          if (!this.ctx) return;
          if (document.visibilityState === "hidden") void this.ctx.suspend();
          else if (this.enabled) void this.ctx.resume();
        };
        document.addEventListener("visibilitychange", onVisibility);
        this.listeners.push(() => document.removeEventListener("visibilitychange", onVisibility));
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().then(() => {
          this.applyMaster();
          this.syncAmbience();
          this.debug();
        });
      }
      this.applyMaster();
      this.syncAmbience();
    } catch {
      /* audio unsupported: stay silent */
    }
  }

  private applyMaster() {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.enabled ? MASTER_LEVEL : 0, t, 0.08);
  }

  private noiseBuffer(ctx: AudioContext) {
    if (this.noise) return this.noise;
    // 4 s of brown noise; looped for room tone and sliced for transients.
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    this.noise = buffer;
    return buffer;
  }

  private syncAmbience() {
    const shouldPlay = this.enabled && this.ambienceWanted && this.ctx?.state === "running";
    if (shouldPlay && !this.ambienceBus) this.startAmbience();
    else if (!shouldPlay && this.ambienceBus) this.stopAmbience();
  }

  /** Room tone: low-passed brown noise (HVAC air) plus a faint electrical hum. */
  private startAmbience() {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(this.master);
    bus.gain.setTargetAtTime(1, ctx.currentTime, 0.8);

    const air = ctx.createBufferSource();
    air.buffer = this.noiseBuffer(ctx);
    air.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 380;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.05;
    air.connect(lp).connect(airGain).connect(bus);
    air.start();

    const hum = ctx.createOscillator();
    hum.frequency.value = 50;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.006;
    hum.connect(humGain).connect(bus);
    hum.start();

    this.ambienceBus = bus;
    this.ambienceSources = [air, hum];
  }

  private stopAmbience() {
    const ctx = this.ctx;
    const bus = this.ambienceBus;
    const sources = this.ambienceSources;
    this.ambienceBus = null;
    this.ambienceSources = [];
    if (!ctx || !bus) return;
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    const stopAt = ctx.currentTime + 1.2;
    sources.forEach((s) => {
      try {
        s.stop(stopAt);
      } catch {
        /* already stopped */
      }
    });
  }

  private synth(id: SfxId, ctx: AudioContext, out: AudioNode, volume: number): Voice {
    const t = ctx.currentTime + 0.005;
    const nodes: AudioScheduledSourceNode[] = [];
    const gainOut = ctx.createGain();
    gainOut.gain.value = volume;
    gainOut.connect(out);

    const tone = (freq: number, start: number, dur: number, peak: number, type: OscillatorType = "sine") => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0, t + start);
      g.gain.linearRampToValueAtTime(peak, t + start + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
      osc.connect(g).connect(gainOut);
      osc.start(t + start);
      osc.stop(t + start + dur + 0.02);
      nodes.push(osc);
    };
    const click = (start: number, freq: number, q: number, peak: number, dur = 0.05) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = freq;
      bp.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(peak, t + start);
      g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
      src.connect(bp).connect(g).connect(gainOut);
      src.start(t + start, Math.random() * 3, dur + 0.02);
      nodes.push(src);
    };

    switch (id) {
      case "focus": // two quick high blips: AF confirmation
        tone(2350, 0, 0.06, 0.05);
        tone(2350, 0.085, 0.06, 0.05);
        break;
      case "shutter": // mechanical curtain: two filtered clicks
        click(0, 3200, 1.2, 0.6, 0.045);
        click(0.075, 1700, 1.4, 0.45, 0.06);
        break;
      case "key": // soft keyboard tick, slightly varied
        click(0, 2600 + Math.random() * 1400, 3, 0.12, 0.025);
        break;
      case "edit": // timeline scrub: short rising chirp + tick
        click(0, 1200, 2, 0.12, 0.03);
        tone(660, 0.02, 0.09, 0.012, "triangle");
        break;
      case "notify": // gentle two-note chime for a new lead
        tone(880, 0, 0.35, 0.025);
        tone(1318.5, 0.12, 0.5, 0.02);
        break;
    }

    return {
      stop: () => {
        gainOut.gain.setTargetAtTime(0, ctx.currentTime, 0.01);
        nodes.forEach((n) => {
          try {
            n.stop(ctx.currentTime + 0.05);
          } catch {
            /* already stopped */
          }
        });
      },
    };
  }

  /** Development-only QA hook: state mirrored onto <html data-sound-*>. */
  private debug() {
    if (process.env.NODE_ENV === "production" || typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.soundState = this.state;
    root.dataset.soundEnabled = String(this.enabled);
    root.dataset.soundAmbience = String(!!this.ambienceBus);
    root.dataset.soundPlayed = JSON.stringify(this.stats.played);
    root.dataset.soundSuppressed = String(this.stats.suppressed);
  }
}

export const sound = new SoundController();
