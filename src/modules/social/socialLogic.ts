import type { DomainId } from '../isometric/startupPresets';
import {
  createInitialSocialState,
  SOCIAL_SPACE_DESCRIPTORS,
  type SocialSpaceDescriptor,
} from './socialData';
import {
  isSocialEnabledDomain,
  type BuddyFilterOptions,
  type NewSocialPostInput,
  type ParsedSocialRoute,
  type SocialBuddyProfile,
  type SocialEnabledDomainId,
  type SocialFilterOptions,
  type SocialPost,
  type SocialSpaceId,
  type SocialStoreState,
  type SocialSubView,
} from './types';

const STORAGE_KEY = 'ai_petros_social_worlds_v2';

const VALID_VIEWS: ReadonlySet<string> = new Set([
  'feed',
  'featured',
  'groups',
  'chat',
  'matches',
  'profile',
]);

/**
 * Strictly maps ONLY Pet, Travel, and Medical to their dedicated social space IDs.
 * AI Gamers ('gameria'), Music ('music'), and Video/Cinema ('video') MUST return null
 * so existing social modules for those startups are never touched or duplicated.
 */
export function getSocialSpaceForDomain(domainId: DomainId): SocialSpaceId | null {
  if (!isSocialEnabledDomain(domainId)) return null;
  switch (domainId) {
    case 'pet':
      return 'pet-social';
    case 'travel':
      return 'travel-social';
    case 'medical':
      return 'medical-social';
  }
}

export function getDomainForSocialSpace(spaceId: SocialSpaceId): SocialEnabledDomainId {
  return SOCIAL_SPACE_DESCRIPTORS[spaceId].domainId;
}

export function getSocialSpaceDescriptor(spaceId: SocialSpaceId): SocialSpaceDescriptor {
  return SOCIAL_SPACE_DESCRIPTORS[spaceId];
}

/**
 * Parses hash routes strictly for the 3 dedicated social worlds and their sub-views:
 * e.g., #/pet-social, #/pet-social/featured, #/travel-social/matches, #/medical-social/chat
 * Any other hash (including music-social, video-social, gameria-social) returns null.
 */
export function parseSocialRouteFromHash(hash: string): ParsedSocialRoute | null {
  const cleaned = hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (!cleaned) return null;
  const [rawSpace, rawView] = cleaned.split('/');
  if (
    rawSpace !== 'pet-social' &&
    rawSpace !== 'travel-social' &&
    rawSpace !== 'medical-social'
  ) {
    return null;
  }
  const view: SocialSubView =
    rawView && VALID_VIEWS.has(rawView) ? (rawView as SocialSubView) : 'feed';
  return { spaceId: rawSpace, view };
}

export function buildSocialRouteHash(
  spaceId: SocialSpaceId | null,
  view: SocialSubView = 'feed',
): string {
  if (!spaceId) return '';
  return view === 'feed' ? `#/${spaceId}` : `#/${spaceId}/${view}`;
}

