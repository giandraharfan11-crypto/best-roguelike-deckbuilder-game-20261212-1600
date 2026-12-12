// Arus Rempah — run engine: seeded RNG, the branching island map, turn-based
// card combat (energy, draw/discard/exhaust, block, six statuses, telegraphed
// enemy intents), drafts, shop stock, relics and scoring. Pure state in, beats
// out: every action returns a list of fx beats the UI animates and logs.

import { CARDS, CARD_BY_ID, STARTER_DECK, RELICS, RELIC_BY_ID, ENEMIES, encounterFor, RARITY_WEIGHT } from './data.js';

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

let uidSeq = 1;
export const makeCard = (id, up = false) => ({ uid: uidSeq++, id, up });
export const cardDef = inst => CARD_BY_ID[inst.id];
export function cardVals(inst) {
  const d = cardDef(inst);
  return inst.up ? { ...d.vals, ...(d.up?.vals || {}) } : { ...d.vals };
}
export function cardCost(inst) {
  const d = cardDef(inst);
  return inst.up && d.up?.cost !== undefined ? d.up.cost : d.cost;
}
export function cardName(inst) { return cardDef(inst).name + (inst.up ? ' +' : ''); }
export function cardText(inst) {
  const d = cardDef(inst), vals = cardVals(inst);
  return d.text.replace(/\{(\w+)\}/g, (_, k) => `<b>${vals[k] ?? ''}</b>`)
    .replace(/<b><b>/g, '<b>').replace(/<\/b><\/b>/g, '</b>');
}

// ---------- map: 8 island columns + the Raja's throne ----------
export const MAP_COLS = 9, MAP_LANES = 4;
export function genMap(rng) {
  const nodes = [];
  for (let col = 0; col < MAP_COLS; col++) {
    if (col === MAP_COLS - 1) {
      nodes.push({ id: 'boss', col, lane: 1.5, type: 'boss', edges: [] });
      continue;
    }
    const lanes = shuffle(rng, [0, 1, 2, 3]).slice(0, col === 0 ? 3 : ri(rng, 3, 4)).sort();
    for (const lane of lanes) {
      let type = 'combat';
      const roll = rng();
      if (col === 0) type = 'combat';
      else if (col === 7) type = roll < 0.45 ? 'elite' : roll < 0.8 ? 'rest' : 'shop';
      else if (col === 3) type = roll < 0.3 ? 'rest' : roll < 0.55 ? 'shop' : roll < 0.75 ? 'event' : 'combat';
      else if (roll < 0.14) type = 'elite';
      else if (roll < 0.3) type = 'event';
      else if (roll < 0.42) type = 'rest';
      else if (roll < 0.52) type = 'shop';
      nodes.push({ id: `n${col}-${lane}`, col, lane, type, edges: [] });
    }
  }
  const byCol = c => nodes.filter(n => n.col === c);
  for (let col = 0; col < MAP_COLS - 1; col++) {
    const cur = byCol(col), next = byCol(col + 1);
    for (const n of cur) {
      const sorted = [...next].sort((a, b) => Math.abs(a.lane - n.lane) - Math.abs(b.lane - n.lane));
      n.edges.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55 && Math.abs(sorted[1].lane - n.lane) <= 1.6) n.edges.push(sorted[1].id);
    }
    for (const m of next) { // guarantee every island is reachable
      if (!cur.some(n => n.edges.includes(m.id))) {
        const nearest = [...cur].sort((a, b) => Math.abs(a.lane - m.lane) - Math.abs(b.lane - m.lane))[0];
        nearest.edges.push(m.id);
      }
    }
  }
  return nodes;
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    hp: 76, maxHp: 76, gold: 99,
    deck: STARTER_DECK.map(id => makeCard(id)),
    relics: [], map: genMap(rng), posId: null, visited: [],
    floor: 0, kills: 0, elites: 0, cardsPlayed: 0, removeCost: 75,
    screen: 'title', combat: null, reward: null, shop: null, event: null,
    result: null, startedAt: Date.now(),
  };
}
export const hasRelic = (s, id) => s.relics.includes(id);
export const nodeById = (s, id) => s.map.find(n => n.id === id);
export function availableNodes(s) {
  if (!s.posId) return s.map.filter(n => n.col === 0).map(n => n.id);
  return nodeById(s, s.posId).edges;
}

