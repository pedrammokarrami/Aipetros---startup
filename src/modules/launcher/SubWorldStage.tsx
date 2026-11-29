import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  Heart,
  Home,
  LayoutGrid,
  LocateFixed,
  MapPin,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { SPRINGS } from '../../motion/transitions';
import {
  buildGoogleMapsUrl,
  type ConsumerExecutionResult,
  type DomainId,
} from '../isometric/startupPresets';
import {
  advanceChallengeProgress,
  createCommunityRoom,
  createCustomChecklistItem,
  filterRadarPins,
  filterVaultItems,
  getDomainLauncherBundle,
  getLauncherStrings,
  getSpatialIdStatusPresets,
  getVaultKitLabel,
  toggleStringMembership,
  type CommunityRoomItem,
  type LauncherLocaleStrings,
  type WorldCardConfig,
} from './worldLauncherConfig';
import { SubWorldPromptDock } from './SubWorldPromptDock';

interface SubWorldStageProps {
  domainId: DomainId;
  world: WorldCardConfig;
  strings?: Partial<LauncherLocaleStrings>;
  onOpenLauncher: () => void;
  onSelectWorld: (world: WorldCardConfig) => void;
  onReturnToRoom: () => void;
  onOpenResultInRoom: (result: ConsumerExecutionResult) => void;
}

