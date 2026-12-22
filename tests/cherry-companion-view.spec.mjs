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
