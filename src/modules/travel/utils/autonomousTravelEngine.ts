import type { LocalizedText } from '../../../types/api';

export type AutonomousVibe = 'coastal-escape' | 'culture-food' | 'alpine-rail' | 'warm-bazaar';

export interface ItineraryAlternativeSwap {
  id: string;
  targetPhase: 'food' | 'stay' | 'viewpoint';
  label: LocalizedText;
  detail: LocalizedText;
  costDeltaUsd: number;
}

export interface InsiderCostToggle {
  id: string;
  label: LocalizedText;
  savingNote: LocalizedText;
  costDeltaUsd: number;
  defaultActive: boolean;
}

export interface RadarRouteDeal {
  id: string;
  city: LocalizedText;
  country: LocalizedText;
  vibe: AutonomousVibe;
  mapPos: { x: number; y: number };
  originPos: { x: number; y: number };
  transitHours: number;
  minHoursNeeded: number;
  transportMode: 'rail' | 'flight' | 'ferry';
  carrier: string;
  routeCode: string;
  ticketUsd: number;
  stayName: string;
  stayArea: string;
  stayNightlyUsd: number;
  dailyLocalUsd: number;
  hiddenFoodSpot: LocalizedText;
  secretViewpoint: LocalizedText;
  crowdLevel: 'low' | 'moderate' | 'peak';
  crowdLabel: LocalizedText;
  arHack: LocalizedText;
  survivalCards: Array<{
    label: LocalizedText;
    value: string;
  }>;
  transitSteps: Array<{
    step: string;
    duration: string;
    detail: LocalizedText;
  }>;
  alternativeSwaps: ItineraryAlternativeSwap[];
  quickCostToggles: InsiderCostToggle[];
}

export interface EvaluatedRadarRoute {
  deal: RadarRouteDeal;
  nights: number;
  totalUsd: number;
  bufferUsd: number;
  reachable: boolean;
  matchScore: number;
}

export interface HourlyItineraryBlock {
  id: string;
  timeStamp: string;
  phase: 'departure' | 'food' | 'viewpoint' | 'stay' | 'return';
  title: LocalizedText;
  detail: LocalizedText;
  costUsd: number;
}

