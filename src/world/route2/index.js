// Route 2 segments. Each module exports `build(W)` and returns { pois, bounds, update? }.
// W is the street builder's shared world: kit K, materials M, buildings B, props P, roads, helpers.
import { build as A } from './segA.js';
import { build as B } from './segB.js';
import { build as C } from './segC.js';
import { build as D } from './segD.js';
import { build as E } from './segE.js';
export const SEGMENTS = [A, B, C, D, E];
