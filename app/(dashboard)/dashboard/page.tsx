"use client";

import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Flame, Loader2 } from "lucide-react";
import { useAIGenerate } from "@/hooks/useAIGenerate";
import { useDueWords } from "@/hooks/useDueWords";
import { useLessonProgress } from "@/hooks/useLessonProgress";
import { useProfile } from "@/components/ProfileProvider";
import { LoadError } from "@/components/ui/LoadError";
import { Progress } from "@/components/ui/Progress";
import { Spinner } from "@/components/ui/Spinner";
import { WordOfDay } from "@/components/WordOfDay";
import { PenCheck, PenFix } from "@/components/ui/Pen";
import { loadActivity } from "@/lib/activity";
import { postJSON } from "@/lib/api-client";
import type { Fix } from "@/lib/chat-format";
import { loadLatestFixes } from "@/lib/chat-history";
import { localDate } from "@/lib/date";
import { nextLesson } from "@/lib/lesson-progress";
import type { Lesson } from "@/lib/lessons-data";
import { toLevel, type Level } from "@/lib/levels";
import { count, DAYS, plural, WORDS } from "@/lib/plural";
import { weekDates } from "@/lib/streak";

const WEEK = [
  ["Пн", "Понедельник"], ["Вт", "Вторник"], ["Ср", "Среда"], ["Чт", "Четверг"],
  ["Пт", "Пятница"], ["Сб", "Суббота"], ["Вс", "Воскресенье"],
] as const;
const MINUTES = ["минута", "минуты", "минут"] as const;
const TIP_KEY = "fluenta_daily_tip";

interface Tip { tip: string; example?: string }

function readTodaysTip(): Tip | null {
  try {
    const cached = JSON.parse(localStorage.getItem(TIP_KEY) ?? "null");
    return cached?.date === localDate() ? cached.tip : null;
  } catch {
    return null;
  }
}

export default function DashboardPage() {
  const { profile, profileLoaded, refresh } = useProfile();
  if (!profileLoaded) return <Spinner />;
  // Без профиля уровень и цель были бы выдуманными.
  return profile ? <Dashboard /> : <LoadError title="Не удалось загрузить твои данные" onRetry={() => void refresh()} />;
}

function Dashboard() {
  const { userId, profile, email } = useProfile();
  const dueWords = useDueWords();
  const level = toLevel(profile?.cefr_level);
  const [todayMinutes, setTodayMinutes] = useState<number | null>(null);
  const [activeDays, setActiveDays] = useState<boolean[]>(() => WEEK.map(() => false));

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const week = weekDates();
    loadActivity(userId, week[0])
      .then((byDate) => {
        if (!active) return;
        setActiveDays(week.map((date) => {
          const day = byDate.get(date);
          return Boolean(day && (day.minutes > 0 || day.xp > 0));
        }));
        setTodayMinutes(byDate.get(localDate())?.minutes ?? 0);
      })
      .catch((error) => console.error("[dashboard]", error));
    return () => { active = false; };
  }, [userId, profile?.xp]);

  const firstName = profile?.full_name?.split(" ")[0] || email.split("@")[0];
  const streak = profile?.streak ?? 0;
  const goal = profile?.daily_goal_minutes || 20;
  const left = todayMinutes === null ? null : Math.max(0, goal - todayMinutes);

  return (
    <div className="max-w-[1100px] mx-auto px-1 md:px-4 md:py-2 pb-10">
      <header className="flex items-start justify-between gap-4 mb-8">
        <div className="min-w-0">
          <h1 className="text-[36px] sm:text-[48px] leading-[1.06] !tracking-[-0.05em] break-words">{firstName ? `Привет, ${firstName}!` : "Привет!"}</h1>
          <p className="text-lg text-muted-foreground mt-2">
            {left === null ? `Цель на день: ${count(goal, MINUTES)}` : left === 0
              ? "Цель на сегодня выполнена"
              : `${plural(left, ["Осталась", "Осталось", "Осталось"])} ${count(left, MINUTES)} до цели на сегодня`}
          </p>
        </div>
        {streak > 0 && (
          <span className="hidden md:flex shrink-0 items-center gap-2 pt-3 font-semibold">
            <Flame className="w-5 h-5" /> {count(streak, DAYS)}
          </span>
        )}
      </header>

      <TalkBlock level={level} />

      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-x-14">
        <div>
          <LessonBlock level={level} />
          <FixesBlock userId={userId} />
          <Week activeDays={activeDays} />
        </div>
        <div>
          <Link href="/vocabulary" className="group flex items-center justify-between gap-4 border-t-2 border-foreground py-6">
            <span>
              <span className="block text-[26px] leading-tight font-bold tracking-[-0.035em]">
                <span className="marked">{dueWords ?? "…"}</span> {plural(dueWords ?? 0, WORDS)}
              </span>
              <span className="block text-muted-foreground mt-1.5">на сегодня в словаре</span>
            </span>
            <span className="font-semibold underline-offset-4 group-hover:underline">{dueWords ? "Повторить" : "Открыть"}</span>
          </Link>
          <section className="border-t border-border py-6">
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-[26px] leading-tight font-bold tracking-[-0.035em]">{todayMinutes === null ? "… минут" : count(todayMinutes, MINUTES)}</span>
              <span className="text-muted-foreground">цель {goal}</span>
            </p>
            <Progress value={(todayMinutes ?? 0) / goal} label="Цель на день" track="bg-secondary" className="mt-4" />
          </section>
          <WordOfDay />
          <TipBlock level={level} />
        </div>
      </div>
    </div>
  );
}

