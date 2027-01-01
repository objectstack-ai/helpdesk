import { defineView } from '@objectstack/spec';

export const CustomerViews = defineView({
  list: {
    label: 'All Companies',
    type: 'grid',
    data: { provider: 'object', object: 'hd_customer' },
    columns: [{ field: 'name', link: true }, { field: 'remarks' }, { field: 'active' }],
    sort: [{ field: 'name', order: 'asc' }],
  },
});
