// Arus Rempah — boot and conductor. Owns the run state machine (title → map →
// island → reward → map … → throne), the canvas render loop, keyboard/mouse
// input, and the translation of engine "beats" into particles, floating
// numbers, screen shake and synthesized sound. Screenshot modes (?shot=…)
// stage rich, real mid-run states so the game's own code renders its cover.

import { paintBackdrop, paintHero, paintEnemy, Fx, DECK_Y } from './art.js';
import { initAudio, setMuted, isMuted, sfx } from './audio.js';
import { EVENTS } from './data.js';
import {
  newRun, makeCard, startCombat, playCard, endTurn, canPlay, cardDef,
  combatRewards, gainRelic, randomRelic, draftChoices, genShop, nodeById,
} from './engine.js';
import * as ui from './ui.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '0', 10) || (Math.random() * 1e9) | 0;

let s = newRun(seed);
let selectedUid = null;
let mapViewOnly = false;
let busy = false;
const fx = new Fx();
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

// ---------- stage scaling ----------
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage); fitStage();

// ---------- render loop ----------
let startTime = performance.now();
function frame(now) {
  const t = (now - startTime) / 1000;
  ctx.save();
  if (fx.shake > 0.2) {
    ctx.translate((Math.random() - .5) * fx.shake, (Math.random() - .5) * fx.shake);
    fx.shake *= 0.86;
  }
  const bossHere = s.combat?.enemies.some(e => e.boss && !e.dead);
  paintBackdrop(ctx, t, bossHere ? 'boss' : 'sunset');
  if (s.combat && ['combat', 'reward'].includes(s.screen)) {
    const c = s.combat;
    paintHero(ctx, ui.HERO_POS.x, DECK_Y, t, c.heroPose, c.heroFlash > 0);
    c.enemies.forEach((e, i) => {
      if (e.dead) return;
      const pos = ui.enemyPos(i, c.enemies.length, e.boss);
      paintEnemy(ctx, e.kind, pos.x, DECK_Y, e.scale, t + i * 1.7, e.pose, e.flash > 0);
    });
    if (c.heroFlash > 0) c.heroFlash -= 0.06;
    for (const e of c.enemies) if (e.flash > 0) e.flash -= 0.06;
  } else if (!['title', 'map'].includes(s.screen)) {
    // between fights the runner waits at the rail, clear of the panel
    paintHero(ctx, 152, DECK_Y, t, 'idle', false);
  }
  fx.update(ctx);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function resetPosesLater() {
  setTimeout(() => {
    if (!s.combat) return;
    s.combat.heroPose = 'idle';
    for (const e of s.combat.enemies) e.pose = 'idle';
  }, 420);
}

// ---------- beats → juice ----------
function playBeats(beats) {
  let ended = null;
  for (const b of beats) {
    const c = s.combat;
    const ePos = e => ui.enemyPos(c.enemies.indexOf(e), c.enemies.length, e.boss);
    switch (b.k) {
      case 'play': sfx.card(); break;
      case 'draw': sfx.draw(); break;
      case 'shuffle': sfx.shuffle(); ui.toast('♻️ Discard pile shuffled into the deck'); break;
      case 'enemyHit': {
        const p = ePos(b.enemy);
        fx.slash(p.x, DECK_Y);
        fx.burst(p.x, DECK_Y - 110, b.source === 'Poison' ? '#7ac74f' : b.source === 'Burn' ? '#ff8c42' : '#e4572e', b.dmg >= 12 ? 26 : 15);
        fx.number(p.x, DECK_Y - 190, b.dmg > 0 ? `-${b.dmg}` : 'BLOCKED', b.dmg > 0 ? '#ffd94d' : '#bfe8f2', b.dmg >= 14);
        if (b.dmg >= 14) fx.shake = 9;
        sfx.slash(); sfx.hit(b.dmg >= 14);
        break;
      }
      case 'enemyDie': {
        const p = ePos(b.enemy);
        fx.burst(p.x, DECK_Y - 100, '#ffd94d', 42, 5);
        fx.burst(p.x, DECK_Y - 100, '#e4572e', 26, 3.6);
        fx.number(p.x, DECK_Y - 220, 'DEFEATED!', '#ffe9a8', true);
        sfx.death();
        break;
      }
      case 'heroHit': {
        fx.burst(ui.HERO_POS.x, DECK_Y - 120, '#b02a30', 16);
        fx.number(ui.HERO_POS.x, DECK_Y - 210, b.dmg > 0 ? `-${b.dmg}` : 'BLOCKED', b.dmg > 0 ? '#ff7a6b' : '#bfe8f2', b.dmg >= 14);
        if (b.dmg > 0) {
          const flash = document.getElementById('hurt-flash');
          flash.style.opacity = 1; setTimeout(() => flash.style.opacity = 0, 160);
          fx.shake = Math.max(fx.shake, b.dmg >= 14 ? 10 : 5);
          sfx.hurt();
        } else sfx.block();
        break;
      }
      case 'heroBlock': fx.number(ui.HERO_POS.x, DECK_Y - 200, `🛡️ +${b.amount}`, '#7fc4e8'); sfx.block(); break;
      case 'enemyBlock': { const p = ePos(b.enemy); fx.number(p.x, DECK_Y - 200, `🛡️ +${b.amount}`, '#7fc4e8'); sfx.block(); break; }
      case 'heal': fx.number(ui.HERO_POS.x, DECK_Y - 210, `❤️ +${b.amount}`, '#7ac74f', true); sfx.heal(); break;
      case 'energy': fx.number(ui.HERO_POS.x + 90, DECK_Y - 160, `⚡ +${b.amount}`, '#ffd94d', true); sfx.power(); break;
      case 'status': {
        const p = ePos(b.enemy);
        const icon = { poison: '☠️', burn: '🔥', weak: '💤', vuln: '💔', strong: '💪' }[b.what];
        fx.number(p.x, DECK_Y - 230, icon, '#fff3d6');
        if (b.what === 'poison') sfx.poison(); else if (b.what === 'burn') sfx.burn(); else sfx.click();
        break;
      }
      case 'heroDebuff': fx.number(ui.HERO_POS.x, DECK_Y - 230, '🌀 HEXED', '#c9a8e8'); sfx.poison(); break;
      case 'power': fx.burst(ui.HERO_POS.x, DECK_Y - 140, '#ffd94d', 22); sfx.power(); break;
      case 'relic': ui.toast('🦷 Tiger Fang: double damage!'); break;
      case 'victory': ended = 'victory'; break;
      case 'defeat': ended = 'defeat'; break;
    }
  }
  resetPosesLater();
  return ended;
}

// ---------- flow ----------
function refresh() {
  ui.renderHud(s, isMuted());
  if (s.screen === 'combat') ui.renderCombat(s, combatActions);
}
function gotoMap() {
  s.screen = 'map'; s.combat = null; selectedUid = null; mapViewOnly = false;
  ui.clearScreen(); refresh();
  ui.renderMap(s, { onNode: enterNode, onCloseMap: () => {} });
}
function enterNode(id) {
  const node = nodeById(s, id);
  s.posId = id; s.floor = node.col;
  if (!s.visited.includes(id)) s.visited.push(id);
  sfx.sail();
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    s.screen = 'combat';
    startCombat(s, node.type);
    ui.clearScreen(); refresh();
    ui.banner(node.type === 'boss' ? '👑 THE RAJA REMPAH' : node.type === 'elite' ? '⭐ ELITE FOE' : '⚔️ BATTLE');
    if (node.type === 'boss') sfx.power();
  } else if (node.type === 'shop') {
    s.screen = 'shop'; s.shop = genShop(s);
    ui.hideCombat(); refresh(); renderShop();
  } else if (node.type === 'rest') {
    s.screen = 'rest'; ui.hideCombat(); refresh(); renderRest();
  } else {
    s.screen = 'event';
    s.event = EVENTS[Math.floor(s.rng() * EVENTS.length)];
    ui.hideCombat(); refresh(); renderEvent();
  }
}
function combatEnded(kind) {
  busy = true;
  if (kind === 'defeat') {
    sfx.defeat(); ui.banner('🌊 SUNK');
    setTimeout(() => { busy = false; s.screen = 'end'; ui.clearScreen(); refresh(); ui.renderEnd(s, false, { onAgain: restart }); }, 1400);
    return;
  }
  sfx.victory(); ui.banner('🏆 VICTORY');
  const nodeType = s.combat.nodeType;
  setTimeout(() => {
    busy = false;
    if (nodeType === 'boss') {
      s.screen = 'end'; ui.clearScreen(); refresh();
      ui.renderEnd(s, true, { onAgain: restart });
      return;
    }
    s.screen = 'reward';
    s.reward = combatRewards(s, nodeType);
    if (s.reward.relic) gainRelic(s, s.reward.relic);
    ui.hideCombat(); refresh();
    ui.renderReward(s, s.reward, {
      onDraft(inst) {
        if (inst) { s.deck.push(inst); ui.toast(`♠ ${cardDef(inst).name} added to your deck`); sfx.card(); }
        gotoMap();
      },
    });
  }, 1250);
}
function restart() {
  s = newRun((Math.random() * 1e9) | 0);
  selectedUid = null; busy = false;
  gotoMap();
  ui.toast('⛵ A new run begins. Chart your course!');
}

