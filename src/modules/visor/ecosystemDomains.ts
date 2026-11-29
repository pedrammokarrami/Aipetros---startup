export type EcosystemDomain = 'video' | 'music' | 'medical' | 'pet' | 'travel';
export type VisorLanguage = 'en' | 'fa';
export type TimeWindowHours = 24 | 48 | 72;
export type DepartmentId = 'planner' | 'dev' | 'design' | 'growth' | 'qa';
export type BottomOverlayTab = 'chat' | 'preview' | 'artifacts';

export interface BilingualText {
  en: string;
  fa: string;
}

export interface CoordinatesPct {
  x: number;
  y: number;
}

export interface DomainNavMeta {
  id: EcosystemDomain;
  label: BilingualText;
  accentHex: string;
  auroraGradient: string;
}

export interface CinemaSceneNode {
  id: string;
  filmTitle: BilingualText;
  sceneLocation: BilingualText;
  shortPinLabel: BilingualText;
  durationQuality: string;
  watchStatus: BilingualText;
  synopsis: BilingualText;
  viewersSynced: number;
  pos: CoordinatesPct;
  tone: 'amber' | 'cobalt';
  stillImage: string;
}

export interface TravelItineraryStop {
  time: string;
  title: BilingualText;
  detail: BilingualText;
}

export interface TravelDealPin {
  id: string;
  destination: BilingualText;
  shortPinLabel: BilingualText;
  region: BilingualText;
  routeSummary: BilingualText;
  baseCostUsd: number;
  baseTransitHours: number;
  basePos: CoordinatesPct;
  pos: CoordinatesPct;
  energyTone: 'gold' | 'cobalt';
  highlight: BilingualText;
  itinerary: TravelItineraryStop[];
}

export interface TravelDealMetrics {
  costUsd: number;
  windowHours: TimeWindowHours;
  costDurationText: string;
  transitHours: number;
  reachable: boolean;
  displacementPct: number;
}

export interface MusicTrackSession {
  id: string;
  title: BilingualText;
  artist: BilingualText;
  cityTag: BilingualText;
  bpm: number;
  musicalKey: string;
  durationSec: number;
  moodHex: string;
  notes: BilingualText;
  orbitPos: CoordinatesPct;
}

export type TriageUrgency = 'self-care' | 'clinician' | 'urgent';

export interface MedicalSymptomOption {
  id: string;
  label: BilingualText;
  region: BilingualText;
  redFlag?: boolean;
}

export interface MedicationOption {
  id: string;
  name: string;
  category: BilingualText;
}

export interface TriageEvaluation {
  urgency: TriageUrgency;
  headline: BilingualText;
  nextStep: BilingualText;
  interactionWarning: BilingualText | null;
}

export interface PetCompanionProfile {
  id: 'luna' | 'milo';
  name: BilingualText;
  breed: BilingualText;
  stateLabel: BilingualText;
  calmScore: number;
  heartRateBpm: number;
  acousticHz: number;
  mealsLogged: number;
  waterCups: number;
  playMinutes: number;
  recentLogs: BilingualText[];
}

export interface BuildDepartmentNode {
  id: DepartmentId;
  label: BilingualText;
  glowHex: string;
  progress: number;
  activeMilestone: BilingualText;
}

export interface EcosystemArtifact {
  id: string;
  domain: EcosystemDomain | 'ecosystem';
  title: BilingualText;
  metric: string;
  subtitle: BilingualText;
}

export const ATLAS_ORIGIN_COORDS: CoordinatesPct = { x: 43, y: 27 };

