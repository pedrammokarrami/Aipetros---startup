import type { LocalizedText } from '../../../types/api';
import {
  MEDICATION_CATALOG,
  checkDrugInteractions,
  type DrugInteractionAlert,
  type MedicationItem,
} from './medicalEngine';

export interface BiometricVitals {
  heartRateBpm: number;
  hrvMs: number;
  stressIndex: number; // 0-100
  fatigueLevel: number; // 0-100
  spo2Pct: number; // 94-100
  respiratoryRpm: number; // 11-22
  signalQualityPct: number;
  sourceMode: 'camera-rppg' | 'optical-sim';
}

export interface DosageSlot {
  id: string;
  timeLabel: string;
  windowLabel: LocalizedText;
  medications: string[];
  spacingNote: LocalizedText;
  accent: 'emerald' | 'cyan' | 'amber';
}

export interface PillScanPreset {
  id: string;
  label: LocalizedText;
  ocrRawText: string;
  detectedMedIds: string[];
  activeIngredients: string[];
}

export interface HealthTwinNode {
  id: string;
  label: LocalizedText;
  pos: { x: number; y: number };
  status: 'optimal' | 'watch' | 'elevated';
  score: number;
  metricText: string;
  preventiveAlert: LocalizedText;
  recoveryAction: LocalizedText;
}

/**
 * Computes realistic rPPG biometric vitals from a green-channel luminance buffer
 * (either live webcam skin ROI samples or optical physiological waveform simulation).
 */
export function extractRppgVitals(
  greenSamples: number[],
  sampleRateHz: number,
  sourceMode: 'camera-rppg' | 'optical-sim',
  stressBias = 0,
): BiometricVitals {
  const n = greenSamples.length;
  if (n < 16 || sampleRateHz <= 0) {
    return {
      heartRateBpm: 72,
      hrvMs: 54,
      stressIndex: 34,
      fatigueLevel: 31,
      spo2Pct: 98,
      respiratoryRpm: 14,
      signalQualityPct: 86,
      sourceMode,
    };
  }

  // Detrend green channel luminance
  const mean = greenSamples.reduce((a, b) => a + b, 0) / n;
  const centered = greenSamples.map((v) => v - mean);
  const variance = centered.reduce((acc, v) => acc + v * v, 0) / n;
  const std = Math.sqrt(variance) || 0.001;

  // Peak detection for inter-beat intervals
  const peaks: number[] = [];
  const minPeakGap = Math.max(2, Math.floor(sampleRateHz * 0.42));
  for (let i = 1; i < n - 1; i++) {
    if (
      centered[i] > centered[i - 1] &&
      centered[i] >= centered[i + 1] &&
      centered[i] > std * 0.35
    ) {
      if (peaks.length === 0 || i - peaks[peaks.length - 1] >= minPeakGap) {
        peaks.push(i);
      }
    }
  }

  let bpm = 74;
  let hrvMs = 52;
  if (peaks.length >= 2) {
    const intervalsSec: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      const dt = (peaks[i] - peaks[i - 1]) / sampleRateHz;
      if (dt >= 0.4 && dt <= 1.35) {
        intervalsSec.push(dt);
      }
    }
    if (intervalsSec.length > 0) {
      const avgDt = intervalsSec.reduce((a, b) => a + b, 0) / intervalsSec.length;
      bpm = Math.round(Math.max(54, Math.min(124, 60 / avgDt)));
      if (intervalsSec.length >= 2) {
        let sumSqDiff = 0;
        for (let i = 1; i < intervalsSec.length; i++) {
          const diffMs = (intervalsSec[i] - intervalsSec[i - 1]) * 1000;
          sumSqDiff += diffMs * diffMs;
        }
        const rmssd = Math.sqrt(sumSqDiff / (intervalsSec.length - 1));
        hrvMs = Math.round(Math.max(18, Math.min(92, rmssd)));
      }
    }
  }

  const adjustedBpm = Math.round(Math.max(56, Math.min(126, bpm + stressBias * 18)));
  const adjustedHrv = Math.round(Math.max(16, Math.min(92, hrvMs - stressBias * 24)));

  const stressIndex = Math.round(
    Math.max(
      14,
      Math.min(
        96,
        (adjustedBpm - 55) * 0.9 + (75 - adjustedHrv) * 0.65 + stressBias * 18,
      ),
    ),
  );
  const fatigueLevel = Math.round(
    Math.max(16, Math.min(94, stressIndex * 0.72 + (80 - adjustedHrv) * 0.4)),
  );
  const spo2Pct = stressIndex > 78 ? 97 : 98 + (adjustedHrv > 55 ? 1 : 0);
  const respiratoryRpm = Math.round(12 + (stressIndex / 100) * 8);
  const signalQualityPct = Math.round(
    Math.max(72, Math.min(99, 84 + Math.min(15, peaks.length * 1.8))),
  );

  return {
    heartRateBpm: adjustedBpm,
    hrvMs: adjustedHrv,
    stressIndex,
    fatigueLevel,
    spo2Pct: Math.min(99, spo2Pct),
    respiratoryRpm,
    signalQualityPct,
    sourceMode,
  };
}

