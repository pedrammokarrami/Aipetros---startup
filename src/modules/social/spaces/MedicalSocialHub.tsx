import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Droplets,
  HeartPulse,
  MessageSquare,
  PawPrint,
  Plus,
  ShieldCheck,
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
} from '../types';
import { WORLD_STAGE_ARTWORK } from '../components/SocialMediaImage';
import {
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
 * Futuristic White & Smart Nursing Hospital World:
 * Luminous alabaster & frosted clinical white glass, precision medical teal & sky hairlines,
 * serene breathing space, and unmistakable dark-slate legibility.
 */
const MEDICAL_SPATIAL_THEME: WorldThemeTokens = {
  mode: 'light',
  glassSurface: 'bg-white/88 backdrop-blur-xl shadow-[0_12px_32px_rgba(15,36,51,0.06)]',
  glassSubtle: 'bg-[#F3F8FB]/90',
  glassElevated: 'bg-white ring-1 ring-[#0D9488]/35 shadow-[0_12px_28px_rgba(13,148,136,0.10)]',
  hairline: 'border-[#DCE8EF]',
  headingFont: 'tracking-tight',
  titleText: 'text-[#0F2433]',
  bodyText: 'text-[#314E61]',
  mutedText: 'text-[#627E91]',
  accentText: 'text-[#0D9488]',
  accentIndicator: 'bg-gradient-to-r from-[#0D9488] to-[#0284C7]',
  accentSolidBtn:
    'bg-gradient-to-r from-[#0D9488] to-[#0F766E] text-white hover:brightness-105 shadow-[0_8px_22px_rgba(13,148,136,0.24)]',
  accentSoftSurface: 'bg-[#E6F7F5] text-[#0A6C63]',
  secondaryBtn: 'bg-[#EEF5F9] text-[#1D3B4F] hover:bg-[#E1EEF5] hover:text-[#0F2433]',
  ghostBtn: 'text-[#557184] hover:bg-[#EFF6FA] hover:text-[#0F2433]',
  input:
    'border-[#CEE0EA] bg-white text-[#0F2433] placeholder:text-[#7D97A8] focus:border-[#0D9488]',
  avatarBg: 'bg-gradient-to-br from-[#0D9488] to-[#0284C7] text-white',
  bubbleMe: 'bg-[#0D9488] text-white',
  bubbleOther: 'bg-[#F0F6FA] text-[#0F2433] border border-[#DCE8EF]',
  modalOverlay: 'bg-[#0F2433]/45',
  modalPanel: 'bg-white',
};

const DOCK_ITEMS: DockNavItem[] = [
  { id: 'feed', shortLabel: 'Care', label: 'Care Stream', icon: Activity },
  { id: 'featured', shortLabel: 'Wards', label: 'Wards & Recovery', icon: ClipboardCheck },
  { id: 'groups', shortLabel: 'Circles', label: 'Wellness Circles', icon: Users },
  { id: 'chat', shortLabel: 'Chat', label: 'Care Chat', icon: MessageSquare },
  { id: 'matches', shortLabel: 'Peers', label: 'Care Peers', icon: Sparkles },
];

interface MedicalSocialHubProps {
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
  onToggleMedicalWard: (wardId: string) => void;
  onToggleMedicalHabit: (habitId: string) => void;
  onAddMedicalCheckIn: (energyScore: number, hydrationGlasses: number, note: string) => void;
}

export const MedicalSocialHub: React.FC<MedicalSocialHubProps> = ({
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
  onToggleMedicalWard,
  onToggleMedicalHabit,
  onAddMedicalCheckIn,
}) => {
  const descriptor = SOCIAL_SPACE_DESCRIPTORS['medical-social'];
  const stageArt = WORLD_STAGE_ARTWORK['medical-social'];
  const [composerOpen, setComposerOpen] = useState(false);
  const [energyScore, setEnergyScore] = useState(4);
  const [hydrationGlasses, setHydrationGlasses] = useState(7);
  const [checkInNote, setCheckInNote] = useState('');

  const medicalPosts = useMemo(
    () => state.posts.filter((p) => p.spaceId === 'medical-social'),
    [state.posts],
  );
  const medicalGroups: SocialGroup[] = useMemo(
    () => state.groups.filter((g) => g.spaceId === 'medical-social'),
    [state.groups],
  );
  const medicalDms: DirectMessageThread[] = useMemo(
    () => state.dmThreads.filter((d) => d.spaceId === 'medical-social'),
    [state.dmThreads],
  );
  const medicalBuddies = useMemo(
    () => state.buddies.filter((b) => b.spaceId === 'medical-social'),
    [state.buddies],
  );

  const completedHabits = state.medicalHabits.filter((h) => h.completedToday).length;
  const habitPct = Math.round((completedHabits / Math.max(1, state.medicalHabits.length)) * 100);
  const joinedWardsCount = state.medicalWards.filter((w) => w.joined).length;

  // Precision SVG ring math
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - habitPct / 100);

  return (
    <div
      data-testid="social-world-medical-social"
      className="fixed inset-0 z-40 overflow-y-auto bg-[#F6FAFC] text-[#0F2433]"
    >
      {/* Ultra-Subtle Luminous Smart Hospital Atrium Light Wash */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <img
          src={stageArt.src}
          alt=""
          className="h-[460px] w-full object-cover opacity-22"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-[#F6FAFC]/92 to-[#F6FAFC]" />
      </div>

      {/* Pure Frosted White Clinical Header */}
      <header className="sticky top-0 z-30 border-b border-[#DCE8EF] bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToStage}
              data-testid="social-back-to-stage"
              aria-label="Return to 3D Stage"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE8EF] bg-[#F5F9FC] text-[#355366] transition hover:border-[#0D9488] hover:text-[#0F2433]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#0D9488] to-[#0284C7] text-white shadow-[0_4px_12px_rgba(13,148,136,0.28)]">
                <HeartPulse className="h-4 w-4" />
              </span>
              <span className="text-sm font-bold tracking-tight text-[#0F2433] sm:text-base">
                Medical Social
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 text-[11px] font-medium text-[#0A6C63] md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
              Smart Care Suite
            </span>

            {/* Quiet 3-World Switcher */}
            <div className="flex items-center rounded-full border border-[#DCE8EF] bg-[#F4F9FC] p-0.5">
              <button
                type="button"
                onClick={() => onSwitchSpace('pet-social')}
                data-testid="switch-space-pet-social"
                aria-label="Switch to Pet Social"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#5A7689] transition hover:text-[#0F2433]"
              >
                <PawPrint className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSwitchSpace('travel-social')}
                data-testid="switch-space-travel-social"
                aria-label="Switch to Travel Social"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#5A7689] transition hover:text-[#0F2433]"
              >
                <Compass className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSwitchSpace('medical-social')}
                aria-label="Medical Social"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0D9488] text-white"
              >
                <HeartPulse className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onChangeView('profile')}
              data-testid="medical-nav-profile"
              aria-label="Care Profile"
              className={`flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold transition ${
                activeView === 'profile'
                  ? 'bg-[#0F2433] text-white'
                  : 'bg-[#E9F3F8] text-[#0F2433] hover:bg-[#DCEAF2]'
              }`}
            >
              AR
            </button>
          </div>
        </div>
      </header>

      {/* Two-Column Futuristic Clinical Workspace */}
      <div className="mx-auto grid max-w-7xl gap-7 px-4 pb-28 pt-6 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:pb-16 lg:pt-8">
        {/* Desktop Minimalist Clinical Rail */}
        <aside className="hidden lg:block">
          <div className="sticky top-[88px] space-y-5">
            <nav
              aria-label="Medical Social Sections"
              className="space-y-1 rounded-3xl border border-[#DCE8EF] bg-white/88 p-2.5 shadow-[0_12px_30px_rgba(15,36,51,0.05)] backdrop-blur-xl"
            >
              {DOCK_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeView(item.id)}
                    data-testid={`medical-nav-${item.id}`}
                    className={`relative flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                      active ? 'text-white' : 'text-[#314E61] hover:text-[#0F2433]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="medical-rail-active"
                        transition={SPRINGS.snappy}
                        className="absolute inset-0 rounded-2xl bg-[#0F2433]"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4 shrink-0" />
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Precision SVG Circular Recovery Gauge */}
            <div className="rounded-3xl border border-[#DCE8EF] bg-white/88 p-5 shadow-[0_12px_30px_rgba(15,36,51,0.05)] backdrop-blur-xl">
              <div className="flex items-center gap-3.5">
                <div className="relative h-16 w-16 shrink-0">
                  <svg className="h-full w-full -rotate-90" viewBox="0 0 64 64">
                    <circle
                      cx="32"
                      cy="32"
                      r={ringRadius}
                      fill="none"
                      stroke="#E6F2F6"
                      strokeWidth="5"
                    />
                    <motion.circle
                      cx="32"
                      cy="32"
                      r={ringRadius}
                      fill="none"
                      stroke="#0D9488"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      animate={{ strokeDashoffset: ringOffset }}
                      transition={SPRINGS.layout}
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#0F2433]">
                    {habitPct}%
                  </span>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#0D9488]">
                    Recovery Pulse
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#0F2433]">
                    {completedHabits} / {state.medicalHabits.length} Habits
                  </p>
                  <p className="text-[11px] text-[#627E91]">{joinedWardsCount} Wards Joined</p>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Clinical Workspace */}
        <main className="min-w-0 space-y-6">
          {/* Concise Frosted Non-Emergency Clinical Notice (Zero Visual Bloat) */}
          <div
            role="note"
            data-testid="medical-non-emergency-disclaimer"
            className="flex items-center gap-2.5 rounded-2xl border border-[#CBE7E3] bg-white/85 px-4 py-2.5 text-xs text-[#2B4B5E] backdrop-blur-md"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0D9488]" />
            <p className="leading-snug">
              <strong className="font-semibold text-[#0F2433]">
                Informational &amp; Non-Emergency:
              </strong>{' '}
              Peer care circles support daily wellness education only — contact local emergency
              services or a licensed clinician for urgent symptoms.
            </p>
          </div>

          <AnimatePresence mode="wait">
            {activeView === 'feed' && (
              <motion.div
                key="medical-feed"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-8"
              >
                {/* Serene Swiss-Architectural Smart Hospital Atrium Stage */}
                <section className="relative overflow-hidden rounded-[28px] border border-[#DCE8EF] bg-white">
                  <img
                    src={stageArt.src}
                    alt={stageArt.alt}
                    className="h-[220px] w-full object-cover sm:h-[260px]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-white via-white/75 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
                    <div className="max-w-xl">
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0D9488]">
                        Digital Nursing &amp; Wellness Atrium
                      </p>
                      <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2433] sm:text-3xl">
                        Calm daily recovery, guided by nurses &amp; peers.
                      </h1>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={SPRINGS.tap}
                      onClick={() => onChangeView('featured')}
                      className="inline-flex w-fit items-center gap-2 rounded-full bg-gradient-to-r from-[#0D9488] to-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_22px_rgba(13,148,136,0.24)]"
                    >
                      <ClipboardCheck className="h-4 w-4" />
                      <span>Wards &amp; Tracker</span>
                    </motion.button>
                  </div>
                </section>

                <SocialFeedSection
                  descriptor={descriptor}
                  theme={MEDICAL_SPATIAL_THEME}
                  posts={medicalPosts}
                  onToggleLike={onToggleLike}
                  onToggleBookmark={onToggleBookmark}
                  onAddComment={onAddComment}
                  onOpenComposer={() => setComposerOpen(true)}
                  composerButtonLabel="New Check-In"
                  renderPostMeta={(post: SocialPost) => {
                    if (post.meta.kind !== 'medical') return null;
                    return (
                      <div className="space-y-2 rounded-2xl border border-[#DCE8EF] bg-[#F5F9FC] px-4 py-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#0F2433]">
                            {post.meta.careTopic} ·{' '}
                            <span className="font-medium text-[#0284C7]">
                              {post.meta.checkInStatus}
                            </span>
                          </span>
                          {post.meta.clinicianReviewed && (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0D9488]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Nurse Reviewed
                            </span>
                          )}
                        </div>
                        {post.meta.keyTakeaways && post.meta.keyTakeaways.length > 0 && (
                          <p className="text-[#3C5B6E]">
                            {post.meta.keyTakeaways.join(' · ')}
                          </p>
                        )}
                      </div>
                    );
                  }}
                />
              </motion.div>
            )}

            {/* SIGNATURE VIEW: Digital Care Wards & Daily Recovery Telemetry */}
            {activeView === 'featured' && (
              <motion.div
                key="medical-featured"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-8"
                data-testid="medical-featured-wards-tracker"
              >
                <div className="border-b border-[#DCE8EF] pb-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0D9488]">
                    Smart Hospital Suite
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2433] sm:text-3xl">
                    Digital Care Wards &amp; Recovery Tracker
                  </h2>
                </div>

                {/* Clean 3-Column Digital Care Wards */}
                <div className="grid gap-5 lg:grid-cols-3">
                  {state.medicalWards.map((ward) => (
                    <div
                      key={ward.id}
                      data-testid={`medical-ward-${ward.id}`}
                      className={`flex flex-col justify-between rounded-3xl border p-6 backdrop-blur-xl transition ${
                        ward.joined
                          ? 'border-[#0D9488]/45 bg-white shadow-[0_14px_32px_rgba(13,148,136,0.10)]'
                          : 'border-[#DCE8EF] bg-white/85'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold uppercase tracking-wider text-[#0D9488]">
                            {ward.department}
                          </span>
                          <span className="text-[#627E91]">
                            {ward.activeMembers.toLocaleString()} active
                          </span>
                        </div>
                        <h3 className="mt-2 text-base font-bold text-[#0F2433]">{ward.name}</h3>
                        <p className="mt-0.5 text-xs font-medium text-[#0284C7]">
                          {ward.nurseLead}
                        </p>
                        <p className="mt-2.5 text-xs leading-relaxed text-[#3B596D]">
                          {ward.focusSummary}
                        </p>
                      </div>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={SPRINGS.tap}
                        onClick={() => onToggleMedicalWard(ward.id)}
                        data-testid={`toggle-medical-ward-${ward.id}`}
                        className={`mt-5 w-full rounded-full py-2.5 text-xs font-semibold transition ${
                          ward.joined
                            ? 'bg-[#E6F7F5] text-[#0A6C63] hover:bg-[#D4F1ED]'
                            : 'bg-[#0F2433] text-white hover:bg-[#19384F]'
                        }`}
                      >
                        {ward.joined ? 'Joined Ward' : 'Join Care Ward'}
                      </motion.button>
                    </div>
                  ))}
                </div>

                {/* Structured Daily Recovery Checklist + Calm Check-In Telemetry */}
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                  <div className="rounded-3xl border border-[#DCE8EF] bg-white/90 p-6 shadow-[0_12px_30px_rgba(15,36,51,0.05)]">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <h3 className="text-lg font-bold text-[#0F2433]">Daily Care Checklist</h3>
                        <p className="text-xs text-[#627E91]">
                          {completedHabits} of {state.medicalHabits.length} routines complete
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[#0D9488]">{habitPct}%</span>
                    </div>

                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E8F2F7]">
                      <motion.div
                        animate={{ width: `${habitPct}%` }}
                        transition={SPRINGS.layout}
                        className="h-full rounded-full bg-gradient-to-r from-[#0D9488] to-[#0284C7]"
                      />
                    </div>

                    <div className="mt-4 divide-y divide-[#E8F1F6]">
                      {state.medicalHabits.map((habit) => (
                        <button
                          key={habit.id}
                          type="button"
                          onClick={() => onToggleMedicalHabit(habit.id)}
                          data-testid={`medical-habit-${habit.id}`}
                          className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition hover:bg-[#F7FBFD]"
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition ${
                                habit.completedToday
                                  ? 'bg-[#0D9488] text-white'
                                  : 'border border-[#B6CDD9] bg-white'
                              }`}
                            >
                              {habit.completedToday && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-[#0F2433]">{habit.label}</p>
                              <p className="text-[11px] text-[#627E91]">
                                {habit.category} · {habit.scheduleLabel}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 text-[11px] font-semibold text-[#0284C7]">
                            {habit.streakDays}d
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Calm Daily Check-In Logger */}
                  <div className="space-y-5 rounded-3xl border border-[#DCE8EF] bg-white/90 p-6 shadow-[0_12px_30px_rgba(15,36,51,0.05)]">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!checkInNote.trim()) return;
                        onAddMedicalCheckIn(energyScore, hydrationGlasses, checkInNote);
                        setCheckInNote('');
                      }}
                      className="space-y-4"
                    >
                      <h3 className="text-lg font-bold text-[#0F2433]">Daily Wellness Check-In</h3>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl border border-[#DCE8EF] bg-[#F6FAFC] p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#627E91]">
                            Energy (1–5)
                          </p>
                          <div className="mt-2 flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((lvl) => (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => setEnergyScore(lvl)}
                                className={`h-7 w-7 rounded-full text-xs font-bold transition ${
                                  energyScore === lvl
                                    ? 'bg-[#0D9488] text-white'
                                    : 'bg-white text-[#314E61] ring-1 ring-[#DCE8EF]'
                                }`}
                              >
                                {lvl}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-[#DCE8EF] bg-[#F6FAFC] p-3">
                          <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#627E91]">
                            <Droplets className="h-3 w-3 text-[#0284C7]" />
                            Hydration
                          </p>
                          <div className="mt-2 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setHydrationGlasses((g) => Math.max(0, g - 1))}
                              className="h-7 w-7 rounded-full bg-white text-sm font-bold text-[#0F2433] ring-1 ring-[#DCE8EF]"
                            >
                              -
                            </button>
                            <span className="text-sm font-bold text-[#0F2433]">
                              {hydrationGlasses}
                            </span>
                            <button
                              type="button"
                              onClick={() => setHydrationGlasses((g) => Math.min(20, g + 1))}
                              className="h-7 w-7 rounded-full bg-white text-sm font-bold text-[#0F2433] ring-1 ring-[#DCE8EF]"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        required
                        value={checkInNote}
                        onChange={(e) => setCheckInNote(e.target.value)}
                        data-testid="medical-checkin-note"
                        placeholder="Note your rest, hydration, or recovery rhythm today..."
                        className="w-full rounded-2xl border border-[#CEE0EA] bg-white px-4 py-2.5 text-xs text-[#0F2433] outline-none placeholder:text-[#7D97A8] focus:border-[#0D9488]"
                      />

                      <button
                        type="submit"
                        data-testid="medical-checkin-submit"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#0D9488] to-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white transition hover:brightness-105"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Save Check-In</span>
                      </button>
                    </form>

                    <div className="divide-y divide-[#E8F1F6] border-t border-[#DCE8EF] pt-3">
                      {state.medicalCheckIns.slice(0, 3).map((entry) => (
                        <div key={entry.id} className="py-3 first:pt-1 last:pb-0 text-xs">
                          <div className="flex items-center justify-between font-semibold text-[#0F2433]">
                            <span>{entry.dateLabel}</span>
                            <span className="text-[#0D9488]">
                              Energy {entry.energyScore}/5 · {entry.hydrationGlasses} glasses
                            </span>
                          </div>
                          <p className="mt-1 text-[#3B596D]">{entry.note}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeView === 'groups' && (
              <motion.div
                key="medical-groups"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <SocialGroupsSection
                  theme={MEDICAL_SPATIAL_THEME}
                  groups={medicalGroups}
                  sectionTitle="Wellness Circles & Nursing Rooms"
                  sectionSubtitle="Calm peer rooms focused on restorative sleep, hydration continuity, and caregiver support."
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
                key="medical-chat"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <SocialChatAndDmsSection
                  theme={MEDICAL_SPATIAL_THEME}
                  groups={medicalGroups}
                  dmThreads={medicalDms}
                  selectedTarget={selectedChatTarget}
                  onSelectTarget={onSelectChatTarget}
                  onSendGroupMessage={onSendGroupMessage}
                  onSendDirectMessage={onSendDirectMessage}
                />
              </motion.div>
            )}

            {activeView === 'matches' && (
              <motion.div
                key="medical-matches"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <SocialBuddyMatcherSection
                  descriptor={descriptor}
                  theme={MEDICAL_SPATIAL_THEME}
                  buddies={medicalBuddies}
                  sectionTitle="Care & Accountability Peer Match"
                  sectionSubtitle="Connect with peers and nurse educators aligned with your daily wellness rhythm."
                  onToggleConnect={onToggleBuddyConnect}
                  onStartDirectMessage={onStartDirectMessage}
                />
              </motion.div>
            )}

            {activeView === 'profile' && (
              <motion.div
                key="medical-profile"
                variants={STAGE_PANEL_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <SocialProfileSection
                  theme={MEDICAL_SPATIAL_THEME}
                  profileHeadline="Building steady hydration, restorative sleep hygiene, and calm visit preparation habits."
                  profileRole="Medical Social · Smart Care Member"
                  stats={[
                    { label: 'Ready', value: `${habitPct}%` },
                    { label: 'Wards', value: `${joinedWardsCount}` },
                    { label: 'Logs', value: `${state.medicalCheckIns.length}` },
                  ]}
                  savedPosts={medicalPosts.filter((p) => p.bookmarked)}
                  joinedGroups={medicalGroups.filter((g) => g.joined)}
                  connectedBuddies={medicalBuddies.filter((b) => b.connected)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Floating Frosted White Bottom Dock */}
      <MobileSpatialBottomDock
        items={DOCK_ITEMS}
        activeView={activeView}
        onChangeView={onChangeView}
        dockClassName="border-[#DCE8EF] bg-white/94 shadow-[0_14px_34px_rgba(15,36,51,0.14)]"
        activeIndicatorClassName="bg-[#0F2433]"
        activeTextClassName="text-white"
        idleTextClassName="text-[#567387]"
        layoutNamespace="medical"
      />

      <SocialComposerModal
        open={composerOpen}
        descriptor={descriptor}
        theme={MEDICAL_SPATIAL_THEME}
        onClose={() => setComposerOpen(false)}
        onSubmitPost={onCreatePost}
        modalTitle="Share a Care Check-In"
        disclaimerNote="Informational & peer support only. Never share sensitive medical records or post urgent symptoms."
      />
    </div>
  );
};
