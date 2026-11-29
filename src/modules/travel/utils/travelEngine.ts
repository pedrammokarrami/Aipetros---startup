import { resolveLocalizedText, type LocalizedText } from '../../../types/api';

export type TripVibe = 'coastal-escape' | 'culture-food' | 'mountain-rail' | 'city-sprint';

export interface HiddenSpotPin {
  id: string;
  code: string;
  name: LocalizedText;
  neighborhood: string;
  mapPos: { x: number; y: number };
  transitStep: LocalizedText;
  localTip: LocalizedText;
  estimatedCostUsd: number;
}

export interface BudgetTicketOption {
  id: string;
  mode: 'rail' | 'flight' | 'ferry';
  carrier: string;
  route: string;
  departLabel: string;
  durationLabel: string;
  priceUsd: number;
}

export interface BudgetStayOption {
  id: string;
  name: string;
  neighborhood: string;
  style: LocalizedText;
  nightlyUsd: number;
  rating: string;
}

export interface TravelDestination {
  id: string;
  city: LocalizedText;
  country: LocalizedText;
  vibe: TripVibe;
  bestWindow: LocalizedText;
  dailyFoodTransitUsd: number;
  tickets: BudgetTicketOption[];
  stays: BudgetStayOption[];
  hiddenSpots: HiddenSpotPin[];
}

export interface MicroTripRequest {
  destinationId: string;
  vibe: TripVibe;
  days: number; // 2-4
  budgetUsd: number; // e.g. 180 - 900
  startDateLabel: string;
}

export interface MicroTripPlan {
  destination: TravelDestination;
  days: number;
  budgetCapUsd: number;
  selectedTicket: BudgetTicketOption;
  selectedStay: BudgetStayOption;
  stayNights: number;
  foodAndLocalUsd: number;
  totalEstimatedUsd: number;
  remainingBufferUsd: number;
  withinBudget: boolean;
  itinerary: Array<{
    day: number;
    headline: LocalizedText;
    morning: LocalizedText;
    afternoon: LocalizedText;
    evening: LocalizedText;
    estimatedDayUsd: number;
  }>;
}

