import {
  computeLipSyncMetrics,
  smoothLipSyncValue,
  synthesizeSpeechEnvelope,
} from './lipSync';
import { getLanguageMeta } from './personaPromptBuilder';
import type { ResolvedLanguage } from '../types/voicePersona';

export type TtsPlaybackMode =
  | 'idle'
  | 'webaudio'
  | 'speechSynthesis'
  | 'unavailable';

export interface TtsTelemetry {
  ttsMode: TtsPlaybackMode;
  voiceSelected: string | null;
  voiceLang: string | null;
  audioActive: boolean;
  lang: ResolvedLanguage;
  error: string | null;
}

export interface AudioPlaybackOptions {
  speed?: number;
  pitch?: number;
  lang?: ResolvedLanguage;
  onTelemetry?: (telemetry: TtsTelemetry) => void;
}

export interface LipSyncFrame {
  jawOpen: number;
  glowBoost: number;
  micLevel: number;
  isSpeaking: boolean;
  isMicActive: boolean;
}

/**
 * Coordinates real-time audio playback (Web Audio AudioBuffer routed through AnalyserNode),
 * live microphone input analysis (for VAD barge-in & hologram listening reactivity),
 * and multilingual browser SpeechSynthesis fallback — all without React 60Hz re-renders.
 */