// ---------- combat ----------
function rollIntent(s, e) {
  const def = ENEMIES[e.kind];
  const total = def.moves.reduce((a, m) => a + m.w, 0);
  let r = s.rng() * total, move = def.moves[0];
  for (const m of def.moves) { r -= m.w; if (r <= 0) { move = m; break; } }
  const bonus = Math.floor(s.floor / 4);
  e.intent = { ...move, dmg: move.dmg ? move.dmg + bonus : undefined };
  return e.intent;
}
export function intentLabel(e) {
  const it = e.intent, str = e.status.strong || 0;
  if (!it) return '';
  if (it.kind === 'attack') {
    let d = it.dmg + str;
    if (e.status.weak) d = Math.floor(d * 0.75);
    return { icon: '⚔️', text: it.hits > 1 ? `${d}×${it.hits}` : `${d}`, cls: '' };
  }
  if (it.kind === 'defend') return { icon: '🛡️', text: `${it.blk}`, cls: 'def' };
  if (it.kind === 'buff') return { icon: '💪', text: `+${it.str} STR`, cls: 'buff' };
  return { icon: '🌀', text: 'Debuff', cls: 'deb' };
}

export function startCombat(s, nodeType) {
  const kinds = encounterFor(s.floor, nodeType, s.rng);
  const enemies = kinds.map(kind => {
    const def = ENEMIES[kind];
    const hp = ri(s.rng, def.hp[0], def.hp[1]);
    const e = { kind, name: def.name, hp, maxHp: hp, block: 0, status: {}, scale: def.scale,
                pose: 'idle', flash: 0, intent: null, elite: !!def.elite, boss: !!def.boss };
    if (hasRelic(s, 'bell') && (e.elite || e.boss)) e.status.weak = 2;
    rollIntent(s, e);
    return e;
  });
  const drawPile = shuffle(s.rng, s.deck.map(c => ({ ...c })));
  const c = {
    nodeType, enemies, hand: [], drawPile, discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, heroBlock: hasRelic(s, 'lantern') ? 8 : 0,
    heroStatus: {}, powers: { turnBlock: 0, turnDraw: 0, strength: 0 },
    turn: 1, firstAttackUsed: false, over: false, log: [],
    heroPose: 'idle', heroFlash: 0,
  };
  s.combat = c;
  if (hasRelic(s, 'sail')) c.energy += 1;
  drawCards(s, 5 + (hasRelic(s, 'compass') ? 1 : 0));
  logLine(c, nodeType === 'boss' ? 'The Raja Rempah rises from his throne of spice!'
    : nodeType === 'elite' ? 'A mighty foe blocks the strait!' : 'Enemies sighted off the bow!');
  return c;
}

export function logLine(c, text) { c.log.push(text); if (c.log.length > 5) c.log.shift(); }

export function drawCards(s, n) {
  const c = s.combat, beats = [];
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) break;
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = shuffle(s.rng, c.discard); c.discard = [];
      beats.push({ k: 'shuffle' });
    }
    c.hand.push(c.drawPile.pop());
    beats.push({ k: 'draw' });
  }
  return beats;
}

