import type { LocalizedText } from '../../../types/api';
import type { StartupId } from '../data/startupsRegistry';

export type NeuralSignalKind =
  | 'high-stress-detected'
  | 'fatigue-detected'
  | 'pet-anxiety-detected'
  | 'trip-locked';

export interface NeuralSignal {
  id: string;
  source: StartupId;
  kind: NeuralSignalKind;
  timestamp: number;
  headline: LocalizedText;
  detail: LocalizedText;
  metricsLabel: string;
  primaryAction: {
    targetStartup: StartupId;
    label: LocalizedText;
    presetHint?: {
      budgetUsd?: number;
      hours?: number;
      vibe?: string;
      bpm?: number;
    };
  };
  secondaryAction?: {
    targetStartup: StartupId;
    label: LocalizedText;
  };
}

export function createMedicalStressSignal(
  bpm: number,
  stressIndex: number,
  fatigueLevel: number,
): NeuralSignal {
  const isStressPrimary = stressIndex >= fatigueLevel;
  return {
    id: `sig-med-${Date.now()}`,
    source: 'medical',
    kind: isStressPrimary ? 'high-stress-detected' : 'fatigue-detected',
    timestamp: Date.now(),
    headline: isStressPrimary
      ? {
          en: `Neural Core: Elevated Stress (${stressIndex}%) detected in Medical rPPG scan`,
          fa: `هسته عصبی پتروس: استرس بالا (${stressIndex}%) در اسکن بیومتریک ثبت شد`,
        }
      : {
          en: `Neural Core: High Fatigue (${fatigueLevel}%) detected in Medical rPPG scan`,
          fa: `هسته عصبی پتروس: خستگی بالا (${fatigueLevel}%) در اسکن بیومتریک ثبت شد`,
        },
    detail: {
      en: 'Cross-ecosystem recovery ready: spin up a low-cost 48h Coastal Recovery Micro-Trip or launch a 60–92 BPM downshift session.',
      fa: 'پیشنهاد بازیابی میان‌پلتفرمی آماده است: سفر کوتاه ۴۸ ساعته ساحلی یا سشن موسیقی آرام‌سازی را با یک کلیک باز کنید.',
    },
    metricsLabel: `${bpm} BPM · Stress ${stressIndex}% · Fatigue ${fatigueLevel}%`,
    primaryAction: {
      targetStartup: 'travel',
      label: { en: '48h Recovery Micro-Trip ($240)', fa: 'سفر کوتاه بازیابی ۴۸ ساعته' },
      presetHint: { budgetUsd: 240, hours: 48, vibe: 'coastal-escape' },
    },
    secondaryAction: {
      targetStartup: 'music',
      label: { en: 'Calming Frequency Lounge', fa: 'اتاق موسیقی آرام‌بخش' },
    },
  };
}

export function createPetAlertSignal(
  emotionLabel: string,
  confidencePct: number,
): NeuralSignal {
  return {
    id: `sig-pet-${Date.now()}`,
    source: 'pet',
    kind: 'pet-anxiety-detected',
    timestamp: Date.now(),
    headline: {
      en: `Neural Core: Pet Acoustic AI flagged "${emotionLabel}" (${confidencePct}%)`,
      fa: `هسته عصبی پتروس: تحلیلگر صوتی حیوانات وضعیت «${emotionLabel}» را تشخیص داد`,
    },
    detail: {
      en: 'Launch a low-frequency ambient soundscape in AI Petros Music to calm room acoustics, or check nearby vet radar.',
      fa: 'فضای صوتی آرام‌کننده را در موزیک پتروس فعال کنید تا تنش محیطی کاهش یابد.',
    },
    metricsLabel: `${emotionLabel} · ${confidencePct}% conf`,
    primaryAction: {
      targetStartup: 'music',
      label: { en: 'Play Calming Soundscape', fa: 'پخش صدای آرام‌کننده' },
    },
  };
}

export function createTravelLockedSignal(
  destinationName: string,
  totalUsd: number,
  hours: number,
): NeuralSignal {
  return {
    id: `sig-trv-${Date.now()}`,
    source: 'travel',
    kind: 'trip-locked',
    timestamp: Date.now(),
    headline: {
      en: `Neural Core: ${destinationName} (${hours}h · $${totalUsd}) locked in Travel`,
      fa: `هسته عصبی پتروس: سفر ${destinationName} (${hours} ساعت · ${totalUsd}$) قفل شد`,
    },
    detail: {
      en: 'Pre-load a twilight rail playlist in Music or explore filming locations along this route in Video.',
      fa: 'پلی‌لیست قطار شبانه را در موزیک آماده کنید یا لوکیشن‌های سینمایی این مسیر را در ویدیو ببینید.',
    },
    metricsLabel: `${hours}h Escape · $${totalUsd}`,
    primaryAction: {
      targetStartup: 'music',
      label: { en: 'Queue Travel Soundtrack', fa: 'پلی‌لیست مسیر سفر' },
    },
    secondaryAction: {
      targetStartup: 'cinema',
      label: { en: 'Explore Route Film Map', fa: 'نقشه سینمایی مسیر' },
    },
  };
}
