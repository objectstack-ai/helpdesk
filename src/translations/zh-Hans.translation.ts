import type { TranslationData } from '@objectstack/spec/system';

/**
 * Simplified Chinese (`zh-Hans`). A label, a message or a refusal that a card adds gets its Chinese here in the same pull
 * request: `pnpm i18n:check` lists what is missing. A text written in a page has its Chinese beside its English there.
 */
export const zhHans: TranslationData = {
  packages: {
    'app.objectstack.helpdesk': { name: '客服中心' },
  },
  apps: {
    hd_app: {
      label: '客服中心',
      description: '客服团队的工单、客户和帮助文章',
      navigation: {
        nav_customers: { label: '客户公司' },
        nav_contacts: { label: '联系人' },
        nav_settings: { label: '设置' },
        nav_ticket_types: { label: '工单类型' },
      },
    },
  },
  objects: {
    hd_customer: {
      label: '客户公司',
      pluralLabel: '客户公司',
      description: '有人向客服提问的公司。',
      fields: {
        name: { label: '名称' },
        remarks: { label: '备注' },
        active: { label: '启用', help: '不再是客户时关闭。关闭后，填写联系人时不再列出它。' },
      },
      _views: { default: { label: '全部客户公司' } },
    },
    hd_contact: {
      label: '联系人',
      pluralLabel: '联系人',
      description: '向客服提问的人，可以不属于任何公司。',
      fields: {
        name: { label: '姓名' },
        customer: { label: '客户公司', help: '不属于任何公司的人，这里留空。' },
        phone: { label: '电话', help: '只填数字，国家区号前加 +，例如 +12025550112。这样才能搜到。' },
        chat_account: { label: '聊天账号', help: '对方聊天时使用的名称或号码。' },
        email: { label: '邮箱' },
        remarks: { label: '备注' },
        active: { label: '启用', help: '此人不再来提问时关闭。' },
      },
      _views: { default: { label: '全部联系人' } },
    },
    hd_ticket_type: {
      label: '工单类型',
      pluralLabel: '工单类型',
      description: '工单属于哪一类，例如故障或咨询。',
      fields: {
        name: { label: '名称' },
        description: { label: '说明' },
        sort_order: { label: '顺序', help: '数字最小的排在最前。' },
      },
      _views: { default: { label: '全部工单类型' } },
    },
  },
  permissions: {
    hd_everybody: { label: '所有人', description: '不给任何权限。在客服团队工作的人另外获得“客服”或“组长”岗位。' },
    hd_agent: { label: '客服', description: '维护客户公司和联系人，查看工单类型。' },
    hd_team_lead: { label: '组长', description: '能做客服能做的事。' },
  },
  positions: {
    hd_agent: { label: '客服', description: '答复客户。' },
    hd_team_lead: { label: '组长', description: '答复客户，并管理团队的工作。' },
  },
  books: {
    hd_user_manual: { label: '客服中心用户手册', description: '客服团队如何使用客服中心。', groups: { manual: { label: '用户手册' } } },
  },
};
