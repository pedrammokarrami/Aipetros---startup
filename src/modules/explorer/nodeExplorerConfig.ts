import type { DomainId } from '../isometric/startupPresets';

export interface ExplorerNodeItem {
  id: string;
  category: string;
  code: string;
  title: string;
  subFilters: string[];
  summary: string;
  durationOrMeta: string;
  actionQuery: string;
  steps: string[];
  mapsQuery?: string;
}

export interface DomainExplorerConfig {
  domainId: DomainId;
  /**
   * When set (e.g. 'https://aigameria.com'), the 3-char search trigger seamlessly
   * renders this live external site instead of the native Node Explorer.
   * Any domain can be promoted to a live external URL with this single config flag.
   */
  externalUrl?: string;
  brandTitle: string;
  versionBadge: string;
  contextBadge: string;
  personaCode: string;
  allPrimaryLabel: string;
  gridTitle: string;
  gridSubtitle: string;
  searchPlaceholder: string;
  stageButtonLabel: string;
  primaryCtaLabel: string;
  primaryCategories: string[];
  subFilters: string[];
  nodes: ExplorerNodeItem[];
}

export const EXPLORER_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'fa', label: 'فارسی' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ja', label: '日本語' },
] as const;

export type ExplorerLangCode = (typeof EXPLORER_LANGUAGES)[number]['code'];

export const EXPLORER_TRIGGER_MIN_CHARS = 3;

export function shouldTriggerExplorer(query: string): boolean {
  return query.trim().length >= EXPLORER_TRIGGER_MIN_CHARS;
}

export function buildExternalExplorerUrl(
  externalUrl: string | undefined,
  query: string,
): string | null {
  if (!externalUrl) return null;
  const trimmed = query.trim();
  const base = externalUrl.replace(/\/+$/, '');
  if (!trimmed) return base;
  return `${base}/?q=${encodeURIComponent(trimmed)}`;
}

