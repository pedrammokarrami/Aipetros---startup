import React, { useEffect, useState } from 'react';
import { ArrowLeft, Gamepad2, LayoutGrid, Sparkles } from 'lucide-react';
import { fetchGameDetail, fetchGamesCatalog } from '../../services/aigameriaApi';
import {
  GameriaMultiModeView,
  type GameriaSuggestionItem,
} from '../gameria/GameriaMultiModeView';
import { resolveLocalizedText, type GameDefinition } from '../../types/api';

interface AigameriaWorkspaceProps {
  initialQuery: string;
  onReturnToRoom: () => void;
  onOpenWorlds: () => void;
}

export const AigameriaWorkspace: React.FC<AigameriaWorkspaceProps> = ({
  initialQuery,
  onReturnToRoom,
  onOpenWorlds,
}) => {
  const [cards, setCards] = useState<GameriaSuggestionItem[]>([]);
  const [selectedCard, setSelectedCard] = useState<GameriaSuggestionItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      try {
        const catalog = await fetchGamesCatalog('en');
        const gameList: GameDefinition[] = (catalog?.games ?? []).slice(0, 6);
        const items: GameriaSuggestionItem[] = [];
        for (const game of gameList) {
          const detail = await fetchGameDetail(game.id, 'en').catch(() => null);
          const firstSkill = detail?.skills?.[0];
          if (firstSkill) {
            const gameName = resolveLocalizedText(game.name, 'en') || game.id.toUpperCase();
            items.push({
              id: `${game.id}:${firstSkill.id}`,
              title: resolveLocalizedText(firstSkill.title, 'en') || firstSkill.code,
              gameId: game.id,
              gameName,
              topicId: firstSkill.id,
              category: game.category || 'Competitive',
              modes: ['video', 'controller', 'tactics'],
              rating: 94,
            });
          }
        }
        if (active) {
          setCards(items);
          const q = initialQuery.trim().toLowerCase();
          const matched = q
            ? items.find(
                (c) =>
                  c.title.toLowerCase().includes(q) ||
                  c.gameName.toLowerCase().includes(q),
              )
            : null;
          if (matched) setSelectedCard(matched);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadCatalog();
    return () => {
      active = false;
    };
  }, [initialQuery]);

  if (selectedCard) {
    return (
      <GameriaMultiModeView
        selection={selectedCard}
        onClose={() => setSelectedCard(null)}
      />
    );
  }

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#060911] text-slate-100">
      <header className="flex items-center justify-between border-b border-white/10 bg-[#0b101b]/80 px-4 py-3 backdrop-blur-xl">
        <button
          type="button"
          onClick={onReturnToRoom}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Command Arena
        </button>
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-cyan-200 uppercase">
          <Gamepad2 className="h-4 w-4 text-cyan-400" />
          AIGameria Tactical Cards
        </div>
        <button
          type="button"
          onClick={onOpenWorlds}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          Worlds
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-cyan-200/70">
            Loading AIGameria tactical cards...
          </div>
        ) : (
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedCard(card)}
                className="group flex flex-col justify-between rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-[#0e1526]/95 to-[#080c16]/95 p-4 text-left shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition hover:border-cyan-300/55 hover:shadow-[0_0_24px_rgba(34,211,238,0.18)]"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-cyan-200 uppercase">
                    {card.gameName}
                  </span>
                  <Sparkles className="h-4 w-4 text-cyan-300/70 transition group-hover:text-cyan-200" />
                </div>
                <div className="mt-4">
                  <h3 className="text-base font-semibold text-white">{card.title}</h3>
                  <p className="mt-1 text-xs text-slate-400">{card.category}</p>
                </div>
                <div className="mt-4 flex gap-1.5">
                  {card.modes.map((m) => (
                    <span
                      key={m}
                      className="rounded-md bg-white/6 px-2 py-0.5 text-[10px] font-medium text-slate-300 uppercase"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
