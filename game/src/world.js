// World generation and every rule: nine seeded regions, one quest, gear gates,
// telegraphed enemy intents, and a pass that changes on the way back.
import { W, H, REGION_POS, REGION_NAMES, QUESTS, GEAR, GATES, ENEMIES, PLAYER } from './config.js';
import { createRandom } from './random.js';

const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
const key = (x,y) => x + ',' + y;
const inBounds = (x,y) => x >= 0 && y >= 0 && x < W && y < H;

export class World {
  constructor(seed) { this.reset(seed); }

  reset(seed) {
    this.seed = seed >>> 0;
    this.rand = createRandom(this.seed);
    this.quest = QUESTS[this.seed % 3];
    this.phase = 'outbound';           // outbound -> return -> won | dead
    this.turn = 0; this.kills = 0;
    this.player = { region:0, x:2, y:7, hp:PLAYER.hp, maxHp:PLAYER.hp,
      stamina:PLAYER.stamina, facing:[1,0], gear:new Set(), stones:3, potions:2,
      braced:false, flashCooldown:0 };
    this.log = [];
    this.regions = [];
    for (let i = 0; i < 9; i++) this.regions.push(this.buildRegion(i));
    this.placeQuestAndGear();
    this.clue = this.makeClue();
    this.say('The mountain calls. ' + this.quest.verb);
    this.say('A weathered sign gives a true clue (see panel). Death ends the run.');
  }

