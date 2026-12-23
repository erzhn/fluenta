-- ============================================================
-- FLUENTA — единственная схема базы
-- Вставь файл целиком в Supabase SQL Editor и нажми Run.
-- Подходит и для новой, и для уже работающей базы: данные не удаляются,
-- запускать можно повторно.
-- ============================================================

-- ── PROFILES ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid REFERENCES auth.users NOT NULL UNIQUE,
  full_name     text NOT NULL DEFAULT '',
  username      text UNIQUE,
  email         text,
  avatar_url    text,

  -- Language settings
  native_language  text DEFAULT 'Русский',
  target_language  text DEFAULT 'English',
  cefr_level       text NOT NULL DEFAULT 'A1'
                     CHECK (cefr_level IN ('A1','A2','B1','B2','C1','C2')),

  -- Gamification
  xp              integer NOT NULL DEFAULT 0,
  level           integer NOT NULL DEFAULT 1,
  streak          integer NOT NULL DEFAULT 0,
  longest_streak  integer NOT NULL DEFAULT 0,
  total_lessons   integer NOT NULL DEFAULT 0,
  total_vocab     integer NOT NULL DEFAULT 0,
  last_active     date,

  -- Settings
  daily_goal_minutes    integer NOT NULL DEFAULT 20,
  learning_goal         text DEFAULT 'general',
  notifications_enabled boolean NOT NULL DEFAULT true,
  onboarding_completed  boolean NOT NULL DEFAULT false,

  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Для баз, созданных раньше: первый день должен начинать стрик.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ALTER COLUMN last_active DROP DEFAULT;
ALTER TABLE profiles ALTER COLUMN learning_goal SET DEFAULT 'general';

-- ── LESSONS PROGRESS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lessons_progress (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid REFERENCES auth.users NOT NULL,
  lesson_id    text NOT NULL,
  completed    boolean NOT NULL DEFAULT false,
  score        integer NOT NULL DEFAULT 0,
  max_score    integer NOT NULL DEFAULT 100,
  time_spent_seconds integer DEFAULT 0,
  attempts     integer NOT NULL DEFAULT 1,
  completed_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);

-- ── VOCABULARY ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vocabulary (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid REFERENCES auth.users NOT NULL,
  word           text NOT NULL,
  translation    text NOT NULL DEFAULT '',
  context        text,
  phonetic       text,
  part_of_speech text,
  example_sentence text,
  difficulty     integer NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 5),

  -- SM-2 SRS fields
  interval       integer NOT NULL DEFAULT 1,
  ease_factor    float   NOT NULL DEFAULT 2.5,
  repetitions    integer NOT NULL DEFAULT 0,
  next_review    timestamptz NOT NULL DEFAULT now(),
  last_reviewed  timestamptz,

  created_at     timestamptz NOT NULL DEFAULT now()
);