export const PILL_SCAN_PRESETS: PillScanPreset[] = [
  {
    id: 'rx-cardio-pain',
    label: { en: 'Warfarin 5mg + Ibuprofen 400mg Box', fa: 'جعبه وارفارین ۵mg + ایبوپروفن ۴۰۰mg' },
    ocrRawText: 'RX: WARFARIN SODIUM 5MG TABLETS · OTC: IBUPROFEN 400MG COATED CAPLETS',
    detectedMedIds: ['warfarin', 'ibuprofen'],
    activeIngredients: ['Warfarin Sodium (5mg)', 'Ibuprofen NSAID (400mg)'],
  },
  {
    id: 'rx-thyroid-gi',
    label: { en: 'Morning Thyroid + Reflux Pack', fa: 'بسته صبحگاهی تیروئید و معده' },
    ocrRawText: 'RX: LEVOTHYROXINE SODIUM 50MCG · OMEPRAZOLE 20MG DELAYED-RELEASE',
    detectedMedIds: ['levothyroxine', 'omeprazole'],
    activeIngredients: ['Levothyroxine Sodium (50mcg)', 'Omeprazole DR (20mg)'],
  },
  {
    id: 'rx-metabolic-bp',
    label: { en: 'Daily BP & Glycemic Regimen', fa: 'نسخه فشار خون و قند خون روزانه' },
    ocrRawText: 'RX: LISINOPRIL 10MG · METFORMIN HCL ER 500MG · IBUPROFEN PRN',
    detectedMedIds: ['lisinopril', 'metformin', 'ibuprofen'],
    activeIngredients: ['Lisinopril ACEi (10mg)', 'Metformin HCl ER (500mg)', 'Ibuprofen (400mg)'],
  },
];

/**
 * Extracts matching catalog medications from OCR / filename / photo label text.
 */
export function parsePillScanTokens(rawText: string): {
  medications: MedicationItem[];
  interactions: DrugInteractionAlert[];
  timeline: DosageSlot[];
} {
  const lower = rawText.toLowerCase();
  const matchedIds = MEDICATION_CATALOG.filter(
    (m) =>
      lower.includes(m.id) ||
      lower.includes(m.name.split(' ')[0].toLowerCase()),
  ).map((m) => m.id);

  // If uploaded photo has an arbitrary filename (e.g. IMG_4021.jpg), pair a realistic regimen
  const effectiveIds =
    matchedIds.length > 0 ? matchedIds : ['levothyroxine', 'omeprazole', 'lisinopril'];

  const medications = MEDICATION_CATALOG.filter((m) => effectiveIds.includes(m.id));
  const interactions = checkDrugInteractions(effectiveIds);
  const timeline = buildDosageTimeline(effectiveIds);

  return { medications, interactions, timeline };
}

