export type DomainId = 'medical' | 'travel' | 'pet' | 'music' | 'video' | 'gameria';

export type PropSetId = DomainId;

export type EnvironmentArchetype =
  | 'clinical-facility'
  | 'expedition-hub'
  | 'pet-sanctuary'
  | 'audio-studio'
  | 'cinema-soundstage'
  | 'esports-arena';

export type CameraFocus = 'assistant' | 'overview';

export type TaskIconKey =
  | 'stethoscope'
  | 'hospital'
  | 'pill'
  | 'sparkles'
  | 'ticket'
  | 'utensils'
  | 'users'
  | 'map'
  | 'scale'
  | 'bone'
  | 'audio'
  | 'paw'
  | 'disc'
  | 'waves'
  | 'radio'
  | 'sliders'
  | 'film'
  | 'compass'
  | 'clapperboard'
  | 'monitor'
  | 'brain'
  | 'gamepad'
  | 'radar'
  | 'mic';

export interface WallBoardRow {
  label: string;
  value: string;
  pct: number;
}

export interface WallBoardConfig {
  title: string;
  subtitle: string;
  rows: WallBoardRow[];
}

export interface ConsumerPlaceItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  meta: string;
  mapsQuery?: string;
  actionLabel?: string;
}

export interface ConsumerTask {
  id: string;
  label: string;
  shortLabel: string;
  iconKey: TaskIconKey;
  sampleQuery: string;
  headline: string;
  answer: string;
  highlights: { label: string; value: string }[];
  items: ConsumerPlaceItem[];
  followUps: string[];
  interactiveType?: 'places' | 'reminder' | 'audio' | 'watch-party' | 'gaming-session';
  interactiveLabel?: string;
}

export interface DomainVisualTheme {
  bgHex: string;
  execWoodTintHex: string;
  techFloorTintHex: string;
  keyLightHex: string;
  rimLightHex: string;
  holoColorHex: string;
  holoCoreHex: string;
  propSetId: PropSetId;
  glbUrl: string;
  assistantName: string;
  assistantRole: string;
  holoScale: number;
}

export interface ConsumerDomainConfig {
  id: DomainId;
  environmentArchetype: EnvironmentArchetype;
  name: string;
  shortName: string;
  accentHex: string;
  secondaryHex: string;
  placeholder: string;
  greeting: string;
  disclaimer?: string;
  theme: DomainVisualTheme;
  wallBoards: {
    exec: WallBoardConfig;
    eng: WallBoardConfig;
    qa: WallBoardConfig;
  };
  tasks: ConsumerTask[];
  starterSuggestions: string[];
}

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  zoom: number;
}

export const CONSUMER_CAMERA_POSES: Record<CameraFocus, CameraPose> = {
  assistant: {
    position: [5.35, 2.55, 10.6],
    target: [-0.1, 1.44, -1.05],
    zoom: 1.04,
  },
  overview: {
    position: [7.2, 3.65, 13.0],
    target: [-0.1, 1.32, -1.0],
    zoom: 0.88,
  },
};

