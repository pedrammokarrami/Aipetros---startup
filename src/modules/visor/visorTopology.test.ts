import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_BUILD_DEPARTMENTS,
  INITIAL_TRAVEL_PINS,
  ORIGIN_COORDS,
  buildEnergyArcPath,
  computeLiveSiteProgress,
  computeRouteRibbonMetrics,
  computeTopologyWarp,
  cycleDepartmentNode,
  warpGridPoint,
} from './visorTopology';

test('Initial Live Site progress from the 5 organic Build Room nodes is exact 79% and updates on cycle', () => {
  assert.equal(computeLiveSiteProgress(INITIAL_BUILD_DEPARTMENTS), 79);
  const updated = cycleDepartmentNode(INITIAL_BUILD_DEPARTMENTS, 'growth');
  assert.equal(computeLiveSiteProgress(updated), 81);
  // Original array remains immutable
  assert.equal(INITIAL_BUILD_DEPARTMENTS.find((d) => d.id === 'growth')?.progress, 70);
});

test('Lisbon defaults to $276 / 48H ribbon and responds dynamically to window, budget, and drag displacement', () => {
  const lisbon = INITIAL_TRAVEL_PINS.find((p) => p.id === 'lisbon')!;
  const base = computeRouteRibbonMetrics(lisbon, 320, 48);
  assert.equal(base.ribbonText, '$276 / 48H');
  assert.equal(base.reachable, true);
  assert.equal(base.displacementPct, 0);

  const tightBudget = computeRouteRibbonMetrics(lisbon, 200, 48);
  assert.equal(tightBudget.reachable, false);

  const extended72 = computeRouteRibbonMetrics(lisbon, 400, 72);
  assert.ok(extended72.costUsd > base.costUsd);
  assert.ok(extended72.ribbonText.endsWith('/ 72H'));

  const draggedLisbon = { ...lisbon, pos: { x: 25, y: 40 } };
  const draggedMetrics = computeRouteRibbonMetrics(draggedLisbon, 320, 48);
  assert.ok(draggedMetrics.displacementPct > 10);
  assert.notEqual(draggedMetrics.costUsd, base.costUsd);
});

test('Dragging a pin warps map topology and bends nearby gravitational silk grid points', () => {
  const rest = computeTopologyWarp(INITIAL_TRAVEL_PINS, null);
  assert.equal(rest.panX, 0);
  assert.equal(rest.tiltX, 0);
  assert.equal(rest.energyTension, 0);

  const movedPins = INITIAL_TRAVEL_PINS.map((p) =>
    p.id === 'liguria' ? { ...p, pos: { x: p.basePos.x + 14, y: p.basePos.y - 8 } } : p,
  );
  const warped = computeTopologyWarp(movedPins, 'liguria');
  assert.ok(warped.panX < 0);
  assert.ok(warped.tiltY > 0);
  assert.ok(warped.energyTension > 0.4);

  const bent = warpGridPoint(58, 30, movedPins, 'liguria');
  assert.ok(bent.x > 58);
  assert.ok(bent.y < 30);
});

test('buildEnergyArcPath returns a valid quadratic Bezier curve from Origin to destination', () => {
  const path = buildEnergyArcPath(ORIGIN_COORDS, { x: 83, y: 41 });
  assert.ok(path.startsWith(`M ${ORIGIN_COORDS.x} ${ORIGIN_COORDS.y} Q `));
  assert.ok(path.endsWith(' 83 41'));
});
