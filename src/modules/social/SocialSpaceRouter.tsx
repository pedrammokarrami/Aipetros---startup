import React, { useEffect, useState } from 'react';
import { LayoutGrid, Mic, X } from 'lucide-react';
import type { ConsumerExecutionResult } from '../isometric/startupPresets';
import { getDomainLauncherBundle } from '../launcher/worldLauncherConfig';
import { SubWorldPromptDock } from '../launcher/SubWorldPromptDock';
import type { ChatSelectionTarget } from './components/SocialPrimitives';
import {
  addExpeditionLogEntry,
  addGroupThread,
  addMedicalCheckIn,
  addPostComment,
  createSocialPost,
  ensureDirectMessageThread,
  getDomainForSocialSpace,
  loadSocialState,
  saveSocialState,
  sendDirectMessage,
  sendGroupChatMessage,
  toggleBuddyConnect,
  toggleGroupJoin,
  toggleMedicalHabit,
  toggleMedicalWardJoin,
  togglePetQuestStep,
  togglePetRouteCompleted,
  togglePostBookmark,
  togglePostLike,
  toggleTravelWaypointSaved,
} from './socialLogic';
import { MedicalSocialHub } from './spaces/MedicalSocialHub';
import { PetSocialHub } from './spaces/PetSocialHub';
import { TravelSocialHub } from './spaces/TravelSocialHub';
import type {
  NewSocialPostInput,
  SocialBuddyProfile,
  SocialSpaceId,
  SocialStoreState,
  SocialSubView,
} from './types';

interface SocialSpaceRouterProps {
  activeSpaceId: SocialSpaceId;
  activeView: SocialSubView;
  onChangeView: (view: SocialSubView) => void;
  onSwitchSpace: (spaceId: SocialSpaceId, view?: SocialSubView) => void;
  onBackToStage: () => void;
  onOpenLauncher?: () => void;
  onOpenResultInRoom?: (result: ConsumerExecutionResult) => void;
}

/**
 * Isolated multi-view router strictly for Pet Social, Travel Social, and Medical Social.
 * Never interacts with or alters AI Gamers (gameria), Music, or Film/Cinema social modules.
 */