export function filterSocialPosts(
  posts: SocialPost[],
  spaceId: SocialSpaceId,
  options: SocialFilterOptions,
): SocialPost[] {
  const query = options.searchQuery.trim().toLowerCase();
  const normalizedTag = options.tag ? options.tag.replace(/^#/, '').toLowerCase() : null;

  const filtered = posts.filter((post) => {
    if (post.spaceId !== spaceId) return false;
    if (options.category && options.category !== 'all' && post.category !== options.category) {
      return false;
    }
    if (normalizedTag && !post.tags.some((t) => t.toLowerCase() === normalizedTag)) {
      return false;
    }
    if (query.length > 0) {
      const metaText = JSON.stringify(post.meta).toLowerCase();
      const hay = `${post.title} ${post.body} ${post.author.name} ${post.category} ${post.tags.join(' ')} ${metaText}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (options.sortBy === 'popular' && b.likes !== a.likes) {
      return b.likes - a.likes;
    }
    return b.createdAtMs - a.createdAtMs;
  });
}

export function filterBuddyMatches(
  buddies: SocialBuddyProfile[],
  spaceId: SocialSpaceId,
  options: BuddyFilterOptions,
): SocialBuddyProfile[] {
  const q = options.searchQuery.trim().toLowerCase();
  const normInterest = options.interest ? options.interest.replace(/^#/, '').toLowerCase() : null;

  return buddies
    .filter((b) => {
      if (b.spaceId !== spaceId) return false;
      if (options.vibe && options.vibe !== 'all' && b.vibe !== options.vibe) {
        return false;
      }
      if (normInterest && !b.interests.some((i) => i.toLowerCase() === normInterest)) {
        return false;
      }
      if (q.length > 0) {
        const hay = `${b.name} ${b.role} ${b.vibe} ${b.focusLabel} ${b.locationLabel} ${b.bio} ${b.interests.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.compatibilityPct - a.compatibilityPct);
}

/* ==================== CORE SOCIAL REDUCERS ==================== */

export function createSocialPost(
  state: SocialStoreState,
  input: NewSocialPostInput,
  nowMs = Date.now(),
): SocialStoreState {
  const cleanTitle = input.title.trim();
  const cleanBody = input.body.trim();
  if (!cleanTitle || !cleanBody) return state;

  const authorName = (input.authorName || 'Alex Rivera').trim() || 'Alex Rivera';
  const initials =
    authorName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'AR';

  const cleanTags = Array.from(
    new Set(
      input.tags
        .map((t) => t.trim().replace(/^#/, '').toLowerCase().replace(/\s+/g, '-'))
        .filter(Boolean),
    ),
  ).slice(0, 4);

  const nextPost: SocialPost = {
    id: `${input.spaceId}-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    spaceId: input.spaceId,
    category: input.category,
    author: {
      name: authorName,
      handle: `@${authorName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'alex'}`,
      role: 'Community Member',
      initials,
    },
    createdAtLabel: 'Just now',
    createdAtMs: nowMs,
    title: cleanTitle,
    body: cleanBody,
    tags: cleanTags.length > 0 ? cleanTags : [input.spaceId.replace('-social', '')],
    likes: 1,
    likedByMe: true,
    bookmarked: false,
    comments: [],
    meta: input.meta,
  };

  return { ...state, posts: [nextPost, ...state.posts] };
}

export function togglePostLike(state: SocialStoreState, postId: string): SocialStoreState {
  return {
    ...state,
    posts: state.posts.map((post) => {
      if (post.id !== postId) return post;
      const nextLiked = !post.likedByMe;
      return {
        ...post,
        likedByMe: nextLiked,
        likes: Math.max(0, post.likes + (nextLiked ? 1 : -1)),
      };
    }),
  };
}

export function togglePostBookmark(state: SocialStoreState, postId: string): SocialStoreState {
  return {
    ...state,
    posts: state.posts.map((post) =>
      post.id === postId ? { ...post, bookmarked: !post.bookmarked } : post,
    ),
  };
}

export function addPostComment(
  state: SocialStoreState,
  postId: string,
  body: string,
  authorName = 'Alex Rivera',
): SocialStoreState {
  const trimmed = body.trim();
  if (!trimmed) return state;
  return {
    ...state,
    posts: state.posts.map((post) => {
      if (post.id !== postId) return post;
      return {
        ...post,
        comments: [
          ...post.comments,
          {
            id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            authorName,
            authorHandle: '@alexrivera',
            body: trimmed,
            createdAtLabel: 'Just now',
          },
        ],
      };
    }),
  };
}

export function toggleGroupJoin(state: SocialStoreState, groupId: string): SocialStoreState {
  return {
    ...state,
    groups: state.groups.map((grp) => {
      if (grp.id !== groupId) return grp;
      const nextJoined = !grp.joined;
      return {
        ...grp,
        joined: nextJoined,
        memberCount: Math.max(0, grp.memberCount + (nextJoined ? 1 : -1)),
      };
    }),
  };
}

export function addGroupThread(
  state: SocialStoreState,
  groupId: string,
  title: string,
  excerpt: string,
  authorName = 'Alex Rivera',
): SocialStoreState {
  const cleanTitle = title.trim();
  const cleanExcerpt = excerpt.trim();
  if (!cleanTitle || !cleanExcerpt) return state;
  return {
    ...state,
    groups: state.groups.map((grp) => {
      if (grp.id !== groupId) return grp;
      return {
        ...grp,
        threads: [
          {
            id: `gt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            authorName,
            title: cleanTitle,
            excerpt: cleanExcerpt,
            replyCount: 0,
            updatedAtLabel: 'Just now',
          },
          ...grp.threads,
        ],
      };
    }),
  };
}

export function sendGroupChatMessage(
  state: SocialStoreState,
  groupId: string,
  body: string,
): SocialStoreState {
  const trimmed = body.trim();
  if (!trimmed) return state;
  return {
    ...state,
    groups: state.groups.map((grp) => {
      if (grp.id !== groupId) return grp;
      return {
        ...grp,
        chatMessages: [
          ...grp.chatMessages,
          {
            id: `gcm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            senderName: 'Alex Rivera',
            senderInitials: 'AR',
            isMe: true,
            body: trimmed,
            timestampLabel: 'Now',
          },
        ],
      };
    }),
  };
}

export function sendDirectMessage(
  state: SocialStoreState,
  threadId: string,
  body: string,
): SocialStoreState {
  const trimmed = body.trim();
  if (!trimmed) return state;
  return {
    ...state,
    dmThreads: state.dmThreads.map((thread) => {
      if (thread.id !== threadId) return thread;
      return {
        ...thread,
        messages: [
          ...thread.messages,
          {
            id: `dm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            senderName: 'Alex Rivera',
            senderInitials: 'AR',
            isMe: true,
            body: trimmed,
            timestampLabel: 'Now',
          },
        ],
      };
    }),
  };
}

export function ensureDirectMessageThread(
  state: SocialStoreState,
  buddy: SocialBuddyProfile,
): { state: SocialStoreState; threadId: string } {
  const existing = state.dmThreads.find(
    (t) => t.spaceId === buddy.spaceId && t.partnerId === buddy.id,
  );
  if (existing) {
    return { state, threadId: existing.id };
  }
  const newId = `dm-${buddy.spaceId}-${buddy.id}`;
  const nextThread = {
    id: newId,
    spaceId: buddy.spaceId,
    partnerId: buddy.id,
    partnerName: buddy.name,
    partnerHandle: buddy.handle,
    partnerRole: `${buddy.role} · ${buddy.vibe}`,
    partnerInitials: buddy.initials,
    partnerVerified: buddy.verified,
    messages: [
      {
        id: `dm-init-${Date.now()}`,
        senderName: buddy.name,
        senderInitials: buddy.initials,
        isMe: false,
        body: `Hi! Great to connect around ${buddy.focusLabel.toLowerCase()}.`,
        timestampLabel: 'Just now',
      },
    ],
  };
  return {
    state: { ...state, dmThreads: [nextThread, ...state.dmThreads] },
    threadId: newId,
  };
}

export function toggleBuddyConnect(state: SocialStoreState, buddyId: string): SocialStoreState {
  return {
    ...state,
    buddies: state.buddies.map((b) =>
      b.id === buddyId ? { ...b, connected: !b.connected } : b,
    ),
  };
}

/* ==================== DOMAIN-UNIQUE INTERACTIVE TOOL REDUCERS ==================== */

export function togglePetRouteCompleted(state: SocialStoreState, routeId: string): SocialStoreState {
  return {
    ...state,
    petRoutes: state.petRoutes.map((r) =>
      r.id === routeId ? { ...r, completed: !r.completed } : r,
    ),
  };
}

export function togglePetQuestStep(
  state: SocialStoreState,
  questId: string,
  stepId: string,
): SocialStoreState {
  return {
    ...state,
    petQuests: state.petQuests.map((q) => {
      if (q.id !== questId) return q;
      return {
        ...q,
        steps: q.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)),
      };
    }),
  };
}