-- ── AI CONVERSATIONS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ai_conversations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid REFERENCES auth.users NOT NULL,
  title      text NOT NULL DEFAULT 'Новый чат',
  messages   jsonb NOT NULL DEFAULT '[]',
  mode       text NOT NULL DEFAULT 'conversation'
               CHECK (mode IN ('conversation','grammar','vocabulary','writing','exams','business')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ── PRONUNCIATION SCORES ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS pronunciation_scores (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid REFERENCES auth.users NOT NULL,
  exercise_type text NOT NULL,
  target        text NOT NULL,
  user_attempt  text,
  score         integer NOT NULL CHECK (score BETWEEN 0 AND 100),
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ── DAILY ACTIVITY ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS daily_activity (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid REFERENCES auth.users NOT NULL,
  date               date NOT NULL DEFAULT current_date,
  minutes_studied    integer NOT NULL DEFAULT 0,
  xp_earned         integer NOT NULL DEFAULT 0,
  lessons_completed  integer NOT NULL DEFAULT 0,
  vocab_reviewed     integer NOT NULL DEFAULT 0,
  UNIQUE(user_id, date)
);

-- ── AI USAGE (лимит запросов к AI) ───────────────────────────
CREATE TABLE IF NOT EXISTS ai_usage (
  user_id       uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  minute_start  timestamptz NOT NULL DEFAULT now(),
  minute_count  integer NOT NULL DEFAULT 0,
  day           date NOT NULL DEFAULT current_date,
  day_count     integer NOT NULL DEFAULT 0
);

-- ── ROW LEVEL SECURITY ───────────────────────────────────────
ALTER TABLE profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons_progress   ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary         ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE pronunciation_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_activity     ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage           ENABLE ROW LEVEL SECURITY; -- политик нет: доступ только через функцию

-- ── RLS POLICIES ─────────────────────────────────────────────
-- profiles: own row via user_id
DROP POLICY IF EXISTS "Users own their profile" ON profiles;
CREATE POLICY "Users own their profile"
  ON profiles FOR ALL
  USING (auth.uid() = user_id);

-- lessons_progress
DROP POLICY IF EXISTS "Users own their progress" ON lessons_progress;
CREATE POLICY "Users own their progress"
  ON lessons_progress FOR ALL
  USING (auth.uid() = user_id);

-- vocabulary
DROP POLICY IF EXISTS "Users own their vocabulary" ON vocabulary;
CREATE POLICY "Users own their vocabulary"
  ON vocabulary FOR ALL
  USING (auth.uid() = user_id);

-- ai_conversations
DROP POLICY IF EXISTS "Users own their conversations" ON ai_conversations;
CREATE POLICY "Users own their conversations"
  ON ai_conversations FOR ALL
  USING (auth.uid() = user_id);

-- pronunciation_scores
DROP POLICY IF EXISTS "Users own their pronunciation scores" ON pronunciation_scores;
CREATE POLICY "Users own their pronunciation scores"
  ON pronunciation_scores FOR ALL
  USING (auth.uid() = user_id);

-- daily_activity
DROP POLICY IF EXISTS "Users own their daily activity" ON daily_activity;
CREATE POLICY "Users own their daily activity"
  ON daily_activity FOR ALL
  USING (auth.uid() = user_id);

-- ── PERFORMANCE INDEXES ──────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_profiles_user_id
  ON profiles(user_id);

CREATE INDEX IF NOT EXISTS idx_lessons_progress_user
  ON lessons_progress(user_id);

CREATE INDEX IF NOT EXISTS idx_lessons_progress_completed
  ON lessons_progress(user_id, completed_at DESC)
  WHERE completed = true;

CREATE INDEX IF NOT EXISTS idx_vocabulary_user_review
  ON vocabulary(user_id, next_review);

-- Если в таблице уже есть повторы слов, сначала запусти scripts/unique-words.sql.
CREATE UNIQUE INDEX IF NOT EXISTS idx_vocabulary_user_word
  ON vocabulary (user_id, lower(btrim(word)));

CREATE INDEX IF NOT EXISTS idx_vocabulary_mastered
  ON vocabulary(user_id, interval);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_user
  ON ai_conversations(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_daily_activity_user_date
  ON daily_activity(user_id, date DESC);

CREATE INDEX IF NOT EXISTS idx_pronunciation_scores_user
  ON pronunciation_scores(user_id, created_at DESC);

-- ── AUTO-UPDATE updated_at ───────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE TRIGGER set_conversations_updated_at
  BEFORE UPDATE ON ai_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── AUTO-CREATE PROFILE ON SIGNUP ────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    new.email
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── НАЧИСЛЕНИЕ XP ────────────────────────────────────────────
-- Старая функция принимала чужой user_id и не проверяла владельца.
DROP FUNCTION IF EXISTS public.upsert_daily_activity(uuid, integer, integer, integer, integer);

-- Единственный способ изменить XP и стрик. Всё считается в одной транзакции,
-- поэтому параллельные начисления не затирают друг друга.
-- p_date — локальная дата пользователя.
CREATE OR REPLACE FUNCTION public.award_xp(p_amount integer, p_minutes integer, p_date date)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid      uuid := auth.uid();
  v_profile  public.profiles%ROWTYPE;
  v_earned   integer;
  v_new_day  boolean;
  v_streak   integer;
  v_gain     integer;
  v_minutes  integer := LEAST(GREATEST(COALESCE(p_minutes, 0), 0), 60);
  c_daily_cap    CONSTANT integer := 500;
  c_streak_bonus CONSTANT integer := 10;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '28000';
  END IF;
  -- Часовые пояса дают расхождение с датой сервера не больше суток.
  IF p_date IS NULL OR abs(p_date - current_date) > 1 THEN
    RAISE EXCEPTION 'Invalid date' USING ERRCODE = '22007';
  END IF;

  INSERT INTO public.profiles (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO v_profile FROM public.profiles WHERE user_id = v_uid FOR UPDATE;

  v_new_day := v_profile.streak = 0 OR v_profile.last_active IS NULL OR p_date > v_profile.last_active;
  v_streak := CASE
    WHEN NOT v_new_day THEN v_profile.streak
    WHEN v_profile.last_active = p_date - 1 THEN v_profile.streak + 1
    ELSE 1
  END;

  SELECT xp_earned INTO v_earned FROM public.daily_activity WHERE user_id = v_uid AND date = p_date;
  v_gain := LEAST(GREATEST(COALESCE(p_amount, 0), 0), 200, GREATEST(c_daily_cap - COALESCE(v_earned, 0), 0));
  IF v_new_day THEN v_gain := v_gain + c_streak_bonus; END IF;

  UPDATE public.profiles SET
    xp             = xp + v_gain,
    streak         = v_streak,
    longest_streak = GREATEST(longest_streak, v_streak),
    last_active    = GREATEST(COALESCE(last_active, p_date), p_date)
  WHERE user_id = v_uid;

  INSERT INTO public.daily_activity AS d (user_id, date, xp_earned, minutes_studied)
  VALUES (v_uid, p_date, v_gain, v_minutes)
  ON CONFLICT (user_id, date) DO UPDATE SET
    xp_earned       = d.xp_earned + EXCLUDED.xp_earned,
    minutes_studied = LEAST(d.minutes_studied + EXCLUDED.minutes_studied, 1440);

  RETURN v_profile.xp + v_gain;
END;
$$;

-- ── ЛИМИТ ЗАПРОСОВ К AI ──────────────────────────────────────
-- 20 запросов в минуту и 300 в сутки на пользователя.
CREATE OR REPLACE FUNCTION public.consume_ai_quota()
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.ai_usage%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RETURN false; END IF;
  INSERT INTO public.ai_usage (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO v_row FROM public.ai_usage WHERE user_id = v_uid FOR UPDATE;

  IF now() - v_row.minute_start >= interval '1 minute' THEN
    v_row.minute_start := now();
    v_row.minute_count := 0;
  END IF;
  IF v_row.day <> current_date THEN
    v_row.day := current_date;
    v_row.day_count := 0;
  END IF;
  IF v_row.minute_count >= 20 OR v_row.day_count >= 300 THEN RETURN false; END IF;

  UPDATE public.ai_usage SET
    minute_start = v_row.minute_start,
    minute_count = v_row.minute_count + 1,
    day          = v_row.day,
    day_count    = v_row.day_count + 1
  WHERE user_id = v_uid;
  RETURN true;
END;
$$;

-- ── ПРАВА ────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.award_xp(integer, integer, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.consume_ai_quota() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_xp(integer, integer, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_quota() TO authenticated;

-- Браузер не может менять XP, стрик и активность напрямую.
REVOKE INSERT, UPDATE ON profiles FROM anon, authenticated;
GRANT INSERT (user_id, email) ON profiles TO authenticated;
GRANT UPDATE (full_name, username, avatar_url, native_language, target_language, cefr_level,
              daily_goal_minutes, learning_goal, notifications_enabled, onboarding_completed)
  ON profiles TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON daily_activity FROM anon, authenticated;
REVOKE ALL ON ai_usage FROM anon, authenticated;
