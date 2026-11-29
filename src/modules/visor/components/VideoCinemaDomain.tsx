import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Check, Film, Pause, Play, Users } from 'lucide-react';
import {
  ATLAS_ORIGIN_COORDS,
  VIDEO_SCENES,
  buildAtlasArcPath,
  type CinemaSceneNode,
  type VisorLanguage,
} from '../ecosystemDomains';
import { SPRINGS } from '../../../motion/transitions';

const ATLAS_MAP_URL =
  '/src/assets/images/visor_mediterranean_wide_1795856072104.jpg';

interface VideoCinemaDomainProps {
  language: VisorLanguage;
  savedArtifactIds: string[];
  onSaveScene: (scene: CinemaSceneNode) => void;
}

/**
 * Domain #1: Video — Cinema Atlas & Watch Visor.
 * Strictly cinema-only interface: Global Film Location Atlas, glowing scene pins,
 * and dark glass scene card showing only Film Title, Scene/Location, Duration/Quality,
 * and Synced Watch Visor Room controls (zero travel prices or unrelated domain data).
 */
export function VideoCinemaDomain({
  language,
  savedArtifactIds,
  onSaveScene,
}: VideoCinemaDomainProps) {
  const isFa = language === 'fa';
  const [selectedSceneId, setSelectedSceneId] = useState<string>(VIDEO_SCENES[0].id);
  const [watchRoomJoined, setWatchRoomJoined] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [scrubPct, setScrubPct] = useState<number>(38);
  const [mapBroken, setMapBroken] = useState<boolean>(false);
  const [stillBroken, setStillBroken] = useState<Record<string, boolean>>({});

  const activeScene = useMemo(
    () => VIDEO_SCENES.find((s) => s.id === selectedSceneId) ?? VIDEO_SCENES[0],
    [selectedSceneId],
  );

  const isSaved = savedArtifactIds.includes(`art-video-${activeScene.id}`);

  return (
    <section
      data-testid="domain-stage-video"
      aria-label={isFa ? 'اطلس سینمایی و اتاق تماشای همگام' : 'Global Film Location Atlas and Watch Visor'}
      className="relative h-full w-full overflow-hidden bg-[#04060B]"
    >
      {/* 1. Stylized Dark Obsidian Global Film Location Atlas */}
      <div className="pointer-events-none absolute inset-0 scale-[1.09]">
        {!mapBroken ? (
          <img
            src={ATLAS_MAP_URL}
            alt="Stylized dark obsidian global film location atlas"
            referrerPolicy="no-referrer"
            onError={() => setMapBroken(true)}
            className="h-full w-full object-cover object-center opacity-85 brightness-90 contrast-110 saturate-95"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background:
                'radial-gradient(ellipse 80% 65% at 50% 42%, #131B2E 0%, #070B14 55%, #04060B 100%)',
            }}
          />
        )}
        <div className="raw-silk-veil absolute inset-0" />
        {/* Warm Cinema Amber + Twilight Indigo Atmospheric Scrim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 48% at 48% 36%, rgba(245,184,65,0.14), transparent 64%), radial-gradient(ellipse 58% 45% at 22% 52%, rgba(59,130,246,0.13), transparent 66%), linear-gradient(180deg, rgba(4,6,11,0.52) 0%, rgba(4,6,11,0.12) 38%, rgba(4,6,11,0.86) 84%, rgba(4,6,11,0.98) 100%)',
          }}
        />
      </div>

      {/* Quiet Atlas Subtitle */}
      <div className="pointer-events-none absolute inset-x-0 top-[92px] z-20 flex justify-center px-6 text-center sm:top-[104px]">
        <p className="text-xs tracking-[0.14em] text-amber-100/75 sm:text-sm">
          {isFa
            ? 'اطلس لوکیشن‌های سینمایی · اتاق تماشای همگام'
            : 'Global Film Location Atlas · Synced Watch Parties'}
        </p>
      </div>

      {/* 2. Glowing Cinema Route Arcs Connecting Watch Party Locations */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      >
        <defs>
          <linearGradient id="cinema-arc-amber" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F5B841" stopOpacity="0.32" />
            <stop offset="50%" stopColor="#FDE68A" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0.82" />
          </linearGradient>
          <linearGradient id="cinema-arc-cobalt" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F5B841" stopOpacity="0.35" />
            <stop offset="55%" stopColor="#60A5FA" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.88" />
          </linearGradient>
        </defs>

        {VIDEO_SCENES.map((scene) => {
          const isSelected = scene.id === activeScene.id;
          const pathD = buildAtlasArcPath(
            ATLAS_ORIGIN_COORDS,
            scene.pos,
            scene.pos.x < ATLAS_ORIGIN_COORDS.x ? 1.15 : 0.9,
          );
          const strokeRef =
            scene.tone === 'amber'
              ? 'url(#cinema-arc-amber)'
              : 'url(#cinema-arc-cobalt)';
          return (
            <g key={`cinema-arc-${scene.id}`}>
              <path
                d={pathD}
                fill="none"
                stroke={strokeRef}
                strokeWidth={isSelected ? '0.42' : '0.2'}
                strokeOpacity={isSelected ? 0.95 : 0.48}
                strokeLinecap="round"
              />
              {isSelected && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="#FFF7D6"
                  strokeWidth="0.34"
                  strokeDasharray="1.8 6.5"
                  strokeLinecap="round"
                  className="animate-route-shimmer"
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* 3. Cinema Scene & Watch Party Pins */}
      {VIDEO_SCENES.map((scene) => {
        const isSelected = scene.id === activeScene.id;
        const glowColor =
          scene.tone === 'amber'
            ? 'rgba(245, 184, 65, 0.95)'
            : 'rgba(96, 165, 250, 0.95)';
        const pinLabel = isFa ? scene.shortPinLabel.fa : scene.shortPinLabel.en;

        return (
          <button
            key={scene.id}
            type="button"
            data-testid={`video-scene-pin-${scene.id}`}
            aria-pressed={isSelected}
            aria-label={`${isFa ? scene.filmTitle.fa : scene.filmTitle.en} — ${pinLabel}`}
            onClick={() => {
              setSelectedSceneId(scene.id);
              setWatchRoomJoined(false);
            }}
            style={{ left: `${scene.pos.x}%`, top: `${scene.pos.y}%` }}
            className="group absolute z-20 flex min-h-[46px] min-w-[46px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            {isSelected && (
              <span
                aria-hidden="true"
                className="animate-organic-ripple pointer-events-none absolute h-11 w-11 rounded-full border"
                style={{
                  borderColor: glowColor,
                  backgroundColor:
                    scene.tone === 'amber'
                      ? 'rgba(245,184,65,0.14)'
                      : 'rgba(59,130,246,0.14)',
                }}
              />
            )}
            <span
              className="relative flex h-6 w-6 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110"
              style={{
                background:
                  scene.tone === 'amber'
                    ? 'radial-gradient(circle, rgba(255,247,214,0.98) 0%, rgba(245,184,65,0.78) 48%, rgba(245,184,65,0.08) 100%)'
                    : 'radial-gradient(circle, rgba(224,242,254,0.98) 0%, rgba(96,165,250,0.8) 48%, rgba(59,130,246,0.08) 100%)',
                boxShadow: isSelected
                  ? `0 0 24px ${glowColor}`
                  : `0 0 14px ${glowColor}`,
              }}
            >
              <span className="h-2 w-2 rounded-full bg-white" />
            </span>
            <span
              className={`pointer-events-none absolute top-9 whitespace-nowrap transition-colors ${
                isFa
                  ? 'font-sans text-xs font-medium'
                  : 'font-display text-sm tracking-wide sm:text-base'
              } ${isSelected ? 'text-white' : 'text-slate-200/80 group-hover:text-white'}`}
              style={{ textShadow: '0 2px 12px rgba(0,0,0,0.96)' }}
            >
              {pinLabel}
            </span>
          </button>
        );
      })}

      {/* 4. Context-Pure Dark Obsidian Glass Video Data Card (Positioned Cleanly Above Bottom Ecosystem Bar) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[114px] z-30 flex justify-center px-4 sm:bottom-[120px] sm:px-6">
        <AnimatePresence mode="wait">
          <motion.article
            key={activeScene.id}
            data-testid="video-scene-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={SPRINGS.snappy}
            className="visor-liquid-ribbon pointer-events-auto relative w-full max-w-[440px] rounded-3xl p-4 sm:max-w-[520px] sm:p-5"
          >
            {/* Subtle top cinema amber filament */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px"
              style={{
                background:
                  'linear-gradient(90deg, transparent, rgba(245,184,65,0.85) 45%, rgba(96,165,250,0.7) 80%, transparent)',
              }}
            />

            <div className="flex items-start gap-3.5">
              {/* Film Scene Still Frame */}
              <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-2xl bg-slate-900/90 sm:h-[72px] sm:w-24">
                {!stillBroken[activeScene.id] ? (
                  <img
                    src={activeScene.stillImage}
                    alt={`${activeScene.filmTitle.en} — ${activeScene.sceneLocation.en}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setStillBroken((prev) => ({ ...prev, [activeScene.id]: true }))
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-amber-500/20 to-slate-900">
                    <Film className="h-5 w-5 text-amber-200/80" />
                  </div>
                )}
              </div>

              {/* Strictly Video-Only Metadata: Film Title, Scene/Location, Duration/Quality */}
              <div className="min-w-0 flex-1">
                <div
                  data-testid="video-duration-quality"
                  className="font-mono-tabular text-[11px] font-medium text-amber-200"
                >
                  {activeScene.durationQuality}
                </div>
                <h2
                  data-testid="video-film-title"
                  className={`mt-0.5 text-white ${
                    isFa
                      ? 'font-sans text-base font-semibold'
                      : 'font-display text-2xl font-medium leading-tight tracking-wide'
                  }`}
                >
                  {isFa ? activeScene.filmTitle.fa : activeScene.filmTitle.en}
                </h2>

                <p
                  data-testid="video-scene-location"
                  className="mt-0.5 truncate text-xs text-slate-200/90"
                >
                  {isFa ? activeScene.sceneLocation.fa : activeScene.sceneLocation.en}
                </p>

                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-300/80">
                  {isFa ? activeScene.synopsis.fa : activeScene.synopsis.en}
                </p>
              </div>
            </div>

            {/* Synced Watch Visor Room Status & Interactive Controls */}
            <div className="mt-3 border-t border-white/[0.08] pt-3">
              {watchRoomJoined ? (
                <div
                  data-testid="video-watch-room-active"
                  className="space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-amber-200">
                      <Users className="h-3.5 w-3.5" />
                      <span>
                        {isFa
                          ? `${activeScene.viewersSynced + 1} بیننده همگام در اتاق تماشا`
                          : `${activeScene.viewersSynced + 1} viewers synced live`}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setWatchRoomJoined(false)}
                      className="cursor-pointer text-xs text-slate-300 transition hover:text-white"
                    >
                      {isFa ? 'خروج' : 'Leave Room'}
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      data-testid="video-play-toggle"
                      aria-label={isPlaying ? 'Pause scene' : 'Play scene'}
                      onClick={() => setIsPlaying((p) => !p)}
                      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-amber-300/20 text-amber-100 transition hover:bg-amber-300/30"
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={scrubPct}
                      aria-label={isFa ? 'خط زمان سکانس' : 'Scene playback timeline'}
                      onChange={(e) => setScrubPct(Number(e.target.value))}
                      style={{
                        background: `linear-gradient(90deg, #F5B841 0%, #38BDF8 ${scrubPct}%, rgba(255,255,255,0.14) ${scrubPct}%)`,
                      }}
                      className="vision-slider h-1 flex-1 rounded-full"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <p
                      data-testid="video-watch-status"
                      className="font-medium text-emerald-200/95"
                    >
                      {isFa ? activeScene.watchStatus.fa : activeScene.watchStatus.en}
                    </p>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {isFa
                        ? `${activeScene.viewersSynced} آنلاین`
                        : `${activeScene.viewersSynced} synced`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="video-enter-room-btn"
                      onClick={() => {
                        setWatchRoomJoined(true);
                        setIsPlaying(true);
                      }}
                      className="min-h-[40px] flex-1 cursor-pointer whitespace-nowrap rounded-full bg-gradient-to-r from-amber-300 to-amber-200 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:brightness-105"
                    >
                      {isFa ? 'ورود به اتاق تماشا' : 'Enter Watch Room'}
                    </button>
                    <button
                      type="button"
                      data-testid="video-save-scene-btn"
                      onClick={() => onSaveScene(activeScene)}
                      aria-label={isFa ? 'ذخیره سکانس' : 'Save scene to artifacts'}
                      className="flex min-h-[40px] min-w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-slate-200 transition hover:bg-white/[0.12] hover:text-white"
                    >
                      {isSaved ? (
                        <Check className="h-4 w-4 text-emerald-300" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.article>
        </AnimatePresence>
      </div>
    </section>
  );
}
