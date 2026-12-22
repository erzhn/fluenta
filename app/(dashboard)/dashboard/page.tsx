"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles, ArrowRight, Play, Mic, Layers, Award,
  Flame, Trophy, Star, Loader2, Bot, Target,
} from "lucide-react";
import { useAIGenerate } from '@/hooks/useAIGenerate';
import { useDueWords } from "@/hooks/useDueWords";
import { useProfile } from "@/components/ProfileProvider";
import { Spinner } from "@/components/ui/Spinner";
import { WordOfDay } from "@/components/WordOfDay";
import { loadActivity } from "@/lib/activity";
import { postJSON } from "@/lib/api-client";
import { localDate } from "@/lib/date";
import { getLevelFromXP } from "@/lib/gamification";
import { toLevel } from "@/lib/levels";
import { count, WORDS } from "@/lib/plural";
import { weekDates } from "@/lib/streak";

const WEEK_LABELS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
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

function greeting(hour: number): string {
  if (hour < 5) return "Доброй ночи";
  if (hour < 12) return "Доброе утро";
  if (hour < 17) return "Добрый день";
  return "Добрый вечер";
}

export default function DashboardPage() {
  const { profileLoaded } = useProfile();
  return profileLoaded ? <Dashboard /> : <Spinner />;
}

