---
title: 安装
description: 装到你自己的 ObjectStack 服务器上，以及怎样清除示例数据。
of: 0b3d976110fb
---

HotService 还没有上架 ObjectStack 应用市场，所以要从[代码仓库](https://github.com/objectstack-ai/helpdesk)安装。先准备好两样东西：

- 你自己的 ObjectStack 服务器，版本 19。怎样运行，见[自行部署（英文）](https://objectstack.ai/docs/deployment/self-hosting)。
- 在你的电脑上下载代码并装好依赖：`git clone`、`cd helpdesk` 和 `pnpm install`，与[试用](/zh-Hans/docs/try)的前几步相同。

`pnpm build` 把整个应用写成一个文件 `dist/objectstack.json`。再以管理员身份把它安装到服务器：

```bash
pnpm exec objectstack package install dist/objectstack.json --url https://your-server.example.com --email you@example.com --password …
```

示例数据会一起装上，但不包括试用时的那几个人：所有工单都归安装的人负责。要用中文的示例数据，请在安装之前把公司的默认语言设为简体中文（**系统设置** → **公司设置** → **语言与区域**，再点**保存更改**）。

要清除示例数据，打开**系统设置** → **已安装应用**，点 HotService 旁边的**详情**，在三个点的菜单里选择**清除示例数据**。

请在团队正式使用之前清除。团队自己新建的记录会保留，加在示例上的附件会随示例删除。在示例上所做的改动可能会随示例一起删除，要保留的内容请自己新建，名称不要和示例相同。安装以后如果改过**默认语言**，以后的版本可能会把已清除的示例数据以新的语言重新载入，请再清除一次。

要卸载应用，打开**系统设置** → **已安装应用**。所有记录都会留在数据库里，示例也一样，所以请先清除示例数据。

服务器自己启动这个文件时（`pnpm start`），也会载入示例数据，而且在那里不能清除。每次都用 `OS_SEED_LOCALE=none` 启动，它就一直是空的。这时每次启动都会显示 *Boot seed refused*，并提示取消这个设置。这是正常的：请保留设置，否则会载入示例数据。

安装以后要做什么，见手册的[上手步骤](/zh-Hans/docs/manual/first-steps)。