export const DOMAIN_NAV_ITEMS: DomainNavMeta[] = [
  {
    id: 'video',
    label: { en: 'Video', fa: 'ویدیو' },
    accentHex: '#F5B841',
    auroraGradient:
      'radial-gradient(ellipse 100% 88% at 50% 56%, rgba(245,184,65,0.52), rgba(59,130,246,0.34) 55%, transparent 90%)',
  },
  {
    id: 'music',
    label: { en: 'Music', fa: 'موزیک' },
    accentHex: '#C084FC',
    auroraGradient:
      'radial-gradient(ellipse 100% 88% at 50% 56%, rgba(192,132,252,0.52), rgba(56,189,248,0.34) 55%, transparent 90%)',
  },
  {
    id: 'medical',
    label: { en: 'Medical', fa: 'پزشکی' },
    accentHex: '#34D399',
    auroraGradient:
      'radial-gradient(ellipse 100% 88% at 50% 56%, rgba(52,211,153,0.52), rgba(56,189,248,0.34) 55%, transparent 90%)',
  },
  {
    id: 'pet',
    label: { en: 'Pet', fa: 'پت' },
    accentHex: '#FB923C',
    auroraGradient:
      'radial-gradient(ellipse 100% 88% at 50% 56%, rgba(251,146,60,0.52), rgba(229,193,108,0.34) 55%, transparent 90%)',
  },
  {
    id: 'travel',
    label: { en: 'Travel', fa: 'سفر' },
    accentHex: '#2DD4BF',
    auroraGradient:
      'radial-gradient(ellipse 105% 90% at 50% 58%, rgba(45,212,191,0.56), rgba(59,130,246,0.4) 48%, rgba(229,193,108,0.24) 76%, transparent 94%)',
  },
];

/**
 * Domain #1: Video — Global Film Location Atlas & Watch Parties
 * Strictly video-relevant metadata only (zero travel pricing or flight tags).
 */
export const VIDEO_SCENES: CinemaSceneNode[] = [
  {
    id: 'lake-como',
    filmTitle: { en: 'Casino Royale', fa: 'کازینو رویال' },
    sceneLocation: {
      en: 'Lake Como · Villa del Balbianello',
      fa: 'دریاچه کومو · ویلا دِل بالبیانلو',
    },
    shortPinLabel: { en: 'Lake Como', fa: 'دریاچه کومو' },
    durationQuality: '01:42 · 4K HDR',
    watchStatus: {
      en: 'Synced Watch Visor Room Ready',
      fa: 'اتاق تماشای همگام آماده است',
    },
    synopsis: {
      en: 'Blue-hour lakeside recovery terrace sequence with frame-accurate director breakdown.',
      fa: 'سکانس ساعت آبی تراس دریاچه همراه با تحلیل قاب‌به‌قاب کارگردان.',
    },
    viewersSynced: 14,
    pos: { x: 46, y: 34 },
    tone: 'amber',
    stillImage: '/src/assets/images/cinema_alpine_vista_1795792226781.jpg',
  },
  {
    id: 'lisbon-nocturne',
    filmTitle: { en: 'Night Train to Lisbon', fa: 'قطار شبانه لیسبون' },
    sceneLocation: {
      en: 'Lisbon · Alfama Cobblestone Descent',
      fa: 'لیسبون · کوچه‌های سنگ‌فرش الفاما',
    },
    shortPinLabel: { en: 'Lisbon Nocturne', fa: 'شبانه لیسبون' },
    durationQuality: '02:18 · 35mm IMAX',
    watchStatus: {
      en: 'Synced Watch Visor Room Ready',
      fa: 'اتاق تماشای همگام آماده است',
    },
    synopsis: {
      en: 'Sodium-lamp rain tracking shot through old tram tracks with isolated dialogue stem.',
      fa: 'برداشت پیوسته زیر باران در مسیر تراموا با لایه دیالوگ جداشده.',
    },
    viewersSynced: 9,
    pos: { x: 16, y: 50 },
    tone: 'cobalt',
    stillImage: '/src/assets/images/cinema_noir_still_1795792225119.jpg',
  },
  {
    id: 'aegean-horizon',
    filmTitle: { en: 'Before Midnight', fa: 'پیش از نیمه‌شب' },
    sceneLocation: {
      en: 'Peloponnese · Kardamyli Sunset Terrace',
      fa: 'پلوپونز · تراس غروب کاردامیلی',
    },
    shortPinLabel: { en: 'Aegean Horizon', fa: 'افق اژه' },
    durationQuality: '01:54 · Dolby Atmos',
    watchStatus: {
      en: 'Synced Watch Visor Room Ready',
      fa: 'اتاق تماشای همگام آماده است',
    },
    synopsis: {
      en: 'Unbroken 13-minute golden-hour walking take with Mediterranean coastal sound design.',
      fa: 'سکانس پیوسته ۱۳ دقیقه‌ای ساعت طلایی با طراحی صدای ساحلی.',
    },
    viewersSynced: 11,
    pos: { x: 75, y: 55 },
    tone: 'amber',
    stillImage: '/src/assets/images/cinema_tokyo_rain_1795792226372.jpg',
  },
  {
    id: 'bosphorus-chase',
    filmTitle: { en: 'Skyfall', fa: 'اسکای‌فال' },
    sceneLocation: {
      en: 'Istanbul · Grand Bazaar Rooftops',
      fa: 'استانبول · بام‌های بازار بزرگ',
    },
    shortPinLabel: { en: 'Istanbul Roofs', fa: 'بام‌های استانبول' },
    durationQuality: '02:06 · 4K HDR',
    watchStatus: {
      en: 'Synced Watch Visor Room Ready',
      fa: 'اتاق تماشای همگام آماده است',
    },
    synopsis: {
      en: 'High-shutter rooftop kinetic sequence synced with multi-angle stunt camera notes.',
      fa: 'سکانس تعقیب روی بام‌های تاریخی همراه با یادداشت‌های چنددوربینه.',
    },
    viewersSynced: 19,
    pos: { x: 82, y: 39 },
    tone: 'cobalt',
    stillImage: '/src/assets/images/cinema_noir_still_1795792225119.jpg',
  },
];

