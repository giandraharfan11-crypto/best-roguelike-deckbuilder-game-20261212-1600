// Arus Rempah — procedural art. The whole scene is painted in code: a layered
// sunset strait, the spice-ship deck the fighting happens on, the hero and ten
// enemy silhouettes, particles and floating damage numbers. Card faces get a
// small generated SVG scene per icon key, tinted by the card's hue.

const TAU = Math.PI * 2;
export const W = 1280, H = 720;
export const DECK_Y = 512; // where feet stand

let embers = [];
for (let i = 0; i < 46; i++) embers.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.4, s: .12 + Math.random() * .4, ph: Math.random() * TAU });

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function blob(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}
function poly(ctx, pts, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}

// ---------- backdrop: sky, sun, islands, sea, deck ----------
export function paintBackdrop(ctx, t, mood = 'sunset') {
  const sky = mood === 'boss'
    ? [[0, '#1c0b26'], [.42, '#4a1440'], [.72, '#8f2a3a'], [1, '#d96a35']]
    : [[0, '#2c1a4e'], [.34, '#6e2a5e'], [.62, '#c94f4e'], [.84, '#f08c3e'], [1, '#ffc46b']];
  ctx.fillStyle = grad(ctx, 0, 0, 0, 470, sky); ctx.fillRect(0, 0, W, 470);

  // stars fading in up top
  ctx.fillStyle = 'rgba(255,240,210,.75)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173.3) % W, y = (i * 97.7) % 210;
    ctx.globalAlpha = .25 + .55 * Math.abs(Math.sin(t * .7 + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // sun with halo + banded disc, setting beside the volcano cone
  const sx = 448, sy = 398;
  const halo = ctx.createRadialGradient(sx, sy, 30, sx, sy, 330);
  halo.addColorStop(0, mood === 'boss' ? 'rgba(255,110,60,.55)' : 'rgba(255,190,90,.6)');
  halo.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = halo; ctx.fillRect(sx - 340, sy - 340, 680, 680);
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, 92, 0, TAU); ctx.clip();
  ctx.fillStyle = grad(ctx, 0, sy - 92, 0, sy + 92,
    [[0, '#ffe9a8'], [.55, '#ffb84d'], [1, mood === 'boss' ? '#e4572e' : '#ff8c42']]);
  ctx.fillRect(sx - 92, sy - 92, 184, 184);
  ctx.fillStyle = 'rgba(90,30,60,.35)';
  for (let i = 0; i < 5; i++) ctx.fillRect(sx - 92, sy + 18 + i * 16, 184, 3 + i * 1.6);
  ctx.restore();

  // clouds: layered translucent ellipses drifting
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 211 + t * (4 + i)) % (W + 320)) - 160;
    const cy = 66 + (i * 47) % 190, s = .7 + (i % 3) * .35;
    ctx.fillStyle = i % 2 ? 'rgba(70,26,70,.5)' : 'rgba(255,150,110,.34)';
    blob(ctx, cx, cy, 92 * s, 17 * s, ctx.fillStyle);
    blob(ctx, cx + 52 * s, cy + 7, 64 * s, 13 * s, ctx.fillStyle);
    blob(ctx, cx - 58 * s, cy + 8, 56 * s, 12 * s, ctx.fillStyle);
  }

  // far island chain + volcano
  poly(ctx, [[0,470],[120,398],[240,438],[360,470]], '#4a2350');
  poly(ctx, [[880,470],[1000,404],[1130,442],[1280,470]], '#4a2350');
  poly(ctx, [[430,470],[560,318],[596,296],[632,318],[760,470]], '#5b2a56'); // volcano cone
  poly(ctx, [[578,330],[596,296],[614,330],[604,344],[596,334],[588,346]], '#ffb84d'); // lava cap
  ctx.strokeStyle = 'rgba(255,160,80,.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(596, 340); ctx.quadraticCurveTo(588, 392, 572, 438); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(602, 342); ctx.quadraticCurveTo(616, 396, 634, 442); ctx.stroke();
  // smoke plume
  for (let i = 0; i < 6; i++) {
    const py = 286 - i * 26 - ((t * 14 + i * 30) % 26);
    blob(ctx, 596 + i * 13 + Math.sin(t + i) * 5, py, 15 + i * 7, 10 + i * 4, 'rgba(60,34,66,.42)');
  }
  // near headlands with palm silhouettes
  poly(ctx, [[0,486],[90,428],[210,452],[330,486]], '#33183e');
  poly(ctx, [[950,486],[1080,430],[1200,456],[1280,486]], '#33183e');
  palm(ctx, 92, 440, 1.05, '#24102e'); palm(ctx, 150, 452, .8, '#24102e');
  palm(ctx, 1148, 448, 1.0, '#24102e'); palm(ctx, 1206, 460, .72, '#24102e');

  // sea
  ctx.fillStyle = grad(ctx, 0, 462, 0, 560, [[0, '#8f4a63'], [.4, '#5e2f5e'], [1, '#2c1a44']]);
  ctx.fillRect(0, 462, W, 110);
  // sun glitter path
  for (let i = 0; i < 90; i++) {
    const y = 468 + (i * 37.3) % 92;
    const spread = 26 + (y - 462) * 1.5;
    const x = sx + Math.sin(i * 12.9898) * spread + Math.sin(t * 2.2 + i * 1.7) * 7;
    const len = 12 + ((i * 53) % 34) * (0.5 + (y - 462) / 110);
    ctx.fillStyle = `rgba(255,${170 + (i % 40)},90,${.34 + .4 * Math.abs(Math.sin(t * 3 + i))})`;
    ctx.fillRect(x - len / 2, y, len, 2.6);
  }
  // wave strokes
  ctx.strokeStyle = 'rgba(255,205,160,.28)'; ctx.lineWidth = 2;
  for (let r = 0; r < 4; r++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = 486 + r * 22 + Math.sin(x * .02 + t * 1.6 + r * 2) * 3;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  paintDeck(ctx, t);
  // drifting embers / spice dust
  for (const e of embers) {
    e.y -= e.s; e.x += Math.sin(t + e.ph) * .35;
    if (e.y < -6) { e.y = H + 6; e.x = Math.random() * W; }
    ctx.fillStyle = `rgba(255,196,110,${.35 + .4 * Math.sin(t * 2 + e.ph) ** 2})`;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.fill();
  }
}

