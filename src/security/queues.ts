import { defineQueue } from '@objectstack/spec/security';
import { DEFAULT_QUEUE } from '../logic/ticket.js';

/** The default queue: everybody in the support team. Every ticket carries it, and a ticket that nobody has waits in it. */
export const SupportQueue = defineQueue({
  name: DEFAULT_QUEUE,
  label: 'Support Team',
  description: 'Everybody who is an agent or a team lead. A ticket that nobody has waits here to be claimed.',
  members: [
    { type: 'position', value: 'svc_agent' },
    { type: 'position', value: 'svc_team_lead' },
  ],
});