export const RADAR_ROUTE_DEALS: RadarRouteDeal[] = [
  {
    id: 'route-liguria',
    city: { en: 'Liguria Coast Rail', fa: 'خط ساحلی لیگوریا' },
    country: { en: 'Italy', fa: 'ایتالیا' },
    vibe: 'coastal-escape',
    mapPos: { x: 48, y: 42 },
    originPos: { x: 34, y: 28 },
    transitHours: 2.5,
    minHoursNeeded: 24,
    transportMode: 'rail',
    carrier: 'Intercity Coastal Saver',
    routeCode: 'MIL → VRN',
    ticketUsd: 38,
    stayName: 'Casa Lanterna Micro-Loft',
    stayArea: 'Riomaggiore Steps',
    stayNightlyUsd: 64,
    dailyLocalUsd: 36,
    hiddenFoodSpot: {
      en: 'Forno Alleyway Warm Focaccia & Lemon Spritz ($8)',
      fa: 'نان فوکاشیای داغ کوچه محلی و نوشیدنی لیمو (۸ دلار)',
    },
    secretViewpoint: {
      en: 'Sant’Antonio Basalt Pier at 18:10 Golden Hour',
      fa: 'اسکله سنگی سنت‌آنتونیو در ساعت طلایی ۱۸:۱۰',
    },
    crowdLevel: 'low',
    crowdLabel: { en: 'Low Crowd (18% capacity)', fa: 'خلوت (۱۸٪ ظرفیت)' },
    arHack: {
      en: 'Skip the crowded central promenade — climb 42 stone steps behind the church for unobstructed sunset rail views.',
      fa: 'از مسیر شلوغ اصلی عبور نکنید؛ ۴۲ پله پشت کلیسا چشم‌انداز بدون مزاحم غروب و قطار را می‌دهد.',
    },
    survivalCards: [
      { label: { en: 'Regional Rail Pass', fa: 'کارت قطار ساحلی' }, value: 'Tap card before boarding · €18/day' },
      { label: { en: 'Local Phrase', fa: 'عبارت کاربردی' }, value: '“Un caffè al banco, per favore” (€1.20)' },
      { label: { en: 'Emergency / Offline', fa: 'اضطراری' }, value: 'EU 112 · Free harbor Wi-Fi @ Pier' },
    ],
    transitSteps: [
      {
        step: '01 · Platform 4 Regional Express',
        duration: '2h 15m',
        detail: { en: 'Board left-side window seats for cliffside Mediterranean views past Genoa.', fa: 'صندلی سمت چپ قطار بهترین منظره ساحلی را پس از جنوا دارد.' },
      },
      {
        step: '02 · Riomaggiore Tunnel Exit',
        duration: '6 min walk',
        detail: { en: 'Take the pedestrian coastal tunnel directly to the harbor stone steps.', fa: 'از تونل پیاده ساحلی مستقیم به پله‌های اسکله برسید.' },
      },
      {
        step: '03 · Keyless Loft Keypad',
        duration: 'Instant',
        detail: { en: 'Enter 4-digit mobile voucher PIN on Via Colombo door 14B.', fa: 'کد چهاررقمی ووچر را روی قفل دیجیتال وارد کنید.' },
      },
    ],
    alternativeSwaps: [
      {
        id: 'swap-lig-food-trattoria',
        targetPhase: 'food',
        label: { en: 'Harbor Pesto Trofie Tasting', fa: 'پاستا پستو محلی کنار اسکله' },
        detail: { en: 'Family-run seafront table with handmade basil trofie and local white wine.', fa: 'رستوران خانوادگی ساحلی با پاستای دست‌ساز پستو.' },
        costDeltaUsd: 16,
      },
      {
        id: 'swap-lig-stay-sea',
        targetPhase: 'stay',
        label: { en: 'Sea-Terrace Stone Suite', fa: 'سوئیت سنگی با تراس دریا' },
        detail: { en: 'Upgraded private balcony overlooking the harbor lantern lights.', fa: 'بالکن خصوصی رو به چراغ‌های اسکله.' },
        costDeltaUsd: 28,
      },
      {
        id: 'swap-lig-view-kayak',
        targetPhase: 'viewpoint',
        label: { en: 'Sunset Cove Kayak Glide', fa: 'کایاک غروب در خلیج آرام' },
        detail: { en: 'Quiet 45-minute paddle past sea caves at twilight.', fa: '۴۵ دقیقه قایق‌رانی آرام کنار غارهای دریایی در غروب.' },
        costDeltaUsd: 14,
      },
    ],
    quickCostToggles: [
      {
        id: 'tog-lig-rail',
        label: { en: 'Regional Rail Pass instead of Taxi', fa: 'قطار محلی به‌جای تاکسی' },
        savingNote: { en: 'Saves $24 · 8 min village hops', fa: 'صرفه‌جویی ۲۴ دلار' },
        costDeltaUsd: -24,
        defaultActive: true,
      },
      {
        id: 'tog-lig-bakery',
        label: { en: 'Local Bakery Lunch + Espresso Bar', fa: 'نانوایی محلی و اسپرسو ایستاده' },
        savingNote: { en: 'Saves $15 · authentic counter pricing', fa: 'صرفه‌جویی ۱۵ دلار' },
        costDeltaUsd: -15,
        defaultActive: true,
      },
      {
        id: 'tog-lig-ferry',
        label: { en: 'Add Coastal Boat Leg to Vernazza', fa: 'افزودن قایق ساحلی به ورناتزا' },
        savingNote: { en: '+$18 · open-deck cliff views', fa: '+۱۸ دلار · منظره صخره‌های ساحلی' },
        costDeltaUsd: 18,
        defaultActive: false,
      },
    ],
  },
  {
    id: 'route-lisbon',
    city: { en: 'Lisbon Alfama & River', fa: 'آلفاما و ساحل لیسبون' },
    country: { en: 'Portugal', fa: 'پرتغال' },
    vibe: 'culture-food',
    mapPos: { x: 22, y: 54 },
    originPos: { x: 34, y: 28 },
    transitHours: 2.0,
    minHoursNeeded: 36,
    transportMode: 'flight',
    carrier: 'Iberia Express Light',
    routeCode: 'HUB → LIS',
    ticketUsd: 58,
    stayName: 'Miradouro Tile Pod Suite',
    stayArea: 'Graça Hilltop',
    stayNightlyUsd: 54,
    dailyLocalUsd: 32,
    hiddenFoodSpot: {
      en: 'Cacilhas Ferry Pier Grilled Sea Bream ($12)',
      fa: 'ماهی کبابی اسکله کاسیلاس (۱۲ دلار)',
    },
    secretViewpoint: {
      en: 'Jardim do Torel Quiet Fountain Overlook',
      fa: 'تراس آرام باغ ژاردیم دو تورل',
    },
    crowdLevel: 'moderate',
    crowdLabel: { en: 'Moderate (46% capacity)', fa: 'متوسط (۴۶٪ ظرفیت)' },
    arHack: {
      en: 'Take the 9-minute $1.60 commuter ferry across the Tagus at sunset instead of $35 tourist cruises.',
      fa: 'به جای کشتی توریستی ۳۵ دلاری، با قایق شهری ۹ دقیقه‌ای (۱.۶ دلار) منظره کامل غروب لیسبون را ببینید.',
    },
    survivalCards: [
      { label: { en: 'Metro + Tram Card', fa: 'کارت مترو و تراموا' }, value: 'Navegante 24h · €6.80 unlimited' },
      { label: { en: 'Local Tip', fa: 'نکته محلی' }, value: 'Pastel de nata fresh batch @ 08:30' },
      { label: { en: 'Emergency', fa: 'اضطراری' }, value: '112 · Pharmacy green cross 24h' },
    ],
    transitSteps: [
      {
        step: '01 · Red Line Metro from LIS',
        duration: '24 min',
        detail: { en: 'Tap contactless card directly at Aeroporto gate; transfer at Alameda.', fa: 'کارت بانکی را مستقیم در گیت مترو فرودگاه بزنید.' },
      },
      {
        step: '02 · Funicular / Graça Walk',
        duration: '9 min',
        detail: { en: 'Skip steep luggage climbs using the Elevador da Graça lift.', fa: 'برای مسیر سربالایی از آسانسور رایگان گراسا استفاده کنید.' },
      },
      {
        step: '03 · Cais do Sodré Commuter Ferry',
        duration: '9 min crossing',
        detail: { en: 'Board Transtejo boat to Cacilhas 25 minutes before sunset.', fa: '۲۵ دقیقه قبل از غروب سوار کشتی شهری شوید.' },
      },
    ],
    alternativeSwaps: [
      {
        id: 'swap-lis-food-fado',
        targetPhase: 'food',
        label: { en: 'Alfama Acoustic Fado Tasca', fa: 'تاسکای سنتی با موسیقی فادو' },
        detail: { en: 'Intimate 14-seat neighborhood kitchen with live Portuguese guitar.', fa: 'رستوران محلی دنج با اجرای زنده گیتار پرتغالی.' },
        costDeltaUsd: 18,
      },
      {
        id: 'swap-lis-stay-river',
        targetPhase: 'stay',
        label: { en: 'Baixa Boutique Courtyard Loft', fa: 'لافت حیاط‌دار بایشا' },
        detail: { en: 'Restored azulejo tile townhouse steps from the riverfront.', fa: 'خانه بازسازی‌شده کاشی‌کاری نزدیک اسکله.' },
        costDeltaUsd: 24,
      },
      {
        id: 'swap-lis-view-tram',
        targetPhase: 'viewpoint',
        label: { en: 'Dawn Tram 28E + Graça Pine Terrace', fa: 'تراموا ۲۸ صبحگاهی و تراس کاج' },
        detail: { en: 'Ride before 07:45 for empty heritage tram seats through Alfama.', fa: 'پیش از ساعت ۷:۴۵ بدون شلوغی سوار تراموای تاریخی شوید.' },
        costDeltaUsd: -4,
      },
    ],
    quickCostToggles: [
      {
        id: 'tog-lis-ferry',
        label: { en: 'Commuter Ferry instead of River Cruise', fa: 'قایق شهری به‌جای کشتی توریستی' },
        savingNote: { en: 'Saves $32 · same Tagus sunset', fa: 'صرفه‌جویی ۳۲ دلار' },
        costDeltaUsd: -32,
        defaultActive: true,
      },
      {
        id: 'tog-lis-metro',
        label: { en: 'Navegante 24h Pass vs Rideshare', fa: 'کارت ۲۴ ساعته مترو به‌جای تاکسی' },
        savingNote: { en: 'Saves $19 · covers metro, tram & lifts', fa: 'صرفه‌جویی ۱۹ دلار' },
        costDeltaUsd: -19,
        defaultActive: true,
      },
      {
        id: 'tog-lis-sintra',
        label: { en: 'Add Sintra Morning Rail Side-Trip', fa: 'افزودن سفر کوتاه قطار سینترا' },
        savingNote: { en: '+$22 · round-trip Rossio train + palace park', fa: '+۲۲ دلار · قطار رفت‌وبرگشت' },
        costDeltaUsd: 22,
        defaultActive: false,
      },
    ],
  },
  {
    id: 'route-alpine',
    city: { en: 'Engadin Glacier Express', fa: 'قطار کوهستانی انگادین' },
    country: { en: 'Switzerland', fa: 'سوئیس' },
    vibe: 'alpine-rail',
    mapPos: { x: 56, y: 26 },
    originPos: { x: 34, y: 28 },
    transitHours: 3.1,
    minHoursNeeded: 36,
    transportMode: 'rail',
    carrier: 'RhB Panorama Regional',
    routeCode: 'CHU → SMZ',
    ticketUsd: 72,
    stayName: 'Timber Loft Alpine Cabin',
    stayArea: 'Samedan Station',
    stayNightlyUsd: 88,
    dailyLocalUsd: 46,
    hiddenFoodSpot: {
      en: 'Village Wood-Oven Rye Bread & Barley Soup ($14)',
      fa: 'نان چاودار تنوری و سوپ جو محلی آلپ (۱۴ دلار)',
    },
    secretViewpoint: {
      en: 'Muottas Muragl Dawn Ridge Trail',
      fa: 'مسیر طلوع قله مواتاس موراگل',
    },
    crowdLevel: 'low',
    crowdLabel: { en: 'Crisp & Quiet (22%)', fa: 'آرام و خنک (۲۲٪)' },
    arHack: {
      en: 'Ride the regular hourly red regional train on the exact same glacier viaduct tracks—zero reservation fee and pull-down photo windows.',
      fa: 'سوار قطار منطقه‌ای عادی روی همان ریل یخچالی شوید؛ بدون هزینه رزرو و با پنجره‌های بازشو برای عکاسی.',
    },
    survivalCards: [
      { label: { en: 'SBB Saver Ticket', fa: 'بلیط اقتصادی قطار' }, value: 'Book 24h ahead for 45% Supersaver' },
      { label: { en: 'Tap Water', fa: 'آب آشامیدنی' }, value: 'Every village stone fountain is glacial potable' },
      { label: { en: 'Emergency', fa: 'اضطراری' }, value: '144 Medical · 1414 Alpine Rescue' },
    ],
    transitSteps: [
      {
        step: '01 · Chur Platform 9 Red RhB Train',
        duration: '1h 58m',
        detail: { en: 'Select carriage #2 pull-down windows before Landwasser Viaduct.', fa: 'واگن ۲ با پنجره بازشو بهترین زاویه پل لندواسر را دارد.' },
      },
      {
        step: '02 · Samedan Alpine Footpath',
        duration: '5 min walk',
        detail: { en: 'Level heated walkway straight from station to Timber Loft.', fa: 'پیاده‌روی هموار ۵ دقیقه‌ای از ایستگاه تا اقامتگاه.' },
      },
      {
        step: '03 · Engadin Valley Bus #6',
        duration: '11 min',
        detail: { en: 'Free with cabin guest pass to Muottas Muragl funicular base.', fa: 'با کارت مهمان اقامتگاه رایگان است.' },
      },
    ],
    alternativeSwaps: [
      {
        id: 'swap-alp-food-fondue',
        targetPhase: 'food',
        label: { en: 'Mountain Dairy Alpine Cheese Tasting', fa: 'تست پنیر کوهستانی آلپ' },
        detail: { en: 'Aged Engadin mountain cheese board with warm chestnut bread.', fa: 'بشقاب پنیر محلی انگادین همراه نان شاه‌بلوط.' },
        costDeltaUsd: 14,
      },
      {
        id: 'swap-alp-stay-spa',
        targetPhase: 'stay',
        label: { en: 'Mineral Bath Roof-Access Room', fa: 'اتاق با دسترسی حمام معدنی' },
        detail: { en: 'Includes direct evening entry to Samedan thermal stone pools.', fa: 'شامل ورودی عصرگاهی استخر آب‌گرم سنگی.' },
        costDeltaUsd: 32,
      },
      {
        id: 'swap-alp-view-lake',
        targetPhase: 'viewpoint',
        label: { en: 'Lake Staz Mirror Reflection Walk', fa: 'مسیر انعکاس دریاچه استاتز' },
        detail: { en: 'Flat pine-forest trail with glassy sunrise peaks.', fa: 'مسیر هموار جنگل کاج با انعکاس قله‌ها در دریاچه.' },
        costDeltaUsd: -8,
      },
    ],
    quickCostToggles: [
      {
        id: 'tog-alp-regional',
        label: { en: 'Regional Red Train vs Panorama Fee', fa: 'قطار منطقه‌ای به‌جای هزینه رزرو پانوراما' },
        savingNote: { en: 'Saves $49 · exact same viaduct tracks', fa: 'صرفه‌جویی ۴۹ دلار' },
        costDeltaUsd: -49,
        defaultActive: true,
      },
      {
        id: 'tog-alp-guestpass',
        label: { en: 'Use Cabin Free Valley Transit Pass', fa: 'استفاده از کارت حمل‌ونقل رایگان دره' },
        savingNote: { en: 'Saves $16 · unlimited valley buses', fa: 'صرفه‌جویی ۱۶ دلار' },
        costDeltaUsd: -16,
        defaultActive: true,
      },
      {
        id: 'tog-alp-spa',
        label: { en: 'Add Thermal Mineral Bath Entry', fa: 'افزودن ورودی حمام آب‌گرم معدنی' },
        savingNote: { en: '+$29 · panoramic rooftop warm pool', fa: '+۲۹ دلار · استخر روباز کوهستانی' },
        costDeltaUsd: 29,
        defaultActive: false,
      },
    ],
  },
  {
    id: 'route-istanbul',
    city: { en: 'Istanbul Bosphorus Loop', fa: 'حلقه بسفر استانبول' },
    country: { en: 'Türkiye', fa: 'ترکیه' },
    vibe: 'warm-bazaar',
    mapPos: { x: 78, y: 52 },
    originPos: { x: 34, y: 28 },
    transitHours: 2.2,
    minHoursNeeded: 24,
    transportMode: 'ferry',
    carrier: 'Smart Air + Bosphorus Ferry',
    routeCode: 'HUB → IST',
    ticketUsd: 62,
    stayName: 'Moda Tea Garden Studio',
    stayArea: 'Kadıköy Seaside',
    stayNightlyUsd: 44,
    dailyLocalUsd: 26,
    hiddenFoodSpot: {
      en: 'Kadıköy Market Warm Simit & Menemen ($5)',
      fa: 'سیمیت داغ بازار کادیکوی و منمن محلی (۵ دلار)',
    },
    secretViewpoint: {
      en: 'Moda Basalt Tea Rocks at Twilight Ferry Crossing',
      fa: 'صخره‌های چای‌خانه مودا هنگام عبور کشتی‌های غروب',
    },
    crowdLevel: 'moderate',
    crowdLabel: { en: 'Lively Local (52%)', fa: 'پویا و محلی (۵۲٪)' },
    arHack: {
      en: 'Board the public commuter ferry from Kadıköy to Karaköy at 18:30 for a $1 open-deck Bosphorus golden-hour cruise.',
      fa: 'ساعت ۱۸:۳۰ سوار کشتی شهری کادیکوی به کاراکوی شوید؛ گشت غروب بسفر روی عرشه باز با هزینه ۱ دلار.',
    },
    survivalCards: [
      { label: { en: 'Istanbulkart', fa: 'کارت حمل‌ونقل' }, value: 'Works on Metro, Tram T3 & all ferries' },
      { label: { en: 'Local Phrase', fa: 'عبارت کاربردی' }, value: '“Bir çay lütfen” ($1 brewed tea)' },
      { label: { en: 'Emergency', fa: 'اضطراری' }, value: '112 Universal · Metro M11 airport direct' },
    ],
    transitSteps: [
      {
        step: '01 · M11 Express Metro + Marmaray Rail',
        duration: '48 min',
        detail: { en: 'Cross under the Bosphorus straight to Ayrılık Çeşmesi, zero traffic.', fa: 'بدون ترافیک از زیر تنگه بسفر مستقیم به سمت آسیایی بروید.' },
      },
      {
        step: '02 · Nostalgic Moda Tram T3',
        duration: '8 min',
        detail: { en: 'Hop off at Moda Caddesi tree-lined bookshop street.', fa: 'در خیابان کتابفروشی‌های مودا پیاده شوید.' },
      },
      {
        step: '03 · 18:30 Kadıköy → Karaköy Ferry',
        duration: '20 min crossing',
        detail: { en: 'Upper rear deck gives 360° silhouette of Hagia Sophia & Galata.', fa: 'عرشه بالایی بهترین نمای ۳۶۰ درجه ایاصوفیه و گالاتا را دارد.' },
      },
    ],
    alternativeSwaps: [
      {
        id: 'swap-ist-food-meze',
        targetPhase: 'food',
        label: { en: 'Anatolian Home-Style Lokanta Feast', fa: 'غذای خانگی آناتولی در لوکانتای محلی' },
        detail: { en: 'Slow-cooked olive-oil mezes and lentil soup in Kadıköy Bazaar.', fa: 'مزه‌های روغن‌زیتون و سوپ عدس تازه در بازار کادیکوی.' },
        costDeltaUsd: 9,
      },
      {
        id: 'swap-ist-stay-galata',
        targetPhase: 'stay',
        label: { en: 'Karaköy Heritage Stone Loft', fa: 'لافت سنگی تاریخی کاراکوی' },
        detail: { en: 'Walkable to artisan coffee roasters and Galata pier.', fa: 'دسترسی پیاده به کافه‌های تخصصی و اسکله گالاتا.' },
        costDeltaUsd: 22,
      },
      {
        id: 'swap-ist-view-ferry',
        targetPhase: 'viewpoint',
        label: { en: 'Bosphorus Dusk Ferry Loop + Brewed Tea', fa: 'دور غروب کشتی بسفر با چای داغ' },
        detail: { en: 'Cross continents twice during golden hour for $2 total.', fa: 'عبور رفت‌وبرگشت بین دو قاره در ساعت طلایی با ۲ دلار.' },
        costDeltaUsd: -3,
      },
    ],
    quickCostToggles: [
      {
        id: 'tog-ist-ferry',
        label: { en: 'Public Bosphorus Ferry vs Private Boat', fa: 'کشتی عمومی بسفر به‌جای قایق خصوصی' },
        savingNote: { en: 'Saves $28 · same open-deck skyline', fa: 'صرفه‌جویی ۲۸ دلار' },
        costDeltaUsd: -28,
        defaultActive: true,
      },
      {
        id: 'tog-ist-rail',
        label: { en: 'Marmaray Rail Tunnel vs Airport Taxi', fa: 'قطار مارمارای به‌جای تاکسی فرودگاه' },
        savingNote: { en: 'Saves $26 · bypasses bridge traffic', fa: 'صرفه‌جویی ۲۶ دلار' },
        costDeltaUsd: -26,
        defaultActive: true,
      },
      {
        id: 'tog-ist-hammam',
        label: { en: 'Add Historic Steam Bath Session', fa: 'افزودن جلسه حمام سنتی تاریخی' },
        savingNote: { en: '+$34 · 16th-century domed hammam', fa: '+۳۴ دلار · تجربه سنتی' },
        costDeltaUsd: 34,
        defaultActive: false,
      },
    ],
  },
];