function palm(ctx, x, y, s, color) {
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  ctx.lineWidth = 6 * s;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8 * s, y - 34 * s, x + 20 * s, y - 58 * s); ctx.stroke();
  ctx.lineWidth = 4 * s;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * (0.08 + i * 0.17);
    ctx.beginPath(); ctx.moveTo(x + 20 * s, y - 58 * s);
    ctx.quadraticCurveTo(x + 20 * s + Math.cos(a) * 34 * s, y - 58 * s + Math.sin(a) * 26 * s - 8 * s,
      x + 20 * s + Math.cos(a) * 52 * s, y - 58 * s + Math.sin(a) * 30 * s + 14 * s);
    ctx.stroke();
  }
}

function paintDeck(ctx, t) {
  // hull + plank floor in perspective
  poly(ctx, [[0,720],[0,556],[1280,556],[1280,720]], '#4a2a14');
  for (let i = 0; i < 9; i++) {
    const y = 556 + i * 20 + i * i * .6;
    ctx.fillStyle = i % 2 ? '#5a3418' : '#52300f';
    ctx.fillRect(0, y, W, 20 + i * 1.4);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(0, y, W, 2.5);
  }
  ctx.strokeStyle = 'rgba(30,15,4,.55)'; ctx.lineWidth = 2.5;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath(); ctx.moveTo(640 + i * 74, 556); ctx.lineTo(640 + i * 150, 720); ctx.stroke();
  }
  // woven mat where the duel happens
  poly(ctx, [[300,690],[380,548],[900,548],[990,690]], 'rgba(146,42,48,.82)');
  poly(ctx, [[330,682],[398,556],[882,556],[958,682]], 'rgba(196,84,52,.85)');
  ctx.strokeStyle = 'rgba(255,217,140,.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(356, 668); ctx.lineTo(416, 564); ctx.lineTo(864, 564); ctx.lineTo(930, 668); ctx.closePath(); ctx.stroke();
  // rail + posts + hanging lanterns
  ctx.fillStyle = '#38200c'; ctx.fillRect(0, 540, W, 12);
  for (let x = 26; x < W; x += 128) { ctx.fillStyle = '#452812'; ctx.fillRect(x, 508, 13, 46); }
  for (let i = 0; i < 5; i++) {
    const x = 128 + i * 256, sway = Math.sin(t * 1.4 + i * 1.9) * 5;
    ctx.strokeStyle = 'rgba(20,10,4,.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 508); ctx.lineTo(x + sway, 532); ctx.stroke();
    const g = ctx.createRadialGradient(x + sway, 546, 2, x + sway, 546, 42);
    g.addColorStop(0, 'rgba(255,214,120,.95)'); g.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = g; ctx.fillRect(x + sway - 44, 502, 88, 88);
    blob(ctx, x + sway, 546, 11, 14, '#ffca6b');
    ctx.fillStyle = '#7e3c08'; ctx.fillRect(x + sway - 8, 530, 16, 5); ctx.fillRect(x + sway - 8, 558, 16, 5);
  }
  // cargo: barrels + spice sacks at the edges
  barrel(ctx, 58, 560, 1); barrel(ctx, 112, 576, .82);
  sack(ctx, 1178, 566, '#c94f4e'); sack(ctx, 1232, 580, '#e08a2e'); sack(ctx, 1128, 584, '#3fae9c');
  // mast + furled sail, far left so the hero stands clear of it
  ctx.fillStyle = '#38200c'; ctx.fillRect(102, 116, 12, 432);
  poly(ctx, [[114,146],[214,190],[114,292]], 'rgba(243,226,187,.92)');
  ctx.strokeStyle = 'rgba(124,74,22,.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(114, 146); ctx.lineTo(214, 190); ctx.lineTo(114, 292); ctx.closePath(); ctx.stroke();
  blob(ctx, 152, 214, 15, 15, '#c94f4e'); blob(ctx, 152, 214, 9, 9, '#f3e2bb');
  // pennant streaming from the masthead
  poly(ctx, [[108,116],[168,128],[108,142]], '#e4572e');
}