/**
 * Domain #2: Travel — Live Micro-Trip Deal Radar
 * Strictly travel-relevant deals, pricing, and itineraries (zero film/cinema tags).
 */
export const INITIAL_TRAVEL_DEALS: TravelDealPin[] = [
  {
    id: 'liguria-rail',
    destination: { en: 'Liguria Coast Rail', fa: 'قطار ساحلی لیگوریا' },
    shortPinLabel: { en: 'Liguria Coast Rail', fa: 'لیگوریا' },
    region: { en: 'Italian Riviera', fa: 'ساحل ایتالیا' },
    routeSummary: { en: 'Coastal Express Rail + Cliff Loft', fa: 'قطار سریع ساحلی + اقامت صخره‌ای' },
    baseCostUsd: 320,
    baseTransitHours: 1.8,
    basePos: { x: 46, y: 37 },
    pos: { x: 46, y: 37 },
    energyTone: 'cobalt',
    highlight: {
      en: 'Direct scenic rail fare, sea-view studio, and Cinque Terre evening pass.',
      fa: 'بلیت مستقیم قطار ساحلی، استودیو رو به دریا و گذرنامه عصرگاهی.',
    },
    itinerary: [
      {
        time: '09:15',
        title: { en: 'Coastal Express Departure', fa: 'حرکت قطار سریع ساحلی' },
        detail: { en: 'Reserved panoramic window seat from Origin rail hub', fa: 'صندلی پنجره‌دار رزروشده از ایستگاه مبدأ' },
      },
      {
        time: '11:10',
        title: { en: 'Keyless Cliffside Check-In', fa: 'ورود بدون کلید به اقامتگاه' },
        detail: { en: 'Drop luggage and walk 42 stone steps to hidden cove', fa: 'تحویل چمدان و دسترسی مستقیم به خلیج خلوت' },
      },
      {
        time: '18:30',
        title: { en: 'Harbor Focal Dinner', fa: 'شام ساحلی بندرگاه' },
        detail: { en: 'Local pesto trofie terrace table held automatically', fa: 'میز تراس با منوی محلی از پیش رزروشده' },
      },
    ],
  },
  {
    id: 'aegean-horizon',
    destination: { en: 'Aegean Horizon', fa: 'افق اژه' },
    shortPinLabel: { en: 'Aegean Horizon', fa: 'افق اژه' },
    region: { en: 'Cyclades Caldera', fa: 'کالدرای اژه' },
    routeSummary: { en: 'Twilight Flight + Caldera Suite', fa: 'پرواز عصرگاهی + سوئیت کالدرا' },
    baseCostUsd: 268,
    baseTransitHours: 2.5,
    basePos: { x: 76, y: 58 },
    pos: { x: 76, y: 58 },
    energyTone: 'gold',
    highlight: {
      en: 'Non-stop evening hop with port transfer and Pyrgos terrace breakfast.',
      fa: 'پرواز مستقیم شبانگاهی همراه با ترانسفر و صبحانه تراس پیرگوس.',
    },
    itinerary: [
      {
        time: '16:20',
        title: { en: 'Evening Aegean Departure', fa: 'پرواز عصرگاهی اژه' },
        detail: { en: 'Priority cabin carry-on fare included', fa: 'شامل چمدان کابین و سوار شدن سریع' },
      },
      {
        time: '19:05',
        title: { en: 'Volcanic Rim Check-In', fa: 'اقامت روی لبه آتشفشانی' },
        detail: { en: 'Private terrace facing Aegean dusk', fa: 'تراس خصوصی رو به غروب دریای اژه' },
      },
    ],
  },
  {
    id: 'lisbon-wing',
    destination: { en: 'Lisbon Atlantic Escape', fa: 'سفر اطلس لیسبون' },
    shortPinLabel: { en: 'Lisbon', fa: 'لیسبون' },
    region: { en: 'Atlantic Iberia', fa: 'ساحل اطلس' },
    routeSummary: { en: 'Direct Evening Wing + Alfama Stay', fa: 'پرواز مستقیم + اقامت الفاما' },
    baseCostUsd: 276,
    baseTransitHours: 2.3,
    basePos: { x: 15, y: 51 },
    pos: { x: 15, y: 51 },
    energyTone: 'gold',
    highlight: {
      en: 'Low-fare roundtrip flight, 48H tram card, and boutique guesthouse.',
      fa: 'پرواز رفت‌وبرگشت اقتصادی، کارت ۴۸ ساعته تراموا و بوتیک‌هتل.',
    },
    itinerary: [
      {
        time: '14:10',
        title: { en: 'Direct Flight Arrival', fa: 'ورود پرواز مستقیم' },
        detail: { en: '20-minute metro link straight to Baixa', fa: 'دسترسی ۲۰ دقیقه‌ای مترو به مرکز شهر' },
      },
      {
        time: '18:00',
        title: { en: 'Miradouro Sunset Walk', fa: 'پیاده‌روی غروب میرادورو' },
        detail: { en: 'Tram 28 ridge pass and warm custard bakery stop', fa: 'مسیر خط ۲۸ و کافه سنتی محلی' },
      },
    ],
  },
  {
    id: 'istanbul-strait',
    destination: { en: 'Istanbul Bosphorus Pass', fa: 'گذرنامه بسفر استانبول' },
    shortPinLabel: { en: 'Istanbul', fa: 'استانبول' },
    region: { en: 'Bosphorus Strait', fa: 'تنگه بسفر' },
    routeSummary: { en: 'Smart Air + Ferry + Karaköy Room', fa: 'پرواز هوشمند + کشتی + اقامت کاراکوی' },
    baseCostUsd: 194,
    baseTransitHours: 2.1,
    basePos: { x: 83, y: 40 },
    pos: { x: 83, y: 40 },
    energyTone: 'cobalt',
    highlight: {
      en: 'Instant Bosphorus ferry pass and waterfront boutique loft.',
      fa: 'کارت فوری کشتی بسفر همراه با اقامتگاه مدرن ساحلی.',
    },
    itinerary: [
      {
        time: '12:30',
        title: { en: 'Karaköy Harbor Arrival', fa: 'ورود به اسکله کاراکوی' },
        detail: { en: 'Express shuttle and waterfront check-in', fa: 'شاتل سریع و تحویل اتاق ساحلی' },
      },
      {
        time: '18:30',
        title: { en: 'Kadıköy Twilight Ferry', fa: 'کشتی غروب کادیکوی' },
        detail: { en: 'Upper-deck tea service crossing the strait', fa: 'عبور از تنگه بسفر در عرشه بالایی' },
      },
    ],
  },
];