export function computeReachableRoutes(
  budgetCapUsd: number,
  hoursWindow: number,
  preferredVibe: AutonomousVibe,
): EvaluatedRadarRoute[] {
  const nights = Math.max(1, Math.round(hoursWindow / 24) - 1 || 1);
  const days = Math.max(1, Math.round(hoursWindow / 24));

  return RADAR_ROUTE_DEALS.map((deal) => {
    const rawTotal = deal.ticketUsd + deal.stayNightlyUsd * nights + deal.dailyLocalUsd * days;
    const reachable = rawTotal <= budgetCapUsd && hoursWindow >= deal.minHoursNeeded;
    const bufferUsd = Math.max(0, budgetCapUsd - rawTotal);
    const vibeBonus = deal.vibe === preferredVibe ? 18 : 0;
    const crowdBonus = deal.crowdLevel === 'low' ? 10 : 4;
    const budgetEfficiency = reachable ? Math.min(20, Math.round((bufferUsd / budgetCapUsd) * 40)) : -30;
    const matchScore = Math.max(25, Math.min(99, 68 + vibeBonus + crowdBonus + budgetEfficiency));

    return {
      deal,
      nights,
      totalUsd: rawTotal,
      bufferUsd,
      reachable,
      matchScore,
    };
  }).sort((a, b) => Number(b.reachable) - Number(a.reachable) || b.matchScore - a.matchScore);
}

