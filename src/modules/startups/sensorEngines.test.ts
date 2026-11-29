import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLocalizedText } from '../../types/api';
import {
  extractRppgVitals,
  parsePillScanTokens,
  computeHealthTwinNodes,
  buildDoctorVisitBrief,
  addCareLogEntry,
  toggleCareLogComplete,
  filterCareLogEntries,
} from '../medical/utils/biometricEngine';
import { INITIAL_HEALTH_VAULT } from '../medical/utils/medicalEngine';
import {
  classifyPetAudioSpectrum,
  evaluatePetPoseKeypoints,
  INITIAL_PET_ROUTINE,
  PET_PROFILES,
  PET_RADAR_BLIPS,
  togglePetRoutineTask,
  addPetRoutineTask,
  computeRoutineCompletionPct,
  filterPetMatches,
} from '../pet/utils/acousticVisionEngine';
import {
  computeReachableRoutes,
  assembleHourlyItinerary,
  computeCustomItineraryTotals,
  applyItinerarySwaps,
  computeInsiderAdjustedLocalUsd,
} from '../travel/utils/autonomousTravelEngine';
import {
  createMedicalStressSignal,
  createPetAlertSignal,
  createTravelLockedSignal,
} from './utils/neuralCore';

test('rPPG biometric extractor computes realistic BPM/HRV/stress from periodic green-channel samples', () => {
  const sampleRate = 20;
  const samples = Array.from({ length: 120 }, (_, i) => {
    const t = i / sampleRate;
    return 128 + Math.sin(2 * Math.PI * 1.25 * t) * 8;
  });
  const vitals = extractRppgVitals(samples, sampleRate, 'optical-sim', 0);
  assert.ok(vitals.heartRateBpm >= 68 && vitals.heartRateBpm <= 84);
  assert.ok(vitals.spo2Pct >= 97 && vitals.spo2Pct <= 99);
  const nodes = computeHealthTwinNodes(vitals);
  assert.equal(nodes.length, 3);
});

test('Pill vision OCR parser extracts Warfarin + Ibuprofen major interaction and generates spaced dosage timeline', () => {
  const parsed = parsePillScanTokens('WARFARIN 5MG + IBUPROFEN 400MG');
  assert.equal(parsed.medications.length, 2);
  assert.equal(parsed.interactions.length, 1);
  assert.equal(parsed.interactions[0].severity, 'major');
  assert.ok(parsed.timeline.length >= 2);
});

test('buildDoctorVisitBrief formats biometric transparency, interactions, and clinician questions', () => {
  const brief = buildDoctorVisitBrief({
    vitals: {
      heartRateBpm: 94,
      hrvMs: 32,
      stressIndex: 74,
      fatigueLevel: 68,
      spo2Pct: 98,
      respiratoryRpm: 18,
      signalQualityPct: 95,
      sourceMode: 'optical-sim',
    },
    medications: ['Warfarin 5mg', 'Ibuprofen 400mg'],
    interactionWarnings: ['Major Bleeding Risk: Warfarin + Ibuprofen'],
    symptomNote: 'Afternoon fatigue and mild tension headache',
    timelineWindow: '2–3 days',
    questions: ['What OTC pain reliever is safe alongside Warfarin?'],
    generatedDateIso: '2026-11-28',
  });
  assert.ok(brief.includes('Simulated optical demonstration stream'));
  assert.ok(brief.includes('94 BPM'));
  assert.ok(brief.includes('Major Bleeding Risk: Warfarin + Ibuprofen'));
  assert.ok(brief.includes('What OTC pain reliever is safe alongside Warfarin?'));
});

test('Pet acoustic FFT classifier distinguishes pain alert, anxiety, calm purr, and playfulness', () => {
  const pain = classifyPetAudioSpectrum(1760, 0.88, 9.2);
  assert.equal(pain.state, 'pain-alert');
  assert.equal(pain.needsAlert, true);

  const purr = classifyPetAudioSpectrum(115, 0.34, 1.4);
  assert.equal(purr.state, 'calm-bond');
  assert.equal(purr.needsAlert, false);

  const mobility = evaluatePetPoseKeypoints('mobility-watch');
  assert.ok(mobility.alertFlag !== null);
  assert.ok(mobility.mobilitySymmetryPct < 85);
});

test('Pet daily care routine toggles completion, adds sorted tasks, and computes progress', () => {
  const initialPct = computeRoutineCompletionPct(INITIAL_PET_ROUTINE);
  assert.equal(initialPct, 40);

  const toggled = togglePetRoutineTask(INITIAL_PET_ROUTINE, 'rt-enrichment');
  assert.equal(computeRoutineCompletionPct(toggled), 60);

  const withAdded = addPetRoutineTask(toggled, '11:00', 'Dental chew & hydration', 'care');
  assert.equal(withAdded.length, INITIAL_PET_ROUTINE.length + 1);
  assert.equal(withAdded[2].time, '11:00');
});