/**
 * Domain #3: Music — Interactive Vinyl & Sonic Listening Map
 */
export const MUSIC_SESSIONS: MusicTrackSession[] = [
  {
    id: 'velvet-pulse',
    title: { en: 'Velvet Pulse (Side A)', fa: 'نبض مخملی (روی اول)' },
    artist: { en: 'Nadia K. · Analog Quartet', fa: 'نادیا ک. · کوارتت آنالوگ' },
    cityTag: { en: 'Berlin Tape Vault', fa: 'آرشیو نوار برلین' },
    bpm: 118,
    musicalKey: 'F minor',
    durationSec: 254,
    moodHex: '#C084FC',
    notes: {
      en: 'Quarter-inch tape master with warm Juno-106 nocturnal chords.',
      fa: 'مستر نوار آنالوگ با آکوردهای گرم و شبانه.',
    },
    orbitPos: { x: 24, y: 34 },
  },
  {
    id: 'bosphorus-drift',
    title: { en: 'Bosphorus Drift · 432Hz', fa: 'نسیم بسفر · ۴۳۲ هرتز' },
    artist: { en: 'Sami Orhan Ensemble', fa: 'آنسامبل سامی اورهان' },
    cityTag: { en: 'Istanbul Night Deck', fa: 'عرشه شبانه استانبول' },
    bpm: 96,
    musicalKey: 'D minor',
    durationSec: 298,
    moodHex: '#38BDF8',
    notes: {
      en: 'Deep oud harmonics layered over calm sub-bass ocean drift.',
      fa: 'هارمونیک عود روی لایه ساب‌بیس آرامش‌بخش.',
    },
    orbitPos: { x: 76, y: 30 },
  },
  {
    id: 'amber-tide',
    title: { en: 'Amber Tide Dub', fa: 'موج کهربایی داب' },
    artist: { en: 'Lucca & The Wire', fa: 'لوکا و دِ وایر' },
    cityTag: { en: 'Naples Vinyl Loft', fa: 'استودیو وینیل ناپل' },
    bpm: 108,
    musicalKey: 'A minor',
    durationSec: 226,
    moodHex: '#E5C16C',
    notes: {
      en: 'Direct-to-disc 180g vinyl pressing with live spring reverb.',
      fa: 'ضبط مستقیم روی وینیل ۱۸۰ گرمی با ریورب فنری زنده.',
    },
    orbitPos: { x: 72, y: 66 },
  },
];

