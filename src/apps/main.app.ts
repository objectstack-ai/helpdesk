import { defineApp } from '@objectstack/spec/ui';

/** The one app of this package: the workspace of the support team. A card adds its entries to `navigation`. */
export default defineApp({
  name: 'svc_app',
  label: 'HotService',
  description: 'Tickets, customers and help articles of the support team',
  icon: 'life-buoy',
  navigation: [
    { id: 'nav_tickets', type: 'object', objectName: 'svc_ticket', label: 'Tickets', icon: 'life-buoy' },
    { id: 'nav_customers', type: 'object', objectName: 'svc_customer', label: 'Companies', icon: 'building-2' },
    { id: 'nav_contacts', type: 'object', objectName: 'svc_contact', label: 'Contacts', icon: 'contact' },
    {
      id: 'nav_settings',
      type: 'group',
      label: 'Settings',
      icon: 'settings',
      children: [{ id: 'nav_ticket_types', type: 'object', objectName: 'svc_ticket_type', label: 'Ticket Types', icon: 'tags' }],
    },
  ],
});