export function assembleHourlyItinerary(route: EvaluatedRadarRoute): HourlyItineraryBlock[] {
  const { deal, nights } = route;
  const foodCost = Math.round(deal.dailyLocalUsd * 0.45);
  const stayTotal = deal.stayNightlyUsd * nights;

  return [
    {
      id: 'blk-dep',
      timeStamp: 'FRI · 18:10',
      phase: 'departure',
      title: {
        en: `Express Departure · ${deal.carrier}`,
        fa: `حرکت مستقیم · ${deal.carrier}`,
      },
      detail: {
        en: `${deal.routeCode} (${deal.transitHours}h transit) — mobile boarding pass ready, zero checked-bag wait.`,
        fa: `مسیر ${deal.routeCode} (${deal.transitHours} ساعت) — بلیط دیجیتال آماده بدون معطلی بار.`,
      },
      costUsd: deal.ticketUsd,
    },
    {
      id: 'blk-food',
      timeStamp: 'FRI · 20:55',
      phase: 'food',
      title: {
        en: 'Hidden Local Supper',
        fa: 'شام در پاتوق محلی پنهان',
      },
      detail: deal.hiddenFoodSpot,
      costUsd: foodCost,
    },
    {
      id: 'blk-stay',
      timeStamp: 'FRI · 22:15',
      phase: 'stay',
      title: {
        en: `Keyless Check-In · ${deal.stayName}`,
        fa: `ورود بدون کلید · ${deal.stayName}`,
      },
      detail: {
        en: `${deal.stayArea} · ${nights} night(s) locked at $${deal.stayNightlyUsd}/night.`,
        fa: `محله ${deal.stayArea} · ${nights} شب با نرخ قفل‌شده ${deal.stayNightlyUsd} دلار.`,
      },
      costUsd: stayTotal,
    },
    {
      id: 'blk-view',
      timeStamp: 'SAT · 17:45',
      phase: 'viewpoint',
      title: {
        en: 'Secret Golden-Hour Viewpoint',
        fa: 'نقطه مخفی تماشای غروب',
      },
      detail: deal.secretViewpoint,
      costUsd: Math.max(4, deal.dailyLocalUsd - foodCost),
    },
    {
      id: 'blk-ret',
      timeStamp: `DAY ${nights + 1} · 19:20`,
      phase: 'return',
      title: {
        en: 'Zero-Stress Return Express',
        fa: 'بازگشت سریع بدون دغدغه',
      },
      detail: {
        en: 'Direct evening return synced with local transit buffer — back home rested.',
        fa: 'بازگشت مستقیم عصرگاهی با حاشیه امن حمل‌ونقل محلی.',
      },
      costUsd: 0,
    },
  ];
}

