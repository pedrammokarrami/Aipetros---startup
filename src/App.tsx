import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { IsometricStudioCanvas } from './modules/isometric/IsometricStudioCanvas';
import { ConsumerDomainBar } from './modules/isometric/components/ConsumerDomainBar';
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
  const initialSocialRoute =
    typeof window !== 'undefined' ? parseSocialRouteFromHash(window.location.hash) : null;

  const [activeDomainId, setActiveDomainId] = useState<DomainId>(
    initialSocialRoute ? getDomainForSocialSpace(initialSocialRoute.spaceId) : 'medical',
  );
  const [activeSocialRoute, setActiveSocialRoute] = useState<ParsedSocialRoute | null>(
    initialSocialRoute,
  );
  const [activeSubWorld, setActiveSubWorld] = useState<WorldCardConfig | null>(null);
  const [explorerQuery, setExplorerQuery] = useState<string | null>(null);
  const [searchResetNonce, setSearchResetNonce] = useState<number>(0);
  const [isLauncherOpen, setIsLauncherOpen] = useState<boolean>(false);
  const [cameraFocus, setCameraFocus] = useState<CameraFocus>('assistant');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [hologramTriggerNonce, setHologramTriggerNonce] = useState<number>(1);
  const [result, setResult] = useState<ConsumerExecutionResult | null>(null);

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
    setActiveSubWorld(null);
    setActiveSocialRoute(null);
    setExplorerQuery(null);
    setSearchResetNonce((n) => n + 1);
    syncHash(null);
    setResult(null);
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
      {/* Persistent Single-Mount 3D Atmospheric Space & Rising Bottom-to-Top GLB Hologram (fades cleanly when Explorer is active) */}
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${
          isInExplorer ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <IsometricStudioCanvas
          domain={activeDomain}
          cameraFocus={cameraFocus}
          isListening={isListening}
          hologramTriggerNonce={hologramTriggerNonce}
        />
      </div>

      {/* Minimal Top Domain Switcher + Integrated VisionOS Multi-World Launcher Trigger (Zero Floating Side Buttons) */}
      {isInMainRoom && (
        <ConsumerDomainBar
          activeDomain={activeDomain}
          cameraFocus={cameraFocus}
          isLauncherOpen={isLauncherOpen}
          onSelectDomain={handleSelectDomain}
          onToggleCameraFocus={() =>
            setCameraFocus((prev) => (prev === 'assistant' ? 'overview' : 'assistant'))
          }
          onToggleLauncher={() => setIsLauncherOpen((prev) => !prev)}
        />
      )}

      {/* Subtle Floating Hologram Guide Caption (strictly in top safe zone above room ceiling) */}
      {isInMainRoom && !result && !isLauncherOpen && (
        <div className="pointer-events-none fixed inset-x-0 top-[66px] z-20 flex justify-center px-4 sm:top-[74px]">
          <div
            className="max-w-[440px] rounded-2xl border border-white/10 bg-[#10141C]/90 px-3.5 py-2 text-center shadow-[0_12px_28px_rgba(0,0,0,0.42)]"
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
          onSetListening={setIsListening}
          onQueryChange={handleMainRoomQueryChange}
          onSubmitQuery={handleSubmitQuery}
          onSelectTask={(task) => {
            setIsListening(false);
            handleSelectTask(task);
          }}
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