  // ---- generation -------------------------------------------------------
  exitsFor(i) {
    // Passes to the previous/next region in the snake, plus two shortcuts.
    const links = [];
    if (i > 0) links.push(i - 1);
    if (i < 8) links.push(i + 1);
    // No shortcuts: the snake is the pass, and each gear gate guards it.
    return [...new Set(links)];
  }
  exitTile(i, j) {
    const [ax,ay] = REGION_POS[i], [bx,by] = REGION_POS[j];
    if (bx > ax) return { x:W-1, y:7, to:j, tx:1, ty:7 };
    if (bx < ax) return { x:0, y:7, to:j, tx:W-2, ty:7 };
    if (by > ay) return { x:11, y:H-1, to:j, tx:11, ty:1 };
    return { x:11, y:0, to:j, tx:11, ty:H-2 };
  }
  buildRegion(i) {
    const rand = this.rand;
    const ground = [',',',','.',':',':',',','.','.','.'][i];
    const tiles = [];
    for (let y = 0; y < H; y++) {
      let row = '';
      for (let x = 0; x < W; x++) {
        if (x === 0 || y === 0 || x === W-1 || y === H-1) row += '#';
        else {
          const r = rand();
          if (r < 0.07) row += '#';                       // rock
          else if (r < 0.11) row += 'T';                  // pine (blocks shots)
          else if (r < 0.15) row += '"';                  // brush (hides you)
          else if (r < 0.18) row += ':';                  // scree (high ground)
          else row += ground;
        }
      }
      tiles.push(row.split(''));
    }
    const region = { index:i, name:REGION_NAMES[i], tiles, exits:[], enemies:[], items:[] };
    for (const j of this.exitsFor(i)) {
      const e = this.exitTile(i, j);
      region.exits.push(e);
      tiles[e.y][e.x] = '+';
      // Clear a small apron inside each pass so it is always reachable.
      for (const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
        const x = Math.min(W-2, Math.max(1, e.x+dx)), y = Math.min(H-2, Math.max(1, e.y+dy));
        if (tiles[y][x] === '#' || tiles[y][x] === 'T') tiles[y][x] = '.';
      }
    }
    // Carve a guaranteed path between every pair of exits (and the centre),
    // so random rock can never seal a region shut.
    const anchors = region.exits.map(e => [Math.min(W-2,Math.max(1,e.x)), Math.min(H-2,Math.max(1,e.y))]);
    anchors.push([11,7]);
    for (let a = 0; a < anchors.length; a++) {
      let [x,y] = anchors[a];
      const [tx,ty] = anchors[(a+1) % anchors.length];
      let guard = 0;
      while ((x !== tx || y !== ty) && guard++ < 200) {
        if (tiles[y][x] === '#' || tiles[y][x] === 'T') tiles[y][x] = '.';
        if (x !== tx && (y === ty || rand() < 0.6)) x += Math.sign(tx-x); else y += Math.sign(ty-y);
      }
    }
    // Themed hazard bands that gear opens, placed across the onward route.
    // Bands lie across the onward route of the snake (see REGION_POS).
    if (i === 2) { for (let x = 1; x < W-1; x++) tiles[10][x] = 'I'; tiles[10][18] = '='; } // icefall south; one slick gap
    if (i === 4) for (let y = 1; y < H-1; y++) tiles[y][6] = '%';               // chasm west; rope crosses
    if (i === 6) for (let y = 1; y < H-1; y++) tiles[y][15] = '&';              // gloom east; lantern passes
    if (i === 2) { for (let k = 0; k < 40; k++) { const x=1+Math.floor(rand()*21), y=1+Math.floor(rand()*13); if (tiles[y][x] === '.') tiles[y][x] = '='; } }
    if (i === 7) { for (let k = 0; k < 8; k++) tiles[2+Math.floor(rand()*10)][3+Math.floor(rand()*16)] = '*'; }
    if (i === 5) tiles[7][18] = 'x';                                             // cracked shortcut rock
    // Enemies: ordinary encounters everywhere past the trailhead.
    const kinds = ['w','g','m'];
    const count = i === 0 ? 0 : 2 + (i % 3);
    for (let k = 0; k < count; k++) {
      const spot = this.freeSpot(region);
      if (spot) region.enemies.push(this.makeEnemy(kinds[(i+k) % 3], spot.x, spot.y));
    }
    if (i > 0 && i % 2 === 0) { const s = this.freeSpot(region); if (s) region.items.push({kind:'potion', glyph:'!', ...s}); }
    if (i % 3 === 1) { const s = this.freeSpot(region); if (s) region.items.push({kind:'stones', glyph:'o', ...s}); }
    return region;
  }
  freeSpot(region) {
    for (let tries = 0; tries < 80; tries++) {
      const x = 2 + Math.floor(this.rand() * (W-4)), y = 2 + Math.floor(this.rand() * (H-4));
      const t = region.tiles[y][x];
      if ('#TI%&x+*^~'.includes(t)) continue;
      if (region.enemies.some(e => e.x === x && e.y === y)) continue;
      if (region.items.some(e => e.x === x && e.y === y)) continue;
      return { x, y };
    }
    return null;
  }
  makeEnemy(kind, x, y) {
    const base = ENEMIES[kind];
    return { kind, name:base.name, glyph:base.glyph, x, y, hp:base.hp, maxHp:base.hp,
      dmg:base.dmg, intent:null, cooldown:0, stunned:0, facing:[-1,0] };
  }
  placeQuestAndGear() {
    for (const [id, gear] of Object.entries(GEAR)) {
      const region = this.regions[gear.region];
      const spot = this.freeSpot(region) || { x:5, y:5 };
      region.items.push({ kind:'gear', gear:id, glyph:gear.glyph, ...spot });
    }
    const summit = this.regions[8];
    for (let y = 5; y <= 9; y++) for (let x = 16; x <= 20; x++) summit.tiles[y][x] = '.'; // shrine apron
    summit.tiles[7][19] = this.quest.id === 'relic' ? 'R' : this.quest.id === 'curse' ? 'C' : '>';
    this.objective = { region:8, x:19, y:7, hp:3, done:false };
    if (this.quest.id === 'beast') summit.enemies.push(this.makeEnemy('B', 19, 7));
    for (let y = 5; y <= 9; y++) for (let x = 1; x <= 4; x++) this.regions[0].tiles[y][x] = '.';
    this.regions[0].tiles[7][1] = '<';   // home gate
    this.regions[0].tiles[5][3] = '?';   // clue sign
  }
  makeClue() {
    const gearLine = 'Crampons wait in the Pine Shelf (2), rope on the Chasm Rim (4), a lantern in Lantern Hollow (6).';
    if (this.quest.id === 'relic') return 'True clue: the relic glints at the Summit Shrine (9), far east. ' + gearLine;
    if (this.quest.id === 'curse') return 'True clue: the curse stone hums at the Summit Shrine (9); strike it 3 times. ' + gearLine;
    return 'True clue: beast tracks lead to the Summit Shrine (9); it charges in straight lines. ' + gearLine;
  }

