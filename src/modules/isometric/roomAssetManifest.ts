import type { DomainId } from './startupPresets';

export type FloorStyle =
  | 'obsidian-glass'
  | 'oak-parquet'
  | 'sterile-stone'
  | 'acoustic-wood'
  | 'cinema-carpet'
  | 'agility-turf'
  | 'terrace-stone';

export type FallbackPropKind =
  | 'tactical-desk'
  | 'ergonomic-chair'
  | 'plush-sofa'
  | 'console-stand'
  | 'boom-mic-desk'
  | 'round-consult-table'
  | 'scanner-unit'
  | 'vitals-stand'
  | 'pharmacy-counter'
  | 'rx-shelving'
  | 'holo-route-table'
  | 'luggage-set'
  | 'map-desk'
  | 'bistro-table'
  | 'pet-bed'
  | 'feeding-station'
  | 'agility-tunnel'
  | 'agility-hurdle'
  | 'grooming-table'
  | 'dj-console'
  | 'vinyl-rack'
  | 'floor-lamp'
  | 'cinema-screen'
  | 'cinema-chair'
  | 'coffee-table'
  | 'storyboard-wall'
  | 'human-seated'
  | 'human-standing'
  | 'pet-companion';

export interface RoomAssetSlot {
  slotId: string;
  /** Path under public/models/ (e.g. /models/props/ps5.glb). Future drop-ins auto-replace the fallback. */
  glbUrl: string;
  fallbackKind: FallbackPropKind;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  tintHex?: string;
  pose?: 'standing' | 'seated';
  animationClip?: string;
}

export interface RoomPalette {
  bgHex: string;
  floorPrimary: string;
  floorSecondary: string;
  floorStyle: FloorStyle;
  wallHex: string;
  trimHex: string;
  keyLightHex: string;
  rimLightHex: string;
  accentHex: string;
  ambientIntensity: number;
}

export interface RoomZoneConfig {
  id: string;
  domainId: DomainId;
  label: string;
  shortLabel: string;
  subtitle: string;
  /** Optional pre-assembled complete Blender room .glb URL */
  roomGlbUrl?: string;
  /** Optional pre-rendered FC 27-style menu stage backdrop image (disables full-room .glb & locks camera) */
  menuBackdropUrl?: string;
  /** Lock OrbitControls for fixed game-menu camera framing */
  lockCamera?: boolean;
  palette: RoomPalette;
  cameraPose: {
    position: [number, number, number];
    target: [number, number, number];
    zoom: number;
  };
  slots: RoomAssetSlot[];
}

