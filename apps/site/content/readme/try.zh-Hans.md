---
title: 试用
description: 在自己的电脑上启动 HotService，里面有三十张示例工单。
of: dc3eef5ae25a
---

需要 Node.js 24 和 [pnpm](https://pnpm.io) 10。

```bash
git clone https://github.com/objectstack-ai/helpdesk.git
cd helpdesk
pnpm install
OS_SEED_LOCALE=zh-Hans pnpm dev
```

打开 [http://localhost:4022/_console/](http://localhost:4022/_console/)，登录方法显示在终端里。界面是中文还是英文，跟随浏览器的语言。

启动后已经有三个虚构的客户和他们的联系人、三种工单类型、三条常用答复，以及三十张带有答复和备注的工单。`OS_SEED_LOCALE=zh-Hans` 让示例数据以中文载入，只在数据库还是空的时候有效；不写时是英文。

除了管理员，还可以用客服 `maya.collins@example.com` 或 `ben.archer@example.com`、组长 `ruth.delaney@example.com` 登录，密码显示在终端里。这三个人在试用时显示英文名，官网截图里换成了中文名。还没有负责人的工单，开始时在管理员名下，组长可以把它们放回队列。

在电脑上，手册在右上角的问号里：**本应用文档**。
