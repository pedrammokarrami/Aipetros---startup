import type { DomainId } from '../isometric/startupPresets';
import type { SocialSpaceId } from '../social/types';

export type WorldDestinationKind =
  | 'voice-room'
  | 'arena'
  | 'social-space'
  | 'community-hub'
  | 'spatial-id'
  | 'radar-map'
  | 'vault-hub';

export type WorldIconKey =
  | 'mic'
  | 'trophy'
  | 'users'
  | 'id-card'
  | 'radar'
  | 'vault'
  | 'stethoscope'
  | 'compass'
  | 'paw'
  | 'music'
  | 'film'
  | 'gamepad'
  | 'sparkles'
  | 'shopping-bag'
  | 'heart'
  | 'map-pin';

export interface WorldCardConfig {
  id: string;
  domainId: DomainId;
  title: string;
  subtitle: string;
  categoryLabel: string;
  destination: WorldDestinationKind;
  socialSpaceId?: SocialSpaceId;
  iconKey: WorldIconKey;
  accentHex: string;
  secondaryHex: string;
  metricHint: string;
}

export interface ArenaChallengeItem {
  id: string;
  title: string;
  summary: string;
  cadence: string;
  rewardLabel: string;
  participants: number;
  progressPct: number;
}

export interface RadarPinItem {
  id: string;
  name: string;
  category: string;
  distanceLabel: string;
  statusLabel: string;
  xPct: number;
  yPct: number;
  mapsQuery: string;
  detail: string;
}

export interface SpatialIdProfileConfig {
  cardTitle: string;
  holderName: string;
  handle: string;
  tierLabel: string;
  serialCode: string;
  accentHex: string;
  secondaryHex: string;
  attributes: { label: string; value: string }[];
  checklist: { id: string; label: string; done: boolean }[];
}

export interface VaultItemConfig {
  id: string;
  title: string;
  category: string;
  summary: string;
  priceOrTag: string;
  highlight: string;
}

export interface CommunityRoomItem {
  id: string;
  name: string;
  topic: string;
  activeCount: number;
  host: string;
  messages: { id: string; author: string; text: string; time: string }[];
}

export interface DomainLauncherBundle {
  domainId: DomainId;
  personaCode: string;
  domainTitle: string;
  tagline: string;
  accentHex: string;
  secondaryHex: string;
  worlds: WorldCardConfig[];
  arena: {
    heading: string;
    subheading: string;
    challenges: ArenaChallengeItem[];
  };
  spatialId: SpatialIdProfileConfig;
  radar: {
    heading: string;
    subheading: string;
    categories: string[];
    pins: RadarPinItem[];
  };
  vault: {
    heading: string;
    subheading: string;
    categories: string[];
    items: VaultItemConfig[];
  };
  community?: {
    heading: string;
    subheading: string;
    rooms: CommunityRoomItem[];
  };
}

export interface LauncherLocaleStrings {
  worldsButtonLabel: string;
  launcherHeadingSuffix: string;
  launcherSubtitle: string;
  returnToRoomLabel: string;
  openWorldsMenuLabel: string;
  closeLabel: string;
  enterWorldAction: string;
  allFilterLabel: string;
  locateMeLabel: string;
  locatedLabel: string;
  openInMapsLabel: string;
  saveItemLabel: string;
  savedItemLabel: string;
  joinChallengeLabel: string;
  joinedChallengeLabel: string;
  sendMessagePlaceholder: string;
  sendLabel: string;
  spatialIdVerifiedLabel: string;
  checklistHeading: string;
  switchDomainLabel: string;
  homeLabel: string;
  logProgressLabel: string;
  completedLabel: string;
  hostRoomLabel: string;
  addChecklistPlaceholder: string;
  searchVaultPlaceholder: string;
  searchRadarPlaceholder: string;
  askSpotLabel: string;
  openInRoomLabel: string;
}

const DEFAULT_EN_STRINGS: LauncherLocaleStrings = {
  worldsButtonLabel: 'Worlds',
  launcherHeadingSuffix: 'Spatial Worlds',
  launcherSubtitle: 'Choose a destination world or switch startups cleanly',
  returnToRoomLabel: 'Home · 3D Room',
  openWorldsMenuLabel: 'Worlds',
  closeLabel: 'Close',
  enterWorldAction: 'Enter',
  allFilterLabel: 'All',
  locateMeLabel: 'Use My Location',
  locatedLabel: 'Live GPS Active',
  openInMapsLabel: 'Open in Maps',
  saveItemLabel: 'Save',
  savedItemLabel: 'Saved',
  joinChallengeLabel: 'Join',
  joinedChallengeLabel: 'Active',
  sendMessagePlaceholder: 'Share a note with this room…',
  sendLabel: 'Send',
  spatialIdVerifiedLabel: 'Spatial Identity Active',
  checklistHeading: 'Personal Checklist & Milestones',
  switchDomainLabel: 'Switch startup domain',
  homeLabel: '3D Room',
  logProgressLabel: '+15% Progress',
  completedLabel: 'Completed',
  hostRoomLabel: 'Host Room',
  addChecklistPlaceholder: 'Add a personal milestone or note…',
  searchVaultPlaceholder: 'Search items, tags, or specs…',
  searchRadarPlaceholder: 'Filter nearby spots…',
  askSpotLabel: 'Ask Guide',
  openInRoomLabel: 'Open in 3D Room',
};

export function getLauncherStrings(
  overrides?: Partial<LauncherLocaleStrings>,
): LauncherLocaleStrings {
  return overrides ? { ...DEFAULT_EN_STRINGS, ...overrides } : DEFAULT_EN_STRINGS;
}

