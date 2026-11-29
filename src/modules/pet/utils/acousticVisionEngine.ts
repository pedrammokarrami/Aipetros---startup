import type { LocalizedText } from '../../../types/api';

export type PetEmotionState = 'playfulness' | 'hunger' | 'calm-bond' | 'anxiety' | 'pain-alert';

export interface AcousticClassification {
  state: PetEmotionState;
  label: LocalizedText;
  confidencePct: number;
  dominantHz: number;
  energyDb: number;
  needsAlert: boolean;
  interpretation: LocalizedText;
  action: LocalizedText;
}

export interface AcousticDemoTrigger {
  id: string;
  label: LocalizedText;
  species: 'dog' | 'cat';
  baseHz: number;
  modHz: number;
  energyNorm: number;
  expectedState: PetEmotionState;
}

export interface PetPoseTelemetry {
  earPitchDeg: number; // +forward, -pinned back
  tailVectorDeg: number; // +high/wag, -tucked
  spineTensionPct: number; // 0-100
  mobilitySymmetryPct: number; // 0-100
  postureLabel: LocalizedText;
  alertFlag: LocalizedText | null;
}

export const ACOUSTIC_DEMO_TRIGGERS: AcousticDemoTrigger[] = [
  {
    id: 'demo-play-bark',
    label: { en: 'Playful Bark Burst', fa: 'پارس بازیگوش' },
    species: 'dog',
    baseHz: 540,
    modHz: 6.5,
    energyNorm: 0.72,
    expectedState: 'playfulness',
  },
  {
    id: 'demo-hungry-meow',
    label: { en: 'Demand Meow (Hunger)', fa: 'میوی درخواست غذا' },
    species: 'cat',
    baseHz: 780,
    modHz: 2.2,
    energyNorm: 0.62,
    expectedState: 'hunger',
  },
  {
    id: 'demo-calm-purr',
    label: { en: '26Hz Deep Purr', fa: 'خرخر آرام ۲۶ هرتز' },
    species: 'cat',
    baseHz: 115,
    modHz: 1.4,
    energyNorm: 0.34,
    expectedState: 'calm-bond',
  },
  {
    id: 'demo-anxiety-whine',
    label: { en: 'High Anxiety Whine', fa: 'ناله اضطراب بالا' },
    species: 'dog',
    baseHz: 1240,
    modHz: 4.8,
    energyNorm: 0.58,
    expectedState: 'anxiety',
  },
  {
    id: 'demo-pain-yelp',
    label: { en: 'Sharp Distress / Pain Alert', fa: 'هشدار درد و ناراحتی' },
    species: 'dog',
    baseHz: 1760,
    modHz: 9.2,
    energyNorm: 0.88,
    expectedState: 'pain-alert',
  },
];

/**
 * Classifies live Web Audio FFT spectral features (centroid frequency, RMS energy,
 * modulation rate) into canine/feline emotional states and early distress alerts.
 */
