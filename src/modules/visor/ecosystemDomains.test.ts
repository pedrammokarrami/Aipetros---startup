import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATLAS_ORIGIN_COORDS,
  INITIAL_BUILD_DEPARTMENTS,
  INITIAL_PET_PROFILES,
  INITIAL_TRAVEL_DEALS,
  VIDEO_SCENES,
  applyPetActivity,
  buildAtlasArcPath,
  computeLiveSiteProgress,
  computeTravelDealMetrics,
  cycleDepartmentNode,
  evaluateMedicalTriage,
} from './ecosystemDomains';

test('Strict domain separation: Video scenes contain no travel pricing and Travel deals contain no cinema tags', () => {
  for (const scene of VIDEO_SCENES) {
    assert.ok(!scene.durationQuality.includes('$'));
    assert.ok(!scene.watchStatus.en.includes('$'));
    assert.ok(!scene.synopsis.en.includes('$'));
  }
  for (const deal of INITIAL_TRAVEL_DEALS) {
    const combined = `${deal.destination.en} ${deal.routeSummary.en} ${deal.highlight.en}`;
    assert.ok(!combined.includes('4K HDR'));
    assert.ok(!combined.includes('65mm'));
    assert.ok(!combined.includes('Watch Visor'));
  }
});

test('Travel Radar calculates $320 · 48H for Liguria Coast Rail and responds to window, budget, and drag', () => {
  const liguria = INITIAL_TRAVEL_DEALS.find((d) => d.id === 'liguria-rail')!;
  const base = computeTravelDealMetrics(liguria, 360, 48);
  assert.equal(base.costDurationText, '$320 · 48H');
  assert.equal(base.reachable, true);

  const overBudget = computeTravelDealMetrics(liguria, 240, 48);
  assert.equal(overBudget.reachable, false);

  const extended72 = computeTravelDealMetrics(liguria, 500, 72);
  assert.ok(extended72.costUsd > base.costUsd);
  assert.ok(extended72.costDurationText.endsWith('· 72H'));

  const dragged = { ...liguria, pos: { x: 64, y: 28 } };
  const movedMetrics = computeTravelDealMetrics(dragged, 500, 48);
  assert.ok(movedMetrics.displacementPct > 10);
  assert.notEqual(movedMetrics.costUsd, base.costUsd);
});

test('Medical Triage escalates red-flag symptoms and flags Ibuprofen + Warfarin interaction', () => {
  const selfCare = evaluateMedicalTriage(['headache'], 3, 1, ['acetaminophen']);
  assert.equal(selfCare.urgency, 'self-care');
  assert.equal(selfCare.interactionWarning, null);

  const clinician = evaluateMedicalTriage(['fever', 'cough'], 6, 3, []);
  assert.equal(clinician.urgency, 'clinician');

  const urgent = evaluateMedicalTriage(['chest'], 5, 1, ['ibuprofen', 'warfarin']);
  assert.equal(urgent.urgency, 'urgent');
  assert.ok(urgent.interactionWarning !== null);
});

test('Pet activity logger updates companion counters and calm resonance cleanly', () => {
  const luna = INITIAL_PET_PROFILES[0];
  const afterPlay = applyPetActivity(luna, 'play');
  assert.equal(afterPlay.playMinutes, luna.playMinutes + 15);

  const afterCalm = applyPetActivity(afterPlay, 'calm-audio');
  assert.equal(afterCalm.acousticHz, 115);
  assert.ok(afterCalm.calmScore >= luna.calmScore);
});

test('Persistent Ecosystem Build Room starts at exact 79% and updates independently of domains', () => {
  assert.equal(computeLiveSiteProgress(INITIAL_BUILD_DEPARTMENTS), 79);
  const next = cycleDepartmentNode(INITIAL_BUILD_DEPARTMENTS, 'growth');
  assert.equal(computeLiveSiteProgress(next), 81);
  const arc = buildAtlasArcPath(ATLAS_ORIGIN_COORDS, { x: 76, y: 58 });
  assert.ok(arc.startsWith('M '));
});
