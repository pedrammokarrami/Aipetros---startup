import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Compass, Film, Gamepad2, Play, RotateCcw } from 'lucide-react';
import { ControllerGuideStage } from '../../components/ControllerGuideStage';
import { TacticalVideoPlayer } from '../../components/TacticalVideoPlayer';
import {
  fetchGameDetail,
  fetchGamepad,
  fetchMediaStream,
  fetchStage,
} from '../../services/aigameriaApi';
import type {
  ApiVideoData,
  GameDefinition,
  GameId,
  SkillControllerPayload,
  SkillSummary,
} from '../../types/api';
import { TacticalCanvas } from '../analyz/canvas/TacticalCanvas';
import type { StageCommand } from '../analyz/engine/types';
import type { DeviceType } from '../gamepad/types/trainer';

export type GameriaModeId = 'video' | 'controller' | 'tactics';

export interface GameriaSuggestionItem {
  id: string;
  title: string;
  gameId: string;
  gameName: string;
  topicId: string;
  category: string;
  modes: GameriaModeId[];
  rating: number;
}

interface GameriaMultiModeViewProps {
  selection: GameriaSuggestionItem;
  onClose: () => void;
}

export const GameriaMultiModeView: React.FC<GameriaMultiModeViewProps> = ({
  selection,
  onClose,
}) => {
  const [loading, setLoading] = useState(true);
  const [game, setGame] = useState<GameDefinition | null>(null);
  const [skill, setSkill] = useState<SkillSummary | null>(null);
  const [apiVideo, setApiVideo] = useState<ApiVideoData | null>(null);
  const [controllerPayload, setControllerPayload] = useState<SkillControllerPayload | null>(null);
  const [stageCommand, setStageCommand] = useState<StageCommand | null>(null);
  const [activeMode, setActiveMode] = useState<GameriaModeId>('video');
  const [device, setDevice] = useState<DeviceType>('ps5');
  const [replayNonce, setReplayNonce] = useState(0);
  const [timelineMs, setTimelineMs] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const ctrl = new AbortController();
    setLoading(true);

    const gid = selection.gameId as GameId;
    const tid = selection.topicId;

    Promise.all([
      fetchGameDetail(gid, 'en', undefined, ctrl.signal).catch(() => null),
      fetchMediaStream(gid, tid, 'en', undefined, ctrl.signal).catch(() => null),
      fetchGamepad(gid, tid, 'en', undefined, ctrl.signal).catch(() => null),
      fetchStage(gid, tid, 'en', undefined, ctrl.signal).catch(() => null),
    ]).then(([detail, mediaRes, gamepadRes, stageRes]) => {
      if (cancelled) return;
      const resolvedGame = detail?.game ?? null;
      const foundSkill =
        detail?.skills?.find((s: SkillSummary) => s.id === tid) ?? detail?.skills?.[0] ?? null;

      setGame(resolvedGame);
      setSkill(foundSkill);
      setApiVideo(mediaRes?.video ?? null);
      setControllerPayload(gamepadRes);
      const resolvedStage = stageRes?.stageCommand ?? null;
      setStageCommand(resolvedStage);

      const hasVideo = Boolean(mediaRes?.video?.source);
      const hasCtrl = Boolean(
        gamepadRes?.sequences && Object.keys(gamepadRes.sequences).length > 0,
      );
      const hasTactics = Boolean(resolvedStage);
      if (hasVideo) setActiveMode('video');
      else if (hasCtrl) setActiveMode('controller');
      else if (hasTactics) setActiveMode('tactics');

      setLoading(false);
    });

    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [selection.gameId, selection.topicId]);

  const availableModes = useMemo<GameriaModeId[]>(() => {
    const modes: GameriaModeId[] = [];
    if (apiVideo?.source) modes.push('video');
    if (controllerPayload?.sequences && Object.keys(controllerPayload.sequences).length > 0) {
      modes.push('controller');
    }
    if (stageCommand) modes.push('tactics');
    return modes;
  }, [apiVideo, controllerPayload, stageCommand]);

  const activeSequence = useMemo(() => {
    const seqs = controllerPayload?.sequences;
    if (!seqs) return null;
    return seqs[device] ?? Object.values(seqs)[0] ?? null;
  }, [controllerPayload, device]);

  // Smooth second-by-second button fill clock for Controller Mode
  useEffect(() => {
    if (activeMode !== 'controller' || !activeSequence || activeSequence.duration_ms <= 0) {
      return;
    }
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const elapsed = (now - start) % activeSequence.duration_ms;
      setTimelineMs(elapsed);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [activeMode, activeSequence]);

  const fallbackSkill: SkillSummary = useMemo(
    () =>
      skill ?? {
        id: selection.topicId,
        gameId: selection.gameId as GameId,
        category: selection.category,
        boardPos: { x: 0, y: 0 },
        connectedTo: [],
        code: selection.topicId.toUpperCase().slice(0, 6),
        title: { en: selection.title },
        subtitle: { en: selection.gameName },
        summary: { en: selection.gameName },
        difficulty: { en: 'Pro' },
        durationSec: 45,
      },
    [skill, selection],
  );

  return (
    <div
      className="fixed inset-0 z-40 flex h-dvh w-screen flex-col overflow-hidden bg-[#060911]/94 text-slate-100 backdrop-blur-2xl"
      data-testid="gameria-multimode-view"
    >
      {/* Top Frosted-Glass Header (stacked cleanly on mobile so badges & mode tabs never collide) */}
      <header className="flex shrink-0 flex-col gap-2 border-b border-white/10 bg-[#0b101b]/88 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            data-testid="btn-multimode-back"
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-white/14 bg-white/6 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition-colors hover:bg-white/12 hover:text-white sm:px-3 sm:text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Command Arena</span>
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="shrink-0 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[9.5px] font-bold tracking-wider text-cyan-300 uppercase">
                {selection.gameName}
              </span>
              <span className="shrink-0 text-[9.5px] font-medium tracking-wider text-slate-400 uppercase">
                {selection.category}
              </span>
            </div>
            <h2 className="mt-0.5 truncate text-xs font-semibold text-white sm:text-base">
              {selection.title}
            </h2>
          </div>
        </div>

        {/* Conditional Mode Switcher Tabs (cleanly wrapped/scrollable on mobile, never overlapping badges) */}
        {!loading && availableModes.length > 0 && (
          <nav
            className="flex shrink-0 items-center gap-1.5 overflow-x-auto no-scrollbar"
            aria-label="Coaching modes"
          >
            {availableModes.map((mode) => {
              const active = activeMode === mode;
              const Icon = mode === 'video' ? Film : mode === 'controller' ? Gamepad2 : Compass;
              const label =
                mode === 'video' ? 'Video' : mode === 'controller' ? 'Controller' : 'Tactics';
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setActiveMode(mode)}
                  data-testid={`mode-tab-${mode}`}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11.5px] font-semibold transition-all sm:text-xs ${
                    active
                      ? 'border-cyan-400/70 bg-cyan-500/20 text-white shadow-[0_0_16px_rgba(56,189,248,0.22)]'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content Stage */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400/25 border-t-cyan-400" />
            <p className="text-xs font-semibold tracking-[0.14em] text-slate-300 uppercase">
              Loading Live Coaching Modules…
            </p>
          </div>
        ) : availableModes.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-semibold text-white">
              No video, controller, or tactical module data was returned for this topic.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200"
            >
              Return to Command Arena
            </button>
          </div>
        ) : (
          <div className="mx-auto flex h-full max-w-[1120px] flex-col gap-3">
            {activeMode === 'video' && apiVideo?.source && (
              <div className="relative min-h-[380px] flex-1 overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-br from-[#1b150d] via-[#0c1216] to-[#07090d] p-2.5 shadow-[0_0_50px_rgba(245,158,11,0.12)] sm:min-h-[440px]">
                <TacticalVideoPlayer
                  skill={fallbackSkill}
                  game={game}
                  stageCommand={stageCommand}
                  apiVideo={apiVideo}
                  language="en"
                  onOpenUpload={() => {}}
                />
              </div>
            )}

            {activeMode === 'controller' && controllerPayload?.sequences && (
              <div className="flex min-h-0 flex-1 flex-col gap-3">
                <div className="min-h-[360px] flex-1 overflow-hidden rounded-2xl border border-white/12 bg-[#090c12] sm:min-h-[420px]">
                  <ControllerGuideStage
                    skill={fallbackSkill}
                    controllerPayload={controllerPayload}
                    language="en"
                    device={device}
                    mode="demo"
                    onChangeDevice={setDevice}
                    onChangeMode={() => {}}
                  />
                </div>

                {/* Second-by-Second Timed Button Fill Timeline */}
                {activeSequence && activeSequence.events.length > 0 && (
                  <div className="shrink-0 rounded-2xl border border-white/12 bg-[#0b101b]/85 p-3">
                    <div className="mb-2 flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
                      <span>Timed Button Sequence ({activeSequence.title})</span>
                      <span className="font-mono text-cyan-300">
                        {(timelineMs / 1000).toFixed(1)}s / {(activeSequence.duration_ms / 1000).toFixed(1)}s
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {activeSequence.events.map((ev) => {
                        const span = Math.max(100, ev.end_ms - ev.start_ms);
                        const pct =
                          timelineMs < ev.start_ms
                            ? 0
                            : timelineMs >= ev.end_ms
                              ? 100
                              : Math.round(((timelineMs - ev.start_ms) / span) * 100);
                        const isActive = timelineMs >= ev.start_ms && timelineMs <= ev.end_ms;
                        return (
                          <div
                            key={ev.id}
                            className={`relative overflow-hidden rounded-xl border px-3 py-2 transition-colors ${
                              isActive
                                ? 'border-cyan-400/70 bg-cyan-500/15'
                                : 'border-white/10 bg-white/4'
                            }`}
                          >
                            <div
                              className="absolute inset-y-0 left-0 bg-cyan-400/20 transition-[width] duration-75"
                              style={{ width: `${pct}%` }}
                            />
                            <div className="relative flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">{ev.label}</span>
                              <span className="font-mono text-[10px] text-cyan-300">
                                {(ev.start_ms / 1000).toFixed(1)}s
                              </span>
                            </div>
                            {ev.description && (
                              <p className="relative mt-0.5 truncate text-[10.5px] text-slate-400">
                                {ev.description}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeMode === 'tactics' && stageCommand && (
              <div className="relative min-h-[380px] flex-1 overflow-hidden rounded-2xl border border-white/12 bg-[#090d16]">
                <TacticalCanvas
                  command={stageCommand}
                  isPlaying={true}
                  replayNonce={replayNonce}
                />
                <div className="absolute right-3 bottom-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReplayNonce((n) => n + 1)}
                    className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0b101b]/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xl hover:bg-[#162035]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-cyan-300" />
                    <span>Replay Tactics</span>
                  </button>
                  <span className="flex items-center gap-1 rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200">
                    <Play className="h-3 w-3 fill-current" />
                    Live Motion Graphic
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
