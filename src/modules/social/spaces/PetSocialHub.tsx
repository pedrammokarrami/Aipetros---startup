import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Compass,
  Flame,
  HeartPulse,
  MessageSquare,
  PawPrint,
  Route,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { SPRINGS, STAGE_PANEL_VARIANTS } from '../../../motion/transitions';
import { SOCIAL_SPACE_DESCRIPTORS } from '../socialData';
import { computePetRingScore } from '../socialLogic';
import type {
  DirectMessageThread,
  NewSocialPostInput,
  PetSpeedRoute,
  PetTrainingQuest,
  SocialBuddyProfile,
  SocialGroup,
  SocialPost,
  SocialSpaceId,
  SocialStoreState,
  SocialSubView,
} from '../types';
import { WORLD_STAGE_ARTWORK } from '../components/SocialMediaImage';
import {
  MapsDeepLink,
  MobileSpatialBottomDock,
  SocialBuddyMatcherSection,
  SocialChatAndDmsSection,
  SocialComposerModal,
  SocialFeedSection,
  SocialGroupsSection,
  SocialProfileSection,
  type ChatSelectionTarget,
  type DockNavItem,
  type WorldThemeTokens,
} from '../components/SocialPrimitives';

/**
 * High-Speed Sonic-Inspired Spatial Glass Theme:
 * Refined midnight obsidian-cobalt glass with luminous electric cyan and champagne-gold kinetic highlights.
 */
const PET_SPATIAL_THEME: WorldThemeTokens = {
  mode: 'dark',
  glassSurface: 'bg-[#081329]/78 backdrop-blur-xl shadow-[0_20px_50px_rgba(2,8,24,0.45)]',
  glassSubtle: 'bg-[#050C1D]/72',
  glassElevated: 'bg-[#0D2147]/85 ring-1 ring-[#00E5FF]/35',
  hairline: 'border-white/[0.09]',
  headingFont: 'tracking-tight',
  titleText: 'text-white',
  bodyText: 'text-[#C6DEFA]',
  mutedText: 'text-[#7DA4D4]',
  accentText: 'text-[#00E5FF]',
  accentIndicator: 'bg-gradient-to-r from-[#00E5FF] to-[#FACC15]',
  accentSolidBtn:
    'bg-gradient-to-r from-[#00E5FF] to-[#38BDF8] text-[#040A18] hover:brightness-110 shadow-[0_8px_24px_rgba(0,229,255,0.28)]',
  accentSoftSurface: 'bg-[#00E5FF]/14 text-[#7AEFFF]',
  secondaryBtn: 'bg-white/[0.07] text-[#D8EAFF] hover:bg-white/[0.12] hover:text-white',
  ghostBtn: 'text-[#8AB1DF] hover:bg-white/[0.06] hover:text-white',
  input:
    'border-white/[0.12] bg-[#040B1A]/85 text-white placeholder:text-[#6C93C4] focus:border-[#00E5FF]/65',
  avatarBg: 'bg-gradient-to-br from-[#00E5FF] to-[#2563EB] text-[#040A18]',
  bubbleMe: 'bg-gradient-to-r from-[#00D8F5] to-[#29B6F6] text-[#040A18] font-medium',
  bubbleOther: 'bg-[#0D1E40] text-[#E3F1FF] border border-white/[0.08]',
  modalOverlay: 'bg-[#020612]/78',
  modalPanel: 'bg-[#081329]/96',
};

const DOCK_ITEMS: DockNavItem[] = [
  { id: 'feed', shortLabel: 'Feed', label: 'Stream', icon: Flame },
  { id: 'featured', shortLabel: 'Routes', label: 'Routes & Quests', icon: Route },
  { id: 'groups', shortLabel: 'Clubs', label: 'Clubs', icon: Users },
  { id: 'chat', shortLabel: 'Chat', label: 'Chat & DMs', icon: MessageSquare },
  { id: 'matches', shortLabel: 'Match', label: 'Match', icon: Sparkles },
];