function damageEnemy(s, e, raw, beats, source) {
  const c = s.combat;
  let dmg = raw;
  if (e.status.vuln) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg; e.flash = 1; e.pose = 'hurt';
  beats.push({ k: 'enemyHit', enemy: e, dmg, blocked, source });
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; s.kills++;
    beats.push({ k: 'enemyDie', enemy: e });
    logLine(c, `${e.name} is defeated!`);
  }
  return dmg;
}
function damageHero(s, raw, beats, source) {
  const c = s.combat;
  let dmg = raw;
  if (c.heroStatus.vuln) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.heroBlock, dmg);
  c.heroBlock -= blocked; dmg -= blocked;
  s.hp -= dmg; c.heroFlash = 1; c.heroPose = 'hurt';
  beats.push({ k: 'heroHit', dmg, blocked, source });
  return dmg;
}
const aliveEnemies = c => c.enemies.filter(e => !e.dead);

export function canPlay(s, inst) {
  const c = s.combat, d = cardDef(inst);
  return !c.over && !d.unplayable && cardCost(inst) <= c.energy;
}

export function playCard(s, inst, target) {
  const c = s.combat, d = cardDef(inst), vals = cardVals(inst), beats = [];
  if (!canPlay(s, inst)) return beats;
  c.energy -= cardCost(inst);
  c.hand = c.hand.filter(h => h.uid !== inst.uid);
  s.cardsPlayed++;
  c.heroPose = d.type === 'attack' ? 'attack' : 'cast';
  beats.push({ k: 'play', card: inst });
  logLine(c, `You play ${cardName(inst)}.`);
  const amp = hasRelic(s, 'mortar') ? 1 : 0;
  for (const fx of d.fx) {
    const v = typeof fx.v === 'string' ? vals[fx.v] : fx.v;
    switch (fx.k) {
      case 'dmg': case 'dmgIntent': case 'dmgMulti': {
        let base = v + c.powers.strength;
        if (c.heroStatus.weak) base = Math.floor(base * 0.75);
        if (hasRelic(s, 'fang') && !c.firstAttackUsed) { base *= 2; beats.push({ k: 'relic', id: 'fang' }); }
        c.firstAttackUsed = true;
        if (fx.k === 'dmgIntent' && target.intent?.kind === 'attack') base += vals[fx.bonus];
        const hits = fx.k === 'dmgMulti' ? vals[fx.hits] : 1;
        for (let i = 0; i < hits && !target.dead; i++) damageEnemy(s, target, base, beats, d.name);
        break;
      }
      case 'dmgAll': {
        let base = v + c.powers.strength;
        if (c.heroStatus.weak) base = Math.floor(base * 0.75);
        if (hasRelic(s, 'fang') && !c.firstAttackUsed) base *= 2;
        c.firstAttackUsed = true;
        for (const e of aliveEnemies(c)) damageEnemy(s, e, base, beats, d.name);
        break;
      }
      case 'block': {
        let b = v; if (c.heroStatus.frail) b = Math.floor(b * 0.75);
        c.heroBlock += b; beats.push({ k: 'heroBlock', amount: b }); break;
      }
      case 'draw': beats.push(...drawCards(s, v)); break;
      case 'heal': {
        const healed = Math.min(s.maxHp - s.hp, v); s.hp += healed;
        beats.push({ k: 'heal', amount: healed }); break;
      }
      case 'energy': c.energy += v; beats.push({ k: 'energy', amount: v }); break;
      case 'poison': target.status.poison = (target.status.poison || 0) + v + amp; beats.push({ k: 'status', enemy: target, what: 'poison' }); break;
      case 'burn': target.status.burn = (target.status.burn || 0) + v + amp; beats.push({ k: 'status', enemy: target, what: 'burn' }); break;
      case 'weak': target.status.weak = (target.status.weak || 0) + v; beats.push({ k: 'status', enemy: target, what: 'weak' }); break;
      case 'vuln': target.status.vuln = (target.status.vuln || 0) + v; beats.push({ k: 'status', enemy: target, what: 'vuln' }); break;
      case 'vulnAll': for (const e of aliveEnemies(c)) { e.status.vuln = (e.status.vuln || 0) + v; beats.push({ k: 'status', enemy: e, what: 'vuln' }); } break;
      case 'burnAll': for (const e of aliveEnemies(c)) { e.status.burn = (e.status.burn || 0) + v + amp; beats.push({ k: 'status', enemy: e, what: 'burn' }); } break;
      case 'power': c.powers[fx.power] += v; beats.push({ k: 'power', what: fx.power }); break;
    }
  }
  if (d.type === 'power') { /* powers leave play */ }
  else if (d.exhaust) c.exhaust.push(inst);
  else c.discard.push(inst);
  checkCombatEnd(s, beats);
  return beats;
}

