import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bookmark,
  Check,
  Disc3,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import {
  MUSIC_SESSIONS,
  type MusicTrackSession,
  type VisorLanguage,
} from '../ecosystemDomains';
import { SPRINGS } from '../../../motion/transitions';

const MUSIC_LOUNGE_BG =
  '/src/assets/images/music_vinyl_lounge_1795792227134.jpg';

type AcousticMode = 'vinyl' | 'calm-432' | 'spatial';

interface MusicVinylDomainProps {
  language: VisorLanguage;
  savedArtifactIds: string[];
  onSaveTrack: (track: MusicTrackSession) => void;
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Domain #3: Music — Interactive Obsidian Vinyl & Sonic Playlist Map.
 * Completely independent music-only experience with tactile spinning vinyl platter,
 * harmonic playlist orbit, live playback timer, and acoustic preset tuning.
 */
export function MusicVinylDomain({
  language,
  savedArtifactIds,
  onSaveTrack,
}: MusicVinylDomainProps) {
  const isFa = language === 'fa';
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(74);
  const [acousticMode, setAcousticMode] = useState<AcousticMode>('vinyl');
  const [bgBroken, setBgBroken] = useState<boolean>(false);

  const activeTrack = MUSIC_SESSIONS[trackIndex] ?? MUSIC_SESSIONS[0];
  const isSaved = savedArtifactIds.includes(`art-music-${activeTrack.id}`);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) =>
        prev + 1 >= activeTrack.durationSec ? 0 : prev + 1,
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, activeTrack.durationSec]);

  const progressPct = Math.round((elapsedSec / activeTrack.durationSec) * 100);

  const handleSelectTrack = (idx: number) => {
    setTrackIndex(idx);
    setElapsedSec(18);
    setIsPlaying(true);
  };

  return (
    <section
      data-testid="domain-stage-music"
      aria-label={isFa ? 'استودیو وینیل و نقشه صوتی' : 'Interactive Vinyl and Sonic Playlist Lounge'}
      className="relative h-full w-full overflow-y-auto bg-[#04060B]"
    >
      {/* Obsidian Vinyl Lounge Atmospheric Backdrop */}
      <div className="pointer-events-none fixed inset-0">
        {!bgBroken ? (
          <img
            src={MUSIC_LOUNGE_BG}
            alt="Obsidian analog vinyl listening room"
            referrerPolicy="no-referrer"
            onError={() => setBgBroken(true)}
            className="h-full w-full object-cover opacity-35 saturate-110"
          />
        ) : null}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 54% at 50% 38%, rgba(192,132,252,0.16), transparent 64%), linear-gradient(180deg, rgba(4,6,11,0.82) 0%, rgba(4,6,11,0.62) 44%, rgba(4,6,11,0.96) 100%)',
          }}
        />
      </div>

      {/* Main Content Container with Safe Top & Bottom Clearance */}
      <div className="relative z-10 mx-auto max-w-4xl px-4 pb-[136px] pt-[104px] sm:px-8 sm:pt-[118px]">
        {/* Interactive Spinning Obsidian Vinyl Platter & Sonic City Nodes */}
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
          <div className="flex flex-col items-center lg:col-span-6">
            <div className="relative flex h-40 w-40 items-center justify-center sm:h-60 sm:w-60">
              {/* Outer violet harmonic halo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full blur-2xl transition-opacity duration-500"
                style={{
                  background: `radial-gradient(circle, ${activeTrack.moodHex}44 0%, transparent 72%)`,
                  opacity: isPlaying ? 0.95 : 0.45,
                }}
              />

              {/* Spinning Vinyl Disc */}
              <motion.div
                data-testid="music-vinyl-disc"
                data-playing={isPlaying ? 'true' : 'false'}
                animate={{ rotate: isPlaying ? 360 : 0 }}
                transition={
                  isPlaying
                    ? { repeat: Infinity, duration: 9, ease: 'linear' }
                    : { duration: 0.6 }
                }
                className="relative flex h-36 w-36 items-center justify-center rounded-full border border-white/15 bg-[#080B12] shadow-[0_20px_50px_rgba(0,0,0,0.8)] sm:h-56 sm:w-56"
                style={{
                  backgroundImage:
                    'repeating-radial-gradient(circle at center, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 6px)',
                }}
              >
                {/* Center Record Label */}
                <div
                  className="flex h-14 w-14 flex-col items-center justify-center rounded-full border border-white/25 text-center shadow-inner sm:h-20 sm:w-20"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${activeTrack.moodHex}cc, #120E24 85%)`,
                  }}
                >
                  <Disc3 className="h-3.5 w-3.5 text-white/90 sm:h-4 sm:w-4" />
                  <span className="font-mono-tabular mt-0.5 text-[10px] font-semibold text-white">
                    {activeTrack.bpm} BPM
                  </span>
                </div>
              </motion.div>
            </div>

            {/* Acoustic Tuning Switch */}
            <div
              role="group"
              aria-label={isFa ? 'حالت آکوستیک' : 'Acoustic tuning mode'}
              className="mt-4 flex items-center gap-2 rounded-full bg-white/[0.05] p-1"
            >
              {(
                [
                  { id: 'vinyl', en: 'Vinyl Warmth', fa: 'گرمای وینیل' },
                  { id: 'calm-432', en: '432Hz Calm', fa: 'آرامش ۴۳۲Hz' },
                  { id: 'spatial', en: 'Spatial Deck', fa: 'صدای فضایی' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setAcousticMode(mode.id)}
                  className={`min-h-[34px] cursor-pointer rounded-full px-3 text-xs transition ${
                    acousticMode === mode.id
                      ? 'bg-purple-400/25 font-medium text-purple-100'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isFa ? mode.fa : mode.en}
                </button>
              ))}
            </div>
          </div>

          {/* Sonic Playlist Selector + Active Deck Card */}
          <div className="space-y-4 lg:col-span-6">
            {/* Playlist Nodes */}
            <div className="space-y-2">
              <p className="text-xs tracking-[0.14em] text-purple-200/75">
                {isFa ? 'نقشه پلی‌لیست‌های شبانه' : 'Sonic Vinyl Sessions'}
              </p>
              <div className="space-y-2">
                {MUSIC_SESSIONS.map((track, idx) => {
                  const active = idx === trackIndex;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      data-testid={`music-track-${track.id}`}
                      onClick={() => handleSelectTrack(idx)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3 text-start transition ${
                        active
                          ? 'visor-liquid-ribbon text-white'
                          : 'bg-white/[0.03] text-slate-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">
                          {isFa ? track.title.fa : track.title.en}
                        </div>
                        <div className="mt-0.5 truncate text-xs text-slate-400">
                          {isFa ? track.artist.fa : track.artist.en} ·{' '}
                          {isFa ? track.cityTag.fa : track.cityTag.en}
                        </div>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-xs text-purple-200/90">
                        {track.bpm} BPM · {track.musicalKey}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Playback Controls Card */}
            <div
              data-testid="music-player-card"
              className="visor-liquid-ribbon rounded-3xl p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display truncate text-2xl text-white">
                    {isFa ? activeTrack.title.fa : activeTrack.title.en}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300/85">
                    {isFa ? activeTrack.notes.fa : activeTrack.notes.en}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="music-save-track-btn"
                  aria-label={isFa ? 'ذخیره ترک' : 'Save track to artifacts'}
                  onClick={() => onSaveTrack(activeTrack)}
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-purple-200 transition hover:bg-white/[0.12] hover:text-white"
                >
                  {isSaved ? (
                    <Check className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Scrub Bar */}
              <div className="mt-3">
                <input
                  type="range"
                  min={0}
                  max={activeTrack.durationSec}
                  value={elapsedSec}
                  aria-label={isFa ? 'پیشرفت پخش موسیقی' : 'Track playback position'}
                  onChange={(e) => setElapsedSec(Number(e.target.value))}
                  style={{
                    background: `linear-gradient(90deg, #C084FC 0%, #38BDF8 ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
                  }}
                  className="vision-slider h-1 w-full rounded-full"
                />
                <div className="font-mono-tabular mt-1 flex justify-between text-[11px] text-slate-400">
                  <span>{formatClock(elapsedSec)}</span>
                  <span>{formatClock(activeTrack.durationSec)}</span>
                </div>
              </div>

              {/* Transport Controls */}
              <div className="mt-2 flex items-center justify-center gap-5">
                <button
                  type="button"
                  aria-label={isFa ? 'ترک قبلی' : 'Previous track'}
                  onClick={() =>
                    handleSelectTrack(
                      (trackIndex - 1 + MUSIC_SESSIONS.length) % MUSIC_SESSIONS.length,
                    )
                  }
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  transition={SPRINGS.tap}
                  data-testid="music-play-pause-btn"
                  aria-label={isPlaying ? 'Pause track' : 'Play track'}
                  onClick={() => setIsPlaying((p) => !p)}
                  className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-purple-300 to-sky-300 text-slate-950 shadow-[0_0_24px_rgba(192,132,252,0.45)]"
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5" />
                  ) : (
                    <Play className="h-5 w-5 translate-x-[1px]" />
                  )}
                </motion.button>
                <button
                  type="button"
                  aria-label={isFa ? 'ترک بعدی' : 'Next track'}
                  onClick={() =>
                    handleSelectTrack((trackIndex + 1) % MUSIC_SESSIONS.length)
                  }
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