test('Autonomous Travel Deal Radar filters reachable destinations by budget cap and assembles 5-block hourly itinerary', () => {
  const routes = computeReachableRoutes(240, 48, 'coastal-escape');
  const liguria = routes.find((r) => r.deal.id === 'route-liguria');
  const alpine = routes.find((r) => r.deal.id === 'route-alpine');
  assert.ok(liguria && liguria.reachable);
  assert.ok(alpine && !alpine.reachable);

  const timeline = assembleHourlyItinerary(liguria!);
  assert.equal(timeline.length, 5);
  assert.equal(timeline[0].phase, 'departure');
  assert.equal(timeline[4].phase, 'return');

  const summary = computeCustomItineraryTotals(
    [
      { id: '1', costUsd: 60, enabled: true },
      { id: '2', costUsd: 80, enabled: true },
      { id: '3', costUsd: 50, enabled: false },
    ],
    200,
  );
  assert.equal(summary.activeBlocksCount, 2);
  assert.equal(summary.totalUsd, 140);
  assert.equal(summary.remainingBufferUsd, 60);
  assert.equal(summary.overBudget, false);
});

test('Petros Neural Core creates cross-ecosystem recovery and soundtrack triggers', () => {
  const medSig = createMedicalStressSignal(94, 78, 66);
  assert.equal(medSig.primaryAction.targetStartup, 'travel');
  assert.equal(medSig.secondaryAction?.targetStartup, 'music');

  const petSig = createPetAlertSignal('Anxiety', 91);
  assert.equal(petSig.primaryAction.targetStartup, 'music');

  const trvSig = createTravelLockedSignal('Liguria Coast Rail', 174, 48);
  assert.equal(trvSig.primaryAction.targetStartup, 'music');
  assert.equal(trvSig.secondaryAction?.targetStartup, 'cinema');
});

test('Travel alternative swaps and insider cost toggles recalculate totals deterministically', () => {
  const routes = computeReachableRoutes(310, 48, 'coastal-escape');
  const liguria = routes.find((r) => r.deal.id === 'route-liguria')!;
  const base = assembleHourlyItinerary(liguria);
  const foodSwap = liguria.deal.alternativeSwaps.find((s) => s.targetPhase === 'food')!;

  const swapped = applyItinerarySwaps(base, liguria.deal.alternativeSwaps, [foodSwap.id]);
  const swappedFood = swapped.find((b) => b.phase === 'food')!;
  const origFood = base.find((b) => b.phase === 'food')!;
  assert.equal(
    resolveLocalizedText(swappedFood.title, 'en'),
    resolveLocalizedText(foodSwap.label, 'en'),
  );
  assert.equal(swappedFood.costUsd, origFood.costUsd + foodSwap.costDeltaUsd);

  const localAdj = computeInsiderAdjustedLocalUsd(72, liguria.deal.quickCostToggles, [
    'tog-lig-rail',
    'tog-lig-ferry',
  ]);
  assert.equal(localAdj.netDeltaUsd, -6);
  assert.equal(localAdj.adjustedUsd, 66);
});

test('Pet profiles and multi-axis playdate match filters work accurately', () => {
  assert.equal(PET_PROFILES.length, 3);
  const calmDogs = filterPetMatches(PET_RADAR_BLIPS, 'playdate', 'calm', 'dog');
  assert.equal(calmDogs.length, 1);
  assert.ok(calmDogs[0].name.includes('Milo'));

  const cats = filterPetMatches(PET_RADAR_BLIPS, 'playdate', 'all', 'cat');
  assert.equal(cats.length, 2);
});

test('Medical Care Timeline adds entries, toggles follow-up completion, and filters by kind', () => {
  const added = addCareLogEntry(INITIAL_HEALTH_VAULT, {
    kind: 'followup',
    title: 'Morning BP Check',
    summary: 'Seated 5-minute reading after breakfast',
    metricOrDose: '118/76 mmHg',
  });
  assert.equal(added.length, INITIAL_HEALTH_VAULT.length + 1);
  assert.equal(resolveLocalizedText(added[0].title, 'en'), 'Morning BP Check');
  assert.equal(added[0].completed, false);

  const toggled = toggleCareLogComplete(added, added[0].id);
  assert.equal(toggled[0].completed, true);

  const onlyLabs = filterCareLogEntries(toggled, 'lab');
  assert.ok(onlyLabs.every((e) => e.kind === 'lab'));
});

