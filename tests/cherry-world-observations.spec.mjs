import test from 'node:test';
import assert from 'node:assert/strict';
import { createCherryWorldObservations } from '../cherry-world-observations.js';

function harness() {
  const events = [];
  const observer = createCherryWorldObservations({
    recordObservation(event) { events.push(event); return { status: 'recorded', event }; },
  });
  return { observer, events };
}

test('wildlife is recorded only on foot and within the configured distance', () => {
  const { observer, events } = harness();
  assert.equal(observer.wildlife({ id: 'horse-1', kind: 'horse', location: 'countryside', distance: 7.5, mode: 'walk' }).status, 'recorded');
  assert.equal(observer.wildlife({ id: 'horse-2', kind: 'horse', location: 'countryside', distance: 7.5, mode: 'vehicle' }).status, 'ignored');
  assert.equal(observer.wildlife({ id: 'horse-3', kind: 'horse', location: 'countryside', distance: 8.1, mode: 'walk' }).status, 'ignored');
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'wildlife_observed');
  assert.deepEqual(events[0].tags, ['wildlife']);
});

test('one wildlife encounter cannot be recorded repeatedly in the same session', () => {
  const { observer, events } = harness();
  observer.wildlife({ id: 'ostrich-1', kind: 'ostrich', location: 'port', distance: 2, mode: 'walk' });
  assert.equal(observer.wildlife({ id: 'ostrich-1', kind: 'ostrich', location: 'port', distance: 2, mode: 'walk' }).reason, 'duplicate-event');
  assert.equal(events.length, 1);
});

test('resident conversation is recorded only for a valid named interaction', () => {
  const { observer, events } = harness();
  assert.equal(observer.conversation({ id: 'ped-4', name: 'Mara', location: 'Main Street' }).status, 'recorded');
  assert.equal(observer.conversation({ id: '', name: 'Mara', location: 'Main Street' }).status, 'ignored');
  assert.equal(events[0].type, 'resident_conversation');
  assert.deepEqual(events[0].tags, ['local_people']);
});

test('confirmed landmarks and secrets have distinct grounded observation types', () => {
  const { observer, events } = harness();
  observer.landmark({ id: 'harbor-overlook', title: 'Harbor Overlook', location: 'waterfront' });
  observer.landmark({ id: 'hidden-cove', title: 'Hidden Cove', location: 'waterfront', secret: true });
  assert.equal(events[0].type, 'landmark_visited');
  assert.equal(events[1].type, 'secret_discovered');
  assert.deepEqual(events[1].tags, ['hidden_places', 'coastal_history']);
});

test('environment observations require a meaningful weather or daylight phase', () => {
  const { observer, events } = harness();
  assert.equal(observer.environment({ id: 'cycle-1', location: 'waterfront' }).status, 'ignored');
  observer.environment({ id: 'rain-start', weather: 'rain', location: 'waterfront' });
  observer.environment({ id: 'sunset-start', phase: 'sunset', location: 'waterfront' });
  assert.equal(events.length, 2);
  assert.equal(events[0].type, 'environment_observed');
  assert.deepEqual(events[0].tags, ['weather']);
  assert.deepEqual(events[1].tags, ['night_sky']);
});

test('invalid and duplicate events never reach the persistence callback', () => {
  const { observer, events } = harness();
  observer.wildlife({ id: 'bad', kind: '', location: 'waterfront', distance: 1, mode: 'walk' });
  observer.conversation({ id: 'npc-1', name: '', location: 'waterfront' });
  observer.landmark({ id: 'spot-1', title: '', location: 'waterfront' });
  observer.environment({ id: 'same', weather: 'rain', location: 'waterfront' });
  observer.environment({ id: 'same', weather: 'rain', location: 'waterfront' });
  assert.equal(events.length, 1);
});