// shop / rest / event renders (re-rendered after each purchase)
function renderShop() {
  ui.renderShop(s, s.shop, {
    onBuyCard(i) {
      const item = s.shop.cards[i];
      if (s.gold < item.price) { ui.toast('🪙 Not enough gold!'); return; }
      s.gold -= item.price; item.sold = true; s.deck.push(item.inst);
      sfx.coin(); ui.toast(`♠ Bought ${cardDef(item.inst).name}`); refresh(); renderShop();
    },
    onBuyRelic(i) {
      const item = s.shop.relics[i];
      if (s.gold < item.price) { ui.toast('🪙 Not enough gold!'); return; }
      s.gold -= item.price; item.sold = true; gainRelic(s, item.id);
      sfx.coin(); sfx.power(); refresh(); renderShop();
    },
    onRemoveCard() {
      ui.renderDeckPicker(s, '🗑️ Remove a card', `The market crone burns one card from your deck for 🪙 ${s.removeCost}.`, {
        onPick(inst) {
          s.gold -= s.removeCost; s.removeCost += 25; s.shop.removed = true;
          s.deck = s.deck.filter(c => c.uid !== inst.uid);
          sfx.burn(); ui.toast(`🔥 ${cardDef(inst).name} removed`); refresh(); renderShop();
        },
        onCancel: renderShop,
      });
    },
    onLeave: gotoMap,
  });
}
function renderRest() {
  ui.renderRest(s, {
    onHeal() {
      const heal = Math.min(s.maxHp - s.hp, Math.floor(s.maxHp * 0.3));
      s.hp += heal; sfx.heal(); ui.toast(`❤️ Healed ${heal} HP`); gotoMap();
    },
    onSmith() {
      ui.renderDeckPicker(s, '🔨 Smith a card', 'Choose a card to upgrade permanently (★).', {
        onPick(inst) {
          const target = s.deck.find(c => c.uid === inst.uid);
          if (target) target.up = true;
          sfx.power(); ui.toast(`★ ${cardDef(inst).name} upgraded!`); gotoMap();
        },
        onCancel: renderRest,
      }, inst => !inst.up && !cardDef(inst).unplayable);
    },
  });
}
function renderEvent() {
  ui.renderEvent(s, s.event, {
    onChoice(i) {
      const ch = s.event.choices[i];
      if (ch.gold) s.gold = Math.max(0, s.gold + ch.gold);
      if (ch.hp) s.hp = Math.min(s.maxHp, s.hp + ch.hp);
      let msg = 'The current carries you on.';
      if (ch.fx === 'rareCard') {
        const rares = draftChoices(s, 9).filter(c => cardDef(c).rarity === 'rare');
        const card = rares[0] || makeCard('storm');
        s.deck.push(card); msg = `✨ Gained rare card: ${cardDef(card).name}!`;
        sfx.power();
      } else if (ch.fx === 'relic') {
        const id = randomRelic(s);
        if (id) { gainRelic(s, id); msg = '✨ A relic joins your hold!'; }
        sfx.power();
      } else if (ch.fx === 'mysteryCard') {
        const card = draftChoices(s, 1)[0]; s.deck.push(card);
        msg = `♠ Mystery card: ${cardDef(card).name}!`; sfx.card();
      } else if (ch.fx === 'upgradeRandom') {
        const pool = s.deck.filter(c => !c.up && !cardDef(c).unplayable);
        if (pool.length) { const c = pool[Math.floor(s.rng() * pool.length)]; c.up = true; msg = `★ ${cardDef(c).name} upgraded!`; }
        sfx.power();
      } else if (ch.fx === 'curseGold') {
        s.deck.push(makeCard('curse')); msg = '🪙 Richer — but a Salted Wound festers in your deck.'; sfx.poison();
      } else if (ch.fx === 'gold') { msg = `🪙 ${ch.gold > 0 ? '+' : ''}${ch.gold} gold.`; sfx.coin(); }
      else if (ch.fx === 'heal') { msg = '❤️ You rest while the squall passes.'; sfx.heal(); }
      if (s.hp <= 0) { s.screen = 'end'; ui.renderEnd(s, false, { onAgain: restart }); return; }
      ui.toast(msg);
      gotoMap();
    },
  });
}