  // ---- helpers ----------------------------------------------------------
  get region() { return this.regions[this.player.region]; }
  tileAt(region, x, y) { return inBounds(x,y) ? region.tiles[y][x] : '#'; }
  say(text) { this.log.push(text); if (this.log.length > 30) this.log.shift(); }
  enemyAt(region, x, y) { return region.enemies.find(e => e.x === x && e.y === y && e.hp > 0); }
  passableForPlayer(t) {
    if (t === '#' || t === 'T' || t === '^') return false;
    if (GATES[t]) return this.player.gear.has(GATES[t]);
    if (t === 'x') return this.player.gear.has('axe');
    if (t === 'R' || t === 'C') return false;   // bump to interact
    return true;
  }
  passableForEnemy(t) { return !'#TI%&x+<>RC^'.includes(t); }
  lineClear(region, x0, y0, x1, y1) {
    const dx = Math.sign(x1-x0), dy = Math.sign(y1-y0);
    let x = x0+dx, y = y0+dy;
    while (x !== x1 || y !== y1) {
      if ('#T'.includes(this.tileAt(region,x,y))) return false;
      x += dx; y += dy;
    }
    return true;
  }
  dangerTiles() {
    const set = new Set();
    for (const e of this.region.enemies) if (e.intent) for (const t of e.intent.tiles) set.add(key(t.x,t.y));
    return set;
  }