export const TRAVEL_DESTINATIONS: TravelDestination[] = [
  {
    id: 'cinque-coastal',
    city: { en: 'Liguria Coast Rail', fa: 'خط ساحلی لیگوریا' },
    country: { en: 'Italy', fa: 'ایتالیا' },
    vibe: 'coastal-escape',
    bestWindow: { en: 'Fri Eve – Sun Night (48h)', fa: 'جمعه شب تا یکشنبه (۴۸ ساعت)' },
    dailyFoodTransitUsd: 38,
    tickets: [
      {
        id: 'tk-lig-rail',
        mode: 'rail',
        carrier: 'Trenitalia Night Regional',
        route: 'Milan → La Spezia Express',
        departLabel: 'Fri 18:10 · Direct',
        durationLabel: '2h 55m',
        priceUsd: 42,
      },
      {
        id: 'tk-lig-fast',
        mode: 'rail',
        carrier: 'Intercity Coastal',
        route: 'Genoa → Vernazza',
        departLabel: 'Fri 19:20 · Scenic',
        durationLabel: '1h 18m',
        priceUsd: 26,
      },
    ],
    stays: [
      {
        id: 'st-lig-1',
        name: 'Casa Lanterna Stone Studio',
        neighborhood: 'Riomaggiore Upper Steps',
        style: { en: 'Harbor-view micro-loft · self check-in', fa: 'سوئیت سنگی مشرف به بندر · ورود خودکار' },
        nightlyUsd: 68,
        rating: '4.9',
      },
      {
        id: 'st-lig-2',
        name: 'Levanto Surf & Rail Hostel Private',
        neighborhood: '3 min from Express Platform',
        style: { en: 'Minimalist private room + espresso bar', fa: 'اتاق خصوصی مینیمال نزدیک ایستگاه قطار' },
        nightlyUsd: 49,
        rating: '4.7',
      },
    ],
    hiddenSpots: [
      {
        id: 'sp-lig-1',
        code: 'SP-01',
        name: { en: 'Sant’Antonio Sunset Stone Pier', fa: 'اسکله سنگی غروب سنت‌آنتونیو' },
        neighborhood: 'Manarola South',
        mapPos: { x: 28, y: 58 },
        transitStep: { en: '4 min Coastal Train + 6 min harbor stairs', fa: '۴ دقیقه قطار ساحلی + ۶ دقیقه پله‌های بندر' },
        localTip: { en: 'Arrive 25 min before dusk with $6 focaccia from the alleyway bakery.', fa: '۲۵ دقیقه پیش از غروب با نان فوکاشیای ۶ دلاری محلی برسید.' },
        estimatedCostUsd: 6,
      },
      {
        id: 'sp-lig-2',
        code: 'SP-02',
        name: { en: 'Corniglia Terrace Lemon Bar', fa: 'تراس لیمو کرنیلیا' },
        neighborhood: 'Cliffside Ridge',
        mapPos: { x: 54, y: 34 },
        transitStep: { en: 'Shuttle minibus from station (€2 included in pass)', fa: 'مینی‌بوس ایستگاه تا بالای صخره (۷ دقیقه)' },
        localTip: { en: 'Zero cruise crowds after 17:00—unobstructed cobalt sea panorama.', fa: 'پس از ساعت ۵ عصر کاملاً خلوت و با دید باز به دریا.' },
        estimatedCostUsd: 9,
      },
      {
        id: 'sp-lig-3',
        code: 'SP-03',
        name: { en: 'Bonassola Old Rail Bike Tunnel', fa: 'تونل دوچرخه‌سواری خط‌آهن قدیمی' },
        neighborhood: 'Levanto North',
        mapPos: { x: 76, y: 46 },
        transitStep: { en: '1 stop north by regional rail + $8 bike rental', fa: 'یک ایستگاه قطار به شمال + کرایه دوچرخه ۸ دلاری' },
        localTip: { en: 'Flat seaside stone tunnels with secret rocky coves every 400 meters.', fa: 'مسیر تخت ساحلی با خلیج‌های کوچک و بکر در هر ۴۰۰ متر.' },
        estimatedCostUsd: 8,
      },
    ],
  },
  {
    id: 'lisbon-tram',
    city: { en: 'Lisbon Alfama Sprint', fa: 'سفر کوتاه آلفاما لیسبون' },
    country: { en: 'Portugal', fa: 'پرتغال' },
    vibe: 'culture-food',
    bestWindow: { en: 'Sat – Mon (72h)', fa: 'شنبه تا دوشنبه (۷۲ ساعت)' },
    dailyFoodTransitUsd: 34,
    tickets: [
      {
        id: 'tk-lis-air',
        mode: 'flight',
        carrier: 'TAP Light Saver',
        route: 'Madrid → Lisbon Direct',
        departLabel: 'Sat 07:45 · Carry-on',
        durationLabel: '1h 20m',
        priceUsd: 54,
      },
      {
        id: 'tk-lis-rail',
        mode: 'rail',
        carrier: 'Alfa Pendular Saver',
        route: 'Porto → Santa Apolónia',
        departLabel: 'Sat 08:15 · Direct',
        durationLabel: '2h 48m',
        priceUsd: 29,
      },
    ],
    stays: [
      {
        id: 'st-lis-1',
        name: 'Miradouro Tile Guesthouse',
        neighborhood: 'Graça Hilltop',
        style: { en: 'Boutique courtyard room · tram 28 access', fa: 'اتاق بوتیک حیاط‌دار در مسیر تراموای ۲۸' },
        nightlyUsd: 62,
        rating: '4.8',
      },
      {
        id: 'st-lis-2',
        name: 'Cais Studio Pod Suites',
        neighborhood: 'Cais do Sodré',
        style: { en: 'Smart keyless cabin near river ferry', fa: 'سوئیت هوشمند نزدیک اسکله فری رودخانه' },
        nightlyUsd: 46,
        rating: '4.6',
      },
    ],
    hiddenSpots: [
      {
        id: 'sp-lis-1',
        code: 'LX-01',
        name: { en: 'Cacilhas Riverfront Shipyard Walk', fa: 'مسیر پیاده‌روی ساحلی کاسیلاس' },
        neighborhood: 'South Tagus Bank',
        mapPos: { x: 34, y: 66 },
        transitStep: { en: '9 min Transtejo ferry from Cais do Sodré ($1.60)', fa: '۹ دقیقه قایق شهری از اسکله مرکزی (۱.۶ دلار)' },
        localTip: { en: 'Best golden-hour skyline view of Lisbon with $12 grilled sea bream.', fa: 'بهترین نمای غروب لیسبون همراه با غذای دریایی اقتصادی ۱۲ دلاری.' },
        estimatedCostUsd: 14,
      },
      {
        id: 'sp-lis-2',
        code: 'LX-02',
        name: { en: 'Jardim do Torel Hidden Overlook', fa: 'باغ پنهان ژاردیم دو تورل' },
        neighborhood: 'Lavra Funicular',
        mapPos: { x: 62, y: 36 },
        transitStep: { en: '3 min Lavra Funicular ride (Metro day pass)', fa: '۳ دقیقه فونیکولار لاورا با کارت مترو' },
        localTip: { en: 'Locals bring €1.50 espresso to the quiet fountain terrace overlooking Avenida.', fa: 'تراس آرام محلی با اسپرسوی اقتصادی مشرف به شهر.' },
        estimatedCostUsd: 3,
      },
    ],
  },
  {
    id: 'istanbul-bosphorus',
    city: { en: 'Istanbul Bosphorus Loop', fa: 'گشت اقتصادی بسفر استانبول' },
    country: { en: 'Türkiye', fa: 'ترکیه' },
    vibe: 'city-sprint',
    bestWindow: { en: 'Thu – Sat (48–72h)', fa: 'پنجشنبه تا شنبه (۴۸ تا ۷۲ ساعت)' },
    dailyFoodTransitUsd: 29,
    tickets: [
      {
        id: 'tk-ist-air',
        mode: 'flight',
        carrier: 'Pegasus Smart Fare',
        route: 'Regional Direct → SAW',
        departLabel: 'Thu 09:10 · Express Metro',
        durationLabel: '2h 15m',
        priceUsd: 64,
      },
      {
        id: 'tk-ist-ferry',
        mode: 'ferry',
        carrier: 'Şehir Hatları Express',
        route: 'Kadıköy ↔ Karaköy Pass',
        departLabel: 'Every 15 min',
        durationLabel: '20m',
        priceUsd: 18,
      },
    ],
    stays: [
      {
        id: 'st-ist-1',
        name: 'Moda Tea Garden Loft',
        neighborhood: 'Kadıköy Moda',
        style: { en: 'Quiet Asian-side street · 5m to ferry', fa: 'خیابان آرام مودا · ۵ دقیقه تا اسکله کشتی' },
        nightlyUsd: 48,
        rating: '4.9',
      },
      {
        id: 'st-ist-2',
        name: 'Karaköy Vault Rooms',
        neighborhood: 'Galata Lower Steps',
        style: { en: 'Compact historic stone rooms + rooftop', fa: 'اتاق‌های سنگی دنج با تراس رو به خلیج' },
        nightlyUsd: 56,
        rating: '4.8',
      },
    ],
    hiddenSpots: [
      {
        id: 'sp-ist-1',
        code: 'IS-01',
        name: { en: 'Moda Coastal Tea Rocks', fa: 'ساحل چای‌خانه سنگی مودا' },
        neighborhood: 'Kadıköy South',
        mapPos: { x: 68, y: 60 },
        transitStep: { en: 'T3 nostalgic tram or 12 min walk from Kadıköy Pier', fa: 'تراموای قدیمی T3 یا ۱۲ دقیقه پیاده‌روی از اسکله' },
        localTip: { en: '$1 brewed tea while ferries cross the twilight Marmara horizon.', fa: 'چای تازه‌دم با منظره عبور کشتی‌ها در غروب مرمره.' },
        estimatedCostUsd: 4,
      },
      {
        id: 'sp-ist-2',
        code: 'IS-02',
        name: { en: 'Kuzguncuk Timber Alleyways', fa: 'کوچه‌های چوبی کوزگونجوک' },
        neighborhood: 'Üsküdar North',
        mapPos: { x: 46, y: 34 },
        transitStep: { en: '14 min ferry to Üsküdar + 8 min coastal bus', fa: '۱۴ دقیقه کشتی تا اسکودار + ۸ دقیقه اتوبوس ساحلی' },
        localTip: { en: 'Community orchard gardens, indie bookstores, and $5 simit breakfast.', fa: 'باغچه محلی، کتاب‌فروشی‌های مستقل و صبحانه اقتصادی.' },
        estimatedCostUsd: 6,
      },
    ],
  },
];

