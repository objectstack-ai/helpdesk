---
title: 安装
description: 从应用市场安装，或者从代码安装，以及怎样清除示例数据。
of: a1f9f71ca6ca
---

HotService 已经上架 ObjectStack 应用市场。由系统的管理员安装，系统的 ObjectStack 版本是 19：可以在 [ObjectOS Cloud](https://cloud.objectos.ai) 上，也可以在你自己的服务器上。怎样运行自己的服务器，见[自行部署（英文）](https://objectstack.ai/docs/deployment/self-hosting)。

1. 要用中文的示例数据吗？请先打开**系统设置** → **公司设置** → **语言与区域**，把公司的默认语言设为简体中文，再点**保存更改**。没有人保存过默认语言时，以你个人偏好里保存的语言为准。其他情况下，示例数据都是英文的。
2. 打开**系统设置** → **应用市场**，选择 HotService。
3. 在 ObjectOS Cloud 上，点**安装到云端…**。除非只是想看看，请不要勾选“包含示例数据”，因为那里目前还不能清除。然后点**安装**。在你自己的服务器上，点**安装**，再点一次**安装**。如果提示下次启动时才载入应用，请重新启动服务器。

安装以后要做什么，见手册的[上手步骤](/zh-Hans/docs/manual/first-steps)。

### 不通过应用市场安装

你自己的服务器也可以从[代码仓库](https://github.com/objectstack-ai/helpdesk)安装，比如你改过应用的时候。先在你的电脑上下载代码并装好依赖：`git clone`、`cd helpdesk` 和 `pnpm install`，与[试用](/zh-Hans/docs/try)的前几步相同。`pnpm build` 把整个应用写成一个文件 `dist/objectstack.json`。先按上面第 1 步设好默认语言，再以管理员身份把它安装到服务器：

```bash
pnpm exec objectstack package install dist/objectstack.json --url https://your-server.example.com --email you@example.com --password …
```

### 示例数据和卸载

在你自己的服务器上，示例数据总会随应用一起装上，但不包括试用时的那几个人：所有工单都归安装的人负责。

要在那里清除示例数据，打开**系统设置** → **已安装应用**，点 HotService 旁边的**详情**，在三个点的菜单里选择**清除示例数据**。

请在团队正式使用之前清除。团队自己新建的记录会保留，加在示例上的附件会随示例删除。在示例上所做的改动可能会随示例一起删除，要保留的内容请自己新建，名称不要和示例相同。安装以后如果改过**默认语言**，以后的版本可能会把已清除的示例数据以新的语言重新载入，请再清除一次。

要卸载应用，打开**系统设置** → **已安装应用**。所有记录都会留在数据库里，示例也一样，所以请先清除示例数据。

服务器自己启动这个文件时（`pnpm start`），也会载入示例数据，而且在那里不能清除。每次都用 `OS_SEED_LOCALE=none` 启动，它就一直是空的。这时每次启动都会显示 *Boot seed refused*，并提示取消这个设置。这是正常的：请保留设置，否则会载入示例数据。