  // ---- player turn ------------------------------------------------------
  act(cmd) {
    if (this.phase === 'won' || this.phase === 'dead') return;
    const p = this.player;
    p.braced = false;
    let used = true;
    if (cmd.type === 'move') used = this.movePlayer(cmd.dx, cmd.dy);
    else if (cmd.type === 'wait') this.say('You wait, watching the telegraphs.');
    else if (cmd.type === 'brace') {
      if (p.stamina < 1) { this.say('Too winded to brace.'); return; }
      p.stamina--; p.braced = true; this.say('You brace: next hit halved, and you counter.');
    } else if (cmd.type === 'shove') used = this.shove();
    else if (cmd.type === 'stone') used = this.throwStone();
    else if (cmd.type === 'gear') used = this.gearAbility();
    else if (cmd.type === 'potion') {
      if (!p.potions) { this.say('No potions left.'); return; }
      p.potions--; p.hp = Math.min(p.maxHp, p.hp + 6); this.say('You drink a potion (+6 HP).');
    } else if (cmd.type === 'interact') used = this.interact();
    else used = false;
    if (!used) return;
    this.turn++;
    if (p.flashCooldown > 0) p.flashCooldown--;
    if (cmd.type === 'move' || cmd.type === 'wait') p.stamina = Math.min(PLAYER.stamina, p.stamina + 1);
    this.enemyPhase();
    this.checkEnd();
  }
  movePlayer(dx, dy) {
    const p = this.player, region = this.region;
    p.facing = [dx, dy];
    const nx = p.x + dx, ny = p.y + dy;
    const foe = this.enemyAt(region, nx, ny);
    if (foe) { this.attack(foe, dx, dy); return true; }
    const t = this.tileAt(region, nx, ny);
    if (t === 'R' || t === 'C') { this.touchObjective(); return true; }
    if (t === 'x' && p.gear.has('axe')) {
      region.tiles[ny][nx] = '.'; this.say('Your ice axe cracks the rock open — a shortcut!'); return true;
    }
    if (!this.passableForPlayer(t)) {
      if (GATES[t]) this.say('Blocked: you need ' + GEAR[GATES[t]].name.toLowerCase() + ' to pass ' + t + '.');
      else if (t === 'x') this.say('Cracked rock. An ice axe could break it.');
      return false;
    }
    p.x = nx; p.y = ny;
    // Slick ice without crampons: slide until you stop or crash.
    if (t === '=' && !p.gear.has('crampons')) {
      let slid = 0;
      while (this.tileAt(region,p.x,p.y) === '=' && slid < 6) {
        const sx = p.x+dx, sy = p.y+dy;
        if (!this.passableForPlayer(this.tileAt(region,sx,sy)) || this.enemyAt(region,sx,sy)) break;
        p.x = sx; p.y = sy; slid++;
      }
      if (slid) this.say('You slide across the ice! Crampons would grip here.');
    }
    this.onEnterTile();
    return true;
  }
  onEnterTile() {
    const p = this.player, region = this.region;
    const t = region.tiles[p.y][p.x];
    const exit = region.exits.find(e => e.x === p.x && e.y === p.y);
    if (exit) {
      p.region = exit.to; p.x = exit.tx; p.y = exit.ty;
      this.say('You cross into region ' + (exit.to+1) + ': ' + this.regions[exit.to].name + '.');
      return;
    }
    if (t === '<') {
      if (this.phase === 'return') { this.phase = 'won'; this.say('You are home. The pass lets you go.'); }
      else this.say('The Trailhead gate. Finish the quest first, then return here.');
      return;
    }
    if (t === '?') this.say('Sign: ' + this.clue);
    if (t === '*') { this.hurt(1, 'Ember vent scorches you'); }
    if (t === '~') this.say('Meltwater soaks your boots — the pass has changed.');
    const idx = region.items.findIndex(it => it.x === p.x && it.y === p.y);
    if (idx >= 0) {
      const it = region.items.splice(idx, 1)[0];
      if (it.kind === 'gear') { p.gear.add(it.gear); this.say('Found ' + GEAR[it.gear].name + ': ' + GEAR[it.gear].use + '.'); }
      else if (it.kind === 'potion') { p.potions++; this.say('Picked up a potion (!), press P to drink.'); }
      else if (it.kind === 'stones') { p.stones += 2; this.say('Picked up 2 throwing stones (o), press F.'); }
    }
  }
  attack(foe, dx, dy) {
    const p = this.player;
    let dmg = PLAYER.dmg + (p.gear.has('axe') ? 2 : 0);
    if (this.tileAt(this.region,p.x,p.y) === ':') { dmg += 1; }
    if (foe.stunned > 0) dmg += 2;
    // Shield marmot: frontal attacks clang off; flank, shove or stone it.
    if (foe.kind === 'm' && foe.facing[0] === -dx && foe.facing[1] === -dy) {
      this.say('Clang! The marmot\'s shield faces you — flank it, shove it (V), or stone it (F).');
      return;
    }
    foe.hp -= dmg;
    this.say('You hit the ' + foe.name + ' for ' + dmg + (foe.hp > 0 ? ' (' + foe.hp + ' HP left).' : '.'));
    if (foe.hp <= 0) this.kill(foe);
  }
  kill(foe) {
    this.kills++;
    this.region.enemies = this.region.enemies.filter(e => e !== foe);
    this.say('The ' + foe.name + ' is down.');
    if (foe.kind === 'B') this.completeObjective('The beast flees over the ridge, driven out!');
    else if (this.rand() < 0.35) this.region.items.push({kind:'stones', glyph:'o', x:foe.x, y:foe.y});
  }
  shove() {
    const p = this.player, region = this.region;
    const foe = this.enemyAt(region, p.x + p.facing[0], p.y + p.facing[1]);
    if (!foe) { this.say('Nothing to shove that way — face a foe first (move toward it).'); return false; }
    if (p.stamina < 2) { this.say('Too winded to shove (needs 2 stamina).'); return false; }
    p.stamina -= 2;
    const tx = foe.x + p.facing[0], ty = foe.y + p.facing[1];
    const t = this.tileAt(region, tx, ty);
    if (t === '%') { foe.hp = 0; this.say('You shove the ' + foe.name + ' into the chasm!'); this.kill(foe); return true; }
    if (!this.passableForEnemy(t) || this.enemyAt(region,tx,ty)) {
      foe.hp -= 2; foe.stunned = 1; foe.intent = null;
      this.say('You slam the ' + foe.name + ' into the rock: stunned, intent broken.');
      if (foe.hp <= 0) this.kill(foe);
      return true;
    }
    foe.x = tx; foe.y = ty; foe.intent = null;
    this.say('You shove the ' + foe.name + ' back; its telegraph is broken.');
    return true;
  }
  throwStone() {
    const p = this.player, region = this.region;
    if (!p.stones) { this.say('No stones left.'); return false; }
    const foes = region.enemies.filter(e => e.hp > 0 &&
      Math.abs(e.x-p.x) + Math.abs(e.y-p.y) <= 5 && (e.x === p.x || e.y === p.y || Math.abs(e.x-p.x) === Math.abs(e.y-p.y)));
    if (!foes.length) { this.say('No foe in a straight line within 5 to stone.'); return false; }
    foes.sort((a,b) => (Math.abs(a.x-p.x)+Math.abs(a.y-p.y)) - (Math.abs(b.x-p.x)+Math.abs(b.y-p.y)));
    const foe = foes[0];
    p.stones--; foe.hp -= 2; foe.intent = null;
    this.say('Your stone cracks the ' + foe.name + ' for 2 and breaks its telegraph.');
    if (foe.hp <= 0) this.kill(foe);
    return true;
  }
  gearAbility() {
    const p = this.player, region = this.region;
    if (p.gear.has('lantern') && p.flashCooldown === 0) {
      const near = region.enemies.filter(e => Math.abs(e.x-p.x) + Math.abs(e.y-p.y) <= 2);
      if (!near.length) { this.say('Lantern flash needs a foe within 2 tiles.'); return false; }
      p.flashCooldown = 4;
      for (const e of near) { e.stunned = 1; e.intent = null; }
      this.say('Lantern flash! ' + near.length + ' foe(s) stunned, telegraphs broken.');
      return true;
    }
    if (p.gear.has('rope')) {
      const foes = region.enemies.filter(e => e.hp > 0 && Math.abs(e.x-p.x) + Math.abs(e.y-p.y) <= 4 && (e.x === p.x || e.y === p.y));
      if (!foes.length) { this.say('Rope pull needs a foe in your row/column within 4.'); return false; }
      const foe = foes[0];
      const dx = Math.sign(p.x-foe.x), dy = Math.sign(p.y-foe.y);
      let moved = 0;
      while (moved < 2) {
        const tx = foe.x+dx, ty = foe.y+dy;
        if ((tx === p.x && ty === p.y) || !this.passableForEnemy(this.tileAt(region,tx,ty))) break;
        foe.x = tx; foe.y = ty; moved++;
      }
      foe.intent = null;
      this.say('You rope-pull the ' + foe.name + ' ' + moved + ' tile(s) — into your ground, off its telegraph.');
      return true;
    }
    this.say('No gear ability yet: find the rope (region 4) or lantern (region 6).');
    return false;
  }
  interact() {
    const p = this.player;
    if (Math.abs(p.x-19) + Math.abs(p.y-7) === 1 && p.region === 8) { this.touchObjective(); return true; }
    this.say('Nothing to interact with here. Bump the objective, sign (?) or foe.');
    return false;
  }
  touchObjective() {
    if (this.objective.done) return;
    if (this.quest.id === 'relic') {
      this.regions[8].tiles[7][19] = '.';
      this.completeObjective('You lift the Sun Relic. Now get back to the Trailhead gate!');
    } else if (this.quest.id === 'curse') {
      this.objective.hp--;
      if (this.objective.hp <= 0) {
        this.regions[8].tiles[7][19] = '.';
        this.completeObjective('The curse stone shatters! Now get back to the Trailhead gate!');
      } else this.say('The curse stone cracks (' + this.objective.hp + ' strikes left).');
    }
  }
  completeObjective(message) {
    this.objective.done = true;
    this.phase = 'return';
    this.say(message);
    this.changePass();
  }
  // The return journey: the pass is not the one you crossed.
  changePass() {
    this.say('THE PASS CHANGES: rockfalls, meltwater, and wraiths on the way back!');
    for (const region of this.regions) {
      for (let y = 1; y < H-1; y++) for (let x = 1; x < W-1; x++) {
        const t = region.tiles[y][x];
        if (t === '=') region.tiles[y][x] = '~';                    // ice melts
        else if (t === 'I') region.tiles[y][x] = '~';               // icefall slumps
        else if ((t === '.' || t === ',') && this.rand() < 0.045 &&
                 !region.exits.some(e => Math.abs(e.x-x)+Math.abs(e.y-y) <= 2)) {
          region.tiles[y][x] = '^';                                 // rockfall
          if (!this.regionConnected(region)) region.tiles[y][x] = t; // never seal the way home
        }
      }
      if (region.index === 5) region.tiles[7][18] = '.';            // cracked shortcut falls open
    }
    for (const idx of [1,4,7]) {
      const region = this.regions[idx];
      const spot = this.freeSpot(region);
      if (spot) region.enemies.push(this.makeEnemy('W', spot.x, spot.y));
    }
  }
  regionConnected(region) {
    const anchors = region.exits.map(e => [Math.min(W-2,Math.max(1,e.x)), Math.min(H-2,Math.max(1,e.y))]);
    anchors.push([11,7]);
    if (region.index === 0) anchors.push([1,7]);
    if (region.index === 8) anchors.push([18,7]);
    const seen = new Set([anchors[0].join(',')]);
    const queue = [anchors[0]];
    while (queue.length) {
      const [x,y] = queue.shift();
      for (const [dx,dy] of DIRS) {
        const nx = x+dx, ny = y+dy;
        if (!inBounds(nx,ny) || seen.has(nx+','+ny)) continue;
        const t = region.tiles[ny][nx];
        if (!this.passableForPlayer(t) && t !== 'R' && t !== 'C' && t !== '<') continue;
        seen.add(nx+','+ny); queue.push([nx,ny]);
      }
    }
    return anchors.every(([x,y]) => seen.has(x+','+y));
  }
  hurt(amount, why) {
    const p = this.player;
    if (p.braced) { amount = Math.ceil(amount/2); this.say(why + ' — braced, only ' + amount + '. You counter!'); }
    else this.say(why + ' (-' + amount + ' HP).');
    p.hp -= amount;
  }
  checkEnd() {
    if (this.player.hp <= 0 && this.phase !== 'won') {
      this.phase = 'dead';
      this.say('You fall in region ' + (this.player.region+1) + '. Death ends the run.');
    }
  }