export function classifyPetAudioSpectrum(
  centroidHz: number,
  energyNorm: number,
  modulationRateHz: number,
): AcousticClassification {
  const safeHz = Math.max(40, Math.round(centroidHz));
  const safeEnergy = Math.max(0.05, Math.min(1, energyNorm));
  const energyDb = Math.round(-48 + safeEnergy * 44);

  if (safeHz >= 1500 && safeEnergy >= 0.75) {
    return {
      state: 'pain-alert',
      label: { en: 'Acute Distress / Pain Alert', fa: 'هشدار درد یا ناراحتی حاد' },
      confidencePct: Math.min(97, Math.round(86 + safeEnergy * 11)),
      dominantHz: safeHz,
      energyDb,
      needsAlert: true,
      interpretation: {
        en: `High-pitched sharp spectral spike (${safeHz} Hz) with rapid vocal tremor often signals localized pain, paw injury, or sudden fear.`,
        fa: `جهش فرکانس بالا (${safeHz} هرتز) همراه با لرزش صوتی می‌تواند نشانه درد موضعی، آسیب پنجه یا ترس ناگهانی باشد.`,
      },
      action: {
        en: 'Gently inspect paws, ears, and gait without crowding; open AI Vet Triage if repeated.',
        fa: 'به‌آرامی پنجه، گوش و راه رفتن را بررسی کنید و در صورت تکرار تریاژ دامپزشکی را باز کنید.',
      },
    };
  }

  if (safeHz >= 1020) {
    return {
      state: 'anxiety',
      label: { en: 'Separation Anxiety / Restlessness', fa: 'اضطراب جدایی یا بی‌قراری' },
      confidencePct: Math.min(95, Math.round(82 + safeEnergy * 13)),
      dominantHz: safeHz,
      energyDb,
      needsAlert: true,
      interpretation: {
        en: `Sustained tonal band around ${safeHz} Hz matches vocal whining/yowling tied to stress or unmet decompression.`,
        fa: `باند فرکانسی پایدار حدود ${safeHz} هرتز با ناله اضطرابی و نیاز به آرام‌سازی همخوانی دارد.`,
      },
      action: {
        en: 'Lower ambient noise, offer a scent-enrichment mat, or play a low-frequency calming track via Neural Core.',
        fa: 'نویز محیط را کم کنید، تشک بویایی بدهید یا موسیقی آرام‌کننده را از هسته عصبی پخش کنید.',
      },
    };
  }

  if (safeHz >= 680 && modulationRateHz < 4) {
    return {
      state: 'hunger',
      label: { en: 'Food / Routine Request', fa: 'درخواست غذا یا آب تازه' },
      confidencePct: Math.min(94, Math.round(84 + safeEnergy * 10)),
      dominantHz: safeHz,
      energyDb,
      needsAlert: false,
      interpretation: {
        en: `Rising mid-high cadence (${safeHz} Hz) with steady cadence matches solicitation vocalization around feeding windows.`,
        fa: `الگوی صوتی میانی-بالا (${safeHz} هرتز) با ریتم یکنواخت نشانه درخواست غذا یا رسیدگی روزانه است.`,
      },
      action: {
        en: 'Check water bowl freshness and serve portioned meal in a slow-feeder bowl.',
        fa: 'تازگی آب را بررسی کرده و وعده غذایی را در ظرف آهسته‌خور سرو کنید.',
      },
    };
  }

  if (safeHz <= 240) {
    return {
      state: 'calm-bond',
      label: { en: 'Deep Calm & Social Bonding', fa: 'آرامش عمیق و صمیمیت' },
      confidencePct: 95,
      dominantHz: safeHz,
      energyDb,
      needsAlert: false,
      interpretation: {
        en: `Warm low-frequency harmonic resonance (${safeHz} Hz) aligns with restorative purring or relaxed sighing.`,
        fa: `رزونانس گرم فرکانس پایین (${safeHz} هرتز) نشانه خرخر آرامش‌بخش و حس امنیت کامل است.`,
      },
      action: {
        en: 'Maintain gentle lighting and calm presence — optimal parasympathetic rest state.',
        fa: 'نور ملایم و آرامش محیط را حفظ کنید — بهترین حالت استراحت و ریکاوری.',
      },
    };
  }

  return {
    state: 'playfulness',
    label: { en: 'Playful Engagement & High Energy', fa: 'هیجان بازی و انرژی مثبت' },
    confidencePct: Math.min(96, Math.round(85 + safeEnergy * 10)),
    dominantHz: safeHz,
    energyDb,
    needsAlert: false,
    interpretation: {
      en: `Rhythmic mid-band bursts (${safeHz} Hz, ${modulationRateHz.toFixed(1)} Hz pulse) match joyful play-solicitation acoustics.`,
      fa: `ضرباهنگ ریتمیک فرکانس میانی (${safeHz} هرتز) نشان‌دهنده دعوت به بازی و انرژی مثبت است.`,
    },
    action: {
      en: 'Great window for 8 minutes of structured tug, scent trail, or park social playdate.',
      fa: 'فرصت عالی برای ۸ دقیقه بازی هدایت‌شده یا قرار بازی پارک در رادار اجتماعی.',
    },
  };
}

