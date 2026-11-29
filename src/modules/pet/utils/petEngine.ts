import type { LocalizedText } from '../../../types/api';

export type PetSpecies = 'dog' | 'cat';
export type VocalCue =
  | 'soft-whine'
  | 'sharp-bark-alert'
  | 'play-pant-chirp'
  | 'slow-purr-trill'
  | 'low-growl-hiss'
  | 'night-yowl';

export type PostureCue =
  | 'relaxed-tail-soft-eyes'
  | 'ears-back-tucked'
  | 'play-bow-bouncy'
  | 'pacing-door-stare'
  | 'hiding-loaf-tense';

export type RoutineShift = 'normal' | 'skipped-meal' | 'restless-night' | 'excess-licking';

export interface PetSignalInput {
  species: PetSpecies;
  vocalCue: VocalCue;
  postureCue: PostureCue;
  routineShift: RoutineShift;
}

export interface PetMoodDecodedResult {
  moodTitle: LocalizedText;
  confidencePct: number;
  stressLevel: 'calm' | 'elevated' | 'watch-closely';
  needSummary: LocalizedText;
  immediateAction: LocalizedText;
  earlyHealthNote: LocalizedText | null;
}

export interface PetCareGuide {
  id: string;
  species: 'both' | PetSpecies;
  pillar: 'training' | 'nutrition' | 'early-health';
  title: LocalizedText;
  summary: LocalizedText;
  steps: LocalizedText[];
  watchSignal: LocalizedText;
}

export interface PetProfileCard {
  id: string;
  name: string;
  species: PetSpecies;
  breed: string;
  ageLabel: string;
  city: string;
  intent: 'playdate' | 'adoption' | 'walking-buddy';
  temperament: LocalizedText;
  ownerOrShelter: string;
  requested?: boolean;
}

export interface PetCommunityPost {
  id: string;
  author: string;
  petName: string;
  tag: 'playdate' | 'care-tip' | 'behavior';
  text: LocalizedText;
  likes: number;
  likedByMe?: boolean;
}

export const VOCAL_CUES: Array<{ id: VocalCue; label: LocalizedText; species: 'both' | PetSpecies }> = [
  { id: 'play-pant-chirp', label: { en: 'Playful Pant / Excited Chirp', fa: 'نفس‌نفس بازیگوش یا چهچهه هیجانی' }, species: 'both' },
  { id: 'soft-whine', label: { en: 'Soft Whine / Seeking Mew', fa: 'ناله ملایم یا میوی توجه' }, species: 'both' },
  { id: 'sharp-bark-alert', label: { en: 'Short Repetitive Alert Bark', fa: 'پارس کوتاه و تکراری هشدار' }, species: 'dog' },
  { id: 'slow-purr-trill', label: { en: 'Steady Purr / Greeting Trill', fa: 'خرخر آرام یا صدای خوشامدگویی' }, species: 'cat' },
  { id: 'low-growl-hiss', label: { en: 'Low Defensive Growl / Hiss', fa: 'غرش بم یا هیس تدافعی' }, species: 'both' },
  { id: 'night-yowl', label: { en: 'Restless Night Vocalizing', fa: 'صدادادن مکرر نیمه‌شب' }, species: 'both' },
];

export const POSTURE_CUES: Array<{ id: PostureCue; label: LocalizedText }> = [
  { id: 'relaxed-tail-soft-eyes', label: { en: 'Soft Blink / Loose Wag', fa: 'پلک‌زدن آرام / دم شل' } },
  { id: 'play-bow-bouncy', label: { en: 'Play Bow / Forward Ears', fa: 'خم بازی / گوش‌های رو به جلو' } },
  { id: 'pacing-door-stare', label: { en: 'Pacing / Door Fixation', fa: 'راه‌رفتن مکرر / خیره‌شدن به در' } },
  { id: 'ears-back-tucked', label: { en: 'Ears Flattened / Tucked Tail', fa: 'گوش‌های خوابیده / دم جمع‌شده' } },
  { id: 'hiding-loaf-tense', label: { en: 'Hiding / Rigid Crouched Loaf', fa: 'پنهان‌شدن / بدن منقبض' } },
];

