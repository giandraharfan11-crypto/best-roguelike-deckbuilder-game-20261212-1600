// Arus Rempah — game data: the card pool, relics, enemies and events of the
// spice-route archipelago. Every card carries its upgraded form beside the base
// form so the rest-site smith and the draft can show both at a glance.

export const RARITY_WEIGHT = { common: 62, uncommon: 29, rare: 9 };

// Card fields: id, name, cost, type (attack|skill|power), rarity, art (icon key),
// hue (art palette), text (rules, {n} filled from vals), vals, up {cost?, vals, text?},
// fx: effect script read by the engine. Targeted cards carry target:'enemy'.
export const CARDS = [
  { id:'kris', name:'Kris Strike', cost:1, type:'attack', rarity:'starter', art:'kris', hue:28,
    text:'Deal <b>{dmg}</b> damage.', vals:{dmg:6}, up:{vals:{dmg:9}},
    fx:[{k:'dmg', v:'dmg'}], target:'enemy' },
  { id:'veil', name:'Batik Veil', cost:1, type:'skill', rarity:'starter', art:'veil', hue:265,
    text:'Gain <b>{blk}</b> Block.', vals:{blk:5}, up:{vals:{blk:8}},
    fx:[{k:'block', v:'blk'}] },
  { id:'clove', name:'Clove Bomb', cost:1, type:'attack', rarity:'common', art:'bomb', hue:18,
    text:'Deal <b>{dmg}</b> damage to ALL enemies.', vals:{dmg:5}, up:{vals:{dmg:8}},
    fx:[{k:'dmgAll', v:'dmg'}] },
  { id:'monsoon', name:'Monsoon Wave', cost:2, type:'attack', rarity:'common', art:'wave', hue:196,
    text:'Deal <b>{dmg}</b> damage. Apply <span class="kw">Weak</span> {weak}.', vals:{dmg:9, weak:1}, up:{vals:{dmg:13, weak:2}},
    fx:[{k:'dmg', v:'dmg'}, {k:'weak', v:'weak'}], target:'enemy' },
  { id:'gamelan', name:'Gamelan Chime', cost:1, type:'skill', rarity:'common', art:'gong', hue:44,
    text:'Draw <b>{draw}</b> cards.', vals:{draw:2}, up:{vals:{draw:3}},
    fx:[{k:'draw', v:'draw'}] },
  { id:'rendang', name:'Rendang Feast', cost:1, type:'skill', rarity:'common', art:'feast', hue:12,
    text:'Heal <b>{heal}</b> HP. <span class="kw">Exhaust</span>.', vals:{heal:6}, up:{vals:{heal:10}},
    fx:[{k:'heal', v:'heal'}], exhaust:true },
  { id:'spear', name:'Bamboo Spear', cost:1, type:'attack', rarity:'common', art:'spear', hue:96,
    text:'Deal <b>{dmg}</b> damage. If the enemy intends to attack, deal <b>{bonus}</b> more.',
    vals:{dmg:6, bonus:4}, up:{vals:{dmg:8, bonus:6}},
    fx:[{k:'dmgIntent', v:'dmg', bonus:'bonus'}], target:'enemy' },
  { id:'shieldwall', name:'Teak Bulwark', cost:2, type:'skill', rarity:'common', art:'shield', hue:32,
    text:'Gain <b>{blk}</b> Block.', vals:{blk:12}, up:{vals:{blk:16}},
    fx:[{k:'block', v:'blk'}] },
  { id:'pepper', name:'Pepper Spray', cost:0, type:'skill', rarity:'common', art:'pepper', hue:0,
    text:'Apply <span class="kw">Weak</span> {weak} and <span class="kw">Vulnerable</span> {vuln}.',
    vals:{weak:1, vuln:1}, up:{vals:{weak:2, vuln:2}},
    fx:[{k:'weak', v:'weak'}, {k:'vuln', v:'vuln'}], target:'enemy' },
  { id:'dart', name:'Blowpipe Dart', cost:0, type:'attack', rarity:'common', art:'dart', hue:140,
    text:'Deal <b>{dmg}</b> damage. Apply <span class="kw">Poison</span> {psn}.',
    vals:{dmg:3, psn:2}, up:{vals:{dmg:5, psn:3}},
    fx:[{k:'dmg', v:'dmg'}, {k:'poison', v:'psn'}], target:'enemy' },
  { id:'tide', name:'Turning Tide', cost:1, type:'skill', rarity:'common', art:'tide', hue:210,
    text:'Gain <b>{blk}</b> Block. Draw <b>1</b> card.', vals:{blk:6}, up:{vals:{blk:9}},
    fx:[{k:'block', v:'blk'}, {k:'draw', v:1}] },
  { id:'flurry', name:'Silat Flurry', cost:1, type:'attack', rarity:'uncommon', art:'flurry', hue:340,
    text:'Deal <b>{dmg}</b> damage <b>{hits}</b> times.', vals:{dmg:3, hits:3}, up:{vals:{dmg:4, hits:3}},
    fx:[{k:'dmgMulti', v:'dmg', hits:'hits'}], target:'enemy' },
  { id:'volcano', name:'Volcano Heart', cost:2, type:'attack', rarity:'uncommon', art:'volcano', hue:8,
    text:'Deal <b>{dmg}</b> damage. Apply <span class="kw">Burn</span> {burn}.',
    vals:{dmg:12, burn:3}, up:{vals:{dmg:16, burn:4}},
    fx:[{k:'dmg', v:'dmg'}, {k:'burn', v:'burn'}], target:'enemy' },
  { id:'nutmeg', name:'Nutmeg Charm', cost:1, type:'power', rarity:'uncommon', art:'charm', hue:36,
    text:'At the start of your turn, gain <b>{blk}</b> Block.', vals:{blk:3}, up:{vals:{blk:5}},
    fx:[{k:'power', power:'turnBlock', v:'blk'}] },
  { id:'saffron', name:'Saffron Surge', cost:0, type:'skill', rarity:'uncommon', art:'surge', hue:48,
    text:'Gain <b>{en}</b> Energy. <span class="kw">Exhaust</span>.', vals:{en:2}, up:{vals:{en:3}},
    fx:[{k:'energy', v:'en'}], exhaust:true },
  { id:'shadow', name:'Wayang Shadow', cost:1, type:'skill', rarity:'uncommon', art:'shadow', hue:280,
    text:'Gain <b>{blk}</b> Block. Apply <span class="kw">Vulnerable</span> {vuln} to ALL enemies.',
    vals:{blk:7, vuln:1}, up:{vals:{blk:10, vuln:2}},
    fx:[{k:'block', v:'blk'}, {k:'vulnAll', v:'vuln'}] },
  { id:'harpoon', name:'Coral Harpoon', cost:2, type:'attack', rarity:'uncommon', art:'harpoon', hue:174,
    text:'Deal <b>{dmg}</b> damage. Draw <b>1</b> card.', vals:{dmg:11}, up:{vals:{dmg:15}},
    fx:[{k:'dmg', v:'dmg'}, {k:'draw', v:1}], target:'enemy' },
  { id:'antidote', name:'Jamu Tonic', cost:1, type:'skill', rarity:'uncommon', art:'tonic', hue:120,
    text:'Heal <b>{heal}</b> HP. Gain <b>{blk}</b> Block. <span class="kw">Exhaust</span>.',
    vals:{heal:4, blk:6}, up:{vals:{heal:7, blk:9}},
    fx:[{k:'heal', v:'heal'}, {k:'block', v:'blk'}], exhaust:true },
  { id:'storm', name:'Krakatoa Roar', cost:3, type:'attack', rarity:'rare', art:'roar', hue:16,
    text:'Deal <b>{dmg}</b> damage to ALL enemies. Apply <span class="kw">Burn</span> {burn} to ALL.',
    vals:{dmg:14, burn:2}, up:{vals:{dmg:19, burn:3}},
    fx:[{k:'dmgAll', v:'dmg'}, {k:'burnAll', v:'burn'}] },
  { id:'dragon', name:'Komodo Fang', cost:2, type:'attack', rarity:'rare', art:'fang', hue:84,
    text:'Deal <b>{dmg}</b> damage. Apply <span class="kw">Poison</span> {psn}.',
    vals:{dmg:10, psn:5}, up:{vals:{dmg:14, psn:7}},
    fx:[{k:'dmg', v:'dmg'}, {k:'poison', v:'psn'}], target:'enemy' },
  { id:'pearl', name:'Pearl of the Deep', cost:1, type:'power', rarity:'rare', art:'pearl', hue:200,
    text:'Your attacks deal <b>+{str}</b> damage.', vals:{str:2}, up:{vals:{str:3}},
    fx:[{k:'power', power:'strength', v:'str'}] },
  { id:'phoenix', name:'Garuda Wings', cost:2, type:'skill', rarity:'rare', art:'wings', hue:40,
    text:'Gain <b>{blk}</b> Block. Draw <b>{draw}</b> cards.', vals:{blk:10, draw:2}, up:{vals:{blk:14, draw:3}},
    fx:[{k:'block', v:'blk'}, {k:'draw', v:'draw'}] },
  { id:'anchor', name:'Anchor Drop', cost:3, type:'attack', rarity:'rare', art:'anchor', hue:222,
    text:'Deal <b>{dmg}</b> damage. Gain <b>{blk}</b> Block.', vals:{dmg:18, blk:8}, up:{vals:{dmg:24, blk:12}},
    fx:[{k:'dmg', v:'dmg'}, {k:'block', v:'blk'}], target:'enemy' },
  { id:'ritual', name:'Spice Ritual', cost:1, type:'power', rarity:'rare', art:'ritual', hue:300,
    text:'At the start of your turn, draw <b>{draw}</b> extra card.', vals:{draw:1}, up:{vals:{draw:1}, cost:0},
    fx:[{k:'power', power:'turnDraw', v:'draw'}] },
  { id:'curse', name:'Salted Wound', cost:1, type:'skill', rarity:'curse', art:'curse', hue:0,
    text:'<span class="kw">Unplayable.</span> At the end of your turn, lose <b>1</b> HP.',
    vals:{}, up:{vals:{}}, fx:[], unplayable:true },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const STARTER_DECK = ['kris','kris','kris','kris','veil','veil','veil','veil','clove','gamelan'];

export const RELICS = [
  { id:'compass', icon:'🧭', name:'Brass Compass', price:150, text:'Draw 1 extra card on the first turn of each combat.' },
  { id:'lantern', icon:'🏮', name:'Harbour Lantern', price:140, text:'Start each combat with 8 Block.' },
  { id:'mortar', icon:'🥣', name:'Stone Mortar', price:160, text:'Your Poison and Burn deal +1 damage.' },
  { id:'sail', icon:'⛵', name:'Patchwork Sail', price:170, text:'Gain 1 Energy on the first turn of each combat.' },
  { id:'amulet', icon:'📿', name:'Coral Amulet', price:150, text:'+12 Max HP. Heal 12 now.' },
  { id:'ledger', icon:'📜', name:'Merchant Ledger', price:130, text:'Enemies drop 25% more gold.' },
  { id:'kettle', icon:'🫖', name:'Jamu Kettle', price:140, text:'Heal 4 HP after each combat.' },
  { id:'fang', icon:'🦷', name:'Tiger Fang', price:180, text:'Your first attack each combat deals double damage.' },
  { id:'bell', icon:'🔔', name:'Temple Bell', price:160, text:'Elites and the boss start with 2 Weak.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

// Enemy kinds: silhouette + palette keys are read by the painter in art.js.
// moves: weighted intent table; kind attack|multi|defend|buff|debuff.
export const ENEMIES = {
  crab: { name:'Spice Crab', hp:[26,32], kind:'crab', scale:0.92,
    moves:[{kind:'attack', dmg:7, w:3}, {kind:'defend', blk:8, w:2}, {kind:'attack', dmg:5, hits:2, w:2}] },
  monkey: { name:'Mischief Macaque', hp:[22,28], kind:'monkey', scale:0.9,
    moves:[{kind:'attack', dmg:6, w:3}, {kind:'debuff', weak:1, w:2}, {kind:'buff', str:2, w:1}] },
  pirate: { name:'Pepper Pirate', hp:[34,42], kind:'pirate', scale:1.0,
    moves:[{kind:'attack', dmg:9, w:3}, {kind:'attack', dmg:6, hits:2, w:2}, {kind:'defend', blk:10, w:1}] },
  cultist: { name:'Ash Cultist', hp:[30,38], kind:'cultist', scale:1.0,
    moves:[{kind:'buff', str:3, w:2}, {kind:'attack', dmg:8, w:3}, {kind:'debuff', frail:1, w:1}] },
  serpent: { name:'Reef Serpent', hp:[38,46], kind:'serpent', scale:1.05,
    moves:[{kind:'attack', dmg:10, w:3}, {kind:'debuff', vuln:1, w:2}, {kind:'attack', dmg:7, hits:2, w:2}] },
  golem: { name:'Teak Golem', hp:[48,56], kind:'golem', scale:1.18,
    moves:[{kind:'attack', dmg:12, w:3}, {kind:'defend', blk:16, w:2}, {kind:'buff', str:2, w:1}] },
  witch: { name:'Monsoon Witch', hp:[42,50], kind:'witch', scale:1.05,
    moves:[{kind:'attack', dmg:10, w:3}, {kind:'debuff', weak:2, w:2}, {kind:'defend', blk:12, w:2}] },
  captain: { name:'Captain Lada', hp:[78,88], kind:'captain', scale:1.22, elite:true,
    moves:[{kind:'attack', dmg:14, w:3}, {kind:'attack', dmg:7, hits:3, w:2}, {kind:'buff', str:2, w:1}, {kind:'defend', blk:14, w:1}] },
  guardian: { name:'Garuda Guardian', hp:[86,96], kind:'guardian', scale:1.3, elite:true,
    moves:[{kind:'attack', dmg:16, w:3}, {kind:'defend', blk:18, w:2}, {kind:'debuff', frail:2, w:1}] },
  boss: { name:'RAJA REMPAH', hp:[110,110], kind:'boss', scale:1.58, boss:true,
    moves:[{kind:'attack', dmg:13, w:3}, {kind:'attack', dmg:7, hits:3, w:2},
           {kind:'buff', str:3, w:1}, {kind:'debuff', weak:1, vuln:1, w:1}, {kind:'defend', blk:20, w:1}] },
};

// Encounter tables by depth band (column index 0..7, boss at 8).
export function encounterFor(col, nodeType, rng) {
  if (nodeType === 'boss') return ['boss'];
  if (nodeType === 'elite') return [rng() < 0.5 ? 'captain' : 'guardian'];
  const early = [['crab'], ['monkey'], ['crab','monkey'], ['pirate']];
  const mid = [['pirate','monkey'], ['cultist'], ['serpent'], ['pirate','crab'], ['cultist','monkey']];
  const late = [['serpent','cultist'], ['golem'], ['witch'], ['pirate','serpent'], ['witch','monkey']];
  const table = col <= 2 ? early : col <= 5 ? mid : late;
  return table[Math.floor(rng() * table.length)];
}

export const EVENTS = [
  { id:'shrine', icon:'🛕', title:'The Sunken Shrine',
    text:'Barnacled steps lead down to a shrine of the old spice kings. A stone bowl waits, empty and expectant. The tide is turning — whatever you offer, offer it now.',
    choices:[
      { label:'Offer blood (−8 HP): gain a Rare card', fx:'rareCard', hp:-8 },
      { label:'Offer gold (−60): gain a Relic', fx:'relic', gold:-60 },
      { label:'Walk away', fx:'none' } ] },
  { id:'merchant', icon:'🧺', title:'The Drifting Merchant',
    text:'A raft piled with cloves bumps against your hull. “One bargain, sailor, then the current takes me.” His grin is all gold teeth.',
    choices:[
      { label:'Buy a mystery card (−45 gold)', fx:'mysteryCard', gold:-45 },
      { label:'Sell your stories (+70 gold)', fx:'gold', gold:70 },
      { label:'Wave him off', fx:'none' } ] },
  { id:'storm', icon:'🌩️', title:'Squall Line',
    text:'Black clouds stack over the strait. You can ride the squall and arrive battered but richer in salvage, or anchor in the lee and rest while it passes.',
    choices:[
      { label:'Ride the squall (−10 HP, +90 gold)', fx:'gold', hp:-10, gold:90 },
      { label:'Anchor and rest (heal 14 HP)', fx:'heal', hp:14 },
      { label:'Trim sails and push on', fx:'none' } ] },
  { id:'grove', icon:'🌴', title:'Nutmeg Grove',
    text:'An uncharted islet, heavy with ripe nutmeg. The grove-keeper, an old woman with betel-red teeth, offers to teach your hands a new trick — for a price she will not name.',
    choices:[
      { label:'Learn the trick (upgrade a random card)', fx:'upgradeRandom' },
      { label:'Gather nutmeg (+55 gold, gain Salted Wound)', fx:'curseGold', gold:55 },
      { label:'Thank her and sail on', fx:'none' } ] },
];