export function computePetRingScore(state: SocialStoreState): number {
  const routeRings = state.petRoutes
    .filter((r) => r.completed)
    .reduce((acc, r) => acc + r.ringReward, 0);
  const questRings = state.petQuests.reduce((acc, q) => {
    const doneSteps = q.steps.filter((s) => s.done).length;
    return acc + Math.round((doneSteps / Math.max(1, q.steps.length)) * q.ringReward);
  }, 0);
  return routeRings + questRings;
}

export function toggleTravelWaypointSaved(
  state: SocialStoreState,
  waypointId: string,
): SocialStoreState {
  return {
    ...state,
    travelWaypoints: state.travelWaypoints.map((w) =>
      w.id === waypointId ? { ...w, saved: !w.saved } : w,
    ),
  };
}

export function addExpeditionLogEntry(
  state: SocialStoreState,
  title: string,
  location: string,
  coordinates: string,
  note: string,
): SocialStoreState {
  if (!title.trim() || !note.trim()) return state;
  return {
    ...state,
    expeditionLogs: [
      {
        id: `log-${Date.now()}`,
        title: title.trim(),
        location: location.trim() || 'Uncharted Stop',
        coordinates: coordinates.trim() || 'Field Entry',
        dateLabel: 'Today',
        note: note.trim(),
        authorName: 'Alex Rivera',
      },
      ...state.expeditionLogs,
    ],
  };
}