interface PetSocialHubProps {
  state: SocialStoreState;
  activeView: SocialSubView;
  selectedChatTarget: ChatSelectionTarget | null;
  onChangeView: (view: SocialSubView) => void;
  onSwitchSpace: (spaceId: SocialSpaceId) => void;
  onBackToStage: () => void;
  onSelectChatTarget: (target: ChatSelectionTarget) => void;
  onCreatePost: (input: NewSocialPostInput) => void;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onAddComment: (postId: string, body: string) => void;
  onToggleGroupJoin: (groupId: string) => void;
  onAddGroupThread: (groupId: string, title: string, excerpt: string) => void;
  onSendGroupMessage: (groupId: string, body: string) => void;
  onSendDirectMessage: (threadId: string, body: string) => void;
  onToggleBuddyConnect: (buddyId: string) => void;
  onStartDirectMessage: (buddy: SocialBuddyProfile) => void;
  onTogglePetRoute: (routeId: string) => void;
  onTogglePetQuestStep: (questId: string, stepId: string) => void;
}

export const PetSocialHub: React.FC<PetSocialHubProps> = ({
  state,
  activeView,
  selectedChatTarget,
  onChangeView,
  onSwitchSpace,
  onBackToStage,
  onSelectChatTarget,
  onCreatePost,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onToggleGroupJoin,
  onAddGroupThread,
  onSendGroupMessage,
  onSendDirectMessage,
  onToggleBuddyConnect,
  onStartDirectMessage,
  onTogglePetRoute,
  onTogglePetQuestStep,
}) => {
  const descriptor = SOCIAL_SPACE_DESCRIPTORS['pet-social'];
  const stageArt = WORLD_STAGE_ARTWORK['pet-social'];
  const [composerOpen, setComposerOpen] = useState(false);
  const [energyFilter, setEnergyFilter] = useState<'All' | 'Sprint' | 'Trail' | 'Social'>('All');

  const petPosts = useMemo(
    () => state.posts.filter((p) => p.spaceId === 'pet-social'),
    [state.posts],
  );
  const petGroups: SocialGroup[] = useMemo(
    () => state.groups.filter((g) => g.spaceId === 'pet-social'),
    [state.groups],
  );
  const petDms: DirectMessageThread[] = useMemo(
    () => state.dmThreads.filter((d) => d.spaceId === 'pet-social'),
    [state.dmThreads],
  );
  const petBuddies = useMemo(
    () => state.buddies.filter((b) => b.spaceId === 'pet-social'),
    [state.buddies],
  );

  const ringScore = useMemo(() => computePetRingScore(state), [state]);
  const completedRoutesCount = state.petRoutes.filter((r) => r.completed).length;

  const filteredRoutes: PetSpeedRoute[] = useMemo(
    () =>
      energyFilter === 'All'
        ? state.petRoutes
        : state.petRoutes.filter((r) => r.energyTier === energyFilter),
    [state.petRoutes, energyFilter],
  );

  return (
    <div
      data-testid="social-world-pet-social"
      className="fixed inset-0 z-40 overflow-y-auto bg-[#040A18] text-white"
    >
      {/* Subtle Ambient Twilight Speed-Park Backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <img
          src={stageArt.src}
          alt=""
          className="h-[520px] w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#040A18]/55 via-[#040A18]/90 to-[#040A18]" />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 82% 10%, rgba(0,229,255,0.16), transparent 38%), radial-gradient(circle at 18% 20%, rgba(250,204,21,0.10), transparent 34%)',
          }}
        />
      </div>

      {/* Ultra-Clean Floating Spatial Header (Single Row — Zero Clutter) */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#050C1D]/82 backdrop-blur-xl">
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#00E5FF]/80 to-[#FACC15]/70" />
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          {/* Left: Back + Minimal Brand */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToStage}
              data-testid="social-back-to-stage"
              aria-label="Return to 3D Stage"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.05] text-[#B8D7F8] transition hover:border-[#00E5FF]/50 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#00E5FF] to-[#2563EB] text-[#040A18]">
                <PawPrint className="h-4 w-4" />
              </span>
              <span className="text-sm font-bold tracking-tight text-white sm:text-base">
                Pet Social
              </span>
            </div>
          </div>

          {/* Center: Desktop Gliding Spatial Nav */}
          <nav
            aria-label="Pet Social Sections"
            className="hidden items-center gap-1 rounded-full border border-white/[0.09] bg-[#071228]/80 p-1 lg:flex"
          >
            {DOCK_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  data-testid={`pet-nav-${item.id}`}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active ? 'text-[#040A18]' : 'text-[#A9C9EE] hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pet-desktop-nav-pill"
                      transition={SPRINGS.snappy}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#00E5FF] to-[#5CEBFF]"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Live Ring Telemetry + Quiet 3-World Switcher + Profile */}
          <div className="flex items-center gap-2">
            <div
              data-testid="pet-ring-counter"
              className="inline-flex items-center gap-1 rounded-full border border-[#FACC15]/30 bg-[#FACC15]/10 px-2.5 py-1 text-[11px] font-bold text-[#FDE047]"
            >
              <Zap className="h-3 w-3 fill-current" />
              <span>{ringScore}</span>
            </div>

            <div className="flex items-center rounded-full border border-white/[0.1] bg-white/[0.04] p-0.5">
              <button
                type="button"
                onClick={() => onSwitchSpace('pet-social')}
                aria-label="Pet Social"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#00E5FF] text-[#040A18]"
              >
                <PawPrint className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSwitchSpace('travel-social')}
                data-testid="switch-space-travel-social"
                aria-label="Switch to Travel Social"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#8BB3E0] transition hover:text-white"
              >
                <Compass className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSwitchSpace('medical-social')}
                data-testid="switch-space-medical-social"
                aria-label="Switch to Medical Social"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#8BB3E0] transition hover:text-white"
              >
                <HeartPulse className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onChangeView('profile')}
              data-testid="pet-nav-profile"
              aria-label="Pack Profile"
              className={`flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold transition ${
                activeView === 'profile'
                  ? 'bg-[#FACC15] text-[#040A18] ring-2 ring-[#FACC15]/40'
                  : 'bg-white/[0.08] text-white hover:bg-white/[0.15]'
              }`}
            >
              AR
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-16 lg:pt-8">
        <AnimatePresence mode="wait">
          {activeView === 'feed' && (
            <motion.div
              key="pet-feed"
              variants={STAGE_PANEL_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-8"
            >
              {/* Full-Bleed Architectural Twilight Speed-Park Hero */}
              <section className="relative overflow-hidden rounded-[28px] border border-white/[0.1]">
                <img
                  src={stageArt.src}
                  alt={stageArt.alt}
                  className="h-[240px] w-full object-cover sm:h-[290px]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#040A18] via-[#040A18]/55 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
                  <div className="max-w-xl">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#00E5FF]">
                      Kinetic Pack Club · Twilight Circuit
                    </p>
                    <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                      Run fast, train smart &amp; meet your local pack.
                    </h1>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={SPRINGS.tap}
                    onClick={() => onChangeView('featured')}
                    className="inline-flex w-fit items-center gap-2 rounded-full bg-gradient-to-r from-[#00E5FF] to-[#38BDF8] px-5 py-2.5 text-xs font-bold text-[#040A18] shadow-[0_10px_28px_rgba(0,229,255,0.3)]"
                  >
                    <Route className="h-4 w-4" />
                    <span>Explore Speed Routes</span>
                  </motion.button>
                </div>
              </section>

              <SocialFeedSection
                descriptor={descriptor}
                theme={PET_SPATIAL_THEME}
                posts={petPosts}
                onToggleLike={onToggleLike}
                onToggleBookmark={onToggleBookmark}
                onAddComment={onAddComment}
                onOpenComposer={() => setComposerOpen(true)}
                composerButtonLabel="New Post"
                renderPostMeta={(post: SocialPost) => {
                  if (post.meta.kind !== 'pet') return null;
                  return (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-white/[0.08] bg-[#050C1D]/75 px-4 py-3 text-xs">
                      <span className="font-semibold text-[#FDE047]">
                        {post.meta.petName} · {post.meta.breedOrSpecies}
                      </span>
                      {post.meta.energyTier && (
                        <span className="text-[#00E5FF]">{post.meta.energyTier} Pace</span>
                      )}
                      {post.meta.routineDuration && (
                        <span className="text-[#8AB1DF]">{post.meta.routineDuration}</span>
                      )}
                      {post.meta.ringsReward && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#FDE047]">
                          <Zap className="h-3 w-3 fill-current" />+{post.meta.ringsReward}
                        </span>
                      )}
                      {post.meta.mapsQuery && (
                        <MapsDeepLink
                          query={post.meta.mapsQuery}
                          label={post.meta.locationLabel ?? 'Park Location'}
                          className="ml-auto bg-white/[0.08] text-[#7AEFFF] hover:bg-white/[0.14]"
                        />
                      )}
                    </div>
                  );
                }}
              />
            </motion.div>
          )}

          {/* SIGNATURE VIEW: Kinetic Park Routes & Training Quests */}
          {activeView === 'featured' && (
            <motion.div
              key="pet-featured"
              variants={STAGE_PANEL_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-8"
              data-testid="pet-featured-routes-quests"
            >
              <div className="flex flex-col gap-4 border-b border-white/[0.09] pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#00E5FF]">
                    Kinetic Track Deck
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    Park Routes &amp; Trick Quests
                  </h2>
                </div>
                <div className="flex items-center gap-5">
                  {(['All', 'Sprint', 'Trail', 'Social'] as const).map((tier) => {
                    const active = energyFilter === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setEnergyFilter(tier)}
                        className={`relative pb-1.5 text-xs font-semibold transition ${
                          active ? 'text-white' : 'text-[#7DA4D4] hover:text-white'
                        }`}
                      >
                        {tier}
                        {active && (
                          <motion.span
                            layoutId="pet-route-tier-line"
                            transition={SPRINGS.snappy}
                            className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#00E5FF] to-[#FACC15]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean 3-Column Spatial Track Cards */}
              <div className="grid gap-5 lg:grid-cols-3">
                {filteredRoutes.map((route) => (
                  <motion.div
                    key={route.id}
                    layout
                    transition={SPRINGS.layout}
                    data-testid={`pet-route-${route.id}`}
                    className={`flex flex-col justify-between rounded-3xl border p-6 backdrop-blur-xl transition ${
                      route.completed
                        ? 'border-[#FACC15]/45 bg-[#0C1D3F]/88 shadow-[0_18px_40px_rgba(250,204,21,0.12)]'
                        : 'border-white/[0.09] bg-[#081329]/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold uppercase tracking-wider text-[#00E5FF]">
                          {route.energyTier}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-[#FDE047]">
                          <Zap className="h-3.5 w-3.5 fill-current" />+{route.ringReward}
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-lg font-bold text-white">{route.name}</h3>
                      <p className="text-xs text-[#7DA4D4]">{route.zoneLabel}</p>

                      <p className="mt-3 text-xs font-medium text-[#A9CBEF]">
                        {route.distanceKm} km · {route.durationMin} min · {route.surface}
                      </p>

                      <p className="mt-3 text-sm leading-relaxed text-[#C6DEFA]">
                        {route.highlights}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
                      <MapsDeepLink
                        query={route.mapsQuery}
                        label="Map"
                        className="bg-white/[0.06] text-[#8CEBFF] hover:bg-white/[0.12]"
                      />
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        transition={SPRINGS.tap}
                        onClick={() => onTogglePetRoute(route.id)}
                        data-testid={`toggle-pet-route-${route.id}`}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                          route.completed
                            ? 'bg-[#FACC15] text-[#040A18]'
                            : 'bg-[#00E5FF] text-[#040A18] hover:brightness-110'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{route.completed ? 'Completed' : 'Log Run'}</span>
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Training Quests */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-[#FACC15]" />
                  <h3 className="text-lg font-bold text-white">Skill &amp; Recall Quests</h3>
                </div>

                <div className="grid gap-5 md:grid-cols-3">
                  {state.petQuests.map((quest: PetTrainingQuest) => {
                    const doneCount = quest.steps.filter((s) => s.done).length;
                    const pct = Math.round((doneCount / Math.max(1, quest.steps.length)) * 100);
                    return (
                      <div
                        key={quest.id}
                        className="rounded-3xl border border-white/[0.09] bg-[#081329]/80 p-6 backdrop-blur-xl"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold uppercase tracking-wider text-[#FDE047]">
                            {quest.difficulty}
                          </span>
                          <span className="font-semibold text-[#00E5FF]">
                            +{quest.ringReward} Rings
                          </span>
                        </div>
                        <h4 className="mt-2 text-base font-bold text-white">{quest.title}</h4>

                        <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <motion.div
                            animate={{ width: `${pct}%` }}
                            transition={SPRINGS.layout}
                            className="h-full rounded-full bg-gradient-to-r from-[#00E5FF] to-[#FACC15]"
                          />
                        </div>

                        <div className="mt-4 space-y-2">
                          {quest.steps.map((step) => (
                            <button
                              key={step.id}
                              type="button"
                              onClick={() => onTogglePetQuestStep(quest.id, step.id)}
                              data-testid={`pet-quest-step-${step.id}`}
                              className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                                step.done
                                  ? 'bg-[#FACC15]/10 text-[#FEF08A]'
                                  : 'text-[#C6DEFA] hover:bg-white/[0.05]'
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                                  step.done
                                    ? 'bg-[#FACC15] text-[#040A18]'
                                    : 'border border-white/25'
                                }`}
                              >
                                {step.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                              </span>
                              <span className="leading-snug">{step.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {activeView === 'groups' && (
            <motion.div
              key="pet-groups"
              variants={STAGE_PANEL_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <SocialGroupsSection
                theme={PET_SPATIAL_THEME}
                groups={petGroups}
                sectionTitle="Pack Clubs & Rooms"
                sectionSubtitle="Join agility runners, calm sniff-walk packs, and indoor cat enrichment rooms."
                onToggleJoin={onToggleGroupJoin}
                onAddThread={onAddGroupThread}
                onOpenGroupChat={(groupId) => {
                  onSelectChatTarget({ kind: 'group', id: groupId });
                  onChangeView('chat');
                }}
              />
            </motion.div>
          )}

          {activeView === 'chat' && (
            <motion.div
              key="pet-chat"
              variants={STAGE_PANEL_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <SocialChatAndDmsSection
                theme={PET_SPATIAL_THEME}
                groups={petGroups}
                dmThreads={petDms}
                selectedTarget={selectedChatTarget}
                onSelectTarget={onSelectChatTarget}
                onSendGroupMessage={onSendGroupMessage}
                onSendDirectMessage={onSendDirectMessage}
              />
            </motion.div>
          )}

          {activeView === 'matches' && (
            <motion.div
              key="pet-matches"
              variants={STAGE_PANEL_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <SocialBuddyMatcherSection
                descriptor={descriptor}
                theme={PET_SPATIAL_THEME}
                buddies={petBuddies}
                sectionTitle="Playdate & Training Buddy Match"
                sectionSubtitle="Connect with nearby pet owners who match your pace, temperament, and training style."
                onToggleConnect={onToggleBuddyConnect}
                onStartDirectMessage={onStartDirectMessage}
              />
            </motion.div>
          )}

          {activeView === 'profile' && (
            <motion.div
              key="pet-profile"
              variants={STAGE_PANEL_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <SocialProfileSection
                theme={PET_SPATIAL_THEME}
                profileHeadline="Twilight park runner, recall-training enthusiast & weekend coastal pack host."
                profileRole="Pet Social · Kinetic Club Member"
                stats={[
                  { label: 'Rings', value: `${ringScore}` },
                  { label: 'Routes', value: `${completedRoutesCount}/${state.petRoutes.length}` },
                  { label: 'Saved', value: `${petPosts.filter((p) => p.bookmarked).length}` },
                ]}
                savedPosts={petPosts.filter((p) => p.bookmarked)}
                joinedGroups={petGroups.filter((g) => g.joined)}
                connectedBuddies={petBuddies.filter((b) => b.connected)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Floating Bottom Spatial Dock */}
      <MobileSpatialBottomDock
        items={DOCK_ITEMS}
        activeView={activeView}
        onChangeView={onChangeView}
        dockClassName="border-white/[0.12] bg-[#061024]/92 shadow-[0_18px_40px_rgba(0,0,0,0.6)]"
        activeIndicatorClassName="bg-gradient-to-r from-[#00E5FF] to-[#38BDF8]"
        activeTextClassName="text-[#040A18]"
        idleTextClassName="text-[#8AB1DF]"
        layoutNamespace="pet"
      />

      <SocialComposerModal
        open={composerOpen}
        descriptor={descriptor}
        theme={PET_SPATIAL_THEME}
        onClose={() => setComposerOpen(false)}
        onSubmitPost={onCreatePost}
        modalTitle="Share a Pack Moment"
      />
    </div>
  );
};
