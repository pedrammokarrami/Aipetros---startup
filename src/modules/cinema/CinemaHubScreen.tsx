import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Clapperboard,
  Compass,
  Film,
  MessageSquare,
  Play,
  Radio,
  Search,
  Send,
  Sparkles,
  Tv,
  Video,
} from 'lucide-react';
import { resolveLocalizedText, type Language } from '../../types/api';
import { WorldLanguagePicker } from '../../components/WorldLanguagePicker';
import {
  CINEMA_FILMS,
  SOCIAL_CINEMA_CLIPS,
  type CinemaFilmItem,
  type SocialClipItem,
} from './data/cinemaCatalog';
import { WatchPartyStage } from './components/WatchPartyStage';
import { FilmingLocationMap } from './components/FilmingLocationMap';
import { SPRINGS } from '../../motion/transitions';

interface CinemaHubScreenProps {
  language: Language;
  onSetLanguage: (language: Language) => void;
}

type CinemaTab = 'guide' | 'clips' | 'party' | 'map';
type ClipPlatformFilter = 'all' | 'telegram' | 'youtube' | 'vimeo' | 'reels';

interface GuideChatMessage {
  id: string;
  role: 'user' | 'guide';
  text: string;
}

/**
 * AI Petros Cinema — Movies, Scene Breakdowns, Social Clip Discovery,
 * Universal Link Watch Party, and Real-World Filming Location Atlas.
 */