export const DOMAIN_LAUNCHER_BUNDLES: Record<DomainId, DomainLauncherBundle> = {
  medical: {
    domainId: 'medical',
    personaCode: 'ARIA',
    domainTitle: 'Medical',
    tagline: 'Clinical guidance, wellness habits & 24h care radar',
    accentHex: '#2dd4bf',
    secondaryHex: '#38bdf8',
    worlds: [
      {
        id: 'medical-voice-care',
        domainId: 'medical',
        title: 'Quick Triage & Voice Care',
        subtitle: 'Consultation & voice symptom room',
        categoryLabel: 'Live Room',
        destination: 'voice-room',
        iconKey: 'stethoscope',
        accentHex: '#2dd4bf',
        secondaryHex: '#38bdf8',
        metricHint: 'Voice & text ready',
      },
      {
        id: 'medical-wellness-arena',
        domainId: 'medical',
        title: '3D Wellness & Habit Arena',
        subtitle: 'Daily health, sleep & recovery challenges',
        categoryLabel: 'Challenges',
        destination: 'arena',
        iconKey: 'trophy',
        accentHex: '#34d399',
        secondaryHex: '#2dd4bf',
        metricHint: '4 active routines',
      },
      {
        id: 'medical-care-circles',
        domainId: 'medical',
        title: 'Care & Support Circles',
        subtitle: 'Moderated support & wellness communities',
        categoryLabel: 'Community',
        destination: 'social-space',
        socialSpaceId: 'medical-social',
        iconKey: 'users',
        accentHex: '#38bdf8',
        secondaryHex: '#2dd4bf',
        metricHint: 'Verified wards',
      },
      {
        id: 'medical-health-twin',
        domainId: 'medical',
        title: 'Health Twin & Bio-ID',
        subtitle: '3D health profile, allergy/status card & care log',
        categoryLabel: 'Spatial ID',
        destination: 'spatial-id',
        iconKey: 'id-card',
        accentHex: '#5eead4',
        secondaryHex: '#0ea5e9',
        metricHint: 'Care card synced',
      },
      {
        id: 'medical-care-radar',
        domainId: 'medical',
        title: '24h Care & Pharmacy Radar',
        subtitle: 'Live 3D map of nearby doctors, clinics & 24-hour pharmacies',
        categoryLabel: '3D Radar',
        destination: 'radar-map',
        iconKey: 'radar',
        accentHex: '#2dd4bf',
        secondaryHex: '#22d3ee',
        metricHint: '6 open nearby',
      },
      {
        id: 'medical-rx-vault',
        domainId: 'medical',
        title: 'Care & Rx Vault',
        subtitle: 'Medication guides, supplements & care essentials',
        categoryLabel: 'Vault',
        destination: 'vault-hub',
        iconKey: 'vault',
        accentHex: '#67e8f9',
        secondaryHex: '#14b8a6',
        metricHint: 'Safety indexed',
      },
    ],
    arena: {
      heading: '3D Wellness & Habit Arena',
      subheading: 'Build calm recovery streaks across sleep, hydration, and mobility.',
      challenges: [
        {
          id: 'med-c1',
          title: '7-Day Deep Sleep Window',
          summary: 'Keep a steady bedtime within a 30-minute rhythm with evening wind-down.',
          cadence: 'Daily · 7 days',
          rewardLabel: 'Restorer Crest',
          participants: 1420,
          progressPct: 72,
        },
        {
          id: 'med-c2',
          title: 'Hydration & Electrolyte Cadence',
          summary: 'Hit balanced fluid check-ins morning, midday, and post-walk.',
          cadence: '3 checks / day',
          rewardLabel: 'Clarity Streak',
          participants: 2180,
          progressPct: 86,
        },
        {
          id: 'med-c3',
          title: 'Posture & Neck Decompression',
          summary: 'Guided 5-minute ergonomic reset for desk-heavy afternoons.',
          cadence: 'Midday · 5 min',
          rewardLabel: 'Spine Balance',
          participants: 940,
          progressPct: 50,
        },
      ],
    },
    spatialId: {
      cardTitle: 'Health Twin & Bio-ID',
      holderName: 'Personal Care Profile',
      handle: 'ARIA-BIO-204',
      tierLabel: 'Informational Care Passport',
      serialCode: 'BIO-8841-CARE',
      accentHex: '#2dd4bf',
      secondaryHex: '#0ea5e9',
      attributes: [
        { label: 'Blood Group', value: 'O Positive' },
        { label: 'Known Allergies', value: 'Penicillin (Mild)' },
        { label: 'Emergency Note', value: 'Carry antihistamine' },
        { label: 'Preferred Pharmacy', value: 'Green Cross 24h' },
      ],
      checklist: [
        { id: 'med-chk-1', label: 'Morning hydration & vitamin D check', done: true },
        { id: 'med-chk-2', label: 'Review seasonal allergy refill schedule', done: false },
        { id: 'med-chk-3', label: 'Log evening sleep quality & resting pulse', done: false },
      ],
    },
    radar: {
      heading: '24h Care & Pharmacy Radar',
      subheading: 'Nearby open clinics, urgent care centers, and 24-hour pharmacies.',
      categories: ['Urgent Care', '24h Pharmacy', 'Specialist'],
      pins: [
        {
          id: 'med-p1',
          name: 'City Urgent Care Pavilion',
          category: 'Urgent Care',
          distanceLabel: '0.8 km',
          statusLabel: 'Open · 10 min wait',
          xPct: 36,
          yPct: 42,
          mapsQuery: 'urgent care clinic near me',
          detail: 'Walk-in fever, injury, and rapid lab triage with extended evening hours.',
        },
        {
          id: 'med-p2',
          name: 'Green Cross 24h Pharmacy',
          category: '24h Pharmacy',
          distanceLabel: '0.5 km',
          statusLabel: 'Open 24 Hours',
          xPct: 62,
          yPct: 34,
          mapsQuery: '24 hour pharmacy near me',
          detail: 'Full overnight pharmacist desk, OTC relief, and prescription consultations.',
        },
        {
          id: 'med-p3',
          name: 'Harbor Dermatology & Care',
          category: 'Specialist',
          distanceLabel: '1.6 km',
          statusLabel: 'Next slot 14:30',
          xPct: 72,
          yPct: 64,
          mapsQuery: 'dermatology clinic near me',
          detail: 'Board-certified skin barrier, aesthetic dermatology, and follow-up care.',
        },
        {
          id: 'med-p4',
          name: 'St. Luke General Hospital ER',
          category: 'Urgent Care',
          distanceLabel: '2.1 km',
          statusLabel: '24/7 Emergency',
          xPct: 24,
          yPct: 68,
          mapsQuery: 'hospital emergency room near me',
          detail: 'Full acute emergency care, diagnostic imaging, and on-call specialists.',
        },
      ],
    },
    vault: {
      heading: 'Care & Rx Vault',
      subheading: 'Plain-language medication reference guides, recovery staples, and daily wellness essentials.',
      categories: ['Rx Guides', 'Recovery', 'Skin & Care'],
      items: [
        {
          id: 'med-v1',
          title: 'Fever & Headache Relief Guide',
          category: 'Rx Guides',
          summary: 'Clear timing, food-pairing notes, and red-flag symptoms to watch for.',
          priceOrTag: 'Reference Card',
          highlight: 'Non-diagnostic safety checklist',
        },
        {
          id: 'med-v2',
          title: 'Electrolyte & Rehydration Mix',
          category: 'Recovery',
          summary: 'Low-sugar mineral balance formula for travel fatigue or mild viral recovery.',
          priceOrTag: 'Daily Essential',
          highlight: 'Sodium · Potassium · Magnesium',
        },
        {
          id: 'med-v3',
          title: 'Ceramide Barrier Repair Routine',
          category: 'Skin & Care',
          summary: 'Fragrance-free cleanser, ceramide cream, and mineral SPF 50 pairing.',
          priceOrTag: '3-Step Guide',
          highlight: 'Dermatologist-aligned basics',
        },
      ],
    },
  },

  travel: {
    domainId: 'travel',
    personaCode: 'ATLAS',
    domainTitle: 'Travel',
    tagline: 'Route planning, local tastes, travel guilds & smart deals',
    accentHex: '#f59e0b',
    secondaryHex: '#38bdf8',
    worlds: [
      {
        id: 'travel-voice-planner',
        domainId: 'travel',
        title: 'Quick Trip & Voice Planner',
        subtitle: 'Trip planning lounge with voice/text search',
        categoryLabel: 'Live Lounge',
        destination: 'voice-room',
        iconKey: 'compass',
        accentHex: '#f59e0b',
        secondaryHex: '#38bdf8',
        metricHint: 'Instant itineraries',
      },
      {
        id: 'travel-route-hub',
        domainId: 'travel',
        title: '3D Route & Challenge Hub',
        subtitle: 'Budget travel challenges, routes & smart deals',
        categoryLabel: 'Challenges',
        destination: 'arena',
        iconKey: 'trophy',
        accentHex: '#fbbf24',
        secondaryHex: '#f97316',
        metricHint: '3 active quests',
      },
      {
        id: 'travel-guilds',
        domainId: 'travel',
        title: 'Traveler Guilds & Buddies',
        subtitle: 'Travel buddy matching, destination groups & trip feeds',
        categoryLabel: 'Community',
        destination: 'social-space',
        socialSpaceId: 'travel-social',
        iconKey: 'users',
        accentHex: '#f59e0b',
        secondaryHex: '#eab308',
        metricHint: 'Expedition Atlas',
      },
      {
        id: 'travel-passport-id',
        domainId: 'travel',
        title: 'Passport Spatial ID',
        subtitle: '3D traveler card, checklist, docs & travel milestones',
        categoryLabel: 'Spatial ID',
        destination: 'spatial-id',
        iconKey: 'id-card',
        accentHex: '#fbbf24',
        secondaryHex: '#38bdf8',
        metricHint: '14 cities stamped',
      },
      {
        id: 'travel-taste-radar',
        domainId: 'travel',
        title: 'Live City & Taste Radar',
        subtitle: 'Live 3D map of nearby local food spots, cafes & attractions',
        categoryLabel: '3D Radar',
        destination: 'radar-map',
        iconKey: 'radar',
        accentHex: '#38bdf8',
        secondaryHex: '#f59e0b',
        metricHint: 'Curated local gems',
      },
      {
        id: 'travel-deals-hub',
        domainId: 'travel',
        title: 'Smart Deals & Pass Hub',
        subtitle: 'Instant flight, stay & low-cost trip bundles',
        categoryLabel: 'Deals Hub',
        destination: 'vault-hub',
        iconKey: 'shopping-bag',
        accentHex: '#f59e0b',
        secondaryHex: '#fb923c',
        metricHint: 'Weekend drops live',
      },
    ],
    arena: {
      heading: '3D Route & Challenge Hub',
      subheading: 'Complete scenic rail routes, budget city hops, and local culinary trails.',
      challenges: [
        {
          id: 'trv-c1',
          title: '48h Under-$300 Coastal Escape',
          summary: 'Combine off-peak rail fare, boutique hostel, and 3 neighborhood eateries.',
          cadence: 'Weekend Challenge',
          rewardLabel: 'Horizon Stamp',
          participants: 1890,
          progressPct: 64,
        },
        {
          id: 'trv-c2',
          title: 'Sunrise Bakery & Espresso Trail',
          summary: 'Check in at 4 independent morning roasters outside tourist plazas.',
          cadence: 'City Quest',
          rewardLabel: 'Local Palate Pin',
          participants: 1120,
          progressPct: 75,
        },
        {
          id: 'trv-c3',
          title: 'One-Bag Carry-On Mastery',
          summary: 'Pack a 5-day multi-climate itinerary under 7 kg with zero checked luggage.',
          cadence: 'Trip Discipline',
          rewardLabel: 'Nomad Light Badge',
          participants: 2450,
          progressPct: 90,
        },
      ],
    },
    spatialId: {
      cardTitle: 'Passport Spatial ID',
      holderName: 'Atlas Explorer',
      handle: 'ATLAS-PASSPORT-09',
      tierLabel: 'Global Route Member',
      serialCode: 'TRV-7720-VIP',
      accentHex: '#f59e0b',
      secondaryHex: '#38bdf8',
      attributes: [
        { label: 'Home Hub', value: 'Open Departures' },
        { label: 'Seat Preference', value: 'Window · Quiet Zone' },
        { label: 'Taste Profile', value: 'Seafood · Craft Coffee' },
        { label: 'Milestones', value: '14 Cities · 38 Routes' },
      ],
      checklist: [
        { id: 'trv-chk-1', label: 'Verify passport validity & digital boarding pass', done: true },
        { id: 'trv-chk-2', label: 'Download offline neighborhood map & transit pass', done: true },
        { id: 'trv-chk-3', label: 'Pin 3 local late-night food spots near hotel', done: false },
      ],
    },
    radar: {
      heading: 'Live City & Taste Radar',
      subheading: 'Discover authentic neighborhood kitchens, specialty coffee bars, and twilight viewpoints.',
      categories: ['Local Food', 'Specialty Cafe', 'Viewpoint'],
      pins: [
        {
          id: 'trv-p1',
          name: 'Mercado Lantern Seafood Bar',
          category: 'Local Food',
          distanceLabel: '0.6 km',
          statusLabel: '4.9 ★ · Tables open',
          xPct: 38,
          yPct: 44,
          mapsQuery: 'top rated local seafood restaurant near me',
          detail: 'Daily catch grilled over olive wood with counter seating and fair local pricing.',
        },
        {
          id: 'trv-p2',
          name: 'Solstice Courtyard Roasters',
          category: 'Specialty Cafe',
          distanceLabel: '0.4 km',
          statusLabel: 'Open until 20:00',
          xPct: 60,
          yPct: 30,
          mapsQuery: 'specialty coffee roaster near me',
          detail: 'Single-origin pour-overs, warm cardamom buns, and fast quiet Wi-Fi.',
        },
        {
          id: 'trv-p3',
          name: 'Old Quarter Terrace Overlook',
          category: 'Viewpoint',
          distanceLabel: '1.3 km',
          statusLabel: 'Golden hour 18:45',
          xPct: 74,
          yPct: 62,
          mapsQuery: 'scenic sunset viewpoint near me',
          detail: 'Panoramic harbor & terracotta roofline overlook without tour-bus crowds.',
        },
      ],
    },
    vault: {
      heading: 'Smart Deals & Pass Hub',
      subheading: 'Curated low-fare flight windows, rail passes, and flexible weekend stay bundles.',
      categories: ['Flight Drops', 'Rail Passes', 'Weekend Bundles'],
      items: [
        {
          id: 'trv-v1',
          title: 'Lisbon Coastal 3-Night Escape',
          category: 'Weekend Bundles',
          summary: 'Direct roundtrip fare + Alfama boutique guesthouse + tram day pass.',
          priceOrTag: 'From $268',
          highlight: 'Flexible free date change',
        },
        {
          id: 'trv-v2',
          title: 'Mediterranean Rail Flexi-Pass',
          category: 'Rail Passes',
          summary: '4 travel days within 1 month across high-speed coastal corridors.',
          priceOrTag: 'From $189',
          highlight: 'Instant mobile QR ticket',
        },
        {
          id: 'trv-v3',
          title: 'Off-Peak Red-Eye Saver Fare',
          category: 'Flight Drops',
          summary: 'Carry-on included fare alert for midweek departures under $110.',
          priceOrTag: 'Save 38%',
          highlight: 'Price-drop monitored',
        },
      ],
    },
  },

  pet: {
    domainId: 'pet',
    personaCode: 'PAWS',
    domainTitle: 'Pet',
    tagline: 'Behavior coaching, agility leagues, pack clubs & pet radar',
    accentHex: '#34d399',
    secondaryHex: '#f59e0b',
    worlds: [
      {
        id: 'pet-behavior-coach',
        domainId: 'pet',
        title: 'Quick Behavior & Care Coach',
        subtitle: 'Behavior/sound analysis, diet & play coaching room',
        categoryLabel: 'Live Studio',
        destination: 'voice-room',
        iconKey: 'paw',
        accentHex: '#34d399',
        secondaryHex: '#f59e0b',
        metricHint: 'Sound & diet AI',
      },
      {
        id: 'pet-agility-league',
        domainId: 'pet',
        title: '3D Agility & Training League',
        subtitle: 'Skill challenges, training steps & progress leagues',
        categoryLabel: 'Training',
        destination: 'arena',
        iconKey: 'trophy',
        accentHex: '#fbbf24',
        secondaryHex: '#34d399',
        metricHint: '3 skill drills',
      },
      {
        id: 'pet-pack-club',
        domainId: 'pet',
        title: 'Pet Playdate & Pack Club',
        subtitle: 'Pet owner clubs, playdates & care discussions',
        categoryLabel: 'Community',
        destination: 'social-space',
        socialSpaceId: 'pet-social',
        iconKey: 'users',
        accentHex: '#00e5ff',
        secondaryHex: '#34d399',
        metricHint: 'Speed & Pack Hub',
      },
      {
        id: 'pet-collar-id',
        domainId: 'pet',
        title: 'Pet Spatial ID Collar',
        subtitle: '3D pet profile, digital ID, vaccine/weight tracker & collar card',
        categoryLabel: 'Spatial ID',
        destination: 'spatial-id',
        iconKey: 'id-card',
        accentHex: '#34d399',
        secondaryHex: '#38bdf8',
        metricHint: 'Vaccines current',
      },
      {
        id: 'pet-park-radar',
        domainId: 'pet',
        title: 'Safe Park & Vet Radar',
        subtitle: 'Live 3D map of nearby parks, vets, pet shops & playmates',
        categoryLabel: '3D Radar',
        destination: 'radar-map',
        iconKey: 'radar',
        accentHex: '#10b981',
        secondaryHex: '#f59e0b',
        metricHint: 'Fenced parks live',
      },
      {
        id: 'pet-gear-hub',
        domainId: 'pet',
        title: 'Pet Gear & Nutrition Hub',
        subtitle: 'Feeding plans, training toys & daily pet gear',
        categoryLabel: 'Gear Hub',
        destination: 'vault-hub',
        iconKey: 'shopping-bag',
        accentHex: '#f59e0b',
        secondaryHex: '#34d399',
        metricHint: 'Weight-matched',
      },
    ],
    arena: {
      heading: '3D Agility & Training League',
      subheading: 'Positive-reinforcement drills that sharpen focus, recall, and playful agility.',
      challenges: [
        {
          id: 'pet-c1',
          title: '5-Minute Loose-Leash Sprint',
          summary: 'Reward eye-contact check-ins every 8 paces around neighborhood corners.',
          cadence: 'Daily Walk · 5 min',
          rewardLabel: 'Calm Stride Ribbon',
          participants: 1640,
          progressPct: 80,
        },
        {
          id: 'pet-c2',
          title: 'Indoor Nose-Work & Sniff Mat',
          summary: 'Hide 6 low-calorie treats for mental enrichment on rainy afternoons.',
          cadence: 'Indoor Play · 10 min',
          rewardLabel: 'Scent Scout Medal',
          participants: 1320,
          progressPct: 66,
        },
        {
          id: 'pet-c3',
          title: 'Recall Whistle & Weave Drill',
          summary: 'Practice fast joyful recall from 15 meters inside a fenced turf lawn.',
          cadence: '3x Weekly',
          rewardLabel: 'Agility Star',
          participants: 980,
          progressPct: 48,
        },
      ],
    },
    spatialId: {
      cardTitle: 'Pet Spatial ID Collar',
      holderName: 'Milo · Golden Companion',
      handle: 'PAWS-TAG-409',
      tierLabel: 'Verified Digital Collar',
      serialCode: 'PET-9942-SAFE',
      accentHex: '#34d399',
      secondaryHex: '#f59e0b',
      attributes: [
        { label: 'Target Weight', value: '18.4 kg (Ideal)' },
        { label: 'Daily Calories', value: '820 kcal · 2 meals' },
        { label: 'Vaccine Status', value: 'Up to date · Next Nov' },
        { label: 'Microchip ID', value: 'Registered & Active' },
      ],
      checklist: [
        { id: 'pet-chk-1', label: 'Morning measured meal & fresh water bowl', done: true },
        { id: 'pet-chk-2', label: '15-min agility weave & gentle brush session', done: false },
        { id: 'pet-chk-3', label: 'Monthly flea & tick chew reminder', done: true },
      ],
    },
    radar: {
      heading: 'Safe Park & Vet Radar',
      subheading: 'Fenced play meadows, trusted neighborhood vets, and boutique pet supply stops.',
      categories: ['Fenced Park', '24h Vet', 'Pet Boutique'],
      pins: [
        {
          id: 'pet-p1',
          name: 'Meadowbrook Fenced Dog Lawn',
          category: 'Fenced Park',
          distanceLabel: '0.5 km',
          statusLabel: 'Double-gated · 8 dogs',
          xPct: 35,
          yPct: 48,
          mapsQuery: 'fenced dog park near me',
          detail: 'Separate small/large play zones, shade trees, and fresh water fountains.',
        },
        {
          id: 'pet-p2',
          name: 'Oakridge Animal Wellness Vet',
          category: '24h Vet',
          distanceLabel: '1.2 km',
          statusLabel: 'Open · Gentle care',
          xPct: 64,
          yPct: 36,
          mapsQuery: 'veterinary clinic near me',
          detail: 'Fear-free certified clinic for routine checkups, dental, and urgent visits.',
        },
        {
          id: 'pet-p3',
          name: 'Bark & Botanical Supply Studio',
          category: 'Pet Boutique',
          distanceLabel: '0.9 km',
          statusLabel: 'Open until 20:00',
          xPct: 68,
          yPct: 66,
          mapsQuery: 'pet supply store near me',
          detail: 'Fresh balanced toppers, ergonomic harnesses, and puzzle enrichment toys.',
        },
      ],
    },
    vault: {
      heading: 'Pet Gear & Nutrition Hub',
      subheading: 'Tailored feeding ratios, puzzle feeders, and comfortable everyday walking gear.',
      categories: ['Nutrition', 'Enrichment', 'Walk Gear'],
      items: [
        {
          id: 'pet-v1',
          title: 'Balanced Weight-Control Meal Plan',
          category: 'Nutrition',
          summary: 'Portion calculator matched to breed energy level and lean body score.',
          priceOrTag: 'Custom Plan',
          highlight: 'AM / PM gram schedule',
        },
        {
          id: 'pet-v2',
          title: 'Interactive Slow-Feed Sniff Puzzle',
          category: 'Enrichment',
          summary: 'Calms fast eaters and turns mealtime into a 15-minute scent game.',
          priceOrTag: '$28',
          highlight: 'Dishwasher safe silicone',
        },
        {
          id: 'pet-v3',
          title: 'No-Pull Padded Y-Harness',
          category: 'Walk Gear',
          summary: 'Shoulder-free ergonomic cut with reflective twilight trim and ID loop.',
          priceOrTag: '$42',
          highlight: 'Breathable soft mesh',
        },
      ],
    },
  },

  music: {
    domainId: 'music',
    personaCode: 'LYRA',
    domainTitle: 'Music',
    tagline: 'Acoustic sessions, 432Hz focus, vinyl drops & live gigs',
    accentHex: '#a855f7',
    secondaryHex: '#f59e0b',
    worlds: [
      {
        id: 'music-vibe-studio',
        domainId: 'music',
        title: 'Quick Vibe & Sound Studio',
        subtitle: 'Mood mix, 432Hz focus & sound studio room',
        categoryLabel: 'Live Studio',
        destination: 'voice-room',
        iconKey: 'music',
        accentHex: '#a855f7',
        secondaryHex: '#f59e0b',
        metricHint: 'Spatial audio on',
      },
      {
        id: 'music-sound-jam',
        domainId: 'music',
        title: '3D Sound Jam & Mix Stages',
        subtitle: 'Themed listening stages, playlist challenges & live sessions',
        categoryLabel: 'Live Stages',
        destination: 'arena',
        iconKey: 'trophy',
        accentHex: '#f59e0b',
        secondaryHex: '#a855f7',
        metricHint: '3 stages live',
      },
      {
        id: 'music-listening-rooms',
        domainId: 'music',
        title: 'Listening Rooms & Crews',
        subtitle: 'Synced friend listening rooms, podcast chats & track shares',
        categoryLabel: 'Crews',
        destination: 'community-hub',
        iconKey: 'users',
        accentHex: '#c084fc',
        secondaryHex: '#ec4899',
        metricHint: 'Synced playback',
      },
      {
        id: 'music-sonic-id',
        domainId: 'music',
        title: 'Sonic Spatial ID',
        subtitle: '3D listener/creator profile, taste stats & audio ID card',
        categoryLabel: 'Spatial ID',
        destination: 'spatial-id',
        iconKey: 'id-card',
        accentHex: '#a855f7',
        secondaryHex: '#38bdf8',
        metricHint: 'Hi-Res profile',
      },
      {
        id: 'music-gig-radar',
        domainId: 'music',
        title: 'Live Scene & Gig Radar',
        subtitle: 'Live 3D map of nearby gigs, music cafes & local scenes',
        categoryLabel: '3D Radar',
        destination: 'radar-map',
        iconKey: 'radar',
        accentHex: '#f59e0b',
        secondaryHex: '#c084fc',
        metricHint: 'Tonight’s sets',
      },
      {
        id: 'music-vinyl-hub',
        domainId: 'music',
        title: 'Vinyl, Drops & Studio Hub',
        subtitle: 'Curated collections, drops & sound tools',
        categoryLabel: 'Drops Hub',
        destination: 'vault-hub',
        iconKey: 'vault',
        accentHex: '#e879f9',
        secondaryHex: '#f59e0b',
        metricHint: 'Limited pressings',
      },
    ],
    arena: {
      heading: '3D Sound Jam & Mix Stages',
      subheading: 'Join themed nocturnal listening stages, beat challenges, and 432Hz deep-work sessions.',
      challenges: [
        {
          id: 'mus-c1',
          title: 'Midnight Analog Vinyl Session',
          summary: 'Curate a seamless 5-track warm jazz & downtempo transition set.',
          cadence: 'Live Stage · 21:00',
          rewardLabel: 'Warm Wax Selector',
          participants: 1240,
          progressPct: 70,
        },
        {
          id: 'mus-c2',
          title: '432Hz Deep Focus Sprint',
          summary: 'Complete two 45-minute uninterrupted binaural acoustic study blocks.',
          cadence: 'Daily Focus',
          rewardLabel: 'Flow Resonance',
          participants: 2680,
          progressPct: 85,
        },
        {
          id: 'mus-c3',
          title: 'Modular Synth Groove Challenge',
          summary: 'Vote on community 16-bar analog basslines from bedroom studios.',
          cadence: 'Weekly Jam',
          rewardLabel: 'Studio Ear Pin',
          participants: 890,
          progressPct: 45,
        },
      ],
    },
    spatialId: {
      cardTitle: 'Sonic Spatial ID',
      holderName: 'Lyra Listener',
      handle: 'LYRA-AUDIO-88',
      tierLabel: 'Lossless Studio Pass',
      serialCode: 'SNC-4320-HI-RES',
      accentHex: '#a855f7',
      secondaryHex: '#f59e0b',
      attributes: [
        { label: 'Signature Sound', value: 'Warm Jazz · Ambient' },
        { label: 'Focus Tuning', value: '432Hz Spatial EQ' },
        { label: 'Vinyl Shelf', value: '42 Saved Pressings' },
        { label: 'Listening Streak', value: '19 Nights' },
      ],
      checklist: [
        { id: 'mus-chk-1', label: 'Save 3 nocturnal focus tracks to studio shelf', done: true },
        { id: 'mus-chk-2', label: 'Host a synced vinyl queue with two friends', done: false },
        { id: 'mus-chk-3', label: 'Calibrate headphone spatial warmth curve', done: true },
      ],
    },
    radar: {
      heading: 'Live Scene & Gig Radar',
      subheading: 'Intimate jazz cellars, hi-fi listening cafes, and tonight’s indie live sets.',
      categories: ['Hi-Fi Bar', 'Live Gig', 'Record Shop'],
      pins: [
        {
          id: 'mus-p1',
          name: 'Velvet Tone Hi-Fi Listening Bar',
          category: 'Hi-Fi Bar',
          distanceLabel: '0.7 km',
          statusLabel: 'Vinyl set live now',
          xPct: 42,
          yPct: 40,
          mapsQuery: 'vinyl listening bar near me',
          detail: 'Custom horn speakers, analog rotary mixer, and warm acoustic timber lounge.',
        },
        {
          id: 'mus-p2',
          name: 'Blue Lantern Quartet Stage',
          category: 'Live Gig',
          distanceLabel: '1.4 km',
          statusLabel: 'Doors 20:30',
          xPct: 66,
          yPct: 58,
          mapsQuery: 'live jazz club near me',
          detail: 'Intimate acoustic quartet performing original nocturnal arrangements.',
        },
        {
          id: 'mus-p3',
          name: 'Groove Archive Vinyl Room',
          category: 'Record Shop',
          distanceLabel: '1.0 km',
          statusLabel: 'New Japanese pressings',
          xPct: 28,
          yPct: 62,
          mapsQuery: 'independent record store near me',
          detail: 'Curated jazz, ambient, and soul 180g pressings with headphone listening decks.',
        },
      ],
    },
    vault: {
      heading: 'Vinyl, Drops & Studio Hub',
      subheading: 'Limited-run pressings, warm acoustic presets, and curated studio sound packs.',
      categories: ['Vinyl Drops', 'Sound Packs', 'Studio Tools'],
      items: [
        {
          id: 'mus-v1',
          title: 'Nocturne Analog Sessions (180g LP)',
          category: 'Vinyl Drops',
          summary: 'Numbered gatefold pressing recorded live to quarter-inch analog tape.',
          priceOrTag: 'Edition of 500',
          highlight: 'Includes lossless stream',
        },
        {
          id: 'mus-v2',
          title: '432Hz Rain & Rhodes Stem Pack',
          category: 'Sound Packs',
          summary: '12 seamless atmospheric loops engineered for deep reading and coding.',
          priceOrTag: 'Included',
          highlight: '24-bit / 96kHz WAV',
        },
        {
          id: 'mus-v3',
          title: 'Room Acoustics EQ Calibration',
          category: 'Studio Tools',
          summary: 'One-tap warm listening curve tailored for studio monitors and headphones.',
          priceOrTag: 'Preset Ready',
          highlight: 'Zero-latency DSP',
        },
      ],
    },
    community: {
      heading: 'Listening Rooms & Crews',
      subheading: 'Drop into synced live playback lounges, share records, and chat with fellow listeners.',
      rooms: [
        {
          id: 'mus-r1',
          name: 'Late-Night Rhodes & Vinyl',
          topic: 'Spinning warm Tokyo jazz fusion & rain textures',
          activeCount: 34,
          host: 'Kaito · Studio Deck',
          messages: [
            { id: 'm1', author: 'Kaito', text: 'Next up: 1979 quartet pressing from Shibuya.', time: '2m ago' },
            { id: 'm2', author: 'Nadia', text: 'That bass warmth sounds unreal on open-back headphones.', time: '1m ago' },
          ],
        },
        {
          id: 'mus-r2',
          name: '432Hz Quiet Architecture',
          topic: 'Zero-lyric deep focus soundscapes for evening builders',
          activeCount: 51,
          host: 'Soren · Sound Lab',
          messages: [
            { id: 'm3', author: 'Soren', text: 'Starting a fresh 45-minute binaural ambient set now.', time: '4m ago' },
          ],
        },
      ],
    },
  },

  video: {
    domainId: 'video',
    personaCode: 'LUMIERE',
    domainTitle: 'Video',
    tagline: 'Private screenings, watch parties, cinema clubs & filming spots',
    accentHex: '#f97316',
    secondaryHex: '#f43f5e',
    worlds: [
      {
        id: 'video-pick-lounge',
        domainId: 'video',
        title: 'Quick Watch & Pick Lounge',
        subtitle: 'Movie/show picker lounge by mood, runtime or group',
        categoryLabel: 'Screening Room',
        destination: 'voice-room',
        iconKey: 'film',
        accentHex: '#f97316',
        secondaryHex: '#f43f5e',
        metricHint: 'Mood-matched picks',
      },
      {
        id: 'video-watch-party',
        domainId: 'video',
        title: '3D Watch Party & Trivia Hub',
        subtitle: 'Synced watch parties, cinema challenges & picks',
        categoryLabel: 'Watch Party',
        destination: 'arena',
        iconKey: 'trophy',
        accentHex: '#fb923c',
        secondaryHex: '#f43f5e',
        metricHint: 'Live rooms open',
      },
      {
        id: 'video-cinema-clubs',
        domainId: 'video',
        title: 'Cinema Clubs & Scene Rooms',
        subtitle: 'Film/anime clubs, spoiler-free rooms & scene shares',
        categoryLabel: 'Clubs',
        destination: 'community-hub',
        iconKey: 'users',
        accentHex: '#f43f5e',
        secondaryHex: '#fb923c',
        metricHint: 'Spoiler-shielded',
      },
      {
        id: 'video-cinephile-id',
        domainId: 'video',
        title: 'Cinephile Spatial ID',
        subtitle: '3D viewer profile, watch history, watchlist & cinema card',
        categoryLabel: 'Spatial ID',
        destination: 'spatial-id',
        iconKey: 'id-card',
        accentHex: '#fb923c',
        secondaryHex: '#eab308',
        metricHint: '124 films logged',
      },
      {
        id: 'video-filming-radar',
        domainId: 'video',
        title: 'Filming Spots & Premiere Radar',
        subtitle: 'Live 3D map of real filming locations, screenings & events',
        categoryLabel: '3D Radar',
        destination: 'radar-map',
        iconKey: 'radar',
        accentHex: '#f97316',
        secondaryHex: '#38bdf8',
        metricHint: '35mm & landmarks',
      },
      {
        id: 'video-curated-hub',
        domainId: 'video',
        title: 'Curated Collections Hub',
        subtitle: 'Themed collections, series hubs & spotlight picks',
        categoryLabel: 'Collections',
        destination: 'vault-hub',
        iconKey: 'vault',
        accentHex: '#fb7185',
        secondaryHex: '#f97316',
        metricHint: 'Director spotlights',
      },
    ],
    arena: {
      heading: '3D Watch Party & Trivia Hub',
      subheading: 'Sync private screenings with friends or test your director & cinematography instincts.',
      challenges: [
        {
          id: 'vid-c1',
          title: 'Friday 35mm Sci-Fi Watch Party',
          summary: 'Synchronized playback room with live reactions and post-credit discussion.',
          cadence: 'Tonight · 21:00',
          rewardLabel: 'Premiere Ticket',
          participants: 860,
          progressPct: 78,
        },
        {
          id: 'vid-c2',
          title: 'Frame-by-Frame Cinematography Quiz',
          summary: 'Identify 10 iconic films purely from lighting palettes and aspect ratios.',
          cadence: 'Daily 3-min Quiz',
          rewardLabel: 'Golden Lens Crest',
          participants: 1540,
          progressPct: 60,
        },
        {
          id: 'vid-c3',
          title: 'Under-105-Minute Masterpiece Run',
          summary: 'Watch 3 tight, high-craft films under two hours this month.',
          cadence: 'Monthly Curated',
          rewardLabel: 'Tight Cut Pin',
          participants: 1190,
          progressPct: 67,
        },
      ],
    },
    spatialId: {
      cardTitle: 'Cinephile Spatial ID',
      holderName: 'Lumiere Patron',
      handle: 'LUMIERE-SEAT-04',
      tierLabel: 'Private Screening Member',
      serialCode: 'CIN-2390-70MM',
      accentHex: '#f97316',
      secondaryHex: '#f43f5e',
      attributes: [
        { label: 'Favorite Format', value: 'Anamorphic 2.39:1' },
        { label: 'Top Genres', value: 'Sci-Fi · Neo-Noir' },
        { label: 'Watchlist Queue', value: '18 Curated Titles' },
        { label: 'Hosted Parties', value: '11 Screenings' },
      ],
      checklist: [
        { id: 'vid-chk-1', label: 'Pick tonight’s under-2-hour feature for group', done: false },
        { id: 'vid-chk-2', label: 'Bookmark 2 real-world filming streets for next trip', done: true },
        { id: 'vid-chk-3', label: 'Rate last weekend’s anime finale spoiler-free', done: true },
      ],
    },
    radar: {
      heading: 'Filming Spots & Premiere Radar',
      subheading: 'Explore independent arthouse theaters, 70mm revivals, and iconic real filming locations.',
      categories: ['Indie Cinema', 'Filming Spot', 'Premiere Event'],
      pins: [
        {
          id: 'vid-p1',
          name: 'Astoria 70mm Repertory House',
          category: 'Indie Cinema',
          distanceLabel: '1.1 km',
          statusLabel: '20:00 35mm Print',
          xPct: 40,
          yPct: 42,
          mapsQuery: 'independent art house movie theater near me',
          detail: 'Restored velvet auditorium with curved screen, live intro, and espresso bar.',
        },
        {
          id: 'vid-p2',
          name: 'Neon Arcade Overpass Bridge',
          category: 'Filming Spot',
          distanceLabel: '2.3 km',
          statusLabel: 'Iconic Rain Scene',
          xPct: 68,
          yPct: 35,
          mapsQuery: 'famous movie filming locations near me',
          detail: 'Featured in three acclaimed neo-noir night sequences; best viewed after dusk.',
        },
        {
          id: 'vid-p3',
          name: 'Rooftop Outdoor Cinema Terrace',
          category: 'Premiere Event',
          distanceLabel: '1.8 km',
          statusLabel: 'Q&A Screening Fri',
          xPct: 58,
          yPct: 68,
          mapsQuery: 'outdoor rooftop cinema screening near me',
          detail: 'Wireless spatial headphones under the skyline with director Q&A.',
        },
      ],
    },
    vault: {
      heading: 'Curated Collections Hub',
      subheading: 'Handpicked double features, atmospheric animation shelves, and tight weekend series.',
      categories: ['Director Cuts', 'Under 2h', 'Series Hubs'],
      items: [
        {
          id: 'vid-v1',
          title: 'Twilight Architecture in Cinema',
          category: 'Director Cuts',
          summary: '6 visually hypnotic films where interiors and lighting drive every scene.',
          priceOrTag: '6 Films',
          highlight: '4K HDR curated order',
        },
        {
          id: 'vid-v2',
          title: 'Zero-Filler 95-Minute Thrillers',
          category: 'Under 2h',
          summary: 'Smart, taut mysteries engineered for a crisp weeknight watch.',
          priceOrTag: '8 Picks',
          highlight: 'Spoiler-free mood tags',
        },
        {
          id: 'vid-v3',
          title: 'Cyber-Noir Animation Anthology',
          category: 'Series Hubs',
          summary: 'Essential hand-drawn sci-fi worlds with companion score playlists.',
          priceOrTag: '5 Classics',
          highlight: 'Includes scene guides',
        },
      ],
    },
    community: {
      heading: 'Cinema Clubs & Scene Rooms',
      subheading: 'Spoiler-shielded film & anime rooms discussing lighting, pacing, and hidden motifs.',
      rooms: [
        {
          id: 'vid-r1',
          name: 'Anamorphic Night Club',
          topic: 'Breaking down practical lighting & wide curved compositions',
          activeCount: 42,
          host: 'Elena · Film Curator',
          messages: [
            { id: 'v1', author: 'Elena', text: 'Tonight’s spotlight: how practical tungsten sconces shape tension.', time: '3m ago' },
            { id: 'v2', author: 'Marco', text: 'That single corridor tracking shot still gives me chills.', time: '1m ago' },
          ],
        },
        {
          id: 'vid-r2',
          name: 'Spoiler-Free Weekend Picks',
          topic: 'Ask for a 2-sentence mood recommendation with zero plot reveals',
          activeCount: 29,
          host: 'Devon · Lounge Host',
          messages: [
            { id: 'v3', author: 'Devon', text: 'Drop your mood + runtime limit and we will match a hidden gem.', time: '5m ago' },
          ],
        },
      ],
    },
  },

  gameria: {
    domainId: 'gameria',
    personaCode: 'VANGUARD',
    domainTitle: 'AIGameria',
    tagline: 'Tactical AI coaching, 3D tournaments, squads & neighborhood radar',
    accentHex: '#38bdf8',
    secondaryHex: '#a78bfa',
    worlds: [
      {
        id: 'gameria-ai-coach',
        domainId: 'gameria',
        title: 'Quick Launch AI Coach',
        subtitle: 'Tactical 3D scene & voice game coach',
        categoryLabel: 'Command Deck',
        destination: 'voice-room',
        iconKey: 'gamepad',
        accentHex: '#38bdf8',
        secondaryHex: '#a78bfa',
        metricHint: 'Spoiler-free coach',
      },
      {
        id: 'gameria-tournaments',
        domainId: 'gameria',
        title: '3D Tournament Hub',
        subtitle: 'Brackets, live prediction arenas & prize leagues',
        categoryLabel: 'Esports Arena',
        destination: 'arena',
        iconKey: 'trophy',
        accentHex: '#a78bfa',
        secondaryHex: '#38bdf8',
        metricHint: 'Season 4 live',
      },
      {
        id: 'gameria-social-club',
        domainId: 'gameria',
        title: 'Enter Social Club',
        subtitle: 'Squad chats, clubs & clip sharing',
        categoryLabel: 'Squad Club',
        destination: 'community-hub',
        iconKey: 'users',
        accentHex: '#38bdf8',
        secondaryHex: '#22d3ee',
        metricHint: 'Squad comms live',
      },
      {
        id: 'gameria-spatial-id',
        domainId: 'gameria',
        title: 'Spatial ID Profile',
        subtitle: '3D gamer card & custom procedural identity',
        categoryLabel: 'Spatial ID',
        destination: 'spatial-id',
        iconKey: 'id-card',
        accentHex: '#818cf8',
        secondaryHex: '#38bdf8',
        metricHint: 'Rank Tier S',
      },
      {
        id: 'gameria-neighborhood-map',
        domainId: 'gameria',
        title: '3D Neighborhood Map',
        subtitle: 'Live neighborhood radar with real location',
        categoryLabel: '3D Radar',
        destination: 'radar-map',
        iconKey: 'radar',
        accentHex: '#22d3ee',
        secondaryHex: '#a78bfa',
        metricHint: 'Local LAN & cafes',
      },
      {
        id: 'gameria-store',
        domainId: 'gameria',
        title: 'AIGameria Store',
        subtitle: 'Store & ecosystem items',
        categoryLabel: 'Store',
        destination: 'vault-hub',
        iconKey: 'shopping-bag',
        accentHex: '#a78bfa',
        secondaryHex: '#38bdf8',
        metricHint: 'Pro gear & skins',
      },
    ],
    arena: {
      heading: '3D Tournament Hub',
      subheading: 'Lock in bracket predictions, register for evening cup ladders, and track prize pools.',
      challenges: [
        {
          id: 'gam-c1',
          title: 'Vanguard Twilight Cup (2v2)',
          summary: 'Single-elimination evening ladder with live tactical replay review.',
          cadence: 'Starts 20:00 · 64 Squads',
          rewardLabel: 'Apex Emblem + 5,000 Pts',
          participants: 3420,
          progressPct: 84,
        },
        {
          id: 'gam-c2',
          title: 'Boss No-Hit Precision Prediction',
          summary: 'Predict the fastest parry clear in tonight’s featured speedrun showcase.',
          cadence: 'Live Prediction',
          rewardLabel: 'Tactician Crest',
          participants: 1980,
          progressPct: 58,
        },
        {
          id: 'gam-c3',
          title: '30-Minute Co-Op Raid Sprint',
          summary: 'Queue with verified chill squadmates for a focused timed dungeon clear.',
          cadence: 'Open Matchmaking',
          rewardLabel: 'Wingman Badge',
          participants: 2740,
          progressPct: 71,
        },
      ],
    },
    spatialId: {
      cardTitle: 'Spatial ID Profile',
      holderName: 'Vanguard Pilot',
      handle: 'VGD-COMMAND-01',
      tierLabel: 'Tactical Tier S',
      serialCode: 'GAM-4090-PRO',
      accentHex: '#38bdf8',
      secondaryHex: '#a78bfa',
      attributes: [
        { label: 'Controller Curve', value: 'DualSense Linear 0.04' },
        { label: 'Primary Role', value: 'Tactician / Flex' },
        { label: 'Squad Comms', value: 'Low-Latency Spatial' },
        { label: 'Season Win Rate', value: '64.8% · 42 Clears' },
      ],
      checklist: [
        { id: 'gam-chk-1', label: 'Apply deadzone & trigger curve optimization', done: true },
        { id: 'gam-chk-2', label: 'Lock tonight’s Twilight Cup bracket pick', done: false },
        { id: 'gam-chk-3', label: 'Sync clip reel to squad highlight channel', done: false },
      ],
    },
    radar: {
      heading: '3D Neighborhood Map',
      subheading: 'Spot nearby esports lounges, retro arcades, and local community LAN meetups.',
      categories: ['Esports Lounge', 'Retro Arcade', 'Gear Cafe'],
      pins: [
        {
          id: 'gam-p1',
          name: 'Apex Obsidian Gaming Arena',
          category: 'Esports Lounge',
          distanceLabel: '0.9 km',
          statusLabel: '240Hz rigs open',
          xPct: 44,
          yPct: 44,
          mapsQuery: 'esports gaming lounge cafe near me',
          detail: 'Dual curved ultrawide stations, gigabit fiber, and Friday community ladders.',
        },
        {
          id: 'gam-p2',
          name: 'Pixel Pulse Neon Arcade',
          category: 'Retro Arcade',
          distanceLabel: '1.5 km',
          statusLabel: 'Fighting night 19:00',
          xPct: 68,
          yPct: 58,
          mapsQuery: 'retro arcade bar near me',
          detail: 'Original Japanese cabinets, rhythm decks, and casual local tournaments.',
        },
        {
          id: 'gam-p3',
          name: 'Switchcraft Custom Keyboards',
          category: 'Gear Cafe',
          distanceLabel: '1.2 km',
          statusLabel: 'Test switches in-store',
          xPct: 28,
          yPct: 36,
          mapsQuery: 'gaming peripherals computer store near me',
          detail: 'Try Hall-effect magnetic keyboards, ultralight mice, and custom desk mats.',
        },
      ],
    },
    vault: {
      heading: 'AIGameria Store',
      subheading: 'Tactical hardware presets, custom spatial identity frames, and ecosystem passes.',
      categories: ['Pro Gear', 'Spatial Skins', 'Season Pass'],
      items: [
        {
          id: 'gam-v1',
          title: 'Vanguard Obsidian Hologram Frame',
          category: 'Spatial Skins',
          summary: 'Animated cyan-violet prism border for your 3D Spatial ID Profile card.',
          priceOrTag: '1,200 Pts',
          highlight: 'Instant profile unlock',
        },
        {
          id: 'gam-v2',
          title: 'Hall-Effect Low-Latency Gamepad Kit',
          category: 'Pro Gear',
          summary: 'Zero-drift magnetic thumbsticks with swappable concave pro caps.',
          priceOrTag: '$68',
          highlight: 'Verified tournament spec',
        },
        {
          id: 'gam-v3',
          title: 'Season 4 Arena Challenger Pass',
          category: 'Season Pass',
          summary: 'Priority bracket entry, VOD coach breakdowns, and squad banner set.',
          priceOrTag: '$14 / Season',
          highlight: 'Includes 4 prize cups',
        },
      ],
    },
    community: {
      heading: 'Enter Social Club',
      subheading: 'Jump into active squad channels, trade spoiler-free boss tips, and share highlight clips.',
      rooms: [
        {
          id: 'gam-r1',
          name: 'Zero-Spoiler Boss Lab',
          topic: 'Parry timing & build synergy without ruining story beats',
          activeCount: 68,
          host: 'Riven · Raid Lead',
          messages: [
            { id: 'g1', author: 'Riven', text: 'Phase 2 telegraph is the shoulder dip — dodge forward-left.', time: '2m ago' },
            { id: 'g2', author: 'Zoe', text: 'That tip saved my entire run, cleared it on the next pull!', time: '1m ago' },
          ],
        },
        {
          id: 'gam-r2',
          name: 'Controller & Setup Tuning',
          topic: 'DualSense, Xbox & PC sensitivity curves for crisp aim',
          activeCount: 37,
          host: 'Taro · Hardware Mod',
          messages: [
            { id: 'g3', author: 'Taro', text: 'Drop inner deadzone to 0.04 if your sticks are clean.', time: '4m ago' },
          ],
        },
      ],
    },
  },
};

