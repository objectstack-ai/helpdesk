---
title: 修改
description: 检查改动的命令，以及怎样把改动交给我们。
of: c4f60ba1f264
---

先读 [`AGENTS.md`](https://github.com/objectstack-ai/helpdesk/blob/main/AGENTS.md)（英文）：人和 AI 代理都按其中的规则工作。

```bash
pnpm verify          # 校验、代码检查、翻译、类型、构建、记录权限、测试
pnpm test:postgres   # 在 PostgreSQL 上测试构建好的应用
pnpm test:browser    # 在浏览器里测试构建好的应用
```

后两条命令需要一台 PostgreSQL 服务器，见 [`test/kit`](https://github.com/objectstack-ai/helpdesk/blob/main/test/kit/README.md)（英文）。

新版本怎样发布到应用市场，见 [`docs/PUBLISHING.md`](https://github.com/objectstack-ai/helpdesk/blob/main/docs/PUBLISHING.md)（英文）。

你们的客服怎样工作、还缺什么，请在 [issue](https://github.com/objectstack-ai/helpdesk/issues) 里告诉我们。比小修补更大的改动，请先开 issue，再写代码。外部的改动在合并之前，作者要同意[贡献者协议](https://github.com/objectstack-ai/helpdesk/blob/main/CLA.md)（英文）：版权仍归你，ObjectStack AI LLC 也可以按商业许可证提供你的改动。

⚠️ 请不要从其他客服产品复制任何代码、文字或图片。

**安全问题**不要写在公开的 issue 里，请在仓库中通过 *Security* → *Report a vulnerability* 私下报告。
