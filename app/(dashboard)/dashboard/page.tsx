"use client";

import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, Flame, Loader2, Layers } from "lucide-react";
import { useAIGenerate } from "@/hooks/useAIGenerate";
import { useDueWords } from "@/hooks/useDueWords";
import { useLessonProgress } from "@/hooks/useLessonProgress";
import { useProfile } from "@/components/ProfileProvider";
import { Spinner } from "@/components/ui/Spinner";
import { WordOfDay } from "@/components/WordOfDay";
import { Zhan } from "@/components/Zhan";
import { loadActivity } from "@/lib/activity";
import { postJSON } from "@/lib/api-client";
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
  const { profileLoaded } = useProfile();
  return profileLoaded ? <Dashboard /> : <Spinner />;
}

function Dashboard() {
  const { userId, profile, email } = useProfile();
  const dueWords = useDueWords();
  const level = toLevel(profile?.cefr_level);
  const [todayMinutes, setTodayMinutes] = useState(0);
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
  const left = Math.max(0, goal - todayMinutes);

  return (
    <div className="max-w-[1100px] mx-auto px-1 md:px-4 md:py-2">
      <header className="flex items-start justify-between gap-4 mb-7">
        <div className="min-w-0">
          <h1 className="text-[32px] leading-[1.12] break-words">{firstName ? `Привет, ${firstName}!` : "Привет!"}</h1>
          <p className="text-muted-foreground mt-1.5">
            {left === 0
              ? "Цель на сегодня выполнена"
              : `${plural(left, ["Осталась", "Осталось", "Осталось"])} ${count(left, MINUTES)} до цели на сегодня`}
          </p>
        </div>
        {streak > 0 && (
          <span className="hidden md:flex shrink-0 items-center gap-2 bg-card rounded-2xl px-4 py-2.5 font-semibold">
            <Flame className="w-5 h-5 text-primary" /> {count(streak, DAYS)}
          </span>
        )}
      </header>

      <div className="grid lg:grid-cols-[2fr_1fr] gap-3 lg:gap-6 items-start">
        {/* На телефоне колонки распадаются, и блоки идут в порядке order. */}
        <div className="contents lg:grid lg:gap-6">
          <TalkBlock level={level} />
          <div className="order-3 mt-4 lg:mt-0"><LessonBlock level={level} /></div>
          <div className="order-4 mt-4 lg:mt-0"><Week activeDays={activeDays} /></div>
          <div className="order-6 mt-4 lg:mt-0"><TipBlock level={level} /></div>
        </div>
        <div className="contents lg:grid lg:gap-6">
          <div className="order-2 grid grid-cols-2 lg:grid-cols-1 gap-3 lg:gap-6">
            <Link href="/vocabulary" className="flex flex-col bg-tint-yellow rounded-3xl p-5">
              <span className="flex items-start justify-between">
                <strong className="text-[44px] leading-none font-bold tracking-tight">{dueWords}</strong>
                <Layers className="hidden lg:block w-6 h-6 text-on-yellow" />
              </span>
              <span className="mt-auto pt-3 flex items-baseline justify-between text-on-yellow">
                {plural(dueWords, WORDS)} на сегодня
                <span className="hidden lg:inline text-primary font-medium">{dueWords > 0 ? "Повторить" : "Открыть"}</span>
              </span>
            </Link>
            <div className="bg-tint-green rounded-3xl p-5">
              <div className="flex items-start justify-between">
                <strong className="text-[44px] leading-none font-bold tracking-tight">{todayMinutes}</strong>
                <Clock className="hidden lg:block w-6 h-6 text-on-green" />
              </div>
              <p className="pt-3 text-on-green">из {count(goal, ["минуты", "минут", "минут"])}</p>
              <Progress value={todayMinutes / goal} label="Цель на день" className="mt-3" />
            </div>
          </div>
          <div className="order-5 mt-4 lg:mt-0"><WordOfDay /></div>
        </div>
      </div>
    </div>
  );
}

