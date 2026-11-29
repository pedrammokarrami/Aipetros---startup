import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AudioWaveform,
  Disc3,
  Headphones,
  ListPlus,
  Play,
  Radio,
  Search,
  Send,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { resolveLocalizedText, type Language } from '../../types/api';
import { WorldLanguagePicker } from '../../components/WorldLanguagePicker';
import {
  MUSIC_CATALOG,
  SOCIAL_MUSIC_LINKS,
  type MusicBreakdownTrack,
} from './data/musicCatalog';
import type { AudioSourcePlatform, LoungeTrackItem } from './utils/audioLinkParser';
import { ListeningLoungeStage } from './components/ListeningLoungeStage';
import { SPRINGS } from '../../motion/transitions';

interface MusicHubScreenProps {
  language: Language;
  onSetLanguage: (language: Language) => void;
}

type MusicTab = 'coach' | 'finder' | 'lounge';
type MusicPlatformFilter = 'all' | 'telegram' | 'soundcloud' | 'youtube-music';
type StemKey = 'drums' | 'bass' | 'synth' | 'vocals';

interface CoachMessage {
  id: string;
  role: 'user' | 'coach';
  text: string;
}

const VINYL_FALLBACK = '/src/assets/images/music_vinyl_lounge_1795792227134.jpg';

/**
 * AI Petros Music — Music Discovery, Beat & Stem Breakdowns, AI Audio Coach,
 * Social Track & Link Finder, and Synchronized Listening Lounge.
 */