function barrel(ctx, x, y, s) {
  ctx.fillStyle = '#6e4420';
  ctx.beginPath(); ctx.ellipse(x, y - 34 * s, 30 * s, 38 * s, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7e5228'; ctx.beginPath(); ctx.ellipse(x, y - 70 * s, 26 * s, 9 * s, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#33200c'; ctx.lineWidth = 4 * s;
  for (const dy of [-58, -34, -12]) { ctx.beginPath(); ctx.ellipse(x, y + dy * s, 30 * s, 8 * s, 0, 0, TAU); ctx.stroke(); }
}
function sack(ctx, x, y, spice) {
  blob(ctx, x, y - 26, 34, 34, '#a87e4e');
  poly(ctx, [[x - 13, y - 52], [x + 13, y - 52], [x + 6, y - 68], [x - 6, y - 68]], '#8a683e');
  blob(ctx, x, y - 54, 17, 7, spice);
  ctx.strokeStyle = 'rgba(60,38,12,.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y - 26, 34, 34, 0, .3, Math.PI - .3); ctx.stroke();
}

// ---------- characters ----------
function shadow(ctx, x, y, rx) { blob(ctx, x, y + 4, rx, rx * .22, 'rgba(15,5,5,.5)'); }
function limb(ctx, x0, y0, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke();
}

// Hero: spice-runner with kris dagger, batik sash, headcloth. pose: idle|attack|hurt|cast
export function paintHero(ctx, x, y, t, pose, flash) {
  const bob = Math.sin(t * 2.4) * 4;
  const lunge = pose === 'attack' ? 46 : pose === 'hurt' ? -22 : 0;
  const hx = x + lunge, hy = y + bob;
  shadow(ctx, x, y, 56);
  const skin = flash ? '#fff' : '#a86a42', cloth = flash ? '#fff' : '#14655e',
        sash = flash ? '#fff' : '#e4572e', dark = flash ? '#fff' : '#3a2410';
  // legs (sarong wrap)
  poly(ctx, [[hx - 26, hy - 88], [hx + 26, hy - 88], [hx + 34, hy - 6], [hx + 8, hy - 6], [hx, hy - 44], [hx - 10, hy - 6], [hx - 34, hy - 6]], flash ? '#fff' : '#7c2d4e');
  ctx.fillStyle = sash; ctx.fillRect(hx - 27, hy - 96, 54, 13);
  // torso
  poly(ctx, [[hx - 25, hy - 96], [hx + 25, hy - 96], [hx + 20, hy - 158], [hx - 20, hy - 158]], cloth);
  poly(ctx, [[hx - 20, hy - 158], [hx + 20, hy - 158], [hx - 24, hy - 96], [hx - 8, hy - 96]], sash); // diagonal sash
  blob(ctx, hx, hy - 128, 9, 9, flash ? '#fff' : '#f0b93e'); // amulet
  // back arm
  limb(ctx, hx - 20, hy - 150, hx - 46, hy - 122, hx - 40, hy - 92, 15, skin);
  // head + headcloth
  blob(ctx, hx + 2, hy - 178, 21, 24, skin);
  poly(ctx, [[hx - 22, hy - 192], [hx + 26, hy - 196], [hx + 18, hy - 214], [hx - 8, hy - 216]], sash);
  poly(ctx, [[hx - 22, hy - 192], [hx - 34, hy - 158], [hx - 16, hy - 166]], sash);
  blob(ctx, hx + 12, hy - 180, 3, 4, dark); // eye
  ctx.strokeStyle = dark; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(hx + 10, hy - 166, 6, .2, 2.4); ctx.stroke();
  // front arm + wavy kris
  const ax = pose === 'attack' ? hx + 66 : hx + 44, ay = pose === 'cast' ? hy - 196 : hy - 124;
  limb(ctx, hx + 20, hy - 150, hx + 40, hy - 138, ax, ay, 15, skin);
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(pose === 'attack' ? -.25 : .5);
  ctx.fillStyle = dark; ctx.fillRect(-4, -6, 9, 20);
  ctx.strokeStyle = flash ? '#fff' : '#dfe8ee'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -6);
  ctx.bezierCurveTo(12, -22, -10, -34, 4, -52); ctx.stroke();
  ctx.restore();
  if (pose === 'cast') { // sparkle ring
    ctx.strokeStyle = 'rgba(255,217,77,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ax, ay - 14, 20 + Math.sin(t * 9) * 4, 0, TAU); ctx.stroke();
  }
}

