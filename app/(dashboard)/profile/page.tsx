"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2 } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";
import { useProfile } from "@/components/ProfileProvider";
import { useTheme } from "next-themes";
import { useHydrated } from "@/hooks/useHydrated";
import { supabase } from "@/lib/supabase";
import { GOALS, normalizeGoal } from "@/lib/goals";
import { LEVELS, LEVEL_LABELS, toLevel } from "@/lib/levels";
import { count, MINUTES } from "@/lib/plural";
import type { Profile } from "@/types";

const DAILY_GOALS = [10, 15, 20, 30, 45, 60];
const NATIVE_LANGUAGES = ["Русский", "Казахский", "Украинский", "Узбекский", "Кыргызский"];

const LABEL = "block text-sm text-muted-foreground mb-2";
const INPUT = "w-full h-12 bg-card rounded-2xl px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-primary";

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
  const { email, save } = useProfile();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [cefrLevel, setCefrLevel] = useState(toLevel(profile.cefr_level));
  const [dailyGoal, setDailyGoal] = useState(profile.daily_goal_minutes);
  const [learningGoal, setLearningGoal] = useState(normalizeGoal(profile.learning_goal));
  const [nativeLang, setNativeLang] = useState(profile.native_language || NATIVE_LANGUAGES[0]);
  const [saving, setSaving] = useState(false);

  const [nameError, setNameError] = useState("");

  const values = {
    full_name: fullName.trim(),
    cefr_level: cefrLevel,
    daily_goal_minutes: dailyGoal,
    learning_goal: learningGoal,
    native_language: nativeLang,
  };
  const changed = fullName.trim() !== (profile.full_name ?? "")
    || cefrLevel !== toLevel(profile.cefr_level)
    || dailyGoal !== profile.daily_goal_minutes
    || learningGoal !== normalizeGoal(profile.learning_goal)
    || nativeLang !== (profile.native_language || NATIVE_LANGUAGES[0]);
  // Имя, которое уже есть, нельзя стереть.
  const nameMissing = !values.full_name && Boolean(profile.full_name);

  async function persist() {
    const ok = await save(values);
    toast(ok ? "Изменения сохранены" : "Не удалось сохранить. Попробуй ещё раз.", ok ? "success" : "error");
  }

  async function handleSave() {
    if (nameMissing) {
      setNameError("Имя не может быть пустым.");
      document.getElementById("full-name")?.focus();
      return;
    }
    setSaving(true);
    await persist();
    setSaving(false);
  }

  // При уходе со страницы предлагаем сохранить то, что поменяли.
  const unsaved = useRef<(() => void) | null>(null);
  useEffect(() => { unsaved.current = changed && !nameMissing ? () => void persist() : null; });
  useEffect(() => () => {
    if (unsaved.current) toast("Изменения в профиле не сохранены", "info", { label: "Сохранить", onClick: unsaved.current });
  }, []);
  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  async function handleLogout() {
    unsaved.current = null;
    await supabase.auth.signOut();
    router.replace("/auth/login");
  }

  const name = fullName.trim() || email.split("@")[0] || "Пользователь";
  const initials = name.split(/\s+/).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  // Мастер первого запуска мог сохранить цель, которой нет в списке.
  const dailyGoals = DAILY_GOALS.includes(profile.daily_goal_minutes) ? DAILY_GOALS : [...DAILY_GOALS, profile.daily_goal_minutes].sort((a, b) => a - b);
  const languages = NATIVE_LANGUAGES.includes(nativeLang) ? NATIVE_LANGUAGES : [nativeLang, ...NATIVE_LANGUAGES];

  return (
    <div className="max-w-md mx-auto pb-8">
      <PageHero title="Профиль" />

      <div className="flex items-center gap-4 mb-7">
        <span aria-hidden className="w-16 h-16 shrink-0 rounded-full bg-card flex items-center justify-center text-xl font-semibold">{initials}</span>
        <div className="min-w-0">
          <p className="text-xl font-semibold break-words">{name}</p>
          <p className="text-muted-foreground text-sm break-all">{email}</p>
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void handleSave(); }} className="space-y-5">
        <div>
          <label htmlFor="full-name" className={LABEL}>Имя</label>
          <input id="full-name" autoComplete="name" value={fullName} maxLength={80}
            onChange={(e) => { setFullName(e.target.value); setNameError(""); }} placeholder="Твоё имя" className={INPUT}
            aria-invalid={Boolean(nameError)} aria-describedby={nameError ? "full-name-error" : undefined} />
          {nameError && <p id="full-name-error" role="alert" className="mt-2 text-sm text-destructive">{nameError}</p>}
        </div>
        <Select id="native-language" label="Родной язык" value={nativeLang} onChange={setNativeLang}
          options={languages.map((l) => [l, l])} />
        <Select id="level" label="Уровень английского" value={cefrLevel} onChange={(v) => setCefrLevel(toLevel(v))}
          options={LEVELS.map((l) => [l, `${l}, ${LEVEL_LABELS[l].toLowerCase()}`])}
          action={<Link href="/level-test" className="inline-flex items-center text-sm font-medium text-primary">Пройти тест на уровень</Link>} />
        <Select id="daily-goal" label="Ежедневная цель" value={String(dailyGoal)} onChange={(v) => setDailyGoal(Number(v))}
          options={dailyGoals.map((m) => [String(m), `${count(m, MINUTES)} в день`])} />
        <Select id="goal" label="Цель обучения" value={learningGoal} onChange={(v) => setLearningGoal(normalizeGoal(v))}
          options={GOALS.map((g) => [g.id, g.label])} />
        <ThemeSwitch />

        <button type="submit" disabled={saving} className="btn-violet w-full !mt-7">
          {saving ? <Loader2 className="w-5 h-5 animate-spin" aria-label="Сохраняем" /> : "Сохранить изменения"}
        </button>
      </form>

      <button onClick={handleLogout} className="w-full mt-3 rounded-xl font-medium text-destructive hover:bg-tint-coral transition-colors">Выйти</button>
    </div>
  );
}

function Select({ id, label, value, options, action, onChange }: {
  id: string;
  label: string;
  value: string;
  options: [value: string, label: string][];
  action?: ReactNode;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className={LABEL}>{label}</label>{action}
      </div>
      <div className="relative">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${INPUT} appearance-none pr-12`}>
          {options.map(([optionValue, text]) => <option key={optionValue} value={optionValue}>{text}</option>)}
        </select>
        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
      </div>
    </div>
  );
}

function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const hydrated = useHydrated();
  return (
    <div role="group" aria-label="Тема оформления">
      <p className={LABEL}>Тема оформления</p>
      <div className="grid grid-cols-2 bg-card rounded-2xl p-1">
        {([["light", "Светлая"], ["dark", "Тёмная"]] as const).map(([id, label]) => {
          const active = hydrated && theme === id;
          return (
            <button key={id} type="button" onClick={() => setTheme(id)} aria-pressed={active}
              className={`rounded-xl font-medium transition-colors ${active ? "bg-background" : "text-muted-foreground hover:text-foreground"}`}>
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
