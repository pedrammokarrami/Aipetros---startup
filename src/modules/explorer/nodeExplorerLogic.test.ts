import test from 'node:test';
import assert from 'node:assert/strict';
import type { DomainId } from '../isometric/startupPresets';
import {
  DOMAIN_EXPLORER_CONFIGS,
  buildExternalExplorerUrl,
  filterExplorerNodes,
  getDomainExplorerConfig,
  shouldTriggerExplorer,
} from './nodeExplorerConfig';

test('3-character search threshold activates cleanly at trimmed length >= 3', () => {
  assert.equal(shouldTriggerExplorer(''), false);
  assert.equal(shouldTriggerExplorer('   '), false);
  assert.equal(shouldTriggerExplorer('ab'), false);
  assert.equal(shouldTriggerExplorer('  he '), false);
  assert.equal(shouldTriggerExplorer('hea'), true);
  assert.equal(shouldTriggerExplorer('  aim  '), true);
  assert.equal(shouldTriggerExplorer('headache fever'), true);
});

test('AIGameria routes to live external https://aigameria.com via single config flag while other domains remain native', () => {
  const gameria = getDomainExplorerConfig('gameria');
  assert.equal(gameria.externalUrl, 'https://aigameria.com');
  assert.equal(
    buildExternalExplorerUrl(gameria.externalUrl, 'aim assist'),
    'https://aigameria.com/?q=aim%20assist',
  );
  assert.equal(buildExternalExplorerUrl(gameria.externalUrl, '   '), 'https://aigameria.com');

  const nativeDomains: DomainId[] = ['medical', 'travel', 'pet', 'music', 'video'];
  for (const id of nativeDomains) {
    const cfg = getDomainExplorerConfig(id);
    assert.equal(cfg.externalUrl, undefined);
    assert.equal(buildExternalExplorerUrl(cfg.externalUrl, 'test'), null);
  }
});

test('all 5 native domains include exact required primary pills, sub-filters, and sample nodes', () => {
  assert.deepEqual(DOMAIN_EXPLORER_CONFIGS.medical.primaryCategories, [
    'All Care',
    'SYMPTOMS',
    'DERMA',
    'RX-MEDS',
    'LABS',
    'FIRST-AID',
  ]);
  assert.deepEqual(DOMAIN_EXPLORER_CONFIGS.travel.primaryCategories, [
    'All Routes',
    'FLIGHTS',
    'STAYS',
    'FOOD-MAP',
    'VISA',
    'BUDGET',
  ]);
  assert.deepEqual(DOMAIN_EXPLORER_CONFIGS.pet.primaryCategories, [
    'All Care',
    'NUTRITION',
    'TRAINING',
    'BEHAVIOR',
    'VET-CARE',
    'PARKS',
  ]);
  assert.deepEqual(DOMAIN_EXPLORER_CONFIGS.music.primaryCategories, [
    'All Sounds',
    'MOOD-MIX',
    'FOCUS-432',
    'VINYL',
    'PODCAST',
    'LIVE-ROOM',
  ]);
  assert.deepEqual(DOMAIN_EXPLORER_CONFIGS.video.primaryCategories, [
    'All Titles',
    'MOVIES',
    'SERIES',
    'ANIME',
    'LOCATIONS',
    'WATCH-PARTY',
  ]);

  const requiredTitles: Record<Exclude<DomainId, 'gameria'>, string[]> = {
    medical: [
      'headache-fever-triage',
      'acne-barrier-protocol',
      'drug-interaction-check',
      'blood-panel-decode',
      'burn-wound-care',
      'sleep-fatigue-audit',
    ],
    travel: [
      'off-peak-fare-drop',
      'local-hidden-gems',
      'boutique-budget-stay',
      '48h-city-pass',
      'entry-checklist',
      'late-night-eats',
    ],
    pet: [
      'daily-kcal-portion',
      'bark-posture-decode',
      'leash-recall-drill',
      'vaccine-parasite-log',
      'fenced-play-zones',
      'anxiety-calm-routine',
    ],
    music: [
      'midnight-jazz-lounge',
      'theta-deep-flow',
      'analog-warmth-cratedig',
      'synced-listening-party',
      'tech-mindset-shorts',
      'rainy-ambient-drift',
    ],
    video: [
      'smart-thriller-under-2h',
      'iconic-real-film-spots',
      'synced-cinema-room',
      'cyberpunk-visual-epics',
      'binge-worthy-mini-series',
      'hidden-festival-gems',
    ],
  };

  for (const [id, titles] of Object.entries(requiredTitles) as [
    Exclude<DomainId, 'gameria'>,
    string[],
  ][]) {
    const cfg = getDomainExplorerConfig(id);
    assert.ok(cfg.nodes.length >= 12, `${id} should have rich realistic node density`);
    const existing = new Set(cfg.nodes.map((n) => n.title));
    for (const title of titles) {
      assert.ok(existing.has(title), `${id} missing required sample node ${title}`);
    }
  }
});

test('filterExplorerNodes combines primary pill, secondary sub-filter, and live text query', () => {
  const med = getDomainExplorerConfig('medical');
  const byQuery = filterExplorerNodes(med.nodes, med.allPrimaryLabel, med.allPrimaryLabel, 'All', 'headache');
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].title, 'headache-fever-triage');

  const byPrimary = filterExplorerNodes(med.nodes, 'DERMA', med.allPrimaryLabel, 'All', '');
  assert.ok(byPrimary.length >= 2);
  assert.equal(byPrimary.every((n) => n.category === 'DERMA'), true);

  const bySub = filterExplorerNodes(med.nodes, med.allPrimaryLabel, med.allPrimaryLabel, 'Pharmacy', '');
  assert.ok(bySub.length >= 2);
  assert.equal(bySub.every((n) => n.subFilters.includes('Pharmacy')), true);
});
