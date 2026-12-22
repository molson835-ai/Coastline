// Cherry: Coastline's persistent, renderer-agnostic companion profile.
// This module records only evidence supplied by deterministic game systems.
// It deliberately makes no network or language-model calls.

export const CHERRY_STATE_VERSION = 1;
export const CHERRY_STORAGE_KEY = 'coastline-cherry-memory-v1';
export const CHERRY_INTERESTS = Object.freeze([
  'ocean', 'hidden_places', 'wildlife', 'old_buildings', 'local_people',
  'weather', 'music', 'vehicles', 'coastal_history', 'night_sky',
]);
export const CHERRY_TRAITS = Object.freeze([
  'curiosity', 'playfulness', 'kindness', 'courage', 'patience',
]);

const LIMITS = Object.freeze({ memories: 64, journal: 48, eventIds: 128, players: 12, goals: 8 });
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const cleanText = (value, max = 180) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
const cleanId = value => cleanText(value, 96).replace(/[^a-zA-Z0-9:_./-]/g, '');
const cleanKey = value => cleanText(value, 48).replace(/[^a-zA-Z0-9_-]/g, '');

export const CHERRY_DEFAULT_PROFILE = Object.freeze({
  id: 'cherry',
  name: 'Cherry',
  species: 'coastline-sprite',
  appearance: 'kawaii-8bit-cherry-v1',
  personality: Object.freeze({ curiosity: 0.72, playfulness: 0.68, kindness: 0.7, courage: 0.46, patience: 0.62 }),
  greeting: 'Oh! A new adventure? I was hoping you would come by.',
});

function freshState() {
  return {
    version: CHERRY_STATE_VERSION,
    character: { ...CHERRY_DEFAULT_PROFILE, personality: { ...CHERRY_DEFAULT_PROFILE.personality } },
    interests: Object.fromEntries(CHERRY_INTERESTS.map(topic => [topic, 0])),
    memories: [],
    journal: [],
    goals: [],
    relationships: {},
    seenEventIds: [],
    currentFocus: null,
    createdAt: 0,
    updatedAt: 0,
  };
}

function normalizeState(input) {
  const state = freshState();
  if (!input || typeof input !== 'object' || Array.isArray(input)) return state;
  const source = input.character && typeof input.character === 'object' ? input.character : {};
  state.character.personality = Object.fromEntries(CHERRY_TRAITS.map(trait => [
    trait, clamp(finite(source.personality?.[trait], state.character.personality[trait]), 0, 1),
  ]));
  state.interests = Object.fromEntries(CHERRY_INTERESTS.map(topic => [
    topic, clamp(finite(input.interests?.[topic]), 0, 100),
  ]));
  state.memories = Array.isArray(input.memories) ? input.memories.slice(-LIMITS.memories).map(item => ({
    id: cleanId(item?.id),
    type: cleanText(item?.type, 48),
    summary: cleanText(item?.summary, 180),
    location: cleanText(item?.location, 96),
    source: cleanText(item?.source, 48),
    time: Math.max(0, finite(item?.time)),
    confidence: clamp(finite(item?.confidence, 0.5), 0, 1),
    tags: Array.isArray(item?.tags) ? item.tags.filter(tag => CHERRY_INTERESTS.includes(tag)).slice(0, 4) : [],
  })).filter(item => item.id && item.type) : [];
  state.journal = Array.isArray(input.journal) ? input.journal.slice(-LIMITS.journal).map(item => ({
    id: cleanId(item?.id),
    title: cleanText(item?.title, 72),
    text: cleanText(item?.text, 240),
    time: Math.max(0, finite(item?.time)),
    topic: CHERRY_INTERESTS.includes(item?.topic) ? item.topic : null,
  })).filter(item => item.id && item.text) : [];
  state.goals = Array.isArray(input.goals) ? input.goals.slice(0, LIMITS.goals).map(item => ({
    id: cleanId(item?.id),
    topic: CHERRY_INTERESTS.includes(item?.topic) ? item.topic : null,
    text: cleanText(item?.text, 140),
    createdAt: Math.max(0, finite(item?.createdAt)),
    status: item?.status === 'completed' ? 'completed' : 'active',
  })).filter(item => item.id && item.topic && item.text) : [];
  const relationships = input.relationships && typeof input.relationships === 'object' ? Object.entries(input.relationships) : [];
  state.relationships = Object.fromEntries(relationships.slice(-LIMITS.players).map(([key, value]) => [
    cleanKey(key), clamp(finite(value), -100, 100),
  ]).filter(([key]) => key));
  state.seenEventIds = Array.isArray(input.seenEventIds) ? [...new Set(input.seenEventIds.map(cleanId).filter(Boolean))].slice(-LIMITS.eventIds) : [];
  state.currentFocus = CHERRY_INTERESTS.includes(input.currentFocus) ? input.currentFocus : null;
  state.createdAt = Math.max(0, finite(input.createdAt));
  state.updatedAt = Math.max(0, finite(input.updatedAt));
  return state;
}