export const DOMAIN_ROOM_SUITES: Record<DomainId, RoomZoneConfig[]> = {
  gameria: [
    {
      id: 'pro-command',
      domainId: 'gameria',
      label: 'Pro Command & Tactical Arena',
      shortLabel: 'Command Arena',
      subtitle: 'FC 27-style tactical menu stage with living gamer coach & frosted HUD',
      menuBackdropUrl: '/backgrounds/gameria_menu_stage.jpg',
      lockCamera: true,
      palette: {
        bgHex: '#060911',
        floorPrimary: '#0c101a',
        floorSecondary: '#131928',
        floorStyle: 'obsidian-glass',
        wallHex: '#0e1320',
        trimHex: '#1f293d',
        keyLightHex: '#e2ecff',
        rimLightHex: '#8b5cf6',
        accentHex: '#38bdf8',
        ambientIntensity: 0.48,
      },
      cameraPose: { position: [0.22, 1.24, 3.85], target: [0.05, 0.84, 0.0], zoom: 1.02 },
      slots: [
        { slotId: 'avatar_coach', glbUrl: '/models/characters/kristi.glb', fallbackKind: 'human-standing', position: [0.78, 0, 0.25], rotationY: -0.28, pose: 'standing' },
      ],
    },
    {
      id: 'console-lounge',
      domainId: 'gameria',
      label: 'Console & Couch Lounge',
      shortLabel: 'Console Lounge',
      subtitle: 'Warm dark-wood lounge with PS5, Xbox Series X & living players',
      roomGlbUrl: '/models/rooms/gameria_console_lounge.glb',
      palette: {
        bgHex: '#120e16',
        floorPrimary: '#241b16',
        floorSecondary: '#2d221c',
        floorStyle: 'acoustic-wood',
        wallHex: '#17131d',
        trimHex: '#2f263b',
        keyLightHex: '#ffe9d6',
        rimLightHex: '#a78bfa',
        accentHex: '#a78bfa',
        ambientIntensity: 0.40,
      },
      cameraPose: { position: [5.2, 2.25, 9.6], target: [-0.2, 1.15, -0.4], zoom: 1.00 },
      slots: [
        { slotId: 'gamer_two', glbUrl: '/models/characters/robot_animated.glb', fallbackKind: 'human-seated', position: [-0.15, 0.46, 0.56], rotationY: Math.PI, scale: 0.78, pose: 'seated', animationClip: 'Sitting' },
        { slotId: 'gamer_host', glbUrl: '/models/characters/soldier_animated.glb', fallbackKind: 'human-standing', position: [-1.85, 0, -1.35], rotationY: 0.50, pose: 'standing', animationClip: 'Idle' },
      ],
    },
    {
      id: 'stream-booth',
      domainId: 'gameria',
      label: 'Stream & Review Booth',
      shortLabel: 'Stream Booth',
      subtitle: 'Creator & VOD review studio with boom mic, studio monitors & analyst',
      roomGlbUrl: '/models/rooms/gameria_stream_booth.glb',
      palette: {
        bgHex: '#0a0f18',
        floorPrimary: '#111622',
        floorSecondary: '#182032',
        floorStyle: 'obsidian-glass',
        wallHex: '#121826',
        trimHex: '#253147',
        keyLightHex: '#e6f4ff',
        rimLightHex: '#22d3ee',
        accentHex: '#22d3ee',
        ambientIntensity: 0.38,
      },
      cameraPose: { position: [4.8, 2.2, 8.9], target: [-0.4, 1.2, -0.6], zoom: 1.04 },
      slots: [
        { slotId: 'avatar_analyst', glbUrl: '/models/characters/soldier_animated.glb', fallbackKind: 'human-standing', position: [2.05, 0, -1.30], rotationY: -0.48, pose: 'standing', animationClip: 'Idle' },
      ],
    },
  ],

  medical: [
    {
      id: 'consultation-lounge',
      domainId: 'medical',
      label: 'Warm Consultation Lounge',
      shortLabel: 'Consultation',
      subtitle: 'Soft ivory & warm oak suite with round table, frosted glass & doctor + patient',
      roomGlbUrl: '/models/rooms/medical_consultation.glb',
      palette: {
        bgHex: '#141a1d',
        floorPrimary: '#362b22',
        floorSecondary: '#42352a',
        floorStyle: 'oak-parquet',
        wallHex: '#d8d3ca',
        trimHex: '#7a6350',
        keyLightHex: '#fff5e8',
        rimLightHex: '#2dd4bf',
        accentHex: '#2dd4bf',
        ambientIntensity: 0.65,
      },
      cameraPose: { position: [5.1, 2.3, 9.5], target: [-0.2, 1.15, -0.35], zoom: 1.05 },
      slots: [
        { slotId: 'consult_table', glbUrl: '/models/props/round_consult_table.glb', fallbackKind: 'round-consult-table', position: [-0.7, 0, -0.4], rotationY: 0 },
        { slotId: 'chair_doctor', glbUrl: '/models/props/armchair.glb', fallbackKind: 'ergonomic-chair', position: [-1.65, 0, -0.9], rotationY: 0.7 },
        { slotId: 'chair_patient', glbUrl: '/models/props/ergonomic_chair.glb', fallbackKind: 'ergonomic-chair', position: [0.25, 0, 0.1], rotationY: -2.4, tintHex: '#cbd5e1' },
        { slotId: 'tablet_consult', glbUrl: '/models/props/ipad_pro.glb', fallbackKind: 'round-consult-table', position: [-0.7, 0.76, -0.4], rotationY: 0.4 },
        { slotId: 'avatar_doctor', glbUrl: '/models/props/dalia.glb', fallbackKind: 'human-standing', position: [-1.85, 0, 0.45], rotationY: 0.55, pose: 'standing' },
        { slotId: 'avatar_patient', glbUrl: '/models/characters/xbot_animated.glb', fallbackKind: 'human-standing', position: [1.05, 0, -0.6], rotationY: -0.65, pose: 'standing', animationClip: 'agree' },
      ],
    },
    {
      id: 'diagnostic-bay',
      domainId: 'medical',
      label: 'Diagnostic & Scan Bay',
      shortLabel: 'Diagnostic Bay',
      subtitle: 'Cool-lit sterile stone imaging bay with diagnostic scanner & vitals telemetry',
      roomGlbUrl: '/models/rooms/medical_diagnostic.glb',
      palette: {
        bgHex: '#0d181e',
        floorPrimary: '#1d2830',
        floorSecondary: '#24323c',
        floorStyle: 'sterile-stone',
        wallHex: '#c8d6df',
        trimHex: '#3b5263',
        keyLightHex: '#eefaff',
        rimLightHex: '#38bdf8',
        accentHex: '#38bdf8',
        ambientIntensity: 0.62,
      },
      cameraPose: { position: [5.4, 2.45, 9.8], target: [-0.25, 1.25, -0.5], zoom: 1.02 },
      slots: [
        { slotId: 'scanner_unit', glbUrl: '/models/props/scanner_unit.glb', fallbackKind: 'scanner-unit', position: [-1.25, 0, -1.2], rotationY: 0.35 },
        { slotId: 'vitals_stand', glbUrl: '/models/props/vitals_stand.glb', fallbackKind: 'vitals-stand', position: [0.65, 0, -1.6], rotationY: -0.3 },
        { slotId: 'avatar_specialist', glbUrl: '/models/props/dalia.glb', fallbackKind: 'human-standing', position: [1.15, 0, 0.25], rotationY: -0.45, pose: 'standing' },
      ],
    },
    {
      id: 'pharmacy-corner',
      domainId: 'medical',
      label: 'Wellness & Pharmacy Corner',
      shortLabel: 'Pharmacy Corner',
      subtitle: 'Calm care counter with organized Rx shelving & care guide',
      roomGlbUrl: '/models/rooms/medical_pharmacy.glb',
      palette: {
        bgHex: '#101b1a',
        floorPrimary: '#24302d',
        floorSecondary: '#2b3936',
        floorStyle: 'sterile-stone',
        wallHex: '#cfd9d4',
        trimHex: '#426158',
        keyLightHex: '#f5fffb',
        rimLightHex: '#34d399',
        accentHex: '#34d399',
        ambientIntensity: 0.6,
      },
      cameraPose: { position: [4.9, 2.25, 9.2], target: [-0.3, 1.2, -0.6], zoom: 1.08 },
      slots: [
        { slotId: 'pharmacy_counter', glbUrl: '/models/props/pharmacy_counter.glb', fallbackKind: 'pharmacy-counter', position: [-1.0, 0, -0.8], rotationY: 0 },
        { slotId: 'rx_shelving', glbUrl: '/models/props/rx_shelving.glb', fallbackKind: 'rx-shelving', position: [-1.1, 0, -2.85], rotationY: 0 },
        { slotId: 'tablet_rx', glbUrl: '/models/props/ipad_pro.glb', fallbackKind: 'pharmacy-counter', position: [-0.6, 0.96, -0.75], rotationY: 0.1 },
        { slotId: 'avatar_pharmacist', glbUrl: '/models/props/casual_guest.glb', fallbackKind: 'human-standing', position: [-1.0, 0, -1.7], rotationY: 0.15, pose: 'standing' },
      ],
    },
  ],

  travel: [
    {
      id: 'departure-lounge',
      domainId: 'travel',
      label: 'Panoramic Departure Lounge',
      shortLabel: 'Departure Lounge',
      subtitle: 'Dusk skyline windows, holographic route table & travelers with luggage',
      palette: {
        bgHex: '#0d1322',
        floorPrimary: '#1a2030',
        floorSecondary: '#232b40',
        floorStyle: 'obsidian-glass',
        wallHex: '#182133',
        trimHex: '#8b6f47',
        keyLightHex: '#ffe8d1',
        rimLightHex: '#38bdf8',
        accentHex: '#38bdf8',
        ambientIntensity: 0.56,
      },
      cameraPose: { position: [5.5, 2.45, 10.2], target: [-0.15, 1.25, -0.5], zoom: 1.0 },
      slots: [
        { slotId: 'holo_route_table', glbUrl: '/models/props/holo_route_table.glb', fallbackKind: 'holo-route-table', position: [-0.2, 0, -0.4], rotationY: 0 },
        { slotId: 'lounge_sofa', glbUrl: '/models/props/plush_sofa.glb', fallbackKind: 'plush-sofa', position: [-2.1, 0, 0.4], rotationY: 1.15, tintHex: '#27344d' },
        { slotId: 'luggage_main', glbUrl: '/models/props/luggage_set.glb', fallbackKind: 'luggage-set', position: [1.35, 0, 0.65], rotationY: -0.4 },
        { slotId: 'avatar_traveler_1', glbUrl: '/models/props/advisor.glb', fallbackKind: 'human-standing', position: [0.95, 0, 0.25], rotationY: -0.5, pose: 'standing' },
        { slotId: 'avatar_traveler_2', glbUrl: '/models/props/dalia.glb', fallbackKind: 'human-standing', position: [-1.3, 0, -1.3], rotationY: 0.45, pose: 'standing' },
      ],
    },
    {
      id: 'route-studio',
      domainId: 'travel',
      label: 'Route & Itinerary Studio',
      shortLabel: 'Route Studio',
      subtitle: 'Flight & stay planning desk with interactive map wall & advisor',
      palette: {
        bgHex: '#101827',
        floorPrimary: '#2c221b',
        floorSecondary: '#362a21',
        floorStyle: 'oak-parquet',
        wallHex: '#1a2334',
        trimHex: '#a3804e',
        keyLightHex: '#fff3e2',
        rimLightHex: '#60a5fa',
        accentHex: '#f59e0b',
        ambientIntensity: 0.58,
      },
      cameraPose: { position: [5.0, 2.25, 9.2], target: [-0.3, 1.2, -0.6], zoom: 1.06 },
      slots: [
        { slotId: 'map_desk', glbUrl: '/models/props/map_desk.glb', fallbackKind: 'map-desk', position: [-0.95, 0, -1.2], rotationY: 0 },
        { slotId: 'advisor_chair', glbUrl: '/models/props/armchair.glb', fallbackKind: 'ergonomic-chair', position: [-1.7, 0, -0.25], rotationY: 2.6 },
        { slotId: 'tablet_itinerary', glbUrl: '/models/props/ipad_pro.glb', fallbackKind: 'map-desk', position: [-0.85, 0.77, -1.1], rotationY: 0.2 },
        { slotId: 'avatar_advisor', glbUrl: '/models/props/advisor.glb', fallbackKind: 'human-standing', position: [0.75, 0, -0.3], rotationY: -0.55, pose: 'standing' },
      ],
    },
    {
      id: 'taste-terrace',
      domainId: 'travel',
      label: 'Local Taste & Street Terrace',
      shortLabel: 'Taste Terrace',
      subtitle: 'Warm semi-outdoor café terrace with bistro tables & ambient sconce glow',
      palette: {
        bgHex: '#1a1412',
        floorPrimary: '#302924',
        floorSecondary: '#3b322c',
        floorStyle: 'terrace-stone',
        wallHex: '#33261f',
        trimHex: '#7c5a3f',
        keyLightHex: '#ffdfba',
        rimLightHex: '#fb923c',
        accentHex: '#f59e0b',
        ambientIntensity: 0.6,
      },
      cameraPose: { position: [5.1, 2.25, 9.4], target: [-0.2, 1.15, -0.4], zoom: 1.05 },
      slots: [
        { slotId: 'bistro_1', glbUrl: '/models/props/bistro_table.glb', fallbackKind: 'bistro-table', position: [-1.45, 0, -0.6], rotationY: 0 },
        { slotId: 'bistro_2', glbUrl: '/models/props/bistro_table.glb', fallbackKind: 'bistro-table', position: [0.55, 0, -1.2], rotationY: 0.4 },
        { slotId: 'avatar_guest_1', glbUrl: '/models/props/casual_guest.glb', fallbackKind: 'human-standing', position: [-0.65, 0, 0.45], rotationY: -0.4, pose: 'standing' },
        { slotId: 'avatar_guest_2', glbUrl: '/models/props/dalia.glb', fallbackKind: 'human-standing', position: [1.15, 0, -0.4], rotationY: -0.7, pose: 'standing' },
      ],
    },
  ],

  pet: [
    {
      id: 'care-feeding',
      domainId: 'pet',
      label: 'Calm Care & Feeding Room',
      shortLabel: 'Care & Feeding',
      subtitle: 'Warm wood & terracotta sanctuary with plush pet bed, bowls & companion pup',
      palette: {
        bgHex: '#191512',
        floorPrimary: '#3e2d20',
        floorSecondary: '#4a3728',
        floorStyle: 'oak-parquet',
        wallHex: '#d8c5b4',
        trimHex: '#9c5a3c',
        keyLightHex: '#fff0dd',
        rimLightHex: '#f59e0b',
        accentHex: '#f59e0b',
        ambientIntensity: 0.64,
      },
      cameraPose: { position: [5.0, 2.2, 9.2], target: [-0.25, 1.05, -0.35], zoom: 1.08 },
      slots: [
        { slotId: 'pet_bed', glbUrl: '/models/props/pet_bed.glb', fallbackKind: 'pet-bed', position: [-1.05, 0, 0.15], rotationY: 0 },
        { slotId: 'pet_dog_main', glbUrl: '/models/props/dog.glb', fallbackKind: 'pet-companion', position: [-1.05, 0.12, 0.15], rotationY: 0.45 },
        { slotId: 'feeding_station', glbUrl: '/models/props/feeding_station.glb', fallbackKind: 'feeding-station', position: [-2.35, 0, -1.55], rotationY: 0.3 },
        { slotId: 'caretaker_chair', glbUrl: '/models/props/armchair.glb', fallbackKind: 'ergonomic-chair', position: [-2.25, 0, 0.35], rotationY: 1.0 },
        { slotId: 'avatar_caretaker', glbUrl: '/models/props/dalia.glb', fallbackKind: 'human-standing', position: [0.85, 0, 0.3], rotationY: -0.55, pose: 'standing' },
      ],
    },
    {
      id: 'agility-arena',
      domainId: 'pet',
      label: 'Indoor Agility & Play Arena',
      shortLabel: 'Agility Arena',
      subtitle: 'Soft green agility turf with curved tunnel, jump hurdle & trainer',
      palette: {
        bgHex: '#101b14',
        floorPrimary: '#1d4026',
        floorSecondary: '#244d2e',
        floorStyle: 'agility-turf',
        wallHex: '#cfd9cf',
        trimHex: '#396342',
        keyLightHex: '#f7fff4',
        rimLightHex: '#4ade80',
        accentHex: '#4ade80',
        ambientIntensity: 0.66,
      },
      cameraPose: { position: [5.4, 2.35, 9.9], target: [-0.2, 1.05, -0.3], zoom: 1.02 },
      slots: [
        { slotId: 'agility_tunnel', glbUrl: '/models/props/agility_tunnel.glb', fallbackKind: 'agility-tunnel', position: [-1.55, 0, -1.1], rotationY: 0.3 },
        { slotId: 'agility_hurdle', glbUrl: '/models/props/agility_hurdle.glb', fallbackKind: 'agility-hurdle', position: [0.45, 0, -0.9], rotationY: -0.35 },
        { slotId: 'pet_dog_active', glbUrl: '/models/props/dog.glb', fallbackKind: 'pet-companion', position: [-0.35, 0, 0.25], rotationY: 0.85 },
        { slotId: 'avatar_trainer', glbUrl: '/models/props/advisor.glb', fallbackKind: 'human-standing', position: [1.35, 0, 0.45], rotationY: -0.7, pose: 'standing' },
      ],
    },
    {
      id: 'grooming-suite',
      domainId: 'pet',
      label: 'Grooming & Recovery Suite',
      shortLabel: 'Grooming Suite',
      subtitle: 'Softly lit care station with hydraulic grooming table & specialist',
      palette: {
        bgHex: '#13191d',
        floorPrimary: '#242e35',
        floorSecondary: '#2b3740',
        floorStyle: 'sterile-stone',
        wallHex: '#d5dde0',
        trimHex: '#5c7280',
        keyLightHex: '#f4fbff',
        rimLightHex: '#fbbf24',
        accentHex: '#fbbf24',
        ambientIntensity: 0.62,
      },
      cameraPose: { position: [4.9, 2.2, 9.0], target: [-0.25, 1.1, -0.4], zoom: 1.08 },
      slots: [
        { slotId: 'grooming_table', glbUrl: '/models/props/grooming_table.glb', fallbackKind: 'grooming-table', position: [-0.85, 0, -0.6], rotationY: 0.15 },
        { slotId: 'pet_dog_groom', glbUrl: '/models/props/dog.glb', fallbackKind: 'pet-companion', position: [-0.85, 0.82, -0.6], rotationY: 0.35 },
        { slotId: 'care_shelf', glbUrl: '/models/props/rx_shelving.glb', fallbackKind: 'rx-shelving', position: [-2.4, 0, -2.5], rotationY: 0 },
        { slotId: 'avatar_groomer', glbUrl: '/models/props/casual_guest.glb', fallbackKind: 'human-standing', position: [0.7, 0, -0.2], rotationY: -0.65, pose: 'standing' },
      ],
    },
  ],

  music: [
    {
      id: 'production-studio',
      domainId: 'music',
      label: 'Acoustic Production Studio',
      shortLabel: 'Studio',
      subtitle: 'Walnut acoustic panels, studio monitors, synth console, ukulele & producer',
      palette: {
        bgHex: '#15100d',
        floorPrimary: '#291d16',
        floorSecondary: '#33241c',
        floorStyle: 'acoustic-wood',
        wallHex: '#1e1612',
        trimHex: '#6e472b',
        keyLightHex: '#ffebd6',
        rimLightHex: '#fb923c',
        accentHex: '#fb923c',
        ambientIntensity: 0.54,
      },
      cameraPose: { position: [5.1, 2.25, 9.4], target: [-0.25, 1.2, -0.55], zoom: 1.06 },
      slots: [
        { slotId: 'dj_console', glbUrl: '/models/props/dj_console.glb', fallbackKind: 'dj-console', position: [-0.95, 0, -1.4], rotationY: 0 },
        { slotId: 'monitor_left', glbUrl: '/models/props/studio_speaker.glb', fallbackKind: 'dj-console', position: [-2.0, 0.78, -1.5], rotationY: 0.25 },
        { slotId: 'monitor_right', glbUrl: '/models/props/studio_speaker.glb', fallbackKind: 'dj-console', position: [0.1, 0.78, -1.5], rotationY: -0.25 },
        { slotId: 'ukulele_prop', glbUrl: '/models/props/ukulele.glb', fallbackKind: 'dj-console', position: [-2.55, 0, -0.15], rotationY: 0.5 },
        { slotId: 'tablet_daw', glbUrl: '/models/props/ipad_pro.glb', fallbackKind: 'dj-console', position: [-0.95, 0.79, -1.2], rotationY: 0 },
        { slotId: 'avatar_producer', glbUrl: '/models/props/advisor.glb', fallbackKind: 'human-standing', position: [0.95, 0, 0.25], rotationY: -0.45, pose: 'standing' },
      ],
    },
    {
      id: 'vinyl-lounge',
      domainId: 'music',
      label: 'Vinyl & Listening Lounge',
      shortLabel: 'Vinyl Lounge',
      subtitle: 'Backlit vinyl record wall, deep sofa, warm floor lamp & relaxed listener',
      palette: {
        bgHex: '#140f12',
        floorPrimary: '#241a18',
        floorSecondary: '#2d211e',
        floorStyle: 'oak-parquet',
        wallHex: '#1d1418',
        trimHex: '#8a5a36',
        keyLightHex: '#ffe3c4',
        rimLightHex: '#f97316',
        accentHex: '#f59e0b',
        ambientIntensity: 0.5,
      },
      cameraPose: { position: [5.0, 2.15, 9.2], target: [-0.25, 1.1, -0.45], zoom: 1.07 },
      slots: [
        { slotId: 'vinyl_rack', glbUrl: '/models/props/vinyl_rack.glb', fallbackKind: 'vinyl-rack', position: [-1.0, 0, -2.75], rotationY: 0 },
        { slotId: 'lounge_sofa', glbUrl: '/models/props/plush_sofa.glb', fallbackKind: 'plush-sofa', position: [-0.95, 0, 0.45], rotationY: Math.PI, tintHex: '#3b2422' },
        { slotId: 'floor_lamp', glbUrl: '/models/props/floor_lamp.glb', fallbackKind: 'floor-lamp', position: [-2.55, 0, 0.15], rotationY: 0 },
        { slotId: 'lounge_chair', glbUrl: '/models/props/armchair.glb', fallbackKind: 'ergonomic-chair', position: [1.05, 0, -0.35], rotationY: -0.7 },
        { slotId: 'avatar_listener', glbUrl: '/models/props/dalia.glb', fallbackKind: 'human-standing', position: [0.95, 0, 0.55], rotationY: -0.5, pose: 'standing' },
      ],
    },
    {
      id: 'live-deck',
      domainId: 'music',
      label: 'Live Vibe & Stage Deck',
      shortLabel: 'Stage Deck',
      subtitle: 'Atmospheric night stage corner with live mix deck & sub-bass stacks',
      palette: {
        bgHex: '#0b0914',
        floorPrimary: '#110f1c',
        floorSecondary: '#181428',
        floorStyle: 'obsidian-glass',
        wallHex: '#120f1e',
        trimHex: '#5b21b6',
        keyLightHex: '#f3e8ff',
        rimLightHex: '#ec4899',
        accentHex: '#f97316',
        ambientIntensity: 0.46,
      },
      cameraPose: { position: [5.2, 2.35, 9.6], target: [-0.2, 1.25, -0.5], zoom: 1.04 },
      slots: [
        { slotId: 'live_dj_deck', glbUrl: '/models/props/dj_console.glb', fallbackKind: 'dj-console', position: [-0.85, 0, -1.1], rotationY: 0 },
        { slotId: 'stage_speaker_l', glbUrl: '/models/props/studio_speaker.glb', fallbackKind: 'dj-console', position: [-2.45, 0, -1.6], scale: 2.2, rotationY: 0.35 },
        { slotId: 'stage_speaker_r', glbUrl: '/models/props/studio_speaker.glb', fallbackKind: 'dj-console', position: [0.75, 0, -1.6], scale: 2.2, rotationY: -0.35 },
        { slotId: 'avatar_dj', glbUrl: '/models/characters/michelle_animated.glb', fallbackKind: 'human-standing', position: [-0.85, 0, -1.95], rotationY: 0.1, pose: 'standing', animationClip: 'SambaDance' },
      ],
    },
  ],

  video: [
    {
      id: 'cinema-room',
      domainId: 'video',
      label: 'Private Cinema Screening Room',
      shortLabel: 'Cinema Room',
      subtitle: 'Dark theater carpet, warm wall sconces, wide curved screen & tiered lounge chairs',
      palette: {
        bgHex: '#0a090e',
        floorPrimary: '#1a1118',
        floorSecondary: '#22161f',
        floorStyle: 'cinema-carpet',
        wallHex: '#140f14',
        trimHex: '#612536',
        keyLightHex: '#ffdcd4',
        rimLightHex: '#f43f5e',
        accentHex: '#f43f5e',
        ambientIntensity: 0.44,
      },
      cameraPose: { position: [5.3, 2.35, 9.8], target: [-0.3, 1.25, -0.6], zoom: 1.03 },
      slots: [
        { slotId: 'cinema_screen', glbUrl: '/models/props/cinema_screen.glb', fallbackKind: 'cinema-screen', position: [-0.95, 0.65, -2.95], rotationY: 0 },
        { slotId: 'cinema_speaker_l', glbUrl: '/models/props/studio_speaker.glb', fallbackKind: 'cinema-screen', position: [-2.95, 0, -2.7], scale: 1.8, rotationY: 0.2 },
        { slotId: 'cinema_speaker_r', glbUrl: '/models/props/studio_speaker.glb', fallbackKind: 'cinema-screen', position: [1.05, 0, -2.7], scale: 1.8, rotationY: -0.2 },
        { slotId: 'cinema_chair_1', glbUrl: '/models/props/armchair.glb', fallbackKind: 'cinema-chair', position: [-1.75, 0, -0.35], rotationY: Math.PI },
        { slotId: 'cinema_chair_2', glbUrl: '/models/props/armchair.glb', fallbackKind: 'cinema-chair', position: [-0.15, 0, -0.35], rotationY: Math.PI },
        { slotId: 'avatar_host', glbUrl: '/models/props/casual_guest.glb', fallbackKind: 'human-standing', position: [1.25, 0, 0.35], rotationY: -0.5, pose: 'standing' },
      ],
    },
    {
      id: 'watch-party',
      domainId: 'video',
      label: 'Watch-Party Living Room',
      shortLabel: 'Watch Party',
      subtitle: 'Intimate living space with sectional sofa, coffee table & ambient backlight TV',
      palette: {
        bgHex: '#110f16',
        floorPrimary: '#261e1a',
        floorSecondary: '#302621',
        floorStyle: 'oak-parquet',
        wallHex: '#1c1824',
        trimHex: '#4f3d63',
        keyLightHex: '#ffeadd',
        rimLightHex: '#fb7185',
        accentHex: '#fb7185',
        ambientIntensity: 0.56,
      },
      cameraPose: { position: [5.1, 2.2, 9.4], target: [-0.25, 1.15, -0.4], zoom: 1.06 },
      slots: [
        { slotId: 'living_tv', glbUrl: '/models/props/cinema_screen.glb', fallbackKind: 'cinema-screen', position: [-0.9, 0.85, -2.85], scale: 0.72, rotationY: 0 },
        { slotId: 'sectional_sofa', glbUrl: '/models/props/plush_sofa.glb', fallbackKind: 'plush-sofa', position: [-0.9, 0, 0.75], rotationY: Math.PI, tintHex: '#2f293b' },
        { slotId: 'coffee_table', glbUrl: '/models/props/coffee_table.glb', fallbackKind: 'coffee-table', position: [-0.9, 0, -0.65], rotationY: 0 },
        { slotId: 'remote_tablet', glbUrl: '/models/props/ipad_pro.glb', fallbackKind: 'coffee-table', position: [-0.85, 0.44, -0.65], rotationY: 0.25 },
        { slotId: 'friend_1', glbUrl: '/models/props/dalia.glb', fallbackKind: 'human-standing', position: [1.1, 0, 0.25], rotationY: -0.6, pose: 'standing' },
      ],
    },
    {
      id: 'scene-studio',
      domainId: 'video',
      label: 'Scene & Location Studio',
      shortLabel: 'Scene Studio',
      subtitle: 'Film breakdown room with storyboard displays & curator workstation',
      palette: {
        bgHex: '#0e1118',
        floorPrimary: '#161b24',
        floorSecondary: '#1c2330',
        floorStyle: 'obsidian-glass',
        wallHex: '#141923',
        trimHex: '#3c4961',
        keyLightHex: '#edf2ff',
        rimLightHex: '#e11d48',
        accentHex: '#e11d48',
        ambientIntensity: 0.52,
      },
      cameraPose: { position: [4.9, 2.25, 9.0], target: [-0.3, 1.2, -0.55], zoom: 1.08 },
      slots: [
        { slotId: 'storyboard_wall', glbUrl: '/models/props/storyboard_wall.glb', fallbackKind: 'storyboard-wall', position: [-0.95, 0, -2.75], rotationY: 0 },
        { slotId: 'director_desk', glbUrl: '/models/props/map_desk.glb', fallbackKind: 'map-desk', position: [-0.95, 0, -1.05], rotationY: 0 },
        { slotId: 'director_chair', glbUrl: '/models/props/armchair.glb', fallbackKind: 'ergonomic-chair', position: [-0.95, 0, -0.1], rotationY: Math.PI },
        { slotId: 'avatar_director', glbUrl: '/models/props/advisor.glb', fallbackKind: 'human-standing', position: [0.95, 0, 0.25], rotationY: -0.5, pose: 'standing' },
      ],
    },
  ],
};

export function getRoomsForDomain(domainId: DomainId): RoomZoneConfig[] {
  return DOMAIN_ROOM_SUITES[domainId] ?? DOMAIN_ROOM_SUITES.medical;
}

export function getRoomConfig(domainId: DomainId, roomId?: string | null): RoomZoneConfig {
  const rooms = getRoomsForDomain(domainId);
  if (roomId) {
    const found = rooms.find((r) => r.id === roomId);
    if (found) return found;
  }
  return rooms[0];
}