export const CONSUMER_DOMAINS: ConsumerDomainConfig[] = [
  {
    id: 'medical',
    environmentArchetype: 'clinical-facility',
    name: 'Medical',
    shortName: 'Medical',
    accentHex: '#2dd4bf',
    secondaryHex: '#38bdf8',
    placeholder: 'Speak or type symptoms, ask a medical question, or find nearby doctors & pharmacies…',
    greeting: 'Tell me what you are feeling, ask about a medication or skin concern, or ask for the nearest doctor or 24-hour pharmacy.',
    disclaimer:
      'Informational health & care navigation only — not a medical diagnosis or prescription. For chest pain, trouble breathing, or any urgent emergency, call local emergency services immediately.',
    theme: {
      bgHex: '#101b20',
      execWoodTintHex: '#8a6f57',
      techFloorTintHex: '#2a3238',
      keyLightHex: '#eefcf9',
      rimLightHex: '#2dd4bf',
      holoColorHex: '#2dd4bf',
      holoCoreHex: '#d8fff8',
      propSetId: 'medical',
      glbUrl: '/models/avatars/Michelle.glb',
      assistantName: 'Aria Care Guide',
      assistantRole: 'Health & Care Assistant',
      holoScale: 2.55,
    },
    wallBoards: {
      exec: {
        title: 'NEARBY CARE & CLINICS',
        subtitle: 'OPEN HOSPITALS · WALK-IN WAIT TIMES',
        rows: [
          { label: 'City Urgent Care', value: '0.8 km · 10m', pct: 92 },
          { label: 'St. Luke General ER', value: '2.1 km · 24h', pct: 88 },
          { label: '24h Green Cross Rx', value: '0.5 km · Open', pct: 97 },
        ],
      },
      eng: {
        title: 'PERSONAL CARE GUIDANCE',
        subtitle: 'SYMPTOM STEPS · PHARMACY CHECK',
        rows: [
          { label: 'Care Checklist', value: 'Ready', pct: 95 },
          { label: 'Rx Safety Notes', value: 'Active', pct: 92 },
          { label: 'Hydration & Rest', value: 'Tracked', pct: 84 },
        ],
      },
      qa: {
        title: 'SAFETY & CARE STANDARDS',
        subtitle: 'NON-DIAGNOSTIC GUIDANCE',
        rows: [
          { label: 'Emergency Triage Tips', value: 'Always On', pct: 100 },
          { label: 'Licensed Specialists', value: 'Verified', pct: 96 },
          { label: 'Pharmacy Hours', value: 'Live', pct: 94 },
        ],
      },
    },
    tasks: [
      {
        id: 'med-symptoms',
        label: 'Check Symptoms & Care Steps',
        shortLabel: 'Symptoms & Care',
        iconKey: 'stethoscope',
        sampleQuery: 'I have a mild fever, headache, and fatigue since last night',
        headline: 'Symptom Guidance & Next Steps',
        answer:
          'Mild fever with headache and fatigue often points to viral strain, dehydration, or poor sleep. Rest, drink electrolyte fluids, monitor your temperature every 4 hours, and see a doctor promptly if fever exceeds 39°C (102.2°F), lasts over 48 hours, or includes stiff neck or shortness of breath.',
        highlights: [
          { label: 'Immediate Step', value: 'Hydrate & Rest' },
          { label: 'Monitor Every', value: '4 Hours' },
          { label: 'See Clinician If', value: '> 39°C or > 48h' },
        ],
        items: [
          {
            id: 'ms-1',
            title: 'City Central Walk-In Clinic',
            subtitle: 'General Practice · Same-day fever & symptom evaluation',
            badge: '10 min wait',
            meta: '0.8 km · Open until 21:00',
            mapsQuery: 'urgent care clinic near me',
          },
          {
            id: 'ms-2',
            title: 'Prepare for Your Visit',
            subtitle: 'Note symptom start time, max temperature, and current medications',
            badge: 'Care Tip',
            meta: 'Saves clinician intake time',
          },
        ],
        followUps: [
          'Find the nearest open doctor now',
          'Check nearby 24-hour pharmacies',
          'What warning signs need urgent ER care?',
        ],
        interactiveType: 'places',
      },
      {
        id: 'med-doctors',
        label: 'Nearest Doctors & Hospitals',
        shortLabel: 'Nearby Doctors',
        iconKey: 'hospital',
        sampleQuery: 'Find the nearest open hospital and general doctor near me',
        headline: 'Nearest Open Doctors & Hospitals',
        answer:
          'Here are the closest walk-in clinics, general doctors, and 24-hour hospitals with live map directions so you can head straight there or call ahead.',
        highlights: [
          { label: 'Nearest Clinic', value: '0.8 km · Open' },
          { label: '24h Hospital ER', value: '2.1 km · 24/7' },
          { label: 'Same-Day GP', value: 'Available Today' },
        ],
        items: [
          {
            id: 'md-1',
            title: 'Metro Urgent Care & Family Doctors',
            subtitle: 'Walk-in GP, labs & rapid diagnostics',
            badge: '0.8 km',
            meta: 'Open Now · Est. 12 min wait',
            mapsQuery: 'walk in doctor clinic near me',
          },
          {
            id: 'md-2',
            title: 'General Medical Center (24/7 ER)',
            subtitle: 'Full emergency department, imaging & specialists',
            badge: '2.1 km',
            meta: 'Open 24 Hours',
            mapsQuery: '24 hour hospital emergency room near me',
          },
          {
            id: 'md-3',
            title: 'Harbor Dermatology & Internal Medicine',
            subtitle: 'Board-certified specialists · Afternoon appointments',
            badge: '1.5 km',
            meta: 'Next slot today 15:30',
            mapsQuery: 'dermatologist doctor near me',
          },
        ],
        followUps: [
          'Find a 24-hour pharmacy nearby',
          'Pediatrician open this afternoon',
          'Check my symptoms before going',
        ],
        interactiveType: 'places',
      },
      {
        id: 'med-pharmacy',
        label: 'Nearby Pharmacies & Medications',
        shortLabel: 'Pharmacies & Rx',
        iconKey: 'pill',
        sampleQuery: 'Find a nearby 24 hour pharmacy for fever and allergy medication',
        headline: 'Nearby Pharmacies & Medication Info',
        answer:
          'Located open pharmacies near you for OTC relief and prescription pickup. Always confirm dosage and potential interactions with the on-duty pharmacist, especially if you take daily prescriptions.',
        highlights: [
          { label: 'Closest 24h Rx', value: '0.5 km · Open' },
          { label: 'Pharmacist Consult', value: 'Walk-In Free' },
          { label: 'Dosage Safety', value: 'Check Labels' },
        ],
        items: [
          {
            id: 'mp-1',
            title: 'Green Cross 24-Hour Pharmacy',
            subtitle: 'Full Rx counter, fever/pain OTC, electrolytes & inhaler stock',
            badge: 'Open 24/7',
            meta: '0.5 km · 6 min walk',
            mapsQuery: '24 hour pharmacy near me',
          },
          {
            id: 'mp-2',
            title: 'Civic Square Apothecary',
            subtitle: 'Prescription refills, allergy care & pharmacist consultation',
            badge: 'Open til 22:00',
            meta: '1.1 km · Drive-thru available',
            mapsQuery: 'pharmacy near me',
          },
        ],
        followUps: [
          'Set a medication reminder for tonight',
          'Ask about common pain reliever safety',
          'Find nearest clinic if symptoms continue',
        ],
        interactiveType: 'reminder',
        interactiveLabel: 'Set Evening Dose Reminder',
      },
      {
        id: 'med-aesthetic',
        label: 'Aesthetic & Skin Care Guide',
        shortLabel: 'Aesthetic Care',
        iconKey: 'sparkles',
        sampleQuery: 'Build a gentle daily skincare and dermatology care plan for dry sensitive skin',
        headline: 'Gentle Aesthetic & Skin Care Guide',
        answer:
          'Focus on restoring your skin barrier first: a fragrance-free gentle cleanser, ceramide-rich moisturizer on damp skin, and broad-spectrum SPF 50 every morning. Pause harsh exfoliants until redness settles.',
        highlights: [
          { label: 'Morning Routine', value: 'Cleanse · Ceramide · SPF' },
          { label: 'Evening Routine', value: 'Gentle Wash · Barrier Balm' },
          { label: 'Clinical Consult', value: 'Board-Certified Derm' },
        ],
        items: [
          {
            id: 'ma-1',
            title: 'Barrier-First Daily Routine',
            subtitle: 'Avoid high-percentage acids or retinoids while skin feels tight',
            badge: '3 Steps',
            meta: 'Visible calm in 10–14 days',
          },
          {
            id: 'ma-2',
            title: 'Licensed Dermatology & Aesthetic Clinics',
            subtitle: 'Compare board-certified dermatologists nearby',
            badge: 'Verified',
            meta: 'Open map listings & reviews',
            mapsQuery: 'board certified dermatologist aesthetic clinic near me',
          },
        ],
        followUps: [
          'What SPF works best for sensitive skin?',
          'Find a dermatologist near me',
          'Safe hydration tips after sun exposure',
        ],
        interactiveType: 'places',
      },
    ],
    starterSuggestions: [
      'I have a headache & mild fever — what should I do?',
      'Find the nearest open doctor or hospital',
      '24-hour pharmacy near me',
    ],
  },
  {
    id: 'travel',
    environmentArchetype: 'expedition-hub',
    name: 'Travel',
    shortName: 'Travel',
    accentHex: '#38bdf8',
    secondaryHex: '#facc15',
    placeholder: 'Where do you want to go? Ask for cheapest tickets, nearby taste restaurants, or budget trips…',
    greeting: 'Tell me your destination, budget, or craving — I will find the lowest-cost tickets, local taste spots on Google Maps, travel buddies, and quick itineraries.',
    theme: {
      bgHex: '#0d1524',
      execWoodTintHex: '#8d7253',
      techFloorTintHex: '#252f3c',
      keyLightHex: '#edf6ff',
      rimLightHex: '#38bdf8',
      holoColorHex: '#38bdf8',
      holoCoreHex: '#fef08a',
      propSetId: 'travel',
      glbUrl: '/models/avatars/Xbot.glb',
      assistantName: 'Atlas Travel Guide',
      assistantRole: 'Trip, Deals & Taste Navigator',
      holoScale: 2.55,
    },
    wallBoards: {
      exec: {
        title: 'LOWEST TICKET FINDS TODAY',
        subtitle: 'FLIGHTS · COASTAL RAIL · STAYS',
        rows: [
          { label: 'Lisbon Round-Trip', value: '$218', pct: 95 },
          { label: 'Istanbul Weekend', value: '$184', pct: 92 },
          { label: 'Liguria Rail + Stay', value: '$146', pct: 89 },
        ],
      },
      eng: {
        title: 'LOCAL TASTE & GOOGLE PLACES',
        subtitle: 'MATCHED TO YOUR FLAVOR PROFILE',
        rows: [
          { label: 'Coastal Seafood Gems', value: '4.8 ★', pct: 96 },
          { label: 'Hidden Local Bakeries', value: '4.9 ★', pct: 98 },
          { label: 'Budget-Friendly Eats', value: '$12–$22', pct: 91 },
        ],
      },
      qa: {
        title: 'BUDGET & TRAVEL BUDDIES',
        subtitle: 'SPLIT STAYS · LOW-COST TRIPS',
        rows: [
          { label: 'Daily Budget Mode', value: 'Under $75', pct: 93 },
          { label: 'Group Walk Tours', value: '12 Open', pct: 88 },
          { label: 'Free Scenic Viewpoints', value: '24 Pins', pct: 94 },
        ],
      },
    },
    tasks: [
      {
        id: 'travel-tickets',
        label: 'Best Tickets & Lowest Cost',
        shortLabel: 'Best Tickets',
        iconKey: 'ticket',
        sampleQuery: 'Find the cheapest round-trip ticket and low-cost stay for a 4-day trip to Lisbon',
        headline: 'Lowest-Cost Tickets & Stay Deals',
        answer:
          'Mid-week Tuesday-to-Friday flights save up to 38% compared to weekend departures. Combining a carry-on fare with a central guesthouse near metro lines keeps your 4-day total well under budget.',
        highlights: [
          { label: 'Best Fare Found', value: '$218 Round-Trip' },
          { label: 'Savings vs Avg', value: 'Save $142' },
          { label: 'Budget Stay', value: '$54 / night' },
        ],
        items: [
          {
            id: 'tt-1',
            title: 'Direct Economy + Carry-On Bundle',
            subtitle: 'Tue 08:40 → Fri 19:25 · Zero hidden bag fees',
            badge: '$218 RT',
            meta: 'Lowest window this month',
            mapsQuery: 'Lisbon Airport to Baixa metro',
          },
          {
            id: 'tt-2',
            title: 'Alfama Courtyard Guesthouse',
            subtitle: 'Walkable to trams, sunset viewpoints & local cafes',
            badge: '$54 / night',
            meta: '4.8 ★ · Free cancellation',
            mapsQuery: 'budget boutique guesthouse Alfama Lisbon',
          },
        ],
        followUps: [
          'Find authentic local restaurants nearby',
          'Switch to ultra-budget under $65/day',
          'Find travel buddies for a walking tour',
        ],
        interactiveType: 'places',
      },
      {
        id: 'travel-restaurants',
        label: 'Nearby Taste Restaurants',
        shortLabel: 'Taste & Maps',
        iconKey: 'utensils',
        sampleQuery: 'Find nearby authentic restaurants matching my taste for grilled seafood and cozy local cafes',
        headline: 'Nearby Restaurants Matching Your Taste',
        answer:
          'Skipped tourist traps and picked highly rated neighborhood kitchens known for fresh grilled seafood, warm local breads, and relaxed atmosphere — tap any spot to open directly in Google Maps.',
        highlights: [
          { label: 'Taste Match', value: '97% Local Gems' },
          { label: 'Price Range', value: '$14 – $24' },
          { label: 'Walk Distance', value: 'Within 10 min' },
        ],
        items: [
          {
            id: 'tr-1',
            title: 'Osteria & Charcoal Grill Kitchen',
            subtitle: 'Fresh daily catch, wood-fired flatbread & local citrus',
            badge: '4.8 ★',
            meta: '350 m away · $$ · Open Now',
            mapsQuery: 'best local grilled seafood restaurant near me',
          },
          {
            id: 'tr-2',
            title: 'Old Quarter Spice & Slow-Cooked Tavern',
            subtitle: 'Family recipes, hearty vegetarian & aromatic stews',
            badge: '4.9 ★',
            meta: '520 m away · $ · Cozy patio',
            mapsQuery: 'authentic local neighborhood restaurant near me',
          },
          {
            id: 'tr-3',
            title: 'Corner Roastery & Artisan Pastry Bar',
            subtitle: 'Single-origin espresso & warm cardamom pastries',
            badge: '4.8 ★',
            meta: '240 m away · $ · Open late',
            mapsQuery: 'specialty coffee bakery near me',
          },
        ],
        followUps: [
          'Show budget eats under $15 near me',
          'Find rooftop coffee spots with a view',
          'Plan an evening walking route between spots',
        ],
        interactiveType: 'places',
      },
      {
        id: 'travel-buddies',
        label: 'Travel Buddies & Shared Trips',
        shortLabel: 'Travel Buddies',
        iconKey: 'users',
        sampleQuery: 'Find friendly travel buddies to split costs and explore food markets together',
        headline: 'Travel Companions & Shared Cost Ideas',
        answer:
          'Joining small verified day-groups and splitting airport transfers or boutique apartments cuts solo travel costs by 35–45% while keeping your schedule flexible.',
        highlights: [
          { label: 'Split Savings', value: '~40% Lower Cost' },
          { label: 'Local Meetups', value: '4 Today' },
          { label: 'Vibe Match', value: 'Food & Slow Walk' },
        ],
        items: [
          {
            id: 'tb-1',
            title: 'Sunset Harbor & Food Market Walk (6 travelers)',
            subtitle: 'Small casual group visiting 3 neighborhood tastings & viewpoint',
            badge: 'Free / Pay-what-you-eat',
            meta: 'Starts 17:30 · Verified host',
            mapsQuery: 'local food market walking tour near me',
          },
          {
            id: 'tb-2',
            title: 'Shared Coastal Day-Trip Van (3 seats left)',
            subtitle: 'Split transport for cliffside villages & beach swim stop',
            badge: '$19 / person',
            meta: 'Tomorrow 09:00 · Flexible return',
          },
        ],
        followUps: [
          'Build a 48-hour low-cost weekend trip',
          'Compare train vs shared van cost',
          'Find budget-friendly dinner spots',
        ],
        interactiveType: 'places',
      },
      {
        id: 'travel-budget',
        label: 'Low-Cost & Budget Trip Ideas',
        shortLabel: 'Budget Trips',
        iconKey: 'map',
        sampleQuery: 'Give me a low-cost 48-hour trip plan under $180 total',
        headline: 'Low-Cost 48-Hour Trip Plan',
        answer:
          'Packed 2 full days with scenic public transit passes, free golden-hour viewpoints, local bakery breakfasts, and an indoor gallery backup if it rains — total spend around $155.',
        highlights: [
          { label: '48h Total Est.', value: '$155 All-In' },
          { label: 'Transit Pass', value: '$12 Unlimited' },
          { label: 'Free Highlights', value: '6 Scenic Stops' },
        ],
        items: [
          {
            id: 'tbg-1',
            title: 'Day 1: Historic Tram + Market Lunch + Cliff Sunset',
            subtitle: 'Morning harbor loop, $9 market lunch & free panoramic terrace',
            badge: '$42 / day',
            meta: '6 km easy walk',
            mapsQuery: 'scenic sunset viewpoint near me',
          },
          {
            id: 'tbg-2',
            title: 'Day 2: Botanical Garden + Hidden Alley Cafes',
            subtitle: 'Free morning garden entry, local bakery & riverside music',
            badge: '$36 / day',
            meta: 'Includes indoor museum rain swap',
            mapsQuery: 'botanical garden park near me',
          },
        ],
        followUps: [
          'Find the cheapest flight to start this trip',
          'Recommend nearby local restaurants',
          'Match me with budget travel buddies',
        ],
        interactiveType: 'places',
      },
    ],
    starterSuggestions: [
      'Cheapest tickets & stays for a weekend trip',
      'Nearby restaurants matching my taste on Maps',
      'Plan a low-cost trip with travel buddies',
    ],
  },
  {
    id: 'pet',
    environmentArchetype: 'pet-sanctuary',
    name: 'Pet',
    shortName: 'Pet',
    accentHex: '#f59e0b',
    secondaryHex: '#fb923c',
    placeholder: 'Ask about your pet’s weight & diet, training games, barks/posture, or nearby pet playdates…',
    greeting: 'Tell me about your dog or cat — I can build a weight & feeding plan, guide fun training games, decode body language & sounds, or find nearby pet playdates.',
    theme: {
      bgHex: '#1e1914',
      execWoodTintHex: '#9c7852',
      techFloorTintHex: '#332e29',
      keyLightHex: '#fff5e4',
      rimLightHex: '#f59e0b',
      holoColorHex: '#fbbf24',
      holoCoreHex: '#fff7d6',
      propSetId: 'pet',
      glbUrl: '/models/avatars/RobotExpressive.glb',
      assistantName: 'Paws Companion Guide',
      assistantRole: 'Pet Care, Play & Playdates',
      holoScale: 2.42,
    },
    wallBoards: {
      exec: {
        title: 'DAILY PET CARE & DIET',
        subtitle: 'PORTIONS · HYDRATION · WEIGHT',
        rows: [
          { label: 'Daily Calories', value: '740 kcal', pct: 92 },
          { label: 'Fresh Water Goal', value: '650 ml', pct: 86 },
          { label: 'Healthy Treat Cap', value: 'Max 10%', pct: 95 },
        ],
      },
      eng: {
        title: 'PLAY, TRAINING & SIGNALS',
        subtitle: 'ENRICHMENT · SOUND & POSTURE',
        rows: [
          { label: 'Play & Sniff Time', value: '45 min', pct: 88 },
          { label: 'Mood Reading', value: 'Happy & Calm', pct: 94 },
          { label: 'Recall Practice', value: '10 min', pct: 82 },
        ],
      },
      qa: {
        title: 'NEARBY PET PLAYDATES',
        subtitle: 'FENCED PARKS · PET PATIOS',
        rows: [
          { label: 'Cedar Dog Park', value: '0.7 km', pct: 96 },
          { label: 'Friendly Buddies', value: '5 Active', pct: 90 },
          { label: 'Pet-Friendly Cafe', value: '0.4 km', pct: 94 },
        ],
      },
    },
    tasks: [
      {
        id: 'pet-diet',
        label: 'Weight & Feeding Diet',
        shortLabel: 'Weight & Diet',
        iconKey: 'scale',
        sampleQuery: 'Create a healthy daily feeding and weight plan for my 14kg active dog',
        headline: 'Balanced Weight & Feeding Schedule',
        answer:
          'For a healthy 14 kg adult dog with moderate daily walks, aim for ~740 kcal/day split into two measured meals (morning & evening) using a slow feeder, keeping treats under 70 kcal and fresh water topped up.',
        highlights: [
          { label: 'Daily Target', value: '740 kcal' },
          { label: 'Meal Split', value: '08:00 & 18:30' },
          { label: 'Treat Budget', value: 'Max 70 kcal' },
        ],
        items: [
          {
            id: 'pd-1',
            title: 'Measured 2-Meal Routine + Slow Feeder',
            subtitle: 'High-protein kibble or fresh lean protein + safe crunchy carrot/blueberry treats',
            badge: 'Healthy Weight',
            meta: 'Weigh weekly to track smooth progress',
          },
          {
            id: 'pd-2',
            title: 'Nearby Holistic Pet Supply & Vet Nutritionist',
            subtitle: 'Find quality food, dental chews & weight check scales nearby',
            badge: 'Nearby',
            meta: 'Open local pet stores on Maps',
            mapsQuery: 'pet store and veterinary clinic near me',
          },
        ],
        followUps: [
          'Set daily feeding & water reminders',
          'Safe human snacks for dogs and cats',
          'Plan a 15-minute calorie-burning play session',
        ],
        interactiveType: 'reminder',
        interactiveLabel: 'Enable Feeding & Water Reminder',
      },
      {
        id: 'pet-play',
        label: 'Play & Training Games',
        shortLabel: 'Play & Training',
        iconKey: 'bone',
        sampleQuery: 'Give me a fun 15-minute indoor play and training routine to tire out my pet',
        headline: '15-Minute Play & Positive Training',
        answer:
          'Mental sniffing tires pets faster than endless fetch! Try 5 minutes of "Find the Treat" towel puzzles, 5 minutes of gentle recall + sit-stay rewards, and 5 minutes of calm mat settle.',
        highlights: [
          { label: 'Duration', value: '15 Min · 3 Games' },
          { label: 'Mental Burn', value: 'High Enrichment' },
          { label: 'Reward Style', value: 'Positive & Calm' },
        ],
        items: [
          {
            id: 'pp-1',
            title: 'Round 1: Rolled-Towel Sniff Safari (5 min)',
            subtitle: 'Hide 6 tiny kibble pieces in a rolled towel to activate natural scent drive',
            badge: 'Zero Gear',
            meta: 'Great for rainy days or apartments',
          },
          {
            id: 'pp-2',
            title: 'Round 2: Rapid Recall & Spin Cue (5 min)',
            subtitle: 'Call name cheerfully from another room, reward immediately, end with calm settle',
            badge: 'Bonding',
            meta: 'Builds reliable off-leash focus',
          },
        ],
        followUps: [
          'Decode my pet’s excited barking & tail wag',
          'Find a fenced dog park for playdates',
          'Adjust dinner portion after extra play',
        ],
        interactiveType: 'reminder',
        interactiveLabel: 'Schedule Daily 15-Min Playtime',
      },
      {
        id: 'pet-signals',
        label: 'Body Language & Sound Decoder',
        shortLabel: 'Body & Sound',
        iconKey: 'audio',
        sampleQuery: 'My dog bows low with a loose wagging tail and short high barks — what does it mean?',
        headline: 'Body Language & Sound Meaning',
        answer:
          'A front-end play bow paired with loose wiggly hips, soft eyes, and short mid-to-high barks is a classic friendly invitation to play! In contrast, watch for lip-licking, whale-eye, or tucked tail as cues to give quiet space.',
        highlights: [
          { label: 'Likely Mood', value: 'Playful & Social' },
          { label: 'Stress Level', value: 'Very Low' },
          { label: 'Best Response', value: 'Tug Toy or Sniff Walk' },
        ],
        items: [
          {
            id: 'ps-1',
            title: 'Relaxed Signals to Celebrate',
            subtitle: 'Play bow, slow blinking (cats), soft open mouth, bouncy relaxed ears',
            badge: 'Happy Cue',
            meta: 'Great time for interactive play',
          },
          {
            id: 'ps-2',
            title: 'Calming Signals to Respect',
            subtitle: 'Repeated yawning, turning head away, pinned ears, stiff tail',
            badge: 'Needs Space',
            meta: 'Lower voice & offer a quiet cozy spot',
          },
        ],
        followUps: [
          'Why does my cat slowly blink and knead?',
          'How to calm my dog during fireworks or doorbells',
          'Start a gentle play & bonding game',
        ],
        interactiveType: 'places',
      },
      {
        id: 'pet-playdate',
        label: 'Nearby Pet Playdates & Parks',
        shortLabel: 'Pet Playdates',
        iconKey: 'paw',
        sampleQuery: 'Find fenced dog parks and friendly pet playdates near me',
        headline: 'Nearby Pet Playdates & Fenced Parks',
        answer:
          'Found nearby shaded off-leash parks and pet-friendly patios ideal for safe socialization — remember fresh water and a 2-minute loose-leash sniff greeting first.',
        highlights: [
          { label: 'Closest Park', value: '0.7 km · Fenced' },
          { label: 'Peak Play Hour', value: '17:00 – 19:00' },
          { label: 'Water & Shade', value: 'Available' },
        ],
        items: [
          {
            id: 'ppd-1',
            title: 'Cedar Lawn Fenced Dog Park',
            subtitle: 'Separate small & large dog enclosures, water fountain & shade trees',
            badge: '0.7 km',
            meta: '4.8 ★ · Friendly afternoon crowd',
            mapsQuery: 'fenced dog park near me',
          },
          {
            id: 'ppd-2',
            title: 'Sunny Paws Pet-Friendly Patio Cafe',
            subtitle: 'Water bowls, pup-cups & relaxed outdoor tables for pet owners',
            badge: '0.9 km',
            meta: '4.7 ★ · Great for calm meetups',
            mapsQuery: 'dog friendly cafe patio near me',
          },
        ],
        followUps: [
          'Check post-park hydration & meal portion',
          'Playdate body language safety tips',
          'Set a weekly park reminder',
        ],
        interactiveType: 'places',
      },
    ],
    starterSuggestions: [
      'Daily weight & feeding plan for my pet',
      'Decode my pet’s barking & body language',
      'Find nearby fenced parks & pet playdates',
    ],
  },
  {
    id: 'music',
    environmentArchetype: 'audio-studio',
    name: 'Music',
    shortName: 'Music',
    accentHex: '#c084fc',
    secondaryHex: '#6366f1',
    placeholder: 'What do you want to listen to? Ask for a mood mix, focus audio, or live room with friends…',
    greeting: 'Tell me your mood, activity, or favorite sound — I will queue a custom vinyl mix, start a 432Hz focus session, or open a live listening room with friends.',
    theme: {
      bgHex: '#141022',
      execWoodTintHex: '#876652',
      techFloorTintHex: '#282336',
      keyLightHex: '#f4ebff',
      rimLightHex: '#c084fc',
      holoColorHex: '#c084fc',
      holoCoreHex: '#f5d0fe',
      propSetId: 'music',
      glbUrl: '/models/avatars/Michelle.glb',
      assistantName: 'Lyra Music Guide',
      assistantRole: 'Curator & Listening Lounge',
      holoScale: 2.55,
    },
    wallBoards: {
      exec: {
        title: 'NOW PLAYING · MOOD MIXES',
        subtitle: 'WARM ANALOG · LOSSLESS AUDIO',
        rows: [
          { label: 'Midnight Jazz Vinyl', value: '98 BPM', pct: 92 },
          { label: '432Hz Deep Focus', value: '45 min', pct: 95 },
          { label: 'Sunset Persian-Chill', value: '104 BPM', pct: 89 },
        ],
      },
      eng: {
        title: 'LIVE LISTENING WITH FRIENDS',
        subtitle: 'SYNCED PLAYBACK · SHARED QUEUE',
        rows: [
          { label: 'Rooftop Lo-Fi Room', value: '6 Friends', pct: 90 },
          { label: 'Audio Quality', value: 'Lossless', pct: 98 },
          { label: 'Sync Lock', value: 'Instant', pct: 96 },
        ],
      },
      qa: {
        title: 'SOUND & ATMOSPHERE',
        subtitle: 'SPATIAL EQ · AMBIENT LAYERS',
        rows: [
          { label: 'Warm Vinyl Crackle', value: 'Subtle', pct: 76 },
          { label: 'Soft Rain Layer', value: 'Ready', pct: 84 },
          { label: 'Night Bass Balance', value: 'Smooth', pct: 92 },
        ],
      },
    },
    tasks: [
      {
        id: 'music-mood',
        label: 'Play a Mood Mix',
        shortLabel: 'Mood Mix',
        iconKey: 'disc',
        sampleQuery: 'Play a warm late-night jazz and chill electronic mix',
        headline: 'Late-Night Warm Vinyl Mix Ready',
        answer:
          'Queued a smooth 45-minute sequence blending mellow Rhodes piano, nocturnal downtempo grooves, and warm acoustic bass — tap Play to start listening right now.',
        highlights: [
          { label: 'Vibe', value: 'Warm Nocturnal' },
          { label: 'Tempo Flow', value: '94 → 106 BPM' },
          { label: 'Length', value: '12 Tracks · 48m' },
        ],
        items: [
          {
            id: 'mm-1',
            title: '01. Velvet Rain Over Harbor — Rhodes & Sub',
            subtitle: 'Warm analog tape feel · Soft brushed drums',
            badge: 'Now Cued',
            meta: '3:54 · 96 BPM',
          },
          {
            id: 'mm-2',
            title: '02. Saffron Dusk — Acoustic Oud & Ambient Pad',
            subtitle: 'Seamless harmonic transition from track 1',
            badge: 'Up Next',
            meta: '4:28 · 100 BPM',
          },
        ],
        followUps: [
          'Switch to upbeat morning coffee energy',
          'Start a 432Hz deep focus soundscape',
          'Invite friends to listen together',
        ],
        interactiveType: 'audio',
        interactiveLabel: 'Play Mood Mix',
      },
      {
        id: 'music-focus',
        label: '432Hz Focus & Calm Audio',
        shortLabel: '432Hz Focus',
        iconKey: 'waves',
        sampleQuery: 'Start a calm 432Hz instrumental focus session with light rain',
        headline: '432Hz Deep Focus Soundscape',
        answer:
          'Blended a gentle zero-vocal 432Hz harmonic pad with soft rainfall ambience designed to block background noise without pulling your attention away.',
        highlights: [
          { label: 'Focus Block', value: '45 Minutes' },
          { label: 'Ambience', value: 'Soft Rain + Pad' },
          { label: 'Vocals', value: 'None (Pure)' },
        ],
        items: [
          {
            id: 'mf-1',
            title: 'Warm 432Hz Drone + Gentle Window Rain',
            subtitle: 'Auto-softens with a calm chime when your 45-min block finishes',
            badge: 'Focus Mode',
            meta: 'Zero distractions',
          },
        ],
        followUps: [
          'Make it 25 minutes for a quick sprint',
          'Swap rain for quiet coffee shop murmur',
          'Switch to a relaxing evening playlist',
        ],
        interactiveType: 'audio',
        interactiveLabel: 'Start 432Hz Session',
      },
      {
        id: 'music-friends',
        label: 'Listen Live With Friends',
        shortLabel: 'With Friends',
        iconKey: 'radio',
        sampleQuery: 'Start a live listening room so my friends and I can share a playlist',
        headline: 'Synced Listening Room Ready',
        answer:
          'Opened your private "Midnight Vinyl Lounge" with synchronized playback and collaborative queue voting so everyone hears the exact same beat together.',
        highlights: [
          { label: 'Room Code', value: 'PETROS-842' },
          { label: 'Playback', value: 'Synced Live' },
          { label: 'Queue Mode', value: 'Everyone Adds' },
        ],
        items: [
          {
            id: 'mfr-1',
            title: 'Private Listening Lounge #842',
            subtitle: 'Share room code with friends to drop songs into the shared queue',
            badge: 'Live Ready',
            meta: 'Lossless stereo stream',
          },
        ],
        followUps: [
          'Queue a road-trip indie playlist',
          'Add chill Persian-electronic tracks',
          'Turn on low-volume background mode',
        ],
        interactiveType: 'watch-party',
        interactiveLabel: 'Open Listening Room',
      },
      {
        id: 'music-discover',
        label: 'Discover Tracks Like This',
        shortLabel: 'Discover',
        iconKey: 'sliders',
        sampleQuery: 'Recommend hidden-gem acoustic and neo-soul artists I would love',
        headline: 'Hand-Picked Hidden Gems for You',
        answer:
          'Matched three intimate indie-soul and atmospheric instrumental records with warm production and crisp live drums.',
        highlights: [
          { label: 'Match Score', value: '96% Taste Fit' },
          { label: 'Era Mix', value: 'Classic + Fresh' },
          { label: 'Duration', value: '35 Min Mini-Set' },
        ],
        items: [
          {
            id: 'mdis-1',
            title: 'Nocturne Sessions — Live Studio Tape',
            subtitle: 'Warm electric piano, upright bass & subtle string swells',
            badge: 'Hidden Gem',
            meta: '98 BPM · Analog',
          },
          {
            id: 'mdis-2',
            title: 'Mediterranean Breeze — Instrumental Trio',
            subtitle: 'Nylon guitar, soft percussion & coastal evening mood',
            badge: 'Fresh Pick',
            meta: '104 BPM · Acoustic',
          },
        ],
        followUps: [
          'Play this mini-set right now',
          'Make it more energetic for a workout',
          'Share this mix in a friend room',
        ],
        interactiveType: 'audio',
        interactiveLabel: 'Play Discovery Set',
      },
    ],
    starterSuggestions: [
      'Play a warm late-night jazz & chill mix',
      'Start a 432Hz deep focus soundscape',
      'Open a synced listening room with friends',
    ],
  },
  {
    id: 'video',
    environmentArchetype: 'cinema-soundstage',
    name: 'Video',
    shortName: 'Video',
    accentHex: '#fb923c',
    secondaryHex: '#f43f5e',
    placeholder: 'What do you want to watch? Ask for tonight’s movie pick, watch party with friends, or trivia…',
    greeting: 'Tell me your mood or who you are watching with — I will pick tonight’s best film or show, launch a synced watch party with friends, or guide scenes & filming spots.',
    theme: {
      bgHex: '#181010',
      execWoodTintHex: '#8c694c',
      techFloorTintHex: '#2f2725',
      keyLightHex: '#ffefe0',
      rimLightHex: '#fb923c',
      holoColorHex: '#fb923c',
      holoCoreHex: '#fef3c7',
      propSetId: 'video',
      glbUrl: '/models/avatars/Xbot.glb',
      assistantName: 'Lumiere Cinema Guide',
      assistantRole: 'Movies, Shows & Watch Parties',
      holoScale: 2.55,
    },
    wallBoards: {
      exec: {
        title: 'TONIGHT’S TOP PICKS',
        subtitle: 'TAILORED TO YOUR MOOD',
        rows: [
          { label: 'Cozy Mystery Thriller', value: '1h 54m', pct: 95 },
          { label: 'Mediterranean Drama', value: '2h 06m', pct: 92 },
          { label: 'Visual Sci-Fi Epic', value: '2h 18m', pct: 94 },
        ],
      },
      eng: {
        title: 'SYNCED WATCH WITH FRIENDS',
        subtitle: 'FRAME-LOCKED SCREENING ROOM',
        rows: [
          { label: 'Friday Movie Night', value: 'Ready', pct: 97 },
          { label: 'Dual Subtitles', value: 'EN / FA', pct: 95 },
          { label: 'Spoiler Shield', value: 'Active', pct: 100 },
        ],
      },
      qa: {
        title: 'CINEMA EXPERIENCE',
        subtitle: '4K HDR · FILMING LOCATIONS',
        rows: [
          { label: 'Filming Atlas Pins', value: '1,400+', pct: 93 },
          { label: 'Night Dialogue Boost', value: 'On', pct: 96 },
          { label: 'Director Trivia', value: 'Unlocked', pct: 91 },
        ],
      },
    },
    tasks: [
      {
        id: 'video-party',
        label: 'Watch With Friends',
        shortLabel: 'Watch Party',
        iconKey: 'film',
        sampleQuery: 'Start a synced movie watch party for me and 4 friends tonight',
        headline: 'Synced Friend Watch Party Ready',
        answer:
          'Created your private screening room with frame-accurate pause/play sync, subtle whisper reactions, and optional dual subtitles so everyone watches together effortlessly.',
        highlights: [
          { label: 'Room Pass', value: 'CINE-409' },
          { label: 'Sync Lock', value: 'Frame-Accurate' },
          { label: 'Subtitles', value: 'Dual Ready' },
        ],
        items: [
          {
            id: 'vp-1',
            title: 'Private Theater Room #409',
            subtitle: 'Tap Start Watch Room to invite friends and pick tonight’s title',
            badge: 'Ready Now',
            meta: '4K HDR · Smooth group chat',
          },
        ],
        followUps: [
          'Pick a gripping mystery under 2 hours',
          'Suggest a feel-good comedy for a group',
          'Enable night-mode dialogue clarity',
        ],
        interactiveType: 'watch-party',
        interactiveLabel: 'Launch Watch Party',
      },
      {
        id: 'video-pick',
        label: 'Pick Tonight’s Movie or Show',
        shortLabel: 'Tonight’s Pick',
        iconKey: 'monitor',
        sampleQuery: 'Recommend a smart, visually gorgeous movie under 2 hours for tonight',
        headline: 'Tonight’s Curated Cinema Picks',
        answer:
          'Selected two tightly paced, visually stunning films under 2 hours with zero slow filler — great solo or with friends.',
        highlights: [
          { label: 'Runtime', value: 'Under 2 Hours' },
          { label: 'Mood', value: 'Smart & Atmospheric' },
          { label: 'Rating', value: 'Critically Loved' },
        ],
        items: [
          {
            id: 'vpk-1',
            title: 'Coastal Neo-Noir Mystery (1h 52m)',
            subtitle: 'Sharp dialogue, sun-drenched seaside cinematography & twist ending',
            badge: 'Top Pick',
            meta: '4K · Subtitles & Original Audio',
          },
          {
            id: 'vpk-2',
            title: 'Warm Slice-of-Life Culinary Comedy (1h 44m)',
            subtitle: 'Feel-good energy, memorable soundtrack & cozy late-night pacing',
            badge: 'Crowd Pleaser',
            meta: 'Great for group watch parties',
          },
        ],
        followUps: [
          'Start a watch party with this pick',
          'Show me a gripping mini-series instead',
          'Explore real filming locations for classic movies',
        ],
        interactiveType: 'watch-party',
        interactiveLabel: 'Queue Tonight’s Pick',
      },
      {
        id: 'video-atlas',
        label: 'Real-World Filming Locations',
        shortLabel: 'Film Locations',
        iconKey: 'compass',
        sampleQuery: 'Show iconic Mediterranean filming locations I can explore on Google Maps',
        headline: 'Iconic Filming Locations Atlas',
        answer:
          'Explore real-world streets, coastal cliff paths, and historic squares where unforgettable cinema scenes were filmed — tap to open any landmark on Google Maps.',
        highlights: [
          { label: 'Region', value: 'Mediterranean' },
          { label: 'Best Light', value: 'Golden Hour' },
          { label: 'Map Pins', value: 'Verified Spots' },
        ],
        items: [
          {
            id: 'va-1',
            title: 'Amalfi & Positano Cliffside Terraces',
            subtitle: 'Classic European romance & heist chase backdrops',
            badge: 'Italy',
            meta: 'Open landmark coordinates on Maps',
            mapsQuery: 'Positano Amalfi Coast filming viewpoint',
          },
          {
            id: 'va-2',
            title: 'Old Istanbul Grand Bazaar Rooftops',
            subtitle: 'Legendary action sequences & twilight skyline shots',
            badge: 'Türkiye',
            meta: 'Historic rooftops & spice alleys',
            mapsQuery: 'Grand Bazaar Istanbul rooftop viewpoint',
          },
        ],
        followUps: [
          'Plan a movie-lover trip to these locations',
          'Break down cinematography of a famous scene',
          'Start a classic European cinema watch night',
        ],
        interactiveType: 'places',
      },
      {
        id: 'video-guide',
        label: 'Spoiler-Free Scene & Trivia Guide',
        shortLabel: 'Scene Guide',
        iconKey: 'clapperboard',
        sampleQuery: 'Give me spoiler-free trivia and hidden details to watch for in tonight’s film',
        headline: 'Spoiler-Free Companion Notes',
        answer:
          'Notice how warm amber lighting signals memory sequences while cool blue tones mark present time — plus listen for the recurring piano motif right before every clue appears.',
        highlights: [
          { label: 'Spoiler Shield', value: '100% Safe' },
          { label: 'Visual Clues', value: 'Color & Sound' },
          { label: 'Easter Eggs', value: '3 Fun Details' },
        ],
        items: [
          {
            id: 'vg-1',
            title: 'Hidden Visual Motif Watchlist',
            subtitle: 'Subtle mirror reflections & doorway framing foreshadow Act 2 without spoiling the plot',
            badge: 'Zero Spoilers',
            meta: 'Enhances first-time viewing',
          },
        ],
        followUps: [
          'Start watching with friends now',
          'Recommend another movie by the same vibe',
          'Turn on late-night clear dialogue tip',
        ],
        interactiveType: 'watch-party',
        interactiveLabel: 'Open Companion Mode',
      },
    ],
    starterSuggestions: [
      'Start a synced movie watch party with friends',
      'Pick a smart movie under 2 hours for tonight',
      'Show iconic real-world filming locations',
    ],
  },
  {
    id: 'gameria',
    environmentArchetype: 'esports-arena',
    name: 'AIGameria',
    shortName: 'AIGameria',
    accentHex: '#60a5fa',
    secondaryHex: '#a78bfa',
    placeholder: 'Ask for game tips, puzzle hints, controller setup, or launch your next gaming session…',
    greeting: 'Tell me what game you are playing, where you are stuck, or what controller setup you need — I will guide your session with zero spoilers.',
    theme: {
      bgHex: '#0c111e',
      execWoodTintHex: '#7d6654',
      techFloorTintHex: '#232838',
      keyLightHex: '#e8efff',
      rimLightHex: '#60a5fa',
      holoColorHex: '#38bdf8',
      holoCoreHex: '#c4b5fd',
      propSetId: 'gameria',
      glbUrl: '/models/avatars/Soldier.glb',
      assistantName: 'Vanguard Game Coach',
      assistantRole: 'Live Play, Hints & Controller Guide',
      holoScale: 2.55,
    },
    wallBoards: {
      exec: {
        title: 'YOUR GAMING SESSION',
        subtitle: 'SPOILER-FREE COACH · CO-OP READY',
        rows: [
          { label: 'Hint Mode', value: 'Spoiler-Safe', pct: 100 },
          { label: 'Controller Profile', value: 'DualSense Pro', pct: 94 },
          { label: 'Squad Voice', value: 'Ready', pct: 92 },
        ],
      },
      eng: {
        title: 'CONTROLLER & AIM TUNING',
        subtitle: 'DUALSENSE · XBOX · PC KEYBINDS',
        rows: [
          { label: 'Inner Deadzone', value: '4% Crisp', pct: 95 },
          { label: 'Response Curve', value: 'Linear', pct: 92 },
          { label: 'Trigger Mode', value: 'Quick Pull', pct: 96 },
        ],
      },
      qa: {
        title: 'LIVE MODE & BOSS GUIDE',
        subtitle: 'PARRY WINDOWS · PUZZLE CLUES',
        rows: [
          { label: 'Boss Counter Cue', value: 'Audio + Flash', pct: 95 },
          { label: 'Co-Op Lobbies', value: 'Open Now', pct: 89 },
          { label: 'Chill / Ranked', value: 'Balanced', pct: 93 },
        ],
      },
    },
    tasks: [
      {
        id: 'game-coach',
        label: 'Spoiler-Free Puzzle & Boss Coach',
        shortLabel: 'Game Coach',
        iconKey: 'brain',
        sampleQuery: 'Give me a spoiler-free hint for a tough boss phase and dodge timing',
        headline: 'Spoiler-Free Boss & Puzzle Coach',
        answer:
          'Watch the weapon shoulder raise rather than the blade tip — dodge inward-left on the second beat, punish with two quick strikes, and save stamina for the follow-up sweep.',
        highlights: [
          { label: 'Hint Level', value: 'Gentle · No Spoilers' },
          { label: 'Dodge Direction', value: 'Inward Left' },
          { label: 'Punish Window', value: '2 Quick Hits' },
        ],
        items: [
          {
            id: 'gc-1',
            title: 'Step 1: Read the Telegraph (Audio + Shoulder)',
            subtitle: 'A subtle metallic chime plays 0.5s before the unblockable lunge',
            badge: 'Pro Tip',
            meta: 'Works consistently in Phase 1 & 2',
          },
          {
            id: 'gc-2',
            title: 'Step 2: Safe Healing Window',
            subtitle: 'Heal immediately after the 3-hit combo finishes, never at neutral distance',
            badge: 'Survival',
            meta: 'Prevents input-read lunges',
          },
        ],
        followUps: [
          'Give me a slightly stronger hint for this puzzle',
          'Tune my controller for faster dodging',
          'Start a relaxed co-op session',
        ],
        interactiveType: 'gaming-session',
        interactiveLabel: 'Start Live Coach Mode',
      },
      {
        id: 'game-controller',
        label: 'Controller Setup & Remap Help',
        shortLabel: 'Controller Help',
        iconKey: 'gamepad',
        sampleQuery: 'Help me set up my DualSense or Xbox controller for smoother aiming and less stick drift',
        headline: 'Controller Ergonomics & Aim Guide',
        answer:
          'Mapping Jump or Dodge to L1/LB lets you keep your right thumb on the camera stick during intense fights. Set inner deadzone to 4–5% to stop drift while keeping micro-aim snappy.',
        highlights: [
          { label: 'Best Layout', value: 'Bumper Jump/Dodge' },
          { label: 'Deadzone', value: '4% – 5%' },
          { label: 'Triggers', value: 'Instant Hair-Pull' },
        ],
        items: [
          {
            id: 'gct-1',
            title: 'Action / FPS Smooth Aim Preset',
            subtitle: 'Linear stick curve · Horizontal 6 / Vertical 5 · Aim-down-sight 0.75x',
            badge: 'DualSense / Xbox',
            meta: 'Comfortable for long sessions',
          },
          {
            id: 'gct-2',
            title: 'RPG & Story Ergonomic Layout',
            subtitle: 'Toggle sprint on L3, quick-heal on D-pad up, gentle haptics enabled',
            badge: 'Comfort',
            meta: 'Reduces thumb fatigue',
          },
        ],
        followUps: [
          'Fix subtle right-stick drift',
          'Recommend best beginner settings for FPS',
          'Launch a chill gaming session now',
        ],
        interactiveType: 'gaming-session',
        interactiveLabel: 'Apply Controller Guide',
      },
      {
        id: 'game-session',
        label: 'Launch Mode & Co-Op Session',
        shortLabel: 'Start Session',
        iconKey: 'radar',
        sampleQuery: 'Help me pick a fun 30-minute co-op or solo gaming session right now',
        headline: 'Quick 30-Minute Session Picks',
        answer:
          'Picked two high-fun, low-friction session modes you can jump into right now — whether you want relaxed solo exploration or fast 2-player co-op action.',
        highlights: [
          { label: 'Session Length', value: '25 – 35 Min' },
          { label: 'Difficulty', value: 'Adaptive Fun' },
          { label: 'Co-Op Ready', value: 'Invite Link Ready' },
        ],
        items: [
          {
            id: 'gs-1',
            title: 'Co-Op Arena Rush (2–4 Players)',
            subtitle: 'Quick 12-minute rounds with instant revive and shared objectives',
            badge: 'Co-Op',
            meta: 'Zero sweaty grind · Instant fun',
          },
          {
            id: 'gs-2',
            title: 'Story Explorer — Side Quest Run',
            subtitle: 'Atmospheric puzzle shrine & scenic traversal at your own pace',
            badge: 'Solo Chill',
            meta: 'Perfect evening unwind',
          },
        ],
        followUps: [
          'Open voice squad callout helper',
          'Check controller layout before starting',
          'Give me a spoiler-free tip for my current quest',
        ],
        interactiveType: 'gaming-session',
        interactiveLabel: 'Launch Session Now',
      },
      {
        id: 'game-voice',
        label: 'Voice Tips & Team Callouts',
        shortLabel: 'Voice Assist',
        iconKey: 'mic',
        sampleQuery: 'Turn on hands-free voice tips while I play',
        headline: 'Hands-Free Voice Companion Ready',
        answer:
          'Speak anytime mid-game without pausing — ask for a quick crafting recipe, puzzle clue, weak-point tip, or countdown timer while keeping both hands on your controller.',
        highlights: [
          { label: 'Hands-Free', value: 'Voice Active' },
          { label: 'Response Speed', value: 'Instant' },
          { label: 'Distraction', value: 'Whisper Concise' },
        ],
        items: [
          {
            id: 'gv-1',
            title: 'Try Saying Mid-Game:',
            subtitle: '"How do I counter the shield knight?" or "Start a 60-second respawn timer"',
            badge: 'Voice Ready',
            meta: 'Short answers while you stay in flow',
          },
        ],
        followUps: [
          'Give me a boss parry tip',
          'Show DualSense controller remap',
          'Pick a quick co-op mode to play',
        ],
        interactiveType: 'gaming-session',
        interactiveLabel: 'Enable Voice Companion',
      },
    ],
    starterSuggestions: [
      'Give me a spoiler-free hint for a tough boss',
      'Optimize my DualSense or Xbox controller',
      'Pick a fun 30-minute co-op gaming session',
    ],
  },
];

