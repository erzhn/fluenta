"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen, Check, ChevronRight, Flame, Globe, Loader2, LogOut, Mail, Moon, Sun, Target, Trophy, User, Zap,
} from "lucide-react";
import { textTone } from "@/lib/utils"
import { PageHero } from "@/components/ui/PageHero";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";
import { useProfile } from "@/components/ProfileProvider";
import { useTheme } from "next-themes";
import { useHydrated } from "@/hooks/useHydrated";
import { supabase } from "@/lib/supabase";
import { completedLessonIds } from "@/lib/activity";
import { getLevelFromXP } from "@/lib/gamification";
import { GOALS, normalizeGoal } from "@/lib/goals";
import { LEVELS, LEVEL_COLORS, LEVEL_LABELS, toLevel } from "@/lib/levels";
import type { Profile } from "@/types";

const DAILY_GOALS = [10, 15, 20, 30, 45, 60];
const NATIVE_LANGUAGES = ["Русский", "Казахский", "Украинский", "Узбекский", "Кыргызский"];

const CARD = "bg-card border border-border rounded-2xl p-5";
const OPTION = "bg-background text-muted-foreground border border-border hover:border-primary/40 hover:text-foreground";
const INPUT = "w-full bg-background border border-border rounded-xl pl-10 pr-4 py-2.5 text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors";

export default function ProfilePage() {
  const { profile, profileLoaded, refresh } = useProfile();

  if (!profileLoaded) return <Spinner />;
  if (!profile) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <p className="text-foreground font-semibold mb-2">Не удалось загрузить профиль</p>
        <button onClick={() => void refresh()} className="text-primary text-sm hover:underline">Попробовать ещё раз</button>
      </div>
    );
  }
  return <ProfileForm key={profile.user_id} profile={profile} />;
}