function tickStatuses(s, beats) {
  const c = s.combat;
  for (const e of aliveEnemies(c)) {
    if (e.status.poison) {
      const dmg = e.status.poison;
      e.status.poison--; if (!e.status.poison) delete e.status.poison;
      e.hp -= dmg; e.flash = 1;
      beats.push({ k: 'enemyHit', enemy: e, dmg, blocked: 0, source: 'Poison' });
      logLine(c, `${e.name} takes ${dmg} poison damage.`);
      if (e.hp <= 0 && !e.dead) { e.dead = true; s.kills++; beats.push({ k: 'enemyDie', enemy: e }); }
    }
    if (!e.dead && e.status.burn) {
      const dmg = e.status.burn;
      e.status.burn--; if (!e.status.burn) delete e.status.burn;
      e.hp -= dmg; e.flash = 1;
      beats.push({ k: 'enemyHit', enemy: e, dmg, blocked: 0, source: 'Burn' });
      logLine(c, `${e.name} burns for ${dmg}.`);
      if (e.hp <= 0 && !e.dead) { e.dead = true; s.kills++; beats.push({ k: 'enemyDie', enemy: e }); }
    }
  }
}

export function endTurn(s) {
  const c = s.combat, beats = [];
  if (c.over) return beats;
  // end of player turn: discard hand, curse bites, hero debuffs fade
  for (const inst of c.hand) {
    if (inst.id === 'curse') { s.hp -= 1; beats.push({ k: 'heroHit', dmg: 1, blocked: 0, source: 'Salted Wound' }); logLine(c, 'Salted Wound bites for 1.'); }
    c.discard.push(inst);
  }
  c.hand = [];
  for (const k of ['weak', 'frail', 'vuln']) {
    if (c.heroStatus[k]) { c.heroStatus[k]--; if (!c.heroStatus[k]) delete c.heroStatus[k]; }
  }
  if (s.hp <= 0) { checkCombatEnd(s, beats); return beats; }

  // enemy phase
  tickStatuses(s, beats);
  for (const e of aliveEnemies(c)) {
    const it = e.intent;
    e.block = 0;
    if (it.kind === 'attack') {
      e.pose = 'attack';
      let d = it.dmg + (e.status.strong || 0);
      if (e.status.weak) d = Math.floor(d * 0.75);
      const hits = it.hits || 1;
      for (let i = 0; i < hits; i++) damageHero(s, d, beats, e.name);
      logLine(c, `${e.name} attacks for ${d}${hits > 1 ? `×${hits}` : ''}.`);
    } else if (it.kind === 'defend') {
      const gained = e.status.frail ? Math.floor(it.blk * 0.75) : it.blk;
      e.block += gained; beats.push({ k: 'enemyBlock', enemy: e, amount: gained });
      logLine(c, `${e.name} braces (+${gained} Block).`);
    } else if (it.kind === 'buff') {
      e.status.strong = (e.status.strong || 0) + it.str;
      beats.push({ k: 'status', enemy: e, what: 'strong' });
      logLine(c, `${e.name} grows stronger (+${it.str} STR).`);
    } else {
      if (it.weak) c.heroStatus.weak = (c.heroStatus.weak || 0) + it.weak;
      if (it.frail) c.heroStatus.frail = (c.heroStatus.frail || 0) + it.frail;
      if (it.vuln) c.heroStatus.vuln = (c.heroStatus.vuln || 0) + it.vuln;
      beats.push({ k: 'heroDebuff', enemy: e });
      logLine(c, `${e.name} hexes you!`);
    }
    for (const k of ['weak', 'vuln', 'frail']) {
      if (e.status[k]) { e.status[k]--; if (!e.status[k]) delete e.status[k]; }
    }
    rollIntent(s, e);
    if (s.hp <= 0) break;
  }
  checkCombatEnd(s, beats);
  if (c.over) return beats;

  // new player turn
  c.turn++;
  c.heroBlock = c.powers.turnBlock;
  c.energy = c.maxEnergy;
  beats.push(...drawCards(s, 5 + c.powers.turnDraw));
  logLine(c, `— Turn ${c.turn} —`);
  return beats;
}

