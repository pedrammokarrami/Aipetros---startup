import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import {
  computeLiveSiteProgress,
  type BuildDepartmentNode,
  type DepartmentId,
  type VisorLanguage,
} from '../visorTopology';
import { SPRINGS } from '../../../motion/transitions';

interface OrganicBuildClusterProps {
  departments: BuildDepartmentNode[];
  language: VisorLanguage;
  onCycleDepartment: (deptId: DepartmentId) => void;
}

/**
 * Integrated Build Room & Live Site organic constellation floating at the lower depth
 * of the Mediterranean visor. Dissolves rigid Live/Build toggles into touch-sensitive
 * glowing department points linked by an artistic luminous pulse thread to the '79%' script.
 */
export function OrganicBuildCluster({
  departments,
  language,
  onCycleDepartment,
}: OrganicBuildClusterProps) {
  const isFa = language === 'fa';
  const [activeDeptId, setActiveDeptId] = useState<DepartmentId | null>(null);

  const livePercent = computeLiveSiteProgress(departments);
  const activeDept =
    departments.find((d) => d.id === activeDeptId) ?? null;

  return (
    <section
      aria-label={isFa ? 'خوشه ارگانیک اتاق ساخت و پیشرفت زنده' : 'Integrated Build Room and Live Site progress'}
      data-testid="visor-build-cluster"
      className="pointer-events-none fixed inset-x-0 bottom-[74px] z-20 flex flex-col items-center px-4 sm:bottom-[84px]"
    >
      {/* Ethereal unboxed whisper when a department point is touched */}
      <AnimatePresence>
        {activeDept && (
          <motion.div
            key={activeDept.id}
            data-testid="visor-dept-whisper"
            initial={{ opacity: 0, y: 10, filter: 'blur(5px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 6, filter: 'blur(4px)' }}
            transition={SPRINGS.snappy}
            className="visor-liquid-ribbon pointer-events-auto mb-2.5 flex max-w-[330px] items-center justify-between gap-4 rounded-[22px_6px_22px_6px] px-4 py-2.5"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className="font-medium"
                  style={{ color: activeDept.glowHex }}
                >
                  {isFa ? activeDept.label.fa : activeDept.label.en}
                </span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="font-mono-tabular text-slate-200">
                  {activeDept.progress}%
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-300/90">
                {isFa ? activeDept.activeMilestone.fa : activeDept.activeMilestone.en}
              </p>
            </div>
            <button
              type="button"
              data-testid={`visor-dept-advance-${activeDept.id}`}
              onClick={() => onCycleDepartment(activeDept.id)}
              className="flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 text-xs font-medium text-amber-200 transition hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isFa ? 'ارتقا' : 'Pulse'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Organic Constellation of Department Points + Luminous Pulse Thread -> '79%' Script */}
      <div
        dir="ltr"
        className="pointer-events-auto relative flex items-center gap-2 sm:gap-5"
      >
        {/* 5 Touch-Sensitive Almost-Invisible Department Points (3 primary triad + 2 orbiting) */}
        <div className="relative h-[62px] w-[144px] sm:h-[68px] sm:w-[164px]">
          {/* Subtle organic silk web linking the 5 department points */}
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            <path
              d="M 18 44 Q 34 26 50 24 Q 68 30 82 48 Q 74 66 68 76 Q 50 82 34 78 Q 24 62 18 44"
              fill="none"
              stroke="rgba(229, 193, 108, 0.16)"
              strokeWidth="0.8"
            />
          </svg>

          {departments.map((dept) => {
            const isSelected = dept.id === activeDeptId;
            const isPrimary = dept.tier === 'primary';
            const deptName = isFa ? dept.label.fa : dept.label.en;
            return (
              <button
                key={dept.id}
                type="button"
                data-testid={`visor-dept-node-${dept.id}`}
                aria-label={`${deptName} (${dept.progress}%)`}
                aria-pressed={isSelected}
                onClick={() =>
                  setActiveDeptId((prev) => (prev === dept.id ? null : dept.id))
                }
                style={{
                  left: `${dept.clusterPos.x}%`,
                  top: `${dept.clusterPos.y}%`,
                }}
                className="group absolute flex min-h-[44px] min-w-[44px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-amber-200"
              >
                {/* Harmonious aura halo blooming on touch/hover */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute rounded-full transition-all duration-300 ${
                    isSelected
                      ? 'h-9 w-9 opacity-85 blur-md'
                      : 'h-6 w-6 opacity-25 blur-sm group-hover:h-8 group-hover:w-8 group-hover:opacity-75'
                  }`}
                  style={{ backgroundColor: dept.glowHex }}
                />

                {/* Almost-invisible luminous silk orb core */}
                <span
                  className={`relative rounded-full transition-all duration-300 ${
                    isSelected
                      ? 'h-3 w-3 scale-125'
                      : isPrimary
                        ? 'h-2.5 w-2.5 opacity-65 group-hover:scale-125 group-hover:opacity-100'
                        : 'h-1.5 w-1.5 opacity-40 group-hover:scale-125 group-hover:opacity-95'
                  }`}
                  style={{
                    backgroundColor: isSelected ? '#FFFFFF' : dept.glowHex,
                    boxShadow: `0 0 ${isSelected ? '18px' : '10px'} ${dept.glowHex}`,
                  }}
                />

                {/* Whisper label appears gently on hover/active */}
                <span
                  className={`pointer-events-none absolute -top-2.5 whitespace-nowrap text-[10px] tracking-wide transition-opacity duration-200 ${
                    isSelected
                      ? 'opacity-100'
                      : 'opacity-0 group-hover:opacity-90'
                  }`}
                  style={{
                    color: dept.glowHex,
                    textShadow: '0 2px 10px rgba(0,0,0,0.95)',
                  }}
                >
                  {deptName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Faint Artistic Pulse Thread Connecting Cluster to Live Site '79%' Script */}
        <svg
          viewBox="0 0 88 32"
          aria-hidden="true"
          className="h-8 w-16 shrink-0 overflow-visible sm:w-24"
        >
          <defs>
            <linearGradient id="visor-build-thread" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.25" />
              <stop offset="50%" stopColor="#34D399" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#E5C16C" stopOpacity="0.88" />
            </linearGradient>
          </defs>
          <path
            d="M 2 18 C 24 6, 56 26, 86 14"
            fill="none"
            stroke="url(#visor-build-thread)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeOpacity="0.55"
          />
          <path
            d="M 2 18 C 24 6, 56 26, 86 14"
            fill="none"
            stroke="#FFF4D4"
            strokeWidth="1.4"
            strokeDasharray="4 16"
            strokeLinecap="round"
            className="animate-route-shimmer"
          />
        </svg>

        {/* Flowing Script Live Site Completion ('79%') */}
        <div className="flex flex-col items-start">
          <span
            data-testid="visor-live-progress"
            className="font-visor-script font-mono-tabular text-[38px] font-medium leading-none tracking-tight text-amber-100 sm:text-[48px]"
            style={{
              textShadow:
                '0 0 26px rgba(229,193,108,0.48), 0 2px 14px rgba(0,0,0,0.9)',
            }}
          >
            {livePercent}%
          </span>
          <span className="mt-0.5 text-[10px] tracking-[0.22em] text-slate-300/75 uppercase">
            {isFa ? 'پیشرفت زنده' : 'Live Site'}
          </span>
        </div>
      </div>
    </section>
  );
}
