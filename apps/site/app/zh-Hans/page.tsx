import type { Metadata } from 'next';
import { Home } from '@/components/home';
import { zh } from '@/lib/home/zh';
import { languages, site } from '@/lib/site';

const title = 'HotService：给客服团队用的开源工单系统';
const description = '客户的每个问题都登记成工单：分配、答复、记录、关闭。开源，可以部署在你自己的服务器上，也可以装在 ObjectOS Cloud 上。';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: '/zh-Hans', languages },
  openGraph: { siteName: site.name, type: 'website', locale: 'zh_CN', title, description, images: ['/og-zh.png'] },
};

export default function Page() {
  return <Home text={zh} />;
}