function TalkBlock({ level }: { level: Level }) {
  return (
    <section className="bg-tint-blue rounded-2xl p-6 sm:p-8 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
      <div>
        <h2 className="text-[28px] sm:text-[34px] leading-tight !tracking-[-0.045em]">Поговорим на английском?</h2>
        <p className="hand text-[26px] mt-2">12 минут с Zhan, уровень {level}</p>
      </div>
      <Link href="/ai-tutor" className="btn-violet shrink-0 min-h-[54px]">Начать разговор</Link>
    </section>
  );
}

/** Последние исправления Zhan из сохранённых разговоров. */
function FixesBlock({ userId }: { userId: string | null }) {
  const [fixes, setFixes] = useState<Fix[] | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    loadLatestFixes(userId)
      .then((next) => { if (active) setFixes(next); })
      .catch((error) => console.error("[dashboard] fixes:", error));
    return () => { active = false; };
  }, [userId]);

  if (!fixes) return null;
  return (
    <section className="border-t border-border py-6">
      <h2 className="text-xl mb-3">Твои правки</h2>
      {fixes.length === 0
        ? <p className="text-muted-foreground">Здесь появятся ошибки, которые Zhan исправит в разговоре.</p>
        : (
          <ul className="space-y-4">
            {fixes.map((fix) => (
              <li key={fix.wrong}>
                <p lang="en" className="text-xl font-medium tracking-[-0.02em] break-words"><PenFix wrong={fix.wrong} right={fix.right} /></p>
                {fix.note && <p className="text-muted-foreground mt-0.5">{fix.note}</p>}
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}

/** Следующий урок и сколько уроков уровня уже пройдено. */
function LessonBlock({ level }: { level: Level }) {
  const { completed, loading, failed, retry } = useLessonProgress();
  // Тексты уроков весят около 480 КБ, поэтому грузим их отдельно от главной.
  const [lessons, setLessons] = useState<Lesson[] | null>(null);

  useEffect(() => {
    let active = true;
    import("@/lib/lessons-data")
      .then((module) => { if (active) setLessons(module.LESSONS); })
      .catch((error) => console.error("[dashboard] lessons:", error));
    return () => { active = false; };
  }, []);

  if (failed) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-foreground py-6">
        <span>Не удалось загрузить прогресс уроков.</span>
        <button onClick={retry} className="font-semibold underline underline-offset-4">Повторить</button>
      </div>
    );
  }
  if (!lessons || loading) return <div className="border-t-2 border-foreground h-[148px]" />;

  const lesson = nextLesson(lessons, completed, level);
  if (!lesson) {
    return (
      <Link href="/modules" className="flex items-center justify-between gap-4 border-t-2 border-foreground py-6">
        <span>
          <span className="block text-xl font-semibold">Все уроки пройдены</span>
          <span className="block text-muted-foreground mt-1">Продолжай в модулях</span>
        </span>
        <ArrowRight className="w-6 h-6" />
      </Link>
    );
  }

  const sameLevel = lessons.filter((l) => l.level === lesson.level);
  const done = sameLevel.filter((l) => completed[l.id]).length;
  return (
    <Link href={`/lessons?open=${lesson.id}`} className="group block border-t-2 border-foreground py-6">
      <span className="flex items-center justify-between gap-4">
        <span className="min-w-0">
          <span className="block text-sm text-muted-foreground">
            {Object.keys(completed).length > 0 ? "Продолжить урок" : "Начать урок"}
          </span>
          <span className="block text-[26px] leading-tight font-bold tracking-[-0.035em] mt-1">{lesson.title}</span>
          <span className="block text-sm text-muted-foreground mt-1">{lesson.level}, {lesson.duration}</span>
        </span>
        <ArrowRight className="w-6 h-6 transition-transform group-hover:translate-x-1" />
      </span>
      <span className="flex items-center gap-3 mt-4">
        <Progress value={done / sameLevel.length} label={`Уроки уровня ${lesson.level}`} track="bg-secondary" className="flex-1" />
        <span className="text-sm text-muted-foreground">{done} из {sameLevel.length}</span>
      </span>
    </Link>
  );
}

function Week({ activeDays }: { activeDays: boolean[] }) {
  const today = (new Date().getDay() + 6) % 7;
  return (
    <section aria-label="Эта неделя" className="border-t border-border py-6">
      <h2 className="text-xl mb-4">Эта неделя</h2>
      <ul className="grid grid-cols-7">
        {WEEK.map(([short, full], i) => {
          const done = activeDays[i];
          const isToday = i === today;
          return (
            <li key={short} className="flex flex-col items-center gap-2">
              <span aria-hidden className="h-8 grid place-items-center">
                {done ? <PenCheck className="w-8 text-pen" />
                  : <span className={`w-2 h-2 rounded-full ${isToday ? "bg-foreground" : "bg-secondary"}`} />}
              </span>
              <span aria-hidden className={isToday ? "font-semibold underline underline-offset-4 decoration-2" : "text-muted-foreground"}>{short}</span>
              <span className="sr-only">{full}{isToday && ", сегодня"}: {done ? "есть занятия" : "занятий нет"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function TipBlock({ level }: { level: Level }) {
  const { generate, loading } = useAIGenerate();
  const [tip, setTip] = useState<Tip | null>(readTodaysTip);

  function keep(next: Tip) {
    localStorage.setItem(TIP_KEY, JSON.stringify({ date: localDate(), tip: next }));
    setTip(next);
  }

  // Совет обновляется сам один раз в день, дальше берётся сохранённый.
  useEffect(() => {
    if (readTodaysTip()) return;
    let active = true;
    postJSON<Tip>("/api/ai/generate", { type: "daily_tip", context: "learning English", level })
      .then((next) => { if (active) keep(next); })
      .catch((error) => console.warn("[dashboard] tip:", error.message));
    return () => { active = false; };
  }, [level]);

  async function another() {
    const next = await generate<Tip>("daily_tip", "learning English", level);
    if (next) keep(next);
  }

  let body: ReactNode = <p className="text-muted-foreground">Короткий совет под твой уровень.</p>;
  if (tip) {
    body = (
      <>
        <p>{tip.tip}</p>
        {tip.example && <p className="text-muted-foreground mt-2">{tip.example}</p>}
      </>
    );
  }
  return (
    <section className="border-t border-border py-6">
      <div className="flex items-center justify-between gap-3 -mt-2 mb-1">
        <h2 className="text-sm font-normal tracking-normal text-muted-foreground">Совет дня</h2>
        <button onClick={() => void another()} disabled={loading}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary disabled:text-muted-foreground">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? "Думаю..." : tip ? "Другой совет" : "Получить совет"}
        </button>
      </div>
      {body}
    </section>
  );
}
