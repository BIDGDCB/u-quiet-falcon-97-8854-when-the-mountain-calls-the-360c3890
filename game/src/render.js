// Rendering: the ASCII map (one glyph per tile, danger tiles lit red) beside
// a panel that always shows seed, region, quest, clue, gear and telegraphs.
import { W, H, GEAR, CREDITS } from './config.js';

const TILE_CLASS = { '#':'rock', 'T':'pine', '"':'brush', ':':'scree', '=':'ice', '~':'water',
  'I':'icefall', '%':'chasm', '&':'gloom', '*':'ember', '+':'pass', '<':'gate', '?':'sign',
  'x':'cracked', '^':'rockfall', 'R':'objective', 'C':'objective', '>':'objective' };
export function tileClass(t) { return TILE_CLASS[t] || 'ground'; }

function bar(value, max) {
  const filled = Math.max(0, Math.round(10 * value / max));
  return '[' + '#'.repeat(filled) + '-'.repeat(10 - filled) + ']';
}

export function render(world, els) {
  const p = world.player, region = world.region;
  const danger = world.dangerTiles();
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let glyph = region.tiles[y][x], cls = tileClass(glyph);
      const item = region.items.find(it => it.x === x && it.y === y);
      if (item) { glyph = item.glyph; cls = 'item'; }
      const foe = region.enemies.find(e => e.x === x && e.y === y && e.hp > 0);
      if (foe) { glyph = foe.glyph; cls = foe.intent ? 'foe intent' : 'foe'; }
      if (p.x === x && p.y === y) { glyph = '@'; cls = 'player'; }
      if (danger.has(x + ',' + y)) cls += ' danger';
      html += '<span class="' + cls + '">' + (glyph === '<' ? '&lt;' : glyph) + '</span>';
    }
    html += '\n';
  }
  els.map.innerHTML = html;

  const gearList = Object.entries(GEAR).map(([id, g]) =>
    (p.gear.has(id) ? '✓ ' : '· ') + g.glyph + ' ' + g.name + ' — ' + g.use).join('<br>');
  const intents = region.enemies.filter(e => e.intent).map(e =>
    '⚠ ' + e.name + ' will ' + e.intent.kind + ' (' + e.dmg + ' dmg) on the red tiles').join('<br>');
  const phase = world.phase === 'return' ? 'RETURN — the pass has changed behind you!'
    : world.phase === 'won' ? 'QUEST COMPLETE' : world.phase === 'dead' ? 'YOU DIED — run over'
    : 'Outbound across the pass';
  els.panel.innerHTML =
    '<h1>When the Mountain Calls</h1>' +
    '<div class="sub">An ASCII roguelike of gear and telegraphs</div>' +
    '<p><b>Seed</b> ' + world.seed + ' &nbsp; <b>Region</b> ' + (p.region+1) + '/9 ' + region.name +
    ' &nbsp; <b>Turn</b> ' + world.turn + '<br><b>Phase:</b> ' + phase + '</p>' +
    '<p><b>Quest:</b> ' + world.quest.name + '<br>' + world.quest.verb + '</p>' +
    '<p class="clue"><b>Clue:</b> ' + world.clue + '</p>' +
    '<p><b>HP</b> ' + bar(p.hp, p.maxHp) + ' ' + p.hp + '/' + p.maxHp +
    ' &nbsp; <b>Stamina</b> ' + p.stamina + ' &nbsp; <b>Stones</b> ' + p.stones +
    ' &nbsp; <b>Potions</b> ' + p.potions + ' (P)</p>' +
    '<p><b>Gear</b><br>' + gearList + '</p>' +
    (intents ? '<p class="warn">' + intents + '<br>Choice: sidestep, brace (Z), shove (V), stone (F), flash/pull (Q), or take cover.</p>' : '') +
    '<p class="log">' + world.log.slice(-4).join('<br>') + '</p>' +
    '<p class="keys">Move WASD/arrows/vi · . wait · Z brace · V shove facing · F stone · Q gear · P potion · E interact · Shift+R restart · Shift+N new seed<br>' +
    'Legend: @ you · w wolf · g spitter goat · m shield marmot · W wraith · B beast · # rock · T pine · " brush hides you · : scree +1 dmg · = ice · I icefall · % chasm · &amp; gloom · * ember · ^ rockfall · + pass · &lt; home gate · ? clue sign</p>' +
    '<p class="credits">' + CREDITS + '</p>';

  if (world.phase === 'won' || world.phase === 'dead') {
    els.overlay.hidden = false;
    els.overlay.innerHTML =
      '<pre>        /\\          /\\\n       /  \\  /\\    /  \\\n      / /\\ \\/  \\  / /\\ \\\n     /_/  \\_\\   \\/_/  \\_\\</pre>' +
      '<h2>' + (world.phase === 'won' ? '🏔 Quest complete — you crossed back alive!' : '💀 Death ends the run') + '</h2>' +
      '<p>' + world.quest.name + ' · seed ' + world.seed + ' · ' + world.turn + ' turns · ' +
      world.kills + ' foes down · reached region ' + (p.region+1) + '/9 (' + region.name + ')</p>' +
      '<p>' + (world.phase === 'won'
        ? 'The relic/curse/beast is settled, and the changed pass let you home.'
        : 'The mountain keeps what it catches. A new seed is a new pass.') + '</p>' +
      '<p>Shift+R retry this seed · Shift+N new seed</p>' +
      '<p class="credits">' + CREDITS + '</p>';
  } else {
    els.overlay.hidden = true;
  }
  els.status.textContent = 'Region ' + (p.region+1) + ' of 9, ' + region.name + '. HP ' + p.hp +
    '. Quest: ' + world.quest.name + '. ' + (world.log[world.log.length-1] || '');
}