export function evaluatePetPoseKeypoints(
  mode: 'relaxed' | 'playful' | 'guarded' | 'mobility-watch',
): PetPoseTelemetry {
  if (mode === 'mobility-watch') {
    return {
      earPitchDeg: -14,
      tailVectorDeg: -22,
      spineTensionPct: 74,
      mobilitySymmetryPct: 76,
      postureLabel: { en: 'Asymmetric Hind Stride · Early Joint Watch', fa: 'عدم تقارن گام عقبی · پایش اولیه مفصل' },
      alertFlag: {
        en: 'Vision tracker detected 24% weight-shift asymmetry on rear left limb and stiff lumbar arc — avoid high jumps and consult vet if gait lingers.',
        fa: 'ردیاب تصویری ۲۴٪ عدم تقارن وزن روی پای عقبی و انقباض کمر ثبت کرد — از پرش بلند جلوگیری کنید.',
      },
    };
  }
  if (mode === 'guarded') {
    return {
      earPitchDeg: -36,
      tailVectorDeg: -48,
      spineTensionPct: 82,
      mobilitySymmetryPct: 92,
      postureLabel: { en: 'Pinned Ears & Tucked Tail · High Stress', fa: 'گوش‌های خوابیده و دم جمع‌شده · استرس بالا' },
      alertFlag: {
        en: 'Acute stress posture tracked (ears -36°, tail tucked) — clear crowded space and provide an elevated/quiet retreat.',
        fa: 'وضعیت بدنی استرس حاد ثبت شد — فضای شلوغ را خلوت کرده و پناهگاه آرام فراهم کنید.',
      },
    };
  }
  if (mode === 'playful') {
    return {
      earPitchDeg: 32,
      tailVectorDeg: 54,
      spineTensionPct: 24,
      mobilitySymmetryPct: 98,
      postureLabel: { en: 'Forward Ears & Loose Play Bow', fa: 'گوش‌های رو به جلو و حالت بازی' },
      alertFlag: null,
    };
  }
  return {
    earPitchDeg: 12,
    tailVectorDeg: 18,
    spineTensionPct: 16,
    mobilitySymmetryPct: 97,
    postureLabel: { en: 'Balanced Spine & Soft Neutral Carriage', fa: 'ستون فقرات متعادل و آرامش کامل' },
    alertFlag: null,
  };
}

export interface PetProfile {
  id: string;
  name: string;
  breed: LocalizedText;
  species: 'dog' | 'cat';
  ageLabel: LocalizedText;
  energyLevel: 'high' | 'calm' | 'curious';
  moodPreset: LocalizedText;
  defaultTriggerId: string;
  defaultPoseMode: 'relaxed' | 'playful' | 'guarded' | 'mobility-watch';
  temperamentTags: string[];
  careFocus: LocalizedText;
}

export const PET_PROFILES: PetProfile[] = [
  {
    id: 'prof-milo',
    name: 'Milo',
    breed: { en: 'Golden Retriever', fa: 'گلدن رتریور' },
    species: 'dog',
    ageLabel: { en: '2 yrs · 29 kg', fa: '۲ ساله · ۲۹ کیلو' },
    energyLevel: 'high',
    moodPreset: { en: 'Playful & Social', fa: 'بازیگوش و اجتماعی' },
    defaultTriggerId: 'demo-play-bark',
    defaultPoseMode: 'playful',
    temperamentTags: ['Loose-Leash', 'Gentle Greeter', 'High Energy'],
    careFocus: {
      en: 'Prioritize afternoon scent-enrichment and shaded social playdates to balance high afternoon energy.',
      fa: 'بازی بویایی عصرگاهی و قرار بازی در سایه برای تخلیه انرژی عصرانه.',
    },
  },
  {
    id: 'prof-luna',
    name: 'Luna',
    breed: { en: 'British Shorthair', fa: 'بریتیش شورت‌هیر' },
    species: 'cat',
    ageLabel: { en: '3 yrs · 4.4 kg', fa: '۳ ساله · ۴.۴ کیلو' },
    energyLevel: 'calm',
    moodPreset: { en: 'Calm & Bonded', fa: 'آرام و صمیمی' },
    defaultTriggerId: 'demo-calm-purr',
    defaultPoseMode: 'relaxed',
    temperamentTags: ['Indoor Calm', 'Window Perch', 'Quiet Purr'],
    careFocus: {
      en: 'Keep water fountain refreshed and schedule short 6-minute wand-chase bursts before dinner.',
      fa: 'آب تازه فواره‌ای و بازی کوتاه ۶ دقیقه‌ای پیش از شام.',
    },
  },
  {
    id: 'prof-biscuit',
    name: 'Biscuit',
    breed: { en: 'Pembroke Corgi', fa: 'کورگی پمبروک' },
    species: 'dog',
    ageLabel: { en: '1.5 yrs · 11 kg', fa: '۱.۵ ساله · ۱۱ کیلو' },
    energyLevel: 'curious',
    moodPreset: { en: 'Alert & Vocal', fa: 'هوشیار و پرصدا' },
    defaultTriggerId: 'demo-anxiety-whine',
    defaultPoseMode: 'mobility-watch',
    temperamentTags: ['Smart Herder', 'Sensitive Back', 'Treat-Motivated'],
    careFocus: {
      en: 'Monitor lumbar alignment on stairs and pair decompression mats with low-frequency calming audio.',
      fa: 'پایش ستون فقرات روی پله‌ها و استفاده از تشک بویایی آرامش‌بخش.',
    },
  },
];