/**
 * Domain #4: Medical — Symptom Triage & Medication Safety
 */
export const MEDICAL_SYMPTOMS: MedicalSymptomOption[] = [
  {
    id: 'headache',
    label: { en: 'Headache / Tension', fa: 'سردرد یا تنش عصبی' },
    region: { en: 'Head', fa: 'سر' },
  },
  {
    id: 'fatigue',
    label: { en: 'Fatigue / Poor Sleep', fa: 'خستگی و کم‌خوابی' },
    region: { en: 'Systemic', fa: 'عمومی' },
  },
  {
    id: 'fever',
    label: { en: 'Fever / Chills', fa: 'تب و لرز' },
    region: { en: 'Immune', fa: 'ایمنی' },
  },
  {
    id: 'cough',
    label: { en: 'Dry Cough / Throat', fa: 'سرفه خشک و گلو' },
    region: { en: 'Respiratory', fa: 'تنفسی' },
  },
  {
    id: 'digestive',
    label: { en: 'Stomach Discomfort', fa: 'ناراحتی معده' },
    region: { en: 'Digestive', fa: 'گوارشی' },
  },
  {
    id: 'chest',
    label: { en: 'Chest Tightness / SOB', fa: 'تنگی قفسه سینه' },
    region: { en: 'Cardiopulmonary', fa: 'قلبی-تنفسی' },
    redFlag: true,
  },
];

export const MEDICAL_MEDICATIONS: MedicationOption[] = [
  { id: 'ibuprofen', name: 'Ibuprofen 400mg', category: { en: 'NSAID', fa: 'ضدالتهاب' } },
  { id: 'warfarin', name: 'Warfarin / Anticoagulant', category: { en: 'Blood Thinner', fa: 'رقیق‌کننده خون' } },
  { id: 'acetaminophen', name: 'Acetaminophen 500mg', category: { en: 'Analgesic', fa: 'مسکن' } },
  { id: 'cetirizine', name: 'Cetirizine 10mg', category: { en: 'Antihistamine', fa: 'آنتی‌هیستامین' } },
];