export function CinemaHubScreen({ language, onSetLanguage }: CinemaHubScreenProps) {
  const isFa = String(language).toLowerCase().startsWith('fa');

  const [activeTab, setActiveTab] = useState<CinemaTab>('guide');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilmId, setSelectedFilmId] = useState<string>(CINEMA_FILMS[0].id);
  const [clipPlatform, setClipPlatform] = useState<ClipPlatformFilter>('all');
  const [partyLaunch, setPartyLaunch] = useState<{ url?: string; title?: string }>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // AI Film Guide live chat state
  const [guideInput, setGuideInput] = useState('');
  const [guideBusy, setGuideBusy] = useState(false);
  const [guideMessages, setGuideMessages] = useState<GuideChatMessage[]>([
    {
      id: 'init-cinema-1',
      role: 'guide',
      text: isFa
        ? 'سلام! من راهنمای سینمایی پتروس هستم. درباره تحلیل سکانس، رازهای کارگردان، فیلم‌برداری یا پیشنهاد فیلم بپرسید.'
        : 'Welcome to AI Petros Cinema. Ask about scene blocking, cinematography, hidden Easter eggs, or mood-based film picks.',
    },
  ]);

  const filteredFilms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CINEMA_FILMS;
    return CINEMA_FILMS.filter((film) => {
      const title = resolveLocalizedText(film.title, language).toLowerCase();
      return (
        title.includes(q) ||
        film.director.toLowerCase().includes(q) ||
        film.genre.toLowerCase().includes(q) ||
        film.mood.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, language]);

  const activeFilm: CinemaFilmItem = useMemo(() => {
    return (
      filteredFilms.find((f) => f.id === selectedFilmId) ??
      filteredFilms[0] ??
      CINEMA_FILMS[0]
    );
  }, [filteredFilms, selectedFilmId]);

  const filteredClips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SOCIAL_CINEMA_CLIPS.filter((clip) => {
      if (clipPlatform !== 'all' && clip.sourcePlatform !== clipPlatform) {
        return false;
      }
      if (!q) return true;
      const title = resolveLocalizedText(clip.title, language).toLowerCase();
      return (
        title.includes(q) ||
        clip.filmRef.toLowerCase().includes(q) ||
        clip.channelHandle.toLowerCase().includes(q)
      );
    });
  }, [clipPlatform, searchQuery, language]);

  const launchWatchParty = (url: string, title: string) => {
    setPartyLaunch({ url, title });
    setActiveTab('party');
  };

  const handleAskFilmGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guideInput.trim();
    if (!trimmed || guideBusy) return;

    const userMsg: GuideChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setGuideMessages((prev) => [...prev, userMsg]);
    setGuideInput('');
    setGuideBusy(true);

    const filmTitle = resolveLocalizedText(activeFilm.title, language);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          targetLang: language,
          systemPrompt: `You are AI Petros Cinema Guide, an expert film critic and director of photography. Active film context: "${filmTitle}" directed by ${activeFilm.director} (${activeFilm.year}). Give concise, high-insight answers about cinematography, Easter eggs, pacing, or recommendations in the user's language (${language}).`,
          history: guideMessages.slice(-4).map((m) => ({
            role: m.role === 'user' ? 'user' : 'model',
            text: m.text,
          })),
        }),
      });
      const data = (await res.json()) as { reply?: string };
      const replyText =
        data.reply?.trim() ||
        (isFa
          ? `در «${filmTitle}»، ترکیب نورپردازی عملی و کادربندی واید باعث می‌شود مقیاس صحنه بدون اغراق جلوه کند.`
          : `In "${filmTitle}", practical backlighting paired with wide negative space keeps the scale tactile and grounded.`);
      setGuideMessages((prev) => [
        ...prev,
        { id: `g-${Date.now()}`, role: 'guide', text: replyText },
      ]);
    } catch {
      setGuideMessages((prev) => [
        ...prev,
        {
          id: `g-${Date.now()}`,
          role: 'guide',
          text: isFa
            ? `در تحلیل «${filmTitle}» به ریتم تدوین و کنتراست نوری سکانس کلیدی دقت کنید.`
            : `For "${filmTitle}", study how practical backlighting and deliberate sound drops anchor each dramatic reveal.`,
        },
      ]);
    } finally {
      setGuideBusy(false);
    }
  };

  const tabItems: Array<{
    id: CinemaTab;
    en: string;
    enShort: string;
    fa: string;
    icon: typeof Film;
  }> = [
    { id: 'guide', en: 'AI Film Guide', enShort: 'Guide', fa: 'راهنما', icon: Film },
    { id: 'clips', en: 'Clip Finder', enShort: 'Clips', fa: 'کلیپ‌ها', icon: Video },
    { id: 'party', en: 'Watch Party', enShort: 'Party', fa: 'واچ‌پارتی', icon: Tv },
    { id: 'map', en: 'Location Map', enShort: 'Map', fa: 'نقشه', icon: Compass },
  ];

  const quickGuidePrompts = isFa
    ? [
        'تکنیک فیلم‌برداری و نورپردازی این فیلم چیست؟',
        'نکات پنهان کارگردان را توضیح بده',
        '۳ فیلم مشابه با همین فضا پیشنهاد بده',
      ]
    : [
        'Explain the cinematography & lens choices',
        'Reveal hidden director Easter eggs',
        'Recommend 3 films with this exact mood',
      ];

  const platformLabels: Record<SocialClipItem['sourcePlatform'], string> = {
    telegram: 'Telegram',
    youtube: 'YouTube',
    vimeo: 'Vimeo',
    reels: 'Reels / X',
  };

  return (
    <div
      data-testid="cinema-hub-screen"
      className="min-h-screen w-full bg-[#07090D] obsidian-grid pb-16 text-slate-100"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 64% 38% at 50% 0%, rgba(245,158,11,0.12), rgba(225,29,72,0.05) 48%, transparent 78%)',
      }}
    >
      {/* Header matching AIGameria's dark obsidian glass language */}
      <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#07090D]/88 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-300/35 bg-gradient-to-br from-amber-500/24 via-amber-600/12 to-rose-600/22 shadow-[0_0_24px_rgba(245,158,11,0.18)]">
              <Clapperboard className="h-5 w-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-bold tracking-tight text-white sm:text-lg">
                {isFa ? 'سینما پتروس' : 'AI Petros Cinema'}
              </h1>
              <p className="truncate text-xs text-slate-400">
                {isFa
                  ? 'کشف فیلم، تحلیل صحنه، واچ‌پارتی همگام و نقشه لوکیشن'
                  : 'Scene breakdowns, social clip finder, synced Watch Party & filming atlas'}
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
                data-testid="cinema-search-input"
                placeholder={isFa ? 'جستجوی فیلم یا کلیپ...' : 'Search films or clips...'}
                className="min-h-[40px] w-full rounded-xl border border-white/12 bg-white/[0.04] py-1.5 pe-3 ps-9 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
            <WorldLanguagePicker language={language} onSelectLanguage={onSetLanguage} />
          </div>
        </div>

        {/* Sub-vertical Segmented Navigation */}
        <div className="mx-auto max-w-7xl px-4 pb-3 sm:px-6">
          <div
            role="tablist"
            aria-label={isFa ? 'بخش‌های سینما' : 'Cinema sections'}
            className="grid w-full grid-cols-4 gap-1 rounded-2xl border border-white/10 bg-[#0C1018]/90 p-1 sm:inline-flex sm:w-auto sm:gap-1.5"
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
                  data-testid={`cinema-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-xs font-semibold transition-colors sm:px-3.5 ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cinema-subtab-pill"
                      transition={SPRINGS.snappy}
                      className="absolute inset-0 rounded-xl border border-amber-300/40 bg-gradient-to-b from-amber-500/24 to-rose-600/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                      active ? 'text-amber-300' : 'text-slate-400'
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
        {/* 1. AI FILM GUIDE & SCENE BREAKDOWNS */}
        {activeTab === 'guide' && (
          <div className="space-y-6">
            {/* Curated Film Strip */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {filteredFilms.map((film) => {
                const selected = film.id === activeFilm.id;
                return (
                  <button
                    key={film.id}
                    type="button"
                    data-testid={`cinema-film-card-${film.id}`}
                    onClick={() => setSelectedFilmId(film.id)}
                    className={`group flex min-w-0 cursor-pointer items-center gap-3.5 rounded-2xl border p-3 text-start transition-all ${
                      selected
                        ? 'border-amber-300/50 bg-gradient-to-br from-amber-500/16 to-rose-600/10 shadow-[0_12px_32px_rgba(245,158,11,0.14)]'
                        : 'border-white/10 bg-[#0B0E15]/88 hover:border-white/20 hover:bg-[#0F131D]'
                    }`}
                  >
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-amber-950/60 to-rose-950/60">
                      {!brokenImages[film.id] && (
                        <img
                          src={film.imageUrl}
                          alt={resolveLocalizedText(film.title, language)}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [film.id]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300/90">
                        {film.code} · {film.year} · {film.runtimeMin}m
                      </div>
                      <div className="mt-0.5 truncate font-display text-sm font-semibold text-white">
                        {resolveLocalizedText(film.title, language)}
                      </div>
                      <div className="truncate text-xs text-slate-400">{film.director}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Dominant Workspace: Scene Breakdown & Easter Eggs + AI Film Guide Chat */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.95fr]">
              <section className="brushed-titanium overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 shadow-[0_24px_64px_rgba(0,0,0,0.62)]">
                {/* Hero Cinema Frame */}
                <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-amber-950/50 via-[#0C1018] to-rose-950/45">
                  {!brokenImages[`hero-${activeFilm.id}`] && (
                    <img
                      src={activeFilm.imageUrl}
                      alt={resolveLocalizedText(activeFilm.title, language)}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [`hero-${activeFilm.id}`]: true,
                        }))
                      }
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E15] via-[#0B0E15]/40 to-transparent" />
                  <div className="absolute inset-x-5 bottom-4 flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-amber-300">
                        {activeFilm.director} · {activeFilm.year} · {activeFilm.runtimeMin} min
                      </div>
                      <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
                        {resolveLocalizedText(activeFilm.title, language)}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        launchWatchParty(
                          activeFilm.sampleStreamUrl,
                          resolveLocalizedText(activeFilm.title, language),
                        )
                      }
                      className="flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-2xl border border-amber-300/50 bg-[#0B0E15]/88 px-4 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/22"
                    >
                      <Play className="h-3.5 w-3.5 fill-current text-amber-300" />
                      {isFa ? 'باز کردن در واچ‌پارتی' : 'Open in Watch Party'}
                    </button>
                  </div>
                </div>

                <div className="space-y-6 p-5 sm:p-6">
                  <p className="text-sm leading-relaxed text-slate-300">
                    {resolveLocalizedText(activeFilm.synopsis, language)}
                  </p>

                  {/* Scene-by-Scene Breakdown */}
                  <div>
                    <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-amber-300">
                      {isFa ? 'تحلیل سکانس‌به‌سکانس' : 'Scene-by-Scene Breakdown'}
                    </h3>
                    <div className="mt-3 divide-y divide-white/[0.08] rounded-2xl border border-white/10 bg-white/[0.02]">
                      {activeFilm.sceneCues.map((cue) => (
                        <div key={cue.id} className="p-4">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-2.5">
                              <span className="font-mono text-xs font-semibold tabular-nums text-amber-300">
                                {cue.timecode}
                              </span>
                              <span className="text-sm font-semibold text-white">
                                {resolveLocalizedText(cue.title, language)}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-slate-400">
                              {cue.craftNote}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                            {resolveLocalizedText(cue.detail, language)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Director Easter Eggs & Discussion */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                      <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        {isFa ? 'نکات پنهان کارگردان' : 'Director Easter Eggs'}
                      </h4>
                      <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
                        {activeFilm.easterEggs.map((egg, idx) => (
                          <li key={idx} className="flex gap-2">
                            <span className="font-mono text-amber-300/90">0{idx + 1}</span>
                            <span>{resolveLocalizedText(egg, language)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                      <div>
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-300">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {isFa ? 'بحث داغ سینمایی' : 'Trending Discussion'}
                        </h4>
                        <p className="mt-2.5 text-sm font-medium leading-relaxed text-white">
                          {resolveLocalizedText(activeFilm.discussionTopic, language)}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                        <span className="font-mono tabular-nums">
                          {activeFilm.discussionReplies} {isFa ? 'دیدگاه' : 'replies'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setGuideInput(
                              resolveLocalizedText(activeFilm.discussionTopic, language),
                            )
                          }
                          className="cursor-pointer font-semibold text-amber-300 hover:text-amber-200"
                        >
                          {isFa ? 'پرسش از راهنمای هوش مصنوعی' : 'Ask AI Film Guide'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* AI Film Guide Conversational Panel */}
              <aside className="brushed-titanium flex h-[500px] flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 shadow-[0_24px_64px_rgba(0,0,0,0.6)] lg:sticky lg:top-[146px] lg:h-[580px] lg:self-start">
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">
                      {isFa ? 'راهنمای هوشمند سینما' : 'AI Film Guide'}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {isFa
                        ? 'پاسخ زنده درباره کارگردانی، نور و پیشنهاد فیلم'
                        : 'Live insights on cinematography, Easter eggs & curated picks'}
                    </p>
                  </div>
                  <Radio className="h-4 w-4 text-amber-300" />
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {guideMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl border px-4 py-3 text-xs leading-relaxed ${
                        msg.role === 'user'
                          ? 'ms-6 border-amber-400/35 bg-amber-500/14 text-amber-50'
                          : 'me-6 border-white/10 bg-white/[0.03] text-slate-200'
                      }`}
                    >
                      {msg.text}
                    </div>
                  ))}
                  {guideMessages.length === 1 && !guideBusy && (
                    <div className="space-y-2 pt-2">
                      <div className="text-[11px] font-medium text-slate-400">
                        {isFa ? 'پرسش‌های پیشنهادی' : 'Suggested prompts'}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {quickGuidePrompts.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => setGuideInput(prompt)}
                            className="cursor-pointer rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-start text-xs text-slate-300 transition-colors hover:border-amber-400/40 hover:bg-amber-500/10 hover:text-amber-100"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {guideBusy && (
                    <div className="me-6 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-slate-400">
                      {isFa ? 'در حال تحلیل صحنه...' : 'Analyzing film craft...'}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleAskFilmGuide}
                  className="flex items-center gap-2 border-t border-white/10 p-3.5"
                >
                  <input
                    type="text"
                    value={guideInput}
                    onChange={(e) => setGuideInput(e.target.value)}
                    data-testid="cinema-guide-input"
                    placeholder={
                      isFa
                        ? 'درباره این سکانس یا فیلم مشابه بپرسید...'
                        : 'Ask about this scene, lens choice, or similar films...'
                    }
                    className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={guideBusy}
                    data-testid="cinema-guide-send"
                    aria-label={isFa ? 'ارسال سوال' : 'Send question'}
                    className="flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-amber-300/45 bg-amber-500/22 text-amber-200 transition-colors hover:bg-amber-500/35 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </aside>
            </div>
          </div>
        )}

        {/* 2. SOCIAL MEDIA VIDEO & CLIP FINDER */}
        {activeTab === 'clips' && (
          <div data-testid="cinema-clip-finder" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {isFa ? 'کشف کلیپ‌ها و لینک‌های سینمایی' : 'Social Media Video & Clip Finder'}
                </h2>
                <p className="text-xs text-slate-400">
                  {isFa
                    ? 'کلیپ‌های پربازدید، تریلرها و لینک‌های اشتراکی تلگرام و یوتیوب — با یک کلیک وارد واچ‌پارتی شوید'
                    : 'Find viral scene breakdowns, trailers, and Telegram cinema links—launch any clip directly into Watch Party'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'telegram', 'youtube', 'vimeo', 'reels'] as ClipPlatformFilter[]).map(
                  (platform) => {
                    const active = clipPlatform === platform;
                    return (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => setClipPlatform(platform)}
                        className={`min-h-[36px] cursor-pointer rounded-xl px-3 text-xs font-semibold transition-colors ${
                          active
                            ? 'border border-amber-300/45 bg-amber-500/18 text-amber-100'
                            : 'border border-white/10 bg-white/[0.02] text-slate-400 hover:text-white'
                        }`}
                      >
                        {platform === 'all'
                          ? isFa
                            ? 'همه منابع'
                            : 'All Sources'
                          : platformLabels[platform]}
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredClips.map((clip) => (
                <article
                  key={clip.id}
                  className="brushed-titanium flex flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 transition-colors hover:border-amber-300/35"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-amber-950/55 to-rose-950/45">
                    {!brokenImages[clip.id] && (
                      <img
                        src={clip.thumbnailUrl}
                        alt={resolveLocalizedText(clip.title, language)}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [clip.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E15] via-transparent to-transparent" />
                    <div className="absolute inset-x-4 bottom-3 flex items-center justify-between font-mono text-[11px] text-amber-200">
                      <span>
                        {platformLabels[clip.sourcePlatform]} · {clip.channelHandle}
                      </span>
                      <span className="tabular-nums">{clip.durationLabel}</span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div>
                      <div className="text-xs font-medium text-amber-300/90">
                        {clip.filmRef}
                      </div>
                      <h3 className="mt-1 font-display text-base font-semibold text-white">
                        {resolveLocalizedText(clip.title, language)}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {resolveLocalizedText(clip.note, language)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        launchWatchParty(
                          clip.url,
                          resolveLocalizedText(clip.title, language),
                        )
                      }
                      className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-300/40 bg-amber-500/16 px-4 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-500/28"
                    >
                      <Play className="h-3.5 w-3.5 fill-current text-amber-300" />
                      {isFa ? 'پخش گروهی در واچ‌پارتی' : 'Launch in Watch Party'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* 3. UNIVERSAL LINK STREAM & WATCH PARTY */}
        {activeTab === 'party' && (
          <WatchPartyStage
            language={language}
            initialUrl={partyLaunch.url}
            initialTitle={partyLaunch.title}
          />
        )}

        {/* 4. FILMING LOCATION MAP & SCENE EXPLORER */}
        {activeTab === 'map' && (
          <FilmingLocationMap
            language={language}
            onWatchScene={(url, title) => launchWatchParty(url, title)}
          />
        )}
      </main>
    </div>
  );
}
