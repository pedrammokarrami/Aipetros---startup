export type VisorCategory = 'video' | 'music' | 'medical' | 'pet' | 'travel';
export type VisorLanguage = 'en' | 'fa';
export type TimeWindowHours = 24 | 48 | 72;
export type DepartmentId = 'planner' | 'dev' | 'design' | 'growth' | 'qa';

export interface BilingualText {
  en: string;
  fa: string;
}

export interface CoordinatesPct {
  x: number;
  y: number;
}

export interface VisorPin {
  id: string;
  name: BilingualText;
  region: BilingualText;
  /** Natural Mediterranean coordinate in percentage [0..100] */
  basePos: CoordinatesPct;
  /** Current (possibly user-dragged) coordinate in percentage [0..100] */
  pos: CoordinatesPct;
  /** Base 48H bundle cost in USD */
  baseCostUsd: number;
  /** Typical transit duration from Origin in hours */
  baseTransitHours: number;
  /** Energy line primary tone */
  energyTone: 'gold' | 'cobalt';
  /** Intimate insider whisper shown in the flowing ribbon */
  whisper: BilingualText;
  transitLabel: BilingualText;
}

export interface BuildDepartmentNode {
  id: DepartmentId;
  label: BilingualText;
  /** Organic cluster offset relative to the lower-depth anchor [0..100] */
  clusterPos: CoordinatesPct;
  /** Whether this node is one of the 3 foreground luminous orbs in the triad */
  tier: 'primary' | 'orbit';
  glowHex: string;
  progress: number; // 0..100
  activeMilestone: BilingualText;
}

export interface VisorArtifact {
  id: string;
  kind: 'route' | 'milestone';
  title: BilingualText;
  ribbonValue: string;
  subtitle: BilingualText;
  timestampLabel: string;
}

export interface RealmNode {
  id: string;
  label: BilingualText;
  pos: CoordinatesPct;
  ribbonMetric: string;
  whisper: BilingualText;
  tone: 'gold' | 'cobalt';
}

export interface VisorCategoryMeta {
  id: VisorCategory;
  label: BilingualText;
  auroraGradient: string;
  accentHex: string;
  whisperSubtitle: BilingualText;
  realmNodes: RealmNode[];
}

export interface TopologyWarpState {
  panX: number;
  panY: number;
  tiltX: number;
  tiltY: number;
  scale: number;
  energyTension: number;
}

export interface RouteRibbonMetrics {
  costUsd: number;
  windowHours: TimeWindowHours;
  ribbonText: string;
  transitHours: number;
  reachable: boolean;
  displacementPct: number;
}

export const ORIGIN_COORDS: CoordinatesPct = { x: 43, y: 27 };

