import { motion } from 'motion/react';
import { Wifi } from 'lucide-react';
import {
  DOMAIN_NAV_ITEMS,
  type EcosystemDomain,
  type VisorLanguage,
} from '../ecosystemDomains';
import { SPRINGS } from '../../../motion/transitions';

interface VisorTopNavProps {
  activeDomain: EcosystemDomain;
  language: VisorLanguage;
  onSelectDomain: (domain: EcosystemDomain) => void;
  onToggleLanguage: () => void;
}

/**
 * Top mobile-first status header (12:39 + battery/signal + quiet EN/FA toggle)
 * and horizontal text domain switcher (Video, Music, Medical, Pet, Travel)
 * with seamless domain-tinted aurora glow and subtle inactive labels.
 */
export function VisorTopNav({
  activeDomain,
  language,
  onSelectDomain,
  onToggleLanguage,
}: VisorTopNavProps) {
  const isFa = language === 'fa';

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 safe-top">
      {/* Measured top atmospheric gradient for crisp legibility with zero hard box edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#04060B]/95 via-[#04060B]/62 to-transparent"
      />

      {/* Compact mobile status bar (12:39 + subtle signal/battery + quiet EN/FA switch) */}
      <div
        dir="ltr"
        className="relative mx-auto flex max-w-5xl items-center justify-between px-5 pt-1 text-[11px] font-medium text-slate-200/85 sm:px-8"
      >
        <span className="font-mono-tabular tracking-tight">12:39</span>

        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            data-testid="visor-lang-toggle"
            onClick={onToggleLanguage}
            className="cursor-pointer text-[11px] font-medium text-slate-300/85 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
          >
            {isFa ? 'EN' : 'فا'}
          </button>
          <Wifi className="h-3.5 w-3.5 text-slate-200/80" aria-hidden="true" />
          {/* Minimal sleek battery glyph */}
          <span
            aria-hidden="true"
            className="inline-flex items-center gap-0.5"
          >
            <span className="flex h-2.5 w-5 items-center rounded-[3px] border border-slate-300/65 p-[1.5px]">
              <span className="h-full w-[78%] rounded-[1.5px] bg-slate-100/90" />
            </span>
            <span className="h-1 w-[1.5px] rounded-r-full bg-slate-300/65" />
          </span>
        </div>
      </div>

      {/* Horizontal text domain selector (Video, Music, Medical, Pet, Travel) */}
      <nav
        aria-label={isFa ? 'حوزه‌های اکوسیستم پتروس' : 'AI Petros ecosystem domains'}
        data-testid="visor-top-nav"
        className="relative mx-auto flex max-w-5xl items-center justify-center px-3 pt-1 sm:px-6 sm:pt-2"
      >
        <div
          role="tablist"
          className="pointer-events-auto flex items-center justify-center gap-3 overflow-visible px-2 py-0.5 sm:gap-9"
        >
          {DOMAIN_NAV_ITEMS.map((item) => {
            const active = item.id === activeDomain;
            const label = isFa ? item.label.fa : item.label.en;
            return (
              <motion.button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`visor-domain-${item.id}`}
                onClick={() => onSelectDomain(item.id)}
                whileTap={{ scale: 0.96 }}
                animate={{
                  scale: active ? 1.1 : 0.96,
                  opacity: active ? 1 : 0.5,
                }}
                transition={SPRINGS.snappy}
                className={`group relative flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center overflow-visible whitespace-nowrap px-1.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-300 sm:px-2.5 ${
                  isFa
                    ? 'font-sans text-[15px] font-medium tracking-normal sm:text-xl'
                    : 'font-display text-[19px] font-medium tracking-[0.04em] sm:text-[26px]'
                } ${active ? 'text-white' : 'text-slate-300/80 hover:text-white'}`}
              >
                {/* Seamless domain aurora bloom with zero rectangular clipping */}
                {active && (
                  <span
                    aria-hidden="true"
                    data-testid="visor-aurora-glow"
                    style={{ backgroundImage: item.auroraGradient }}
                    className="animate-aurora-breathe pointer-events-none absolute left-1/2 top-1/2 h-20 w-36 rounded-full blur-2xl"
                  />
                )}

                <span
                  className="relative z-10"
                  style={
                    active
                      ? {
                          textShadow: `0 0 22px ${item.accentHex}90, 0 0 8px rgba(255,255,255,0.45)`,
                        }
                      : undefined
                  }
                >
                  {label}
                </span>

                {active && (
                  <motion.span
                    layoutId="visor-domain-filament"
                    transition={SPRINGS.snappy}
                    aria-hidden="true"
                    style={{
                      background: `linear-gradient(90deg, transparent 0%, ${item.accentHex} 38%, #E5C16C 68%, transparent 100%)`,
                    }}
                    className="pointer-events-none absolute -bottom-0.5 inset-x-0 h-[1.5px] opacity-95"
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