export const SubWorldStage: React.FC<SubWorldStageProps> = ({
  domainId,
  world,
  strings: stringOverrides,
  onOpenLauncher,
  onSelectWorld,
  onReturnToRoom,
  onOpenResultInRoom,
}) => {
  const copy = getLauncherStrings(stringOverrides);
  const bundle = getDomainLauncherBundle(domainId);
  const statusPresets = getSpatialIdStatusPresets(domainId);
  const vaultKitLabel = getVaultKitLabel(domainId);

  // Domain sub-view switcher (all 5 non-voice-room modes of this startup)
  const subWorlds = useMemo(
    () => bundle.worlds.filter((w) => w.destination !== 'voice-room'),
    [bundle.worlds],
  );

  // Shared trigger to send tailored prompts directly into the docked Voice/Text Prompt Bar
  const [externalPrompt, setExternalPrompt] = useState<{ id: number; query: string } | null>(null);
  const triggerDomainPrompt = (query: string) => {
    setExternalPrompt({ id: Date.now() + Math.random(), query });
  };

  // 1. ARENA / HUB state
  const [joinedChallenges, setJoinedChallenges] = useState<string[]>([
    bundle.arena.challenges[0]?.id ?? '',
  ]);
  const [challengeProgress, setChallengeProgress] = useState<Record<string, number>>(() =>
    Object.fromEntries(bundle.arena.challenges.map((c) => [c.id, c.progressPct])),
  );

  // 2. SPATIAL ID state
  const [activeStatusPreset, setActiveStatusPreset] = useState<string>(statusPresets[0] ?? 'Active');
  const [checklistItems, setChecklistItems] = useState(bundle.spatialId.checklist);
  const [checklistDone, setChecklistDone] = useState<string[]>(
    bundle.spatialId.checklist.filter((c) => c.done).map((c) => c.id),
  );
  const [newCheckDraft, setNewCheckDraft] = useState('');
  const [cardTilt, setCardTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  // 3. LIVE RADAR MAP state
  const [selectedRadarCat, setSelectedRadarCat] = useState<string>(copy.allFilterLabel);
  const [radarQuery, setRadarQuery] = useState('');
  const [activePinId, setActivePinId] = useState<string>(bundle.radar.pins[0]?.id ?? '');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsNote, setGpsNote] = useState<string | null>(null);

  // 4. STORE / VAULT / HUB state
  const [selectedVaultCat, setSelectedVaultCat] = useState<string>(copy.allFilterLabel);
  const [vaultQuery, setVaultQuery] = useState('');
  const [savedVaultIds, setSavedVaultIds] = useState<string[]>([]);
  const [kitVaultIds, setKitVaultIds] = useState<string[]>([]);

  // 5. SOCIAL CLUB / COMMUNITY ROOMS state (Music, Video, AIGameria)
  const initialRooms: CommunityRoomItem[] = bundle.community?.rooms ?? [];
  const [rooms, setRooms] = useState<CommunityRoomItem[]>(initialRooms);
  const [activeRoomId, setActiveRoomId] = useState<string>(initialRooms[0]?.id ?? '');
  const [chatDraft, setChatDraft] = useState('');
  const [likedMsgIds, setLikedMsgIds] = useState<string[]>([]);
  const [isHostingRoom, setIsHostingRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomTopic, setNewRoomTopic] = useState('');

  const filteredPins = useMemo(
    () =>
      filterRadarPins(
        bundle.radar.pins,
        selectedRadarCat === copy.allFilterLabel ? null : selectedRadarCat,
        radarQuery,
      ),
    [bundle.radar.pins, selectedRadarCat, radarQuery, copy.allFilterLabel],
  );

  const selectedPin =
    filteredPins.find((p) => p.id === activePinId) ?? filteredPins[0] ?? bundle.radar.pins[0];

  const filteredVaultItems = useMemo(
    () =>
      filterVaultItems(
        bundle.vault.items,
        selectedVaultCat === copy.allFilterLabel ? null : selectedVaultCat,
        vaultQuery,
      ),
    [bundle.vault.items, selectedVaultCat, vaultQuery, copy.allFilterLabel],
  );

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? rooms[0];

  const handleRequestLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNote('Local area grid active');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        });
        setGpsNote(null);
      },
      () => {
        setGpsNote('Using city radar center');
      },
      { timeout: 4500 },
    );
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createCustomChecklistItem(newCheckDraft);
    if (!created) return;
    setChecklistItems((prev) => [created, ...prev]);
    setNewCheckDraft('');
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createCommunityRoom(newRoomName, newRoomTopic, `You · ${bundle.personaCode} Host`);
    if (!created) return;
    setRooms((prev) => [created, ...prev]);
    setActiveRoomId(created.id);
    setNewRoomName('');
    setNewRoomTopic('');
    setIsHostingRoom(false);
  };

  const handleSendRoomMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = chatDraft.trim();
    if (!cleaned || !activeRoom) return;
    setRooms((prev) =>
      prev.map((r) =>
        r.id === activeRoom.id
          ? {
              ...r,
              messages: [
                ...r.messages,
                { id: `msg-${Date.now()}`, author: 'You', text: cleaned, time: 'Just now' },
              ],
            }
          : r,
      ),
    );
    setChatDraft('');
  };

  const completedChecklistCount = checklistDone.length;
  const totalChecklistCount = Math.max(1, checklistItems.length);
  const checklistPct = Math.round((completedChecklistCount / totalChecklistCount) * 100);

  return (
    <motion.section
      key={`${domainId}-${world.id}`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={SPRINGS.sheet}
      data-testid="subworld-stage"
      data-world-id={world.id}
      data-world-destination={world.destination}
      className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#080B12]/97 text-slate-100"
    >
      {/* Subtle Domain Ambient Wash */}
      <div
        className="pointer-events-none absolute -top-28 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full opacity-18 blur-3xl"
        style={{ backgroundColor: world.accentHex }}
      />

      {/* Persistent Dark-Glass Header with Home/Back + Mode Switcher + Worlds Launcher */}
      <header className="relative z-10 border-b border-white/[0.08] bg-[#0A0E17]/85">
        <div className="flex items-center justify-between gap-2.5 px-4 py-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onReturnToRoom}
              data-testid="subworld-back-room-btn"
              className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/12 bg-white/[0.05] px-3 text-[12px] font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.1] hover:text-white sm:px-3.5 sm:text-[12.5px]"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <Home className="hidden h-3.5 w-3.5 shrink-0 sm:block" style={{ color: world.accentHex }} />
              <span>{copy.homeLabel}</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.12em] text-slate-400">
                <span style={{ color: world.accentHex }}>{bundle.personaCode}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{bundle.domainTitle}</span>
              </div>
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-white sm:text-[17.5px]">
                {world.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenLauncher}
            data-testid="subworld-open-launcher-btn"
            className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/14 bg-[#141A26] px-3 text-[12px] font-medium text-white transition-colors hover:border-white/28 hover:bg-[#1C2434] sm:px-3.5 sm:text-[12.5px]"
          >
            <LayoutGrid className="h-3.5 w-3.5 shrink-0" style={{ color: world.accentHex }} />
            <span>{copy.openWorldsMenuLabel}</span>
          </button>
        </div>

        {/* Fast Domain Sub-View Mode Tabs (Jump cleanly across Arena, Social, Spatial ID, Radar, Vault) */}
        <nav
          aria-label={`${bundle.domainTitle} sub-view modes`}
          className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] px-4 py-2 sm:px-8"
          data-testid="subworld-mode-tabs"
        >
          {subWorlds.map((sw) => {
            const isCurrent = sw.id === world.id;
            return (
              <button
                key={sw.id}
                type="button"
                onClick={() => onSelectWorld(sw)}
                data-testid={`subworld-tab-${sw.destination}`}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors sm:px-3 sm:text-[11.5px] ${
                  isCurrent
                    ? 'bg-[#182032] text-white'
                    : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:border-white/20 hover:text-slate-100'
                }`}
                style={
                  isCurrent
                    ? {
                        borderColor: `${sw.accentHex}88`,
                        boxShadow: `inset 0 0 0 1px ${sw.accentHex}33`,
                      }
                    : undefined
                }
              >
                {sw.categoryLabel}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Scrollable Sub-World Content */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-7">
        <div className="mx-auto w-full max-w-[1040px]">
          {/* 1. ARENA / CHALLENGES / TOURNAMENT HUB */}
          {world.destination === 'arena' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-white sm:text-[28px]">
                    {bundle.arena.heading}
                  </h2>
                  <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-slate-300">
                    {bundle.arena.subheading}
                  </p>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#101520] px-4 py-2.5 text-[12px]">
                  <span className="text-slate-400">Active Challenges</span>
                  <span
                    className="font-mono text-[14px] font-semibold tabular-nums"
                    style={{ color: world.accentHex }}
                    data-testid="arena-active-count"
                  >
                    {joinedChallenges.length} / {bundle.arena.challenges.length}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {bundle.arena.challenges.map((ch) => {
                  const isJoined = joinedChallenges.includes(ch.id);
                  const pct = challengeProgress[ch.id] ?? ch.progressPct;
                  const isComplete = pct >= 100;
                  return (
                    <article
                      key={ch.id}
                      className="flex flex-col justify-between rounded-[24px] border border-white/10 bg-[#101520]/95 p-5 shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11.5px] text-slate-400">
                          <span>{ch.cadence}</span>
                          <span className="font-mono tabular-nums text-slate-300">
                            {ch.participants.toLocaleString()} active
                          </span>
                        </div>
                        <h3 className="mt-2.5 text-[17px] font-semibold tracking-[-0.01em] text-white">
                          {ch.title}
                        </h3>
                        <p className="mt-2 text-[13.5px] leading-relaxed text-slate-300">
                          {ch.summary}
                        </p>
                      </div>

                      <div className="mt-5 space-y-3 border-t border-white/[0.07] pt-4">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="flex items-center gap-1.5 text-slate-300">
                            <Trophy className="h-3.5 w-3.5" style={{ color: world.accentHex }} />
                            <span>{ch.rewardLabel}</span>
                          </span>
                          <span
                            className="font-mono tabular-nums text-slate-300"
                            data-testid={`arena-pct-${ch.id}`}
                          >
                            {isComplete ? copy.completedLabel : `${pct}%`}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: world.accentHex,
                            }}
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setJoinedChallenges((prev) => toggleStringMembership(prev, ch.id))
                            }
                            data-testid={`arena-toggle-${ch.id}`}
                            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                              isJoined
                                ? 'border border-white/15 bg-white/[0.08] text-white'
                                : 'text-[#080B12]'
                            }`}
                            style={!isJoined ? { backgroundColor: world.accentHex } : undefined}
                          >
                            {isJoined && <Check className="h-3.5 w-3.5" />}
                            <span>
                              {isJoined ? copy.joinedChallengeLabel : copy.joinChallengeLabel}
                            </span>
                          </button>

                          {isJoined && !isComplete && (
                            <button
                              type="button"
                              onClick={() =>
                                setChallengeProgress((prev) => ({
                                  ...prev,
                                  [ch.id]: advanceChallengeProgress(prev[ch.id] ?? ch.progressPct, 15),
                                }))
                              }
                              data-testid={`arena-progress-${ch.id}`}
                              className="shrink-0 rounded-xl border border-white/14 bg-[#172033] px-3 py-2 text-[12px] font-medium text-white transition-colors hover:border-white/30"
                            >
                              {copy.logProgressLabel}
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            triggerDomainPrompt(`Guide me step-by-step for "${ch.title}" (${ch.summary})`)
                          }
                          data-testid={`arena-ask-${ch.id}`}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[11.5px] font-medium text-slate-300 transition-colors hover:border-white/22 hover:text-white"
                        >
                          <Sparkles className="h-3 w-3" style={{ color: world.accentHex }} />
                          <span>Ask {bundle.personaCode} for today’s plan</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. 3D SPATIAL ID PROFILE CARD */}
          {world.destination === 'spatial-id' && (
            <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const nx = (e.clientX - rect.left) / rect.width - 0.5;
                    const ny = (e.clientY - rect.top) / rect.height - 0.5;
                    setCardTilt({ rx: -ny * 10, ry: nx * 12 });
                  }}
                  onMouseLeave={() => setCardTilt({ rx: 0, ry: 0 })}
                  style={{ perspective: '1000px' }}
                >
                  <div
                    className="relative overflow-hidden rounded-[28px] border border-white/16 bg-[#0F1522] p-6 shadow-[0_28px_70px_rgba(0,0,0,0.65)] transition-transform duration-200 sm:p-7"
                    style={{
                      transform: `rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`,
                      background: `linear-gradient(145deg, #131B2A 0%, #0A0E17 62%, ${bundle.spatialId.accentHex}22 100%)`,
                    }}
                  >
                    <div
                      className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full opacity-25 blur-3xl"
                      style={{ backgroundColor: bundle.spatialId.accentHex }}
                    />
                    <div className="relative flex items-start justify-between gap-4">
                      <div>
                        <p
                          className="text-[11px] font-semibold tracking-[0.14em]"
                          style={{ color: bundle.spatialId.accentHex }}
                        >
                          {bundle.personaCode} · {bundle.spatialId.tierLabel}
                        </p>
                        <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.02em] text-white">
                          {bundle.spatialId.holderName}
                        </h2>
                        <p className="mt-0.5 font-mono text-[12px] text-slate-400">
                          {bundle.spatialId.handle}
                        </p>
                      </div>
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06]">
                        <ShieldCheck
                          className="h-5 w-5"
                          style={{ color: bundle.spatialId.accentHex }}
                        />
                      </span>
                    </div>

                    <div className="relative mt-5 grid grid-cols-2 gap-3.5 border-t border-white/10 pt-5">
                      {bundle.spatialId.attributes.map((attr) => (
                        <div key={attr.label}>
                          <p className="text-[11px] text-slate-400">{attr.label}</p>
                          <p className="mt-0.5 text-[13.5px] font-medium text-white">
                            {attr.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="relative mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-[11.5px] text-slate-400">
                      <span data-testid="spatial-id-live-status" style={{ color: bundle.spatialId.accentHex }}>
                        {activeStatusPreset}
                      </span>
                      <span className="font-mono tracking-wider text-slate-200">
                        {bundle.spatialId.serialCode}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live Domain Status Preset Switcher */}
                <div className="rounded-[22px] border border-white/10 bg-[#101520] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-slate-300">Active Profile Mode</span>
                    <button
                      type="button"
                      onClick={() =>
                        triggerDomainPrompt(
                          `Optimize my ${bundle.domainTitle} profile for "${activeStatusPreset}" mode`,
                        )
                      }
                      data-testid="spatial-id-ask-btn"
                      className="flex items-center gap-1 text-[11.5px] font-medium hover:underline"
                      style={{ color: bundle.spatialId.accentHex }}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Ask {bundle.personaCode}</span>
                    </button>
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                    {statusPresets.map((preset) => {
                      const active = activeStatusPreset === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setActiveStatusPreset(preset)}
                          data-testid={`spatial-status-${preset.toLowerCase().replace(/\s+/g, '-')}`}
                          className={`rounded-xl border px-2.5 py-2 text-[12px] font-medium transition-colors ${
                            active
                              ? 'bg-[#192336] text-white'
                              : 'border-white/[0.08] bg-[#0B0F18] text-slate-400 hover:text-slate-200'
                          }`}
                          style={active ? { borderColor: `${bundle.spatialId.accentHex}88` } : undefined}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Interactive Checklist & Milestones + Custom Add */}
              <div className="space-y-4 lg:col-span-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[18px] font-semibold text-white">{copy.checklistHeading}</h3>
                  <span className="font-mono text-[12.5px] tabular-nums text-slate-300">
                    {completedChecklistCount}/{checklistItems.length} ({checklistPct}%)
                  </span>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${checklistPct}%`, backgroundColor: bundle.spatialId.accentHex }}
                  />
                </div>

                <form onSubmit={handleAddChecklist} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newCheckDraft}
                    onChange={(e) => setNewCheckDraft(e.target.value)}
                    placeholder={copy.addChecklistPlaceholder}
                    data-testid="spatial-checklist-input"
                    className="h-10 flex-1 rounded-xl border border-white/10 bg-[#101520] px-3.5 text-[13px] text-white placeholder:text-slate-500 focus:border-white/25 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!newCheckDraft.trim()}
                    data-testid="spatial-checklist-add-btn"
                    className="flex h-10 shrink-0 items-center gap-1 rounded-xl px-3.5 text-[12.5px] font-semibold text-[#080B12] disabled:opacity-40"
                    style={{ backgroundColor: bundle.spatialId.accentHex }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add</span>
                  </button>
                </form>

                <div className="space-y-2">
                  {checklistItems.map((item) => {
                    const checked = checklistDone.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setChecklistDone((prev) => toggleStringMembership(prev, item.id))
                        }
                        data-testid={`spatial-check-${item.id}`}
                        className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#101520] px-4 py-3 text-left transition-colors hover:border-white/20"
                      >
                        <CheckCircle2
                          className="h-5 w-5 shrink-0 transition-colors"
                          style={{
                            color: checked ? bundle.spatialId.accentHex : '#475569',
                          }}
                        />
                        <span
                          className={`text-[13.5px] ${
                            checked ? 'text-slate-400 line-through' : 'text-slate-100'
                          }`}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. LIVE 3D PERSPECTIVE RADAR MAP */}
          {world.destination === 'radar-map' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-white sm:text-[28px]">
                    {bundle.radar.heading}
                  </h2>
                  <p className="mt-1 text-[13.5px] text-slate-300">{bundle.radar.subheading}</p>
                </div>

                <button
                  type="button"
                  onClick={handleRequestLocation}
                  data-testid="radar-locate-btn"
                  className="flex h-10 items-center gap-2 rounded-full border border-white/14 bg-[#121826] px-4 text-[12.5px] font-medium text-white transition-colors hover:border-white/28"
                >
                  <LocateFixed className="h-4 w-4" style={{ color: world.accentHex }} />
                  <span>
                    {gpsCoords
                      ? `${copy.locatedLabel} (${gpsCoords.lat}, ${gpsCoords.lng})`
                      : gpsNote ?? copy.locateMeLabel}
                  </span>
                </button>
              </div>

              {/* Search + Category Filter Controls */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[copy.allFilterLabel, ...bundle.radar.categories].map((cat) => {
                    const active = selectedRadarCat === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedRadarCat(cat)}
                        className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                          active
                            ? 'bg-white text-[#080B12]'
                            : 'border border-white/10 bg-[#101520] text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div className="flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-[#101520] px-3 sm:w-64">
                  <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={radarQuery}
                    onChange={(e) => setRadarQuery(e.target.value)}
                    placeholder={copy.searchRadarPlaceholder}
                    data-testid="radar-search-input"
                    className="w-full bg-transparent text-[12.5px] text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* 3D Tilted Spatial Radar Plane */}
                <div className="relative h-[320px] overflow-hidden rounded-[26px] border border-white/12 bg-[#0A0F1A] lg:col-span-7 sm:h-[360px]">
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage: `radial-gradient(circle at 50% 50%, ${world.accentHex}1c 0%, transparent 62%), linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)`,
                      backgroundSize: '100% 100%, 42px 42px, 42px 42px',
                      transform: 'perspective(760px) rotateX(26deg) scale(1.16)',
                      transformOrigin: '50% 60%',
                    }}
                  />
                  {[110, 210, 310].map((size) => (
                    <div
                      key={size}
                      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.09]"
                      style={{ width: size, height: size * 0.72 }}
                    />
                  ))}

                  <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                    <span
                      className="block h-3.5 w-3.5 rounded-full border-2 border-white shadow-[0_0_20px_rgba(255,255,255,0.85)]"
                      style={{ backgroundColor: world.accentHex }}
                    />
                  </div>

                  {filteredPins.map((pin) => {
                    const isSelected = selectedPin?.id === pin.id;
                    return (
                      <button
                        key={pin.id}
                        type="button"
                        onClick={() => setActivePinId(pin.id)}
                        data-testid={`radar-pin-${pin.id}`}
                        style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                        className="group absolute -translate-x-1/2 -translate-y-1/2 text-left focus-visible:outline-none"
                      >
                        <span
                          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium shadow-lg transition-transform ${
                            isSelected
                              ? 'scale-105 border-white/40 bg-[#151E30] text-white'
                              : 'border-white/14 bg-[#0D1320]/94 text-slate-200 hover:scale-105'
                          }`}
                        >
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: world.accentHex }}
                          />
                          <span className="max-w-[130px] truncate">{pin.name}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Pin Details + Nearby List */}
                <div className="flex flex-col gap-3 lg:col-span-5">
                  {selectedPin && (
                    <div className="rounded-[24px] border border-white/12 bg-[#101624] p-5">
                      <div className="flex items-center justify-between gap-2 text-[12px] text-slate-400">
                        <span style={{ color: world.accentHex }}>{selectedPin.category}</span>
                        <span className="font-mono tabular-nums">{selectedPin.distanceLabel}</span>
                      </div>
                      <h3 className="mt-1.5 text-[18px] font-semibold text-white">
                        {selectedPin.name}
                      </h3>
                      <p className="mt-1 text-[12.5px] font-medium text-slate-300">
                        {selectedPin.statusLabel}
                      </p>
                      <p className="mt-2 text-[13px] leading-relaxed text-slate-300">
                        {selectedPin.detail}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <a
                          href={buildGoogleMapsUrl(selectedPin.mapsQuery)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold text-[#080B12] transition-opacity hover:opacity-90"
                          style={{ backgroundColor: world.accentHex }}
                        >
                          <Compass className="h-3.5 w-3.5" />
                          <span>{copy.openInMapsLabel}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            triggerDomainPrompt(
                              `Tell me what to know before visiting ${selectedPin.name} (${selectedPin.category})`,
                            )
                          }
                          data-testid="radar-ask-spot-btn"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] px-3.5 py-2 text-[12.5px] font-medium text-white transition-colors hover:border-white/28"
                        >
                          <Sparkles className="h-3.5 w-3.5" style={{ color: world.accentHex }} />
                          <span>
                            {copy.askSpotLabel} ({bundle.personaCode})
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {filteredPins.map((pin) => {
                      const active = selectedPin?.id === pin.id;
                      return (
                        <button
                          key={pin.id}
                          type="button"
                          onClick={() => setActivePinId(pin.id)}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left transition-colors ${
                            active
                              ? 'border-white/25 bg-[#161E2F]'
                              : 'border-white/[0.08] bg-[#0F141F] hover:border-white/18'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-medium text-white">
                              {pin.name}
                            </p>
                            <p className="text-[11.5px] text-slate-400">
                              {pin.category} · {pin.statusLabel}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[12px] tabular-nums text-slate-300">
                            {pin.distanceLabel}
                          </span>
                        </button>
                      );
                    })}
                    {filteredPins.length === 0 && (
                      <p className="rounded-2xl border border-white/[0.08] bg-[#0F141F] px-4 py-5 text-center text-[13px] text-slate-400">
                        No spots match “{radarQuery}”.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. VAULT / DEALS / GEAR / STORE HUB */}
          {world.destination === 'vault-hub' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-white sm:text-[28px]">
                    {bundle.vault.heading}
                  </h2>
                  <p className="mt-1 max-w-2xl text-[14px] text-slate-300">
                    {bundle.vault.subheading}
                  </p>
                </div>

                {/* Active Domain Kit / Bag Summary + Ask Persona Review */}
                <button
                  type="button"
                  onClick={() => {
                    const selectedTitles = bundle.vault.items
                      .filter((it) => kitVaultIds.includes(it.id))
                      .map((it) => it.title);
                    const query =
                      selectedTitles.length > 0
                        ? `Review my ${vaultKitLabel} items: ${selectedTitles.join(', ')}`
                        : `Recommend top essentials for my ${bundle.domainTitle} ${vaultKitLabel}`;
                    triggerDomainPrompt(query);
                  }}
                  data-testid="vault-kit-review-btn"
                  className="flex items-center gap-2 rounded-full border border-white/14 bg-[#121826] px-4 py-2 text-[12.5px] font-medium text-white transition-colors hover:border-white/28"
                >
                  <ShoppingBag className="h-4 w-4" style={{ color: world.accentHex }} />
                  <span>
                    {vaultKitLabel}:{' '}
                    <strong className="font-mono tabular-nums" style={{ color: world.accentHex }}>
                      {kitVaultIds.length}
                    </strong>
                  </span>
                  <span className="text-slate-400">· Review</span>
                </button>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[copy.allFilterLabel, ...bundle.vault.categories].map((cat) => {
                    const active = selectedVaultCat === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedVaultCat(cat)}
                        className={`rounded-lg px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                          active
                            ? 'bg-white text-[#080B12]'
                            : 'border border-white/10 bg-[#101520] text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div className="flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-[#101520] px-3 sm:w-64">
                  <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={vaultQuery}
                    onChange={(e) => setVaultQuery(e.target.value)}
                    placeholder={copy.searchVaultPlaceholder}
                    data-testid="vault-search-input"
                    className="w-full bg-transparent text-[12.5px] text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {filteredVaultItems.map((item) => {
                  const isSaved = savedVaultIds.includes(item.id);
                  const inKit = kitVaultIds.includes(item.id);
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-[24px] border border-white/10 bg-[#101520] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11.5px] text-slate-400">
                          <span style={{ color: world.accentHex }}>{item.category}</span>
                          <span className="font-mono font-medium text-slate-200">
                            {item.priceOrTag}
                          </span>
                        </div>
                        <h3 className="mt-2.5 text-[17px] font-semibold text-white">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-[13.5px] leading-relaxed text-slate-300">
                          {item.summary}
                        </p>
                      </div>

                      <div className="mt-5 space-y-3 border-t border-white/[0.08] pt-4">
                        <p className="text-[12px] text-slate-400">{item.highlight}</p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setKitVaultIds((prev) => toggleStringMembership(prev, item.id))
                            }
                            data-testid={`vault-kit-${item.id}`}
                            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                              inKit
                                ? 'border border-white/20 bg-white/[0.08] text-white'
                                : 'text-[#080B12]'
                            }`}
                            style={!inKit ? { backgroundColor: world.accentHex } : undefined}
                          >
                            {inKit ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            <span>{inKit ? `In ${vaultKitLabel}` : `Add to ${vaultKitLabel}`}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setSavedVaultIds((prev) => toggleStringMembership(prev, item.id))
                            }
                            data-testid={`vault-save-${item.id}`}
                            className={`shrink-0 rounded-xl border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                              isSaved
                                ? 'border-white/25 bg-white/[0.1] text-white'
                                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/22'
                            }`}
                          >
                            {isSaved ? copy.savedItemLabel : copy.saveItemLabel}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. COMMUNITY / LISTENING ROOMS / CINEMA CLUBS / SQUAD CLUB */}
          {world.destination === 'community-hub' && bundle.community && activeRoom && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-white sm:text-[28px]">
                    {bundle.community.heading}
                  </h2>
                  <p className="mt-1 text-[14px] text-slate-300">{bundle.community.subheading}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsHostingRoom((v) => !v)}
                  data-testid="community-host-toggle-btn"
                  className="flex h-9 items-center gap-1.5 rounded-full border border-white/14 bg-[#141A26] px-4 text-[12.5px] font-medium text-white transition-colors hover:border-white/28"
                >
                  <Plus className="h-4 w-4" style={{ color: world.accentHex }} />
                  <span>{copy.hostRoomLabel}</span>
                </button>
              </div>

              {/* Inline Create / Host Room Form */}
              {isHostingRoom && (
                <form
                  onSubmit={handleCreateRoom}
                  data-testid="community-host-form"
                  className="grid grid-cols-1 gap-2.5 rounded-[22px] border border-white/14 bg-[#111725] p-4 sm:grid-cols-12"
                >
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="Room title (e.g., Midnight Analog Vinyl)"
                    data-testid="community-room-name-input"
                    className="h-10 rounded-xl border border-white/10 bg-[#0A0E17] px-3.5 text-[13px] text-white placeholder:text-slate-500 focus:border-white/25 focus:outline-none sm:col-span-4"
                  />
                  <input
                    type="text"
                    value={newRoomTopic}
                    onChange={(e) => setNewRoomTopic(e.target.value)}
                    placeholder="Topic or vibe for members…"
                    data-testid="community-room-topic-input"
                    className="h-10 rounded-xl border border-white/10 bg-[#0A0E17] px-3.5 text-[13px] text-white placeholder:text-slate-500 focus:border-white/25 focus:outline-none sm:col-span-6"
                  />
                  <button
                    type="submit"
                    disabled={!newRoomName.trim() || !newRoomTopic.trim()}
                    data-testid="community-room-create-btn"
                    className="h-10 rounded-xl px-4 text-[13px] font-semibold text-[#080B12] disabled:opacity-40 sm:col-span-2"
                    style={{ backgroundColor: world.accentHex }}
                  >
                    Launch
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-2.5 lg:col-span-4">
                  {rooms.map((room) => {
                    const isCurrent = room.id === activeRoom.id;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => setActiveRoomId(room.id)}
                        className={`w-full rounded-[22px] border p-4 text-left transition-colors ${
                          isCurrent
                            ? 'border-white/25 bg-[#161E2F]'
                            : 'border-white/[0.08] bg-[#101520] hover:border-white/18'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11.5px] text-slate-400">
                          <span>{room.host}</span>
                          <span className="flex items-center gap-1 font-mono tabular-nums text-slate-300">
                            <Users className="h-3 w-3" style={{ color: world.accentHex }} />
                            {room.activeCount}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[15px] font-semibold text-white">{room.name}</p>
                        <p className="mt-1 text-[12.5px] text-slate-400">{room.topic}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col overflow-hidden rounded-[26px] border border-white/12 bg-[#0F1420] lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-5 py-4">
                    <div>
                      <h3 className="text-[16px] font-semibold text-white">{activeRoom.name}</h3>
                      <p className="mt-0.5 text-[12.5px] text-slate-400">{activeRoom.topic}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        triggerDomainPrompt(
                          `Suggest a fresh pick for "${activeRoom.name}" (${activeRoom.topic})`,
                        )
                      }
                      data-testid="community-ask-guide-btn"
                      className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11.5px] font-medium text-slate-200 hover:border-white/25 hover:text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" style={{ color: world.accentHex }} />
                      <span>Ask {bundle.personaCode}</span>
                    </button>
                  </div>

                  <div className="flex-1 space-y-3 p-5">
                    {activeRoom.messages.map((msg) => {
                      const liked = likedMsgIds.includes(msg.id);
                      return (
                        <div
                          key={msg.id}
                          className="rounded-2xl border border-white/[0.07] bg-[#151C2B] px-4 py-3"
                        >
                          <div className="flex items-center justify-between text-[11.5px] text-slate-400">
                            <span className="font-semibold text-slate-200">{msg.author}</span>
                            <div className="flex items-center gap-2.5">
                              <span>{msg.time}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setLikedMsgIds((prev) => toggleStringMembership(prev, msg.id))
                                }
                                aria-label="Like message"
                                className="flex items-center gap-1 text-slate-400 transition-colors hover:text-white"
                              >
                                <Heart
                                  className="h-3.5 w-3.5"
                                  style={
                                    liked
                                      ? { color: world.accentHex, fill: world.accentHex }
                                      : undefined
                                  }
                                />
                              </button>
                            </div>
                          </div>
                          <p className="mt-1 text-[13.5px] text-slate-200">{msg.text}</p>
                        </div>
                      );
                    })}
                  </div>

                  <form
                    onSubmit={handleSendRoomMessage}
                    className="flex items-center gap-2 border-t border-white/[0.08] p-3.5"
                  >
                    <input
                      type="text"
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                      placeholder={copy.sendMessagePlaceholder}
                      data-testid="community-chat-input"
                      className="h-10 flex-1 rounded-xl border border-white/10 bg-[#0A0E17] px-3.5 text-[13.5px] text-white placeholder:text-slate-500 focus:border-white/25 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!chatDraft.trim()}
                      data-testid="community-chat-send-btn"
                      className="flex h-10 items-center gap-1.5 rounded-xl px-4 text-[13px] font-semibold text-[#080B12] disabled:opacity-40"
                      style={{ backgroundColor: world.accentHex }}
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{copy.sendLabel}</span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Connected Dark-Glass Domain Voice / Text Prompt Bar + Tailored Sub-View Quick Prompts */}
      <SubWorldPromptDock
        domainId={domainId}
        destination={world.destination}
        externalPrompt={externalPrompt}
        strings={stringOverrides}
        onOpenResultInRoom={onOpenResultInRoom}
      />
    </motion.section>
  );
};
