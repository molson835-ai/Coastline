// Deterministic, bounded adapters from verified Coastline events into Cherry memory.
// Callers must invoke these only at real gameplay boundaries, never from render loops.
const clean = (value, max = 96) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
const ignored = reason => ({ status: 'ignored', reason });

export function createCherryWorldObservations({ recordObservation, minWildlifeDistance = 8, maxRecentEvents = 128 } = {}) {
  if (typeof recordObservation !== 'function') throw new TypeError('recordObservation callback is required');
  const distanceLimit = Number.isFinite(minWildlifeDistance) ? Math.max(0, minWildlifeDistance) : 8;
  const eventLimit = Number.isFinite(maxRecentEvents) ? Math.max(1, Math.floor(maxRecentEvents)) : 128;
  const seen = new Set();
  const order = [];

  function record(event) {
    if (seen.has(event.id)) return ignored('duplicate-event');
    seen.add(event.id); order.push(event.id);
    if (order.length > eventLimit) seen.delete(order.shift());
    return recordObservation(event);
  }

  return Object.freeze({
    wildlife({ id, kind, location, distance, mode } = {}) {
      const key = clean(id), animal = clean(kind, 48), place = clean(location);
      if (!key || !animal || !place || mode !== 'walk' || !Number.isFinite(distance) || distance > distanceLimit || distance < 0) {
        return ignored('wildlife-not-observed');
      }
      return record({
        id: 'wildlife:' + key,
        type: 'wildlife_observed',
        summary: 'I spent a moment watching a ' + animal + ' near ' + place + '.',
        location: place,
        tags: ['wildlife'],
      });
    },
    conversation({ id, name, location } = {}) {
      const key = clean(id), resident = clean(name, 72), place = clean(location);
      if (!key || !resident || !place) return ignored('invalid-conversation');
      return record({
        id: 'conversation:' + key,
        type: 'resident_conversation',
        summary: 'I spoke with ' + resident + ' in ' + place + '.',
        location: place,
        tags: ['local_people'],
      });
    },
    landmark({ id, title, location, secret = false } = {}) {
      const key = clean(id), name = clean(title, 96), place = clean(location);
      if (!key || !name || !place) return ignored('invalid-landmark');
      return record({
        id: 'landmark:' + key,
        type: secret ? 'secret_discovered' : 'landmark_visited',
        summary: name,
        location: place,
        tags: secret ? ['hidden_places', 'coastal_history'] : ['coastal_history'],
      });
    },
    environment({ id, weather, phase, location } = {}) {
      const key = clean(id), place = clean(location), conditions = [];
      const sky = clean(weather, 24).toLowerCase();
      const time = clean(phase, 24).toLowerCase();
      if (sky) conditions.push(sky);
      if (time) conditions.push(time);
      if (!key || !place || !conditions.length) return ignored('invalid-environment-observation');
      const tags = [];
      if (sky) tags.push('weather');
      if (time && ['sunset', 'night', 'dusk'].includes(time)) tags.push('night_sky');
      if (!tags.length) tags.push('weather');
      return record({
        id: 'environment:' + key,
        type: 'environment_observed',
        summary: 'I noticed ' + conditions.join(' and ') + ' around ' + place + '.',
        location: place,
        tags,
      });
    },
  });
}