function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const { userId, email, save } = useProfile();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [cefrLevel, setCefrLevel] = useState(toLevel(profile.cefr_level));
  const [dailyGoal, setDailyGoal] = useState(profile.daily_goal_minutes);
  const [learningGoal, setLearningGoal] = useState(normalizeGoal(profile.learning_goal));
  const [nativeLang, setNativeLang] = useState(profile.native_language || NATIVE_LANGUAGES[0]);
  const [saving, setSaving] = useState(false);
  const [lessonsDone, setLessonsDone] = useState<number | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    completedLessonIds(userId)
      .then((ids) => { if (active) setLessonsDone(ids.size); })
      .catch((error) => console.error("[profile]", error));
    return () => { active = false; };
  }, [userId]);

  async function handleSave() {
    setSaving(true);
    const ok = await save({
      full_name: fullName.trim(),
      cefr_level: cefrLevel,
      daily_goal_minutes: dailyGoal,
      learning_goal: learningGoal,
      native_language: nativeLang,
    });
    setSaving(false);
    toast(ok ? "Изменения сохранены" : "Не удалось сохранить. Попробуй ещё раз.", ok ? "success" : "error");
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/auth/login");
  }

  const levelInfo = getLevelFromXP(profile.xp);
  const name = fullName.trim() || email.split("@")[0] || "Пользователь";
  const initials = name.split(/\s+/).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const languages = NATIVE_LANGUAGES.includes(nativeLang) ? NATIVE_LANGUAGES : [nativeLang, ...NATIVE_LANGUAGES];

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-8">
      <PageHero title="Профиль" icon={User} accent="#6366f1" motif="sparkle"
        subtitle="Аккаунт, уровень, цели и оформление" />

      <section className={CARD}>
        <div className="flex items-center gap-4 mb-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] flex items-center justify-center text-white text-2xl font-bold shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-foreground truncate">{name}</h2>
            <p className="text-muted-foreground text-sm">
              <span className="font-bold" style={{ color: textTone(LEVEL_COLORS[cefrLevel]) }}>{cefrLevel}</span> · {LEVEL_LABELS[cefrLevel]}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Zap, label: "Всего XP", value: profile.xp.toLocaleString("ru-RU"), color: "#6366F1" },
            { icon: Flame, label: "Дней подряд", value: profile.streak, color: "#F59E0B" },
            { icon: BookOpen, label: "Уроков пройдено", value: lessonsDone ?? "…", color: "#10B981" },
          ].map((s) => (
            <div key={s.label} className="bg-background rounded-xl p-3 text-center">
              <s.icon className="w-4 h-4 mx-auto mb-1" style={{ color: s.color }} />
              <div className="font-bold text-foreground text-sm">{s.value}</div>
              <div className="text-muted-foreground text-[11px] mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
            <span>Уровень {levelInfo.level} · {levelInfo.name}</span>
            <span>{levelInfo.current.toLocaleString("ru-RU")} / {levelInfo.next.toLocaleString("ru-RU")} XP</span>
          </div>
          <div className="h-2 bg-background rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] rounded-full transition-all" style={{ width: `${levelInfo.progress}%` }} />
          </div>
        </div>
      </section>

      <section className={`${CARD} space-y-4`}>
        <h2 className="font-semibold text-foreground">Личные данные</h2>
        <div>
          <label htmlFor="full-name" className="block text-xs font-medium text-muted-foreground mb-1.5">Имя</label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input id="full-name" autoComplete="name" value={fullName} maxLength={80}
              onChange={(e) => setFullName(e.target.value)} placeholder="Твоё имя" className={INPUT} />
          </div>
        </div>
        <div>
          <label htmlFor="native-language" className="block text-xs font-medium text-muted-foreground mb-1.5">Родной язык</label>
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <select id="native-language" value={nativeLang} onChange={(e) => setNativeLang(e.target.value)} className={INPUT}>
              {languages.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1.5">Email для входа</p>
          <p className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-background text-muted-foreground text-sm break-all">
            <Mail className="w-4 h-4 shrink-0" />{email || "Не указан"}
          </p>
        </div>
      </section>

      <section className={CARD}>
        <h2 className="font-semibold text-foreground mb-3">Уровень английского</h2>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-3">
          {LEVELS.map((l) => (
            <button key={l} onClick={() => setCefrLevel(l)} aria-pressed={cefrLevel === l}
              className={`py-2.5 rounded-xl text-sm font-semibold transition-all ${cefrLevel === l ? "border" : OPTION}`}
              style={cefrLevel === l
                ? { backgroundColor: `${LEVEL_COLORS[l]}20`, borderColor: `${LEVEL_COLORS[l]}80`, color: textTone(LEVEL_COLORS[l]) }
                : undefined}>
              {l}
              <span className="block text-[10px] font-normal mt-0.5 opacity-80">{LEVEL_LABELS[l]}</span>
            </button>
          ))}
        </div>
        <Link href="/level-test"
          className="flex items-center justify-between px-4 py-3 bg-background border border-border hover:border-primary/50 rounded-xl transition-all group">
          <span>
            <span className="block text-foreground text-sm font-medium">Пройти тест на уровень</span>
            <span className="block text-muted-foreground text-xs mt-0.5">20 вопросов, около 5 минут</span>
          </span>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
        </Link>
      </section>

      <section className={CARD}>
        <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2">
          <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />Ежедневная цель
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {DAILY_GOALS.map((mins) => (
            <button key={mins} onClick={() => setDailyGoal(mins)} aria-pressed={dailyGoal === mins}
              className={`py-3 rounded-xl text-sm font-semibold transition-all ${
                dailyGoal === mins ? "bg-primary/15 text-primary border border-primary/50" : OPTION
              }`}>
              {mins} мин
            </button>
          ))}
        </div>
      </section>

      <section className={CARD}>
        <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />Цель обучения
        </h2>
        <div className="space-y-2">
          {GOALS.map((goal) => (
            <button key={goal.id} onClick={() => setLearningGoal(goal.id)} aria-pressed={learningGoal === goal.id}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all text-left ${
                learningGoal === goal.id ? "bg-primary/15 text-foreground border border-primary/50" : OPTION
              }`}>
              {goal.label}
              {learningGoal === goal.id && <Check className="w-4 h-4 text-primary shrink-0" />}
            </button>
          ))}
        </div>
      </section>

      <button onClick={handleSave} disabled={saving}
        className="w-full h-12 flex items-center justify-center bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white font-semibold rounded-xl transition-opacity hover:opacity-90 disabled:opacity-60">
        {saving ? <Loader2 className="w-5 h-5 animate-spin" aria-label="Сохраняем" /> : "Сохранить изменения"}
      </button>

      <ThemeSwitch />

      <button onClick={handleLogout}
        className="w-full h-11 flex items-center justify-center gap-2 border border-destructive/30 text-destructive hover:bg-destructive/10 text-sm font-medium rounded-xl transition-colors">
        <LogOut className="w-4 h-4" />Выйти из аккаунта
      </button>
    </div>
  );
}

function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const hydrated = useHydrated();
  return (
    <section className={CARD}>
      <h2 className="font-semibold text-foreground mb-3">Тема оформления</h2>
      <div className="grid grid-cols-2 gap-2">
        {([["light", "Светлая", Sun], ["dark", "Тёмная", Moon]] as const).map(([id, label, Icon]) => {
          const active = hydrated && theme === id;
          return (
            <button key={id} onClick={() => setTheme(id)} aria-pressed={active}
              className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all ${
                active ? "bg-primary/15 text-primary border border-primary/50" : OPTION
              }`}>
              <Icon className="w-4 h-4" />{label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
