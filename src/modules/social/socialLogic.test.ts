import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialSocialState, SOCIAL_SPACE_ORDER } from './socialData.ts';
import {
  addExpeditionLogEntry,
  addGroupThread,
  addMedicalCheckIn,
  addPostComment,
  buildSocialRouteHash,
  computePetRingScore,
  createSocialPost,
  ensureDirectMessageThread,
  filterBuddyMatches,
  filterSocialPosts,
  getDomainForSocialSpace,
  getSocialSpaceDescriptor,
  getSocialSpaceForDomain,
  parseSocialRouteFromHash,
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
} from './socialLogic.ts';

test('strict 3-startup guard maps ONLY pet, travel, and medical — never gameria, music, or video', () => {
  assert.equal(getSocialSpaceForDomain('pet'), 'pet-social');
  assert.equal(getSocialSpaceForDomain('travel'), 'travel-social');
  assert.equal(getSocialSpaceForDomain('medical'), 'medical-social');

  assert.equal(getSocialSpaceForDomain('gameria'), null);
  assert.equal(getSocialSpaceForDomain('music'), null);
  assert.equal(getSocialSpaceForDomain('video'), null);

  assert.deepEqual(SOCIAL_SPACE_ORDER, ['pet-social', 'travel-social', 'medical-social']);
  assert.equal(getDomainForSocialSpace('pet-social'), 'pet');
  assert.equal(getDomainForSocialSpace('travel-social'), 'travel');
  assert.equal(getDomainForSocialSpace('medical-social'), 'medical');
});

test('multi-view hash routing parses all 6 sub-views strictly for the 3 allowed social worlds', () => {
  assert.deepEqual(parseSocialRouteFromHash('#/pet-social'), {
    spaceId: 'pet-social',
    view: 'feed',
  });
  assert.deepEqual(parseSocialRouteFromHash('#/pet-social/featured'), {
    spaceId: 'pet-social',
    view: 'featured',
  });
  assert.deepEqual(parseSocialRouteFromHash('#/travel-social/matches'), {
    spaceId: 'travel-social',
    view: 'matches',
  });
  assert.deepEqual(parseSocialRouteFromHash('#/medical-social/chat'), {
    spaceId: 'medical-social',
    view: 'chat',
  });

  // Forbidden startups must never resolve
  assert.equal(parseSocialRouteFromHash('#/music-social/feed'), null);
  assert.equal(parseSocialRouteFromHash('#/video-social/chat'), null);
  assert.equal(parseSocialRouteFromHash('#/gameria-social/groups'), null);

  assert.equal(buildSocialRouteHash('travel-social', 'featured'), '#/travel-social/featured');
  assert.equal(buildSocialRouteHash('pet-social', 'feed'), '#/pet-social');
  assert.equal(buildSocialRouteHash(null), '');
});

test('groups, group chat, private DMs, and vibe/interest buddy matching work end-to-end', () => {
  let state = createInitialSocialState();

  // Join group + add thread + send group chat
  const targetGroup = 'grp-pet-2';
  const beforeMembers = state.groups.find((g) => g.id === targetGroup)!.memberCount;
  state = toggleGroupJoin(state, targetGroup);
  assert.equal(state.groups.find((g) => g.id === targetGroup)!.memberCount, beforeMembers + 1);

  state = addGroupThread(state, targetGroup, 'New sniff box puzzle', 'Try rolling 3 cardboard tubes.');
  assert.equal(state.groups.find((g) => g.id === targetGroup)!.threads[0].title, 'New sniff box puzzle');

  state = sendGroupChatMessage(state, targetGroup, 'Just finished a 10-min sniff safari!');
  assert.equal(
    state.groups.find((g) => g.id === targetGroup)!.chatMessages.at(-1)?.body,
    'Just finished a 10-min sniff safari!',
  );

  // Buddy Matcher filtering by vibe & interest + opening a 1-on-1 DM directly
  const railMatches = filterBuddyMatches(state.buddies, 'travel-social', {
    vibe: 'Slow Rail Explorer',
    interest: 'coastal-rail',
    searchQuery: '',
  });
  assert.equal(railMatches.length, 1);
  assert.equal(railMatches[0].id, 'buddy-travel-1');

  const newBuddy = state.buddies.find((b) => b.id === 'buddy-travel-3')!;
  state = toggleBuddyConnect(state, newBuddy.id);
  assert.equal(state.buddies.find((b) => b.id === newBuddy.id)!.connected, true);

  const dmResult = ensureDirectMessageThread(state, newBuddy);
  state = sendDirectMessage(dmResult.state, dmResult.threadId, 'Want to hike the Lycian trail together?');
  const createdThread = state.dmThreads.find((t) => t.id === dmResult.threadId)!;
  assert.equal(createdThread.messages.at(-1)?.body, 'Want to hike the Lycian trail together?');
});

