"use client";

import { useEffect } from "react";
import { Zhan } from "@/components/Zhan";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-dvh bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-tint-coral text-on-coral rounded-[40px] p-8 text-center">
        <Zhan className="w-16 mx-auto mb-6" />
        <h1 className="text-foreground text-[32px] leading-tight">Что-то пошло не так</h1>
        <p className="mt-2">Попробуй ещё раз. Если не поможет, вернись на главную.</p>
        {error.digest && <p className="text-sm mt-3">Код ошибки: {error.digest}</p>}
        <button onClick={reset} className="btn-violet w-full mt-7">Попробовать снова</button>
        <Link href="/dashboard" className="mt-2 inline-flex items-center justify-center w-full font-medium">На главную</Link>
      </div>
    </main>
  );
}