function Progress({ value, label, className = "" }: { value: number; label: string; className?: string }) {
  const percent = Math.min(100, Math.round(value * 100));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
      className={`h-2 rounded-full bg-background overflow-hidden ${className}`}>
      <div className="h-full rounded-full bg-primary-solid transition-[width] duration-700" style={{ width: `${percent}%` }} />
    </div>
  );
}

function TalkBlock({ level }: { level: Level }) {
  return (
    <section className="order-1 bg-tint-blue rounded-3xl p-5 lg:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-[28px] leading-tight">Поговорим на английском?</h2>
          <p className="text-on-blue mt-1 lg:mt-2">12 минут с Zhan, уровень {level}</p>
        </div>
        <Zhan className="w-12 lg:w-14" />
      </div>
      <Link href="/ai-tutor" className="btn-violet w-full lg:w-auto min-h-[54px] mt-5 lg:mt-6">Начать разговор</Link>
    </section>
  );
}

/** Следующий урок и сколько уроков уровня уже пройдено. */
function LessonBlock({ level }: { level: Level }) {
  const { completed, loading } = useLessonProgress();
  // Тексты уроков весят около 480 КБ, поэтому грузим их отдельно от главной.
  const [lessons, setLessons] = useState<Lesson[] | null>(null);

  useEffect(() => {
    let active = true;
    import("@/lib/lessons-data")
      .then((module) => { if (active) setLessons(module.LESSONS); })
      .catch((error) => console.error("[dashboard] lessons:", error));
    return () => { active = false; };
  }, []);

  if (!lessons || loading) return <div className="bg-card rounded-3xl h-[148px] animate-pulse" />;

  const lesson = nextLesson(lessons, completed, level);
  if (!lesson) {
    return (
      <Link href="/modules" className="flex items-center justify-between gap-4 bg-card rounded-3xl p-5">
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
    <Link href={`/lessons?open=${lesson.id}`} className="block bg-card rounded-3xl p-5 lg:px-6">
      <span className="flex items-center justify-between gap-4">
        <span className="min-w-0">
          <span className="block text-sm text-muted-foreground">
            {Object.keys(completed).length > 0 ? "Продолжить урок" : "Начать урок"}
          </span>
          <span className="block text-xl font-semibold mt-1">{lesson.title}</span>
          <span className="block text-sm text-muted-foreground mt-1">{lesson.level}, {lesson.duration}</span>
        </span>
        <ArrowRight className="w-6 h-6" />
      </span>
      <span className="flex items-center gap-3 mt-4">
        <Progress value={done / sameLevel.length} label={`Уроки уровня ${lesson.level}`} className="flex-1" />
        <span className="text-sm text-muted-foreground">{done} из {sameLevel.length}</span>
      </span>
    </Link>
  );
}

function Week({ activeDays }: { activeDays: boolean[] }) {
  const today = (new Date().getDay() + 6) % 7;
  return (
    <section aria-label="Эта неделя">
      <h2 className="hidden lg:block text-xl mb-4">Эта неделя</h2>
      <ul className="grid grid-cols-7">
        {WEEK.map(([short, full], i) => {
          const done = activeDays[i];
          const isToday = i === today;
          const circle = isToday ? "border-2 border-primary-solid text-primary"
            : done ? "bg-primary-solid text-white" : "bg-card";
          return (
            <li key={short} className="flex flex-col items-center gap-2 text-sm">
              <span aria-hidden className={`w-9 h-9 lg:w-11 lg:h-11 rounded-full grid place-items-center ${circle}`}>
                {done ? <Check className="w-4 h-4" strokeWidth={2.5} />
                  : isToday && <span className="w-2 h-2 rounded-full bg-primary-solid" />}
              </span>
              <span aria-hidden className={isToday ? "text-primary font-medium" : done ? "" : "text-muted-foreground"}>{short}</span>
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
    <section className="bg-card rounded-3xl p-5 lg:px-6">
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
