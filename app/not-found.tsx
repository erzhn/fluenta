import Link from "next/link";
import { Zhan } from "@/components/Zhan";

export default function NotFound() {
  return (
    <main className="min-h-dvh bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-tint-blue text-on-blue rounded-[40px] p-8 text-center">
        <Zhan className="w-16 mx-auto mb-6" />
        <h1 className="text-foreground text-[32px] leading-tight">Страница не найдена</h1>
        <p className="mt-2">Возможно, её переместили или удалили.</p>
        <Link href="/dashboard" className="btn-violet w-full mt-7">На главную</Link>
        <Link href="/lessons" className="mt-2 inline-flex items-center justify-center w-full font-medium">К урокам</Link>
      </div>
    </main>
  );
}
