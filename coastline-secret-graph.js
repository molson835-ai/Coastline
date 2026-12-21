// Coastline's pure, validated secret progression graph.
// This module owns progression rules only; world interactions and persistence are adapters.

const freezeList = value => Object.freeze([...(Array.isArray(value) ? value : [])]);

function freezeStage(stage) {
  return Object.freeze({
    ...stage,
    regions: freezeList(stage.regions),
    requires: freezeList(stage.requires),
    requiresFlags: freezeList(stage.requiresFlags),
    unlockFlags: freezeList(stage.unlockFlags),
    action: Object.freeze({ ...stage.action }),
  });
}

export const COASTLINE_SECRET_GRAPHS = Object.freeze([
  Object.freeze({
    id: 'creekside-lights',
    title: 'Lights Beyond the Creek',
    stages: Object.freeze([
      freezeStage({
        id: 'distant-glimmer',
        clue: 'A light appears beyond the creek where no road is marked.',
        regions: ['countryside'],
        requires: [],
        requiresFlags: [],
        action: { type: 'observe', targetId: 'creekside-light' },
        unlockFlags: ['creekside-light-observed'],
      }),
      freezeStage({
        id: 'radio-fragment',
        clue: 'A broken radio repeats a road number, then falls silent.',
        regions: ['countryside'],
        requires: ['distant-glimmer'],
        requiresFlags: ['creekside-light-observed'],
        action: { type: 'inspect', targetId: 'creekside-radio' },
        unlockFlags: ['creekside-radio-decoded'],
      }),
      freezeStage({
        id: 'old-access-road',
        clue: 'The road number leads to a neglected access road hidden behind the trees.',
        regions: ['countryside'],
        requires: ['radio-fragment'],
        requiresFlags: ['creekside-radio-decoded'],
        action: { type: 'discover', targetId: 'old-access-road' },
        unlockFlags: ['creekside-shortcut-open', 'creekside-overlook-revealed'],
      }),
    ]),
  }),
]);

function validateDefinitions(definitions) {
  if (!Array.isArray(definitions) || definitions.length === 0) {
    throw new TypeError('Secret graph definitions must be a non-empty array');
  }
  const secretIds = new Set();
  for (const secret of definitions) {
    if (!secret || typeof secret.id !== 'string' || !secret.id.trim()) {
      throw new TypeError('Every secret requires a stable id');
    }
    if (secretIds.has(secret.id)) throw new Error('duplicate secret id: ' + secret.id);
    secretIds.add(secret.id);
    if (!Array.isArray(secret.stages) || secret.stages.length === 0) {
      throw new TypeError('Secret ' + secret.id + ' must define stages');
    }
    const stages = new Map();
    for (const stage of secret.stages) {
      if (!stage || typeof stage.id !== 'string' || !stage.id.trim()) {
        throw new TypeError('Every stage requires a stable id');
      }
      if (stages.has(stage.id)) throw new Error('duplicate stage id in ' + secret.id + ': ' + stage.id);
      if (!stage.action || typeof stage.action.type !== 'string' || !stage.action.type.trim()
        || typeof stage.action.targetId !== 'string' || !stage.action.targetId.trim()) {
        throw new TypeError('Stage ' + stage.id + ' requires an explicit action type and targetId');
      }
      for (const field of ['requires', 'regions', 'requiresFlags', 'unlockFlags']) {
        if (stage[field] !== undefined && (!Array.isArray(stage[field])
          || stage[field].some(value => typeof value !== 'string' || !value.trim()))) {
          throw new TypeError('Stage ' + stage.id + ' has invalid ' + field);
        }
      }
      stages.set(stage.id, stage);
    }
    for (const stage of secret.stages) {
      for (const requiredId of stage.requires ?? []) {
        if (!stages.has(requiredId)) throw new Error('unknown prerequisite ' + requiredId + ' in ' + secret.id);
      }
    }
    const visiting = new Set(), visited = new Set();
    const visit = id => {
      if (visiting.has(id)) throw new Error('prerequisite cycle in ' + secret.id);
      if (visited.has(id)) return;
      visiting.add(id);
      for (const requiredId of stages.get(id).requires ?? []) visit(requiredId);
      visiting.delete(id);
      visited.add(id);
    };
    for (const id of stages.keys()) visit(id);
  }
  return definitions;
}

function normalizeDefinitions(definitions) {
  validateDefinitions(definitions);
  return Object.freeze(definitions.map(secret => Object.freeze({
    id: secret.id,
    title: String(secret.title || secret.id),
    stages: Object.freeze(secret.stages.map(freezeStage)),
  })));
}