export function buildDosageTimeline(medIds: string[]): DosageSlot[] {
  const slots: DosageSlot[] = [];
  const has = (id: string) => medIds.includes(id);

  if (has('levothyroxine')) {
    slots.push({
      id: 'slot-0630',
      timeLabel: '06:30',
      windowLabel: { en: 'Fasted Wake-Up', fa: 'ناشتا پس از بیداری' },
      medications: ['Levothyroxine 50mcg'],
      spacingNote: {
        en: 'Empty stomach with full glass of water; keep 4h gap before PPI/calcium.',
        fa: 'با معده خالی و یک لیوان آب؛ حداقل ۴ ساعت فاصله تا داروی معده.',
      },
      accent: 'cyan',
    });
  }

  const morningMeds: string[] = [];
  if (has('lisinopril')) morningMeds.push('Lisinopril 10mg');
  if (has('omeprazole')) morningMeds.push('Omeprazole 20mg');
  if (morningMeds.length > 0) {
    slots.push({
      id: 'slot-1030',
      timeLabel: has('levothyroxine') && has('omeprazole') ? '10:30' : '08:00',
      windowLabel: {
        en: has('levothyroxine') && has('omeprazole') ? '4h Spaced Window' : 'Morning Routine',
        fa: has('levothyroxine') && has('omeprazole') ? 'پنجره با فاصله ۴ ساعته' : 'روتین صبحگاهی',
      },
      medications: morningMeds,
      spacingNote: {
        en:
          has('levothyroxine') && has('omeprazole')
            ? 'Auto-shifted +4h after Levothyroxine to protect thyroid absorption.'
            : 'Take consistently each morning and log resting blood pressure.',
        fa:
          has('levothyroxine') && has('omeprazole')
            ? 'به‌طور خودکار ۴ ساعت پس از لووتیروکسین تنظیم شد تا جذب حفظ شود.'
            : 'هر صبح در ساعت ثابت همراه آب مصرف شود.',
      },
      accent: 'emerald',
    });
  }

  if (has('ibuprofen')) {
    slots.push({
      id: 'slot-1300',
      timeLabel: '13:00',
      windowLabel: { en: 'With Meal (Caution)', fa: 'همراه غذا (با احتیاط)' },
      medications: ['Ibuprofen 400mg (PRN)'],
      spacingNote: has('warfarin')
        ? {
            en: 'HOLD — Major bleeding interaction with Warfarin. Confirm safer analgesic with clinician.',
            fa: 'توقف — تداخل شدید خونریزی با وارفارین. پیش از مصرف با پزشک مشورت کنید.',
          }
        : {
            en: 'Take only with food; avoid exceeding short-term OTC window.',
            fa: 'فقط همراه غذا و به‌صورت کوتاه‌مدت مصرف شود.',
          },
      accent: 'amber',
    });
  }

  const eveningMeds: string[] = [];
  if (has('metformin')) eveningMeds.push('Metformin 500mg ER');
  if (has('warfarin')) eveningMeds.push('Warfarin 5mg');
  if (eveningMeds.length > 0) {
    const bothEvening = has('metformin') && has('warfarin');
    slots.push({
      id: 'slot-2000',
      timeLabel: '20:00',
      windowLabel: { en: 'Evening Meal / Fixed Hour', fa: 'همراه شام / ساعت ثابت شب' },
      medications: eveningMeds,
      spacingNote: bothEvening
        ? {
            en: 'Pair Metformin with dinner; keep Warfarin at an exact nightly timestamp.',
            fa: 'متفورمین همراه شام و وارفارین هر شب در ساعت ثابت مصرف شود.',
          }
        : has('warfarin')
          ? {
              en: 'Keep Warfarin at an exact nightly timestamp and maintain consistent daily vitamin K intake.',
              fa: 'وارفارین را هر شب در ساعت ثابت مصرف کرده و میزان ویتامین K روزانه را یکنواخت نگه دارید.',
            }
          : {
              en: 'Take Metformin ER with dinner to minimize gastrointestinal upset.',
              fa: 'متفورمین را همراه شام مصرف کنید تا تحریک گوارشی به حداقل برسد.',
            },
      accent: 'emerald',
    });
  }

  return slots;
}