export const INITIAL_TRAVEL_PINS: VisorPin[] = [
  {
    id: 'lisbon',
    name: { en: 'Lisbon', fa: 'لیسبون' },
    region: { en: 'Atlantic Iberia', fa: 'ساحل اطلس' },
    basePos: { x: 13, y: 52 },
    pos: { x: 13, y: 52 },
    baseCostUsd: 276,
    baseTransitHours: 2.3,
    energyTone: 'gold',
    whisper: {
      en: 'Miradouro velvet twilight · Tram 28 ridge & warm custard cellar',
      fa: 'گرگ‌ومیش میرادورو · خط ۲۸ تپه‌ها و کافه‌های پنهان الفاما',
    },
    transitLabel: { en: 'Direct Evening Wing', fa: 'پرواز مستقیم عصرگاهی' },
  },
  {
    id: 'liguria',
    name: { en: 'Liguria', fa: 'لیگوریا' },
    region: { en: 'Italian Riviera', fa: 'ساحل ایتالیا' },
    basePos: { x: 46, y: 37 },
    pos: { x: 46, y: 37 },
    baseCostUsd: 174,
    baseTransitHours: 1.8,
    energyTone: 'cobalt',
    whisper: {
      en: 'Cliffside rail pass · 42 stone steps to unobstructed sunset cove',
      fa: 'قطار صخره‌ای ساحل · ۴۲ پله سنگی تا خلیج خلوت غروب',
    },
    transitLabel: { en: 'Coastal Express Rail', fa: 'قطار سریع ساحلی' },
  },
  {
    id: 'amalfi',
    name: { en: 'Amalfi', fa: 'آمالفی' },
    region: { en: 'Tyrrhenian Arc', fa: 'دریای تیرنی' },
    basePos: { x: 54, y: 53 },
    pos: { x: 54, y: 53 },
    baseCostUsd: 218,
    baseTransitHours: 2.1,
    energyTone: 'gold',
    whisper: {
      en: 'Lemon-grove terrace loft · Night ferry glide across Salerno bay',
      fa: 'تراس باغ‌های لیمو · قایق شبانه بر خلیج سالرنو',
    },
    transitLabel: { en: 'High-Speed Rail + Hydrofoil', fa: 'قطار تندرو + قایق' },
  },
  {
    id: 'santorini',
    name: { en: 'Santorini', fa: 'سانتورینی' },
    region: { en: 'Aegean Caldera', fa: 'کالدرای اژه' },
    basePos: { x: 77, y: 60 },
    pos: { x: 77, y: 60 },
    baseCostUsd: 242,
    baseTransitHours: 2.6,
    energyTone: 'cobalt',
    whisper: {
      en: 'Blue-hour volcanic rim trail · Quiet Pyrgos lantern rooftop',
      fa: 'مسیر آتشفشانی ساعت آبی · پشت‌بام فانوس‌های پیرگوس',
    },
    transitLabel: { en: 'Aegean Twilight Hop', fa: 'پرواز شبانگاهی اژه' },
  },
  {
    id: 'istanbul',
    name: { en: 'Istanbul', fa: 'استانبول' },
    region: { en: 'Bosphorus Strait', fa: 'تنگه بسفر' },
    basePos: { x: 83, y: 41 },
    pos: { x: 83, y: 41 },
    baseCostUsd: 158,
    baseTransitHours: 2.2,
    energyTone: 'gold',
    whisper: {
      en: '18:30 Kadıköy twilight ferry · Basalt tea rocks & old silk bazaar',
      fa: 'کشتی ۱۸:۳۰ کادیکوی · صخره‌های چای بسفر و بازار ابریشم',
    },
    transitLabel: { en: 'Smart Air + Bosphorus Ferry', fa: 'پرواز هوشمند + کشتی بسفر' },
  },
];

/**
 * 5 organic Build Room department points calibrated so overall Live Site completion starts at exact 79%.
 * (88 + 84 + 80 + 70 + 73) / 5 = 395 / 5 = 79%
 */
export const INITIAL_BUILD_DEPARTMENTS: BuildDepartmentNode[] = [
  {
    id: 'planner',
    label: { en: 'Planner', fa: 'برنامه‌ریزی' },
    clusterPos: { x: 18, y: 44 },
    tier: 'primary',
    glowHex: '#E5C16C',
    progress: 88,
    activeMilestone: {
      en: 'Mediterranean dynamic fare corridor locked',
      fa: 'کریدور قیمت پویا مدیترانه نهایی شد',
    },
  },
  {
    id: 'dev',
    label: { en: 'Dev', fa: 'توسعه' },
    clusterPos: { x: 50, y: 24 },
    tier: 'primary',
    glowHex: '#3B82F6',
    progress: 84,
    activeMilestone: {
      en: 'Real-time drag topology & gravitational mesh active',
      fa: 'توپولوژی زنده و اعوجاج شبکه نقشه فعال است',
    },
  },
  {
    id: 'design',
    label: { en: 'Design', fa: 'طراحی' },
    clusterPos: { x: 82, y: 48 },
    tier: 'primary',
    glowHex: '#34D399',
    progress: 80,
    activeMilestone: {
      en: 'Liquid-glass silk ribbons & aurora header tuned',
      fa: 'نوارهای شیشه‌ای مایع و هاله شفق تنظیم شد',
    },
  },
  {
    id: 'growth',
    label: { en: 'Growth', fa: 'رشد' },
    clusterPos: { x: 34, y: 78 },
    tier: 'orbit',
    glowHex: '#A78BFA',
    progress: 70,
    activeMilestone: {
      en: 'Private coastal rail pass invites queued',
      fa: 'دعوت‌نامه‌های بلیت ساحلی در صف انتشار',
    },
  },
  {
    id: 'qa',
    label: { en: 'QA', fa: 'کیفیت' },
    clusterPos: { x: 68, y: 76 },
    tier: 'orbit',
    glowHex: '#F472B6',
    progress: 73,
    activeMilestone: {
      en: 'Touch-gesture fluidity & RTL breathing scale verified',
      fa: 'روانی ژست‌های لمسی و مقیاس راست‌به‌چپ بررسی شد',
    },
  },
];