export function getDomainLauncherBundle(domainId: DomainId): DomainLauncherBundle {
  return DOMAIN_LAUNCHER_BUNDLES[domainId] ?? DOMAIN_LAUNCHER_BUNDLES.medical;
}

export function getWorldsForDomain(domainId: DomainId): WorldCardConfig[] {
  return getDomainLauncherBundle(domainId).worlds;
}

export function toggleStringMembership(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function filterRadarPinsByCategory(
  pins: RadarPinItem[],
  selectedCategory: string | null,
): RadarPinItem[] {
  if (!selectedCategory || selectedCategory === 'All') return pins;
  return pins.filter((pin) => pin.category === selectedCategory);
}

export function filterRadarPins(
  pins: RadarPinItem[],
  selectedCategory: string | null,
  query: string,
): RadarPinItem[] {
  const byCat = filterRadarPinsByCategory(pins, selectedCategory);
  const q = query.trim().toLowerCase();
  if (!q) return byCat;
  return byCat.filter(
    (pin) =>
      pin.name.toLowerCase().includes(q) ||
      pin.category.toLowerCase().includes(q) ||
      pin.detail.toLowerCase().includes(q) ||
      pin.statusLabel.toLowerCase().includes(q),
  );
}

export function filterVaultItems(
  items: VaultItemConfig[],
  selectedCategory: string | null,
  query: string,
): VaultItemConfig[] {
  const byCat =
    !selectedCategory || selectedCategory === 'All'
      ? items
      : items.filter((item) => item.category === selectedCategory);
  const q = query.trim().toLowerCase();
  if (!q) return byCat;
  return byCat.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.highlight.toLowerCase().includes(q),
  );
}

