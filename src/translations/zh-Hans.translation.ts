import type { TranslationData } from '@objectstack/spec/system';

const TICKET_CLOSED = '工单已关闭，不能再做任何改动。';
const TICKET_BUSY = '其他人正在改动这张工单。请刷新页面，如果没有看到你的改动，再试一次。';
const NOBODY_HAS_TICKET = '工单还没有负责人，请先认领。';
const ONLY_LEAD_CLOSES_AS_SOLVED = '只有组长能以“已解决”关闭工单。';

/**
 * Simplified Chinese (`zh-Hans`). A label, a message or a refusal that a card adds gets its Chinese here in the same pull
 * request: `pnpm i18n:check` lists what is missing. A text written in a page has its Chinese beside its English there.
 */
export const zhHans: TranslationData = {
  packages: {
    'app.objectstack.hotservice': { name: 'HotService' },
  },
  apps: {
    svc_app: {
      label: '客服中心',
      description: '客服团队的工单、客户和联系人',
      navigation: {
        nav_tickets: { label: '工单' },
        nav_customers: { label: '客户' },
        nav_contacts: { label: '联系人' },
        nav_settings: { label: '设置' },
        nav_ticket_types: { label: '工单类型' },
        nav_canned_replies: { label: '常用答复' },
      },
    },
  },
  objects: {
    svc_ticket: {
      label: '工单',
      pluralLabel: '工单',
      description: '客户提出的一个问题，从提出到解决。',
      fields: {
        ticket_number: { label: '工单号' },
        display_title: { label: '工单' },
        subject: { label: '标题' },
        description: { label: '问题' },
        contact: { label: '联系人' },
        customer: { label: '客户', help: '保存时随联系人自动更新。保存之前，这里显示的还是原来的客户。' },
        contact_phone: { label: '电话', help: '保存时随联系人自动更新。保存之前，这里显示的还是原来的。' },
        contact_chat_account: { label: '聊天账号', help: '保存时随联系人自动更新。保存之前，这里显示的还是原来的。' },
        ticket_type: { label: '类型' },
        priority: { label: '优先级', options: { low: '低', normal: '普通', high: '高', urgent: '紧急' } },
        status: { label: '状态', options: { open: '待处理', waiting: '等客户回复', solved: '已解决', closed: '已关闭' } },
        source: { label: '来源', options: { telephone: '电话', chat: '聊天', mail: '邮件', visit: '当面' } },
        first_replied_at: { label: '首次答复时间' },
        first_solved_at: { label: '首次解决时间' },
        solved_at: { label: '解决时间' },
        reopened_count: { label: '重新打开次数' },
        closed_at: { label: '关闭时间' },
        close_reason: { label: '关闭原因', options: { solved: '已解决', duplicate: '重复', invalid: '无效' } },
        duplicate_of: { label: '重复于' },
        previous_ticket: { label: '上一张工单' },
        submitted_name: { label: '填写的姓名' },
        submitted_company: { label: '填写的公司' },
        submitted_contact: { label: '填写的电话或聊天账号' },
      },
      _sections: {
        question: { label: '问题' },
        handling: { label: '处理' },
        sender: { label: '网页表单填写的内容（未核实）' },
        course: { label: '过程' },
      },
      _relatedLists: {
        'svc_ticket.duplicate_of': { label: '重复工单' },
        'svc_ticket.previous_ticket': { label: '后续工单' },
      },
      _views: {
        default: { label: '我的' },
        to_claim: { label: '待认领' },
        unsolved: { label: '全部未解决' },
        waiting: { label: '等客户回复' },
        solved: { label: '已解决' },
        closed: { label: '已关闭' },
      },
      _actions: {
        svc_log_answer: {
          label: '登记答复',
          submitText: '登记答复',
          successMessage: '答复已登记。',
          params: {
            ready_answer: { label: '常用答复', helpText: '答复里先是它的内容，再是你写的内容。' },
            body: { helpText: '选了常用答复时，这里可以不填。' },
            still_ours: { label: '我们还有事要做', helpText: '工单保持待处理，而不是等客户回复。' },
          },
          refusals: {
            TICKET_CLOSED: { message: TICKET_CLOSED },
            TICKET_BUSY: { message: TICKET_BUSY },
            NOBODY_HAS_TICKET: { message: NOBODY_HAS_TICKET },
            ANSWER_EMPTY: { message: '请填写内容，或选择一条常用答复。' },
            READY_ANSWER_NOT_ACTIVE: { message: '这条常用答复已停用。请选择另一条，或自己填写内容。' },
          },
        },
        svc_log_message: {
          label: '登记客户消息',
          submitText: '登记消息',
          successMessage: '消息已登记，工单为待处理。',
          refusals: { TICKET_CLOSED: { message: TICKET_CLOSED }, TICKET_BUSY: { message: TICKET_BUSY } },
        },
        svc_add_note: {
          label: '添加备注',
          submitText: '添加备注',
          successMessage: '备注已添加，只有客服团队能看到。',
          refusals: { TICKET_CLOSED: { message: TICKET_CLOSED } },
        },
        svc_mark_solved: {
          label: '标记为已解决',
          successMessage: '工单已解决。',
          refusals: {
            TICKET_CLOSED: { message: TICKET_CLOSED },
            TICKET_BUSY: { message: TICKET_BUSY },
            NOBODY_HAS_TICKET: { message: NOBODY_HAS_TICKET },
            TICKET_SOLVED: { message: '工单已经解决了。' },
          },
        },
        svc_open_again: {
          label: '重新打开',
          successMessage: '工单已重新打开。',
          refusals: {
            ONLY_LEAD_OPENS_CLOSED: { message: '只有组长能重新打开已关闭的工单。' },
            TICKET_BUSY: { message: TICKET_BUSY },
            TICKET_NOT_SOLVED: { message: '只有已解决或已关闭的工单可以重新打开。' },
          },
        },
        svc_close: {
          label: '关闭',
          description: '工单关闭后不能再做任何改动。只有组长能以“已解决”关闭工单，或重新打开已关闭的工单。',
          params: { duplicate_of: { helpText: '仅在原因为“重复”时选择：这张工单与哪一张重复。' } },
          submitText: '关闭工单',
          successMessage: '工单已关闭。',
          refusals: {
            TICKET_CLOSED: { message: TICKET_CLOSED },
            TICKET_BUSY: { message: TICKET_BUSY },
            ONLY_LEAD_CLOSES_AS_SOLVED: { message: ONLY_LEAD_CLOSES_AS_SOLVED },
            DUPLICATE_NEEDS_TICKET: { message: '原因为“重复”时，请选择与哪张工单重复；其他原因请留空。' },
            DUPLICATE_OF_ITSELF: { message: '工单不能与自己重复，请选择另一张。' },
            DUPLICATE_OF_DELETED: { message: '“重复于”中的工单已被删除，请选择另一张，或选择其他原因。' },
            DUPLICATE_OF_DUPLICATE: { message: '“重复于”中的工单本身已作为重复工单关闭，请选择它所重复的那张工单。' },
          },
        },
        svc_close_several: {
          label: '关闭',
          params: { close_reason: { options: { solved: '已解决', invalid: '无效' } } },
          refusals: { TICKET_CLOSED: { message: TICKET_CLOSED }, TICKET_BUSY: { message: TICKET_BUSY }, ONLY_LEAD_CLOSES_AS_SOLVED: { message: ONLY_LEAD_CLOSES_AS_SOLVED } },
        },
        svc_create_follow_up: {
          label: '新建后续工单',
          description: '新工单由你负责，联系人与这张相同，并注明这张是上一张工单。',
          submitText: '新建工单',
          successMessage: '后续工单已新建。',
          refusals: {
            TICKET_NOT_CLOSED: { message: '只有已关闭的工单可以新建后续工单。请直接在这张工单上处理。' },
            TICKET_WITHOUT_CONTACT: { message: '这张工单没有联系人。请直接新建一张工单。' },
          },
        },
        svc_put_back: { label: '放回队列', successMessage: '这张工单现在没有负责人，等待认领。' },
      },
    },
    svc_reply: {
      label: '回复',
      pluralLabel: '回复',
      description: '客户在工单里说的话，或客服团队的答复。',
      fields: {
        ticket: { label: '工单' },
        body: { label: '内容' },
        direction: { label: '来自', options: { customer: '客户', team: '客服团队' } },
        channel: { label: '方式', options: { telephone: '电话', chat: '聊天', mail: '邮件', visit: '当面' } },
        happened_at: { label: '时间' },
        still_ours: { label: '我们还有事要做' },
      },
      _views: { default: { label: '全部回复' } },
    },
    svc_note: {
      label: '内部备注',
      pluralLabel: '内部备注',
      description: '工单里只有客服团队能看到的内容。',
      fields: { ticket: { label: '工单' }, body: { label: '内容' } },
      _views: { default: { label: '全部备注' } },
    },
    svc_customer: {
      label: '客户',
      pluralLabel: '客户',
      description: '有人向客服提问的公司。',
      fields: {
        name: { label: '名称' },
        remarks: { label: '备注' },
        active: { label: '启用', help: '不再是客户时关闭。关闭后，填写联系人时不再列出它。' },
      },
      _views: { default: { label: '全部客户' } },
    },
    svc_contact: {
      label: '联系人',
      pluralLabel: '联系人',
      description: '向客服提问的人，可以不属于任何客户。',
      fields: {
        name: { label: '姓名' },
        customer: { label: '客户', help: '不属于任何客户的人，这里留空。' },
        phone: { label: '电话', help: '只填数字，国家区号前加 +，例如 +12025550112。这样才能搜到。' },
        chat_account: { label: '聊天账号', help: '对方聊天时使用的名称或号码。' },
        email: { label: '邮箱' },
        remarks: { label: '备注' },
        active: { label: '启用', help: '此人不再来提问时关闭。' },
      },
      _views: { default: { label: '全部联系人' } },
    },
    svc_ticket_type: {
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
    svc_canned_reply: {
      label: '常用答复',
      pluralLabel: '常用答复',
      description: '客服团队经常用来答复客户的一段话。',
      fields: {
        name: { label: '名称', help: '方便团队查找，不会写进答复。' },
        body: { label: '内容' },
        active: { label: '启用', help: '内容不再适用时关闭。关闭后，登记答复时不再列出它。' },
      },
      _views: { default: { label: '全部常用答复' } },
    },
  },
  permissions: {
    svc_everybody: { label: '所有人', description: '不给任何权限。在客服团队工作的人另外获得“客服”或“组长”岗位。' },
    svc_agent: { label: '客服', description: '登记、认领、答复、解决和关闭工单，维护客户和联系人，查看工单类型和常用答复。' },
    svc_team_lead: { label: '组长', description: '能做客服能做的事，还能把工单转给别人或其他队列、以“已解决”关闭工单、重新打开已关闭的工单，以及维护常用答复。' },
  },
  positions: {
    svc_agent: { label: '客服', description: '答复客户。' },
    svc_team_lead: { label: '组长', description: '答复客户，并管理团队的工作。' },
  },
  queues: {
    svc_support: { label: '客服团队', description: '所有客服和组长。没有负责人的工单在这里等待认领。' },
  },
  hooks: {
    svc_reply_create: { refusals: { TICKET_CLOSED: { message: TICKET_CLOSED }, TICKET_BUSY: { message: TICKET_BUSY } } },
    svc_reply_check_ticket: { refusals: { TICKET_CLOSED: { message: TICKET_CLOSED } } },
    svc_ticket_create: { refusals: { COMPANY_NOT_OF_CONTACT: { message: '这不是联系人所属的客户。请把客户留空，保存时会随联系人自动填写。' } } },
    svc_ticket_change: {
      refusals: {
        COMPANY_NOT_OF_CONTACT: { message: '这不是联系人所属的客户。请把客户留空，保存时会随联系人自动填写。' },
        TICKET_NOT_IN_WORK: { message: '只有待处理或等客户回复的工单可以放回队列。' },
      },
    },
  },
  books: {
    svc_user_manual: { label: '客服中心用户手册', description: '客服团队如何处理工单。', groups: { manual: { label: '用户手册' } } },
  },
};