/**
 * Domain #5: Pet — Live Behavior Monitor
 */
export const INITIAL_PET_PROFILES: PetCompanionProfile[] = [
  {
    id: 'luna',
    name: { en: 'Luna', fa: 'لونا' },
    breed: { en: 'British Shorthair · 3y', fa: 'بریتیش شورت‌هیر · ۳ ساله' },
    stateLabel: { en: 'Calm Rest · Purr Resonance', fa: 'استراحت آرام · رزونانس خرخر' },
    calmScore: 94,
    heartRateBpm: 128,
    acousticHz: 115,
    mealsLogged: 2,
    waterCups: 3,
    playMinutes: 25,
    recentLogs: [
      { en: '12:15 · Sunbeam window nap (deep calm)', fa: '۱۲:۱۵ · چرت آرام کنار پنجره آفتابی' },
      { en: '10:40 · Hydration fountain visit', fa: '۱۰:۴۰ · نوشیدن آب تازه از آبخوری' },
    ],
  },
  {
    id: 'milo',
    name: { en: 'Milo', fa: 'مایلو' },
    breed: { en: 'Golden Retriever · 4y', fa: 'گلدن رتریور · ۴ ساله' },
    stateLabel: { en: 'Playful Alert · Ready for Walk', fa: 'سرحال و آماده پیاده‌روی' },
    calmScore: 88,
    heartRateBpm: 84,
    acousticHz: 92,
    mealsLogged: 1,
    waterCups: 4,
    playMinutes: 40,
    recentLogs: [
      { en: '11:50 · Backyard fetch sprint (15m)', fa: '۱۱:۵۰ · بازی و دویدن ۱۵ دقیقه‌ای' },
      { en: '08:30 · Morning walk & breakfast complete', fa: '۰۸:۳۰ · پیاده‌روی صبح و صبحانه کامل' },
    ],
  },
];

/**
 * Persistent Ecosystem Build Room — 5 departments calibrated to exact 79% Live Site progress.
 * (88 + 84 + 80 + 70 + 73) / 5 = 395 / 5 = 79%
 */
export const INITIAL_BUILD_DEPARTMENTS: BuildDepartmentNode[] = [
  {
    id: 'planner',
    label: { en: 'Planner', fa: 'برنامه‌ریزی' },
    glowHex: '#E5C16C',
    progress: 88,
    activeMilestone: {
      en: 'Five-domain architecture separation finalized',
      fa: 'جداسازی کامل پنج حوزه اکوسیستم نهایی شد',
    },
  },
  {
    id: 'dev',
    label: { en: 'Dev', fa: 'توسعه' },
    glowHex: '#3B82F6',
    progress: 84,
    activeMilestone: {
      en: 'Context-isolated Video, Travel, Music, Medical & Pet engines active',
      fa: 'موتورهای مجزای ویدیو، سفر، موزیک، پزشکی و پت فعال هستند',
    },
  },
  {
    id: 'design',
    label: { en: 'Design', fa: 'طراحی' },
    glowHex: '#34D399',
    progress: 80,
    activeMilestone: {
      en: 'Obsidian glass surfaces & persistent Live Site bar tuned',
      fa: 'شیشه ابسیدین و نوار پایدار پیشرفت زنده تنظیم شد',
    },
  },
  {
    id: 'growth',
    label: { en: 'Growth', fa: 'رشد' },
    glowHex: '#A78BFA',
    progress: 70,
    activeMilestone: {
      en: 'Watch party & travel radar invites queued',
      fa: 'دعوت‌نامه‌های اتاق تماشا و رادار سفر در صف انتشار',
    },
  },
  {
    id: 'qa',
    label: { en: 'QA', fa: 'کیفیت' },
    glowHex: '#F472B6',
    progress: 73,
    activeMilestone: {
      en: 'Zero cross-domain text overlap verified',
      fa: 'عدم تداخل اطلاعات بین حوزه‌ها تایید شد',
    },
  },
];