export interface PetRadarBlip {
  id: string;
  kind: 'playdate' | 'park' | 'vet';
  species?: 'dog' | 'cat' | 'all';
  temperament?: 'calm' | 'playful' | 'gentle';
  availability?: string;
  name: string;
  subtitle: LocalizedText;
  distanceKm: string;
  compatibilityPct?: number;
  radarPos: { angleDeg: number; radiusPct: number };
  verified: boolean;
  detail: LocalizedText;
}

export const PET_RADAR_BLIPS: PetRadarBlip[] = [
  {
    id: 'rad-milo',
    kind: 'playdate',
    species: 'dog',
    temperament: 'calm',
    availability: 'Today · 17:30',
    name: 'Milo · Golden Retriever',
    subtitle: { en: 'Calm greeter · 2 yrs', fa: 'آرام و اجتماعی · ۲ ساله' },
    distanceKm: '0.6 km',
    compatibilityPct: 96,
    radarPos: { angleDeg: 38, radiusPct: 44 },
    verified: true,
    detail: {
      en: 'Vaccinated, loose-leash trained, looking for twilight decompression walks at Cedar Meadow.',
      fa: 'واکسینه‌شده و آموزش‌دیده، آماده پیاده‌روی آرام عصرگاهی در پارک نزدیک.',
    },
  },
  {
    id: 'rad-koda',
    kind: 'playdate',
    species: 'dog',
    temperament: 'playful',
    availability: 'Today · 18:15',
    name: 'Koda · Australian Shepherd',
    subtitle: { en: 'Playful fetch partner · 1.5 yrs', fa: 'هم‌بازی پرانرژی · ۱.۵ ساله' },
    distanceKm: '0.8 km',
    compatibilityPct: 94,
    radarPos: { angleDeg: 96, radiusPct: 52 },
    verified: true,
    detail: {
      en: 'Loves structured agility sprints and gentle recall games on the fenced south lawn.',
      fa: 'عاشق بازی‌های سرعتی منظم و دویدن در چمن حصارکشی‌شده جنوبی.',
    },
  },
  {
    id: 'rad-nori',
    kind: 'playdate',
    species: 'cat',
    temperament: 'gentle',
    availability: 'Sat · 11:00',
    name: 'Nori · Russian Blue',
    subtitle: { en: 'Gentle indoor cat · Verified', fa: 'گربه آرام خانگی · تاییدشده' },
    distanceKm: '1.1 km',
    compatibilityPct: 92,
    radarPos: { angleDeg: 148, radiusPct: 62 },
    verified: true,
    detail: {
      en: 'Gentle indoor cat thriving in quiet apartments — open for calm supervised lounge visits.',
      fa: 'گربه آرام خانگی مناسب آپارتمان‌های دنج — آماده ملاقات آرام تحت نظارت.',
    },
  },
  {
    id: 'rad-mochi',
    kind: 'playdate',
    species: 'cat',
    temperament: 'calm',
    availability: 'Sun · 14:00',
    name: 'Mochi · Ragdoll Cat',
    subtitle: { en: 'Soft temperament · 2 yrs', fa: 'بسیار آرام و مهربان · ۲ ساله' },
    distanceKm: '1.4 km',
    compatibilityPct: 91,
    radarPos: { angleDeg: 192, radiusPct: 68 },
    verified: true,
    detail: {
      en: 'Carrier-trained and relaxed around other quiet indoor cats; loves sunbeam perch sessions.',
      fa: 'آرام و سازگار با گربه‌های خانگی دیگر؛ عاشق استراحت در نور آفتاب.',
    },
  },
  {
    id: 'rad-park',
    kind: 'park',
    species: 'all',
    availability: 'Open Now · Low Crowd',
    name: 'Cedar Off-Leash Meadow',
    subtitle: { en: 'Pet-Friendly · Low Crowd Now', fa: 'پارک حیوانات · اکنون خلوت' },
    distanceKm: '0.9 km',
    radarPos: { angleDeg: 235, radiusPct: 54 },
    verified: true,
    detail: {
      en: 'Fenced double-gate entry, fresh water fountains, shaded grass sniff zones, 4 dogs currently checked in.',
      fa: 'محوطه حصارکشی ایمن، آبخوری تازه و فضای سبز سایه‌دار — هم‌اکنون خلوت.',
    },
  },
  {
    id: 'rad-vet',
    kind: 'vet',
    species: 'all',
    availability: '24/7 Urgent Intake',
    name: 'Harbor 24/7 Vet Clinic',
    subtitle: { en: 'Emergency & Urgent Triage · Open', fa: 'کلینیک دامپزشکی شبانه‌روزی · باز' },
    distanceKm: '1.8 km',
    radarPos: { angleDeg: 312, radiusPct: 76 },
    verified: true,
    detail: {
      en: 'Direct 10-minute urgent intake, digital X-ray on site, accepts live AI Petros vocal/pose summary.',
      fa: 'پذیرش اورژانسی سریع، رادیولوژی دیجیتال و امکان ارسال خلاصه تحلیل صوتی/حرکتی پتروس.',
    },
  },
];

