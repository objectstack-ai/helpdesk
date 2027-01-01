import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';

/**
 * Nobody has the ticket then, and it waits in its queue to be claimed again. It writes as the person who presses it, without more rights, and so the
 * server checks who that is: the platform lets the owner put a ticket back, and whoever may give tickets to others. The status is checked in
 * src/logic/ticket.ts.
 */
export const PutTicketBack = defineAction({
  name: 'svc_put_back',
  label: 'Put Back into the Queue',
  icon: 'undo-2',
  objectName: 'svc_ticket',
  locations: ['record_page'],
  component: 'action:menu',
  order: 103,
  visible: P`record.owner_id != null && record.status in ['open', 'waiting'] && (record.owner_id == current_user.id || 'svc_team_lead' in current_user.positions)`,
  operation: 'update',
  patch: { owner_id: null },
  successMessage: 'Nobody has the ticket now. It waits to be claimed.',
  refreshAfter: true,
});
