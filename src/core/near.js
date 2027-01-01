// The boxes one can bump into within reach of a place, out of all those on the map (thousands now): going through the whole map in every step cost more than the rest of the ride.
// Each user keeps its own (`const near = nearBoxes(ctx.colliders)`, then `near(x, z)` instead of the whole list). The order stays that of the whole list, so the outcome is the same to the last digit.
// Boxes that move or come and go must carry `live: true` when they are made: they are always in the list. All others are taken to stand still.
const R = 14, M = 6; // what touches a circle of R metres is taken along, and it is taken anew after M metres: what touches within R - M = 8 m is never missed. A bike with its front wheel reaches 2 m
export function nearBoxes(all) {
  let x0 = 1e9, z0 = 1e9, n = -1; const list = [];
  return (x, z) => {
    if (all.length === n && (x - x0) ** 2 + (z - z0) ** 2 < M * M) return list;
    x0 = x; z0 = z; n = all.length; list.length = 0;
    for (const b of all) { const r = b.hw + b.hd + R, dx = b.x - x, dz = b.z - z; if (b.live || (dx < r && dx > -r && dz < r && dz > -r)) list.push(b); }
    return list;
  };
}
