// Original 8-bit Cherry companion renderer and grounded local chat.
import { CHERRY_DEFAULT_PROFILE } from './cherry-companion-engine.js';

export function getCherryFollowOffset(heading, distance = 1.4, side = 0.8) {
  const angle = Number.isFinite(heading) ? heading : 0;
  const behind = angle + Math.PI;
  const right = angle + Math.PI / 2;
  const safeDistance = Number.isFinite(distance) ? Math.max(0, distance) : 1.4;
  const safeSide = Number.isFinite(side) ? side : 0.8;
  return {
    x: Math.sin(behind) * safeDistance + Math.sin(right) * safeSide,
    z: Math.cos(behind) * safeDistance + Math.cos(right) * safeSide,
  };
}

export function buildCherryReply({ text = '', profile = {}, journal = [], goals = [], mood = 'happy', activity = 'nearby' } = {}) {
  const question = String(text).trim().toLowerCase();
  if (/how do you feel|how are you|your mood|feeling right now/.test(question)) {
    const feelings = { happy: 'I feel bright and bouncy! I’m glad we get to explore together.', curious: 'My curiosity is doing little somersaults. I wonder what is around the next corner.', surprised: 'Oh! That gave me a tiny jolt. I love when Coastline surprises us.', proud: 'I feel proud of what we found together. I’m saving this moment in my little heart.', thoughtful: 'I’m feeling thoughtful. There are so many little stories tucked around this coast.' };
    return feelings[mood] || feelings.happy;
  }
  if (/^(hi|hello|hey|hiya|good morning|good evening)\b/.test(question)) {
    return 'Hi! I’m Cherry. I’m so happy you’re here. Where shall we wander today?';
  }
  if (/interest|curious|favorite|favourite|like to learn/.test(question)) {
    const focus = String(profile.currentFocus || '').replaceAll('_', ' ');
    const nextGoal = goals.find(goal => goal?.status !== 'completed');
    if (focus) return nextGoal?.text
      ? 'I’ve been getting curious about ' + focus + '. ' + nextGoal.text
      : 'I’ve been getting curious about ' + focus + '. I wonder what else we might find.';
    return 'I’m still discovering what I love most about Coastline. Give me a few adventures and I’ll start to develop favorites!';
  }
  if (/found|discover|journal|remember|memory|memories/.test(question)) {
    const latest = [...journal].reverse().find(entry => entry?.text || entry?.title);
    if (latest) return 'I wrote this in my journal: ' + (latest.title ? latest.title + ' — ' : '') + (latest.text || 'A moment worth remembering.');
    return 'I haven’t made any discoveries yet. Let’s go exploring together!';
  }
  if (/explor|where.*go|what.*next|goal|plan/.test(question)) {
    const nextGoal = goals.find(goal => goal?.status !== 'completed');
    if (nextGoal?.text) return 'I have a little idea: ' + nextGoal.text;
    return 'I’m still looking for my next little mystery. Maybe we should wander somewhere we haven’t visited yet?';
  }
  if (/what are you doing|where did you go|what are you up to/.test(question)) {
    if (activity === 'exploring') return 'I spotted something interesting nearby, so I wandered over for a closer look. I’m still close!';
    if (activity === 'resting') return 'I’m taking a tiny breather and enjoying the view. It’s nice just being here with you.';
    return 'I’m keeping you company and looking around. There’s always something small worth noticing!';
  }
  if (/come here|follow me|where are you/.test(question)) return 'Coming! I like having little adventures on my own, but I’m always happy to catch up with you.';
  if (/who are you|your name|what are you/.test(question)) {
    return 'I’m Cherry! I’m Coastline’s little resident explorer. I keep a journal, collect curiosities, and love finding places with stories.';
  }
  return 'That’s an interesting thought! I’m still learning how to talk about everything. I can tell you about my interests, my journal, or what I hope we explore next.';
}