function checkCombatEnd(s, beats) {
  const c = s.combat;
  if (c.over) return;
  if (s.hp <= 0) { c.over = true; beats.push({ k: 'defeat' }); return; }
  if (aliveEnemies(c).length === 0) {
    c.over = true;
    beats.push({ k: 'victory', nodeType: c.nodeType });
  }
}

export function combatRewards(s, nodeType) {
  let gold = nodeType === 'elite' ? ri(s.rng, 35, 55) : ri(s.rng, 13, 26);
  if (hasRelic(s, 'ledger')) gold = Math.round(gold * 1.25);
  const reward = { gold, cards: draftChoices(s, 3), relic: null };
  if (nodeType === 'elite') { reward.relic = randomRelic(s); s.elites++; }
  if (hasRelic(s, 'kettle')) { const h = Math.min(s.maxHp - s.hp, 4); s.hp += h; reward.healed = h; }
  s.gold += gold;
  return reward;
}

export function draftChoices(s, n) {
  const pool = CARDS.filter(c => ['common', 'uncommon', 'rare'].includes(c.rarity));
  const out = [], seen = new Set();
  while (out.length < n) {
    let r = s.rng() * 100, rarity = 'common';
    for (const [k, w] of Object.entries(RARITY_WEIGHT)) { r -= w; if (r <= 0) { rarity = k; break; } }
    const options = pool.filter(c => c.rarity === rarity && !seen.has(c.id));
    if (!options.length) continue;
    const chosen = pick(s.rng, options);
    seen.add(chosen.id);
    out.push(makeCard(chosen.id));
  }
  return out;
}

export function randomRelic(s) {
  const pool = RELICS.filter(r => !hasRelic(s, r.id));
  return pool.length ? pick(s.rng, pool).id : null;
}
export function gainRelic(s, id) {
  if (!id || hasRelic(s, id)) return;
  s.relics.push(id);
  if (id === 'amulet') { s.maxHp += 12; s.hp += 12; }
}

export function genShop(s) {
  const cards = draftChoices(s, 3).map(inst => ({
    inst, price: Math.round((cardDef(inst).rarity === 'rare' ? 150 : cardDef(inst).rarity === 'uncommon' ? 90 : 55) * (0.9 + s.rng() * 0.25)),
    sold: false,
  }));
  const relicPool = shuffle(s.rng, RELICS.filter(r => !hasRelic(s, r.id))).slice(0, 2);
  const relics = relicPool.map(r => ({ id: r.id, price: r.price, sold: false }));
  return { cards, relics, removed: false };
}

export function scoreRun(s, won) {
  const rows = [
    ['Islands charted', s.visited.length * 100],
    ['Foes defeated', s.kills * 60],
    ['Elites bested', s.elites * 150],
    ['Gold in the hold', s.gold],
    ['Hull & heart remaining', Math.max(0, s.hp) * 4],
    ['Cards in your deck', s.deck.length * 10],
  ];
  if (won) rows.push(['The Raja Rempah falls!', 1000]);
  return { rows, total: rows.reduce((a, r) => a + r[1], 0) };
}
export { RELIC_BY_ID };