export const VISOR_CATEGORIES: VisorCategoryMeta[] = [
  {
    id: 'video',
    label: { en: 'Video', fa: 'ویدیو' },
    auroraGradient:
      'radial-gradient(ellipse 90% 80% at 50% 60%, rgba(245,158,11,0.52), rgba(225,29,72,0.28) 55%, transparent 80%)',
    accentHex: '#F59E0B',
    whisperSubtitle: {
      en: 'Mediterranean Cinema Atlas & Synced Watch Visor',
      fa: 'اطلس سینمایی مدیترانه و تماشای همگام',
    },
    realmNodes: [
      {
        id: 'vid-como',
        label: { en: 'Lake Como · 65mm', fa: 'دریاچه کومو · ۶۵mm' },
        pos: { x: 46, y: 31 },
        ribbonMetric: '01:42 · 4K HDR',
        whisper: {
          en: 'Blue-hour alpine dolly reel · Synchronized room ready',
          fa: 'سکانس ساعت آبی آلپ · اتاق تماشای همگام آماده است',
        },
        tone: 'gold',
      },
      {
        id: 'vid-lisbon',
        label: { en: 'Lisbon Nocturne', fa: 'شبانه لیسبون' },
        pos: { x: 18, y: 52 },
        ribbonMetric: '24fps · 35mm',
        whisper: {
          en: 'Sodium rain alley tracking shot · Director audio commentary',
          fa: 'برداشت پیوسته باران شبانه · تفسیر صوتی کارگردان',
        },
        tone: 'cobalt',
      },
      {
        id: 'vid-aegean',
        label: { en: 'Aegean Horizon', fa: 'افق اژه' },
        pos: { x: 75, y: 58 },
        ribbonMetric: 'Dolby Atmos',
        whisper: {
          en: 'Coastal hydrophone soundscape & behind-the-scenes frame study',
          fa: 'فضاسازی صوتی ساحلی و تحلیل قاب‌بندی پشت‌صحنه',
        },
        tone: 'gold',
      },
    ],
  },
  {
    id: 'music',
    label: { en: 'Music', fa: 'موزیک' },
    auroraGradient:
      'radial-gradient(ellipse 90% 80% at 50% 60%, rgba(168,85,247,0.56), rgba(56,189,248,0.32) 55%, transparent 80%)',
    accentHex: '#A855F7',
    whisperSubtitle: {
      en: 'Harmonic Listening Lounge & Nocturnal Soundscapes',
      fa: 'اتاق شنیدن هارمونیک و فضاهای صوتی شبانه',
    },
    realmNodes: [
      {
        id: 'mus-velvet',
        label: { en: 'Velvet Pulse', fa: 'نبض مخملی' },
        pos: { x: 32, y: 46 },
        ribbonMetric: '118 BPM · Fm',
        whisper: {
          en: 'Quarter-inch tape mix · Juno-106 nocturnal chords',
          fa: 'میکس نوار آنالوگ · آکوردهای شبانه سینت',
        },
        tone: 'cobalt',
      },
      {
        id: 'mus-bosphorus',
        label: { en: 'Bosphorus Drift', fa: 'نسیم بسفر' },
        pos: { x: 78, y: 42 },
        ribbonMetric: '96 BPM · Dm',
        whisper: {
          en: '432Hz calm recovery stem · 4 listeners synced live',
          fa: 'لایه آرامش ۴۳۲ هرتز · ۴ شنونده همگام',
        },
        tone: 'gold',
      },
      {
        id: 'mus-amalfi',
        label: { en: 'Amber Tide', fa: 'موج کهربایی' },
        pos: { x: 54, y: 54 },
        ribbonMetric: '108 BPM · Am',
        whisper: {
          en: 'Analog vinyl sub-bass · Late coastal drive session',
          fa: 'ساب‌بیس وینیل آنالوگ · سشن رانندگی ساحلی',
        },
        tone: 'gold',
      },
    ],
  },
  {
    id: 'medical',
    label: { en: 'Medical', fa: 'پزشکی' },
    auroraGradient:
      'radial-gradient(ellipse 90% 80% at 50% 60%, rgba(16,185,129,0.55), rgba(56,189,248,0.34) 55%, transparent 80%)',
    accentHex: '#10B981',
    whisperSubtitle: {
      en: 'Optical Biometric Field & Calm Readiness Telemetry',
      fa: 'میدان سنجش زیستی نوری و آمادگی آرامش بدن',
    },
    realmNodes: [
      {
        id: 'med-hrv',
        label: { en: 'Cardiac Rhythm', fa: 'ریتم قلبی' },
        pos: { x: 46, y: 42 },
        ribbonMetric: '71 BPM · 58ms HRV',
        whisper: {
          en: 'Resting parasympathetic balance · Non-diagnostic wellness stream',
          fa: 'تعادل پاراسمپاتیک در استراحت · پایش غیردرمانی سلامت',
        },
        tone: 'cobalt',
      },
      {
        id: 'med-rx',
        label: { en: 'Rx Safety Guard', fa: 'محافظ تداخل دارو' },
        pos: { x: 26, y: 54 },
        ribbonMetric: '2 Active · 1 Flag',
        whisper: {
          en: 'Spacing verified · Ask clinician before pairing NSAIDs with anticoagulants',
          fa: 'فاصله مصرف بررسی شد · پیش از ترکیب مسکن با رقیق‌کننده با پزشک مشورت کنید',
        },
        tone: 'gold',
      },
      {
        id: 'med-sleep',
        label: { en: 'Circadian Twin', fa: 'همزاد ریکاوری' },
        pos: { x: 72, y: 50 },
        ribbonMetric: '99% SpO₂ · Calm',
        whisper: {
          en: '4 minutes of physiological sigh recommended before twilight departure',
          fa: '۴ دقیقه تنفس آرام پیش از سفر عصرگاهی پیشنهاد می‌شود',
        },
        tone: 'cobalt',
      },
    ],
  },
  {
    id: 'pet',
    label: { en: 'Pet', fa: 'پت' },
    auroraGradient:
      'radial-gradient(ellipse 90% 80% at 50% 60%, rgba(251,146,60,0.52), rgba(229,193,108,0.32) 55%, transparent 80%)',
    accentHex: '#FB923C',
    whisperSubtitle: {
      en: 'Acoustic Bond Resonance & Companion Field',
      fa: 'رزونانس صوتی همراه و نقشه قرارهای بازی',
    },
    realmNodes: [
      {
        id: 'pet-luna',
        label: { en: 'Luna · Purr Field', fa: 'لونا · آرامش عمیق' },
        pos: { x: 44, y: 44 },
        ribbonMetric: '115 Hz · 95% Calm',
        whisper: {
          en: 'Warm low-frequency bonding harmonic · Wand play window at 18:00',
          fa: 'هارمونیک آرامش‌بخش فرکانس پایین · زمان بازی ساعت ۱۸:۰۰',
        },
        tone: 'gold',
      },
      {
        id: 'pet-milo',
        label: { en: 'Milo · Meadow Match', fa: 'مایلو · هم‌بازی محلی' },
        pos: { x: 68, y: 52 },
        ribbonMetric: '0.6 km · 96% Match',
        whisper: {
          en: 'Calm Golden Retriever · Twilight decompression walk open today',
          fa: 'گلدن رتریور آرام · پیاده‌روی عصرگاهی امروز باز است',
        },
        tone: 'cobalt',
      },
    ],
  },
  {
    id: 'travel',
    label: { en: 'Travel', fa: 'سفر' },
    auroraGradient:
      'radial-gradient(ellipse 105% 90% at 50% 58%, rgba(45,212,191,0.58), rgba(59,130,246,0.42) 45%, rgba(229,193,108,0.28) 76%, transparent 94%)',
    accentHex: '#2DD4BF',
    whisperSubtitle: {
      en: 'Live Mediterranean Topology & Flowing Fare Ribbons',
      fa: 'توپولوژی زنده مدیترانه و نوارهای سیال مسیر',
    },
    realmNodes: [],
  },
];