const EVENT_PERSONALITY = Object.freeze({
  secret_discovered: { curiosity: 0.012, courage: 0.004 },
  wildlife_observed: { patience: 0.008, kindness: 0.003 },
  player_helped_resident: { kindness: 0.012 },
  playful_moment: { playfulness: 0.012 },
  difficult_route_explored: { courage: 0.01, curiosity: 0.004 },
  quiet_observation: { patience: 0.006, curiosity: 0.003 },
  resident_conversation: { kindness: 0.008, curiosity: 0.004 },
  landmark_visited: { curiosity: 0.008, patience: 0.004 },
  environment_observed: { patience: 0.006, curiosity: 0.003 },
});

const GOAL_TEXT = Object.freeze({
  ocean: 'Find a new place where the sea meets the shore.',
  hidden_places: 'Investigate a quiet corner that Coastline has not explained yet.',
  wildlife: 'Spend time observing the wildlife without disturbing it.',
  old_buildings: 'Learn the story behind an older building.',
  local_people: 'Listen for a story from someone who lives nearby.',
  weather: 'Watch how the coastline changes with the weather.',
  music: 'Find another place with an interesting sound or melody.',
  vehicles: 'Learn about a vehicle or an unusual route.',
  coastal_history: 'Look for a clue about Coastline’s past.',
  night_sky: 'Find a peaceful place to watch the night sky.',
});

