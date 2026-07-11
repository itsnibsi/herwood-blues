// Barrel file for game modules.
// During incremental migration we will re-export key pieces here.

export * from './types';
export * from './data';
export * from './state';
export * from './save';
export * from './mechanics';
export * from './actions';
export * from './ticks';
export * from './engine';
export * from './smoke'; // GameEngine exported here too
export * from './state'; // ensure helpers available