export const ROUTINE_SHIFTS: Array<{ id: RoutineShift; label: LocalizedText }> = [
  { id: 'normal', label: { en: 'Appetite & Sleep Normal', fa: 'اشتها و خواب عادی' } },
  { id: 'skipped-meal', label: { en: 'Skipped Last Meal', fa: 'نخوردن وعده اخیر' } },
  { id: 'restless-night', label: { en: 'Restless 2+ Nights', fa: 'بی‌قراری بیش از ۲ شب' } },
  { id: 'excess-licking', label: { en: 'Repetitive Paw/Fur Licking', fa: 'لیس‌زدن مکرر پنجه یا مو' } },
];

export function decodePetSignal(input: PetSignalInput): PetMoodDecodedResult {
  const isDefensiveOrHiding =
    input.vocalCue === 'low-growl-hiss' ||
    input.postureCue === 'ears-back-tucked' ||
    input.postureCue === 'hiding-loaf-tense';

  const hasRoutineShift = input.routineShift !== 'normal';

  if (isDefensiveOrHiding) {
    return {
      moodTitle: {
        en: hasRoutineShift ? 'Overstimulated · Possible Discomfort' : 'Guarded & Seeking Safe Space',
        fa: hasRoutineShift ? 'تحت فشار حسی · احتمال ناراحتی جسمی' : 'محتاط و نیازمند فضای امن',
      },
      confidencePct: hasRoutineShift ? 93 : 89,
      stressLevel: hasRoutineShift ? 'watch-closely' : 'elevated',
      needSummary: {
        en: `Defensive ${input.species} cues combined with tense posture signal boundary overwhelm or localized discomfort rather than disobedience.`,
        fa: `نشانه‌های تدافعی همراه با انقباض بدن نشان‌دهنده فشار محیطی یا ناراحتی است و نشانه لجبازی نیست.`,
      },
      immediateAction: {
        en: 'Lower room noise, avoid direct eye contact or forced petting, and offer an elevated quiet perch or dim crate with fresh water.',
        fa: 'صدای محیط را کم کنید، تماس چشمی مستقیم را بردارید و یک گوشه آرام و کم‌نور با آب تازه فراهم کنید.',
      },
      earlyHealthNote: hasRoutineShift
        ? {
            en: 'Early Behavioral Health Flag: Defensive cues paired with a routine shift (appetite, sleep, or licking) can be an early sign of dental, GI, or joint discomfort — schedule a quick vet wellness check if it persists 24h.',
            fa: 'هشدار زودهنگام سلامت رفتاری: ترکیب رفتار تدافعی با تغییر اشتها یا خواب می‌تواند نشانه اولیه درد دندان یا گوارش باشد؛ در صورت تداوم ۲۴ ساعته با دامپزشک مشورت کنید.',
          }
        : null,
    };
  }

  if (
    input.vocalCue === 'soft-whine' ||
    input.vocalCue === 'night-yowl' ||
    input.postureCue === 'pacing-door-stare'
  ) {
    return {
      moodTitle: {
        en: 'Unmet Enrichment or Separation Restlessness',
        fa: 'نیاز به تخلیه انرژی یا بی‌قراری جدایی',
      },
      confidencePct: 87,
      stressLevel: hasRoutineShift ? 'watch-closely' : 'elevated',
      needSummary: {
        en: 'Pacing and persistent vocalizing usually point to pent-up mental energy, schedule anticipation, or mild separation anxiety.',
        fa: 'راه‌رفتن مکرر و صدادادن معمولاً ناشی از انرژی ذهنی تخلیه‌نشده یا اضطراب خفیف جدایی است.',
      },
      immediateAction: {
        en: 'Run a 10-minute scent-work or puzzle feeder session instead of rapid fetch to engage calm sniffing and drop cortisol.',
        fa: 'یک بازی ۱۰ دقیقه‌ای بویایی یا ظرف غذای معمایی انجام دهید تا با تمرکز آرام، استرس کاهش یابد.',
      },
      earlyHealthNote: hasRoutineShift
        ? {
            en: 'Routine shift spotted alongside restlessness — log hydration and litter/bathroom frequency over the next 48 hours.',
            fa: 'تغییر روتین همزمان با بی‌قراری ثبت شده است — میزان آب مصرفی و الگوی دستشویی را طی ۴۸ ساعت ثبت کنید.',
          }
        : null,
    };
  }

  return {
    moodTitle: {
      en: 'Content, Social & Ready for Bonding',
      fa: 'آرام، اجتماعی و آماده بازی و تعامل',
    },
    confidencePct: 94,
    stressLevel: hasRoutineShift ? 'elevated' : 'calm',
    needSummary: {
      en: 'Soft facial muscles and open vocalization indicate high trust and positive social curiosity.',
      fa: 'چهره آرام و صدای خوشامدگویی نشان‌دهنده اعتماد بالا و کنجکاوی مثبت اجتماعی است.',
    },
    immediateAction: {
      en: 'Ideal window for 5 minutes of positive-reinforcement trick shaping or a calm neighborhood sniff walk.',
      fa: 'بهترین زمان برای ۵ دقیقه تمرین تشویقی جدید یا پیاده‌روی آرام در محیط است.',
    },
    earlyHealthNote: hasRoutineShift
      ? {
          en: 'Mood looks relaxed today, but keep an eye on the noted routine change (meal/licking) at the next feeding window.',
          fa: 'حال روحی امروز آرام است، اما تغییر روتین ثبت‌شده را در وعده بعدی زیر نظر بگیرید.',
        }
      : null,
  };
}