export const INITIAL_ARTIFACTS: VisorArtifact[] = [
  {
    id: 'art-lisbon-48',
    kind: 'route',
    title: { en: 'Lisbon · Atlantic Iberia Ribbon', fa: 'لیسبون · نوار مسیر اطلس' },
    ribbonValue: '$276 / 48H',
    subtitle: {
      en: 'Direct Evening Wing · Miradouro twilight & keyless stay',
      fa: 'پرواز عصرگاهی · گرگ‌ومیش میرادورو و اقامت بدون کلید',
    },
    timestampLabel: 'Saved',
  },
  {
    id: 'art-build-79',
    kind: 'milestone',
    title: { en: 'AI Petros Live Site Telemetry', fa: 'پیشرفت زنده منظومه پتروس' },
    ribbonValue: '79% Live',
    subtitle: {
      en: '5 organic department nodes synchronized across the visor',
      fa: '۵ دپارتمان همگام‌شده در عمق نقشه',
    },
    timestampLabel: 'Synced',
  },
];

export function clampCoordinate(value: number, min = 8, max = 92): number {
  return Math.max(min, Math.min(max, value));
}

export function computeLiveSiteProgress(departments: BuildDepartmentNode[]): number {
  if (departments.length === 0) return 0;
  const sum = departments.reduce((acc, item) => acc + item.progress, 0);
  return Math.round(sum / departments.length);
}