// ---------- combat input ----------
const combatActions = {
  get targeting() { return selectedUid !== null; },
  get selectedUid() { return selectedUid; },
  canPlay: inst => canPlay(s, inst),
  onCard(inst) {
    if (busy || s.screen !== 'combat') return;
    initAudio();
    if (!canPlay(s, inst)) { ui.toast(cardDef(inst).unplayable ? '✕ That card cannot be played.' : '⚡ Not enough energy!'); return; }
    if (cardDef(inst).target === 'enemy') {
      selectedUid = selectedUid === inst.uid ? null : inst.uid;
      sfx.click(); refresh();
      if (selectedUid) ui.toast('🎯 Choose an enemy target (or press Enter)');
    } else {
      selectedUid = null;
      const ended = playBeats(playCard(s, inst, null));
      refresh();
      if (ended) combatEnded(ended);
    }
  },
  onTarget(enemy) {
    if (busy || selectedUid === null) return;
    const inst = s.combat.hand.find(h => h.uid === selectedUid);
    selectedUid = null;
    if (!inst) { refresh(); return; }
    const ended = playBeats(playCard(s, inst, enemy));
    refresh();
    if (ended) combatEnded(ended);
  },
};
document.getElementById('end-turn').addEventListener('click', doEndTurn);
function doEndTurn() {
  if (busy || s.screen !== 'combat' || s.combat.over) return;
  initAudio(); selectedUid = null; busy = true;
  ui.banner('🌊 ENEMY TURN');
  const ended = playBeats(endTurn(s));
  refresh();
  setTimeout(() => {
    busy = false;
    if (ended) combatEnded(ended);
    else { ui.banner(`⚔️ YOUR TURN ${s.combat.turn}`); refresh(); }
  }, 650);
}
document.getElementById('pile-draw').addEventListener('click', () => {
  if (s.combat) ui.toast(`♠ Draw pile: ${s.combat.drawPile.length} cards`);
});
document.getElementById('pile-discard').addEventListener('click', () => {
  if (s.combat) ui.toast(`♻️ Discard pile: ${s.combat.discard.length} cards`);
});
document.getElementById('pile-exhaust').addEventListener('click', () => {
  if (s.combat) ui.toast(`🔥 Exhausted: ${s.combat.exhaust.length} cards (gone this combat)`);
});
document.getElementById('btn-mute').addEventListener('click', () => {
  initAudio(); setMuted(!isMuted()); refresh();
});
document.getElementById('btn-map').addEventListener('click', toggleMapView);
document.getElementById('btn-deck').addEventListener('click', () => {
  if (s.screen === 'title') return;
  const back = s.screen;
  ui.renderDeckPicker(s, '♠ Your deck', `${s.deck.length} cards · ${s.relics.length} relics · 🪙 ${s.gold}`, {
    onPick() {}, onCancel() { restoreScreen(back); },
  });
});
function restoreScreen(screen) {
  s.screen = screen;
  if (screen === 'combat') { ui.clearScreen(); refresh(); }
  else if (screen === 'map') gotoMap();
  else if (screen === 'shop') renderShop();
  else if (screen === 'rest') renderRest();
  else if (screen === 'event') renderEvent();
  else ui.clearScreen();
}
function toggleMapView() {
  if (s.screen === 'combat' && !mapViewOnly) {
    mapViewOnly = true;
    ui.renderMap(s, { onNode() {}, onCloseMap: toggleMapView }, true);
  } else if (mapViewOnly) {
    mapViewOnly = false;
    ui.clearScreen(); refresh();
  }
}