const ENEMY_PAINTERS = {
  crab(ctx, x, y, s, t, c) {
    const bob = Math.sin(t * 3) * 3;
    blob(ctx, x, y - 46 * s + bob, 62 * s, 40 * s, c.body);
    blob(ctx, x, y - 58 * s + bob, 46 * s, 30 * s, c.light);
    for (let i = -1; i <= 1; i += 2) { // claws
      const cx = x + i * 78 * s, cy = y - 66 * s + bob + Math.sin(t * 4 + i) * 5;
      limb(ctx, x + i * 48 * s, y - 40 * s, x + i * 70 * s, y - 52 * s, cx, cy, 13 * s, c.body);
      blob(ctx, cx, cy, 24 * s, 19 * s, c.body);
      poly(ctx, [[cx, cy - 8 * s], [cx + i * 30 * s, cy - 26 * s], [cx + i * 12 * s, cy + 2 * s]], c.light);
      for (let l = 0; l < 3; l++)
        limb(ctx, x + i * 44 * s, y - 22 * s, x + i * (66 + l * 8) * s, y - 8 * s, x + i * (74 + l * 10) * s, y, 7 * s, c.dark);
    }
    for (let i = -1; i <= 1; i += 2) { // eye stalks
      limb(ctx, x + i * 16 * s, y - 80 * s + bob, x + i * 20 * s, y - 100 * s + bob, x + i * 22 * s, y - 108 * s + bob, 6 * s, c.dark);
      blob(ctx, x + i * 22 * s, y - 110 * s + bob, 8 * s, 8 * s, '#fff3d6');
      blob(ctx, x + i * 20 * s, y - 110 * s + bob, 4 * s, 4 * s, '#24102e');
    }
    blob(ctx, x, y - 84 * s + bob, 15 * s, 9 * s, c.accent); // spice pile on shell
  },
  monkey(ctx, x, y, s, t, c) {
    const bob = Math.abs(Math.sin(t * 3.4)) * 7;
    ctx.strokeStyle = c.dark; ctx.lineWidth = 8 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 26 * s, y - 40 * s);
    ctx.bezierCurveTo(x + 78 * s, y - 60 * s, x + 70 * s, y - 128 * s, x + 40 * s, y - 138 * s + Math.sin(t * 5) * 6); ctx.stroke();
    blob(ctx, x, y - 62 * s - bob, 34 * s, 42 * s, c.body);
    blob(ctx, x, y - 56 * s - bob, 23 * s, 30 * s, c.light);
    limb(ctx, x - 28 * s, y - 88 * s - bob, x - 58 * s, y - 60 * s, x - 52 * s, y - 22 * s, 13 * s, c.body);
    limb(ctx, x + 28 * s, y - 88 * s - bob, x + 56 * s, y - 104 * s - bob, x + 62 * s, y - 140 * s - bob, 13 * s, c.body);
    blob(ctx, x + 62 * s, y - 146 * s - bob, 13 * s, 13 * s, c.accent); // stolen pepper
    limb(ctx, x - 16 * s, y - 28 * s, x - 34 * s, y - 12 * s, x - 40 * s, y, 14 * s, c.body);
    limb(ctx, x + 16 * s, y - 28 * s, x + 30 * s, y - 14 * s, x + 42 * s, y, 14 * s, c.body);
    blob(ctx, x - 30 * s, y - 128 * s - bob, 12 * s, 12 * s, c.body);
    blob(ctx, x + 30 * s, y - 128 * s - bob, 12 * s, 12 * s, c.body);
    blob(ctx, x, y - 126 * s - bob, 27 * s, 26 * s, c.body);
    blob(ctx, x, y - 118 * s - bob, 19 * s, 16 * s, c.light);
    blob(ctx, x - 10 * s, y - 130 * s - bob, 3.4 * s, 4.4 * s, '#24102e');
    blob(ctx, x + 10 * s, y - 130 * s - bob, 3.4 * s, 4.4 * s, '#24102e');
    ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.arc(x, y - 112 * s - bob, 9 * s, .3, Math.PI - .3); ctx.stroke();
  },
  pirate(ctx, x, y, s, t, c) { humanoid(ctx, x, y, s, t, c, 'pirate'); },
  cultist(ctx, x, y, s, t, c) { humanoid(ctx, x, y, s, t, c, 'cultist'); },
  captain(ctx, x, y, s, t, c) { humanoid(ctx, x, y, s, t, c, 'captain'); },
  witch(ctx, x, y, s, t, c) { humanoid(ctx, x, y, s, t, c, 'witch'); },
  serpent(ctx, x, y, s, t, c) {
    const sway = Math.sin(t * 2.2) * 8;
    ctx.strokeStyle = c.body; ctx.lineWidth = 34 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 66 * s, y - 8 * s);
    ctx.bezierCurveTo(x - 30 * s, y - 6 * s, x + 44 * s, y - 66 * s, x - 6 * s + sway, y - 128 * s); ctx.stroke();
    ctx.strokeStyle = c.light; ctx.lineWidth = 15 * s;
    ctx.beginPath(); ctx.moveTo(x + 60 * s, y - 14 * s);
    ctx.bezierCurveTo(x - 22 * s, y - 14 * s, x + 38 * s, y - 70 * s, x - 2 * s + sway, y - 122 * s); ctx.stroke();
    for (let i = 0; i < 5; i++) blob(ctx, x + (40 - i * 16) * s, y - (24 + i * 22) * s, 7 * s, 5 * s, c.accent);
    const hx = x - 14 * s + sway, hy = y - 146 * s;
    blob(ctx, hx, hy, 30 * s, 22 * s, c.body);
    poly(ctx, [[hx - 26 * s, hy + 6 * s], [hx - 46 * s, hy + 16 * s], [hx - 18 * s, hy + 16 * s]], c.body);
    blob(ctx, hx - 12 * s, hy - 8 * s, 5 * s, 6 * s, '#ffd94d');
    blob(ctx, hx - 13 * s, hy - 8 * s, 2.2 * s, 4 * s, '#24102e');
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 3.4 * s;
    ctx.beginPath(); ctx.moveTo(hx - 44 * s, hy + 14 * s); ctx.lineTo(hx - 62 * s, hy + 20 * s);
    ctx.moveTo(hx - 62 * s, hy + 20 * s); ctx.lineTo(hx - 70 * s, hy + 12 * s);
    ctx.moveTo(hx - 62 * s, hy + 20 * s); ctx.lineTo(hx - 68 * s, hy + 28 * s); ctx.stroke();
    poly(ctx, [[hx + 8 * s, hy - 18 * s], [hx + 34 * s, hy - 44 * s], [hx + 38 * s, hy - 8 * s]], c.accent); // fin crest
  },
  golem(ctx, x, y, s, t, c) {
    const bob = Math.sin(t * 1.6) * 2.5;
    limb(ctx, x - 52 * s, y - 120 * s + bob, x - 84 * s, y - 74 * s, x - 78 * s, y - 30 * s, 30 * s, c.body);
    limb(ctx, x + 52 * s, y - 120 * s + bob, x + 86 * s, y - 80 * s, x + 80 * s, y - 34 * s, 30 * s, c.body);
    blob(ctx, x - 78 * s, y - 24 * s, 24 * s, 20 * s, c.dark);
    blob(ctx, x + 80 * s, y - 28 * s, 24 * s, 20 * s, c.dark);
    poly(ctx, [[x - 58 * s, y], [x - 50 * s, y - 66 * s], [x - 14 * s, y - 66 * s], [x - 12 * s, y]], c.dark);
    poly(ctx, [[x + 14 * s, y], [x + 16 * s, y - 66 * s], [x + 52 * s, y - 66 * s], [x + 60 * s, y]], c.dark);
    poly(ctx, [[x - 62 * s, y - 60 * s + bob], [x + 62 * s, y - 60 * s + bob], [x + 48 * s, y - 150 * s + bob], [x - 48 * s, y - 150 * s + bob]], c.body);
    ctx.strokeStyle = 'rgba(40,22,8,.65)'; ctx.lineWidth = 3 * s;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - 54 * s, y - (78 + i * 20) * s + bob); ctx.lineTo(x + 54 * s, y - (84 + i * 20) * s + bob); ctx.stroke(); }
    blob(ctx, x, y - 168 * s + bob, 30 * s, 26 * s, c.body);
    blob(ctx, x - 12 * s, y - 170 * s + bob, 5 * s, 5 * s, '#7fe0cd');
    blob(ctx, x + 12 * s, y - 170 * s + bob, 5 * s, 5 * s, '#7fe0cd');
    blob(ctx, x, y - 108 * s + bob, 14 * s, 14 * s, c.accent); // glowing spice core
    blob(ctx, x, y - 108 * s + bob, 7 * s, 7 * s, '#ffe9a8');
    for (let i = 0; i < 4; i++) palm(ctx, x - 40 * s + i * 27 * s, y - 148 * s + bob, .34 * s, c.accent);
  },
  guardian(ctx, x, y, s, t, c) {
    const flap = Math.sin(t * 2.6) * 14;
    for (let i = -1; i <= 1; i += 2) { // great wings
      for (let f = 0; f < 4; f++) {
        poly(ctx, [[x + i * 20 * s, y - 150 * s],
                   [x + i * (96 + f * 16) * s, y - (196 - f * 26 + flap) * s],
                   [x + i * (66 + f * 10) * s, y - (104 - f * 8) * s]],
             f % 2 ? c.accent : c.body);
      }
    }
    blob(ctx, x, y - 96 * s, 36 * s, 58 * s, c.body);
    blob(ctx, x, y - 88 * s, 24 * s, 42 * s, c.light);
    limb(ctx, x - 30 * s, y - 128 * s, x - 62 * s, y - 92 * s, x - 56 * s, y - 52 * s, 14 * s, c.body);
    limb(ctx, x + 30 * s, y - 128 * s, x + 62 * s, y - 92 * s, x + 58 * s, y - 54 * s, 14 * s, c.body);
    poly(ctx, [[x - 16 * s, y - 44 * s], [x - 4 * s, y], [x + 4 * s, y - 44 * s]], c.accent); // tail feathers
    poly(ctx, [[x + 2 * s, y - 44 * s], [x + 16 * s, y - 2 * s], [x + 20 * s, y - 44 * s]], c.dark);
    blob(ctx, x, y - 172 * s, 24 * s, 26 * s, c.light);
    poly(ctx, [[x - 8 * s, y - 162 * s], [x - 30 * s, y - 150 * s], [x - 6 * s, y - 146 * s]], '#f0b93e'); // beak
    blob(ctx, x - 9 * s, y - 176 * s, 3.6 * s, 4.6 * s, '#24102e');
    for (let i = 0; i < 5; i++)
      poly(ctx, [[x - 14 * s + i * 7 * s, y - 194 * s], [x - 10 * s + i * 8 * s, y - 224 * s], [x - 2 * s + i * 7 * s, y - 194 * s]], c.accent);
    blob(ctx, x, y - 118 * s, 10 * s, 10 * s, '#f0b93e');
  },
  boss(ctx, x, y, s, t, c) {
    const bob = Math.sin(t * 1.8) * 4;
    // throne of spice sacks
    sack(ctx, x - 84 * s, y, '#c94f4e'); sack(ctx, x + 88 * s, y, '#e08a2e');
    sack(ctx, x - 70 * s, y - 44 * s, '#f0b93e'); sack(ctx, x + 74 * s, y - 40 * s, '#3fae9c');
    // cape
    poly(ctx, [[x - 34 * s, y - 176 * s + bob], [x + 34 * s, y - 176 * s + bob], [x + 78 * s, y], [x - 78 * s, y]], c.dark);
    poly(ctx, [[x - 30 * s, y - 176 * s + bob], [x + 30 * s, y - 176 * s + bob], [x + 58 * s, y], [x - 58 * s, y]], c.body);
    // robe + gold trim
    poly(ctx, [[x - 30 * s, y - 168 * s + bob], [x + 30 * s, y - 168 * s + bob], [x + 44 * s, y - 4 * s], [x - 44 * s, y - 4 * s]], c.accent);
    ctx.strokeStyle = '#f0b93e'; ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.moveTo(x, y - 168 * s + bob); ctx.lineTo(x, y - 6 * s); ctx.stroke();
    blob(ctx, x, y - 128 * s + bob, 13 * s, 13 * s, '#f0b93e');
    blob(ctx, x, y - 128 * s + bob, 7 * s, 7 * s, '#b02a30');
    // arms raised with sceptre
    limb(ctx, x - 28 * s, y - 156 * s + bob, x - 66 * s, y - 128 * s + bob, x - 72 * s, y - 88 * s + bob, 17 * s, c.accent);
    limb(ctx, x + 28 * s, y - 156 * s + bob, x + 64 * s, y - 176 * s + bob, x + 76 * s, y - 214 * s + bob, 17 * s, c.accent);
    ctx.strokeStyle = '#8a5a08'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 70 * s, y - 176 * s + bob); ctx.lineTo(x + 84 * s, y - 252 * s + bob); ctx.stroke();
    blob(ctx, x + 86 * s, y - 262 * s + bob, 15 * s, 15 * s, '#f0b93e');
    blob(ctx, x + 86 * s, y - 262 * s + bob, 8 * s, 8 * s, '#ff8c42');
    // head, beard, crown
    blob(ctx, x, y - 196 * s + bob, 27 * s, 30 * s, c.light);
    poly(ctx, [[x - 15 * s, y - 184 * s + bob], [x + 15 * s, y - 184 * s + bob], [x + 5 * s, y - 140 * s + bob], [x - 5 * s, y - 140 * s + bob]], '#e8e2d4');
    blob(ctx, x - 11 * s, y - 202 * s + bob, 3.6 * s, 4.6 * s, '#24102e');
    blob(ctx, x + 11 * s, y - 202 * s + bob, 3.6 * s, 4.6 * s, '#24102e');
    ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(x - 18 * s, y - 214 * s + bob); ctx.lineTo(x - 4 * s, y - 208 * s + bob);
    ctx.moveTo(x + 18 * s, y - 214 * s + bob); ctx.lineTo(x + 4 * s, y - 208 * s + bob); ctx.stroke();
    poly(ctx, [[x - 26 * s, y - 222 * s + bob], [x - 26 * s, y - 252 * s + bob], [x - 13 * s, y - 234 * s + bob],
               [x, y - 258 * s + bob], [x + 13 * s, y - 234 * s + bob], [x + 26 * s, y - 252 * s + bob],
               [x + 26 * s, y - 222 * s + bob]], '#f0b93e');
    blob(ctx, x, y - 232 * s + bob, 6 * s, 6 * s, '#b02a30');
    blob(ctx, x - 16 * s, y - 230 * s + bob, 4.4 * s, 4.4 * s, '#14655e');
    blob(ctx, x + 16 * s, y - 230 * s + bob, 4.4 * s, 4.4 * s, '#14655e');
  },
};

