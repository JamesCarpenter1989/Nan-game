// Route 2 segments. Each module exports `build(W)` and returns { pois, bounds, update? }.
// W is the street builder's shared world: kit K, materials M, buildings B, props P, roads, helpers.
import { build as A } from './segA.js';
import { build as B } from './segB.js';
import { build as C } from './segC.js';
import { build as D } from './segD.js';
import { build as E } from './segE.js';
import { build as F } from '../route3/segF.js';
import { build as G } from '../route3/segG.js';
import { build as H } from '../route3/segH.js';
import { build as I } from '../route3/segI.js';
export const SEGMENTS = [A, B, C, D, E, F, G, H, I];