addEventListener('keydown', e => {
  initAudio();
  const key = e.key.toLowerCase();
  if (key === 'n') { setMuted(!isMuted()); refresh(); return; }
  if (key === 'm') { toggleMapView(); return; }
  if (key === 'escape') {
    if (mapViewOnly) toggleMapView();
    else if (selectedUid !== null) { selectedUid = null; refresh(); }
    return;
  }
  if (s.screen !== 'combat' || busy || mapViewOnly) return;
  if (key === 'e') { doEndTurn(); return; }
  if (/^[1-9]$/.test(key)) {
    const inst = s.combat.hand[parseInt(key, 10) - 1];
    if (inst) combatActions.onCard(inst);
    return;
  }
  if (key === 'enter' && selectedUid !== null) {
    const target = s.combat.enemies.find(en => !en.dead);
    if (target) combatActions.onTarget(target);
  }
});
addEventListener('pointerdown', () => initAudio(), { once: true });

// ---------- staged states for screenshots (real game states, richly set) ----------
function stageMidRun() {
  s.hp = 54; s.maxHp = 84; s.gold = 143;
  s.deck.push(makeCard('volcano', true), makeCard('flurry'), makeCard('pearl'),
    makeCard('shadow'), makeCard('harpoon'), makeCard('saffron'), makeCard('dragon'), makeCard('veil', true));
  for (const id of ['lantern', 'compass', 'mortar', 'fang']) gainRelic(s, id);
  // walk a plausible route so the map shows progress
  let node = s.map.find(n => n.col === 0);
  s.visited = [];
  for (let i = 0; i < 4 && node; i++) {
    s.visited.push(node.id); s.posId = node.id;
    node = nodeById(s, node.edges[0]);
  }
  s.floor = 4; s.kills = 7; s.elites = 1;
}
function stageShot(name) {
  stageMidRun();
  if (name === 'map') { s.screen = 'map'; ui.renderHud(s, false); ui.renderMap(s, { onNode() {}, onCloseMap() {} }); return; }
  if (name === 'reward') {
    s.screen = 'reward'; s.combat = null;
    ui.renderHud(s, false);
    ui.renderReward(s, { gold: 48, healed: 4, relic: 'bell',
      cards: [makeCard('storm'), makeCard('dragon'), makeCard('phoenix')] },
      { onDraft() {} });
    return;
  }
  if (name === 'boss') {
    s.hp = 61; s.posId = 'boss'; s.floor = 8;
    if (!s.visited.includes('boss')) s.visited.push('boss');
    s.screen = 'combat';
    startCombat(s, 'boss');
    const c = s.combat, boss = c.enemies[0];
    boss.hp = 78; boss.block = 14;
    boss.status = { poison: 4, burn: 3, vuln: 2, strong: 3 };
    boss.intent = { kind: 'attack', dmg: 11, hits: 3 };
    c.heroBlock = 12; c.heroStatus = { weak: 1 };
    c.powers.strength = 2;
    c.hand = [makeCard('anchor', true), makeCard('volcano', true), makeCard('phoenix'),
      makeCard('flurry'), makeCard('saffron')];
    c.energy = 3;
    ui.renderHud(s, false); ui.renderCombat(s, combatActions);
    return;
  }
  // default: combat cover
  s.screen = 'combat';
  startCombat(s, 'elite');
  const c = s.combat;
  // two foes read better than one: add a serpent beside the elite
  c.enemies = [
    { kind: 'captain', name: 'Captain Lada', hp: 57, maxHp: 84, block: 0, scale: 1.22, elite: true,
      status: { poison: 3, vuln: 1 }, pose: 'idle', flash: 0, intent: { kind: 'attack', dmg: 14 } },
    { kind: 'serpent', name: 'Reef Serpent', hp: 29, maxHp: 43, block: 8, scale: 1.05,
      status: { burn: 2, weak: 1 }, pose: 'idle', flash: 0, intent: { kind: 'defend', blk: 10 } },
  ];
  c.heroBlock = 9; c.energy = 2; c.turn = 3;
  c.powers.strength = 2;
  c.hand = [makeCard('volcano', true), makeCard('kris'), makeCard('pearl'),
    makeCard('flurry'), makeCard('veil', true)];
  c.discard = [makeCard('clove'), makeCard('gamelan'), makeCard('veil'), makeCard('kris'), makeCard('dart'), makeCard('tide')];
  c.log = ['Captain Lada attacks for 14.', 'You play Volcano Heart +.', 'Reef Serpent burns for 2.', '— Turn 3 —'];
  ui.renderHud(s, false); ui.renderCombat(s, combatActions);
}

if (shot) stageShot(shot);
else {
  s.screen = 'title';
  ui.renderTitle({
    onStart() {
      initAudio(); sfx.sail();
      s = newRun(seed);
      gotoMap();
      ui.toast('🗺️ Choose your first island!');
    },
  });
}