export const INITIAL_ARTIFACTS: EcosystemArtifact[] = [
  {
    id: 'art-video-como',
    domain: 'video',
    title: { en: 'Casino Royale · Lake Como', fa: 'کازینو رویال · دریاچه کومو' },
    metric: '01:42 · 4K HDR',
    subtitle: {
      en: 'Synced Watch Visor Room Ready',
      fa: 'اتاق تماشای همگام آماده است',
    },
  },
  {
    id: 'art-travel-liguria',
    domain: 'travel',
    title: { en: 'Liguria Coast Rail', fa: 'قطار ساحلی لیگوریا' },
    metric: '$320 · 48H',
    subtitle: {
      en: 'Coastal Express Rail + Cliff Loft',
      fa: 'قطار سریع ساحلی + اقامت صخره‌ای',
    },
  },
];

export function clampCoordinate(value: number, min = 9, max = 91): number {
  return Math.max(min, Math.min(max, value));
}

export function computeLiveSiteProgress(departments: BuildDepartmentNode[]): number {
  if (departments.length === 0) return 0;
  const total = departments.reduce((sum, dept) => sum + dept.progress, 0);
  return Math.round(total / departments.length);
}

export function cycleDepartmentNode(
  departments: BuildDepartmentNode[],
  deptId: DepartmentId,
): BuildDepartmentNode[] {
  return departments.map((dept) => {
    if (dept.id !== deptId) return dept;
    const nextProgress = dept.progress >= 100 ? 65 : Math.min(100, dept.progress + 10);
    return { ...dept, progress: nextProgress };
  });
}

export function computeTravelDealMetrics(
  pin: TravelDealPin,
  budgetUsd: number,
  windowHours: TimeWindowHours,
): TravelDealMetrics {
  const dx = pin.pos.x - pin.basePos.x;
  const dy = pin.pos.y - pin.basePos.y;
  const displacementPct = Math.hypot(dx, dy);

  const windowMultiplier = windowHours === 24 ? 0.78 : windowHours === 72 ? 1.24 : 1;
  const distNow = Math.hypot(
    pin.pos.x - ATLAS_ORIGIN_COORDS.x,
    pin.pos.y - ATLAS_ORIGIN_COORDS.y,
  );
  const distBase = Math.max(
    1,
    Math.hypot(
      pin.basePos.x - ATLAS_ORIGIN_COORDS.x,
      pin.basePos.y - ATLAS_ORIGIN_COORDS.y,
    ),
  );
  const ratio = distNow / distBase;
  const topoDelta =
    displacementPct < 0.5 ? 0 : Math.round((ratio - 1) * pin.baseCostUsd * 0.22);

  const costUsd = Math.max(
    89,
    Math.round(pin.baseCostUsd * windowMultiplier) + topoDelta,
  );
  const transitHours = Number(
    Math.max(0.8, pin.baseTransitHours * (0.7 + 0.3 * ratio)).toFixed(1),
  );

  return {
    costUsd,
    windowHours,
    costDurationText: `$${costUsd} · ${windowHours}H`,
    transitHours,
    reachable: costUsd <= budgetUsd,
    displacementPct: Number(displacementPct.toFixed(1)),
  };
}

export function buildAtlasArcPath(
  origin: CoordinatesPct,
  target: CoordinatesPct,
  curvatureBias = 1,
): string {
  const mx = (origin.x + target.x) / 2;
  const my = (origin.y + target.y) / 2;
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  const lift = Math.min(18, Math.max(6, dist * 0.28)) * curvatureBias;
  const cx = Number((mx - dy * 0.14).toFixed(2));
  const cy = Number((my - lift).toFixed(2));
  return `M ${origin.x} ${origin.y} Q ${cx} ${cy} ${target.x} ${target.y}`;
}

