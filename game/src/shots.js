// Screenshot scenes (?shot=cover|gear|return|end): each stages a real game
// state — same generation, rules and renderer — so the frame is honest.
export function stageShot(world, name) {
  const p = world.player;
  if (name === 'cover') {
    // An ordinary encounter in the Icefall: wolf lunging, goat aiming.
    p.region = 2; p.x = 10; p.y = 7; p.gear.add('crampons'); p.hp = 19; p.stones = 3;
    const region = world.region;
    region.enemies = [
      world.makeEnemy('w', 7, 7), world.makeEnemy('g', 10, 3), world.makeEnemy('m', 14, 9),
    ];
    region.enemies[0].intent = { kind:'lunge', tiles:[{x:8,y:7},{x:9,y:7},{x:10,y:7}] };
    region.enemies[1].intent = { kind:'spit', tiles:[{x:10,y:4},{x:10,y:5},{x:10,y:6},{x:10,y:7},{x:10,y:8}] };
    world.turn = 42;
    world.say('TELEGRAPH: wolf lunges along the red row; goat aims down the red column.');
    world.say('Your move: sidestep diagonally, brace (Z), shove (V), stone (F) — or hide in brush (").');
  } else if (name === 'gear') {
    // Gear gating: the chasm in the Scree Bowl, rope in hand.
    p.region = 4; p.x = 9; p.y = 7;
    p.gear.add('crampons'); p.gear.add('rope'); p.hp = 17;
    world.region.enemies = [world.makeEnemy('m', 12, 5), world.makeEnemy('w', 4, 10)];
    world.turn = 87;
    world.say('The chasm (%) stops everyone without a rope. You have one — cross west.');
    world.say('Shield marmot ahead: frontal hits clang off. Flank it or shove it toward the chasm.');
  } else if (name === 'return') {
    // The changed pass on the way back: meltwater, rockfall, a wraith.
    p.gear.add('crampons'); p.gear.add('rope'); p.gear.add('axe'); p.gear.add('lantern');
    world.completeObjective('Objective settled — now get back to the Trailhead gate!');
    p.region = 2; p.x = 10; p.y = 7; p.hp = 13; world.turn = 154;
    const wraith = world.makeEnemy('W', 11, 7);
    wraith.intent = { kind:'drain', tiles:[{x:10,y:7}] };
    world.region.enemies.push(wraith);
    world.say('Rockfalls (^) and meltwater (~) where you walked before; a wraith hunts the return.');
  } else if (name === 'end') {
    p.gear.add('crampons'); p.gear.add('rope'); p.gear.add('axe'); p.gear.add('lantern');
    world.objective.done = true; world.phase = 'won';
    p.region = 0; p.x = 1; p.y = 7; p.hp = 11; world.turn = 213; world.kills = 9;
    world.say('You are home. The pass lets you go.');
  }
  return world;
}