function humanoid(ctx, x, y, s, t, c, flavour) {
  const bob = Math.sin(t * 2.6) * 3.5;
  poly(ctx, [[x - 24 * s, y - 84 * s], [x + 24 * s, y - 84 * s], [x + 30 * s, y], [x + 8 * s, y], [x, y - 40 * s], [x - 10 * s, y], [x - 30 * s, y]], c.dark);
  poly(ctx, [[x - 24 * s, y - 84 * s + bob], [x + 24 * s, y - 84 * s + bob], [x + 19 * s, y - 150 * s + bob], [x - 19 * s, y - 150 * s + bob]], c.body);
  ctx.fillStyle = c.accent; ctx.fillRect(x - 25 * s, y - 92 * s + bob, 50 * s, 11 * s);
  limb(ctx, x + 18 * s, y - 142 * s + bob, x + 44 * s, y - 118 * s + bob, x + 48 * s, y - 88 * s + bob, 14 * s, c.light);
  limb(ctx, x - 18 * s, y - 142 * s + bob, x - 46 * s, y - 128 * s + bob, x - 56 * s, y - 100 * s + bob, 14 * s, c.light);
  blob(ctx, x, y - 172 * s + bob, 21 * s, 24 * s, c.light);
  blob(ctx, x - 8 * s, y - 174 * s + bob, 3 * s, 4 * s, '#24102e');
  blob(ctx, x + 8 * s, y - 174 * s + bob, 3 * s, 4 * s, '#24102e');
  if (flavour === 'pirate' || flavour === 'captain') {
    poly(ctx, [[x - 30 * s, y - 188 * s + bob], [x + 30 * s, y - 188 * s + bob], [x + 16 * s, y - 212 * s + bob], [x - 16 * s, y - 212 * s + bob]], c.dark);
    blob(ctx, x, y - 198 * s + bob, 8 * s, 8 * s, '#f3e2bb');
    if (flavour === 'captain') {
      ctx.strokeStyle = '#f0b93e'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(x - 30 * s, y - 188 * s + bob); ctx.lineTo(x + 30 * s, y - 188 * s + bob); ctx.stroke();
      poly(ctx, [[x - 13 * s, y - 160 * s + bob], [x + 13 * s, y - 160 * s + bob], [x + 5 * s, y - 132 * s + bob], [x - 5 * s, y - 132 * s + bob]], '#2c2c34'); // beard
    }
    // cutlass in left hand
    ctx.save(); ctx.translate(x - 56 * s, y - 100 * s + bob); ctx.rotate(.7);
    ctx.fillStyle = '#3a2410'; ctx.fillRect(-3 * s, 0, 7 * s, 16 * s);
    ctx.strokeStyle = '#dfe8ee'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-12 * s, -30 * s, -4 * s, -56 * s); ctx.stroke();
    ctx.restore();
  } else if (flavour === 'cultist') {
    poly(ctx, [[x - 26 * s, y - 150 * s + bob], [x, y - 224 * s + bob], [x + 26 * s, y - 150 * s + bob]], c.body);
    blob(ctx, x, y - 170 * s + bob, 15 * s, 18 * s, '#1c1026');
    blob(ctx, x - 6 * s, y - 172 * s + bob, 3 * s, 4 * s, '#ffb84d');
    blob(ctx, x + 6 * s, y - 172 * s + bob, 3 * s, 4 * s, '#ffb84d');
    blob(ctx, x - 56 * s, y - 106 * s + bob, 11 * s, 11 * s, c.accent); // ember orb
    blob(ctx, x - 56 * s, y - 106 * s + bob, 5.5 * s, 5.5 * s, '#ffe9a8');
  } else if (flavour === 'witch') {
    for (let i = 0; i < 7; i++) { // storm hair
      const a = Math.PI * (0.15 + i * 0.12);
      limb(ctx, x + Math.cos(a) * 14 * s, y - 186 * s + bob,
        x + Math.cos(a) * 40 * s, y - 186 * s - Math.sin(a) * 30 * s + bob,
        x + Math.cos(a) * 52 * s, y - 150 * s - Math.sin(a) * 26 * s + Math.sin(t * 4 + i) * 5, 7 * s, c.dark);
    }
    blob(ctx, x - 56 * s, y - 106 * s + bob, 12 * s, 12 * s, '#7fe0cd');
    ctx.strokeStyle = '#eafff8'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(x - 62 * s, y - 116 * s + bob); ctx.lineTo(x - 54 * s, y - 104 * s + bob);
    ctx.lineTo(x - 60 * s, y - 102 * s + bob); ctx.lineTo(x - 50 * s, y - 92 * s + bob); ctx.stroke();
  }
}