export const PET_CARE_GUIDES: PetCareGuide[] = [
  {
    id: 'guide-scent',
    species: 'dog',
    pillar: 'training',
    title: { en: '10-Minute Decompression Scent Walk', fa: 'پیاده‌روی ۱۰ دقیقه‌ای آرام‌سازی بویایی' },
    summary: {
      en: 'Structured sniffing lowers canine heart rate faster than high-speed fetch and prevents evening zoomies.',
      fa: 'بوکشیدن آزادانه ضربان قلب سگ را سریع‌تر از دویدن شدید آرام می‌کند و بی‌قراری شبانه را کاهش می‌دهد.',
    },
    steps: [
      { en: 'Use a 3-meter loose leash so your dog chooses sniffing pace without neck tension.', fa: 'از قلاده آزاد ۳ متری استفاده کنید تا بدون کشش گردن بوکشی کند.' },
      { en: 'Pause 20 seconds at every natural scent stop before cueing a calm “let’s go”.', fa: 'در هر نقطه بویایی ۲۰ ثانیه مکث کنید و سپس آرام حرکت کنید.' },
    ],
    watchSignal: { en: 'Early escalation cue: frantic panting when cool or lip-licking indoors.', fa: 'نشانه اولیه استرس: نفس‌نفس شدید در هوای خنک یا لیس‌زدن مکرر لب.' },
  },
  {
    id: 'guide-feline-vertical',
    species: 'cat',
    pillar: 'early-health',
    title: { en: 'Feline Twilight Hunt-Eat-Groom Loop', fa: 'چرخه شکار، غذا و خواب شبانه گربه' },
    summary: {
      en: 'Eliminates 3 AM yowling by aligning wand-toy hunting right before the final evening meal.',
      fa: 'با هماهنگ‌کردن بازی شکار پیش از وعده شام، صدادادن ۳ بامداد را برطرف می‌کند.',
    },
    steps: [
      { en: 'Play 8 minutes with a feather wand simulating stalk → chase → catch.', fa: '۸ دقیقه بازی تعقیب و شکار کنترل‌شده پیش از شام انجام دهید.' },
      { en: 'Serve moisture-rich dinner immediately after the final “catch” to trigger sleep.', fa: 'بلافاصله پس از آخرین شکار، وعده شام مرطوب را سرو کنید.' },
    ],
    watchSignal: { en: 'Early health shift: sudden hiding under beds or litter-box avoidance >24h.', fa: 'نشانه هشدار اولیه: پنهان‌شدن ناگهانی زیر تخت یا تغییر عادت خاک بیش از ۲۴ ساعت.' },
  },
  {
    id: 'guide-hydration',
    species: 'both',
    pillar: 'nutrition',
    title: { en: 'Micro-Hydration & Gut Routine Check', fa: 'تغذیه متعادل و پایش آب‌رسانی روزانه' },
    summary: {
      en: 'Simple daily checks catch mild dehydration and food sensitivity days before digestive flare-ups.',
      fa: 'بررسی ساده روزانه کم‌آبی و حساسیت غذایی را پیش از مشکلات گوارشی شناسایی می‌کند.',
    },
    steps: [
      { en: 'Place ceramic or stainless water bowls away from food dishes to double voluntary drinking.', fa: 'ظرف آب سرامیکی را با فاصله از ظرف غذا قرار دهید تا نوشیدن آب بیشتر شود.' },
      { en: 'Transition any new kibble or wet recipe gradually over 7 days (25% increments).', fa: 'تغییر غذای جدید را طی ۷ روز و به‌تدریج انجام دهید.' },
    ],
    watchSignal: { en: 'Watch for skipped meals 2x in a row or repetitive paw chewing after eating.', fa: 'نخوردن دو وعده پیاپی یا جویدن مکرر پنجه پس از غذا را ثبت کنید.' },
  },
];