export function MusicHubScreen({ language, onSetLanguage }: MusicHubScreenProps) {
  const isFa = String(language).toLowerCase().startsWith('fa');

  const [activeTab, setActiveTab] = useState<MusicTab>('coach');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrackId, setSelectedTrackId] = useState<string>(MUSIC_CATALOG[0].id);
  const [platformFilter, setPlatformFilter] = useState<MusicPlatformFilter>('all');
  const [soloStem, setSoloStem] = useState<StemKey | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [incomingLoungeTrack, setIncomingLoungeTrack] = useState<{
    track: LoungeTrackItem;
    playNow: boolean;
    nonce: number;
  } | null>(null);

  // Live AI Audio Coach chat
  const [coachInput, setCoachInput] = useState('');
  const [coachBusy, setCoachBusy] = useState(false);
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([
    {
      id: 'init-music-1',
      role: 'coach',
      text: isFa
        ? 'سلام! من مربی صوتی پتروس هستم. درباره ساختار بیت، میکس لاین‌ها، انتخاب آکورد یا کشف قطعات هم‌حس بپرسید.'
        : 'Welcome to AI Petros Music. Ask about drum swing, synth sound design, chord voicings, or late-night track recommendations.',
    },
  ]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return MUSIC_CATALOG;
    return MUSIC_CATALOG.filter((track) => {
      const title = resolveLocalizedText(track.title, language).toLowerCase();
      return (
        title.includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.genre.toLowerCase().includes(q) ||
        track.musicalKey.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, language]);

  const activeTrack: MusicBreakdownTrack = useMemo(() => {
    return (
      filteredTracks.find((t) => t.id === selectedTrackId) ??
      filteredTracks[0] ??
      MUSIC_CATALOG[0]
    );
  }, [filteredTracks, selectedTrackId]);

  const filteredSocialLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SOCIAL_MUSIC_LINKS.filter((item) => {
      if (platformFilter !== 'all' && item.platform !== platformFilter) {
        return false;
      }
      if (!q) return true;
      const title = resolveLocalizedText(item.title, language).toLowerCase();
      return (
        title.includes(q) ||
        item.artist.toLowerCase().includes(q) ||
        item.channelHandle.toLowerCase().includes(q)
      );
    });
  }, [platformFilter, searchQuery, language]);

  const sendTrackToLounge = (track: LoungeTrackItem, playNow: boolean) => {
    setIncomingLoungeTrack({ track, playNow, nonce: Date.now() });
    setActiveTab('lounge');
  };

  const handleAskAudioCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = coachInput.trim();
    if (!trimmed || coachBusy) return;

    const userMsg: CoachMessage = {
      id: `mu-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setCoachMessages((prev) => [...prev, userMsg]);
    setCoachInput('');
    setCoachBusy(true);

    const trackTitle = resolveLocalizedText(activeTrack.title, language);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          targetLang: language,
          systemPrompt: `You are AI Petros Audio Coach, a mastering engineer and electronic producer. Active track: "${trackTitle}" by ${activeTrack.artist} (${activeTrack.bpm} BPM, ${activeTrack.musicalKey}). Give concise, practical insights about beat production, mixing, stems, or mood-matched tracks in the user's language (${language}).`,
          history: coachMessages.slice(-4).map((m) => ({
            role: m.role === 'user' ? 'user' : 'model',
            text: m.text,
          })),
        }),
      });
      const data = (await res.json()) as { reply?: string };
      const replyText =
        data.reply?.trim() ||
        (isFa
          ? `در «${trackTitle}» (${activeTrack.bpm} BPM)، جداسازی ساب‌بیس با سایدچین ملایم فضای میکس را باز نگه می‌دارد.`
          : `In "${trackTitle}" (${activeTrack.bpm} BPM, ${activeTrack.musicalKey}), subtle sidechain ducking on the sub leaves crisp transient headroom.`);
      setCoachMessages((prev) => [
        ...prev,
        { id: `mc-${Date.now()}`, role: 'coach', text: replyText },
      ]);
    } catch {
      setCoachMessages((prev) => [
        ...prev,
        {
          id: `mc-${Date.now()}`,
          role: 'coach',
          text: isFa
            ? `برای «${trackTitle}»، تنظیم پیش‌تاخیر ریورب و فیلتر پایین‌گذر روی سینت بهترین حس شبانه را می‌دهد.`
            : `For "${trackTitle}", pair a warm low-pass filter sweep with 14ms reverb pre-delay to keep the groove tight.`,
        },
      ]);
    } finally {
      setCoachBusy(false);
    }
  };

  const tabItems: Array<{
    id: MusicTab;
    en: string;
    enShort: string;
    fa: string;
    icon: typeof Headphones;
  }> = [
    { id: 'coach', en: 'Audio Coach & Breakdown', enShort: 'Coach', fa: 'تحلیل', icon: Sliders },
    { id: 'finder', en: 'Track Finder', enShort: 'Finder', fa: 'کشف', icon: Disc3 },
    { id: 'lounge', en: 'Listening Lounge', enShort: 'Lounge', fa: 'اتاق شنیدن', icon: AudioWaveform },
  ];

  const quickCoachPrompts = isFa
    ? [
        'ساختار ریتم و ساب‌بیس این قطعه را تحلیل کن',
        'چطور این فضای آنالوگ را در میکس بسازم؟',
        '۳ قطعه شبانه مشابه برای تمرکز پیشنهاد بده',
      ]
    : [
        'Break down the groove & sidechain bass',
        'How to recreate this warm analog synth tone',
        'Suggest 3 nocturnal tracks with this BPM',
      ];

  const stemLabels: Record<StemKey, { en: string; fa: string; color: string }> = {
    drums: { en: 'Drums & Groove', fa: 'درام و ریتم', color: 'from-violet-400 to-purple-500' },
    bass: { en: 'Sub & Bassline', fa: 'ساب و بیس', color: 'from-purple-400 to-amber-400' },
    synth: { en: 'Synth & Keys', fa: 'سینت و کیبورد', color: 'from-amber-400 to-violet-400' },
    vocals: { en: 'Vocals & Texture', fa: 'آواز و بافت', color: 'from-violet-300 to-amber-300' },
  };

  const platformNames: Record<AudioSourcePlatform, string> = {
    telegram: 'Telegram Audio',
    'direct-audio': 'Direct Stream',
    soundcloud: 'SoundCloud',
    spotify: 'Spotify',
    'youtube-music': 'YouTube Music',
    'apple-music': 'Apple Music',
  };

  return (
    <div
      data-testid="music-hub-screen"
      className="min-h-screen w-full bg-[#07090D] obsidian-grid pb-16 text-slate-100"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 64% 38% at 50% 0%, rgba(168,85,247,0.14), rgba(245,158,11,0.05) 48%, transparent 78%)',
      }}
    >
      {/* Header matching AIGameria's dark obsidian glass language */}
      <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#07090D]/88 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-violet-300/35 bg-gradient-to-br from-violet-500/28 via-purple-600/14 to-amber-500/20 shadow-[0_0_24px_rgba(168,85,247,0.2)]">
              <Headphones className="h-5 w-5 text-violet-300" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-bold tracking-tight text-white sm:text-lg">
                {isFa ? 'موزیک پتروس' : 'AI Petros Music'}
              </h1>
              <p className="truncate text-xs text-slate-400">
                {isFa
                  ? 'تحلیل بیت و تنظیم، کشف لینک‌های صوتی و اتاق شنیدن همگام'
                  : 'Production breakdowns, social track finder & synchronized listening lounge'}
              </p>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-end gap-2.5 sm:flex-initial">
            <div className="relative w-full max-w-[230px] sm:w-[220px]">
              <Search className="pointer-events-none absolute top-1/2 start-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="music-search-input"
                placeholder={isFa ? 'جستجوی قطعه، BPM یا هنرمند...' : 'Search tracks, BPM, or artists...'}
                className="min-h-[40px] w-full rounded-xl border border-white/12 bg-white/[0.04] py-1.5 pe-3 ps-9 text-xs text-white placeholder:text-slate-500 focus:border-violet-400/60 focus:outline-none"
              />
            </div>
            <WorldLanguagePicker language={language} onSelectLanguage={onSetLanguage} />
          </div>
        </div>

        {/* Sub-vertical Segmented Navigation */}
        <div className="mx-auto max-w-7xl px-4 pb-3 sm:px-6">
          <div
            role="tablist"
            aria-label={isFa ? 'بخش‌های موزیک' : 'Music sections'}
            className="grid w-full grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-[#0C1018]/90 p-1 sm:inline-flex sm:w-auto sm:gap-1.5"
          >
            {tabItems.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`music-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition-colors sm:px-3.5 ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="music-subtab-pill"
                      transition={SPRINGS.snappy}
                      className="absolute inset-0 rounded-xl border border-violet-300/42 bg-gradient-to-b from-violet-500/26 to-amber-500/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                      active ? 'text-violet-300' : 'text-slate-400'
                    }`}
                  />
                  <span className="relative z-10 sm:hidden">
                    {isFa ? tab.fa : tab.enShort}
                  </span>
                  <span className="relative z-10 hidden sm:inline">
                    {isFa ? tab.fa : tab.en}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {/* 1. MUSIC DISCOVERY, BEAT BREAKDOWN & AI AUDIO COACH */}
        {activeTab === 'coach' && (
          <div className="space-y-6">
            {/* Curated Track Selector */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {filteredTracks.map((track) => {
                const selected = track.id === activeTrack.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    data-testid={`music-track-card-${track.id}`}
                    onClick={() => {
                      setSelectedTrackId(track.id);
                      setSoloStem(null);
                    }}
                    className={`group flex min-w-0 cursor-pointer items-center gap-3.5 rounded-2xl border p-3 text-start transition-all ${
                      selected
                        ? 'border-violet-300/50 bg-gradient-to-br from-violet-500/18 to-amber-500/10 shadow-[0_12px_32px_rgba(168,85,247,0.16)]'
                        : 'border-white/10 bg-[#0B0E15]/88 hover:border-white/20 hover:bg-[#0F131D]'
                    }`}
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-violet-950/70 to-amber-950/50">
                      {!brokenImages[track.id] && (
                        <img
                          src={track.coverUrl}
                          alt={resolveLocalizedText(track.title, language)}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [track.id]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-violet-300">
                        {track.code} · {track.bpm} BPM · {track.musicalKey}
                      </div>
                      <div className="mt-0.5 truncate font-display text-sm font-semibold text-white">
                        {resolveLocalizedText(track.title, language)}
                      </div>
                      <div className="truncate text-xs text-slate-400">{track.artist}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Dominant Breakdown Workspace + Live AI Audio Coach */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.95fr]">
              <section className="brushed-titanium overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 shadow-[0_24px_64px_rgba(0,0,0,0.62)]">
                {/* Studio Hero Header */}
                <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-violet-950/60 via-[#0C1018] to-amber-950/45 sm:aspect-[21/9]">
                  {!brokenImages[`studio-${activeTrack.id}`] && (
                    <img
                      src={activeTrack.studioImageUrl}
                      alt={resolveLocalizedText(activeTrack.title, language)}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [`studio-${activeTrack.id}`]: true,
                        }))
                      }
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E15] via-[#0B0E15]/45 to-transparent" />
                  <div className="absolute inset-x-5 bottom-4 flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-violet-300">
                        {activeTrack.artist} · {activeTrack.bpm} BPM · {activeTrack.musicalKey}
                      </div>
                      <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
                        {resolveLocalizedText(activeTrack.title, language)}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        sendTrackToLounge(
                          {
                            id: activeTrack.id,
                            title: resolveLocalizedText(activeTrack.title, language),
                            artist: activeTrack.artist,
                            platform: 'telegram',
                            platformLabel: 'Telegram Audio',
                            originalUrl: activeTrack.sampleUrl,
                            durationSec: activeTrack.durationSec,
                            bpm: activeTrack.bpm,
                            musicalKey: activeTrack.musicalKey,
                            votes: 5,
                            addedBy: 'You',
                            synthRootHz: activeTrack.synthRootHz,
                            coverUrl: activeTrack.coverUrl,
                          },
                          true,
                        )
                      }
                      className="flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-2xl border border-violet-300/50 bg-[#0B0E15]/88 px-4 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/24"
                    >
                      <Play className="h-3.5 w-3.5 fill-current text-violet-300" />
                      {isFa ? 'پخش در اتاق شنیدن' : 'Play in Listening Lounge'}
                    </button>
                  </div>
                </div>

                <div className="space-y-6 p-5 sm:p-6">
                  <p className="text-sm leading-relaxed text-slate-300">
                    {resolveLocalizedText(activeTrack.story, language)}
                  </p>

                  {/* 4-Stem Interactive Mix Energy Breakdown */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-violet-300">
                        {isFa ? 'تفکیک لایه‌های تنظیم (کلیک برای سولو)' : '4-Stem Mix Balance (Click to Solo)'}
                      </h3>
                      {soloStem && (
                        <button
                          type="button"
                          onClick={() => setSoloStem(null)}
                          className="cursor-pointer font-mono text-[11px] text-amber-300 hover:text-amber-200"
                        >
                          {isFa ? 'پخش همه لایه‌ها' : 'Reset All Stems'}
                        </button>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {(Object.keys(stemLabels) as StemKey[]).map((stemKey) => {
                        const value = activeTrack.stems[stemKey];
                        const isDimmed = soloStem !== null && soloStem !== stemKey;
                        const isSoloed = soloStem === stemKey;
                        return (
                          <button
                            key={stemKey}
                            type="button"
                            onClick={() =>
                              setSoloStem((prev) => (prev === stemKey ? null : stemKey))
                            }
                            className={`cursor-pointer rounded-2xl border p-3.5 text-start transition-all ${
                              isSoloed
                                ? 'border-violet-300/50 bg-violet-500/14'
                                : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                            } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-white">
                                {isFa ? stemLabels[stemKey].fa : stemLabels[stemKey].en}
                              </span>
                              <span className="font-mono tabular-nums text-violet-200">
                                {value}%
                              </span>
                            </div>
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                              <div
                                className={`h-full rounded-full bg-gradient-to-r ${stemLabels[stemKey].color}`}
                                style={{ width: `${value}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section-by-Section Production Breakdown */}
                  <div>
                    <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-amber-300">
                      {isFa ? 'جدول زمانی تولید و تنظیم' : 'Section Production Timeline'}
                    </h3>
                    <div className="mt-3 divide-y divide-white/[0.08] rounded-2xl border border-white/10 bg-white/[0.02]">
                      {activeTrack.sections.map((sec) => (
                        <div key={sec.id} className="p-4">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-2.5">
                              <span className="font-mono text-xs font-semibold tabular-nums text-violet-300">
                                {sec.timecode}
                              </span>
                              <span className="text-sm font-semibold text-white">
                                {resolveLocalizedText(sec.title, language)}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-amber-300/90">
                              {sec.technique}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                            {resolveLocalizedText(sec.productionNote, language)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Artist Studio Insight */}
                  <div className="rounded-2xl border border-violet-300/20 bg-violet-500/[0.06] p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      {isFa ? 'نکته میکس و هنرمند' : 'Artist & Mastering Insight'}
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-200">
                      {resolveLocalizedText(activeTrack.artistInsight, language)}
                    </p>
                  </div>
                </div>
              </section>

              {/* Live AI Audio Coach Panel */}
              <aside className="brushed-titanium flex h-[500px] flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 shadow-[0_24px_64px_rgba(0,0,0,0.6)] lg:sticky lg:top-[146px] lg:h-[580px] lg:self-start">
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">
                      {isFa ? 'مربی صوتی هوشمند' : 'AI Audio Coach'}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {isFa
                        ? 'تحلیل ریتم، طراحی صدا، میکس و پیشنهاد قطعه'
                        : 'Ask about beat design, harmonic mixing, or mood-based tracks'}
                    </p>
                  </div>
                  <Radio className="h-4 w-4 text-violet-300" />
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {coachMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl border px-4 py-3 text-xs leading-relaxed ${
                        msg.role === 'user'
                          ? 'ms-6 border-violet-400/35 bg-violet-500/14 text-violet-50'
                          : 'me-6 border-white/10 bg-white/[0.03] text-slate-200'
                      }`}
                    >
                      {msg.text}
                    </div>
                  ))}
                  {coachMessages.length === 1 && !coachBusy && (
                    <div className="space-y-2 pt-2">
                      <div className="text-[11px] font-medium text-slate-400">
                        {isFa ? 'پرسش‌های پیشنهادی' : 'Suggested prompts'}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {quickCoachPrompts.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => setCoachInput(prompt)}
                            className="cursor-pointer rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-start text-xs text-slate-300 transition-colors hover:border-violet-400/40 hover:bg-violet-500/10 hover:text-violet-100"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {coachBusy && (
                    <div className="me-6 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-slate-400">
                      {isFa ? 'در حال بررسی ساختار صوتی...' : 'Analyzing harmonic layers...'}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleAskAudioCoach}
                  className="flex items-center gap-2 border-t border-white/10 p-3.5"
                >
                  <input
                    type="text"
                    value={coachInput}
                    onChange={(e) => setCoachInput(e.target.value)}
                    data-testid="music-coach-input"
                    placeholder={
                      isFa
                        ? 'درباره میکس، ریتم یا قطعات مشابه بپرسید...'
                        : 'Ask about drum swing, synth patch, or similar tracks...'
                    }
                    className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-400/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={coachBusy}
                    data-testid="music-coach-send"
                    aria-label={isFa ? 'ارسال سوال' : 'Send question'}
                    className="flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-violet-300/45 bg-violet-500/22 text-violet-200 transition-colors hover:bg-violet-500/34 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </aside>
            </div>
          </div>
        )}

        {/* 2. SOCIAL TRACK & LINK FINDER */}
        {activeTab === 'finder' && (
          <div data-testid="music-track-finder" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {isFa ? 'کشف قطعات و لینک‌های اجتماعی' : 'Social Track & Link Finder'}
                </h2>
                <p className="text-xs text-slate-400">
                  {isFa
                    ? 'ریمیکس‌ها، سشن‌های زنده و کانال‌های صوتی تلگرام — مستقیم به صف اتاق شنیدن بفرستید'
                    : 'Discover trending remixes and Telegram audio drops—launch or queue directly in the Listening Lounge'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'telegram', 'soundcloud', 'youtube-music'] as MusicPlatformFilter[]).map(
                  (platform) => {
                    const active = platformFilter === platform;
                    return (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => setPlatformFilter(platform)}
                        className={`min-h-[36px] cursor-pointer rounded-xl px-3 text-xs font-semibold transition-colors ${
                          active
                            ? 'border border-violet-300/45 bg-violet-500/20 text-violet-100'
                            : 'border border-white/10 bg-white/[0.02] text-slate-400 hover:text-white'
                        }`}
                      >
                        {platform === 'all'
                          ? isFa
                            ? 'همه کانال‌ها'
                            : 'All Channels'
                          : platformNames[platform]}
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredSocialLinks.map((item) => {
                const loungeItem: LoungeTrackItem = {
                  id: item.id,
                  title: resolveLocalizedText(item.title, language),
                  artist: item.artist,
                  platform: item.platform,
                  platformLabel: platformNames[item.platform],
                  originalUrl: item.url,
                  durationSec: item.durationSec,
                  bpm: item.bpm,
                  musicalKey: item.musicalKey,
                  votes: 2,
                  addedBy: 'You',
                  synthRootHz: item.synthRootHz,
                  coverUrl: VINYL_FALLBACK,
                };

                return (
                  <article
                    key={item.id}
                    className="brushed-titanium flex flex-col justify-between gap-4 rounded-3xl border border-white/12 bg-[#0B0E15]/92 p-5 transition-colors hover:border-violet-300/35"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-violet-300">
                        <span>
                          {platformNames[item.platform]} · {item.channelHandle}
                        </span>
                        <span className="tabular-nums text-amber-300">
                          {item.bpm} BPM · {item.musicalKey}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-base font-semibold text-white">
                        {resolveLocalizedText(item.title, language)}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">{item.artist}</p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {resolveLocalizedText(item.note, language)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => sendTrackToLounge(loungeItem, true)}
                        className="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-violet-300/45 bg-violet-500/20 px-4 text-xs font-semibold text-violet-100 transition-colors hover:bg-violet-500/32"
                      >
                        <Play className="h-3.5 w-3.5 fill-current text-violet-300" />
                        {isFa ? 'پخش در اتاق شنیدن' : 'Play in Lounge'}
                      </button>
                      <button
                        type="button"
                        onClick={() => sendTrackToLounge(loungeItem, false)}
                        className="titanium-btn flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-white/12 px-3.5 text-xs font-semibold text-slate-200 hover:border-violet-400/45"
                      >
                        <ListPlus className="h-3.5 w-3.5 text-amber-300" />
                        {isFa ? 'افزودن به صف' : 'Queue'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. SYNCHRONIZED LISTENING LOUNGE */}
        {activeTab === 'lounge' && (
          <ListeningLoungeStage
            language={language}
            incomingTrack={incomingLoungeTrack}
          />
        )}
      </main>
    </div>
  );
}