export function getDomainConfig(domainId: DomainId): ConsumerDomainConfig {
  return CONSUMER_DOMAINS.find((d) => d.id === domainId) ?? CONSUMER_DOMAINS[0];
}

export function getConsumerCameraPose(focus: CameraFocus): CameraPose {
  return CONSUMER_CAMERA_POSES[focus] ?? CONSUMER_CAMERA_POSES.assistant;
}

/**
 * Advances bottom-to-top hologram materialization progress smoothly from 0 -> 1.
 */
export function advanceHologramProgress(current: number, dtSeconds: number): number {
  const safeCurrent = Number.isFinite(current) ? Math.max(0, Math.min(1, current)) : 0;
  if (safeCurrent >= 1) return 1;
  const safeDt = Number.isFinite(dtSeconds) ? Math.max(0, Math.min(0.15, dtSeconds)) : 0;
  const next = safeCurrent + safeDt * 0.78;
  return Math.min(1, Number(next.toFixed(5)));
}

export function buildGoogleMapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export interface ConsumerExecutionResult {
  domainId: DomainId;
  taskId: string;
  query: string;
  headline: string;
  answer: string;
  highlights: { label: string; value: string }[];
  items: ConsumerPlaceItem[];
  followUps: string[];
  disclaimer?: string;
  interactiveType?: ConsumerTask['interactiveType'];
  interactiveLabel?: string;
}

