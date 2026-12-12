// Arus Rempah — DOM interface: HUD, actor badges (intent / HP / block / status
// chips floating over the painted scene), the fanned hand of cards, and every
// screen between fights — title, island map, draft, shop, rest, event, deck
// viewer and the run's final reckoning.

import { cardArtSvg } from './art.js';
import { RELIC_BY_ID, EVENTS } from './data.js';
import { cardDef, cardCost, cardName, cardText, intentLabel, availableNodes, nodeById, scoreRun } from './engine.js';

const $ = id => document.getElementById(id);
export const els = {
  hud: () => $('hud'), actors: () => $('actors'), hand: () => $('hand'),
  combatUi: () => $('combat-ui'), screen: () => $('screen'), log: () => $('combat-log'),
  tooltip: () => $('tooltip'), toast: () => $('toast'), banner: () => $('turn-banner'),
};
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

let toastTimer = null;
export function toast(msg) {
  const t = els.toast();
  t.textContent = msg; t.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.style.opacity = 0; }, 2400);
}
export function banner(text) {
  const b = els.banner();
  b.textContent = text; b.style.opacity = 1;
  setTimeout(() => { b.style.opacity = 0; }, 1100);
}
export function showTooltip(html, x, y) {
  const t = els.tooltip();
  t.innerHTML = html; t.classList.remove('hidden');
  t.style.left = Math.min(1010, Math.max(8, x)) + 'px';
  t.style.top = Math.max(60, y) + 'px';
}
export function hideTooltip() { els.tooltip().classList.add('hidden'); }

const STATUS_META = {
  poison: ['☠️', 'Poison', 'Takes that much damage at the start of its turn, then Poison falls by 1.'],
  burn: ['🔥', 'Burn', 'Takes that much damage at the start of its turn, then Burn falls by 1.'],
  weak: ['💤', 'Weak', 'Attacks deal 25% less damage.'],
  strong: ['💪', 'Strong', 'Attacks deal that much extra damage.'],
  frail: ['🍂', 'Frail', 'Block gained is reduced by 25%.'],
  vuln: ['💔', 'Vulnerable', 'Takes 50% more damage from attacks.'],
};
export function statusChips(status) {
  return Object.entries(status).filter(([, v]) => v > 0).map(([k, v]) => {
    const [icon, name] = STATUS_META[k];
    return `<span class="st-chip st-${k}" data-status="${k}">${icon} ${name} ${v}</span>`;
  }).join('');
}
export function bindStatusTooltips(root) {
  root.querySelectorAll('[data-status]').forEach(el => {
    el.style.pointerEvents = 'auto';
    el.addEventListener('mouseenter', e => {
      const [icon, name, desc] = STATUS_META[el.dataset.status];
      showTooltip(`<h4>${icon} ${name}</h4>${desc}`, e.clientX, e.clientY - 90);
    });
    el.addEventListener('mouseleave', hideTooltip);
  });
}

// ---------- cards ----------
export function cardElement(inst, { big = false, price = null, sold = false } = {}) {
  const d = cardDef(inst);
  const el = document.createElement('div');
  el.className = `card r-${d.rarity}${big ? ' big' : ''}${sold ? ' sold' : ''}`;
  el.dataset.uid = inst.uid;
  el.innerHTML = `
    <div class="frame"></div>
    <div class="inner">
      <div class="art">${cardArtSvg(d)}</div>
      <div class="cname">${esc(cardName(inst))}</div>
      <div class="ctype">${d.type} · ${d.rarity}</div>
      <div class="ctext">${cardText(inst)}</div>
    </div>
    <div class="cost">${d.unplayable ? '✕' : cardCost(inst)}</div>
    ${inst.up ? '<div class="up-star">★</div>' : ''}
    ${price !== null ? `<div class="price">🪙 ${price}</div>` : ''}`;
  return el;
}
export function bindCardTooltip(el, inst) {
  el.addEventListener('mouseenter', e => {
    const d = cardDef(inst);
    const kw = [];
    if (d.exhaust) kw.push('<b>Exhaust</b> — removed for the rest of this combat.');
    if (d.type === 'power') kw.push('<b>Power</b> — lasts the whole combat.');
    if (d.target === 'enemy') kw.push('Click the card, then click an enemy. Keys 1–9 select, Enter confirms.');
    showTooltip(`<h4>${esc(cardName(inst))} · ${d.unplayable ? '—' : cardCost(inst)}⚡</h4>${cardText(inst)}${kw.length ? '<br>' + kw.join('<br>') : ''}`,
      e.clientX - 110, e.clientY - 230);
  });
  el.addEventListener('mouseleave', hideTooltip);
}

