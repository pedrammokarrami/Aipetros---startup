import test from 'node:test';
import assert from 'node:assert/strict';
import { HologramAudioEngine, type TtsTelemetry } from './audioEngine';

function createMockVoices(): SpeechSynthesisVoice[] {
  return [
    {
      default: true,
      lang: 'en-US',
      localService: true,
      name: 'Microsoft David - English (United States)',
      voiceURI: 'Microsoft David - English (United States)',
    },
    {
      default: false,
      lang: 'en-US',
      localService: false,
      name: 'Microsoft Jenny Online (Natural) - English (United States)',
      voiceURI: 'Microsoft Jenny Online (Natural) - English (United States)',
    },
    {
      default: false,
      lang: 'fa-IR',
      localService: false,
      name: 'Microsoft Dilara Online (Natural) - Persian (Iran)',
      voiceURI: 'Microsoft Dilara Online (Natural) - Persian (Iran)',
    },
  ];
}

function createMockAudioContextClass() {
  let oscStarts = 0;
  class MockAudioContext {
    state: AudioContextState = 'running';
    sampleRate = 48000;
    currentTime = 0;
    destination = {};
    async resume() {
      this.state = 'running';
    }
    async close() {
      this.state = 'closed';
    }
    createAnalyser() {
      return {
        fftSize: 256,
        frequencyBinCount: 128,
        smoothingTimeConstant: 0.62,
        connect: () => {},
        getByteFrequencyData: (buf: Uint8Array) => {
          buf.fill(oscStarts > 0 ? 140 : 0);
        },
        getByteTimeDomainData: (buf: Uint8Array) => {
          for (let i = 0; i < buf.length; i++) {
            buf[i] = oscStarts > 0 ? (i % 2 === 0 ? 168 : 88) : 128;
          }
        },
      };
    }
    createOscillator() {
      return {
        type: 'sine',
        frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
        start: () => {
          oscStarts += 1;
        },
        stop: () => {},
      };
    }
    createGain() {
      return {
        gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
      };
    }
    createBiquadFilter() {
      return {
        type: 'lowpass',
        frequency: { setValueAtTime: () => {} },
        connect: () => {},
      };
    }
  }
  return { MockAudioContext, getOscStarts: () => oscStarts };
}

test('selectPreferredVoice chooses female natural gamer-girl voice for en-US and fa-IR', () => {
  const engine = new HologramAudioEngine();
  const voices = createMockVoices();

  const enVoice = engine.selectPreferredVoice(voices, 'en', 'en-US');
  assert.equal(
    enVoice?.name,
    'Microsoft Jenny Online (Natural) - English (United States)',
  );

  const faVoice = engine.selectPreferredVoice(voices, 'fa', 'fa-IR');
  assert.equal(
    faVoice?.name,
    'Microsoft Dilara Online (Natural) - Persian (Iran)',
  );

  const missingFa = engine.selectPreferredVoice(
    voices.filter((v) => !v.lang.startsWith('fa')),
    'fa',
    'fa-IR',
  );
  assert.equal(missingFa, null);
});

