import React from 'react';
import { getRoomsForDomain } from '../roomAssetManifest';
import type { DomainId } from '../startupPresets';

interface RoomZoneSwitcherProps {
  domainId: DomainId;
  activeRoomId: string;
  accentHex: string;
  onSelectRoom: (roomId: string) => void;
}

export const RoomZoneSwitcher: React.FC<RoomZoneSwitcherProps> = ({
  domainId,
  activeRoomId,
  accentHex,
  onSelectRoom,
}) => {
  const rooms = getRoomsForDomain(domainId);

  return (
    <div
      className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/12 bg-[#0b1018]/80 p-1 shadow-lg backdrop-blur-xl"
      role="tablist"
      aria-label="Room zones"
    >
      {rooms.map((room, idx) => {
        const isActive = room.id === activeRoomId;
        return (
          <button
            key={room.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectRoom(room.id)}
            title={room.subtitle}
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all sm:px-3 ${
              isActive
                ? 'bg-white/14 text-white shadow-sm'
                : 'text-slate-300/80 hover:bg-white/6 hover:text-white'
            }`}
            style={
              isActive
                ? { boxShadow: `inset 0 0 0 1px ${accentHex}55` }
                : undefined
            }
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: isActive ? accentHex : 'rgba(148,163,184,0.45)' }}
            />
            <span className="whitespace-nowrap">
              {idx + 1}. {room.shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
};
