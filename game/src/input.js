// Keyboard mapping: one key press is one turn.
export const MOVES = {
  ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0],
  w:[0,-1], s:[0,1], a:[-1,0], d:[1,0],
  k:[0,-1], j:[0,1], h:[-1,0], l:[1,0],
  y:[-1,-1], u:[1,-1], b:[-1,1], n:[1,1],
};
// Note: h/l are vi-left/right, so potion is p and brace is B (shift-b is
// down-left in vi keys, so brace uses the space-adjacent 'z' guard stance).
export const ACTIONS = {
  '.':'wait', ' ':'wait', z:'brace', v:'shove', f:'stone', q:'gear', p:'potion', e:'interact',
};
export function keyToCommand(key) {
  if (MOVES[key]) return { type:'move', dx:MOVES[key][0], dy:MOVES[key][1] };
  if (ACTIONS[key]) return { type:ACTIONS[key] };
  if (key === 'R') return { type:'restart' };
  if (key === 'N') return { type:'newseed' };
  return null;
}