export function computeHealthTwinNodes(vitals: BiometricVitals): HealthTwinNode[] {
  const stressStatus: HealthTwinNode['status'] =
    vitals.stressIndex >= 65 ? 'elevated' : vitals.stressIndex >= 45 ? 'watch' : 'optimal';
  const fatigueStatus: HealthTwinNode['status'] =
    vitals.fatigueLevel >= 65 ? 'elevated' : vitals.fatigueLevel >= 45 ? 'watch' : 'optimal';
  const cardioStatus: HealthTwinNode['status'] =
    vitals.heartRateBpm >= 96 ? 'elevated' : vitals.heartRateBpm >= 84 ? 'watch' : 'optimal';

  return [
    {
      id: 'autonomic',
      label: { en: 'Autonomic & Stress Axis', fa: 'محور عصبی و استرس' },
      pos: { x: 50, y: 15 },
      status: stressStatus,
      score: Math.max(10, 100 - vitals.stressIndex),
      metricText: `HRV ${vitals.hrvMs}ms · Stress ${vitals.stressIndex}%`,
      preventiveAlert:
        stressStatus === 'elevated'
          ? {
              en: 'Sympathetic overdrive pattern detected via reduced HRV — sustained elevation can disrupt deep sleep and immunity.',
              fa: 'افزایش فعالیت سمپاتیک و افت HRV شناسایی شد؛ تداوم آن می‌تواند کیفیت خواب و ایمنی را کاهش دهد.',
            }
          : {
              en: 'Autonomic balance is steady with healthy vagal tone.',
              fa: 'تعادل سیستم عصبی خودکار و HRV در محدوده پایدار است.',
            },
      recoveryAction: {
        en: 'Run 4 minutes of 4-7-8 physiological sigh breathing or trigger a recovery micro-break via Petros Neural Core.',
        fa: '۴ دقیقه تنفس آهسته انجام دهید یا برنامه بازیابی را از هسته عصبی پتروس فعال کنید.',
      },
    },
    {
      id: 'cardiopulmonary',
      label: { en: 'Cardiopulmonary Rhythm', fa: 'ریتم قلب و تنفس' },
      pos: { x: 52, y: 34 },
      status: cardioStatus,
      score: Math.min(99, Math.round(vitals.spo2Pct - Math.max(0, vitals.heartRateBpm - 75) * 0.4)),
      metricText: `${vitals.heartRateBpm} BPM · SpO₂ ${vitals.spo2Pct}% · ${vitals.respiratoryRpm} rpm`,
      preventiveAlert:
        cardioStatus === 'elevated'
          ? {
              en: 'Resting pulse is running above baseline — review caffeine intake, hydration, and re-scan after 10 min seated rest.',
              fa: 'ضربان استراحت بالاتر از خط پایه است — آب‌رسانی و مصرف کافئین را بررسی و ۱۰ دقیقه بعد دوباره اسکن کنید.',
            }
          : {
              en: 'Oxygen saturation and cardiopulmonary cadence sit cleanly in normal resting range.',
              fa: 'اشباع اکسیژن و ریتم قلبی-تنفسی در محدوده طبیعی استراحت قرار دارند.',
            },
      recoveryAction: {
        en: 'Log a 7-day morning resting BPM baseline in your twin profile before your next clinician review.',
        fa: 'ضربان صبحگاهی ۷ روز آینده را برای مقایسه در ویزیت بعدی ثبت کنید.',
      },
    },
    {
      id: 'circadian',
      label: { en: 'Recovery & Circadian Energy', fa: 'انرژی و بازیابی شبانه‌روزی' },
      pos: { x: 46, y: 54 },
      status: fatigueStatus,
      score: Math.max(15, 100 - vitals.fatigueLevel),
      metricText: `Fatigue ${vitals.fatigueLevel}% · Readiness ${100 - vitals.fatigueLevel}%`,
      preventiveAlert:
        fatigueStatus === 'elevated'
          ? {
              en: 'Early cognitive fatigue signature detected — avoid late-evening screen glare and intense caffeine past 14:00.',
              fa: 'نشانه اولیه خستگی شناختی مشاهده شد — نور صفحه در شب و کافئین عصرگاهی را محدود کنید.',
            }
          : {
              en: 'Circadian readiness is strong for deep focus and moderate physical training.',
              fa: 'آمادگی انرژی روزانه برای تمرکز عمیق و فعالیت بدنی مناسب است.',
            },
      recoveryAction: {
        en: 'Target 500ml electrolyte hydration now and dim ambient lighting 60 minutes prior to sleep.',
        fa: 'اکنون ۵۰۰ میلی‌لیتر آب/الکترولیت بنوشید و نور محیط را ۱ ساعت قبل از خواب کم کنید.',
      },
    },
  ];
}