export function cycleDepartmentNode(
  departments: BuildDepartmentNode[],
  deptId: DepartmentId,
): BuildDepartmentNode[] {
  return departments.map((dept) => {
    if (dept.id !== deptId) return dept;
    // Cycle gently upward in tactile steps, wrapping from 100 back to 65 so users can play continuously
    const nextProgress = dept.progress >= 100 ? 65 : Math.min(100, dept.progress + 10);
    return { ...dept, progress: nextProgress };
  });
}

export function computeRouteRibbonMetrics(
  pin: VisorPin,
  budgetUsd: number,
  windowHours: TimeWindowHours,
): RouteRibbonMetrics {
  const dx = pin.pos.x - pin.basePos.x;
  const dy = pin.pos.y - pin.basePos.y;
  const displacementPct = Math.hypot(dx, dy);

  const windowMultiplier = windowHours === 24 ? 0.78 : windowHours === 72 ? 1.24 : 1;
  // Dragging a pin shifts topological distance subtly, reflecting live fare & transit modulation
  const distanceFromOriginNow = Math.hypot(
    pin.pos.x - ORIGIN_COORDS.x,
    pin.pos.y - ORIGIN_COORDS.y,
  );
  const distanceFromOriginBase = Math.max(
    1,
    Math.hypot(pin.basePos.x - ORIGIN_COORDS.x, pin.basePos.y - ORIGIN_COORDS.y),
  );
  const distanceRatio = distanceFromOriginNow / distanceFromOriginBase;
  const topoDeltaUsd =
    displacementPct < 0.5 ? 0 : Math.round((distanceRatio - 1) * pin.baseCostUsd * 0.22);

  const costUsd = Math.max(
    79,
    Math.round(pin.baseCostUsd * windowMultiplier) + topoDeltaUsd,
  );
  const transitHours = Number(
    Math.max(0.8, pin.baseTransitHours * (0.7 + 0.3 * distanceRatio)).toFixed(1),
  );

  return {
    costUsd,
    windowHours,
    ribbonText: `$${costUsd} / ${windowHours}H`,
    transitHours,
    reachable: costUsd <= budgetUsd,
    displacementPct: Number(displacementPct.toFixed(1)),
  };
}

