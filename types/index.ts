export type CEFRLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

/** Строка таблицы profiles (только нужные приложению колонки). */
export interface Profile {
  user_id: string;
  full_name: string;
  email: string | null;
  cefr_level: CEFRLevel;
  daily_goal_minutes: number;
  learning_goal: string | null;
  native_language: string | null;
  xp: number;
  streak: number;
  last_active: string | null;
  onboarding_completed: boolean;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  /** Режим чата. Хранится в первом сообщении, чтобы диалог из истории открылся таким же. */
  mode?: string;
  scenarioId?: string;
}

/** Строка таблицы vocabulary. */
export interface VocabWord {
  id: string;
  user_id: string;
  word: string;
  translation: string;
  context?: string | null;
  phonetic?: string | null;
  part_of_speech?: string | null;
  example_sentence?: string | null;
  difficulty: number;
  next_review: string;
  interval: number;
  ease_factor: number;
  repetitions: number;
  last_reviewed?: string | null;
  created_at: string;
}