export function evaluateMedicalTriage(
  selectedSymptomIds: string[],
  severity: number,
  durationDays: number,
  selectedMedIds: string[],
): TriageEvaluation {
  const hasInteraction =
    selectedMedIds.includes('ibuprofen') && selectedMedIds.includes('warfarin');
  const interactionWarning: BilingualText | null = hasInteraction
    ? {
        en: 'Interaction Caution: Pairing Ibuprofen (NSAID) with Warfarin increases bleeding risk. Consult a pharmacist or clinician.',
        fa: 'هشدار تداخل دارویی: مصرف همزمان ایبوپروفن با وارفارین خطر خونریزی را افزایش می‌دهد. با پزشک یا داروساز مشورت کنید.',
      }
    : null;

  const hasRedFlag = selectedSymptomIds.includes('chest');

  if (hasRedFlag || severity >= 8) {
    return {
      urgency: 'urgent',
      headline: {
        en: 'Urgent Clinical Evaluation Recommended',
        fa: 'ارزیابی فوری پزشکی پیشنهاد می‌شود',
      },
      nextStep: {
        en: 'Chest tightness or high-intensity symptoms require prompt in-person medical assessment or local urgent care.',
        fa: 'تنگی قفسه سینه یا شدت بالای علائم نیازمند بررسی حضوری سریع توسط پزشک یا اورژانس است.',
      },
      interactionWarning,
    };
  }

  if (
    selectedSymptomIds.length >= 3 ||
    severity >= 5 ||
    durationDays >= 3 ||
    selectedSymptomIds.includes('fever')
  ) {
    return {
      urgency: 'clinician',
      headline: {
        en: 'Schedule Primary Care Check-In',
        fa: 'ویزیت پزشک عمومی توصیه می‌شود',
      },
      nextStep: {
        en: 'Track temperature and symptom timing over the next 24 hours and arrange a clinician review if not improving.',
        fa: 'دمای بدن و روند علائم را در ۲۴ ساعت آینده ثبت کنید و در صورت عدم بهبود با پزشک مشورت کنید.',
      },
      interactionWarning,
    };
  }

  return {
    urgency: 'self-care',
    headline: {
      en: 'Rest, Hydration & Gentle Monitoring',
      fa: 'استراحت، آب‌رسانی و پایش آرام',
    },
    nextStep: {
      en: 'Select active symptoms above to refine guidance. Prioritize hydration, light rest, and re-check if intensity rises.',
      fa: 'علائم فعال خود را انتخاب کنید. استراحت کافی و نوشیدن آب را در اولویت بگذارید.',
    },
    interactionWarning,
  };
}

export type PetQuickAction = 'meal' | 'water' | 'play' | 'calm-audio';

export function applyPetActivity(
  profile: PetCompanionProfile,
  action: PetQuickAction,
): PetCompanionProfile {
  if (action === 'meal') {
    return {
      ...profile,
      mealsLogged: profile.mealsLogged + 1,
      calmScore: Math.min(100, profile.calmScore + 2),
      recentLogs: [
        { en: 'Just now · Balanced meal portion logged', fa: 'هم‌اکنون · وعده غذایی ثبت شد' },
        ...profile.recentLogs.slice(0, 3),
      ],
    };
  }
  if (action === 'water') {
    return {
      ...profile,
      waterCups: profile.waterCups + 1,
      calmScore: Math.min(100, profile.calmScore + 1),
      recentLogs: [
        { en: 'Just now · Fresh hydration check logged', fa: 'هم‌اکنون · آب تازه ثبت شد' },
        ...profile.recentLogs.slice(0, 3),
      ],
    };
  }
  if (action === 'play') {
    return {
      ...profile,
      playMinutes: profile.playMinutes + 15,
      stateLabel: { en: 'Active Enrichment · Happy', fa: 'بازی فعال و شاداب' },
      recentLogs: [
        { en: 'Just now · +15m enrichment play session', fa: 'هم‌اکنون · ۱۵ دقیقه بازی ثبت شد' },
        ...profile.recentLogs.slice(0, 3),
      ],
    };
  }
  return {
    ...profile,
    calmScore: Math.min(100, profile.calmScore + 4),
    acousticHz: 115,
    stateLabel: { en: '115Hz Acoustic Calm Active', fa: 'پخش آرامش صوتی ۱۱۵ هرتز فعال' },
    recentLogs: [
      { en: 'Just now · 115Hz calming acoustic resonance started', fa: 'هم‌اکنون · صدای آرامش‌بخش ۱۱۵ هرتز روشن شد' },
      ...profile.recentLogs.slice(0, 3),
    ],
  };
}