// ---------- HUD ----------
export function renderHud(s, muted) {
  els.hud().classList.remove('hidden');
  $('hud-hp').textContent = `${Math.max(0, s.hp)}/${s.maxHp}`;
  $('hud-hpfill').style.width = `${Math.max(0, s.hp / s.maxHp * 100)}%`;
  $('hud-gold').textContent = s.gold;
  $('hud-deck').textContent = `Deck ${s.deck.length}`;
  $('hud-floor').textContent = s.posId === 'boss' ? 'The Throne' : `Island ${Math.min(9, s.visited.length + (s.screen === 'map' ? 1 : 0))} / 9`;
  $('btn-mute').textContent = muted ? '🔇 Muted' : '🔊 Sound';
  const rel = $('hud-relics');
  rel.innerHTML = s.relics.map(id => `<div class="relic-orb" data-relic="${id}">${RELIC_BY_ID[id].icon}</div>`).join('');
  rel.querySelectorAll('[data-relic]').forEach(el => {
    el.addEventListener('mouseenter', e => {
      const r = RELIC_BY_ID[el.dataset.relic];
      showTooltip(`<h4>${r.icon} ${r.name}</h4>${r.text}`, e.clientX - 100, 62);
    });
    el.addEventListener('mouseleave', hideTooltip);
  });
}

// ---------- combat ----------
export const HERO_POS = { x: 268, y: 512 };
export function enemyPos(i, n, boss) {
  if (boss) return { x: 930, y: 512 };
  const xs = n === 1 ? [920] : n === 2 ? [800, 1035] : [715, 915, 1110];
  return { x: xs[i], y: 512 };
}

export function renderCombat(s, actions) {
  const c = s.combat;
  els.combatUi().classList.remove('hidden');
  els.log().classList.remove('hidden');
  els.log().innerHTML = c.log.map((l, i) =>
    `<div class="${i < c.log.length - 2 ? 'old' : ''}">${esc(l)}</div>`).join('');
  $('energy-num').textContent = `${c.energy}/${c.maxEnergy}`;
  $('draw-cnt').textContent = `Draw ${c.drawPile.length}`;
  $('discard-cnt').textContent = `Discard ${c.discard.length}`;
  $('exhaust-cnt').textContent = `Exhaust ${c.exhaust.length}`;

  const actors = els.actors();
  actors.innerHTML = '';
  // hero badge
  const hero = document.createElement('div');
  hero.className = 'actor';
  hero.style.left = HERO_POS.x + 'px'; hero.style.top = '238px';
  hero.innerHTML = `
    <div class="name">⚓ You, the Spice Runner</div>
    <div class="hpwrap"><div class="hpfill" style="width:${Math.max(0, s.hp / s.maxHp * 100)}%"></div>
      <div class="hptext">❤️ ${Math.max(0, s.hp)} / ${s.maxHp}</div></div>
    ${c.heroBlock > 0 ? `<div class="blockbadge">${c.heroBlock}</div>` : ''}
    <div class="statuses">${statusChips(c.heroStatus)}${c.powers.strength ? `<span class="st-chip st-strong">💪 Strong ${c.powers.strength}</span>` : ''}</div>`;
  actors.appendChild(hero);
  // enemy badges
  c.enemies.forEach((e, i) => {
    if (e.dead) return;
    const pos = enemyPos(i, c.enemies.length, e.boss);
    const it = intentLabel(e);
    const el = document.createElement('div');
    el.className = 'actor' + (actions.targeting ? ' targetable' : '');
    el.style.left = pos.x + 'px';
    el.style.top = (e.boss ? 64 : 196) + 'px';
    el.innerHTML = `
      <div class="intent ${it.cls}">${it.icon} ${it.text}</div>
      <div class="name">${e.elite ? '⭐ ' : ''}${esc(e.name)}</div>
      <div class="hpwrap"><div class="hpfill" style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></div>
        <div class="hptext">❤️ ${Math.max(0, e.hp)} / ${e.maxHp}</div></div>
      ${e.block > 0 ? `<div class="blockbadge">${e.block}</div>` : ''}
      <div class="statuses">${statusChips(e.status)}</div>
      <div class="target-ring"></div>`;
    if (actions.targeting) el.addEventListener('click', () => actions.onTarget(e));
    actors.appendChild(el);
  });
  bindStatusTooltips(actors);

  // hand, fanned
  const hand = els.hand();
  hand.innerHTML = '';
  const n = c.hand.length;
  c.hand.forEach((inst, i) => {
    const el = cardElement(inst);
    const mid = (n - 1) / 2;
    el.style.transform = `rotate(${(i - mid) * 4.2}deg) translateY(${Math.abs(i - mid) * 7}px)`;
    el.style.zIndex = 10 + i;
    if (!actions.canPlay(inst)) el.classList.add('unplayable');
    if (actions.selectedUid === inst.uid) el.classList.add('sel');
    el.title = `Key ${i + 1}`;
    el.addEventListener('click', () => actions.onCard(inst));
    bindCardTooltip(el, inst);
    hand.appendChild(el);
  });
}
export function hideCombat() {
  els.combatUi().classList.add('hidden');
  els.log().classList.add('hidden');
  els.actors().innerHTML = '';
}

