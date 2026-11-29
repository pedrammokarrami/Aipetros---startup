import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUp,
  Check,
  Copy,
  Disc3,
  Link2,
  ListMusic,
  Pause,
  Play,
  Send,
  SkipBack,
  SkipForward,
  Trash2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Language } from '../../../types/api';
import {
  loungeReducer,
  parseUniversalAudioLink,
  type LoungeState,
  type LoungeTrackItem,
} from '../utils/audioLinkParser';
import { INITIAL_LOUNGE_QUEUE } from '../data/musicCatalog';
import { generateRoomCode } from '../../cinema/utils/universalLinkParser';
import { SPRINGS } from '../../../motion/transitions';

interface ListeningLoungeStageProps {
  language: Language;
  incomingTrack?: { track: LoungeTrackItem; playNow: boolean; nonce: number } | null;
}

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function createInitialLoungeState(): LoungeState {
  const now = Date.now();
  return {
    roomCode: generateRoomCode(908142).replace('PTR-', 'LNG-'),
    queue: INITIAL_LOUNGE_QUEUE,
    activeIndex: 0,
    isPlaying: false,
    positionSec: 24,
    updatedAtMs: now,
    listeners: ['You', 'Sara', 'Kian', 'Mina'],
    chat: [
      {
        id: 'lc-1',
        sender: 'Sara',
        text: 'Low-pass sweep on the intro sits so warm on headphones.',
        timestamp: now - 52000,
      },
      {
        id: 'lc-2',
        sender: 'Kian',
        text: 'Drop any Telegram audio channel link or MP3 URL into the shared queue.',
        timestamp: now - 18000,
      },
    ],
  };
}

/**
 * Synchronized Listening Lounge for AI Petros Music.
 * Features Universal Audio Link ingestion (Telegram, SoundCloud, Spotify, YouTube Music, MP3/WAV),
 * live Web Audio ambient harmonic engine + reactive canvas waveform visualizer,
 * BroadcastChannel multi-tab sync, shared upvotable playlist queue, and lounge chat.
 */