test('speakWithSpeechSynthesis loads async voiceschanged and speaks phrases with gamer-girl tuning', async () => {
  const { MockAudioContext } = createMockAudioContextClass();
  const spoken: Array<{ text: string; lang: string; rate: number; pitch: number; voice?: string }> = [];
  const listeners = new Map<string, Set<() => void>>();
  let voicesReady = false;

  const mockSynth = {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => (voicesReady ? createMockVoices() : []),
    addEventListener: (type: string, fn: () => void) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: () => void) => {
      listeners.get(type)?.delete(fn);
    },
    cancel: () => {},
    resume: () => {},
    speak: (u: {
      text: string;
      lang: string;
      rate: number;
      pitch: number;
      voice?: SpeechSynthesisVoice;
      onstart?: () => void;
      onboundary?: (e: { charIndex: number }) => void;
      onend?: () => void;
    }) => {
      spoken.push({
        text: u.text,
        lang: u.lang,
        rate: u.rate,
        pitch: u.pitch,
        voice: u.voice?.name,
      });
      setTimeout(() => {
        u.onstart?.();
        u.onboundary?.({ charIndex: Math.floor(u.text.length / 2) });
        setTimeout(() => u.onend?.(), 20);
      }, 15);
    },
  };

  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevUtterance = (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;

  (globalThis as Record<string, unknown>).window = {
    AudioContext: MockAudioContext,
    speechSynthesis: mockSynth,
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
    setInterval: globalThis.setInterval.bind(globalThis),
    clearInterval: globalThis.clearInterval.bind(globalThis),
  };
  (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = class {
    text: string;
    lang = 'en-US';
    rate = 1;
    pitch = 1;
    voice: SpeechSynthesisVoice | null = null;
    constructor(text: string) {
      this.text = text;
    }
  };

  setTimeout(() => {
    voicesReady = true;
    listeners.get('voiceschanged')?.forEach((fn) => fn());
  }, 40);

  try {
    const engine = new HologramAudioEngine();
    const telemetryEvents: TtsTelemetry[] = [];
    let lastProgress = 0;

    await engine.speakWithSpeechSynthesis(
      'Hey! Ready to lock mid right now? Keep your breath steady and watch the smoke angle on short.',
      'en',
      (r) => {
        lastProgress = r;
      },
      {
        speed: 1.06,
        pitch: 1.12,
        onTelemetry: (t) => telemetryEvents.push(t),
      },
    );

    assert.ok(spoken.length >= 2, 'should split into natural phrases with breathing pauses');
    assert.equal(spoken[0].voice, 'Microsoft Jenny Online (Natural) - English (United States)');
    assert.ok(spoken[0].pitch >= 1.1);
    assert.ok(spoken[0].rate >= 1.05);
    assert.equal(lastProgress, 1);
    assert.ok(telemetryEvents.some((t) => t.ttsMode === 'speechSynthesis' && t.audioActive));
    engine.dispose();
  } finally {
    (globalThis as Record<string, unknown>).window = prevWindow;
    (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = prevUtterance;
  }
});

test('speakWithSpeechSynthesis reports honest unavailable telemetry without fake beeps when fa-IR OS voice is missing', async () => {
  const { MockAudioContext, getOscStarts } = createMockAudioContextClass();

  const mockSynth = {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => createMockVoices().filter((v) => !v.lang.startsWith('fa')),
    addEventListener: () => {},
    removeEventListener: () => {},
    cancel: () => {},
    resume: () => {},
    speak: () => {
      throw new Error('should not invoke OS speechSynthesis when fa-IR voice is missing');
    },
  };

  const prevWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = {
    AudioContext: MockAudioContext,
    speechSynthesis: mockSynth,
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
    setInterval: globalThis.setInterval.bind(globalThis),
    clearInterval: globalThis.clearInterval.bind(globalThis),
  };

  try {
    const engine = new HologramAudioEngine();
    const telemetryEvents: TtsTelemetry[] = [];
    await engine.speakWithSpeechSynthesis(
      'سلام! آماده‌ای؟',
      'fa',
      undefined,
      {
        pitch: 1.1,
        onTelemetry: (t) => telemetryEvents.push(t),
      },
    );

    assert.equal(getOscStarts(), 0, 'must NOT play fake oscillator beeps');
    assert.ok(
      telemetryEvents.some(
        (t) =>
          t.ttsMode === 'unavailable' &&
          t.audioActive === false &&
          typeof t.error === 'string' &&
          t.error.includes('fa-IR'),
      ),
      'should report honest unavailable telemetry for missing fa-IR voice',
    );
    engine.dispose();
  } finally {
    (globalThis as Record<string, unknown>).window = prevWindow;
  }
});
