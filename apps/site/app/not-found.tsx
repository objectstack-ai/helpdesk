import Link from 'next/link';

/** One file answers every address that does not exist, so it speaks both languages. */
export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-24 text-[17px] leading-relaxed">
      <h1 className="display text-4xl">This page does not exist</h1>
      <p className="mt-4 flex gap-5">
        <Link className="underline" href="/">Home</Link>
        <Link className="underline" href="/docs">Documentation</Link>
      </p>
      <div lang="zh-Hans" className="mt-12 border-t pt-8">
        <p className="text-xl font-semibold">没有这个页面</p>
        <p className="mt-4 flex gap-5">
          <Link className="underline" href="/zh-Hans">首页</Link>
          <Link className="underline" href="/zh-Hans/docs">文档</Link>
        </p>
      </div>
    </main>
  );
}