export const ENEMY_PALETTES = {
  crab:     { body:'#c94f4e', light:'#e8836b', dark:'#8f2f30', accent:'#f0b93e' },
  monkey:   { body:'#8a5a34', light:'#e8c39a', dark:'#5e3c1e', accent:'#e4572e' },
  pirate:   { body:'#7c2d4e', light:'#c98a5e', dark:'#33202e', accent:'#f0b93e' },
  cultist:  { body:'#45204f', light:'#c98a5e', dark:'#2c1233', accent:'#ff8c42' },
  serpent:  { body:'#2e8f6e', light:'#a8d8a8', dark:'#1d5e46', accent:'#f0b93e' },
  golem:    { body:'#7e5228', light:'#a87e4e', dark:'#52300f', accent:'#3fae9c' },
  witch:    { body:'#14655e', light:'#d8a878', dark:'#3a2a5e', accent:'#7fe0cd' },
  captain:  { body:'#8f1d24', light:'#c98a5e', dark:'#24102e', accent:'#f0b93e' },
  guardian: { body:'#c9851d', light:'#f3e2bb', dark:'#7c4a16', accent:'#b02a30' },
  boss:     { body:'#5b2a6e', light:'#d8a878', dark:'#33183e', accent:'#8f1d24' },
};

export function paintEnemy(ctx, kind, x, y, scale, t, pose, flash) {
  shadow(ctx, x, y, 62 * scale);
  const lunge = pose === 'attack' ? -52 : pose === 'hurt' ? 24 : 0;
  const pal = flash
    ? { body:'#fff', light:'#fff', dark:'#fff', accent:'#fff' }
    : ENEMY_PALETTES[kind];
  ENEMY_PAINTERS[kind](ctx, x + lunge, y, scale, t, pal);
}