export function ListeningLoungeStage({
  language,
  incomingTrack,
}: ListeningLoungeStageProps) {
  const isFa = String(language).toLowerCase().startsWith('fa');
  const [lounge, dispatch] = useReducer(loungeReducer, undefined, createInitialLoungeState);

  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [muted, setMuted] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [displaySec, setDisplaySec] = useState(lounge.positionSec);
  const [brokenCovers, setBrokenCovers] = useState<Record<string, boolean>>({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const oscNodesRef = useRef<OscillatorNode[]>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const handledNonceRef = useRef<number>(0);

  const activeTrack = lounge.queue[lounge.activeIndex] ?? lounge.queue[0];

  // Handle incoming track from Audio Coach or Track Finder
  useEffect(() => {
    if (!incomingTrack || incomingTrack.nonce === handledNonceRef.current) return;
    handledNonceRef.current = incomingTrack.nonce;
    dispatch({
      type: 'ENQUEUE_TRACK',
      track: incomingTrack.track,
      playNow: incomingTrack.playNow,
      nowMs: Date.now(),
    });
  }, [incomingTrack]);

  // Multi-tab BroadcastChannel sync
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(`aipetros-music-lounge-${lounge.roomCode}`);
    channelRef.current = ch;

    ch.onmessage = (event) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'SYNC') {
        dispatch({
          type: 'APPLY_REMOTE_SYNC',
          activeIndex: Number(data.activeIndex) || 0,
          isPlaying: Boolean(data.isPlaying),
          positionSec: Number(data.positionSec) || 0,
          updatedAtMs: Number(data.updatedAtMs) || Date.now(),
        });
      } else if (data.type === 'CHAT' && typeof data.text === 'string') {
        dispatch({
          type: 'SEND_CHAT',
          sender: String(data.sender || 'Listener'),
          text: data.text,
          nowMs: Date.now(),
        });
      }
    };

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [lounge.roomCode]);

  // Playback progress clock
  useEffect(() => {
    setDisplaySec(lounge.positionSec);
    if (!lounge.isPlaying || !activeTrack) return;
    const startedAt = Date.now();
    const basePos = lounge.positionSec;
    const timer = window.setInterval(() => {
      const next = basePos + (Date.now() - startedAt) / 1000;
      if (next >= activeTrack.durationSec) {
        dispatch({ type: 'NEXT_TRACK', nowMs: Date.now() });
      } else {
        setDisplaySec(next);
      }
    }, 450);
    return () => window.clearInterval(timer);
  }, [lounge.isPlaying, lounge.positionSec, lounge.activeIndex, activeTrack]);

  // Subtle Web Audio API harmonic ambient engine for synced lounge playback
  useEffect(() => {
    const stopSynth = () => {
      for (const osc of oscNodesRef.current) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // already stopped
        }
      }
      oscNodesRef.current = [];
    };

    if (!lounge.isPlaying || muted || !activeTrack) {
      stopSynth();
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      return;
    }

    // If direct audio file URL exists, attempt native HTML5 audio first
    if (activeTrack.streamUrl && audioElRef.current) {
      audioElRef.current.src = activeTrack.streamUrl;
      audioElRef.current.volume = 0.35;
      audioElRef.current.play().catch(() => {});
      return () => {
        audioElRef.current?.pause();
      };
    }

    // Otherwise synthesize a warm, whisper-quiet nocturnal minor pad keyed to the track
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.032, ctx.currentTime + 0.6);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, ctx.currentTime);
      filter.connect(master);
      master.connect(ctx.destination);
      gainRef.current = master;

      const root = activeTrack.synthRootHz || 174.61;
      const ratios = [0.5, 1, 1.189, 1.498]; // sub + minor triad
      const created: OscillatorNode[] = [];
      for (let i = 0; i < ratios.length; i++) {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(root * ratios[i], ctx.currentTime);
        osc.connect(filter);
        osc.start();
        created.push(osc);
      }
      oscNodesRef.current = created;
    } catch {
      // Browser audio policy may block until gesture
    }

    return () => {
      stopSynth();
      if (gainRef.current && audioCtxRef.current) {
        try {
          gainRef.current.disconnect();
        } catch {
          // ignore
        }
      }
    };
  }, [lounge.isPlaying, muted, activeTrack]);

  // Live Canvas Reactive Waveform & Nocturnal Violet/Amber Spectrum Visualizer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const bpm = activeTrack?.bpm ?? 118;

    const drawFrame = (timeMs: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth || 640;
      const height = canvas.clientHeight || 168;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const bars = 48;
      const gap = 4;
      const barWidth = Math.max(3, (width - gap * (bars - 1)) / bars);
      const t = timeMs / 1000;
      const beatPhase = (t * bpm) / 60;
      const beatPulse = lounge.isPlaying ? 0.65 + 0.35 * Math.pow(Math.sin(beatPhase * Math.PI), 2) : 0.16;

      // Spectrum bars
      for (let i = 0; i < bars; i++) {
        const norm = i / (bars - 1);
        const centerBell = Math.sin(norm * Math.PI);
        const wave =
          Math.sin(t * (lounge.isPlaying ? 4.2 : 0.7) + i * 0.34) * 0.5 +
          Math.cos(t * (lounge.isPlaying ? 2.6 : 0.4) - i * 0.21) * 0.5;
        const amp = Math.max(
          0.08,
          centerBell * beatPulse * (0.45 + 0.55 * Math.abs(wave)),
        );
        const barHeight = amp * (height * 0.78);
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;

        const grad = ctx.createLinearGradient(x, y, x, y + barHeight);
        grad.addColorStop(0, 'rgba(196, 181, 253, 0.92)');
        grad.addColorStop(0.55, 'rgba(168, 85, 247, 0.72)');
        grad.addColorStop(1, 'rgba(245, 158, 11, 0.78)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 4);
        ctx.fill();
      }

      // Smooth harmonic ribbon curve overlay
      ctx.beginPath();
      for (let x = 0; x <= width; x += 6) {
        const ratio = x / width;
        const env = Math.sin(ratio * Math.PI);
        const y =
          height / 2 +
          Math.sin(ratio * 10 + t * (lounge.isPlaying ? 3.8 : 0.6)) *
            env *
            (lounge.isPlaying ? 24 : 5);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (lounge.isPlaying) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(performance.now());
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [lounge.isPlaying, activeTrack?.bpm, activeTrack?.id]);

  const progressPct = useMemo(() => {
    if (!activeTrack || activeTrack.durationSec <= 0) return 0;
    return Math.min(100, Math.max(0, (displaySec / activeTrack.durationSec) * 100));
  }, [displaySec, activeTrack]);

  const broadcastSync = (activeIndex: number, isPlaying: boolean, positionSec: number) => {
    channelRef.current?.postMessage({
      type: 'SYNC',
      activeIndex,
      isPlaying,
      positionSec,
      updatedAtMs: Date.now(),
    });
  };

  const handleAddAudioLink = (e: React.FormEvent, playNow = true) => {
    e.preventDefault();
    const outcome = parseUniversalAudioLink(linkInput, 'You');
    if (!outcome.ok) {
      setLinkError(outcome.error);
      return;
    }
    setLinkError(null);
    const nowMs = Date.now();
    dispatch({ type: 'ENQUEUE_TRACK', track: outcome.track, playNow, nowMs });
    setLinkInput('');
    if (playNow) {
      broadcastSync(lounge.queue.length, true, 0);
    }
  };

  const handleTogglePlay = () => {
    const nextPlaying = !lounge.isPlaying;
    dispatch({ type: 'SET_PLAYING', isPlaying: nextPlaying, nowMs: Date.now() });
    broadcastSync(lounge.activeIndex, nextPlaying, displaySec);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    dispatch({ type: 'SEND_CHAT', sender: 'You', text: trimmed, nowMs: Date.now() });
    channelRef.current?.postMessage({
      type: 'CHAT',
      sender: 'Friend (Synced Tab)',
      text: trimmed,
    });
    setChatInput('');
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(lounge.roomCode).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div data-testid="music-listening-lounge" className="space-y-5">
      <audio ref={audioElRef} className="hidden" />

      {/* Paste Audio / Telegram Link Bar */}
      <form
        onSubmit={(e) => handleAddAudioLink(e, true)}
        className="brushed-titanium rounded-3xl border border-white/12 bg-[#0B0E15]/92 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.52)] sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-white sm:text-base">
              {isFa
                ? 'اتاق شنیدن همگام (لینک تلگرام، ساندکلود یا فایل صوتی)'
                : 'Synchronized Listening Lounge'}
            </h2>
            <p className="text-xs text-slate-400">
              {isFa
                ? 'لینک کانال صوتی تلگرام (t.me/...)، ساندکلود، اسپاتیفای یا فایل MP3 را به صف مشترک اضافه کنید'
                : 'Paste a Telegram audio link (t.me/...), SoundCloud, Spotify, YouTube Music, or MP3 URL to play together'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            data-testid="lounge-room-code"
            className="titanium-btn flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-violet-400/35 px-3 text-xs font-medium text-violet-200 hover:border-violet-300/60"
          >
            {copiedCode ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-violet-300" />
            )}
            <span className="font-mono tabular-nums">{lounge.roomCode}</span>
          </button>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-violet-300/80" />
            <input
              type="text"
              value={linkInput}
              onChange={(e) => {
                setLinkInput(e.target.value);
                if (linkError) setLinkError(null);
              }}
              data-testid="lounge-url-input"
              placeholder={
                isFa
                  ? 'https://t.me/synth_sessions/904 یا لینک MP3 / SoundCloud...'
                  : 'https://t.me/synth_sessions/904, SoundCloud, Spotify, or direct .mp3...'
              }
              className="min-h-[44px] w-full rounded-2xl border border-white/12 bg-white/[0.04] py-2 pe-4 ps-10 text-sm text-white placeholder:text-slate-500 focus:border-violet-400/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            data-testid="lounge-add-play-btn"
            className="flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-violet-300/45 bg-gradient-to-r from-violet-500/32 to-amber-500/24 px-5 text-sm font-semibold text-white transition-all hover:from-violet-500/44 hover:to-amber-500/34"
          >
            <Play className="h-4 w-4 fill-current text-violet-200" />
            {isFa ? 'پخش همگام' : 'Sync & Play'}
          </button>
        </div>

        {linkError && (
          <p
            role="alert"
            data-testid="lounge-url-error"
            className="mt-2.5 text-xs font-medium text-rose-400"
          >
            {linkError}
          </p>
        )}
      </form>

      {/* Visualizer Stage + Shared Queue & Chat */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.95fr]">
        {/* Now Playing Deck & Live Canvas Waveform */}
        <section className="brushed-titanium flex flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0A0D14]/94 shadow-[0_24px_64px_rgba(0,0,0,0.62)]">
          {/* Active Track Header */}
          <div className="flex flex-wrap items-center gap-4 border-b border-white/10 p-5">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-violet-300/30 bg-gradient-to-br from-violet-950/70 to-amber-950/50">
              {activeTrack && !brokenCovers[activeTrack.id] ? (
                <img
                  src={activeTrack.coverUrl}
                  alt={activeTrack.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenCovers((prev) => ({ ...prev, [activeTrack.id]: true }))
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Disc3 className="h-8 w-8 text-violet-300" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="font-mono text-[11px] uppercase tracking-wider text-violet-300">
                {activeTrack?.platformLabel} · {activeTrack?.bpm} BPM · {activeTrack?.musicalKey}
              </div>
              <h3
                data-testid="lounge-active-title"
                className="mt-1 truncate font-display text-lg font-bold text-white sm:text-xl"
              >
                {activeTrack?.title}
              </h3>
              <p className="truncate text-xs text-slate-400">
                {activeTrack?.artist} · {isFa ? 'افزوده‌شده توسط' : 'Added by'}{' '}
                {activeTrack?.addedBy}
              </p>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Users className="h-3.5 w-3.5 text-violet-300" />
              <span className="font-mono tabular-nums">{lounge.listeners.length}</span>
            </div>
          </div>

          {/* Live Reactive Canvas Waveform Stage */}
          <div
            className="relative px-5 py-6"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 65% 85% at 50% 50%, rgba(168,85,247,0.16), rgba(245,158,11,0.06) 58%, transparent 88%)',
            }}
          >
            <canvas
              ref={canvasRef}
              data-testid="lounge-visualizer-canvas"
              className="h-[168px] w-full rounded-2xl border border-white/[0.06] bg-[#07090F]/80"
            />
          </div>

          {/* Transport Controls */}
          <div className="space-y-3 border-t border-white/10 px-5 py-4">
            <div>
              <input
                type="range"
                min={0}
                max={activeTrack?.durationSec ?? 240}
                value={Math.floor(displaySec)}
                onChange={(e) => {
                  const pos = Number(e.target.value);
                  dispatch({ type: 'SEEK', positionSec: pos, nowMs: Date.now() });
                  broadcastSync(lounge.activeIndex, lounge.isPlaying, pos);
                }}
                aria-label="Audio timeline scrub"
                className="h-1.5 w-full cursor-pointer accent-violet-400"
              />
              <div className="mt-1 flex items-center justify-between font-mono text-[11px] tabular-nums text-slate-400">
                <span>{formatDuration(displaySec)}</span>
                <span>{Math.round(progressPct)}%</span>
                <span>{formatDuration(activeTrack?.durationSec ?? 0)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: 'PREV_TRACK', nowMs: Date.now() });
                  }}
                  aria-label="Previous track"
                  className="titanium-btn flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/12 text-slate-200 hover:border-violet-400/45"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  transition={SPRINGS.tap}
                  onClick={handleTogglePlay}
                  data-testid="lounge-play-toggle"
                  aria-label={lounge.isPlaying ? 'Pause lounge' : 'Play lounge'}
                  className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl border border-violet-300/50 bg-gradient-to-br from-violet-500/35 to-amber-500/25 text-white shadow-[0_0_24px_rgba(168,85,247,0.32)]"
                >
                  {lounge.isPlaying ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="ms-0.5 h-5 w-5 fill-current" />
                  )}
                </motion.button>
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: 'NEXT_TRACK', nowMs: Date.now() });
                  }}
                  aria-label="Next track"
                  className="titanium-btn flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/12 text-slate-200 hover:border-violet-400/45"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMuted((prev) => !prev)}
                className="titanium-btn flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-white/12 px-3 text-xs font-medium text-slate-200 hover:border-violet-400/45"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-violet-300" />
                )}
                <span>{muted ? (isFa ? 'بی‌صدا' : 'Muted') : isFa ? 'صدا فعال' : 'Audio On'}</span>
              </button>
            </div>
          </div>

          {/* Live Lounge Chat Strip */}
          <div className="border-t border-white/10 bg-white/[0.015] p-4">
            <div className="mb-2.5 max-h-[120px] space-y-2 overflow-y-auto">
              {lounge.chat.map((item) => (
                <div key={item.id} className="text-xs text-slate-300">
                  <span className="font-semibold text-violet-300">{item.sender}: </span>
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendChat} className="flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                data-testid="lounge-chat-input"
                placeholder={isFa ? 'پیامی در اتاق موسیقی بنویسید...' : 'Share a note with listeners...'}
                className="min-h-[38px] min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.04] px-3 text-xs text-white placeholder:text-slate-500 focus:border-violet-400/60 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send lounge message"
                className="flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-violet-300/45 bg-violet-500/20 text-violet-200 hover:bg-violet-500/32"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </section>

        {/* Shared Interactive Queue / Playlist */}
        <aside className="brushed-titanium flex flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 shadow-[0_24px_64px_rgba(0,0,0,0.58)]">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-2">
              <ListMusic className="h-4 w-4 text-violet-300" />
              <h3 className="font-display text-sm font-semibold text-white">
                {isFa ? 'صف پخش مشترک' : 'Shared Playlist Queue'}
              </h3>
            </div>
            <span className="font-mono text-xs tabular-nums text-violet-300">
              {lounge.queue.length} {isFa ? 'قطعه' : 'tracks'}
            </span>
          </div>

          <div
            data-testid="lounge-queue-list"
            className="flex-1 divide-y divide-white/[0.07] overflow-y-auto"
          >
            {lounge.queue.map((track, idx) => {
              const isCurrent = idx === lounge.activeIndex;
              return (
                <div
                  key={track.id}
                  data-testid={`lounge-queue-item-${idx}`}
                  className={`flex items-center gap-3 px-4 py-3.5 transition-colors ${
                    isCurrent ? 'bg-violet-500/12' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'SELECT_INDEX', index: idx, nowMs: Date.now() });
                      broadcastSync(idx, true, 0);
                    }}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-start"
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-semibold tabular-nums ${
                        isCurrent
                          ? 'border border-violet-300/45 bg-violet-500/24 text-violet-200'
                          : 'border border-white/10 bg-white/[0.03] text-slate-400'
                      }`}
                    >
                      {isCurrent && lounge.isPlaying ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        `0${idx + 1}`
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-white">
                        {track.title}
                      </div>
                      <div className="truncate text-[11px] text-slate-400">
                        {track.artist} · {track.platformLabel} · {formatDuration(track.durationSec)}
                      </div>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'UPVOTE_TRACK', trackId: track.id })}
                      aria-label={`Upvote ${track.title}`}
                      className="flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 font-mono text-[11px] tabular-nums text-amber-200 hover:border-amber-400/40"
                    >
                      <ArrowUp className="h-3 w-3 text-amber-300" />
                      {track.votes}
                    </button>
                    {lounge.queue.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          dispatch({
                            type: 'REMOVE_TRACK',
                            trackId: track.id,
                            nowMs: Date.now(),
                          })
                        }
                        aria-label={`Remove ${track.title}`}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-white/[0.06] hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