export function advanceChallengeProgress(currentPct: number, delta = 15): number {
  if (!Number.isFinite(currentPct)) return 0;
  return Math.max(0, Math.min(100, Math.round(currentPct + delta)));
}

export function createCustomChecklistItem(
  label: string,
): { id: string; label: string; done: boolean } | null {
  const cleaned = label.trim();
  if (!cleaned) return null;
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: cleaned,
    done: false,
  };
}

export function createCommunityRoom(
  name: string,
  topic: string,
  host = 'You · Host',
): CommunityRoomItem | null {
  const cleanName = name.trim();
  const cleanTopic = topic.trim();
  if (!cleanName || !cleanTopic) return null;
  return {
    id: `room-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    topic: cleanTopic,
    activeCount: 1,
    host,
    messages: [
      {
        id: `m-${Date.now()}`,
        author: 'Host',
        text: `Room opened: ${cleanTopic}`,
        time: 'Just now',
      },
    ],
  };
}

const SUBVIEW_QUICK_PROMPTS: Record<DomainId, Record<WorldDestinationKind, string[]>> = {
  medical: {
    'voice-room': [
      'I have a mild headache & fatigue — safe steps?',
      'Find the nearest open doctor or clinic',
      '24-hour pharmacy near me',
    ],
    arena: [
      'Build a 7-day sleep recovery routine for tonight',
      'Safe hydration & electrolyte targets for daily energy',
      'Gentle morning mobility checklist for desk fatigue',
    ],
    'social-space': [
      'What questions should I ask my doctor about persistent migraines?',
      'Share gentle sleep-hygiene habits backed by clinicians',
      'Find local wellness support clinics nearby',
    ],
    'community-hub': [
      'What questions should I ask my doctor about persistent migraines?',
      'Share gentle sleep-hygiene habits backed by clinicians',
      'Find local wellness support clinics nearby',
    ],
    'spatial-id': [
      'Review my allergy & medication safety summary',
      'Suggest a gentle skin barrier routine for sensitive skin',
      'Prepare an emergency clinic info card for travel',
    ],
    'radar-map': [
      'Find the nearest open 24-hour pharmacy right now',
      'Urgent care clinics with shortest walk-in wait nearby',
      'Dermatology or general doctor appointments near me',
    ],
    'vault-hub': [
      'Check safe dosage & interaction timing for ibuprofen',
      'Compare electrolyte hydration vs plain water for fever',
      'Build a travel-ready home care & first-aid checklist',
    ],
  },
  travel: {
    'voice-room': [
      'Cheapest weekend flights & stays under $400',
      'Hidden local food spots matching my taste on Maps',
      'Plan a 3-day budget city itinerary',
    ],
    arena: [
      'Design a 48-hour walking route across historic cafes',
      'Best scenic rail & sunrise viewpoint stops nearby',
      'Low-cost weekend expedition with local markets',
    ],
    'social-space': [
      'Match me with budget-friendly weekend travel buddies',
      'Share a 3-day shared hostel & street-food itinerary',
      'Safe solo-traveler neighborhoods & evening spots',
    ],
    'community-hub': [
      'Match me with budget-friendly weekend travel buddies',
      'Share a 3-day shared hostel & street-food itinerary',
      'Safe solo-traveler neighborhoods & evening spots',
    ],
    'spatial-id': [
      'Build a carry-on packing list for a 4-day spring trip',
      'Check airport lounge & fast-track transit tips',
      'Organize my offline maps & rail pass checklist',
    ],
    'radar-map': [
      'Authentic local restaurants open late near me on Maps',
      'Quiet specialty coffee roasters with fast Wi-Fi nearby',
      'Best sunset rooftop viewpoints within walking distance',
    ],
    'vault-hub': [
      'Find the lowest-cost multi-city rail & flight deals',
      'Compare flexible boutique stays vs rail-pass bundles',
      'Best off-peak weekend flight windows this month',
    ],
  },
  pet: {
    'voice-room': [
      'Daily portion & weight plan for my dog',
      'Decode why my dog barks at the window',
      'Find fenced dog parks & vets near me',
    ],
    arena: [
      'Fun 10-minute indoor agility & recall training game',
      'Rainy-day scent enrichment puzzle for high-energy dogs',
      'Step-by-step loose-leash walking drill for parks',
    ],
    'social-space': [
      'Find friendly weekend puppy playdate groups nearby',
      'Tips for calm first greetings between two dogs',
      'Best dog-friendly patio cafes for a pack meetup',
    ],
    'community-hub': [
      'Find friendly weekend puppy playdate groups nearby',
      'Tips for calm first greetings between two dogs',
      'Best dog-friendly patio cafes for a pack meetup',
    ],
    'spatial-id': [
      'Check ideal daily calorie & feeding schedule for weight care',
      'List essential annual vet vaccines & microchip updates',
      'Decode my pet’s ear posture & evening zoomies',
    ],
    'radar-map': [
      'Cleanest fenced off-leash dog parks near me on Maps',
      '24-hour emergency vet clinics open right now',
      'Gentle fear-free pet groomers nearby',
    ],
    'vault-hub': [
      'Compare balanced high-protein diet options for active dogs',
      'Best chew-safe enrichment toys for solo home time',
      'Vet-approved dental & coat care essentials',
    ],
  },
  music: {
    'voice-room': [
      'Build a warm midnight lo-fi vinyl mix',
      'Find ambient focus tracks at 90 BPM',
      'Live jazz & vinyl listening bars nearby',
    ],
    arena: [
      'Start a 118 BPM deep-house transition stem cue',
      'Build a 45-minute late-night vinyl DJ set arc',
      'Suggest analog chord progressions for warm neo-soul',
    ],
    'social-space': [
      'Recommend tracks to queue in a midnight vinyl listening room',
      'Pair two nostalgic synthwave albums for a shared session',
      'Find live acoustic sets & intimate music rooms tonight',
    ],
    'community-hub': [
      'Recommend tracks to queue in a midnight vinyl listening room',
      'Pair two nostalgic synthwave albums for a shared session',
      'Find live acoustic sets & intimate music rooms tonight',
    ],
    'spatial-id': [
      'Analyze my favorite BPM & warm analog listening profile',
      'Tune studio headphone EQ for late-night mixing',
      'Curate 5 signature vinyl records for my sonic card',
    ],
    'radar-map': [
      'Intimate jazz clubs & vinyl hi-fi bars open tonight',
      'Independent record shops with rare pressings near me',
      'Acoustic jam stages & live indie gigs this weekend',
    ],
    'vault-hub': [
      'Compare warm open-back studio headphones for mastering',
      'Best limited-edition 180g jazz & ambient vinyl drops',
      'Compact analog synth & turntable setup for small rooms',
    ],
  },
  video: {
    'voice-room': [
      'Pick a smart thriller under 2 hours for tonight',
      'Launch a synced movie watch party with friends',
      'Show iconic real-world filming spots nearby',
    ],
    arena: [
      'Host a spoiler-free director trivia round for tonight',
      'Pick 3 visually stunning sci-fi films for a marathon',
      'Suggest an interactive watch-party double feature',
    ],
    'social-space': [
      'Break down the cinematography & lighting of neo-noir classics',
      'Pick a crowd-pleasing indie film for a group watch club',
      'Compare two iconic sci-fi endings without spoilers',
    ],
    'community-hub': [
      'Break down the cinematography & lighting of neo-noir classics',
      'Pick a crowd-pleasing indie film for a group watch club',
      'Compare two iconic sci-fi endings without spoilers',
    ],
    'spatial-id': [
      'Build a 5-film director spotlight based on my taste',
      'Recommend hidden international cinema gems under 110 min',
      'Calibrate dark-room picture & sound settings for movie night',
    ],
    'radar-map': [
      'Independent 35mm & repertory cinemas showing classics tonight',
      'Famous real-world movie filming locations near me on Maps',
      'Best IMAX & luxury Dolby screening rooms nearby',
    ],
    'vault-hub': [
      'Curate a rainy-night neo-noir & architectural thriller boxset',
      'Top 4K restorations worth watching in a dark room',
      'Short atmospheric mini-series to finish in one weekend',
    ],
  },
  gameria: {
    'voice-room': [
      'Give me a spoiler-free hint for a tough boss',
      'Optimize my DualSense or Xbox controller curve',
      'Pick a fun 30-minute co-op gaming session',
    ],
    arena: [
      'Build a warm-up aim & parry routine before Twilight Cup',
      'Give a spoiler-free boss strategy for phase 2 transitions',
      'Recommend a 2-player co-op challenge for tonight',
    ],
    'social-space': [
      'Find a calm 30-minute tactical co-op squad mission',
      'Share zero-spoiler tips for clearing high-tier raids',
      'Suggest controller sensitivity tweaks for squad play',
    ],
    'community-hub': [
      'Find a calm 30-minute tactical co-op squad mission',
      'Share zero-spoiler tips for clearing high-tier raids',
      'Suggest controller sensitivity tweaks for squad play',
    ],
    'spatial-id': [
      'Optimize deadzone & response curve for DualSense Linear 0.04',
      'Low-latency display & audio checklist for ranked sessions',
      'Track my weekly tactical milestones & boss clears',
    ],
    'radar-map': [
      'High-refresh esports lounges & LAN arenas near me',
      'Retro arcade bars & indie game meetups open tonight',
      'Local tabletop & gaming community hubs on Maps',
    ],
    'vault-hub': [
      'Compare Hall-Effect zero-drift controllers for competitive play',
      'Best low-latency wireless headset presets for spatial footsteps',
      'What perks unlock first in Season 4 Arena Challenger Pass?',
    ],
  },
};

export function getSubViewQuickPrompts(
  domainId: DomainId,
  destination: WorldDestinationKind,
): string[] {
  const domainPrompts = SUBVIEW_QUICK_PROMPTS[domainId] ?? SUBVIEW_QUICK_PROMPTS.medical;
  return domainPrompts[destination] ?? domainPrompts['voice-room'];
}

const SPATIAL_ID_STATUS_PRESETS: Record<DomainId, string[]> = {
  medical: ['Optimal Care', 'Recovery Mode', 'Travel Meds'],
  travel: ['Ready to Fly', 'In Transit', 'City Explorer'],
  pet: ['Active Play', 'Calm Rest', 'Vet Check'],
  music: ['Studio Mix', 'Vinyl Night', 'Live Set'],
  video: ['Watch Party', 'Critic Mode', 'Cozy Queue'],
  gameria: ['Ranked Queue', 'Co-Op Chill', 'Coach Active'],
};

export function getSpatialIdStatusPresets(domainId: DomainId): string[] {
  return SPATIAL_ID_STATUS_PRESETS[domainId] ?? SPATIAL_ID_STATUS_PRESETS.medical;
}

const VAULT_KIT_LABELS: Record<DomainId, string> = {
  medical: 'Care Kit',
  travel: 'Trip Shortlist',
  pet: 'Pet Basket',
  music: 'Studio Rack',
  video: 'Watchlist',
  gameria: 'Loadout Bag',
};

export function getVaultKitLabel(domainId: DomainId): string {
  return VAULT_KIT_LABELS[domainId] ?? 'Saved Kit';
}