// ---------- particles & floating numbers ----------
export class Fx {
  constructor() { this.parts = []; this.floaters = []; this.shake = 0; }
  burst(x, y, color, n = 16, speed = 3.4) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = (0.4 + Math.random()) * speed;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.6,
        r: 2 + Math.random() * 4, life: 1, decay: .016 + Math.random() * .02, color });
    }
  }
  slash(x, y) {
    for (let i = 0; i < 10; i++)
      this.parts.push({ x: x - 46 + i * 9, y: y - 130 + i * 11, vx: 2.6, vy: 1.4,
        r: 3.4, life: 1, decay: .05, color: '#ffe9a8' });
  }
  number(x, y, text, color = '#ffd94d', big = false) {
    this.floaters.push({ x: x + (Math.random() * 36 - 18), y, text, color, life: 1, big });
  }
  update(ctx) {
    this.parts = this.parts.filter(p => p.life > 0);
    for (const p of this.parts) {
      p.x += p.vx; p.y += p.vy; p.vy += .13; p.life -= p.decay;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life + .6, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.floaters = this.floaters.filter(f => f.life > 0);
    for (const f of this.floaters) {
      f.y -= 1.15; f.life -= .014;
      ctx.globalAlpha = Math.min(1, f.life * 1.6);
      ctx.font = `900 ${f.big ? 44 : 30}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,8,4,.9)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- card-face SVG art ----------
const ICONS = {
  kris:'<path d="M50 8 q14 22 -2 40 q-12 14 -4 30" stroke="#eef4f8" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="38" y="74" width="10" height="18" rx="3" fill="#3a2410"/>',
  veil:'<path d="M14 78 Q50 20 86 78 Q50 60 14 78Z" fill="#f3e2bb" opacity=".92"/><circle cx="50" cy="58" r="9" fill="#e4572e"/><circle cx="32" cy="68" r="5" fill="#14655e"/><circle cx="68" cy="68" r="5" fill="#14655e"/>',
  bomb:'<circle cx="50" cy="60" r="26" fill="#33202e"/><path d="M50 34 q4 -14 18 -16" stroke="#f0b93e" stroke-width="5" fill="none"/><path d="M72 12 l4 8 M80 20 l-8 3 M66 8 l2 9" stroke="#ffd94d" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="52" r="7" fill="#e4572e"/>',
  wave:'<path d="M6 66 Q30 30 54 58 Q72 78 94 52 L94 92 L6 92Z" fill="#bfe8f2" opacity=".95"/><path d="M6 78 Q34 52 58 74 Q78 90 94 72 L94 92 L6 92Z" fill="#2e8fb8"/><circle cx="76" cy="34" r="9" fill="#fff3d6"/>',
  gong:'<circle cx="50" cy="52" r="34" fill="#f0b93e"/><circle cx="50" cy="52" r="24" fill="#d99a35"/><circle cx="50" cy="52" r="11" fill="#8a5a08"/><path d="M14 18 h72" stroke="#5a3418" stroke-width="6" stroke-linecap="round"/>',
  feast:'<path d="M16 56 h68 q-4 30 -34 30 q-30 0 -34 -30Z" fill="#7c4a16"/><ellipse cx="50" cy="56" rx="34" ry="8" fill="#a84a24"/><circle cx="38" cy="52" r="7" fill="#e4572e"/><circle cx="56" cy="50" r="8" fill="#c9851d"/><path d="M38 38 q4 -8 0 -14 M56 36 q4 -8 0 -14" stroke="#fff3d6" stroke-width="4" fill="none" stroke-linecap="round"/>',
  spear:'<path d="M26 90 L66 22" stroke="#8a683e" stroke-width="7" stroke-linecap="round"/><path d="M66 22 L84 8 L78 34Z" fill="#dfe8ee"/><path d="M58 34 q14 2 18 14 q-14 0 -18 -14Z" fill="#3fae9c"/>',
  shield:'<path d="M50 8 L84 20 V50 Q84 80 50 94 Q16 80 16 50 V20Z" fill="#a87e4e"/><path d="M50 18 L74 27 V50 Q74 72 50 84 Q26 72 26 50 V27Z" fill="#7e5228"/><circle cx="50" cy="50" r="11" fill="#f0b93e"/>',
  pepper:'<path d="M34 26 q34 6 30 34 q-3 24 -28 30 q16 -34 -2 -64Z" fill="#d63a34"/><path d="M34 26 q-2 -12 10 -16 q4 10 -2 18Z" fill="#2e8f4e"/><path d="M66 40 q10 4 12 14 M74 66 q8 2 10 10" stroke="#ffd9a8" stroke-width="4" fill="none" stroke-linecap="round"/>',
  dart:'<path d="M14 84 L72 26" stroke="#8a683e" stroke-width="6" stroke-linecap="round"/><path d="M72 26 L88 12 L84 34Z" fill="#b8e6c9"/><path d="M22 74 q-12 2 -16 14 q12 0 18 -8Z" fill="#e4572e"/><circle cx="80" cy="70" r="10" fill="#3d7a1e" opacity=".8"/>',
  tide:'<circle cx="72" cy="26" r="13" fill="#f3e2bb"/><path d="M4 62 Q26 44 48 62 Q70 80 96 60 L96 94 L4 94Z" fill="#2e6ea8"/><path d="M4 76 Q28 60 52 76 Q74 90 96 76 L96 94 L4 94Z" fill="#7fc4e8"/>',
  flurry:'<path d="M18 26 q34 10 58 44 M14 48 q36 6 66 34 M24 12 q30 16 46 46" stroke="#ffe9a8" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="78" cy="78" r="10" fill="#e4572e"/>',
  volcano:'<path d="M12 90 L40 34 h20 L88 90Z" fill="#5b2a56"/><path d="M40 34 h20 l-4 14 q-6 -6 -12 0Z" fill="#ff8c42"/><path d="M50 48 q-4 20 -10 34 M54 48 q6 18 12 30" stroke="#ffb84d" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="50" cy="20" r="8" fill="#8a6a8a" opacity=".8"/>',
  charm:'<circle cx="50" cy="54" r="27" fill="#a87e4e"/><path d="M50 27 q0 -14 12 -18" stroke="#2e8f4e" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M34 40 q16 12 32 0 M32 62 q18 12 36 0" stroke="#7e5228" stroke-width="4" fill="none"/><circle cx="50" cy="54" r="6" fill="#f0b93e"/>',
  surge:'<path d="M56 6 L26 56 h20 L40 94 L78 40 H56Z" fill="#ffd94d" stroke="#c9851d" stroke-width="3"/>',
  shadow:'<path d="M50 10 q26 26 18 52 q-6 20 -18 30 q-12 -10 -18 -30 q-8 -26 18 -52Z" fill="#2c1233"/><circle cx="41" cy="44" r="4" fill="#ffb84d"/><circle cx="59" cy="44" r="4" fill="#ffb84d"/><path d="M38 66 q12 8 24 0" stroke="#ffb84d" stroke-width="4" fill="none" stroke-linecap="round"/>',
  harpoon:'<path d="M22 90 L68 24" stroke="#8a683e" stroke-width="6" stroke-linecap="round"/><path d="M68 24 L86 8 L82 36 L70 30Z" fill="#f2a49a"/><path d="M30 78 q-16 8 -22 2 q10 -12 24 -10Z" fill="#7fc4e8"/>',
  tonic:'<path d="M40 22 h20 v14 q14 8 14 26 q0 28 -24 28 q-24 0 -24 -28 q0 -18 14 -26Z" fill="#b8e6c9"/><path d="M28 62 q22 -10 44 0 q-2 24 -22 24 q-20 0 -22 -24Z" fill="#2e8f4e"/><rect x="38" y="12" width="24" height="10" rx="3" fill="#8a683e"/><circle cx="44" cy="72" r="4" fill="#eafff8"/><circle cx="58" cy="78" r="3" fill="#eafff8"/>',
  roar:'<circle cx="50" cy="56" r="30" fill="#ff8c42"/><circle cx="50" cy="56" r="19" fill="#ffb84d"/><circle cx="50" cy="56" r="9" fill="#fff3d6"/><path d="M50 8 v14 M16 22 l10 10 M84 22 L74 32 M8 56 h14 M92 56 H78" stroke="#ffd94d" stroke-width="6" stroke-linecap="round"/>',
  fang:'<path d="M36 10 q30 8 26 40 q-3 26 -22 42 q6 -44 -4 -82Z" fill="#f3e2bb"/><path d="M62 50 q10 4 12 16 q-10 0 -14 -8Z" fill="#3d7a1e"/><circle cx="30" cy="24" r="9" fill="#2e8f6e"/>',
  pearl:'<path d="M14 70 Q50 30 86 70 Q50 92 14 70Z" fill="#7c2d4e"/><circle cx="50" cy="54" r="17" fill="#fdf6ec"/><circle cx="44" cy="47" r="6" fill="#fff"/><path d="M14 70 Q50 44 86 70" stroke="#f2a49a" stroke-width="5" fill="none"/>',
  wings:'<path d="M50 52 Q16 14 6 44 Q26 50 22 66 Q40 66 50 78 Q60 66 78 66 Q74 50 94 44 Q84 14 50 52Z" fill="#f0b93e"/><circle cx="50" cy="46" r="10" fill="#b02a30"/><path d="M42 78 l8 14 8 -14" fill="#c9851d"/>',
  anchor:'<circle cx="50" cy="18" r="9" fill="none" stroke="#dfe8ee" stroke-width="6"/><path d="M50 27 V82 M24 46 h52" stroke="#dfe8ee" stroke-width="8" stroke-linecap="round"/><path d="M18 62 q4 26 32 26 q28 0 32 -26 l-12 4 M82 62 l-4 12" stroke="#dfe8ee" stroke-width="8" fill="none" stroke-linecap="round"/>',
  ritual:'<circle cx="50" cy="54" r="30" fill="none" stroke="#ffd94d" stroke-width="4" stroke-dasharray="7 6"/><path d="M50 30 l7 17 18 2 -13 12 4 18 -16 -9 -16 9 4 -18 -13 -12 18 -2Z" fill="#e4572e"/><circle cx="50" cy="12" r="5" fill="#ffd94d"/>',
  curse:'<path d="M50 12 q26 30 26 50 a26 26 0 1 1 -52 0 q0 -20 26 -50Z" fill="#93355e"/><path d="M38 58 q12 10 24 0" stroke="#2c1233" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="42" cy="48" r="4" fill="#2c1233"/><circle cx="58" cy="48" r="4" fill="#2c1233"/>',
};

export function cardArtSvg(card) {
  const h = card.hue;
  return `<svg viewBox="0 15 100 70" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="g${card.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${h},62%,66%)"/><stop offset=".55" stop-color="hsl(${h},58%,42%)"/>
      <stop offset="1" stop-color="hsl(${(h + 40) % 360},55%,26%)"/></linearGradient></defs>
    <rect width="100" height="100" fill="url(#g${card.id})"/>
    <circle cx="78" cy="20" r="13" fill="rgba(255,240,200,.85)"/>
    <path d="M0 84 Q26 68 52 82 Q78 94 100 80 L100 100 L0 100Z" fill="rgba(20,8,20,.38)"/>
    <path d="M0 92 Q30 80 58 90 Q82 98 100 90 L100 100 L0 100Z" fill="rgba(20,8,20,.5)"/>
    ${ICONS[card.art] || ICONS.kris}</svg>`;
}
