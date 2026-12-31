import { defineApp } from '@objectstack/spec/ui';

/** The one app of this package: the workspace of the support team. A card adds its entries to `navigation`. */
export default defineApp({
  name: 'hd_app',
  label: 'Helpdesk',
  description: 'Tickets, customers and help articles of the support team',
  icon: 'life-buoy',
  navigation: [{ id: 'nav_home', type: 'page', pageName: 'hd_home', label: 'Home', icon: 'house' }],
});
