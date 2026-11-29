import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CONSUMER_DOMAINS,
  advanceHologramProgress,
  buildGoogleMapsUrl,
  executeConsumerRequest,
  getConsumerCameraPose,
  getDomainConfig,
} from './startupPresets.ts';

test('all 6 consumer domains exist with real local GLB models and zero founder/valuation copy', () => {
  assert.equal(CONSUMER_DOMAINS.length, 6);
  const expectedIds = ['medical', 'travel', 'pet', 'music', 'video', 'gameria'];
  assert.deepEqual(
    CONSUMER_DOMAINS.map((d) => d.id),
    expectedIds,
  );

  const forbiddenFounderPatterns = [
    /\bvaluation\b/i,
    /\bfunding\b/i,
    /\$500k/i,
    /\$1\.8m/i,
    /\bventures\b/i,
    /\bpitch deck\b/i,
    /\binvestor\b/i,
  ];
  const archetypes = new Set(CONSUMER_DOMAINS.map((d) => d.environmentArchetype));
  assert.equal(
    archetypes.size,
    CONSUMER_DOMAINS.length,
    'every domain must have its own distinct 3D architectural environment archetype',
  );
  for (const domain of CONSUMER_DOMAINS) {
    assert.ok(domain.tasks.length === 4, `${domain.id} should have 4 consumer tasks`);
    assert.ok(
      domain.theme.glbUrl.startsWith('/models/avatars/') &&
        domain.theme.glbUrl.endsWith('.glb'),
      `${domain.id} must use a local GLB asset`,
    );
    const serialized = JSON.stringify(domain);
    for (const pattern of forbiddenFounderPatterns) {
      assert.ok(
        !pattern.test(serialized),
        `${domain.id} must not contain founder/valuation term ${pattern}`,
      );
    }
  }
});

test('Medical voice/text queries return care steps, nearby doctors/pharmacies, and non-diagnostic disclaimer', () => {
  const symptomRes = executeConsumerRequest(
    'I have a mild fever and headache, where is a nearby clinic?',
    'travel',
  );
  assert.equal(symptomRes.domainId, 'medical');
  assert.ok(symptomRes.disclaimer?.toLowerCase().includes('not a medical diagnosis'));
  assert.ok(symptomRes.items.length >= 1);

  const rxRes = executeConsumerRequest('nearest 24 hour pharmacy for medication', 'medical');
  assert.equal(rxRes.domainId, 'medical');
  assert.equal(rxRes.taskId, 'med-pharmacy');
  assert.ok(rxRes.items.some((i) => Boolean(i.mapsQuery)));
});

test('Travel, Pet, Music, Video, and AIGameria execute domain-accurate end-user tasks', () => {
  const travelFood = executeConsumerRequest(
    'nearby seafood restaurants matching my taste in Lisbon',
    'medical',
  );
  assert.equal(travelFood.domainId, 'travel');
  assert.equal(travelFood.taskId, 'travel-restaurants');
  assert.ok(travelFood.items.every((i) => Boolean(i.mapsQuery)));

  const petRes = executeConsumerRequest(
    'my dog barks and does a play bow, what body language is that?',
    'travel',
  );
  assert.equal(petRes.domainId, 'pet');
  assert.equal(petRes.taskId, 'pet-signals');

  const musicRes = executeConsumerRequest('play a calm 432hz focus mix', 'pet');
  assert.equal(musicRes.domainId, 'music');
  assert.equal(musicRes.taskId, 'music-focus');

  const videoRes = executeConsumerRequest('start a movie watch party with friends tonight', 'music');
  assert.equal(videoRes.domainId, 'video');
  assert.equal(videoRes.taskId, 'video-party');

  const gameRes = executeConsumerRequest('fix DualSense controller stick drift and layout', 'video');
  assert.equal(gameRes.domainId, 'gameria');
  assert.equal(gameRes.taskId, 'game-controller');
});

test('hologram sweep clamps cleanly 0 -> 1 and Google Maps links encode safely', () => {
  let progress = 0;
  for (let i = 0; i < 40; i++) {
    progress = advanceHologramProgress(progress, 0.05);
  }
  assert.equal(progress, 1);

  const url = buildGoogleMapsUrl('24 hour pharmacy near me');
  assert.ok(url.startsWith('https://www.google.com/maps/search/?api=1&query='));
  assert.ok(url.includes('24%20hour%20pharmacy'));

  const assistantPose = getConsumerCameraPose('assistant');
  const overviewPose = getConsumerCameraPose('overview');
  assert.ok(assistantPose.zoom > overviewPose.zoom);
  assert.equal(getDomainConfig('pet').id, 'pet');
});