export interface CustomItinerarySummary {
  activeBlocksCount: number;
  totalUsd: number;
  remainingBufferUsd: number;
  overBudget: boolean;
}

export function computeCustomItineraryTotals(
  blocks: Array<{ id: string; costUsd: number; enabled?: boolean }>,
  budgetCapUsd: number,
): CustomItinerarySummary {
  const active = blocks.filter((b) => b.enabled !== false);
  const totalUsd = active.reduce((sum, b) => sum + Math.max(0, b.costUsd), 0);
  const remainingBufferUsd = Math.max(0, budgetCapUsd - totalUsd);
  return {
    activeBlocksCount: active.length,
    totalUsd,
    remainingBufferUsd,
    overBudget: totalUsd > budgetCapUsd,
  };
}

export function applyItinerarySwaps(
  blocks: HourlyItineraryBlock[],
  availableSwaps: ItineraryAlternativeSwap[],
  activeSwapIds: string[],
): HourlyItineraryBlock[] {
  const activeSwaps = availableSwaps.filter((s) => activeSwapIds.includes(s.id));
  if (activeSwaps.length === 0) return blocks;
  return blocks.map((blk) => {
    const swap = activeSwaps.find((s) => s.targetPhase === blk.phase);
    if (!swap) return blk;
    return {
      ...blk,
      title: swap.label,
      detail: swap.detail,
      costUsd: Math.max(0, blk.costUsd + swap.costDeltaUsd),
    };
  });
}

export function computeInsiderAdjustedLocalUsd(
  baseLocalUsd: number,
  toggles: InsiderCostToggle[],
  activeToggleIds: string[],
): { adjustedUsd: number; netDeltaUsd: number } {
  const active = toggles.filter((t) => activeToggleIds.includes(t.id));
  const netDeltaUsd = active.reduce((sum, t) => sum + t.costDeltaUsd, 0);
  const adjustedUsd = Math.max(12, baseLocalUsd + netDeltaUsd);
  return { adjustedUsd, netDeltaUsd };
}