export function toggleMedicalWardJoin(state: SocialStoreState, wardId: string): SocialStoreState {
  return {
    ...state,
    medicalWards: state.medicalWards.map((w) => {
      if (w.id !== wardId) return w;
      const next = !w.joined;
      return {
        ...w,
        joined: next,
        activeMembers: Math.max(0, w.activeMembers + (next ? 1 : -1)),
      };
    }),
  };
}

export function toggleMedicalHabit(state: SocialStoreState, habitId: string): SocialStoreState {
  return {
    ...state,
    medicalHabits: state.medicalHabits.map((h) => {
      if (h.id !== habitId) return h;
      const next = !h.completedToday;
      return {
        ...h,
        completedToday: next,
        streakDays: Math.max(0, h.streakDays + (next ? 1 : -1)),
      };
    }),
  };
}

export function addMedicalCheckIn(
  state: SocialStoreState,
  energyScore: number,
  hydrationGlasses: number,
  note: string,
): SocialStoreState {
  const trimmed = note.trim();
  if (!trimmed) return state;
  return {
    ...state,
    medicalCheckIns: [
      {
        id: `chk-${Date.now()}`,
        dateLabel: 'Just now',
        energyScore: Math.max(1, Math.min(5, Math.round(energyScore))),
        hydrationGlasses: Math.max(0, Math.min(20, Math.round(hydrationGlasses))),
        note: trimmed,
      },
      ...state.medicalCheckIns,
    ],
  };
}

/* ==================== PERSISTENCE ==================== */

export function loadSocialState(): SocialStoreState {
  if (typeof window === 'undefined') return createInitialSocialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSocialState();
    const parsed = JSON.parse(raw) as Partial<SocialStoreState>;
    const seed = createInitialSocialState();
    if (Array.isArray(parsed.posts) && Array.isArray(parsed.groups) && Array.isArray(parsed.buddies)) {
      return {
        posts: parsed.posts.length > 0 ? parsed.posts : seed.posts,
        groups: parsed.groups.length > 0 ? parsed.groups : seed.groups,
        dmThreads: Array.isArray(parsed.dmThreads) && parsed.dmThreads.length > 0 ? parsed.dmThreads : seed.dmThreads,
        buddies: parsed.buddies.length > 0 ? parsed.buddies : seed.buddies,
        petRoutes: Array.isArray(parsed.petRoutes) && parsed.petRoutes.length > 0 ? parsed.petRoutes : seed.petRoutes,
        petQuests: Array.isArray(parsed.petQuests) && parsed.petQuests.length > 0 ? parsed.petQuests : seed.petQuests,
        travelWaypoints:
          Array.isArray(parsed.travelWaypoints) && parsed.travelWaypoints.length > 0
            ? parsed.travelWaypoints
            : seed.travelWaypoints,
        expeditionLogs:
          Array.isArray(parsed.expeditionLogs) && parsed.expeditionLogs.length > 0
            ? parsed.expeditionLogs
            : seed.expeditionLogs,
        medicalWards:
          Array.isArray(parsed.medicalWards) && parsed.medicalWards.length > 0
            ? parsed.medicalWards
            : seed.medicalWards,
        medicalHabits:
          Array.isArray(parsed.medicalHabits) && parsed.medicalHabits.length > 0
            ? parsed.medicalHabits
            : seed.medicalHabits,
        medicalCheckIns:
          Array.isArray(parsed.medicalCheckIns) && parsed.medicalCheckIns.length > 0
            ? parsed.medicalCheckIns
            : seed.medicalCheckIns,
      };
    }
  } catch {
    // Clean fallback
  }
  return createInitialSocialState();
}

export function saveSocialState(state: SocialStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
