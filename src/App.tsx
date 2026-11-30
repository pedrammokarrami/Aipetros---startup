import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { IsometricStudioCanvas } from './modules/isometric/IsometricStudioCanvas';
import { ConsumerDomainBar } from './modules/isometric/components/ConsumerDomainBar';
import { RoomZoneSwitcher } from './modules/isometric/components/RoomZoneSwitcher';
import {
  GameriaMultiModeView,
  type GameriaSuggestionItem,
} from './modules/gameria/GameriaMultiModeView';
import { AvaHologramDrawer } from './components/AvaHologramDrawer';
import { TIMING_PRESETS } from './services/timingSimulator';
import type { AvaStatus } from './state/appMachine';
import { getRoomsForDomain } from './modules/isometric/roomAssetManifest';
import { ConsumerVoiceSearchDock } from './modules/isometric/components/ConsumerVoiceSearchDock';
import { ConsumerResultPanel } from './modules/isometric/components/ConsumerResultPanel';
import {
  executeConsumerRequest,
  getDomainConfig,
  type CameraFocus,
  type ConsumerExecutionResult,
  type ConsumerTask,
  type DomainId,
} from './modules/isometric/startupPresets';
import { SocialSpaceRouter } from './modules/social/SocialSpaceRouter';
import {
  buildSocialRouteHash,
  getDomainForSocialSpace,
  parseSocialRouteFromHash,
} from './modules/social/socialLogic';
import type { ParsedSocialRoute, SocialSpaceId, SocialSubView } from './modules/social/types';
import { MultiWorldLauncherMenu } from './modules/launcher/MultiWorldLauncherMenu';
import { SubWorldStage } from './modules/launcher/SubWorldStage';
import type { WorldCardConfig } from './modules/launcher/worldLauncherConfig';
import { DomainNodeExplorer } from './modules/explorer/DomainNodeExplorer';
import { shouldTriggerExplorer } from './modules/explorer/nodeExplorerConfig';