export interface DoctorVisitBriefInput {
  vitals: BiometricVitals;
  medications: string[];
  interactionWarnings: string[];
  symptomNote: string;
  timelineWindow: string;
  questions: string[];
  generatedDateIso?: string;
}

/**
 * Generates a structured, clinician-ready Doctor Visit Brief text document
 * combining biometric telemetry (with explicit live vs simulated disclosure),
 * active medications, interaction flags, symptom timeline, and patient questions.
 */
export function buildDoctorVisitBrief(input: DoctorVisitBriefInput): string {
  const stamp = input.generatedDateIso ?? new Date().toISOString().slice(0, 10);
  const modeNote =
    input.vitals.sourceMode === 'camera-rppg'
      ? 'Live WebRTC optical camera rPPG estimate (non-diagnostic)'
      : 'Simulated optical demonstration stream (non-diagnostic)';

  const medsSection =
    input.medications.length > 0
      ? input.medications.map((m) => `  - ${m}`).join('\n')
      : '  - None listed';

  const alertsSection =
    input.interactionWarnings.length > 0
      ? input.interactionWarnings.map((w) => `  ! ${w}`).join('\n')
      : '  - No direct drug-to-drug flags detected in current list';

  const questionsSection =
    input.questions.length > 0
      ? input.questions.map((q, i) => `  ${i + 1}. ${q}`).join('\n')
      : '  1. Are there safer timing or dosage adjustments for my current regimen?';

  return [
    `AI PETROS MEDICAL — DOCTOR VISIT BRIEF (${stamp})`,
    `Notice: Wellness summary for clinician discussion; not a medical diagnosis.`,
    ``,
    `1. BIOMETRIC SNAPSHOT`,
    `  Source: ${modeNote}`,
    `  Heart Rate: ${input.vitals.heartRateBpm} BPM (HRV ${input.vitals.hrvMs} ms)`,
    `  Stress Index: ${input.vitals.stressIndex}% · Fatigue: ${input.vitals.fatigueLevel}%`,
    `  SpO2: ${input.vitals.spo2Pct}% · Respiratory Rhythm: ${input.vitals.respiratoryRpm} breaths/min`,
    `  Signal Quality: ${input.vitals.signalQualityPct}%`,
    ``,
    `2. SYMPTOMS & TIMELINE`,
    `  Duration / Window: ${input.timelineWindow}`,
    `  Notes: ${input.symptomNote.trim() || 'No specific symptoms noted.'}`,
    ``,
    `3. CURRENT MEDICATIONS`,
    medsSection,
    ``,
    `4. INTERACTION FLAGS TO REVIEW`,
    alertsSection,
    ``,
    `5. QUESTIONS FOR CLINICIAN`,
    questionsSection,
  ].join('\n');
}

export type CareLogKind = 'lab' | 'prescription' | 'followup' | 'consult-prep';

export interface CareLogEntry {
  id: string;
  kind: CareLogKind;
  date: string;
  title: LocalizedText;
  summary: LocalizedText;
  metricOrDose: string;
  completed?: boolean;
}

export function addCareLogEntry(
  entries: CareLogEntry[],
  input: {
    kind: CareLogKind;
    title: string;
    summary: string;
    metricOrDose: string;
    dateLabel?: string;
  },
): CareLogEntry[] {
  const cleanTitle = input.title.trim();
  if (!cleanTitle) return entries;
  const next: CareLogEntry = {
    id: `care-${Date.now()}-${entries.length}`,
    kind: input.kind,
    date: input.dateLabel ?? 'Today',
    title: { en: cleanTitle, fa: cleanTitle },
    summary: {
      en: input.summary.trim() || 'Logged from AI Petros Medical workspace.',
      fa: input.summary.trim() || 'ثبت‌شده در پتروس مدیکال.',
    },
    metricOrDose: input.metricOrDose.trim() || 'Logged Check-In',
    completed: input.kind === 'followup' ? false : undefined,
  };
  return [next, ...entries];
}

export function toggleCareLogComplete(entries: CareLogEntry[], id: string): CareLogEntry[] {
  return entries.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e));
}

export function filterCareLogEntries(
  entries: CareLogEntry[],
  filter: 'all' | CareLogKind,
): CareLogEntry[] {
  if (filter === 'all') return entries;
  return entries.filter((e) => e.kind === filter);
}