// ---------- screens ----------
function panel(html) {
  els.screen().innerHTML = `<div class="panel-wrap"><div class="panel">${html}</div></div>`;
  return els.screen();
}
export function clearScreen() { els.screen().innerHTML = ''; }

export function renderTitle(actions) {
  hideCombat();
  els.hud().classList.add('hidden');
  els.screen().innerHTML = `
  <div id="title-wrap">
    <h1 id="game-title">ARUS REMPAH</h1>
    <div id="game-sub">A Spice-Route Roguelike Deckbuilder</div>
    <p id="title-blurb">Sail the sunset strait, build a deck of kris strikes, monsoon waves and
      volcano hearts, and topple the <b>Raja Rempah</b> on his throne of cloves. Every island is a
      choice; every card is cargo you chose to carry. Death ends the run — the current remembers.</p>
    <button class="btn" id="btn-start" style="font-size:24px;padding:16px 52px;">⛵ SET SAIL</button>
    <div class="howto">
      <div><b>♠ Build your deck</b><br>Win fights to draft 1 of 3 cards. Rarer cards wear gold frames. Remove weak cards at shops, upgrade at rest sites.</div>
      <div><b>⚔️ Read the intent</b><br>The badge over each enemy shows its next move. Block the big hits, burn and poison the rest. You have 3 ⚡ energy a turn.</div>
      <div><b>🗺️ Chart the strait</b><br>Pick your path across 8 islands — elites guard relics, shrines demand prices — then face the Raja. Keys: 1–9 cards, E end turn, M map.</div>
    </div>
  </div>`;
  $('btn-start').addEventListener('click', actions.onStart);
}

