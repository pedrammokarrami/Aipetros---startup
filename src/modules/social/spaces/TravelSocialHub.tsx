import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Compass,
  HeartPulse,
  Map as MapIcon,
  MessageSquare,
  Navigation,
  PawPrint,
  Plus,
  ScrollText,
  Sparkles,
  Users,
} from 'lucide-react';
import { SPRINGS, STAGE_PANEL_VARIANTS } from '../../../motion/transitions';
import { SOCIAL_SPACE_DESCRIPTORS } from '../socialData';
import type {
  DirectMessageThread,
  NewSocialPostInput,
  SocialBuddyProfile,
  SocialGroup,
  SocialPost,
  SocialSpaceId,
  SocialStoreState,
  SocialSubView,
  TravelWaypoint,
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
 * Tomb Raider & Indiana Jones Atmospheric Expedition Theme:
 * Deep obsidian volcanic stone glass with warm amber lantern glow, sunlit limestone/sand highlights,
 * editorial Cormorant Garamond serif headings, and precision JetBrains Mono coordinates.
 */
const TRAVEL_SPATIAL_THEME: WorldThemeTokens = {
  mode: 'dark',
  glassSurface: 'bg-[#17120D]/80 backdrop-blur-xl shadow-[0_22px_54px_rgba(0,0,0,0.52)]',
  glassSubtle: 'bg-[#110D09]/76',
  glassElevated: 'bg-[#231B12]/88 ring-1 ring-[#D99B38]/40',
  hairline: 'border-[#E6C999]/[0.12]',
  headingFont: "font-['Cormorant_Garamond',serif] tracking-normal",
  titleText: 'text-[#FAF0DC]',
  bodyText: 'text-[#DDD0B8]',
  mutedText: 'text-[#A89271]',
  accentText: 'text-[#E6B253]',
  accentIndicator: 'bg-gradient-to-r from-[#D99B38] to-[#F3D79E]',
  accentSolidBtn:
    'bg-gradient-to-r from-[#E2AA49] to-[#C88928] text-[#140F09] hover:brightness-110 shadow-[0_10px_26px_rgba(217,155,56,0.28)]',
  accentSoftSurface: 'bg-[#D99B38]/18 text-[#F2CA7B]',
  secondaryBtn: 'bg-[#E6C999]/[0.08] text-[#EFE0C4] hover:bg-[#E6C999]/[0.15] hover:text-white',
  ghostBtn: 'text-[#B59E7B] hover:bg-[#E6C999]/[0.07] hover:text-[#FAF0DC]',
  input:
    'border-[#E6C999]/[0.16] bg-[#0F0C08]/88 text-[#FAF0DC] placeholder:text-[#8E7A5D] focus:border-[#E6B253]/65',
  avatarBg: 'bg-gradient-to-br from-[#E2AA49] to-[#98641C] text-[#140F09]',
  bubbleMe: 'bg-gradient-to-r from-[#E2AA49] to-[#CE912F] text-[#140F09] font-medium',
  bubbleOther: 'bg-[#221A12] text-[#F4E6CE] border border-[#E6C999]/[0.12]',
  modalOverlay: 'bg-[#070503]/80',
  modalPanel: 'bg-[#17120D]/96',
};

const DOCK_ITEMS: DockNavItem[] = [
  { id: 'feed', shortLabel: 'Journal', label: 'Field Journal', icon: ScrollText },
  { id: 'featured', shortLabel: 'Atlas', label: 'Expedition Atlas', icon: MapIcon },
  { id: 'groups', shortLabel: 'Guilds', label: 'Explorer Guilds', icon: Users },
  { id: 'chat', shortLabel: 'Chat', label: 'Campfire Chat', icon: MessageSquare },
  { id: 'matches', shortLabel: 'Co-Travel', label: 'Co-Travelers', icon: Sparkles },
];

interface TravelSocialHubProps {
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
  onToggleWaypointSaved: (waypointId: string) => void;
  onAddExpeditionLog: (title: string, location: string, coordinates: string, note: string) => void;
}

export const TravelSocialHub: React.FC<TravelSocialHubProps> = ({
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
  onToggleWaypointSaved,
  onAddExpeditionLog,
}) => {
  const descriptor = SOCIAL_SPACE_DESCRIPTORS['travel-social'];
  const stageArt = WORLD_STAGE_ARTWORK['travel-social'];
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedWaypointId, setSelectedWaypointId] = useState<string>(
    state.travelWaypoints[0]?.id ?? '',
  );
  const [logTitle, setLogTitle] = useState('');
  const [logLocation, setLogLocation] = useState('');
  const [logCoords, setLogCoords] = useState('');
  const [logNote, setLogNote] = useState('');

  const travelPosts = useMemo(
    () => state.posts.filter((p) => p.spaceId === 'travel-social'),
    [state.posts],
  );
  const travelGroups: SocialGroup[] = useMemo(
    () => state.groups.filter((g) => g.spaceId === 'travel-social'),
    [state.groups],
  );
  const travelDms: DirectMessageThread[] = useMemo(
    () => state.dmThreads.filter((d) => d.spaceId === 'travel-social'),
    [state.dmThreads],
  );
  const travelBuddies = useMemo(
    () => state.buddies.filter((b) => b.spaceId === 'travel-social'),
    [state.buddies],
  );

  const activeWaypoint: TravelWaypoint | undefined =
    state.travelWaypoints.find((w) => w.id === selectedWaypointId) ?? state.travelWaypoints[0];
  const savedWaypointsCount = state.travelWaypoints.filter((w) => w.saved).length;

  return (
    <div
      data-testid="social-world-travel-social"
      className="fixed inset-0 z-40 overflow-y-auto bg-[#0D0B08] text-[#FAF0DC]"
    >
      {/* Atmospheric Mediterranean Sandstone Archway Backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <img
          src={stageArt.src}
          alt=""
          className="h-[520px] w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D0B08]/55 via-[#0D0B08]/92 to-[#0D0B08]" />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 12%, rgba(217,155,56,0.14), transparent 40%), radial-gradient(circle at 12% 70%, rgba(160,104,32,0.10), transparent 40%)',
          }}
        />
      </div>

      {/* Minimal Expedition Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6C999]/[0.1] bg-[#100D09]/84 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToStage}
              data-testid="social-back-to-stage"
              aria-label="Return to 3D Stage"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6C999]/[0.14] bg-[#E6C999]/[0.05] text-[#DFC9A4] transition hover:border-[#E6B253]/60 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E6B253]/50 bg-[#21180E] text-[#E6B253]">
                <Compass className="h-4 w-4" />
              </span>
              <span className="font-['Cormorant_Garamond',serif] text-xl font-bold tracking-wide text-[#FAF0DC] sm:text-2xl">
                Travel Social
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden font-['JetBrains_Mono',monospace] text-[11px] text-[#B39A74] md:inline">
              {activeWaypoint?.coordinates ?? '44.1069 N, 9.7284 E'}
            </span>

            {/* Quiet 3-World Switcher */}
            <div className="flex items-center rounded-full border border-[#E6C999]/[0.14] bg-[#E6C999]/[0.04] p-0.5">
              <button
                type="button"
                onClick={() => onSwitchSpace('pet-social')}
                data-testid="switch-space-pet-social"
                aria-label="Switch to Pet Social"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#B39A74] transition hover:text-white"
              >
                <PawPrint className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSwitchSpace('travel-social')}
                aria-label="Travel Social"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E2AA49] text-[#140F09]"
              >
                <Compass className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSwitchSpace('medical-social')}
                data-testid="switch-space-medical-social"
                aria-label="Switch to Medical Social"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#B39A74] transition hover:text-white"
              >
                <HeartPulse className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onChangeView('profile')}
              data-testid="travel-nav-profile"
              aria-label="Explorer Passport"
              className={`flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold transition ${
                activeView === 'profile'
                  ? 'bg-[#E2AA49] text-[#140F09]'
                  : 'bg-[#E6C999]/[0.1] text-[#FAF0DC] hover:bg-[#E6C999]/[0.18]'
              }`}
            >
              AR
            </button>
          </div>
        </div>
      </header>

      {/* Two-Column Spatial Atlas Layout (Desktop Left Explorer Rail) */}
      <div className="mx-auto grid max-w-7xl gap-7 px-4 pb-28 pt-6 sm:px-6 lg:grid-cols-[236px_minmax(0,1fr)] lg:pb-16 lg:pt-8">
        <aside className="hidden lg:block">
          <div className="sticky top-[88px] space-y-5">
            <nav
              aria-label="Travel Social Sections"
              className="space-y-1 rounded-3xl border border-[#E6C999]/[0.12] bg-[#17120D]/80 p-2.5 backdrop-blur-xl"
            >
              {DOCK_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeView(item.id)}
                    data-testid={`travel-nav-${item.id}`}
                    className={`relative flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                      active ? 'text-[#140F09]' : 'text-[#D6C3A2] hover:text-[#FAF0DC]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="travel-rail-active"
                        transition={SPRINGS.snappy}
                        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#E6B862] to-[#CFA04A]"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4 shrink-0" />
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Minimalist Field Telemetry Strip */}
            <div className="rounded-3xl border border-[#E6C999]/[0.14] bg-[#17120D]/76 p-5 backdrop-blur-xl">
              <p className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.2em] text-[#E6B253]">
                Expedition Ledger
              </p>
              <p className="mt-2 font-['Cormorant_Garamond',serif] text-2xl font-bold text-[#FAF0DC]">
                {savedWaypointsCount} Pins Charted
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#A89271]">
                {state.expeditionLogs.length} overland field entries logged across Mediterranean &amp;
                Atlantic paths.
              </p>
              <button
                type="button"
                onClick={() => onChangeView('featured')}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E6B253] transition hover:text-[#F8DDA0]"
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>Open Cartography →</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Fluid View Stage */}
        <main className="min-w-0">
          <AnimatePresence mode="wait">
            {activeView === 'feed' && (
              <motion.div
                key="travel-feed"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-8"
              >
                {/* Full-Bleed Tomb Raider / Indiana Jones Editorial Archway Stage */}
                <section className="relative overflow-hidden rounded-[28px] border border-[#E6C999]/[0.16]">
                  <img
                    src={stageArt.src}
                    alt={stageArt.alt}
                    className="h-[240px] w-full object-cover sm:h-[290px]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D0B08] via-[#0D0B08]/50 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
                    <div className="max-w-xl">
                      <p className="font-['JetBrains_Mono',monospace] text-[11px] uppercase tracking-[0.22em] text-[#E6B253]">
                        44°06&apos;N · 09°44&apos;E · OVERLAND DISPATCH
                      </p>
                      <h1 className="mt-1.5 font-['Cormorant_Garamond',serif] text-3xl font-bold leading-tight text-[#FAF0DC] sm:text-4xl">
                        Routes carved by stone, rail &amp; lantern light.
                      </h1>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={SPRINGS.tap}
                      onClick={() => onChangeView('featured')}
                      className="inline-flex w-fit items-center gap-2 rounded-full bg-gradient-to-r from-[#E2AA49] to-[#C88928] px-5 py-2.5 text-xs font-bold text-[#140F09] shadow-[0_10px_28px_rgba(217,155,56,0.3)]"
                    >
                      <MapIcon className="h-4 w-4" />
                      <span>Open Waypoint Atlas</span>
                    </motion.button>
                  </div>
                </section>

                <SocialFeedSection
                  descriptor={descriptor}
                  theme={TRAVEL_SPATIAL_THEME}
                  posts={travelPosts}
                  onToggleLike={onToggleLike}
                  onToggleBookmark={onToggleBookmark}
                  onAddComment={onAddComment}
                  onOpenComposer={() => setComposerOpen(true)}
                  composerButtonLabel="New Dispatch"
                  renderPostMeta={(post: SocialPost) => {
                    if (post.meta.kind !== 'travel') return null;
                    return (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[#E6C999]/[0.12] bg-[#110D09]/80 px-4 py-3 text-xs">
                        <span className="font-semibold text-[#F2CA7B]">{post.meta.routeLabel}</span>
                        <span className="text-[#C9B697]">
                          {post.meta.durationLabel} · {post.meta.budgetPerDay} ·{' '}
                          {post.meta.transitMode}
                        </span>
                        {post.meta.mapsQuery && (
                          <MapsDeepLink
                            query={post.meta.mapsQuery}
                            label="Route Pin"
                            className="ml-auto bg-[#E6C999]/[0.1] text-[#F2CA7B] hover:bg-[#E6C999]/[0.18]"
                          />
                        )}
                      </div>
                    );
                  }}
                />
              </motion.div>
            )}

            {/* SIGNATURE VIEW: Interactive Expedition Cartography & Field Logbook */}
            {activeView === 'featured' && (
              <motion.div
                key="travel-featured"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-8"
                data-testid="travel-featured-atlas"
              >
                <div className="border-b border-[#E6C999]/[0.12] pb-5">
                  <p className="font-['JetBrains_Mono',monospace] text-[11px] uppercase tracking-[0.22em] text-[#E6B253]">
                    Interactive Expedition Cartography
                  </p>
                  <h2 className="mt-1 font-['Cormorant_Garamond',serif] text-3xl font-bold text-[#FAF0DC] sm:text-4xl">
                    Waypoint Atlas &amp; Field Journal
                  </h2>
                </div>

                <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                  {/* Interactive Stylized SVG Overland Chart */}
                  <div className="rounded-3xl border border-[#E6C999]/[0.16] bg-[#16110C]/85 p-5 backdrop-blur-xl">
                    <div className="mb-3 flex items-center justify-between font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-widest text-[#B89F79]">
                      <span>Eurasia Overland Chart</span>
                      <span className="text-[#E6B253]">{activeWaypoint?.routeCode ?? 'EXP-01'}</span>
                    </div>

                    <div className="relative overflow-hidden rounded-2xl border border-[#E6C999]/[0.12] bg-[#1C160F]">
                      <svg
                        viewBox="0 0 100 90"
                        className="h-[290px] w-full sm:h-[330px]"
                        role="img"
                        aria-label="Interactive expedition waypoint map"
                      >
                        {[18, 36, 54, 72].map((y) => (
                          <line
                            key={`h-${y}`}
                            x1="0"
                            y1={y}
                            x2="100"
                            y2={y}
                            stroke="#5A452A"
                            strokeWidth="0.28"
                            strokeDasharray="1.2 1.8"
                            opacity="0.55"
                          />
                        ))}
                        {[20, 40, 60, 80].map((x) => (
                          <line
                            key={`v-${x}`}
                            x1={x}
                            y1="0"
                            x2={x}
                            y2="90"
                            stroke="#5A452A"
                            strokeWidth="0.28"
                            strokeDasharray="1.2 1.8"
                            opacity="0.55"
                          />
                        ))}

                        {/* Topographic Landmass Contours */}
                        <path
                          d="M 6,62 C 9,46 18,30 34,26 C 46,24 54,32 64,34 C 74,35 84,28 94,34 C 95,46 88,56 76,55 C 66,54 58,48 48,46 C 42,45 36,52 28,64 C 20,68 10,69 6,62 Z"
                          fill="#282016"
                          stroke="#7D5E34"
                          strokeWidth="0.45"
                        />
                        <path
                          d="M 55,74 C 60,70 72,70 78,74 C 76,79 62,80 55,74 Z"
                          fill="#282016"
                          stroke="#7D5E34"
                          strokeWidth="0.45"
                        />
                        <path
                          d="M 16,14 C 30,8 50,9 66,16 C 74,19 84,13 92,18 C 88,24 76,24 64,23 C 48,22 31,20 16,14 Z"
                          fill="#221B12"
                          stroke="#614928"
                          strokeWidth="0.35"
                        />

                        {/* Dashed Amber Expedition Arcs */}
                        {state.travelWaypoints.slice(0, -1).map((wp, idx) => {
                          const next = state.travelWaypoints[idx + 1];
                          const midX = (wp.mapX + next.mapX) / 2;
                          const midY = Math.min(wp.mapY, next.mapY) - 10;
                          return (
                            <path
                              key={`${wp.id}-${next.id}`}
                              d={`M ${wp.mapX} ${wp.mapY} Q ${midX} ${midY} ${next.mapX} ${next.mapY}`}
                              fill="none"
                              stroke="#E6B253"
                              strokeWidth="0.6"
                              strokeDasharray="1.8 1.4"
                              opacity="0.72"
                            />
                          );
                        })}

                        {/* Subtle Compass Rose */}
                        <g transform="translate(89, 12)" opacity="0.55">
                          <circle cx="0" cy="0" r="5.5" fill="none" stroke="#E6B253" strokeWidth="0.35" />
                          <path d="M 0,-4.6 L 0.9,0 L 0,4.6 L -0.9,0 Z" fill="#E6B253" />
                          <path d="M -4.6,0 L 0,-0.9 L 4.6,0 L 0,0.9 Z" fill="#A6782B" />
                        </g>

                        {/* Interactive Waypoint Beacons */}
                        {state.travelWaypoints.map((wp) => {
                          const isActive = activeWaypoint?.id === wp.id;
                          return (
                            <g
                              key={wp.id}
                              transform={`translate(${wp.mapX}, ${wp.mapY})`}
                              onClick={() => setSelectedWaypointId(wp.id)}
                              className="cursor-pointer"
                              data-testid={`travel-waypoint-pin-${wp.id}`}
                            >
                              {isActive && (
                                <circle cx="0" cy="0" r="6.2" fill="#E6B253" opacity="0.22" />
                              )}
                              <circle
                                cx="0"
                                cy="0"
                                r={isActive ? '3.1' : '2.3'}
                                fill={isActive ? '#FAF0DC' : '#E6B253'}
                                stroke="#140F09"
                                strokeWidth="0.7"
                              />
                              <text
                                x="0"
                                y="-4.8"
                                textAnchor="middle"
                                fill={isActive ? '#FAF0DC' : '#C9B38F'}
                                fontSize="3.1"
                                fontWeight={isActive ? '700' : '500'}
                              >
                                {wp.routeCode}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    {/* Clean Waypoint Selector Strip */}
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {state.travelWaypoints.map((wp) => {
                        const active = activeWaypoint?.id === wp.id;
                        return (
                          <button
                            key={wp.id}
                            type="button"
                            onClick={() => setSelectedWaypointId(wp.id)}
                            data-testid={`select-waypoint-${wp.id}`}
                            className={`rounded-2xl border px-3 py-2 text-left text-xs transition ${
                              active
                                ? 'border-[#E6B253]/70 bg-[#E6B253]/16 text-[#FAF0DC]'
                                : 'border-[#E6C999]/[0.1] bg-[#120E0A] text-[#B8A280] hover:border-[#E6C999]/30 hover:text-[#FAF0DC]'
                            }`}
                          >
                            <p className="truncate font-semibold">{wp.region}</p>
                            <p className="font-['JetBrains_Mono',monospace] text-[10px] opacity-70">
                              {wp.routeCode}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Atmospheric Dark Sandstone Glass Dossier (Refined Editorial Craft) */}
                  {activeWaypoint && (
                    <motion.div
                      key={activeWaypoint.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={SPRINGS.layout}
                      data-testid="travel-waypoint-dossier"
                      className="flex flex-col justify-between rounded-3xl border border-[#E6B253]/30 bg-gradient-to-b from-[#231B12]/92 to-[#16110B]/92 p-6 backdrop-blur-xl sm:p-7"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="inline-flex items-center gap-1.5 font-['JetBrains_Mono',monospace] text-[11px] text-[#E6B253]">
                              <Navigation className="h-3 w-3" />
                              <span>{activeWaypoint.coordinates}</span>
                            </p>
                            <h3 className="mt-2 font-['Cormorant_Garamond',serif] text-3xl font-bold leading-tight text-[#FAF0DC]">
                              {activeWaypoint.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#B8A280]">
                              {activeWaypoint.region} · {activeWaypoint.routeCode}
                            </p>
                          </div>

                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            transition={SPRINGS.tap}
                            onClick={() => onToggleWaypointSaved(activeWaypoint.id)}
                            data-testid={`save-waypoint-${activeWaypoint.id}`}
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                              activeWaypoint.saved
                                ? 'bg-[#E2AA49] text-[#140F09]'
                                : 'bg-[#E6C999]/[0.1] text-[#F2DFBE] hover:bg-[#E6C999]/[0.18]'
                            }`}
                          >
                            <Bookmark
                              className={`h-3.5 w-3.5 ${activeWaypoint.saved ? 'fill-current' : ''}`}
                            />
                            <span>{activeWaypoint.saved ? 'Saved' : 'Save'}</span>
                          </motion.button>
                        </div>

                        {/* Hairline Metric Row */}
                        <div className="mt-5 grid grid-cols-3 divide-x divide-[#E6C999]/[0.14] border-y border-[#E6C999]/[0.14] py-3.5">
                          <div className="pr-3">
                            <p className="text-[10px] uppercase tracking-wider text-[#A89271]">
                              Duration
                            </p>
                            <p className="mt-0.5 text-xs font-semibold text-[#FAF0DC]">
                              {activeWaypoint.durationLabel}
                            </p>
                          </div>
                          <div className="px-3">
                            <p className="text-[10px] uppercase tracking-wider text-[#A89271]">
                              Budget
                            </p>
                            <p className="mt-0.5 text-xs font-semibold text-[#FAF0DC]">
                              {activeWaypoint.budgetPerDay}
                            </p>
                          </div>
                          <div className="pl-3">
                            <p className="text-[10px] uppercase tracking-wider text-[#A89271]">
                              Transit
                            </p>
                            <p className="mt-0.5 text-xs font-semibold text-[#FAF0DC]">
                              {activeWaypoint.transitMode}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5">
                          <p className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-widest text-[#E6B253]">
                            Hidden Gem Field Note
                          </p>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#E3D5BC]">
                            {activeWaypoint.hiddenGemNote}
                          </p>
                        </div>

                        <div className="mt-5">
                          <p className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-widest text-[#A89271]">
                            Route Sequence
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#FAF0DC]">
                            {activeWaypoint.stops.join('  →  ')}
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 border-t border-[#E6C999]/[0.14] pt-4">
                        <MapsDeepLink
                          query={activeWaypoint.mapsQuery}
                          label="Open Waypoint in Google Maps"
                          className="w-full justify-center bg-gradient-to-r from-[#E2AA49] to-[#C88928] py-2.5 text-[#140F09] hover:brightness-110"
                        />
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Expedition Field Logbook */}
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                  <div className="rounded-3xl border border-[#E6C999]/[0.12] bg-[#17120D]/80 p-6 backdrop-blur-xl">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-[#E6B253]" />
                      <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-bold text-[#FAF0DC]">
                        Expedition Logbook ({state.expeditionLogs.length})
                      </h3>
                    </div>
                    <div className="mt-4 divide-y divide-[#E6C999]/[0.1]">
                      {state.expeditionLogs.map((entry) => (
                        <div key={entry.id} className="py-4 first:pt-1 last:pb-0">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h4 className="font-['Cormorant_Garamond',serif] text-xl font-bold text-[#FAF0DC]">
                              {entry.title}
                            </h4>
                            <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#E6B253]">
                              {entry.coordinates}
                            </span>
                          </div>
                          <p className="text-xs text-[#A89271]">
                            {entry.location} · {entry.authorName} · {entry.dateLabel}
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#DDD0B8]">
                            {entry.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!logTitle.trim() || !logNote.trim()) return;
                      onAddExpeditionLog(logTitle, logLocation, logCoords, logNote);
                      setLogTitle('');
                      setLogLocation('');
                      setLogCoords('');
                      setLogNote('');
                    }}
                    className="space-y-3.5 rounded-3xl border border-[#E6C999]/[0.12] bg-[#17120D]/80 p-6 backdrop-blur-xl"
                  >
                    <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-bold text-[#FAF0DC]">
                      Record Field Entry
                    </h3>
                    <input
                      type="text"
                      required
                      value={logTitle}
                      onChange={(e) => setLogTitle(e.target.value)}
                      data-testid="travel-log-title"
                      placeholder="Headline (e.g. Dawn stone path above Vernazza)"
                      className="w-full rounded-2xl border border-[#E6C999]/[0.16] bg-[#0F0C08]/88 px-4 py-2.5 text-xs text-[#FAF0DC] outline-none placeholder:text-[#8E7A5D] focus:border-[#E6B253]"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={logLocation}
                        onChange={(e) => setLogLocation(e.target.value)}
                        placeholder="Location"
                        className="rounded-2xl border border-[#E6C999]/[0.16] bg-[#0F0C08]/88 px-3.5 py-2 text-xs text-[#FAF0DC] outline-none placeholder:text-[#8E7A5D] focus:border-[#E6B253]"
                      />
                      <input
                        type="text"
                        value={logCoords}
                        onChange={(e) => setLogCoords(e.target.value)}
                        placeholder="Coordinates"
                        className="rounded-2xl border border-[#E6C999]/[0.16] bg-[#0F0C08]/88 px-3.5 py-2 font-['JetBrains_Mono',monospace] text-xs text-[#FAF0DC] outline-none placeholder:text-[#8E7A5D] focus:border-[#E6B253]"
                      />
                    </div>
                    <textarea
                      rows={3}
                      required
                      value={logNote}
                      onChange={(e) => setLogNote(e.target.value)}
                      data-testid="travel-log-note"
                      placeholder="Trail note, best arrival hour, or hidden local kitchen..."
                      className="w-full rounded-2xl border border-[#E6C999]/[0.16] bg-[#0F0C08]/88 px-4 py-2.5 text-xs text-[#FAF0DC] outline-none placeholder:text-[#8E7A5D] focus:border-[#E6B253]"
                    />
                    <button
                      type="submit"
                      data-testid="travel-log-submit"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#E2AA49] to-[#C88928] px-5 py-2.5 text-xs font-bold text-[#140F09] transition hover:brightness-110"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add to Logbook</span>
                    </button>
                  </form>
                </div>
              </motion.div>
            )}

            {activeView === 'groups' && (
              <motion.div
                key="travel-groups"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <SocialGroupsSection
                  theme={TRAVEL_SPATIAL_THEME}
                  groups={travelGroups}
                  sectionTitle="Explorer Guilds & Regional Clubs"
                  sectionSubtitle="Join overland rail planners, ancient footpath hikers, and local kitchen scouts."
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
                key="travel-chat"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <SocialChatAndDmsSection
                  theme={TRAVEL_SPATIAL_THEME}
                  groups={travelGroups}
                  dmThreads={travelDms}
                  selectedTarget={selectedChatTarget}
                  onSelectTarget={onSelectChatTarget}
                  onSendGroupMessage={onSendGroupMessage}
                  onSendDirectMessage={onSendDirectMessage}
                />
              </motion.div>
            )}

            {activeView === 'matches' && (
              <motion.div
                key="travel-matches"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <SocialBuddyMatcherSection
                  descriptor={descriptor}
                  theme={TRAVEL_SPATIAL_THEME}
                  buddies={travelBuddies}
                  sectionTitle="Co-Traveler & Expedition Match"
                  sectionSubtitle="Find fellow explorers aligned with your overland pace, route style, and budget."
                  onToggleConnect={onToggleBuddyConnect}
                  onStartDirectMessage={onStartDirectMessage}
                />
              </motion.div>
            )}

            {activeView === 'profile' && (
              <motion.div
                key="travel-profile"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <SocialProfileSection
                  theme={TRAVEL_SPATIAL_THEME}
                  profileHeadline="Slow-rail cartographer documenting coastal ridge trails, dawn bakeries & harbor ferries."
                  profileRole="Travel Social · Expedition Atlas Contributor"
                  stats={[
                    { label: 'Pins', value: `${savedWaypointsCount}` },
                    { label: 'Logs', value: `${state.expeditionLogs.length}` },
                    { label: 'Saved', value: `${travelPosts.filter((p) => p.bookmarked).length}` },
                  ]}
                  savedPosts={travelPosts.filter((p) => p.bookmarked)}
                  joinedGroups={travelGroups.filter((g) => g.joined)}
                  connectedBuddies={travelBuddies.filter((b) => b.connected)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Floating Bottom Spatial Dock */}
      <MobileSpatialBottomDock
        items={DOCK_ITEMS}
        activeView={activeView}
        onChangeView={onChangeView}
        dockClassName="border-[#E6C999]/[0.16] bg-[#15110C]/92 shadow-[0_18px_40px_rgba(0,0,0,0.62)]"
        activeIndicatorClassName="bg-gradient-to-r from-[#E6B862] to-[#CFA04A]"
        activeTextClassName="text-[#140F09]"
        idleTextClassName="text-[#B8A280]"
        layoutNamespace="travel"
      />

      <SocialComposerModal
        open={composerOpen}
        descriptor={descriptor}
        theme={TRAVEL_SPATIAL_THEME}
        onClose={() => setComposerOpen(false)}
        onSubmitPost={onCreatePost}
        modalTitle="Log Expedition Dispatch"
      />
    </div>
  );
};
