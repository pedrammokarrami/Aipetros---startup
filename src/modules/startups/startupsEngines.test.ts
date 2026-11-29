import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STARTUPS_REGISTRY,
  buildRoomReducer,
  computeDepartmentProgress,
  computeStartupOverallProgress,
  createInitialBuildRoomTasks,
} from './data/startupsRegistry';
import {
  analyzeSymptomTriage,
  checkDrugInteractions,
} from '../medical/utils/medicalEngine';
import { decodePetSignal } from '../pet/utils/petEngine';
import { generateBudgetMicroTrip } from '../travel/utils/travelEngine';

test('STARTUPS_REGISTRY contains all 6 startups with domain-specific 5-room tasks and zero leaked gaming text', () => {
  const ids = STARTUPS_REGISTRY.map((s) => s.id);
  assert.deepEqual(ids, ['gaming', 'cinema', 'music', 'medical', 'pet', 'travel']);

  for (const startup of STARTUPS_REGISTRY) {
    const depts = new Set(startup.tasks.map((t) => t.department));
    for (const reqDept of ['planner', 'dev', 'design', 'growth', 'qa'] as const) {
      assert.ok(depts.has(reqDept), `${startup.id} must have ${reqDept} tasks`);
    }
    if (startup.id !== 'gaming') {
      const joined = startup.tasks
        .map((t) => (typeof t.title === 'string' ? t.title : t.title.en ?? ''))
        .join(' ')
        .toLowerCase();
      assert.equal(joined.includes('mirage'), false);
      assert.equal(joined.includes('ps5'), false);
    }
  }
});

test('buildRoomReducer cycles task status and adds new department tasks cleanly', () => {
  const initial = createInitialBuildRoomTasks();
  const medFirst = initial.medical[0];
  const cycled = buildRoomReducer(initial, {
    type: 'CYCLE_TASK_STATUS',
    startupId: 'medical',
    taskId: medFirst.id,
  });
  assert.notEqual(cycled.medical[0].status, medFirst.status);

  const added = buildRoomReducer(cycled, {
    type: 'ADD_TASK',
    startupId: 'travel',
    department: 'growth',
    title: 'Launch Lisbon rail referral pass',
    owner: 'Ramin',
    deliverable: 'Referral v1',
  });
  assert.equal(added.travel.length, initial.travel.length + 1);
  assert.ok(computeDepartmentProgress(added.travel, 'growth').total >= 2);
  assert.ok(computeStartupOverallProgress(added.medical) > 0);
});

test('Medical triage escalates red-flag symptoms to emergency and pharmacy detects Warfarin + Ibuprofen major interaction', () => {
  const report = analyzeSymptomTriage({
    symptoms: ['chest-tightness', 'shortness-breath'],
    durationDays: 1,
    severity: 8,
    preRiskFactors: ['hypertension'],
  });
  assert.equal(report.urgency, 'emergency');
  assert.ok(report.riskScore >= 80);
  assert.ok(report.earlyWarningSigns.length >= 1);

  const interactions = checkDrugInteractions(['warfarin', 'ibuprofen', 'levothyroxine', 'omeprazole']);
  assert.equal(interactions.length, 2);
  assert.equal(interactions[0].severity, 'major');
});

test('Pet decoder flags early behavioral health alert when defensive cues combine with routine shift', () => {
  const alert = decodePetSignal({
    species: 'cat',
    vocalCue: 'low-growl-hiss',
    postureCue: 'hiding-loaf-tense',
    routineShift: 'skipped-meal',
  });
  assert.equal(alert.stressLevel, 'watch-closely');
  assert.ok(alert.earlyHealthNote !== null);

  const calm = decodePetSignal({
    species: 'dog',
    vocalCue: 'play-pant-chirp',
    postureCue: 'play-bow-bouncy',
    routineShift: 'normal',
  });
  assert.equal(calm.stressLevel, 'calm');
  assert.equal(calm.earlyHealthNote, null);
});

test('Travel micro-trip generator enforces hard budget cap and produces day-by-day itinerary', () => {
  const plan = generateBudgetMicroTrip({
    destinationId: 'cinque-coastal',
    vibe: 'coastal-escape',
    days: 3,
    budgetUsd: 260,
    startDateLabel: 'Fri – Sun',
  });
  assert.equal(plan.withinBudget, true);
  assert.ok(plan.totalEstimatedUsd <= 260);
  assert.equal(plan.itinerary.length, 3);
  assert.equal(plan.stayNights, 2);
});