const DOMAIN_KEYWORDS: { id: DomainId; terms: string[] }[] = [
  {
    id: 'medical',
    terms: [
      'medical', 'doctor', 'hospital', 'clinic', 'symptom', 'fever', 'headache',
      'pain', 'cough', 'pharmacy', 'medication', 'medicine', 'pill', 'skin',
      'acne', 'dermatologist', 'aesthetic', 'health', 'allergy', 'sick', 'fatigue',
    ],
  },
  {
    id: 'travel',
    terms: [
      'travel', 'flight', 'ticket', 'cheapest', 'cheap', 'hotel', 'stay',
      'restaurant', 'food', 'eat', 'seafood', 'coffee', 'taste', 'trip',
      'vacation', 'weekend', 'buddy', 'buddies', 'budget', 'lisbon', 'istanbul',
      'paris', 'italy', 'liguria', 'train', 'airport',
    ],
  },
  {
    id: 'pet',
    terms: [
      'pet', 'dog', 'cat', 'puppy', 'kitten', 'bark', 'meow', 'purr', 'tail',
      'weight', 'diet', 'feed', 'feeding', 'kibble', 'treat', 'playdate',
      'park', 'leash', 'train', 'training', 'vet', 'paw',
    ],
  },
  {
    id: 'music',
    terms: [
      'music', 'song', 'playlist', 'mix', 'vinyl', 'jazz', '432hz', 'focus',
      'listen', 'audio', 'track', 'lofi', 'lo-fi', 'chill', 'beat', 'artist',
    ],
  },
  {
    id: 'video',
    terms: [
      'video', 'movie', 'film', 'show', 'series', 'watch', 'cinema', 'party',
      'thriller', 'comedy', 'scene', 'trivia', 'location', 'filming', 'subtitles',
    ],
  },
  {
    id: 'gameria',
    terms: [
      'gameria', 'game', 'gaming', 'boss', 'puzzle', 'controller', 'dualsense',
      'xbox', 'playstation', 'aim', 'drift', 'co-op', 'coop', 'squad', 'fps', 'rpg',
    ],
  },
];