export function createCherryCompanion({ initialState = null, maxMemories = LIMITS.memories, maxJournal = LIMITS.journal } = {}) {
  const state = normalizeState(initialState);
  const memoryCap = clamp(Math.floor(finite(maxMemories, LIMITS.memories)), 1, LIMITS.memories);
  const journalCap = clamp(Math.floor(finite(maxJournal, LIMITS.journal)), 1, LIMITS.journal);
  const seen = new Set(state.seenEventIds);

  function addJournal(id, title, text, time, topic = null) {
    if (state.journal.some(entry => entry.id === id)) return false;
    state.journal.push({ id, title: cleanText(title, 72), text: cleanText(text, 240), time: Math.max(0, finite(time)), topic });
    if (state.journal.length > journalCap) state.journal.splice(0, state.journal.length - journalCap);
    return true;
  }

  function refreshFocus() {
    const ranked = CHERRY_INTERESTS.map(topic => ({ topic, score: state.interests[topic] }))
      .sort((a, b) => b.score - a.score || a.topic.localeCompare(b.topic));
    state.currentFocus = ranked[0]?.score > 0 ? ranked[0].topic : null;
    const focus = ranked.find(item => item.score >= 3 && !state.goals.some(goal => goal.topic === item.topic && goal.status === 'active'));
    if (focus && state.goals.length < LIMITS.goals && !state.goals.some(goal => goal.topic === focus.topic)) {
      const id = 'cherry-goal-' + focus.topic;
      state.goals.push({ id, topic: focus.topic, text: GOAL_TEXT[focus.topic], createdAt: state.updatedAt, status: 'active' });
    }
  }

  return Object.freeze({
    observe(observation = {}) {
      const id = cleanId(observation.id);
      const type = cleanText(observation.type, 48);
      if (!id || !type || seen.has(id)) return { status: 'ignored', reason: !id || !type ? 'invalid-observation' : 'duplicate-event' };
      const tags = Array.isArray(observation.tags)
        ? [...new Set(observation.tags.filter(tag => CHERRY_INTERESTS.includes(tag)))].slice(0, 4)
        : [];
      const memory = {
        id, type, summary: cleanText(observation.summary, 180),
        location: cleanText(observation.location, 96),
        source: cleanText(observation.source ?? 'game-event', 48),
        time: Math.max(0, finite(observation.time)),
        confidence: clamp(finite(observation.confidence, 1), 0, 1),
        tags,
      };
      seen.add(id);
      state.seenEventIds.push(id);
      if (state.seenEventIds.length > LIMITS.eventIds) state.seenEventIds.splice(0, state.seenEventIds.length - LIMITS.eventIds);
      state.memories.push(memory);
      if (state.memories.length > memoryCap) state.memories.splice(0, state.memories.length - memoryCap);
      const weight = memory.confidence;
      for (const tag of tags) state.interests[tag] = clamp(state.interests[tag] + 1.25 * weight, 0, 100);
      for (const [trait, delta] of Object.entries(EVENT_PERSONALITY[type] ?? {})) {
        state.character.personality[trait] = clamp(state.character.personality[trait] + delta * weight, 0, 1);
      }
      state.createdAt = state.createdAt || memory.time;
      state.updatedAt = Math.max(state.updatedAt, memory.time);
      if (['secret_discovered', 'wildlife_observed', 'player_helped_resident', 'resident_conversation', 'landmark_visited', 'environment_observed', 'difficult_route_explored'].includes(type)) {
        const topic = tags[0] ?? null;
        addJournal('journal-' + id, topic ? topic.replaceAll('_', ' ') : 'A Coastline moment',
          memory.summary || 'Something worth remembering happened in Coastline.', memory.time, topic);
      }
      refreshFocus();
      return { status: 'recorded', memory: { ...memory } };
    },
    recordPlayerInteraction({ playerKey = 'local-player', type = 'met', time = 0, delta = 1 } = {}) {
      const key = cleanKey(playerKey);
      if (!key) return { status: 'ignored', reason: 'invalid-player-key' };
      const change = clamp(finite(delta), -5, 5);
      state.relationships[key] = clamp((state.relationships[key] ?? 0) + change, -100, 100);
      const entries = Object.entries(state.relationships);
      if (entries.length > LIMITS.players) {
        const keep = entries.slice(-LIMITS.players);
        state.relationships = Object.fromEntries(keep);
      }
      state.updatedAt = Math.max(state.updatedAt, Math.max(0, finite(time)));
      return { status: 'recorded', relationship: state.relationships[key], type: cleanText(type, 32) };
    },
    completeGoal(goalId, time = 0) {
      const goal = state.goals.find(item => item.id === cleanId(goalId));
      if (!goal || goal.status === 'completed') return false;
      goal.status = 'completed';
      state.updatedAt = Math.max(state.updatedAt, Math.max(0, finite(time)));
      addJournal('goal-' + goal.id, 'A little ambition', 'I followed one of my own curiosities and learned something new.', time, goal.topic);
      return true;
    },
    goals() { return state.goals.map(goal => ({ ...goal })); },
    memories() { return state.memories.map(memory => ({ ...memory, tags: [...memory.tags] })); },
    journal() { return state.journal.map(entry => ({ ...entry })); },
    profile() {
      return {
        ...state.character,
        personality: { ...state.character.personality },
        interests: Object.fromEntries(CHERRY_INTERESTS.map(topic => [topic, state.interests[topic]])),
        currentFocus: state.currentFocus,
        relationships: { ...state.relationships },
        goals: state.goals.map(goal => ({ ...goal })),
      };
    },
    snapshot() {
      return {
        version: CHERRY_STATE_VERSION,
        character: { ...state.character, personality: { ...state.character.personality } },
        interests: { ...state.interests },
        memories: state.memories.map(memory => ({ ...memory, tags: [...memory.tags] })),
        journal: state.journal.map(entry => ({ ...entry })),
        goals: state.goals.map(goal => ({ ...goal })),
        relationships: { ...state.relationships },
        seenEventIds: [...state.seenEventIds],
        currentFocus: state.currentFocus,
        createdAt: state.createdAt,
        updatedAt: state.updatedAt,
      };
    },
    rules() {
      return Object.freeze({
        version: CHERRY_STATE_VERSION,
        authority: 'game systems provide observations; Cherry stores bounded memory and develops interests/personality',
        inference: 'deterministic and evidence-backed; no omniscient observations',
        persistence: 'separate versioned local-browser profile; not cross-device or globally synchronized',
        budget: 'no network or model calls; no per-frame work',
        caps: { memories: memoryCap, journal: journalCap, eventIds: LIMITS.eventIds, players: LIMITS.players, goals: LIMITS.goals },
      });
    },
  });
}

export function loadCherryState(storage) {
  try {
    const raw = storage?.getItem?.(CHERRY_STORAGE_KEY);
    if (!raw) return { status: 'empty', state: freshState() };
    const parsed = JSON.parse(raw);
    if (parsed?.version !== CHERRY_STATE_VERSION) return { status: 'unsupported-version', state: freshState() };
    return { status: 'loaded', state: normalizeState(parsed) };
  } catch {
    return { status: 'unavailable-or-corrupt', state: freshState() };
  }
}

export function saveCherryState(storage, snapshot) {
  if (typeof storage?.setItem !== 'function') return { status: 'unavailable' };
  try {
    const normalized = normalizeState(snapshot);
    normalized.version = CHERRY_STATE_VERSION;
    storage?.setItem?.(CHERRY_STORAGE_KEY, JSON.stringify(normalized));
    return { status: 'saved' };
  } catch {
    return { status: 'unavailable' };
  }
}
