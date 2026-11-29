import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Clapperboard,
  Compass,
  ExternalLink,
  Gamepad2,
  Headphones,
  HeartPulse,
  Layers,
  PawPrint,
  Search,
  Wrench,
} from 'lucide-react';
import { resolveLocalizedText, type Language } from '../../types/api';
import { WorldLanguagePicker } from '../../components/WorldLanguagePicker';
import {
  STARTUPS_REGISTRY,
  computeStartupOverallProgress,
  type BuildRoomTaskMap,
  type StartupId,
} from './data/startupsRegistry';
import { SPRINGS } from '../../motion/transitions';

interface StartupsHubScreenProps {
  language: Language;
  tasksByStartup: BuildRoomTaskMap;
  onSetLanguage: (language: Language) => void;
  onOpenLive: (startupId: StartupId) => void;
  onOpenBuildRoom: (startupId: StartupId) => void;
}

const STARTUP_ICONS: Record<StartupId, typeof Gamepad2> = {
  gaming: Gamepad2,
  cinema: Clapperboard,
  music: Headphones,
  medical: HeartPulse,
  pet: PawPrint,
  travel: Compass,
};

/**
 * Unified AI Petros Startups Hub showcasing all 6 ecosystem startups
 * (AIGameria, AI Petros Video, AI Petros Music, AI Petros Medical,
 * AI Petros Pet, AI Petros Travel) with Live Site / Preview and 5-Room Build Room actions.
 */
export function StartupsHubScreen({
  language,
  tasksByStartup,
  onSetLanguage,
  onOpenLive,
  onOpenBuildRoom,
}: StartupsHubScreenProps) {
  const isFa = String(language).toLowerCase().startsWith('fa');
  const [query, setQuery] = useState('');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredStartups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STARTUPS_REGISTRY;
    return STARTUPS_REGISTRY.filter((s) => {
      const name = resolveLocalizedText(s.name, language).toLowerCase();
      const tagline = resolveLocalizedText(s.tagline, language).toLowerCase();
      const category = resolveLocalizedText(s.category, language).toLowerCase();
      return name.includes(q) || tagline.includes(q) || category.includes(q) || s.id.includes(q);
    });
  }, [query, language]);

  return (
    <div
      data-testid="startups-hub-screen"
      className="min-h-screen w-full bg-[#07090D] obsidian-grid pb-16 text-slate-100"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 68% 36% at 50% 0%, rgba(56,189,248,0.12), rgba(16,185,129,0.05) 48%, transparent 78%)',
      }}
    >
      <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#07090D]/88 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sky-300/35 bg-gradient-to-br from-sky-500/24 via-emerald-500/14 to-indigo-500/20 shadow-[0_0_24px_rgba(56,189,248,0.18)]">
              <Layers className="h-5 w-5 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-bold tracking-tight text-white sm:text-lg">
                {isFa ? 'هاب استارتاپ‌های AI Petros' : 'AI Petros Startups Hub'}
              </h1>
              <p className="truncate text-xs text-slate-400">
                {isFa
                  ? '۶ محصول هوشمند فعال همراه با پیش‌نمایش زنده و اتاق ساخت ۵ دپارتمانه'
                  : '6 active AI startups — jump into any Live Preview or 5-department Build Room'}
              </p>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-end gap-2.5 sm:flex-initial">
            <div className="relative w-full max-w-[240px] sm:w-[230px]">
              <Search className="pointer-events-none absolute top-1/2 start-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                data-testid="startups-hub-search"
                placeholder={isFa ? 'جستجوی استارتاپ...' : 'Filter startups...'}
                className="min-h-[40px] w-full rounded-xl border border-white/12 bg-white/[0.04] py-1.5 pe-3 ps-9 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
              />
            </div>
            <WorldLanguagePicker language={language} onSelectLanguage={onSetLanguage} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-white sm:text-xl">
              {isFa ? 'منظومه استارتاپ‌های هوشمند' : 'Active Venture Portfolio'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isFa
                ? 'هر استارتاپ دارای تجربه زنده اختصاصی و اتاق ساخت مجزا (برنامه‌ریزی، توسعه، طراحی، رشد، QA) است.'
                : 'Each startup features a dedicated live interactive product and an isolated 5-room Build Workspace (Planner, Dev, Design, Growth, QA).'}
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-400">
            {filteredStartups.length} / {STARTUPS_REGISTRY.length}{' '}
            {isFa ? 'استارتاپ' : 'startups'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredStartups.map((startup) => {
            const Icon = STARTUP_ICONS[startup.id];
            const tasks = tasksByStartup[startup.id] ?? startup.tasks;
            const overallPct = computeStartupOverallProgress(tasks);
            const activeCount = tasks.filter((t) => t.status === 'in-progress').length;

            return (
              <motion.article
                key={startup.id}
                layout
                transition={SPRINGS.layout}
                data-testid={`startup-hub-card-${startup.id}`}
                className="brushed-titanium group flex flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 shadow-[0_24px_64px_rgba(0,0,0,0.58)] transition-colors hover:border-white/24"
              >
                {/* Custom Domain-Themed Backdrop */}
                <div className="relative aspect-video w-full overflow-hidden bg-[#0A0E17]">
                  {!brokenImages[startup.id] && (
                    <img
                      src={startup.backdropUrl}
                      alt={resolveLocalizedText(startup.name, language)}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [startup.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E15] via-[#0B0E15]/40 to-transparent" />

                  <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/16 bg-[#090C12]/88 backdrop-blur-md">
                        <Icon className={`h-4 w-4 ${startup.activeIconClass}`} />
                      </div>
                      <div className="min-w-0">
                        <div className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${startup.badgeClass}`}>
                          {resolveLocalizedText(startup.statusLabel, language)} ·{' '}
                          {resolveLocalizedText(startup.category, language)}
                        </div>
                        <h3 className="truncate font-display text-base font-bold text-white">
                          {resolveLocalizedText(startup.name, language)}
                        </h3>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Body & Build Progress */}
                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-3.5">
                    <p className="text-xs leading-relaxed text-slate-300">
                      {resolveLocalizedText(startup.tagline, language)}
                    </p>

                    <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">
                          {isFa ? 'پیشرفت ۵ دپارتمان' : '5-Room Build Progress'}
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-white">
                          {overallPct}% · {tasks.length} {isFa ? 'تسک' : 'tasks'}
                          {activeCount > 0 ? ` (${activeCount} active)` : ''}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${overallPct}%`,
                            backgroundColor: startup.accentHex,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Side-by-Side Actions: Live Site / Preview & Build Room */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      data-testid={`hub-live-btn-${startup.id}`}
                      onClick={() => onOpenLive(startup.id)}
                      className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold text-white transition-all ${startup.buttonGradientClass}`}
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {isFa ? 'پیش‌نمایش زنده' : 'Live Preview'}
                      </span>
                    </button>
                    <button
                      type="button"
                      data-testid={`hub-build-btn-${startup.id}`}
                      onClick={() => onOpenBuildRoom(startup.id)}
                      className="titanium-btn flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-white/14 px-3 text-xs font-semibold text-slate-100 transition-colors hover:border-white/28 hover:text-white"
                    >
                      <Wrench className={`h-3.5 w-3.5 shrink-0 ${startup.activeIconClass}`} />
                      <span className="truncate">
                        {isFa ? 'اتاق ساخت' : 'Build Room'}
                      </span>
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
