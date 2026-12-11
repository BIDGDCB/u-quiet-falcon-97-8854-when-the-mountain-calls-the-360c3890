// Every tuning table in one place: regions, gear, quests and enemy stats.
export const W = 23, H = 15;
// The nine regions snake across a 3x3 pass; consecutive regions share a pass.
export const REGION_POS = [[0,0],[1,0],[2,0],[2,1],[1,1],[0,1],[0,2],[1,2],[2,2]];
export const REGION_NAMES = ['Trailhead','Pine Shelf','Icefall','Chasm Rim','Scree Bowl',
  'Lantern Hollow','Gloom Stair','Ashen Traverse','Summit Shrine'];
export const REGION_GROUND = [',',',','=',':',':',',','.', '*','.'];
export const QUESTS = [
  { id:'relic', name:'Recover the Sun Relic', verb:'Take the relic from the Summit Shrine (region 9), then return to the Trailhead gate.' },
  { id:'curse', name:'Break the Hollow Curse', verb:'Shatter the curse stone at the Summit Shrine (region 9) — strike it 3 times — then return to the Trailhead gate.' },
  { id:'beast', name:'Drive Out the Pass Beast', verb:'Defeat the beast denning at the Summit Shrine (region 9), then return to the Trailhead gate.' },
];
export const GEAR = {
  crampons: { glyph:'c', name:'Crampons', region:1, use:'cross the Icefall (I) without sliding' },
  rope:     { glyph:'r', name:'Climbing rope', region:3, use:'cross chasms (%) and pull foes with Q' },
  axe:      { glyph:'a', name:'Ice axe', region:4, use:'+2 bump damage; breaks cracked rock (x)' },
  lantern:  { glyph:'l', name:'Storm lantern', region:5, use:'pass the gloom (&); Q flashes, stunning nearby foes' },
};
// Which gear each gate tile demands.
export const GATES = { I:'crampons', '%':'rope', '&':'lantern' };
export const ENEMIES = {
  w:{ name:'wolf', hp:6, dmg:3, glyph:'w' },
  g:{ name:'spitter goat', hp:5, dmg:2, glyph:'g' },
  m:{ name:'shield marmot', hp:8, dmg:2, glyph:'m' },
  W:{ name:'return wraith', hp:7, dmg:3, glyph:'W' },
  B:{ name:'pass beast', hp:20, dmg:4, glyph:'B' },
};
export const PLAYER = { hp:22, stamina:6, dmg:3 };
export const CREDITS = 'Original ASCII art and code; no third-party assets. Glyphs are the art.';
