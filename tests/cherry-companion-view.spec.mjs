import test from 'node:test';
import assert from 'node:assert/strict';
import { getCherryFollowOffset, buildCherryReply } from '../cherry-companion-view.js';

test('Cherry follows behind and to the explorer right relative to heading', () => {
  const facingNorth = getCherryFollowOffset(0, 1.4, 0.8);
  assert.ok(Math.abs(facingNorth.x - 0.8) < 1e-9);
  assert.ok(Math.abs(facingNorth.z + 1.4) < 1e-9);
  const facingEast = getCherryFollowOffset(Math.PI / 2, 1.4, 0.8);
  assert.ok(Math.abs(facingEast.x + 1.4) < 1e-9);
  assert.ok(Math.abs(facingEast.z + 0.8) < 1e-9);
});

test('Cherry can describe an authored greeting without inventing world events', () => {
  assert.match(buildCherryReply({ text: 'hello' }), /Hi|Hello/i);
});

test('Cherry talks about her current interest and next curiosity', () => {
  const reply = buildCherryReply({
    text: 'what are you interested in',
    profile: { currentFocus: 'ocean' },
    goals: [{ text: 'Find a new tide pool.' }],
  });
  assert.match(reply, /ocean/i);
  assert.match(reply, /tide pool/i);
});

test('Cherry reports a real journal entry instead of fabricating a discovery', () => {
  const reply = buildCherryReply({
    text: 'what have you found',
    journal: [{ title: 'Hidden watercourse', text: 'A narrow passage curves behind the cave wall.' }],
  });
  assert.match(reply, /Hidden watercourse/);
  assert.match(reply, /narrow passage/);
  assert.doesNotMatch(reply, /I found a dragon/i);
});

test('Cherry is honest when she has no memories or goals yet', () => {
  assert.match(buildCherryReply({ text: 'what have you found' }), /haven.?t.*discover/i);
  assert.match(buildCherryReply({ text: 'what should we explore' }), /still looking|haven't.*goal/i);
});

test('unknown questions receive a warm, non-omniscient fallback', () => {
  const reply = buildCherryReply({ text: 'what is beyond the moon?' });
  assert.match(reply, /still learning|not sure/i);
});


test('Cherry can describe her current emotion honestly and warmly', () => {
  assert.match(buildCherryReply({ text: 'how do you feel', mood: 'curious' }), /curiosity|curious/i);
  assert.match(buildCherryReply({ text: 'how are you', mood: 'surprised' }), /surprise|surprises|jolt/i);
  assert.match(buildCherryReply({ text: 'what is your mood', mood: 'proud' }), /proud/i);
});

test('Cherry keeps her existing follow offset while gaining an independent summon entry point', () => {
  const offset = getCherryFollowOffset(0, 1.1, 0.82);
  assert.ok(Math.abs(offset.x - 0.82) < 1e-9);
  assert.ok(Math.abs(offset.z + 1.1) < 1e-9);
});

test('live Coastline world observations trigger Cherry expressions and walking animation', async () => {
  const fs = await import('node:fs/promises');
  const game = await fs.readFile(new URL('../game-v3.html', import.meta.url), 'utf8');
  assert.match(game, /window\.__coastlineCherryView\?\.react\(type\)/);
  assert.match(game, /cherryView\.update\(now,\{moving:player\.mode==='walk'/);
  assert.match(game, /summon:\(\)=>cherryView\.summon\(\)/);
});


test('Cherry has a small independent life while the player is idle and returns when called', async () => {
  const fs = await import('node:fs/promises');
  const view = await fs.readFile(new URL('../cherry-companion-view.js', import.meta.url), 'utf8');
  assert.match(view, /nextWanderAt/);
  assert.match(view, /activity = 'exploring'/);
  assert.match(view, /activity = 'nearby'/);
  assert.match(view, /wanderTarget\.x - sprite\.position\.x/);
  assert.match(view, /summon\(\) \{ summonCherry\(\); activity = 'nearby'/);
  assert.match(view, /What are you doing\?/);
});

test('Cherry can explain her independent exploring and reassure the player she stays close', () => {
  assert.match(buildCherryReply({ text: 'what are you doing', activity: 'exploring' }), /wandered over|spotted something/i);
  assert.match(buildCherryReply({ text: 'come here' }), /catch up|right beside/i);
});