export function filterPetMatches(
  blips: PetRadarBlip[],
  kindFilter: 'all' | 'playdate' | 'park' | 'vet',
  temperamentFilter: 'all' | 'calm' | 'playful' | 'gentle' = 'all',
  speciesFilter: 'all' | 'dog' | 'cat' = 'all',
): PetRadarBlip[] {
  return blips.filter((b) => {
    if (kindFilter !== 'all' && b.kind !== kindFilter) return false;
    if (temperamentFilter !== 'all' && b.temperament !== temperamentFilter) return false;
    if (speciesFilter !== 'all' && b.species !== 'all' && b.species !== speciesFilter) return false;
    return true;
  });
}

export interface PetRoutineTask {
  id: string;
  time: string;
  title: LocalizedText;
  category: 'walk' | 'meal' | 'play' | 'care';
  completed: boolean;
}

export const INITIAL_PET_ROUTINE: PetRoutineTask[] = [
  {
    id: 'rt-morning-walk',
    time: '07:30',
    title: { en: 'Morning Decompression Sniff Walk (25 min)', fa: 'پیاده‌روی آرام صبحگاهی (۲۵ دقیقه)' },
    category: 'walk',
    completed: true,
  },
  {
    id: 'rt-breakfast',
    time: '08:15',
    title: { en: 'Slow-Feeder Breakfast & Fresh Water Refresh', fa: 'صبحانه در ظرف آهسته‌خور و تعویض آب تازه' },
    category: 'meal',
    completed: true,
  },
  {
    id: 'rt-enrichment',
    time: '13:30',
    title: { en: '10-Min Scent Mat / Puzzle Enrichment', fa: '۱۰ دقیقه بازی بویایی و فکری' },
    category: 'play',
    completed: false,
  },
  {
    id: 'rt-evening-walk',
    time: '18:00',
    title: { en: 'Cedar Meadow Social Playdate Window', fa: 'پنجره قرار بازی عصرگاهی در پارک' },
    category: 'walk',
    completed: false,
  },
  {
    id: 'rt-joint-check',
    time: '20:30',
    title: { en: 'Evening Paw, Coat & Calm Wind-Down Check', fa: 'بررسی پنجه، مو و آرام‌سازی شبانه' },
    category: 'care',
    completed: false,
  },
];

export function togglePetRoutineTask(tasks: PetRoutineTask[], id: string): PetRoutineTask[] {
  return tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
}

export function addPetRoutineTask(
  tasks: PetRoutineTask[],
  time: string,
  titleText: string,
  category: PetRoutineTask['category'],
): PetRoutineTask[] {
  const cleanTitle = titleText.trim();
  if (!cleanTitle) return tasks;
  const cleanTime = time.trim() || '16:00';
  const next: PetRoutineTask = {
    id: `rt-custom-${Date.now()}-${tasks.length}`,
    time: cleanTime,
    title: { en: cleanTitle, fa: cleanTitle },
    category,
    completed: false,
  };
  return [...tasks, next].sort((a, b) => a.time.localeCompare(b.time));
}

export function computeRoutineCompletionPct(tasks: PetRoutineTask[]): number {
  if (tasks.length === 0) return 0;
  const done = tasks.filter((t) => t.completed).length;
  return Math.round((done / tasks.length) * 100);
}

