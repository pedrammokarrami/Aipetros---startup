import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Camera,
  Compass,
  Film,
  MapPin,
  Play,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { resolveLocalizedText, type Language } from '../../../types/api';
import { FILMING_LOCATIONS, type FilmingLocationPin } from '../data/cinemaCatalog';
import { SPRINGS } from '../../../motion/transitions';

interface FilmingLocationMapProps {
  language: Language;
  onWatchScene: (url: string, title: string) => void;
}

type MoodFilter = 'all' | 'epic' | 'nocturnal' | 'high-tension' | 'contemplative';

const MOOD_LABELS: Record<MoodFilter, { en: string; fa: string }> = {
  all: { en: 'All Moods', fa: 'همه فضاها' },
  epic: { en: 'Epic Scale', fa: 'حماسی' },
  nocturnal: { en: 'Nocturnal', fa: 'شبانه' },
  'high-tension': { en: 'High Tension', fa: 'پرتعلیق' },
  contemplative: { en: 'Contemplative', fa: 'تامل‌برانگیز' },
};

const LOCATION_STREAMS: Record<string, string> = {
  'loc-iceland': 'https://vimeo.com/76979871',
  'loc-jordan': 'https://t.me/petros_cinema_vault/428',
  'loc-tokyo': 'https://t.me/noir_frames_club/194',
  'loc-como': 'https://vimeo.com/76979871',
};

/**
 * Interactive dark obsidian Filming Location Map & Scene Explorer HUD.
 * Equivalent to AIGameria's tactical map HUD, tailored for real-world cinema locations.
 */
