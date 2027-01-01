// What this directory holds, one list for each stack key. objectstack.config.ts hands each to the stack, and a position, permission
// set, queue or assignment rule that is not named here is never loaded.
export * as assignmentRules from './assignment-rules.js';
export * as capabilities from './capabilities.js';
export * as permissionSets from './permission-sets.js';
export * as positions from './positions.js';
export * as queues from './queues.js';
