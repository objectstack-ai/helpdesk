import { defineView } from '@objectstack/spec';

export const ContactViews = defineView({
  list: {
    label: 'All Contacts',
    type: 'grid',
    data: { provider: 'object', object: 'svc_contact' },
    columns: [{ field: 'name', link: true }, { field: 'customer' }, { field: 'phone' }, { field: 'chat_account' }, { field: 'email' }, { field: 'active' }, { field: 'remarks', hidden: true }],
    sort: [{ field: 'name', order: 'asc' }],
  },
});