export default function App() {
  const isExclusiveGameriaHost =
    typeof window !== 'undefined' &&
    /(^|\.)(ai-gamer\.com|aigameria\.com)$/i.test(window.location.hostname);

  const initialSocialRoute =
    typeof window !== 'undefined' ? parseSocialRouteFromHash(window.location.hash) : null;

  const defaultDomainId: DomainId = isExclusiveGameriaHost
    ? 'gameria'
    : initialSocialRoute
      ? getDomainForSocialSpace(initialSocialRoute.spaceId)
      : 'medical';

  const [activeDomainId, setActiveDomainId] = useState<DomainId>(defaultDomainId);
  const [activeRoomId, setActiveRoomId] = useState<string>(
    () => getRoomsForDomain(defaultDomainId)[0].id,
  );
  const [activeSocialRoute, setActiveSocialRoute] = useState<ParsedSocialRoute | null>(
    initialSocialRoute,
  );
  const [activeSubWorld, setActiveSubWorld] = useState<WorldCardConfig | null>(null);
  const [explorerQuery, setExplorerQuery] = useState<string | null>(null);
  const [searchResetNonce, setSearchResetNonce] = useState<number>(0);
  const [isLauncherOpen, setIsLauncherOpen] = useState<boolean>(false);
  const [isStageReady, setIsStageReady] = useState<boolean>(false);
  const [activeGameriaCard, setActiveGameriaCard] = useState<GameriaSuggestionItem | null>(null);
  const [isHoloDrawerOpen, setIsHoloDrawerOpen] = useState<boolean>(false);
  const [avaStatus, setAvaStatus] = useState<AvaStatus>('idle');
  const [holoReloadNonce, setHoloReloadNonce] = useState<number>(1);
  const [cameraFocus, setCameraFocus] = useState<CameraFocus>('assistant');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [hologramTriggerNonce, setHologramTriggerNonce] = useState<number>(1);
  const [result, setResult] = useState<ConsumerExecutionResult | null>(null);
  const [prefillPrompt, setPrefillPrompt] = useState<{ id: number; query: string } | null>(null);

  // Sync browser back/forward navigation with #/pet-social[/view], #/travel-social[/view], #/medical-social[/view]
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseSocialRouteFromHash(window.location.hash);
      setActiveSocialRoute(parsed);
      if (parsed) {
        setActiveSubWorld(null);
        setIsLauncherOpen(false);
        setActiveDomainId(getDomainForSocialSpace(parsed.spaceId));
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const syncHash = (nextSpace: SocialSpaceId | null, nextView: SocialSubView = 'feed') => {
    if (typeof window === 'undefined') return;
    const nextHash = buildSocialRouteHash(nextSpace, nextView);
    if (nextHash) {
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
    } else if (window.location.hash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  };

  const handleOpenSocialSpace = (spaceId: SocialSpaceId, view: SocialSubView = 'feed') => {
    setIsListening(false);
    setActiveSubWorld(null);
    setIsLauncherOpen(false);
    setActiveSocialRoute({ spaceId, view });
    setActiveDomainId(getDomainForSocialSpace(spaceId));
    syncHash(spaceId, view);
  };

  const handleChangeSocialView = (view: SocialSubView) => {
    if (!activeSocialRoute) return;
    setActiveSocialRoute({ spaceId: activeSocialRoute.spaceId, view });
    syncHash(activeSocialRoute.spaceId, view);
  };

  const handleCloseSocialSpace = () => {
    setActiveSocialRoute(null);
    syncHash(null);
  };

  const activeDomain = useMemo(
    () => getDomainConfig(activeDomainId),
    [activeDomainId],
  );

  const activeSuggestions = useMemo(() => {
    if (result && result.domainId === activeDomainId && result.followUps.length > 0) {
      return result.followUps;
    }
    return activeDomain.starterSuggestions;
  }, [activeDomain, activeDomainId, result]);

  const handleSelectDomain = (nextId: DomainId) => {
    setActiveDomainId(nextId);
    setActiveRoomId(getRoomsForDomain(nextId)[0].id);
    setActiveSubWorld(null);
    setActiveSocialRoute(null);
    setExplorerQuery(null);
    setSearchResetNonce((n) => n + 1);
    syncHash(null);
    setResult(null);
    setActiveGameriaCard(null);
    setIsListening(false);
    setHologramTriggerNonce((n) => n + 1);
  };

  const handleSelectWorld = (world: WorldCardConfig) => {
    setIsLauncherOpen(false);
    setIsListening(false);
    setExplorerQuery(null);
    setSearchResetNonce((n) => n + 1);

    if (world.domainId !== activeDomainId) {
      setActiveDomainId(world.domainId);
      setHologramTriggerNonce((n) => n + 1);
    }

    if (world.destination === 'voice-room') {
      setActiveSubWorld(null);
      setActiveSocialRoute(null);
      syncHash(null);
      setCameraFocus('assistant');
      setHologramTriggerNonce((n) => n + 1);
      return;
    }

    if (world.destination === 'social-space' && world.socialSpaceId) {
      handleOpenSocialSpace(world.socialSpaceId, 'feed');
      return;
    }

    setActiveSocialRoute(null);
    syncHash(null);
    setResult(null);
    setActiveSubWorld(world);
  };

  const handleMainRoomQueryChange = (nextValue: string) => {
    if (activeDomainId === 'gameria' && activeRoomId === 'pro-command') {
      return;
    }
    if (shouldTriggerExplorer(nextValue)) {
      setIsListening(false);
      setResult(null);
      setActiveSubWorld(null);
      setActiveSocialRoute(null);
      setExplorerQuery(nextValue);
    }
  };

  const handleCloseExplorer = () => {
    setExplorerQuery(null);
    setSearchResetNonce((n) => n + 1);
    setCameraFocus('assistant');
  };

  const handleSubmitQuery = (query: string) => {
    const execution = executeConsumerRequest(query, activeDomainId);
    if (execution.domainId !== activeDomainId) {
      setActiveDomainId(execution.domainId);
    }
    setResult(execution);
    setCameraFocus('assistant');
    setHologramTriggerNonce((n) => n + 1);
  };

  const handleSelectTask = (task: ConsumerTask) => {
    if (result?.taskId === task.id) {
      setResult(null);
      return;
    }
    const execution = executeConsumerRequest(task.sampleQuery, activeDomainId, task.id);
    setResult(execution);
    setCameraFocus('assistant');
    setHologramTriggerNonce((n) => n + 1);
  };

  const isInExplorer = explorerQuery !== null;
  const isInMainRoom = !activeSocialRoute && !activeSubWorld && !isInExplorer;

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0c1117] text-slate-100">
      {/* Persistent Single-Mount 3D Atmospheric Space & Living Clothed Characters (fades cleanly when Explorer is active) */}
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${
          isInExplorer ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <IsometricStudioCanvas
          domain={activeDomain}
          roomId={activeRoomId}
          cameraFocus={cameraFocus}
          isListening={isListening}
          hologramTriggerNonce={hologramTriggerNonce}
          onStageReady={setIsStageReady}
        />
      </div>

      {/* Strict Global Loading Gate until .glb models, textures, backdrop, and UI data are ready */}
      {isInMainRoom && !isStageReady && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#060911] px-6 text-center"
          data-testid="global-loading-gate"
        >
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-cyan-400/25 border-t-cyan-400" />
          <p className="text-xs font-semibold tracking-[0.16em] text-slate-200 uppercase">
            Loading {activeDomain.shortName} Stage…
          </p>
        </div>
      )}

      {/* Minimal Top Domain Switcher + Integrated VisionOS Multi-World Launcher Trigger (Zero Floating Side Buttons) */}
      {isInMainRoom && (
        <ConsumerDomainBar
          activeDomain={activeDomain}
          cameraFocus={cameraFocus}
          isLauncherOpen={isLauncherOpen}
          exclusiveGameria={isExclusiveGameriaHost}
          onSelectDomain={handleSelectDomain}
          onToggleCameraFocus={() =>
            setCameraFocus((prev) => (prev === 'assistant' ? 'overview' : 'assistant'))
          }
          onToggleLauncher={() => setIsLauncherOpen((prev) => !prev)}
        />
      )}

      {/* Subtle Floating Hologram Guide Caption + Room/Zone Switcher Pill (strictly in top safe zone) */}
      {isInMainRoom && !result && !isLauncherOpen && (
        <div className="pointer-events-none fixed inset-x-0 top-[64px] z-20 flex flex-col items-center gap-2 px-4 sm:top-[72px]">
          <div
            className="max-w-[440px] rounded-2xl border border-white/12 bg-[#0b101b]/70 px-3.5 py-2 text-center shadow-[0_12px_28px_rgba(0,0,0,0.42)] backdrop-blur-xl"
            data-testid="assistant-greeting"
          >
            <div
              className="text-[11px] font-semibold tracking-[0.12em]"
              style={{ color: activeDomain.accentHex }}
            >
              {activeDomain.theme.assistantName}
            </div>
            <p className="mt-0.5 text-[12px] leading-snug text-slate-300">
              {activeDomain.greeting}
            </p>
          </div>
          <RoomZoneSwitcher
            domainId={activeDomainId}
            activeRoomId={activeRoomId}
            accentHex={activeDomain.accentHex}
            onSelectRoom={(nextRoomId) => {
              setActiveRoomId(nextRoomId);
              setCameraFocus('assistant');
            }}
          />
        </div>
      )}

      {/* Actionable Real-Life Consumer Result Panel */}
      {isInMainRoom && (
        <ConsumerResultPanel
          domain={activeDomain}
          result={result}
          onClose={() => setResult(null)}
          onRunFollowUp={handleSubmitQuery}
          onReplayHologram={() => {
            setCameraFocus('assistant');
            setHologramTriggerNonce((n) => n + 1);
          }}
        />
      )}

      {/* Prominent Accessible Voice / Text / Search Bar + Smart Suggestions (strictly in bottom safe zone) */}
      {isInMainRoom && (
        <ConsumerVoiceSearchDock
          domain={activeDomain}
          activeTaskId={result?.taskId ?? null}
          hasOpenResult={Boolean(result)}
          suggestions={activeSuggestions}
          isListening={isListening}
          resetDraftNonce={searchResetNonce}
          prefillPrompt={prefillPrompt}
          onSetListening={setIsListening}
          onQueryChange={handleMainRoomQueryChange}
          onSubmitQuery={handleSubmitQuery}
          onSelectTask={(task) => {
            setIsListening(false);
            handleSelectTask(task);
          }}
          onSelectGameriaSuggestion={(item) => {
            setIsListening(false);
            setResult(null);
            setActiveGameriaCard(item);
          }}
          onOpenHologramVoice={() => {
            setIsListening(true);
            setAvaStatus('speaking');
            setHoloReloadNonce((n) => n + 1);
            setIsHoloDrawerOpen(true);
          }}
        />
      )}

      {/* Live Holographic .glb Avatar Overlay (Aipetros-live-avatar-hologram) reusing active page character .glb */}
      <AvaHologramDrawer
        open={isHoloDrawerOpen}
        status={avaStatus}
        language="en"
        activeGame={null}
        activeSkill={null}
        avaGameId={activeDomainId === 'gameria' ? 'fc27' : 'cs2'}
        characterGlbUrl={
          (
            getRoomsForDomain(activeDomainId).find((r) => r.id === activeRoomId) ??
            getRoomsForDomain(activeDomainId)[0]
          )?.slots[0]?.glbUrl ?? '/models/characters/kristi.glb'
        }
        messages={[]}
        timingProfile={{ presetId: 'live', ...TIMING_PRESETS.live }}
        reloadNonce={holoReloadNonce}
        autoSpeakText={activeDomain.greeting}
        onClose={() => {
          setIsHoloDrawerOpen(false);
          setIsListening(false);
        }}
        onStatusChange={setAvaStatus}
        onHologramReadyChange={() => {}}
        onRecordMessages={() => {}}
      />

      {/* Conditional 3-Mode AIGameria View (Video / Controller Timed Button Guide / Tactical Motion Graphic) */}
      {isInMainRoom && activeGameriaCard && (
        <GameriaMultiModeView
          selection={activeGameriaCard}
          onClose={() => setActiveGameriaCard(null)}
        />
      )}

      {/* 3-Character Search-Triggered Tactical / Node Explorer (or Live aigameria.com) */}
      <AnimatePresence>
        {isInExplorer && explorerQuery !== null && (
          <DomainNodeExplorer
            key={`explorer-${activeDomainId}`}
            domainId={activeDomainId}
            initialQuery={explorerQuery}
            onReturnToRoom={handleCloseExplorer}
            onOpenWorlds={() => setIsLauncherOpen(true)}
            onLaunchResultInRoom={(execResult) => {
              setExplorerQuery(null);
              setSearchResetNonce((n) => n + 1);
              setActiveDomainId(execResult.domainId);
              setResult(execResult);
              setCameraFocus('assistant');
              setHologramTriggerNonce((n) => n + 1);
            }}
          />
        )}
      </AnimatePresence>

      {/* Dedicated Business-Specific Social Spaces (Pet, Travel, Medical ONLY) */}
      {activeSocialRoute && (
        <SocialSpaceRouter
          activeSpaceId={activeSocialRoute.spaceId}
          activeView={activeSocialRoute.view}
          onChangeView={handleChangeSocialView}
          onSwitchSpace={handleOpenSocialSpace}
          onBackToStage={handleCloseSocialSpace}
          onOpenLauncher={() => setIsLauncherOpen(true)}
          onOpenResultInRoom={(execResult) => {
            setActiveSocialRoute(null);
            setActiveSubWorld(null);
            setExplorerQuery(null);
            setSearchResetNonce((n) => n + 1);
            syncHash(null);
            setActiveDomainId(execResult.domainId);
            setResult(execResult);
            setCameraFocus('assistant');
            setHologramTriggerNonce((n) => n + 1);
          }}
        />
      )}

      {/* Interactive Sub-World Destination Views (Arena, Spatial ID, 3D Radar Map, Vault/Store, Community Rooms) */}
      <AnimatePresence>
        {activeSubWorld && !activeSocialRoute && !isInExplorer && (
          <SubWorldStage
            key={`${activeDomainId}-${activeSubWorld.id}`}
            domainId={activeDomainId}
            world={activeSubWorld}
            onOpenLauncher={() => setIsLauncherOpen(true)}
            onSelectWorld={handleSelectWorld}
            onReturnToRoom={() => {
              setActiveSubWorld(null);
              setCameraFocus('assistant');
            }}
            onOpenResultInRoom={(execResult) => {
              setActiveSubWorld(null);
              setActiveSocialRoute(null);
              setExplorerQuery(null);
              setSearchResetNonce((n) => n + 1);
              syncHash(null);
              setActiveDomainId(execResult.domainId);
              setResult(execResult);
              setCameraFocus('assistant');
              setHologramTriggerNonce((n) => n + 1);
            }}
          />
        )}
      </AnimatePresence>

      {/* Modular VisionOS / iOS 27 Dark-Glass Vertical Card Stack Multi-World Launcher Menu */}
      <MultiWorldLauncherMenu
        isOpen={isLauncherOpen}
        activeDomainId={activeDomainId}
        activeWorldId={activeSubWorld?.id ?? null}
        onClose={() => setIsLauncherOpen(false)}
        onSelectDomain={(nextId) => {
          setActiveDomainId(nextId);
          setExplorerQuery(null);
          setSearchResetNonce((n) => n + 1);
          setHologramTriggerNonce((n) => n + 1);
        }}
        onSelectWorld={handleSelectWorld}
      />
    </main>
  );
}
