import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { createPost, deletePost } from "./actions";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Hackathon Starter</h1>
        <p className="text-zinc-500">
          Next.js · TypeScript · Tailwind CSS · Prisma (SQLite)
        </p>
      </header>

      <form action={createPost} className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        <input
          name="title"
          required
          placeholder="제목"
          className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-zinc-500 dark:border-zinc-700"
        />
        <textarea
          name="content"
          placeholder="내용 (선택)"
          rows={3}
          className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-zinc-500 dark:border-zinc-700"
        />
        <button
          type="submit"
          className="self-end rounded-lg bg-foreground px-4 py-2 font-medium text-background hover:opacity-90"
        >
          추가
        </button>
      </form>

      <Suspense fallback={<p className="text-zinc-500">불러오는 중…</p>}>
        <PostList />
      </Suspense>
    </main>
  );
}

async function PostList() {
  // better-sqlite3 는 동기 드라이버라 prerender 중 실행되지 않도록 요청 시점까지 대기
  await connection();
  const posts = await prisma.post.findMany({ orderBy: { createdAt: "desc" } });

  if (posts.length === 0) {
    return <p className="text-zinc-500">아직 글이 없습니다.</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {posts.map((post) => (
        <li
          key={post.id}
          className="flex items-start justify-between gap-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
        >
          <div>
            <h2 className="font-semibold">{post.title}</h2>
            {post.content && <p className="mt-1 text-sm text-zinc-500">{post.content}</p>}
          </div>
          <form action={deletePost.bind(null, post.id)}>
            <button type="submit" className="text-sm text-red-500 hover:underline">
              삭제
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
