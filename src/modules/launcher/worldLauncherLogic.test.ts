import test from 'node:test';
import assert from 'node:assert/strict';
import { CONSUMER_DOMAINS, type DomainId } from '../isometric/startupPresets';
import {
  DOMAIN_LAUNCHER_BUNDLES,
  advanceChallengeProgress,
  createCommunityRoom,
  createCustomChecklistItem,
  filterRadarPins,
  filterRadarPinsByCategory,
  filterVaultItems,
  getDomainLauncherBundle,
  getLauncherStrings,
  getSpatialIdStatusPresets,
  getSubViewQuickPrompts,
  getVaultKitLabel,
  getWorldsForDomain,
  toggleStringMembership,
  type WorldDestinationKind,
} from './worldLauncherConfig';

const EXPECTED_TITLES: Record<DomainId, string[]> = {
  medical: [
    'Quick Triage & Voice Care',
    '3D Wellness & Habit Arena',
    'Care & Support Circles',
    'Health Twin & Bio-ID',
    '24h Care & Pharmacy Radar',
    'Care & Rx Vault',
  ],
  travel: [
    'Quick Trip & Voice Planner',
    '3D Route & Challenge Hub',
    'Traveler Guilds & Buddies',
    'Passport Spatial ID',
    'Live City & Taste Radar',
    'Smart Deals & Pass Hub',
  ],
  pet: [
    'Quick Behavior & Care Coach',
    '3D Agility & Training League',
    'Pet Playdate & Pack Club',
    'Pet Spatial ID Collar',
    'Safe Park & Vet Radar',
    'Pet Gear & Nutrition Hub',
  ],
  music: [
    'Quick Vibe & Sound Studio',
    '3D Sound Jam & Mix Stages',
    'Listening Rooms & Crews',
    'Sonic Spatial ID',
    'Live Scene & Gig Radar',
    'Vinyl, Drops & Studio Hub',
  ],
  video: [
    'Quick Watch & Pick Lounge',
    '3D Watch Party & Trivia Hub',
    'Cinema Clubs & Scene Rooms',
    'Cinephile Spatial ID',
    'Filming Spots & Premiere Radar',
    'Curated Collections Hub',
  ],
  gameria: [
    'Quick Launch AI Coach',
    '3D Tournament Hub',
    'Enter Social Club',
    'Spatial ID Profile',
    '3D Neighborhood Map',
    'AIGameria Store',
  ],
};

test('every startup domain renders exactly 6 bespoke Multi-World Launcher cards with exact required titles', () => {
  for (const domain of CONSUMER_DOMAINS) {
    const bundle = getDomainLauncherBundle(domain.id);
    const worlds = getWorldsForDomain(domain.id);
    assert.equal(worlds.length, 6, `${domain.id} must have 6 worlds`);
    assert.deepEqual(
      worlds.map((w) => w.title),
      EXPECTED_TITLES[domain.id],
      `${domain.id} titles must match specification`,
    );
    assert.ok(bundle.personaCode.length >= 4);
    assert.ok(bundle.arena.challenges.length >= 3);
    assert.ok(bundle.radar.pins.length >= 3);
    assert.ok(bundle.vault.items.length >= 3);
    assert.ok(bundle.spatialId.attributes.length >= 4);
  }
});

test('Pet, Travel, and Medical community cards link cleanly to their dedicated social hubs while Music, Video, and AIGameria open dedicated community rooms', () => {
  const medCommunity = DOMAIN_LAUNCHER_BUNDLES.medical.worlds[2];
  const trvCommunity = DOMAIN_LAUNCHER_BUNDLES.travel.worlds[2];
  const petCommunity = DOMAIN_LAUNCHER_BUNDLES.pet.worlds[2];
  assert.equal(medCommunity.destination, 'social-space');
  assert.equal(medCommunity.socialSpaceId, 'medical-social');
  assert.equal(trvCommunity.destination, 'social-space');
  assert.equal(trvCommunity.socialSpaceId, 'travel-social');
  assert.equal(petCommunity.destination, 'social-space');
  assert.equal(petCommunity.socialSpaceId, 'pet-social');

  for (const id of ['music', 'video', 'gameria'] as DomainId[]) {
    const comm = DOMAIN_LAUNCHER_BUNDLES[id].worlds[2];
    assert.equal(comm.destination, 'community-hub');
    assert.ok(DOMAIN_LAUNCHER_BUNDLES[id].community?.rooms.length);
  }
});

test('localization config overrides and pure interactive helpers work deterministically', () => {
  const customStrings = getLauncherStrings({
    worldsButtonLabel: 'Spaces',
    returnToRoomLabel: 'Stage',
  });
  assert.equal(customStrings.worldsButtonLabel, 'Spaces');
  assert.equal(customStrings.returnToRoomLabel, 'Stage');
  assert.equal(customStrings.closeLabel, 'Close');

  const added = toggleStringMembership([], 'med-c1');
  assert.deepEqual(added, ['med-c1']);
  const removed = toggleStringMembership(added, 'med-c1');
  assert.deepEqual(removed, []);

  const medPins = DOMAIN_LAUNCHER_BUNDLES.medical.radar.pins;
  assert.equal(filterRadarPinsByCategory(medPins, null).length, medPins.length);
  assert.equal(
    filterRadarPinsByCategory(medPins, '24h Pharmacy').every((p) => p.category === '24h Pharmacy'),
    true,
  );
  assert.equal(filterRadarPins(medPins, null, 'pharmacy').length >= 1, true);

  const gamVault = DOMAIN_LAUNCHER_BUNDLES.gameria.vault.items;
  assert.equal(filterVaultItems(gamVault, 'Pro Gear', '').length, 1);
  assert.equal(filterVaultItems(gamVault, null, 'hall-effect').length, 1);

  assert.equal(advanceChallengeProgress(90, 15), 100);
  assert.equal(advanceChallengeProgress(20, 15), 35);

  assert.equal(createCustomChecklistItem('   '), null);
  const createdItem = createCustomChecklistItem('Pack spare cables');
  assert.ok(createdItem && createdItem.label === 'Pack spare cables' && !createdItem.done);

  assert.equal(createCommunityRoom('  ', 'topic'), null);
  const room = createCommunityRoom('Late Night Vinyl', 'Warm 90s jazz pressings');
  assert.ok(room && room.name === 'Late Night Vinyl' && room.messages.length === 1);
});

test('every domain and sub-view mode exposes 3 tailored quick prompts, status presets, and vault kit labels', () => {
  const destinations: WorldDestinationKind[] = [
    'voice-room',
    'arena',
    'social-space',
    'community-hub',
    'spatial-id',
    'radar-map',
    'vault-hub',
  ];
  for (const domain of CONSUMER_DOMAINS) {
    assert.equal(getSpatialIdStatusPresets(domain.id).length, 3);
    assert.ok(getVaultKitLabel(domain.id).length > 3);
    for (const dest of destinations) {
      const prompts = getSubViewQuickPrompts(domain.id, dest);
      assert.equal(prompts.length, 3, `${domain.id}/${dest} must have 3 quick prompts`);
      for (const p of prompts) {
        assert.ok(p.trim().length > 8);
      }
    }
  }
});