const NODE_META = {
  combat: ['⚔️', 'Battle'], elite: ['⭐', 'Elite'], rest: ['🔥', 'Rest'],
  shop: ['🪙', 'Shop'], event: ['❓', 'Event'], boss: ['👑', 'RAJA'],
};
export function renderMap(s, actions, viewOnly = false) {
  hideCombat();
  const avail = new Set(viewOnly ? [] : availableNodes(s));
  const X = col => 92 + col * 118, Y = lane => 128 + lane * 108;
  let paths = '';
  for (const n of s.map) for (const eid of n.edges) {
    const m = nodeById(s, eid);
    const travelled = s.visited.includes(n.id) && (s.visited.includes(eid) || s.posId === eid);
    const live = avail.has(eid) && (s.posId === n.id || !s.posId);
    paths += `<path d="M ${X(n.col)} ${Y(n.lane)} C ${X(n.col) + 56} ${Y(n.lane)}, ${X(m.col) - 56} ${Y(m.lane)}, ${X(m.col)} ${Y(m.lane)}"
      fill="none" stroke="${travelled ? '#b02a30' : live ? '#e08a2e' : 'rgba(124,74,22,.45)'}"
      stroke-width="${travelled || live ? 5 : 3}" stroke-dasharray="${travelled ? '0' : '7 6'}" stroke-linecap="round"/>`;
  }
  // sea doodles on the parchment
  let doodles = '';
  for (let i = 0; i < 26; i++) {
    const x = 40 + (i * 173) % 1080, y = 96 + (i * 131) % 440;
    doodles += `<path d="M ${x} ${y} q 10 -8 20 0 q 10 8 20 0" fill="none" stroke="rgba(20,101,94,.35)" stroke-width="2.4"/>`;
  }
  const nodesHtml = s.map.map(n => {
    const [icon, label] = NODE_META[n.type];
    const cls = ['map-node', n.type === 'boss' ? 'boss' : '',
      s.visited.includes(n.id) ? 'done' : '', s.posId === n.id ? 'current' : '',
      avail.has(n.id) ? 'avail' : ''].join(' ');
    return `<div class="${cls}" data-node="${n.id}" style="left:${X(n.col)}px;top:${Y(n.lane)}px"
      title="${label}">${icon}<span class="nlbl">${label}</span></div>`;
  }).join('');
  els.screen().innerHTML = `
  <div id="map-wrap"><div id="map-panel">
    <div id="map-title">🗺️ THE SPICE STRAIT</div>
    <div id="map-sub">${viewOnly ? 'Your chart so far — press M or click Close to return.'
      : s.posId ? 'Choose your next island. Glowing routes are open to you.'
      : 'Choose your first island, Spice Runner.'}</div>
    <svg id="map-svg" viewBox="0 0 1168 610" preserveAspectRatio="none">${doodles}${paths}</svg>
    ${nodesHtml}
    <div id="map-legend">⚔️ Battle &nbsp;·&nbsp; ⭐ Elite (relic) &nbsp;·&nbsp; 🔥 Rest &nbsp;·&nbsp; 🪙 Shop &nbsp;·&nbsp; ❓ Event &nbsp;·&nbsp; 👑 The Raja Rempah awaits at the end of every route</div>
    ${viewOnly ? '<button class="btn teal" id="btn-close-map" style="position:absolute;right:22px;top:16px;z-index:5;">Close</button>' : ''}
  </div></div>`;
  els.screen().querySelectorAll('.map-node.avail').forEach(el =>
    el.addEventListener('click', () => actions.onNode(el.dataset.node)));
  const close = $('btn-close-map');
  if (close) close.addEventListener('click', actions.onCloseMap);
}

export function renderReward(s, reward, actions) {
  const relic = reward.relic ? RELIC_BY_ID[reward.relic] : null;
  const root = panel(`
    <h2>🏆 Victory!</h2>
    <div class="reward-line">
      <span class="reward-chip">🪙 +${reward.gold} gold</span>
      ${reward.healed ? `<span class="reward-chip">❤️ +${reward.healed} healed (Jamu Kettle)</span>` : ''}
      ${relic ? `<span class="reward-chip">${relic.icon} Relic: ${relic.name}</span>` : ''}
    </div>
    ${relic ? `<div class="sub">${relic.text}</div>` : ''}
    <div class="sub" style="font-size:19px;font-weight:700;">Choose a card for your deck (${s.deck.length} cards)</div>
    <div class="choice-row" id="draft-row"></div>
    <button class="btn ghost" id="btn-skip">Skip — keep the deck lean</button>`);
  const row = root.querySelector('#draft-row');
  reward.cards.forEach(inst => {
    const el = cardElement(inst, { big: true });
    el.addEventListener('click', () => actions.onDraft(inst));
    bindCardTooltip(el, inst);
    row.appendChild(el);
  });
  $('btn-skip').addEventListener('click', () => actions.onDraft(null));
}

export function renderShop(s, shop, actions) {
  const root = panel(`
    <h2>🪙 The Floating Market</h2>
    <div class="sub">“Cloves, cards, curios — everything has a price, sailor.” &nbsp; Your purse: <b>🪙 ${s.gold}</b></div>
    <div class="shop-row" id="shop-cards"></div>
    <div class="shop-row" id="shop-relics" style="margin-top:6px;"></div>
    <button class="btn ghost" id="btn-remove" ${shop.removed || s.gold < s.removeCost ? 'disabled' : ''}>
      🗑️ Remove a card from your deck — 🪙 ${s.removeCost}</button>
    <button class="btn teal" id="btn-leave">⛵ Sail on</button>`);
  const cardsRow = root.querySelector('#shop-cards');
  shop.cards.forEach((item, i) => {
    const el = cardElement(item.inst, { big: true, price: item.sold ? 'SOLD' : item.price, sold: item.sold });
    if (!item.sold) el.addEventListener('click', () => actions.onBuyCard(i));
    bindCardTooltip(el, item.inst);
    cardsRow.appendChild(el);
  });
  const relicRow = root.querySelector('#shop-relics');
  shop.relics.forEach((item, i) => {
    const r = RELIC_BY_ID[item.id];
    const el = document.createElement('div');
    el.className = 'shop-relic' + (item.sold ? ' sold' : '');
    el.innerHTML = `<div class="orb">${r.icon}</div><div class="rname">${r.name}</div>
      <div class="rtext">${r.text}</div>
      <div class="reward-chip">🪙 ${item.sold ? 'SOLD' : item.price}</div>`;
    if (!item.sold) el.addEventListener('click', () => actions.onBuyRelic(i));
    relicRow.appendChild(el);
  });
  $('btn-remove').addEventListener('click', actions.onRemoveCard);
  $('btn-leave').addEventListener('click', actions.onLeave);
}

