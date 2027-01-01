// The sample data in this directory, as seeds: each names the object it fills and the field that identifies a row. objectstack.config.ts
// hands every export of this file to the stack's `data`. Their order does not matter: the platform loads first what other rows name. Each boot
// inserts a row that is missing and leaves one that exists as it is.
export { demoCompany } from './demo.js';
export { demoReplies } from './demo-replies.js';
export { demoTickets } from './demo-tickets.js';