export function filterExplorerNodes(
  nodes: ExplorerNodeItem[],
  primaryCategory: string,
  allPrimaryLabel: string,
  subFilter: string,
  query: string,
): ExplorerNodeItem[] {
  const q = query.trim().toLowerCase();
  return nodes.filter((node) => {
    const matchesPrimary =
      primaryCategory === allPrimaryLabel || node.category === primaryCategory;
    if (!matchesPrimary) return false;

    const matchesSub = subFilter === 'All' || node.subFilters.includes(subFilter);
    if (!matchesSub) return false;

    if (!q) return true;
    const haystack = [
      node.category,
      node.code,
      node.title,
      node.title.replace(/-/g, ' '),
      node.summary,
      ...node.subFilters,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export const DOMAIN_EXPLORER_CONFIGS: Record<DomainId, DomainExplorerConfig> = {
  gameria: {
    domainId: 'gameria',
    externalUrl: 'https://aigameria.com',
    brandTitle: 'AIGAMERIA',
    versionBadge: 'V 2.11',
    contextBadge: 'PS5',
    personaCode: 'VANGUARD',
    allPrimaryLabel: 'All Games',
    gridTitle: 'All Games',
    gridSubtitle: 'Live external AIGameria tactical studio.',
    searchPlaceholder: 'Search skills, maps, tactics…',
    stageButtonLabel: 'Tactical Stage',
    primaryCtaLabel: 'Enter Coaching Room',
    primaryCategories: ['All Games'],
    subFilters: ['All'],
    nodes: [],
  },
  medical: {
    domainId: 'medical',
    brandTitle: 'ARIA MEDICAL',
    versionBadge: 'V 1.0',
    contextBadge: 'CARE',
    personaCode: 'ARIA',
    allPrimaryLabel: 'All Care',
    gridTitle: 'All Care',
    gridSubtitle: 'Select any clinical guidance node to trace safe care steps and open ARIA.',
    searchPlaceholder: 'Search symptoms, meds, skin, labs…',
    stageButtonLabel: 'Care Stage',
    primaryCtaLabel: 'Open Consultation Room',
    primaryCategories: ['All Care', 'SYMPTOMS', 'DERMA', 'RX-MEDS', 'LABS', 'FIRST-AID'],
    subFilters: ['All', 'Urgent Triage', 'Skin & Aesthetic', 'Daily Wellness', 'Pharmacy'],
    nodes: [
      {
        id: 'med-n1',
        category: 'SYMPTOMS',
        code: 'T-01',
        title: 'headache-fever-triage',
        subFilters: ['Urgent Triage', 'Daily Wellness'],
        summary:
          'Structured hydration, temperature tracking, and red-flag escalation checklist for fever with headache.',
        durationOrMeta: '3 min brief · Non-diagnostic',
        actionQuery: 'I have a headache and mild fever — safe steps and nearest walk-in clinic',
        steps: [
          'Record baseline temperature and symptom onset time.',
          'Hydrate with electrolyte fluids and rest in a dim, cool room.',
          'Seek urgent medical evaluation for stiff neck, rash, or fever > 39°C.',
        ],
        mapsQuery: 'urgent care clinic open now near me',
      },
      {
        id: 'med-n2',
        category: 'DERMA',
        code: 'T-01',
        title: 'acne-barrier-protocol',
        subFilters: ['Skin & Aesthetic', 'Daily Wellness'],
        summary:
          'Gentle evening ceramide repair and non-comedogenic cleanser routine without harsh acid stacking.',
        durationOrMeta: 'AM/PM routine · Gentle care',
        actionQuery: 'Build a gentle acne and skin barrier care routine for sensitive skin',
        steps: [
          'Use a fragrance-free pH-balanced cleanser twice daily.',
          'Apply lightweight niacinamide or ceramide moisturizer on damp skin.',
          'Protect daily with broad-spectrum SPF 30+ mineral sunscreen.',
        ],
      },
      {
        id: 'med-n3',
        category: 'RX-MEDS',
        code: 'T-01',
        title: 'drug-interaction-check',
        subFilters: ['Pharmacy', 'Urgent Triage'],
        summary:
          'Verify timing windows, food interactions, and pharmacist questions before combining OTC or Rx meds.',
        durationOrMeta: '24h Pharmacy · Safety check',
        actionQuery: 'Check safe medication spacing and find the nearest 24-hour pharmacy',
        steps: [
          'List active prescription, OTC, and herbal supplement doses.',
          'Avoid doubling active ingredients like acetaminophen across cold meds.',
          'Confirm spacing intervals with a licensed 24-hour pharmacist.',
        ],
        mapsQuery: '24 hour pharmacy near me',
      },
      {
        id: 'med-n4',
        category: 'LABS',
        code: 'T-01',
        title: 'blood-panel-decode',
        subFilters: ['Daily Wellness'],
        summary:
          'Plain-language reference guide to prepare doctor questions around CBC, ferritin, vitamin D, and lipid panels.',
        durationOrMeta: 'Prep guide · Clinician Q&A',
        actionQuery: 'Help me understand blood panel terms like ferritin and vitamin D to ask my doctor',
        steps: [
          'Compare results strictly against your lab’s printed reference range.',
          'Flag borderline ferritin, B12, or thyroid markers for follow-up.',
          'Bring fasting status and recent supplement notes to your appointment.',
        ],
      },
      {
        id: 'med-n5',
        category: 'FIRST-AID',
        code: 'T-01',
        title: 'burn-wound-care',
        subFilters: ['Urgent Triage', 'Pharmacy'],
        summary:
          'Immediate cool-water cooling protocol and sterile non-stick dressing guidance for minor thermal burns.',
        durationOrMeta: 'Immediate steps · Safety',
        actionQuery: 'Safe first-aid steps for a minor kitchen burn and when to visit urgent care',
        steps: [
          'Run cool (not icy) tap water gently over the area for 15–20 minutes.',
          'Never apply butter, oils, or pop intact protective blisters.',
          'Cover loosely with sterile non-adherent gauze; seek care for deep or facial burns.',
        ],
        mapsQuery: 'urgent care hospital near me',
      },
      {
        id: 'med-n6',
        category: 'SYMPTOMS',
        code: 'T-02',
        title: 'sleep-fatigue-audit',
        subFilters: ['Daily Wellness'],
        summary:
          'Circadian light timing, caffeine cut-off window, and recovery check for persistent daytime tiredness.',
        durationOrMeta: '7-day audit · Recovery',
        actionQuery: 'Build a sleep and daytime fatigue recovery plan',
        steps: [
          'Anchor morning outdoor light within 30 minutes of waking.',
          'Stop caffeine 8–10 hours before your target bedtime.',
          'Log sleep continuity for 7 days to review with a primary doctor if fatigue persists.',
        ],
      },
      {
        id: 'med-n7',
        category: 'DERMA',
        code: 'T-02',
        title: 'redness-calm-reset',
        subFilters: ['Skin & Aesthetic'],
        summary:
          'Minimalist 3-step calming protocol for reactive redness, windburn, or over-exfoliated skin.',
        durationOrMeta: '72h reset · Barrier',
        actionQuery: 'Calm irritated skin redness with a minimalist barrier routine',
        steps: [
          'Pause all retinoids, scrubs, and vitamin C serums for 5–7 days.',
          'Switch to lukewarm rinses and oat/panthenol barrier balm.',
          'Reintroduce single actives slowly after stinging subsides.',
        ],
      },
      {
        id: 'med-n8',
        category: 'RX-MEDS',
        code: 'T-02',
        title: 'allergy-season-kit',
        subFilters: ['Pharmacy', 'Daily Wellness'],
        summary:
          'Non-drowsy daytime antihistamine comparison, saline rinse timing, and pollen-peak prevention.',
        durationOrMeta: 'Seasonal care · OTC guide',
        actionQuery: 'Compare non-drowsy seasonal allergy options and nearby pharmacies',
        steps: [
          'Use isotonic saline nasal rinse after outdoor high-pollen exposure.',
          'Ask a pharmacist about second-generation non-drowsy options.',
          'Keep bedroom windows shut during dawn and late-afternoon pollen surges.',
        ],
        mapsQuery: 'pharmacy open now near me',
      },
      {
        id: 'med-n9',
        category: 'LABS',
        code: 'T-02',
        title: 'hydration-electrolyte-map',
        subFilters: ['Daily Wellness', 'Pharmacy'],
        summary:
          'Balanced sodium, potassium, and fluid replacement guide after heat exposure, workouts, or mild illness.',
        durationOrMeta: 'Fluid plan · Daily',
        actionQuery: 'Safe hydration and electrolyte balance plan for mild dehydration',
        steps: [
          'Sip small amounts steadily every 15 minutes rather than chugging.',
          'Pair plain water with low-sugar oral rehydration electrolytes.',
          'Monitor urine color (pale straw indicates steady hydration).',
        ],
      },
      {
        id: 'med-n10',
        category: 'FIRST-AID',
        code: 'T-02',
        title: 'ankle-sprain-rice',
        subFilters: ['Urgent Triage'],
        summary:
          'Early swelling control, gentle elevation, and weight-bearing check for mild ankle twists.',
        durationOrMeta: '48h mobility · Check',
        actionQuery: 'First-aid care steps for a mild sprained ankle and when to get an X-ray',
        steps: [
          'Rest the joint and elevate above heart level to reduce swelling.',
          'Apply a cloth-wrapped cold pack for 15 minutes every 2 hours.',
          'Get an X-ray if you cannot bear weight for four steps or feel bone tenderness.',
        ],
        mapsQuery: 'orthopedic urgent care near me',
      },
      {
        id: 'med-n11',
        category: 'SYMPTOMS',
        code: 'T-03',
        title: 'sore-throat-soothe',
        subFilters: ['Urgent Triage', 'Pharmacy'],
        summary:
          'Warm salt-water gargle protocol, humidity relief, and strep-screening checklist.',
        durationOrMeta: 'Comfort plan · Triage',
        actionQuery: 'Best soothing steps for a sore throat and when to test for strep',
        steps: [
          'Gargle warm salt water (1/2 tsp per glass) 3–4 times daily.',
          'Keep indoor air humidified and sip warm caffeine-free tea with honey.',
          'Test for strep if accompanied by high fever, swollen glands, and no cough.',
        ],
      },
      {
        id: 'med-n12',
        category: 'DERMA',
        code: 'T-03',
        title: 'uv-spf-shield-guide',
        subFilters: ['Skin & Aesthetic', 'Daily Wellness'],
        summary:
          'Two-finger sunscreen dosing, reapplication windows, and sensitive-eye mineral filters.',
        durationOrMeta: 'Daily shield · SPF',
        actionQuery: 'Choose a lightweight daily sunscreen for sensitive skin',
        steps: [
          'Apply two full finger-lengths for face and neck 15 minutes before sun.',
          'Reapply every 2 hours outdoors or immediately after swimming.',
          'Choose zinc oxide mineral formulas around sensitive eyes.',
        ],
      },
    ],
  },
  travel: {
    domainId: 'travel',
    brandTitle: 'ATLAS TRAVEL',
    versionBadge: 'V 1.0',
    contextBadge: 'VIP',
    personaCode: 'ATLAS',
    allPrimaryLabel: 'All Routes',
    gridTitle: 'All Routes',
    gridSubtitle: 'Select any route or city node to inspect insider hacks and launch ATLAS.',
    searchPlaceholder: 'Search flights, stays, food, visas…',
    stageButtonLabel: 'Route Stage',
    primaryCtaLabel: 'Open Travel Lounge',
    primaryCategories: ['All Routes', 'FLIGHTS', 'STAYS', 'FOOD-MAP', 'VISA', 'BUDGET'],
    subFilters: ['All', 'Weekend Escape', 'Street Food', 'City Hacks', 'Group Trip'],
    nodes: [
      {
        id: 'trv-n1',
        category: 'FLIGHTS',
        code: 'T-01',
        title: 'off-peak-fare-drop',
        subFilters: ['Weekend Escape', 'City Hacks'],
        summary:
          'Mid-week departure windows, open-jaw routing tricks, and fare-alert timing for lowest tickets.',
        durationOrMeta: 'Save 22–38% · Airfare',
        actionQuery: 'Find the cheapest off-peak flights and weekend tickets',
        steps: [
          'Compare Tuesday/Wednesday departures against early Saturday morning fares.',
          'Check nearby secondary airports with direct rail links into downtown.',
          'Lock flexible 24-hour cancellation windows when fares dip 20%+ below average.',
        ],
      },
      {
        id: 'trv-n2',
        category: 'FOOD-MAP',
        code: 'T-01',
        title: 'local-hidden-gems',
        subFilters: ['Street Food', 'Weekend Escape'],
        summary:
          'Curated neighborhood kitchens, family-run bakeries, and high-local-ratio spots away from tourist traps.',
        durationOrMeta: 'Google Maps · Taste',
        actionQuery: 'Find authentic hidden local restaurants matching my taste on Google Maps',
        steps: [
          'Filter spots 3+ blocks off main monument corridors with short seasonal menus.',
          'Visit lunch specials between 12:00 and 13:30 for freshest kitchen turnover.',
          'Pin 3 walkable dinner backups on offline Google Maps before sunset.',
        ],
        mapsQuery: 'authentic local hidden gem restaurants near me',
      },
      {
        id: 'trv-n3',
        category: 'STAYS',
        code: 'T-01',
        title: 'boutique-budget-stay',
        subFilters: ['Weekend Escape', 'Group Trip'],
        summary:
          'Design-forward neighborhood guesthouses and transit-adjacent boutique rooms under $120/night.',
        durationOrMeta: 'Smart stay · Transit',
        actionQuery: 'Find high-rated budget boutique stays near central metro lines',
        steps: [
          'Prioritize properties within a 6-minute walk of express airport rail stops.',
          'Verify quiet courtyard-facing rooms and late self check-in codes.',
          'Compare direct hotel member rates with flexible free-cancellation tiers.',
        ],
      },
      {
        id: 'trv-n4',
        category: 'BUDGET',
        code: 'T-01',
        title: '48h-city-pass',
        subFilters: ['City Hacks', 'Weekend Escape'],
        summary:
          'Break-even calculator for 48-hour transit cards, free museum hours, and zero-FX card spending.',
        durationOrMeta: '48h planner · Smart spend',
        actionQuery: 'Plan a low-cost 48-hour weekend city itinerary and transit pass',
        steps: [
          'Compare unlimited 48h contactless metro caps vs single-ride fares.',
          'Always pay in local currency at terminals to avoid dynamic conversion markups.',
          'Cluster paid museums on a single day to maximize pass value.',
        ],
      },
      {
        id: 'trv-n5',
        category: 'VISA',
        code: 'T-01',
        title: 'entry-checklist',
        subFilters: ['City Hacks', 'Group Trip'],
        summary:
          'Passport validity 6-month buffer, e-Visa PDF backup, onward ticket proof, and arrival declaration.',
        durationOrMeta: 'Pre-flight · Docs',
        actionQuery: 'Build a complete international entry and travel document checklist',
        steps: [
          'Verify passport has at least 6 months validity and 2 blank entry pages.',
          'Save offline PDFs of hotel confirmations, insurance, and e-Visa approvals.',
          'Complete digital customs arrival forms 24 hours before boarding.',
        ],
      },
      {
        id: 'trv-n6',
        category: 'FOOD-MAP',
        code: 'T-02',
        title: 'late-night-eats',
        subFilters: ['Street Food', 'City Hacks'],
        summary:
          'After-midnight ramen counters, night markets, and 24h artisan diners open after late arrivals.',
        durationOrMeta: 'Open past 23:00 · Maps',
        actionQuery: 'Best late-night street food and open restaurants near me on Maps',
        steps: [
          'Check last-order kitchen times (often 30 minutes before posted closing).',
          'Carry small local cash bills for street stalls and night markets.',
          'Use live Google Maps crowd bars to skip long queues.',
        ],
        mapsQuery: 'late night street food open now near me',
      },
      {
        id: 'trv-n7',
        category: 'FLIGHTS',
        code: 'T-02',
        title: 'carry-on-fast-track',
        subFilters: ['Weekend Escape', 'City Hacks'],
        summary:
          'Under-8kg personal-item packing system that eliminates baggage carousel waits and airline fees.',
        durationOrMeta: 'Zero check-in · Agile',
        actionQuery: 'Build a minimalist under-8kg carry-on packing list for a 4-day trip',
        steps: [
          'Use two compression cubes + one universal GaN travel adapter.',
          'Keep liquids in a quick-access top pouch for smooth security screening.',
          'Wear your heaviest jacket and walking sneakers on boarding day.',
        ],
      },
      {
        id: 'trv-n8',
        category: 'STAYS',
        code: 'T-02',
        title: 'group-loft-split',
        subFilters: ['Group Trip'],
        summary:
          'Shared multi-bedroom lofts and split-cost rules for 3–6 travel buddies exploring one city.',
        durationOrMeta: '3–6 guests · Shared',
        actionQuery: 'Plan a shared low-cost group trip with travel buddies',
        steps: [
          'Confirm true bed count (not sofa beds) and 2+ bathrooms for groups over 4.',
          'Set a transparent shared expense log before booking airport transfers.',
          'Choose central walkable neighborhoods so members can split off flexibly.',
        ],
      },
      {
        id: 'trv-n9',
        category: 'BUDGET',
        code: 'T-02',
        title: 'scenic-rail-saver',
        subFilters: ['Weekend Escape', 'Group Trip'],
        summary:
          'Advance high-speed rail saver fares, panoramic window seat picks, and station lounge access.',
        durationOrMeta: 'City-to-city · Rail',
        actionQuery: 'Find scenic low-cost rail routes for a weekend getaway',
        steps: [
          'Book intercity saver tickets 21–45 days ahead for steepest discounts.',
          'Pick upper-deck window seats facing the direction of travel.',
          'Arrive 15 minutes early—rail stations drop you straight in city center.',
        ],
      },
      {
        id: 'trv-n10',
        category: 'FOOD-MAP',
        code: 'T-03',
        title: 'specialty-coffee-trail',
        subFilters: ['Street Food', 'Weekend Escape'],
        summary:
          'Walkable morning espresso & pastry micro-roaster route with quiet Wi-Fi corners.',
        durationOrMeta: 'Morning walk · Cafes',
        actionQuery: 'Map top specialty coffee roasters and quiet cafes nearby',
        steps: [
          'Start at a single-origin pour-over bar before 09:00 rush.',
          'Pair with a neighborhood sourdough bakery within 500 meters.',
          'Save favorite cafes into a shareable Google Maps list.',
        ],
        mapsQuery: 'specialty coffee roaster cafe near me',
      },
      {
        id: 'trv-n11',
        category: 'VISA',
        code: 'T-02',
        title: 'esim-offline-setup',
        subFilters: ['City Hacks'],
        summary:
          'Pre-arrival travel eSIM activation, offline city map caching, and emergency embassy pins.',
        durationOrMeta: '5 min setup · Data',
        actionQuery: 'Prepare my offline maps and travel connectivity checklist',
        steps: [
          'Install regional travel eSIM on Wi-Fi before departure, toggle on upon landing.',
          'Download offline Google Maps bounding box for airport + city center.',
          'Cache offline translation packs for signage and menus.',
        ],
      },
      {
        id: 'trv-n12',
        category: 'BUDGET',
        code: 'T-03',
        title: 'sunset-viewpoint-loop',
        subFilters: ['Weekend Escape', 'Group Trip'],
        summary:
          'Free golden-hour hills, river promenades, and public architectural terraces.',
        durationOrMeta: 'Golden hour · Free',
        actionQuery: 'Show the best free sunset viewpoints and scenic evening walks nearby',
        steps: [
          'Arrive 35 minutes before sunset for unobstructed west-facing light.',
          'Bring a light wind layer for rooftop or coastal breezes.',
          'Link the viewpoint to a nearby dinner spot for an effortless evening.',
        ],
        mapsQuery: 'scenic sunset viewpoint park near me',
      },
    ],
  },
  pet: {
    domainId: 'pet',
    brandTitle: 'PAWS PET',
    versionBadge: 'V 1.0',
    contextBadge: 'PAW',
    personaCode: 'PAWS',
    allPrimaryLabel: 'All Care',
    gridTitle: 'All Care',
    gridSubtitle: 'Select any pet care or training node to inspect steps and launch PAWS.',
    searchPlaceholder: 'Search nutrition, training, barks, parks…',
    stageButtonLabel: 'Pet Stage',
    primaryCtaLabel: 'Open Pet Studio',
    primaryCategories: ['All Care', 'NUTRITION', 'TRAINING', 'BEHAVIOR', 'VET-CARE', 'PARKS'],
    subFilters: ['All', 'Puppy & Kitten', 'Weight Plan', 'Sound Decode', 'Playdates'],
    nodes: [
      {
        id: 'pet-n1',
        category: 'NUTRITION',
        code: 'T-01',
        title: 'daily-kcal-portion',
        subFilters: ['Weight Plan', 'Puppy & Kitten'],
        summary:
          'Accurate daily calorie and gram-scale meal portions calibrated by weight, age, and activity level.',
        durationOrMeta: 'Gram guide · Daily',
        actionQuery: 'Build a daily calorie weight and feeding portion plan for my dog',
        steps: [
          'Weigh meals on a kitchen gram scale instead of using loose scoops.',
          'Reserve 10% of daily kcal allowance strictly for training rewards.',
          'Re-check rib coverage and waist tuck every 14 days.',
        ],
      },
      {
        id: 'pet-n2',
        category: 'BEHAVIOR',
        code: 'T-01',
        title: 'bark-posture-decode',
        subFilters: ['Sound Decode', 'Puppy & Kitten'],
        summary:
          'Translate alert barks, play bows, whale-eye stress signals, and tail-height tension in seconds.',
        durationOrMeta: 'Signal guide · Instant',
        actionQuery: 'Decode my pet barking patterns, ear posture, and body language',
        steps: [
          'Read ears, mouth tension, and weight shift together—not just tail wagging.',
          'High rhythmic barks with bouncy elbows signal play invitation.',
          'Lip licking, yawning, and stiff posture ask for calm extra distance.',
        ],
      },
      {
        id: 'pet-n3',
        category: 'TRAINING',
        code: 'T-01',
        title: 'leash-recall-drill',
        subFilters: ['Playdates', 'Puppy & Kitten'],
        summary:
          '10-minute high-value name check-in and loose-leash focus game for parks and sidewalks.',
        durationOrMeta: '10 min drill · Reward',
        actionQuery: 'Give me a fun 10-minute loose-leash and recall training drill',
        steps: [
          'Start in a low-distraction hallway with pea-sized high-value treats.',
          'Mark and reward every voluntary eye check-in while walking.',
          'Practice two-person hallway recall before moving to a long line outdoors.',
        ],
      },
      {
        id: 'pet-n4',
        category: 'VET-CARE',
        code: 'T-01',
        title: 'vaccine-parasite-log',
        subFilters: ['Puppy & Kitten', 'Weight Plan'],
        summary:
          'Annual core vaccines, monthly heartworm/flea reminders, and emergency vet triage signs.',
        durationOrMeta: 'Preventive · Vet log',
        actionQuery: 'Check essential vet vaccination schedule and nearby open vet clinics',
        steps: [
          'Sync rabies, DHPP/FVRCP, and flea/tick dates on one recurring calendar.',
          'Keep microchip registration phone numbers updated after any move.',
          'Save the nearest 24-hour emergency animal hospital address offline.',
        ],
        mapsQuery: '24 hour emergency veterinary clinic near me',
      },
      {
        id: 'pet-n5',
        category: 'PARKS',
        code: 'T-01',
        title: 'fenced-play-zones',
        subFilters: ['Playdates'],
        summary:
          'Double-gated fenced off-leash lawns with separate small/large dog areas and shade water stations.',
        durationOrMeta: 'Google Maps · Parks',
        actionQuery: 'Find the cleanest fenced dog parks and pet playdates near me',
        steps: [
          'Choose double-gated parks with fresh water bowls and clear sightlines.',
          'Pause 60 seconds outside the gate to gauge group energy before entering.',
          'Keep greetings brief (3 seconds) and reward calm check-ins.',
        ],
        mapsQuery: 'fenced off leash dog park near me',
      },
      {
        id: 'pet-n6',
        category: 'TRAINING',
        code: 'T-02',
        title: 'anxiety-calm-routine',
        subFilters: ['Sound Decode', 'Puppy & Kitten'],
        summary:
          'Decompression lick-mat protocol and gradual solo-time confidence steps for nervous pets.',
        durationOrMeta: '15 min calm · Home',
        actionQuery: 'Build a gentle calming routine for separation or firework anxiety',
        steps: [
          'Offer a frozen lick mat or snuffle mat to engage soothing sniffing.',
          'Keep departures and returns low-key and predictable.',
          'Pair soft brown-noise audio with a cozy covered den bed.',
        ],
      },
      {
        id: 'pet-n7',
        category: 'NUTRITION',
        code: 'T-02',
        title: 'toxic-foods-radar',
        subFilters: ['Puppy & Kitten', 'Weight Plan'],
        summary:
          'Fast reference of unsafe household foods (grapes, xylitol, onions, chocolate) vs safe crisp treats.',
        durationOrMeta: 'Safety list · Instant',
        actionQuery: 'Which human foods are unsafe for dogs and cats vs safe healthy treats',
        steps: [
          'Strictly avoid grapes, raisins, xylitol, onions, garlic, and dark chocolate.',
          'Offer blueberries, plain cooked pumpkin, or crisp carrot coins instead.',
          'Call a 24h vet clinic immediately if accidental ingestion occurs.',
        ],
      },
      {
        id: 'pet-n8',
        category: 'BEHAVIOR',
        code: 'T-02',
        title: 'cat-purr-tail-guide',
        subFilters: ['Sound Decode'],
        summary:
          'Read slow blinks, question-mark tails, chirping, and sudden evening zoomies accurately.',
        durationOrMeta: 'Feline cues · Quick',
        actionQuery: 'Decode my cat tail posture, meows, and evening play energy',
        steps: [
          'Return slow half-blinks to signal safety and trust.',
          'Upright curved question-mark tail signals a friendly greeting.',
          'Channel pre-bed zoomies with a 10-minute wand-toy hunt followed by a snack.',
        ],
      },
      {
        id: 'pet-n9',
        category: 'TRAINING',
        code: 'T-03',
        title: 'rainy-day-scent-game',
        subFilters: ['Weight Plan', 'Playdates'],
        summary:
          'Indoor nose-work cup shuffle and towel-roll treasure hunt that tires high-energy pets mentally.',
        durationOrMeta: '12 min · Enrichment',
        actionQuery: 'Suggest indoor scent training games for a rainy day with my dog',
        steps: [
          'Roll 8 kibble pieces inside a clean cotton towel and let your pet unroll it.',
          'Graduate to hiding 3 scented treats across one room with a "find it" cue.',
          '15 minutes of nose-work equals the mental fatigue of a 45-minute walk.',
        ],
      },
      {
        id: 'pet-n10',
        category: 'VET-CARE',
        code: 'T-02',
        title: 'dental-coat-weekly',
        subFilters: ['Weight Plan', 'Puppy & Kitten'],
        summary:
          'Stress-free paw check, enzymatic brushing intro, and coat-brush cadence by fur type.',
        durationOrMeta: 'Weekly care · Coat',
        actionQuery: 'Weekly grooming, coat brushing, and dental care routine for my pet',
        steps: [
          'Touch paws and ears gently for 5 seconds paired with treats before trimming.',
          'Brush double coats down to the undercoat twice weekly to prevent mats.',
          'Use pet-specific enzymatic toothpaste—never human fluoride paste.',
        ],
      },
      {
        id: 'pet-n11',
        category: 'PARKS',
        code: 'T-02',
        title: 'pet-friendly-patios',
        subFilters: ['Playdates'],
        summary:
          'Shaded cafe patios with water bowls, calm table spacing, and settle-mat practice tips.',
        durationOrMeta: 'Social outing · Maps',
        actionQuery: 'Find pet-friendly cafe patios and pack meetup spots nearby',
        steps: [
          'Bring a lightweight foldable travel mat so your pet has a clear settle spot.',
          'Pick corner patio tables away from busy server doors.',
          'Reward quiet lying down every few minutes during the first 15 minutes.',
        ],
        mapsQuery: 'dog friendly patio cafe near me',
      },
      {
        id: 'pet-n12',
        category: 'NUTRITION',
        code: 'T-03',
        title: 'hydration-heat-check',
        subFilters: ['Weight Plan', 'Playdates'],
        summary:
          'Hot-pavement 5-second hand test, portable water cadence, and summer cooling checklist.',
        durationOrMeta: 'Summer safety · Walk',
        actionQuery: 'Summer walk safety and hydration guide for dogs in warm weather',
        steps: [
          'Hold the back of your hand on pavement for 5 seconds—if too hot, walk on grass.',
          'Shift main walks to before 09:00 or after sunset on hot days.',
          'Offer cool water every 15 minutes of active play.',
        ],
      },
    ],
  },
  music: {
    domainId: 'music',
    brandTitle: 'LYRA MUSIC',
    versionBadge: 'V 1.0',
    contextBadge: 'HIFI',
    personaCode: 'LYRA',
    allPrimaryLabel: 'All Sounds',
    gridTitle: 'All Sounds',
    gridSubtitle: 'Select any sonic node to build a mix, tune acoustics, or launch LYRA.',
    searchPlaceholder: 'Search mixes, BPM, vinyl, podcasts…',
    stageButtonLabel: 'Sound Stage',
    primaryCtaLabel: 'Open Sound Studio',
    primaryCategories: ['All Sounds', 'MOOD-MIX', 'FOCUS-432', 'VINYL', 'PODCAST', 'LIVE-ROOM'],
    subFilters: ['All', 'Late Night', 'Deep Work', 'Electronic', 'Acoustic'],
    nodes: [
      {
        id: 'mus-n1',
        category: 'MOOD-MIX',
        code: 'T-01',
        title: 'midnight-jazz-lounge',
        subFilters: ['Late Night', 'Acoustic'],
        summary:
          'Velvet Rhodes chords, upright bass walks, and subtle vinyl crackle sequenced at 78–92 BPM.',
        durationOrMeta: '52 min mix · 84 BPM',
        actionQuery: 'Build a warm midnight jazz and lo-fi vinyl lounge mix',
        steps: [
          'Open with warm muted trumpet and electric piano instrumentals.',
          'Crossfade 4 seconds between tracks to preserve nocturnal room ambience.',
          'Enable gentle warm-shelf EQ (+1.5dB at 120Hz) for intimate headphone playback.',
        ],
      },
      {
        id: 'mus-n2',
        category: 'FOCUS-432',
        code: 'T-01',
        title: 'theta-deep-flow',
        subFilters: ['Deep Work', 'Electronic'],
        summary:
          'Zero-lyric warm analog drones and rhythmic 90 BPM pulses engineered for 90-minute coding sprints.',
        durationOrMeta: '90 min sprint · Zero-lyric',
        actionQuery: 'Start a zero-lyric deep focus ambient soundscape for 90 minutes of work',
        steps: [
          'Avoid sudden vocal drops or sharp snare transients during deep work.',
          'Keep volume at conversational 55–60% for sustained cognitive stamina.',
          'Schedule a gentle harmonic fade-out chime at the 50-minute break mark.',
        ],
      },
      {
        id: 'mus-n3',
        category: 'VINYL',
        code: 'T-01',
        title: 'analog-warmth-cratedig',
        subFilters: ['Late Night', 'Acoustic'],
        summary:
          'Rare 1970s Tokyo jazz-fusion, soul pressings, and independent audiophile record shops nearby.',
        durationOrMeta: '180g Pressings · Crate dig',
        actionQuery: 'Recommend warm classic vinyl albums and independent record stores near me',
        steps: [
          'Inspect sleeve grading and matrix etchings for original analog masters.',
          'Explore Japanese jazz-fusion and ECM ambient labels for pristine dynamics.',
          'Pin local listening bars and indie record shops on Google Maps.',
        ],
        mapsQuery: 'independent vinyl record shop near me',
      },
      {
        id: 'mus-n4',
        category: 'LIVE-ROOM',
        code: 'T-01',
        title: 'synced-listening-party',
        subFilters: ['Late Night', 'Electronic'],
        summary:
          'Host a synchronized dark-glass vinyl session with live queue voting and shared tempo transitions.',
        durationOrMeta: 'Live Sync · Shared queue',
        actionQuery: 'Start a synced live music listening room with friends tonight',
        steps: [
          'Pick a cohesive BPM range (e.g., 95–112 BPM) so guest tracks blend smoothly.',
          'Queue 3 anchor opener tracks before sharing the invite link.',
          'Use subtle crossfades to keep room energy unbroken.',
        ],
      },
      {
        id: 'mus-n5',
        category: 'PODCAST',
        code: 'T-01',
        title: 'tech-mindset-shorts',
        subFilters: ['Deep Work'],
        summary:
          'Tight 18–25 minute builder interviews, craft design essays, and calm commute audio briefings.',
        durationOrMeta: '20 min eps · Curated',
        actionQuery: 'Pick a smart 20-minute design and technology podcast episode for my walk',
        steps: [
          'Queue 2 concise episodes under 25 minutes for walk or commute blocks.',
          'Enable voice-clarity boost for clean speech in urban noise.',
          'Bookmark timestamped takeaways straight into your listening notes.',
        ],
      },
      {
        id: 'mus-n6',
        category: 'MOOD-MIX',
        code: 'T-02',
        title: 'rainy-ambient-drift',
        subFilters: ['Late Night', 'Deep Work'],
        summary:
          'Soft felt piano harmonics layered over distant twilight rain and tape-echo pads.',
        durationOrMeta: '60 min · Ambient',
        actionQuery: 'Create a calm rainy-night felt piano and ambient soundscape',
        steps: [
          'Blend acoustic felt piano recordings with low-passed rain texture.',
          'Keep dynamic range soft and predictable for reading or wind-down.',
          'Set a 45-minute gentle sleep timer fade.',
        ],
      },
      {
        id: 'mus-n7',
        category: 'FOCUS-432',
        code: 'T-02',
        title: 'modular-synth-pulse',
        subFilters: ['Deep Work', 'Electronic'],
        summary:
          'Hypnotic 114 BPM arpeggiated analog synth loops for design systems and late-night flow.',
        durationOrMeta: '114 BPM · Modular',
        actionQuery: 'Play an electronic modular synth focus mix for late-night building',
        steps: [
          'Anchor on warm low-pass filtered arpeggios without aggressive drops.',
          'Use steady quarter-note sub pulses to maintain typing momentum.',
          'Pair with open-back headphones for fatigue-free spatial width.',
        ],
      },
      {
        id: 'mus-n8',
        category: 'VINYL',
        code: 'T-02',
        title: 'turntable-eq-setup',
        subFilters: ['Acoustic'],
        summary:
          'Speaker toe-in angle, isolation pads, and warm studio monitor placement for small rooms.',
        durationOrMeta: 'Room tuning · Hi-Fi',
        actionQuery: 'How should I position my speakers and EQ for warm studio sound in a small room',
        steps: [
          'Form an equilateral triangle between left/right monitors and your ears.',
          'Pull rear-ported speakers 20–30 cm off the back wall to tighten bass.',
          'Decouple monitors on foam or rubber isolation pads to stop desk resonance.',
        ],
      },
      {
        id: 'mus-n9',
        category: 'LIVE-ROOM',
        code: 'T-02',
        title: 'hi-fi-jazz-bars-map',
        subFilters: ['Late Night', 'Acoustic'],
        summary:
          'Intimate vinyl hi-fi listening bars, acoustic jazz cellars, and live quartet rooms open tonight.',
        durationOrMeta: 'Tonight · Google Maps',
        actionQuery: 'Find intimate vinyl listening bars and live jazz clubs open tonight near me',
        steps: [
          'Check first-set door times (usually 20:00 or 21:30 for live quartets).',
          'Request seats near the center sweet spot for audiophile horn systems.',
          'Open verified directions directly in Google Maps.',
        ],
        mapsQuery: 'vinyl listening bar jazz club near me',
      },
      {
        id: 'mus-n10',
        category: 'MOOD-MIX',
        code: 'T-03',
        title: 'sunrise-acoustic-folk',
        subFilters: ['Acoustic'],
        summary:
          'Crisp nylon-string guitar, warm cello textures, and uplifting coffee-hour vocals.',
        durationOrMeta: '40 min · Morning',
        actionQuery: 'Build an uplifting warm acoustic morning coffee playlist',
        steps: [
          'Start gentle with solo fingerstyle acoustic guitar.',
          'Build gradually into airy indie-folk harmonies at 102 BPM.',
          'Ideal companion for morning journaling or weekend cooking.',
        ],
      },
      {
        id: 'mus-n11',
        category: 'PODCAST',
        code: 'T-02',
        title: 'album-breakdown-lore',
        subFilters: ['Acoustic', 'Late Night'],
        summary:
          'Deep-dive production stories exploring how legendary albums were recorded track by track.',
        durationOrMeta: '35 min · Studio lore',
        actionQuery: 'Recommend music production and album breakdown podcasts',
        steps: [
          'Listen with stereo headphones to catch isolated stem comparisons.',
          'Save featured reference tracks straight into your Studio Rack.',
          'Share standout engineering clips in your Listening Crew.',
        ],
      },
      {
        id: 'mus-n12',
        category: 'FOCUS-432',
        code: 'T-03',
        title: 'deep-house-sunset-set',
        subFilters: ['Electronic', 'Late Night'],
        summary:
          'Silky 120 BPM melodic deep-house transitions designed for evening drives and creative sprints.',
        durationOrMeta: '65 min · 120 BPM',
        actionQuery: 'Curate a smooth 120 BPM sunset deep-house electronic mix',
        steps: [
          'Match key-compatible harmonic transitions for effortless groove.',
          'Keep percussive hats crisp while letting warm sub-bass carry the pocket.',
          'Transition smoothly into downtempo chill for the final 10 minutes.',
        ],
      },
    ],
  },
  video: {
    domainId: 'video',
    brandTitle: 'LUMIERE VIDEO',
    versionBadge: 'V 1.0',
    contextBadge: '4K',
    personaCode: 'LUMIERE',
    allPrimaryLabel: 'All Titles',
    gridTitle: 'All Titles',
    gridSubtitle: 'Select any cinema node to pick tonight’s screening, spot, or watch party.',
    searchPlaceholder: 'Search movies, series, anime, spots…',
    stageButtonLabel: 'Cinema Stage',
    primaryCtaLabel: 'Open Screening Room',
    primaryCategories: ['All Titles', 'MOVIES', 'SERIES', 'ANIME', 'LOCATIONS', 'WATCH-PARTY'],
    subFilters: ['All', 'Under 2 Hours', 'Sci-Fi & Noir', 'Critically Acclaimed', 'Group Pick'],
    nodes: [
      {
        id: 'vid-n1',
        category: 'MOVIES',
        code: 'T-01',
        title: 'smart-thriller-under-2h',
        subFilters: ['Under 2 Hours', 'Sci-Fi & Noir', 'Critically Acclaimed'],
        summary:
          'Razor-tight architectural mysteries and twist-smart thrillers clocking cleanly under 115 minutes.',
        durationOrMeta: '98–114 min · High tension',
        actionQuery: 'Pick a smart critically acclaimed thriller under 2 hours for tonight',
        steps: [
          'Select high-craft pacing with zero filler subplots.',
          'Dim ambient room light to 15% for deep shadow contrast.',
          'Check spoiler-free mood tags before pressing play.',
        ],
      },
      {
        id: 'vid-n2',
        category: 'LOCATIONS',
        code: 'T-01',
        title: 'iconic-real-film-spots',
        subFilters: ['Sci-Fi & Noir', 'Critically Acclaimed'],
        summary:
          'Visit real architectural landmarks, neon alleys, and scenic staircases from legendary films.',
        durationOrMeta: 'Google Maps · Film tour',
        actionQuery: 'Show iconic real-world movie filming locations I can visit on Maps',
        steps: [
          'Compare frame-matched architectural angles with real street coordinates.',
          'Visit at golden hour or dusk to match cinematic lighting.',
          'Launch walking directions cleanly in Google Maps.',
        ],
        mapsQuery: 'historic independent cinema landmark near me',
      },
      {
        id: 'vid-n3',
        category: 'WATCH-PARTY',
        code: 'T-01',
        title: 'synced-cinema-room',
        subFilters: ['Group Pick', 'Under 2 Hours'],
        summary:
          'Spin up a synchronized private screening lounge with live emoji reactions and 3-title group vote.',
        durationOrMeta: 'Live Sync · Group vote',
        actionQuery: 'Start a synced movie watch party room with friends for tonight',
        steps: [
          'Nominate 3 distinct mood picks (thriller, warm comedy, sci-fi classic).',
          'Lock playback sync before opening the spoiler-free live chat rail.',
          'Run a 5-question director trivia warm-up while friends join.',
        ],
      },
      {
        id: 'vid-n4',
        category: 'ANIME',
        code: 'T-01',
        title: 'cyberpunk-visual-epics',
        subFilters: ['Sci-Fi & Noir', 'Critically Acclaimed'],
        summary:
          'Hand-painted neon megacities, orchestral synth scores, and iconic sci-fi animation masterpieces.',
        durationOrMeta: '4K Remaster · Sub/Dub',
        actionQuery: 'Recommend visually stunning cyberpunk and sci-fi anime films',
        steps: [
          'Watch original-language theatrical mixes for cleanest dynamic sound.',
          'Pair an iconic 90s cel-animated classic with a modern architectural short.',
          'Save standout storyboard frames to your Cinephile collection.',
        ],
      },
      {
        id: 'vid-n5',
        category: 'SERIES',
        code: 'T-01',
        title: 'binge-worthy-mini-series',
        subFilters: ['Critically Acclaimed', 'Group Pick'],
        summary:
          'Complete 6-to-8 episode limited prestige series with airtight endings you can finish in one weekend.',
        durationOrMeta: '6–8 eps · Complete arc',
        actionQuery: 'Pick a gripping complete limited mini-series to finish this weekend',
        steps: [
          'Filter strictly for closed-ended single-season storytelling.',
          'Watch episodes 1–2 back-to-back to lock into the world’s atmosphere.',
          'Keep a spoiler-free character guide open via LUMIERE.',
        ],
      },
      {
        id: 'vid-n6',
        category: 'MOVIES',
        code: 'T-02',
        title: 'hidden-festival-gems',
        subFilters: ['Under 2 Hours', 'Critically Acclaimed'],
        summary:
          'Underseen Cannes, Sundance, and Berlinale crowd-pleasers with unforgettable cinematography.',
        durationOrMeta: '95–112 min · Indie',
        actionQuery: 'Recommend hidden festival cinema gems under 2 hours with great visuals',
        steps: [
          'Look beyond algorithmic top-10 rows into international debut directors.',
          'Read LUMIERE’s one-line spoiler-free vibe check before committing.',
          'Save favorites directly into your Curated Watchlist.',
        ],
      },
      {
        id: 'vid-n7',
        category: 'MOVIES',
        code: 'T-03',
        title: 'neo-noir-rainy-night',
        subFilters: ['Sci-Fi & Noir', 'Critically Acclaimed'],
        summary:
          'Moody rain-slicked detective mysteries, anamorphic lens flares, and slow-burn atmospheric scores.',
        durationOrMeta: 'Late night · Noir',
        actionQuery: 'Pick an atmospheric neo-noir mystery movie for a rainy night',
        steps: [
          'Enable Filmmaker Mode or Cinema Dark preset to disable motion smoothing.',
          'Pair with subtle warm wall sconces behind the screen to reduce eye strain.',
          'Explore LUMIERE’s cinematography lighting breakdown after credits.',
        ],
      },
      {
        id: 'vid-n8',
        category: 'WATCH-PARTY',
        code: 'T-02',
        title: 'crowd-pleaser-comedy',
        subFilters: ['Under 2 Hours', 'Group Pick'],
        summary:
          'Sharp, witty heist comedies and warm ensemble stories that win over mixed friend groups instantly.',
        durationOrMeta: '100 min · Crowd hit',
        actionQuery: 'Pick a witty crowd-pleasing movie everyone in a group will enjoy',
        steps: [
          'Aim for brisk 95–108 minute runtimes on weeknights.',
          'Avoid overly slow openings—pick a punchy first 10 minutes.',
          'Launch a synchronized room countdown for smooth group starts.',
        ],
      },
      {
        id: 'vid-n9',
        category: 'LOCATIONS',
        code: 'T-02',
        title: 'repertory-35mm-cinemas',
        subFilters: ['Critically Acclaimed', 'Group Pick'],
        summary:
          'Independent arthouse theaters, 35mm revival houses, and Dolby/IMAX screens playing tonight.',
        durationOrMeta: 'Showtimes · Maps',
        actionQuery: 'Find independent arthouse and 35mm repertory cinemas near me',
        steps: [
          'Check nightly 35mm archival double-feature calendars.',
          'Book center-row seats two-thirds back for optimal acoustic balance.',
          'Grab directions via Google Maps.',
        ],
        mapsQuery: 'independent arthouse movie theater near me',
      },
      {
        id: 'vid-n10',
        category: 'ANIME',
        code: 'T-02',
        title: 'cozy-slice-of-life',
        subFilters: ['Under 2 Hours', 'Group Pick'],
        summary:
          'Warm watercolor skies, culinary vignettes, and soothing acoustic animation for calm evenings.',
        durationOrMeta: 'Relaxing · Warm art',
        actionQuery: 'Recommend cozy warm-hearted anime films with gorgeous hand-drawn art',
        steps: [
          'Pick lush studio hand-painted backgrounds with gentle pacing.',
          'Ideal for low-stress Sunday evenings or family screenings.',
          'Save soundtracks to your LYRA Music lounge.',
        ],
      },
      {
        id: 'vid-n11',
        category: 'SERIES',
        code: 'T-02',
        title: 'sci-fi-puzzle-box',
        subFilters: ['Sci-Fi & Noir', 'Critically Acclaimed'],
        summary:
          'Mind-bending architectural sci-fi mysteries packed with clues and watercooler theories.',
        durationOrMeta: 'Season 1–2 · Mystery',
        actionQuery: 'Recommend a smart sci-fi mystery series with tight writing',
        steps: [
          'Avoid internet forums—ask LUMIERE for zero-spoiler episode recaps.',
          'Watch with subtitles on to catch subtle dialogue clues.',
          'Debate theories inside LUMIERE Cinema Clubs.',
        ],
      },
      {
        id: 'vid-n12',
        category: 'WATCH-PARTY',
        code: 'T-03',
        title: 'dark-room-calibration',
        subFilters: ['Sci-Fi & Noir'],
        summary:
          'Quick 2-minute TV/monitor picture and spatial audio checklist for reference cinema depth.',
        durationOrMeta: '2 min setup · Reference',
        actionQuery: 'Quick dark-room TV picture and sound calibration guide for movie night',
        steps: [
          'Turn off motion interpolation (soap-opera effect) and vivid saturation.',
          'Switch color temperature to Warm2 / D65 for natural skin tones.',
          'Enable night-mode dynamic range compression for clear late-night dialogue.',
        ],
      },
    ],
  },
};

export function getDomainExplorerConfig(domainId: DomainId): DomainExplorerConfig {
  return DOMAIN_EXPLORER_CONFIGS[domainId] ?? DOMAIN_EXPLORER_CONFIGS.medical;
}