export const SocialSpaceRouter: React.FC<SocialSpaceRouterProps> = ({
  activeSpaceId,
  activeView,
  onChangeView,
  onSwitchSpace,
  onBackToStage,
  onOpenLauncher,
  onOpenResultInRoom,
}) => {
  const [state, setState] = useState<SocialStoreState>(() => loadSocialState());
  const [selectedChatTarget, setSelectedChatTarget] = useState<ChatSelectionTarget | null>(null);
  const [isPromptDrawerOpen, setIsPromptDrawerOpen] = useState(false);

  const activeDomainId = getDomainForSocialSpace(activeSpaceId);
  const bundle = getDomainLauncherBundle(activeDomainId);

  useEffect(() => {
    saveSocialState(state);
  }, [state]);

  // Reset active chat selection when switching worlds so each hub picks its own default thread
  useEffect(() => {
    setSelectedChatTarget(null);
    setIsPromptDrawerOpen(false);
  }, [activeSpaceId]);

  const handleCreatePost = (input: NewSocialPostInput) => {
    setState((prev) => createSocialPost(prev, input));
  };

  const handleToggleLike = (postId: string) => {
    setState((prev) => togglePostLike(prev, postId));
  };

  const handleToggleBookmark = (postId: string) => {
    setState((prev) => togglePostBookmark(prev, postId));
  };

  const handleAddComment = (postId: string, body: string) => {
    setState((prev) => addPostComment(prev, postId, body));
  };

  const handleToggleGroupJoin = (groupId: string) => {
    setState((prev) => toggleGroupJoin(prev, groupId));
  };

  const handleAddGroupThread = (groupId: string, title: string, excerpt: string) => {
    setState((prev) => addGroupThread(prev, groupId, title, excerpt));
  };

  const handleSendGroupMessage = (groupId: string, body: string) => {
    setState((prev) => sendGroupChatMessage(prev, groupId, body));
  };

  const handleSendDirectMessage = (threadId: string, body: string) => {
    setState((prev) => sendDirectMessage(prev, threadId, body));
  };

  const handleToggleBuddyConnect = (buddyId: string) => {
    setState((prev) => toggleBuddyConnect(prev, buddyId));
  };

  const handleStartDirectMessage = (buddy: SocialBuddyProfile) => {
    let createdThreadId = '';
    setState((prev) => {
      const res = ensureDirectMessageThread(prev, buddy);
      createdThreadId = res.threadId;
      return res.state;
    });
    if (createdThreadId) {
      setSelectedChatTarget({ kind: 'dm', id: createdThreadId });
    }
    onChangeView('chat');
  };

  const sharedProps = {
    state,
    activeView,
    selectedChatTarget,
    onChangeView,
    onSwitchSpace: (nextSpace: SocialSpaceId) => onSwitchSpace(nextSpace, 'feed'),
    onBackToStage,
    onSelectChatTarget: setSelectedChatTarget,
    onCreatePost: handleCreatePost,
    onToggleLike: handleToggleLike,
    onToggleBookmark: handleToggleBookmark,
    onAddComment: handleAddComment,
    onToggleGroupJoin: handleToggleGroupJoin,
    onAddGroupThread: handleAddGroupThread,
    onSendGroupMessage: handleSendGroupMessage,
    onSendDirectMessage: handleSendDirectMessage,
    onToggleBuddyConnect: handleToggleBuddyConnect,
    onStartDirectMessage: handleStartDirectMessage,
  };

  const renderHub = () => {
    switch (activeSpaceId) {
      case 'pet-social':
        return (
          <PetSocialHub
            {...sharedProps}
            onTogglePetRoute={(routeId) =>
              setState((prev) => togglePetRouteCompleted(prev, routeId))
            }
            onTogglePetQuestStep={(questId, stepId) =>
              setState((prev) => togglePetQuestStep(prev, questId, stepId))
            }
          />
        );
      case 'travel-social':
        return (
          <TravelSocialHub
            {...sharedProps}
            onToggleWaypointSaved={(waypointId) =>
              setState((prev) => toggleTravelWaypointSaved(prev, waypointId))
            }
            onAddExpeditionLog={(title, location, coordinates, note) =>
              setState((prev) => addExpeditionLogEntry(prev, title, location, coordinates, note))
            }
          />
        );
      case 'medical-social':
        return (
          <MedicalSocialHub
            {...sharedProps}
            onToggleMedicalWard={(wardId) =>
              setState((prev) => toggleMedicalWardJoin(prev, wardId))
            }
            onToggleMedicalHabit={(habitId) =>
              setState((prev) => toggleMedicalHabit(prev, habitId))
            }
            onAddMedicalCheckIn={(energyScore, hydrationGlasses, note) =>
              setState((prev) => addMedicalCheckIn(prev, energyScore, hydrationGlasses, note))
            }
          />
        );
    }
  };

  return (
    <>
      {renderHub()}

      {/* Connected Dark-Glass Domain Voice/Text Prompt Bar Bridge + Worlds Launcher Trigger */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[74px] z-[45] flex flex-col items-end px-3 sm:bottom-5 sm:px-6">
        {isPromptDrawerOpen ? (
          <div className="pointer-events-auto w-full max-w-[760px] self-center overflow-hidden rounded-[26px] border border-white/14 bg-[#090D16]/98 shadow-[0_26px_70px_rgba(0,0,0,0.75)]">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2">
              <span className="text-[11.5px] font-semibold tracking-[0.12em] text-slate-300">
                <span style={{ color: bundle.accentHex }}>{bundle.personaCode}</span> · Voice & Text
                Assistant
              </span>
              <button
                type="button"
                onClick={() => setIsPromptDrawerOpen(false)}
                aria-label="Collapse assistant prompt bar"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-slate-300 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <SubWorldPromptDock
              domainId={activeDomainId}
              destination="social-space"
              compact
              onOpenResultInRoom={(execRes) => {
                setIsPromptDrawerOpen(false);
                if (onOpenResultInRoom) {
                  onOpenResultInRoom(execRes);
                } else {
                  onBackToStage();
                }
              }}
            />
          </div>
        ) : (
          <div className="pointer-events-auto flex items-center gap-2">
            {onOpenLauncher && (
              <button
                type="button"
                onClick={onOpenLauncher}
                data-testid="social-open-worlds-btn"
                className="flex h-10 items-center gap-1.5 rounded-full border border-white/14 bg-[#0E131E]/95 px-3.5 text-[12px] font-medium text-white shadow-[0_12px_30px_rgba(0,0,0,0.55)] transition-colors hover:border-white/28 hover:bg-[#161D2D]"
              >
                <LayoutGrid className="h-3.5 w-3.5" style={{ color: bundle.accentHex }} />
                <span>Worlds</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsPromptDrawerOpen(true)}
              data-testid="social-ask-assistant-btn"
              className="flex h-10 items-center gap-2 rounded-full border border-white/16 bg-[#101624]/96 px-4 text-[12.5px] font-semibold text-white shadow-[0_12px_30px_rgba(0,0,0,0.6)] transition-transform hover:scale-[1.02]"
              style={{ boxShadow: `0 12px 30px rgba(0,0,0,0.55), inset 0 0 0 1px ${bundle.accentHex}44` }}
            >
              <Mic className="h-3.5 w-3.5" style={{ color: bundle.accentHex }} />
              <span>Ask {bundle.personaCode}</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
};