export function createSecretGraph({ definitions = COASTLINE_SECRET_GRAPHS, initialState = {} } = {}) {
  const normalized = normalizeDefinitions(definitions);
  const secretById = new Map(normalized.map(secret => [secret.id, secret]));
  const completed = new Map(normalized.map(secret => [secret.id, new Set()]));
  const flags = new Map();

  if (initialState?.flags && typeof initialState.flags === 'object' && !Array.isArray(initialState.flags)) {
    for (const [id, value] of Object.entries(initialState.flags)) if (value === true) flags.set(id, true);
  }
  const savedCompleted = initialState?.completed;
  if (savedCompleted && typeof savedCompleted === 'object' && !Array.isArray(savedCompleted)) {
    for (const secret of normalized) {
      const saved = new Set(Array.isArray(savedCompleted[secret.id]) ? savedCompleted[secret.id] : []);
      const accepted = completed.get(secret.id);
      let changed = true;
      while (changed) {
        changed = false;
        for (const stage of secret.stages) {
          if (!saved.has(stage.id) || accepted.has(stage.id)) continue;
          if ((stage.requires ?? []).every(id => accepted.has(id))) {
            accepted.add(stage.id);
            for (const flag of stage.unlockFlags) flags.set(flag, true);
            changed = true;
          }
        }
      }
    }
  }

  const completedStageIds = secretId => {
    const secret = secretById.get(secretId);
    if (!secret) return [];
    const state = completed.get(secretId);
    return secret.stages.filter(stage => state.has(stage.id)).map(stage => stage.id);
  };

  const stageReady = (secret, stage, context = {}) => {
    const state = completed.get(secret.id);
    if (!(stage.requires ?? []).every(id => state.has(id))) return false;
    if (stage.regions.length && !stage.regions.includes(context.region)) return false;
    const contextFlags = context.flags && typeof context.flags === 'object' ? context.flags : {};
    if (!stage.requiresFlags.every(id => flags.get(id) === true || contextFlags[id] === true)) return false;
    return true;
  };

  return Object.freeze({
    availableStages(context = {}) {
      const secrets = context.secretId ? [secretById.get(context.secretId)].filter(Boolean) : normalized;
      const result = [];
      for (const secret of secrets) {
        const state = completed.get(secret.id);
        for (const stage of secret.stages) {
          if (state.has(stage.id) || !stageReady(secret, stage, context)) continue;
          result.push(Object.freeze({
            secretId: secret.id,
            title: secret.title,
            stageId: stage.id,
            clue: stage.clue,
            action: stage.action,
          }));
        }
      }
      return Object.freeze(result);
    },
    completeStage({ secretId, stageId, action, region, flags: contextFlags } = {}) {
      const secret = secretById.get(secretId);
      if (!secret) return Object.freeze({ status: 'unknown-secret', secretId, stageId });
      const stage = secret.stages.find(item => item.id === stageId);
      if (!stage) return Object.freeze({ status: 'unknown-stage', secretId, stageId });
      const state = completed.get(secretId);
      if (state.has(stageId)) return Object.freeze({ status: 'duplicate', secretId, stageId, unlockedFlags: Object.freeze([]) });
      if (!(stage.requires ?? []).every(id => state.has(id))) return Object.freeze({ status: 'locked', secretId, stageId });
      if (stage.regions.length && !stage.regions.includes(region)) return Object.freeze({ status: 'wrong-region', secretId, stageId });
      const suppliedFlags = contextFlags && typeof contextFlags === 'object' ? contextFlags : {};
      if (!stage.requiresFlags.every(id => flags.get(id) === true || suppliedFlags[id] === true)) {
        return Object.freeze({ status: 'missing-requirement', secretId, stageId });
      }
      if (action?.type !== stage.action.type || action?.targetId !== stage.action.targetId) {
        return Object.freeze({ status: 'invalid-action', secretId, stageId });
      }
      state.add(stageId);
      for (const flag of stage.unlockFlags) flags.set(flag, true);
      return Object.freeze({
        status: 'completed',
        secretId,
        stageId,
        unlockedFlags: freezeList(stage.unlockFlags),
        completedStageIds: Object.freeze(completedStageIds(secretId)),
      });
    },
    completedStageIds,
    getFlag(id, fallback = false) {
      return flags.has(id) ? flags.get(id) : fallback;
    },
    snapshot() {
      const savedCompleted = {};
      for (const secret of normalized) {
        const ids = completedStageIds(secret.id);
        if (ids.length) savedCompleted[secret.id] = ids;
      }
      return {
        version: 1,
        completed: savedCompleted,
        flags: Object.fromEntries([...flags.entries()].sort(([a], [b]) => a.localeCompare(b))),
      };
    },
  });
}
