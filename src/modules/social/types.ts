import type { DomainId } from '../isometric/startupPresets';

/**
 * Strictly scoped to the three dedicated startup social worlds.
 * AI Gamers (gameria), Music (music), and Film/Cinema (video) are intentionally excluded.
 */
export type SocialEnabledDomainId = 'pet' | 'travel' | 'medical';

export type SocialSpaceId = 'pet-social' | 'travel-social' | 'medical-social';

export type SocialSubView =
  | 'feed'
  | 'featured'
  | 'groups'
  | 'chat'
  | 'matches'
  | 'profile';

export type SocialMediaKey = 'pet-playdate' | 'travel-coast' | 'medical-ritual';

export type SocialSortOption = 'recent' | 'popular';

export interface SocialAuthor {
  name: string;
  handle: string;
  role: string;
  initials: string;
  verified?: boolean;
}

export interface SocialComment {
  id: string;
  authorName: string;
  authorHandle: string;
  body: string;
  createdAtLabel: string;
}

export interface PetPostMeta {
  kind: 'pet';
  petName: string;
  breedOrSpecies: string;
  energyTier?: 'Sprint' | 'Trail' | 'Social';
  routineDuration?: string;
  locationLabel?: string;
  mapsQuery?: string;
  ringsReward?: number;
}

export interface TravelPostMeta {
  kind: 'travel';
  routeLabel: string;
  coordinatesLabel?: string;
  durationLabel: string;
  budgetPerDay: string;
  transitMode: string;
  mapsQuery?: string;
  stops?: string[];
}

export interface MedicalPostMeta {
  kind: 'medical';
  careTopic: string;
  checkInStatus: string;
  clinicianReviewed?: boolean;
  keyTakeaways?: string[];
}

export type DomainPostMeta = PetPostMeta | TravelPostMeta | MedicalPostMeta;

export interface SocialPost {
  id: string;
  spaceId: SocialSpaceId;
  category: string;
  author: SocialAuthor;
  createdAtLabel: string;
  createdAtMs: number;
  title: string;
  body: string;
  tags: string[];
  mediaKey?: SocialMediaKey;
  mediaAlt?: string;
  likes: number;
  likedByMe: boolean;
  bookmarked: boolean;
  comments: SocialComment[];
  meta: DomainPostMeta;
}

export interface GroupThread {
  id: string;
  authorName: string;
  title: string;
  excerpt: string;
  replyCount: number;
  updatedAtLabel: string;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderInitials: string;
  isMe: boolean;
  body: string;
  timestampLabel: string;
}

export interface SocialGroup {
  id: string;
  spaceId: SocialSpaceId;
  name: string;
  tagline: string;
  description: string;
  topicTag: string;
  memberCount: number;
  joined: boolean;
  weeklyPrompt: string;
  threads: GroupThread[];
  chatMessages: ChatMessage[];
}

export interface DirectMessageThread {
  id: string;
  spaceId: SocialSpaceId;
  partnerId: string;
  partnerName: string;
  partnerHandle: string;
  partnerRole: string;
  partnerInitials: string;
  partnerVerified?: boolean;
  messages: ChatMessage[];
}

export interface SocialBuddyProfile {
  id: string;
  spaceId: SocialSpaceId;
  name: string;
  handle: string;
  initials: string;
  role: string;
  vibe: string;
  focusLabel: string;
  locationLabel: string;
  bio: string;
  interests: string[];
  compatibilityPct: number;
  connected: boolean;
  verified?: boolean;
}

/* ==================== DOMAIN-UNIQUE TOOL MODELS ==================== */

export interface PetSpeedRoute {
  id: string;
  name: string;
  zoneLabel: string;
  distanceKm: number;
  durationMin: number;
  energyTier: 'Sprint' | 'Trail' | 'Social';
  ringReward: number;
  surface: string;
  highlights: string;
  mapsQuery: string;
  completed: boolean;
}

export interface PetTrainingQuest {
  id: string;
  title: string;
  difficulty: 'Rookie' | 'Dash' | 'Pro';
  ringReward: number;
  steps: { id: string; label: string; done: boolean }[];
}

export interface TravelWaypoint {
  id: string;
  name: string;
  region: string;
  coordinates: string;
  mapX: number; // 0..100 SVG coordinate
  mapY: number; // 0..100 SVG coordinate
  routeCode: string;
  durationLabel: string;
  budgetPerDay: string;
  transitMode: string;
  hiddenGemNote: string;
  stops: string[];
  mapsQuery: string;
  saved: boolean;
}

export interface ExpeditionLogEntry {
  id: string;
  title: string;
  location: string;
  coordinates: string;
  dateLabel: string;
  note: string;
  authorName: string;
}

export interface MedicalCareWard {
  id: string;
  name: string;
  department: string;
  nurseLead: string;
  activeMembers: number;
  focusSummary: string;
  joined: boolean;
}

export interface MedicalHabitItem {
  id: string;
  label: string;
  scheduleLabel: string;
  category: string;
  streakDays: number;
  completedToday: boolean;
}

export interface MedicalCheckInEntry {
  id: string;
  dateLabel: string;
  energyScore: number; // 1..5
  hydrationGlasses: number;
  note: string;
}

export interface SocialCopyBundle {
  locale: string;
  backToStageLabel: string;
  allCategoriesLabel: string;
  sortRecentLabel: string;
  sortPopularLabel: string;
  openOnMapsLabel: string;
  sendLabel: string;
  messageBuddyLabel: string;
  connectLabel: string;
  connectedLabel: string;
}

export interface SocialFilterOptions {
  category: string;
  tag: string | null;
  searchQuery: string;
  sortBy: SocialSortOption;
}

export interface BuddyFilterOptions {
  vibe: string;
  interest: string | null;
  searchQuery: string;
}

export interface NewSocialPostInput {
  spaceId: SocialSpaceId;
  category: string;
  title: string;
  body: string;
  tags: string[];
  authorName?: string;
  meta: DomainPostMeta;
}

export interface SocialStoreState {
  posts: SocialPost[];
  groups: SocialGroup[];
  dmThreads: DirectMessageThread[];
  buddies: SocialBuddyProfile[];
  petRoutes: PetSpeedRoute[];
  petQuests: PetTrainingQuest[];
  travelWaypoints: TravelWaypoint[];
  expeditionLogs: ExpeditionLogEntry[];
  medicalWards: MedicalCareWard[];
  medicalHabits: MedicalHabitItem[];
  medicalCheckIns: MedicalCheckInEntry[];
}

export interface ParsedSocialRoute {
  spaceId: SocialSpaceId;
  view: SocialSubView;
}

export function isSocialEnabledDomain(domainId: DomainId): domainId is SocialEnabledDomainId {
  return domainId === 'pet' || domainId === 'travel' || domainId === 'medical';
}