export function renderRest(s, actions) {
  const heal = Math.floor(s.maxHp * 0.3);
  panel(`
    <h2>🔥 Rest Cove</h2>
    <div class="sub">A sheltered beach, driftwood fire, the smell of grilled fish. The strait can wait an hour.</div>
    <div class="choice-row">
      <button class="btn teal" id="btn-heal" style="font-size:21px;padding:22px 36px;">😴 Rest<br>
        <span style="font-size:15px;font-weight:700;">Heal ${heal} HP (${Math.max(0, s.hp)} → ${Math.min(s.maxHp, s.hp + heal)})</span></button>
      <button class="btn" id="btn-smith" style="font-size:21px;padding:22px 36px;">🔨 Smith<br>
        <span style="font-size:15px;font-weight:700;">Upgrade a card in your deck</span></button>
    </div>`);
  $('btn-heal').addEventListener('click', actions.onHeal);
  $('btn-smith').addEventListener('click', actions.onSmith);
}

export function renderEvent(s, ev, actions) {
  panel(`
    <h2>${ev.icon} ${esc(ev.title)}</h2>
    <p class="event-text">${esc(ev.text)}</p>
    <div id="event-choices" style="display:flex;flex-direction:column;align-items:center;"></div>`);
  const box = $('event-choices');
  ev.choices.forEach((ch, i) => {
    const afford = (!ch.gold || ch.gold >= 0 || s.gold >= -ch.gold);
    const b = document.createElement('button');
    b.className = 'btn ' + (i === ev.choices.length - 1 ? 'ghost' : i === 0 ? '' : 'teal');
    b.style.minWidth = '480px';
    b.textContent = ch.label + (afford ? '' : ' (not enough gold)');
    b.disabled = !afford;
    b.addEventListener('click', () => actions.onChoice(i));
    box.appendChild(b);
  });
}

export function renderDeckPicker(s, title, sub, actions, filterFn = () => true) {
  const root = panel(`
    <h2>${esc(title)}</h2><div class="sub">${esc(sub)}</div>
    <div class="deck-grid" id="deck-grid"></div>
    <button class="btn ghost" id="btn-cancel">Cancel</button>`);
  const grid = root.querySelector('#deck-grid');
  s.deck.filter(filterFn).forEach(inst => {
    const el = cardElement(inst);
    el.addEventListener('click', () => actions.onPick(inst));
    bindCardTooltip(el, inst);
    grid.appendChild(el);
  });
  $('btn-cancel').addEventListener('click', actions.onCancel);
}

export function renderEnd(s, won, actions) {
  hideCombat();
  const { rows, total } = scoreRun(s, won);
  panel(`
    <h1>${won ? '👑 THE RAJA FALLS!' : '🌊 THE CURRENT CLAIMS YOU'}</h1>
    <div class="sub" style="font-size:18px;">${won
      ? 'The throne of cloves is yours, Spice Runner. Every harbour from here to the sunrise will sing of this run.'
      : `Your ship breaks on island ${s.visited.length + 1} of 9 — but the deck you built sails on in legend.`}</div>
    <table class="score-table">
      ${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}
      <tr class="total"><td>Run score</td><td>${total}</td></tr>
    </table>
    <div class="sub">Final deck: ${s.deck.length} cards · Relics: ${s.relics.length ? s.relics.map(id => RELIC_BY_ID[id].icon).join(' ') : 'none'} · Cards played: ${s.cardsPlayed}</div>
    <button class="btn" id="btn-again" style="font-size:22px;padding:15px 46px;">⛵ SAIL AGAIN</button>`);
  $('btn-again').addEventListener('click', actions.onAgain);
}
export { EVENTS };
