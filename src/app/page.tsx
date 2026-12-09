// DB 연동은 아직 사용하지 않습니다. (Prisma 예제: src/app/actions.ts, src/lib/prisma.ts)
// 배포 환경에 DB가 준비되면 페이지에서 다시 import 해서 사용하세요.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Hackathon Starter</h1>
        <p className="text-zinc-500">Next.js · TypeScript · Tailwind CSS</p>
      </header>
    </main>
  );
}
