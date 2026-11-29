import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Copy,
  Link2,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import type { Language } from '../../../types/api';
import {
  computeSyncedPlaybackTime,
  generateRoomCode,
  parseUniversalCinemaLink,
  watchPartyReducer,
  type ParsedCinemaLink,
  type WatchPartyState,
} from '../utils/universalLinkParser';
import { SPRINGS } from '../../../motion/transitions';

interface WatchPartyStageProps {
  language: Language;
  initialUrl?: string;
  initialTitle?: string;
}

const DEFAULT_BACKDROP = '/src/assets/images/cinema_noir_still_1795792225119.jpg';

const QUICK_REACTIONS = [
  { id: 'applause', en: 'Applause', fa: 'تشویق' },
  { id: 'framing', en: 'Cinematography', fa: 'کادربندی عالی' },
  { id: 'twist', en: 'Plot Twist', fa: 'غافلگیری' },
  { id: 'score', en: 'Sound Design', fa: 'طراحی صدا' },
];

function formatTimecode(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function createInitialPartyState(url?: string, title?: string): WatchPartyState {
  const seedUrl = url || 'https://t.me/petros_cinema_vault/428';
  const parsed = parseUniversalCinemaLink(seedUrl);
  const activeLink: ParsedCinemaLink = parsed.ok
    ? { ...parsed.link, title: title || parsed.link.title }
    : {
        id: 'tg-default-428',
        platform: 'telegram',
        platformLabel: 'Telegram Relay',
        originalUrl: 'https://t.me/petros_cinema_vault/428',
        playableKind: 'ambient-relay',
        title: title || '@petros_cinema_vault #428',
        channelOrHost: 't.me/petros_cinema_vault',
        telegramChannel: 'petros_cinema_vault',
        telegramPostId: '428',
      };

  const now = Date.now();
  return {
    roomCode: generateRoomCode(202611),
    hostName: 'You',
    activeLink,
    isPlaying: false,
    positionSec: 18,
    durationSec: 168,
    updatedAtMs: now,
    voiceLive: false,
    participants: ['You', 'Nima', 'Elena'],
    messages: [
      {
        id: 'welcome-1',
        sender: 'Nima',
        text: 'Ready for the synchronized screening—notice the low tungsten rim light at 00:18.',
        timecodeSec: 18,
        timestamp: now - 45000,
        kind: 'chat',
      },
      {
        id: 'welcome-2',
        sender: 'Elena',
        text: 'Synced in! Drop any Telegram, YouTube, or direct MP4 link to switch the reel.',
        timecodeSec: 18,
        timestamp: now - 20000,
        kind: 'chat',
      },
    ],
  };
}

/**
 * Universal Link Stream & Synchronized Watch Party Room.
 * Supports Telegram links, YouTube, Vimeo, HLS (.m3u8), direct MP4/WebM, and social clips
 * with live multi-tab BroadcastChannel playback & chat sync.
 */
export function WatchPartyStage({
  language,
  initialUrl,
  initialTitle,
}: WatchPartyStageProps) {
  const isFa = String(language).toLowerCase().startsWith('fa');
  const [party, dispatch] = useReducer(
    watchPartyReducer,
    { url: initialUrl, title: initialTitle },
    ({ url, title }) => createInitialPartyState(url, title),
  );

  const [linkInput, setLinkInput] = useState(initialUrl ?? '');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [displaySec, setDisplaySec] = useState(party.positionSec);
  const [backdropBroken, setBackdropBroken] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const lastLoadedPropRef = useRef<string | undefined>(initialUrl);

  // React to incoming deep-link from Clip Finder or Location Map
  useEffect(() => {
    if (!initialUrl || initialUrl === lastLoadedPropRef.current) return;
    lastLoadedPropRef.current = initialUrl;
    const outcome = parseUniversalCinemaLink(initialUrl);
    if (outcome.ok) {
      const nextLink: ParsedCinemaLink = {
        ...outcome.link,
        title: initialTitle || outcome.link.title,
      };
      const nowMs = Date.now();
      dispatch({ type: 'LOAD_LINK', link: nextLink, nowMs });
      setLinkInput(initialUrl);
      setLinkError(null);
      channelRef.current?.postMessage({
        type: 'SYNC',
        link: nextLink,
        isPlaying: true,
        positionSec: 0,
        updatedAtMs: nowMs,
      });
    }
  }, [initialUrl, initialTitle]);

  // Real-time multi-tab synchronization via BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(`aipetros-cinema-party-${party.roomCode}`);
    channelRef.current = ch;

    ch.onmessage = (event) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'SYNC') {
        dispatch({
          type: 'APPLY_REMOTE_SYNC',
          link: data.link,
          isPlaying: Boolean(data.isPlaying),
          positionSec: Number(data.positionSec) || 0,
          updatedAtMs: Number(data.updatedAtMs) || Date.now(),
        });
      } else if (data.type === 'CHAT' && typeof data.text === 'string') {
        dispatch({
          type: 'SEND_CHAT',
          sender: String(data.sender || 'Guest'),
          text: data.text,
          nowMs: Date.now(),
        });
      }
    };

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [party.roomCode]);

  // Advance synchronized playback ticker while playing
  useEffect(() => {
    setDisplaySec(
      computeSyncedPlaybackTime(
        party.positionSec,
        party.isPlaying,
        party.updatedAtMs,
        Date.now(),
        party.durationSec,
      ),
    );
    if (!party.isPlaying) return;
    const timer = window.setInterval(() => {
      setDisplaySec(
        computeSyncedPlaybackTime(
          party.positionSec,
          party.isPlaying,
          party.updatedAtMs,
          Date.now(),
          party.durationSec,
        ),
      );
    }, 450);
    return () => window.clearInterval(timer);
  }, [party.isPlaying, party.positionSec, party.updatedAtMs, party.durationSec]);

  // Sync HTML5 native video element when direct stream is active
  useEffect(() => {
    const video = videoRef.current;
    if (!video || party.activeLink.playableKind !== 'native') return;
    if (party.isPlaying) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [party.isPlaying, party.activeLink.playableKind, party.activeLink.streamUrl]);

  const progressPct = useMemo(() => {
    if (party.durationSec <= 0) return 0;
    return Math.min(100, Math.max(0, (displaySec / party.durationSec) * 100));
  }, [displaySec, party.durationSec]);

  const handleLoadUniversalLink = (e: React.FormEvent) => {
    e.preventDefault();
    const outcome = parseUniversalCinemaLink(linkInput);
    if (!outcome.ok) {
      setLinkError(outcome.error);
      return;
    }
    setLinkError(null);
    const nowMs = Date.now();
    dispatch({ type: 'LOAD_LINK', link: outcome.link, nowMs });
    channelRef.current?.postMessage({
      type: 'SYNC',
      link: outcome.link,
      isPlaying: true,
      positionSec: 0,
      updatedAtMs: nowMs,
    });
  };

  const handleTogglePlay = () => {
    const nextPlaying = !party.isPlaying;
    const nowMs = Date.now();
    const currentPos = computeSyncedPlaybackTime(
      party.positionSec,
      party.isPlaying,
      party.updatedAtMs,
      nowMs,
      party.durationSec,
    );
    dispatch({ type: 'SET_PLAYING', isPlaying: nextPlaying, nowMs });
    channelRef.current?.postMessage({
      type: 'SYNC',
      isPlaying: nextPlaying,
      positionSec: currentPos,
      updatedAtMs: nowMs,
    });
  };

  const handleSeek = (nextSec: number) => {
    const nowMs = Date.now();
    dispatch({ type: 'SEEK', positionSec: nextSec, nowMs });
    if (videoRef.current && party.activeLink.playableKind === 'native') {
      videoRef.current.currentTime = nextSec;
    }
    channelRef.current?.postMessage({
      type: 'SYNC',
      isPlaying: party.isPlaying,
      positionSec: nextSec,
      updatedAtMs: nowMs,
    });
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    const nowMs = Date.now();
    dispatch({ type: 'SEND_CHAT', sender: party.hostName, text: trimmed, nowMs });
    channelRef.current?.postMessage({
      type: 'CHAT',
      sender: 'Friend (Synced Tab)',
      text: trimmed,
    });
    setChatInput('');
  };

  const handleReaction = (label: string) => {
    dispatch({
      type: 'SEND_REACTION',
      sender: party.hostName,
      label,
      nowMs: Date.now(),
    });
  };

  const handleCopyRoomCode = () => {
    navigator.clipboard?.writeText(party.roomCode).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div
      data-testid="cinema-watch-party"
      className="space-y-5"
    >
      {/* Universal Link Bar */}
      <form
        onSubmit={handleLoadUniversalLink}
        className="brushed-titanium rounded-3xl border border-white/12 bg-[#0B0E15]/92 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.52)] sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-white sm:text-base">
              {isFa
                ? 'پخش همگانی با لینک (تلگرام، یوتیوب، مستقیم)'
                : 'Universal Link Stream & Watch Party'}
            </h2>
            <p className="text-xs text-slate-400">
              {isFa
                ? 'لینک ویدیوی تلگرام (t.me/...)، یوتیوب، ویمیو یا فایل مستقیم MP4/M3U8 را جای‌گذاری کنید'
                : 'Paste any Telegram (t.me/...), YouTube, Vimeo, HLS (.m3u8), or direct MP4 URL to sync playback'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyRoomCode}
            data-testid="watch-party-room-code"
            className="titanium-btn flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-amber-400/35 px-3 text-xs font-medium text-amber-200 hover:border-amber-300/60"
          >
            {copiedCode ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-amber-300" />
            )}
            <span className="font-mono tabular-nums">{party.roomCode}</span>
          </button>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-amber-300/80" />
            <input
              type="text"
              value={linkInput}
              onChange={(e) => {
                setLinkInput(e.target.value);
                if (linkError) setLinkError(null);
              }}
              data-testid="watch-party-url-input"
              placeholder={
                isFa
                  ? 'https://t.me/channel/428 یا لینک یوتیوب / MP4...'
                  : 'https://t.me/cinema_vault/428, YouTube, Vimeo, or direct .mp4...'
              }
              className="min-h-[44px] w-full rounded-2xl border border-white/12 bg-white/[0.04] py-2 pe-4 ps-10 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            data-testid="watch-party-load-btn"
            className="flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-300/45 bg-gradient-to-r from-amber-500/30 to-rose-600/28 px-5 text-sm font-semibold text-white transition-all hover:from-amber-500/40 hover:to-rose-600/38"
          >
            <Play className="h-4 w-4 fill-current text-amber-300" />
            {isFa ? 'شروع پخش همگام' : 'Sync Stream'}
          </button>
        </div>

        {linkError && (
          <p
            role="alert"
            data-testid="watch-party-url-error"
            className="mt-2.5 text-xs font-medium text-rose-400"
          >
            {linkError}
          </p>
        )}
      </form>

      {/* Main Screening Stage + Synchronized Chat */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.45fr_0.85fr]">
        {/* Theatrical Screening Surface */}
        <section className="brushed-titanium flex flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0A0D14]/94 shadow-[0_24px_64px_rgba(0,0,0,0.64)]">
          <div className="relative aspect-video w-full overflow-hidden bg-[#06080D]">
            {party.activeLink.playableKind === 'youtube' ||
            party.activeLink.playableKind === 'vimeo' ? (
              <iframe
                src={party.activeLink.embedUrl}
                title={party.activeLink.title}
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : party.activeLink.playableKind === 'native' &&
              party.activeLink.streamUrl ? (
              <video
                ref={videoRef}
                src={party.activeLink.streamUrl}
                controls
                playsInline
                className="h-full w-full object-contain bg-black"
              />
            ) : (
              /* Synchronized Theatrical Projector Relay (Telegram / Social / HLS Preview) */
              <div className="relative flex h-full w-full flex-col justify-between bg-gradient-to-br from-amber-950/55 via-[#0B0E16] to-rose-950/45 p-5">
                {!backdropBroken && (
                  <img
                    src={DEFAULT_BACKDROP}
                    alt={party.activeLink.title}
                    referrerPolicy="no-referrer"
                    onError={() => setBackdropBroken(true)}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07090D] via-[#07090D]/45 to-[#07090D]/60" />

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                  <span className="font-mono uppercase tracking-wider text-amber-300">
                    {party.activeLink.platformLabel} · {party.activeLink.channelOrHost}
                  </span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {formatTimecode(displaySec)} / {formatTimecode(party.durationSec)}
                  </span>
                </div>

                <div className="relative z-10 my-auto flex flex-col items-center text-center">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    transition={SPRINGS.tap}
                    onClick={handleTogglePlay}
                    data-testid="watch-party-play-toggle"
                    aria-label={party.isPlaying ? 'Pause screening' : 'Play screening'}
                    className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border border-amber-300/55 bg-[#0A0D14]/85 text-amber-300 shadow-[0_0_36px_rgba(245,158,11,0.35)] transition-colors hover:bg-amber-500/20"
                  >
                    {party.isPlaying ? (
                      <Pause className="h-7 w-7 fill-current" />
                    ) : (
                      <Play className="ms-0.5 h-7 w-7 fill-current" />
                    )}
                  </motion.button>
                  <h3
                    data-testid="watch-party-active-title"
                    className="mt-4 max-w-lg font-display text-lg font-semibold text-white sm:text-xl"
                  >
                    {party.activeLink.title}
                  </h3>
                  <p className="mt-1 max-w-md text-xs text-slate-300">
                    {isFa
                      ? 'اتاق پخش همگام آماده است — دکمه پخش، زمان‌بندی و پیام‌ها بین تب‌های دوستان همگام می‌شود.'
                      : 'Synchronized screening room active — playback clock, seeks, and reactions stay locked across guests.'}
                  </p>
                </div>

                <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="truncate">{party.activeLink.originalUrl}</span>
                  <span className="shrink-0 font-mono text-amber-300/90">
                    {party.isPlaying ? (isFa ? 'در حال پخش' : 'PLAYING') : isFa ? 'متوقف' : 'PAUSED'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Synchronized Transport & Voice Bar */}
          <div className="space-y-3 border-t border-white/10 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="titanium-btn flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-amber-400/35 text-amber-300 hover:border-amber-300/60"
                aria-label={party.isPlaying ? 'Pause' : 'Play'}
              >
                {party.isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="ms-0.5 h-4 w-4 fill-current" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <input
                  type="range"
                  min={0}
                  max={party.durationSec}
                  value={Math.floor(displaySec)}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  aria-label="Synchronized timeline scrub"
                  className="h-1.5 w-full cursor-pointer accent-amber-400"
                />
                <div className="mt-1 flex items-center justify-between font-mono text-[11px] tabular-nums text-slate-400">
                  <span>{formatTimecode(displaySec)}</span>
                  <span>{Math.round(progressPct)}%</span>
                  <span>{formatTimecode(party.durationSec)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => dispatch({ type: 'TOGGLE_VOICE' })}
                data-testid="watch-party-voice-toggle"
                className={`flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  party.voiceLive
                    ? 'border-rose-400/55 bg-rose-500/20 text-rose-200'
                    : 'border-white/12 bg-white/[0.04] text-slate-300 hover:text-white'
                }`}
              >
                {party.voiceLive ? (
                  <Mic className="h-3.5 w-3.5 text-rose-300" />
                ) : (
                  <MicOff className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>
                  {party.voiceLive
                    ? isFa
                      ? 'ویس روشن'
                      : 'Voice On'
                    : isFa
                      ? 'ویس خاموش'
                      : 'Voice Off'}
                </span>
              </button>
            </div>

            {/* Quick Cinema Reactions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_REACTIONS.map((rx) => (
                  <button
                    key={rx.id}
                    type="button"
                    onClick={() => handleReaction(isFa ? rx.fa : rx.en)}
                    className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/40 hover:bg-amber-500/12 hover:text-amber-100"
                  >
                    <Sparkles className="h-3 w-3 text-amber-300" />
                    {isFa ? rx.fa : rx.en}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Users className="h-3.5 w-3.5 text-amber-300" />
                <span className="tabular-nums">{party.participants.length}</span>
                <span>· {party.participants.join(', ')}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Live Watch Together Chat */}
        <aside className="brushed-titanium flex h-[430px] flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 shadow-[0_24px_64px_rgba(0,0,0,0.58)] lg:h-auto lg:min-h-[460px]">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
            <h3 className="font-display text-sm font-semibold text-white">
              {isFa ? 'گفتگوی زنده اتاق' : 'Live Screening Chat'}
            </h3>
            <span className="font-mono text-[11px] tabular-nums text-amber-300">
              {party.messages.length} {isFa ? 'پیام' : 'notes'}
            </span>
          </div>

          <div
            data-testid="watch-party-chat-list"
            className="flex-1 space-y-2.5 overflow-y-auto p-4"
          >
            {party.messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl border px-3.5 py-2.5 text-xs ${
                  msg.kind === 'system'
                    ? 'border-amber-400/25 bg-amber-500/10 text-amber-100'
                    : msg.kind === 'reaction'
                      ? 'border-rose-400/25 bg-rose-500/10 text-rose-100'
                      : 'border-white/10 bg-white/[0.03] text-slate-200'
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-white">{msg.sender}</span>
                  <span className="font-mono tabular-nums text-slate-400">
                    {formatTimecode(msg.timecodeSec)}
                  </span>
                </div>
                <p className="leading-relaxed">{msg.text}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSendChat}
            className="flex items-center gap-2 border-t border-white/10 p-3"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              data-testid="watch-party-chat-input"
              placeholder={
                isFa ? 'یادداشت تایم‌کددار بنویسید...' : 'Drop a timecoded note...'
              }
              className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.04] px-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
            <button
              type="submit"
              data-testid="watch-party-chat-send"
              aria-label={isFa ? 'ارسال پیام' : 'Send message'}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-amber-300/45 bg-amber-500/20 text-amber-200 transition-colors hover:bg-amber-500/32"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