export function FilmingLocationMap({ language, onWatchScene }: FilmingLocationMapProps) {
  const isFa = String(language).toLowerCase().startsWith('fa');
  const [mood, setMood] = useState<MoodFilter>('all');
  const [zoom, setZoom] = useState<number>(1);
  const [selectedId, setSelectedId] = useState<string>(FILMING_LOCATIONS[1].id);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const visiblePins = useMemo(() => {
    if (mood === 'all') return FILMING_LOCATIONS;
    return FILMING_LOCATIONS.filter((pin) => pin.mood === mood);
  }, [mood]);

  const activePin: FilmingLocationPin = useMemo(() => {
    return (
      visiblePins.find((p) => p.id === selectedId) ??
      visiblePins[0] ??
      FILMING_LOCATIONS[0]
    );
  }, [visiblePins, selectedId]);

  const connectionArcs = useMemo(() => {
    const seen = new Set<string>();
    const pairs: Array<{ from: FilmingLocationPin; to: FilmingLocationPin; key: string }> = [];
    for (const pin of visiblePins) {
      for (const targetId of pin.connectedTo) {
        const target = visiblePins.find((candidate) => candidate.id === targetId);
        if (!target) continue;
        const pairKey = [pin.id, target.id].sort().join('--');
        if (seen.has(pairKey)) continue;
        seen.add(pairKey);
        pairs.push({ from: pin, to: target, key: pairKey });
      }
    }
    return pairs;
  }, [visiblePins]);

  return (
    <div
      data-testid="cinema-location-map"
      className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.95fr]"
    >
      {/* Interactive World Location Map HUD */}
      <section className="brushed-titanium relative flex flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 shadow-[0_24px_64px_rgba(0,0,0,0.62)]">
        {/* Top Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-white sm:text-base">
              {isFa ? 'نقشه لوکیشن‌های فیلم‌برداری' : 'Filming Location Atlas'}
            </h2>
            <p className="text-xs text-slate-400">
              {isFa
                ? 'روی هر نقطه کلیک کنید تا مشخصات لنز، نور و پشت‌صحنه نمایش داده شود'
                : 'Select any filming pin for camera specs, lighting windows, and behind-the-scenes trivia'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(2))))}
              aria-label={isFa ? 'بزرگ‌نمایی کمتر' : 'Zoom out'}
              className="titanium-btn flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/12 text-slate-200 hover:border-amber-400/45"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="min-w-[44px] text-center font-mono text-xs tabular-nums text-amber-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(2))))}
              aria-label={isFa ? 'بزرگ‌نمایی بیشتر' : 'Zoom in'}
              className="titanium-btn flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/12 text-slate-200 hover:border-amber-400/45"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mood Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.06] bg-white/[0.015] px-4 py-2.5 sm:px-5">
          {(Object.keys(MOOD_LABELS) as MoodFilter[]).map((key) => {
            const active = mood === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setMood(key)}
                data-testid={`location-mood-${key}`}
                className={`min-h-[34px] cursor-pointer rounded-xl px-3 text-xs font-medium transition-colors ${
                  active
                    ? 'border border-amber-400/45 bg-amber-500/18 text-amber-100'
                    : 'border border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
                }`}
              >
                {isFa ? MOOD_LABELS[key].fa : MOOD_LABELS[key].en}
              </button>
            );
          })}
        </div>

        {/* Spatial Obsidian Map Canvas */}
        <div
          dir="ltr"
          className="relative h-[320px] w-full overflow-hidden bg-[#07090F] sm:h-[380px]"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 68% 60% at 52% 46%, rgba(245,158,11,0.11), rgba(225,29,72,0.05) 52%, transparent 82%)',
          }}
        >
          <motion.div
            animate={{ scale: zoom }}
            transition={SPRINGS.layout}
            className="relative h-full w-full origin-center"
          >
            {/* World Graticule & Minimalist Continents Vector */}
            <svg
              viewBox="0 0 100 66"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {/* Latitude / Longitude Hairlines */}
              {[14, 28, 42, 54].map((y) => (
                <line
                  key={`lat-${y}`}
                  x1="0"
                  y1={y}
                  x2="100"
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="0.18"
                />
              ))}
              {[16, 33, 50, 67, 84].map((x) => (
                <line
                  key={`lon-${x}`}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2="66"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="0.18"
                />
              ))}

              {/* Stylized World Landmass Silhouettes */}
              <g fill="rgba(148,163,184,0.12)" stroke="rgba(245,158,11,0.18)" strokeWidth="0.22">
                {/* North & Central America */}
                <path d="M6,14 L22,12 L27,18 L24,28 L17,33 L13,28 L8,23 Z" />
                {/* South America */}
                <path d="M22,36 L30,39 L33,48 L28,60 L23,55 L21,44 Z" />
                {/* Europe + Iceland */}
                <path d="M40,14 L44,13 L45,17 L41,17 Z" />
                <path d="M44,18 L57,15 L60,24 L54,28 L46,27 L43,23 Z" />
                {/* Africa & Middle East */}
                <path d="M45,30 L57,30 L62,36 L58,52 L50,55 L44,44 Z" />
                {/* Asia */}
                <path d="M58,15 L84,16 L88,26 L82,36 L72,38 L63,34 L60,25 Z" />
                {/* Japan & Archipelago */}
                <path d="M81,27 L84,26 L85,32 L82,34 Z" />
                {/* Australia */}
                <path d="M77,45 L88,45 L90,54 L80,55 L76,50 Z" />
              </g>

              {/* Flight-Path Connecting Arcs */}
              {connectionArcs.map(({ from, to, key }) => {
                const x1 = from.mapPos.x;
                const y1 = (from.mapPos.y / 100) * 66;
                const x2 = to.mapPos.x;
                const y2 = (to.mapPos.y / 100) * 66;
                const cx = (x1 + x2) / 2;
                const cy = Math.min(y1, y2) - 8;
                const isHighlighted =
                  activePin.id === from.id || activePin.id === to.id;
                return (
                  <path
                    key={key}
                    d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                    fill="none"
                    stroke={
                      isHighlighted
                        ? 'rgba(251,191,36,0.68)'
                        : 'rgba(251,191,36,0.22)'
                    }
                    strokeWidth={isHighlighted ? '0.42' : '0.24'}
                    strokeDasharray="1.2 1.2"
                  />
                );
              })}
            </svg>

            {/* Interactive Location Pins */}
            {visiblePins.map((pin) => {
              const selected = pin.id === activePin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  data-testid={`location-pin-${pin.id}`}
                  onClick={() => setSelectedId(pin.id)}
                  style={{
                    left: `${pin.mapPos.x}%`,
                    top: `${pin.mapPos.y}%`,
                  }}
                  aria-label={`${resolveLocalizedText(pin.city, language)} — ${resolveLocalizedText(pin.filmTitle, language)}`}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all ${
                      selected
                        ? 'scale-110 border-amber-300 bg-gradient-to-br from-amber-400/35 to-rose-500/35 text-amber-200 shadow-[0_0_24px_rgba(245,158,11,0.55)]'
                        : 'border-white/25 bg-[#0D121D]/90 text-slate-300 hover:border-amber-300/60 hover:text-amber-200'
                    }`}
                  >
                    <MapPin className="h-4 w-4" />
                  </span>
                  <span
                    className={`mt-1 block whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide transition-colors ${
                      selected
                        ? 'bg-[#090C12]/95 text-amber-300'
                        : 'bg-[#090C12]/80 text-slate-300 group-hover:text-white'
                    }`}
                  >
                    {pin.code}
                  </span>
                </button>
              );
            })}
          </motion.div>

          {/* Bottom Coordinate Strip */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-[#07090D] via-[#07090D]/80 to-transparent px-4 py-3 text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5 font-mono tabular-nums text-amber-300">
              <Compass className="h-3.5 w-3.5" />
              {activePin.coordinates}
            </span>
            <span className="truncate text-slate-400">
              {resolveLocalizedText(activePin.city, language)} ·{' '}
              {resolveLocalizedText(activePin.country, language)}
            </span>
          </div>
        </div>

        {/* Quick Location Index Row */}
        <div className="grid grid-cols-2 gap-2 border-t border-white/10 p-3 sm:grid-cols-4">
          {visiblePins.map((pin) => {
            const active = pin.id === activePin.id;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => setSelectedId(pin.id)}
                className={`min-w-0 cursor-pointer rounded-xl border px-3 py-2 text-start transition-colors ${
                  active
                    ? 'border-amber-400/45 bg-amber-500/14 text-white'
                    : 'border-white/8 bg-white/[0.02] text-slate-300 hover:border-white/18 hover:bg-white/[0.05]'
                }`}
              >
                <div className="font-mono text-[10px] text-amber-300/90">{pin.code}</div>
                <div className="truncate text-xs font-semibold">
                  {resolveLocalizedText(pin.city, language)}
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  {resolveLocalizedText(pin.country, language)}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Location Dossier & Behind-the-Scenes Trivia */}
      <motion.aside
        key={activePin.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRINGS.layout}
        data-testid="location-detail-card"
        className="brushed-titanium flex flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 shadow-[0_24px_64px_rgba(0,0,0,0.62)]"
      >
        <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-amber-950/60 via-[#0E131D] to-rose-950/50">
          {!brokenImages[activePin.id] && (
            <img
              src={activePin.imageUrl}
              alt={resolveLocalizedText(activePin.sceneTitle, language)}
              referrerPolicy="no-referrer"
              onError={() =>
                setBrokenImages((prev) => ({ ...prev, [activePin.id]: true }))
              }
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E15] via-[#0B0E15]/35 to-transparent" />
          <div className="absolute inset-x-4 bottom-3">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              {activePin.code} · {resolveLocalizedText(activePin.country, language)}
            </div>
            <h3 className="font-display text-lg font-semibold text-white">
              {resolveLocalizedText(activePin.city, language)}
            </h3>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-4 p-5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
              <Film className="h-3.5 w-3.5 shrink-0" />
              <span>{resolveLocalizedText(activePin.filmTitle, language)}</span>
            </div>
            <p className="mt-1 text-sm font-semibold text-white">
              {resolveLocalizedText(activePin.sceneTitle, language)}
            </p>
          </div>

          {/* Technical Cinematography Specs */}
          <dl className="grid grid-cols-1 gap-3 border-y border-white/10 py-3.5 text-xs sm:grid-cols-2">
            <div>
              <dt className="flex items-center gap-1.5 text-slate-400">
                <Camera className="h-3.5 w-3.5 text-amber-300" />
                {isFa ? 'دوربین و لنز' : 'Camera & Lens'}
              </dt>
              <dd className="mt-1 font-mono text-slate-100">{activePin.cameraSpec}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-slate-400">
                <Sun className="h-3.5 w-3.5 text-amber-300" />
                {isFa ? 'پنجره نوری' : 'Lighting Window'}
              </dt>
              <dd className="mt-1 text-slate-100">
                {resolveLocalizedText(activePin.lightingWindow, language)}
              </dd>
            </div>
          </dl>

          {/* Behind-the-Scenes Trivia */}
          <div className="flex-1">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {isFa ? 'نکته پشت‌صحنه' : 'Behind-the-Scenes Trivia'}
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
              {resolveLocalizedText(activePin.trivia, language)}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onWatchScene(
                LOCATION_STREAMS[activePin.id] ?? 'https://t.me/petros_cinema_vault/428',
                `${resolveLocalizedText(activePin.filmTitle, language)} — ${resolveLocalizedText(activePin.sceneTitle, language)}`,
              )
            }
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-300/45 bg-gradient-to-r from-amber-500/28 to-rose-600/26 px-4 text-sm font-semibold text-white transition-all hover:from-amber-500/38 hover:to-rose-600/36"
          >
            <Play className="h-4 w-4 fill-current text-amber-300" />
            {isFa ? 'تماشای سکانس در واچ‌پارتی' : 'Watch Scene in Watch Party'}
          </button>
        </div>
      </motion.aside>
    </div>
  );
}