export function executeConsumerRequest(
  rawQuery: string,
  activeDomainId: DomainId,
  explicitTaskId?: string,
): ConsumerExecutionResult {
  const cleanQuery = rawQuery.trim();
  const lower = cleanQuery.toLowerCase();

  // 1. Determine target domain (explicit task keeps active domain; natural query can auto-route!)
  let targetDomain = getDomainConfig(activeDomainId);
  if (!explicitTaskId && lower.length > 0) {
    let bestScore = 0;
    let bestDomainId: DomainId | null = null;
    for (const entry of DOMAIN_KEYWORDS) {
      let score = 0;
      for (const term of entry.terms) {
        if (lower.includes(term)) {
          score += term.length > 4 ? 2 : 1;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestDomainId = entry.id;
      }
    }
    if (bestDomainId && bestScore > 0) {
      targetDomain = getDomainConfig(bestDomainId);
    }
  }

  // 2. Match best task inside targetDomain
  let matchedTask =
    (explicitTaskId
      ? targetDomain.tasks.find((t) => t.id === explicitTaskId)
      : undefined) ?? targetDomain.tasks[0];

  if (!explicitTaskId && lower.length > 0) {
    let bestTaskScore = -1;
    const tokens = lower.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
    for (const task of targetDomain.tasks) {
      const hay = `${task.label} ${task.shortLabel} ${task.sampleQuery} ${task.headline} ${task.followUps.join(' ')}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (task.label.toLowerCase().includes(tok)) score += 3;
        else if (hay.includes(tok)) score += 1;
      }
      if (score > bestTaskScore) {
        bestTaskScore = score;
        matchedTask = task;
      }
    }
  }

  // 3. Personalize map query if user typed a specific destination/food/place
  const items = matchedTask.items.map((item) => {
    if (!item.mapsQuery || !cleanQuery || explicitTaskId) return item;
    if (targetDomain.id === 'travel' && (matchedTask.id === 'travel-restaurants' || matchedTask.id === 'travel-tickets')) {
      return {
        ...item,
        mapsQuery: `${cleanQuery} ${item.title}`.slice(0, 90),
      };
    }
    return item;
  });

  const personalizedAnswer =
    cleanQuery && !explicitTaskId
      ? `For "${cleanQuery}": ${matchedTask.answer}`
      : matchedTask.answer;

  return {
    domainId: targetDomain.id,
    taskId: matchedTask.id,
    query: cleanQuery || matchedTask.sampleQuery,
    headline: matchedTask.headline,
    answer: personalizedAnswer,
    highlights: matchedTask.highlights,
    items,
    followUps: matchedTask.followUps,
    disclaimer: targetDomain.disclaimer,
    interactiveType: matchedTask.interactiveType,
    interactiveLabel: matchedTask.interactiveLabel,
  };
}