/**
 * Zero-friction micro-trip planner: picks the optimal ticket + stay pair that fits
 * strictly inside the user's budget cap, with transparent day-by-day local plan.
 */
export function generateBudgetMicroTrip(req: MicroTripRequest): MicroTripPlan {
  const destination =
    TRAVEL_DESTINATIONS.find((d) => d.id === req.destinationId) ??
    TRAVEL_DESTINATIONS.find((d) => d.vibe === req.vibe) ??
    TRAVEL_DESTINATIONS[0];

  const days = Math.max(2, Math.min(4, Math.round(req.days)));
  const stayNights = Math.max(1, days - 1);
  const budgetCapUsd = Math.max(120, Math.round(req.budgetUsd));

  const sortedTickets = [...destination.tickets].sort((a, b) => a.priceUsd - b.priceUsd);
  const sortedStays = [...destination.stays].sort((a, b) => a.nightlyUsd - b.nightlyUsd);

  // Pick richest combo that still fits under budgetCapUsd; fall back to leanest combo
  let selectedTicket = sortedTickets[0];
  let selectedStay = sortedStays[0];
  const minFood = Math.round(destination.dailyFoodTransitUsd * days * 0.7);

  for (const ticket of [...sortedTickets].reverse()) {
    for (const stay of [...sortedStays].reverse()) {
      const candidateTotal = ticket.priceUsd + stay.nightlyUsd * stayNights + minFood;
      if (candidateTotal <= budgetCapUsd) {
        selectedTicket = ticket;
        selectedStay = stay;
        break;
      }
    }
  }

  const fixedCost = selectedTicket.priceUsd + selectedStay.nightlyUsd * stayNights;
  const idealFood = destination.dailyFoodTransitUsd * days;
  const maxAllowedFood = Math.max(24, budgetCapUsd - fixedCost);
  const foodAndLocalUsd = Math.min(idealFood, maxAllowedFood);
  const totalEstimatedUsd = fixedCost + foodAndLocalUsd;
  const remainingBufferUsd = Math.max(0, budgetCapUsd - totalEstimatedUsd);

  const itinerary = Array.from({ length: days }, (_, idx) => {
    const dayNum = idx + 1;
    const spot = destination.hiddenSpots[idx % destination.hiddenSpots.length];
    return {
      day: dayNum,
      headline:
        dayNum === 1
          ? { en: 'Express Arrival & Twilight Harbor Loop', fa: 'ورود سریع و گشت غروب محلی' }
          : dayNum === days
            ? { en: 'Slow Morning Market & Zero-Stress Return', fa: 'بازار صبحگاهی آرام و بازگشت بی‌دردسر' }
            : { en: 'Hidden Insider Trail & Local Street Kitchens', fa: 'مسیر بکر محلی و غذاهای بومی اقتصادی' },
      morning:
        dayNum === 1
          ? {
              en: `Board ${selectedTicket.carrier} (${selectedTicket.route}) and drop carry-on at ${selectedStay.name}.`,
              fa: `حرکت با ${selectedTicket.carrier} و تحویل سریع اتاق در ${selectedStay.name}.`,
            }
          : {
              en: `Local espresso + bakery start in ${selectedStay.neighborhood}, then take ${resolveLocalizedText(spot.transitStep, 'en')}.`,
              fa: `صبحانه محلی در محله ${selectedStay.neighborhood} و حرکت با ${resolveLocalizedText(spot.transitStep, 'fa')}.`,
            },
      afternoon: {
        en: `Explore ${resolveLocalizedText(spot.name, 'en')} — ${resolveLocalizedText(spot.localTip, 'en')}`,
        fa: `بازدید از ${resolveLocalizedText(spot.name, 'fa')} — ${resolveLocalizedText(spot.localTip, 'fa')}`,
      },
      evening: {
        en: `Golden-hour walk + budget local dinner (~$${Math.round(foodAndLocalUsd / days)} daily food & transit allowance).`,
        fa: `قدم‌زدن ساعت طلایی و شام محلی اقتصادی (حدود ${Math.round(foodAndLocalUsd / days)} دلار بودجه روزانه).`,
      },
      estimatedDayUsd: Math.round(foodAndLocalUsd / days),
    };
  });

  return {
    destination,
    days,
    budgetCapUsd,
    selectedTicket,
    selectedStay,
    stayNights,
    foodAndLocalUsd,
    totalEstimatedUsd,
    remainingBufferUsd,
    withinBudget: totalEstimatedUsd <= budgetCapUsd,
    itinerary,
  };
}