  // ---- enemy phase: execute telegraphs, then move / set new ones -------
  enemyPhase() {
    const region = this.region, p = this.player;
    if (this.phase === 'won' || this.phase === 'dead') return;
    const hidden = this.tileAt(region,p.x,p.y) === '"';
    for (const foe of [...region.enemies]) {
      if (foe.hp <= 0 || p.hp <= 0) continue;
      if (foe.stunned > 0) { foe.stunned--; foe.intent = null; continue; }
      if (foe.intent) { this.executeIntent(foe); foe.intent = null; foe.cooldown = 1; continue; }
      if (foe.cooldown > 0) foe.cooldown--;
      this.enemyMoveOrTelegraph(foe, hidden);
    }
    region.enemies = region.enemies.filter(e => e.hp > 0);
  }
  executeIntent(foe) {
    const p = this.player, region = this.region, it = foe.intent;
    if (it.kind === 'lunge' || it.kind === 'charge') {
      const dest = it.tiles[it.tiles.length-1];
      if (p.x === dest.x && p.y === dest.y) {
        this.hurt(foe.dmg, 'The ' + foe.name + ' ' + (it.kind === 'charge' ? 'charges' : 'lunges') + ' into you');
        if (p.braced) { foe.hp -= 2; if (foe.hp <= 0) { this.kill(foe); return; } }
      } else {
        this.say('The ' + foe.name + ' ' + it.kind + 's through empty air — sidestepped! It is stunned.');
        foe.stunned = 1;
      }
      if (this.passableForEnemy(this.tileAt(region,dest.x,dest.y)) && !this.enemyAt(region,dest.x,dest.y) &&
          !(p.x === dest.x && p.y === dest.y)) { foe.x = dest.x; foe.y = dest.y; }
    } else if (it.kind === 'spit') {
      if (it.tiles.some(t => t.x === p.x && t.y === p.y) && this.lineClear(region,foe.x,foe.y,p.x,p.y))
        this.hurt(foe.dmg, 'The spitter goat\'s spit hits you');
      else this.say('Spit splatters where you stood — cover and sidesteps work.');
    } else if (it.kind === 'bite' || it.kind === 'drain') {
      if (Math.abs(foe.x-p.x) + Math.abs(foe.y-p.y) === 1) {
        this.hurt(foe.dmg, 'The ' + foe.name + ' ' + (it.kind === 'drain' ? 'drains you' : 'bites you'));
        if (p.braced) { foe.hp -= 2; if (foe.hp <= 0) this.kill(foe); }
      } else this.say('The ' + foe.name + ' snaps at air — you stepped away.');
    }
  }
  enemyMoveOrTelegraph(foe, hidden) {
    const p = this.player, region = this.region;
    const dx = p.x - foe.x, dy = p.y - foe.y;
    const dist = Math.abs(dx) + Math.abs(dy);
    foe.facing = [Math.sign(dx), Math.sign(dy)];
    if (hidden && dist > 2) return;    // brush hides you
    // Telegraphs first: the choice they force is the game.
    if ((foe.kind === 'w' || foe.kind === 'B') && foe.cooldown === 0 &&
        (dx === 0 || dy === 0) && dist >= 2 && dist <= (foe.kind === 'B' ? 5 : 3) &&
        this.lineClear(region,foe.x,foe.y,p.x,p.y)) {
      const tiles = [];
      for (let s = 1; s <= dist; s++) tiles.push({ x:foe.x + Math.sign(dx)*s, y:foe.y + Math.sign(dy)*s });
      foe.intent = { kind: foe.kind === 'B' ? 'charge' : 'lunge', tiles };
      this.say('TELEGRAPH: the ' + foe.name + ' will ' + foe.intent.kind + ' along the red tiles. Sidestep, brace (Z), shove (V) or stone (F)!');
      return;
    }
    if (foe.kind === 'g' && foe.cooldown === 0 && (dx === 0 || dy === 0) && dist >= 2 && dist <= 5 &&
        this.lineClear(region,foe.x,foe.y,p.x,p.y)) {
      const tiles = [];
      for (let s = 1; s <= 5; s++) {
        const x = foe.x + Math.sign(dx)*s, y = foe.y + Math.sign(dy)*s;
        if ('#T'.includes(this.tileAt(region,x,y))) break;
        tiles.push({x,y});
      }
      foe.intent = { kind:'spit', tiles };
      this.say('TELEGRAPH: the spitter goat aims down the red line. Break the line or take cover!');
      return;
    }
    if (dist === 1) {
      foe.intent = { kind: foe.kind === 'W' ? 'drain' : 'bite', tiles:[{x:p.x,y:p.y}] };
      this.say('TELEGRAPH: the ' + foe.name + ' will strike your tile. Step away, brace (Z) or finish it!');
      return;
    }
    // Movement: goats keep their distance, everyone else closes in (BFS).
    if (foe.kind === 'g' && dist <= 3) { this.stepAway(foe); return; }
    this.stepToward(foe);
  }
  stepToward(foe) {
    const p = this.player, region = this.region;
    // BFS from the player over enemy-passable tiles, then step downhill.
    const dist = new Map([[key(p.x,p.y), 0]]);
    const queue = [[p.x,p.y]];
    while (queue.length) {
      const [x,y] = queue.shift();
      for (const [dx,dy] of DIRS) {
        const nx = x+dx, ny = y+dy;
        if (!inBounds(nx,ny) || dist.has(key(nx,ny))) continue;
        if (!this.passableForEnemy(this.tileAt(region,nx,ny))) continue;
        dist.set(key(nx,ny), dist.get(key(x,y)) + 1);
        queue.push([nx,ny]);
      }
    }
    let best = null, bestD = dist.get(key(foe.x,foe.y)) ?? Infinity;
    for (const [dx,dy] of DIRS) {
      const nx = foe.x+dx, ny = foe.y+dy;
      if (nx === p.x && ny === p.y) continue;
      if (this.enemyAt(region,nx,ny)) continue;
      const d = dist.get(key(nx,ny));
      if (d !== undefined && d < bestD) { bestD = d; best = [nx,ny]; }
    }
    if (best) { foe.x = best[0]; foe.y = best[1]; }
  }
  stepAway(foe) {
    const p = this.player, region = this.region;
    let best = null, bestD = Math.abs(foe.x-p.x) + Math.abs(foe.y-p.y);
    for (const [dx,dy] of DIRS) {
      const nx = foe.x+dx, ny = foe.y+dy;
      if (!this.passableForEnemy(this.tileAt(region,nx,ny)) || this.enemyAt(region,nx,ny)) continue;
      const d = Math.abs(nx-p.x) + Math.abs(ny-p.y);
      if (d > bestD) { bestD = d; best = [nx,ny]; }
    }
    if (best) { foe.x = best[0]; foe.y = best[1]; }
  }
}
