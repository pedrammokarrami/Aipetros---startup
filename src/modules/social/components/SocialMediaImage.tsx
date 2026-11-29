import React, { useState } from 'react';
import { HeartPulse, PawPrint, Plane } from 'lucide-react';
import petPlaydateImg from '../../../assets/images/pet_social_park_playdate_1795864412641.jpg';
import travelCoastImg from '../../../assets/images/travel_social_coastal_route_1795864413322.jpg';
import medicalRitualImg from '../../../assets/images/medical_social_wellness_ritual_1795864413249.jpg';
import petStageImg from '../../../assets/images/pet_sonic_club_stage_1795866641354.jpg';
import travelStageImg from '../../../assets/images/travel_expedition_atlas_stage_1795866642889.jpg';
import medicalStageImg from '../../../assets/images/medical_smart_hospital_atrium_1795866643482.jpg';
import type { SocialMediaKey, SocialSpaceId } from '../types';

export const WORLD_STAGE_ARTWORK: Record<SocialSpaceId, { src: string; alt: string }> = {
  'pet-social': {
    src: petStageImg,
    alt: 'Twilight coastal architectural running park with luminous electric blue and gold pathways',
  },
  'travel-social': {
    src: travelStageImg,
    alt: 'Ancient Mediterranean sandstone cliff archway at dusk with warm lantern light and brass compass',
  },
  'medical-social': {
    src: medicalStageImg,
    alt: 'Futuristic bright white architectural smart hospital atrium bathed in natural daylight',
  },
};

const MEDIA_MAP: Record<SocialMediaKey, { src: string; label: string; accent: string }> = {
  'pet-playdate': {
    src: petPlaydateImg,
    label: 'Pet Social Community Moment',
    accent: '#00E5FF',
  },
  'travel-coast': {
    src: travelCoastImg,
    label: 'Travel Social Coastal Route',
    accent: '#D99B38',
  },
  'medical-ritual': {
    src: medicalRitualImg,
    label: 'Medical Social Wellness Ritual',
    accent: '#0D9488',
  },
};

interface SocialMediaImageProps {
  mediaKey: SocialMediaKey;
  alt: string;
  surfaceMode?: 'dark' | 'light';
}

export const SocialMediaImage: React.FC<SocialMediaImageProps> = ({
  mediaKey,
  alt,
  surfaceMode = 'dark',
}) => {
  const [failed, setFailed] = useState(false);
  const entry = MEDIA_MAP[mediaKey];

  const FallbackIcon =
    mediaKey === 'pet-playdate'
      ? PawPrint
      : mediaKey === 'travel-coast'
        ? Plane
        : HeartPulse;

  const borderClass =
    surfaceMode === 'light'
      ? 'border-[#DCE8EF] bg-[#F1F6FA]'
      : 'border-white/10 bg-black/30';

  if (failed || !entry) {
    return (
      <div
        className={`mt-4 flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-2xl border px-6 text-center ${borderClass}`}
      >
        <FallbackIcon className="h-6 w-6" style={{ color: entry?.accent ?? '#94a3b8' }} />
        <p className="text-sm font-medium opacity-75">{entry?.label ?? alt}</p>
      </div>
    );
  }

  return (
    <div className={`mt-4 overflow-hidden rounded-2xl border ${borderClass}`}>
      <img
        src={entry.src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="aspect-[16/9] w-full object-cover transition-transform duration-700 hover:scale-[1.02]"
      />
    </div>
  );
};