export const PET_MATCH_PROFILES: PetProfileCard[] = [
  {
    id: 'pet-m1',
    name: 'Milo',
    species: 'dog',
    breed: 'Golden Retriever',
    ageLabel: '2 yrs',
    city: 'North Park',
    intent: 'playdate',
    temperament: { en: 'Gentle greeter · loves twilight park walks & calm water fetch', fa: 'آرام و مهربان · عاشق پیاده‌روی عصرگاهی در پارک' },
    ownerOrShelter: 'Hosted by Nima',
  },
  {
    id: 'pet-m2',
    name: 'Nori',
    species: 'cat',
    breed: 'Russian Blue',
    ageLabel: '1.5 yrs',
    city: 'Westside Loft',
    intent: 'adoption',
    temperament: { en: 'Quiet window-watcher · litter trained, thrives in calm single-pet homes', fa: 'آرام و کنجکاو · آموزش‌دیده و مناسب خانه‌های آرام' },
    ownerOrShelter: 'Verified Rescue · Harbor Paws',
  },
  {
    id: 'pet-m3',
    name: 'Koda',
    species: 'dog',
    breed: 'Shiba Inu',
    ageLabel: '3 yrs',
    city: 'Cedar Trail',
    intent: 'walking-buddy',
    temperament: { en: 'Independent trail sniffer · great parallel walking partner on leash', fa: 'مستقل و منظم · هم‌قدم عالی برای پیاده‌روی موازی' },
    ownerOrShelter: 'Hosted by Sara',
  },
];

export const INITIAL_PET_COMMUNITY: PetCommunityPost[] = [
  {
    id: 'pc-1',
    author: 'Elena',
    petName: 'Biscuit (Corgi)',
    tag: 'behavior',
    text: {
      en: 'Switching our 7 PM fetch to a 10-minute snuffle mat completely stopped evening door barking within four days.',
      fa: 'جایگزینی بازی توپ عصر با تشک بویایی ۱۰ دقیقه‌ای ظرف ۴ روز پارس شبانه را کامل برطرف کرد.',
    },
    likes: 19,
  },
  {
    id: 'pc-2',
    author: 'Kian',
    petName: 'Luna (Tabby)',
    tag: 'care-tip',
    text: {
      en: 'Moving Luna’s water fountain 2 meters away from her food bowl doubled her water intake this week.',
      fa: 'فاصله دادن ظرف آب از ظرف غذا باعث شد مصرف آب لونا این هفته دو برابر شود.',
    },
    likes: 27,
  },
];