/**
 * Computes real-time map topology shift (pan, subtle 3D perspective tilt, and breath scale)
 * driven by aggregate pin displacement and active dragging.
 */
export function computeTopologyWarp(
  pins: VisorPin[],
  draggingPinId: string | null,
): TopologyWarpState {
  let sumDx = 0;
  let sumDy = 0;
  let maxDisp = 0;

  for (const pin of pins) {
    const weight = pin.id === draggingPinId ? 2.4 : 0.7;
    const dx = pin.pos.x - pin.basePos.x;
    const dy = pin.pos.y - pin.basePos.y;
    sumDx += dx * weight;
    sumDy += dy * weight;
    maxDisp = Math.max(maxDisp, Math.hypot(dx, dy));
  }

  const panX = Math.max(-28, Math.min(28, -sumDx * 0.55));
  const panY = Math.max(-22, Math.min(22, -sumDy * 0.55));
  const tiltY = Math.max(-5.5, Math.min(5.5, sumDx * 0.14));
  const tiltX = Math.max(-4.5, Math.min(4.5, -sumDy * 0.12));
  const energyTension = Math.min(1, maxDisp / 28);
  const scale = 1.09 + energyTension * 0.035;

  return {
    panX: Number(panX.toFixed(2)),
    panY: Number(panY.toFixed(2)),
    tiltX: Number(tiltX.toFixed(2)),
    tiltY: Number(tiltY.toFixed(2)),
    scale: Number(scale.toFixed(4)),
    energyTension: Number(energyTension.toFixed(3)),
  };
}

/**
 * Gravitational rubber-sheet distortion for SVG silk bathymetric grid points.
 * As a pin moves away from its natural coordinate, nearby sea grid intersections bend organically toward it.
 */
export function warpGridPoint(
  gx: number,
  gy: number,
  pins: VisorPin[],
  activePinId: string | null,
): CoordinatesPct {
  let ox = gx;
  let oy = gy;

  for (const pin of pins) {
    const dx = pin.pos.x - pin.basePos.x;
    const dy = pin.pos.y - pin.basePos.y;
    const disp = Math.hypot(dx, dy);
    if (disp < 0.25) continue;

    const distToPin = Math.hypot(gx - pin.pos.x, gy - pin.pos.y);
    const radius = pin.id === activePinId ? 34 : 24;
    const influence = Math.exp(-(distToPin * distToPin) / (2 * radius * radius));
    const pull = pin.id === activePinId ? 0.52 : 0.24;
    ox += dx * influence * pull;
    oy += dy * influence * pull;
  }

  return {
    x: Number(ox.toFixed(2)),
    y: Number(oy.toFixed(2)),
  };
}

/**
 * Builds an organic silk-curve SVG quadratic/cubic Bézier arc from Origin to destination pin.
 */
export function buildEnergyArcPath(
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

  // Curve softly northward/upward over the Mediterranean basin for natural cartographic elegance
  const cx = Number((mx - dy * 0.14).toFixed(2));
  const cy = Number((my - lift).toFixed(2));

  return `M ${origin.x} ${origin.y} Q ${cx} ${cy} ${target.x} ${target.y}`;
}
