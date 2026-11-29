import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Compass, HeartPulse, PawPrint } from 'lucide-react';
import { SPRINGS } from '../../../motion/transitions';
import type { DomainId } from '../../isometric/startupPresets';
import { getSocialSpaceDescriptor, getSocialSpaceForDomain } from '../socialLogic';
import { SOCIAL_SPACE_ORDER } from '../socialData';
import type { SocialSpaceId } from '../types';

interface RightEdgeSocialTriggerProps {
  activeDomainId: DomainId;
  hasOpenResultPanel?: boolean;
  onOpenSocialSpace: (spaceId: SocialSpaceId) => void;
}

const SPACE_STYLES: Record<
  SocialSpaceId,
  {
    container: string;
    iconShell: string;
    title: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  'pet-social': {
    container:
      'border-[#00E5FF]/45 bg-[#061024]/92 text-white shadow-[0_18px_40px_rgba(0,180,255,0.22)] hover:border-[#FACC15]/75',
    iconShell: 'bg-gradient-to-br from-[#00E5FF] to-[#2563EB] text-[#040A18]',
    title: 'text-white',
    subtitle: 'text-[#7FE8FF]',
    icon: PawPrint,
  },
  'travel-social': {
    container:
      'border-[#D99B38]/45 bg-[#15110C]/92 text-[#F6EAD4] shadow-[0_18px_40px_rgba(0,0,0,0.5)] hover:border-[#F2D399]/75',
    iconShell: 'bg-gradient-to-br from-[#E6B862] to-[#A66E1F] text-[#140F0A]',
    title: 'text-[#FAF0DC]',
    subtitle: 'text-[#E6B862]',
    icon: Compass,
  },
  'medical-social': {
    container:
      'border-[#0D9488]/35 bg-white/95 text-[#0F2433] shadow-[0_18px_40px_rgba(15,36,51,0.18)] hover:border-[#0D9488]',
    iconShell: 'bg-gradient-to-br from-[#0D9488] to-[#0284C7] text-white',
    title: 'text-[#0F2433]',
    subtitle: 'text-[#0D9488]',
    icon: HeartPulse,
  },
};

/**
 * Refined right-edge spatial launcher strictly scoped to Pet, Travel, and Medical.
 * Returns null on AI Gamers (gameria), Music (music), and Film/Cinema (video)
 * so existing social experiences are never duplicated or altered.
 */
export const RightEdgeSocialTrigger: React.FC<RightEdgeSocialTriggerProps> = ({
  activeDomainId,
  hasOpenResultPanel = false,
  onOpenSocialSpace,
}) => {
  const activeSpaceId = getSocialSpaceForDomain(activeDomainId);
  if (!activeSpaceId) return null;

  const descriptor = getSocialSpaceDescriptor(activeSpaceId);
  const style = SPACE_STYLES[activeSpaceId];
  const Icon = style.icon;

  return (
    <motion.aside
      key={activeSpaceId}
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={SPRINGS.sheet}
      aria-label="Startup Social World Launcher"
      className={`fixed right-3 z-30 flex flex-col items-end gap-1.5 sm:right-5 ${
        hasOpenResultPanel ? 'top-[76px]' : 'top-[168px] sm:top-[76px]'
      }`}
    >
      {/* Primary Active Startup Social Pill */}
      <motion.button
        type="button"
        whileHover={{ x: -3 }}
        whileTap={{ scale: 0.96 }}
        transition={SPRINGS.snappy}
        onClick={() => onOpenSocialSpace(activeSpaceId)}
        data-testid="right-edge-social-trigger"
        data-social-space={activeSpaceId}
        className={`group flex items-center gap-2.5 rounded-full border p-2 pr-3.5 text-left transition-colors sm:p-2 sm:pr-4 ${style.container}`}
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-sm ${style.iconShell}`}
        >
          <Icon className="h-4 w-4" />
        </span>

        <span className="hidden sm:block">
          <span className={`block text-xs font-semibold leading-tight ${style.title}`}>
            {descriptor.triggerLabel}
          </span>
          <span className={`mt-0.5 block text-[10px] font-medium tracking-wide ${style.subtitle}`}>
            {descriptor.triggerSubLabel}
          </span>
        </span>

        <ArrowUpRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${style.subtitle}`}
        />
      </motion.button>

      {/* Quiet 3-World Direct Capsule (Strictly Pet, Travel, Medical ONLY) */}
      <div
        className="flex items-center gap-1 rounded-full border border-white/12 bg-[#0D1118]/90 p-1 shadow-[0_12px_28px_rgba(0,0,0,0.45)]"
        role="group"
        aria-label="Quick switch between Pet, Travel, and Medical Social"
      >
        {SOCIAL_SPACE_ORDER.map((spaceId) => {
          const item = SPACE_STYLES[spaceId];
          const ItemIcon = item.icon;
          const isCurrent = spaceId === activeSpaceId;
          return (
            <button
              key={spaceId}
              type="button"
              onClick={() => onOpenSocialSpace(spaceId)}
              title={`Open ${getSocialSpaceDescriptor(spaceId).title}`}
              aria-label={`Open ${getSocialSpaceDescriptor(spaceId).title}`}
              data-testid={`edge-quick-${spaceId}`}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                isCurrent
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ItemIcon className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>
    </motion.aside>
  );
};