function paintCherry(canvas, mood = 'happy', blink = false, step = 0) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 32, 32);
  const pixel = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const outline = '#6f263b', red = '#e84c61', deep = '#bd304c', light = '#ff9aaa';
  const green = '#70bd75', leaf = '#347a59', cream = '#fff3e8', eye = '#45263a';
  // Tiny leaf and stem.
  pixel(15, 3, 3, 4, leaf); pixel(17, 2, 5, 2, green); pixel(20, 3, 3, 2, green);
  pixel(14, 5, 4, 2, green); pixel(16, 6, 2, 3, leaf);
  // Cherry-shaped body, deliberately built on a crisp 32px grid.
  pixel(10, 8, 12, 2, outline); pixel(7, 10, 18, 3, outline);
  pixel(5, 13, 22, 8, outline); pixel(7, 21, 18, 4, outline);
  pixel(10, 25, 12, 2, outline); pixel(13, 27, 6, 2, outline);
  pixel(10, 10, 12, 2, red); pixel(8, 12, 16, 3, red);
  pixel(7, 15, 18, 5, red); pixel(9, 20, 14, 4, red);
  pixel(12, 24, 8, 2, deep); pixel(14, 26, 4, 1, deep);
  // Gloss and expressive cheeks.
  pixel(9, 13, 3, 2, light); pixel(11, 12, 2, 1, cream);
  pixel(8, 18, 3, 2, light); pixel(21, 18, 3, 2, light);
  if (blink || mood === 'happy') {
    pixel(10, 16, 4, 1, eye); pixel(18, 16, 4, 1, eye);
    pixel(11, 15, 2, 1, eye); pixel(19, 15, 2, 1, eye);
  } else if (mood === 'surprised') {
    pixel(10, 14, 4, 6, eye); pixel(18, 14, 4, 6, eye);
    pixel(11, 15, 2, 2, cream); pixel(19, 15, 2, 2, cream);
  } else if (mood === 'curious') {
    pixel(10, 15, 3, 5, eye); pixel(19, 14, 3, 5, eye);
    pixel(11, 15, 1, 1, cream); pixel(20, 14, 1, 1, cream);
  } else if (mood === 'proud') {
    pixel(10, 16, 4, 3, eye); pixel(18, 16, 4, 3, eye);
    pixel(11, 16, 1, 1, cream); pixel(19, 16, 1, 1, cream);
  } else {
    pixel(11, 15, 2, 4, eye); pixel(19, 15, 2, 4, eye);
    pixel(11, 15, 1, 1, cream); pixel(19, 15, 1, 1, cream);
  }
  // Mood-specific mouth: surprised O, delighted smile, or thoughtful little line.
  if (mood === 'surprised') { pixel(14, 21, 4, 3, eye); pixel(15, 22, 2, 1, light); }
  else if (mood === 'curious') { pixel(14, 22, 4, 1, eye); pixel(17, 21, 1, 1, eye); }
  else if (mood === 'proud') { pixel(14, 21, 5, 2, eye); pixel(15, 22, 3, 1, light); }
  else { pixel(15, 22, 2, 1, eye); pixel(14, 21, 1, 1, eye); pixel(17, 21, 1, 1, eye); }
  // Tiny alternating feet make her feel alive while travelling.
  if (step % 2) { pixel(9, 28, 4, 2, outline); pixel(19, 28, 2, 1, outline); }
  else { pixel(10, 28, 3, 2, outline); pixel(18, 28, 4, 2, outline); }
  pixel(11, 28, 2, 1, light); pixel(20, 28, 2, 1, light);
  // Sparkles change with mood, but remain part of the low-cost pixel sprite.
  pixel(3, 11, 1, 3, cream); pixel(2, 12, 3, 1, cream);
  if (mood === 'surprised' || mood === 'proud') { pixel(27, 8, 1, 4, cream); pixel(26, 9, 3, 1, cream); }
  else { pixel(27, 22, 1, 3, cream); pixel(26, 23, 3, 1, cream); }
}
function element(documentRef, tag, className, text) {
  const node = documentRef.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createCherryCompanionView({ THREE, avatar, companion, documentRef = globalThis.document } = {}) {
  if (!THREE || !avatar || !companion || !documentRef) throw new TypeError('Cherry view requires THREE, avatar, companion, and document');
  const canvas = documentRef.createElement('canvas');
  canvas.width = 32; canvas.height = 32;
  let mood = 'happy';
  let moodUntil = 0;
  let lastPaintKey = '';
  let activity = 'nearby';
  let wanderTarget = { x: 0.82, z: -1.1 };
  let nextWanderAt = 0;
  let playerMoving = false;
  paintCherry(canvas, mood);
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, alphaTest: 0.08 });
  const sprite = new THREE.Sprite(material);
  sprite.name = 'coastline-cherry-companion';
  sprite.scale.set(0.9, 0.9, 1);
  const follow = getCherryFollowOffset(0, 1.1, 0.82);
  sprite.position.set(follow.x, 1.24, follow.z);
  sprite.renderOrder = 12;
  sprite.userData.isCherryCompanion = true;
  // Generic gameplay raycasters may not carry a camera; Cherry is decorative, never a pick target.
  sprite.raycast = () => {};
  avatar.add(sprite);

  const style = element(documentRef, 'style');
  style.textContent = `
    .cherry-toggle{position:fixed;right:16px;bottom:22px;z-index:12;width:58px;height:58px;border:2px solid #ffc0ca;border-radius:19px;background:linear-gradient(145deg,#ff8b9e,#d93f62);color:#fff;font-size:27px;box-shadow:0 5px 20px #0008;cursor:pointer;touch-action:manipulation}
    .cherry-toggle[aria-expanded="true"]{outline:3px solid #ffe0e7;outline-offset:2px}
    .cherry-chat{position:fixed;right:12px;bottom:92px;z-index:13;width:min(340px,calc(100vw - 24px));max-height:min(390px,52vh);display:flex;flex-direction:column;overflow:hidden;border:1px solid #ff9aaa88;border-radius:17px;background:#241d2af5;color:#fff2f4;box-shadow:0 14px 40px #000b;font:13px/1.45 system-ui,sans-serif;backdrop-filter:blur(12px)}
    .cherry-chat[hidden]{display:none}
    .cherry-chat-head{display:flex;align-items:center;justify-content:space-between;padding:11px 13px;background:linear-gradient(110deg,#79344f,#4a2c48);border-bottom:1px solid #ffb4c344}
    .cherry-chat-head strong{font-size:15px;letter-spacing:.04em}.cherry-chat-head small{display:block;color:#ffd0d9;font-size:9px;letter-spacing:.12em}
    .cherry-chat-close{border:1px solid #ffffff55;border-radius:8px;background:#ffffff18;color:white;padding:3px 9px;font-size:19px}
    .cherry-messages{padding:12px;overflow:auto;display:flex;flex-direction:column;gap:8px;min-height:76px}
    .cherry-message{max-width:92%;padding:8px 10px;border-radius:12px;background:#523448;color:#fff0f3;overflow-wrap:anywhere}
    .cherry-message.player{align-self:flex-end;background:#31525a;color:#e7fcff}
    .cherry-quick{display:flex;flex-wrap:wrap;gap:6px;padding:0 11px 9px}
    .cherry-quick button{border:1px solid #ff9aaa66;border-radius:999px;background:#492b40;color:#ffdbe2;padding:6px 9px;font-size:10px}
    .cherry-compose{display:flex;gap:7px;padding:10px;border-top:1px solid #ffffff22;background:#17151f}
    .cherry-compose input{min-width:0;flex:1;border:1px solid #ffffff3a;border-radius:10px;background:#fff;color:#24202a;padding:10px;font-size:16px}
    .cherry-compose button{border:0;border-radius:10px;background:#ed7189;color:#351a28;padding:0 13px;font-weight:800}
    @media(max-width:760px){.cherry-toggle{right:13px;bottom:208px;width:54px;height:54px}.cherry-chat{right:10px;bottom:270px;max-height:43vh;width:min(340px,calc(100vw - 20px))}}
    @media(prefers-reduced-motion:reduce){.cherry-toggle{transition:none}}
  `;
  documentRef.head.append(style);

  const toggle = element(documentRef, 'button', 'cherry-toggle', '🍒');
  toggle.id = 'cherryCompanionButton';
  toggle.type = 'button';
  toggle.title = 'Talk with Cherry';
  toggle.setAttribute('aria-label', 'Talk with Cherry');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'cherryCompanionChat');

  const panel = element(documentRef, 'section', 'cherry-chat');
  panel.id = 'cherryCompanionChat';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Chat with Cherry');
  const header = element(documentRef, 'header', 'cherry-chat-head');
  const heading = element(documentRef, 'div');
  const name = element(documentRef, 'strong', '', '🍒 Cherry');
  const subtitle = element(documentRef, 'small', '', 'HAPPY · YOUR LITTLE COASTLINE COMPANION');
  heading.append(name, subtitle);
  const close = element(documentRef, 'button', 'cherry-chat-close', '×');
  close.type = 'button'; close.setAttribute('aria-label', 'Close Cherry chat');
  header.append(heading, close);

  const messages = element(documentRef, 'div', 'cherry-messages');
  messages.setAttribute('aria-live', 'polite');
  const quick = element(documentRef, 'div', 'cherry-quick');
  const prompts = [
    ['interests', 'What are you curious about?'],
    ['journal', 'What have you found?'],
    ['goals', 'What should we explore?'],\n    ['summon', 'Come here!'],\n    ['activity', 'What are you doing?'],
  ];
  const addMessage = (who, text) => {
    const message = element(documentRef, 'div', 'cherry-message' + (who === 'player' ? ' player' : ''), text);
    messages.append(message);
    while (messages.children.length > 24) messages.firstElementChild.remove();
    messages.scrollTop = messages.scrollHeight;
  };
  const reply = text => buildCherryReply({
    text,
    profile: companion.profile(),
    journal: companion.journal(),
    goals: companion.goals(),
  });
  const summonCherry = () => {
    mood = 'happy';
    moodUntil = (globalThis.performance?.now?.() ?? Date.now()) + 1800;
    const offset = getCherryFollowOffset(0, 1.1, 0.82);
    sprite.position.x = offset.x;
    sprite.position.z = offset.z;
    subtitle.textContent = 'HERE I AM! · YOUR LITTLE COASTLINE COMPANION';
    lastPaintKey = '';
  };
  const send = text => {
    const clean = String(text ?? '').trim().slice(0, 240);
    if (!clean) return;
    addMessage('player', clean);
    addMessage('cherry', reply(clean));
  };
  for (const [kind, label] of prompts) {
    const button = element(documentRef, 'button', '', label);
    button.type = 'button'; button.dataset.cherryPrompt = kind;
    button.addEventListener('click', () => { if (kind === 'summon') summonCherry(); send(kind === 'interests' ? 'What are you interested in?' : kind === 'journal' ? 'What have you found?' : kind === 'summon' ? 'Come here!' : kind === 'activity' ? 'What are you doing?' : 'What should we explore?'); });
    quick.append(button);
  }

  const form = element(documentRef, 'form', 'cherry-compose');
  const input = element(documentRef, 'input');
  input.type = 'text'; input.maxLength = 240; input.placeholder = 'Say something to Cherry…';
  input.setAttribute('aria-label', 'Message Cherry');
  const submit = element(documentRef, 'button', '', 'SEND');
  submit.type = 'submit';
  form.append(input, submit);
  panel.append(header, messages, quick, form);
  documentRef.body.append(toggle, panel);
  addMessage('cherry', CHERRY_DEFAULT_PROFILE.greeting);

  const setOpen = open => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) input.focus();
  };
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  close.addEventListener('click', () => setOpen(false));
  form.addEventListener('submit', event => {
    event.preventDefault();
    send(input.value);
    input.value = '';
  });

  return Object.freeze({
    sprite,
    open() { setOpen(true); },
    react(eventType = 'quiet_observation') {
      const reactions = {
        secret_discovered: 'surprised',
        wildlife_observed: 'curious',
        player_helped_resident: 'proud',
        resident_conversation: 'happy',
        landmark_visited: 'curious',
        environment_observed: 'thoughtful',
        difficult_route_explored: 'proud',
        playful_moment: 'happy',
      };
      mood = reactions[eventType] || 'curious';
      moodUntil = (globalThis.performance?.now?.() ?? Date.now()) + 2600;
      subtitle.textContent = mood.toUpperCase() + ' · YOUR LITTLE COASTLINE COMPANION';
      lastPaintKey = '';
      return mood;
    },
    summon() { summonCherry(); activity = 'nearby'; playerMoving = false; },
    mood() { return mood; },
    update(timeMs = 0, { moving = false } = {}) {
      const time = Number.isFinite(timeMs) ? timeMs : 0;
      if (moodUntil && time > moodUntil) {
        mood = 'happy';
        moodUntil = 0;
        subtitle.textContent = 'HAPPY · YOUR LITTLE COASTLINE COMPANION';
      }
      const phase = time % 4300;
      const blink = phase < 125;
      const step = (moving || activity === 'exploring') ? Math.floor(time / 145) % 2 : 0;
      const bob = Math.sin(time * ((moving || activity === 'exploring') ? 0.012 : 0.0024)) * ((moving || activity === 'exploring') ? 0.11 : 0.055);
      playerMoving = moving;
      if (moving) {
        activity = 'nearby';
        wanderTarget = { x: 0.82, z: -1.1 };
      } else if (!panel.hidden) {
        activity = 'resting';
        wanderTarget = { x: 0.82, z: -1.1 };
      } else {
        if (!nextWanderAt || time >= nextWanderAt) {
          const angle = Math.sin(time * 0.00031) * 2.4;
          const radius = 1.0 + (Math.sin(time * 0.00017) + 1) * 0.48;
          wanderTarget = { x: Math.sin(angle) * radius, z: -Math.cos(angle) * radius };
          nextWanderAt = time + 4200 + Math.abs(Math.sin(time * 0.00023)) * 2800;
          activity = 'exploring';
          if (moodUntil < time) {
            mood = 'curious';
            moodUntil = time + 1800;
            subtitle.textContent = 'CURIOUS · TAKING A LITTLE LOOK AROUND';
          }
        }
      }
      const ease = moving ? 0.16 : 0.035;
      sprite.position.x += (wanderTarget.x - sprite.position.x) * ease;
      sprite.position.z += (wanderTarget.z - sprite.position.z) * ease;
      sprite.position.y = 1.24 + bob;
      sprite.scale.set(0.9 + ((moving || activity === 'exploring') ? Math.sin(time * 0.012) * 0.035 : 0), 0.9 + ((moving || activity === 'exploring') ? Math.cos(time * 0.012) * 0.045 : 0), 1);
      const paintKey = mood + ':' + blink + ':' + step;
      if (paintKey !== lastPaintKey) {
        lastPaintKey = paintKey;
        paintCherry(canvas, mood, blink, step);
        texture.needsUpdate = true;
      }
    },
    dispose() {
      sprite.parent?.remove(sprite);
      sprite.geometry.dispose();
      material.dispose();
      texture.dispose();
      style.remove();
      toggle.remove();
      panel.remove();
    },
  });
}