function Dashboard() {
  const { userId, profile, email } = useProfile();
  const vocabDue = useDueWords();
  const level = toLevel(profile?.cefr_level);
  const [todayMinutes, setTodayMinutes] = useState(0);
  const [activeDays, setActiveDays] = useState<boolean[]>(() => WEEK_LABELS.map(() => false));
  const { generate, loading: tipLoading } = useAIGenerate();
  const [dailyTip, setDailyTip] = useState<Tip | null>(readTodaysTip);

  async function loadTip() {
    const tip = await generate<Tip>("daily_tip", "learning English", level);
    if (!tip) return;
    setDailyTip(tip);
    localStorage.setItem(TIP_KEY, JSON.stringify({ date: localDate(), tip }));
  }

  // Совет обновляется сам один раз в день, дальше берётся сохранённый.
  useEffect(() => {
    if (readTodaysTip()) return;
    let active = true;
    postJSON<Tip>("/api/ai/generate", { type: "daily_tip", context: "learning English", level })
      .then((tip) => {
        localStorage.setItem(TIP_KEY, JSON.stringify({ date: localDate(), tip }));
        if (active) setDailyTip(tip);
      })
      .catch((error) => console.warn("[dashboard] tip:", error.message));
    return () => { active = false; };
  }, [level]);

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

  const levelInfo = getLevelFromXP(profile?.xp ?? 0);
  const firstName = profile?.full_name?.split(" ")[0] || email.split("@")[0];

  const now = new Date();
  const todayIdx = (now.getDay() + 6) % 7;
  const dateLabel = `${WEEK_LABELS[todayIdx]} · ${now.toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}`;

  const goalMinutes = profile?.daily_goal_minutes || 20;
  const ringPct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));
  const minutesLeft = Math.max(0, goalMinutes - todayMinutes);

  const xp = profile?.xp ?? 0;
  const streak = profile?.streak ?? 0;
  const badges = [
    { earned: xp > 0,       cls: "b1", Icon: Star,   label: "Первые шаги" },
    { earned: streak >= 3,  cls: "b2", Icon: Flame,  label: "Стрик 3 дня" },
    { earned: xp >= 500,    cls: "b3", Icon: Trophy, label: "500 XP" },
  ];
  const badgesLeft = badges.filter((b) => !b.earned).length;

  return (
    <div className="quest">
      <div className="q-inner space-y-1">

        {/* ── Hero ── */}
        <section className="q-hero anim-up">
          <div>
            <span className="q-eyebrow">{dateLabel}</span>
            <h1 className="q-display">
              {firstName ? <>{greeting(now.getHours())}, {firstName}!<br /><span>Готов к маленькой победе?</span></>
                         : <>Добро пожаловать<br /><span>в Fluenta.</span></>}
            </h1>
            <p>Сегодня достаточно {goalMinutes} минут, чтобы стать увереннее в английском.</p>
          </div>
          <div className="q-orbit">
            <span className="q-planet"><Sparkles className="w-6 h-6" strokeWidth={2} /></span>
            <div className="q-orbit-ring" style={{ position: "absolute", inset: 0 }}>
              <span className="q-dot q-dot-1" />
              <span className="q-dot q-dot-2" />
            </div>
          </div>
        </section>

        {/* ── Фокус дня + Цель ── */}
        <section className="q-focus-grid anim-up delay-1">
          <article className="q-card q-focus">
            <div className="flex items-center justify-between text-xs q-muted">
              <span className="q-pill"><Sparkles className="w-3 h-3" /> Фокус дня</span>
              <span>~12 мин</span>
            </div>
            <h2 className="q-display">Разговор<br />с Zhan AI</h2>
            <p>Живая практика с AI-репетитором · {level}</p>
            <div className="flex items-end justify-between mt-7">
              <div className="q-teacher">
                <span>Z</span>
                <small className="q-muted">с Zhan AI</small>
              </div>
              <Link href="/ai-tutor" className="q-btn-primary">
                Начать <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </article>

          <article className="q-card q-daily">
            <span className="q-eyebrow">Твоя цель на сегодня</span>
            <h3 className="q-display">{todayMinutes} <small>/ {goalMinutes} минут</small></h3>
            <p className="q-muted text-sm">
              {ringPct >= 100 ? "Цель на сегодня выполнена!" : `Осталось ${minutesLeft} мин`}
            </p>
            <div className="q-ring" style={{
              background: `radial-gradient(closest-side, #191a30 76%, transparent 77%), conic-gradient(var(--q-violet) ${ringPct}%, #363756 0)`,
            }}>
              <strong className="q-display">{ringPct}%</strong>
              <span>выполнено</span>
            </div>
            <div className="q-days">
              {WEEK_LABELS.map((d, i) => (
                <span key={d} className={i === todayIdx ? "today" : activeDays[i] ? "done" : ""}>{d}</span>
              ))}
            </div>
          </article>
        </section>

        {/* ── Продолжить путь ── */}
        <div className="q-section-head anim-up delay-1">
          <div>
            <span className="q-eyebrow">Твоя траектория</span>
            <h2 className="q-display">Продолжить путь</h2>
          </div>
          <Link href="/my-plan" className="q-link">Весь план <ArrowRight className="w-3.5 h-3.5" /></Link>
        </div>
        <Link href="/lessons" className="block">
          <article className="q-card q-path q-hoverable">
            <div className="q-path-icon"><Layers className="w-6 h-6" strokeWidth={1.75} /></div>
            <div className="q-path-info">
              <span className="q-eyebrow">
                Уровень {levelInfo.level} · {level}
              </span>
              <h3 className="q-display">{levelInfo.name}</h3>
              <p className="q-muted text-[13px]">
                {`${levelInfo.current.toLocaleString("ru-RU")} / ${levelInfo.next.toLocaleString("ru-RU")} XP до следующего уровня`}
              </p>
              <div className="q-bar"><i style={{ width: `${levelInfo.progress}%` }} /></div>
            </div>
            <span className="q-play"><Play className="w-4 h-4 fill-current" strokeWidth={0} /></span>
          </article>
        </Link>

        {/* ── Быстрая практика ── */}
        <div className="q-section-head anim-up delay-2">
          <div>
            <span className="q-eyebrow">Быстрая практика</span>
            <h2 className="q-display">Прокачай навык</h2>
          </div>
          <Link href="/grammar" className="q-link">Грамматика <ArrowRight className="w-3.5 h-3.5" /></Link>
        </div>
        <section className="q-skill-grid anim-up delay-2">
          <Link href="/pronunciation" className="q-card q-skill q-hoverable mint">
            <span className="q-skill-icon"><Mic className="w-5 h-5" strokeWidth={1.75} /></span>
            <span className="q-eyebrow">Произношение</span>
            <h3 className="q-display">Скажи правильно</h3>
            <p>Короткие фразы с мгновенной обратной связью</p>
            <span className="q-skill-cta">Попробовать <ArrowRight className="w-3.5 h-3.5" /></span>
          </Link>

          <Link href="/vocabulary" className="q-card q-skill q-hoverable lilac">
            <span className="q-skill-icon"><Layers className="w-5 h-5" strokeWidth={1.75} /></span>
            <span className="q-eyebrow">Словарь · SRS</span>
            <h3 className="q-display">{vocabDue > 0 ? `На повторение: ${count(vocabDue, WORDS)}` : "Словарь на повторение"}</h3>
            <p>Закрепи слова интервальным повторением</p>
            <span className="q-skill-cta">Повторить <ArrowRight className="w-3.5 h-3.5" /></span>
          </Link>

          <article className="q-card q-skill" style={{ minHeight: 200 }}>
            <div className="flex items-start justify-between mb-4">
              <div>
                <span className="q-eyebrow">Твой прогресс</span>
                <h3 className="q-display" style={{ marginTop: 4 }}>Коллекция</h3>
              </div>
              <Link href="/achievements" className="q-link" aria-label="Все достижения">
                <Award className="w-4 h-4" />
              </Link>
            </div>
            <div className="q-badges">
              {badges.map((b) => (
                <span key={b.cls} className={`q-badge ${b.earned ? b.cls : "locked"}`} title={b.label} role="img" aria-label={`${b.label}: ${b.earned ? "получено" : "ещё не получено"}`}>
                  {b.earned ? <b.Icon className="w-5 h-5" strokeWidth={1.75} /> : <Target className="w-4 h-4" />}
                </span>
              ))}
            </div>
            <p className="q-muted text-[11px]" style={{ marginTop: 18 }}>
              {badgesLeft > 0 ? `Осталось собрать: ${badgesLeft}` : "Первые награды собраны"}
            </p>
          </article>
        </section>

        {/* ── Слово дня ── */}
        <div className="q-section-head anim-up delay-3">
          <div>
            <span className="q-eyebrow">Новое слово</span>
            <h2 className="q-display">Слово дня</h2>
          </div>
        </div>
        <div className="anim-up delay-3"><WordOfDay /></div>

        {/* ── AI совет дня ── */}
        <article className="q-card anim-up delay-3" style={{ padding: 22, marginTop: 18 }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold flex items-center gap-2">
              <Bot className="w-4 h-4" style={{ color: "var(--q-lav)" }} strokeWidth={1.75} /> AI совет дня
            </p>
            <button onClick={() => void loadTip()} disabled={tipLoading}
              className="q-btn-primary" style={{ padding: "8px 14px", fontSize: 12 }}>
              {tipLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {tipLoading ? 'Думаю...' : dailyTip ? 'Другой совет' : 'Получить совет'}
            </button>
          </div>
          {dailyTip ? (
            <div>
              <p className="text-sm" style={{ color: "#dcdcf0" }}>{dailyTip.tip}</p>
              {dailyTip.example && (
                <p className="text-xs q-muted italic mt-2" style={{ borderLeft: "2px solid var(--q-violet)", paddingLeft: 12 }}>
                  {dailyTip.example}
                </p>
              )}
            </div>
          ) : <p className="text-sm q-muted">Короткий совет под твой уровень.</p>}
        </article>

      </div>
    </div>
  );
}