test('domain-unique tools (Pet Speed Routes/Quests, Travel Waypoint Map/Logbook, Medical Wards/Habits) update state accurately', () => {
  let state = createInitialSocialState();

  // Pet Speed Routes & Training Quests ring rewards
  const baseRings = computePetRingScore(state);
  state = togglePetRouteCompleted(state, 'route-pet-1');
  state = togglePetQuestStep(state, 'quest-pet-1', 'qp1-2');
  assert.ok(computePetRingScore(state) > baseRings);

  // Travel Waypoints & Expedition Logbook
  state = toggleTravelWaypointSaved(state, 'wp-lisbon');
  assert.equal(state.travelWaypoints.find((w) => w.id === 'wp-lisbon')!.saved, true);
  state = addExpeditionLogEntry(
    state,
    'Sintra Mist Dawn Ascent',
    'Sintra, Portugal',
    '38.7979 N, 9.3906 W',
    'Arrived at 08:45 before any tour buses.',
  );
  assert.equal(state.expeditionLogs[0].title, 'Sintra Mist Dawn Ascent');

  // Medical Care Wards, Daily Habits & Non-Emergency Disclaimer
  const medDesc = getSocialSpaceDescriptor('medical-social');
  assert.ok(medDesc.disclaimerTitle?.toLowerCase().includes('non-emergency'));
  assert.ok(medDesc.disclaimerBody?.toLowerCase().includes('not medical diagnosis'));

  state = toggleMedicalWardJoin(state, 'ward-derm');
  assert.equal(state.medicalWards.find((w) => w.id === 'ward-derm')!.joined, true);

  const beforeStreak = state.medicalHabits.find((h) => h.id === 'hab-3')!.streakDays;
  state = toggleMedicalHabit(state, 'hab-3');
  assert.equal(state.medicalHabits.find((h) => h.id === 'hab-3')!.streakDays, beforeStreak + 1);

  state = addMedicalCheckIn(state, 5, 8, 'Rested 8 hours and stayed hydrated all morning.');
  assert.equal(state.medicalCheckIns[0].energyScore, 5);

  // Feed post creation, like, bookmark, comment
  state = createSocialPost(state, {
    spaceId: 'medical-social',
    category: 'Care Check-In',
    title: 'Evening herbal tea ritual',
    body: 'Swapped evening caffeine for chamomile tea.',
    tags: ['sleep-recovery'],
    meta: { kind: 'medical', careTopic: 'Sleep', checkInStatus: 'Day 3' },
  });
  const medFeed = filterSocialPosts(state.posts, 'medical-social', {
    category: 'all',
    tag: null,
    searchQuery: 'chamomile',
    sortBy: 'recent',
  });
  assert.equal(medFeed.length, 1);
  state = togglePostLike(state, medFeed[0].id);
  state = togglePostBookmark(state, medFeed[0].id);
  state = addPostComment(state, medFeed[0].id, 'Works great for me too!');
  assert.equal(state.posts.find((p) => p.id === medFeed[0].id)!.comments.length, 1);
});
