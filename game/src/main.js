// Boot: seed from ?seed= (or a fresh one), keyboard turns, screenshot scenes.
import { World } from './world.js';
import { render } from './render.js';
import { keyToCommand } from './input.js';
import { stageShot } from './shots.js';
import { hashSeed } from './random.js';

const params = new URLSearchParams(location.search);
let seed = params.has('seed') ? hashSeed(params.get('seed')) : (Math.random() * 2 ** 31) >>> 0;
let world = new World(seed);
if (params.has('shot')) world = stageShot(world, params.get('shot'));

const els = {
  map: document.getElementById('map'),
  panel: document.getElementById('panel'),
  overlay: document.getElementById('overlay'),
  status: document.getElementById('status'),
};
render(world, els);

addEventListener('keydown', (event) => {
  const cmd = keyToCommand(event.key);
  if (!cmd) return;
  event.preventDefault();
  if (cmd.type === 'restart') world = new World(seed);
  else if (cmd.type === 'newseed') { seed = (Math.random() * 2 ** 31) >>> 0; world = new World(seed); }
  else world.act(cmd);
  render(world, els);
});
