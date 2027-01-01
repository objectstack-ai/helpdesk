import { defineBook } from '@objectstack/spec';

/** The pages are the files of src/docs, each with its Chinese beside it. A card adds its page there, and `order` in the file says where it stands. */
// PLATFORM-GAP objectstack-ai/objectstack#47584: on a phone the app has no way to its manual.
export const UserManual = defineBook({
  name: 'svc_user_manual',
  label: 'Customer Service User Manual',
  description: 'How a support team works with tickets.',
  icon: 'book-open',
  order: 1,
  groups: [{ key: 'manual', label: 'User Manual', include: 'svc_manual_*' }],
});