export class HologramAudioEngine {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private freqBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(128));
  private timeBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(256));

  // Live microphone monitoring (Web Audio AnalyserNode for real-time VAD + hologram reactivity)
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private micFreqBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(64));
  private micTimeBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(128));
  private micLevel = 0;
  private vadHighFrames = 0;
  private vadThreshold = 0.14;
  private onBargeInCallback: (() => void) | null = null;

  private mode: 'idle' | 'webaudio' | 'speechSynthesis' = 'idle';
  private jawOpen = 0;
  private glowBoost = 0;
  private boundaryPulse = 0;
  private synthClock = 0;
  private playbackToken = 0;
  private telemetry: TtsTelemetry = {
    ttsMode: 'idle',
    voiceSelected: null,
    voiceLang: null,
    audioActive: false,
    lang: 'en',
    error: null,
  };

  public getTelemetry(): TtsTelemetry {
    return { ...this.telemetry };
  }

  private updateTelemetry(
    partial: Partial<TtsTelemetry>,
    onTelemetry?: (t: TtsTelemetry) => void,
  ): void {
    this.telemetry = { ...this.telemetry, ...partial };
    onTelemetry?.({ ...this.telemetry });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.62;
      this.freqBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.timeBuffer = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
      this.analyser.connect(this.audioCtx.destination);
    }

    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }

    return this.audioCtx;
  }

  /** Unlocks Web Audio on the first user gesture (click / submit / mic press). */
  public unlock(): void {
    this.ensureContext();
  }

  public setVadConfig(threshold: number, onBargeIn: (() => void) | null): void {
    this.vadThreshold = Math.max(0.05, Math.min(0.5, threshold));
    this.onBargeInCallback = onBargeIn;
  }

  /**
   * Starts real-time microphone audio analysis for hologram reactivity and Silero-style
   * energy VAD barge-in detection. Fails silently if permission is denied so Web Speech still works.
   */
  public async startMicMonitor(): Promise<boolean> {
    if (this.micStream) return true;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }

    try {
      const ctx = this.ensureContext();
      if (!ctx) return false;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.65;
      source.connect(analyser);

      this.micStream = stream;
      this.micSource = source;
      this.micAnalyser = analyser;
      this.micFreqBuffer = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      this.micTimeBuffer = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      this.vadHighFrames = 0;
      return true;
    } catch {
      return false;
    }
  }

  public stopMicMonitor(): void {
    if (this.micSource) {
      try {
        this.micSource.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.micSource = null;
    }
    this.micAnalyser = null;
    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
    this.micLevel = 0;
    this.vadHighFrames = 0;
  }

  public stop(): void {
    this.playbackToken += 1;
    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop();
        this.currentSource.disconnect();
      } catch {
        // Source may already be stopped
      }
      this.currentSource = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors
      }
    }

    this.mode = 'idle';
    this.boundaryPulse = 0;
  }

  /**
   * Decodes and plays a base64 WAV audio clip via Web Audio API -> AnalyserNode,
   * applying user persona Speed & Pitch settings cleanly.
   */
  public async playBase64Audio(
    base64Audio: string,
    onProgress?: (ratio: number) => void,
    options: AudioPlaybackOptions = {},
  ): Promise<void> {
    this.stop();
    const token = ++this.playbackToken;

    const ctx = this.ensureContext();
    if (!ctx || !this.analyser) {
      throw new Error('Web Audio API is unavailable in this browser.');
    }

    const binary = atob(base64Audio);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
    if (token !== this.playbackToken) return;

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    const rate = Math.max(0.75, Math.min(1.4, options.speed ?? 1.0));
    source.playbackRate.value = rate;
    if (typeof options.pitch === 'number' && Math.abs(options.pitch - 1.0) > 0.01) {
      // Shift pitch subtly in cents (-350..+350 cents) while preserving natural intelligibility
      const cents = Math.max(-350, Math.min(350, (options.pitch - 1.0) * 650));
      source.detune.value = cents;
    }
    source.connect(this.analyser);
    this.currentSource = source;
    this.mode = 'webaudio';

    const startTime = ctx.currentTime;
    const duration = Math.max(0.1, audioBuffer.duration / rate);

    let progressTimer: number | null = null;
    if (onProgress) {
      progressTimer = window.setInterval(() => {
        if (token !== this.playbackToken) {
          if (progressTimer !== null) clearInterval(progressTimer);
          return;
        }
        const elapsed = Math.max(0, ctx.currentTime - startTime);
        onProgress(Math.min(1, elapsed / duration));
      }, 120);
    }

    await new Promise<void>((resolve) => {
      source.onended = () => {
        if (progressTimer !== null) clearInterval(progressTimer);
        if (token === this.playbackToken) {
          this.currentSource = null;
          this.mode = 'idle';
          onProgress?.(1);
        }
        resolve();
      };
      source.start(0);
    });
  }

  private splitSpeechPhrases(text: string): string[] {
    const raw = text
      .split(/(?<=[.!?؟،,;:\n])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (raw.length === 0) return [text.trim()].filter(Boolean);
    const merged: string[] = [];
    for (const part of raw) {
      const prev = merged[merged.length - 1];
      if (prev && prev.length < 28 && prev.length + part.length < 110) {
        merged[merged.length - 1] = `${prev} ${part}`;
      } else {
        merged.push(part);
      }
    }
    return merged;
  }

  public async loadVoices(timeoutMs = 450): Promise<SpeechSynthesisVoice[]> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const synth = window.speechSynthesis;
    const immediate = synth.getVoices();
    if (immediate.length > 0) return immediate;

    return await new Promise<SpeechSynthesisVoice[]>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearInterval(pollTimer);
        clearTimeout(timeoutTimer);
        synth.removeEventListener?.('voiceschanged', onVoicesChanged);
        resolve(synth.getVoices());
      };
      const onVoicesChanged = () => {
        if (synth.getVoices().length > 0) done();
      };
      synth.addEventListener?.('voiceschanged', onVoicesChanged);
      const pollTimer = window.setInterval(() => {
        if (synth.getVoices().length > 0) done();
      }, 60);
      const timeoutTimer = window.setTimeout(done, timeoutMs);
    });
  }

  public selectPreferredVoice(
    voices: SpeechSynthesisVoice[],
    lang: ResolvedLanguage,
    locale: string,
  ): SpeechSynthesisVoice | null {
    const lowerLocale = locale.toLowerCase();
    const lowerLang = lang.toLowerCase();
    const candidates = voices.filter((v) => {
      const vl = v.lang.toLowerCase();
      return vl === lowerLocale || vl.startsWith(`${lowerLang}-`) || vl === lowerLang;
    });
    if (candidates.length === 0) return null;

    const femaleHints = [
      'jenny', 'aria', 'sara', 'zira', 'samantha', 'victoria', 'ava',
      'karen', 'moira', 'tessa', 'dilara', 'female', 'woman', 'girl',
      'natural', 'neural', 'online', 'google',
    ];
    const maleHints = ['david', 'mark', 'alex', 'daniel', 'fred', 'male', 'man', 'guy', 'george', 'ryan'];

    let best = candidates[0];
    let bestScore = -999;
    for (const v of candidates) {
      const name = v.name.toLowerCase();
      let score = v.lang.toLowerCase() === lowerLocale ? 12 : 4;
      if (femaleHints.some((h) => name.includes(h))) score += 30;
      if (maleHints.some((h) => name.includes(h))) score -= 22;
      if (v.localService) score += 2;
      if (score > bestScore) {
        bestScore = score;
        best = v;
      }
    }
    return best;
  }

  /**
   * Reports honest unavailability without playing fake oscillator/beep tones,
   * while keeping a clean timed subtitle cadence so the UI never freezes.
   */
  private async handleUnavailableTts(
    text: string,
    lang: ResolvedLanguage,
    token: number,
    onProgress?: (ratio: number) => void,
    options: AudioPlaybackOptions = {},
    reason = 'TTS unavailable.',
  ): Promise<void> {
    this.mode = 'idle';
    this.updateTelemetry(
      {
        ttsMode: 'unavailable',
        voiceSelected: null,
        voiceLang: getLanguageMeta(lang).speechLocale,
        audioActive: false,
        lang,
        error: reason,
      },
      options.onTelemetry,
    );

    const durationMs = Math.min(5500, Math.max(1200, text.length * 45));
    const started = performance.now();
    await new Promise<void>((resolve) => {
      const timer = window.setInterval(() => {
        if (token !== this.playbackToken) {
          clearInterval(timer);
          resolve();
          return;
        }
        const ratio = Math.min(1, (performance.now() - started) / durationMs);
        onProgress?.(ratio);
        if (ratio >= 1) {
          clearInterval(timer);
          resolve();
        }
      }, 90);
    });
  }

  /**
   * Speaks text via browser SpeechSynthesis (preferring female gamer-girl voices with calm
   * breathing pauses between phrases). Reports honest unavailability instead of playing
   * fake oscillator beeps if OS TTS is unavailable or missing the requested language voice.
   */
  public async speakWithSpeechSynthesis(
    text: string,
    lang: ResolvedLanguage,
    onProgress?: (ratio: number) => void,
    options: AudioPlaybackOptions = {},
  ): Promise<void> {
    const hadActiveSynth =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      (window.speechSynthesis.speaking || window.speechSynthesis.pending);

    this.stop();
    const token = ++this.playbackToken;

    // Chromium/Windows bug: cancel() + immediate speak() in the same tick silently drops audio.
    if (hadActiveSynth) {
      await new Promise((r) => window.setTimeout(r, 50));
      if (token !== this.playbackToken) return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      await this.handleUnavailableTts(
        text,
        lang,
        token,
        onProgress,
        options,
        'SpeechSynthesis API unavailable and server TTS returned no audio.',
      );
      return;
    }

    const synth = window.speechSynthesis;
    const locale = getLanguageMeta(lang).speechLocale;
    const voices = await this.loadVoices(450);
    if (token !== this.playbackToken) return;

    const matchingVoice = this.selectPreferredVoice(voices, lang, locale);

    if (!matchingVoice && lang !== 'en') {
      await this.handleUnavailableTts(
        text,
        lang,
        token,
        onProgress,
        options,
        `No ${locale} speech voice installed on this device and server Piper TTS is offline.`,
      );
      return;
    }

    const phrases = this.splitSpeechPhrases(text);
    const totalChars = Math.max(1, text.length);
    const rate = Math.max(0.75, Math.min(1.35, options.speed ?? (lang === 'fa' ? 0.98 : 1.06)));
    const pitch = Math.max(0.75, Math.min(1.4, options.pitch ?? (lang === 'fa' ? 1.1 : 1.12)));

    this.mode = 'speechSynthesis';
    this.synthClock = 0;
    this.updateTelemetry(
      {
        ttsMode: 'speechSynthesis',
        voiceSelected: matchingVoice?.name ?? 'Browser Default',
        voiceLang: matchingVoice?.lang ?? locale,
        audioActive: true,
        lang,
        error: null,
      },
      options.onTelemetry,
    );

    let consumedChars = 0;
    for (let idx = 0; idx < phrases.length; idx++) {
      if (token !== this.playbackToken) return;
      const phrase = phrases[idx];
      const phraseStartRatio = consumedChars / totalChars;
      const phraseSpan = phrase.length / totalChars;

      const result = await new Promise<'ok' | 'unavailable'>((resolve) => {
        let settled = false;
        let started = false;

        const utterance = new SpeechSynthesisUtterance(phrase);
        utterance.lang = matchingVoice?.lang || locale;
        utterance.rate = rate;
        utterance.pitch = pitch;
        if (matchingVoice) utterance.voice = matchingVoice;

        const keepAlive = window.setInterval(() => {
          if (synth.paused) {
            try {
              synth.resume();
            } catch {
              // ignore
            }
          }
        }, 4000);

        const startWatchdog = window.setTimeout(() => {
          if (!started && !settled) {
            settled = true;
            clearInterval(keepAlive);
            clearTimeout(safetyTimeout);
            try {
              synth.cancel();
            } catch {
              // ignore
            }
            resolve('unavailable');
          }
        }, 900);

        const estMs = Math.min(12000, Math.max(2200, phrase.length * 75));
        const safetyTimeout = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            clearInterval(keepAlive);
            clearTimeout(startWatchdog);
            resolve('ok');
          }
        }, estMs + 1500);

        utterance.onstart = () => {
          started = true;
          clearTimeout(startWatchdog);
        };

        utterance.onboundary = (event) => {
          if (token !== this.playbackToken) return;
          this.boundaryPulse = 0.85;
          if (typeof event.charIndex === 'number' && phrase.length > 0) {
            const frac = Math.min(1, event.charIndex / phrase.length);
            onProgress?.(Math.min(1, phraseStartRatio + frac * phraseSpan));
          }
        };

        utterance.onend = () => {
          if (settled) return;
          settled = true;
          clearInterval(keepAlive);
          clearTimeout(startWatchdog);
          clearTimeout(safetyTimeout);
          resolve('ok');
        };

        utterance.onerror = (ev) => {
          if (settled) return;
          settled = true;
          clearInterval(keepAlive);
          clearTimeout(startWatchdog);
          clearTimeout(safetyTimeout);
          const errCode = (ev as SpeechSynthesisErrorEvent | undefined)?.error;
          if (errCode === 'canceled' || errCode === 'interrupted') {
            resolve('ok');
          } else {
            this.updateTelemetry(
              { error: `SpeechSynthesis error: ${errCode || 'unknown'}` },
              options.onTelemetry,
            );
            resolve('unavailable');
          }
        };

        try {
          if (synth.paused) synth.resume();
          synth.speak(utterance);
        } catch {
          settled = true;
          clearInterval(keepAlive);
          clearTimeout(startWatchdog);
          clearTimeout(safetyTimeout);
          resolve('unavailable');
        }
      });

      if (token !== this.playbackToken) return;

      if (result === 'unavailable') {
        const remainingText = phrases.slice(idx).join(' ');
        await this.handleUnavailableTts(
          remainingText,
          lang,
          token,
          (r) => onProgress?.(Math.min(1, phraseStartRatio + r * (1 - phraseStartRatio))),
          options,
          this.telemetry.error ?? 'Browser speech synthesis was blocked or unavailable.',
        );
        return;
      }

      consumedChars += phrase.length + 1;
      onProgress?.(Math.min(1, consumedChars / totalChars));

      if (idx < phrases.length - 1) {
        this.boundaryPulse = 0.08;
        await new Promise((r) => window.setTimeout(r, 260));
      }
    }

    if (token === this.playbackToken) {
      this.mode = 'idle';
      onProgress?.(1);
      this.updateTelemetry(
        { ttsMode: 'idle', audioActive: false },
        options.onTelemetry,
      );
    }
  }

  /**
   * Samples live AI output AND live microphone volume each render frame.
   * Triggers VAD barge-in callback immediately when user speaks over AI output.
   */
  public sample(dt: number): LipSyncFrame {
    let jawTarget = 0;
    let glowTarget = 0;

    if (this.mode === 'webaudio' && this.analyser && this.audioCtx) {
      this.analyser.getByteFrequencyData(this.freqBuffer);
      this.analyser.getByteTimeDomainData(this.timeBuffer);
      const metrics = computeLipSyncMetrics(
        this.freqBuffer,
        this.timeBuffer,
        this.audioCtx.sampleRate,
        this.analyser.fftSize,
      );
      jawTarget = metrics.jawTarget;
      glowTarget = metrics.glowTarget;
    } else if (this.mode === 'speechSynthesis') {
      this.synthClock += dt;
      this.boundaryPulse = Math.max(0, this.boundaryPulse - dt * 4.5);
      const env = synthesizeSpeechEnvelope(this.synthClock, true, this.boundaryPulse);
      jawTarget = env.jawTarget;
      glowTarget = env.glowTarget;
    }

    // Live microphone RMS volume + Silero-style hold-window VAD barge-in detection
    let rawMic = 0;
    if (this.micAnalyser) {
      this.micAnalyser.getByteTimeDomainData(this.micTimeBuffer);
      let sumSq = 0;
      for (let i = 0; i < this.micTimeBuffer.length; i++) {
        const centered = (this.micTimeBuffer[i] - 128) / 128;
        sumSq += centered * centered;
      }
      const rms = Math.sqrt(sumSq / this.micTimeBuffer.length);
      rawMic = Math.min(1, rms * 4.2);

      if (this.mode !== 'idle' && this.onBargeInCallback) {
        if (rawMic > this.vadThreshold) {
          this.vadHighFrames += 1;
          if (this.vadHighFrames >= 5) {
            this.vadHighFrames = 0;
            this.stop();
            this.onBargeInCallback();
          }
        } else {
          this.vadHighFrames = Math.max(0, this.vadHighFrames - 1);
        }
      } else {
        this.vadHighFrames = 0;
      }
    }

    this.jawOpen = smoothLipSyncValue(this.jawOpen, jawTarget, dt, 24, 11);
    this.glowBoost = smoothLipSyncValue(this.glowBoost, glowTarget, dt, 18, 8);
    this.micLevel = smoothLipSyncValue(this.micLevel, rawMic, dt, 22, 10);

    return {
      jawOpen: this.jawOpen,
      glowBoost: this.glowBoost,
      micLevel: this.micLevel,
      isSpeaking: this.mode !== 'idle',
      isMicActive: Boolean(this.micAnalyser),
    };
  }

  /**
   * Populates a small normalized waveform bar buffer (e.g. 16 bars) for the live audio
   * visualizer without allocating memory on every frame.
   */
  public sampleWaveformBars(out: Float32Array, timeSec: number, isListening: boolean): void {
    const n = out.length;
    if (this.mode === 'webaudio' && this.analyser) {
      this.analyser.getByteFrequencyData(this.freqBuffer);
      const step = Math.max(1, Math.floor((this.freqBuffer.length * 0.55) / n));
      for (let i = 0; i < n; i++) {
        const v = this.freqBuffer[Math.min(this.freqBuffer.length - 1, i * step + 2)] / 255;
        out[i] = Math.max(0.08, Math.min(1, v * 1.25));
      }
      return;
    }

    if (this.micAnalyser && isListening) {
      this.micAnalyser.getByteFrequencyData(this.micFreqBuffer);
      const step = Math.max(1, Math.floor((this.micFreqBuffer.length * 0.65) / n));
      for (let i = 0; i < n; i++) {
        const v = this.micFreqBuffer[Math.min(this.micFreqBuffer.length - 1, i * step + 1)] / 255;
        out[i] = Math.max(0.1, Math.min(1, v * 1.45));
      }
      return;
    }

    if (this.mode === 'speechSynthesis') {
      const energy = Math.max(0.18, this.glowBoost);
      for (let i = 0; i < n; i++) {
        const centerWeight = 1 - Math.abs((i / (n - 1)) * 2 - 1) * 0.55;
        const wave = 0.5 + 0.5 * Math.sin(timeSec * 14 + i * 0.85);
        out[i] = Math.max(0.08, Math.min(1, energy * centerWeight * (0.45 + 0.55 * wave)));
      }
      return;
    }

    // Calm ambient idle wave
    const boost = isListening ? 0.34 : 0.12;
    for (let i = 0; i < n; i++) {
      const centerWeight = 1 - Math.abs((i / (n - 1)) * 2 - 1) * 0.65;
      const wave = 0.5 + 0.5 * Math.sin(timeSec * (isListening ? 6.5 : 2.2) + i * 0.55);
      out[i] = Math.max(0.06, boost * centerWeight * (0.45 + 0.55 * wave));
    }
  }

  public dispose(): void {
    this.stop();
    this.stopMicMonitor();
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.analyser = null;
    }
  }
}
